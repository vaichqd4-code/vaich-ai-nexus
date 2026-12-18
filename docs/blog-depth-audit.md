# ممیزی عمق مقالات وایچ

## روش بازتولید

از ریشهٔ مخزن، با Node.js 22.13 یا جدیدتر. برای بررسی پیوند محصول و مقاله داخل HTML هر مقاله در پیش‌نمایش، `--base-url=http://localhost:3000` را به دستور اضافه کنید:

```sh
node --disable-warning=ExperimentalWarning scripts/audit-blog-depth.mjs
node --disable-warning=ExperimentalWarning scripts/audit-blog-depth.mjs --baseline=0a71c20 --require-all
```

گزینهٔ `--baseline` فقط وقتی اجرا می‌شود که آن کامیت در تاریخچهٔ محلی دردسترس باشد. برای ساختن کنترل پذیرش کامل، `--require-all` را اضافه کنید. نبود این گزینه به معنی پذیرش کیفیت موارد ناقص نیست؛ ابزار در حالت عادی وضعیت هر اسلاگ را مشخص می‌کند و ادامه می‌دهد.

## تعریف شمارش و صلاحیت

- فهرست را از خروجی واقعی ادغام داده‌های پایه و `public/site-config.json` می‌گیریم؛ رکورد تکراری یا نام مستعار را مقالهٔ جدا نمی‌شماریم.
- معیار حداقل ۱۸۰۰ واژهٔ فارسی در پاراگراف‌ها، متن زیربخش‌ها و فهرست‌های آموزشی است. عنوان، صفحهٔ فروش، متا، سلول‌های جدول، پرسش‌های متداول، جمع‌بندی و معرفی نویسنده جزو شمارش نیستند. واژهٔ دارای نیم‌فاصله یک واژه است. واژه‌های کاملاً لاتین برای شمارش محافظه‌کارانه کنار گذاشته می‌شوند.
- اسکریپت وجود منابع، چهار پرسش قابل‌نمایش، جدول مقایسه و جمع‌بندی را برای هر متن به حد نصاب رسیده بررسی می‌کند. درستی ادعا، اصالت و مربوط‌بودن منابع همچنان نیاز به بازبینی تحریریه دارند.
- با نمونهٔ پایهٔ `0a71c20`، ۴۳ مسیر مقالهٔ کانونی و صفر متن در حد نصاب ثبت شد. متن‌های پایه پس از اعمال ادغام و بازنویسی‌های کوتاه قبلی میان ۱۱۱ تا ۸۵۹ واژهٔ شمارش‌شده بودند.
- اسلاگ، نام مستعار، دسته، نویسنده، تاریخ انتشار و تصویر اصلی حفظ می‌شوند. فقط تاریخ به‌روزرسانی نوشته‌ای که متن تازه‌اش پذیرفته شده تغییر می‌کند. نوشته‌های درج‌شده با وضعیت `pending` هنوز معیار این فاز را ندارند.
- در مراحل انتشار، فهرست نتایج را با پوشش XML سایت‌مپ، پاسخ HTTP و HTML اولیهٔ مسیرهای نمونه تطبیق دهید. رسیدن به عدد واژه شرط این درخواست است، نه تضمین رتبه، ایندکس یا فروش.


- زمان نمایش‌داده‌شده، برآورد مطالعهٔ همراه با تمرین و مثال با نرخ ۱۲۰ واژه در دقیقه است؛ خواندن بدون مکث و تمرین می‌تواند کوتاه‌تر باشد.
- ویرایش ادمین با زمان ثبت جدیدتر فقط وقتی جای متن تحریریه را می‌گیرد که خود متن ویرایش‌شده هم حداقل ۱۸۰۰ واژهٔ بدنه داشته باشد. برآورد مدت بر اساس همان نسخهٔ تازه محاسبه می‌شود.

## خروجی نسخهٔ ۲۷ آذر ۱۴۰۵

**۴۳ از ۴۳ مسیر کانونی** حد نصاب بدنه و کنترل جدول، منابع، جمع‌بندی و پرسش‌های متداول را گذراندند. این شمارش از دادهٔ ادغام‌شدهٔ شاخهٔ کار است، نه ادعای انتشار روی سایت زنده.

