#!/usr/bin/env node
// Bugünün Parasıyla · iş emri dinleyicisi
// Telefondan ya da ofis uygulamasından verilen iş emirlerini (jobs koleksiyonu) bu bilgisayardaki
// Claude Code ile sırayla çalıştırır. Ek ücret getirmez; Claude kullanım limitinizden harcar.
// Bilgisayar açık ve bu pencere çalışıyorken işler yapılır.
//
// Başlatmak için:  node araclar/is-emri-dinleyici.mjs
// Tek seferlik kontrol (zamanlanmış görev için):  node araclar/is-emri-dinleyici.mjs --bir-kez

import { spawn } from 'node:child_process';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { depo, kayit, BULUT } from './ofis.mjs';

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ARALIK_SN = 30;
const ZAMAN_ASIMI_DK = 30;
const AGENTLAR = new Set(fs.readdirSync(path.join(KOK, '.claude', 'agents')).map(f => f.replace(/\.md$/, '')));
const IZINLI_ARACLAR = ['Read', 'Glob', 'Grep', 'Write', 'Edit', 'WebSearch', 'WebFetch', 'Bash(node araclar/ofis.mjs:*)', 'Bash(python:*)', 'Bash(node:*)'];

const simdi = () => new Date().toISOString();
const saat = () => new Date().toLocaleTimeString('tr-TR');

async function guncelle(k, id, parca) {
  const eski = (await depo.getir(k, id)) || {};
  const { id: _, ...temiz } = eski;
  await depo.yaz(k, id, { ...temiz, ...parca, updatedAt: simdi() });
}

function claudeCalistir(agent, gorev) {
  const komut = `Ofis iş emri (Kerem Bey tarafından verildi): ${gorev}

İşe başlarken ve bitirirken ofis aracını kullanarak durumunu güncelle. İş bitince yaptığını 2-3 cümleyle özetle.
Para harcatan, geri alınamayan ya da herkese açık bir işlem gerekiyorsa YAPMA; ne gerektiğini özetinde yaz.`;
  const args = ['-p', komut, '--agent', agent, '--permission-mode', 'acceptEdits', '--allowedTools', ...IZINLI_ARACLAR];
  return new Promise(resolve => {
    const p = spawn('claude', args, { cwd: KOK, windowsHide: true });
    let cikti = '', hata = '';
    const sayac = setTimeout(() => { p.kill(); hata += `\n${ZAMAN_ASIMI_DK} dakikada bitmediği için durduruldu.`; }, ZAMAN_ASIMI_DK * 60e3);
    p.stdout.on('data', d => { cikti += d; });
    p.stderr.on('data', d => { hata += d; });
    p.on('error', e => { clearTimeout(sayac); resolve({ ok: false, metin: 'Claude Code başlatılamadı: ' + e.message }); });
    p.on('close', kod => { clearTimeout(sayac); resolve({ ok: kod === 0, metin: (kod === 0 ? cikti : hata || cikti).trim() }); });
  });
}

async function birTur() {
  const isler = (await depo.liste('jobs')).filter(j => j.status === 'bekliyor').sort((a, b) => String(a.createdAt).localeCompare(String(b.createdAt)));
  for (const j of isler) {
    if (!AGENTLAR.has(j.agent)) { await guncelle('jobs', j.id, { status: 'hata', result: 'Tanımsız agent: ' + j.agent }); continue; }
    console.log(`[${saat()}] Başlıyor · ${j.agent}: ${j.task}`);
    await guncelle('jobs', j.id, { status: 'calisiyor', startedAt: simdi() });
    await guncelle('agents', j.agent, { status: 'calisiyor', currentTask: String(j.task).slice(0, 140) });
    const sonuc = await claudeCalistir(j.agent, j.task);
    await guncelle('jobs', j.id, { status: sonuc.ok ? 'tamam' : 'hata', finishedAt: simdi(), result: sonuc.metin.slice(-1500) });
    await guncelle('agents', j.agent, { status: sonuc.ok ? 'bosta' : 'hata', currentTask: '' });
    await kayit(j.agent, sonuc.ok ? `İş emri bitti: ${j.task}` : `İş emri hata verdi: ${j.task}`, sonuc.ok ? 'bilgi' : 'hata');
    console.log(`[${saat()}] ${sonuc.ok ? 'Bitti' : 'HATA'} · ${j.agent}`);
  }
}

const birKez = process.argv.includes('--bir-kez');
console.log(`İş emri dinleyicisi açık (${BULUT ? 'bulut veritabanı' : 'yerel mod'}). ${birKez ? 'Tek kontrol yapılacak.' : `Her ${ARALIK_SN} saniyede yeni iş emri bakılıyor. Kapatmak için bu pencereyi kapatın.`}`);
do {
  try { await birTur(); } catch (e) { console.error(`[${saat()}] Hata:`, e.message); }
  if (!birKez) await new Promise(r => setTimeout(r, ARALIK_SN * 1000));
} while (!birKez);
