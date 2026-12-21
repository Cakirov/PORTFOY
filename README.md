This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.

## Cakirov Yayın Paneli

Yönetim ekranı `/admin` adresinde. Yönetici `/yonetim-giris` üzerinden giriş
yapar. Yetkili oturum olmadan `/admin` 404 döndürür. Ziyaretçiler içerikleri `/yayinlar`
sayfasından ve ana sayfadaki Öne Çıkan Yayınlar bölümünden açabilir.

Yerelde denemek için `.env.local` dosyasına `CAKIROV_LOCAL_ADMIN=1` ekleyip
`npm run dev -- --hostname 127.0.0.1` çalıştırın. Bu geliştirme modu
örnek içerikleri git dışında tutulan `.cakirov-content` klasörüne yazar.

Vercel için bir Supabase projesinde `supabase/publications.sql`,
`supabase/admin-mfa.sql` ve `supabase/publications-access.sql` dosyalarını
bu sırayla çalıştırın ve
Supabase Authentication bölümünden tek yönetici hesabını oluşturun.
Vercel'de şu sunucu ortam değişkenlerini tanımlayın:

- `CAKIROV_SUPABASE_URL` — Supabase proje adresi
- `CAKIROV_SUPABASE_PUBLISHABLE_KEY` — Supabase publishable anahtarı
- `CAKIROV_SUPABASE_SECRET_KEY` — Supabase secret anahtarı
- `CAKIROV_ADMIN_USER_ID` — yönetici hesabının Supabase kullanıcı UUID'si
- `CAKIROV_MFA_SETUP_CODE` — yalnızca ilk doğrulama kurulumu için rastgele, en az 24 karakterli gizli kod

Vercel Marketplace bağlantısı, ilk üç değer için eşdeğer
`SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY` ve `SUPABASE_SECRET_KEY`
değişkenlerini doldurur. Bu durumda yönetici UUID'si ve ilk kurulum kodu eklenir.

Yönetici, e-posta ve paroladan sonra kurulum kodunu girip QR kodunu doğrulama
uygulamasında tarar. İlk doğrulama tamamlanınca Supabase'de bu doğrulayıcı
yöneticiye bağlanır. Vercel'deki kurulum kodu daha sonra kaldırılabilir.
Sonraki girişlerde parola ve doğrulama uygulamasındaki kod gerekir.
Kayıtlı doğrulayıcının erişimi kaybolursa önce sahipliği Supabase panelinden
doğrulayın ve eski faktörü kaldırıp güvenilir faktör kaydını sıfırlayın.
Geliştirme modundaki içerikler veritabanına otomatik taşınmaz.
