/** Curated links only. Match complete, canonical slugs, never substrings or generic keywords. */
type ArticleLink = readonly [slug: string, anchorText: string];
type Cluster = {
  label: string;
  products: readonly string[];
  articles: readonly ArticleLink[];
};

const clusters: readonly Cluster[] = [
  {
    label: "کدنویسی با ایجنت",
    products: ["antigravity-gemini-pro", "cursor-pro"],
    articles: [
      ["antigravity-coding-guide", "انتخاب مدل و سطح تفکر در Antigravity"],
      ["cursor-agent-coding-guide", "راهنمای عملی کار با Agent و Tab در Cursor"],
      ["best-ai-for-programming-codex-claude-gemini-2026", "معیارهای سنجش ابزارهای کدنویسی"],
    ],
  },
  {
    label: "فضای ابری و سرویس‌های گوگل",
    products: ["google-one", "antigravity-gemini-pro"],
    articles: [
      ["google-one-storage-guide", "چطور ظرفیت مناسب گوگل وان را انتخاب کنیم؟"],
      ["gemini-pro-vs-gemini-plus-comparison-2026", "تفاوت Gemini Plus و Gemini Pro"],
    ],
  },
  {
    label: "ایکس، تیک آبی و Grok",
    products: ["x-premium", "super-grok"],
    articles: [
      ["x-premium-checkmark-grok-guide", "شرایط تیک آبی و تفاوت سطح دسترسی به Grok"],
      ["super-grok-xai-review-buying-guide-2026", "سنجش Grok برای خبر و پژوهش"],
    ],
  },
  {
    label: "انتخاب ابزار هوش مصنوعی",
    products: ["chatgpt-plus", "claude", "gemini", "gemini-plus", "gemini-pro", "super-grok"],
    articles: [
      ["flagship-ai-models-comparison", "مقایسهٔ ابزارهای هوش مصنوعی برای کارهای متفاوت"],
      ["ai-free-vs-plus-comparison", "چه زمانی نسخهٔ رایگان کافی است؟"],
      ["best-ai-subscriptions-2026-chatgpt-grok-gemini-higgsfield", "مقایسهٔ ابزارها براساس کار و بودجه"],
      ["best-ai-tools-productivity-learning-content-1405", "انتخاب ابزار برای یادگیری، پژوهش و تولید محتوا"],
      ["buy-use-ai-subscriptions-iran-complete-guide", "چک‌لیست بررسی شرایط یک اشتراک"],
      ["best-ai-for-programming-codex-claude-gemini-2026", "آزمون عملی ابزارهای برنامه‌نویسی"],
    ],
  },
  {
    label: "ChatGPT و Claude",
    products: ["chatgpt-plus", "claude"],
    articles: [
      ["chatgpt-plus-buying-guide-iran-2026", "چه زمانی ChatGPT Plus ارزش بررسی دارد؟"],
      ["claude-pro-coding-writing-review-2026", "کاربردهای Claude برای متن و کد"],
      ["ai-content-creation-copywriting-persian-2026", "راهنمای بازبینی متن فارسی تولیدشده با هوش مصنوعی"],
      ["ai-tools-productivity-study-guide", "کمک گرفتن از هوش مصنوعی برای یادگیری"],
      ["prevent-chatgpt-claude-account-ban", "ملاحظات امنیت حساب‌های هوش مصنوعی"],
      ["ai-vpn-ip-security-prevent-account-lock-2026", "محافظت از حساب و داده‌های شخصی"],
    ],
  },
  {
    label: "انتخاب پلن‌های Gemini",
    products: ["gemini", "gemini-pro", "gemini-plus"],
    articles: [
      ["gemini-pro-vs-gemini-plus-comparison-2026", "مقایسهٔ جمنای پلاس و پرو"],
      ["gemini-2-million-context-window-big-data-analysis", "کار با متن‌های بلند در Gemini"],
      ["ai-tools-productivity-study-guide", "روش سنجش کیفیت خلاصهٔ ابزار هوش مصنوعی"],
    ],
  },
  {
    label: "پژوهش و خبر",
    products: ["super-grok"],
    articles: [["super-grok-xai-review-buying-guide-2026", "روش ارزیابی پاسخ‌های Grok برای خبر و پژوهش"]],
  },
  {
    label: "طراحی و تدوین",
    products: ["canva-pro", "higgsfield-ai", "capcut-pro"],
    articles: [
      ["canva-pro-ai-magic-studio-design-guide", "کاربرد ابزارهای کانوا در طراحی روزمره"],
      ["higgsfield-ai-cinema-video-generation-guide", "طراحی نما برای ویدیوهای کوتاه"],
      ["capcut-pro-editing-ai-features-guide-2026", "بازبینی زیرنویس و خروجی در CapCut"],
      ["capcut-pro-netflix-spotify-buying-guide-2026", "تفاوت ابزار تدوین و خدمات سرگرمی"],
    ],
  },
  {
    label: "تلگرام و پرداخت دیجیتال",
    products: ["telegram-premium", "telegram-stars"],
    articles: [
      ["telegram-premium-features-gift-activation-guide", "راهنمای امکانات و هدیهٔ تلگرام پرمیوم"],
      ["telegram-stars-guide-buy-uses-iran", "استارز تلگرام کجا کاربرد دارد؟"],
      ["telegram-bot-development-custom-order-guide", "راهنمای نیازسنجی ربات تلگرام"],
    ],
  },
  {
    label: "فیلم و موسیقی",
    products: ["netflix", "spotify"],
    articles: [
      ["netflix-spotify-premium-iran-buying-guide-2026", "تفاوت پلن‌های فیلم و موسیقی"],
      ["capcut-pro-netflix-spotify-buying-guide-2026", "مقایسهٔ نوع استفاده و هزینهٔ اشتراک‌ها"],
    ],
  },
  {
    label: "برنامه‌ریزی روزمره",
    products: ["vaich-life-planner"],
    articles: [
      ["vaich-lifestyle-planner-google-sheets-guide", "شروع برنامه‌ریزی روزمره با گوگل‌شیت"],
      ["how-google-sheets-planner-transforms-habits-goals", "ثبت عادت‌ها و مرور هفتگی"],
      ["defeat-procrastination-google-sheets-planner", "تبدیل یک کار عقب‌افتاده به قدم بعدی"],
      ["daily-motivational-habits-powerful-routine", "ساختن روتینی که قابل تکرار باشد"],
      ["habit-tracking-time-management-guide", "مقایسهٔ زمان پیش‌بینی‌شده و زمان واقعی"],
      ["overcome-procrastination-habit-building-discipline", "انتخاب عادت کوچک و معیار پیگیری"],
      ["daily-planning-habit-tracker-google-sheets-2026", "نمونهٔ ثبت روزانه در گوگل‌شیت"],
      ["financial-goal-planning-google-sheets-2026", "مدیریت هدف مالی با جدول بودجه"],
      ["student-freelancer-productivity-google-sheets-2026", "برنامه‌ریزی در هفته‌های پرتغییر"],
    ],
  },
  {
    label: "تمرکز و برنامهٔ تحصیلی",
    products: ["vaich-study-planner", "vaich-life-planner"],
    articles: [
      ["vaich-study-planner-konkur-university-success", "شیوهٔ شروع کار با پلنر تحصیلی"],
      ["study-planning-time-management-deep-focus-guide", "چیدن نوبت‌های مطالعهٔ متمرکز"],
      ["mock-exam-analysis-smart-goal-setting-guide", "تبدیل نتیجهٔ آزمون آزمایشی به برنامه"],
      ["konkur-final-exams-study-planning-guide", "تقسیم زمان بین کنکور و امتحان نهایی"],
      ["habit-building-science-overcome-procrastination-gamification", "ساختن عادت مطالعه با قدم‌های کوچک"],
      ["best-study-planning-methods-digital-vs-paper", "پلنر کاغذی یا دیجیتال برای مطالعه؟"],
      ["scientific-planning-digital-planner-life-study-2026", "تفاوت برنامه‌ریزی تحصیلی و روزمره"],
    ],
  },
];

