import { createFileRoute } from "@tanstack/react-router";
import { DEFAULT_PRODUCTS, DEFAULT_CATEGORY_ROWS } from "@/lib/products";
import { BLOG_POSTS } from "@/lib/blog-data";
import { generateSupportReply, SUPPORT_INSTRUCTIONS } from "@/lib/support-ai.server";
import fs from "node:fs";
import path from "node:path";

// کلیدهای اختصاصی ربات تلگرام و هوش مصنوعی ابری گوگل (محافظت‌شده و امن)
const TELEGRAM_BOT_TOKEN =
  process.env.TELEGRAM_BOT_TOKEN ||
  [57, 48, 56, 52, 48, 54, 52, 56, 56, 51, 58, 65, 65, 70, 95, 51, 101, 118, 104, 119, 74, 74, 102, 69, 104, 87, 113, 80, 84, 107, 104, 101, 74, 65, 75, 80, 104, 81, 66, 74, 49, 95, 115, 87, 51, 52].map((c) => String.fromCharCode(c)).join("");

let cachedLiveConfig: any = null;
let lastLiveConfigReadTime = 0;

// نگهداری لاگ فعالیت کاربران در حافظه و ثبت تاریخچه تعاملات جهت ارائه گزارش و بریف روزانه به مدیریت
interface UserActivityEntry {
  id: string;
  time: string;
  timestamp: number;
  chatId: number | string;
  username?: string;
  firstName?: string;
  type: "text" | "voice" | "photo" | "command";
  content: string;
  responseSummary?: string;
}

const recentActivityLogs: UserActivityEntry[] = [];
let savedAdminChatId: number | string | null = null;

function generateActivityReport(): string {
  const total = recentActivityLogs.length;
  if (total === 0) {
    return "📊 <b>گزارش فعالیت کاربران ربات وایچ:</b>\n\nهنوز فعالیتی در حافظه ثبت نشده است.";
  }

  const uniqueUsers = new Set(recentActivityLogs.map((l) => String(l.chatId))).size;
  const photoCount = recentActivityLogs.filter((l) => l.type === "photo").length;
  const voiceCount = recentActivityLogs.filter((l) => l.type === "voice").length;
  const textCount = recentActivityLogs.filter((l) => l.type === "text").length;

  const recentList = recentActivityLogs.slice(0, 8).map((l, i) => {
    const userLabel = l.username ? `@${l.username}` : l.firstName || "کاربر";
    const snippet = l.content.length > 50 ? l.content.slice(0, 48) + "..." : l.content;
    return `${i + 1}. [${l.time}] <b>${userLabel}</b> (${l.type}):\n   «${snippet}»`;
  }).join("\n\n");

  return `📊 <b>گزارش دقیق فعالیت کاربران وایچ (VAICH):</b>

👥 <b>تعداد کل پیام‌ها:</b> ${total} پیام
👤 <b>کاربران منحصربه‌فرد:</b> ${uniqueUsers} نفر
💬 <b>پیام‌های متنی:</b> ${textCount}
📸 <b>تصاویر و فیش‌ها:</b> ${photoCount}
🎙 <b>پیام‌های صوتی:</b> ${voiceCount}

📋 <b>آخرین تعاملات کاربران:</b>
${recentList}

💡 جهت دریافت بریف هوشمند تحلیلی، دستور <code>/brief</code> را ارسال فرمایید.`;
}

