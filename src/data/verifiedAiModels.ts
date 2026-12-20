/** Public product notes checked against the providers on 2026-12-20.
 * Rollout or inclusion in a plan is not a guarantee for a particular account. */
const googleImage = {
  label: "معرفی رسمی Nano Banana 3",
  href: "https://blog.google/innovation-and-ai/models-and-research/gemini-models/nano-banana-3/",
};
const googleHelium = {
  label: "معرفی رسمی Gemini Helium",
  href: "https://blog.google/innovation-and-ai/models-and-research/gemini-models/introducing-gemini-helium/",
};
const googleMusic = {
  label: "جدول رسمی Google AI و مدل‌های Lyria",
  href: "https://one.google.com/about/google-ai-plans/?hl=en#compare-plans",
};
const family = {
  label: "راهنمای رسمی مزایا و سهمیهٔ خانوادگی",
  href: "https://support.google.com/googleone/answer/16105039",
};
const googleFeatures = [
  "Gemini Helium برای پاسخ سریع و کارهای چندرسانه‌ای سبک است؛ انتخاب مدل و محدودیت‌ها به محیط و حساب بستگی دارد.",
  "Nano Banana 3 برای ساخت و ویرایش تصویر است، نه موسیقی. سهمیه را در ابزار تصویرِ حساب بررسی کنید.",
  "در جدول گوگل، Lyria 3.5 برای ساخت موسیقی در Plus و Pro و Lyria 4 برای Ultra فهرست شده است. Lyria 4 جزو وعده‌های این پلن نیست.",
  "در عضویت فمیلی فقط مزایای واجد شرایط قابل‌اشتراک‌اند. سهمیهٔ Antigravity و Flow مشترک است و دسترسی مستقل تضمین نمی‌شود.",
];
const notes = new Map([
  ["chatgpt-plus", {
    highlights: [
      "GPT-6.3 Astra به‌تدریج در ChatGPT و Codex برای کاربران واجد شرایط Plus عرضه می‌شود. در مدل‌گزین حساب بررسی کنید.",
      "اگر Chat و Work را جدا می‌بینید، برای Astra بخش Work را بررسی کنید. دسترسی مدل و سقف مصرف برای همهٔ حساب‌ها یکسان نیست.",
      "Dots (دستیارهای شخصی) هم به‌تدریج برای کاربران واجد شرایط Plus عرضه می‌شود؛ فعال‌بودن آن روی یک حساب مشخص تضمین نیست.",
      "اشتراک ChatGPT Plus اعتبار API نیست. سقف مصرف Codex و هزینهٔ API را جداگانه بررسی کنید.",
    ],
    sources: [
      { label: "معرفی رسمی GPT-6.3 Astra", href: "https://openai.com/index/introducing-gpt-6-3-astra/" },
      { label: "راهنمای رسمی مدل‌گزین ChatGPT", href: "https://help.openai.com/en/articles/20001354-choosing-a-model-in-chatgpt" },
      { label: "عرضهٔ رسمی Dots برای کاربران واجد شرایط", href: "https://openai.com/index/bringing-dots-to-more-people-in-chatgpt/" },
    ],
  }],
  ["gemini", { highlights: googleFeatures, sources: [googleHelium, googleImage, googleMusic, family] }],
  ["gemini-pro", { highlights: googleFeatures, sources: [googleHelium, googleImage, googleMusic, family] }],
  ["gemini-plus", { highlights: googleFeatures.slice(0, 3), sources: [googleHelium, googleImage, googleMusic] }],
  ["antigravity-gemini-pro", {
    highlights: [
      "Google Antigravity محیط توسعهٔ عامل‌محور است، نه نام یک مدل. Gemini Helium برای کار سریع در آن عرضه شده است.",
      "جدول مدل‌های Antigravity دسترسی به مدل‌ها و ظرفیت هر پلن را جدا می‌کند؛ بالاترین سهمیه یا همهٔ انتخاب‌های مدل تضمین نیست.",
      "Nano Banana 3 ساخت و ویرایش تصویر است؛ Lyria 3.5 ابزار موسیقی در سرویس‌های واجد شرایط گوگل است، نه مدل کدنویسی Antigravity.",
      "Lyria 4 در Gemini برای Ultra فهرست شده؛ این پلن فمیلی Pro وعدهٔ Lyria 4 یا سهمیهٔ مستقل نمی‌دهد.",
    ],
    sources: [
      { label: "فهرست رسمی مدل‌های Antigravity", href: "https://antigravity.google/docs/models/" },
      googleHelium, googleImage, googleMusic, family,
    ],
  }],
]);

export function getVerifiedAiModelNotes(slug: string) {
  return notes.get(slug);
}
