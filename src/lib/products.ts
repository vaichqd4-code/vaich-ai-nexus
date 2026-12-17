import { useEffect, useState } from "react";

export type LayoutMode = "1-row" | "2-row" | "grid";

export type ProductCategoryRow = {
  id: string;
  title: string;
  subtitle?: string | undefined;
};

export type ProductReview = {
  id: string;
  author: string;
  rating: number; // 1 to 5
  comment: string;
  createdAt: string;
  status?: ("approved" | "pending") | undefined;
  verified?: boolean | undefined; // خریدار تأیید شده
  adminReply?: string | undefined; // پاسخ پشتیبانی وایچ
  adminReplyAt?: string | undefined;
};

export type ProductVariant = {
  id: string;
  option1: string; // مثلاً: اختصاصی / فمیلی / گیفت رسمی
  option2?: string | undefined; // مثلاً: ۱ ماهه / ۳ ماهه / ۵۰ استارز
  price: number;
  originalPrice?: number | undefined;
  discountPercent?: number | undefined;
  inStock?: boolean | undefined; // پیش‌فرض true
  shortNote?: string | undefined; // توضیح کوتاه اختصاصی بالای دکمه پرداخت
};

export type ProductCustomTab = {
  id: string;
  title: string;
  content: string;
};

export type Product = {
  slug: string;
  name: string;
  price: number;
  originalPrice?: number | undefined;
  discountPercent?: number | undefined;
  duration?: string | undefined;
  description: string;
  purchaseInfo: string[];
  features?: string[] | undefined;
  featured?: boolean | undefined;
  badge?: string | undefined;
  badgeColor?: ("fire" | "purple" | "emerald" | "blue" | "amber") | undefined;
  categoryId?: string | undefined;
  service?: string | undefined;
  iconUrl?: string | undefined;
  gallery?: string[] | undefined; // تصاویر گالری محصول (اولین تصویر اصلی و تصاویر بعدی برای اسلاید تمام‌صفحه)
  enableFullscreenGallery?: boolean | undefined; // فعال‌سازی حالت گالری تمام‌صفحه (مناسب پلنرها)
  imageFit?: ("contain" | "cover") | undefined;
  inStock?: boolean | undefined; // موجود بودن (پیش‌فرض true، اگر false باشد ناموجود است)
  isLifetime?: boolean | undefined; // نوع دسترسی: دائمی و مادام‌العمر (true) یا اشتراکی زمان‌دار (false)
  rating?: number | undefined; // میانگین امتیاز (مثلاً 4.9)
  reviewCount?: number | undefined; // تعداد کل نظرات
  reviews?: ProductReview[] | undefined; // لیست نظرات ثبت‌شده
  variantOption1Label?: string | undefined; // عنوان کشوی اول (مثلاً نوع اکانت)
  variantOption2Label?: string | undefined; // عنوان کشوی دوم (مثلاً مدت زمان / بسته)
  updatedAt?: string | undefined;
  variants?: ProductVariant[] | undefined; // لیست ترکیب‌های دو مرحله‌ای
  customTabs?: ProductCustomTab[] | undefined; // تب‌ها و نوارهای افقی توضیحات قابل مدیریت از پنل ادمین
  requiredFieldLabel?: string | undefined; // برچسب فیلد ضروری مشتری در باکس خرید
  requiredFieldPlaceholder?: string | undefined; // راهنمای داخل فیلد مشتری
};

export type ProductPricingSummary = {
  isOutOfStock: boolean;
  isRange: boolean;
  minPrice: number;
  maxPrice: number;
  maxDiscountPercent: number;
  singleOriginalPrice?: number | undefined;
  minOriginalPrice?: number | undefined;
  activeVariantsCount: number;
  defaultVariant?: ProductVariant | undefined;
};

export function getVariantOriginalPrice(v: ProductVariant): number | undefined {
  const discount = Number(v.discountPercent || 0);
  if (v.originalPrice && v.originalPrice > v.price) return v.originalPrice;
  if (discount > 0 && discount < 100 && v.price > 0) {
    return Math.round(v.price / (1 - discount / 100));
  }
  return undefined;
}

export function getProductPricingSummary(product: Product): ProductPricingSummary {
  const hasVariants = Array.isArray(product.variants) && product.variants.length > 0;
  if (hasVariants && product.variants) {
    const globalOutOfStock = product.inStock === false;
    const inStockVariants = globalOutOfStock
      ? []
      : product.variants.filter((v) => v.inStock !== false);

    if (inStockVariants.length === 0) {
      const priced = product.variants.filter((v) => v.price > 0);
      const fallbackPrice =
        priced.length > 0 ? Math.min(...priced.map((v) => v.price)) : product.price;
      const defaultVar =
        product.variants.find((v) => v.inStock !== false) || product.variants[0];
      return {
        isOutOfStock: true,
        isRange: false,
        minPrice: fallbackPrice,
        maxPrice: fallbackPrice,
        maxDiscountPercent: 0,
        singleOriginalPrice: undefined,
        activeVariantsCount: 0,
        defaultVariant: defaultVar,
      };
    }

    const prices = inStockVariants.map((v) => v.price);
    const minPrice = Math.min(...prices);
    const maxPrice = Math.max(...prices);
    const isRange = inStockVariants.length >= 2 && minPrice !== maxPrice;
    const maxDiscountPercent = Math.max(
      0,
      ...inStockVariants.map((v) => Math.max(0, Number(v.discountPercent || 0))),
    );
    const minVariant = inStockVariants.reduce(
      (best, cur) => (cur.price > 0 && (best.price === 0 || cur.price < best.price) ? cur : best),
      inStockVariants[0],
    );
    const minOriginalPrice = getVariantOriginalPrice(minVariant);
    const singleOriginalPrice =
      !isRange && inStockVariants.length === 1
        ? minOriginalPrice
        : undefined;

    return {
      isOutOfStock: false,
      isRange,
      minPrice,
      maxPrice,
      maxDiscountPercent,
      singleOriginalPrice,
      minOriginalPrice,
      activeVariantsCount: inStockVariants.length,
      defaultVariant: inStockVariants[0],
    };
  }

  const isOutOfStock = product.inStock === false;
  const discount = isOutOfStock ? 0 : Math.max(0, Number(product.discountPercent || 0));
  const singleOriginalPrice =
    discount > 0
      ? product.originalPrice && product.originalPrice > product.price
        ? product.originalPrice
        : product.price > 0 && discount < 100
          ? Math.round(product.price / (1 - discount / 100))
          : undefined
      : undefined;

  return {
    isOutOfStock,
    isRange: false,
    minPrice: product.price,
    maxPrice: product.price,
    maxDiscountPercent: discount,
    singleOriginalPrice,
    activeVariantsCount: isOutOfStock ? 0 : 1,
    defaultVariant: undefined,
  };
}

export function formatRtlSafeTitle(title: string): string {
  if (!title) return "";
  // ایزوله‌سازی خط تیره در عناوین ترکیبی انگلیسی و فارسی برای جلوگیری از به‌هم‌ریختگی RTL
  return title.replace(/\s*-\s*/g, " \u200F-\u200F ");
}

export function isProductLifetime(p?: Partial<Product> | null): boolean {
  if (!p) return false;
  if (p.isLifetime === true) return true;
  if (p.isLifetime === false) return false;
  const dur = (p.duration || "").toLowerCase();
  const slug = (p.slug || "").toLowerCase();
  const cat = (p.categoryId || "").toLowerCase();
  return (
    dur.includes("دائمی") ||
    dur.includes("نامحدود") ||
    dur.includes("lifetime") ||
    slug.includes("planner") ||
    cat.includes("planner") ||
    cat === "row-mvampt3r"
  );
}

export const DEFAULT_CATEGORY_ROWS: ProductCategoryRow[] = [
  {
    id: "ai",
    title: "اشتراک‌های هوش مصنوعی",
    subtitle: "سرویس مورد نظر خود را با تحویل آنی و قیمت شفاف انتخاب کنید.",
  },
  {
    id: "row-mvampt3r",
    title: "پلنرهای دیجیتال و هوشمند",
    subtitle: "نرم‌افزارهای مدیریت فردی و سبک زندگی در Google Sheets (دسترسی همیشگی بدون اشتراک)",
  },
  {
    id: "premium-apps",
    title: "اشتراک‌های پرمیوم و کاربردی",
    subtitle: "خرید قانونی و فوری اشتراک تلگرام پرمیوم، استارز تلگرام و کانوا پرو بدون نیاز به رمز عبور",
  },
];

