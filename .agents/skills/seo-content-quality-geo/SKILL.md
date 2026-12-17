---
name: seo-content-quality-geo
description: "برای ارتقای عمق مقاله، خوشه‌بندی، لینک‌سازی و قابلیت استناد در موتورهای پاسخ‌گو"
---

# برای ارتقای عمق مقاله، خوشه‌بندی، لینک‌سازی و قابلیت استناد در موتورهای پاسخ‌گو

## طراحی خوشه
۱. BLOG_POSTS و مقالات تنظیمات را با کلید اسلاگ مقایسه کن. برای هر URL پرسش اصلی، مخاطب، مرحلهٔ تصمیم، ارزش متمایز و مقصد بعدی را ثبت کن. هم‌پوشانی را با بررسی پاسخ‌ها تشخیص بده. در صورت تکرار، بهبود صفحهٔ موجود را پیشنهاد کن و URLها را نگه دار.
۲. برای نمونه، مقالهٔ مقایسهٔ ابزارهای هوش مصنوعی را به راهنمای انتخاب و سپس محصول مرتبط وصل کن. در خوشهٔ برنامه‌ریزی، از مسئلهٔ پیگیری عادت به مثال عملی و پلنر مناسب برس. مقصدها را با src/data/internalLinksMap.ts و RelatedLinksModule تطبیق بده. صفحهٔ یتیم، لینک خراب و پیوند نامرتبط را گزارش کن.
۳. متن کم‌عمق را با آزمون تصمیم‌گیری شناسایی کن. آیا خواننده می‌تواند بین دو گزینه انتخاب کند، مراحل را تکرار کند و بداند چه زمانی راهکار مناسب نیست؟ یک مثال ملموس، جدول با معیار مشترک و محدودیت واقعی اضافه کن. طول متن به‌تنهایی معیار نیست.

## GEO و ارزیابی
- زیر هر تیتر پرسشی، پاسخ مستقلی با نام کامل محصول، شرط و دامنهٔ اعتبار بنویس. ادعای متغیر را کنار سند اولیه و تاریخ بررسی بیاور. تجربهٔ آزمایش‌نشده را روایت نکن.
- پاسخ اصلی در HTML خوانا باشد. سازگاری با llms.txt، llms-full.txt و دسترسی خزنده را بررسی کن. این فایل‌ها تضمین استناد نیستند.
- برای ChatGPT، Gemini و Perplexity پرسش‌های ثابت اطلاعاتی و مقایسه‌ای تعریف کن. اگر دسترسی داری، تاریخ، زبان، نام موتور، ذکر برند، URL استنادشده و صحت پاسخ را جدا ثبت کن. بدون اجرا فقط طرح سنجش بده.
- خروجی شامل شکاف محتوا، ساختار پیشنهادی، منابع، پیوندهای ورودی و خروجی و معیار سنجش باشد. کلیک جست‌وجو و ارجاع موتورهای پاسخ‌گو را جدا بسنج.

## چک‌لیست مرجع

### Step 3: Content Extractability Check

For each priority page, verify:

| Check | Pass/Fail |
|-------|-----------|
| Clear definition in first paragraph? | |
| Self-contained answer blocks (work without surrounding context)? | |
| Statistics with sources cited? | |
| Comparison tables for "[X] vs [Y]" queries? | |
| FAQ section with natural-language questions? | |
| Supported structured data matching visible content (e.g., Article, Product, Organization)? | |
| Expert attribution (author name, credentials)? | |
| Recently updated (within 6 months)? | |
| Heading structure matches query patterns? | |
| AI crawler policy matches discovery and training goals? | |

برای بررسی پشتیبانی گوگل از انواع اسکیما، راهنمای [داده‌های ساختاریافته](../seo-schema-structured-data/SKILL.md) را بخوان.

<!-- https://github.com/coreyhaines31/marketingskills/tree/913b9028f33948979784d5fe012f604d42eb9b7c/skills/ai-seo
MIT License

Copyright (c) 2025 Corey Haines

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
-->
