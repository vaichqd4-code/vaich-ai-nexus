import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState, useRef, useMemo, lazy, Suspense } from "react";
import { Section } from "@/components/layout/Section";
import { ProductCard } from "@/components/product/ProductCard";
import { NeonLink } from "@/components/ui/NeonButton";
import { getProductLogo } from "@/components/brand/ServiceIcon";
import { cn } from "@/lib/utils";
import { useDynamicProducts, type LayoutMode, type ProductCategoryRow, type Product, type PromoBannerConfig } from "@/lib/products";
import { getLiveSiteConfigFn } from "@/lib/site-config.server";
import { ArrowLeft, Sparkles, CheckCircle2, ShieldCheck, Zap, Headphones, Layers, LayoutGrid, Calendar } from "lucide-react";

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
    links: [
      { rel: "canonical", href: "https://vaich.ir" },
    ],
  }),
  loader: async () => await getLiveSiteConfigFn(),
  component: Home,
});

function Hero({ promoBanner }: { promoBanner?: PromoBannerConfig }) {
  // Use hero-ai showcase image to prevent duplicating the planner banner 3 times
  const bannerImage = promoBanner?.imageUrl || "/hero-ai.webp";
  const bannerAlt = promoBanner?.altText || "خرید مستقیم و مطمئن اشتراک‌های هوش مصنوعی و خدمات دیجیتال VAICH";
  const bannerLink = promoBanner?.linkUrl?.trim() || "";

  const isExternal = /^https?:\/\//i.test(bannerLink);
  const isSpecificProduct = bannerLink.startsWith("/products/") || bannerLink.startsWith("products/");
  const isPlannerTarget =
    !isExternal &&
    !isSpecificProduct &&
    (bannerLink.startsWith("#") ||
      bannerLink.startsWith("/#") ||
      bannerLink === "planners" ||
      bannerLink === "/planners" ||
      bannerLink.toLowerCase().includes("planner") ||
      bannerLink.includes("پلنر"));

  let internalPath = bannerLink;
  if (!isExternal && !isPlannerTarget && bannerLink) {
    if (!internalPath.startsWith("/")) {
      if (internalPath.startsWith("products/")) {
        internalPath = `/${internalPath}`;
      } else {
        internalPath = `/products/${internalPath}`;
      }
    }
  }

  const handlePlannerScroll = (e?: React.MouseEvent) => {
    if (e) e.preventDefault();
    const target =
      document.getElementById("row-mvampt3r") ||
      document.getElementById("planners") ||
      document.querySelector('[id*="planner"]');
    if (target) {
      target.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  const imageElement = (
    <div
      className="glow-strong overflow-hidden rounded-3xl sm:rounded-4xl border border-border shadow-2xl bg-card aspect-4/3 group"
      style={{ aspectRatio: "4/3" }}
    >
      <img
        src={bannerImage}
        alt={bannerAlt}
        width={568}
        height={426}
        loading="eager"
        fetchPriority="high"
        decoding="sync"
        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.02]"
      />
    </div>
  );

  return (
    <section className="aurora relative overflow-hidden">
      <div className="mx-auto grid max-w-6xl items-center gap-3 sm:gap-6 px-3.5 pt-2.5 pb-2 sm:px-6 sm:pt-5 sm:pb-4 lg:grid-cols-[1.15fr_0.85fr] lg:pt-6 lg:pb-5">
        <div>
          {/* Subtle status capsule (compact on mobile) */}
          <div className="inline-flex items-center gap-1.5 rounded-full border border-border/80 bg-card/80 dark:bg-white/[0.04] px-2.5 py-0.5 sm:px-3.5 sm:py-1 text-[10px] sm:text-xs font-semibold text-foreground shadow-xs">
            <span className="h-1.5 w-1.5 sm:h-2 sm:w-2 rounded-full bg-emerald-500 animate-pulse" />
            <span>فروشگاه رسمی اشتراک‌های هوش مصنوعی و ابزارهای دیجیتال</span>
          </div>

          {/* Balanced H1 title — compact on mobile so products appear above the fold */}
          <h1 className="mt-2 sm:mt-3 text-lg font-black sm:text-3xl lg:text-[2.35rem] leading-[1.35] sm:leading-[1.28] text-foreground tracking-tight">
            <span>خرید مستقیم و قانونی </span>
            <span className="text-primary font-black">هوش مصنوعی</span>
            <span> و </span>
            <span className="text-primary font-black">ابزارهای پرمیوم</span>
          </h1>

          {/* Subtitle hidden on tiny screens to keep mobile hero under 160px */}
          <p className="hidden sm:block mt-2.5 max-w-lg text-sm leading-7 text-muted-foreground/90 font-medium line-clamp-2">
            دسترسی سریع و قانونی به اشتراک‌های ChatGPT Plus، Claude Pro، Gemini، تلگرام پرمیوم، استارز و پلنرهای هوشمند با ضمانت فعال‌سازی.
          </p>

          {/* Desktop CTAs (on mobile, users immediately see products below) */}
          <div className="hidden sm:flex mt-4 items-center gap-3 max-w-lg">
            <NeonLink
              to="/products"
              size="md"
              className="h-11 px-5 text-sm font-bold justify-center rounded-full shrink-0 shadow-lg shadow-primary/20"
            >
              <span>مشاهده همه محصولات</span>
              <ArrowLeft className="h-4 w-4 shrink-0 transition-transform group-hover:-translate-x-1" />
            </NeonLink>
            <NeonLink
              to="/support"
              variant="outline"
              size="md"
              className="h-11 px-5 text-sm font-semibold justify-center rounded-full border-border/80 bg-card/70 hover:bg-secondary/80 text-foreground shrink-0 backdrop-blur-xs"
            >
              <span>پشتیبانی و مشاوره</span>
            </NeonLink>
          </div>

          {/* 3 Compact Trust Badges in ONE unified row */}
          <div className="mt-2.5 sm:mt-4 grid grid-cols-3 gap-1.5 sm:gap-2.5 max-w-lg">
            <div className="flex items-center justify-center sm:justify-start gap-1 sm:gap-2 rounded-xl sm:rounded-2xl border border-sky-500/25 bg-card/80 dark:bg-white/[0.04] px-1.5 py-1.5 sm:px-3 sm:py-2 backdrop-blur-md">
              <span className="flex h-4 w-4 sm:h-5 sm:w-5 shrink-0 items-center justify-center rounded-lg bg-linear-to-r from-blue-600 to-cyan-500 text-white">
                <svg viewBox="0 0 24 24" className="h-2.5 w-2.5 sm:h-3 sm:w-3" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" fill="currentColor" />
                </svg>
              </span>
              <span className="text-[10px] sm:text-xs font-bold text-foreground truncate">تحویل سریع</span>
            </div>

            <div className="flex items-center justify-center sm:justify-start gap-1 sm:gap-2 rounded-xl sm:rounded-2xl border border-emerald-500/25 bg-card/80 dark:bg-white/[0.04] px-1.5 py-1.5 sm:px-3 sm:py-2 backdrop-blur-md">
              <span className="flex h-4 w-4 sm:h-5 sm:w-5 shrink-0 items-center justify-center rounded-lg bg-emerald-500 text-white">
                <svg viewBox="0 0 24 24" className="h-2.5 w-2.5 sm:h-3 sm:w-3" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="20 6 9 17 4 12" />
                </svg>
              </span>
              <span className="text-[10px] sm:text-xs font-bold text-foreground truncate">ضمانت قانونی</span>
            </div>

            <div className="flex items-center justify-center sm:justify-start gap-1 sm:gap-2 rounded-xl sm:rounded-2xl border border-purple-500/25 bg-card/80 dark:bg-white/[0.04] px-1.5 py-1.5 sm:px-3 sm:py-2 backdrop-blur-md">
              <span className="flex h-4 w-4 sm:h-5 sm:w-5 shrink-0 items-center justify-center rounded-lg bg-linear-to-r from-purple-600 to-indigo-500 text-white">
                <svg viewBox="0 0 24 24" className="h-2.5 w-2.5 sm:h-3 sm:w-3" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M3 11h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-5a9 9 0 0 1 18 0v5a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3" />
                  <path d="M21 16v2a3 3 0 0 1-3 3h-5" />
                </svg>
              </span>
              <span className="text-[10px] sm:text-xs font-bold text-foreground truncate">پشتیبانی ۲۴ساعته</span>
            </div>
          </div>
        </div>

        {/* Visual Showcase (Desktop only so mobile shows products immediately above the fold) */}
        <div className="relative hidden lg:block">
          {bannerLink ? (
            isExternal ? (
              <a
                href={bannerLink}
                target="_blank"
                rel="noopener noreferrer"
                className="block cursor-pointer focus:outline-none"
              >
                {imageElement}
              </a>
            ) : isPlannerTarget ? (
              <button
                type="button"
                onClick={handlePlannerScroll}
                className="block w-full text-right cursor-pointer focus:outline-none"
                aria-label="مشاهده پلنرها"
              >
                {imageElement}
              </button>
            ) : (
              <Link
                to={internalPath as any}
                preload="intent"
                className="block cursor-pointer focus:outline-none"
              >
                {imageElement}
              </Link>
            )
          ) : (
            <div className="cursor-pointer">
              {imageElement}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

// Quick Access Bar (نوار دسترسی سریع - پویا و هماهنگ با پنل ادمین)
const QUICK_ORDER_PRIORITY: Record<string, number> = {
  "chatgpt-plus": 1,
  "claude": 2,
  "gemini": 3,
  "gemini-plus": 4,
  "super-grok": 5,
  "higgsfield-ai": 6,
  "gemini-pro": 7,
  "telegram-premium": 8,
  "telegram-stars": 9,
  "canva-pro": 10,
  "capcut-pro": 11,
  "netflix": 12,
  "spotify": 13,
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
    <section aria-label="دسترسی سریع به سرویس‌ها" className="mx-auto max-w-6xl px-4 pt-3 pb-5 sm:px-6 sm:pt-4 sm:pb-7">
      <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none snap-x snap-proximity justify-start sm:justify-center">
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
              className="group flex flex-col items-center gap-1.5 shrink-0 snap-start p-2 sm:px-3 sm:py-2.5 rounded-2xl border border-border/70 bg-card/60 hover:bg-card hover:border-primary/50 hover:shadow-md transition-all active:scale-95 focus:outline-none min-w-[78px] sm:min-w-[96px] text-center"
            >
              <div
                className={cn(
                  "flex h-11 w-11 sm:h-12 sm:w-12 shrink-0 items-center justify-center rounded-2xl border border-border/80 bg-secondary/80 group-hover:scale-105 group-hover:border-primary/50 transition-all overflow-hidden shadow-xs relative",
                  isCover ? "p-0" : "p-1.5"
                )}
                style={{
                  WebkitMaskImage: "-webkit-radial-gradient(white, black)",
                  maskImage: "radial-gradient(white, black)",
                  transform: "translateZ(0)",
                }}
              >
                {isCover ? (
                  <img
                    src={logo}
                    alt={p.name}
                    width={48}
                    height={48}
                    loading="lazy"
                    className="h-full w-full object-cover object-center rounded-2xl transition-transform"
                  />
                ) : (
                  <div
                    className="h-full w-full rounded-xl overflow-hidden flex items-center justify-center"
                    style={{
                      WebkitMaskImage: "-webkit-radial-gradient(white, black)",
                      maskImage: "radial-gradient(white, black)",
                      transform: "translateZ(0)",
                    }}
                  >
                    <img
                      src={logo}
                      alt={p.name}
                      width={44}
                      height={44}
                      loading="lazy"
                      className="h-full w-full object-contain object-center rounded-xl transition-transform drop-shadow-xs"
                      style={{
                        WebkitMaskImage: "-webkit-radial-gradient(white, black)",
                        maskImage: "radial-gradient(white, black)",
                        transform: "translateZ(0)",
                      }}
                    />
                  </div>
                )}
              </div>
              <span className="text-[11px] sm:text-xs font-bold text-foreground group-hover:text-primary transition-colors truncate max-w-[84px] sm:max-w-[94px]">
                {shortName}
              </span>
            </Link>
          );
        })}
      </div>
    </section>
  );
}