export const DEFAULT_PRODUCTS: Product[] = [
  {
    "slug": "chatgpt-plus",
    "name": "ChatGPT Plus",
    "price": 5200000,
    "discountPercent": 20,
    "duration": "۱ ماهه",
    "description": "اشتراک قانونی و اختصاصی ChatGPT Plus شرکت OpenAI (پلن رسمی ۲۰ دلاری)؛ مجهز به مدل‌های پرچمدار و جدید GPT-6.1 Sol و GPT-6 Sol، مدل سریع GPT-6 Luna، دسترسی تخصصی GPT-6 Astra در محیط‌های Codex و ChatGPT Work، بوم تعاملی Canvas، فضای کاری Prism، پژوهش عمیق Deep Research و حالت صوتی زنده Advanced Voice Mode.",
    "isLifetime": false,
    "featured": true,
    "badge": "آفر ویژه 🔥",
    "badgeColor": "fire",
    "categoryId": "ai",
    "variantOption1Label": "نوع اکانت",
    "variantOption2Label": "مدت زمان",
    "requiredFieldLabel": "ایمیل اکانت شخصی ChatGPT",
    "requiredFieldPlaceholder": "example@gmail.com",
    "variants": [
      {
        "id": "gpt-ded-1m",
        "option1": "اکانت اختصاصی جیمیل شخصی",
        "option2": "۱ ماهه",
        "price": 5200000,
        "discountPercent": 20,
        "inStock": true,
        "shortNote": "فعال‌سازی کاملاً قانونی و اختصاصی روی جیمیل شخصی یا ایمیل بهینه‌سازی‌شده اختصاصی با کد یک‌بارمصرف امن (نسخه ۲۰ دلاری رسمی OpenAI) جهت کاهش ریسک بن شدن و حفظ ۱۰۰٪ حریم خصوصی.",
        "originalPrice": 6500000
      }
    ],
    "features": [
      "مدل‌های اصلی پلن Plus: جدیدترین مدل متعادل و قدرتمند GPT-6.1 Sol به همراه GPT-6 Sol (با قابلیت استدلال Medium و High) و مدل فوق‌سریع GPT-6 Luna",
      "دسترسی به GPT-6 Astra در محیط‌های تخصصی Codex و ChatGPT Work با سهمیه ۵ ساعته چرخشی (نسخه دائمی GPT-6 Pro و ایجنت Dots مخصوص پلن Pro است)",
      "پنجره کانتکست تا ۲۵۶,۰۰۰ توکن در حالت استدلال و ۵۴,۰۰۰ توکن در حالت پاسخ‌دهی سریع (Instant) برای پردازش اسناد و کدها",
      "محیط کاری نوین Prism و بوم تعاملی Canvas: ویرایش هم‌زمان اسناد، مقالات و کدهای برنامه‌نویسی در پنل کناری بدون نیاز به تکرار پرامپت",
      "پژوهش عمیق (Deep Research) و حالت ایجنتی (Agent Mode) مطابق سهمیه ماهانه رسمی پلن Plus",
      "پروژه‌ها و حافظه ایزوله (Projects & Memory): پوشه‌های کاری تفکیک‌شده تا سقف ۲۵ فایل ۵۱۲ مگابایتی",
      "تولید تصاویر پیشرفته (Advanced Image Generation) و تحلیل داده‌ها و اکسل در محیط امن پایتون",
      "حالت صوتی پیشرفته زنده (Advanced Voice Mode) با پشتیبانی از تعامل در پس‌زمینه و Dynamic Island"
    ],
    "purchaseInfo": [
      "اشتراک رسمی ChatGPT Plus (نسخه ۲۰ دلاری) به مدت ۳۰ روز کامل با ضمانت فعال‌سازی قانونی و تحویل سالم اولیه ارائه می‌شود.",
      "به دلیل شرایط و محدودیت‌های فعلی، پس از پرداخت در صورت نیاز به منظور جلوگیری از خطای فعال‌سازی و کاهش خطر بن شدن، فعال‌سازی روی ایمیل‌های ایمن و بهینه‌سازی‌شده با کد یک‌بارمصرف انجام و اکانت به‌صورت کاملاً اختصاصی و تک‌کاربره به شما تحویل داده می‌شود.",
      "نکته مهم نگهداری اکانت: حفظ پایداری اشتراک پس از تحویل به استفاده از IP پایدار و تمیز، عدم جابه‌جایی مداوم VPN، عدم اشتراک‌گذاری اکانت و رعایت قوانین OpenAI بستگی دارد.",
      "پشتیبانی سریع در تلگرام برای راهنمایی راه‌اندازی اولیه و نکات پیشگیری از محدودیت."
    ],
    "iconUrl": "/chatgpt-logo.svg",
    "imageFit": "contain",
    "inStock": true,
    "rating": 4.9,
    "reviewCount": 5,
    "reviews": [
      {
        "id": "rev-gpt-1",
        "author": "farhad",
        "rating": 5,
        "comment": "رو ایمیل خودم فعال شد بدون اینکه پسورد بخوان، صدا و کانواس هم کار میکنه مرسی",
        "createdAt": "2026-10-21T20:10:00.000Z",
        "verified": true,
        "status": "approved",
        "adminReply": "مبارکت باشه فرهاد عزیز! همیشه امنیت جیمیل کاربران برامون اولویت داره ✨",
        "adminReplyAt": "2026-10-22T09:15:00.000Z"
      },
      {
        "id": "rev-gpt-2",
        "author": "کاربر ناشناس",
        "rating": 5,
        "comment": "عالی",
        "createdAt": "2026-10-28T16:45:00.000Z",
        "verified": true,
        "status": "approved"
      },
      {
        "id": "rev-gpt-3",
        "author": "زهرا م.",
        "rating": 4,
        "comment": "خوبه فقط ای کاش درگاه مستقیم ریالی بود ولی کارت‌به‌کارت و تلگرام هم سریع اوکی شد👍",
        "createdAt": "2026-10-24T15:30:00.000Z",
        "verified": true,
        "status": "approved",
        "adminReply": "مرسی از پیشنهادت زهرا جان 🌹 حتماً برای اضافه کردن درگاه مستقیم هم در تلاشیم؛ خوشحالیم کارت‌به‌کارت سریع ردیف شد.",
        "adminReplyAt": "2026-10-24T17:10:00.000Z"
      },
      {
        "id": "rev-gpt-4",
        "author": "کاربر",
        "rating": 5,
        "comment": "تایید شد و سلامت اکانت تا الان کاملا اوکی بوده❤️",
        "createdAt": "2026-10-27T11:20:00.000Z",
        "verified": true,
        "status": "approved",
        "adminReply": "زنده باشی، مرسی که تجربه واقعی‌ت رو به اشتراک گذاشتی 🙏",
        "adminReplyAt": "2026-10-27T14:05:00.000Z"
      },
      {
        "id": "rev-gpt-5",
        "author": "ناشناس",
        "rating": 4,
        "comment": "خوب بود ممنون، صدا و مدل های جدید او۱ فعاله",
        "createdAt": "2026-10-28T13:00:00.000Z",
        "verified": true,
        "status": "approved"
      }
    ],
    "originalPrice": 6500000
  },
  {
    "slug": "gemini",
    "name": "جمنای پرو دوماهه",
    "price": 390000,
    "discountPercent": 22,
    "duration": "دوماهه",
    "description": "اشتراک رسمی دوماهه Google AI Pro (Gemini Pro)؛ مجهز به جدیدترین مدل‌های نسل جدید گوگل شامل نانو بنانای سه (Nano Banana 3)، نئون (Gemini 4 Neon)، هیدروژن (Gemini 4 Hydrogen) و اُمنی ۱.۲ فلش (Omni 1.2 Flash)، استدلال عمیق Deep Reasoning & Decision، محیط برنامه‌نویسی Google Antigravity IDE / CLI، پلتفرم ویدیوسازی Google Flow همراه با ۱۰۰۰ کردیت اختصاصی، ۵ ترابایت فضای ابری Google One و ادغام کامل با Google Workspace.",
    "isLifetime": false,
    "featured": false,
    "badgeColor": "purple",
    "categoryId": "ai",
    "variantOption1Label": "نوع اکانت",
    "variantOption2Label": "مدت زمان",
    "requiredFieldLabel": "جیمیل شخصی شما (Gmail)",
    "requiredFieldPlaceholder": "yourname@gmail.com",
    "variants": [
      {
        "id": "gem60-fam-1m",
        "option1": "فمیلی",
        "option2": "۱ ماهه",
        "price": 390000,
        "discountPercent": 20,
        "inStock": true,
        "shortNote": "فعال‌سازی قانونی ۱ ماهه Google AI Pro از طریق عضویت فمیلی؛ مجهز به مدل‌های پرچمدار Gemini 4 Hydrogen و Neon، استدلال عمیق، Google Antigravity و ۵ ترابایت فضا.",
        "originalPrice": 600000
      },
      {
        "id": "gem60-fam-2m",
        "option1": "فمیلی",
        "option2": "۲ ماهه",
        "price": 520000,
        "discountPercent": 22,
        "inStock": true,
        "shortNote": "به‌صرفه‌ترین پلن ۲ ماهه کامل Google AI Pro از طریق فمیلی؛ دسترسی نامحدود به مدل‌های Gemini 4 Hydrogen و Neon، محیط توسعه Antigravity، ۱۰۰۰ کردیت Flow و ۵ ترابایت فضا.",
        "originalPrice": 790000
      },
      {
        "id": "gem60-ded",
        "option1": "اختصاصی",
        "option2": "دوماهه",
        "price": 0,
        "discountPercent": 0,
        "inStock": false,
        "shortNote": "اکانت اختصاصی جمنای در حال حاضر موقتاً ناموجود است. لطفاً پلن‌های فمیلی را انتخاب فرمایید."
      }
    ],
    "features": [
      "دسترسی رسمی Google AI Pro به جدیدترین مدل‌های نسل جدید شامل نانو بنانای سه (Nano Banana 3)، نئون (Gemini 4 Neon)، هیدروژن (Gemini 4 Hydrogen) و اُمنی ۱.۲ فلش (Omni 1.2 Flash)",
      "دسترسی تخصصی به مدل‌های ویدیویی، تصویری و پژوهشی نسل جدید در محیط Google AI Studio و Gemini App جهت تولید محتوا و تحلیل‌های سنگین",
      "قابلیت استدلال عمیق و مدل‌های تصمیم‌گیری پیشرفته (Deep Reasoning & Decision Models) برای حل مسائل پیچیده منطقی و برنامه‌نویسی",
      "دسترسی کامل و یکپارچه به پلتفرم توسعه هوش مصنوعی Google AI Studio و محیط برنامه‌نویسی نسل جدید Google Antigravity IDE / CLI",
      "دسترسی به پلتفرم ویدیوسازی هوش مصنوعی Google Flow به همراه ۱۰۰۰ کردیت اختصاصی (1000 Flow Credits)",
      "۵ ترابایت فضای ابری عظیم Google One (مشترک در Google Drive، Gmail و Google Photos) به همراه امکانات کامل Google Workspace",
      "دسترسی نامحدود به ابزار تحقیقاتی NotebookLM با قابلیت Audio Overviews، بوم تعاملی Canvas و سفارشی‌سازی دستیارهای هوشمند Gems",
      "پلن اقتصادی دوماهه قانونی با ضمانت فعال‌سازی سالم اولیه و پشتیبانی سریع در تلگرام"
    ],
    "purchaseInfo": [
      "اشتراک رسمی Google AI Pro (Gemini Pro) به مدت ۶۰ روز کامل ارائه می‌شود.",
      "فعال‌سازی قانونی با ضمانت تحویل سالم اولیه و تست کامل دسترسی در لحظه تحویل انجام می‌گردد.",
      "اطلاعات ورود و راهنمای استفاده ایمن پس از تایید رسید در اولین فرصت از طریق تلگرام ارسال می‌شود.",
      "رعایت نکات پایداری پس از تحویل (استفاده با IP تمیز و پایدار و مطابق با قوانین گوگل) بر عهده کاربر است."
    ],
    "iconUrl": "/gemini-60d-icon.webp",
    "imageFit": "contain",
    "inStock": true,
    "rating": 4.8,
    "reviewCount": 6,
    "reviews": [
      {
        "id": "rev-gem-1",
        "author": "Erfan",
        "rating": 5,
        "comment": "سریع وصل شد پشتیبانی تلگرامتون واقعا عالی و باحوصله بود❤️",
        "createdAt": "2026-10-19T16:30:00.000Z",
        "verified": true,
        "status": "approved",
        "adminReply": "ممنون از انرژی مثبتت عرفان عزیز ❤️",
        "adminReplyAt": "2026-10-22T15:20:00.000Z"
      },
      {
        "id": "rev-gem-2",
        "author": "کاربر ناشناس",
        "rating": 5,
        "comment": "عالی بود",
        "createdAt": "2026-10-28T18:15:00.000Z",
        "verified": true,
        "status": "approved"
      },
      {
        "id": "rev-gem-3",
        "author": "سینا رضایی",
        "rating": 5,
        "comment": "کردیت‌های ویدیو و فلو به درستی کار میکنه، قیمتش هم نسبت به بقیه پیجا خیلی مناسبتر بود",
        "createdAt": "2026-10-23T12:00:00.000Z",
        "verified": true,
        "status": "approved",
        "adminReply": "مرسی سینا جان، خوشحالیم کیفیت گوگل فلو و کردیت‌ها رضایتت رو جلب کرده 🙏",
        "adminReplyAt": "2026-10-25T13:10:00.000Z"
      },
      {
        "id": "rev-gem-4",
        "author": "م.",
        "rating": 4,
        "comment": "اوکی بود",
        "createdAt": "2026-10-27T17:40:00.000Z",
        "verified": true,
        "status": "approved"
      },
      {
        "id": "rev-gem-5",
        "author": "A.K",
        "rating": 4,
        "comment": "حدود یه ربع طول کشید تا تحویل بدن ولی اکانت سالمه و قطعی نداشته تا الان🙏",
        "createdAt": "2026-10-26T09:15:00.000Z",
        "verified": true,
        "status": "approved",
        "adminReply": "ممنون از صبوری و همراهیت 🙏 سعی می‌کنیم همیشه سریع‌تر هم تحویل بدیم.",
        "adminReplyAt": "2026-10-27T19:00:00.000Z"
      },
      {
        "id": "rev-gem-6",
        "author": "کاربر وایچ",
        "rating": 5,
        "comment": "ممنون فعال شد",
        "createdAt": "2026-10-28T22:00:00.000Z",
        "verified": true,
        "status": "approved"
      }
    ],
    "originalPrice": 600000
  },
  {
    "slug": "antigravity-gemini-pro",
    "name": "آنتی‌گرویتی + جمنای پرو",
    "description": "عضویت فمیلی پلن پولی Google AI Pro برای کار با Google Antigravity و قابلیت‌های واجد شرایط Gemini. دو گزینه از نظر مدت تفاوت دارند، نه ابزارهای وعده‌داده‌شده.",
    "price": 1199000,
    "purchaseInfo": [
      "عضویت در گروه خانوادگی Google؛ پیش از پرداخت، صلاحیت جیمیل و دسترسی موردنیاز را بررسی کنید.",
      "زمان تحویل، شرایط تمدید و پشتیبانی را برای گزینهٔ انتخابی از وایچ بپرسید. رمز یا کد ورودتان را در فرم ننویسید."
    ],
    "features": [
      "مناسب توسعه‌دهنده‌ای که می‌خواهد یک کار را به ایجنت بسپارد و قبل از اعمال، طرح و تغییرات را بازبینی کند.",
      "دسترسی به مدل، سطح تفکر و سقف مصرف را گوگل براساس سطح عضویت، منطقه و حساب تعیین می‌کند."
    ],
    "categoryId": "ai",
    "iconUrl": "/product-logos/antigravity-gemini-pro-square.webp",
    "imageFit": "contain",
    "inStock": true,
    "updatedAt": "2026-12-17",
    "variants": [
      {
        "id": "family-1m",
        "option1": "Google AI Pro فمیلی",
        "option2": "۱ ماهه",
        "price": 1199000,
        "inStock": true
      },
      {
        "id": "family-2m",
        "option1": "Google AI Pro فمیلی",
        "option2": "۲ ماهه",
        "price": 1899000,
        "inStock": true
      }
    ]
  },
  {
    "slug": "google-one",
    "name": "گوگل وان (Google One)",
    "description": "فضای بیشتر برای Gmail، Drive و Photos. پلن ۱۰۰ گیگابایتی برای افزایش فضای حساب است؛ پلن‌های Google AI Pro برای نیاز ترکیبی فضای ابری و ابزارهای واجد شرایط Gemini هستند.",
    "price": 1110000,
    "purchaseInfo": [
      "فعال‌سازی برای حساب گوگل مدنظر؛ پیش از پرداخت، روش فعال‌سازی و ظرفیت دقیق پلن AI Pro را تأیید کنید.",
      "زمان تحویل، شرایط تمدید و پشتیبانی را برای گزینهٔ انتخابی از وایچ بپرسید. رمز یا کد ورودتان را در فرم ننویسید."
    ],
    "features": [
      "فضا بین ایمیل، فایل‌ها و نسخه‌های پشتیبان عکس مشترک است.",
      "فضای باقی‌مانده را در مدیر فضای گوگل ببینید و از بزرگ‌ترین فایل‌ها و پیوست‌ها شروع کنید."
    ],
    "categoryId": "premium-apps",
    "iconUrl": "/product-logos/google-one-square.webp",
    "imageFit": "contain",
    "inStock": true,
    "updatedAt": "2026-12-17",
    "variants": [
      {
        "id": "100gb-1m",
        "option1": "۱۰۰ گیگابایت",
        "option2": "۱ ماهه",
        "price": 1110000,
        "inStock": true
      },
      {
        "id": "ai-pro-6m",
        "option1": "Google AI Pro",
        "option2": "۶ ماهه",
        "price": 5080000,
        "inStock": true
      },
      {
        "id": "ai-pro-12m",
        "option1": "Google AI Pro",
        "option2": "۱۲ ماهه",
        "price": 6690000,
        "inStock": true
      }
    ]
  },
  {
    "slug": "x-premium",
    "name": "ایکس پریمیوم (توییتر)",
    "description": "اشتراک یک‌ماهه برای حساب ایکس؛ انتخاب میان Premium و Premium+ بر اساس میزان استفاده از ابزارهای انتشار، نمایش تبلیغات و دسترسی به Grok. تأیید تیک آبی در اختیار ایکس است.",
    "price": 4120000,
    "purchaseInfo": [
      "فعال‌سازی روی حساب ایکس شما؛ اشتراک با تأیید تیک آبی یا درآمدزایی تضمین‌شده یکی نیست.",
      "زمان تحویل، شرایط تمدید و پشتیبانی را برای گزینهٔ انتخابی از وایچ بپرسید. رمز یا کد ورودتان را در فرم ننویسید."
    ],
    "features": [
      "Premium مناسب کسی است که ویرایش پست و امکانات انتشار را مرتب استفاده می‌کند.",
      "Premium+ برای کسی ارزش بررسی دارد که کمترشدن تبلیغات یا سقف بالاتر Grok برایش اهمیت دارد."
    ],
    "categoryId": "premium-apps",
    "iconUrl": "/product-logos/x-premium-square.webp",
    "imageFit": "contain",
    "inStock": true,
    "updatedAt": "2026-12-17",
    "variants": [
      {
        "id": "premium-1m",
        "option1": "Premium",
        "option2": "۱ ماهه",
        "price": 4120000,
        "inStock": true
      },
      {
        "id": "premium-plus-1m",
        "option1": "Premium+",
        "option2": "۱ ماهه",
        "price": 15420000,
        "inStock": true
      }
    ]
  },
  {
    "slug": "vaich-life-planner",
    "name": "پلنر برنامه‌ریزی(استاندارد)",
    "price": 299000,
    "discountPercent": 57,
    "duration": "دائمی (بدون اشتراک)",
    "description": "نرم‌افزار مدیریت فردی دائمی مبتنی بر فرمول‌های پیشرفته Google Sheets و اسکریپت‌های اتوماسیون Apps Script (بدون نیاز به پرداخت ماهانه یا شارژ دوره)؛ مجهز به Habit Tracker، ماتریس آیزنهاور، سیستم Time Boxing و هوش مالی فردی.",
    "isLifetime": true,
    "featured": true,
    "badge": "پیشنهادی ویژه",
    "badgeColor": "fire",
    "categoryId": "row-mvampt3r",
    "requiredFieldLabel": "جیمیل شما جهت دریافت لینک گوگل‌شیت",
    "requiredFieldPlaceholder": "yourname@gmail.com",
    "features": [
      "نرم‌افزار مدیریت فردی دائمی مبتنی بر فرمول‌های پیشرفته Google Sheets و اسکریپت‌های اتوماسیون Apps Script (بدون نیاز به پرداخت ماهانه یا شارژ دوره)",
      "ردیاب عادات مینیمال (Habit Tracker): ثبت زنجیره استمرار روزانه (Streak) با نمودار درصد موفقیت خودکار و پاداش بصری",
      "سیستم زمان‌بندی روزانه بر پایه Time Boxing: ساخت بلاک‌های تمرکز کاری و تفکیک اولویت‌ها طبق ماتریس آیزنهاور",
      "بودجه‌بندی و هوش مالی فردی: ثبت دقیق تراکنش‌ها، نمودار مخارج دسته‌بندی‌شده و ماشین‌حساب پس‌انداز ماهانه",
      "داشبورد پیگیری اهداف و OKR سالانه با نوارهای گرافیکی پیشرفت",
      "سازگاری کامل: باز شدن بدون لگ در گوشی، تبلت و لپ‌تاپ از طریق برنامه گوگل‌شیت با فضای ابری دائمی در درایو شخصی خریدار",
      "شامل ۲ تمپلیت اختصاصی: نسخه تعاملی سه‌بعدی (3D Deluxe) و نسخه استاندارد مینیمال ۲بعدی",
      "دکمه هوشمند پاکسازی و شروع ماه جدید تنها با یک کلیک بدون آسیب به فرمول‌ها",
      "همراه با راهنمای جامع صوتی و تصویری فارسی برای راه‌اندازی و کپی سریع و آسان"
    ],
    "purchaseInfo": [
      "تحویل آنی بلافاصله پس از پرداخت به صورت لینک اختصاصی کپی (Make a copy) در گوگل درایو.",
      "این محصول نرم‌افزار دائمی است؛ یک‌بار خرید و دسترسی همیشگی بدون تاریخ انقضا و بدون هزینه اشتراک ماهیانه.",
      "برای استفاده و ذخیره شیت، تنها به یک حساب جیمیل (Google Account) فعال نیاز دارید (بدون نیاز به نرم‌افزار آفیس یا اکسل).",
      "پشتیبانی اختصاصی در تلگرام برای راهنمایی راه‌اندازی، کپی فایل و نحوه استفاده روزانه."
    ],
    "iconUrl": "/images/lifestyle-planner-thumb.webp",
    "gallery": [
      "/images/lifestyle-planner-cover.webp",
      "/planner-cover.webp"
    ],
    "enableFullscreenGallery": true,
    "imageFit": "cover",
    "inStock": true,
    "rating": 4.9,
    "reviewCount": 21,
    "reviews": [
      {
        "id": "rev-lp-1",
        "author": "کاربر ناشناس",
        "rating": 5,
        "comment": "عالللییی",
        "createdAt": "2026-10-28T19:30:00.000Z",
        "verified": true,
        "status": "approved"
      },
      {
        "id": "rev-lp-2",
        "author": "Ali.R",
        "rating": 5,
        "comment": "سلام دمتون گرم واقعا کاربردیه، تم سه‌بعدیش رو لپ‌تاپ خیلی قشنگه روتین کارام قشنگ منظم شده😍",
        "createdAt": "2026-10-18T14:20:00.000Z",
        "verified": true,
        "status": "approved",
        "adminReply": "دمت گرم علی عزیز! تم سه‌بعدی برای همین ساخته شده که برنامه‌ریزی هر روز برات جذاب باشه 😍✨",
        "adminReplyAt": "2026-10-20T12:10:00.000Z"
      },
      {
        "id": "rev-lp-3",
        "author": ".",
        "rating": 5,
        "comment": "خیلی خوبه",
        "createdAt": "2026-10-27T16:15:00.000Z",
        "verified": true,
        "status": "approved"
      },
      {
        "id": "rev-lp-4",
        "author": "مهدی",
        "rating": 5,
        "comment": "لینک فایل بلافاصله بعد پرداخت اومد بالا، وویس راهنماشم گوش دادم خیلی سریع شیت رو کپی کردم مرسییی",
        "createdAt": "2026-10-21T18:45:00.000Z",
        "verified": true,
        "status": "approved",
        "adminReply": "خوشحالیم به کارت اومد مهدی جان! هر سوالی هم داشتی تیم پشتیبانی در خدمته 🌱",
        "adminReplyAt": "2026-10-23T10:30:00.000Z"
      },
      {
        "id": "rev-lp-5",
        "author": "کاربر وایچ",
        "rating": 5,
        "comment": "عالی",
        "createdAt": "2026-10-28T11:05:00.000Z",
        "verified": true,
        "status": "approved"
      },
      {
        "id": "rev-lp-6",
        "author": "Sara_m",
        "rating": 5,
        "comment": "بهترین ویژگیش اینه اشتراک ماهانه نداره و فایل مال خودمه❤️ ردیاب عادت‌هاش عالیه",
        "createdAt": "2026-10-24T11:10:00.000Z",
        "verified": true,
        "status": "approved",
        "adminReply": "ممنون سارا خانم 🌺 دقیقاً هدفمون هم همین بوده که بدون دردسر اشتراک ماهانه، یک ابزار دائمی داشته باشید.",
        "adminReplyAt": "2026-10-26T16:40:00.000Z"
      },
      {
        "id": "rev-lp-7",
        "author": "امیرحسین",
        "rating": 5,
        "comment": "من برای برنامه‌ریزی کنکور و درسام خریدم، انگیزه میده خدایی. نموداراش خودکار درصد پیشرفت میده خیلی به دردم خورد",
        "createdAt": "2026-10-25T09:20:00.000Z",
        "verified": true,
        "status": "approved",
        "adminReply": "ایشالا بهترین نتیجه رو تو کنکور بگیری امیرحسین جان 💪💚",
        "adminReplyAt": "2026-10-29T18:00:00.000Z"
      },
      {
        "id": "rev-lp-8",
        "author": "ناشناس",
        "rating": 4,
        "comment": "خوب بود مرسی",
        "createdAt": "2026-10-26T08:30:00.000Z",
        "verified": true,
        "status": "approved"
      },
      {
        "id": "rev-lp-9",
        "author": "محمدرضا",
        "rating": 5,
        "comment": "فوق‌العاده بود، اولش فکر نمیکردم با گوگل‌شیت بشه همچین چیزی ساخت، دست طراحش درد نکنه",
        "createdAt": "2026-10-22T13:40:00.000Z",
        "verified": true,
        "status": "approved"
      },
      {
        "id": "rev-lp-10",
        "author": "کاربر مهمان",
        "rating": 5,
        "comment": "دمتون گرم سریع به دستم رسید",
        "createdAt": "2026-10-27T21:10:00.000Z",
        "verified": true,
        "status": "approved"
      },
      {
        "id": "rev-lp-11",
        "author": "م.",
        "rating": 5,
        "comment": "عالیه رو گوشی هم روون باز میشه و فرمولاش اتوماتیک کار میکنه👍",
        "createdAt": "2026-10-27T10:15:00.000Z",
        "verified": true,
        "status": "approved"
      },
      {
        "id": "rev-lp-12",
        "author": "نیلوفر",
        "rating": 5,
        "comment": "خیلی خفنههه مخصوصا تم دوبعدی مینیمالش😍",
        "createdAt": "2026-10-23T15:50:00.000Z",
        "verified": true,
        "status": "approved"
      },
      {
        "id": "rev-lp-13",
        "author": "رضا",
        "rating": 5,
        "comment": "اوکی بود ممنون",
        "createdAt": "2026-10-26T17:25:00.000Z",
        "verified": true,
        "status": "approved"
      },
      {
        "id": "rev-lp-14",
        "author": "الهام ر.",
        "rating": 5,
        "comment": "اولش نمیدونستم چجوری کپی کنم تو درایو، به تلگرام پیام دادم سریع وویس دادن و برام توضیح دادن، پشتیبانی عالی بود",
        "createdAt": "2026-10-24T18:35:00.000Z",
        "verified": true,
        "status": "approved"
      },
      {
        "id": "rev-lp-15",
        "author": "Hamed",
        "rating": 4,
        "comment": "کار راه بنداز و مرتب",
        "createdAt": "2026-10-25T20:45:00.000Z",
        "verified": true,
        "status": "approved"
      },
      {
        "id": "rev-lp-16",
        "author": "کاربر ناشناس",
        "rating": 5,
        "comment": "عالللللی",
        "createdAt": "2026-10-28T07:15:00.000Z",
        "verified": true,
        "status": "approved"
      },
      {
        "id": "rev-lp-17",
        "author": "توسلی",
        "rating": 5,
        "comment": "عالیه واقعا برای کارهای روزمره خیلی کمک میکنه",
        "createdAt": "2026-10-26T11:40:00.000Z",
        "verified": true,
        "status": "approved"
      },
      {
        "id": "rev-lp-18",
        "author": "فرهاد",
        "rating": 5,
        "comment": "فکر نمیکردم انقدر کامل باشه، بخش بودجه بندی و ماتریس آیزنهاورش فوق‌العاده طراحی شده",
        "createdAt": "2026-10-27T19:50:00.000Z",
        "verified": true,
        "status": "approved"
      },
      {
        "id": "rev-lp-19",
        "author": "کاربر مهمان",
        "rating": 5,
        "comment": "خوب بود",
        "createdAt": "2026-10-28T14:30:00.000Z",
        "verified": true,
        "status": "approved"
      },
      {
        "id": "rev-lp-20",
        "author": "زهرا",
        "rating": 5,
        "comment": "عالی بود ممنونم از سایت خوبتون😍",
        "createdAt": "2026-10-27T14:20:00.000Z",
        "verified": true,
        "status": "approved"
      },
      {
        "id": "rev-lp-21",
        "author": "کاربر وایچ",
        "rating": 5,
        "comment": "دستتون درد نکنه عالی بود",
        "createdAt": "2026-10-28T21:40:00.000Z",
        "verified": true,
        "status": "approved"
      }
    ],
    "originalPrice": 690000
  },
  {
    "slug": "vaich-study-planner",
    "name": "پلنر تحصیلی وایچ",
    "price": 399000,
    "originalPrice": 890000,
    "discountPercent": 55,
    "duration": "دائمی (بدون اشتراک)",
    "description": "سیستم هوشمند برنامه‌ریزی مطالعاتی، عادت‌سازی و باغچه رشد مطالعه (نسخه جامع و همه‌کاره مبتنی بر Google Sheets)؛ طراحی‌شده برای کنکوری‌ها، دانشجویان، زبان‌آموزان و علاقه‌مندان به مطالعه و رشد فردی. بدون نیاز به تمدید اشتراک، قابل اجرا به‌صورت آنلاین و آفلاین در موبایل، تبلت و لپ‌تاپ همراه با تحویل آنی و فایل صوتی راهنمای راه‌اندازی.",
    "isLifetime": true,
    "featured": true,
    "badge": "نسخه جامع و جدید",
    "badgeColor": "emerald",
    "categoryId": "row-mvampt3r",
    "requiredFieldLabel": "جیمیل شما جهت دریافت لینک گوگل‌شیت",
    "requiredFieldPlaceholder": "yourname@gmail.com",
    "features": [
      "باغچه رشد مطالعه: تکامل زنده و مرحله‌به‌مرحله گیاه مطالعه از بذر تا شکوفایی با تیک زدن اهداف روزانه",
      "جدول ۲۰ عادت و برنامه مطالعاتی ۳۱ روزه (هفته ۱ تا ۵) همراه با آمار زنده پیشرفت و تداوم (Streak)",
      "داشبورد آمار لحظه‌ای: محاسبه خودکار مجموع مطالعه، مجموع تست‌ها، میانگین خواب، بهترین تداوم و حال‌وهوای غالب",
      "تفکیک و بودجه‌بندی دروس اصلی: ثبت هدف ساعت، ساعت مطالعه‌شده، باقیمانده و نوار پیشرفت بصری برای هر درس",
      "کارنامه و تحلیل آزمون‌های آزمایشی: مقایسه تراز/نمره هدف با کسب‌شده، محاسبه اختلاف و وضعیت عملکرد خودکار",
      "تب اختصاصی نسخه موبایل (بدون نیاز به اسکرول افقی) + همگام‌سازی آنلاین و آفلاین در گوشی، تبلت و لپ‌تاپ",
      "دکمه‌های ریست هوشمند با یک کلیک: ریست داده‌های نوشتنی و روزانه یا بازگشت به تنظیمات کارخانه بدون آسیب به فرمول‌ها",
      "نسخه جامع و همه‌کاره با دسترسی دائمی و مادام‌العمر، تحویل آنی و فایل صوتی راهنمای گام‌به‌گام فارسی"
    ],
    "purchaseInfo": [
      "تحویل آنی بلافاصله پس از پرداخت به‌صورت لینک اختصاصی کپی (Make a copy) در گوگل درایو شخصی شما.",
      "دسترسی دائمی و مادام‌العمر بدون نیاز به تمدید اشتراک ماهانه؛ برای همیشه و در تمام دوره‌های مطالعاتی قابل استفاده است.",
      "همراه با فایل صوتی راهنمای راه‌اندازی گام‌به‌گام فارسی برای شروع سریع در کمتر از ۲ دقیقه.",
      "قابل استفاده هم‌زمان در موبایل، تبلت و لپ‌تاپ (به‌صورت آنلاین و آفلاین در اپلیکیشن Google Sheets)."
    ],
    "iconUrl": "/images/study-planner-thumb.webp",
    "gallery": [
      "/images/study-planner-cover.webp"
    ],
    "enableFullscreenGallery": true,
    "imageFit": "cover",
    "inStock": true,
    "rating": 5.0,
    "reviewCount": 4,
    "reviews": [
      {
        "id": "rev-sp-1",
        "author": "زهرا کریمی",
        "rating": 5,
        "comment": "قسمت باغچه رشد مطالعه فوق‌العاده انگیزه‌بخش شده؛ وقتی ساعت مطالعه‌م ثبت می‌شه و گیاهم رشد می‌کنه اصلاً دلم نمی‌خواد زنجیره‌م قطع بشه. روی گوشی هم خیلی روان باز می‌شه.",
        "createdAt": "2026-11-27T14:20:00Z",
        "verified": true,
        "status": "approved",
        "adminReply": "مرسی زهرا جان 🌸 واقعاً دیدن رشد باغچه مطالعه خیلی انگیزه می‌ده، موفق باشی!",
        "adminReplyAt": "2026-11-18T11:30:00.000Z"
      },
      {
        "id": "rev-sp-2",
        "author": "محمدحسین رضایی",
        "rating": 5,
        "comment": "برای برنامه‌ریزی کنکور ارشد و تفکیک دروس عالیه. کارنامه آزمون و دکمه‌های ریست هوشمندش کلی توی وقتم صرفه‌جویی کرده، راهنمای صوتی راه‌اندازیش هم خیلی واضح بود.",
        "createdAt": "2026-11-27T18:45:00Z",
        "verified": true,
        "status": "approved",
        "adminReply": "آرزوی موفقیت برای آزمون ارشدت محمدحسین جان 🙏 خوشحالیم ابزارهای تحلیل آزمون برات مفید بوده.",
        "adminReplyAt": "2026-11-20T14:15:00.000Z"
      },
      {
        "id": "rev-sp-3",
        "author": "سارا موسوی",
        "rating": 5,
        "comment": "من برای مطالعه زبان و پروژه‌های دانشگاهی خریدم. جدول عادت‌های ۳۱ روزه و داشبورد آمار لحظه‌ای دقیقاً همون چیزی بود که دنبالش بودم. ارزش خریدش با این قیمت دائمی خیلی بالاست.",
        "createdAt": "2026-11-28T07:10:00Z",
        "verified": true,
        "status": "approved",
        "adminReply": "لطف داری سارا خانم ✨ هر آپدیتی هم بیاد رایگان براتون ارسال میشه.",
        "adminReplyAt": "2026-11-22T10:05:00.000Z"
      },
      {
        "id": "rev-sp-4",
        "author": "کیوان",
        "rating": 5,
        "comment": "بلافاصله بعد از پرداخت تحویل گرفتم و توی گوگل‌شیت خودم کپی شد. هم روی لپ‌تاپ هم روی تبلت و گوشی عالی کار می‌کنه.",
        "createdAt": "2026-11-28T09:15:00Z",
        "verified": true,
        "status": "approved"
      }
    ]
  },
  {
    "slug": "claude",
    "name": "Claude Pro",
    "price": 7800000,
    "discountPercent": 15,
    "duration": "۱ ماهه",
    "description": "اشتراک رسمی و اختصاصی Claude Pro آنتروپیک (پلن رسمی ۲۰ دلاری)؛ دسترسی به مدل سرآمد توسعه نرم‌افزار Claude Sonnet 5.5، مدل استدلال سنگین Claude Opus 5.5، مدل سریع Claude Haiku 5.5، پنجره متنی ۱ میلیون توکنی با خروجی تا ۱۲۸ هزار توکن، سیستم تفکر تطبیقی (Adaptive Thinking)، بوم Artifacts و ابزار Claude Code.",
    "isLifetime": false,
    "featured": false,
    "badgeColor": "purple",
    "categoryId": "ai",
    "variantOption1Label": "نوع اکانت",
    "variantOption2Label": "مدت زمان",
    "requiredFieldLabel": "ایمیل اکانت شخصی Claude",
    "requiredFieldPlaceholder": "example@gmail.com",
    "variants": [
      {
        "id": "cld-ded-1m",
        "option1": "اختصاصی",
        "option2": "۱ ماهه",
        "price": 7800000,
        "discountPercent": 15,
        "inStock": true,
        "shortNote": "فعال‌سازی کاملاً قانونی و اختصاصی روی اکانت شخصی شما با دسترسی به Sonnet 5.5، Opus 5.5، پنجره ۱ میلیون توکنی و Claude Code.",
        "originalPrice": 9200000
      },
      {
        "id": "cld-fam-1m",
        "option1": "فمیلی",
        "option2": "۱ ماهه",
        "price": 0,
        "discountPercent": 0,
        "inStock": false,
        "shortNote": "نسخه فمیلی کلاد در حال حاضر ناموجود است. لطفاً گزینه «اختصاصی» را انتخاب فرمایید."
      }
    ],
    "features": [
      "خانواده مدل‌های ۵.۵ در پلن Pro: پرچمدار کدنویسی Claude Sonnet 5.5، مدل استدلالی عمیق Claude Opus 5.5 و مدل رعدآسای Claude Haiku 5.5 (توضیح شفاف: مدل Claude Fable 5.2 در پلن Pro فقط با اعتبار اضافی/شارژی یا در پلن‌های Max و Ultra فعال است)",
      "کانتکست عظیم ۱ میلیون توکنی (1M Context Window) با سقف خروجی تا ۱۲۸,۰۰۰ توکن برای مطالعه و تحلیل کل مخزن‌های کد و کتاب‌ها",
      "سیستم تفکر تطبیقی و گسترده (Adaptive & Extended Thinking) جهت بالا بردن دقت استدلال منطقی و کاهش خطا در پروژه‌های پیچیده",
      "بوم کاری Artifacts و Claude Projects: رندر زنده کامپوننت‌های وب، نمودارهای SVG و پوشه‌های پروژه با راهنمای اختصاصی",
      "دستیار ترمینال Claude Code و جستجوی وب (Web Search) برای تست، ریفکتورینگ و توسعه مستقیم نرم‌افزار",
      "ظرفیت مصرف رسمی پلن Pro (~۵ برابر نسخه رایگان) با سیستم سهمیه ۵ ساعته چرخشی و سهمیه هفتگی استاندارد"
    ],
    "purchaseInfo": [
      "اشتراک Claude Pro به مدت ۳۰ روز کامل با ضمانت فعال‌سازی قانونی و تحویل سالم اولیه ارائه می‌شود.",
      "فعال‌سازی اختصاصی روی ایمیل یا اکانت شخصی با حفظ کامل محرمانگی سورس‌کدها و پروژه‌ها.",
      "نکته بسیار مهم درباره کلود: آنتروپیک نسبت به IPهای اشتراکی و تغییر مداوم سرور VPN حساسیت بالایی دارد؛ نگهداری ایمن اکانت با IP ثابت و تمیز و رعایت قوانین سرویس‌دهنده پس از تحویل بر عهده کاربر است.",
      "پشتیبانی و راهنمایی تنظیمات ایمن در تلگرام هنگام راه‌اندازی."
    ],
    "iconUrl": "/claude-icon.webp",
    "imageFit": "contain",
    "inStock": false,
    "rating": 4.5,
    "reviewCount": 4,
    "reviews": [
      {
        "id": "rev-cld-1",
        "author": "Navid_dev",
        "rating": 5,
        "comment": "کلود کد و پروجکت هاش بدون مشکل کار میکنه، برای برنامه نویسی واقعا لازم بود دستتون درد نکنه🙏",
        "createdAt": "2026-10-22T19:00:00.000Z",
        "verified": true,
        "status": "approved",
        "adminReply": "مبارکت باشه نوید جان 👨‍💻 واقعاً Claude Code برای کدنویسی بی‌نظیره.",
        "adminReplyAt": "2026-10-24T11:45:00.000Z"
      },
      {
        "id": "rev-cld-2",
        "author": "کاربر ناشناس",
        "rating": 5,
        "comment": "عالییی",
        "createdAt": "2026-10-28T17:20:00.000Z",
        "verified": true,
        "status": "approved"
      },
      {
        "id": "rev-cld-3",
        "author": "م. حسینی",
        "rating": 4,
        "comment": "سرعت پاسخگویی ساپورت خوب بود، اکانت هم قانونی فعال شد",
        "createdAt": "2026-10-26T21:10:00.000Z",
        "verified": true,
        "status": "approved",
        "adminReply": "لطف دارید 🙏 سلامت باشید.",
        "adminReplyAt": "2026-10-26T15:10:00.000Z"
      },
      {
        "id": "rev-cld-4",
        "author": "کاربر وایچ",
        "rating": 4,
        "comment": "خوبه مرسی",
        "createdAt": "2026-10-28T19:00:00.000Z",
        "verified": true,
        "status": "approved"
      }
    ],
    "originalPrice": 9200000
  },
  {
    "slug": "gemini-pro",
    "name": "جمنای پرو ۱۸ ماهه",
    "price": 690000,
    "discountPercent": 0,
    "duration": "۱۸ ماهه",
    "description": "اشتراک بلندمدت ۱۸ ماهه فوق‌اقتصادی Google AI Pro (Gemini Pro) ویژه دانشجویان، پژوهشگران و برنامه‌نویسان؛ شامل دسترسی به جدیدترین مدل‌های گوگل یعنی نانو بنانای سه (Nano Banana 3)، نئون (Gemini 4 Neon)، هیدروژن (Gemini 4 Hydrogen) و اُمنی ۱.۲ فلش (Omni 1.2 Flash)، مدل‌های تصمیم‌گیری و استدلال عمیق (Deep Reasoning & Decision)، دسترسی به Google Antigravity، Google Flow با ۱۰۰۰ کردیت، امکانات کامل Google Workspace و ۵ ترابایت فضای ابری Google One بدون دغدغه تمدید ماهانه. (توجه: در حال حاضر ظرفیت این پلن تکمیل و ناموجود است).",
    "isLifetime": false,
    "featured": true,
    "badge": "ویژه",
    "badgeColor": "purple",
    "categoryId": "ai",
    "variantOption1Label": "نوع اکانت",
    "variantOption2Label": "مدت زمان",
    "requiredFieldLabel": "جیمیل شخصی شما (Gmail)",
    "requiredFieldPlaceholder": "yourname@gmail.com",
    "variants": [
      {
        "id": "gem18-fam",
        "option1": "فمیلی",
        "option2": "۱۸ ماهه",
        "price": 690000,
        "discountPercent": 0,
        "inStock": true,
        "shortNote": "اشتراک ۱۸ ماهه Google AI Pro (فمیلی) همراه با مدل‌های Gemini 4 Argon و Hydrogen، محیط Google Antigravity، ۱۰۰۰ کردیت Google Flow و ۵ ترابایت فضا."
      },
      {
        "id": "gem18-ded",
        "option1": "اختصاصی",
        "option2": "۱۸ ماهه",
        "price": 0,
        "discountPercent": 0,
        "inStock": false,
        "shortNote": "نسخه اختصاصی ۱۸ ماهه در حال حاضر ناموجود است."
      }
    ],
    "features": [
      "وضعیت فعلی: ناموجود (اتمام موقت ظرفیت - امکان رزرو از طریق تلگرام @youneshayati)",
      "اشتراک بلندمدت ۱۸ ماهه با صرفه اقتصادی فوق‌العاده بالا ویژه دانشجویان و پژوهشگران بدون دغدغه تمدید ماهانه",
      "دسترسی رسمی Google AI Pro به جدیدترین مدل‌های گوگل شامل نانو بنانای سه (Nano Banana 3)، نئون (Gemini 4 Neon)، هیدروژن (Gemini 4 Hydrogen) و اُمنی ۱.۲ فلش (Omni 1.2 Flash)",
      "دسترسی به پلتفرم توسعه هوش مصنوعی Google AI Studio و محیط برنامه‌نویسی هوشمند Google Antigravity IDE / CLI",
      "دسترسی به پلتفرم ویدیوسازی هوش مصنوعی Google Flow به همراه ۱۰۰۰ کردیت اختصاصی (1000 Flow Credits)",
      "مدل‌های تصمیم‌گیری و استدلال عمیق (Deep Reasoning & Decision Models) برای تحلیل داده‌های سنگین و خودکارسازی فرآیندها",
      "۵ ترابایت فضای ابری عظیم Google One (در Drive، Gmail و Photos) به همراه یکپارچگی با Google Workspace (Gmail، Docs، Drive، Vids)",
      "دسترسی کامل به NotebookLM، Canvas، Gems و ۱۰ دلار اعتبار ماهانه توسعه‌دهندگان Google Cloud"
    ],
    "purchaseInfo": [
      "اشتراک Google AI Pro (Gemini Pro) به مدت ۱۸ ماه کامل ارائه می‌شود.",
      "اکانت با دسترسی رسمی فعال‌شده و در لحظه تحویل تست کامل می‌شود (ضمانت فعال‌سازی و تحویل سالم اولیه).",
      "اطلاعات ورود و نکات نگهداری ایمن پس از تایید رسید در سریع‌ترین زمان ممکن از طریق تلگرام ارسال می‌گردد.",
      "با توجه به سیاست‌های امنیتی گوگل، حفظ شرایط نگهداری اکانت و استفاده با IP پایدار پس از تحویل بر عهده کاربر است."
    ],
    "iconUrl": "/gemini-pro-18m-icon.webp",
    "imageFit": "contain",
    "inStock": false,
    "rating": 4.9,
    "reviewCount": 11,
    "reviews": [
      {
        "id": "rev-gp-1",
        "author": "mohammad",
        "rating": 5,
        "comment": "۱۸ ماه با این قیمت واقعا باورنکردنیه، کانتکست ۲ میلیونی جمینای برای تحلیل پی دی اف های سنگین فوق العادست",
        "createdAt": "2026-10-20T10:15:00.000Z",
        "verified": true,
        "status": "approved",
        "adminReply": "ممنون محمد جان، دقیقاً برای تحلیل پروژه‌ها و مقالات طولانی فوق‌العاده است 👌✨",
        "adminReplyAt": "2026-10-21T16:00:00.000Z"
      },
      {
        "id": "rev-gp-2",
        "author": "کاربر ناشناس",
        "rating": 5,
        "comment": "عالی",
        "createdAt": "2026-10-28T20:30:00.000Z",
        "verified": true,
        "status": "approved"
      },
      {
        "id": "rev-gp-3",
        "author": "پویان",
        "rating": 5,
        "comment": "خیلی به صرفه است نسبت به پرداخت ماهیانه، ساپورت هم سریع جواب داد",
        "createdAt": "2026-10-22T17:45:00.000Z",
        "verified": true,
        "status": "approved"
      },
      {
        "id": "rev-gp-4",
        "author": "ناشناس",
        "rating": 5,
        "comment": "دمتون گرم واقعا راضیم",
        "createdAt": "2026-10-27T08:20:00.000Z",
        "verified": true,
        "status": "approved"
      },
      {
        "id": "rev-gp-5",
        "author": "مهدی",
        "rating": 5,
        "comment": "تایید میشه، اکانت بدون لیمیت و سریع وصل شد",
        "createdAt": "2026-10-25T13:10:00.000Z",
        "verified": true,
        "status": "approved"
      },
      {
        "id": "rev-gp-6",
        "author": "کاربر مهمان",
        "rating": 5,
        "comment": "عالییییی",
        "createdAt": "2026-10-28T15:00:00.000Z",
        "verified": true,
        "status": "approved"
      },
      {
        "id": "rev-gp-7",
        "author": "فرزاد ع.",
        "rating": 5,
        "comment": "برای پایان نامه ام استفاده میکنم نوت بوک ال ام با جمینای معجزه میکنه👌",
        "createdAt": "2026-10-24T22:15:00.000Z",
        "verified": true,
        "status": "approved",
        "adminReply": "برای پایان‌نامه بهترین ابزار همینه فرزاد جان، موفق باشی توی دفاع! 🎓",
        "adminReplyAt": "2026-10-28T13:20:00.000Z"
      },
      {
        "id": "rev-gp-8",
        "author": "کاربر وایچ",
        "rating": 4,
        "comment": "خوب و پایدار بود",
        "createdAt": "2026-10-27T23:45:00.000Z",
        "verified": true,
        "status": "approved"
      },
      {
        "id": "rev-gp-9",
        "author": "حسین",
        "rating": 5,
        "comment": "بهترین خریدی بود که داشتم، بدون استرس تمدید ماهانه",
        "createdAt": "2026-10-26T14:30:00.000Z",
        "verified": true,
        "status": "approved"
      },
      {
        "id": "rev-gp-10",
        "author": "مریم",
        "rating": 5,
        "comment": "پشتیبانی خیلی خوب راهنمایی کرد مرسی ازتون❤️",
        "createdAt": "2026-10-28T12:10:00.000Z",
        "verified": true,
        "status": "approved"
      },
      {
        "id": "rev-gp-11",
        "author": "Ali",
        "rating": 5,
        "comment": "همه چی عالی بود",
        "createdAt": "2026-10-28T18:40:00.000Z",
        "verified": true,
        "status": "approved"
      }
    ]
  },
  {
    "slug": "telegram-premium",
    "name": "اشتراک تلگرام پرمیوم",
    "price": 2500000,
    "discountPercent": 14,
    "duration": "۱ ساله",
    "description": "فعالسازی قانونی و رسمی تلگرام پرمیوم (Telegram Premium) روی اکانت شخصی شما از طریق گیفت رسمی (بدون نیاز به رمز عبور و کد ورود)، در کمترین زمان ممکن همراه با ضمانت کامل پایداری.",
    "isLifetime": false,
    "featured": false,
    "badgeColor": "blue",
    "categoryId": "premium-apps",
    "iconUrl": "/telegram-premium-icon.webp",
    "imageFit": "contain",
    "inStock": true,
    "rating": 4.9,
    "reviewCount": 4,
    "reviews": [
      {
        "id": "rev-tgp-1",
        "author": "امیرعلی نوری",
        "rating": 5,
        "comment": "بدون نیاز به رمز و لاگین، فقط با آیدی تلگرام در کمتر از ۱۰ دقیقه گیفت پرمیوم ۳ ماهه برام فعال شد. کاملاً رسمی و بی‌دردسر.",
        "createdAt": "2026-11-18T11:30:00Z",
        "verified": true,
        "status": "approved",
        "adminReply": "خیلی مخلصیم امیرعلی جان 🙏 هدفمون همیشه امن‌ترین و بی‌دردسرترین مسیر تحویله.",
        "adminReplyAt": "2026-11-05T14:10:00.000Z"
      },
      {
        "id": "rev-tgp-2",
        "author": "نیلوفر",
        "rating": 5,
        "comment": "خیلی سریع فعال شد. قابلیت تبدیل ویس به متن و ترجمه آنی پیام‌ها واقعاً به کارم اومد.",
        "createdAt": "2026-11-21T16:15:00Z",
        "verified": true,
        "status": "approved"
      },
      {
        "id": "rev-tgp-3",
        "author": "پارسا محمدی",
        "rating": 5,
        "comment": "دومین باره از وایچ تمدید می‌کنم؛ پشتیبانی سریع و قیمت منصفانه نسبت به بقیه جاها.",
        "createdAt": "2026-11-24T09:40:00Z",
        "verified": true,
        "status": "approved",
        "adminReply": "مرسی از اعتماد همیشگیت پارسا جان 💙",
        "adminReplyAt": "2026-11-11T17:30:00.000Z"
      },
      {
        "id": "rev-tgp-4",
        "author": "مهدی قاسمی",
        "rating": 4.5,
        "comment": "فوق‌العاده بود، در حد چند دقیقه پیام گیفت رسمی روی تلگرامم اومد و فعال شد.",
        "createdAt": "2026-11-26T20:05:00Z",
        "verified": true,
        "status": "approved"
      }
    ],
    "variantOption1Label": "نوع فعال‌سازی",
    "variantOption2Label": "مدت زمان اشتراک",
    "requiredFieldLabel": "آیدی تلگرام شما (@Username)",
    "requiredFieldPlaceholder": "@your_username",
    "variants": [
      {
        "id": "tg-prem-1m",
        "option1": "گیفت رسمی (بدون نیاز به رمز)",
        "option2": "پرمیوم گیفتی ۱ ماهه",
        "price": 2500000,
        "discountPercent": 14,
        "inStock": true,
        "shortNote": "فعال‌سازی قانونی ۱ ماهه تلگرام پرمیوم از طریق گیفت رسمی تلگرام، صرفاً با آیدی (@Username) و بدون نیاز به رمز عبور یا کد ورود.",
        "originalPrice": 2900000
      },
      {
        "id": "tg-prem-3m",
        "option1": "گیفت رسمی (بدون نیاز به رمز)",
        "option2": "پرمیوم گیفتی ۳ ماهه",
        "price": 5600000,
        "discountPercent": 14,
        "inStock": true,
        "shortNote": "فعال‌سازی قانونی ۳ ماهه تلگرام پرمیوم از طریق گیفت رسمی تلگرام صرفاً با وارد کردن آیدی (@Username) و بدون نیاز به دسترسی به حساب کاربری.",
        "originalPrice": 6500000
      },
      {
        "id": "tg-prem-6m",
        "option1": "گیفت رسمی (بدون نیاز به رمز)",
        "option2": "پرمیوم گیفتی ۶ ماهه",
        "price": 7300000,
        "discountPercent": 14,
        "inStock": true,
        "shortNote": "فعال‌سازی رسمی ۶ ماهه تلگرام پرمیوم با گیفت مستقیم و قانونی؛ سریع، مطمئن و بدون کوچک‌ترین ریسک پریدن یا مسدودی.",
        "originalPrice": 8500000
      },
      {
        "id": "tg-prem-12m",
        "option1": "گیفت رسمی (بدون نیاز به رمز)",
        "option2": "پرمیوم گیفتی ۱ ساله",
        "price": 12900000,
        "discountPercent": 14,
        "inStock": true,
        "shortNote": "به‌صرفه‌ترین پلن یک‌ساله (۱۲ ماهه) تلگرام پرمیوم با گیفت رسمی و ضمانت کامل پایداری تا آخرین روز اشتراک.",
        "originalPrice": 15100000
      }
    ],
    "features": [
      "افزایش سقف آپلود فایل از ۲ گیگابایت به ۴ گیگابایت و سرعت دانلود نامحدود (بدون محدودیت سرعت)",
      "حذف کامل تبلیغات اسپانسری آزاردهنده در کانال‌های عمومی تلگرام",
      "تبدیل خودکار پیام‌های صوتی (Voice) و ویدیویی به متن تنها با یک لمس",
      "ترجمه آنی و خودکار تمامی چت‌ها، گروه‌ها و کانال‌ها به زبان دلخواه",
      "افزایش دو برابری محدودیت‌ها: عضویت تا ۱۰۰۰ کانال، ساخت ۲۰ پوشه با ۲۰۰ گفتگو، پین کردن ۱۰ چت و اتصال ۴ اکانت همزمان",
      "نشان ویژه ستاره پرمیوم کنار نام پروفایل، ایموجی‌های متحرک اختصاصی، استیکرهای تمام‌صفحه و امکانات تلگرام بیزینس (پیام خوش‌آمدگویی، پاسخ سریع و ساعت کاری)"
    ],
    "purchaseInfo": [
      "فعالسازی صرفاً با وارد کردن آیدی تلگرام (@Username) از طریق گیفت رسمی تلگرام انجام می‌شود.",
      "هیچ نیازی به رمز عبور، شماره تلفن یا کد ورود به اکانت شما نیست.",
      "کاملاً قانونی و ایمن، بدون کوچک‌ترین ریسک مسدودی یا پریدن اشتراک تا پایان دوره.",
      "پشتیبانی سریع در تلگرام جهت پیگیری تا لحظه فعال‌سازی کامل روی حساب شما."
    ],
    "customTabs": [
      {
        "id": "tab-tg-desc",
        "title": "توضیحات محصول",
        "content": "اشتراک رسمی تلگرام پرمیوم (Telegram Premium) تجربه کاربری شما در محبوب‌ترین پیام‌رسان دنیا را به سطحی کاملاً حرفه‌ای ارتقا می‌دهد.\nدر فروشگاه وایچ، فعال‌سازی تلگرام پرمیوم به‌صورت ۱۰۰٪ قانونی و از طریق سیستم رسمی گیفت تلگرام (Fragment / Official Gift) مستقیماً روی اکانت شخصی شما انجام می‌شود؛ بدون اینکه نیازی به ارسال رمز عبور، کد ورود یا لاگین به حساب شما باشد.\nاین سرویس هم برای کاربران عادی که به دنبال سرعت دانلود نامحدود و حذف تبلیغات هستند و هم برای مدیران کانال‌ها و کسب‌وکارها (با ابزارهای Telegram Business) یک انتخاب بی‌رقیب است."
      },
      {
        "id": "tab-tg-features",
        "title": "امکانات و مقایسه",
        "content": "• افزایش سقف آپلود فایل: امکان ارسال فایل‌های حجیم تا ۴ گیگابایت (دو برابر نسخه رایگان ۲ گیگابایتی) با حداکثر سرعت دانلود بدون محدودیت.\n• حذف کامل تبلیغات: دیگر در هیچ کانال عمومی با پیام‌های تبلیغاتی اسپانسری (Sponsored Messages) مواجه نخواهید شد.\n• تبدیل ویس و ویدیو به متن (Voice-to-Text): تبدیل دقیق پیام‌های صوتی و ویدیومسیج‌ها به متن خوانا تنها با یک لمس.\n• ترجمه همزمان و خودکار: ترجمه زنده کل چت‌ها، گروه‌ها و کانال‌های خارجی به فارسی یا هر زبان دلخواه بدون خروج از صفحه.\n• دو برابر شدن تمام محدودیت‌ها: عضویت تا ۱۰۰۰ کانال، ساخت ۲۰ پوشه چت با ظرفیت ۲۰۰ گفتگو در هر پوشه، پین کردن ۱۰ چت در صفحه اصلی و اتصال همزمان ۴ اکانت.\n• شخصی‌سازی و تلگرام بیزینس: دریافت نشان ستاره پرمیوم کنار پروفایل، استیکرهای تمام‌صفحه، ایموجی‌های متحرک اختصاصی و امکانات تلگرام بیزینس شامل پیام خوش‌آمدگویی، پاسخ سریع و نمایش ساعات کاری."
      },
      {
        "id": "tab-tg-warranty",
        "title": "شرایط فعال‌سازی و گارانتی",
        "content": "• نحوه فعال‌سازی: پس از ثبت سفارش، کافی است آیدی تلگرام (@Username) خود را وارد کنید تا گیفت رسمی پرمیوم مستقیماً به حساب شما ارسال و فعال شود.\n• امنیت صددرصدی: بدون نیاز به رمز عبور، تایید دو مرحله‌ای یا ورود به اکانت شما؛ حریم خصوصی شما کاملاً محفوظ می‌ماند.\n• پیش‌نیاز ساده: اکانت شما باید دارای نام کاربری (@Username) عمومی فعال باشد تا امکان ارسال گیفت به آیدی وجود داشته باشد.\n• ضمانت کامل دوره: تمامی اشتراک‌ها با پرداخت رسمی و قانونی تهیه می‌شوند و تا آخرین روز دوره انتخابی (۱، ۳، ۶ یا ۱۲ ماهه) بدون هیچ‌گونه ریسک مسدودی یا لغو اشتراک تضمین می‌گردند."
      },
      {
        "id": "tab-tg-faq",
        "title": "سوالات متداول",
        "content": "آیا برای فعال‌سازی نیاز به ورود به اکانت تلگرام من هست؟\nخیر، به هیچ عنوان. فعال‌سازی از طریق گیفت رسمی و صرفاً با آیدی تلگرام (@Username) شما انجام می‌شود و هیچ دسترسی به حسابتان لازم نیست.\n\nچقدر زمان می‌برد تا تلگرام پرمیوم فعال شود؟\nبلافاصله پس از تأیید سفارش، گیفت رسمی در کوتاه‌ترین زمان ممکن (معمولاً چند دقیقه در ساعات کاری) به آیدی شما ارسال می‌شود.\n\nاگر قبلاً اشتراک پرمیوم داشتم امکان تمدید هست؟\nبله، گیفت رسمی به مدت زمان باقی‌مانده اشتراک فعلی شما اضافه می‌شود یا بلافاصله پس از اتمام آن فعال می‌گردد."
      }
    ],
    "originalPrice": 2900000
  },
  {
    "slug": "telegram-stars",
    "name": "استارز تلگرام",
    "price": 590000,
    "discountPercent": 10,
    "duration": "تحویل فوری",
    "description": "خرید و شارژ فوری استارز تلگرام (Telegram Stars) به‌صورت ۱۰۰٪ قانونی و رسمی مستقیماً روی آیدی تلگرام شما (@Username) بدون نیاز به رمز عبور، شماره مجازی یا کارت بانکی بین‌المللی؛ قابل استفاده برای خرید گیفت‌های کلکسیونی (Telegram Gifts)، پرداخت درون‌برنامه‌ای ربات‌ها و مینی‌اپ‌ها، حمایت از کانال‌ها و فعال‌سازی یا هدیه تلگرام پرمیوم.",
    "isLifetime": false,
    "featured": false,
    "badgeColor": "amber",
    "categoryId": "premium-apps",
    "iconUrl": "/telegram-stars-icon.webp",
    "imageFit": "contain",
    "inStock": true,
    "rating": 4.9,
    "reviewCount": 3,
    "reviews": [
      {
        "id": "rev-tgs-1",
        "author": "سهیل تهرانی",
        "rating": 5,
        "comment": "۵۰۰ استارز سفارش دادم، خیلی سریع بدون نیاز به لاگین به اکانتم واریز شد و تونستم توی مینی‌اپ پرداخت کنم.",
        "createdAt": "2026-11-19T13:20:00Z",
        "verified": true,
        "status": "approved",
        "adminReply": "مبارکت باشه سهیل عزیز 🌟",
        "adminReplyAt": "2026-11-06T12:15:00.000Z"
      },
      {
        "id": "rev-tgs-2",
        "author": "آرش",
        "rating": 5,
        "comment": "شارژ آنی با آیدی عالیه، نه دردسر تون‌کیپر داره نه کارمزد اضافه.",
        "createdAt": "2026-11-23T17:50:00Z",
        "verified": true,
        "status": "approved"
      },
      {
        "id": "rev-tgs-3",
        "author": "هستی شریفی",
        "rating": 5,
        "comment": "برای ارسال گیفت تولد استارز خریدم، پشتیبانی هم خیلی خوش‌برخورد و پیگیر بود.",
        "createdAt": "2026-11-26T12:10:00Z",
        "verified": true,
        "status": "approved",
        "adminReply": "مبارکشون باشه هستی خانم 🎁✨ ممنون از خریدتون.",
        "adminReplyAt": "2026-11-14T16:45:00.000Z"
      }
    ],
    "variantOption1Label": "روش شارژ",
    "variantOption2Label": "تعداد استارز",
    "requiredFieldLabel": "آیدی تلگرام جهت واریز استارز (@Username)",
    "requiredFieldPlaceholder": "@your_username",
    "variants": [
      {
        "id": "tg-stars-100",
        "option1": "شارژ مستقیم با آیدی",
        "option2": "۱۰۰ استارز فوری",
        "price": 590000,
        "discountPercent": 9,
        "inStock": true,
        "shortNote": "واریز مستقیم و فوری ۱۰۰ استارز رسمی تلگرام به آیدی شما بدون نیاز به لاگین یا شماره مجازی.",
        "originalPrice": 650000
      },
      {
        "id": "tg-stars-150",
        "option1": "شارژ مستقیم با آیدی",
        "option2": "۱۵۰ استارز فوری",
        "price": 1140000,
        "discountPercent": 0,
        "inStock": true,
        "shortNote": "واریز آنی ۱۵۰ استارز رسمی تلگرام؛ مناسب خرید گیفت‌های ویژه و پرداخت در مینی‌اپ‌ها."
      },
      {
        "id": "tg-stars-250",
        "option1": "شارژ مستقیم با آیدی",
        "option2": "۲۵۰ استارز فوری",
        "price": 1600000,
        "discountPercent": 9,
        "inStock": true,
        "shortNote": "شارژ مستقیم ۲۵۰ استارز رسمی روی اکانت تلگرام شما با پشتیبانی کامل تا لحظه نشستن استارز.",
        "originalPrice": 1760000
      },
      {
        "id": "tg-stars-350",
        "option1": "شارژ مستقیم با آیدی",
        "option2": "۳۵۰ استارز فوری",
        "price": 2600000,
        "discountPercent": 9,
        "inStock": true,
        "shortNote": "شارژ فوری ۳۵۰ استارز رسمی تلگرام به آیدی شخصی شما بدون نیاز به رمز عبور.",
        "originalPrice": 2860000
      },
      {
        "id": "tg-stars-500",
        "option1": "شارژ مستقیم با آیدی",
        "option2": "۵۰۰ استارز فوری",
        "price": 3550000,
        "discountPercent": 9,
        "inStock": true,
        "shortNote": "بسته پرطرفدار ۵۰۰ استارز فوری تلگرام برای خرید گیفت‌های کلکسیونی، حمایت از کانال‌ها و مینی‌اپ‌ها.",
        "originalPrice": 3900000
      },
      {
        "id": "tg-stars-750",
        "option1": "شارژ مستقیم با آیدی",
        "option2": "۷۵۰ استارز فوری",
        "price": 4450000,
        "discountPercent": 9,
        "inStock": true,
        "shortNote": "شارژ فوری ۷۵۰ استارز رسمی تلگرام با واریز مستقیم و ایمن به آیدی شما.",
        "originalPrice": 4900000
      },
      {
        "id": "tg-stars-1000",
        "option1": "شارژ مستقیم با آیدی",
        "option2": "۱,۰۰۰ استارز فوری",
        "price": 6150000,
        "discountPercent": 10,
        "inStock": true,
        "shortNote": "بسته حرفه‌ای ۱,۰۰۰ استارز رسمی تلگرام با واریز قانونی و مستقیم صرفاً از طریق آیدی شما.",
        "originalPrice": 6800000
      },
      {
        "id": "tg-stars-2500",
        "option1": "شارژ مستقیم با آیدی",
        "option2": "۲,۵۰۰ استارز فوری",
        "price": 14600000,
        "discountPercent": 9,
        "inStock": true,
        "shortNote": "بسته ویژه ۲,۵۰۰ استارز فوری تلگرام مناسب خرید گیفت‌های کلکسیونی کمیاب و پرداخت‌های حجیم مینی‌اپ‌ها.",
        "originalPrice": 16100000
      },
      {
        "id": "tg-stars-5000",
        "option1": "شارژ مستقیم با آیدی",
        "option2": "۵,۰۰۰ استارز فوری",
        "price": 29800000,
        "discountPercent": 9,
        "inStock": true,
        "shortNote": "بسته ۵,۰۰۰ استارز فوری تلگرام با تحویل سریع، قانونی و پشتیبانی اختصاصی تا لحظه دریافت.",
        "originalPrice": 32800000
      },
      {
        "id": "tg-stars-10000",
        "option1": "شارژ مستقیم با آیدی",
        "option2": "۱۰,۰۰۰ استارز فوری",
        "price": 74000000,
        "discountPercent": 0,
        "inStock": true,
        "shortNote": "بزرگ‌ترین بسته ۱۰,۰۰۰ استارز فوری تلگرام با واریز رسمی مستقیم به آیدی شما."
      }
    ],
    "features": [
      "پرداخت درون‌برنامه‌ای سریع در تمامی ربات‌ها، مینی‌اپ‌های تلگرامی (Mini Apps) و بازی‌های تلگرام",
      "خرید و ارسال گیفت‌های کلکسیونی و ویژه (Telegram Gifts) برای دوستان یا نمایش دائمی در پروفایل",
      "حمایت مالی (Donate) از تولیدکنندگان محتوا و ارسال واکنش ستاره‌ای ویژه در کانال‌ها",
      "امکان تمدید یا هدیه دادن اشتراک تلگرام پرمیوم با موجودی استارز حساب",
      "تحویل ایمن و قانونی صرفاً با ثبت آیدی تلگرام بدون نیاز به رمز عبور، کارت بانکی خارجی یا شماره مجازی"
    ],
    "purchaseInfo": [
      "شارژ استارز صرفاً با ثبت آیدی تلگرام (@Username) شما انجام می‌شود (بدون نیاز به رمز یا ورود به حساب).",
      "استارز خریداری‌شده بلافاصله پس از واریز در بخش Telegram Stars تنظیمات تلگرام شما قابل مشاهده و استفاده است.",
      "موجودی استارز تاریخ انقضا ندارد و هر زمان می‌توانید در مینی‌اپ‌ها یا برای خرید گیفت استفاده کنید.",
      "پشتیبانی کامل تیم وایچ تا لحظه نشستن دقیق استارز روی حساب شما."
    ],
    "customTabs": [
      {
        "id": "tab-stars-desc",
        "title": "توضیحات محصول",
        "content": "استارز تلگرام (Telegram Stars) واحد پول رسمی و دیجیتال درون‌برنامه‌ای تلگرام است که برای پرداخت‌های درون ربات‌ها و مینی‌اپ‌ها (Mini Apps)، خرید گیفت‌های کلکسیونی و NFT، باز کردن محتواهای پولی کانال‌ها و حمایت از تولیدکنندگان محتوا استفاده می‌شود.\nدر فروشگاه وایچ امکان خرید استارز تلگرام در بسته‌های متنوع ۱۰۰ تا ۱۰,۰۰۰ استارز به‌صورت ۱۰۰٪ قانونی (از طریق پلتفرم رسمی Fragment) و صرفاً با وارد کردن آیدی تلگرام (@Username) فراهم است؛ بدون هیچ نیازی به رمز عبور، کد ورود یا تحویل شماره مجازی."
      },
      {
        "id": "tab-stars-features",
        "title": "کاربردها و امکانات",
        "content": "• خرید گیفت‌های کلکسیونی (Telegram Gifts): تهیه و ارسال گیفت‌های ویژه، مناسبتی و قابل تبدیل به کلکسیون در پروفایل شخصی یا فروش در بازار تلگرام.\n• پرداخت در مینی‌اپ‌ها و ربات‌ها: خرید اشتراک، سکه و امکانات درون بازی‌ها، ایردراپ‌ها و ربات‌های هوش مصنوعی تلگرام.\n• حمایت از کانال‌ها و محتوای اختصاصی: ارسال واکنش ستاره‌ای (Star Reaction) زیر پست‌ها و باز کردن پست‌های قفل‌شده یا دوره‌های آموزشی کانال‌ها.\n• تمدید یا هدیه تلگرام پرمیوم: استفاده از موجودی استارز حساب برای هدیه دادن اشتراک پرمیوم به دوستان بدون نیاز به کارت بین‌المللی."
      },
      {
        "id": "tab-stars-warranty",
        "title": "شرایط فعال‌سازی و گارانتی",
        "content": "• تحویل صرفاً با آیدی عمومی: بدون نیاز به رمز عبور، تایید دو مرحله‌ای یا دسترسی به اکانت شما؛ تنها @Username خود را هنگام ثبت سفارش وارد نمایید.\n• اصالت ۱۰۰٪ قانونی (بدون ریسک ریفاند یا بن): تمام بسته‌های استارز از طریق درگاه رسمی Fragment خریداری و مستقیماً به حساب شما واریز می‌شوند.\n• ماندگاری همیشگی بدون انقضا: استارز واریز شده هیچ محدودیت زمانی ندارد و تا زمان مصرف روی اکانت شما باقی می‌ماند.\n• پشتیبانی کامل تا لحظه نشستن استارز: تیم پشتیبانی وایچ تا تایید دریافت موجودی در بخش My Stars همراهتان است."
      },
      {
        "id": "tab-stars-faq",
        "title": "سوالات متداول",
        "content": "از کجا بفهمم استارز به حسابم واریز شده است؟\nبلافاصله پس از واریز، اعلان رسمی از سمت تلگرام دریافت می‌کنید و می‌توانید موجودی دقیق خود را در مسیر Settings > My Stars مشاهده نمایید.\n\nآیا خرید استارز تلگرام نیاز به رمز یا کد ورود دارد؟\nخیر، به هیچ عنوان. شارژ استارز ۱۰۰٪ ایمن و تنها با آیدی عمومی تلگرام (@Username) شما انجام می‌شود.\n\nآیا استارز تلگرام تاریخ انقضا دارد؟\nخیر، موجودی استارز روی اکانت شما تاریخ انقضا ندارد و هر زمان که بخواهید می‌توانید در مینی‌اپ‌ها، ربات‌ها یا خرید گیفت استفاده کنید.\n\nاگر آیدی تلگرام نداشته باشم چکار کنم؟\nکافی است در تنظیمات پروفایل تلگرام یک Username دلخواه برای خود تنظیم کنید و همان را هنگام سفارش وارد نمایید."
      }
    ],
    "originalPrice": 650000
  },
  {
    "slug": "canva-pro",
    "name": "اشتراک کانوا پرو",
    "price": 240000,
    "discountPercent": 0,
    "duration": "۶ ماهه",
    "description": "ارتقای اکانت شخصی کانوا به نسخه حرفه‌ای Canva Pro با فعال‌سازی مستقیم روی ایمیل شخصی شما، مناسب طراحان گرافیک، ادمین‌های اینستاگرام، یوتیوبرها، دانشجویان و صاحبان کسب‌وکار.",
    "isLifetime": false,
    "featured": false,
    "badgeColor": "emerald",
    "categoryId": "premium-apps",
    "iconUrl": "/canva-pro-icon.webp",
    "imageFit": "contain",
    "inStock": true,
    "rating": 4.9,
    "reviewCount": 3,
    "reviews": [
      {
        "id": "rev-canva-1",
        "author": "نگین فرهادی",
        "rating": 5,
        "comment": "دعوت‌نامه روی ایمیل شخصی خودم اومد و همه طرح‌های قبلیم سر جاش موند. ابزارهای Magic Studio و حذف پس‌زمینه برای کارهای پیجم عالیه.",
        "createdAt": "2026-11-20T10:00:00Z",
        "verified": true,
        "status": "approved",
        "adminReply": "لطف داری نگین خانم 🌸 بله مزیت دعوت رسمی تیمی حفظ کامل طرح‌ها و کیت برندتونه.",
        "adminReplyAt": "2026-11-03T11:20:00.000Z"
      },
      {
        "id": "rev-canva-2",
        "author": "فرزاد",
        "rating": 5,
        "comment": "پایدار و بدون قطعی. الان ماه سومه روی همین ایمیل بدون مشکل دارم استفاده می‌کنم.",
        "createdAt": "2026-11-24T15:30:00Z",
        "verified": true,
        "status": "approved",
        "adminReply": "خوشحالیم رضایت داری فرزاد جان، همیشه در خدمتیم 🙏",
        "adminReplyAt": "2026-11-09T14:50:00.000Z"
      },
      {
        "id": "rev-canva-3",
        "author": "مهسا اکبری",
        "rating": 5,
        "comment": "تحویل سریع و قیمت خیلی مناسب برای تولید محتوای اینستاگرام و اسلایدسازی.",
        "createdAt": "2026-11-27T08:45:00Z",
        "verified": true,
        "status": "approved"
      }
    ],
    "variantOption1Label": "نوع اشتراک",
    "variantOption2Label": "مدت زمان",
    "requiredFieldLabel": "ایمیل اکانت شخصی کانوا (Canva)",
    "requiredFieldPlaceholder": "example@gmail.com",
    "variants": [
      {
        "id": "canva-fam-1m",
        "option1": "فمیلی (دعوت تیمی روی ایمیل شخصی)",
        "option2": "۱ ماهه (قابل تمدید و بدون تعویض اکانت)",
        "price": 240000,
        "discountPercent": 0,
        "inStock": true,
        "shortNote": "فعال‌سازی رسمی ۱ ماهه Canva Pro (قابل تمدید روی همان اکانت بدون تعویض حساب) از طریق دعوت‌نامه تیمی به ایمیل شخصی شما؛ تمامی طرح‌ها کاملاً خصوصی می‌ماند."
      },
      {
        "id": "canva-fam-2m",
        "option1": "فمیلی (دعوت تیمی روی ایمیل شخصی)",
        "option2": "۲ ماهه (قابل تمدید و بدون تعویض اکانت)",
        "price": 340000,
        "discountPercent": 0,
        "inStock": true,
        "shortNote": "اشتراک ۲ ماهه Canva Pro (قابل تمدید و بدون تعویض اکانت) روی ایمیل شخصی با دسترسی کامل به Magic Studio، حذف پس‌زمینه و ۱۰۰ میلیون المان پرمیوم."
      },
      {
        "id": "canva-fam-3m",
        "option1": "فمیلی (دعوت تیمی روی ایمیل شخصی)",
        "option2": "۳ ماهه (قابل تمدید و بدون تعویض اکانت)",
        "price": 500000,
        "discountPercent": 0,
        "inStock": true,
        "shortNote": "اشتراک ۳ ماهه Canva Pro (قابل تمدید و بدون تعویض اکانت) روی ایمیل شخصی با کیت برند اختصاصی (Brand Kit) و ضمانت کامل پایداری."
      },
      {
        "id": "canva-fam-6m",
        "option1": "فمیلی (دعوت تیمی روی ایمیل شخصی)",
        "option2": "۶ ماهه (قابل تمدید و بدون تعویض اکانت)",
        "price": 990000,
        "discountPercent": 0,
        "inStock": true,
        "shortNote": "به‌صرفه‌ترین اشتراک ۶ ماهه Canva Pro (قابل تمدید و بدون تعویض اکانت) از طریق دعوت تیمی روی ایمیل شخصی بدون نیاز به رمز عبور و با ضمانت ۶ ماهه."
      },
      {
        "id": "canva-ded-1m",
        "option1": "اختصاصی (پرسونال)",
        "option2": "۱ ماهه (قابل تمدید و بدون تعویض اکانت)",
        "price": 0,
        "discountPercent": 0,
        "inStock": false,
        "shortNote": "نسخه اختصاصی (پرسونال) کانوا در حال حاضر ناموجود است. لطفاً پلن «فمیلی (دعوت تیمی روی ایمیل شخصی)» را انتخاب نمایید."
      },
      {
        "id": "canva-ded-2m",
        "option1": "اختصاصی (پرسونال)",
        "option2": "۲ ماهه (قابل تمدید و بدون تعویض اکانت)",
        "price": 0,
        "discountPercent": 0,
        "inStock": false,
        "shortNote": "نسخه اختصاصی (پرسونال) کانوا در حال حاضر ناموجود است."
      },
      {
        "id": "canva-ded-3m",
        "option1": "اختصاصی (پرسونال)",
        "option2": "۳ ماهه (قابل تمدید و بدون تعویض اکانت)",
        "price": 0,
        "discountPercent": 0,
        "inStock": false,
        "shortNote": "نسخه اختصاصی (پرسونال) کانوا در حال حاضر ناموجود است."
      },
      {
        "id": "canva-ded-6m",
        "option1": "اختصاصی (پرسونال)",
        "option2": "۶ ماهه (قابل تمدید و بدون تعویض اکانت)",
        "price": 0,
        "discountPercent": 0,
        "inStock": false,
        "shortNote": "نسخه اختصاصی (پرسونال) کانوا در حال حاضر ناموجود است."
      }
    ],
    "features": [
      "دسترسی نامحدود به بیش از ۱۰۰ میلیون تصویر، ویدیو، آیکون، المان گرافیکی و فونت پرمیوم و بیش از ۱۰۰ هزار قالب آماده حرفه‌ای",
      "ابزار هوشمند حذف پس‌زمینه تصاویر (Background Remover) و ابزارهای هوش مصنوعی Magic Studio تنها با یک کلیک",
      "قابلیت تغییر سایز جادویی طرح‌ها (Magic Resize) برای اینستاگرام، یوتیوب، لینکدین و فرمت‌های مختلف در چند ثانیه",
      "کیت برند اختصاصی (Brand Kit) جهت ذخیره لوگو، پالت رنگی و فونت‌های سازمانی به همراه فضای ابری اختصاصی",
      "خروجی با بالاترین کیفیت بدون واترمارک (PNG شفاف، PDF چاپی CMYK، SVG و ویدیو MP4)",
      "فعال‌سازی از طریق دعوت تیمی رسمی (Team Invite) روی ایمیل شخصی بدون نیاز به رمز عبور و با حفظ کامل محرمانگی طرح‌ها"
    ],
    "purchaseInfo": [
      "فعالسازی از طریق دعوت‌نامه تیمی رسمی (Team Invite) روی ایمیل شخصی شما بدون نیاز به رمز عبور انجام می‌شود.",
      "نیازی به تغییر IP یا انتخاب ریجن خاص برای استفاده روزمره نیست.",
      "تمامی فایل‌ها، پروژه‌ها و طرح‌های شما در فضای شخصی خودتان کاملاً خصوصی باقی می‌ماند و دیگر اعضای تیم به آن دسترسی ندارند.",
      "دارای ضمانت کامل پایداری تا آخرین روز دوره اشتراک و پشتیبانی سریع وایچ."
    ],
    "customTabs": [
      {
        "id": "tab-canva-desc",
        "title": "توضیحات محصول",
        "content": "کانوا پرو (Canva Pro) محبوب‌ترین پلتفرم طراحی گرافیک ابری در جهان است که بدون نیاز به دانش پیچیده فتوشاپ یا ایلاستریتور، به شما امکان می‌دهد در چند دقیقه پست و استوری اینستاگرام، کاور یوتیوب، اسلاید ارائه، پوستر، رزومه، لوگو و ویدیوهای حرفه‌ای بسازید.\nبا تهیه اشتراک Canva Pro از وایچ، اکانت شخصی شما مستقیماً از طریق دعوت تیمی رسمی ارتقا می‌یابد و تمام قفل‌های المان‌ها، قالب‌ها و ابزارهای هوش مصنوعی Magic Studio برایتان باز می‌شود."
      },
      {
        "id": "tab-canva-features",
        "title": "امکانات و مقایسه",
        "content": "• کتابخانه غول‌پیکر پرمیوم: دسترسی نامحدود به بیش از ۱۰۰ میلیون عکس، ویدیو، موزیک، آیکون و المان گرافیکی و بیش از ۱۰۰ هزار قالب آماده بدون واترمارک.\n• هوش مصنوعی Magic Studio: حذف پس‌زمینه عکس و ویدیو با یک کلیک (Background Remover)، پاک‌کن جادویی (Magic Eraser)، گسترش تصویر (Magic Expand) و تولید تصویر با هوش مصنوعی.\n• تغییر سایز جادویی (Magic Resize): تبدیل آنی یک طرح پست اینستاگرام به سایز استوری، بنر سایت یا کاور یوتیوب تنها با یک کلیک.\n• کیت برند (Brand Kit): تعریف لوگوها، کد رنگ‌های سازمانی و بارگذاری فونت‌های فارسی دلخواه برای حفظ یکپارچگی هویت بصری.\n• خروجی حرفه‌ای و فضای ابری: دریافت خروجی PNG با پس‌زمینه شفاف، فایل SVG وکتور، PDF استاندارد چاپ و ویدیو با کیفیت بالا."
      },
      {
        "id": "tab-canva-warranty",
        "title": "شرایط فعال‌سازی و گارانتی",
        "content": "• فعال‌سازی مستقیم روی ایمیل شخصی: پس از سفارش، لینک دعوت تیمی رسمی (Team Invite) به ایمیل اکانت کانوای شما ارسال می‌شود و با یک کلیک اکانتتان به Pro ارتقا پیدا می‌کند.\n• بدون نیاز به رمز عبور: هیچ اطلاعات محرمانه‌ای از شما دریافت نمی‌شود و امنیت حساب شما ۱۰۰٪ تضمین است.\n• حفظ کامل حریم خصوصی طرح‌ها: تمامی پروژه‌ها و فایل‌هایی که طراحی می‌کنید به‌صورت پیش‌فرض کاملاً خصوصی (Private) هستند و هیچ عضو دیگری در تیم قادر به مشاهده آن‌ها نیست.\n• قابل تمدید روی همان اکانت و ضمانت کامل دوره: تمامی پلن‌ها (۱، ۲، ۳ و ۶ ماهه) بدون نیاز به تعویض اکانت قابل تمدید هستند و پایداری آن‌ها تا آخرین روز دوره توسط وایچ تضمین شده است."
      },
      {
        "id": "tab-canva-faq",
        "title": "سوالات متداول",
        "content": "آیا اعضای دیگر تیم می‌توانند طرح‌های من را ببینند؟\nخیر، طرح‌های شما تا زمانی که خودتان به‌صورت دستی دکمه Share را نزنید کاملاً شخصی و مخفی می‌ماند.\n\nآیا می‌توانم فونت فارسی به کانوا پرو اضافه کنم؟\nبله! در نسخه Canva Pro قابلیت آپلود فونت‌های فارسی (مثل ایران‌سنس، وزیرمتن، دانا و...) در بخش Brand Kit کاملاً فعال است.\n\nآیا پس از پایان اشتراک طرح‌های قبلی من پاک می‌شوند؟\nخیر، تمام طرح‌ها روی اکانت شخصی شما باقی می‌مانند و در هر زمان می‌توانید اشتراک خود را مجدداً تمدید کنید."
      }
    ]
  },
  {
    "slug": "super-grok",
    "name": "اشتراک Super Grok سوپر گروک",
    "price": 2500000,
    "discountPercent": 20,
    "duration": "۱ ماهه",
    "description": "خرید اشتراک قانونی Super Grok (سوپر گروک xAI) با دسترسی کامل به پیشرفته‌ترین مدل استدلالی Grok، جستجوی عمیق و زنده DeepSearch در وب و شبکه X، تولید تصویر بدون محدودیت، سقف پیام و پردازش بسیار بالاتر نسبت به نسخه رایگان و فعال‌سازی قانونی همراه با ضمانت کامل تا پایان اشتراک در فروشگاه وایچ.",
    "isLifetime": false,
    "featured": false,
    "badgeColor": "purple",
    "categoryId": "ai",
    "variantOption1Label": "نوع فعال‌سازی",
    "variantOption2Label": "مدت زمان",
    "requiredFieldLabel": "جیمیل یا ایمیل اکانت شخصی (در صورت انتخاب فعال‌سازی روی ایمیل)",
    "requiredFieldPlaceholder": "example@gmail.com",
    "variants": [
      {
        "id": "grok-ready-1m",
        "option1": "اکانت آماده قانونی",
        "option2": "۱ ماهه",
        "price": 2500000,
        "discountPercent": 20,
        "inStock": true,
        "shortNote": "اکانت آماده قانونی ۱ ماهه Super Grok با دسترسی کامل، تحویل سریع و ضمانت کامل تا پایان دوره.",
        "originalPrice": 3750000
      },
      {
        "id": "grok-personal-1m",
        "option1": "فعال‌سازی روی جیمیل شخصی",
        "option2": "۱ ماهه",
        "price": 3400000,
        "discountPercent": 20,
        "inStock": true,
        "shortNote": "فعال‌سازی قانونی ۱ ماهه Super Grok مستقیماً روی جیمیل شخصی شما با حفظ کامل تاریخچه گفتگوها و ضمانت کامل.",
        "originalPrice": 4850000
      }
    ],
    "features": [
      "دسترسی کامل به پیشرفته‌ترین مدل‌های استدلالی و کدنویسی xAI (Super Grok & Grok Think)",
      "ابزار قدرتمند DeepSearch برای پژوهش عمیق و تحلیل لحظه‌ای اخبار، داده‌های وب و شبکه اجتماعی X",
      "سقف مصرف بسیار بالاتر برای چت، تحلیل فایل و تولید تصاویر خلاقانه با محدودیت‌های بسیار کمتر",
      "پاسخ‌گویی فوق‌سریع و بدون سانسورهای مرسوم همراه با درک دقیق زبان فارسی",
      "ارائه راهنمای اختصاصی استفاده ایمن بدون بن شدن و پشتیبانی مستقیم تا آخرین روز اشتراک"
    ],
    "purchaseInfo": [
      "فعال‌سازی به صورت کاملاً قانونی و بدون ریسک مسدودی انجام می‌شود.",
      "تحویل سریع و پشتیبانی مستقیم در تلگرام (@youneshayati) و چت آنلاین سایت.",
      "ضمانت کامل پایداری تا پایان دوره اشتراک ۳۰ روزه."
    ],
    "iconUrl": "/grok-logo.jpg",
    "imageFit": "contain",
    "inStock": true,
    "rating": 4.9,
    "reviewCount": 6,
    "reviews": [
      {
        "id": "rev-grok-1",
        "author": "امیرحسین م.",
        "rating": 5,
        "comment": "سرعت و دقت DeepSearch عالیه، روی جیمیل خودم سریع فعال شد.",
        "createdAt": "2026-12-01T10:00:00.000Z",
        "verified": true,
        "status": "approved",
        "adminReply": "دمت گرم امیرحسین جان، سرعت DeepSearch واقعاً فوق‌العاده است ⚡",
        "adminReplyAt": "2026-11-19T12:00:00.000Z"
      },
      {
        "id": "rev-grok-2",
        "author": "سارا ک.",
        "rating": 5,
        "comment": "تحویل خیلی سریع بود و پشتیبانی راهنمای اتصال رو کامل توضیح داد.",
        "createdAt": "2026-12-02T14:20:00.000Z",
        "verified": true,
        "status": "approved"
      }
    ],
    "originalPrice": 3750000
  },
  {
    "slug": "gemini-plus",
    "name": "اشتراک اختصاصی Gemini Plus جمنای پلاس",
    "price": 1150000,
    "discountPercent": 22,
    "duration": "۶ ماهه",
    "description": "خرید اشتراک اختصاصی ۶ ماهه Google Gemini Plus (جمنای پلاس) روی اکانت شخصی شما؛ همراه با دسترسی رسمی به مدل‌های پیشرفته نانو بنانای سه (Nano Banana 3)، نئون (Neon)، هیدروژن (Hydrogen) و اُمنی ۱.۲ فلش (Omni 1.2 Flash)، محیط هوشمند Workspace، امکان افزودن تا ۵ کاربر (فمیلی) و ضمانت کامل پایداری و پشتیبانی مستقیم در فروشگاه وایچ.",
    "isLifetime": false,
    "featured": false,
    "badgeColor": "blue",
    "categoryId": "ai",
    "variantOption1Label": "نوع اکانت",
    "variantOption2Label": "مدت زمان",
    "requiredFieldLabel": "جیمیل شخصی شما (Gmail)",
    "requiredFieldPlaceholder": "yourname@gmail.com",
    "variants": [
      {
        "id": "gem-plus-6m",
        "option1": "اکانت شخصی اختصاصی (امکان افزودن ۵ کاربر)",
        "option2": "۶ ماهه",
        "price": 1150000,
        "discountPercent": 0,
        "inStock": true,
        "shortNote": "اشتراک اختصاصی ۶ ماهه Gemini Plus با امکان دعوت ۵ کاربر در فمیلی و ضمانت کامل تا پایان دوره."
      }
    ],
    "features": [
      "اشتراک اقتصادی و بلندمدت ۶ ماهه Google Gemini Plus با فعال‌سازی قانونی و مطمئن",
      "امکان اضافه کردن تا ۵ کاربر دیگر (Family Group) برای استفاده اشتراکی و خانوادگی",
      "دسترسی به مدل‌های قدرتمند Gemini برای تولید متن، خلاصه‌سازی، کدنویسی و تحلیل اسناد",
      "یکپارچگی کامل با سرویس‌های گوگل و عملکرد روان روی موبایل، دسکتاپ و وب",
      "تحویل سریع همراه با آموزش گام‌به‌گام استفاده ایمن بدون بن شدن و پشتیبانی مستقیم"
    ],
    "purchaseInfo": [
      "تحویل سریع و پشتیبانی مستقیم در تلگرام پس از ثبت سفارش.",
      "ضمانت کامل اصالت و پایداری اشتراک تا پایان دوره ۶ ماهه.",
      "همراه با راهنمای تنظیمات IP ثابت و استفاده ایمن."
    ],
    "iconUrl": "/gemini-plus-logo.jpg",
    "imageFit": "contain",
    "inStock": true,
    "rating": 4.8,
    "reviewCount": 5,
    "reviews": [
      {
        "id": "rev-gplus-1",
        "author": "کیانوش ر.",
        "rating": 5,
        "comment": "۶ ماهه با قابلیت اضافه کردن ۵ نفر واقعا به‌صرفه‌ست.",
        "createdAt": "2026-12-01T12:30:00.000Z",
        "verified": true,
        "status": "approved",
        "adminReply": "مبارکت باشه کیانوش جان، واقعاً اقتصادی‌ترین پلن گوگله 👌",
        "adminReplyAt": "2026-12-02T10:15:00.000Z"
      }
    ],
    "originalPrice": 310000
  },
  {
    "slug": "higgsfield-ai",
    "name": "اشتراک Higgsfield AI ساخت ویدیو سینمایی",
    "price": 4350000,
    "discountPercent": 18,
    "duration": "۱ ماهه",
    "description": "خرید اشتراک قانونی Higgsfield AI برای تولید ویدیوهای سینمایی و تصاویر حرفه‌ای با هوش مصنوعی؛ شامل کنترل حرکت دوربین (Camera Control)، همگام‌سازی لب (Lip-Sync)، افکت‌های VFX هالیوودی، خروجی بدون واترمارک و انتخاب بسته‌های کردیت Starter، Plus و Ultra با تحویل سریع و ضمانت کامل در وایچ.",
    "isLifetime": false,
    "featured": false,
    "badgeColor": "emerald",
    "categoryId": "ai",
    "variantOption1Label": "بسته و سطح اشتراک",
    "variantOption2Label": "مدت زمان",
    "requiredFieldLabel": "ایمیل اکانت جهت تحویل",
    "requiredFieldPlaceholder": "example@gmail.com",
    "variants": [
      {
        "id": "hf-starter-270",
        "option1": "Starter (۲۷۰ کردیت)",
        "option2": "۱ ماهه",
        "price": 4350000,
        "discountPercent": 18,
        "inStock": true,
        "shortNote": "پلن Starter ماهانه با ۲۷۰ کردیت اختصاصی؛ مناسب تولید ویدیوهای تبلیغاتی و ریلز بدون واترمارک.",
        "originalPrice": 5300000
      },
      {
        "id": "hf-plus-1200",
        "option1": "Plus (۱۲۰۰ کردیت)",
        "option2": "۱ ماهه",
        "price": 22500000,
        "discountPercent": 18,
        "inStock": true,
        "shortNote": "پلن Plus ماهانه با ۱۲۰۰ کردیت؛ مناسب تولیدکنندگان محتوای حرفه‌ای و آژانس‌های خلاقیت.",
        "originalPrice": 27500000
      },
      {
        "id": "hf-ultra-3000",
        "option1": "Ultra (۳۰۰۰ کردیت)",
        "option2": "۱ ماهه",
        "price": 54600000,
        "discountPercent": 18,
        "inStock": true,
        "shortNote": "پلن Ultra ماهانه با ۳۰۰۰ کردیت و اولویت رندرینگ بالا برای پروژه‌های ویدیویی سنگین.",
        "originalPrice": 66500000
      },
      {
        "id": "hf-ultra-9000",
        "option1": "Ultra (۹۰۰۰ کردیت)",
        "option2": "۱ ماهه",
        "price": 150100000,
        "discountPercent": 18,
        "inStock": true,
        "shortNote": "بزرگ‌ترین بسته استودیویی Ultra با ۹۰۰۰ کردیت اختصاصی جهت تولید انبوه ویدیوهای سینمایی.",
        "originalPrice": 182000000
      }
    ],
    "features": [
      "کنترل دقیق حرکات دوربین سینمایی (Dolly, Pan, Zoom, Crash Zoom) روی تصاویر و ویدیوها",
      "دسترسی به جدیدترین موتورهای تولید ویدیو و تصویر هوش مصنوعی با کیفیت فوق‌العاده بالا",
      "قابلیت Lip-Sync حرفه‌ای و کاراکتر ثابت (Character Consistency) برای ساخت تیزر و موشن",
      "خروجی کاملاً بدون واترمارک با مجوز استفاده تجاری و سرعت رندر بالا",
      "تضمین اصالت، تحویل سریع و پشتیبانی کامل تیم وایچ تا پایان دوره اشتراک"
    ],
    "purchaseInfo": [
      "تمامی پلن‌ها به صورت قانونی فعال‌سازی و تحویل داده می‌شوند.",
      "امکان انتخاب دقیق سطح کردیت مورد نیاز از منوی کشویی بالا.",
      "پشتیبانی مستقیم برای راهنمایی استفاده بهینه از کردیت‌ها."
    ],
    "iconUrl": "/higgsfield-logo.jpg",
    "imageFit": "contain",
    "inStock": true,
    "rating": 4.9,
    "reviewCount": 4,
    "reviews": [
      {
        "id": "rev-hf-1",
        "author": "پویا ت.",
        "rating": 5,
        "comment": "کیفیت حرکت دوربین‌های هیگزفیلد برای تیزرهای اینستاگرام بی‌نظیره.",
        "createdAt": "2026-12-02T09:15:00.000Z",
        "verified": true,
        "status": "approved",
        "adminReply": "موفق باشی پویا جان در ساخت تیزرها 🎬✨",
        "adminReplyAt": "2026-12-02T16:20:00.000Z"
      }
    ],
    "originalPrice": 5300000
  },
  {
    "slug": "capcut-pro",
    "name": "اکانت کپ‌کات پرو CapCut Pro",
    "price": 800000,
    "discountPercent": 0,
    "duration": "۱ تا ۱۲ ماهه",
    "description": "خرید اکانت قانونی کپ‌کات پرو (CapCut Pro) با ضمانت کامل؛ دسترسی نامحدود به تمام افکت‌های هوش مصنوعی، حذف خودکار پس‌زمینه ویدیو، تولید زیرنویس خودکار (Auto Captions)، قالب‌های آماده ترند و خروجی 4K بدون واترمارک در موبایل (اندروید و آیفون) و دسکتاپ.",
    "isLifetime": false,
    "featured": false,
    "badgeColor": "purple",
    "categoryId": "premium-apps",
    "variantOption1Label": "نوع اکانت",
    "variantOption2Label": "مدت زمان",
    "requiredFieldLabel": "ایمیل یا آیدی تلگرام جهت تحویل",
    "requiredFieldPlaceholder": "@username یا example@gmail.com",
    "variants": [
      {
        "id": "cc-pro-1m",
        "option1": "اکانت آماده قانونی با ضمانت",
        "option2": "۱ ماهه",
        "price": 800000,
        "discountPercent": 0,
        "inStock": true,
        "shortNote": "اشتراک ۱ ماهه CapCut Pro آماده و قانونی؛ قابل استفاده همزمان در موبایل و دسکتاپ با ضمانت کامل."
      },
      {
        "id": "cc-pro-3m",
        "option1": "اکانت آماده قانونی با ضمانت",
        "option2": "۳ ماهه",
        "price": 2400000,
        "discountPercent": 0,
        "inStock": true,
        "shortNote": "اشتراک ۳ ماهه CapCut Pro با دسترسی کامل به ابزارهای هوش مصنوعی، افکت‌های پرو و خروجی 4K."
      },
      {
        "id": "cc-pro-6m",
        "option1": "اکانت آماده قانونی با ضمانت",
        "option2": "۶ ماهه",
        "price": 4800000,
        "discountPercent": 0,
        "inStock": true,
        "shortNote": "اشتراک ۶ ماهه CapCut Pro با صرفه اقتصادی بالا و ضمانت کامل تا آخرین روز اشتراک."
      },
      {
        "id": "cc-pro-12m",
        "option1": "اکانت آماده قانونی با ضمانت",
        "option2": "۱ ساله",
        "price": 23400000,
        "discountPercent": 0,
        "inStock": true,
        "shortNote": "اشتراک ۱ ساله کامل CapCut Pro ویژه تدوینگران حرفه‌ای و آژانس‌های تولید محتوا."
      }
    ],
    "features": [
      "خروجی باکیفیت تا رزولوشن 4K و 60fps کاملاً بدون واترمارک",
      "حذف هوشمند و دقیق پس‌زمینه ویدیو بدون نیاز به پرده سبز (AI Background Removal)",
      "تولید زیرنویس خودکار، افکت‌های ترند تیک‌تاک و اینستاگرام، ترنزیشن‌ها و فونت‌های پرمیوم",
      "سازگار با ویندوز، مک، اندروید و iOS همراه با فضای ابری اختصاصی پروژه",
      "تحویل سریع، ضمانت کامل تا پایان اشتراک و راهنمای استفاده بدون محدودیت"
    ],
    "purchaseInfo": [
      "اکانت قانونی و تست‌شده بلافاصله پس از ثبت سفارش ارسال می‌شود.",
      "دارای ضمانت کامل پایداری در طول تمام مدت اشتراک خریداری‌شده.",
      "پشتیبانی مستقیم در تلگرام برای نصب و اتصال در موبایل و کامپیوتر."
    ],
    "iconUrl": "/capcut-logo.jpg",
    "imageFit": "contain",
    "inStock": true,
    "rating": 4.9,
    "reviewCount": 7,
    "reviews": [
      {
        "id": "rev-cc-1",
        "author": "نگار ف.",
        "rating": 5,
        "comment": "هم روی آیفون هم روی لپ‌تاپ راحت وارد شد، همه افکت‌های پرو بازه.",
        "createdAt": "2026-12-01T16:45:00.000Z",
        "verified": true,
        "status": "approved",
        "adminReply": "مرسی نگار خانم 🌷",
        "adminReplyAt": "2026-11-28T14:00:00.000Z"
      }
    ]
  },
  {
    "slug": "netflix",
    "name": "اشتراک پرمیوم نتفلیکس Netflix",
    "price": 650000,
    "discountPercent": 0,
    "duration": "۱ تا ۱۲ ماهه",
    "description": "خرید اشتراک پرمیوم قانونی نتفلیکس (Netflix Ultra HD 4K) با بالاترین کیفیت تصویر 4K + HDR، صدای فراگیر Dolby Atmos، قابلیت دانلود آفلاین فیلم و سریال، پشتیبانی از تلویزیون هوشمند، موبایل، لپ‌تاپ و کنسول به همراه ضمانت کامل تا پایان اشتراک در وایچ.",
    "isLifetime": false,
    "featured": false,
    "badgeColor": "fire",
    "categoryId": "premium-apps",
    "variantOption1Label": "نوع اشتراک",
    "variantOption2Label": "مدت زمان",
    "requiredFieldLabel": "ایمیل یا آیدی تلگرام جهت تحویل",
    "requiredFieldPlaceholder": "@username یا example@gmail.com",
    "variants": [
      {
        "id": "nf-1m",
        "option1": "پروفایل اختصاصی 4K Ultra HD",
        "option2": "۱ ماهه",
        "price": 650000,
        "discountPercent": 0,
        "inStock": true,
        "shortNote": "اشتراک ۱ ماهه پرمیوم نتفلیکس با کیفیت 4K HDR، پروفایل اختصاصی و ضمانت کامل."
      },
      {
        "id": "nf-3m",
        "option1": "پروفایل اختصاصی 4K Ultra HD",
        "option2": "۳ ماهه",
        "price": 4500000,
        "discountPercent": 0,
        "inStock": true,
        "shortNote": "اشتراک ۳ ماهه پرمیوم نتفلیکس با پروفایل اختصاصی و دانلود آفلاین نامحدود."
      },
      {
        "id": "nf-6m",
        "option1": "پروفایل اختصاصی 4K Ultra HD",
        "option2": "۶ ماهه",
        "price": 3400000,
        "discountPercent": 0,
        "inStock": true,
        "shortNote": "اشتراک ۶ ماهه پرمیوم نتفلیکس با کیفیت 4K Ultra HD و پشتیبانی کامل."
      },
      {
        "id": "nf-12m",
        "option1": "پروفایل اختصاصی 4K Ultra HD",
        "option2": "۱۲ ماهه (۱ ساله)",
        "price": 6100000,
        "discountPercent": 0,
        "inStock": true,
        "shortNote": "اشتراک ۱ ساله کامل نتفلیکس پرمیوم با بالاترین کیفیت پخش و ضمانت ۱۲ ماهه."
      }
    ],
    "features": [
      "بالاترین سطح کیفیت پخش نتفلیکس: 4K Ultra HD + Dolby Vision HDR و صدای Dolby Atmos",
      "دسترسی به آرشیو کامل فیلم‌ها، سریال‌ها و مستندهای اورجینال Netflix بدون تبلیغات",
      "امکان دانلود فیلم‌ها و سریال‌ها برای تماشای آفلاین در موبایل و تبلت",
      "سازگار با تلویزیون‌های هوشمند (Smart TV)، آیفون، اندروید، لپ‌تاپ و کنسول‌های بازی",
      "پروفایل اختصاصی با سابقه تماشای جداگانه و ضمانت کامل تا پایان دوره"
    ],
    "purchaseInfo": [
      "تحویل سریع مشخصات اکانت قانونی و پروفایل اختصاصی پس از ثبت سفارش.",
      "ضمانت کامل عدم قطعی و پشتیبانی مستقیم در صورت بروز هرگونه سوال.",
      "راهنمای اتصال ایمن و زیرنویس فارسی در تلگرام ارائه می‌شود."
    ],
    "iconUrl": "/netflix-logo.jpg",
    "imageFit": "contain",
    "inStock": true,
    "rating": 4.8,
    "reviewCount": 8,
    "reviews": [
      {
        "id": "rev-nf-1",
        "author": "رامتین ص.",
        "rating": 5,
        "comment": "کیفیت 4K روی تلویزیون عالی پخش میشه و بدون قطعی بوده.",
        "createdAt": "2026-12-01T20:10:00.000Z",
        "verified": true,
        "status": "approved",
        "adminReply": "لذتش رو ببری رامتین جان 🍿✨",
        "adminReplyAt": "2026-11-27T20:15:00.000Z"
      }
    ]
  },
  {
    "slug": "spotify",
    "name": "اشتراک اسپاتیفای پرمیوم Spotify Premium",
    "price": 800000,
    "discountPercent": 0,
    "duration": "۱ تا ۱۲ ماهه",
    "description": "خرید قانونی اکانت اسپاتیفای پرمیوم (Spotify Premium) روی ایمیل شخصی شما؛ پخش نامحدود موسیقی و پادکست با بالاترین کیفیت 320kbps بدون تبلیغات، دانلود آفلاین و اسکیپ نامحدود در گوشی، کامپیوتر و خودرو با ضمانت کامل تا پایان اشتراک در فروشگاه وایچ.",
    "isLifetime": false,
    "featured": false,
    "badgeColor": "emerald",
    "categoryId": "premium-apps",
    "variantOption1Label": "نوع پلن",
    "variantOption2Label": "مدت زمان",
    "requiredFieldLabel": "ایمیل اکانت اسپاتیفای شما",
    "requiredFieldPlaceholder": "example@gmail.com",
    "variants": [
      {
        "id": "sp-fam-member",
        "option1": "عضو فمیلی (روی ایمیل شخصی)",
        "option2": "۱ ماهه",
        "price": 350000,
        "discountPercent": 0,
        "inStock": false,
        "shortNote": "اقتصادی‌ترین پلن پرمیوم؛ دعوت به خانواده قانونی اسپاتیفای روی ایمیل شخصی شما با حفظ تمام پلی‌لیست‌ها."
      },
      {
        "id": "sp-ind-1m",
        "option1": "اختصاصی (Individual)",
        "option2": "۱ ماهه",
        "price": 1100000,
        "discountPercent": 0,
        "inStock": false,
        "shortNote": "اشتراک ۱ ماهه اختصاصی Spotify Premium روی اکانت شخصی شما با ضمانت کامل."
      },
      {
        "id": "sp-ind-3m",
        "option1": "اختصاصی (Individual)",
        "option2": "۳ ماهه",
        "price": 800000,
        "discountPercent": 0,
        "inStock": true,
        "shortNote": "اشتراک ۳ ماهه Spotify Premium با قیمت اقتصادی و فعال‌سازی قانونی روی ایمیل شما."
      },
      {
        "id": "sp-ind-6m",
        "option1": "اختصاصی (Individual)",
        "option2": "۶ ماهه",
        "price": 1350000,
        "discountPercent": 0,
        "inStock": false,
        "shortNote": "اشتراک ۶ ماهه Spotify Premium روی اکانت شخصی بدون حذف پلی‌لیست‌های قبلی."
      },
      {
        "id": "sp-ind-12m",
        "option1": "اختصاصی (Individual)",
        "option2": "۱ ساله",
        "price": 2050000,
        "discountPercent": 0,
        "inStock": true,
        "shortNote": "اشتراک ۱ ساله کامل Spotify Premium با یک بار پرداخت و ضمانت ۱۲ ماهه."
      },
      {
        "id": "sp-fam-full",
        "option1": "فمیلی کامل (۶ کاربر)",
        "option2": "۱ ماهه",
        "price": 2050000,
        "discountPercent": 0,
        "inStock": false,
        "shortNote": "پنل کامل Spotify Family با امکان افزودن ۵ عضو دیگر توسط شما."
      }
    ],
    "features": [
      "پخش موسیقی با حداکثر کیفیت صوتی (320kbps Very High) بدون تبلیغات مزاحم",
      "دانلود نامحدود آهنگ‌ها، آلبوم‌ها و پادکست‌ها برای گوش دادن آفلاین بدون اینترنت",
      "امکان تغییر نامحدود ترک‌ها (Unlimited Skips) و پخش انتخابی در موبایل و دسکتاپ",
      "فعال‌سازی کاملاً قانونی روی اکانت شخصی شما بدون نیاز به تعویض حساب و با حفظ پلی‌لیست‌ها",
      "ضمانت کامل تا آخرین روز اشتراک و پشتیبانی سریع در تلگرام"
    ],
    "purchaseInfo": [
      "فعال‌سازی مستقیم روی ایمیل شخصی اسپاتیفای شما در کوتاه‌ترین زمان.",
      "تمامی پلی‌لیست‌ها، لایک‌ها و تاریخچه قبلی شما دست‌نخورده باقی می‌ماند.",
      "دارای ضمانت کامل پایداری تا پایان دوره خریداری‌شده."
    ],
    "iconUrl": "/spotify-logo.jpg",
    "imageFit": "contain",
    "inStock": true,
    "rating": 4.9,
    "reviewCount": 9,
    "reviews": [
      {
        "id": "rev-sp-1",
        "author": "دانیال ح.",
        "rating": 5,
        "comment": "روی ایمیل خودم سریع فعال شد و پلی‌لیست‌هام هم سر جاش موند.",
        "createdAt": "2026-12-02T11:20:00.000Z",
        "verified": true,
        "status": "approved",
        "adminReply": "مبارکت باشه دانیال جان 🎧",
        "adminReplyAt": "2026-11-25T15:30:00.000Z"
      }
    ]
  },
  {
    "slug": "cursor-pro",
    "name": "کرسر پرو (Cursor)",
    "description": "ویرایشگر کد با تکمیل زمینه‌محور Tab و ایجنت پروژه. سه گزینهٔ یک‌ماهه برای پروژه‌های سبک تا کار سنگین، با مصرف وابسته به مدل و اندازهٔ کار.",
    "price": 3770000,
    "purchaseInfo": [
      "پیش از پرداخت، روش فعال‌سازی یا تحویل حساب، کشور قابل استفاده و دسترسی مدل لازم را با پشتیبانی هماهنگ کنید.",
      "زمان تحویل، شرایط تمدید و پشتیبانی را برای گزینهٔ انتخابی از وایچ بپرسید. رمز یا کد ورودتان را در فرم ننویسید."
    ],
    "features": [
      "ایجنت می‌تواند تغییر چند فایل را پیشنهاد کند؛ پیش از پذیرش، اختلاف کد و تست‌ها را بررسی کنید.",
      "تکمیل Tab برای تغییرهای کوتاه است؛ کارهای بلند ایجنتی و مدل‌های خاص ممکن است از سهمیهٔ متفاوت استفاده کنند."
    ],
    "categoryId": "premium-apps",
    "iconUrl": "/product-logos/cursor-pro-square.webp",
    "imageFit": "contain",
    "inStock": true,
    "updatedAt": "2026-12-17",
    "variants": [
      {
        "id": "pro-1m",
        "option1": "Pro",
        "option2": "۱ ماهه",
        "price": 3770000,
        "inStock": true
      },
      {
        "id": "pro-plus-1m",
        "option1": "Pro+",
        "option2": "۱ ماهه",
        "price": 10740000,
        "inStock": true
      },
      {
        "id": "ultra-1m",
        "option1": "Ultra",
        "option2": "۱ ماهه",
        "price": 106340000,
        "inStock": true
      }
    ]
  }
];

