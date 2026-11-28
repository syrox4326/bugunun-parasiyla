#!/usr/bin/env node
// Bugünün Parasıyla · Instagram aracı (resmi Instagram API, Instagram Login yolu)
// Can Bey (analiz) ve Tolga Bey (sistem) kullanır. Anahtarlar yalnızca .env dosyasında durur:
//   IG_USER_ID=...        IG_ACCESS_TOKEN=...
// Kaynak: developers.facebook.com/docs/instagram-platform (25.11.2026'da kontrol edildi, sürüm v27.0)
// Not (28.11.2026): yeni Meta uygulamalarında yalnızca "Unified Login" var; araç iki anahtar türünü de tanır.
//
// Komutlar:
//   node araclar/instagram.mjs kontrol                 bağlantıyı test eder (hesap adı, takipçi)
//   node araclar/instagram.mjs anahtar-yenile           60 günlük anahtarı yeniler (en az 24 saatlik olmalı)
//   node araclar/instagram.mjs istatistik               son Reels'in gerçek verisini ofise (metrics) yazar
//   node araclar/instagram.mjs yayinla <icerikKimligi>  ONAYLANMIŞ içeriği yayınlar (videoUrl alanı herkese açık bir mp4 olmalı)

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { depo, kayit } from './ofis.mjs';

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SURUM = 'v27.0';
const ID = process.env.IG_USER_ID, TOKEN = process.env.IG_ACCESS_TOKEN;
// Anahtar türüne göre adres: "IGAA..." Instagram Login (graph.instagram.com), "EAA..." Unified/Facebook Login (graph.facebook.com).
const FB = /^EAA/.test(TOKEN || '');
const API = `https://graph.${FB ? 'facebook' : 'instagram'}.com/${SURUM}`;

function gerekli() { if (!ID || !TOKEN) { console.error('IG_USER_ID ve IG_ACCESS_TOKEN .env dosyasında yok. Bkz. REHBER/4-instagram-baglantisi.md'); process.exit(1); } }
async function ig(yol, params = {}, method = 'GET') {
  const u = new URL(yol.startsWith('http') ? yol : `${API}/${yol}`);
  const body = new URLSearchParams({ ...params, access_token: TOKEN });
  const r = method === 'GET' ? await fetch(u + (u.search ? '&' : '?') + body) : await fetch(u, { method, body });
  const j = await r.json();
  if (!r.ok || j.error) throw new Error(`Instagram hatası: ${j.error?.message || r.status}`);
  return j;
}
const bekle = ms => new Promise(r => setTimeout(r, ms));

async function kontrol() {
  const j = await ig(ID, { fields: 'username,followers_count,media_count' });
  console.log(`Bağlı (${FB ? 'Unified Login' : 'Instagram Login'}): @${j.username} · takipçi ${j.followers_count} · gönderi ${j.media_count}`);
}

async function anahtarYenile() {
  if (FB) { console.log('Bu anahtar türü (Unified Login) bu komutla yenilenmez. Süresini Meta panelinden kontrol edin; REHBER/4-instagram-baglantisi.md'); return; }
  const j = await ig('https://graph.instagram.com/refresh_access_token', { grant_type: 'ig_refresh_token' });
  const f = path.join(KOK, '.env');
  const env = fs.readFileSync(f, 'utf8').replace(/^IG_ACCESS_TOKEN=.*$/m, `IG_ACCESS_TOKEN=${j.access_token}`);
  fs.writeFileSync(f, env);
  console.log(`Anahtar yenilendi, ${Math.round(j.expires_in / 86400)} gün geçerli.`);
  await kayit('tolga', 'Instagram erişim anahtarı yenilendi');
}

async function istatistik() {
  const medya = await ig(`${ID}/media`, { fields: 'id,caption,media_product_type,timestamp,permalink', limit: '25' });
  let n = 0;
  for (const m of medya.data.filter(x => x.media_product_type === 'REELS')) {
    let d = {};
    try {
      const ins = await ig(`${m.id}/insights`, { metric: 'views,reach,saved,shares,total_interactions,ig_reels_avg_watch_time' });
      d = Object.fromEntries(ins.data.map(x => [x.name, x.values?.[0]?.value ?? x.total_value?.value]));
    } catch (e) { await kayit('can', `${m.id} için istatistik alınamadı: ${e.message}`, 'hata'); continue; }
    // Rakamlar yalnızca Instagram'dan gelir; olmayan alan boş kalır, tahmin edilmez.
    await depo.yaz('metrics', 'ig' + m.id, {
      title: (m.caption || '').split('\n')[0].slice(0, 80) || m.permalink, date: m.timestamp.slice(0, 10), url: m.permalink,
      views: d.views ?? null, reach: d.reach ?? null, saves: d.saved ?? null, shares: d.shares ?? null,
      avgWatch: d.ig_reels_avg_watch_time != null ? Math.round(d.ig_reels_avg_watch_time / 100) / 10 : null,
      engRate: d.total_interactions != null && d.reach ? Math.round(d.total_interactions / d.reach * 1000) / 10 : null,
      follows: null, fetchedAt: new Date().toISOString(),
    });
    n++;
  }
  console.log(`${n} Reels için gerçek veri ofise yazıldı.`);
  await kayit('can', `Instagram istatistikleri güncellendi (${n} Reels)`);
}

async function yayinla(icerikId) {
  const c = await depo.getir('contents', icerikId);
  if (!c) throw new Error('İçerik bulunamadı: ' + icerikId);
  // DEĞİŞMEZ KURAL: Kerem Bey Onay Merkezi'nden onaylamadıysa yayın yok.
  if (c.stage !== 'planli' || !c.approvedAt) throw new Error('Bu içerik Kerem Bey tarafından onaylanmamış. Yayın yapılmadı.');
  if (!/^https:\/\//.test(c.videoUrl || '')) throw new Error('İçeriğin videoUrl alanında herkese açık bir https mp4 adresi yok.');
  const caption = [c.caption, c.hashtags].filter(Boolean).join('\n\n');
  const kap = await ig(`${ID}/media`, { media_type: 'REELS', video_url: c.videoUrl, caption }, 'POST');
  for (let i = 0; i < 10; i++) {
    await bekle(30e3);
    const s = await ig(kap.id, { fields: 'status_code' });
    if (s.status_code === 'FINISHED') break;
    if (s.status_code === 'ERROR' || s.status_code === 'EXPIRED') throw new Error('Instagram videoyu işleyemedi: ' + s.status_code);
  }
  const p = await ig(`${ID}/media_publish`, { creation_id: kap.id }, 'POST');
  await depo.yaz('contents', icerikId, { ...c, id: undefined, stage: 'yayinda', igMediaId: p.id, publishedAt: new Date().toISOString() });
  await kayit('tolga', `"${c.title}" Instagram'da yayınlandı`);
  console.log('Yayınlandı. Medya kimliği: ' + p.id);
}

const [komut, arg] = process.argv.slice(2);
const isler = { kontrol, 'anahtar-yenile': anahtarYenile, istatistik, yayinla: () => yayinla(arg) };
if (!isler[komut]) { console.log(fs.readFileSync(fileURLToPath(import.meta.url), 'utf8').split('\n').filter(l => l.startsWith('//')).map(l => l.slice(3)).join('\n')); process.exit(0); }
gerekli();
isler[komut]().catch(async e => { console.error('HATA:', e.message); try { await kayit('tolga', e.message, 'hata'); } catch {} process.exit(1); });
