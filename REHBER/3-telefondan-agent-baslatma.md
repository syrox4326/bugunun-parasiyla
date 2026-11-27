# 3 · Telefondan agent başlatma

Önce dürüst bir not: GitHub Pages'teki site yalnızca sayfa gösterir, Claude'u kendisi çalıştıramaz. Bir düğmeye bastığınızda işi yapacak bir "çalıştırıcı" gerekir. Üç yol var:

| | 1 · GitHub Actions (bulut) | 2 · İş emri + bilgisayar (önerilen başlangıç) | 3 · Zamanlanmış çalışma |
|---|---|---|---|
| Nasıl | Düğme GitHub'da bir iş başlatır, Claude Code bulutta çalışır | Düğme veritabanına iş emri yazar, bilgisayarınızdaki Claude Code alır ve yapar | Ekip belli saatlerde kendiliğinden uyanır |
| Ek ücret | **Var:** Anthropic API anahtarı gerekir, kullanım ayrıca faturalanır | **Yok:** mevcut Claude aboneliğinizin limitinden harcar | Yok (bilgisayarda) / Var (GitHub'da API ile) |
| Bilgisayar açık olmalı mı | Hayır | **Evet** | Bilgisayarda çalışacaksa evet |
| Kurulum | Orta (API anahtarı GitHub Secrets'a) | Hazır | Kolay |

**Önerim:** 2 numarayla başlayın, zaten kuruldu. İleride bilgisayar kapalıyken de çalışsın isterseniz 1 numarayı ekleriz (para harcatacağı için o zaman ayrıca onayınızı alırım).

## 2 numara nasıl kullanılır
1. Bilgisayarda şu komutu çalıştırın ve pencereyi açık bırakın:
   ```
   node araclar/is-emri-dinleyici.mjs
   ```
2. Telefondan siteyi açın > 3D Ofis'te bir masaya dokunun > **İş emri ver** kutusuna işi yazın > **sıraya ekle**.
3. 30 saniye içinde agent'ın masasında lamba yanar, ekranında iş görünür. Bitince sonuç **Sistem ve Otomasyon** odasındaki **İş emirleri** tablosuna yazılır.

Güvenlik: iş emirlerini yalnızca giriş yapmış ofis sahibi (siz) verebilir. Agent'lar para harcatan, geri alınamayan ya da herkese açık işleri yapmaz; ne gerektiğini sonuca yazar.
