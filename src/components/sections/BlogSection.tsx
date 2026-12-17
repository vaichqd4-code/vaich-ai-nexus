import { Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState, useRef } from "react";
import { Section } from "@/components/layout/Section";
import { useBlogPosts, BLOG_POSTS, type BlogPost } from "@/lib/blog-data";
import { BlogCoverGraphic } from "@/components/blog/BlogCoverGraphic";
import { Clock, ArrowLeft, ChevronRight, ChevronLeft, BookOpen } from "lucide-react";
import { toPersianDigits } from "@/lib/products";

const FEATURED_BLOG_SLUGS = [
  "telegram-stars-guide-buy-uses-iran",
  "flagship-ai-models-comparison",
  "telegram-bot-development-custom-order-guide",
  "prevent-chatgpt-claude-account-ban",
  "ai-free-vs-plus-comparison",
  "gemini-2-million-context-window-big-data-analysis",
  "how-google-sheets-planner-transforms-habits-goals",
  "defeat-procrastination-google-sheets-planner",
];

function selectFeaturedPosts(allPosts: BlogPost[]): BlogPost[] {
  const bySlug = new Map(allPosts.map((p) => [p.slug, p]));
  const picked: BlogPost[] = [];
  for (const slug of FEATURED_BLOG_SLUGS) {
    const found = bySlug.get(slug);
    if (found) picked.push(found);
  }
  for (const post of allPosts) {
    if (picked.length >= 8) break;
    if (!picked.some((p) => p.slug === post.slug)) {
      picked.push(post);
    }
  }
  return picked.length > 0 ? picked : allPosts.slice(0, 8);
}

