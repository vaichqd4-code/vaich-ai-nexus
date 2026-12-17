import { SITE_ORIGIN } from "./seo-pages";

export const ORGANIZATION_ID = `${SITE_ORIGIN}/#organization`;
export const WEBSITE_ID = `${SITE_ORIGIN}/#website`;

export function absoluteSeoImage(path: string | undefined): string | undefined {
  if (!path?.trim()) return undefined;
  try {
    const url = new URL(path, SITE_ORIGIN);
    return url.protocol === "https:" || url.protocol === "http:" ? url.href : undefined;
  } catch {
    return undefined;
  }
}

export function seoText(input: string, limit: number): string {
  const text = input.normalize("NFC").replaceAll("ي", "ی").replaceAll("ك", "ک")
    .replace(/(^|\s)(ن?می)\s+(?=\p{Script=Arabic})/gu, "$1$2‌").replace(/\s+/g, " ").trim();
  if (text.length <= limit) return text;
  const prefix = text.slice(0, limit - 1);
  const boundary = prefix.lastIndexOf(" ");
  return `${boundary > limit * 0.75 ? prefix.slice(0, boundary) : prefix}…`;
}
