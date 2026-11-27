#!/usr/bin/env node
// Bugünün Parasıyla · ofis veri aracı
// Agent'lar ve Kerem Bey'in bilgisayarındaki komutlar ofisin ortak verisini bununla okur/yazar.
//
// Bağlantı bilgisi proje kökündeki .env dosyasından okunur (bu dosya asla GitHub'a gitmez):
//   SUPABASE_URL=https://xxxx.supabase.co
//   SUPABASE_SERVICE_KEY=...   (Supabase > Project Settings > API > service_role)
// .env yoksa "yerel mod"da çalışır ve veriyi veriler/yerel-veri.json dosyasında tutar.
//
// Komutlar:
//   node araclar/ofis.mjs durum
//   node araclar/ofis.mjs liste <koleksiyon>
//   node araclar/ofis.mjs getir <koleksiyon> <kimlik>
//   node araclar/ofis.mjs yaz <koleksiyon> <kimlik> '<json>'        (tamamen değiştirir)
//   node araclar/ofis.mjs guncelle <koleksiyon> <kimlik> '<json>'   (alanları birleştirir)
//   node araclar/ofis.mjs ekle <koleksiyon> '<json>'                (yeni kimlik üretir)
//   node araclar/ofis.mjs sil <koleksiyon> <kimlik>
//   node araclar/ofis.mjs kayit <agent> "<metin>" [hata]            (Son hareketler / hata kaydı)
//   node araclar/ofis.mjs yukle [dosya.json]                         (ilk veriyi aktarır; mevcutların üstüne yazmaz)
// Koleksiyonlar: agents tasks contents research competitors metrics automations logs assets jobs meta

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const YEREL = path.join(KOK, 'veriler', 'yerel-veri.json');
const TOHUM = path.join(KOK, 'veriler', 'ofis-verileri.json');

function envOku() {
  const f = path.join(KOK, '.env');
  if (!fs.existsSync(f)) return;
  for (const satir of fs.readFileSync(f, 'utf8').split(/\r?\n/)) {
    const m = satir.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^['"]|['"]$/g, '');
  }
}
envOku();
const URL_ = (process.env.SUPABASE_URL || '').replace(/\/$/, '');
const ANAHTAR = process.env.SUPABASE_SERVICE_KEY || '';
const BULUT = Boolean(URL_ && ANAHTAR);

// ---------- depolama ----------
const yerel = {
  oku() {
    if (!fs.existsSync(YEREL)) { const t = tohumDonustur(JSON.parse(fs.readFileSync(TOHUM, 'utf8'))); this.yazDosya(t); return t; }
    return JSON.parse(fs.readFileSync(YEREL, 'utf8'));
  },
  yazDosya(d) { fs.writeFileSync(YEREL, JSON.stringify(d, null, 2)); },
  async liste(k) { const d = this.oku(); return Object.entries(d[k] || {}).map(([id, v]) => ({ id, ...v })); },
  async getir(k, id) { const v = (this.oku()[k] || {})[id]; return v ? { id, ...v } : null; },
  async yaz(k, id, v) { const d = this.oku(); (d[k] ||= {})[id] = v; this.yazDosya(d); },
  async sil(k, id) { const d = this.oku(); if (d[k]) delete d[k][id]; this.yazDosya(d); },
};

async function istek(yol, secenek = {}) {
  const r = await fetch(`${URL_}/rest/v1/${yol}`, {
    ...secenek,
    headers: { apikey: ANAHTAR, Authorization: `Bearer ${ANAHTAR}`, 'Content-Type': 'application/json', ...(secenek.headers || {}) },
  });
  if (!r.ok) throw new Error(`Supabase hatası ${r.status}: ${await r.text()}`);
  const t = await r.text();
  return t ? JSON.parse(t) : null;
}
const bulut = {
  async liste(k) {
    const r = await istek(`ofis_kayitlari?koleksiyon=eq.${encodeURIComponent(k)}&select=kimlik,veri`);
    return r.map(x => ({ id: x.kimlik, ...x.veri }));
  },
  async getir(k, id) {
    const r = await istek(`ofis_kayitlari?koleksiyon=eq.${encodeURIComponent(k)}&kimlik=eq.${encodeURIComponent(id)}&select=kimlik,veri`);
    return r[0] ? { id, ...r[0].veri } : null;
  },
  async yaz(k, id, v) {
    await istek('ofis_kayitlari?on_conflict=koleksiyon,kimlik', {
      method: 'POST', headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
      body: JSON.stringify({ koleksiyon: k, kimlik: id, veri: v, guncellendi: new Date().toISOString() }),
    });
  },
  async sil(k, id) {
    await istek(`ofis_kayitlari?koleksiyon=eq.${encodeURIComponent(k)}&kimlik=eq.${encodeURIComponent(id)}`, { method: 'DELETE' });
  },
};
const depo = BULUT ? bulut : yerel;

// ---------- yardımcılar ----------
export function tohumDonustur(j) {
  const d = {};
  for (const k of ['agents', 'tasks', 'contents', 'research', 'competitors', 'metrics', 'automations', 'logs', 'assets']) {
    d[k] = Array.isArray(j[k]) ? Object.fromEntries(j[k].map((x, i) => [x.id || k + i, x])) : (j[k] || {});
  }
  d.meta = { strategy: { ...(j.strategy || {}), updatedAt: new Date().toISOString() } };
  return d;
}
const temiz = v => { const { id, ...geri } = v || {}; return geri; };
const json = s => { try { return JSON.parse(s); } catch { throw new Error('Geçersiz JSON: ' + s); } };
const yeniKimlik = k => (k[0] || 'x') + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);

