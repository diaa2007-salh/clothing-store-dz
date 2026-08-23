// src/app/api/orders/route.ts
//
// نقطة إنشاء الطلب الفعلية. الترتيب أدناه مقصود ومهم:
//
//  1) فحوصات "صحة البيانات" العادية (شكل الطلب، وجود المنتج، تطابق البلدية مع
//     الولاية، توفر المخزون) → تُعيد أخطاء واضحة صراحةً برمز HTTP مختلف (400).
//     هذه ليست تسريبًا أمنيًا: أي زبون حقيقي قد يقع في نفس الخطأ (منتج نفد
//     للتو، صفحة قديمة محفوظة...)، فلا داعي لإخفائها.
//
//  2) فحص محرك مكافحة الاحتيال (evaluateOrderRisk) → هذا وحده قراره يُخفى
//     تمامًا. الطلب المقبول (Order) والمخفي (ShadowOrder) يُنتجان بالضبط نفس
//     شكل الاستجابة، نفس رمز الحالة 200، بلا أي حقل يكشف الفرق بينهما.
//
// الخلط بين المرحلتين خطأ شائع: لو أُخفيت أخطاء المرحلة (1) أيضًا، لظهرت
// رسالة "نجاح" وهمية حتى لسلة بمنتج غير موجود، وهذا يُربك عملية التطوير
// والدعم بلا أي فائدة أمنية إضافية.
//
// ⚠️ تعديل واحد فقط عن النسخة الأصلية: حساب deliveryFee أصبح يتحقق من
// FREE_SHIPPING_THRESHOLD_DZD (src/lib/config/shop.ts) ويصفّر رسوم التوصيل
// تلقائيًا فوق تلك العتبة — حتى يطابق فعليًا ما يَعِد به شريط التقدّم في
// CartDrawer.tsx وملخص QuickOrderForm/CheckoutForm، بدل وعد بصري بلا تطبيق.

import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { evaluateOrderRisk } from "@/lib/anti-fraud";
import { isRateLimited } from "@/lib/rate-limit";
import { ANTI_FRAUD_CONFIG } from "@/lib/anti-fraud/config";
import { generateOrderNumber } from "@/lib/order-number";
import { isAntiFraudEnabled } from "@/lib/settings";
import { FREE_SHIPPING_THRESHOLD_DZD } from "@/lib/config/shop";

const orderRequestSchema = z.object({
  firstName: z.string().trim().min(2).max(50),
  lastName: z.string().trim().min(2).max(50),
  phone: z.string().trim().min(9).max(20),
  wilayaId: z.number().int().min(1).max(58),
  communeId: z.string().min(1),
  // اختياري لأن نموذج الـ Checkout الحالي (جولة سابقة) لا يعرض بعد خيار
  // منزل/مكتب — الافتراضي HOME يبقي الطلبات القديمة تعمل دون تغيير في الواجهة
  // حتى تُحدَّث لاحقًا. عندها فقط يحتاج الأمر إرسال هذا الحقل، بلا أي تعديل هنا.
  deliveryType: z.enum(["HOME", "DESK"]).default("HOME"),
  address: z.string().trim().max(255).optional(),
  notes: z.string().trim().max(500).optional(),
  items: z
    .array(
      z.object({
        productId: z.string().min(1),
        variantId: z.string().min(1).optional(),
        quantity: z.number().int().min(1).max(20),
      })
    )
    .min(1, "السلة فارغة")
    .max(30, "عدد كبير جدًا من العناصر في طلب واحد"),
  device: z.object({
    fingerprint: z.string().min(1),
    fingerprintData: z.record(z.string(), z.unknown()).optional(),
    isIncognito: z.boolean().optional(),
    isBrave: z.boolean().optional(),
    isTor: z.boolean().optional(),
    isHeadless: z.boolean().optional(),
    timezone: z.string().optional(),
    language: z.string().optional(),
  }),
});

type OrderRequest = z.infer<typeof orderRequestSchema>;

// الاستجابة الوحيدة لكل الحالات التي "تقبل" الطلب فعليًا (Order أو ShadowOrder) —
// دالة واحدة مركزية حتى يستحيل أن يختلف الشكل بين المسارين بالخطأ لاحقًا
function successResponse() {
  return NextResponse.json({
    success: true,
    message: "تم استلام طلبك بنجاح! سنتصل بك قريبًا لتأكيد الطلب.",
  });
}

