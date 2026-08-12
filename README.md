# متجر الملابس — الجزائر

متجر إلكتروني متكامل للملابس (رجالي/نسائي) بواجهة عربية RTL، مبني بـ Next.js 16
App Router و TypeScript و Tailwind CSS v4 و Prisma ORM v7 و PostgreSQL، مع محرك
مدمج لمكافحة الاحتيال والطلبات الوهمية (Anti-Fraud & Shadow Banning).

## المكدس التقني

- **Framework:** Next.js 16 (App Router، Server Components + Server Actions)
- **اللغة:** TypeScript
- **التصميم:** Tailwind CSS v4 (تهيئة كاملة داخل CSS، RTL افتراضيًا، وضع داكن)
- **قاعدة البيانات:** PostgreSQL عبر Prisma ORM v7 (Rust-free client + Driver Adapter)
- **الحالة:** Zustand (سلة المشتريات)
- **المصادقة:** جلسات JWT موقَّعة (jose) + bcryptjs، بلا مكتبة خارجية كاملة

## البدء السريع

```bash
# 1) التثبيت
npm install

# 2) البيئة — انسخ .env.example إلى .env واملأ القيم
cp .env.example .env
# على الأقل اضبطوا DATABASE_URL و AUTH_SECRET (openssl rand -base64 32)

# 3) قاعدة البيانات
npx prisma migrate dev --name init
npx prisma db seed

# 4) التشغيل
npm run dev
```

افتح `http://localhost:3000` للمتجر، و `http://localhost:3000/admin/login` للوحة
الإدارة (البريد `admin@store.dz`، كلمة المرور من متغيّر `ADMIN_INITIAL_PASSWORD`
في `.env` أو `ChangeMe123!` افتراضيًا — **غيّروها فورًا** من `/admin/settings`
بعد أول دخول).

## بنية المشروع (ملخّص)

```
src/
├── app/
│   ├── (shop)/          # المتجر العام: الرئيسية، رجالي/نسائي، تفاصيل منتج، Checkout
│   ├── admin/            # لوحة الإدارة (login + (protected) محمية بالمصادقة)
│   └── api/               # نقاط API: إنشاء الطلب، سعر التوصيل
├── components/
│   ├── shop/               # Header، CartDrawer، ProductCard، فلترة التصفح...
│   ├── admin/               # عناصر لوحة التحكم المشتركة
│   ├── checkout/             # نموذج إتمام الطلب + قوائم الولايات/البلديات
│   └── ui/                    # عناصر عامة (Pagination، حقول النماذج)
├── lib/
│   ├── anti-fraud/              # محرك تقييم المخاطر (evaluateOrderRisk)
│   ├── fingerprint/              # جمع بصمة الجهاز (المتصفح فقط)
│   ├── data/                      # بيانات الـ58 ولاية + 1541 بلدية (حقيقية)
│   ├── auth.ts / session.ts        # الجلسات والمصادقة
│   ├── prisma.ts, rate-limit.ts,     # ...
│   └── settings.ts, upload.ts, slugify.ts, order-number.ts
├── proxy.ts                # حماية /admin (بديل middleware.ts في Next 16)
└── store/cart-store.ts     # سلة Zustand (في الذاكرة، بلا localStorage)

prisma/
├── schema.prisma          # المخطط الكامل (13 نموذجًا)
├── seed.ts                 # تعبئة كاملة (إدارة، مواقع، أسعار شحن، كتالوج تجريبي)
└── seed-data/catalog.ts     # بيانات المنتجات/الفئات التجريبية
```

## كيف يعمل نظام مكافحة الاحتيال (خلاصة)

كل طلب يمر بمرحلتين منفصلتين تمامًا في `src/app/api/orders/route.ts`:

1. **تحقق بيانات عادي** (منتج موجود، مخزون كافٍ، بلدية تطابق الولاية) → خطأ
   صريح لو فشل. هذه ليست معلومات حسّاسة؛ أي زبون حقيقي قد يقع فيها.
