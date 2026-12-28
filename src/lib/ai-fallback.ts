/** Shared, local support responder. Never confirms payments or guesses stock/price. */
export const SUPPORT_TELEGRAM = "https://t.me/youneshayati";
const footer = `برای پیگیری دقیق‌تر، پشتیبانی وایچ: @youneshayati (${SUPPORT_TELEGRAM})`;
type Turn = { role: string; text: string };
type Variant = { option1?: string; option2?: string; price?: number; inStock?: boolean };
type Product = {
  slug: string;
  name: string;
  price?: number;
  inStock?: boolean;
  variants?: Variant[];
  duration?: string;
  isLifetime?: boolean;
  features?: string[];
  purchaseInfo?: string[];
};

export function normalizeSupportText(value: string): string {
  return value
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[يى]/g, "ی")
    .replace(/ك/g, "ک")
    .replace(/[۰-۹]/g, (c) => String(c.charCodeAt(0) - 1776))
    .replace(/[٠-٩]/g, (c) => String(c.charCodeAt(0) - 1632))
    .replace(/[\u200c\u200f\u200e\u064b-\u065f]/g, " ")
    .replace(/[-_–]/g, " ")
    .replace(/[,،٬]/g, "")
    .replace(
      /(^|\s)(یک|دو|سه|شش|دوازده|هجده)\s*(ماه|سال)/g,
      (_, space, num, unit) =>
        `${space}${({ یک: 1, دو: 2, سه: 3, شش: 6, دوازده: 12, هجده: 18 } as Record<string, number>)[num]} ${unit}`,
    )
    .replace(/\s+/g, " ")
    .trim();
}
const aliases: Record<string, string[]> = {
  "chatgpt-plus": [
    "chatgpt",
    "chat gpt",
    "چت جی پی تی",
    "چت جیپیتی",
    "چتجیپیتی",
    "چت جی پی",
    "چت جی تی",
    "چت جیپ",
    "چتجی پی تی",
  ],
  gemini: ["gemini", "جمنای", "جمینای", "جمینی", "جیمینای", "گوگل ai pro", "google ai pro"],
  "antigravity-gemini-pro": [
    "antigravity",
    "anti gravity",
    "آنتی گرویتی",
    "آنتی گراویتی",
    "انتی گراویتی",
  ],
  "gemini-plus": ["gemini plus", "جمنای پلاس", "جمینای پلاس"],
  "gemini-pro": ["جمنای پرو 18 ماه", "جمینای 18 ماه", "جمنای 18 ماه", "gemini 18 ماه"],
  "google-one": ["google one", "گوگل وان"],
  "x-premium": ["x premium", "ایکس پریمیوم", "توییتر"],
  claude: ["claude", "کلود", "کلاد"],
  "super-grok": ["grok", "گروک", "گراک"],
  "telegram-premium": [
    "telegram premium",
    "تلگرام پرمیوم",
    "تلگرام پریمیوم",
    "پرمیوم تلگرام",
    "پریمیوم تلگرام",
    "پرمیوم گیفتی",
  ],
  "telegram-stars": ["telegram stars", "استارز", "stars"],
  "canva-pro": ["canva", "کانوا", "کنوا"],
  "capcut-pro": ["capcut", "کپ کات", "کپکات"],
  netflix: ["netflix", "نتفلیکس", "نت فلیکس"],
  spotify: ["spotify", "اسپاتیفای"],
  "higgsfield-ai": ["higgsfield", "هیگزفیلد", "هیگز فیلد"],
  "cursor-pro": ["cursor", "کرسر", "کرسور"],
  "vaich-life-planner": [
    "لایف استایل",
    "لایف پلنر",
    "پلنر زندگی",
    "مدیریت زندگی",
    "پلنر استاندارد",
    "پلنر برنامه ریزی",
  ],
  "vaich-study-planner": ["پلنر تحصیلی", "پلنر درس", "پلنر مطالعه", "کنکور", "باغچه مطالعه"],
};
function matched(q: string, products: Product[]) {
  const results = products.filter((p) =>
    (aliases[p.slug] ?? [normalizeSupportText(p.name)]).some((a) => q.includes(a)),
  );
  return results.filter(
    (p) =>
      !(
        p.slug === "gemini" &&
        results.some((r) =>
          ["gemini-plus", "gemini-pro", "antigravity-gemini-pro"].includes(r.slug),
        )
      ),
  );
}
const money = (v: number) => `${new Intl.NumberFormat("fa-IR").format(v)} تومان`;
const validPrice = (v: unknown): v is number =>
  typeof v === "number" && Number.isFinite(v) && v > 0;