export async function kayit(agent, text, level = 'bilgi') {
  await depo.yaz('logs', yeniKimlik('logs'), { time: new Date().toISOString(), agent, text, level });
}
export { depo, BULUT };

// ---------- komut satırı ----------
async function ana() {
  const [komut, ...a] = process.argv.slice(2);
  const yazdir = v => console.log(JSON.stringify(v, null, 2));
  switch (komut) {
    case 'durum': console.log(BULUT ? `Bulut modu (Supabase): ${URL_}` : `Yerel mod: ${path.relative(KOK, YEREL)}`); break;
    case 'liste': yazdir(await depo.liste(a[0])); break;
    case 'getir': yazdir(await depo.getir(a[0], a[1])); break;
    case 'yaz': await depo.yaz(a[0], a[1], temiz(json(a[2]))); console.log('Yazıldı.'); break;
    case 'guncelle': {
      const eski = await depo.getir(a[0], a[1]);
      await depo.yaz(a[0], a[1], { ...temiz(eski), ...temiz(json(a[2])), updatedAt: new Date().toISOString() });
      console.log(eski ? 'Güncellendi.' : 'Kayıt yoktu, yeni oluşturuldu.'); break;
    }
    case 'ekle': { const id = yeniKimlik(a[0]); await depo.yaz(a[0], id, { createdAt: new Date().toISOString(), ...temiz(json(a[1])) }); console.log(id); break; }
    case 'sil': await depo.sil(a[0], a[1]); console.log('Silindi.'); break;
    case 'kayit': await kayit(a[0], a[1], a[2] === 'hata' ? 'hata' : 'bilgi'); console.log('Kaydedildi.'); break;
    case 'yukle': {
      const d = tohumDonustur(JSON.parse(fs.readFileSync(a[0] ? path.resolve(a[0]) : TOHUM, 'utf8')));
      let yeni = 0, atlanan = 0;
      for (const [k, kayitlar] of Object.entries(d)) for (const [id, v] of Object.entries(kayitlar)) {
        if (await depo.getir(k, id)) { atlanan++; continue; }
        await depo.yaz(k, id, v); yeni++;
      }
      console.log(`Aktarıldı: ${yeni} yeni kayıt, ${atlanan} zaten vardı (dokunulmadı).`); break;
    }
    default: console.log(fs.readFileSync(fileURLToPath(import.meta.url), 'utf8').split('\n').filter(l => l.startsWith('//')).map(l => l.slice(3)).join('\n'));
  }
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  ana().catch(e => { console.error('HATA:', e.message); process.exit(1); });
}
