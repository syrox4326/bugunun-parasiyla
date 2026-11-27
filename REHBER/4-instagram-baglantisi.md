# 4 · Instagram bağlantısı (resmi yol)

25.11.2026 tarihinde Meta'nın güncel dokümanları kontrol edildi (developers.facebook.com/docs/instagram-platform, sürüm v27.0). Kullandığımız yol: **"Instagram API with Instagram Login"**.
- **Facebook sayfası gerekmez.**
- Yalnızca kendi hesabınıza erişeceğimiz için **uygulama incelemesi (App Review) gerekmez** ("Standard Access" yeterli).
- Not: Meta yeni projeler için "Unified Login" adlı bir yolu da önermeye başladı. Bizim kullanımımız için Instagram Login yeterli; ileride gerekirse geçiş yapılır.

## A · Hesabı Profesyonel yapın (telefonda)
1. Instagram > profiliniz > sağ üstte **☰** > **Hesap türü ve araçlar** (ya da **Ayarlar ve gizlilik** > **Hesap türü ve araçlar**).
2. **Profesyonel hesaba geç** > kategori: **Dijital içerik üreticisi** (ya da "Eğitim") > **İçerik Üreticisi** seçin.
3. Bu ücretsizdir ve geri alınabilir.

## B · Meta geliştirici uygulaması (bilgisayarda)
1. **developers.facebook.com** > **Başla / Get Started**. Facebook hesabınızla giriş yapın ve geliştirici kaydını tamamlayın.
2. **Uygulamalarım / My Apps** > **Uygulama oluştur / Create App**. Kullanım amacı sorulursa Instagram'la ilgili olanı seçin; tür sorulursa **Business**. İsim: `Bugunun Parasiyla Ofis`.
3. Uygulama panelinde **Instagram** ürününü ekleyin > **API setup with Instagram business login**.
4. **Generate token / Token oluştur** bölümünde **Add account** ile Instagram hesabınızı ekleyin ve izinleri onaylayın. İstenen izinler:
   - `instagram_business_basic` (temel bilgiler)
   - `instagram_business_manage_insights` (istatistikler)
   - `instagram_business_content_publish` (yayınlama)
5. Çıkan **erişim anahtarını (token)** ve **Instagram hesap kimliğini (ID)** kopyalayın. Bu anahtar 60 gün geçerlidir.

## C · Anahtarı güvenle saklayın
- Anahtarı **sohbete yapıştırmayın**, hiçbir siteye ya da koda yazmayın.
- Proje klasöründeki `.env` dosyasını Not Defteri ile açın ve şu iki satırı doldurun:
  ```
  IG_USER_ID=hesap kimliği
  IG_ACCESS_TOKEN=anahtar
  ```
- Sonra Claude Code'a "Instagram anahtarını .env'e yazdım" deyin. Claude şunu çalıştırıp bağlantıyı test eder:
  ```
  node araclar/instagram.mjs kontrol
  ```

## Bundan sonra
- **İstatistik:** `node araclar/instagram.mjs istatistik`: Can Bey her gün gerçek veriyi Performans Analizi odasına yazar. 100 takipçinin altındaki hesaplarda bazı rakamları Instagram hiç vermez; o alanlar boş kalır, tahmin edilmez.
- **Anahtar yenileme:** `node araclar/instagram.mjs anahtar-yenile` her ay bir kez çalışmalı (zamanlanmış çalışmaya eklenecek). 60 gün yenilenmezse anahtar ölür, B-4'ü tekrarlamak gerekir.
- **Yayınlama:** yalnızca Onay Merkezi'nde **Onayla** dediğiniz içerik yayınlanabilir; araç onaysız içeriği reddeder. Instagram videoyu herkese açık bir internet adresinden çeker. Video barındırma yöntemini ilk video hazır olunca birlikte seçeceğiz (Supabase Storage ücretsiz katmanı bir seçenek). Günlük sınır 100 gönderi.
