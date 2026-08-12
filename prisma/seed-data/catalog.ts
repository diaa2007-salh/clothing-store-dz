// prisma/seed-data/catalog.ts
//
// بيانات تجريبية (Mock) لغرض الاختبار والتطوير المحلي فقط — ليست بيانات
// حقيقية. الأسعار بالدينار الجزائري (DZD) وتقديرية، وصور المنتجات عبارة عن
// صور عشوائية من Lorem Picsum (placeholder) إلى حين توفّر صور حقيقية عبر
// نموذج رفع الصور بلوحة الإدارة.

export interface VariantSeed {
  size?: string;
  color?: string;
  colorHex?: string;
  stock: number;
}

export interface ProductSeed {
  name: string;
  slug: string;
  description: string;
  price: number;
  compareAtPrice?: number;
  variants: VariantSeed[];
  imageSeed: string; // مفتاح فريد لصورة placeholder ثابتة لكل منتج
  isFeatured?: boolean;
}

export interface SubcategorySeed {
  name: string;
  slug: string;
  products: ProductSeed[];
}

export interface RootCategorySeed {
  name: string;
  slug: string;
  gender: "MEN" | "WOMEN";
  subcategories: SubcategorySeed[];
}

/** يولّد كل تركيبات (مقاس × لون) بنفس كمية المخزون — يغني عن كتابة كل Variant يدويًا */
function variants(sizes: string[], colors: [name: string, hex: string][], stock = 15): VariantSeed[] {
  if (colors.length === 0) {
    return sizes.map((size) => ({ size, stock }));
  }
  return sizes.flatMap((size) => colors.map(([color, colorHex]) => ({ size, color, colorHex, stock })));
}

