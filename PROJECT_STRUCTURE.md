# هيكل المشروع — متجر الملابس (الجزائر)

> **تحديث:** صفحة الـ Checkout الكاملة + بصمة الجهاز + بيانات الـ58 ولاية/1541
> بلدية سُلِّمت الآن (محدَّدة بـ ✅ أدناه). فروقات مهمة اكتُشفت أثناء البناء
> موضّحة في نهاية الملف: تغيير عدد ولايات الجزائر إلى 69، و Tailwind CSS v4.

يعتمد على مجلد `src/` + مسار استيراد مختصر `@/*` → `./src/*`.
تم تحديث الاصطلاحات هنا لتطابق **Next.js 16** و **Prisma ORM v7** (أغسطس 2026) —
الفروقات الجوهرية عن الإصدارات الأقدم موضّحة في الملاحظات أسفل الشجرة.

```
clothing-store/
├── prisma/
│   ├── schema.prisma              # ✅ تم تسليمه
│   ├── seed.ts                    # ✅ هيكل أولي — القائمة الكاملة للولايات/البلديات لاحقًا
│   ├── migrations/                 # يُنشئها Prisma تلقائيًا (prisma migrate dev)
│   └── data/
│       └── algeria-locations.json  # 🔜 58 ولاية + بلدياتها — خطوة "تعبئة البيانات"
│
├── prisma.config.ts                # ✅ تم تسليمه — إعدادات CLI + رابط قاعدة البيانات (Prisma v7)
│
├── src/
│   ├── generated/
│   │   └── prisma/                 # ⚙️ يُولَّد تلقائيًا بأمر `prisma generate` — لا يُعدَّل يدويًا، أضِفه لـ .gitignore
│   │
│   ├── proxy.ts                    # حماية /admin (فحص وجود جلسة) + قراءة IP — بديل middleware.ts في Next 16
│   │
│   ├── app/
│   │   ├── layout.tsx               # ✅ RTL (dir="rtl" lang="ar") + ThemeProvider + خطوط عربية مُحسَّنة
│   │   ├── globals.css              # ✅ Tailwind v4 (CSS-first) + رموز التصميم + متغيّر dark اليدوي
│   │   ├── page.tsx                 # الصفحة الرئيسية
│   │   │
│   │   ├── (shop)/                  # Route Group للمتجر العام (لا يؤثر على الرابط)
│   │   │   ├── men/
│   │   │   │   ├── page.tsx         # كل تصنيفات الرجالي
│   │   │   │   └── [subcategory]/page.tsx   # رجالي/قمصان مثلًا
│   │   │   ├── women/
│   │   │   │   ├── page.tsx
│   │   │   │   └── [subcategory]/page.tsx
│   │   │   ├── product/[slug]/page.tsx      # تفاصيل المنتج — 🔜 يملأ سلة Zustand بزر "اطلب الآن"
│   │   │   └── checkout/
│   │   │       └── page.tsx                  # ✅ نموذج إتمام الطلب (حالة النجاح داخل النموذج، بدون توجيه لصفحة منفصلة)
│   │   │
│   │   ├── admin/
│   │   │   ├── layout.tsx           # فحص الصلاحية (role) الفعلي عبر Prisma — وليس في proxy.ts
│   │   │   ├── login/page.tsx
│   │   │   ├── page.tsx             # لوحة إحصائيات سريعة
│   │   │   ├── products/{page.tsx, new/page.tsx, [id]/page.tsx}
│   │   │   ├── categories/page.tsx
│   │   │   ├── orders/{page.tsx, [id]/page.tsx}
│   │   │   └── shadow-orders/{page.tsx, [id]/page.tsx}   # ✅ الجدول الخاص بالطلبات المخفية
│   │   │
│   │   └── api/
│   │       ├── orders/route.ts       # ✅ تم تسليمه كمثال تكاملي (POST) — يستدعي anti-fraud
│   │       ├── locations/
│   │       │   ├── wilayas/route.ts
│   │       │   └── communes/route.ts # ?wilayaId=xx
│   │       ├── admin/
│   │       │   └── shadow-orders/[id]/route.ts   # PATCH: مراجعة الطلب المخفي يدويًا
│   │       └── auth/[...nextauth]/route.ts (أو مسار مخصص لمصادقة الإدارة)
│   │
│   ├── components/
│   │   ├── ui/
│   │   │   └── form-field.tsx    # ✅ غلاف Label/Error موحّد لكل حقول النموذج
│   │   ├── shop/           # ProductCard, CategoryFilter, GenderTabs... 🔜
│   │   ├── checkout/
│   │   │   ├── CheckoutForm.tsx   # ✅ المكوّن الرئيسي (عميل) — يجمع كل شيء
│   │   │   ├── WilayaSelect.tsx   # ✅ الـ58 ولاية، مضمَّنة بالكامل بلا طلب شبكي
│   │   │   └── CommuneSelect.tsx  # ✅ يتصفّى حسب الولاية من نفس حزمة البيانات
│   │   └── admin/           # DataTable, ProductForm, ShadowOrderReviewCard 🔜
│   │
│   ├── lib/
│   │   ├── prisma.ts                 # ✅ Prisma Client (Driver Adapter لـ v7)
│   │   ├── anti-fraud/                # ✅ تم تسليمه بالكامل
│   │   │   ├── index.ts                # evaluateOrderRisk() — نقطة الدخول
│   │   │   ├── config.ts               # العتبات والأوزان
│   │   │   ├── phone.ts                # تطبيع رقم الهاتف الجزائري
│   │   │   ├── duplicate-check.ts      # فحص التكرار (168 ساعة) + القائمة السوداء
│   │   │   ├── ip-intelligence.ts      # فحص VPN/Proxy/Datacenter
│   │   │   └── types.ts
│   │   ├── fingerprint/                # ✅ تم تسليمه بالكامل — يعمل في المتصفح فقط
│   │   │   ├── index.ts                # collectDeviceSignals() — نقطة الدخول
│   │   │   ├── detect-tor.ts           # كشف Tor الاحتمالي (letterboxing + UTC)
│   │   │   └── detect-headless.ts      # كشف متصفح آلي (Puppeteer/Playwright)
│   │   ├── data/
│   │   │   ├── algeria-wilayas.json    # ✅ الـ58 ولاية (نفس مصدر seed.ts والواجهة)
│   │   │   └── algeria-communes.json   # ✅ الـ1541 بلدية
│   │   ├── validators/                 # مخططات Zod (نموذج مثال داخل app/api/orders/route.ts)
│   │   └── utils.ts
│   │
│   └── store/
│       └── cart-store.ts        # ✅ Zustand — سلة بسيطة في الذاكرة (بدون localStorage عمدًا)
│
├── public/images/
├── .env.example                  # ✅ تم تسليمه
├── tsconfig.json                 # يحتاج: "paths": { "@/*": ["./src/*"] }
├── next.config.ts
├── tailwind.config.ts
└── package.json
```

