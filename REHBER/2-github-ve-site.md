# 2 · GitHub'a aktarma ve site olarak yayınlama

Proje bilgisayarınızda bir git deposu olarak hazırlandı ve ilk kayıt (commit) yapıldı. Henüz GitHub'a gönderilmedi.

## Repoya ne gider, ne gitmez?
- **Gider:** uygulama (`app/`), agent tanımları, beceriler, tasarım şablonları, araçlar, rehberler.
- **Gitmez** (`.gitignore` engeller): `.env` (şifreler ve anahtarlar), `veriler/` (ofis verisi), devir notu.
- Ücretsiz planda Pages için repo herkese açık olur. Bu yüzden veri veritabanında ve giriş ekranının arkasında durur.

## Adımlar
1. **Hesap:** github.com'da hesabınız yoksa **Sign up** ile açın. Kullanıcı adınız site adresinizi belirler: `kullaniciadi.github.io/bugunun-parasiyla`.
2. **Bağlantı:** Claude Code'a "GitHub hesabım hazır, kullanıcı adım X" yazın. Claude GitHub'ın resmi aracını (gh) kurar. Bir kez tarayıcıda **Authorize** demeniz gerekir.
3. **Yayın:** Claude repoyu oluşturur ve gönderir (göndermeden önce size sorar). Sonra repoda **Settings** > **Pages** > **Source: GitHub Actions** seçilir. Birkaç dakika içinde site açılır.
4. **Supabase'e site adresini ekleyin:** **Authentication** > **URL Configuration** > **Site URL** kutusuna site adresinizi yazın.

## Bilgisayara ve telefona "uygulama" olarak kurma
Neden bu yöntem: ofis zaten bir web uygulaması. **Kurulabilir web uygulaması (PWA)** ek program gerektirmez, güncellemeler kendiliğinden gelir, telefonda da aynı şekilde çalışır. Electron ya da Tauri ile ayrı bir program yapmak, her güncellemede yeniden paketleme demektir; şu an gerek yok.
- **Bilgisayar (Edge):** siteyi açın > adres çubuğunun sağındaki **Uygulamayı yükle** simgesi (ya da **…** > **Uygulamalar** > **Bu siteyi uygulama olarak yükle**) > **Yükle**. "Masaüstü kısayolu oluştur" işaretli olsun. Sonra eski "Bugünün Parasıyla Ofisi" simgesini silebilirsiniz.
- **iPhone (Safari):** siteyi açın > **Paylaş** > **Ana Ekrana Ekle**.
- **Android (Chrome):** siteyi açın > **⋮** > **Ana ekrana ekle** / **Uygulamayı yükle**.

Site kurulana kadar masaüstündeki simge bilgisayardaki kopyayı açar; veritabanı bağlandıktan sonra o da gerçek veriyi gösterir.