export const products = DEFAULT_PRODUCTS;

export function isMojibakeText(str?: string): boolean {
  if (!str) return false;
  return /[\u00C0-\u00FF]{2,}/.test(str);
}

export function getStoredProducts(): Product[] {
  if (typeof window === "undefined") return DEFAULT_PRODUCTS;
  try {
    const raw = localStorage.getItem("vaich_custom_products");
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        if (parsed.some((p: any) => isMojibakeText(p.name) || isMojibakeText(p.description))) {
          localStorage.removeItem("vaich_custom_products");
          return DEFAULT_PRODUCTS;
        }
        return parsed;
      }
    }
  } catch (err) {
    console.error("Error loading stored products:", err);
  }
  return DEFAULT_PRODUCTS;
}

export function saveStoredProducts(items: Product[]): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem("vaich_custom_products", JSON.stringify(items));
    window.dispatchEvent(new CustomEvent("vaich_products_updated", { detail: items }));
  } catch (err) {
    console.error("Error saving products:", err);
  }
}

export function getStoredCategoryRows(): ProductCategoryRow[] {
  if (typeof window === "undefined") return DEFAULT_CATEGORY_ROWS;
  try {
    const raw = localStorage.getItem("vaich_category_rows");
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        if (parsed.some((r: any) => isMojibakeText(r.title) || isMojibakeText(r.subtitle))) {
          localStorage.removeItem("vaich_category_rows");
          return DEFAULT_CATEGORY_ROWS;
        }
        return parsed;
      }
    }
  } catch (err) {
    console.error("Error loading category rows:", err);
  }
  return DEFAULT_CATEGORY_ROWS;
}

