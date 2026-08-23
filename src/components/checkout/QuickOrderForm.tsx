"use client";

// src/components/checkout/QuickOrderForm.tsx
//
// نسخة "طلب سريع" لمنتج واحد — تُستدعى من AddToCartPanel عند الضغط على
// "اشترِ الآن". تستعمل نفس /api/orders و نفس مكوّنات الولاية/البلدية
// الموجودة عندكم، عبر useOrderSubmit المشترك.

import { CheckCircle2, Loader2 } from "lucide-react";
import { useOrderSubmit } from "./useOrderSubmit";
import { WilayaSelect } from "./WilayaSelect";
import { CommuneSelect } from "./CommuneSelect";
import { FormField, fieldControlClass, fieldErrorControlClass } from "@/components/ui/form-field";
import { FREE_SHIPPING_THRESHOLD_DZD } from "@/lib/config/shop";

export function QuickOrderForm({
  productId,
  variantId,
  quantity,
  unitPrice,
}: {
  productId: string;
  variantId?: string;
  quantity: number;
  unitPrice: number;
}) {
  const { values, set, errors, submitting, successMessage, submitError, shippingRate, loadingRate, submit } =
    useOrderSubmit();

  if (successMessage) {
    return (
      <div className="flex flex-col items-center gap-2 rounded-2xl border border-success-600/30 bg-success-100 p-6 text-center dark:border-success-600/40 dark:bg-success-600/10">
        <CheckCircle2 className="size-8 text-success-600" />
        <p className="font-medium text-ink-900 dark:text-ink-50">{successMessage}</p>
        <p className="text-sm text-ink-600 dark:text-ink-100/70">
          الدفع عند الاستلام — سنتصل بك قريبًا لتأكيد الطلب.
        </p>
      </div>
    );
  }

  const subtotal = unitPrice * quantity;
  const qualifiesForFreeShipping = FREE_SHIPPING_THRESHOLD_DZD !== null && subtotal >= FREE_SHIPPING_THRESHOLD_DZD;
  const deliveryFee = qualifiesForFreeShipping
    ? 0
    : shippingRate
      ? values.deliveryType === "DESK"
        ? shippingRate.deskFee
        : shippingRate.homeFee
      : 0;
  const total = subtotal + deliveryFee;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    await submit([{ productId, variantId, quantity }]);
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-4 rounded-2xl border border-ink-100 bg-white p-4 dark:border-ink-700 dark:bg-ink-900"
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <FormField label="الاسم الأول" htmlFor="qo-firstName" required error={errors.firstName}>
          <input
            id="qo-firstName"
            value={values.firstName}
            onChange={(e) => set("firstName", e.target.value)}
            className={`${fieldControlClass} ${errors.firstName ? fieldErrorControlClass : ""}`}
            autoComplete="given-name"
          />
        </FormField>
        <FormField label="اللقب" htmlFor="qo-lastName" required error={errors.lastName}>
          <input
            id="qo-lastName"
            value={values.lastName}
            onChange={(e) => set("lastName", e.target.value)}
            className={`${fieldControlClass} ${errors.lastName ? fieldErrorControlClass : ""}`}
            autoComplete="family-name"
          />
        </FormField>
      </div>

      <FormField label="رقم الهاتف" htmlFor="qo-phone" required error={errors.phone}>
        <input
          id="qo-phone"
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

      <div className="grid gap-3 sm:grid-cols-2">
        <FormField label="الولاية" htmlFor="qo-wilaya" required error={errors.wilayaId}>
          <WilayaSelect
            id="qo-wilaya"
            value={values.wilayaId}
            hasError={Boolean(errors.wilayaId)}
            onChange={(wilayaId) => {
              set("wilayaId", wilayaId);
              set("communeId", "");
            }}
          />
        </FormField>
        <FormField label="البلدية" htmlFor="qo-commune" required error={errors.communeId}>
          <CommuneSelect
            id="qo-commune"
            wilayaId={values.wilayaId}
            value={values.communeId}
            hasError={Boolean(errors.communeId)}
            onChange={(communeId) => set("communeId", communeId)}
          />
        </FormField>
      </div>

      {values.wilayaId !== "" && (
        <FormField label="طريقة التوصيل" htmlFor="qo-delivery" required>
          <div className="grid gap-2 sm:grid-cols-2">
            <DeliveryOption
              label="توصيل للمنزل"
              fee={qualifiesForFreeShipping ? 0 : shippingRate?.homeFee}
              loading={loadingRate}
              selected={values.deliveryType === "HOME"}
              onClick={() => set("deliveryType", "HOME")}
            />
            <DeliveryOption
              label="توصيل لمكتب استلام"
              fee={qualifiesForFreeShipping ? 0 : shippingRate?.deskFee}
              loading={loadingRate}
              disabled={shippingRate !== null && !shippingRate.isDeskAvailable}
              disabledNote={shippingRate !== null && !shippingRate.isDeskAvailable ? "غير متوفر" : undefined}
              selected={values.deliveryType === "DESK"}
              onClick={() => set("deliveryType", "DESK")}
            />
          </div>
        </FormField>
      )}

      <FormField label="عنوان إضافي / أقرب معلَم (اختياري)" htmlFor="qo-address">
        <input
          id="qo-address"
          value={values.address}
          onChange={(e) => set("address", e.target.value)}
          className={fieldControlClass}
        />
      </FormField>

      {submitError && (
        <p className="rounded-lg bg-error-100 px-3 py-2 text-sm text-error-600" role="alert">
          {submitError}
        </p>
      )}

      <div className="flex items-center justify-between border-t border-dashed border-ink-100 pt-3 text-sm dark:border-ink-700">
        <span className="text-ink-600 dark:text-ink-100/70">
          الإجمالي {qualifiesForFreeShipping && <span className="text-success-600">(توصيل مجاني 🎉)</span>}
        </span>
        <span className="ltr-nums text-base font-semibold text-ink-900 dark:text-ink-50">
          {total.toLocaleString("en-US")} دج
        </span>
      </div>

      <button
        type="submit"
        disabled={submitting}
        className="flex w-full items-center justify-center gap-2 rounded-xl bg-ink-800 px-6 py-3.5 font-medium text-white transition-colors hover:bg-ink-700 disabled:opacity-60 dark:bg-gold-600 dark:text-ink-950 dark:hover:bg-gold-500"
      >
        {submitting ? (
          <>
            <Loader2 className="size-4 animate-spin" /> جارٍ إرسال الطلب...
          </>
        ) : (
          "تأكيد الطلب — الدفع عند الاستلام"
        )}
      </button>
    </form>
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
        {loading ? "..." : disabledNote ? disabledNote : fee !== undefined ? `${fee.toLocaleString("en-US")} دج` : "—"}
      </p>
    </button>
  );
}
