import { getProductCardTitle } from "@/lib/product-card-title";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Fragment, useEffect, useState, useRef, useMemo, lazy, Suspense, type TouchEvent } from "react";
import { Section } from "@/components/layout/Section";
import { ProductCard } from "@/components/product/ProductCard";
import { getProductLogo, isSquareStorefrontLogo } from "@/components/brand/ServiceIcon";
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
import { getStorefrontCatalogConfig } from "@/lib/site-config.server";
import { ArrowLeft, ChevronLeft, ChevronRight, ShieldCheck, Award, Zap, Headphones, Sparkles } from "lucide-react";

// Code splitting below-the-fold landing page sections for high Lighthouse Performance
const BlogSection = lazy(() => import("@/components/sections/BlogSection").then((m) => ({ default: m.BlogSection })));
const Features = lazy(() => import("@/components/sections/Features").then((m) => ({ default: m.Features })));
const HowItWorks = lazy(() => import("@/components/sections/HowItWorks").then((m) => ({ default: m.HowItWorks })));
const Faq = lazy(() => import("@/components/sections/Faq").then((m) => ({ default: m.Faq })));
const SupportCta = lazy(() => import("@/components/sections/SupportCta").then((m) => ({ default: m.SupportCta })));

const mobileHeroImages = new Map([
  ["/images/banners/life-planner-hero-3d.webp", { mobile: "/images/banners/life-planner-hero-3d-mobile.webp", height: 620 }],
  ["/images/banners/ai-pedestal-hero-3d.webp", { mobile: "/images/banners/ai-pedestal-hero-3d-mobile.webp", height: 680 }],
]);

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
      { property: "og:url", content: "https://vaich.ir/" },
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
    links: [{ rel: "canonical", href: "https://vaich.ir/" }],
  }),
  loader: async () => await getStorefrontCatalogConfig(),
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

  const activeIdx = currentIdx % slides.length;
  const [visitedSlides, setVisitedSlides] = useState<Set<number>>(() => new Set([0]));
  useEffect(() => {
    setVisitedSlides((visited) => visited.has(activeIdx) ? visited : new Set([...visited, activeIdx]));
  }, [activeIdx]);

  useEffect(() => {
    if (slides.length <= 1 || paused) return;
    const timer = setInterval(() => {
      setCurrentIdx((prev) => (prev + 1) % slides.length);
    }, 5500);
    return () => clearInterval(timer);
  }, [slides.length, paused]);

  const activeSlide = slides[activeIdx] || slides[0];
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
      <div className="vaich-light-sweep relative overflow-hidden rounded-2xl sm:rounded-3xl border border-white/15 bg-[#070b1a] text-white shadow-2xl min-h-[148px] sm:min-h-[255px] lg:min-h-[295px] flex flex-col justify-between">
        {/* Hero artwork: occupies left half cleanly on mobile so zero text overlaps artwork, full-bleed on desktop */}
        <div className="pointer-events-none absolute inset-y-0 left-0 w-[50%] sm:w-full sm:inset-0 overflow-hidden">
          {slides.map((s, idx) => {
            if (idx !== activeIdx && !visitedSlides.has(idx)) return null;
            const imageUrl = s.imageUrl || "/images/banners/life-planner-hero-3d.webp";
            const responsiveHero = mobileHeroImages.get(imageUrl);
            const image = (
              <img
                src={imageUrl}
                alt={s.title}
                width={1600}
                height={responsiveHero?.height ?? 620}
                loading="eager"
                fetchPriority={idx === 0 ? "high" : "auto"}
                decoding="async"
                aria-hidden={idx !== activeIdx}
                className={cn(
                  "absolute inset-0 h-full w-full object-cover object-left transition-opacity duration-500",
                  idx === activeIdx ? "opacity-100" : "opacity-0",
                )}
              />
            );
            if (!responsiveHero) return <Fragment key={s.id || idx}>{image}</Fragment>;
            return (
              <picture key={s.id || idx}>
                {idx === 0 && (
                  <>
                    <link rel="preload" as="image" href={responsiveHero.mobile} media="(width < 640px)" fetchPriority="high" />
                    <link rel="preload" as="image" href={imageUrl} media="(width >= 640px)" fetchPriority="high" />
                  </>
                )}
                <source media="(width < 640px)" srcSet={responsiveHero.mobile} />
                {image}
              </picture>
            );
          })}
          {/* Subtle feather edge blending into the dark background behind right-side text */}
          <div
            aria-hidden="true"
            className="absolute inset-y-0 right-0 w-10 sm:w-[48%] bg-linear-to-l from-[#070b1a] via-[#070b1a]/80 sm:via-[#070b1a]/35 to-transparent"
          />
        </div>

        {/* Subtle Top Edge Highlight */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-px bg-linear-to-r from-transparent via-white/25 to-transparent"
        />

        {/* Content & Working CTA Layer (z-30, constrained right half on mobile for zero artwork overlap) */}
        <div className="relative z-30 flex-1 flex items-center px-3 pt-2.5 pb-1.5 sm:px-9 sm:py-7">
          <div className="w-[54%] sm:w-full sm:max-w-[48%] space-y-1.5 sm:space-y-2.5 text-right">
            <div className="flex flex-wrap items-center gap-1 sm:gap-2">
              {activeSlide.badgeText && (
                <span className="inline-flex items-center gap-1 rounded-full bg-white/10 backdrop-blur-md border border-white/15 px-2 py-0.5 text-[8.5px] sm:text-xs font-semibold text-slate-100">
                  <Sparkles className="h-2.5 w-2.5 sm:h-3 sm:w-3 text-indigo-300 shrink-0" />
                  <span className="truncate max-w-[140px] sm:max-w-none">{activeSlide.badgeText}</span>
                </span>
              )}
              {activeSlide.priceText && (
                <span className="inline-flex items-center rounded-full bg-indigo-500/20 backdrop-blur-md border border-indigo-300/30 px-2 py-0.5 text-[8.5px] sm:text-xs font-bold text-indigo-100">
                  {activeSlide.priceText}
                </span>
              )}
            </div>

            <p className="text-[13px] xs:text-[14px] sm:text-2xl lg:text-[2rem] font-black leading-[1.35] sm:leading-snug text-white tracking-tight">
              {activeSlide.title}
            </p>

            {activeSlide.subtitle && (
              <p className="hidden sm:line-clamp-2 text-sm text-slate-200/95 leading-6 max-w-lg">
                {activeSlide.subtitle}
              </p>
            )}

            <div className="pt-0.5 sm:pt-1.5 flex items-center gap-2">
              {isExternal ? (
                <a
                  href={targetHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="pointer-events-auto relative z-30 inline-flex items-center gap-1.5 rounded-xl sm:rounded-full bg-white text-slate-950 hover:bg-slate-100 px-4 py-2 sm:px-6 sm:py-2.5 text-xs sm:text-sm font-black shadow-xl transition-transform hover:scale-[1.02] active:scale-95 cursor-pointer"
                >
                  <span>{activeSlide.ctaLabel || "مشاهده و خرید"}</span>
                  <ArrowLeft className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                </a>
              ) : isHashTarget ? (
                <button
                  type="button"
                  onClick={handleHashScroll}
                  className="pointer-events-auto relative z-30 inline-flex items-center gap-1.5 rounded-xl sm:rounded-full bg-white text-slate-950 hover:bg-slate-100 px-4 py-2 sm:px-6 sm:py-2.5 text-xs sm:text-sm font-black shadow-xl transition-transform hover:scale-[1.02] active:scale-95 cursor-pointer"
                >
                  <span>{activeSlide.ctaLabel || "انتخاب و خرید اشتراک"}</span>
                  <ArrowLeft className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                </button>
              ) : (
                <Link
                  to={targetHref as any}
                  preload="intent"
                  className="pointer-events-auto relative z-30 inline-flex items-center gap-1.5 rounded-xl sm:rounded-full bg-white text-slate-950 hover:bg-slate-100 px-4 py-2 sm:px-6 sm:py-2.5 text-xs sm:text-sm font-black shadow-xl transition-transform hover:scale-[1.02] active:scale-95 cursor-pointer"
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
  gemini: 2,
  claude: 3,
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
    <nav aria-label="دسترسی سریع به سرویس‌ها" className="mx-auto max-w-6xl px-3.5 pt-2 pb-3 sm:px-6 sm:pt-3 sm:pb-4">
      <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none snap-x snap-proximity justify-start">
        {displayItems.map((p) => {
          const logo = getProductLogo(p.slug, p.iconUrl) || p.iconUrl || "/vaich-logo.png";
          const shortName = getQuickAccessName(p);
          const isCover = p.imageFit === "cover" || p.slug.includes("planner") || isSquareStorefrontLogo(logo);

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
                  alt=""
                  width={32}
                  height={32}
                  loading="lazy"
                  decoding="async"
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
    </nav>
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
  const pauseUntilRef = useRef(0);
  const isHoveredRef = useRef(false);
  const isVisibleRef = useRef(true);
  const [canScroll, setCanScroll] = useState(false);

  // Check dynamically whether the row actually overflows current viewport width
  // (e.g. 2 planners stay completely static; >2 mobile / >4 desktop scroll smoothly)
  useEffect(() => {
    const el = carouselRef.current;
    if (!el) return;
    const checkOverflow = () => {
      setCanScroll(el.scrollWidth - el.clientWidth > 8);
    };
    checkOverflow();
    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== "undefined") {
      ro = new ResizeObserver(checkOverflow);
      ro.observe(el);
    }
    window.addEventListener("resize", checkOverflow);
    return () => {
      if (ro) ro.disconnect();
      window.removeEventListener("resize", checkOverflow);
    };
  }, [products.length]);

  // Pause auto-scroll automatically when carousel is scrolled out of view
  useEffect(() => {
    const el = carouselRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const obs = new IntersectionObserver(
      (entries) => {
        isVisibleRef.current = entries.some((e) => e.isIntersecting);
      },
      { threshold: 0.15 },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  // bodocp-style standard conditional auto-scroll (moves 1 card smoothly, pauses on hover/touch & resumes)
  useEffect(() => {
    if (!canScroll) return;
    const interval = setInterval(() => {
      const el = carouselRef.current;
      if (!el || !isVisibleRef.current || isHoveredRef.current || document.hidden) return;
      if (Date.now() < pauseUntilRef.current) return;

      const maxScroll = el.scrollWidth - el.clientWidth;
      if (maxScroll <= 8) return;

      const firstCard = el.firstElementChild as HTMLElement | null;
      const gapPx = window.innerWidth >= 640 ? 20 : 12;
      const step = firstCard ? firstCard.offsetWidth + gapPx : window.innerWidth < 640 ? 185 : 290;
      const currentAbs = Math.abs(el.scrollLeft);

      if (currentAbs >= maxScroll - 8) {
        el.scrollTo({ left: 0, behavior: "smooth" });
      } else {
        el.scrollBy({ left: -step, behavior: "smooth" });
      }
    }, 3200);
    return () => clearInterval(interval);
  }, [canScroll, products.length]);

  const pauseTemporarily = (ms = 4500) => {
    pauseUntilRef.current = Date.now() + ms;
  };

  const scrollCarousel = (direction: "left" | "right") => {
    if (!carouselRef.current) return;
    pauseTemporarily(5000);
    const el = carouselRef.current;
    const firstCard = el.firstElementChild as HTMLElement | null;
    const isMobile = typeof window !== "undefined" && window.innerWidth < 640;
    const gapPx = isMobile ? 12 : 20;
    const step = firstCard ? firstCard.offsetWidth + gapPx : isMobile ? 220 : 340;
    const delta = direction === "left" ? -step : step;
    el.scrollBy({ left: delta, behavior: "smooth" });
  };

  if (products.length === 0) return null;

  return (
    <section
      id={row.id}
      style={deferPaint ? { contentVisibility: "auto", containIntrinsicSize: "380px" } : undefined}
      onMouseEnter={() => {
        isHoveredRef.current = true;
      }}
      onMouseLeave={() => {
        isHoveredRef.current = false;
        pauseTemporarily(2500);
      }}
      className="relative scroll-mt-20 sm:scroll-mt-24 mx-auto max-w-6xl px-3.5 py-4 sm:px-6 sm:py-6"
    >
      {/* Title & Conditional Navigation Arrows Header */}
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
          {canScroll && (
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

      {/* Horizontal Scrollable Carousel: 2.2-2.4 cards on Mobile (375px), 4 cards on Desktop (1440px) */}
      <div
        ref={carouselRef}
        dir="rtl"
        onTouchStart={() => {
          pauseUntilRef.current = Infinity;
        }}
        onTouchEnd={() => pauseTemporarily(4500)}
        onPointerDown={() => pauseTemporarily(4500)}
        onWheel={() => pauseTemporarily(3500)}
        style={{ overflowAnchor: "none", WebkitOverflowScrolling: "touch" }}
        className="flex gap-3 sm:gap-5 overflow-x-auto snap-x snap-proximity py-1.5 scrollbar-none overscroll-x-contain"
      >
        {products.map((p) => (
          <ProductCard key={p.slug} product={p} variant="carousel" />
        ))}
      </div>
    </section>
  );
}

function FourColumnTrustBar() {
  const items = [
    {
      icon: <ShieldCheck className="h-4.5 w-4.5 sm:h-5 sm:w-5 text-primary dark:text-indigo-300" strokeWidth={1.8} />,
      title: "دارای اینماد رسمی",
      sub: "تأییدشده در مرکز تجارت الکترونیکی",
    },
    {
      icon: <Award className="h-4.5 w-4.5 sm:h-5 sm:w-5 text-primary dark:text-indigo-300" strokeWidth={1.8} />,
      title: "تأییدشده در ترب و ایمالز",
      sub: "قیمت شفاف و رقابت‌پذیر در بازار",
    },
    {
      icon: <Zap className="h-4.5 w-4.5 sm:h-5 sm:w-5 text-primary dark:text-indigo-300" strokeWidth={1.8} />,
      title: "تحویل روی ایمیل شخصی",
      sub: "فعال‌سازی سریع بدون نیاز به رمز عبور",
    },
    {
      icon: <Headphones className="h-4.5 w-4.5 sm:h-5 sm:w-5 text-primary dark:text-indigo-300" strokeWidth={1.8} />,
      title: "پشتیبانی واقعی فارسی",
      sub: "پاسخگویی مستقیم تلگرام و واتساپ",
    },
  ];

  return (
    <section aria-label="تضمین‌های فروشگاه وایچ" className="mx-auto max-w-6xl px-3.5 py-4 sm:px-6 sm:py-6">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4">
        {items.map((item) => (
          <div
            key={item.title}
            className="flex flex-col sm:flex-row items-center sm:items-start text-center sm:text-right gap-2 sm:gap-3 rounded-2xl border border-border/80 dark:border-white/10 bg-card/90 dark:bg-[#0f1526]/90 p-3 sm:p-4 shadow-xs"
          >
            <div className="grid h-9 w-9 sm:h-10 sm:w-10 shrink-0 place-items-center rounded-xl bg-secondary/80 dark:bg-white/[0.06] border border-border/60 dark:border-white/10">
              {item.icon}
            </div>
            <div className="min-w-0 w-full">
              <div className="text-[11.5px] sm:text-sm font-black text-foreground leading-snug">{item.title}</div>
              <div className="text-[10px] sm:text-xs text-muted-foreground leading-relaxed mt-0.5">{item.sub}</div>
            </div>
          </div>
        ))}
      </div>
    </section>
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
        getProductCardTitle(p).toLowerCase().includes(q) ||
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
      { id: "premium-apps", label: "اشتراک‌های پرمیوم و کاربردی", count: premiumCount },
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
      <h1 className="sr-only">خرید اشتراک هوش مصنوعی و پلنر دیجیتال از وایچ</h1>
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
        <section aria-labelledby="active-product-category" className="mx-auto max-w-6xl px-3.5 py-4 sm:px-6 sm:py-6">
          <h2 id="active-product-category" className="sr-only">{categoryTabs.find((tab) => tab.id === activeTab)?.label}</h2>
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