## ملاحظات مهمة (Next.js 16 / Prisma v7)

- **`proxy.ts` بدل `middleware.ts`**: بداية من Next.js 16 تم تغيير اسم الملف والدالة
  المُصدَّرة (`middleware` → `proxy`). الملف القديم لا يزال يعمل لكنه مهجور
  (Deprecated) ويُصدر تحذيرًا. يُفضَّل إبقاء `proxy.ts` "خفيفًا" (تحقق من وجود
  الكوكيز/التوكن وإعادة توجيه فقط) — فحوصات الصلاحية الفعلية عبر Prisma (مثل "هل
  هذا الأدمن ما زال Active؟") تبقى داخل `app/admin/layout.tsx` (Server Component)
  وليس داخل proxy.ts.
- **`src/generated/prisma/`**: عميل Prisma لم يعد يُولَّد داخل `node_modules`
  بداية من v7 (Rust-free client)، بل في المسار الذي تحدده أنت عبر `output` في
  `schema.prisma`. يجب إضافته إلى `.gitignore`.
- **رابط قاعدة البيانات** لم يعد يُكتب داخل `schema.prisma`، بل في `prisma.config.ts`.
- بعد أي تعديل على `schema.prisma`، شغّل `npx prisma generate` يدويًا — `migrate dev`
  و `db push` لم يعودا يُشغّلانه تلقائيًا في v7.
- **Tailwind CSS v4**: لا يوجد `tailwind.config.js` افتراضيًا — التهيئة (الألوان،
  الخطوط، وضع الدارك) أصبحت داخل `globals.css` عبر `@theme` و `@custom-variant`.
  ملف الـ globals.css المُسلَّم هنا يفترض هذا (راجع تعليقاته).
- **⚠️ عدد ولايات الجزائر تغيّر إلى 69 قانونيًا في يونيو 2026** (القانون 06-26)،
  بفترة انتقالية للصلاحيات حتى 31 ديسمبر 2026. البيانات المُسلَّمة هنا (58 ولاية)
  تطابق طلبكم الأصلي وهي الأرجح تشغيليًا خلال الفترة الانتقالية (أغلب شركات
  التوصيل الجزائرية لم تُحدِّث أنظمتها بعد على الأرجح)، لكن يجدر التأكد من شركة
  التوصيل التي ستتعاملون معها قبل الإطلاق. التحويل لاحقًا لنظام الـ69 هو تحديث
  بيانات فقط في `src/lib/data/` (لا يمسّ `schema.prisma` ولا كود الواجهة).

## التثبيت (الحزم المستعملة في الملفات المُسلَّمة)

```bash
npx create-next-app@latest clothing-store --typescript --tailwind --app --src-dir --import-alias "@/*"
cd clothing-store

npm install prisma --save-dev
npm install @prisma/client @prisma/adapter-pg pg zod dotenv
npm install --save-dev tsx @types/pg

# للـ Checkout + بصمة الجهاز + الواجهة:
npm install zustand lucide-react next-themes
npm install @fingerprintjs/fingerprintjs detectincognitojs

# ثم انسخ الملفات المُسلَّمة لمكانها (لاحظ: src/app/globals.css يستبدل الملف
# الذي أنشأه create-next-app تلقائيًا، لا يُضاف بجانبه)، اضبط DATABASE_URL في .env، ثم:
npx prisma generate
npx prisma migrate dev --name init
npx prisma db seed
npm run dev   # افتح /checkout — السلة فارغة حتى تُبنى صفحة المنتج (خطوة قادمة)
```

## عن نموذج بيانات الطلب المُختار

المواصفات ذكرت "عدد القطع" كحقل ضمن نموذج الـ Checkout، وهو نمط شائع في متاجر
الجزائر (طلب مباشر لمنتج واحد بكمية). المخطط المُسلَّم يدعم هذا مباشرة، لكنه
مبني كعلاقة `Order → OrderItem[]` بدل حقل ثابت، لأنها **أشمل ولا تُفقِد أي
مرونة**: لو أردتم لاحقًا سلة تضم عدة منتجات مختلفة في طلب واحد، لا حاجة لأي
تعديل بالمخطط — فقط تُنشئ الواجهة أكثر من `OrderItem`. إن كان تصوّركم "منتج
واحد فقط لكل طلب" فهذا يعمل تمامًا بنفس الطريقة (عنصر واحد في المصفوفة).