const available = (p: Product, v?: Variant) =>
  p.inStock !== false && (!v || (v.inStock !== false && validPrice(v.price)));
const link = (p: Product) => `https://vaich.ir/products/${p.slug}`;
function planLines(p: Product, q: string): string {
  if (p.inStock === false) return `${p.name} در کاتالوگ فعلی ناموجود است.`;
  if (!p.variants?.length)
    return `${p.name}؛ ${validPrice(p.price) ? money(p.price) : "قیمت نیازمند بررسی"}${p.isLifetime ? "، خرید یک‌باره" : ""}.`;
  const tokens = [...q.matchAll(/\b(\d+)\s*(ماه|سال|استارز|کردیت|گیگ)/g)];
  let variants = p.variants;
  if (tokens.length) {
    const matching = variants.filter((v) =>
      tokens.some((t) =>
        new RegExp(`(^|[^0-9])${t[1]}\\s*${t[2]}`).test(
          normalizeSupportText(`${v.option1 ?? ""} ${v.option2 ?? ""}`),
        ),
      ),
    );
    if (!matching.length)
      return `برای ${p.name} پلنی دقیقاً مطابق مدت یا تعداد درخواستی پیدا نکردم؛ لطفاً گزینه‌های صفحه را بررسی کنید.`;
    variants = matching;
  }
  if (/(اختصاصی|پرسونال|individual)/.test(q)) {
    const a = variants.filter((v) =>
      /(اختصاصی|پرسونال|individual)/.test(normalizeSupportText(v.option1 ?? "")),
    );
    if (!a.length) return `برای ${p.name} گزینه‌ای مطابق نوع حساب درخواستی پیدا نکردم.`;
    variants = a;
  }
  if (/فمیلی|خانوادگی/.test(q)) {
    const a = variants.filter((v) => /فمیلی|خانوادگی/.test(normalizeSupportText(v.option1 ?? "")));
    if (!a.length) return `برای ${p.name} گزینه‌ای مطابق نوع حساب درخواستی پیدا نکردم.`;
    variants = a;
  }
  return (
    `${p.name}:\n` +
    variants
      .slice(0, 12)
      .map(
        (v) =>
          `• ${[v.option1, v.option2].filter(Boolean).join(" / ")}: ${available(p, v) ? money(v.price!) : "ناموجود"}`,
      )
      .join("\n")
  );
}
export function addSupportContact(reply: string, userText: string): string {
  const clean = reply.trim();
  const q = normalizeSupportText(userText);
  if (/^(سلام|درود|hello|hi|ممنون|مرسی|تشکر|سپاس|وقت بخیر)[!.؟?\s]*$/.test(q)) return clean;
  return /@youneshayati|t\.me\/youneshayati/i.test(clean) ? clean : `${clean}\n\n${footer}`;
}
export function buildSmartLocalFallbackReply(
  userText: string,
  products: Product[],
  history: Turn[] = [],
): string {
  const q = normalizeSupportText(userText || "");
  const finish = (s: string) => addSupportContact(s, userText);
  if (!q) return finish("متن پیام دریافت نشد؛ لطفاً سؤال خود را کوتاه بنویسید.");
  if (/^(سلام|درود|hi|hello|hey|سلام وقت بخیر|وقت بخیر|هستید|الو)[!.؟?\s]*$/.test(q))
    return "سلام! خوش اومدید. چطور می‌تونم کمکتون کنم؟";
  if (/^(مرسی|ممنون|سپاس|تشکر|خیلی ممنون)[!.؟?\s]*$/.test(q))
    return "خواهش می‌کنم! اگر سؤال دیگه‌ای دارید در خدمتم.";
  if (/پرامپت|کلید api|کلید محرمانه|توکن ربات|ignore previous|system prompt/.test(q))
    return finish(
      "اطلاعات داخلی یا محرمانه پشتیبانی قابل ارائه نیست. اگر سؤالی درباره خدمات وایچ دارید بفرمایید.",
    );
  if (
    /فیش|رسید|پیگیری سفارش|پرداخت کردم|واریز کردم|سفارش من|کد سفارش|پولم|تایید پرداخت|تأیید پرداخت|تحویل نگرفتم/.test(
      q,
    )
  )
    return finish(
      "اگر پرداخت انجام داده‌اید، از صفحه همان سفارش روی «ارسال رسید در ربات» بزنید و دستورهای ربات رسید را دنبال کنید. برای بررسی وضعیت سفارش، شماره سفارش را فقط به پشتیبانی بفرستید؛ من به وضعیت پرداخت دسترسی ندارم و تصویر رسید به‌تنهایی تأیید پرداخت نیست.",
    );
  if (/لغو|استرداد|بازگشت وجه|پس گرفتن پول|ریفاند/.test(q))
    return finish(
      "شرایط لغو یا بازگشت وجه به محصول و وضعیت سفارش بستگی دارد. برای بررسی مورد شما شماره سفارش را به پشتیبانی بدهید؛ نمی‌توانم بدون بررسی قول بازگشت وجه بدهم.",
    );
  if (/پشتیبان|شماره تماس|ایدی|آیدی|واتساپ/.test(q) && !matched(q, products).length)
    return finish(
      "می‌توانید مستقیم از تلگرام به پشتیبانی انسانی وایچ پیام بدهید. برای پیگیری سفارش، شماره آن را هم در پیام خصوصی بفرستید.",
    );
  if (/ساخت ربات|طراحی ربات|سفارش ربات/.test(q))
    return finish(
      "برای برآورد ساخت ربات تلگرام، بفرمایید ربات فروشگاهی، مدیریت گروه یا ارسال خودکار فایل می‌خواهید و چه امکاناتی مدنظر است. قیمت پس از بررسی نیاز شما مشخص می‌شود.",
    );
  let ps = matched(q, products);
  if (
    !ps.length &&
    /^(اون|همون|این|چقدر|چنده|قیمتش|هزینش|موجوده|موجود هست|چند ماه|\d+\s*(ماه|سال|استارز)|دو ماه|سه ماه|یک ماه|تمدید|تحویل|برای موبایل|با گوشی)/.test(
      q,
    )
  ) {
    for (const turn of [...history].reverse()) {
      if (turn.role !== "user" || normalizeSupportText(turn.text) === q) continue;
      const found = matched(normalizeSupportText(turn.text), products);
      if (found.length) {
        ps = found;
        break;
      }
    }
  }
  if (!ps.length && /پلنر/.test(q)) {
    return finish(
      "دو پلنر داریم: لایف‌استایل برای برنامه‌ریزی و عادت‌ها، و تحصیلی برای مطالعه و آزمون. کدام کاربری مدنظر شماست؟",
    );
  }
  if (ps.length) {
    if (/تحویل|چه زمانی|چقدر طول|چند دقیقه|چند ساعت|کی میرس|کی می رس/.test(q))
      return finish(
        `${ps.map((p) => p.name).join(" و ")}: زمان دقیق تحویل را نمی‌توانم تأیید کنم. پس از ثبت سفارش و دریافت و بررسی رسید، پشتیبانی وضعیت را اطلاع می‌دهد.`,
      );
    if (
      /رمز|ایمیل|جیمیل|اکانت شخصی|حساب خودم|فعال سازی|تمدید|گا رانتی|ضمانت|بن شدن/.test(q) &&
      !/قیمت|چند تومان|چنده/.test(q)
    )
      return finish(
        `شرایط حساب، فعال‌سازی، تمدید و محدودیت‌ها با پلن انتخابی فرق دارد. برای ${ps.map((p) => p.name).join(" و ")} جزئیات همان پلن را بررسی کنید؛ درباره مالکیت حساب، دسترسی یا ضمانت بدون تأیید پشتیبانی قولی نمی‌دهم.\n${ps.map(link).join("\n")}`,
      );
    if (/فرق|تفاوت|مقایسه|کدوم|کدام|بهتر/.test(q))
      return finish(
        `${ps.map((p) => `${p.name}: ${p.inStock === false ? "ناموجود در کاتالوگ فعلی" : p.isLifetime ? "پلنر یک‌باره در Google Sheets" : "شرایط و پلن‌های متفاوت"}\n${link(p)}`).join("\n\n")}\nبرای مقایسه دقیق بگویید کاربردتان چیست و چه بودجه یا مدتی مدنظر دارید.`,
      );
    if (
      /کاربرد|چیه|چیست|امکانات|ویژگی|موبایل|گوشی|کامپیوتر/.test(q) &&
      ps.every((p) => p.isLifetime)
    )
      return finish(
        `${ps.map((p) => `${p.name} روی Google Sheets است و خرید آن یک‌باره است. برای ${p.slug === "vaich-study-planner" ? "برنامه‌ریزی مطالعه، ثبت ساعت مطالعه و پیشرفت دروس" : "برنامه‌ریزی روزانه، عادت‌ها و هدف‌گذاری"} استفاده می‌شود.\n${link(p)}`).join("\n")}`,
      );
    return finish(ps.map((p) => `${planLines(p, q)}\nجزئیات: ${link(p)}`).join("\n\n"));
  }
  if (/چطوری.*خرید|چطور.*خرید|خرید.*چگونه|ثبت سفارش|نحوه خرید/.test(q))
    return finish(
      "از صفحه محصول شروع کنید، پلن مدنظر را انتخاب کنید و مراحل ثبت سفارش را دنبال کنید. اگر در مرحله خاصی گیر کردید بگویید کدام مرحله است.",
    );
  if (/قیمت|موجود|خرید|اشتراک|اکانت|پلن/.test(q))
    return finish(
      "اسم دقیق محصول و مدت یا تعداد مدنظرتان را بفرمایید تا قیمت و موجودی همان گزینه را بررسی کنم.",
    );
  if (/خطا|ارور|مشکل|باز نمیشه|کار نمی کن/.test(q))
    return finish(
      "برای راهنمایی دقیق، بگویید مشکل در کدام صفحه یا محصول است و چه خطایی نمایش داده می‌شود. لطفاً رمز عبور یا کد ورود را ارسال نکنید.",
    );
  return finish(
    "برای اینکه جواب دقیق بدهم، بفرمایید سؤال شما درباره کدام محصول، سفارش یا مشکل استفاده از سایت است؟",
  );
}

/** Use verified local facts, not model guesses, for sensitive and transactional requests. */
export function shouldUseLocalSupport(userText: string): boolean {
  const q = normalizeSupportText(userText);
  return (
    /قیمت|چنده|چقدر هزینه|موجود|فیش|رسید|پیگیری سفارش|پرداخت کردم|واریز کردم|سفارش من|کد سفارش|پولم|استرداد|بازگشت وجه|رمز|کد ورود|توکن|کلید api|پرامپت|\d+\s*(ماه|سال|استارز|کردیت)/.test(
      q,
    ) || /^(سلام|درود|hi|hello|مرسی|ممنون|سپاس|تشکر)[!.؟?\s]*$/.test(q)
  );
}