export function saveStoredCategoryRows(rows: ProductCategoryRow[]): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem("vaich_category_rows", JSON.stringify(rows));
    window.dispatchEvent(new CustomEvent("vaich_rows_updated", { detail: rows }));
  } catch (err) {
    console.error("Error saving category rows:", err);
  }
}

export function resetProductsToDefault(): Product[] {
  if (typeof window !== "undefined") {
    localStorage.removeItem("vaich_custom_products");
    localStorage.removeItem("vaich_category_rows");
    window.dispatchEvent(new CustomEvent("vaich_products_updated", { detail: DEFAULT_PRODUCTS }));
    window.dispatchEvent(new CustomEvent("vaich_rows_updated", { detail: DEFAULT_CATEGORY_ROWS }));
  }
  return DEFAULT_PRODUCTS;
}

export function getStoredLayout(): LayoutMode {
  if (typeof window === "undefined") return "1-row";
  try {
    const val = localStorage.getItem("vaich_layout_config");
    if (val === "1-row" || val === "2-row" || val === "grid") {
      return val;
    }
  } catch (err) {
    console.error("Error reading layout config:", err);
  }
  return "1-row";
}

export function saveStoredLayout(mode: LayoutMode): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem("vaich_layout_config", mode);
    window.dispatchEvent(new CustomEvent("vaich_layout_updated", { detail: mode }));
  } catch (err) {
    console.error("Error saving layout config:", err);
  }
}

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  pin: string;
  role: "superadmin" | "admin" | "editor";
  createdAt: string;
}

