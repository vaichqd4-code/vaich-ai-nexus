import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  useRouterState,
  HeadContent,
  Scripts,
} from "@tanstack/react-router";
import { lazy, Suspense, useEffect, useState, type ReactNode } from "react";

import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";
import { initScrollDepthTracking } from "../lib/ga-events";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";

const AiChatDrawer = lazy(() =>
  import("@/components/chat/AiChatDrawer").then((m) => ({ default: m.AiChatDrawer }))
);

function NotFoundComponent() {
  const router = useRouter();
  const [countdown, setCountdown] = useState(5);

  useEffect(() => {
    document.title = "صفحه پیدا نشد (۴۰۴) | VAICH";
    let meta = document.querySelector('meta[name="robots"]');
    if (!meta) {
      meta = document.createElement("meta");
      meta.setAttribute("name", "robots");
      document.head.appendChild(meta);
    }
    meta.setAttribute("content", "noindex, nofollow");

    const timer = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          router.navigate({ to: "/" });
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [router]);

  return (
    <div className="flex min-h-[70vh] items-center justify-center bg-background px-4 py-12">
      <div className="max-w-md w-full text-center space-y-5">
        <h1 className="gradient-text text-8xl font-black">۴۰۴</h1>
        <div className="space-y-1.5">
          <h2 className="text-xl font-bold text-foreground">صفحه مورد نظر پیدا نشد</h2>
          <p className="text-xs sm:text-sm text-muted-foreground">
            صفحه‌ای که دنبال آن هستید وجود ندارد یا جابه‌جا شده است.
          </p>
        </div>
        <div className="p-3 rounded-2xl border border-border/70 bg-secondary/40 text-xs text-muted-foreground">
          <span>انتقال خودکار به صفحه اصلی تا </span>
          <span className="font-bold text-primary font-mono text-sm px-1">{countdown}</span>
          <span> ثانیه دیگر...</span>
        </div>
        <div className="flex flex-col sm:flex-row items-center justify-center gap-2.5 pt-2">
          <Link
            to="/"
            className="w-full sm:w-auto inline-flex items-center justify-center rounded-2xl bg-primary px-5 py-2.5 text-xs sm:text-sm font-bold text-white shadow-md hover:bg-primary/90 transition-all cursor-pointer"
          >
            بازگشت به خانه
          </Link>
          <Link
            to="/products"
            className="w-full sm:w-auto inline-flex items-center justify-center rounded-2xl border border-border/80 bg-card px-5 py-2.5 text-xs sm:text-sm font-bold text-foreground hover:bg-secondary transition-all cursor-pointer"
          >
            مشاهده محصولات
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: { error: Error; reset: () => void }) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          این صفحه بارگذاری نشد
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          مشکلی پیش آمد. می‌توانید دوباره تلاش کنید یا به صفحه اصلی بازگردید.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="neon-gradient inline-flex items-center justify-center rounded-full px-5 py-2.5 text-sm font-semibold text-primary-foreground"
          >
            تلاش دوباره
          </button>
          <a
            href="/"
            className="inline-flex items-center justify-center rounded-full border border-border bg-secondary/50 px-5 py-2.5 text-sm font-medium text-foreground"
          >
            صفحه اصلی
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1, maximum-scale=5" },
      { title: "VAICH | خرید اشتراک هوش مصنوعی، تلگرام پرمیوم، استارز و کانوا پرو" },
      {
        name: "description",
        content: "خرید آنلاین، قانونی و فوری اشتراک‌های هوش مصنوعی (ChatGPT، Gemini، Claude)، اشتراک تلگرام پرمیوم، استارز تلگرام، کانوا پرو و پلنرهای هوشمند گوگل‌شیت در فروشگاه VAICH.",
      },
      { name: "keywords", content: "خرید تلگرام پرمیوم, خرید استارز تلگرام, خرید کانوا پرو, خرید اشتراک Canva Pro, خرید اکانت chatgpt plus, خرید اشتراک gemini pro, خرید اکانت claude pro, خرید پلنر دیجیتال, پلنر برنامه‌ریزی گوگل‌شیت, خرید هوش مصنوعی, vaich, وایچ" },
      { name: "author", content: "VAICH" },
      { name: "robots", content: "index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1" },
      ...(import.meta.env.VITE_GSC_VERIFICATION
        ? [{ name: "google-site-verification", content: String(import.meta.env.VITE_GSC_VERIFICATION) }]
        : []),
      ...(import.meta.env.VITE_BING_VERIFICATION
        ? [{ name: "msvalidate.01", content: String(import.meta.env.VITE_BING_VERIFICATION) }]
        : []),
      ...(import.meta.env.VITE_YANDEX_VERIFICATION
        ? [{ name: "yandex-verification", content: String(import.meta.env.VITE_YANDEX_VERIFICATION) }]
        : []),
      { name: "theme-color", content: "#2563eb" },
      { name: "language", content: "Persian" },
      { name: "content-language", content: "fa-IR" },
      { name: "geo.region", content: "IR" },
      { name: "geo.placename", content: "Iran" },
      { property: "og:locale", content: "fa_IR" },
      { property: "og:site_name", content: "VAICH" },
      { property: "og:type", content: "website" },
      { property: "og:image", content: "https://vaich.ir/vaich-logo.png" },
      { property: "og:url", content: "https://vaich.ir" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:image", content: "https://vaich.ir/vaich-logo.png" },
    ],
    links: [
      {
        rel: "preload",
        as: "font",
        type: "font/woff2",
        href: "/fonts/vazirmatn-arabic.woff2",
        crossOrigin: "anonymous",
      },
      {
        rel: "preload",
        as: "font",
        type: "font/woff2",
        href: "/fonts/vazirmatn-latin.woff2",
        crossOrigin: "anonymous",
      },
      { rel: "stylesheet", href: appCss },
      {
        rel: "alternate",
        type: "application/rss+xml",
        title: "مجله تخصصی VAICH",
        href: "https://vaich.ir/rss.xml",
      },
      { rel: "ard", type: "application/json", href: "/.well-known/ard.json" },
      { rel: "icon", type: "image/png", sizes: "192x192", href: "/favicon-192x192.png?v=5" },
      { rel: "icon", type: "image/png", sizes: "96x96", href: "/favicon-96x96.png?v=5" },
      { rel: "icon", type: "image/png", sizes: "48x48", href: "/favicon-48x48.png?v=5" },
      { rel: "icon", type: "image/png", sizes: "64x64", href: "/favicon.png?v=5" },
      { rel: "icon", type: "image/png", sizes: "32x32", href: "/favicon-32x32.png?v=5" },
      { rel: "icon", href: "/favicon.ico?v=5", sizes: "any" },
      { rel: "shortcut icon", href: "/favicon.ico?v=5" },
      { rel: "apple-touch-icon", sizes: "180x180", href: "/apple-touch-icon.png?v=5" },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="fa" dir="rtl" data-theme="light">
      <head>
        <style
          dangerouslySetInnerHTML={{
            __html: `
              @font-face {
                font-family: 'Vazirmatn Fallback';
                src: local('Tahoma'), local('Arial');
                size-adjust: 102%;
                ascent-override: 95%;
                descent-override: 28%;
                line-gap-override: 0%;
              }
              @font-face {
                font-family: 'Vazirmatn';
                font-style: normal;
                font-weight: 100 900;
                font-display: swap;
                src: url('/fonts/vazirmatn-arabic.woff2') format('woff2');
                unicode-range: U+0600-06FF, U+0750-077F, U+0870-0891, U+0897-08E1, U+08E3-08FF, U+200C-200E, U+2010-2011, U+204F, U+2E41, U+FB50-FDFF, U+FE70-FE74, U+FE76-FEFC;
              }
              html { font-family: 'Vazirmatn', 'Vazirmatn Fallback', system-ui, sans-serif; }
            `,
          }}
        />
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var t=localStorage.getItem('vaich-theme')||'light';document.documentElement.setAttribute('data-theme',t);if(t==='dark')document.documentElement.classList.add('dark');}catch(e){}})();`,
          }}
        />
        <HeadContent />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@graph": [
                {
                  "@type": "WebSite",
                  "@id": "https://vaich.ir/#website",
                  "url": "https://vaich.ir",
                  "name": "VAICH",
                  "description": "فروشگاه تخصصی اشتراک‌های هوش مصنوعی",
                  "inLanguage": "fa-IR",
                  "potentialAction": {
                    "@type": "SearchAction",
                    "target": "https://vaich.ir/products?q={search_term_string}",
                    "query-input": "required name=search_term_string"
                  }
                },
                {
                  "@type": "OnlineStore",
                  "@id": "https://vaich.ir/#organization",
                  "name": "VAICH",
                  "alternateName": "فروشگاه اشتراک هوش مصنوعی وایچ",
                  "url": "https://vaich.ir",
                  "logo": "https://vaich.ir/vaich-logo.png",
                  "image": "https://vaich.ir/vaich-logo.png",
                  "description": "فروشگاه تخصصی خرید قانونی و مستقیم اشتراک‌های هوش مصنوعی ChatGPT Plus، Gemini Pro، Claude Pro، تلگرام پرمیوم، استارز تلگرام، کانوا پرو و پلنر هوشمند با تحویل سریع و ضمانت پایداری.",
                  "telephone": "+989193872172",
                  "email": "vaichstudio@gmail.com",
                  "priceRange": "IRR",
                  "currenciesAccepted": "IRR",
                  "paymentAccepted": "کارت‌به‌کارت",
                  "sameAs": [
                    "https://t.me/vaich_ir",
                    "https://instagram.com/vaich_ir"
                  ]
                }
              ]
            }),
          }}
        />
        {/* مسدودسازی قطعی و کامل هرگونه ویجت خارجی کریسپ در هر دو حالت با فیلترشکن و بدون فیلترشکن */}
        <style
          dangerouslySetInnerHTML={{
            __html: `
              .crisp-client,
              #crisp-chatbox,
              [data-crisp-element],
              .crisp-16m5x,
              [data-is-maximized],
              [data-maximized] {
                display: none !important;
                visibility: hidden !important;
                pointer-events: none !important;
                opacity: 0 !important;
                width: 0 !important;
                height: 0 !important;
                position: fixed !important;
                top: -9999px !important;
                left: -9999px !important;
                z-index: -9999 !important;
              }
            `,
          }}
        />
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){
              try {
                window.$crisp = [];
                window.$crisp.push = function(){};
                window.CRISP_WEBSITE_ID = undefined;
              } catch(e) {}
            })();`,
          }}
        />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function DeferredAiChat() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const isAdmin = pathname.startsWith("/admin");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined" || isAdmin) return;

    const handleEarlyOpen = (e: Event) => {
      const detail = (e as CustomEvent)?.detail;
      (window as any).__vaichPendingChatOpen = {
        active: true,
        text: typeof detail?.text === "string" ? detail.text : undefined,
      };
      setMounted(true);
    };

    window.addEventListener("vaich:open-chat", handleEarlyOpen);
    return () => {
      window.removeEventListener("vaich:open-chat", handleEarlyOpen);
    };
  }, [isAdmin]);

  useEffect(() => {
    if (typeof window === "undefined" || isAdmin || mounted) return;

    if ("requestIdleCallback" in window) {
      const id = (window as any).requestIdleCallback(() => setMounted(true), { timeout: 3000 });
      return () => (window as any).cancelIdleCallback?.(id);
    }
    const timer = setTimeout(() => setMounted(true), 3000);
    return () => clearTimeout(timer);
  }, [isAdmin, mounted]);

  if (isAdmin || !mounted) return null;

  return (
    <Suspense fallback={null}>
      <AiChatDrawer />
    </Suspense>
  );
}

