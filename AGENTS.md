<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

# راهنمای کار روی وایچ | vaich.ir

وایچ فروشگاه ایرانی اشتراک‌های هوش مصنوعی مثل ChatGPT Plus، Gemini و Claude، خدمات دیجیتال و پلنرهای وایچ لایف‌استایل و تحصیلی است. پاسخ‌ها و گزارش‌ها را فارسی، کوتاه و دقیق بنویس. پیش از تغییر، وضعیت Git و محدودهٔ درخواست را بررسی کن. تغییرات قبلی کاربر را حفظ کن.

## مرزهای تغییر
- بدون دستور صریح مالک به منطق درگاه، سفارش، سبد خرید، پرداخت، دیتابیس، مهاجرت‌ها، فایل‌های محیطی از جمله .env، ویجت و لینک‌های Crisp، ربات و لینک‌های تلگرام دست نزن. اطلاعات حساس را در خروجی نقل نکن.
- URL و اسلاگ موجود را ثابت نگه دار. تغییر مسیر، canonical به مقصد دیگر یا حذف صفحه را بدون مجوز مشخص اجرا نکن. در کار سئو تنظیمات دیپلوی لیارا، DNS ابر آروان و سرویس‌های بیرونی را تغییر نده.
- نظر، تعداد خرید، امتیاز و نویسنده نساز. Review و AggregateRating فقط بر پایهٔ دادهٔ واقعی و قابل مشاهده مجازند. تولید انبوه صفحات کوتاه، تکراری یا اسپم (Scaled Content Abuse) ممنوع است.

## نقشهٔ پروژه
- React و TypeScript با TanStack Start و Router، Vite، Tailwind و Nitro. پیکربندی در vite.config.ts با افزونهٔ Lovable، ورودی SSR در src/server.ts و قالب و head مشترک در src/routes/__root.tsx است. فایل تولیدی src/routeTree.gen.ts را دستی ویرایش نکن.
- زیر src/routes، فهرست‌ها در products.index.tsx و blog.index.tsx و جزئیات در products.$slug.tsx و blog.$slug.tsx هستند. loader، head، canonical، Open Graph و JSON-LD را کنار محتوای رندرشده بررسی کن. اجزای نمایش در src/components/product و src/components/blog قرار دارند.
- داده‌های پایه در src/lib/products.ts با DEFAULT_PRODUCTS و src/lib/blog-data.ts با BLOG_POSTS هستند. در این بازبینی ۱۵ محصول و ۳۹ اسلاگ مقاله در دادهٔ پایه وجود داشت. public/site-config.json در مخزن ۱۵ محصول و ۳۳ مقاله دارد. این اعداد موجودی زنده را نشان نمی‌دهند. مسیر داده را از src/lib/site-config.server.ts و src/routes/api.site-config.ts تا هوک‌های مرورگر دنبال کن.
- public/robots.txt به /sitemap.xml اشاره می‌کند. src/routes/sitemap[.]xml.ts فهرست غیرخالی محصولات تنظیمات را جایگزین پیش‌فرض می‌کند و مقالات را با کلید اسلاگ ادغام می‌کند. فیدهای RSS و XML در src/routes و products-feed.json و products-feed.xml در public هستند. خروجی ایمالز را در src/routes/api.emalls.products.ts بررسی کن.
- مسیرهای حساس شامل src/lib/payment.ts، مسیر checkout، api.create-order، وب‌هوک‌ها، drizzle، supabase و src/integrations/supabase هستند.

## استاندارد تحریریه و سئو
- فارسی معیار، حرفه‌ای و صمیمی با «ی» و «ک» فارسی و نیم‌فاصلهٔ درست بنویس. برای هر صفحه نیت مشخص، عنوان و توضیح یکتا و یک پاسخ مستقیم فراهم کن. مزیت را با شاهد توضیح بده.
- پیش از دعوت به خرید، نوع حساب، مالکیت، زمان و روش تحویل، مدت، محدودیت‌ها، تمدید و پشتیبانی را بر اساس اطلاعات تأییدشده روشن کن. نشان‌های اینماد، ترب و ایمالز را دقیق معرفی کن.
- قیمت Offer و AggregateOffer را با IRR ثبت کن. قیمت تومانی را فقط یک بار در ۱۰ ضرب کن. قیمت پلن‌ها، موجودی و متن صفحه باید منطبق باشند.
- لینک‌های مرتبط را از src/data/internalLinksMap.ts و src/components/seo/RelatedLinksModule.tsx پیگیری کن. با انکرتکست طبیعی از راهنما به محصول و از محصول به راهنمای مرتبط پیوند بده.
- برای GEO پاسخ مستقل، منبع اولیه، تاریخ معتبر و مقایسهٔ قابل استناد بنویس. public/llms.txt و public/llms-full.txt را با صفحات اصلی تطبیق بده. نمایش در موتورهای پاسخ‌گو را تضمین نکن.

## اجرا و کنترل
- از ریشه با npm ci وابستگی‌ها را نصب کن. npm run dev برای توسعه، npm run lint برای ESLint و npm run build برای بیلد تولیدی با NITRO_PRESET=node-server است. npm start ورودی .output/server/index.mjs را اجرا می‌کند. liara.json پورت ۳۰۰۰ را مشخص کرده است.
- در package.json اسکریپت test تعریف نشده است. بسته به تغییر، مسیرهای نمونه، وضعیت HTTP، HTML اولیه، دادهٔ ساختاریافته و نمایش موبایل را بررسی کن. برای کار صرفاً مستنداتی بیلد را در کپی موقت بگیر. npm run format کل پروژه را بازنویسی می‌کند و submit:seo درخواست خارجی می‌فرستد. این‌ها تست نیستند.
- برای نگارش، ممیزی فنی، تبدیل، اسکیما یا کیفیت محتوا راهنمای مرتبط را از .agents/skills بخوان. در پایان git status --short و git diff --check را بررسی کن و خطا، هشدار و موارد تست‌نشده را جداگانه گزارش بده.