export function BlogSection() {
  const posts = useBlogPosts();
  const postList = posts && posts.length > 0 ? posts : BLOG_POSTS;
  const featuredPosts = useMemo(() => selectFeaturedPosts(postList), [postList]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [touchStartX, setTouchStartX] = useState<number | null>(null);
  const lastWheelTimeRef = useRef(0);
  const pointerStartRef = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    if (activeIndex >= featuredPosts.length) {
      setActiveIndex(0);
    }
  }, [activeIndex, featuredPosts.length]);

  useEffect(() => {
    if (featuredPosts.length <= 1 || isPaused) return;
    if (
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }

    const interval = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % featuredPosts.length);
    }, 4800);

    return () => clearInterval(interval);
  }, [featuredPosts.length, isPaused]);

  const goPrev = () => {
    if (featuredPosts.length <= 1) return;
    setActiveIndex((prev) => (prev - 1 + featuredPosts.length) % featuredPosts.length);
  };

  const goNext = () => {
    if (featuredPosts.length <= 1) return;
    setActiveIndex((prev) => (prev + 1) % featuredPosts.length);
  };

  const handleWheel = (e: React.WheelEvent) => {
    const rawDx = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : (e.shiftKey ? e.deltaY : 0);
    if (Math.abs(rawDx) < 24) return;
    const now = Date.now();
    if (now - lastWheelTimeRef.current < 450) return;
    lastWheelTimeRef.current = now;
    setIsPaused(true);
    if (rawDx > 0) {
      goNext();
    } else {
      goPrev();
    }
    setTimeout(() => setIsPaused(false), 3000);
  };

  const handlePointerDown = (e: React.PointerEvent) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    const target = e.target as HTMLElement | null;
    if (target?.closest("a, button")) return;
    pointerStartRef.current = { x: e.clientX, y: e.clientY };
    setIsPaused(true);
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    if (!pointerStartRef.current) return;
    const dx = e.clientX - pointerStartRef.current.x;
    const dy = e.clientY - pointerStartRef.current.y;
    pointerStartRef.current = null;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) {
      if (dx < 0) {
        goNext();
      } else {
        goPrev();
      }
    }
    setTimeout(() => setIsPaused(false), 3000);
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    setIsPaused(true);
    setTouchStartX(e.touches[0]?.clientX ?? null);
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX !== null) {
      const endX = e.changedTouches[0]?.clientX ?? touchStartX;
      const diff = endX - touchStartX;
      if (Math.abs(diff) > 40) {
        if (diff < 0) {
          goNext(); // کشیدن انگشت به چپ -> حرکت به اسلاید بعدی
        } else {
          goPrev(); // کشیدن انگشت به راست -> بازگشت به اسلاید قبلی
        }
      }
    }
    setTouchStartX(null);
    setTimeout(() => setIsPaused(false), 3000);
  };

  return (
    <Section
      id="blog"
      title="مجله و مقالات آموزشی وایچ"
      subtitle="راهنماهای کاربردی، مقایسه هوش مصنوعی و نکات امنیت اکانت برای استفاده بهتر و مطمئن‌تر"
    >
      {/* نوار بالای باکس مقالات */}
      <div className="mb-3.5 flex items-center justify-between gap-3 px-1">
        <div className="flex items-center gap-2 text-xs text-muted-foreground font-medium">
          <BookOpen className="h-4 w-4 text-primary shrink-0" />
          <span>مرور خودکار راهنماهای منتخب</span>
        </div>

        <Link
          to="/blog"
          preload="intent"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-primary hover:text-primary/80 transition-colors"
        >
          <span>مشاهده همه مقالات</span>
          <ArrowLeft className="h-3.5 w-3.5" />
        </Link>
      </div>

      {/* باکس محصور و اسلایدر خودکار با پشتیبانی از اسکرول لمسی و دو انگشتی ترک‌پد */}
      <div
        onMouseEnter={() => setIsPaused(true)}
        onMouseLeave={() => setIsPaused(false)}
        onWheel={handleWheel}
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerUp}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        className="relative overflow-hidden rounded-3xl border border-border/80 bg-card/85 backdrop-blur-md shadow-sm select-none cursor-grab active:cursor-grabbing"
        style={{
          WebkitMaskImage: "-webkit-radial-gradient(white, black)",
          maskImage: "radial-gradient(white, black)",
          transform: "translateZ(0)",
        }}
      >
        <div
          dir="ltr"
          className="flex transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform"
          style={{ transform: `translateX(-${activeIndex * 100}%)` }}
        >
          {featuredPosts.map((post, idx) => (
            <article
              key={post.slug}
              dir="rtl"
              className="group relative w-full min-w-full max-w-full shrink-0 overflow-hidden grid grid-cols-1 md:grid-cols-12 items-stretch"
            >
              {/* تصویر کاور داخل باکس */}
              <div className="relative md:col-span-5 aspect-16/10 md:aspect-auto md:min-h-[210px] overflow-hidden bg-neutral-950 w-full">
                <img
                  src={post.coverImage.includes("?") ? post.coverImage : `${post.coverImage}?v=20261113`}
                  alt={`تصویر جلد مقالهٔ ${post.title}`}
                  width={600}
                  height={375}
                  loading={idx === 0 ? "eager" : "lazy"}
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105 block"
                  onError={(e) => {
                    (e.currentTarget as HTMLElement).style.display = "none";
                    const fallback = e.currentTarget.parentElement?.querySelector(".blog-fallback-cover");
                    if (fallback) (fallback as HTMLElement).style.display = "block";
                  }}
                />
                <div className="blog-fallback-cover absolute inset-0 hidden">
                  <BlogCoverGraphic slug={post.slug} category={post.category} />
                </div>

                <div className="absolute top-3.5 right-3.5 z-10 pointer-events-none">
                  <span className="rounded-full bg-background/90 backdrop-blur-md border border-border/70 px-3 py-1 text-[11px] font-bold text-primary shadow-xs">
                    {post.category}
                  </span>
                </div>
              </div>

              {/* محتوای مقاله داخل باکس */}
              <div className="md:col-span-7 flex flex-col justify-between gap-3 p-4 sm:p-6">
                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-center gap-3 text-[11px] font-sans text-muted-foreground">
                    <span className="inline-flex items-center gap-1 font-medium">
                      <Clock className="h-3.5 w-3.5 text-primary/80" />
                      <span>{toPersianDigits(post.readTime)}</span>
                    </span>
                    <span className="opacity-40">•</span>
                    <span className="font-medium">{toPersianDigits(post.date)}</span>
                  </div>

                  <h3 className="text-sm sm:text-lg font-black leading-snug text-foreground">
                    <Link
                      to="/blog/$slug"
                      params={{ slug: post.slug }}
                      preload="intent"
                      className="transition-colors group-hover:text-primary line-clamp-2 focus:outline-none"
                    >
                      {post.title}
                    </Link>
                  </h3>

                  <p className="text-xs sm:text-sm text-muted-foreground/90 leading-6 line-clamp-2">
                    {post.excerpt}
                  </p>
                </div>

                <div className="pt-2.5 border-t border-border/50 flex items-center justify-between gap-3">
                  <Link
                    to="/blog/$slug"
                    params={{ slug: post.slug }}
                    preload="intent"
                    className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-3.5 py-2 text-xs font-bold text-primary-foreground shadow-sm shadow-primary/20 transition-all hover:opacity-90 active:scale-95"
                  >
                    <span>مطالعه مقاله</span>
                    <ArrowLeft className="h-3.5 w-3.5" />
                  </Link>

                  <span className="text-xs font-sans font-bold text-muted-foreground select-none">
                    {toPersianDigits(idx + 1)} از {toPersianDigits(featuredPosts.length)}
                  </span>
                </div>
              </div>
            </article>
          ))}
        </div>

        {/* کنترل‌ها و نشانگر پایین باکس */}
        {featuredPosts.length > 1 && (
          <div className="flex items-center justify-between gap-3 border-t border-border/50 bg-secondary/20 px-4 py-2.5 sm:px-6">
            <div className="flex items-center gap-1.5">
              {featuredPosts.map((post, idx) => (
                <button
                  key={post.slug}
                  type="button"
                  onClick={() => setActiveIndex(idx)}
                  aria-label={`مقاله ${idx + 1}: ${post.title}`}
                  className={`h-2 rounded-full transition-all duration-300 cursor-pointer ${
                    idx === activeIndex
                      ? "w-6 bg-primary"
                      : "w-2 bg-muted-foreground/30 hover:bg-muted-foreground/60"
                  }`}
                />
              ))}
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={goPrev}
                aria-label="مقاله قبلی"
                className="grid h-8 w-8 place-items-center rounded-xl border border-border/80 bg-background/80 text-foreground transition-all hover:border-primary/50 hover:text-primary active:scale-95 cursor-pointer"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={goNext}
                aria-label="مقاله بعدی"
                className="grid h-8 w-8 place-items-center rounded-xl border border-border/80 bg-background/80 text-foreground transition-all hover:border-primary/50 hover:text-primary active:scale-95 cursor-pointer"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </Section>
  );
}
