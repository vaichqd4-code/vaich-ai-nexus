import { useState, useEffect, useRef, type MouseEvent } from "react";
import { Link } from "@tanstack/react-router";
import { Star, ArrowLeft } from "lucide-react";
import { getProductLogo, isSquareStorefrontLogo } from "@/components/brand/ServiceIcon";
import {
  formatPrice,
  formatPriceNumber,
  formatRtlSafeTitle,
  toPersianDigits,
  isProductLifetime,
  getProductPricingSummary,
  type Product,
} from "@/lib/products";
import { getProductCardTitle } from "@/lib/product-card-title";
import { cn } from "@/lib/utils";

function getMaxDurationBadge(product: Product, isLifetime: boolean): string | undefined {
  if (isLifetime) return "دائمی";
  const activeVars = (product.variants || []).filter((v) => v.inStock !== false);
  if (activeVars.length > 0) {
    const labels = activeVars.map((v) => (v.option2 || "").trim()).filter(Boolean);
    if (labels.length > 0) {
      const parseDurationScore = (lbl: string): number => {
        const normalized = lbl.replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d))).replace(/,/g, "");
        const numMatch = normalized.match(/\d+/);
        const num = numMatch ? parseInt(numMatch[0], 10) : 0;
        if (lbl.includes("سال")) return num * 365;
        if (lbl.includes("ماه")) return num * 30;
        return num;
      };
      let best = labels[0]!;
      let bestScore = parseDurationScore(best);
      for (const lbl of labels) {
        const s = parseDurationScore(lbl);
        if (s > bestScore) {
          bestScore = s;
          best = lbl;
        }
      }
      const uniqueCount = new Set(labels).size;
      if (uniqueCount > 1 && !best.startsWith("تا ")) {
        return `تا ${best}`;
      }
      return best;
    }
  }
  return product.duration || undefined;
}

function getProductCardSubtitle(p: Product, isLifetime: boolean): string {
  if (p.slug === "vaich-study-planner") {
    return "باغچه رشد مطالعه، بودجه‌بندی دروس و تحلیل آزمون • دسترسی دائمی";
  }
  if (p.slug.includes("planner")) {
    return "نرم‌افزار هوشمند در گوگل‌شیت • ردیاب عادات و اهداف بدون اشتراک";
  }
  if (p.slug === "chatgpt-plus") {
    return "دسترسی به GPT-6.1 Sol و GPT-6 Sol، استدلال عمیق، بوم Canvas و دستیار صوتی";
  }
  if (p.slug === "claude") {
    return "دسترسی به Claude Sonnet 5.5 و Opus 5.5، کدنویسی، Artifacts و پنجره میلیونی";
  }
  if (p.slug === "gemini") {
    return "اکانت Google AI Pro (مدل‌های Gemini 4 Hydrogen و Neon) با ۵ ترابایت فضا و کردیت Flow";
  }
  if (p.slug === "gemini-pro") {
    return "دسترسی ۱۸ ماهه Google AI Pro با Gemini 4 Hydrogen و ۵ ترابایت فضای گوگل‌وان";
  }
  if (p.slug === "telegram-premium") {
    return "گیفت رسمی بدون رمز • آپلود ۴ گیگ، حذف تبلیغات و ترجمه آنی";
  }
  if (p.slug === "telegram-stars") {
    return "شارژ مستقیم استارز با آیدی • پرداخت مینی‌اپ و گیفت تلگرام";
  }
  if (p.slug === "canva-pro") {
    return "دعوت تیمی روی ایمیل شخصی • Magic Studio و ۱۰۰ میلیون المان";
  }
  if (p.features && p.features[0]) {
    return p.features[0].replace(/^[\p{Emoji}\s\u200d]+/u, "").trim();
  }
  return isLifetime
    ? "دسترسی دائمی و مادام‌العمر • بدون هزینه ماهانه"
    : "تحویل فوری با ضمانت فعال‌سازی قانونی و پشتیبانی راه‌اندازی";
}

