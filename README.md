# Organic Green konkurs sayti

React 19, TypeScript, Vite, Supabase (Postgres), Motion, TanStack Query. Mijoz o'yinni boshlaydi, ism va raqam qoldiradi, sovg'a **bazada** tasodifiy tanlanadi, o'yin esa natijani ko'rsatadi.

- `/` konkurs sahifasi (o'zbek lotin, o'zbek kirill, rus). Til havolada ham berilishi mumkin: `/?lang=ru`
- `/admin` hisobot, Excel, sovg'alar, o'yin turi (baraban, 3 ta quti, nihol), konkursni ochish va yopish

## O'rnatish

1. Supabase > SQL Editor: avval `supabase/schema.sql`, keyin `supabase/seed.sql`.
2. Supabase > Authentication > Users > Add user: `admin@organicgreen.uz` va parol, "Auto Confirm User" yoqilgan bo'lsin. Saytga `admin` deb kiriladi.
3. SQL Editor: `insert into public.admins (user_id) select id from auth.users where email = 'admin@organicgreen.uz';`
4. Vercel loyihasida `VITE_SUPABASE_URL` va `VITE_SUPABASE_KEY` (publishable kalit) ni kiriting. `service_role` kalitini hech qachon yozmang.
5. Vercel > Domains: `konkurs.organicgreen.uz`. DNS'da Vercel ko'rsatgan CNAME yozuvini qo'shing.
6. `/admin` > Sozlamalar: o'yin turini tanlang va konkursni oching.

## Buyruqlar

```bash
npm install
cp .env.example .env.local   # qiymatlarni to'ldiring
npm run dev
npm test         # baza sxemasi xotiradagi Postgres'da, baraban matematikasi
npm run build
npm run demo     # bazasiz namuna: dist-demo.html
```

## Sovg'alar va ehtimol

Jami 135 ta (`supabase/seed.sql`). Og'irlik sovg'a soniga teng, qolgan soni kamaygan sari ehtimoli ham kamayadi, ya'ni har bir qolgan sovg'aning chiqish ehtimoli teng.

Hozir har bir ishtirokchi yutadi, 135 kishidan keyin sovg'alar tugaydi. Konkurs uzoqroq davom etsin desangiz, adminda "Keyingi safar" qatorini yoqing: og'irligi 135 bo'lsa, boshida taxminan har ikkinchi odam yutadi, 1215 bo'lsa har o'ninchi odam.

## Bilib qo'ying

- Bitta brauzer, bitta raqam va bitta ism-familiya bir marta qatnashadi (ism qoidasini Sozlamalarda o'chirish mumkin). Raqam SMS bilan tasdiqlanmaydi: sovg'ani berishdan oldin raqamga qo'ng'iroq qiling va kodni so'rang.
- Logotip hozircha SVG (`src/components/Logo.tsx`), rasmiy faylga almashtiriladi.
