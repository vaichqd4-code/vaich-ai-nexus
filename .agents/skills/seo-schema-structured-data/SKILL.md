---
name: seo-schema-structured-data
description: "برای طراحی و اعتبارسنجی JSON-LD محصول، فروشگاه، مقاله و FAQ وایچ"
---

# برای طراحی و اعتبارسنجی JSON-LD محصول، فروشگاه، مقاله و FAQ وایچ

## نقشهٔ موجودیت‌ها
- در __root.tsx ابتدا WebSite و OnlineStore را پیدا کن. OnlineStore زیرنوع Organization است. همان هویت و @id معتبر را برای فروشنده و ناشر ارجاع بده. نام، لوگو و نشانی مطلق را از منبع رسمی بگیر. سازمان موازی نساز.
- در products.$slug.tsx نام، تصویر، description و برند واقعی Product را با محتوای قابل مشاهده تطبیق بده. شناسهٔ تجاری حدسی نساز. offers را با پلن قابل خرید، url، availability واقعی و priceCurrency برابر IRR پر کن.
- مثال آموزشی برای ۱۲۰٬۰۰۰ تومان در فیلد offers محصول، بدون ادعای موجودی یا قیمت واقعی سایت

```json
{"@type":"Offer","price":"1200000","priceCurrency":"IRR"}
```
- برای چند پیشنهاد معتبر از یک محصول، lowPrice و highPrice و offerCount در AggregateOffer باید از همان مجموعه محاسبه شوند. برای تنوع محصول، تناسب ProductGroup و Offer هر گونه را بررسی کن. قیمت ریالی را دوباره تبدیل نکن.
- در BreadcrumbList مسیر قابل مشاهده را با itemListElement از نوع ListItem، position از ۱، name و item مطلق بساز. مقصد نهایی با canonical همخوان باشد.
- در blog.$slug.tsx برای Article از headline، image، author واقعی، publisher، mainEntityOfPage و تاریخ‌های مستند ISO 8601 استفاده کن. تاریخ بیلد تاریخ ویرایش نیست.
- فقط FAQ قابل مشاهده را با mainEntity شامل Question و acceptedAnswer از نوع Answer و text همسان نشانه‌گذاری کن. برای فروشگاه وعدهٔ نمایش ویژهٔ FAQ نده. در نبود نظر واقعی و قابل مشاهده Review و AggregateRating را حذف یا پیشنهاد حذف بده.

## پذیرش
هر بلوک application/ld+json را از HTML اولیه و DOM پارس کن. @context ریشه باید https://schema.org باشد. تعارض شناسه، موجودی، قیمت و تکرار را بررسی کن. برای واژگان از Schema Markup Validator و برای قابلیت نمایش گوگل از Rich Results Test استفاده کن. فقط نتایج اجراشده را به تفکیک خطا و هشدار گزارش کن.

## چک‌لیست مرجع

### 1. Accuracy First
- Schema must accurately represent page content
- Don't markup content that doesn't exist
- Keep updated when content changes

<!-- https://github.com/coreyhaines31/marketingskills/tree/913b9028f33948979784d5fe012f604d42eb9b7c/skills/schema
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
