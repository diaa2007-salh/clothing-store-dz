// src/lib/upload.ts
//
// نسخة مُحدَّثة للنشر على Vercel: التخزين المحلي (public/uploads/) لا يعمل
// هناك إطلاقًا (نظام ملفات للقراءة فقط/مؤقت). هذا الملف يستعمل Vercel Blob
// تلقائيًا إن وُجد BLOB_READ_WRITE_TOKEN (يُضاف تلقائيًا عند ربط مخزن Blob
// بمشروعكم من تبويب Storage في لوحة Vercel)، ويتراجع للتخزين المحلي فقط
// للتطوير المحلي بدونه — نفس توقيع uploadProductImage() في الحالتين، فـ
// products/actions.ts لا يحتاج أي تعديل.

import "server-only";

const ALLOWED_MIME_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 ميغابايت

export interface UploadResult {
  ok: boolean;
  url?: string;
  error?: string;
}

export async function uploadProductImage(file: File): Promise<UploadResult> {
  const extension = ALLOWED_MIME_TYPES[file.type];
  if (!extension) {
    return { ok: false, error: "صيغة الصورة غير مدعومة (JPEG أو PNG أو WebP فقط)" };
  }
  if (file.size > MAX_FILE_SIZE_BYTES) {
    return { ok: false, error: "حجم الصورة يتجاوز 5 ميغابايت" };
  }
  if (file.size === 0) {
    return { ok: false, error: "الملف فارغ" };
  }

  const filename = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}.${extension}`;

  if (process.env.BLOB_READ_WRITE_TOKEN) {
    return uploadToVercelBlob(file, filename);
  }

  return uploadToLocalDisk(file, filename);
}

async function uploadToVercelBlob(file: File, filename: string): Promise<UploadResult> {
  try {
    const { put } = await import("@vercel/blob");
    const blob = await put(`products/${filename}`, file, {
      access: "public",
      addRandomSuffix: false, // اسم الملف عشوائي أصلًا (طابع زمني + سلسلة عشوائية) — لا داعي لطبقة إضافية
    });
    return { ok: true, url: blob.url };
  } catch (error) {
    console.error("[upload] فشل الرفع إلى Vercel Blob:", error);
    return { ok: false, error: "فشل رفع الصورة، حاول مجددًا" };
  }
}

/** تخزين محلي (public/uploads/products/) — للتطوير المحلي فقط بلا BLOB_READ_WRITE_TOKEN.
 * ⚠️ لن يعمل عند النشر الفعلي على Vercel (نظام ملفات للقراءة فقط/مؤقت هناك). */
async function uploadToLocalDisk(file: File, filename: string): Promise<UploadResult> {
  try {
    const { writeFile, mkdir } = await import("fs/promises");
    const path = await import("path");
    const uploadDir = path.join(process.cwd(), "public", "uploads", "products");

    await mkdir(uploadDir, { recursive: true });
    const buffer = Buffer.from(await file.arrayBuffer());
    await writeFile(path.join(uploadDir, filename), buffer);

    return { ok: true, url: `/uploads/products/${filename}` };
  } catch (error) {
    console.error("[upload] فشل الرفع المحلي:", error);
    return { ok: false, error: "فشل رفع الصورة، حاول مجددًا" };
  }
}
