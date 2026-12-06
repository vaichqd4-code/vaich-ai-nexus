export interface InternalLinkTarget {
  href: string;
  anchorText: string;
  badge?: string;
  description: string;
  keywords: string[];
}

/**
 * نقشه مرکزی لینک‌سازی داخلی برای تقویت صفحات محصول و مقالات کلیدی در گوگل
 * هر کوئری جدید از Google Search Console را می‌توان اینجا اضافه کرد تا در تمام صفحات مرتبط لینک شود.
 */
export const INTERNAL_LINKS_MAP: InternalLinkTarget[] = [
  {
    href: "/products/chatgpt-plus",
    anchorText: "خرید اکانت ChatGPT Plus قانونی و اختصاصی",
    badge: "پرفروش",
    description: "دسترسی کامل به مدل‌های جدید OpenAI، تولید تصویر و کدنویسی بدون محدودیت",
    keywords: ["chatgpt", "چت‌جی‌پی‌تی", "هوش مصنوعی", "کدنویسی", "ai"],
  },
  {
    href: "/products/gemini",
    anchorText: "خرید اشتراک Gemini Pro (جمنای پرو) با ۵ ترابایت فضا",
    badge: "محبوب",
    description: "فعال‌سازی قانونی فمیلی روی ایمیل شخصی به همراه Google Flow و Antigravity",
    keywords: ["gemini", "جمنای", "گوگل", "هوش مصنوعی", "ai"],
  },
  {
    href: "/products/gemini-plus",
    anchorText: "خرید اشتراک جمنای پلاس (Gemini Plus) فمیلی",
    badge: "جدید",
    description: "اشتراک اقتصادی جمنای پلاس روی جیمیل شخصی با تحویل سریع",
    keywords: ["gemini", "جمنای", "پلاس", "گوگل", "ai"],
  },
  {
    href: "/products/super-grok",
    anchorText: "خرید اکانت Super Grok (سوپر گراک) با دسترسی زنده به X",
    badge: "جدید",
    description: "تحلیل لحظه‌ای اخبار و ترندها با مدل قدرتمند xAI",
    keywords: ["grok", "گراک", "توییتر", "هوش مصنوعی", "ai"],
  },
  {
    href: "/products/higgsfield-ai",
    anchorText: "خرید اشتراک Higgsfield AI برای ساخت ویدیو سینمایی",
    badge: "جدید",
    description: "تولید ویدیوهای تبلیغاتی و سینمایی با کنترل دوربین و Lip-Sync",
    keywords: ["ویدیو", "higgsfield", "هوش مصنوعی", "تولید محتوا", "ai"],
  },
  {
    href: "/products/capcut-pro",
    anchorText: "خرید اشتراک CapCut Pro بدون واترمارک",
    description: "تدوین حرفه‌ای ریلز و یوتیوب با زیرنویس خودکار و افکت‌های AI",
    keywords: ["capcut", "تدوین", "ویدیو", "تولید محتوا"],
  },
  {
    href: "/products/canva-pro",
    anchorText: "خرید اکانت Canva Pro (کانوا پرو) طراحی گرافیک",
    description: "دسترسی به میلیون‌ها قالب آماده، فونت فارسی و حذف پس‌زمینه",
    keywords: ["canva", "طراحی", "گرافیک", "تولید محتوا"],
  },
  {
    href: "/products/vaich-life-planner",
    anchorText: "خرید پلنر دیجیتال زندگی وایچ (Life Planner)",
    description: "مدیریت زمان، ردیاب عادت و برنامه‌ریزی علمی روزانه و ماهانه",
    keywords: ["پلنر", "برنامه‌ریزی", "بهره وری", "عادت", "planner"],
  },
  {
    href: "/products/vaich-study-planner",
    anchorText: "خرید پلنر تحصیلی و کنکور وایچ (Study Planner)",
    description: "برنامه‌ریزی درسی، مرور زمان‌بندی‌شده و ثبت ساعات مطالعه",
    keywords: ["مطالعه", "کنکور", "پلنر", "برنامه‌ریزی", "study"],
  },
  {
    href: "/products/netflix",
    anchorText: "خرید اشتراک قانونی Netflix (نتفلیکس) 4K",
    description: "تماشای فیلم و سریال‌های روز با کیفیت Ultra HD بدون قطعی",
    keywords: ["نتفلیکس", "فیلم", "سرگرمی", "netflix"],
  },
  {
    href: "/products/spotify",
    anchorText: "خرید اشتراک Spotify Premium (اسپاتیفای پرمیوم)",
    description: "پخش موسیقی و پادکست بدون تبلیغات با قابلیت دانلود آفلاین",
    keywords: ["اسپاتیفای", "موزیک", "سرگرمی", "spotify"],
  },
  {
    href: "/blog/best-ai-subscriptions-2026-chatgpt-grok-gemini-higgsfield",
    anchorText: "مقایسه جامع هوش‌های مصنوعی ۲۰۲۶: ChatGPT Plus یا Gemini یا Grok؟",
    description: "راهنمای انتخاب بهترین اشتراک هوش مصنوعی بر اساس نیاز و بودجه",
    keywords: ["مقایسه", "chatgpt", "gemini", "grok", "هوش مصنوعی"],
  },
  {
    href: "/blog/scientific-planning-digital-planner-life-study-2026",
    anchorText: "راهنمای برنامه‌ریزی علمی و افزایش تمرکز با پلنر دیجیتال",
    description: "چطور با پلنر دیجیتال اهمال‌کاری را کنار بگذاریم و به اهداف برسیم",
    keywords: ["پلنر", "برنامه‌ریزی", "مطالعه", "بهره وری"],
  },
];

export function getRelatedInternalLinks(currentPath: string, limit = 4): InternalLinkTarget[] {
  const normalized = currentPath.toLowerCase();
  const candidates = INTERNAL_LINKS_MAP.filter((item) => item.href !== currentPath);

  const scored = candidates.map((item) => {
    let score = 0;
    for (const kw of item.keywords) {
      if (normalized.includes(kw)) score += 2;
    }
    if (item.href.startsWith("/products/")) score += 1;
    return { item, score };
  });

  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, limit).map((s) => s.item);
}