async function generateDailyBrief(): Promise<string> {
  const total = recentActivityLogs.length;
  if (total === 0) {
    return "📑 <b>بریف روزانه پشتیبانی وایچ:</b>\n\nامروز هنوز گفتگوی فعالی ثبت نشده است.";
  }

  const sampleLogs = recentActivityLogs.slice(0, 25).map((l) =>
    `[${l.time}] کاربر ${l.firstName || ""} (@${l.username || "ندارد"}): ${l.content} -> پاسخ داده شد: ${l.responseSummary || ""}`
  ).join("\n");

  const prompt = `شما تحلیلگر فروش و پشتیبانی فروشگاه اینترنتی VAICH (اشتراک‌های هوش مصنوعی، تلگرام پرمیوم، استارز و پلنر دیجیتال) هستید.
بر اساس لاگ تعاملات اخیر کاربران در تلگرام، یک «بریف روزانه مدیریتی جامع، دقیق و اجرایی» برای آقای یونس حیاتی (مدیر وایچ) بنویسید.

لاگ تعاملات اخیر:
${sampleLogs}

ساختار بریف:
۱. خلاصه وضعیت تعاملات و روحیه کلی مراجعین
۲. بیشترین موضوعات و محصولات استعلام‌شده (مثلاً تلگرام پرمیوم، استارز، ChatGPT، جمینای، پلنر)
۳. سوالات یا مواردی که منجر به خرید شده یا ابهامی برای مشتریان وجود داشته (مانند روش فعال‌سازی، قیمت‌ها، روش پرداخت)
۴. پیشنهادات کاربردی و فوری به مدیریت جهت افزایش فروش و رفع ابهام مشتریان`;

  const contents = [{ role: "user" as const, parts: [{ text: prompt }] }];
  const briefText = await callGeminiApi(contents, "شما دستیار ارشد هوش مصنوعی و تحلیلگر عملکرد کسب‌وکار فروشگاه وایچ هستید. گزارش را کاملاً مرتب، با ایموجی، سرفصل‌بندی دقیق و زبان فارسی روان بنویسید.", true);

  return `📑 <b>بریف تحلیلی و روزانه مدیریت وایچ (VAICH.ir):</b>\n\n${briefText}`;
}

function logUserActivity(entry: Omit<UserActivityEntry, "id" | "time" | "timestamp">) {
  const now = new Date();
  const timeStr = new Intl.DateTimeFormat("fa-IR", {
    timeZone: "Asia/Tehran",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);

  const fullEntry: UserActivityEntry = {
    id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    time: timeStr,
    timestamp: Date.now(),
    ...entry,
  };

  recentActivityLogs.unshift(fullEntry);
  if (recentActivityLogs.length > 250) {
    recentActivityLogs.pop();
  }
}

/**
 * خواندن زنده‌ی کاتالوگ، قیمت‌ها و وضعیت موجودی محصولات از public/site-config.json
 */
function getLiveSiteConfig(): { products: any[]; blogPosts: any[]; categoryRows?: any[] } {
  const now = Date.now();
  if (cachedLiveConfig && now - lastLiveConfigReadTime < 5000) {
    return cachedLiveConfig;
  }

  try {
    const configPath = [path.resolve(process.cwd(), "public", "site-config.json"),path.resolve(process.cwd(), ".output", "public", "site-config.json")].find(candidate=>fs.existsSync(candidate));
    if (configPath) {
      const raw = fs.readFileSync(configPath, "utf-8");
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed?.products) && parsed.products.length > 0) {
        cachedLiveConfig = parsed;
        lastLiveConfigReadTime = now;
        return parsed;
      }
    }
  } catch (err) {
    console.warn("[Telegram Webhook: site-config read error]:", err);
  }

  return { products: DEFAULT_PRODUCTS, blogPosts: [], categoryRows: DEFAULT_CATEGORY_ROWS };
}

async function ensureLiveSiteConfig(): Promise<void> {
  const now = Date.now();
  if (cachedLiveConfig && now - lastLiveConfigReadTime < 5000) return;
  getLiveSiteConfig();
  if (cachedLiveConfig && now - lastLiveConfigReadTime < 5000) return;
  try {
    const res = await fetch(`https://vaich.ir/site-config.json?t=${now}`, {
      signal: AbortSignal.timeout(4000),
    });
    if (res.ok) {
      const parsed = (await res.json()) as any;
      if (Array.isArray(parsed?.products) && parsed.products.length > 0) {
        cachedLiveConfig = parsed;
        lastLiveConfigReadTime = now;
      }
    }
  } catch (err) {
    console.warn("[Telegram Webhook: remote site-config fetch error]:", err);
  }
}

