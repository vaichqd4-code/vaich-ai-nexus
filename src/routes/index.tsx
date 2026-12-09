import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState, useRef, useMemo, lazy, Suspense, type TouchEvent } from "react";
import { Section } from "@/components/layout/Section";
import { ProductCard } from "@/components/product/ProductCard";
import { getProductLogo } from "@/components/brand/ServiceIcon";
import { cn } from "@/lib/utils";
import {
  useDynamicProducts,
  toPersianDigits,
  type LayoutMode,
  type ProductCategoryRow,
  type Product,
  type PromoBannerConfig,
  type HeroSlide,
  DEFAULT_HERO_SLIDES,
} from "@/lib/products";
import { getLiveSiteConfigFn } from "@/lib/site-config.server";
import { ArrowLeft, ChevronLeft, ChevronRight, ShieldCheck, Zap, Headphones, CreditCard, Sparkles } from "lucide-react";

// Code splitting below-the-fold landing page sections for high Lighthouse Performance
const BlogSection = lazy(() => import("@/components/sections/BlogSection").then((m) => ({ default: m.BlogSection })));
const Features = lazy(() => import("@/components/sections/Features").then((m) => ({ default: m.Features })));
const HowItWorks = lazy(() => import("@/components/sections/HowItWorks").then((m) => ({ default: m.HowItWorks })));
const Faq = lazy(() => import("@/components/sections/Faq").then((m) => ({ default: m.Faq })));
const SupportCta = lazy(() => import("@/components/sections/SupportCta").then((m) => ({ default: m.SupportCta })));

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "خرید اشتراک هوش مصنوعی، تلگرام پرمیوم، استارز و کانوا پرو | VAICH" },
      {
        name: "description",
        content:
          "مرجع خرید قانونی اشتراک‌های هوش مصنوعی (ChatGPT Plus، Claude Pro، Gemini Pro)، اشتراک تلگرام پرمیوم، استارز تلگرام، کانوا پرو و پلنر هوشمند گوگل‌شیت با تحویل سریع و ضمانت فعال‌سازی در وایچ.",
      },
      {
        name: "keywords",
        content:
          "خرید تلگرام پرمیوم, خرید استارز تلگرام, خرید کانوا پرو, خرید اکانت ChatGPT Plus قانونی, خرید اکانت Claude Pro, خرید اشتراک Gemini Pro, خرید پلنر دیجیتال, پلنر برنامه‌ریزی گوگل‌شیت, خرید هوش مصنوعی, وایچ",
      },
      { property: "og:title", content: "VAICH | مرجع اشتراک‌های هوش مصنوعی، تلگرام پرمیوم، استارز و کانوا پرو" },
      {
        property: "og:description",
        content:
          "مرجع خرید قانونی اشتراک‌های هوش مصنوعی (ChatGPT Plus، Claude Pro، Gemini Pro)، تلگرام پرمیوم، استارز تلگرام، کانوا پرو و پلنر هوشمند با تحویل سریع در وایچ.",
      },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "https://vaich.ir" },
      { property: "og:image", content: "https://vaich.ir/vaich-logo.png" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: "خرید اشتراک هوش مصنوعی، تلگرام پرمیوم، استارز و کانوا پرو | VAICH" },
      {
        name: "twitter:description",
        content:
          "مرجع خرید قانونی اشتراک‌های هوش مصنوعی (ChatGPT Plus، Claude Pro، Gemini Pro)، تلگرام پرمیوم، استارز تلگرام، کانوا پرو و پلنر هوشمند در وایچ.",
      },
      { name: "twitter:image", content: "https://vaich.ir/vaich-logo.png" },
    ],
    links: [{ rel: "canonical", href: "https://vaich.ir" }],
  }),
  loader: async () => await getLiveSiteConfigFn(),
  headers: () => ({
    "Cache-Control": "no-store, no-cache, must-revalidate",
  }),
  component: Home,
});