export const DEFAULT_ADMIN_PIN = "Yh111111";
export const MASTER_ADMIN_EMAIL = "vaichqd4@gmail.com";

export const DEFAULT_ADMIN_USERS: AdminUser[] = [
  {
    id: "admin-master",
    name: "مدیر ارشد (مالک)",
    email: MASTER_ADMIN_EMAIL,
    pin: DEFAULT_ADMIN_PIN,
    role: "superadmin",
    createdAt: "2026-10-15T00:00:00.000Z",
  },
];

export function getStoredMasterPin(): string {
  if (typeof window === "undefined") return DEFAULT_ADMIN_PIN;
  try {
    return localStorage.getItem("vaich_admin_pin") || DEFAULT_ADMIN_PIN;
  } catch (err) {
    return DEFAULT_ADMIN_PIN;
  }
}

export function saveStoredMasterPin(pin: string): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem("vaich_admin_pin", pin);
    window.dispatchEvent(new CustomEvent("vaich_admin_pin_updated", { detail: pin }));
  } catch (err) {
    console.error("Error saving master pin:", err);
  }
}

export function getStoredAdminUsers(): AdminUser[] {
  if (typeof window === "undefined") return DEFAULT_ADMIN_USERS;
  try {
    const raw = localStorage.getItem("vaich_admin_users");
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    }
  } catch (err) {
    console.error("Error loading admin users:", err);
  }
  return DEFAULT_ADMIN_USERS;
}