export const CATALOG: RootCategorySeed[] = [
  {
    name: "رجالي",
    slug: "men",
    gender: "MEN",
    subcategories: [
      {
        name: "ملابس داخلية",
        slug: "men-underwear",
        products: [
          {
            name: "طقم ملابس داخلية قطن (3 قطع)",
            slug: "men-cotton-underwear-set",
            description: "طقم من 3 قطع، قطن 100% مريح للاستعمال اليومي.",
            price: 1200,
            variants: variants(["M", "L", "XL"], [["أبيض", "#F5F5F5"]], 25),
            imageSeed: "men-underwear-1",
          },
          {
            name: "فانلة قطنية بيضاء",
            slug: "men-white-undershirt",
            description: "فانلة قطنية خفيفة، تهوية ممتازة تحت القميص.",
            price: 700,
            variants: variants(["S", "M", "L", "XL"], [["أبيض", "#FFFFFF"]], 30),
            imageSeed: "men-underwear-2",
          },
        ],
      },
      {
        name: "قمصان",
        slug: "men-shirts",
        products: [
          {
            name: "قميص كلاسيكي أزرق",
            slug: "men-classic-blue-shirt",
            description: "قميص قطني كلاسيكي بقصّة مريحة، مناسب للعمل والمناسبات.",
            price: 3200,
            compareAtPrice: 3800,
            variants: variants(
              ["S", "M", "L", "XL"],
              [
                ["أزرق", "#2C3E63"],
                ["أبيض", "#FFFFFF"],
              ]
            ),
            imageSeed: "men-shirt-1",
            isFeatured: true,
          },
          {
            name: "قميص قطني كاروهات",
            slug: "men-checkered-shirt",
            description: "قميص كاروهات كاجوال، قماش قطني متين.",
            price: 2800,
            variants: variants(
              ["M", "L", "XL"],
              [
                ["أحمر", "#8C2F2F"],
                ["أزرق", "#33507A"],
              ]
            ),
            imageSeed: "men-shirt-2",
          },
        ],
      },
      {
        name: "سراويل",
        slug: "men-pants",
        products: [
          {
            name: "بنطلون جينز كلاسيكي",
            slug: "men-classic-jeans",
            description: "جينز أزرق داكن بقصّة مستقيمة، قماش متين عالي الجودة.",
            price: 3800,
            variants: variants(["30", "32", "34", "36"], [["أزرق داكن", "#1E293B"]], 20),
            imageSeed: "men-pants-1",
            isFeatured: true,
          },
          {
            name: "بنطلون قماش رسمي",
            slug: "men-formal-trousers",
            description: "بنطلون قماش أنيق للمناسبات الرسمية والعمل.",
            price: 3400,
            variants: variants(
              ["30", "32", "34", "36"],
              [
                ["أسود", "#1A1A1A"],
                ["كحلي", "#1B2A4A"],
              ]
            ),
            imageSeed: "men-pants-2",
          },
        ],
      },
      {
        name: "أحذية وجوارب",
        slug: "men-shoes-socks",
        products: [
          {
            name: "حذاء رياضي أبيض",
            slug: "men-white-sneakers",
            description: "حذاء رياضي خفيف مريح للاستعمال اليومي.",
            price: 5500,
            compareAtPrice: 6200,
            variants: variants(["40", "41", "42", "43", "44"], [["أبيض", "#FFFFFF"]], 12),
            imageSeed: "men-shoes-1",
            isFeatured: true,
          },
          {
            name: "جوارب قطنية (5 أزواج)",
            slug: "men-cotton-socks-pack",
            description: "طقم 5 أزواج جوارب قطنية، مقاس واحد يناسب الجميع.",
            price: 1000,
            variants: variants(["مقاس واحد"], [["أسود", "#1A1A1A"]], 40),
            imageSeed: "men-socks-1",
          },
        ],
      },
      {
        name: "عباءات مسجدية",
        slug: "men-jalabiya",
        products: [
          {
            name: "قميص جزائري تقليدي",
            slug: "men-traditional-qamis",
            description: "قميص تقليدي أنيق للصلاة والمناسبات الدينية.",
            price: 4500,
            variants: variants(
              ["M", "L", "XL"],
              [
                ["أبيض", "#FFFFFF"],
                ["بيج", "#D8CBB0"],
              ]
            ),
            imageSeed: "men-jalabiya-1",
          },
          {
            name: "جلابة رجالية شتوية",
            slug: "men-winter-jalabiya",
            description: "جلابة سميكة دافئة للشتاء، قماش عالي الجودة.",
            price: 5200,
            variants: variants(["L", "XL", "XXL"], [["رمادي", "#6B7280"]], 10),
            imageSeed: "men-jalabiya-2",
          },
        ],
      },
      {
        name: "ملابس موسمية",
        slug: "men-seasonal",
        products: [
          {
            name: "جاكيت شتوي مبطن",
            slug: "men-padded-winter-jacket",
            description: "جاكيت مبطن دافئ يحميك من برد الشتاء.",
            price: 7500,
            compareAtPrice: 8500,
            variants: variants(
              ["M", "L", "XL"],
              [
                ["أسود", "#1A1A1A"],
                ["كحلي", "#1B2A4A"],
              ]
            ),
            imageSeed: "men-seasonal-1",
            isFeatured: true,
          },
          {
            name: "تيشيرت قطني صيفي",
            slug: "men-summer-tshirt",
            description: "تيشيرت قطني خفيف مناسب لأيام الصيف الحارة.",
            price: 1800,
            variants: variants(
              ["S", "M", "L", "XL"],
              [
                ["أبيض", "#FFFFFF"],
                ["رمادي", "#9CA3AF"],
              ]
            ),
            imageSeed: "men-seasonal-2",
          },
        ],
      },
    ],
  },
  {
    name: "نسائي",
    slug: "women",
    gender: "WOMEN",
    subcategories: [
      {
        name: "ملابس داخلية",
        slug: "women-underwear",
        products: [
          {
            name: "طقم ملابس داخلية دانتيل",
            slug: "women-lace-underwear-set",
            description: "طقم أنيق من الدانتيل الناعم، مريح للاستعمال اليومي.",
            price: 1800,
            variants: variants(
              ["S", "M", "L"],
              [
                ["أسود", "#1A1A1A"],
                ["بيج", "#D8CBB0"],
              ]
            ),
            imageSeed: "women-underwear-1",
          },
          {
            name: "حمالة صدر قطنية",
            slug: "women-cotton-bra",
            description: "حمالة صدر قطنية مريحة، دعم يومي بلا إزعاج.",
            price: 1400,
            variants: variants(
              ["85", "90", "95"],
              [
                ["أبيض", "#FFFFFF"],
                ["أسود", "#1A1A1A"],
              ]
            ),
            imageSeed: "women-underwear-2",
          },
        ],
      },
      {
        name: "قمصان",
        slug: "women-shirts",
        products: [
          {
            name: "قميص حريري أنيق",
            slug: "women-silk-blouse",
            description: "قميص بقماش حريري ناعم، مناسب للعمل والمناسبات.",
            price: 3600,
            variants: variants(["S", "M", "L", "XL"], [["كريمي", "#EDE4D3"]], 15),
            imageSeed: "women-shirt-1",
            isFeatured: true,
          },
          {
            name: "توب قطني بأكمام",
            slug: "women-cotton-top",
            description: "توب قطني كاجوال، مريح للاستعمال اليومي.",
            price: 2200,
            variants: variants(
              ["S", "M", "L"],
              [
                ["أبيض", "#FFFFFF"],
                ["وردي", "#E8B4C0"],
              ]
            ),
            imageSeed: "women-shirt-2",
          },
        ],
      },
      {
        name: "سراويل",
        slug: "women-pants",
        products: [
          {
            name: "بنطلون جينز نسائي",
            slug: "women-denim-jeans",
            description: "جينز نسائي بقصّة عصرية، قماش مريح مرن.",
            price: 3600,
            variants: variants(["36", "38", "40", "42"], [["أزرق", "#33507A"]], 18),
            imageSeed: "women-pants-1",
          },
          {
            name: "سروال قماش واسع",
            slug: "women-wide-leg-pants",
            description: "سروال واسع أنيق ومريح، مناسب لكل المناسبات.",
            price: 3200,
            variants: variants(
              ["S", "M", "L", "XL"],
              [
                ["أسود", "#1A1A1A"],
                ["بيج", "#D8CBB0"],
              ]
            ),
            imageSeed: "women-pants-2",
          },
        ],
      },
      {
        name: "فساتين",
        slug: "women-dresses",
        products: [
          {
            name: "فستان سهرة أنيق",
            slug: "women-evening-dress",
            description: "فستان سهرة أنيق بتصميم عصري، مناسب للمناسبات الخاصة.",
            price: 6500,
            compareAtPrice: 7500,
            variants: variants(
              ["S", "M", "L"],
              [
                ["أسود", "#1A1A1A"],
                ["أحمر", "#8C2F2F"],
              ]
            ),
            imageSeed: "women-dress-1",
            isFeatured: true,
          },
          {
            name: "فستان صيفي منقوش",
            slug: "women-summer-print-dress",
            description: "فستان صيفي خفيف بنقشة أنيقة، مثالي للأجواء الحارة.",
            price: 3800,
            variants: variants(["S", "M", "L", "XL"], [["منقوش", "#C9922E"]], 15),
            imageSeed: "women-dress-2",
          },
        ],
      },
      {
        name: "تنانير",
        slug: "women-skirts",
        products: [
          {
            name: "تنورة جينز قصيرة",
            slug: "women-denim-mini-skirt",
            description: "تنورة جينز كاجوال بتصميم عصري.",
            price: 2600,
            variants: variants(["S", "M", "L"], [["أزرق", "#33507A"]], 15),
            imageSeed: "women-skirt-1",
          },
          {
            name: "تنورة طويلة أنيقة",
            slug: "women-long-skirt",
            description: "تنورة طويلة أنيقة، قماش انسيابي مريح.",
            price: 3400,
            variants: variants(["S", "M", "L", "XL"], [["أسود", "#1A1A1A"]], 15),
            imageSeed: "women-skirt-2",
          },
        ],
      },
      {
        name: "أحذية",
        slug: "women-shoes",
        products: [
          {
            name: "حذاء كعب أنيق",
            slug: "women-elegant-heels",
            description: "حذاء كعب أنيق مناسب للمناسبات والسهرات.",
            price: 4800,
            variants: variants(["36", "37", "38", "39", "40"], [["أسود", "#1A1A1A"]], 10),
            imageSeed: "women-shoes-1",
          },
          {
            name: "حذاء رياضي نسائي",
            slug: "women-sneakers",
            description: "حذاء رياضي خفيف ومريح للاستعمال اليومي.",
            price: 5000,
            variants: variants(
              ["36", "37", "38", "39", "40"],
              [
                ["أبيض", "#FFFFFF"],
                ["وردي", "#E8B4C0"],
              ]
            ),
            imageSeed: "women-shoes-2",
            isFeatured: true,
          },
        ],
      },
      {
        name: "عباءات خروج",
        slug: "women-abayas",
        products: [
          {
            name: "عباءة سوداء كلاسيكية",
            slug: "women-classic-black-abaya",
            description: "عباءة كلاسيكية أنيقة بقصّة واسعة مريحة.",
            price: 6000,
            variants: variants(["M", "L", "XL"], [["أسود", "#1A1A1A"]], 15),
            imageSeed: "women-abaya-1",
            isFeatured: true,
          },
          {
            name: "عباءة مطرزة فاخرة",
            slug: "women-embroidered-abaya",
            description: "عباءة فاخرة بتطريز يدوي أنيق، تصميم راقٍ.",
            price: 8500,
            compareAtPrice: 9500,
            variants: variants(
              ["M", "L", "XL"],
              [
                ["أسود", "#1A1A1A"],
                ["كحلي", "#1B2A4A"],
              ]
            ),
            imageSeed: "women-abaya-2",
          },
        ],
      },
      {
        name: "ملابس موسمية",
        slug: "women-seasonal",
        products: [
          {
            name: "معطف شتوي أنيق",
            slug: "women-winter-coat",
            description: "معطف شتوي أنيق دافئ، يحميك من برد الشتاء بأناقة.",
            price: 8000,
            compareAtPrice: 9000,
            variants: variants(
              ["S", "M", "L", "XL"],
              [
                ["بيج", "#D8CBB0"],
                ["أسود", "#1A1A1A"],
              ]
            ),
            imageSeed: "women-seasonal-1",
          },
          {
            name: "كارديغان صوف خفيف",
            slug: "women-wool-cardigan",
            description: "كارديغان صوف خفيف أنيق، طبقة إضافية مثالية لأيام البرد.",
            price: 3200,
            variants: variants(
              ["S", "M", "L"],
              [
                ["رمادي", "#9CA3AF"],
                ["بيج", "#D8CBB0"],
              ]
            ),
            imageSeed: "women-seasonal-2",
          },
        ],
      },
    ],
  },
];
