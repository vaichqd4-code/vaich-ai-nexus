/** Current verified descriptions for the 19 canonical VAICH product pages (2026-12-20). */
type CatalogFacts = {
  highlights: string[];
  sources: { label: string; href: string }[];
  variantNotes?: Record<string, string>;
};

const PRODUCT_FACTS: Readonly<Record<string, CatalogFacts>> = {
  "chatgpt-plus": {
    "highlights": [
      "GPT-Live مدل پیش‌فرض گفت‌وگوی صوتی زنده است. Advanced و Standard Voice دیگر انتخاب جداگانه نیستند."
    ],
    "sources": [
      {
        "label": "تغییر رسمی گفت‌وگوی صوتی ChatGPT",
        "href": "https://help.openai.com/en/articles/20001638-retiring-advanced-and-standard-voice-in-chatgpt"
      }
    ]
  },
  "claude": {
    "highlights": [
      "Claude Code همراه پلن Pro ارائه می‌شود؛ میزان مصرف به حساب و پلن بستگی دارد.",
      "پروژه‌ها و Artifacts به سامان‌دهی و بازبینی کار کمک می‌کنند.",
      "Fable 5.2 در Pro از اعتبار جداگانه استفاده می‌کند و جزو سهمیهٔ عادی نیست."
    ],
    "sources": [
      {
        "label": "راهنمای Claude Pro",
        "href": "https://support.claude.com/en/articles/8325606-what-is-the-pro-plan"
      },
      {
        "label": "شرایط مدل‌های Fable",
        "href": "https://support.claude.com/en/articles/15424964-claude-fable-models-on-your-plan"
      }
    ],
    "variantNotes": {
      "cld-ded-1m": "این گزینه برای پلن Claude Pro است. قبل از سفارش مدل‌های قابل انتخاب، محدودیت مصرف و شرایط Claude Code را در همان حساب بررسی کنید."
    }
  },
  "cursor-pro": {
    "highlights": [
      "ویرایشگر از تکمیل کد با Tab و عاملِ کار روی زمینهٔ پروژه پشتیبانی می‌کند.",
      "Cursor با نام Grok Build ادامه دارد؛ Pro، Pro+ و Ultra نام طرح‌های قدیمی‌اند.",
      "طرح‌های قدیمی برای مشترکان جدید در قیمت‌گذاری رسمی ارائه نمی‌شوند. وضعیت عرضهٔ گزینهٔ فروشگاه را قبل از پرداخت با پشتیبانی روشن کنید."
    ],
    "sources": [
      {
        "label": "اعلام تغییر نام Cursor",
        "href": "https://grok.com/news/cursor-is-now-grok-build"
      },
      {
        "label": "طرح‌های جاری و قدیمی",
        "href": "https://grok.com/help/account-and-billing/pricing"
      }
    ]
  },
  "super-grok": {
    "highlights": [
      "Grok ابزار گفت‌وگو، جست‌وجو و تولید تصویر دارد؛ قابلیت‌های قابل انتخاب به پلن و حساب بستگی دارند.",
      "در SuperGrok، گفت‌وگو، تصویر، صدا و Build از سقف هفتگی مشترک استفاده می‌کنند؛ نامحدود نیست.",
      "SuperGrok قدیمی را با طرح‌های جدید The X Subscription یکی نگیرید."
    ],
    "sources": [
      {
        "label": "سقف مصرف هفتگی SuperGrok",
        "href": "https://grok.com/help/usage-and-limits/how-do-supergroks-weekly-usage-limits-work"
      },
      {
        "label": "شرایط The X Subscription",
        "href": "https://help.x.com/en/using-x/x-subscription"
      }
    ]
  },
  "x-premium": {
    "highlights": [
      "Premium نسبت به Basic امکانات بیشتری دارد؛ میزان تبلیغ و سقف Grok به سطح طرح بستگی دارد.",
      "Premium+ در مقایسه با Premium تبلیغات کمتری دارد؛ حذف تبلیغ در همهٔ بخش‌ها تضمین نمی‌شود.",
      "تیک آبی پس از بررسی حساب واجد شرایط فعال می‌شود. Premium و Premium+ را با طرح تازهٔ The X Subscription یکی نگیرید."
    ],
    "sources": [
      {
        "label": "راهنمای رسمی X Premium",
        "href": "https://help.x.com/en/using-x/x-premium"
      },
      {
        "label": "طرح یکپارچهٔ X",
        "href": "https://help.x.com/en/using-x/x-subscription"
      }
    ]
  },
  "telegram-premium": {
    "highlights": [
      "ارسال فایل تا ۴ گیگابایت برای هر فایل، در شرایط پشتیبانی‌شده.",
      "امکانات تبدیل پیام صوتی به متن و ابزارهای مدیریت گفت‌وگو.",
      "هدیهٔ درون‌برنامه‌ای رسمی برای ۳، ۶ و ۱۲ ماه مستند شده؛ روش عرضهٔ گزینهٔ یک‌ماهه را قبل از پرداخت با پشتیبانی بررسی کنید."
    ],
    "sources": [
      {
        "label": "راهنمای رسمی Telegram Premium",
        "href": "https://telegram.org/faq_premium"
      }
    ],
    "variantNotes": {
      "tg-prem-1m": "گزینهٔ یک‌ماههٔ فروشگاه است. روش و شرایط فعال‌سازی را پیش از پرداخت بررسی کنید؛ راهنمای رسمی تلگرام هدیهٔ درون‌برنامه‌ای را برای ۳، ۶ و ۱۲ ماه توضیح می‌دهد."
    }
  },
  "telegram-stars": {
    "highlights": [
      "استارز برای پرداخت کالا و خدمات دیجیتال در ربات‌ها و مینی‌اپ‌های پشتیبانی‌شده استفاده می‌شود.",
      "می‌توان از ستاره‌ها برای محتوای پولی یا حمایت از تولیدکننده، در جاهایی که فعال است، استفاده کرد.",
      "اهدای پرمیوم در گزینه‌های پشتیبانی‌شده با تمدید اشتراک شخصی یکسان نیست."
    ],
    "sources": [
      {
        "label": "شرایط رسمی Telegram Stars",
        "href": "https://telegram.org/tos/stars"
      },
      {
        "label": "راهنمای قابلیت‌های استارز",
        "href": "https://core.telegram.org/api/stars"
      }
    ]
  },
  "vaich-life-planner": {
    "highlights": [
      "ثبت عادت‌های روزانه و مرور روند تداوم.",
      "بلوک‌بندی زمان و مرتب‌کردن اولویت‌های روز.",
      "ثبت هزینه، بودجه و هدف پس‌انداز در گوگل‌شیت."
    ],
    "sources": [
      {
        "label": "راهنمای پلنر لایف‌استایل وایچ",
        "href": "https://vaich.ir/blog/vaich-lifestyle-planner-google-sheets-guide"
      }
    ]
  },
  "vaich-study-planner": {
    "highlights": [
      "ثبت زمان مطالعه، تعداد تست و مبحث به تفکیک درس.",
      "مرور برنامهٔ ۳۱روزه و پیگیری عادت‌ها در گوگل‌شیت.",
      "داشبورد پیشرفت و باغچهٔ رشد برای دیدن تداوم مطالعه."
    ],
    "sources": [
      {
        "label": "راهنمای پلنر تحصیلی وایچ",
        "href": "https://vaich.ir/blog/vaich-study-planner-konkur-university-success"
      }
    ]
  },
  "canva-pro": {
    "highlights": [
      "ابزار حذف پس‌زمینهٔ تصویر و Resize & Magic Switch برای تغییر اندازهٔ طرح.",
      "Brand Kit برای مدیریت رنگ‌ها، فونت‌ها و لوگوی برند.",
      "عضویت تیمی با اشتراک Pro مستقل یکی نیست. سطح دسترسی، مالکیت طرح‌ها و سقف مصرف AI را جدا بررسی کنید."
    ],
    "sources": [
      {
        "label": "ابزارهای رسمی Canva Pro",
        "href": "https://www.canva.com/pro/"
      },
      {
        "label": "شرایط رسمی مالکیت و دسترسی Canva",
        "href": "https://www.canva.com/policies/terms-of-use/"
      }
    ],
    "variantNotes": {
      "canva-fam-1m": "عضویت از طریق دعوت‌نامهٔ تیمی انجام می‌شود. قبل از پرداخت، دسترسی به طرح‌ها در فضای تیم، سقف ابزارها و شرایط تمدید را بررسی کنید.",
      "canva-fam-2m": "عضویت از طریق دعوت‌نامهٔ تیمی انجام می‌شود. قبل از پرداخت، دسترسی به طرح‌ها در فضای تیم، سقف ابزارها و شرایط تمدید را بررسی کنید.",
      "canva-fam-3m": "عضویت از طریق دعوت‌نامهٔ تیمی انجام می‌شود. قبل از پرداخت، دسترسی به طرح‌ها در فضای تیم، سقف ابزارها و شرایط تمدید را بررسی کنید.",
      "canva-fam-6m": "عضویت از طریق دعوت‌نامهٔ تیمی انجام می‌شود. قبل از پرداخت، دسترسی به طرح‌ها در فضای تیم، سقف ابزارها و شرایط تمدید را بررسی کنید."
    }
  },
  "capcut-pro": {
    "highlights": [
      "ابزارهایی مثل زیرنویس خودکار، قالب‌ها و افکت‌های ویژه بسته به دستگاه و نسخهٔ اپ.",
      "تولید با برخی ابزارهای هوش مصنوعی اعتبار مصرف می‌کند؛ دسترسی نامحدود فرض نشود.",
      "خروجی 4K یا بدون واترمارک به پروژه، تنظیمات و امکانات قابل‌استفاده در دستگاه شما بستگی دارد."
    ],
    "sources": [
      {
        "label": "مقایسهٔ طرح‌های CapCut",
        "href": "https://www.capcut.com/help/capcut-standard-vs-pro"
      },
      {
        "label": "قواعد اعتبار کپ‌کات",
        "href": "https://www.capcut.com/clause/credits-rule"
      }
    ],
    "variantNotes": {
      "cc-pro-3m": "گزینهٔ سه‌ماهه است. قابلیت‌های AI، افکت‌ها و خروجی 4K به طرح، برنامه و دستگاه بستگی دارند؛ قبل از سفارش بررسی کنید."
    }
  },
  "netflix": {
    "highlights": [
      "Premium تا 4K/HDR را برای عنوان و دستگاه سازگار ارائه می‌کند.",
      "دانلود آفلاین فقط برای عناوین و دستگاه‌های واجد شرایط است و سقف دارد.",
      "Dolby Atmos به عنوان و تجهیزات سازگار نیاز دارد. پروفایل، حساب مستقل یا مجوز اشتراک بیرون خانوار نیست."
    ],
    "sources": [
      {
        "label": "جدول پلن‌های نتفلیکس",
        "href": "https://help.netflix.com/en/node/24926?tp=1"
      },
      {
        "label": "قواعد خانوار نتفلیکس",
        "href": "https://help.netflix.com/en/node/123277"
      }
    ],
    "variantNotes": {
      "nf-3m": "گزینهٔ سه‌ماهه است. دانلود آفلاین فقط برای عنوان و دستگاه واجد شرایط و در محدودهٔ رسمی طرح انجام می‌شود؛ نامحدود نیست."
    }
  },
  "spotify": {
    "highlights": [
      "پخش موسیقی بدون تبلیغ صوتی و انتخاب آهنگ در Spotify Premium.",
      "دانلود آلبوم و پلی‌لیست در اپ برای شنیدن آفلاین، با سقف و اتصال دوره‌ای.",
      "طرح Family برای افراد هم‌خانه است؛ وضعیت و شرایط حساب را قبل از انتخاب بررسی کنید."
    ],
    "sources": [
      {
        "label": "مزایای Spotify Premium",
        "href": "https://support.spotify.com/tr-en/article/your-premium-benefits/"
      },
      {
        "label": "راهنمای پخش آفلاین",
        "href": "https://support.spotify.com/uk/article/listen-offline/"
      },
      {
        "label": "شرایط Family",
        "href": "https://support.spotify.com/tr-en/article/family-plan/"
      }
    ],
    "variantNotes": {
      "sp-fam-member": "در Spotify، استفاده از Family برای اعضای یک خانوار است. نوع گزینه و شرایط رسمی حساب را قبل از انتخاب بررسی کنید.",
      "sp-fam-full": "طرح Family طبق راهنمای Spotify برای اعضای یک خانوار است. شرایط حضور اعضا را قبل از انتخاب بررسی کنید."
    }
  },
  "higgsfield-ai": {
    "highlights": [
      "امکانات جداگانه برای تولید تصویر و ویدیو؛ انتخاب‌ها را در ابزار همان طرح بررسی کنید.",
      "اعتبار مصرفی به مدل، وضوح و مدت خروجی بستگی دارد و قبل از تولید نمایش داده می‌شود.",
      "دسترسی همهٔ مدل‌ها، خروجی بدون واترمارک یا مجوز تجاری برای همهٔ گزینه‌ها یکسان نیست."
    ],
    "sources": [
      {
        "label": "راهنمای اعتبار Higgsfield",
        "href": "https://higgsfield.ai/creator-hub/help-center/credits/how-credits-work"
      },
      {
        "label": "قیمت‌گذاری رسمی Higgsfield",
        "href": "https://higgsfield.ai/pricing"
      }
    ],
    "variantNotes": {
      "hf-starter-270": "مقدار اعتبار را از گزینهٔ انتخاب‌شده بخوانید؛ واترمارک و مجوز خروجی تابع ابزار و طرح است.",
      "hf-ultra-9000": "این بسته را معادل سهمیهٔ استاندارد Ultra فرض نکنید؛ قبل از خرید نوع و نحوهٔ تحویل اعتبار را تأیید کنید."
    }
  },
  "google-one": {
    "highlights": [
      "پلن ۱۰۰ گیگابایتی برای فضای مشترک Gmail، Drive و Google Photos است.",
      "Google AI Pro ابزارهای واجد شرایط جمنای و فضای بیشتر دارد؛ ظرفیت به نسخهٔ اشتراک بستگی دارد.",
      "در اشتراک خانوادگی فضا مشترک است؛ اعضا به فایل‌های شخصی یکدیگر دسترسی پیدا نمی‌کنند."
    ],
    "sources": [
      {
        "label": "پلن‌های Google One",
        "href": "https://one.google.com/about/plans"
      },
      {
        "label": "راهنمای Google AI Pro",
        "href": "https://support.google.com/googleone/answer/14534406?hl=en"
      },
      {
        "label": "اشتراک خانوادگی Google One",
        "href": "https://support.google.com/googleone/answer/9004015?hl=en"
      }
    ]
  },
  "gemini": {
    "highlights": [
      "سقف مصرف جمنای به مدل، نوع درخواست و طرح بستگی دارد؛ دسترسی نامحدود نیست.",
      "قابلیت‌های جمنای در Gmail و Docs تابع حساب، کشور و شرایط سرویس است.",
      "اعتبار Flow در سطح اشتراک محاسبه می‌شود؛ سهمیهٔ عضو خانواده مستقل نیست."
    ],
    "sources": [
      {
        "label": "سقف مصرف Gemini Apps",
        "href": "https://support.google.com/gemini/answer/16275805?hl=en"
      },
      {
        "label": "اعتبار Google Flow",
        "href": "https://support.google.com/flow/answer/16526234?hl=en"
      }
    ],
    "variantNotes": {
      "gem60-fam-1m": "گزینهٔ Google AI Pro با عضویت خانوادگی است. مدل، فضای ذخیره‌سازی و سقف Flow را برای همان حساب بررسی کنید؛ اعتبار فمیلی اختصاصی یا نامحدود نیست.",
      "gem60-fam-2m": "گزینهٔ Google AI Pro با عضویت خانوادگی است. مدل، فضای ذخیره‌سازی و سقف Flow را برای همان حساب بررسی کنید؛ اعتبار فمیلی اختصاصی یا نامحدود نیست."
    }
  },
  "gemini-pro": {
    "highlights": [
      "مدت ۱۸ ماهه مدتِ گزینهٔ عرضه‌شده در وایچ است، نه یک مدت استاندارد اعلام‌شده از سوی گوگل.",
      "قابلیت‌ها و سقف مصرف Google AI Pro به حساب و سرویس بستگی دارد.",
      "در عضویت فمیلی، فضا و برخی سهمیه‌های مصرف مشترک‌اند؛ موجودی را از خود گزینه ببینید."
    ],
    "sources": [
      {
        "label": "راهنمای خدمات Pro",
        "href": "https://support.google.com/googleone/answer/14534406?hl=en"
      },
      {
        "label": "سهمیه و اشتراک خانوادگی",
        "href": "https://support.google.com/googleone/answer/9004015?hl=en"
      }
    ],
    "variantNotes": {
      "gem18-fam": "این گزینهٔ ۱۸ ماههٔ وایچ، عضویت خانوادگی است. ظرفیت فضا، اعتبار Flow و دسترسی مدل را قبل از انتخاب در همان حساب بررسی کنید."
    }
  },
  "gemini-plus": {
    "highlights": [
      "Google AI Plus برای استفادهٔ بیشتر از ابزارهای منتخب جمنای است و با Pro یکسان نیست.",
      "ظرفیت رسمی فضای Plus به نسخه و بازار بستگی دارد؛ حجم این گزینه را قبل از انتخاب تأیید کنید.",
      "عضویت در یک گروه خانوادگی با مدیر گروه بودن و امکان دعوت دیگران تفاوت دارد."
    ],
    "sources": [
      {
        "label": "راهنمای رسمی Google AI Plus",
        "href": "https://support.google.com/googleone/answer/16882689?hl=en"
      },
      {
        "label": "راهنمای عضویت خانوادگی",
        "href": "https://support.google.com/googleone/answer/9004015?hl=en"
      }
    ]
  },
  "antigravity-gemini-pro": {
    "highlights": [
      "عامل Antigravity می‌تواند برای برنامه‌ریزی، ویرایش و اجرای تست در محیط توسعه استفاده شود.",
      "پلن پولی، آزمایشی و دسترسی عضو فمیلی ظرفیت یکسانی ندارند؛ فهرست مدل همان حساب را بررسی کنید.",
      "اعتبار و سهمیهٔ Antigravity در خانواده می‌تواند مشترک باشد؛ ظرفیت مستقل تضمین نمی‌شود."
    ],
    "sources": [
      {
        "label": "راهنمای پلن‌های Antigravity",
        "href": "https://antigravity.google/docs/plans/?app=antigravity"
      },
      {
        "label": "محدودیت‌های رسمی Google AI",
        "href": "https://support.google.com/googleone/answer/16105039"
      }
    ]
  }
};

export function getCatalogFacts(slug: string): CatalogFacts | undefined {
  return Object.hasOwn(PRODUCT_FACTS, slug) ? PRODUCT_FACTS[slug] : undefined;
}
