// next.config.ts
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // عند الانتقال لاحقًا من التخزين المحلي (public/uploads) إلى Cloudinary/S3
  // واستعمال next/image لصور المتجر العامة، أضيفوا هنا:
  // images: { remotePatterns: [{ protocol: "https", hostname: "res.cloudinary.com" }] },
};

export default nextConfig;