export async function POST(request: NextRequest) {
  try {
    const ipAddress = getClientIp(request);
    const userAgent = request.headers.get("user-agent") ?? "";

    // محدِّد المعدّل: يُحسب هنا فقط (منطق HTTP/بنية تحتية)، ويُمرَّر كإشارة
    // واحدة ضمن عدة إشارات لمحرك القرار — لا يُرجع خطأ 429 مختلفًا، لأن ردًا
    // مختلفًا هنا بالذات هو بالضبط ما يسمح لسكربت آلي بمعرفة أنه اكتُشف
    const rateLimited = await isRateLimited(`order:${ipAddress}`, {
      windowMs: ANTI_FRAUD_CONFIG.RATE_LIMIT_WINDOW_MS,
      max: ANTI_FRAUD_CONFIG.RATE_LIMIT_MAX_REQUESTS,
    });

    const body = await request.json().catch(() => null);
    const parsed = orderRequestSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { success: false, message: "بيانات الطلب غير صحيحة", errors: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const data = parsed.data;

    // --- المرحلة 1أ: المنتجات + المخزون ---
    const priced = await resolveAndPriceItems(data.items);
    if (!priced.ok) {
      return NextResponse.json({ success: false, message: priced.message }, { status: 400 });
    }

    // --- المرحلة 1ب: الولاية والبلدية ---
    const location = await validateLocation(data.wilayaId, data.communeId);
    if (!location.ok) {
      return NextResponse.json({ success: false, message: location.message }, { status: 400 });
    }

    // --- المرحلة 1ج: نوع التوصيل (منزل/مكتب) — بعد التأكد من الولاية لأن
    // توفر "مكتب استلام" يختلف حسب الولاية ---
    if (data.deliveryType === "DESK" && !location.wilaya.isDeskAvailable) {
      return NextResponse.json(
        { success: false, message: "التوصيل لمكتب استلام غير متوفر لهذه الولاية حاليًا" },
        { status: 400 }
      );
    }

    const totalAmount = priced.items.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0);
    const itemsCount = priced.items.reduce((sum, i) => sum + i.quantity, 0);
    const baseDeliveryFee =
      data.deliveryType === "DESK" ? location.wilaya.deskFee : location.wilaya.homeFee;
    // توصيل مجاني تلقائيًا فوق العتبة المضبوطة في lib/config/shop.ts —
    // FREE_SHIPPING_THRESHOLD_DZD: null يُعطّل هذا بالكامل (يبقى baseDeliveryFee كما هو)
    const deliveryFee =
      FREE_SHIPPING_THRESHOLD_DZD !== null && totalAmount >= FREE_SHIPPING_THRESHOLD_DZD
        ? 0
        : baseDeliveryFee;

    // --- المرحلة 2: محرك مكافحة الاحتيال — من هنا فصاعدًا لا فروقات ظاهرة ---
    const antiFraudEnabled = await isAntiFraudEnabled();
    const risk = await evaluateOrderRisk({
      phone: data.phone,
      ipAddress,
      device: { ...data.device, userAgent },
      isRateLimited: rateLimited,
      enabled: antiFraudEnabled,
    });

    if (risk.decision === "SHADOW_BAN") {
      await prisma.shadowOrder.create({
        data: {
          firstName: data.firstName,
          lastName: data.lastName,
          phone: data.phone,
          phoneNormalized: risk.phoneNormalized,
          wilayaId: data.wilayaId,
          communeId: data.communeId,
          address: data.address,
          notes: data.notes,
          totalAmount,
          deliveryType: data.deliveryType,
          ipAddress,
          userAgent,
          deviceFingerprint: data.device.fingerprint,
          fingerprintData: (data.device.fingerprintData || {}) as any,
          isVpnOrProxy: risk.ip.isVpnOrProxy,
          isDatacenterIp: risk.ip.isDatacenter,
          ipCountry: risk.ip.country,
          browserFlags: buildBrowserFlags(data.device),
          riskScore: risk.riskScore,
          reasons: risk.reasons,
          reasonDetails: risk.reasonDetails,
          items: {
            create: priced.items.map(({ productId, variantId, quantity, unitPrice }) => ({
              productId,
              variantId,
              quantity,
              unitPrice,
            })),
          },
        },
      });

      return successResponse();
    }

    // --- طلب نظيف: يُحفظ في الجدول الحقيقي ---
    // ملاحظة تصميم متعمَّدة: لا يُخصَم المخزون هنا. طلبات COD كثير منها لا
    // يُؤكَّد (لا رد، رفض عند التسليم...)، فخصم المخزون فور "PENDING" يُجمّد
    // بضاعة حقيقية دون داعٍ. الخصم الفعلي يحدث عند تأكيد الطلب من لوحة
    // الإدارة (status → CONFIRMED) في خطوة قادمة، لا هنا.
    await prisma.order.create({
      data: {
        orderNumber: generateOrderNumber(),
        firstName: data.firstName,
        lastName: data.lastName,
        phone: data.phone,
        phoneNormalized: risk.phoneNormalized,
        wilayaId: data.wilayaId,
        communeId: data.communeId,
        address: data.address,
        notes: data.notes,
        itemsCount,
        totalAmount,
        deliveryType: data.deliveryType,
        deliveryFee,
        ipAddress,
        userAgent,
        deviceFingerprint: data.device.fingerprint,
        fingerprintData: (data.device.fingerprintData || {}) as any,
        riskScore: risk.riskScore,
        items: {
          create: priced.items.map(({ productId, variantId, quantity, unitPrice }) => ({
            productId,
            variantId,
            quantity,
            unitPrice,
          })),
        },
      },
    });

    // عداد المبيعات فقط (وليس المخزون) — "best effort"، فشله لا يُفشل الطلب
    void Promise.all(
      priced.items.map((i) =>
        prisma.product.update({
          where: { id: i.productId },
          data: { salesCount: { increment: i.quantity } },
        })
      )
    ).catch((err) => console.error("[orders] فشل تحديث عداد المبيعات:", err));

    return successResponse();
  } catch (error) {
    console.error("[orders] خطأ غير متوقع:", error);
    return NextResponse.json(
      { success: false, message: "حدث خطأ، حاول مجددًا" },
      { status: 500 }
    );
  }
}

