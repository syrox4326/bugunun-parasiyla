---
name: reel-aciklama
description: Instagram gönderisi için açıklama (caption), hashtag ve sabitlenmiş ilk yorum yazar. 'Açıklama yaz', 'caption', 'hashtag öner' denince ya da Reel senaryosu bitince kullan.
---

# reel-aciklama

fliqrlabs/instagram-creator-skills içindeki caption skill'inden uyarlandı (MIT).

Instagram "... devamı"ndan önce ~125 karakter gösterir. Önce o alan için yaz.

## Yapı
```
1. SATIR   kanca, ~110 karakterden kısa; videonun kancasını tekrarlama, devam ettir
GÖVDE      hesaplama yöntemi, ek rakamlar, kaynak. Kısa satırlar.
KAPANIŞ    tek istek (kaydet / gönder / yorum / takip)
ETİKETLER  en fazla 5 hashtag
```

## Kurallar
- Aranan kelimeler başa ("eski fiyatlar", "enflasyon", "1990 fiyatları").
- Hashtag ≤5: 1-2 niş (<100 bin), 2 orta (100 bin-1 milyon), 1 geniş.
- Link yok. Tek istek. 0-3 amaçlı emoji.
- İşbirliği/reklam ise "Ücretli ortaklık" etiketi veya #reklam.
- Rakamların kaynağını kısaca belirt.

## Kontrol
İlk satır 125 karakter içinde ve tek başına merak uyandırıyor mu, hashtag ≤5 mi, link var mı, birden fazla istek var mı, yapay zekâ kokan kalıp ("keşfetmeye hazır mısın?") var mı.

## İlk yorum
Sabitlenecek, kolay cevaplanan gerçek bir soru: "Sizce bugün en çok hangisi pahalandı?"

## Çıktı
İlk satırları farklı 2 açıklama, ilk yorum, önerilen için kontrol sonucu.
