"use client";

// src/app/admin/(protected)/products/ImagesField.tsx
//
// معاينة الصور الجديدة تستعمل <img> عادية (URL.createObjectURL) وليس
// next/image عمدًا — روابط blob محلية مؤقتة لا تحتاج تحسين Next، وإعداد
// next/image لمسارات محلية ديناميكية سيُضاف عند بناء واجهة المتجر العامة.

import { useState, type ChangeEvent } from "react";
import { ImagePlus } from "lucide-react";

export interface ExistingImage {
  id: string;
  url: string;
}

export function ImagesField({ existingImages }: { existingImages?: ExistingImage[] }) {
  const [previews, setPreviews] = useState<string[]>([]);

  function handleChange(e: ChangeEvent<HTMLInputElement>) {
    previews.forEach((url) => URL.revokeObjectURL(url));
    const files = Array.from(e.target.files ?? []);
    setPreviews(files.map((file) => URL.createObjectURL(file)));
  }

  return (
    <div className="space-y-2">
      {existingImages && existingImages.length > 0 && (
        <div>
          <p className="mb-1.5 text-xs font-medium text-ink-600 dark:text-ink-100/60">الصور الحالية</p>
          <div className="flex flex-wrap gap-2">
            {existingImages.map((img) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={img.id} src={img.url} alt="" className="size-20 rounded-lg border border-ink-100 object-cover dark:border-ink-700" />
            ))}
          </div>
        </div>
      )}

      <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-dashed border-ink-200 px-4 py-3 text-sm text-ink-600 transition-colors hover:bg-ink-50 dark:border-ink-700 dark:text-ink-100/70 dark:hover:bg-ink-800">
        <ImagePlus className="size-4 shrink-0" />
        <span>
          {existingImages && existingImages.length > 0 ? "إضافة صور جديدة" : "اختر صورًا"}{" "}
          <span className="text-xs text-ink-600/70 dark:text-ink-100/50">(JPEG/PNG/WebP، حتى 5MB لكل صورة)</span>
        </span>
        <input
          type="file"
          name="images"
          accept="image/jpeg,image/png,image/webp"
          multiple
          onChange={handleChange}
          className="hidden"
        />
      </label>

      {previews.length > 0 && (
        <div>
          <p className="mb-1.5 text-xs font-medium text-ink-600 dark:text-ink-100/60">معاينة الصور الجديدة</p>
          <div className="flex flex-wrap gap-2">
            {previews.map((url, i) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={i} src={url} alt="" className="size-20 rounded-lg object-cover ring-2 ring-gold-500" />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
