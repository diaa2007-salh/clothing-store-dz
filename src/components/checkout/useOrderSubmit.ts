"use client";

// src/components/checkout/useOrderSubmit.ts
//
// يستخرج منطق إرسال الطلب المشترك (نفس ما بداخل CheckoutForm.tsx حاليًا) حتى
// يستعمله أيضًا QuickOrderForm الجديد. لم أُعدِّل CheckoutForm.tsx نفسه لتفادي
// أي مخاطرة على مسار الدفع الحالي المُختبَر — لو أردتم إزالة التكرار لاحقًا،
// يمكن لـ CheckoutForm أن يستعمل هذا الـ hook أيضًا (تغيير منفصل ومقصود لاحقًا).

import { useEffect, useRef, useState } from "react";
import { collectDeviceSignals } from "@/lib/fingerprint";
import type { DeviceSignals } from "@/lib/anti-fraud/types";

export interface OrderFormValues {
  firstName: string;
  lastName: string;
  phone: string;
  wilayaId: number | "";
  communeId: string;
  deliveryType: "HOME" | "DESK";
  address: string;
  notes: string;
}

export interface ShippingRate {
  homeFee: number;
  deskFee: number;
  isDeskAvailable: boolean;
}

export interface OrderItemInput {
  productId: string;
  variantId?: string;
  quantity: number;
}

const initialValues: OrderFormValues = {
  firstName: "",
  lastName: "",
  phone: "",
  wilayaId: "",
  communeId: "",
  deliveryType: "HOME",
  address: "",
  notes: "",
};

export function useOrderSubmit() {
  const [values, setValues] = useState<OrderFormValues>(initialValues);
  const [errors, setErrors] = useState<Partial<Record<keyof OrderFormValues, string>>>({});
  const [submitting, setSubmitting] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [shippingRate, setShippingRate] = useState<ShippingRate | null>(null);
  const [loadingRate, setLoadingRate] = useState(false);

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

  useEffect(() => {
    if (shippingRate && !shippingRate.isDeskAvailable && values.deliveryType === "DESK") {
      setValues((v) => ({ ...v, deliveryType: "HOME" }));
    }
  }, [shippingRate, values.deliveryType]);

  const deviceSignalsRef = useRef<Promise<DeviceSignals> | null>(null);
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (deviceSignalsRef.current === null) {
      deviceSignalsRef.current = collectDeviceSignals();
    }
    deviceSignalsRef.current?.catch(() => {});
  }, []);

  function set<K extends keyof OrderFormValues>(key: K, value: OrderFormValues[K]) {
    setValues((v) => ({ ...v, [key]: value }));
    setErrors((e) => ({ ...e, [key]: undefined }));
  }

  function validate(): boolean {
    const next: Partial<Record<keyof OrderFormValues, string>> = {};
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

  async function submit(items: OrderItemInput[]): Promise<boolean> {
    setSubmitError(null);
    if (items.length === 0) return false;
    if (!validate()) return false;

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
          items,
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
        return false;
      }

      setSuccessMessage(data.message as string);
      return true;
    } catch {
      setSubmitError("تعذّر الاتصال بالخادم، تحقق من الاتصال وحاول مجددًا");
      return false;
    } finally {
      setSubmitting(false);
    }
  }

  return { values, set, errors, submitting, successMessage, submitError, shippingRate, loadingRate, submit };
}