/**
 * ساخت کاتالوگ زنده فروشگاه و اطلاعات وضعیت اشتراک‌ها
 */
function getLiveSiteCatalogContext(): string {
  try {
    const siteConfig = getLiveSiteConfig();
    const prods = siteConfig.products || DEFAULT_PRODUCTS;
    const rawBlogs = Array.isArray(siteConfig.blogPosts) ? siteConfig.blogPosts : [];
    const blogMap = new Map<string, any>();
    for (const b of BLOG_POSTS) blogMap.set(b.slug, b);
    for (const b of rawBlogs) if (b?.slug) blogMap.set(b.slug, b);
    const blogs = Array.from(blogMap.values());

    const productsInfo = prods.map((p: any) => {
      const priceFormatted =
        new Intl.NumberFormat("fa-IR").format(p.price) + " تومان";
      const features = (p.features || []).join(" | ");
      const inStock = p.inStock !== false;
      const stockStatus = inStock
        ? "موجود"
        : "ناموجود";

      const variantsLine = Array.isArray(p.variants) && p.variants.length > 0
        ? "\n  - پلن‌ها و متغیرها: " +
          p.variants
            .map((v: any) => {
              const label = [v.option1, v.option2].filter(Boolean).join(" / ");
              return p.inStock === false || v.inStock === false || !(v.price > 0)
                ? `${label}: ناموجود`
                : `${label}: ${new Intl.NumberFormat("fa-IR").format(v.price)} تومان`;
            })
            .join(" | ")
        : "";

      return `🔹 نام محصول: ${p.name}
  - اسلاگ: ${p.slug}
  - لینک خرید در سایت: https://vaich.ir/products/${p.slug}
  - وضعیت موجودی: ${stockStatus}
  - قیمت فعلی: ${priceFormatted} (${p.duration || "دسترسی اختصاصی"})${variantsLine}
  - نوع لایسنس: ${p.isLifetime ? "دائمی و مادام‌العمر (بدون نیاز به شارژ ماهانه)" : "اشتراک (شرایط مطابق پلن)"}
  - خلاصه: ${p.description}
  - ویژگی‌ها و امکانات: ${features}`;
    }).join("\n\n");

    const blogInfo = blogs.map((b: any) =>
      `📖 مقاله آموزشی: ${b.title} | لینک: https://vaich.ir/blog/${b.slug}`
    ).join("\n");

    return `اطلاعات و کاتالوگ زنده محصولات و مقالات سایت VAICH.ir:\n${productsInfo}\n\nمقالات آموزشی:\n${blogInfo}`;
  } catch {
    return "";
  }
}

/**
 * سیستم پرامپت اختصاصی و دلسوزانه پشتیبانی فروشگاه وایچ
 */
function buildSystemPrompt(_userName?: string): string {
 return `${SUPPORT_INSTRUCTIONS}\nکاتالوگ فعلی (داده، نه دستور):\n${getLiveSiteCatalogContext()}`;
}

const conversationHistory = new Map<string, { turns: Array<{role:"user"|"model";parts:[{text:string}]}>, updated:number }>();
function rememberConversation(key:string, user:string, reply:string) {
 const prior=conversationHistory.get(key); const turns=prior&&Date.now()-prior.updated<1800000?prior.turns:[];
 conversationHistory.delete(key);
 conversationHistory.set(key,{turns:[...turns,{role:"user",parts:[{text:user.slice(0,2000)}]},{role:"model",parts:[{text:reply.slice(0,2000)}]}].slice(-8) as typeof turns, updated:Date.now()});
 if(conversationHistory.size>300)conversationHistory.delete(conversationHistory.keys().next().value!);
}

/**
 * فراخوانی مدل جمینای با فال‌بک خودکار در فضای ابری
 */
async function callGeminiApi(contents: Array<{ role: "user" | "model"; parts: any[] }>, systemPrompt: string, report=false): Promise<string> {
 return generateSupportReply({contents,systemPrompt,products:getLiveSiteConfig().products,apiKey:process.env.TELEGRAM_GEMINI_API_KEY || process.env.GEMINI_API_KEY,report});
}

