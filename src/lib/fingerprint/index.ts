// src/lib/fingerprint/index.ts
//
// نقطة الدخول الوحيدة التي تحتاجها صفحة الـ Checkout: collectDeviceSignals().
// يُشغَّل في المتصفح فقط (يستعمل window/navigator) — يُستدعى من داخل useEffect
// في مكوّن عميل (Client Component)، لا من مكوّن خادم مطلقًا.
//
// يجمع بين:
//  - @fingerprintjs/fingerprintjs (مفتوح المصدر، مجاني) → معرّف بصمة مستقر
//  - detectincognitojs → كشف التصفح الخفي عبر متصفحات متعددة (وليس Chrome فقط)
//  - navigator.brave → كشف متصفح Brave (راية رسمية من المتصفح نفسه)
//  - كشف Tor وكشف المتصفح الآلي (headless) المخصَّصان في هذا المجلد
//
// npm install @fingerprintjs/fingerprintjs detectincognitojs

import FingerprintJS from "@fingerprintjs/fingerprintjs";
import { detectIncognito } from "detectincognitojs";
import { detectTor } from "./detect-tor";
import { detectHeadless } from "./detect-headless";
import type { DeviceSignals } from "@/lib/anti-fraud/types";

type FpAgent = Awaited<ReturnType<typeof FingerprintJS.load>>;
let fpAgentPromise: Promise<FpAgent> | null = null;

/** يُحمَّل مرة واحدة فقط لكل تحميل صفحة — إعادة التحميل تُعيد حساب Canvas/WebGL بلا داعٍ */
function getFpAgent(): Promise<FpAgent> {
  if (!fpAgentPromise) {
    fpAgentPromise = FingerprintJS.load();
  }
  return fpAgentPromise;
}

export async function collectDeviceSignals(): Promise<DeviceSignals> {
  const browser = typeof window !== "undefined" && typeof navigator !== "undefined";

  if (!browser) {
    return {
      fingerprint: "server-fallback",
      fingerprintData: { fingerprintSource: "server" },
      userAgent: "server-render",
      timezone: safeTimezone(),
      language: undefined,
    };
  }

  const [fpResult, incognitoResult, braveResult, torResult, headlessResult] =
    await Promise.allSettled([
      getFpAgent().then((agent) => agent.get()),
      detectIncognito(),
      detectBrave(),
      Promise.resolve(detectTor()),
      Promise.resolve(detectHeadless()),
    ]);

  const fingerprint =
    fpResult.status === "fulfilled" ? fpResult.value.visitorId : fallbackFingerprint();

  return {
    fingerprint,
    fingerprintData: {
      screen: `${window.screen.width}x${window.screen.height}`,
      colorDepth: window.screen.colorDepth,
      pixelRatio: window.devicePixelRatio,
      hardwareConcurrency: navigator.hardwareConcurrency ?? null,
      platform: navigator.platform,
      cookiesEnabled: navigator.cookieEnabled,
      touchSupport: "ontouchstart" in window,
      // مصدر البصمة: مفيد للمراجعة اليدوية لمعرفة هل استُعملت القيمة الاحتياطية
      fingerprintSource: fpResult.status === "fulfilled" ? "fingerprintjs" : "fallback",
    },
    userAgent: navigator.userAgent,
    isIncognito: incognitoResult.status === "fulfilled" ? incognitoResult.value.isPrivate : undefined,
    isBrave: braveResult.status === "fulfilled" ? braveResult.value : false,
    isTor: torResult.status === "fulfilled" ? torResult.value : false,
    isHeadless: headlessResult.status === "fulfilled" ? headlessResult.value : false,
    timezone: safeTimezone(),
    language: navigator.language,
  };
}

async function detectBrave(): Promise<boolean> {
  const nav = navigator as Navigator & { brave?: { isBrave: () => Promise<boolean> } };
  if (!nav.brave?.isBrave) return false;
  try {
    return await nav.brave.isBrave();
  } catch {
    return false;
  }
}

function safeTimezone(): string | undefined {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone;
  } catch {
    return undefined;
  }
}

/**
 * احتياطي بسيط إن فشل تحميل FingerprintJS (مثلًا: مانع إعلانات يحظر السكربت).
 * إشارة أضعف بكثير من الحقيقية، لكنها تمنع تعطّل إرسال الطلب بالكامل لمجرد
 * فشل مكتبة طرف ثالث. محرك المخاطر backend لا يستطيع تمييزها عن بصمة حقيقية
 * حاليًا — إن أردتم ذلك لاحقًا يمكن الاعتماد على fingerprintSource أعلاه.
 */
function fallbackFingerprint(): string {
  const userAgent = typeof navigator !== "undefined" ? navigator.userAgent : "server-render";
  const language = typeof navigator !== "undefined" ? navigator.language : "und";
  const screen = typeof window !== "undefined" ? `${window.screen.width}x${window.screen.height}` : "server";

  const raw = [
    userAgent,
    language,
    screen,
    safeTimezone() ?? "",
    new Date().getTimezoneOffset(),
  ].join("|");

  let hash = 0;
  for (let i = 0; i < raw.length; i++) {
    hash = (hash << 5) - hash + raw.charCodeAt(i);
    hash |= 0;
  }
  return `fallback-${Math.abs(hash)}`;
}

export { detectTor } from "./detect-tor";
export { detectHeadless } from "./detect-headless";