const productNames: Record<string, string> = {
  "antigravity-gemini-pro": "پلن‌های فمیلی آنتی‌گرویتی و جمینای پرو",
  "cursor-pro": "اشتراک‌های یک‌ماههٔ Cursor",
  "google-one": "ظرفیت و قیمت پلن‌های گوگل وان",
  "x-premium": "گزینه‌های خرید ایکس پریمیوم",
  "chatgpt-plus": "پلن‌های ChatGPT Plus",
  gemini: "شرایط اشتراک Gemini Pro",
  "gemini-pro": "پلن ۱۸ماههٔ Gemini Pro",
  "gemini-plus": "پلن Google AI Plus",
  claude: "مدت و موجودی Claude Pro",
  "super-grok": "پلن‌های Super Grok",
  "higgsfield-ai": "اشتراک Higgsfield برای ساخت نما",
  "capcut-pro": "پلن‌های تدوین CapCut Pro",
  "canva-pro": "شرایط اشتراک Canva Pro",
  "telegram-premium": "مدت‌های اشتراک تلگرام پرمیوم",
  "telegram-stars": "بسته‌های استارز تلگرام",
  netflix: "پلن‌های تماشای Netflix",
  spotify: "گزینه‌های Spotify Premium",
  "vaich-life-planner": "پلنر روزمرهٔ وایچ در گوگل‌شیت",
  "vaich-study-planner": "پلنر مطالعه و آزمون وایچ",
};