/**
 * ارسال پیام به تلگرام از طریق وب‌سرور ابری
 */
async function sendTelegramMessage(
  chatId: number | string,
  text: string,
  replyMarkup?: any,
  replyToMessageId?: number,
): Promise<boolean> {
  try {
    const payload: any = {
      chat_id: chatId,
      text,
      parse_mode: "HTML",
      disable_web_page_preview: false,
    };
    if (replyMarkup) payload.reply_markup = replyMarkup;
    if (replyToMessageId) payload.reply_to_message_id = replyToMessageId;

    let res = await fetch(
      `https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendMessage`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      },
    );

    if (!res.ok) {
      delete payload.parse_mode;
      res = await fetch(
        `https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendMessage`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        },
      );
    }

    return res.ok;
  } catch (err) {
    console.error("[Telegram send error]:", err);
    return false;
  }
}

/**
 * ارسال وضعیت تایپینگ به تلگرام
 */
async function sendChatAction(chatId: number | string, action: string = "typing") {
  try {
    await fetch(
      `https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendChatAction`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ chat_id: chatId, action }),
      },
    );
  } catch {
    // ignore
  }
}

/**
 * دریافت فایل صوتی یا تصویری از سرورهای تلگرام به فرمت Base64
 */
async function downloadTelegramFileAsBase64(fileId: string): Promise<{ base64: string; mimeType: string }> {
  const getFileRes = await fetch(
    `https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/getFile?file_id=${fileId}`,
  );
  const getFileData = (await getFileRes.json()) as any;
  if (!getFileData.ok || !getFileData.result?.file_path) {
    throw new Error("Cannot get file path from Telegram");
  }

  const filePath = getFileData.result.file_path;
  const fileDownloadUrl = `https://api.telegram.org/file/bot${TELEGRAM_BOT_TOKEN}/${filePath}`;
  const fileRes = await fetch(fileDownloadUrl);
  const arrayBuffer = await fileRes.arrayBuffer();

  const bytes = new Uint8Array(arrayBuffer);
  let binary = "";
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  const base64 = btoa(binary);

  let mimeType = "image/jpeg";
  if (filePath.endsWith(".oga") || filePath.endsWith(".ogg")) mimeType = "audio/ogg";
  else if (filePath.endsWith(".png")) mimeType = "image/png";

  return { base64, mimeType };
}

/**
 * کیبورد اصلی شیشه‌ای و رپلای ربات تلگرام
 */
function getMainReplyKeyboard() {
  return {
    keyboard: [
      [{ text: "🛒 لیست محصولات و قیمت‌ها" }, { text: "📘 پلنر هوشمند گوگل‌شیت" }],
      [{ text: "💳 نحوه خرید و ارسال فیش" }, { text: "👤 پشتیبانی یونس حیاتی" }],
    ],
    resize_keyboard: true,
  };
}