function ProductRowSection({
  row,
  products,
  layout,
  deferPaint = false,
}: {
  row: ProductCategoryRow;
  products: Product[];
  layout: LayoutMode;
  deferPaint?: boolean;
}) {
  const carouselRef = useRef<HTMLDivElement>(null);
  const userInteractedRef = useRef(false);
  const productOrderKey = products.map((p) => p.slug).join(",");

  useEffect(() => {
    userInteractedRef.current = false;
    const resetToRightmostStart = () => {
      if (carouselRef.current && !userInteractedRef.current) {
        carouselRef.current.scrollLeft = 0;
      }
    };
    resetToRightmostStart();
    const raf = requestAnimationFrame(resetToRightmostStart);
    const timer = setTimeout(resetToRightmostStart, 80);
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(timer);
    };
  }, [productOrderKey, layout]);

  const markInteracted = () => {
    userInteractedRef.current = true;
  };

  const scrollCarousel = (direction: "left" | "right") => {
    if (!carouselRef.current) return;
    userInteractedRef.current = true;
    const isMobile = typeof window !== "undefined" && window.innerWidth < 640;
    const scrollAmount = (direction === "right" ? 1 : -1) * (isMobile ? 215 : 330);
    carouselRef.current.scrollBy({ left: scrollAmount, behavior: "smooth" });
  };

  if (products.length === 0) return null;

  return (
    <section
      id={row.id}
      style={deferPaint ? { contentVisibility: "auto", containIntrinsicSize: "380px" } : undefined}
      className="relative scroll-mt-20 sm:scroll-mt-24 mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-10"
    >
      {/* Title & Navigation Arrows Header */}
      <div className="flex items-center justify-between gap-3 mb-3 sm:mb-4">
        <div>
          <h2 className="text-lg sm:text-2xl font-black text-foreground flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-primary" />
            <span>{row.title}</span>
          </h2>
          {row.subtitle && (
            <p className="mt-0.5 text-[11px] sm:text-xs text-muted-foreground font-medium">{row.subtitle}</p>
          )}
        </div>

        {layout !== "grid" && products.length >= 3 && (
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => scrollCarousel("right")}
              aria-label="محصول قبلی"
              title="مشاهده موارد قبلی"
              className="grid h-9 w-9 sm:h-10 sm:w-10 place-items-center rounded-xl border border-purple-500/40 bg-card/90 text-purple-600 dark:text-purple-300 shadow-[0_0_12px_rgba(168,85,247,0.2)] transition-all hover:border-purple-500 hover:bg-purple-500/10 active:scale-95"
            >
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.5">
                <path d="m9 18 6-6-6-6" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </button>
            <button
              type="button"
              onClick={() => scrollCarousel("left")}
              aria-label="محصول بعدی"
              title="مشاهده موارد بعدی"
              className="grid h-9 w-9 sm:h-10 sm:w-10 place-items-center rounded-xl border border-purple-500/40 bg-card/90 text-purple-600 dark:text-purple-300 shadow-[0_0_12px_rgba(168,85,247,0.2)] transition-all hover:border-purple-500 hover:bg-purple-500/10 active:scale-95"
            >
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.5">
                <path d="m15 18-6-6 6-6" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </button>
          </div>
        )}
      </div>

      <div className="relative">
        {/* Crisp 2-Column Mobile Grid + 3/4-Column Desktop Grid (or 1-row/2-row desktop if chosen in admin) */}
        <div className="grid grid-cols-2 gap-2.5 sm:gap-5 md:grid-cols-3 lg:grid-cols-4 py-1 sm:py-2">
          {products.map((p, idx) => (
            <ProductCard key={p.slug} product={p} eager={idx < 4 && !deferPaint} />
          ))}
        </div>
      </div>
    </section>
  );
}