// =============================================================================
// دوال مساعدة
// =============================================================================

interface PricedItem {
  productId: string;
  variantId?: string;
  quantity: number;
  unitPrice: number;
}

type ResolveResult = { ok: true; items: PricedItem[] } | { ok: false; message: string };

/** يجلب المنتجات من قاعدة البيانات (لا يثق بالسعر المُرسل من العميل أبدًا)،
 * يتحقق من نشاطها، ومن توفر المخزون الكافي إن كان للعنصر مقاس/لون محدَّد. */
async function resolveAndPriceItems(items: OrderRequest["items"]): Promise<ResolveResult> {
  const products = await prisma.product.findMany({
    where: { id: { in: items.map((i) => i.productId) }, isActive: true },
    include: { variants: true },
  });

  const priced: PricedItem[] = [];

  for (const item of items) {
    const product = products.find((p) => p.id === item.productId);
    if (!product) {
      return { ok: false, message: "أحد المنتجات لم يعد متوفرًا" };
    }

    if (item.variantId) {
      const variant = product.variants.find((v) => v.id === item.variantId);
      if (!variant) {
        return { ok: false, message: `المقاس/اللون المختار لـ "${product.name}" غير متوفر` };
      }
      if (variant.stock < item.quantity) {
        return { ok: false, message: `الكمية المطلوبة من "${product.name}" غير متوفرة حاليًا` };
      }
    }

    priced.push({
      productId: item.productId,
      variantId: item.variantId,
      quantity: item.quantity,
      unitPrice: Number(product.price),
    });
  }

  return { ok: true, items: priced };
}

type LocationResult =
  | { ok: true; wilaya: { id: number; homeFee: number; deskFee: number; isDeskAvailable: boolean } }
  | { ok: false; message: string };

/** يتحقق أن الولاية موجودة وأن البلدية تتبع فعليًا لنفس الولاية المُرسلة —
 * وليس فقط أنها بلدية موجودة في مكان ما (خطأ سهل الحدوث لو أُهمل هذا الفحص). */
async function validateLocation(wilayaId: number, communeId: string): Promise<LocationResult> {
  const [wilaya, commune] = await Promise.all([
    prisma.wilaya.findUnique({ where: { id: wilayaId }, include: { shippingRate: true } }),
    prisma.commune.findUnique({ where: { id: communeId } }),
  ]);

  if (!wilaya) {
    return { ok: false, message: "الولاية المختارة غير صحيحة" };
  }
  if (!commune || commune.wilayaId !== wilayaId) {
    return { ok: false, message: "البلدية المختارة لا تطابق الولاية المختارة" };
  }

  return {
    ok: true,
    wilaya: {
      id: wilaya.id,
      // لا سعر توصيل مضبوطًا بعد لهذه الولاية (لم يُهيّئه الأدمن) → صفر بدل
      // فشل الطلب بالكامل؛ يظهر بوضوح في لوحة الإدارة ليصلحه لاحقًا
      homeFee: Number(wilaya.shippingRate?.homeFee ?? 0),
      deskFee: Number(wilaya.shippingRate?.deskFee ?? 0),
      isDeskAvailable: wilaya.shippingRate?.isDeskAvailable ?? false,
    },
  };
}

function getClientIp(request: NextRequest): string {
  const forwardedFor = request.headers.get("x-forwarded-for");
  if (forwardedFor) return forwardedFor.split(",")[0].trim();
  return request.headers.get("x-real-ip") ?? "0.0.0.0";
}

function buildBrowserFlags(device: OrderRequest["device"]): string[] {
  const flags: string[] = [];
  if (device.isIncognito) flags.push("INCOGNITO");
  if (device.isBrave) flags.push("BRAVE");
  if (device.isTor) flags.push("TOR");
  if (device.isHeadless) flags.push("HEADLESS");
  return flags;
}