| مقاله | واژهٔ پیش از تغییر | واژهٔ پس از تغییر | زمان تخمینی مطالعه و تمرین |
| --- | ---: | ---: | --- |
| [آموزش گوگل آنتی‌گراویتی؛ آزمون یک رابط فارسی با عامل و مرورگر](https://vaich.ir/blog/antigravity-coding-guide) | 402 | 2108 | ۱۸ دقیقه مطالعه و تمرین |
| [آموزش Cursor Agent و Grok Build؛ از شناخت پروژه تا بازبینی تغییر](https://vaich.ir/blog/cursor-agent-coding-guide) | 333 | 2079 | ۱۸ دقیقه مطالعه و تمرین |
| [راهنمای گوگل وان؛ اندازه‌گیری فضای جیمیل، درایو و فوتوز](https://vaich.ir/blog/google-one-storage-guide) | 276 | 1865 | ۱۶ دقیقه مطالعه و تمرین |
| [راهنمای ایکس پریمیوم؛ شرایط تیک آبی و تفاوت Premium و Premium+](https://vaich.ir/blog/x-premium-checkmark-grok-guide) | 269 | 1902 | ۱۶ دقیقه مطالعه و تمرین |
| [مقایسهٔ ChatGPT، Claude و Gemini با یک آزمون واقعی برای کار شما](https://vaich.ir/blog/flagship-ai-models-comparison) | 859 | 1884 | ۱۶ دقیقه مطالعه و تمرین |
| [نسخهٔ رایگان یا ChatGPT Plus و Claude Pro؛ چه زمانی ارتقا ارزش دارد؟](https://vaich.ir/blog/ai-free-vs-plus-comparison) | 348 | 1831 | ۱۶ دقیقه مطالعه و تمرین |
| [پلنر گوگل‌شیت یا اپ عادت؟ یک آزمون دو هفته‌ای](https://vaich.ir/blog/how-google-sheets-planner-transforms-habits-goals) | 297 | 1854 | ۱۶ دقیقه مطالعه و تمرین |
| [تحلیل فایل‌های بلند با Gemini؛ پنجرهٔ زمینه، پیوست و کنترل پاسخ](https://vaich.ir/blog/gemini-2-million-context-window-big-data-analysis) | 290 | 1801 | ۱۶ دقیقه مطالعه و تمرین |
| [کم‌کردن اهمال‌کاری با گوگل‌شیت؛ از اولین اقدام تا پیگیری](https://vaich.ir/blog/defeat-procrastination-google-sheets-planner) | 220 | 1832 | ۱۶ دقیقه مطالعه و تمرین |
| [پلنر کاغذی یا دیجیتال برای درس‌خواندن؟ آزمون هفت‌روزهٔ انتخاب](https://vaich.ir/blog/best-study-planning-methods-digital-vs-paper) | 185 | 1859 | ۱۶ دقیقه مطالعه و تمرین |
| [عادت‌های روزانه انگیزه‌بخش؛ روتینی که بعد از وقفه هم دوام می‌آورد](https://vaich.ir/blog/daily-motivational-habits-powerful-routine) | 133 | 1859 | ۱۶ دقیقه مطالعه و تمرین |
| [ثبت عادت و مدیریت زمان؛ دفتر هفت‌روزه برای دیدن وقت واقعی](https://vaich.ir/blog/habit-tracking-time-management-guide) | 191 | 1967 | ۱۷ دقیقه مطالعه و تمرین |
| [استفاده از هوش مصنوعی برای مطالعه؛ از ساخت سؤال تا تصحیح بدون جزوه](https://vaich.ir/blog/ai-tools-productivity-study-guide) | 185 | 1835 | ۱۶ دقیقه مطالعه و تمرین |
| [امنیت حساب ChatGPT و Claude؛ پیشگیری و واکنش به ورود مشکوک](https://vaich.ir/blog/prevent-chatgpt-claude-account-ban) | 342 | 1832 | ۱۶ دقیقه مطالعه و تمرین |
| [استارز تلگرام چیست؟ راهنمای مصرف، کنترل هزینه و پیگیری خرید](https://vaich.ir/blog/telegram-stars-guide-buy-uses-iran) | 260 | 1857 | ۱۶ دقیقه مطالعه و تمرین |
| [سفارش ساخت ربات تلگرام اختصاصی؛ از صورت‌مسئله تا آزمون تحویل](https://vaich.ir/blog/telegram-bot-development-custom-order-guide) | 343 | 1829 | ۱۶ دقیقه مطالعه و تمرین |
| [تلگرام پرمیوم گیفتی چیست؟ انتخاب مدت و بررسی فعال‌سازی](https://vaich.ir/blog/telegram-premium-features-gift-activation-guide) | 191 | 1853 | ۱۶ دقیقه مطالعه و تمرین |
| [طراحی محتوای فارسی با Canva Pro و Magic Studio؛ از قالب تا خروجی](https://vaich.ir/blog/canva-pro-ai-magic-studio-design-guide) | 198 | 1940 | ۱۷ دقیقه مطالعه و تمرین |
| [مطالعهٔ متمرکز؛ طراحی جلسه‌ای که وسط کار گم نمی‌شود](https://vaich.ir/blog/study-planning-time-management-deep-focus-guide) | 363 | 1887 | ۱۶ دقیقه مطالعه و تمرین |
| [بازی‌وارسازی عادت‌ها؛ چطور امتیاز به کار واقعی کمک کند؟](https://vaich.ir/blog/habit-building-science-overcome-procrastination-gamification) | 287 | 1820 | ۱۶ دقیقه مطالعه و تمرین |
| [تحلیل آزمون آزمایشی؛ از علت اشتباه تا تمرین هفتهٔ بعد](https://vaich.ir/blog/mock-exam-analysis-smart-goal-setting-guide) | 249 | 1883 | ۱۶ دقیقه مطالعه و تمرین |
| [برنامه مشترک کنکور و امتحان نهایی؛ یک مبحث، دو روش پاسخ](https://vaich.ir/blog/konkur-final-exams-study-planning-guide) | 419 | 1832 | ۱۶ دقیقه مطالعه و تمرین |
| [جعبه‌ابزار سادهٔ کار، یادگیری و محتوا؛ از تقویم تا دستیار هوش مصنوعی](https://vaich.ir/blog/best-ai-tools-productivity-learning-content-1405) | 324 | 1815 | ۱۶ دقیقه مطالعه و تمرین |
| [بازگشت به برنامه بعد از وقفه؛ تمرین هفت‌روزه برای کم‌کردن اهمال‌کاری](https://vaich.ir/blog/overcome-procrastination-habit-building-discipline) | 403 | 1820 | ۱۶ دقیقه مطالعه و تمرین |
| [چک‌لیست بررسی اشتراک هوش مصنوعی پیش از پرداخت؛ حساب، تحویل و تمدید](https://vaich.ir/blog/buy-use-ai-subscriptions-iran-complete-guide) | 302 | 1827 | ۱۶ دقیقه مطالعه و تمرین |
| [ChatGPT، Grok، Gemini یا Higgsfield؛ انتخاب ابزار برای پروژهٔ محتوایی](https://vaich.ir/blog/best-ai-subscriptions-2026-chatgpt-grok-gemini-higgsfield) | 117 | 1824 | ۱۶ دقیقه مطالعه و تمرین |
| [مرور فاصله‌دار و تمرین بازیابی؛ نمونهٔ برنامهٔ مطالعه](https://vaich.ir/blog/scientific-planning-digital-planner-life-study-2026) | 127 | 1856 | ۱۶ دقیقه مطالعه و تمرین |
| [کپ‌کات، نتفلیکس یا اسپاتیفای؟ درخت تصمیم برای انتخاب اشتراک](https://vaich.ir/blog/capcut-pro-netflix-spotify-buying-guide-2026) | 129 | 1827 | ۱۶ دقیقه مطالعه و تمرین |
| [پیش از خرید ChatGPT Plus چه چیزهایی را بررسی کنیم؟](https://vaich.ir/blog/chatgpt-plus-buying-guide-iran-2026) | 565 | 1873 | ۱۶ دقیقه مطالعه و تمرین |
| [آزمایش Claude Pro برای بازبینی متن و کد؛ معیار انتخاب اشتراک](https://vaich.ir/blog/claude-pro-coding-writing-review-2026) | 368 | 1875 | ۱۶ دقیقه مطالعه و تمرین |
| [تفاوت Google AI Plus و Pro؛ کدام طرح برای کار شما کافی است؟](https://vaich.ir/blog/gemini-pro-vs-gemini-plus-comparison-2026) | 283 | 1909 | ۱۶ دقیقه مطالعه و تمرین |
| [راهنمای خرید سوپرگراک؛ آزمایش کاربرد، محدودیت مصرف و انتخاب پلن](https://vaich.ir/blog/super-grok-xai-review-buying-guide-2026) | 255 | 1812 | ۱۶ دقیقه مطالعه و تمرین |
| [آموزش Higgsfield AI؛ تولید نمای کوتاه، کنترل حرکت و بودجهٔ اعتبار](https://vaich.ir/blog/higgsfield-ai-cinema-video-generation-guide) | 200 | 1854 | ۱۶ دقیقه مطالعه و تمرین |
| [راهنمای کپ‌کات پرو برای تدوین؛ زیرنویس، خروجی و کنترل هزینه](https://vaich.ir/blog/capcut-pro-editing-ai-features-guide-2026) | 180 | 1845 | ۱۶ دقیقه مطالعه و تمرین |
| [راهنمای پلنر لایف‌استایل وایچ؛ زمان، عادت و بودجه](https://vaich.ir/blog/vaich-lifestyle-planner-google-sheets-guide) | 212 | 1822 | ۱۶ دقیقه مطالعه و تمرین |
| [بهترین هوش مصنوعی برای برنامه‌نویسی؛ مقایسهٔ عملی کدکس، کلود و جمنای در ۲۰۲۶](https://vaich.ir/blog/best-ai-for-programming-codex-claude-gemini-2026) | 122 | 1904 | ۱۶ دقیقه مطالعه و تمرین |
| [تولید محتوای فارسی با هوش مصنوعی؛ بریف، بازبینی و نسخهٔ قابل انتشار](https://vaich.ir/blog/ai-content-creation-copywriting-persian-2026) | 154 | 1866 | ۱۶ دقیقه مطالعه و تمرین |
| [نتفلیکس و اسپاتیفای پریمیوم؛ تست دستگاه، حساب و پخش پیش از خرید](https://vaich.ir/blog/netflix-spotify-premium-iran-buying-guide-2026) | 166 | 1839 | ۱۶ دقیقه مطالعه و تمرین |
| [وضعیت دسترسی منطقه‌ای به ابزارهای هوش مصنوعی؛ راهنمای پیش از اشتراک](https://vaich.ir/blog/ai-vpn-ip-security-prevent-account-lock-2026) | 162 | 1809 | ۱۶ دقیقه مطالعه و تمرین |
| [راهنمای پلنر تحصیلی وایچ؛ برنامهٔ هفتگی و تحلیل آزمون](https://vaich.ir/blog/vaich-study-planner-konkur-university-success) | 189 | 1901 | ۱۶ دقیقه مطالعه و تمرین |
| [ساخت ردیاب عادت هفتگی در گوگل‌شیت](https://vaich.ir/blog/daily-planning-habit-tracker-google-sheets-2026) | 111 | 1860 | ۱۶ دقیقه مطالعه و تمرین |
| [برنامهٔ هفتگی برای دانشجوی فریلنسر در گوگل‌شیت](https://vaich.ir/blog/student-freelancer-productivity-google-sheets-2026) | 154 | 1884 | ۱۶ دقیقه مطالعه و تمرین |
| [ساخت بودجهٔ ماهانه و ثبت هدف مالی در گوگل‌شیت](https://vaich.ir/blog/financial-goal-planning-google-sheets-2026) | 122 | 1846 | ۱۶ دقیقه مطالعه و تمرین |
