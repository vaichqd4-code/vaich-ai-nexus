import type { Product } from "@/lib/products";

// Match the audited names, not just slugs, so a complete title set in the
// catalog later is preserved. These labels never change the product data.
const namesNeedingPrefix: ReadonlyMap<string, readonly string[]> = new Map([
  ["chatgpt-plus", ["ChatGPT Plus"]],
  ["gemini", ["جمنای پرو", "جمنای پرو دوماهه"]],
  ["antigravity-gemini-pro", ["آنتی‌گرویتی + جمنای پرو"]],
  ["google-one", ["گوگل وان (Google One)"]],
  ["x-premium", ["ایکس پریمیوم (توییتر)"]],
  ["claude", ["Claude Pro"]],
  ["gemini-pro", ["جمنای پرو ۱۸ ماهه"]],
  ["cursor-pro", ["کرسر پرو (Cursor)"]],
]);

export function getProductCardTitle({ slug, name }: Pick<Product, "slug" | "name">): string {
  return namesNeedingPrefix.get(slug)?.includes(name) ? `اشتراک ${name}` : name;
}