export function ProductCard({
  product,
  className,
  eager = false,
  variant = "grid",
  headingAs: Heading = "h3",
}: {
  product: Product;
  className?: string;
  eager?: boolean;
  variant?: "carousel" | "grid";
  headingAs?: "h2" | "h3";
}) {
  const cardRef = useRef<HTMLElement>(null);
  const [tilt, setTilt] = useState({ x: 0, y: 0, active: false });

  const handleMouseMove = (e: MouseEvent<HTMLElement>) => {
    if (!cardRef.current) return;
    if (typeof window !== "undefined" && window.matchMedia("(hover: none)").matches) return;
    const rect = cardRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const centerX = rect.width / 2;
    const centerY = rect.height / 2;
    const rotateX = ((y - centerY) / centerY) * -6;
    const rotateY = ((x - centerX) / centerX) * 6;
    setTilt({ x: rotateX, y: rotateY, active: true });
  };

  const handleMouseLeave = () => {
    setTilt({ x: 0, y: 0, active: false });
  };

  const hasBadge = Boolean(product.badge) || Boolean(product.featured);
  const rawBadge = product.badge || (product.featured ? "پیشنهاد ویژه" : "");
  const badgeLabel = rawBadge.replace("🔥", "").trim();

  const badgeColorMap: Record<string, string> = {
    fire: "bg-linear-to-r from-indigo-600 to-violet-600 text-white",
    purple: "bg-linear-to-r from-primary to-indigo-600 text-white",
    emerald: "bg-emerald-600 text-white",
    blue: "bg-blue-600 text-white",
    amber: "bg-indigo-600 text-white font-bold",
  };
  const badgeClass =
    (product.badgeColor && badgeColorMap[product.badgeColor]) || badgeColorMap["purple"];

  const logoUrl = getProductLogo(product.slug, product.iconUrl);
  const squareLogo = isSquareStorefrontLogo(logoUrl);
  const initial = product.slug ? product.slug.charAt(0).toUpperCase() : "AI";
  const isLifetime = isProductLifetime(product);
  const isPlanner = product.slug.includes("planner") || product.imageFit === "cover";
  const maxDurationBadge = getMaxDurationBadge(product, isLifetime);
  const pricing = getProductPricingSummary(product);
  const isOutOfStock = pricing.isOutOfStock;
  const hasVariants = Array.isArray(product.variants) && product.variants.length > 0;

  const [extraReviews, setExtraReviews] = useState(0);

  useEffect(() => {
    const handleUpdate = () => {
      try {
        const local = localStorage.getItem(`vaich_user_reviews_${product.slug}`);
        if (local) {
          const parsed = JSON.parse(local);
          setExtraReviews(Array.isArray(parsed) ? parsed.length : 0);
        }
      } catch {}
    };

    handleUpdate();
    window.addEventListener("vaich_products_updated", handleUpdate);
    window.addEventListener("storage", handleUpdate);
    return () => {
      window.removeEventListener("vaich_products_updated", handleUpdate);
      window.removeEventListener("storage", handleUpdate);
    };
  }, [product.slug]);

  const totalReviewsCount = Math.max(
    (product.reviewCount || 0) + extraReviews,
    (product.reviews?.length || 0) + extraReviews
  );

  const cardTitle = getProductCardTitle(product);
  const safeTitle = formatRtlSafeTitle(cardTitle);

  return (
    <article
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={{
        transform: tilt.active
          ? `perspective(1000px) rotateX(${tilt.x}deg) rotateY(${tilt.y}deg) translateY(-4px)`
          : "perspective(1000px) rotateX(0deg) rotateY(0deg) translateY(0)",
        transition: tilt.active
          ? "transform 0.1s ease-out"
          : "transform 0.4s ease-out, box-shadow 0.3s ease",
      }}
      className={cn(
        "vaich-light-sweep group relative flex flex-col gap-2 sm:gap-2.5 overflow-hidden rounded-2xl border border-border bg-card p-2.5 sm:p-3.5 shadow-xs hover:border-primary/50 hover:shadow-xl dark:border-white/10 dark:bg-[#0f1526]/95 dark:hover:border-primary/60 transition-all select-none touch-manipulation",
        variant === "carousel"
          ? "w-[43vw] min-w-[158px] max-w-[188px] sm:w-[235px] sm:max-w-none lg:w-[calc((100%-60px)/4)] shrink-0 snap-start"
          : "w-full",
        className,
      )}
    >
      {/* 3D Glass Light reflection layer */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 -top-24 h-40 opacity-0 blur-3xl transition-opacity duration-500 group-hover:opacity-40 neon-gradient"
      />

      {/* Clickable Card Header: Image Banner + Title */}
      <Link
        to="/products/$slug"
        params={{ slug: product.slug }}
        preload="intent"
        aria-label={cardTitle}
        className="group/link flex flex-col gap-2.5 focus:outline-none"
      >
        {/* Top Image Frame: Rectangular 16:10 for Planners, bodocp.com Larger Full-Frame Square for Standard Products (same outer card size) */}
        <div
          className={cn(
            "relative mx-auto overflow-hidden rounded-2xl bg-linear-to-b from-secondary/75 via-secondary/35 to-background/60 dark:from-[#151e34] dark:via-[#0e1629] dark:to-[#090d18] flex items-center justify-center border border-border/70 dark:border-white/10 group-hover:border-primary/40 transition-colors",
            isPlanner
              ? "w-full aspect-[16/10] p-0"
              : squareLogo ? "w-full aspect-square p-0" : "w-full aspect-square p-1 sm:p-1.5"
          )}
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-primary/10 opacity-0 blur-xl transition-opacity duration-300 group-hover:opacity-100"
          />

          {isPlanner ? (
            logoUrl ? (
              <img
                src={logoUrl}
                alt={`تصویر ${product.name}`}
                width={280}
                height={175}
                decoding="async"
                className="h-full w-full object-cover object-center rounded-xl sm:rounded-2xl group-hover:scale-105 transition-transform duration-300"
                loading={eager ? "eager" : "lazy"}
                fetchPriority={eager ? "high" : "auto"}
              />
            ) : (
              <span className="text-2xl sm:text-3xl font-black text-primary">
                {initial}
              </span>
            )
          ) : (
            /* Full-Frame Large Square Product Logo Container (bodocp.com proportions) */
            <div
              className="relative flex h-full w-full items-center justify-center rounded-xl bg-background/60 dark:bg-[#0b1120]/85 overflow-hidden group-hover:scale-[1.03] transition-transform duration-300"
            >
              {logoUrl ? (
                <img
                  src={logoUrl}
                  alt={`نشان ${product.name}`}
                  width={220}
                  height={220}
                  decoding="async"
                  className={cn("h-full w-full object-center", squareLogo ? "object-cover" : "object-contain p-1 sm:p-1.5 drop-shadow-sm")}
                  loading={eager ? "eager" : "lazy"}
                  fetchPriority={eager ? "high" : "auto"}
                />
              ) : (
                <span className="text-xl sm:text-2xl font-black text-primary">
                  {initial}
                </span>
              )}
            </div>
          )}

          {/* Out of stock capsule badge */}
          {isOutOfStock && (
            <span className="absolute right-2 top-2 z-10 rounded-full bg-neutral-200/95 dark:bg-neutral-200 text-neutral-900 border border-neutral-300/80 px-2.5 py-0.5 text-[9px] sm:text-[11px] font-black tracking-tight shadow-md select-none">
              ناموجود
            </span>
          )}

          {/* Crisp Red Discount Badge (-XX%) in top-left corner (bodocp.com style) */}
          {!isOutOfStock && pricing.maxDiscountPercent > 0 && (
            <span
              dir="ltr"
              className="absolute left-2 top-2 z-10 rounded-full bg-rose-600 dark:bg-rose-500 font-sans text-[10px] sm:text-xs font-extrabold text-white px-2 py-0.5 shadow-md tracking-tight select-none"
            >
              -{toPersianDigits(pricing.maxDiscountPercent)}%
            </span>
          )}

          {/* Floating Special / Featured Badge (top-right corner) */}
          {hasBadge && badgeLabel && !isOutOfStock && (
            <span
              className={cn(
                "absolute right-2 top-2 z-10 rounded-full px-2 py-0.5 sm:px-2.5 sm:py-0.5 text-[9px] sm:text-[11px] font-bold shadow-md",
                badgeClass,
              )}
            >
              {badgeLabel}
            </span>
          )}
        </div>

        {/* Card Content: RTL-safe Title & Subtitle & Rating */}
        <div className="flex flex-col gap-1 px-0.5">
          <Heading
            dir="rtl"
            style={{ unicodeBidi: "isolate" }}
            className="line-clamp-2 min-h-[2.25rem] sm:min-h-[2.5rem] text-[12px] sm:text-sm font-black tracking-tight text-foreground group-hover/link:text-primary transition-colors leading-4.5 sm:leading-5"
            title={cardTitle}
          >
            {safeTitle}
          </Heading>
          <p className="hidden sm:line-clamp-2 min-h-[2.25rem] text-xs text-muted-foreground/90 leading-4.5">
            {getProductCardSubtitle(product, isLifetime)}
          </p>

          {product.rating ? (
            <div className="mt-0.5 flex items-center gap-1 text-[10px] sm:text-xs">
              <span className="text-amber-500 dark:text-amber-400 font-bold inline-flex items-center gap-0.5">
                <Star className="h-3 w-3 sm:h-3.5 sm:w-3.5 fill-amber-400 text-amber-400" />
                <span>{toPersianDigits(product.rating.toFixed(1))}</span>
              </span>
              {totalReviewsCount > 0 ? (
                <span className="text-muted-foreground text-[9.5px] sm:text-[10px] truncate">
                  ({toPersianDigits(totalReviewsCount)} نظر)
                </span>
              ) : null}
            </div>
          ) : (
            <div className="min-h-[1rem] sm:min-h-[1.25rem]" />
          )}
        </div>
      </Link>

      {/* Pricing Block: شروع از [کمترین قیمت] + Strikethrough Original Price + Max Duration Pill */}
      <div className="rounded-xl border border-border/70 dark:border-white/10 bg-secondary/50 dark:bg-white/[0.03] p-2 sm:p-2.5 mt-auto flex flex-col justify-between gap-1">
        <div className="flex items-center justify-between gap-1">
          <span className="text-[10px] sm:text-[11px] font-semibold text-muted-foreground shrink-0">
            {pricing.isRange || (hasVariants && pricing.activeVariantsCount > 1) ? "شروع از:" : "قیمت:"}
          </span>
          {maxDurationBadge && !isOutOfStock ? (
            <span className="rounded-full bg-primary/12 border border-primary/25 px-2 py-0.5 text-[9.5px] sm:text-[10.5px] text-primary font-bold truncate max-w-[105px]">
              {maxDurationBadge}
            </span>
          ) : null}
        </div>

        <div className="mt-0.5 flex flex-wrap items-baseline justify-between gap-x-1.5 gap-y-0.5">
          {isOutOfStock ? (
            <p className="text-xs sm:text-sm font-black text-rose-500 dark:text-rose-400">
              ناموجود
            </p>
          ) : (
            <>
              <p className="gradient-text text-[12.5px] sm:text-[15px] font-black tracking-tight">
                {formatPrice(pricing.minPrice)}
              </p>
              {(pricing.singleOriginalPrice || pricing.minOriginalPrice) ? (
                <span className="text-[10px] sm:text-[11px] text-muted-foreground/75 line-through decoration-rose-500/70">
                  {formatPrice((pricing.singleOriginalPrice || pricing.minOriginalPrice)!)}
                </span>
              ) : null}
            </>
          )}
        </div>
      </div>

      {/* Unified Modern CTA Button (min-h-[40px] on mobile 2-col, 44px on desktop) */}
      <Link
        to="/products/$slug"
        params={{ slug: product.slug }}
        preload="intent"
        aria-label={
          isOutOfStock
            ? `مشاهده جزئیات ${product.name}`
            : hasVariants
              ? `انتخاب پلن و خرید ${product.name}`
              : `مشاهده و خرید ${product.name}`
        }
        className={cn(
          "group/cta w-full min-h-[40px] sm:min-h-[44px] inline-flex items-center justify-center gap-1 rounded-xl sm:rounded-2xl py-2 px-2.5 sm:py-2.5 sm:px-3.5 text-[11px] sm:text-sm font-black transition-all duration-200 touch-manipulation cursor-pointer active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-primary",
          isOutOfStock
            ? "bg-secondary/90 text-muted-foreground border border-border hover:border-primary/40 hover:text-foreground"
            : "bg-linear-to-r from-primary via-purple-600 to-indigo-600 text-white shadow-md shadow-primary/25 hover:shadow-lg hover:shadow-primary/40 hover:brightness-110"
        )}
      >
        <span>
          {isOutOfStock
            ? "مشاهده جزئیات"
            : hasVariants
              ? "انتخاب پلن و خرید"
              : "مشاهده و خرید"}
        </span>
        <ArrowLeft className="h-3.5 w-3.5 sm:h-4 sm:w-4 transition-transform duration-200 group-hover/cta:-translate-x-1" />
      </Link>
    </article>
  );
}
