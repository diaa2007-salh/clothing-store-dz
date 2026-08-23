"use client";

// src/components/checkout/CheckoutForm.tsx
//
// نموذج إتمام الطلب. بصمة الجهاز تُجمع بصمت في الخلفية عند فتح الصفحة (لا يشعر
// بها الزبون ولا تُعرض في الواجهة إطلاقًا) وتُرسل مخفية ضمن جسم الطلب.
//
// ⚠️ تعديل واحد فقط عن النسخة الأصلية: deliveryFee المعروض في OrderSummaryCard
// يتحقق الآن أيضًا من FREE_SHIPPING_THRESHOLD_DZD، حتى يطابق فعليًا ما يُطبَّق
// فعلاً في src/app/api/orders/route.ts — بدل عرض رسم توصيل لن يُحصَّل فعليًا.

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { CheckCircle2, Loader2, Minus, Plus, ShoppingBag, Trash2 } from "lucide-react";
import { useCartStore, selectCartTotal, type CartItem } from "@/store/cart-store";
import { collectDeviceSignals } from "@/lib/fingerprint";
import type { DeviceSignals } from "@/lib/anti-fraud/types";
import { WilayaSelect } from "./WilayaSelect";
import { CommuneSelect } from "./CommuneSelect";
import { FormField, fieldControlClass, fieldErrorControlClass } from "@/components/ui/form-field";
import { FREE_SHIPPING_THRESHOLD_DZD } from "@/lib/config/shop";

interface FormValues {
  firstName: string;
  lastName: string;
  phone: string;
  wilayaId: number | "";
  communeId: string;
  deliveryType: "HOME" | "DESK";
  address: string;
  notes: string;
}

const initialValues: FormValues = {
  firstName: "",
  lastName: "",
  phone: "",
  wilayaId: "",
  communeId: "",
  deliveryType: "HOME",
  address: "",
  notes: "",
};

interface ShippingRate {
  homeFee: number;
  deskFee: number;
  isDeskAvailable: boolean;
}

