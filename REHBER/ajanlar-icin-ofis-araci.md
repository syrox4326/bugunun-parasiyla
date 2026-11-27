# Agent'lar için ofis aracı

Bütün agent'lar ofisin ortak verisini `araclar/ofis.mjs` ile okur/yazar. `.env` doluysa Supabase'e, değilse `veriler/yerel-veri.json` dosyasına bağlanır.

```
node araclar/ofis.mjs durum
node araclar/ofis.mjs liste tasks
node araclar/ofis.mjs getir contents c01
node araclar/ofis.mjs guncelle agents ayse '{"status":"calisiyor","currentTask":"#01 rakamları"}'
node araclar/ofis.mjs ekle research '{"title":"...","type":"trend","note":"...","url":"https://...","by":"emre","date":"2026-11-25"}'
node araclar/ofis.mjs kayit ayse "1990 asgari ücreti Resmî Gazete'den doğrulandı"
node araclar/ofis.mjs kayit tolga "Bağlantı hatası: ..." hata
```

| Koleksiyon | Ne tutar | Önemli alanlar |
|---|---|---|
| agents | ekip | status (calisiyor/bosta/bekliyor/hata), currentTask |
| tasks | görevler | title, owner, priority, due, status (bekliyor/devam/tamam), urgent |
| contents | içerikler | title, stage (fikir/senaryo/tasarim/onay/planli/yayinda/ertelendi), hook, hooks, script, onscreen, caption, hashtags, sources, date, time, approvedAt, videoUrl |
| research | araştırma | title, type (trend/viral/nis/gundem/fikir), note, url, by, date |
| competitors | rakipler | handle, followers, freq, formats, best, compare |
| metrics | Instagram verisi | yalnızca araclar/instagram.mjs yazar |
| automations | zamanlanmış işler | name, agent, schedule, status (aktif/kurulmadi), lastRun |
| jobs | iş emirleri | agent, task, status (bekliyor/calisiyor/tamam/hata), result |
| logs | hareket ve hata kaydı | time, agent, text, level |
| meta/strategy | strateji belgesi | audience, pillars, growth, goals, brand |

Shell'de JSON tırnakları: PowerShell'de tek tırnak içinde çift tırnak kullanın; Git Bash'te de aynı şekilde çalışır.
