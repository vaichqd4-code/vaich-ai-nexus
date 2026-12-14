/**
 * Smart local catalog & FAQ responder used as a guaranteed fallback
 * when upstream Gemini API or Cloudflare Worker is unreachable/rate-limited.
 */
export function buildSmartLocalFallbackReply(userText: string, products: any[]): string {
  const q = (userText || "").toLowerCase();

  const findProduct = (keywords: string[]) =>
    products.find((p) => {
      const hay = `${p.slug || ""} ${p.name || ""}`.toLowerCase();
      return keywords.some((k) => hay.includes(k));
    });

  const formatToman = (n: number) =>
    `${new Intl.NumberFormat("fa-IR").format(Math.round(n || 0))} تومان`;

  const formatProductReply = (p: any) => {
    const inStock = p.inStock !== false;
    const status = inStock ? "🟢 موجود و آماده تحویل فوری" : "🔴 در حال حاضر ناموجود (تکمیل ظرفیت)";
    const priceText =
      Array.isArray(p.variants) && p.variants.length > 0
        ? p.variants
            .filter((v: any) => v.inStock !== false && v.price > 0)
            .slice(0, 4)
            .map((v: any) => `• ${[v.option1, v.option2].filter(Boolean).join(" / ")}: ${formatToman(v.price)}`)
            .join("\n")
        : `قیمت: ${formatToman(p.price)}`;

    const chatGptNote =
      p.slug === "chatgpt-plus"
        ? "\n\n🛡️ نکته فعال‌سازی اختصاصی: به دلیل محدودیت‌های فعلی، برای جلوگیری از خطای فعال‌سازی و کاهش خطر بن شدن (به نفع پایداری اکانت شما)، فعال‌سازی روی ایمیل ایمن و بهینه‌سازی‌شده با کد یک‌بارمصرف انجام و اکانت به‌صورت کاملاً اختصاصی به شما تحویل داده می‌شود."
        : "";

    return `📦 **${p.name}**\nوضعیت: ${status}\n${priceText || `قیمت: ${formatToman(p.price)}`}${chatGptNote}\n\n🔗 مشاهده جزئیات و ثبت سفارش آنلاین:\nhttps://vaich.ir/products/${p.slug}\n\n💬 پشتیبانی انسانی وایچ:\n• واتساپ: https://wa.me/989193872172\n• تلگرام: https://t.me/youneshayati (@youneshayati)\n• تماس مستقیم: 09193872172`;
  };

  if (q.includes("chatgpt") || q.includes("چت جی") || q.includes("جي پي") || q.includes("اوپن")) {
    const p = findProduct(["chatgpt"]);
    if (p) return formatProductReply(p);
  }
  if (q.includes("claude") || q.includes("کلود") || q.includes("کلاد")) {
    const p = findProduct(["claude"]);
    if (p) return formatProductReply(p);
  }
  if (q.includes("grok") || q.includes("گروک")) {
    const p = findProduct(["grok"]);
    if (p) return formatProductReply(p);
  }
  if (q.includes("gemini") || q.includes("جمنای") || q.includes("جمینی")) {
    const p = findProduct(["gemini"]);
    if (p) return formatProductReply(p);
  }
  if (q.includes("capcut") || q.includes("کپ کات") || q.includes("کپ‌کات")) {
    const p = findProduct(["capcut"]);
    if (p) return formatProductReply(p);
  }
  if (q.includes("netflix") || q.includes("نتفلیکس")) {
    const p = findProduct(["netflix"]);
    if (p) return formatProductReply(p);
  }
  if (q.includes("spotify") || q.includes("اسپاتیفای")) {
    const p = findProduct(["spotify"]);
    if (p) return formatProductReply(p);
  }
  if (q.includes("higgsfield") || q.includes("هیگزفیلد")) {
    const p = findProduct(["higgsfield"]);
    if (p) return formatProductReply(p);
  }
  if (q.includes("پرمیوم") || q.includes("premium")) {
    const p = findProduct(["telegram-premium"]);
    if (p) return formatProductReply(p);
  }
  if (q.includes("استارز") || q.includes("stars")) {
    const p = findProduct(["telegram-stars"]);
    if (p) return formatProductReply(p);
  }
  if (q.includes("کانوا") || q.includes("canva")) {
    const p = findProduct(["canva"]);
    if (p) return formatProductReply(p);
  }
  if (q.includes("پلنر") || q.includes("planner") || q.includes("تحصیلی")) {
    const p = findProduct(["study-planner", "life-planner", "planner"]);
    if (p) return formatProductReply(p);
  }
  if (q.includes("قیمت") || q.includes("خرید") || q.includes("سفارش") || q.includes("سلام") || q.includes("درود")) {
    const topList = products
      .filter((p) => p.inStock !== false)
      .slice(0, 6)
      .map((p) => `• ${p.name}: ${formatToman(p.price)} (https://vaich.ir/products/${p.slug})`)
      .join("\n");
    return `سلام! وقتتون بخیر 🌟 به پشتیبانی فروشگاه **وایچ (VAICH.ir)** خوش آمدید.\n\nبرخی از سرویس‌های فعال و آماده تحویل فوری:\n${topList}\n\nبرای ثبت سفارش کافیست وارد صفحه محصول شوید و روی «ادامه جهت پرداخت و فعال‌سازی» کلیک کنید.\n💬 پشتیبانی انسانی وایچ:\n• واتساپ: https://wa.me/989193872172\n• تلگرام: https://t.me/youneshayati (@youneshayati)\n• تماس مستقیم: 09193872172`;
  }

  return `سلام! برای بررسی دقیق‌تر درخواست شما و راهنمایی فوری، می‌توانید از صفحه محصولات در https://vaich.ir/products دیدن کنید یا با **پشتیبانی انسانی وایچ** در ارتباط باشید:\n• واتساپ: https://wa.me/989193872172\n• تلگرام: https://t.me/youneshayati (@youneshayati)\n• تماس مستقیم: 09193872172 🌟`;
}