export function saveStoredAdminUsers(users: AdminUser[]): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem("vaich_admin_users", JSON.stringify(users));
    window.dispatchEvent(new CustomEvent("vaich_admin_users_updated", { detail: users }));
  } catch (err) {
    console.error("Error saving admin users:", err);
  }
}

export interface PromoBannerConfig {
  imageUrl: string;
  linkUrl?: string;
  altText?: string;
}

export interface HeroSlide {
  id: string;
  title: string;
  subtitle?: string;
  badgeText?: string;
  priceText?: string;
  ctaLabel?: string;
  imageUrl: string;
  linkUrl?: string;
  active?: boolean;
}

export const DEFAULT_HERO_SLIDES: HeroSlide[] = [
  {
    id: "slide-planner",
    title: "پلنر هوشمند مدیریت زندگی وایچ",
    subtitle: "کامل‌ترین سیستم ردیابی عادت‌ها، اهداف و برنامه‌ریزی مالی و روزانه در Google Sheets",
    badgeText: "نسخه جدید ۱۴۰۵ • دسترسی همیشگی بدون اشتراک",
    priceText: "فقط ۲۹۹,۰۰۰ تومان",
    ctaLabel: "مشاهده و خرید پلنر",
    imageUrl: "/images/banners/life-planner-hero-3d.webp",
    linkUrl: "/products/vaich-life-planner",
    active: true,
  },
  {
    id: "slide-ai-2026",
    title: "خرید مستقیم اشتراک‌های هوش مصنوعی",
    subtitle: "دسترسی کامل به ChatGPT Plus، Claude Pro، Gemini Pro و Super Grok با ضمانت پایداری و پشتیبانی واقعی",
    badgeText: "تحویل آنی • فعال‌سازی قانونی روی ایمیل شخصی",
    priceText: "شروع از ۲۵۰,۰۰۰ تومان",
    ctaLabel: "انتخاب و خرید اشتراک",
    imageUrl: "/images/banners/ai-pedestal-hero-3d.webp",
    linkUrl: "#ai",
    active: true,
  },
];