export function CheckoutForm() {
  const items = useCartStore((s) => s.items);
  const setQuantity = useCartStore((s) => s.setQuantity);
  const removeItem = useCartStore((s) => s.removeItem);
  const clearCart = useCartStore((s) => s.clear);
  const total = useCartStore(selectCartTotal);

  const [values, setValues] = useState<FormValues>(initialValues);
  const [errors, setErrors] = useState<Partial<Record<keyof FormValues, string>>>({});
  const [submitting, setSubmitting] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [shippingRate, setShippingRate] = useState<ShippingRate | null>(null);
  const [loadingRate, setLoadingRate] = useState(false);

  // أسعار الشحن بيانات يُعدِّلها الأدمن، فلا تُضمَّن ضمن حزمة الولايات/البلديات
  // الساكنة — تُجلب من الخادم فور اختيار الولاية. حماية بسيطة ضد سباق الطلبات
  // (Race Condition): لو بدّل الزبون الولاية بسرعة قبل عودة الطلب الأول، نتجاهل
  // أي استجابة لم تعد تطابق الولاية الحالية.
  useEffect(() => {
    if (values.wilayaId === "") {
      setShippingRate(null);
      return;
    }
    let cancelled = false;
    setLoadingRate(true);
    fetch(`/api/shipping-rate?wilayaId=${values.wilayaId}`)
      .then((res) => res.json())
      .then((data) => {
        if (cancelled) return;
        if (data?.success) {
          setShippingRate({ homeFee: data.homeFee, deskFee: data.deskFee, isDeskAvailable: data.isDeskAvailable });
        }
      })
      .catch(() => {
        if (!cancelled) setShippingRate(null);
      })
      .finally(() => {
        if (!cancelled) setLoadingRate(false);
      });
    return () => {
      cancelled = true;
    };
  }, [values.wilayaId]);

  // إن أصبح توصيل المكتب غير متوفر لولاية جديدة بينما كان مختارًا، نرجع تلقائيًا لتوصيل المنزل
  useEffect(() => {
    if (shippingRate && !shippingRate.isDeskAvailable && values.deliveryType === "DESK") {
      setValues((v) => ({ ...v, deliveryType: "HOME" }));
    }
  }, [shippingRate, values.deliveryType]);

  // تُجمع بصمة الجهاز في المتصفح فقط، بعد تركيب المكوّن، لأن هذه المكتبات
  // تعتمد على window/navigator/indexedDB ولا يمكن استخدامها خلال SSR أو عند
  // إنشاء صفحات ثابتة. نُخزّن Promise واحدًا في ref لتفادي إعادة الحساب في كل render.
  const deviceSignalsRef = useRef<Promise<DeviceSignals> | null>(null);
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (deviceSignalsRef.current === null) {
      deviceSignalsRef.current = collectDeviceSignals();
    }
    deviceSignalsRef.current?.catch(() => {
      /* fallback داخلي في collectDeviceSignals يتكفّل بالحالة الفاشلة */
    });
  }, []);

  const set = <K extends keyof FormValues>(key: K, value: FormValues[K]) => {
    setValues((v) => ({ ...v, [key]: value }));
    setErrors((e) => ({ ...e, [key]: undefined }));
  };

  function validate(): boolean {
    const next: Partial<Record<keyof FormValues, string>> = {};

    if (values.firstName.trim().length < 2) next.firstName = "الاسم قصير جدًا";
    if (values.lastName.trim().length < 2) next.lastName = "اللقب قصير جدًا";

    const phoneDigits = values.phone.replace(/\D/g, "");
    if (!/^0[5-7]\d{8}$/.test(phoneDigits)) {
      next.phone = "رقم هاتف جزائري غير صحيح (مثال: 0551234567)";
    }

    if (values.wilayaId === "") next.wilayaId = "اختر الولاية";
    if (!values.communeId) next.communeId = "اختر البلدية";

    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitError(null);

    if (items.length === 0) return;
    if (!validate()) return;

    setSubmitting(true);
    try {
      const device = await (deviceSignalsRef.current ?? collectDeviceSignals());

      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          firstName: values.firstName.trim(),
          lastName: values.lastName.trim(),
          phone: values.phone.replace(/\D/g, ""),
          wilayaId: values.wilayaId,
          communeId: values.communeId,
          deliveryType: values.deliveryType,
          address: values.address.trim() || undefined,
          notes: values.notes.trim() || undefined,
          items: items.map((i) => ({
            productId: i.productId,
            variantId: i.variantId,
            quantity: i.quantity,
          })),
          device: {
            fingerprint: device.fingerprint,
            fingerprintData: device.fingerprintData,
            isIncognito: device.isIncognito,
            isBrave: device.isBrave,
            isTor: device.isTor,
            isHeadless: device.isHeadless,
            timezone: device.timezone,
            language: device.language,
          },
        }),
      });

      const data = await res.json().catch(() => null);

      if (!res.ok || !data?.success) {
        setSubmitError(data?.message || "تعذّر إرسال الطلب، حاول مجددًا");
        setSubmitting(false);
        return;
      }

      // نفس مسار النجاح تمامًا سواء قَبِل النظام الطلب أو أخفاه للمراجعة —
      // الواجهة هنا لا "تعرف" الفرق أصلًا، فلا وجود لأي تسريب محتمل. نعرض
      // رسالة الخادم كما هي (مصدر وحيد للنص) بدل تكرارها في الواجهة أيضًا
      setSuccessMessage(data.message as string);
      clearCart();
    } catch {
      setSubmitError("تعذّر الاتصال بالخادم، تحقق من الاتصال وحاول مجددًا");
    } finally {
      setSubmitting(false);
    }
  }

  if (successMessage) {
    return <SuccessCard message={successMessage} />;
  }

  if (items.length === 0) {
    return <EmptyCart />;
  }

  const qualifiesForFreeShipping = FREE_SHIPPING_THRESHOLD_DZD !== null && total >= FREE_SHIPPING_THRESHOLD_DZD;

  return (
    <form onSubmit={handleSubmit} className="mx-auto grid max-w-4xl gap-6 p-4 md:grid-cols-5 md:p-8">
      {/* بيانات الزبون */}
      <div className="space-y-5 md:col-span-3">
        <h1 className="font-[family-name:var(--font-display)] text-2xl font-semibold text-ink-900 dark:text-ink-50">
          إتمام الطلب
        </h1>

        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="الاسم الأول" htmlFor="firstName" required error={errors.firstName}>
            <input
              id="firstName"
              value={values.firstName}
              onChange={(e) => set("firstName", e.target.value)}
              className={`${fieldControlClass} ${errors.firstName ? fieldErrorControlClass : ""}`}
              autoComplete="given-name"
            />
          </FormField>

          <FormField label="اللقب" htmlFor="lastName" required error={errors.lastName}>
            <input
              id="lastName"
              value={values.lastName}
              onChange={(e) => set("lastName", e.target.value)}
              className={`${fieldControlClass} ${errors.lastName ? fieldErrorControlClass : ""}`}
              autoComplete="family-name"
            />
          </FormField>
        </div>

        <FormField label="رقم الهاتف" htmlFor="phone" required error={errors.phone}>
          <input
            id="phone"
            type="tel"
            inputMode="tel"
            dir="ltr"
            placeholder="0551234567"
            value={values.phone}
            onChange={(e) => set("phone", e.target.value)}
            className={`${fieldControlClass} text-end ${errors.phone ? fieldErrorControlClass : ""}`}
            autoComplete="tel"
          />
        </FormField>

        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="الولاية" htmlFor="wilayaId" required error={errors.wilayaId}>
            <WilayaSelect
              id="wilayaId"
              value={values.wilayaId}
              hasError={Boolean(errors.wilayaId)}
              onChange={(wilayaId) => {
                set("wilayaId", wilayaId);
                set("communeId", ""); // تصفير البلدية عند تغيير الولاية
              }}
            />
          </FormField>

          <FormField label="البلدية" htmlFor="communeId" required error={errors.communeId}>
            <CommuneSelect
              id="communeId"
              wilayaId={values.wilayaId}
              value={values.communeId}
              hasError={Boolean(errors.communeId)}
              onChange={(communeId) => set("communeId", communeId)}
            />
          </FormField>
        </div>

        {values.wilayaId !== "" && (
          <FormField label="طريقة التوصيل" htmlFor="deliveryType" required>
            <DeliveryTypeSelector
              value={values.deliveryType}
              rate={shippingRate}
              loading={loadingRate}
              freeShipping={qualifiesForFreeShipping}
              onChange={(deliveryType) => set("deliveryType", deliveryType)}
            />
          </FormField>
        )}

        <FormField label="عنوان إضافي / أقرب معلَم (اختياري)" htmlFor="address">
          <input
            id="address"
            value={values.address}
            onChange={(e) => set("address", e.target.value)}
            className={fieldControlClass}
          />
        </FormField>

        <FormField label="ملاحظات (اختياري)" htmlFor="notes">
          <textarea
            id="notes"
            rows={3}
            value={values.notes}
            onChange={(e) => set("notes", e.target.value)}
            className={fieldControlClass}
          />
        </FormField>
      </div>

      {/* ملخص الطلب — بطاقة على شكل "بطاقة سعر" الملابس */}
      <div className="md:col-span-2">
        <OrderSummaryCard
          items={items}
          subtotal={total}
          deliveryFee={
            shippingRate
              ? qualifiesForFreeShipping
                ? 0
                : values.deliveryType === "DESK"
                  ? shippingRate.deskFee
                  : shippingRate.homeFee
              : null
          }
          onQuantityChange={(productId, variantId, q) => setQuantity(productId, variantId, q)}
          onRemove={(productId, variantId) => removeItem(productId, variantId)}
        />

        {submitError && (
          <p className="mt-3 rounded-lg bg-error-100 px-4 py-2.5 text-sm text-error-600" role="alert">
            {submitError}
          </p>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-ink-800 px-6 py-3.5
                     font-medium text-white transition-colors hover:bg-ink-700 disabled:opacity-60
                     dark:bg-gold-600 dark:text-ink-950 dark:hover:bg-gold-500"
        >
          {submitting ? (
            <>
              <Loader2 className="size-4 animate-spin" /> جارٍ إرسال الطلب...
            </>
          ) : (
            "تأكيد الطلب — الدفع عند الاستلام"
          )}
        </button>
      </div>
    </form>
  );
}

function OrderSummaryCard({
  items,
  subtotal,
  deliveryFee,
  onQuantityChange,
  onRemove,
}: {
  items: CartItem[];
  subtotal: number;
  deliveryFee: number | null;
  onQuantityChange: (productId: string, variantId: string | undefined, quantity: number) => void;
  onRemove: (productId: string, variantId?: string) => void;
}) {
  return (
    <div className="relative overflow-hidden rounded-2xl border border-ink-100 bg-white shadow-sm dark:border-ink-700 dark:bg-ink-900">
      {/* ثقب بطاقة السعر — عنصر التوقيع البصري لهذا القسم */}
      <div className="absolute -top-2.5 start-6 size-5 rounded-full border border-ink-100 bg-paper dark:border-ink-700 dark:bg-ink-950" />

      <div className="space-y-4 p-5 pt-7">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-ink-600 dark:text-ink-100">
          ملخص الطلب
        </h2>

        <ul className="space-y-3">
          {items.map((item) => (
            <li key={`${item.productId}-${item.variantId ?? ""}`} className="flex gap-3">
              <div className="flex-1">
                <p className="text-sm font-medium text-ink-900 dark:text-ink-50">{item.name}</p>
                {(item.size || item.color) && (
                  <p className="text-xs text-ink-600 dark:text-ink-100/70">
                    {[item.size, item.color].filter(Boolean).join(" · ")}
                  </p>
                )}
                <div className="mt-2 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onQuantityChange(item.productId, item.variantId, item.quantity - 1)}
                    className="flex size-7 items-center justify-center rounded-md border border-ink-100 text-ink-700 hover:bg-ink-50 dark:border-ink-700 dark:text-ink-100 dark:hover:bg-ink-800"
                    aria-label="إنقاص الكمية"
                  >
                    <Minus className="size-3.5" />
                  </button>
                  <span className="w-6 text-center text-sm ltr-nums">{item.quantity}</span>
                  <button
                    type="button"
                    onClick={() => onQuantityChange(item.productId, item.variantId, item.quantity + 1)}
                    className="flex size-7 items-center justify-center rounded-md border border-ink-100 text-ink-700 hover:bg-ink-50 dark:border-ink-700 dark:text-ink-100 dark:hover:bg-ink-800"
                    aria-label="زيادة الكمية"
                    disabled={item.stock !== undefined && item.quantity >= item.stock}
                  >
                    <Plus className="size-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onRemove(item.productId, item.variantId)}
                    className="ms-auto text-ink-600/60 hover:text-error-600"
                    aria-label="حذف من السلة"
                  >
                    <Trash2 className="size-4" />
                  </button>
                </div>
              </div>
              <span className="ltr-nums whitespace-nowrap text-sm font-medium text-ink-900 dark:text-ink-50">
                {(item.price * item.quantity).toLocaleString("en-US")} دج
              </span>
            </li>
          ))}
        </ul>

        <div className="border-t border-dashed border-ink-100 pt-4 dark:border-ink-700">
          <div className="flex items-center justify-between text-sm text-ink-600 dark:text-ink-100/70">
            <span>المجموع الفرعي</span>
            <span className="ltr-nums">{subtotal.toLocaleString("en-US")} دج</span>
          </div>
          <div className="mt-1 flex items-center justify-between text-sm text-ink-600 dark:text-ink-100/70">
            <span>التوصيل</span>
            <span className="ltr-nums">
              {deliveryFee === null
                ? "يُحدَّد حسب الولاية"
                : deliveryFee === 0
                  ? "مجاني 🎉"
                  : `${deliveryFee.toLocaleString("en-US")} دج`}
            </span>
          </div>
          <div className="mt-1 flex items-center justify-between text-base font-semibold text-ink-900 dark:text-ink-50">
            <span>المجموع</span>
            <span className="ltr-nums">{(subtotal + (deliveryFee ?? 0)).toLocaleString("en-US")} دج</span>
          </div>
        </div>
      </div>
    </div>
  );
}

function DeliveryTypeSelector({
  value,
  rate,
  loading,
  freeShipping,
  onChange,
}: {
  value: "HOME" | "DESK";
  rate: ShippingRate | null;
  loading: boolean;
  freeShipping: boolean;
  onChange: (type: "HOME" | "DESK") => void;
}) {
  return (
    <div className="grid gap-2 sm:grid-cols-2">
      <DeliveryOption
        label="توصيل للمنزل"
        fee={freeShipping ? 0 : rate?.homeFee}
        loading={loading}
        selected={value === "HOME"}
        onClick={() => onChange("HOME")}
      />
      <DeliveryOption
        label="توصيل لمكتب استلام"
        fee={freeShipping ? 0 : rate?.deskFee}
        loading={loading}
        disabled={rate !== null && !rate.isDeskAvailable}
        disabledNote={rate !== null && !rate.isDeskAvailable ? "غير متوفر لهذه الولاية" : undefined}
        selected={value === "DESK"}
        onClick={() => onChange("DESK")}
      />
    </div>
  );
}

function DeliveryOption({
  label,
  fee,
  loading,
  selected,
  disabled,
  disabledNote,
  onClick,
}: {
  label: string;
  fee?: number;
  loading: boolean;
  selected: boolean;
  disabled?: boolean;
  disabledNote?: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`rounded-xl border px-4 py-3 text-start transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
        selected
          ? "border-ink-800 bg-ink-50 dark:border-gold-600 dark:bg-ink-800"
          : "border-ink-100 hover:border-ink-300 dark:border-ink-700"
      }`}
    >
      <p className="text-sm font-medium text-ink-900 dark:text-ink-50">{label}</p>
      <p className="ltr-nums mt-0.5 text-xs text-ink-600 dark:text-ink-100/60">
        {loading ? "..." : disabledNote ? disabledNote : fee !== undefined ? (fee === 0 ? "مجاني 🎉" : `${fee.toLocaleString("en-US")} دج`) : "—"}
      </p>
    </button>
  );
}

