import type { Product } from "@/lib/products";

export const PRODUCT_CATEGORIES = [
  { id: "planner", label: "پلنرهای دیجیتال", summary: "پلنرهای تحصیلی و برنامه‌ریزی روزانه برای مدیریت درس، عادت‌ها و هدف‌ها در گوگل‌شیت." },
  { id: "premium-apps", label: "اشتراک‌های پرمیوم و کاربردی", summary: "پلن‌های تلگرام پرمیوم، استارز، کانوا و سرویس‌های طراحی و سرگرمی را از نظر مدت و قیمت مقایسه کنید." },
  { id: "chatgpt", label: "ChatGPT Plus", summary: "پلن‌های ChatGPT Plus، قیمت و شرایط فعال‌سازی را پیش از انتخاب بررسی کنید." },
  { id: "gemini", label: "اشتراک‌های Gemini", summary: "نسخه‌های Gemini Plus و Gemini Pro را بر اساس نوع اشتراک، مدت و موجودی مقایسه کنید." },
  { id: "claude", label: "Claude Pro", summary: "شرایط و موجودی پلن‌های Claude Pro را پیش از خرید بررسی کنید." },
] as const;

export function matchesProductCategory(product: Product, category: string) {
  const text = [product.name, product.slug, product.categoryId].join(" ").toLowerCase();
  if (category === "planner") {
    return text.includes("planner") || text.includes("پلنر") || product.categoryId === "row-mvampt3r";
  }
  if (category === "premium-apps") {
    return product.categoryId === "premium-apps" ||
      ["telegram", "canva", "تلگرام", "کانوا"].some((part) => text.includes(part));
  }
  return text.includes(category);
}