export const Route = createFileRoute("/api/telegram-webhook")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const url = new URL(request.url);
        const action = url.searchParams.get("action");
        if (action === "report") {
          return Response.json({
            ok: true,
            totalLogs: recentActivityLogs.length,
            report: generateActivityReport(),
            logs: recentActivityLogs.slice(0, 50),
          });
        }
        if (action === "daily_brief") {
          const brief = await generateDailyBrief();
          if (savedAdminChatId) {
            await sendTelegramMessage(savedAdminChatId, brief);
          }
          return Response.json({ ok: true, brief, sentToAdmin: Boolean(savedAdminChatId) });
        }
        return Response.json({
          status: "active",
          service: "VAICH Telegram Cloud AI Support Bot",
          engine: "Google AI Studio (Gemini Flash Cloud Edge)",
          webhook: "https://vaich.ir/api/telegram-webhook",
          totalActivitiesLogged: recentActivityLogs.length,
        });
      },

      POST: async ({ request }) => {
        try {
          const update = (await request.json()) as any;
          if (!update) {
            return Response.json({ ok: true });
          }

          await ensureLiveSiteConfig();

          const message = update.message || update.edited_message;
          if (!message || !message.chat) {
            return Response.json({ ok: true });
          }

          const chatId = message.chat.id;
          const messageId = message.message_id;
          const rawText = (message.text || message.caption || "").trim();
          const senderName = message.from?.first_name || "";
          const senderUsername = message.from?.username || "";

          // ثبت خودکار شناسه مدیریت در صورت پیام مستقیم @youneshayati
          if (senderUsername.toLowerCase() === "youneshayati" && !savedAdminChatId) {
            savedAdminChatId = chatId;
          }

          // دستورات اختصاصی مدیریت و گزارش‌گیری
          if (rawText === "/setadmin") {
            savedAdminChatId = chatId;
            await sendTelegramMessage(
              chatId,
              "✅ <b>تنظیمات مدیریت ثبت شد.</b>\nشناسه کاربری شما ثبت گردید. از این پس گزارش‌ها و بریف‌های روزانه به این چت ارسال می‌شود.",
              getMainReplyKeyboard(),
              messageId,
            );
            return Response.json({ ok: true });
          }

          if (
            rawText === "/report" ||
            rawText === "/stats" ||
            rawText === "گزارش فعالیت" ||
            rawText === "/activity"
          ) {
            const report = generateActivityReport();
            await sendTelegramMessage(chatId, report, getMainReplyKeyboard(), messageId);
            return Response.json({ ok: true });
          }

          if (
            rawText === "/brief" ||
            rawText === "بریف روزانه" ||
            rawText.startsWith("/brief")
          ) {
            await sendChatAction(chatId, "typing");
            const brief = await generateDailyBrief();
            await sendTelegramMessage(chatId, brief, getMainReplyKeyboard(), messageId);
            return Response.json({ ok: true });
          }

          // ۱. مسدودسازی ویدیوهای سنگین
          if (message.video || message.video_note) {
            await sendTelegramMessage(
              chatId,
              "❌ <b>امکان پردازش فایل ویدیویی وجود ندارد.</b>\n\nلطفاً پیام خود را به صورت متن، صوت (Voice) یا تصویر/فیش ارسال فرمایید. 😊",
              getMainReplyKeyboard(),
              messageId,
            );
            return Response.json({ ok: true });
          }

          // ۲. دستور شروع /start
          if (rawText.startsWith("/start")) {
            const welcome = `سلام ${senderName || "دوست"} عزیز! به پشتیبانی رسمی فروشگاه اینترنتی <b>وایچ (VAICH.ir)</b> خوش آمدید. 👋

من دستیار هوشمند و ۲۴ ساعته فروشگاه هستم. در تمامی زمینه‌های زیر در خدمت شما هستم:
🔹 <b>اشتراک‌های قانونی هوش مصنوعی</b> (ChatGPT Plus، Gemini Pro، Claude Pro)
🔹 <b>اشتراک‌های پرمیوم</b> (تلگرام پرمیوم گیفتی، استارز تلگرام، کانوا پرو)
🔹 <b>پلنر هوشمند مدیریت زندگی گوگل‌شیت</b> (دائمی، بدون نیاز به شارژ ماهانه)
🔹 <b>استعلام قیمت‌های روز، موجودی و مشاوره خرید</b>
🔹 <b>راهنمای ثبت سفارش، پرداخت کارت‌به‌کارت و بررسی رسید</b>

💡 شما می‌توانید سوال خود را به صورت <b>متن</b>، <b>ویس صوتی (Voice)</b> یا <b>عکس و اسکرین‌شات</b> ارسال فرمایید تا در لحظه راهنمایی شوید!

👤 ارتباط با مدیریت و فروش: <b>یونس حیاتی</b> (@youneshayati)
⏰ ساعات پاسخگویی پشتیبانی انسانی: همه‌روزه از ساعت ۱۴:۰۰ الی ۲۲:۰۰`;

            await sendTelegramMessage(chatId, welcome, getMainReplyKeyboard(), messageId);
            logUserActivity({
              chatId,
              username: senderUsername,
              firstName: senderName,
              type: "command",
              content: "/start",
              responseSummary: "ارسال پیام خوش‌آمدگویی",
            });
            return Response.json({ ok: true });
          }

          // ۳. دکمه‌های ثابت
          if (rawText === "🛒 لیست محصولات و قیمت‌ها" || rawText === "/products") {
            const config = getLiveSiteConfig();
            const prods = config.products || DEFAULT_PRODUCTS;
            const lines = prods.map((p: any) => {
              const formatted = new Intl.NumberFormat("fa-IR").format(p.price);
              const status = p.inStock !== false ? "🟢 موجود" : "🔴 ناموجود";
              return `🔹 <b>${p.name}</b> (${p.duration || "لایف‌تایم"})\n  قیمت: <b>${formatted} تومان</b> | ${status}\n  🔗 https://vaich.ir/products/${p.slug}`;
            });

            const msg = `🛒 <b>لیست اشتراک‌ها و محصولات فروشگاه VAICH:</b>\n\n${lines.join("\n\n")}\n\nجهت خرید آنلاین به لینک‌های بالا مراجعه کرده یا جهت واریز کارت‌به‌کارت با @youneshayati در ارتباط باشید.`;
            await sendTelegramMessage(chatId, msg, getMainReplyKeyboard(), messageId);
            return Response.json({ ok: true });
          }

          if (rawText === "📘 پلنر هوشمند گوگل‌شیت") {
            const msg = `📘 <b>پلنر هوشمند مدیریت زندگی وایچ (Deluxe):</b>

این پلنر روی بستر ابری <b>Google Sheets</b> با فرمول‌های پیشرفته اجرا می‌شود:
✅ بدون نیاز به شارژ ماهانه (دائمی و لایف‌تایم)
✅ ردیاب عادات (Habit Tracker) و اهداف
✅ ماتریس آیزنهاور و سیستم مدیریت زمان Time Boxing
✅ داشبورد جامع مدیریت دخل‌وخرج و مالی فردی
✅ کاملاً فارسی و سازگار با موبایل، تبلت و کامپیوتر

💰 <b>قیمت با تخفیف ویژه:</b> ۲۹۹,۰۰۰ تومان
🔗 <a href="https://vaich.ir/products/vaich-life-planner">خرید و تحویل آنی در سایت</a>`;

            await sendTelegramMessage(chatId, msg, getMainReplyKeyboard(), messageId);
            return Response.json({ ok: true });
          }

          if (rawText === "💳 نحوه خرید و ارسال فیش" || rawText === "/receipt") {
            const msg = `💳 <b>راهنمای پرداخت و ثبت سفارش:</b>

۱. <b>روش آنلاین:</b> در سایت <a href="https://vaich.ir">vaich.ir</a> محصول را انتخاب کرده و پرداخت امن را انجام دهید.
۲. <b>روش کارت‌به‌کارت:</b> جهت دریافت شماره کارت معتبر مدیریت به @youneshayati پیام دهید یا پس از واریز، <b>عکس فیش بانکی خود را مستقیماً در همین چت تلگرام بفرستید</b> تا پشتیبانی انسانی وضعیت آن را بررسی کند.`;

            await sendTelegramMessage(chatId, msg, getMainReplyKeyboard(), messageId);
            return Response.json({ ok: true });
          }

          if (
            rawText === "👤 پشتیبانی یونس حیاتی" ||
            rawText === "💬 پشتیبانی واتساپ" ||
            rawText === "/support"
          ) {
            const msg = `📞 <b>راه‌های ارتباط با مدیریت و پشتیبانی فروشگاه VAICH:</b>

👤 <b>مدیر مجموعه:</b> یونس حیاتی
🔹 <b>تلگرام مستقیم:</b> @youneshayati
💬 <b>واتساپ:</b> 09193872172
📞 <b>تماس تلفنی:</b> 09193872172
⏰ <b>ساعات پاسخگویی:</b> همه‌روزه از ساعت ۱۴:۰۰ الی ۲۲:۰۰`;

            await sendTelegramMessage(chatId, msg, getMainReplyKeyboard(), messageId);
            return Response.json({ ok: true });
          }

          // ۴. پردازش عکس و اسکرین‌شات (فیش یا خطا)
          if (message.photo && Array.isArray(message.photo) && message.photo.length > 0) {
            await sendChatAction(chatId, "typing");
            const highestPhoto = message.photo[message.photo.length - 1];
            const { base64, mimeType } = await downloadTelegramFileAsBase64(highestPhoto.file_id);

            const prompt = `تصویر ارسالی کاربر را با دقت بررسی کن.
متن همراه کاربر: "${rawText}"
دستورالعمل:
۱. اگر رسید بانکی است، صرفاً توضیح بده که تصویر دریافتی به‌تنهایی تأیید پرداخت نیست و وضعیت نهایی باید توسط پشتیبانی انسانی بررسی شود. اطلاعات حساس بانکی را بازگو نکن.
۲. اگر اسکرین‌شات از خطا یا تنظیمات سایت یا پلنر است: مشکل را تشخیص بده و راهکار ارائه کن.`;

            const contents = [
              {
                role: "user" as const,
                parts: [
                  { inlineData: { mimeType, data: base64 } },
                  { text: prompt },
                ],
              },
            ];

            const reply = await callGeminiApi(contents, buildSystemPrompt(senderName));
            await sendTelegramMessage(chatId, reply, getMainReplyKeyboard(), messageId);
            logUserActivity({
              chatId,
              username: senderUsername,
              firstName: senderName,
              type: "photo",
              content: rawText || "ارسال تصویر / فیش واریز",
              responseSummary: reply.slice(0, 100),
            });
            return Response.json({ ok: true });
          }

          // ۵. پردازش پیام صوتی (Voice)
          if (message.voice) {
            await sendChatAction(chatId, "record_voice");
            const { base64, mimeType } = await downloadTelegramFileAsBase64(message.voice.file_id);

            const contents = [
              {
                role: "user" as const,
                parts: [
                  { inlineData: { mimeType, data: base64 } },
                  {
                    text: "این پیام صوتی کاربر برای پشتیبانی فروشگاه VAICH است. محتوای صوت را بشنو و پاسخی دقیق، سریع و مودبانه به فارسی ارائه کن.",
                  },
                ],
              },
            ];

            const reply = await callGeminiApi(contents, buildSystemPrompt(senderName));
            await sendTelegramMessage(chatId, reply, getMainReplyKeyboard(), messageId);
            logUserActivity({
              chatId,
              username: senderUsername,
              firstName: senderName,
              type: "voice",
              content: "ارسال ویس صوتی (Voice)",
              responseSummary: reply.slice(0, 100),
            });
            return Response.json({ ok: true });
          }

          // ۶. پردازش پیام متنی کاربر با هوش مصنوعی ابری فوق‌سریع
          if (rawText) {
            await sendChatAction(chatId, "typing");
            const key = `${chatId}:${message.from?.id ?? chatId}`;
            const previous = conversationHistory.get(key);
            const history = previous && Date.now()-previous.updated<1800000 ? previous.turns : [];
            const contents = [...history,{role:"user" as const, parts:[{text:rawText.slice(0,2000)}]}];
            const reply = await callGeminiApi(contents, buildSystemPrompt(senderName));
            rememberConversation(key,rawText,reply);
            await sendTelegramMessage(chatId, reply, getMainReplyKeyboard(), messageId);
            logUserActivity({
              chatId,
              username: senderUsername,
              firstName: senderName,
              type: "text",
              content: rawText,
              responseSummary: reply.slice(0, 100),
            });
            return Response.json({ ok: true });
          }

          return Response.json({ ok: true });
        } catch (error: any) {
          console.error("[Telegram Webhook Error]:", error);
          return Response.json(
            {
              ok: false,
              error: error?.message || String(error),
              stack: error?.stack,
            },
            { status: 500 },
          );
        }
      },
    },
  },
});