function DeferredAnalytics() {
  useEffect(() => {
    if (typeof window === "undefined") return;
    const stopScrollTracking = initScrollDepthTracking();
    const gaId = import.meta.env.VITE_GA4_ID as string | undefined;
    const clarityId = import.meta.env.VITE_CLARITY_ID as string | undefined;
    if (!gaId && !clarityId) return () => stopScrollTracking();

    const loadScripts = () => {
      if (gaId && !document.getElementById("vaich-ga4-script")) {
        const s = document.createElement("script");
        s.id = "vaich-ga4-script";
        s.async = true;
        s.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(gaId)}`;
        document.head.appendChild(s);
        (window as any).dataLayer = (window as any).dataLayer || [];
        (window as any).gtag = function () {
          (window as any).dataLayer.push(arguments);
        };
        (window as any).gtag("js", new Date());
        (window as any).gtag("config", gaId);
      }

      if (clarityId && !document.getElementById("vaich-clarity-script")) {
        (function (c: any, l: Document, a: string, r: string, i: string) {
          c[a] =
            c[a] ||
            function () {
              (c[a].q = c[a].q || []).push(arguments);
            };
          const t = l.createElement(r) as HTMLScriptElement;
          t.id = "vaich-clarity-script";
          t.async = true;
          t.src = "https://www.clarity.ms/tag/" + i;
          const y = l.getElementsByTagName(r)[0];
          y?.parentNode?.insertBefore(t, y);
        })(window, document, "clarity", "script", clarityId);
      }
    };

    if ("requestIdleCallback" in window) {
      const id = (window as any).requestIdleCallback(loadScripts, { timeout: 3500 });
      return () => {
        stopScrollTracking();
        (window as any).cancelIdleCallback?.(id);
      };
    }
    const timer = setTimeout(loadScripts, 2500);
    return () => {
      stopScrollTracking();
      clearTimeout(timer);
    };
  }, []);

  return null;
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();

  return (
    <QueryClientProvider client={queryClient}>
      <div className="flex min-h-screen flex-col">
        <Header />
        <main className="flex-1">
          <Outlet />
        </main>
        <Footer />
        <DeferredAiChat />
        <DeferredAnalytics />
      </div>
    </QueryClientProvider>
  );
}
