---
name: reel-senaryo
description: Bir fikri çekime hazır Instagram Reel senaryosuna çevirir - kanca, konuşma metni, ekran yazıları, çekim notları, döngü ve çağrı. 'Reel yaz', 'senaryo yaz', 'videoda ne diyeyim' denince kullan.
---

# reel-senaryo

fliqrlabs/instagram-creator-skills içindeki reel-script skill'inden uyarlandı (MIT). Rakam doğrulama adımı eklendi.

## 1. Yazmadan önce
- Her videoda tek fikir. İki konu varsa iki video.
- Somut bilgiyi topla (rakam, önce/sonra). Eksikleri tek seferde sor.
- Hedef: KAYDET / GÖNDER / YORUM / TAKİP.
- Format: gerçek görüntü (B-roll) üstüne kanca kartı tarzı ekran yazısı + seslendirme (Kerem Bey'in seçtiği ana tarz).

## 2. Rakamları doğrula (zorunlu)
Her geçmiş fiyatı ve "bugünün parası" karşılığını resmi/güvenilir kaynaktan kontrol et (TÜİK, TCMB, resmi gazete, gazete arşivleri). Hesabı kod çalıştırarak yap. Yöntemi yaz (enflasyon endeksi, altın karşılığı, asgari ücret oranı vb.) ve kaynakları senaryonun altına ekle. Emin olmadığın rakamı kullanma.

## 3. Yapı
```
0:00-0:03  KANCA   ilk karede hareket + ekran yazısı; ~9 kelimelik cümle 3 sn içinde
0:03-0:06  NEDEN   izleyiciyi neden ilgilendiriyor
0:06-...   GÖVDE   her bölümde tek bilgi, 2-4 sn'de yeni görüntü, ~4/9/15. sn'de merakı tazele
SON 4 SN   SONUÇ   kancanın vaadini ver
SON CÜMLE  ÇAĞRI+DÖNGÜ  tek istek; kancadan bir kelimeyi tekrarla
```
Asıl bilgiyi sona sakla, bölümleri numaralandır (1/3).

## 4. Yaz
1. `reel-kanca` ile 3 kanca, en iyisini seç.
2. Konuşma dilinde, kısa cümleler. Saniyede ~2,5 kelime; kanca ≤3 sn, bölüm ≤4 sn.
3. Ekran yazıları ayrı satır: kart başına ≤6 kelime. Güvenli alan 1080x1920: üst 230, alt 480, sağ 230 px boş.
4. Çekim notları her bölüm için. 4 sn'den uzun sabit görüntü yok.
5. Kapak: kanca yazısı büyük ve ortada (ızgara 3:4 kırpar), en fazla 4 kelime.

## 5. Çağrı (yalnızca biri)
KAYDET · GÖNDER ("eskiden her şey ucuzdu diyen arkadaşına at") · YORUM · TAKİP (yalnızca 2. bölüm gerçekten varsa)

## 6. Çıktı
REEL başlığı, KANCA (sesli/ekran/ilk kare), SENARYO (zaman damgalı), EKRAN YAZILARI, ÇEKİM LİSTESİ, KAYNAKLAR, KONTROL listesi.

## Kurallar
Selam/giriş yok. Kullanılamayacak trend müziğe göre kurma. Rakam uydurma. Başkasının videosundan yapıyı al, kelimeleri asla.