function EmptyCart() {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center gap-3 px-4 py-24 text-center">
      <ShoppingBag className="size-10 text-ink-600/40" />
      <p className="font-medium text-ink-900 dark:text-ink-50">سلتك فارغة</p>
      <p className="text-sm text-ink-600 dark:text-ink-100/70">
        أضف منتجًا من المتجر أولًا قبل إتمام الطلب.
      </p>
      <Link
        href="/"
        className="mt-2 rounded-xl bg-ink-800 px-5 py-2.5 text-sm font-medium text-white hover:bg-ink-700 dark:bg-gold-600 dark:text-ink-950"
      >
        تصفّح المتجر
      </Link>
    </div>
  );
}

function SuccessCard({ message }: { message: string }) {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center gap-3 px-4 py-24 text-center">
      <CheckCircle2 className="size-12 text-success-600" />
      <h1 className="font-[family-name:var(--font-display)] text-xl font-semibold text-ink-900 dark:text-ink-50">
        {message}
      </h1>
      <p className="text-sm text-ink-600 dark:text-ink-100/70">
        الدفع عند الاستلام. سنتصل بك قريبًا لتأكيد التوصيل.
      </p>
      <Link
        href="/"
        className="mt-2 rounded-xl border border-ink-100 px-5 py-2.5 text-sm font-medium text-ink-800 hover:bg-ink-50 dark:border-ink-700 dark:text-ink-50 dark:hover:bg-ink-800"
      >
        متابعة التسوّق
      </Link>
    </div>
  );
}
