// lib/anti-fraud/ip-intelligence.ts
//
// يفحص سمعة عنوان الـ IP عبر مزوّد خارجي متخصص للكشف عن VPN/Proxy/Datacenter/Tor.
// المثال أدناه يستعمل IPQualityScore (https://www.ipqualityscore.com) — 5000
// طلب مجاني شهريًا وقت كتابة هذا الكود. بديل آخر شائع: proxycheck.io.
//
// ⚠️ تحقق دائمًا من التوثيق الرسمي الحالي لمزوّد الخدمة قبل الإطلاق للإنتاج؛
// أسماء الحقول في استجابة أي API خارجي قد تتغيّر بمرور الوقت.
//
// اضبط المفتاح في IPQS_API_KEY ضمن .env (راجع .env.example)

import type { IpReputationResult } from "./types";

const IPQS_ENDPOINT = "https://ipqualityscore.com/api/json/ip";

export async function checkIpReputation(ip: string): Promise<IpReputationResult> {
  if (!ip || isPrivateOrLocalIp(ip)) {
    // عناوين محلية (بيئة التطوير) — لا داعي لفحصها
    return { isVpnOrProxy: false, isDatacenter: false, isTor: false };
  }

  const apiKey = process.env.IPQS_API_KEY;
  if (!apiKey) {
    console.warn("[anti-fraud] IPQS_API_KEY غير مضبوط — تم تجاوز فحص سمعة الـ IP");
    return { isVpnOrProxy: false, isDatacenter: false, isTor: false };
  }

  try {
    const url = `${IPQS_ENDPOINT}/${apiKey}/${encodeURIComponent(ip)}?strictness=1&allow_public_access_points=true`;
    const res = await fetch(url, { signal: AbortSignal.timeout(4000) });

    if (!res.ok) {
      throw new Error(`IPQS respond with status ${res.status}`);
    }

    const data = (await res.json()) as Record<string, unknown>;

    if (data.success === false) {
      console.warn("[anti-fraud] IPQS رجّع success=false:", data.message);
      return { isVpnOrProxy: false, isDatacenter: false, isTor: false };
    }

    return {
      isVpnOrProxy: Boolean(data.vpn || data.proxy),
      isDatacenter: data.connection_type === "Data Center",
      isTor: Boolean(data.tor || data.active_tor),
      country: typeof data.country_code === "string" ? data.country_code : undefined,
      fraudScore: typeof data.fraud_score === "number" ? data.fraud_score : undefined,
      raw: data,
    };
  } catch (error) {
    // فشل الاتصال بمزوّد الخدمة (انقطاع، مهلة، إلخ) لا يجب أن يمنع الطلب —
    // فقط نسجّل الخطأ ونكمل بدون إشارة IP (باقي الفحوصات تستمر عادةً)
    console.error("[anti-fraud] فشل فحص سمعة الـ IP:", error);
    return { isVpnOrProxy: false, isDatacenter: false, isTor: false };
  }
}

function isPrivateOrLocalIp(ip: string): boolean {
  return (
    ip === "127.0.0.1" ||
    ip === "::1" ||
    ip.startsWith("10.") ||
    ip.startsWith("192.168.") ||
    /^172\.(1[6-9]|2\d|3[0-1])\./.test(ip)
  );
}