function HeroSlider({
  heroSlides,
  promoBanner,
}: {
  heroSlides?: HeroSlide[];
  promoBanner?: PromoBannerConfig;
}) {
  const slides = useMemo(() => {
    const active = (heroSlides && heroSlides.length > 0 ? heroSlides : DEFAULT_HERO_SLIDES).filter(
      (s) => s.active !== false,
    );
    if (active.length === 0) return DEFAULT_HERO_SLIDES;
    if (promoBanner?.imageUrl && active[0] && promoBanner.imageUrl !== "/promo-banner.webp" && promoBanner.imageUrl !== "/hero-ai.webp") {
      return [
        {
          ...active[0],
          imageUrl: promoBanner.imageUrl,
          linkUrl: promoBanner.linkUrl || active[0].linkUrl,
          title: promoBanner.altText || active[0].title,
        },
        ...active.slice(1),
      ];
    }
    return active;
  }, [heroSlides, promoBanner]);

  const [currentIdx, setCurrentIdx] = useState(0);
  const [paused, setPaused] = useState(false);
  const touchStartX = useRef<number | null>(null);

  // Preload all slide images immediately so slide transitions are 100% instant and synchronized
  useEffect(() => {
    if (typeof window === "undefined") return;
    slides.forEach((s) => {
      if (!s.imageUrl) return;
      const img = new Image();
      img.src = s.imageUrl;
    });
  }, [slides]);

  useEffect(() => {
    if (slides.length <= 1 || paused) return;
    const timer = setInterval(() => {
      setCurrentIdx((prev) => (prev + 1) % slides.length);
    }, 5500);
    return () => clearInterval(timer);
  }, [slides.length, paused]);

  const activeSlide = slides[currentIdx % slides.length] || slides[0];
  const goNext = () => {
    setPaused(true);
    setCurrentIdx((prev) => (prev + 1) % slides.length);
  };
  const goPrev = () => {
    setPaused(true);
    setCurrentIdx((prev) => (prev - 1 + slides.length) % slides.length);
  };

  const handleTouchStart = (e: TouchEvent) => {
    touchStartX.current = e.touches[0]?.clientX ?? null;
    setPaused(true);
  };
  const handleTouchEnd = (e: TouchEvent) => {
    if (touchStartX.current === null) return;
    const diff = (e.changedTouches[0]?.clientX ?? touchStartX.current) - touchStartX.current;
    if (Math.abs(diff) > 40) {
      if (diff > 0) goNext();
      else goPrev();
    }
    touchStartX.current = null;
  };

  const targetHref = activeSlide.linkUrl?.trim() || "/products/vaich-life-planner";
  const isExternal = /^https?:\/\//i.test(targetHref);
  const isHashTarget = targetHref.startsWith("#");

  const handleHashScroll = () => {
    const id = targetHref.slice(1);
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  return (
    <section
      aria-label="بنر ویژه فروشگاه وایچ"
      className="mx-auto max-w-6xl px-3.5 pt-2.5 pb-2 sm:px-6 sm:pt-4 sm:pb-3"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      <div className="vaich-light-sweep relative overflow-hidden rounded-2xl sm:rounded-3xl border border-white/15 bg-linear-to-bl from-[#0b1126] via-[#080d1e] to-[#050814] text-white shadow-2xl sm:min-h-[270px] lg:min-h-[305px] flex flex-col justify-between">
        {/* Desktop Full-Bleed Preloaded Stacked Images (0ms synced switch, zero overlap with right-side text) */}
        <div className="hidden sm:block pointer-events-none absolute inset-0">
          {slides.map((s, idx) => (
            <img
              key={s.id || idx}
              src={s.imageUrl || "/images/banners/life-planner-hero-3d.webp"}
              alt={s.title}
              width={1600}
              height={620}
              loading="eager"
              fetchPriority={idx === 0 ? "high" : "auto"}
              decoding="sync"
              className={cn(
                "absolute inset-0 h-full w-full object-cover object-left transition-opacity duration-300 ease-out",
                idx === currentIdx ? "opacity-100" : "opacity-0",
              )}
            />
          ))}
        </div>

        {/* Mobile Dedicated Artwork Strip (100% separated from text — zero letter overlap!) */}
        <div className="sm:hidden relative h-[132px] w-full overflow-hidden bg-[#060917] border-b border-white/10">
          {slides.map((s, idx) => (
            <img
              key={`mob-${s.id || idx}`}
              src={s.imageUrl || "/images/banners/life-planner-hero-3d.webp"}
              alt={s.title}
              width={800}
              height={310}
              loading="eager"
              fetchPriority={idx === 0 ? "high" : "auto"}
              decoding="sync"
              className={cn(
                "absolute inset-0 h-full w-full object-cover object-left transition-opacity duration-300 ease-out",
                idx === currentIdx ? "opacity-100" : "opacity-0",
              )}
            />
          ))}
        </div>

        {/* Subtle Top Edge Highlight */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-px bg-linear-to-r from-transparent via-indigo-300/35 to-transparent"
        />

        {/* Content & Working CTA Layer (z-30, pointer-events-auto) */}
        <div className="relative z-30 flex-1 flex items-center px-4 pt-3 pb-2.5 sm:px-9 sm:py-7">
          <div className="w-full sm:max-w-[46%] space-y-2 sm:space-y-3 text-right">
            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
              {activeSlide.badgeText && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 backdrop-blur-md border border-white/20 px-2.5 py-0.5 text-[10px] sm:text-xs font-semibold text-sky-100 shadow-xs">
                  <Sparkles className="h-3 w-3 text-indigo-300 shrink-0" />
                  <span>{activeSlide.badgeText}</span>
                </span>
              )}
              {activeSlide.priceText && (
                <span className="inline-flex items-center rounded-full bg-indigo-500/25 backdrop-blur-md border border-indigo-300/40 px-2.5 py-0.5 text-[10px] sm:text-xs font-extrabold text-white shadow-xs">
                  {activeSlide.priceText}
                </span>
              )}
            </div>

            <h1 className="text-base sm:text-2xl lg:text-[1.95rem] font-black leading-snug text-white tracking-tight drop-shadow-[0_2px_10px_rgba(0,0,0,0.55)]">
              {activeSlide.title}
            </h1>

            {activeSlide.subtitle && (
              <p className="text-xs sm:text-sm text-slate-200/90 leading-5 sm:leading-6 max-w-lg line-clamp-2 drop-shadow-[0_1px_6px_rgba(0,0,0,0.45)]">
                {activeSlide.subtitle}
              </p>
            )}

            <div className="pt-0.5 sm:pt-1.5 flex items-center gap-2">
              {isExternal ? (
                <a
                  href={targetHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="pointer-events-auto relative z-30 inline-flex items-center gap-1.5 rounded-xl sm:rounded-full bg-white text-slate-950 hover:bg-indigo-50 px-4 py-2 sm:px-6 sm:py-2.5 text-xs sm:text-sm font-black shadow-xl transition-transform hover:scale-[1.02] active:scale-95 cursor-pointer"
                >
                  <span>{activeSlide.ctaLabel || "مشاهده و خرید"}</span>
                  <ArrowLeft className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                </a>
              ) : isHashTarget ? (
                <button
                  type="button"
                  onClick={handleHashScroll}
                  className="pointer-events-auto relative z-30 inline-flex items-center gap-1.5 rounded-xl sm:rounded-full bg-white text-slate-950 hover:bg-indigo-50 px-4 py-2 sm:px-6 sm:py-2.5 text-xs sm:text-sm font-black shadow-xl transition-transform hover:scale-[1.02] active:scale-95 cursor-pointer"
                >
                  <span>{activeSlide.ctaLabel || "انتخاب و خرید اشتراک"}</span>
                  <ArrowLeft className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                </button>
              ) : (
                <Link
                  to={targetHref as any}
                  preload="intent"
                  className="pointer-events-auto relative z-30 inline-flex items-center gap-1.5 rounded-xl sm:rounded-full bg-white text-slate-950 hover:bg-indigo-50 px-4 py-2 sm:px-6 sm:py-2.5 text-xs sm:text-sm font-black shadow-xl transition-transform hover:scale-[1.02] active:scale-95 cursor-pointer"
                >
                  <span>{activeSlide.ctaLabel || "مشاهده و خرید پلنر"}</span>
                  <ArrowLeft className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                </Link>
              )}
            </div>
          </div>
        </div>

        {/* Slider Navigation Arrows & Pagination Dots */}
        {slides.length > 1 && (
          <div className="relative z-30 flex items-center justify-between px-4 pb-2.5 sm:px-9 sm:pb-3.5">
            <div className="flex items-center gap-1.5">
              {slides.map((s, idx) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => {
                    setPaused(true);
                    setCurrentIdx(idx);
                  }}
                  aria-label={`اسلاید ${idx + 1}`}
                  className={cn(
                    "h-1.5 rounded-full transition-all cursor-pointer",
                    idx === currentIdx ? "w-6 bg-white" : "w-2 bg-white/40 hover:bg-white/75",
                  )}
                />
              ))}
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={goPrev}
                aria-label="اسلاید قبلی"
                className="grid h-7 w-7 place-items-center rounded-full bg-black/50 backdrop-blur-md hover:bg-white/25 text-white border border-white/20 transition-colors cursor-pointer"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={goNext}
                aria-label="اسلاید بعدی"
                className="grid h-7 w-7 place-items-center rounded-full bg-black/50 backdrop-blur-md hover:bg-white/25 text-white border border-white/20 transition-colors cursor-pointer"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

// Quick Access Bar
const QUICK_ORDER_PRIORITY: Record<string, number> = {
  "chatgpt-plus": 1,
  claude: 2,
  gemini: 3,
  "gemini-plus": 4,
  "super-grok": 5,
  "higgsfield-ai": 6,
  "gemini-pro": 7,
  "telegram-premium": 8,
  "telegram-stars": 9,
  "canva-pro": 10,
  "capcut-pro": 11,
  netflix: 12,
  spotify: 13,
  "vaich-life-planner": 14,
  "vaich-study-planner": 15,
};

function getQuickAccessName(p: Product): string {
  if (p.slug === "vaich-life-planner") return "پلنر لایف‌استایل";
  if (p.slug === "vaich-study-planner") return "پلنر تحصیلی";
  if (p.slug === "gemini") return "جمنای دوماهه";
  if (p.slug === "gemini-plus") return "Gemini Plus";
  if (p.slug === "gemini-pro") return "جمنای ۱۸ ماهه";
  if (p.slug === "chatgpt-plus") return "ChatGPT Plus";
  if (p.slug === "claude") return "Claude Pro";
  if (p.slug === "super-grok") return "Super Grok";
  if (p.slug === "higgsfield-ai") return "Higgsfield AI";
  if (p.slug === "telegram-premium") return "تلگرام پرمیوم";
  if (p.slug === "telegram-stars") return "استارز تلگرام";
  if (p.slug === "canva-pro") return "کانوا پرو";
  if (p.slug === "capcut-pro") return "CapCut Pro";
  if (p.slug === "netflix") return "Netflix";
  if (p.slug === "spotify") return "Spotify";
  return p.name.replace(/^اشتراک\s+/i, "");
}

function QuickAccessBar({ products }: { products?: Product[] }) {
  const displayItems = useMemo(() => {
    if (!products || products.length === 0) return [];
    return [...products].sort((a, b) => {
      const prioA = QUICK_ORDER_PRIORITY[a.slug] ?? 999;
      const prioB = QUICK_ORDER_PRIORITY[b.slug] ?? 999;
      return prioA - prioB;
    });
  }, [products]);

  if (displayItems.length === 0) return null;

  return (
    <section aria-label="دسترسی سریع به سرویس‌ها" className="mx-auto max-w-6xl px-3.5 pt-2 pb-3 sm:px-6 sm:pt-3 sm:pb-4">
      <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none snap-x snap-proximity justify-start">
        {displayItems.map((p) => {
          const logo = getProductLogo(p.slug, p.iconUrl) || p.iconUrl || "/vaich-logo.png";
          const shortName = getQuickAccessName(p);
          const isCover = p.imageFit === "cover" || p.slug.includes("planner");

          return (
            <Link
              key={p.slug}
              to="/products/$slug"
              params={{ slug: p.slug }}
              preload="intent"
              className="group flex items-center gap-2 shrink-0 snap-start px-2.5 py-1.5 sm:px-3 sm:py-2 rounded-2xl border border-border/80 dark:border-white/10 bg-card/85 dark:bg-[#0f1526]/90 hover:border-primary/50 hover:shadow-md transition-all active:scale-95 focus:outline-none"
            >
              <div
                className={cn(
                  "flex h-7 w-7 sm:h-8 sm:w-8 shrink-0 items-center justify-center rounded-xl border border-border/70 bg-secondary/80 overflow-hidden",
                  isCover ? "p-0" : "p-1",
                )}
              >
                <img
                  src={logo}
                  alt={p.name}
                  width={32}
                  height={32}
                  loading="eager"
                  className={cn("h-full w-full rounded-lg", isCover ? "object-cover" : "object-contain")}
                />
              </div>
              <span className="text-[11px] sm:text-xs font-bold text-foreground group-hover:text-primary transition-colors whitespace-nowrap">
                {shortName}
              </span>
            </Link>
          );
        })}
      </div>
    </section>
  );
}

function RevealOnScroll({ children, className }: { children: React.ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined" || !("IntersectionObserver" in window)) {
      setVisible(true);
      return;
    }
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.top < window.innerHeight * 0.95) {
      setVisible(true);
      return;
    }
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setVisible(true);
          obs.disconnect();
        }
      },
      { threshold: 0.08, rootMargin: "0px 0px -24px 0px" },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  return (
    <div ref={ref} className={cn("vaich-reveal", visible && "is-visible", className)}>
      {children}
    </div>
  );
}

function ProductRowSection({
  row,
  products,
  deferPaint = false,
}: {
  row: ProductCategoryRow;
  products: Product[];
  layout?: LayoutMode;
  deferPaint?: boolean;
}) {
  const carouselRef = useRef<HTMLDivElement>(null);
  const isPausedRef = useRef(false);
  const posRef = useRef(0);
  const resumeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Only loop & auto-scroll when a row has more than 4 products; <= 4 stays static with exact original cards
  const repeatCount = products.length > 4 ? 2 : 1;
  const loopedProducts = useMemo(() => {
    if (repeatCount === 1) return products;
    const out: Product[] = [];
    for (let r = 0; r < repeatCount; r++) {
      out.push(...products);
    }
    return out;
  }, [products, repeatCount]);

  // Continuous 60fps GPU-friendly seamless RTL infinite loop using JS float accumulator (immune to HiDPI scrollLeft rounding)
  useEffect(() => {
    if (repeatCount === 1 || typeof window === "undefined") return;

    let rafId = 0;
    let lastTime = performance.now();
    const speedPxPerSec = 48; // Smooth, clearly visible continuous store pace

    const tick = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.1);
      lastTime = now;

      const el = carouselRef.current;
      if (el) {
        const gapPx = window.innerWidth >= 640 ? 20 : 12;
        const segmentWidth = (el.scrollWidth + gapPx) / repeatCount;
        if (segmentWidth > el.clientWidth * 0.45) {
          if (!isPausedRef.current) {
            posRef.current += speedPxPerSec * dt;
            if (posRef.current >= segmentWidth) {
              posRef.current -= segmentWidth;
            }
            el.scrollLeft = -posRef.current;
          } else {
            posRef.current = Math.abs(el.scrollLeft) % segmentWidth;
          }
        }
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [repeatCount, products.length]);

  const pauseTemporarily = (delayMs = 1800) => {
    isPausedRef.current = true;
    if (resumeTimerRef.current) clearTimeout(resumeTimerRef.current);
    resumeTimerRef.current = setTimeout(() => {
      const el = carouselRef.current;
      if (el && repeatCount > 1) {
        const gapPx = window.innerWidth >= 640 ? 20 : 12;
        const segmentWidth = (el.scrollWidth + gapPx) / repeatCount;
        if (segmentWidth > 0) {
          posRef.current = Math.abs(el.scrollLeft) % segmentWidth;
        }
      }
      isPausedRef.current = false;
    }, delayMs);
  };

  useEffect(() => {
    return () => {
      if (resumeTimerRef.current) clearTimeout(resumeTimerRef.current);
    };
  }, []);

  const scrollCarousel = (direction: "left" | "right") => {
    if (!carouselRef.current) return;
    pauseTemporarily(2200);
    const el = carouselRef.current;
    const isMobile = typeof window !== "undefined" && window.innerWidth < 640;
    const step = isMobile ? 220 : 340;
    const gapPx = isMobile ? 12 : 20;
    const segmentWidth = repeatCount > 1 ? (el.scrollWidth + gapPx) / repeatCount : 0;
    if (repeatCount > 1 && segmentWidth > 0 && direction === "right" && Math.abs(el.scrollLeft) < step) {
      el.scrollLeft -= segmentWidth;
    }
    const delta = direction === "left" ? -step : step;
    el.scrollBy({ left: delta, behavior: "smooth" });
  };

  if (products.length === 0) return null;

  return (
    <section
      id={row.id}
      style={deferPaint ? { contentVisibility: "auto", containIntrinsicSize: "380px" } : undefined}
      className="relative scroll-mt-20 sm:scroll-mt-24 mx-auto max-w-6xl px-3.5 py-4 sm:px-6 sm:py-6"
    >
      {/* Title & Working RTL Navigation Arrows Header */}
      <div className="flex items-center justify-between gap-3 mb-3 sm:mb-4">
        <div>
          <h2 className="text-base sm:text-xl font-black text-foreground flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-primary" />
            <span>{row.title}</span>
          </h2>
          {row.subtitle && (
            <p className="mt-0.5 text-[11px] sm:text-xs text-muted-foreground font-medium">{row.subtitle}</p>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {products.length >= 2 && (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => scrollCarousel("right")}
                aria-label="محصول قبلی"
                title="مشاهده موارد قبلی"
                className="grid h-8 w-8 sm:h-9 sm:w-9 place-items-center rounded-xl border border-border dark:border-white/15 bg-card text-foreground hover:border-primary hover:text-primary active:scale-95 transition-all cursor-pointer shadow-xs"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => scrollCarousel("left")}
                aria-label="محصول بعدی"
                title="مشاهده موارد بعدی"
                className="grid h-8 w-8 sm:h-9 sm:w-9 place-items-center rounded-xl border border-border dark:border-white/15 bg-card text-foreground hover:border-primary hover:text-primary active:scale-95 transition-all cursor-pointer shadow-xs"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
            </div>
          )}
          <Link
            to="/products"
            className="hidden sm:inline-flex items-center gap-1 rounded-xl border border-border/80 bg-card/80 px-3 py-1.5 text-xs font-bold text-foreground hover:border-primary hover:text-primary transition-colors"
          >
            <span>مشاهده همه</span>
            <ArrowLeft className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>

      {/* Seamless Infinite Horizontal Carousel: 2.2-2.4 cards on Mobile (375px), 4 cards on Desktop (1440px) */}
      <div
        ref={carouselRef}
        dir="rtl"
        onMouseEnter={() => {
          isPausedRef.current = true;
        }}
        onMouseLeave={() => {
          isPausedRef.current = false;
        }}
        onPointerDown={() => pauseTemporarily(2200)}
        onTouchStart={() => pauseTemporarily(2200)}
        onWheel={() => pauseTemporarily(2000)}
        style={{ overflowAnchor: "none", WebkitOverflowScrolling: "touch" }}
        className="flex gap-3 sm:gap-5 overflow-x-auto py-1.5 scrollbar-none overscroll-x-contain"
      >
        {loopedProducts.map((p, idx) => (
          <ProductCard key={`${p.slug}-${idx}`} product={p} variant="carousel" eager={idx < 4 && !deferPaint} />
        ))}
      </div>
    </section>
  );
}

function FourColumnTrustBar() {
  const items = [
    {
      icon: <ShieldCheck className="h-5 w-5 text-emerald-500" />,
      title: "نماد اعتماد رسمی",
      sub: "دارای نماد ترب و ایمالز",
    },
    {
      icon: <CreditCard className="h-5 w-5 text-blue-500" />,
      title: "پرداخت امن و شفاف",
      sub: "تضمین اصالت و بازگشت وجه",
    },
    {
      icon: <Zap className="h-5 w-5 text-amber-500" />,
      title: "تحویل آنی و خودکار",
      sub: "فعال‌سازی سریع روی ایمیل شخصی",
    },
    {
      icon: <Headphones className="h-5 w-5 text-purple-500" />,
      title: "پشتیبانی ۲۴ ساعته آنلاین فارسی",
      sub: "تلگرام، واتساپ و چت آنلاین",
    },
  ];

  return (
    <RevealOnScroll>
      <section aria-label="تضمین‌های فروشگاه وایچ" className="mx-auto max-w-6xl px-3.5 py-4 sm:px-6 sm:py-6">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4">
          {items.map((item) => (
            <div
              key={item.title}
              className="flex flex-col sm:flex-row items-center sm:items-center text-center sm:text-right gap-2 sm:gap-3 rounded-2xl border border-border/80 dark:border-white/10 bg-card/90 dark:bg-[#0f1526]/90 p-3 sm:p-4 shadow-xs"
            >
              <div className="grid h-9 w-9 sm:h-10 sm:w-10 shrink-0 place-items-center rounded-xl bg-secondary/80 dark:bg-white/[0.06] border border-border/60 dark:border-white/10">
                {item.icon}
              </div>
              <div className="min-w-0 w-full">
                <div className="text-[11.5px] sm:text-sm font-black text-foreground leading-snug">{item.title}</div>
                <div className="text-[10.5px] sm:text-xs text-muted-foreground leading-relaxed mt-0.5">{item.sub}</div>
              </div>
            </div>
          ))}
        </div>
      </section>
    </RevealOnScroll>
  );
}

function Home() {
  const initialConfig = Route.useLoaderData();
  const [searchQuery, setSearchQuery] = useState("");
  const [activeTab, setActiveTab] = useState("all");
  const { products, rows, layout, promoBanner, heroSlides } = useDynamicProducts(initialConfig);

  useEffect(() => {
    const handleHeaderSearch = (event: Event) => {
      const customEvent = event as CustomEvent<string>;
      setSearchQuery(customEvent.detail || "");
    };
    window.addEventListener("header-search", handleHeaderSearch);
    return () => window.removeEventListener("header-search", handleHeaderSearch);
  }, []);

  useEffect(() => {
    if (typeof window !== "undefined") {
      if (window.location.hash && window.location.hash.includes("planner")) {
        window.history.replaceState(null, "", window.location.pathname + window.location.search);
        window.scrollTo(0, 0);
      }
    }
  }, []);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return products;
    return products.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        (p.service && p.service.toLowerCase().includes(q)) ||
        (p.description && p.description.toLowerCase().includes(q)) ||
        (p.duration && p.duration.toLowerCase().includes(q)),
    );
  }, [products, searchQuery]);

  const sortedRows = useMemo(() => {
    const orderPriority: Record<string, number> = {
      ai: 1,
      "premium-apps": 2,
      "row-mvampt3r": 3,
    };
    return [...rows].sort((a, b) => (orderPriority[a.id] ?? 99) - (orderPriority[b.id] ?? 99));
  }, [rows]);

  const categoryTabs = useMemo(() => {
    const aiCount = products.filter((p) => p.categoryId === "ai").length;
    const premiumCount = products.filter((p) => p.categoryId === "premium-apps").length;
    const plannerCount = products.filter((p) => p.categoryId === "row-mvampt3r" || p.slug.includes("planner")).length;
    return [
      { id: "all", label: "همه محصولات", count: products.length },
      { id: "ai", label: "اشتراک‌های هوش مصنوعی", count: aiCount },
      { id: "premium-apps", label: "تلگرام، طراحی و سرگرمی", count: premiumCount },
      { id: "row-mvampt3r", label: "پلنرهای دیجیتال", count: plannerCount },
    ];
  }, [products]);

  const tabFilteredProducts = useMemo(() => {
    if (activeTab === "all") return filteredProducts;
    return filteredProducts
      .filter((p) => (p.categoryId ? p.categoryId === activeTab : false))
      .sort((a, b) => (a.inStock === false ? 1 : 0) - (b.inStock === false ? 1 : 0));
  }, [filteredProducts, activeTab]);

  const isSearching = Boolean(searchQuery.trim());

  return (
    <>
      {/* 1. Full-Width 3D Animated Hero Banner Slider (Mobile + Desktop + /admin controlled) */}
      <HeroSlider heroSlides={heroSlides} promoBanner={promoBanner} />

      {/* 2. Quick-Access Product Pills */}
      {!isSearching && <QuickAccessBar products={products} />}

      {/* 3. Compact Category Filter Pills with Item Counts */}
      {!isSearching && (
        <div className="mx-auto max-w-6xl px-3.5 sm:px-6 pt-1 pb-2">
          <div className="flex items-center gap-1.5 sm:gap-2 overflow-x-auto pb-1 scrollbar-none">
            {categoryTabs.map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={cn(
                    "shrink-0 inline-flex items-center gap-1.5 rounded-full px-3 sm:px-4 py-1.5 text-[11px] sm:text-xs font-bold transition-all cursor-pointer border",
                    isActive
                      ? "bg-primary text-primary-foreground border-primary shadow-sm shadow-primary/25"
                      : "bg-card/85 dark:bg-white/[0.04] text-muted-foreground border-border/80 dark:border-white/10 hover:text-foreground hover:border-primary/40",
                  )}
                >
                  <span>{tab.label}</span>
                  <span
                    className={cn(
                      "rounded-full px-1.5 py-0.5 text-[10px] font-black",
                      isActive ? "bg-white/20 text-white" : "bg-secondary text-foreground",
                    )}
                  >
                    {toPersianDigits(tab.count)}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* 4. Product Carousels / Search / Filtered Grid */}
      {isSearching ? (
        <Section
          id="search-results"
          title="نتایج جستجو"
          subtitle={`نمایش اشتراک‌های مربوط به «${searchQuery}»`}
        >
          {filteredProducts.length > 0 ? (
            <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2.5 sm:gap-5 py-4">
              {filteredProducts.map((p) => (
                <ProductCard key={p.slug} product={p} />
              ))}
            </div>
          ) : (
            <div className="rounded-3xl border border-border/60 bg-card/40 p-8 text-center">
              <p className="text-sm text-muted-foreground">
                هیچ اشتراکی مطابق با عبارت «{searchQuery}» پیدا نشد.
              </p>
            </div>
          )}
        </Section>
      ) : activeTab !== "all" ? (
        <section className="mx-auto max-w-6xl px-3.5 py-4 sm:px-6 sm:py-6">
          <div className="grid grid-cols-2 gap-2.5 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
            {tabFilteredProducts.map((p, idx) => (
              <ProductCard key={p.slug} product={p} eager={idx < 4} />
            ))}
          </div>
        </section>
      ) : (
        sortedRows.map((row, index) => {
          const rowProducts = filteredProducts
            .filter((p) => (p.categoryId ? p.categoryId === row.id : index === 0))
            .sort((a, b) => (a.inStock === false ? 1 : 0) - (b.inStock === false ? 1 : 0));
          return (
            <ProductRowSection
              key={row.id}
              row={row}
              products={rowProducts}
              layout={layout}
              deferPaint={index >= 1}
            />
          );
        })
      )}

      {/* 5. Clean 4-Column Horizontal Trust Bar (bodocp.com style) */}
      <FourColumnTrustBar />

      {/* 6. Magazine & Articles */}
      <Suspense fallback={<div className="h-16 py-4" />}>
        <BlogSection />
      </Suspense>

      {/* 7. How to Buy in 3 Steps */}
      <Suspense fallback={<div className="h-16 py-4" />}>
        <HowItWorks />
      </Suspense>

      {/* 8. Why VAICH */}
      <Suspense fallback={<div className="h-16 py-4" />}>
        <Features />
      </Suspense>

      {/* 9. FAQ */}
      <Suspense fallback={<div className="h-16 py-4" />}>
        <Faq />
      </Suspense>

      {/* 10. Support CTA */}
      <Suspense fallback={<div className="h-16 py-4" />}>
        <SupportCta />
      </Suspense>
    </>
  );
}