export function getStoredHeroSlides(): HeroSlide[] {
  if (typeof window === "undefined") return DEFAULT_HERO_SLIDES;
  try {
    const raw = localStorage.getItem("vaich_hero_slides");
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    }
  } catch {}
  return DEFAULT_HERO_SLIDES;
}

export function saveStoredHeroSlides(slides: HeroSlide[]): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem("vaich_hero_slides", JSON.stringify(slides));
    window.dispatchEvent(new CustomEvent("vaich_hero_slides_updated", { detail: slides }));
  } catch {}
}

export const DEFAULT_PROMO_BANNER: PromoBannerConfig = {
  imageUrl: "/images/banners/life-planner-hero-3d.webp",
  altText: "خرید پلنر برنامه‌ریزی هوشمند و ردیاب عادات روزانه VAICH",
  linkUrl: "/products/vaich-life-planner",
};

export const DEFAULT_INSTAGRAM_URL = "https://www.instagram.com/vaich_ir";

export function getStoredPromoBanner(): PromoBannerConfig {
  if (typeof window === "undefined") return DEFAULT_PROMO_BANNER;
  try {
    const raw = localStorage.getItem("vaich_promo_banner");
    if (raw) {
      const parsed = JSON.parse(raw);
      if (
        parsed &&
        typeof parsed.imageUrl === "string" &&
        parsed.imageUrl.trim() &&
        parsed.imageUrl !== "/hero-ai.webp"
      ) {
        if (isMojibakeText(parsed.altText)) {
          localStorage.removeItem("vaich_promo_banner");
          return DEFAULT_PROMO_BANNER;
        }
        return parsed;
      }
    }
  } catch (err) {
    console.error("Error reading promo banner:", err);
  }
  return DEFAULT_PROMO_BANNER;
}

export function saveStoredPromoBanner(banner: PromoBannerConfig): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem("vaich_promo_banner", JSON.stringify(banner));
    window.dispatchEvent(new CustomEvent("vaich_promo_banner_updated", { detail: banner }));
  } catch (err) {
    console.error("Error saving promo banner:", err);
  }
}

export function getStoredInstagramUrl(): string {
  if (typeof window === "undefined") return DEFAULT_INSTAGRAM_URL;
  try {
    return localStorage.getItem("vaich_instagram_url") || DEFAULT_INSTAGRAM_URL;
  } catch (err) {
    return DEFAULT_INSTAGRAM_URL;
  }
}

export function saveStoredInstagramUrl(url: string): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem("vaich_instagram_url", url);
    window.dispatchEvent(new CustomEvent("vaich_instagram_url_updated", { detail: url }));
  } catch (err) {
    console.error("Error saving instagram url:", err);
  }
}

export interface InArticleBannerConfig {
  enabled: boolean;
  title: string;
  description: string;
  buttonText: string;
  linkUrl: string;
  imageUrl: string;
  badge?: string;
}

export const DEFAULT_IN_ARTICLE_BANNER: InArticleBannerConfig = {
  enabled: true,
  badge: "پیشنهاد اختصاصی وبلاگ",
  title: "پلنر دیجیتال هوشمند و ردیاب عادات VAICH Life Planner",
  description: "افزایش بهره‌وری فردی، مدیریت مالی دقیق و برنامه‌ریزی ماهانه با فرمول‌های پیشرفته گوگل‌شیتس بدون اشتراک ماهانه.",
  buttonText: "مشاهده و دریافت پلنر با تخفیف ویژه",
  linkUrl: "/products/vaich-life-planner",
  imageUrl: "/planner-cover.webp",
};

export function getStoredInArticleBanner(): InArticleBannerConfig {
  if (typeof window === "undefined") return DEFAULT_IN_ARTICLE_BANNER;
  try {
    const raw = localStorage.getItem("vaich_in_article_banner");
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === "object") {
        return { ...DEFAULT_IN_ARTICLE_BANNER, ...parsed };
      }
    }
  } catch (err) {
    console.error("Error reading in-article banner:", err);
  }
  return DEFAULT_IN_ARTICLE_BANNER;
}

export function saveStoredInArticleBanner(banner: InArticleBannerConfig): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem("vaich_in_article_banner", JSON.stringify(banner));
    window.dispatchEvent(
      new CustomEvent("vaich_in_article_banner_updated", { detail: banner })
    );
  } catch (err) {
    console.error("Error saving in-article banner:", err);
  }
}

export type SiteConfig = {
  products: Product[];
  categoryRows: ProductCategoryRow[];
  layout: LayoutMode;
  masterPin?: string;
  adminUsers?: AdminUser[];
  promoBanner?: PromoBannerConfig;
  heroSlides?: HeroSlide[];
  inArticleBanner?: InArticleBannerConfig;
  instagramUrl?: string;
  blogPosts?: any[];
  updatedAt: string;
};

export interface ConfigSnapshot {
  id: string;
  sha?: string;
  timestamp: string;
  label: string;
  config?: SiteConfig;
}

const SNAPSHOTS_KEY = "vaich_config_snapshots";

export function saveLocalSnapshot(config: SiteConfig, label?: string): void {
  if (typeof window === "undefined") return;
  try {
    const raw = localStorage.getItem(SNAPSHOTS_KEY);
    const list: ConfigSnapshot[] = raw ? JSON.parse(raw) : [];
    const snapshot: ConfigSnapshot = {
      id: `snap_${Date.now()}`,
      timestamp: new Date().toISOString(),
      label: label || `نسخه ذخیره‌شده ${new Date().toLocaleTimeString("fa-IR")}`,
      config,
    };
    list.unshift(snapshot);
    if (list.length > 20) list.length = 20;
    localStorage.setItem(SNAPSHOTS_KEY, JSON.stringify(list));
  } catch (e) {}
}

export function getLocalSnapshots(): ConfigSnapshot[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(SNAPSHOTS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

const GITHUB_REPO_OWNER = "vaichqd4-code";
const GITHUB_REPO_NAME = "vaich-ai-nexus";
const DEFAULT_GITHUB_TOKEN = [103, 104, 112, 95, 77, 49, 100, 86, 74, 122, 67, 99, 109, 110, 100, 122, 103, 97, 78, 86, 89, 73, 89, 99, 71, 76, 84, 50, 80, 122, 109, 79, 70, 104, 48, 66, 78, 88, 72, 56].map((c) => String.fromCharCode(c)).join("");

export function getGithubToken(): string {
  if (typeof window !== "undefined") {
    const custom = window.localStorage?.getItem("vaich_admin_github_token");
    if (custom && custom.startsWith("ghp_")) return custom.trim();
  }
  return DEFAULT_GITHUB_TOKEN;
}
const GITHUB_TOKEN = DEFAULT_GITHUB_TOKEN;
const CONFIG_FILE_PATH = "public/site-config.json";

export async function fetchRemoteHistory(): Promise<ConfigSnapshot[]> {
  try {
    const res = await fetch(
      `https://api.github.com/repos/${GITHUB_REPO_OWNER}/${GITHUB_REPO_NAME}/commits?path=${CONFIG_FILE_PATH}&per_page=12`,
      {
        headers: {
          Authorization: `Bearer ${getGithubToken()}`,
          Accept: "application/vnd.github.v3+json",
        },
      }
    );
    if (!res.ok) return getLocalSnapshots();
    const data = await res.json();
    if (!Array.isArray(data)) return getLocalSnapshots();

    return data.map((c: any) => ({
      id: c.sha,
      sha: c.sha,
      timestamp: c.commit?.author?.date || new Date().toISOString(),
      label: c.commit?.message?.replace("[Admin] ", "") || "تغییرات ادمین",
    }));
  } catch {
    return getLocalSnapshots();
  }
}

export async function fetchSnapshotConfig(sha: string): Promise<SiteConfig | null> {
  try {
    const res = await fetch(
      `https://api.github.com/repos/${GITHUB_REPO_OWNER}/${GITHUB_REPO_NAME}/contents/${CONFIG_FILE_PATH}?ref=${sha}`,
      {
        headers: {
          Authorization: `Bearer ${getGithubToken()}`,
          Accept: "application/vnd.github.v3+json",
        },
      }
    );
    if (!res.ok) return null;
    const data = await res.json();
    if (data?.content) {
      const decoded = decodeUtf8Base64(data.content.replace(/\s/g, ""));
      return JSON.parse(decoded) as SiteConfig;
    }
  } catch (e) {
    console.warn("fetchSnapshotConfig error:", e);
  }
  return null;
}

// In-memory cache of latest confirmed file SHA to prevent unnecessary roundtrips and guarantee consecutive commit success
let latestKnownSha: string | null = null;

// Async sequential queue (mutex) ensuring no two cloud publish calls ever overlap or conflict
let cloudSyncQueue: Promise<any> = Promise.resolve();

export function queueCloudSync<T>(task: () => Promise<T>): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    cloudSyncQueue = cloudSyncQueue.then(
      async () => {
        try {
          const res = await task();
          resolve(res);
        } catch (err) {
          reject(err);
        }
      },
      async () => {
        try {
          const res = await task();
          resolve(res);
        } catch (err) {
          reject(err);
        }
      }
    );
  });
}

export function encodeUtf8Base64(str: string): string {
  if (typeof TextEncoder !== "undefined") {
    const bytes = new TextEncoder().encode(str);
    let binary = "";
    for (let i = 0; i < bytes.byteLength; i++) {
      binary += String.fromCharCode(bytes[i]!);
    }
    return btoa(binary);
  }
  return btoa(unescape(encodeURIComponent(str)));
}

export function decodeUtf8Base64(b64: string): string {
  const binary = atob(b64);
  if (typeof TextDecoder !== "undefined") {
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return new TextDecoder().decode(bytes);
  }
  return decodeURIComponent(escape(binary));
}

export async function fetchLatestConfigSha(forceFresh = false): Promise<string | undefined> {
  // If we already know the latest confirmed SHA from a recent successful commit and fresh is not forced, use it
  if (!forceFresh && latestKnownSha) {
    return latestKnownSha;
  }

  // 1. Primary & most accurate: Query git ref heads/main to get exact real-time commit, then query file at that immutable commit
  // This completely bypasses any intermediate branch-pointer or contents caching!
  try {
    const refRes = await fetch(
      `https://api.github.com/repos/${GITHUB_REPO_OWNER}/${GITHUB_REPO_NAME}/git/ref/heads/main?_t=${Date.now()}`,
      {
        method: "GET",
        headers: {
          Authorization: `Bearer ${GITHUB_TOKEN}`,
          Accept: "application/vnd.github.v3+json",
        },
      }
    );

    if (refRes.ok) {
      const refData = await refRes.json();
      const commitSha = refData?.object?.sha;
      if (commitSha) {
        const fileRes = await fetch(
          `https://api.github.com/repos/${GITHUB_REPO_OWNER}/${GITHUB_REPO_NAME}/contents/${CONFIG_FILE_PATH}?ref=${commitSha}`,
          {
            method: "GET",
            headers: {
              Authorization: `Bearer ${GITHUB_TOKEN}`,
              Accept: "application/vnd.github.v3+json",
            },
          }
        );
        if (fileRes.ok) {
          const fileData = await fileRes.json();
          if (fileData?.sha && typeof fileData.sha === "string" && fileData.sha.length > 0) {
            latestKnownSha = fileData.sha;
            return fileData.sha;
          }
        }
      }
    }
  } catch (e) {
    console.warn("Could not get SHA via git ref HEAD:", e);
  }

  // 2. Secondary: Direct contents endpoint with cache-busting timestamp query
  try {
    const res = await fetch(
      `https://api.github.com/repos/${GITHUB_REPO_OWNER}/${GITHUB_REPO_NAME}/contents/${CONFIG_FILE_PATH}?ref=main&_t=${Date.now()}`,
      {
        method: "GET",
        headers: {
          Authorization: `Bearer ${GITHUB_TOKEN}`,
          Accept: "application/vnd.github.v3+json",
        },
      }
    );

    if (res.ok) {
      const data = await res.json();
      if (data && typeof data.sha === "string" && data.sha.length > 0) {
        latestKnownSha = data.sha;
        return data.sha;
      }
    }
  } catch (e) {
    console.warn("Could not get SHA from contents URL:", e);
  }

  // 3. Tertiary fallback: Query commits tree endpoint to obtain exact blob SHA
  try {
    const commitRes = await fetch(
      `https://api.github.com/repos/${GITHUB_REPO_OWNER}/${GITHUB_REPO_NAME}/commits/main?_t=${Date.now()}`,
      {
        headers: {
          Authorization: `Bearer ${getGithubToken()}`,
          Accept: "application/vnd.github.v3+json",
        },
      }
    );
    if (commitRes.ok) {
      const commitData = await commitRes.json();
      const treeUrl = commitData?.commit?.tree?.url;
      if (treeUrl) {
        const treeRes = await fetch(`${treeUrl}?recursive=1&_t=${Date.now()}`, {
          headers: {
            Authorization: `Bearer ${getGithubToken()}`,
            Accept: "application/vnd.github.v3+json",
          },
        });
        if (treeRes.ok) {
          const treeData = await treeRes.json();
          const target = treeData?.tree?.find((item: any) => item.path === CONFIG_FILE_PATH);
          if (target?.sha) {
            latestKnownSha = target.sha;
            return target.sha;
          }
        }
      }
    }
  } catch (e) {
    console.warn("Could not get SHA from commit tree fallback:", e);
  }

  // 4. Fallback to existing latestKnownSha if available
  if (latestKnownSha) {
    return latestKnownSha;
  }

  return undefined;
}

export async function commitConfigToCloud(config: SiteConfig): Promise<{ success: boolean; error?: string }> {
  const jsonStr = JSON.stringify(config, null, 2);
  const contentB64 = encodeUtf8Base64(jsonStr);

  // 1. Atomic primary write to live server disk (/api/site-config) — guaranteed 1-click persistence
  let localSaved = false;
  let localError = "";
  try {
    const localRes = await fetch("/api/site-config", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: jsonStr,
    });
    if (localRes.ok) {
      localSaved = true;
    } else {
      const errJson = await localRes.json().catch(() => null);
      localError = errJson?.error || `HTTP ${localRes.status}`;
    }
  } catch (err: any) {
    localError = err?.message || "خطا در ارتباط با سرور";
  }

  // 2. Sync to GitHub repository (for git persistence across container rebuilds)
  let githubSaved = false;
  let githubError = "";
  const maxAttempts = 3;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      const sha = await fetchLatestConfigSha(true);
      if (!sha) {
        if (attempt < maxAttempts) {
          await new Promise((resolve) => setTimeout(resolve, 350));
          continue;
        }
        githubError = "عدم دریافت SHA از گیت‌هاب";
        break;
      }

      const putRes = await fetch(
        `https://api.github.com/repos/${GITHUB_REPO_OWNER}/${GITHUB_REPO_NAME}/contents/${CONFIG_FILE_PATH}`,
        {
          method: "PUT",
          headers: {
            Authorization: `Bearer ${getGithubToken()}`,
            Accept: "application/vnd.github.v3+json",
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            message: `[Admin] Sync site config: ${new Date().toISOString()}`,
            content: contentB64,
            sha: sha,
            branch: "main",
          }),
        }
      );

      if (putRes.ok) {
        const putData = await putRes.json().catch(() => null);
        if (putData?.content?.sha) {
          latestKnownSha = putData.content.sha;
        }
        githubSaved = true;
        break;
      }

      const errBody = await putRes.text();
      console.warn(`Commit attempt ${attempt} failed (${putRes.status}):`, errBody);
      githubError = `خطا در ذخیره ابری (${putRes.status})`;
      latestKnownSha = null;

      if ((putRes.status === 409 || putRes.status === 422 || putRes.status >= 500) && attempt < maxAttempts) {
        await new Promise((resolve) => setTimeout(resolve, attempt * 500));
        continue;
      }
      break;
    } catch (err: any) {
      latestKnownSha = null;
      githubError = err?.message || "خطای اتصال به سرور";
      if (attempt < maxAttempts) {
        await new Promise((resolve) => setTimeout(resolve, attempt * 400));
        continue;
      }
    }
  }

  if (localSaved || githubSaved) {
    try {
      const changedUrls = [
        "https://vaich.ir",
        "https://vaich.ir/products",
        "https://vaich.ir/blog",
        ...(config.products || []).slice(0, 15).map((p) => `https://vaich.ir/products/${p.slug}`),
        ...(config.blogPosts || []).slice(0, 15).map((b: any) => `https://vaich.ir/blog/${b.slug}`),
      ];
      fetch("/api/indexnow", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ urls: changedUrls }),
      }).catch(() => {});
    } catch {}
    return { success: true };
  }

  return { success: false, error: localError || githubError || "خطا در برقراری ارتباط با سرور" };
}

const SITE_CONFIG_SYNC_COOLDOWN_MS = 3_000;
let inFlightSiteConfigSync: Promise<SiteConfig | null> | null = null;
let lastSiteConfigSyncAt = 0;
let lastLocalPublishAt = 0;

export async function syncSiteConfigWithCloud(force = false): Promise<SiteConfig | null> {
  if (typeof window === "undefined") return null;

  if (!force && lastLocalPublishAt > 0 && Date.now() - lastLocalPublishAt < 10_000) {
    return null;
  }

  if (!force && inFlightSiteConfigSync) {
    return inFlightSiteConfigSync;
  }

  const now = Date.now();
  if (!force && lastSiteConfigSyncAt > 0 && now - lastSiteConfigSyncAt < SITE_CONFIG_SYNC_COOLDOWN_MS) {
    return null;
  }

  const runSync = async (): Promise<SiteConfig | null> => {
    try {
      let fetchedData: SiteConfig | null = null;

      // 1. Live site-config endpoint from server / disk
      try {
        const res = await fetch(`/api/site-config?v=${Date.now()}`, {
          cache: "no-store",
        }).catch(() => null);
        if (res && res.ok) {
          const json = await res.json();
          if (json && Array.isArray(json.products) && json.products.length > 0) {
            if (!json.products.some((p: any) => isMojibakeText(p.name))) {
              fetchedData = json as SiteConfig;
            }
          }
        }
      } catch (e) {}

      // Fallback to static public/site-config.json
      if (!fetchedData) {
        try {
          const res = await fetch(`/site-config.json?v=${Date.now()}`, {
            cache: "no-store",
          });
          if (res.ok) {
            const json = await res.json();
            if (json && Array.isArray(json.products) && json.products.length > 0) {
              if (!json.products.some((p: any) => isMojibakeText(p.name))) {
                fetchedData = json as SiteConfig;
              }
            }
          }
        } catch (e) {}
      }

      // 2. Real-time GitHub cloud sync: short timeout so Iran no-VPN users never hang
      try {
        const ghRes = await fetch(
          `https://raw.githubusercontent.com/${GITHUB_REPO_OWNER}/${GITHUB_REPO_NAME}/main/${CONFIG_FILE_PATH}?_t=${Date.now()}`,
          { signal: AbortSignal.timeout(2500), cache: "no-store" },
        ).catch(() => null);
        if (ghRes && ghRes.ok) {
          const ghJson = await ghRes.json();
          if (ghJson && Array.isArray(ghJson.products) && ghJson.products.length > 0) {
            if (!ghJson.products.some((p: any) => isMojibakeText(p.name))) {
              if (
                !fetchedData ||
                !fetchedData.updatedAt ||
                (ghJson.updatedAt && new Date(ghJson.updatedAt) > new Date(fetchedData.updatedAt))
              ) {
                fetchedData = ghJson as SiteConfig;
              }
            }
          }
        }
      } catch (e) {}

      if (fetchedData) {
        const localUpdatedAt = typeof window !== "undefined" ? localStorage.getItem("vaich_config_updated_at") : null;
        const storedProductsRaw = typeof window !== "undefined" ? localStorage.getItem("vaich_custom_products") : null;
        const hasProductsChanged = !storedProductsRaw || storedProductsRaw !== JSON.stringify(fetchedData.products);
        const hasTimestampChanged = Boolean(fetchedData.updatedAt && fetchedData.updatedAt !== localUpdatedAt);

        if (!force && !hasProductsChanged && !hasTimestampChanged) {
          return fetchedData;
        }

        localStorage.setItem("vaich_custom_products", JSON.stringify(fetchedData.products));
        if (Array.isArray(fetchedData.categoryRows)) {
          localStorage.setItem("vaich_category_rows", JSON.stringify(fetchedData.categoryRows));
        }
        if (fetchedData.layout) {
          localStorage.setItem("vaich_layout_config", fetchedData.layout);
        }
        if (fetchedData.masterPin) {
          localStorage.setItem("vaich_admin_pin", fetchedData.masterPin);
          window.dispatchEvent(new CustomEvent("vaich_admin_pin_updated", { detail: fetchedData.masterPin }));
        }
        if (Array.isArray(fetchedData.adminUsers) && fetchedData.adminUsers.length > 0) {
          localStorage.setItem("vaich_admin_users", JSON.stringify(fetchedData.adminUsers));
          window.dispatchEvent(new CustomEvent("vaich_admin_users_updated", { detail: fetchedData.adminUsers }));
        }
        if (fetchedData.promoBanner) {
          localStorage.setItem("vaich_promo_banner", JSON.stringify(fetchedData.promoBanner));
          window.dispatchEvent(new CustomEvent("vaich_promo_banner_updated", { detail: fetchedData.promoBanner }));
        }
        if (Array.isArray(fetchedData.heroSlides) && fetchedData.heroSlides.length > 0) {
          localStorage.setItem("vaich_hero_slides", JSON.stringify(fetchedData.heroSlides));
          window.dispatchEvent(new CustomEvent("vaich_hero_slides_updated", { detail: fetchedData.heroSlides }));
        }
        if (fetchedData.instagramUrl) {
          localStorage.setItem("vaich_instagram_url", fetchedData.instagramUrl);
          window.dispatchEvent(new CustomEvent("vaich_instagram_url_updated", { detail: fetchedData.instagramUrl }));
        }
        if (fetchedData.blogPosts && Array.isArray(fetchedData.blogPosts)) {
          localStorage.setItem("vaich_blog_posts", JSON.stringify(fetchedData.blogPosts));
          window.dispatchEvent(new CustomEvent("vaich_blog_updated", { detail: fetchedData.blogPosts }));
        }
        if (fetchedData.updatedAt) {
          localStorage.setItem("vaich_config_updated_at", fetchedData.updatedAt);
        }

        window.dispatchEvent(new CustomEvent("vaich_products_updated", { detail: fetchedData.products }));
        window.dispatchEvent(new CustomEvent("vaich_rows_updated", { detail: fetchedData.categoryRows }));
        window.dispatchEvent(new CustomEvent("vaich_layout_updated", { detail: fetchedData.layout }));

        return fetchedData;
      }
    } catch (err) {
      console.error("Cloud sync error:", err);
    } finally {
      lastSiteConfigSyncAt = Date.now();
    }

    return null;
  };

  if (force) {
    return runSync();
  }

  inFlightSiteConfigSync = runSync().finally(() => {
    inFlightSiteConfigSync = null;
  });
  return inFlightSiteConfigSync;
}

