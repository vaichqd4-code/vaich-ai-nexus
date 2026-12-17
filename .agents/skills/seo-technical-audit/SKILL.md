---
name: seo-technical-audit
description: "برای ممیزی فنی خزش، ایندکس، ریدایرکت و سرعت صفحات وایچ"
---

# برای ممیزی فنی خزش، ایندکس، ریدایرکت و سرعت صفحات وایچ

## روند ممیزی فقط‌خواندنی
۱. از خانه، دو فهرست، یک محصول، یک مقاله و مسیر ناموجود نمونه بگیر. محیط، زمان، کد HTTP، زنجیرهٔ Location، مقصد و canonical هر نمونه را ثبت کن. پاسخ اولیهٔ SSR و DOM بعد از بارگذاری را جدا ببین. نبود دسترسی زنده را اعلام کن.
۲. گروه منطبق هر خزنده در public/robots.txt و استثنای مسیر ایمالز را بررسی کن. قواعد گروه عمومی را با گروه اختصاصی جمع نکن. robots مانع قطعی ایندکس نیست. meta robots و X-Robots-Tag را هم ببین. صفحهٔ مسدود ممکن است noindex را به خزنده نشان ندهد.
۳. XML خروجی src/routes/sitemap[.]xml.ts را پارس کن. locهای یکتا، مطلق، ۲۰۰، قابل ایندکس و canonical را با اجتماع اسلاگ مقالات و فهرست فعال محصولات تطبیق بده. تفاوت دو مجموعه و lastmod بی‌ارتباط با تغییر واقعی را گزارش کن.
۴. canonical باید یکتا و در صفحهٔ اصلی هر محتوا به خودش باشد. پارامتر تبلیغاتی، اسلش انتهایی، مقصد غیرهمسان، حلقه، پرش چندمرحله‌ای و ۴۰۴ نرم را بررسی کن. قواعد public/_redirects را با رفتار واقعی Node مقایسه کن. بدون مجوز URL یا ریدایرکت را تغییر نده.

## سنجش و اولویت
در دادهٔ میدانی ۲۸ روزه، صدک ۷۵ موبایل و دسکتاپ را جدا بررسی کن. محدودهٔ خوب LCP حداکثر ۲٫۵ ثانیه، INP حداکثر ۲۰۰ میلی‌ثانیه و CLS حداکثر ۰٫۱ است. در نبود داده، میانهٔ سه اجرای Lighthouse را آزمایشگاهی بنام. TBT جایگزین اندازه‌گیری میدانی INP نیست. تصویر اصلی، ابعاد تصاویر، فونت و کار طولانی رشتهٔ اصلی را مستند کن.
برای هر ایراد URL، شاهد، گسترهٔ اثر، اولویت، پیشنهاد و روش آزمون مجدد بده. خطای سراسری ایندکس مقدم است.

## چک‌لیست مرجع

### Priority Order
1. **Crawlability & Indexation** (can Google find and index it?)
2. **Technical Foundations** (is the site fast and functional?)
3. **On-Page Optimization** (is content optimized?)
4. **Content Quality** (does it deserve to rank?)
5. **Authority & Links** (does it have credibility?)

<!-- https://github.com/coreyhaines31/marketingskills/tree/913b9028f33948979784d5fe012f604d42eb9b7c/skills/seo-audit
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