const HOME_FILTER_TABS = [
  { id: "all", label: "همه محصولات" },
  { id: "ai", label: "هوش مصنوعی" },
  { id: "telegram", label: "تلگرام و استارز" },
  { id: "creative", label: "طراحی و سرگرمی" },
  { id: "planner", label: "پلنر هوشمند" },
];

function Home() {
  const initialConfig = Route.useLoaderData();
  const [searchQuery, setSearchQuery] = useState("");
  const [activeTab, setActiveTab] = useState("all");
  const { products, rows, layout, promoBanner } = useDynamicProducts(initialConfig);

  // Search listener from header
  useEffect(() => {
    const handleHeaderSearch = (event: Event) => {
      const customEvent = event as CustomEvent<string>;
      setSearchQuery(customEvent.detail || "");
    };

    window.addEventListener("header-search", handleHeaderSearch);
    return () => {
      window.removeEventListener("header-search", handleHeaderSearch);
    };
  }, []);

  // Ensure homepage always opens cleanly at the top
  useEffect(() => {
    if (typeof window !== "undefined") {
      if (window.location.hash && window.location.hash.includes("planner")) {
        window.history.replaceState(null, "", window.location.pathname + window.location.search);
        window.scrollTo(0, 0);
      }
    }
  }, []);

  // Filter products by search query with memoization
  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return products;

    return products.filter((p) =>
      p.name.toLowerCase().includes(q) ||
      (p.service && p.service.toLowerCase().includes(q)) ||
      (p.description && p.description.toLowerCase().includes(q)) ||
      (p.duration && p.duration.toLowerCase().includes(q))
    );
  }, [products, searchQuery]);

  // Sort rows strictly according to user-requested order:
  // 1. AI Subscriptions ('ai')
  // 2. Premium Apps ('premium-apps')
  // 3. Digital Planners ('row-mvampt3r')
  const sortedRows = useMemo(() => {
    const orderPriority: Record<string, number> = {
      ai: 1,
      "premium-apps": 2,
      "row-mvampt3r": 3,
    };
    return [...rows].sort((a, b) => {
      const prioA = orderPriority[a.id] ?? 99;
      const prioB = orderPriority[b.id] ?? 99;
      return prioA - prioB;
    });
  }, [rows]);

  const isSearching = Boolean(searchQuery.trim());

  const tabFilteredProducts = useMemo(() => {
    if (activeTab === "all") return filteredProducts;
    return filteredProducts
      .filter((p) => {
        const s = (p.slug + " " + (p.categoryId || "") + " " + p.name).toLowerCase();
        if (activeTab === "ai") return p.categoryId === "ai";
        if (activeTab === "telegram") return s.includes("telegram");
        if (activeTab === "creative") {
          return (
            s.includes("canva") ||
            s.includes("capcut") ||
            s.includes("netflix") ||
            s.includes("spotify") ||
            s.includes("higgsfield")
          );
        }
        if (activeTab === "planner") return s.includes("planner") || p.categoryId === "row-mvampt3r";
        return true;
      })
      .sort((a, b) => (a.inStock === false ? 1 : 0) - (b.inStock === false ? 1 : 0));
  }, [filteredProducts, activeTab]);

  return (
    <>
      {/* 1. Header (Sticky in layout) */}
      {/* 2. Hero Section (Compact & High Impact — products visible above the fold on mobile) */}
      <Hero promoBanner={promoBanner} />

      {/* 3. Instant Category Filter Pills (Mobile + Desktop Storefront Tabs) */}
      {!isSearching && (
        <div className="mx-auto max-w-6xl px-3.5 sm:px-6 pt-1 pb-2">
          <div className="flex items-center gap-1.5 sm:gap-2 overflow-x-auto pb-1 scrollbar-none">
            {HOME_FILTER_TABS.map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={cn(
                    "shrink-0 rounded-full px-3 sm:px-4 py-1.5 text-[11px] sm:text-xs font-bold transition-all cursor-pointer border",
                    isActive
                      ? "bg-primary text-primary-foreground border-primary shadow-sm shadow-primary/25"
                      : "bg-card/80 dark:bg-white/[0.04] text-muted-foreground border-border/80 dark:border-white/10 hover:text-foreground hover:border-primary/40",
                  )}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Product Rows / Search Results / Filtered Tab Grid */}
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
        /* 4. AI Subscriptions, 5. Premium Apps, 6. Digital Planners */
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

      {/* Compact Quick Access Bar below product grid */}
      {!isSearching && <QuickAccessBar products={products} />}

      {/* 4. Magazine & Articles (مجله و مقالات تخصصی - بلافاصله زیر ردیف‌های محصولات) */}
      <Suspense fallback={<div className="h-16 py-4" />}>
        <BlogSection />
      </Suspense>

      {/* 5. How to Buy in 3 Steps (نحوه خرید در ۳ مرحله ساده) */}
      <Suspense fallback={<div className="h-16 py-4" />}>
        <HowItWorks />
      </Suspense>

      {/* 6. Why VAICH (چرا وایچ) */}
      <Suspense fallback={<div className="h-16 py-4" />}>
        <Features />
      </Suspense>

      {/* 7. FAQ (سوالات متداول) */}
      <Suspense fallback={<div className="h-16 py-4" />}>
        <Faq />
      </Suspense>

      {/* 8. Support CTA */}
      <Suspense fallback={<div className="h-16 py-4" />}>
        <SupportCta />
      </Suspense>
    </>
  );
}