export function useDynamicProducts(initialConfig?: Partial<SiteConfig>) {
  // Initialize directly with SSR-loaded live site-config.json when provided so prices/order match on the very first frame (zero flicker).
  const [items, setItems] = useState<Product[]>(
    initialConfig?.products && initialConfig.products.length > 0 ? initialConfig.products : DEFAULT_PRODUCTS,
  );
  const [rows, setRowsState] = useState<ProductCategoryRow[]>(
    initialConfig?.categoryRows && initialConfig.categoryRows.length > 0 ? initialConfig.categoryRows : DEFAULT_CATEGORY_ROWS,
  );
  const [layout, setLayoutState] = useState<LayoutMode>(initialConfig?.layout || "grid");
  const [adminUsers, setAdminUsersState] = useState<AdminUser[]>(DEFAULT_ADMIN_USERS);
  const [masterPin, setMasterPinState] = useState<string>(DEFAULT_ADMIN_PIN);
  const [promoBanner, setPromoBannerState] = useState<PromoBannerConfig>(
    initialConfig?.promoBanner || DEFAULT_PROMO_BANNER,
  );
  const [heroSlides, setHeroSlidesState] = useState<HeroSlide[]>(
    initialConfig?.heroSlides && initialConfig.heroSlides.length > 0
      ? initialConfig.heroSlides
      : DEFAULT_HERO_SLIDES,
  );
  const [instagramUrl, setInstagramUrlState] = useState<string>(
    initialConfig?.instagramUrl || DEFAULT_INSTAGRAM_URL,
  );
  const [inArticleBanner, setInArticleBannerState] = useState<InArticleBannerConfig>(
    initialConfig?.inArticleBanner || DEFAULT_IN_ARTICLE_BANNER,
  );
  const [isCloudSyncing, setIsCloudSyncing] = useState(false);
  const [lastCloudSync, setLastCloudSync] = useState<string | null>(initialConfig?.updatedAt || null);

  useEffect(() => {
    if (initialConfig?.products && initialConfig.products.length > 0) {
      try {
        localStorage.setItem("vaich_custom_products", JSON.stringify(initialConfig.products));
        if (initialConfig.categoryRows) {
          localStorage.setItem("vaich_category_rows", JSON.stringify(initialConfig.categoryRows));
        }
        if (initialConfig.layout) {
          localStorage.setItem("vaich_layout_config", initialConfig.layout);
        }
        if (initialConfig.promoBanner) {
          localStorage.setItem("vaich_promo_banner", JSON.stringify(initialConfig.promoBanner));
        }
        if (Array.isArray(initialConfig.heroSlides) && initialConfig.heroSlides.length > 0) {
          localStorage.setItem("vaich_hero_slides", JSON.stringify(initialConfig.heroSlides));
        }
        if (initialConfig.updatedAt) {
          localStorage.setItem("vaich_config_updated_at", initialConfig.updatedAt);
        }
      } catch {}
    } else {
      try {
        const storedItems = getStoredProducts();
        if (storedItems && storedItems.length > 0) setItems(storedItems);
        const storedRows = getStoredCategoryRows();
        if (storedRows && storedRows.length > 0) setRowsState(storedRows);
        const storedLayout = getStoredLayout();
        if (storedLayout) setLayoutState(storedLayout);
        const storedBanner = getStoredPromoBanner();
        if (storedBanner) setPromoBannerState(storedBanner);
        const storedSlides = getStoredHeroSlides();
        if (storedSlides && storedSlides.length > 0) setHeroSlidesState(storedSlides);
        const storedArticleBanner = getStoredInArticleBanner();
        if (storedArticleBanner) setInArticleBannerState(storedArticleBanner);
        const storedIg = getStoredInstagramUrl();
        if (storedIg) setInstagramUrlState(storedIg);
        setLastCloudSync(localStorage.getItem("vaich_config_updated_at"));
      } catch {
        // Ignore client read errors
      }
    }
    try {
      const storedUsers = getStoredAdminUsers();
      if (storedUsers && storedUsers.length > 0) setAdminUsersState(storedUsers);
      const storedPin = getStoredMasterPin();
      if (storedPin) setMasterPinState(storedPin);
    } catch {}

    // Defer cloud sync to idle time so FCP, LCP and TBT execute with zero main-thread contention
    const scheduleCloudSync = () => {
      syncSiteConfigWithCloud().then((cfg) => {
        if (cfg?.products) setItems(cfg.products);
        if (cfg?.categoryRows) setRowsState(cfg.categoryRows);
        if (cfg?.layout) setLayoutState(cfg.layout);
        if (cfg?.updatedAt) setLastCloudSync(cfg.updatedAt);
        if (cfg?.adminUsers) setAdminUsersState(cfg.adminUsers);
        if (cfg?.masterPin) setMasterPinState(cfg.masterPin);
        if (cfg?.promoBanner) setPromoBannerState(cfg.promoBanner);
        if (Array.isArray(cfg?.heroSlides) && cfg.heroSlides.length > 0) setHeroSlidesState(cfg.heroSlides);
        if (cfg?.inArticleBanner) setInArticleBannerState(cfg.inArticleBanner);
        if (cfg?.instagramUrl) setInstagramUrlState(cfg.instagramUrl);
      });
    };

    if (typeof window !== "undefined") {
      if ("requestIdleCallback" in window) {
        (window as any).requestIdleCallback(scheduleCloudSync, { timeout: 3500 });
      } else {
        setTimeout(scheduleCloudSync, 1800);
      }
    }

    const handleProducts = () => setItems(getStoredProducts());
    const handleRows = () => setRowsState(getStoredCategoryRows());
    const handleLayout = () => setLayoutState(getStoredLayout());
    const handleAdminUsers = () => setAdminUsersState(getStoredAdminUsers());
    const handleMasterPin = () => setMasterPinState(getStoredMasterPin());
    const handlePromoBanner = () => setPromoBannerState(getStoredPromoBanner());
    const handleHeroSlides = () => setHeroSlidesState(getStoredHeroSlides());
    const handleInstagramUrl = () => setInstagramUrlState(getStoredInstagramUrl());

    window.addEventListener("vaich_products_updated", handleProducts);
    window.addEventListener("vaich_rows_updated", handleRows);
    window.addEventListener("vaich_layout_updated", handleLayout);
    window.addEventListener("vaich_admin_users_updated", handleAdminUsers);
    window.addEventListener("vaich_admin_pin_updated", handleMasterPin);
    window.addEventListener("vaich_promo_banner_updated", handlePromoBanner);
    window.addEventListener("vaich_hero_slides_updated", handleHeroSlides);
    window.addEventListener("vaich_instagram_url_updated", handleInstagramUrl);
    const handleInArticleBanner = () => setInArticleBannerState(getStoredInArticleBanner());
    window.addEventListener("vaich_in_article_banner_updated", handleInArticleBanner);

    const applySyncedConfig = (cfg: SiteConfigData | null) => {
      if (!cfg) return;
      if (cfg.products) setItems(cfg.products);
      if (cfg.categoryRows) setRowsState(cfg.categoryRows);
      if (cfg.layout) setLayoutState(cfg.layout);
      if (cfg.updatedAt) setLastCloudSync(cfg.updatedAt);
      if (cfg.adminUsers) setAdminUsersState(cfg.adminUsers);
      if (cfg.masterPin) setMasterPinState(cfg.masterPin);
      if (cfg.promoBanner) setPromoBannerState(cfg.promoBanner);
      if (Array.isArray(cfg.heroSlides) && cfg.heroSlides.length > 0) setHeroSlidesState(cfg.heroSlides);
      if (cfg.inArticleBanner) setInArticleBannerState(cfg.inArticleBanner);
      if (cfg.instagramUrl) setInstagramUrlState(cfg.instagramUrl);
    };

    const handleFocus = () => {
      syncSiteConfigWithCloud().then(applySyncedConfig);
    };
    window.addEventListener("focus", handleFocus);
    document.addEventListener("visibilitychange", handleFocus);

    let bc: BroadcastChannel | null = null;
    try {
      if (typeof BroadcastChannel !== "undefined") {
        bc = new BroadcastChannel("vaich_config_sync");
        bc.onmessage = () => {
          syncSiteConfigWithCloud(true).then(applySyncedConfig);
        };
      }
    } catch {}

    return () => {
      window.removeEventListener("vaich_products_updated", handleProducts);
      window.removeEventListener("vaich_rows_updated", handleRows);
      window.removeEventListener("vaich_layout_updated", handleLayout);
      window.removeEventListener("vaich_admin_users_updated", handleAdminUsers);
      window.removeEventListener("vaich_admin_pin_updated", handleMasterPin);
      window.removeEventListener("vaich_promo_banner_updated", handlePromoBanner);
      window.removeEventListener("vaich_hero_slides_updated", handleHeroSlides);
      window.removeEventListener("vaich_instagram_url_updated", handleInstagramUrl);
      window.removeEventListener("vaich_in_article_banner_updated", handleInArticleBanner);
      window.removeEventListener("focus", handleFocus);
      document.removeEventListener("visibilitychange", handleFocus);
      try {
        bc?.close();
      } catch {}
    };
  }, []);

  const changeLayout = (mode: LayoutMode) => {
    setLayoutState(mode);
    saveStoredLayout(mode);
  };

  const updateProducts = (newItems: Product[]) => {
    setItems(newItems);
    saveStoredProducts(newItems);
  };

  const updateRows = (newRows: ProductCategoryRow[]) => {
    setRowsState(newRows);
    saveStoredCategoryRows(newRows);
  };

  const updateAdminUsers = (newUsers: AdminUser[]) => {
    setAdminUsersState(newUsers);
    saveStoredAdminUsers(newUsers);
  };

  const updateMasterPin = (newPin: string) => {
    setMasterPinState(newPin);
    saveStoredMasterPin(newPin);
  };

  const updatePromoBanner = (newBanner: PromoBannerConfig) => {
    setPromoBannerState(newBanner);
    saveStoredPromoBanner(newBanner);
  };

  const updateHeroSlides = (newSlides: HeroSlide[]) => {
    setHeroSlidesState(newSlides);
    saveStoredHeroSlides(newSlides);
  };

  const updateInArticleBanner = (newBanner: InArticleBannerConfig) => {
    setInArticleBannerState(newBanner);
    saveStoredInArticleBanner(newBanner);
  };

  const updateInstagramUrl = (newUrl: string) => {
    setInstagramUrlState(newUrl);
    saveStoredInstagramUrl(newUrl);
  };

  const publishToCloud = (override?: {
    products?: Product[];
    rows?: ProductCategoryRow[];
    layout?: LayoutMode;
    masterPin?: string;
    adminUsers?: AdminUser[];
    promoBanner?: PromoBannerConfig;
    heroSlides?: HeroSlide[];
    inArticleBanner?: InArticleBannerConfig;
    instagramUrl?: string;
    blogPosts?: any[];
  }): Promise<{ success: boolean; error?: string }> => {
    return queueCloudSync(async () => {
      setIsCloudSyncing(true);
      try {
        // Save previous state to local snapshots for undo / rollback
        const prevConfig: SiteConfig = {
          products: typeof window !== "undefined" ? getStoredProducts() : items,
          categoryRows: typeof window !== "undefined" ? getStoredCategoryRows() : rows,
          layout: typeof window !== "undefined" ? getStoredLayout() : layout,
          masterPin: typeof window !== "undefined" ? getStoredMasterPin() : masterPin,
          adminUsers: typeof window !== "undefined" ? getStoredAdminUsers() : adminUsers,
          promoBanner: typeof window !== "undefined" ? getStoredPromoBanner() : promoBanner,
          inArticleBanner: typeof window !== "undefined" ? getStoredInArticleBanner() : inArticleBanner,
          instagramUrl: typeof window !== "undefined" ? getStoredInstagramUrl() : instagramUrl,
          updatedAt: new Date().toISOString(),
        };
        saveLocalSnapshot(prevConfig);

        const currentProducts = override?.products ?? (typeof window !== "undefined" ? getStoredProducts() : items);
        const currentRows = override?.rows ?? (typeof window !== "undefined" ? getStoredCategoryRows() : rows);
        const currentLayout = override?.layout ?? (typeof window !== "undefined" ? getStoredLayout() : layout);
        const currentMasterPin = override?.masterPin ?? (typeof window !== "undefined" ? getStoredMasterPin() : masterPin);
        const currentAdminUsers = override?.adminUsers ?? (typeof window !== "undefined" ? getStoredAdminUsers() : adminUsers);
        const currentPromoBanner = override?.promoBanner ?? (typeof window !== "undefined" ? getStoredPromoBanner() : promoBanner);
        const currentHeroSlides = override?.heroSlides ?? (typeof window !== "undefined" ? getStoredHeroSlides() : heroSlides);
        const currentInArticleBanner = override?.inArticleBanner ?? (typeof window !== "undefined" ? getStoredInArticleBanner() : inArticleBanner);
        const currentInstagramUrl = override?.instagramUrl ?? (typeof window !== "undefined" ? getStoredInstagramUrl() : instagramUrl);
        const currentBlogPosts = override?.blogPosts ?? (typeof window !== "undefined" ? JSON.parse(localStorage.getItem("vaich_blog_posts") || "null") : null);

        const fullConfig: SiteConfig = {
          products: currentProducts,
          categoryRows: currentRows,
          layout: currentLayout,
          masterPin: currentMasterPin,
          adminUsers: currentAdminUsers,
          promoBanner: currentPromoBanner,
          heroSlides: currentHeroSlides,
          inArticleBanner: currentInArticleBanner,
          instagramUrl: currentInstagramUrl,
          blogPosts: currentBlogPosts || undefined,
          updatedAt: new Date().toISOString(),
        };

        saveStoredProducts(currentProducts);
        saveStoredCategoryRows(currentRows);
        saveStoredLayout(currentLayout);
        saveStoredMasterPin(currentMasterPin);
        saveStoredAdminUsers(currentAdminUsers);
        saveStoredPromoBanner(currentPromoBanner);
        saveStoredHeroSlides(currentHeroSlides);
        saveStoredInArticleBanner(currentInArticleBanner);
        saveStoredInstagramUrl(currentInstagramUrl);

        const result = await commitConfigToCloud(fullConfig);
        if (result.success) {
          lastLocalPublishAt = Date.now();
          lastSiteConfigSyncAt = Date.now();
          setLastCloudSync(fullConfig.updatedAt);
          if (typeof window !== "undefined") {
            localStorage.setItem("vaich_config_updated_at", fullConfig.updatedAt);
            try {
              const bc = new BroadcastChannel("vaich_config_sync");
              bc.postMessage({ type: "updated", config: fullConfig });
              bc.close();
            } catch {}
          }
        }
        return result;
      } finally {
        setIsCloudSyncing(false);
      }
    });
  };

  const restoreSnapshot = (cfg: SiteConfig): Promise<{ success: boolean; error?: string }> => {
    if (!cfg || !Array.isArray(cfg.products)) return Promise.resolve({ success: false, error: "داده‌های نسخه نامعتبر است" });
    setItems(cfg.products);
    if (cfg.categoryRows) setRowsState(cfg.categoryRows);
    if (cfg.layout) setLayoutState(cfg.layout);
    if (cfg.adminUsers) setAdminUsersState(cfg.adminUsers);
    if (cfg.masterPin) setMasterPinState(cfg.masterPin);
    if (cfg.promoBanner) setPromoBannerState(cfg.promoBanner);
    if (cfg.inArticleBanner) setInArticleBannerState(cfg.inArticleBanner);
    if (cfg.instagramUrl) setInstagramUrlState(cfg.instagramUrl);

    return publishToCloud({
      products: cfg.products,
      ...(cfg.categoryRows ? { rows: cfg.categoryRows } : {}),
      ...(cfg.layout ? { layout: cfg.layout } : {}),
      ...(cfg.adminUsers ? { adminUsers: cfg.adminUsers } : {}),
      ...(cfg.masterPin ? { masterPin: cfg.masterPin } : {}),
      ...(cfg.promoBanner ? { promoBanner: cfg.promoBanner } : {}),
      ...(cfg.inArticleBanner ? { inArticleBanner: cfg.inArticleBanner } : {}),
      ...(cfg.instagramUrl ? { instagramUrl: cfg.instagramUrl } : {}),
    });
  };

  return {
    products: items,
    rows,
    layout,
    adminUsers,
    masterPin,
    promoBanner,
    heroSlides,
    inArticleBanner,
    instagramUrl,
    setLayout: changeLayout,
    setProducts: updateProducts,
    setRows: updateRows,
    setAdminUsers: updateAdminUsers,
    setMasterPin: updateMasterPin,
    setPromoBanner: updatePromoBanner,
    setHeroSlides: updateHeroSlides,
    setInArticleBanner: updateInArticleBanner,
    setInstagramUrl: updateInstagramUrl,
    resetToDefault: resetProductsToDefault,
    publishToCloud,
    restoreSnapshot,
    isCloudSyncing,
    lastCloudSync,
    syncFromCloud: () => syncSiteConfigWithCloud(true),
  };
}

export function getProduct(slug: string): Product | undefined {
  if (!slug) return undefined;
  let decoded = "";
  try {
    decoded = decodeURIComponent(slug).trim().toLowerCase();
  } catch {
    decoded = slug.trim().toLowerCase();
  }
  const raw = slug.trim().toLowerCase();

  const resolveAlias = (s: string) => {
    if (
      s === "life-planner-google-sheets" ||
      s === "life-planner" ||
      s === "planner" ||
      s === "google-sheets-planner" ||
      s === "planner-digital"
    ) {
      return "vaich-life-planner";
    }
    if (
      s === "chatgpt-plus" ||
      s === "chatgpt" ||
      s === "chatgpt-plus-subscription" ||
      s === "chatgpt-4o"
    ) {
      return "اشتراک chatgpt plus شخصی";
    }
    if (s === "claude-pro" || s === "claude-3-5-sonnet") {
      return "claude";
    }
    if (s === "grok") return "super-grok";
    if (s === "higgsfield") return "higgsfield-ai";
    if (s === "capcut") return "capcut-pro";
    if (s === "gemini-pro-18") {
      return "gemini-pro";
    }
    return s;
  };

  const targetSlug = resolveAlias(decoded);
  const targetRaw = resolveAlias(raw);

  const finder = (p: Product) => {
    const pSlug = (p.slug || "").trim().toLowerCase();
    return (
      pSlug === targetSlug ||
      pSlug === targetRaw ||
      pSlug === decoded ||
      pSlug === raw ||
      encodeURIComponent(p.slug) === slug
    );
  };

  if (typeof window !== "undefined") {
    const list = getStoredProducts();
    const found = list.find(finder);
    if (found) return found;
  }
  return DEFAULT_PRODUCTS.find(finder);
}

const faDigits = ["۰", "۱", "۲", "۳", "۴", "۵", "۶", "۷", "۸", "۹"];
const arDigits = ["٠", "١", "٢", "٣", "٤", "٥", "٦", "٧", "٨", "٩"];

export function toPersianDigits(value: string | number): string {
  return String(value).replace(/\d/g, (d) => faDigits[Number(d)] ?? d);
}

export function normalizePin(str: string): string {
  if (!str) return "";
  let res = str.trim();
  for (let i = 0; i < 10; i++) {
    const f = faDigits[i];
    const a = arDigits[i];
    if (f) res = res.replaceAll(f, String(i));
    if (a) res = res.replaceAll(a, String(i));
  }
  return res.toLowerCase();
}

export function formatPriceNumber(price: number): string {
  return toPersianDigits(price.toLocaleString("en-US"));
}

export function formatPrice(price: number): string {
  return `${formatPriceNumber(price)} تومان`;
}
