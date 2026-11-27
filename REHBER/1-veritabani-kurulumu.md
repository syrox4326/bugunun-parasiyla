# 1 · Veritabanı kurulumu (Supabase)

## Neden Supabase?
| Seçenek | Ücret | Giriş ekranı | Canlı güncelleme | Not |
|---|---|---|---|---|
| **Supabase** (önerilen, kodu buna göre hazırlandı) | Ücretsiz katman yeter | Var | Var | Bir hafta hiç kullanılmazsa proje uykuya geçer; panelden tek tıkla uyanır |
| Firebase (Google) | Ücretsiz katman yeter | Var | Var | Kodun bir kısmının yeniden yazılması gerekir |
| Yalnızca bilgisayarda dosya | Ücretsiz | Yok | Yok | Telefon veriyi göremez, bu yüzden uygun değil |

Başka birini tercih ederseniz Claude Code'a söyleyin, uygulamayı ona uyarlar.

## Adımlar
1. **Hesap açın:** supabase.com adresine girin, sağ üstte **Start your project**. GitHub hesabınızla ya da e-postanızla kaydolun.
2. **Proje oluşturun:** **New project**. İsim: `bugunun-parasiyla`. **Database Password** kutusuna güçlü bir şifre yazın ve bir yere kaydedin (bunu Claude'a vermeyin). Bölge: **Central EU (Frankfurt)**. **Create new project**. 1-2 dakika bekleyin.
3. **Tabloyu kurun:** soldaki menüden **SQL Editor** > **New query**. Bu projedeki `supabase/kurulum.sql` dosyasının tamamını kopyalayıp yapıştırın, sağ alttaki **Run**. "Success" yazmalı.
4. **Kendi kullanıcınızı oluşturun:** soldan **Authentication** > **Users** > **Add user** > **Create new user**. E-postanız ve **ofise giriş için** yeni bir şifre. **Auto Confirm User** kutusu işaretli olsun. **Create user**.
5. **Kendinizi ofis sahibi yapın:** tekrar **SQL Editor** > **New query**, şu tek satırı yapıştırıp **Run**:
   ```sql
   insert into public.ofis_sahipleri (user_id) select id from auth.users on conflict do nothing;
   ```
6. **Yabancı kayıtları kapatın:** **Authentication** > **Sign In / Providers** (ya da **Settings**) > **Allow new users to sign up** kapalı olsun > **Save**. Böylece sizden başka kimse hesap açamaz.
7. **Adresleri kopyalayın:** **Project Settings** (dişli simgesi) > **API** (ya da **Data API** ve **API Keys**). Üç bilgi lazım:
   - **Project URL** (https://xxxx.supabase.co)
   - **anon / public** anahtarı: siteye yazılır, tek başına veriye erişim sağlamaz
   - **service_role / secret** anahtarı: tam yetkilidir, yalnızca bu bilgisayardaki `.env` dosyasına yazılır
8. **Claude Code'a söyleyin:** "Supabase kurulumunu bitirdim" yazın. Claude size `.env` dosyasını nasıl dolduracağınızı gösterecek, `app/config.js` dosyasına adresi yazacak ve mevcut veriyi şu komutla aktaracak:
   ```
   node araclar/ofis.mjs yukle
   ```

Bittiğinde masaüstündeki simgeden ofisi açın: önce giriş ekranı, sonra sağ üstte yeşil **Canlı** yazısı görünür.