2. **محرك المخاطر** (`evaluateOrderRisk` في `lib/anti-fraud/`) → يجمع نقاطًا من
   عدة إشارات (تكرار الهاتف/الجهاز خلال 168 ساعة، VPN/Proxy، بصمة جهاز مفقودة،
   معدّل طلبات غير طبيعي...). فوق عتبة معيّنة (`config.ts`) يتحوّل القرار إلى
   **Shadow Ban**: يُحفظ الطلب في جدول `ShadowOrder` المنفصل تمامًا عن `Order`،
   ويرى الزبون **نفس رسالة النجاح بالضبط** دون أي فرق قابل للملاحظة برمجيًا.

مراجعة الطلبات المخفية تتم يدويًا من `/admin/shadow-orders` — كل قرار (تأكيد
احتيال / طلب حقيقي فعليًا / تجاهل) موثَّق مع إمكانية إضافة الهاتف والجهاز لقائمة
سوداء دائمة تلقائيًا.

## ملاحظات وقيود مهمة يجب معرفتها

- **رفع صور المنتجات**: يستعمل Vercel Blob تلقائيًا إن وُجد `BLOB_READ_WRITE_TOKEN`،
  ويتراجع للتخزين المحلي (`public/uploads/products/`) بدونه — مناسب فقط للتطوير
  المحلي (لن يعمل على أي استضافة Serverless). راجعوا قسم "النشر على Vercel" أدناه.
- **محدِّد المعدّل** (`src/lib/rate-limit.ts`) يستعمل Upstash Redis تلقائيًا إن
  وُجدت بيانات الاعتماد، ويتراجع لحل في الذاكرة بدونها (كافٍ للتطوير المحلي فقط
  — غير موثوق عبر عدة مثيلات Serverless متوازية).
- **أسعار التوصيل مبدئية موحّدة** لكل الولايات (600 دج منزل / 400 دج مكتب) عند
  التعبئة الأولى — عدّلوها من `/admin/settings` قبل الإطلاق الفعلي.
- **عدد ولايات الجزائر تغيّر رسميًا إلى 69** في يونيو 2026 (القانون 06-26)،
  بفترة انتقالية حتى نهاية 2026. هذا المشروع يستعمل نظام الـ58 ولاية الكلاسيكي
  (الأرجح تشغيليًا خلال الفترة الانتقالية مع أغلب شركات التوصيل) — التحويل
  لاحقًا هو تحديث بيانات فقط في `src/lib/data/`، لا يمسّ `schema.prisma`.
- **بيانات الفئات/المنتجات في seed.ts تجريبية بالكامل** (28 منتجًا، صور
  placeholder من Lorem Picsum) — للاختبار المحلي فقط.
- Prisma v7 يتطلب `npx prisma generate` يدويًا بعد أي تعديل على `schema.prisma`
  (`migrate dev`/`db push` لم يعودا يُشغّلانه تلقائيًا).

## الأوامر المفيدة

| الأمر | الوصف |
|---|---|
| `npm run dev` | تشغيل خادم التطوير |
| `npm run build` | بناء نسخة الإنتاج |
| `npm run db:migrate` | إنشاء/تطبيق Migration جديدة |
| `npm run db:seed` | إعادة تعبئة البيانات (آمن لإعادة التشغيل — `skipDuplicates`) |
| `npm run db:studio` | فتح Prisma Studio لتصفّح القاعدة مباشرة |

## النشر على Vercel

الكود جاهز تقنيًا للنشر (Vercel Blob للصور، Upstash للـ Rate Limiting، Prisma
بـ Driver Adapter متوافق مع Serverless). لا يمكن لأداة الذكاء الاصطناعي التي
ولّدت هذا المشروع إنشاء مستودع GitHub أو رفع الكود أو ربطه بحساب Vercel
مباشرة — هذه خطوات تتطلب حساباتكم الخاصة. الخطوات التالية تُنفَّذ يدويًا
(10-15 دقيقة تقريبًا)، بترتيب مهم:

### 1) رفع الكود إلى GitHub