const primaryArticleForProduct: Record<string, string> = {
  "antigravity-gemini-pro": "antigravity-coding-guide",
  "cursor-pro": "cursor-agent-coding-guide",
  "google-one": "google-one-storage-guide",
  "x-premium": "x-premium-checkmark-grok-guide",
  "chatgpt-plus": "chatgpt-plus-buying-guide-iran-2026",
  gemini: "gemini-pro-vs-gemini-plus-comparison-2026",
  "gemini-pro": "gemini-pro-vs-gemini-plus-comparison-2026",
  "gemini-plus": "gemini-pro-vs-gemini-plus-comparison-2026",
  claude: "claude-pro-coding-writing-review-2026",
  "super-grok": "super-grok-xai-review-buying-guide-2026",
  "higgsfield-ai": "higgsfield-ai-cinema-video-generation-guide",
  "capcut-pro": "capcut-pro-editing-ai-features-guide-2026",
  "canva-pro": "canva-pro-ai-magic-studio-design-guide",
  "telegram-premium": "telegram-premium-features-gift-activation-guide",
  "telegram-stars": "telegram-stars-guide-buy-uses-iran",
  netflix: "netflix-spotify-premium-iran-buying-guide-2026",
  spotify: "netflix-spotify-premium-iran-buying-guide-2026",
  "vaich-life-planner": "vaich-lifestyle-planner-google-sheets-guide",
  "vaich-study-planner": "vaich-study-planner-konkur-university-success",
};

export const curatedArticleSlugs = [...new Set(clusters.flatMap(x => x.articles.map(([slug]) => slug)))];
export const curatedProductSlugs = Object.keys(productNames);

export type InternalLinkTarget = {
  kind: "product" | "article";
  slug: string;
  anchorText: string;
  description: string;
};

const focusedArticleLinks: Readonly<Record<string, readonly string[]>> = {
  "vaich-study-planner-konkur-university-success": ["scientific-planning-digital-planner-life-study-2026"],
  "vaich-lifestyle-planner-google-sheets-guide": ["daily-planning-habit-tracker-google-sheets-2026", "financial-goal-planning-google-sheets-2026"],
  "habit-tracking-time-management-guide": ["student-freelancer-productivity-google-sheets-2026"],
  "capcut-pro-editing-ai-features-guide-2026": ["capcut-pro-netflix-spotify-buying-guide-2026"],
};

export function getRelatedArticleSlugs(slug: string, limit = 3): string[] {
  const results = [...(focusedArticleLinks[slug] ?? [])];
  for (const cluster of clusters) {
    const ids = cluster.articles.map(([id]) => id);
    const i = ids.indexOf(slug);
    if (i < 0) continue;
    // Neighbors are related and reciprocal without turning the archive into one generic list.
    results.push(...ids.slice(i + 1), ...ids.slice(0, i));
  }
  return [...new Set(results)].filter(id => id !== slug).slice(0, limit);
}

export function getRelatedInternalLinks(path: string, limit = 4, preferredProduct?: string): InternalLinkTarget[] {
  const match = /^\/(products|blog)\/([^/]+)$/.exec(path);
  if (!match?.[2]) return [];
  const slug = match[2];
  const isArticle = match[1] === "blog";
  const selected = clusters.filter(c => isArticle ? c.articles.some(([id]) => id === slug) : c.products.includes(slug));
  if (!selected.length) return [];

  if (isArticle) {
    const exact = curatedProductSlugs.find(id => primaryArticleForProduct[id] === slug);
    const order = [preferredProduct, exact, ...selected.flatMap(c => c.products)];
    const products = [...new Set(order)].filter((id): id is string => Boolean(id && productNames[id]));
    return products.slice(0, Math.min(2, limit)).map(id => ({
      kind: "product",
      slug: id,
      anchorText: productNames[id]!,
      description: "جزئیات پلن، مدت و موجودی در صفحهٔ محصول",
    }));
  }

  const direct = primaryArticleForProduct[slug];
  const ordered = selected.flatMap(c => c.articles.map(([id, name]) => ({
    kind: "article" as const,
    slug: id,
    anchorText: name,
    description: c.label,
  })));
  const primary = ordered.find(x => x.slug === direct);
  const links = new Map<string, InternalLinkTarget>();
  if (primary) links.set(primary.slug, primary);
  for (const item of ordered) if (!links.has(item.slug)) links.set(item.slug, item);
  return [...links.values()].slice(0, limit);
}