أنشئوا مستودعًا جديدًا فارغًا (بلا README أو .gitignore تلقائي) من
[github.com/new](https://github.com/new)، ثم من داخل مجلد المشروع:

```bash
git init
git add .
git commit -m "Initial commit"
git branch -M main
git remote add origin https://github.com/USERNAME/REPO_NAME.git
git push -u origin main
```

(بديل أسرع لو لديكم GitHub CLI: `gh repo create REPO_NAME --private --source=. --push`)

### 2) قاعدة بيانات PostgreSQL

أي مزوّد يعمل، لكن **Neon** أو **Supabase** يُنصح بهما تحديدًا لأنهما يوفّران
رابط اتصال "Pooled" جاهزًا — ضروري لأن دوال Vercel Serverless قد تفتح عشرات
الاتصالات المتزامنة، والرابط المباشر العادي ينفد اتصالاته بسرعة تحت الحمل.
انسخوا رابط الـ pooled connection string، لا الرابط المباشر.

يمكنكم أيضًا إنشاء قاعدة Postgres مباشرة من تبويب **Storage** بلوحة Vercel
(مبنية على Neon أيضًا) — الأبسط لأن الرابط يُضاف تلقائيًا لمتغيّرات البيئة.

### 3) استيراد المشروع في Vercel

[vercel.com/new](https://vercel.com/new) ← اختاروا مستودع GitHub الذي رفعتموه
← Vercel يكتشف Next.js تلقائيًا، لا إعدادات بناء يدوية مطلوبة.

### 4) متغيّرات البيئة

في شاشة الاستيراد (أو لاحقًا من Settings → Environment Variables) أضيفوا كل
متغيّر من `.env.example`. الأهم:

- `DATABASE_URL` — رابط الـ pooled من الخطوة 2
- `AUTH_SECRET` — سلسلة عشوائية طويلة جديدة (لا تُعيدوا استعمال أي قيمة تطوير محلي)
- `ADMIN_INITIAL_PASSWORD` — كلمة مرور أولى قوية (يُستعمل فقط عند أول `db seed`)

اختياري لكن يُنصح به بشدة للإنتاج الفعلي:
- `BLOB_READ_WRITE_TOKEN` — من تبويب Storage → Create → Blob (يُضاف تلقائيًا لو
  أنشأتموه من هناك، بدونه يفشل رفع الصور بصمت في الإنتاج)
- `UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN` — من تبويب Storage →
  Create → Upstash Redis (بدونهما محدِّد المعدّل يعمل جزئيًا فقط، دون تعطّل)
- `IPQS_API_KEY` — لتفعيل فحص VPN/Proxy الفعلي (بدونه يُتجاوز بأمان)

اضغطوا **Deploy**.

### 5) تهيئة قاعدة البيانات الأولى

بعد نجاح أول Deploy، شغّلوا هذا **من جهازكم محليًا** (لا يوجد وصول Shell مباشر
لخوادم Vercel) موجّهًا لقاعدة بيانات الإنتاج:

```bash
# اضبطوا DATABASE_URL في .env محليًا على رابط قاعدة بيانات الإنتاج نفسها مؤقتًا
npx prisma migrate deploy
npx prisma db seed
```

`migrate deploy` (وليس `migrate dev`) هو الأمر الصحيح للإنتاج — يطبّق
Migrations الموجودة دون محاولة إنشاء ملفات جديدة تفاعليًا.

### 6) تحقق أخير

افتحوا رابط النشر: الصفحة الرئيسية يجب أن تعرض المنتجات التجريبية الـ28، و
`/admin/login` يجب أن يقبل بيانات الدخول من الخطوة 5. جرّبوا طلبًا كاملاً من
`/checkout` للتأكد أن رفع الصور والدفع يعملان، ثم راجعوا `/admin/shadow-orders`
و`/admin/orders` للتأكد من وصول الطلب التجريبي.

بعدها، أي `git push` جديد على الفرع الرئيسي يُنشر تلقائيًا — لا خطوات يدوية
متكررة.
