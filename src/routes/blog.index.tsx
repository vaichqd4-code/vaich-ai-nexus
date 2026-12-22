import { getLiveSiteConfigFn } from "@/lib/site-config.server";
import { breadcrumbSchema, jsonLdScript, pageHead } from "@/lib/seo-pages";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState, useMemo } from "react";
import { Section } from "@/components/layout/Section";
import { useBlogPosts, BLOG_POSTS, mergeBlogPosts, toBlogTeaser, type BlogPost } from "@/lib/blog-data";
import { BlogCoverGraphic } from "@/components/blog/BlogCoverGraphic";
import { Clock, ArrowLeft, BookOpen, Search, Sparkles, ChevronRight, ChevronLeft } from "lucide-react";
import { cn } from "@/lib/utils";

const archiveNumber = new Intl.NumberFormat("fa-IR", { useGrouping: false });

type BlogSearch = {
  page?: number;
  category?: string;
  q?: string;
};

export const Route = createFileRoute("/blog/")({
  validateSearch: (search: Record<string, unknown>): BlogSearch => {
    const rawPage = Number(search.page);
    const validPage = Number.isSafeInteger(rawPage) && rawPage > 1 ? rawPage : undefined;
    const cat = typeof search.category === "string" && search.category.trim() && search.category !== "همه"
      ? search.category.trim()
      : undefined;
    const query = typeof search.q === "string" && search.q.trim() ? search.q.trim() : undefined;

    return {
      ...(validPage ? { page: validPage } : {}),
      ...(cat ? { category: cat } : {}),
      ...(query ? { q: query } : {}),
    };
  },
  loader: async () => mergeBlogPosts(BLOG_POSTS, (await getLiveSiteConfigFn()).blogPosts ?? []).map(toBlogTeaser),
  head: ({ match, loaderData }) => {
    const search = match.search;
    const allPosts = loaderData ?? BLOG_POSTS;
    const category = allPosts.some((p) => p.category.trim() === search.category) ? search.category : undefined;
    const count = category ? allPosts.filter((p) => p.category.trim() === category).length : allPosts.length;
    const beyondArchive = Boolean(search.page && search.page > Math.max(1, Math.ceil(count / PAGE_SIZE)));
    const parts = [
      ...(category ? [`category=${encodeURIComponent(category)}`] : []),
      ...(search.page && Number(search.page) > 1 ? [`page=${Number(search.page)}`] : []),
    ];
    const href = `/blog${parts.length ? `?${parts.join("&")}` : ""}`;
    const title = category ? `مقالات ${category}` : "مجلهٔ هوش مصنوعی و بهره‌وری دیجیتال";
    const page = parts.some((part) => part.startsWith("page=")) ? `، صفحهٔ ${archiveNumber.format(search.page ?? 1)}` : "";
    return {
      ...pageHead(href, `${title}${page} | وایچ`,
        category ? `آرشیو راهنماها و مقاله‌های «${category}» در مجلهٔ وایچ${page}.`
          : `راهنماهای عملی انتخاب ابزارهای هوش مصنوعی و برنامه‌ریزی دیجیتال در مجلهٔ وایچ${page}.`,
        beyondArchive || Boolean(search.q) || Boolean(search.category && !category)),
      scripts: [jsonLdScript(breadcrumbSchema(category
        ? [{ name: "مجله و مقالات آموزشی", href: "/blog" }, { name: `${category}${page}`, href }]
        : [{ name: "مجله و مقالات آموزشی", href: "/blog" },
          ...(page ? [{ name: `صفحهٔ ${archiveNumber.format(search.page ?? 1)}`, href }] : [])]))],
    };
  },
  component: BlogArchivePage,
});

const PAGE_SIZE = 6;

function BlogArchivePage() {
  const { page = 1, category, q } = Route.useSearch();
  const navigate = useNavigate({ from: Route.fullPath });
  const posts = useBlogPosts(Route.useLoaderData());
  const postList = posts && posts.length > 0 ? posts : BLOG_POSTS;

  const [searchInput, setSearchInput] = useState(q || "");

  // Categories extracted dynamically from posts
  const categories = useMemo(() => {
    const set = new Set<string>();
    postList.forEach((p) => {
      if (p.category) set.add(p.category.trim());
    });
    return ["همه", ...Array.from(set)];
  }, [postList]);

  // Filter posts by category and search query
  const filteredPosts = useMemo(() => {
    return postList.filter((post) => {
      if (category && category !== "همه" && post.category.trim() !== category) {
        return false;
      }
      if (q && q.trim()) {
        const query = q.trim().toLowerCase();
        const inTitle = post.title.toLowerCase().includes(query);
        const inExcerpt = post.excerpt.toLowerCase().includes(query);
        const inCategory = post.category.toLowerCase().includes(query);
        if (!inTitle && !inExcerpt && !inCategory) return false;
      }
      return true;
    });
  }, [postList, category, q]);

  // Pagination calculation
  const totalPages = Math.max(1, Math.ceil(filteredPosts.length / PAGE_SIZE));
  const currentPage = Math.min(Math.max(1, page), totalPages);
  const pageLabel = currentPage > 1 ? `صفحهٔ ${archiveNumber.format(currentPage)}` : null;
  const paginatedPosts = useMemo(() => {
    const start = (currentPage - 1) * PAGE_SIZE;
    return filteredPosts.slice(start, start + PAGE_SIZE);
  }, [filteredPosts, currentPage]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    navigate({
      search: (prev) => ({
        ...prev,
        page: undefined,
        q: searchInput.trim() || undefined,
      }),
    });
  };

  return (
    <div className="min-h-screen py-8 sm:py-12">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Breadcrumb Navigation */}
        <nav
          aria-label="مسیر راهنما"
          className="mb-8 flex items-center gap-2 text-xs sm:text-sm text-muted-foreground"
        >
          <Link to="/" className="hover:text-primary transition-colors">
            صفحه اصلی
          </Link>
          <span>/</span>
          {category || pageLabel ? <>
            <Link to="/blog" search={{}} className="hover:text-primary">مجله و مقالات آموزشی</Link>
            <span aria-hidden="true">/</span>
            <span aria-current="page" className="font-semibold text-foreground">
              {[category, pageLabel].filter(Boolean).join("، ")}
            </span>
          </> : <span aria-current="page" className="font-semibold text-foreground">مجله و مقالات آموزشی</span>}
        </nav>

        {/* Hero Section */}
        <div className="relative mb-10 overflow-hidden rounded-3xl border border-border/70 bg-card/60 p-6 sm:p-10 backdrop-blur-xl">
          <div className="relative z-10 max-w-3xl space-y-4">
            <div className="inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-3.5 py-1 text-xs font-bold text-primary">
              <Sparkles className="h-3.5 w-3.5" />
              <span>پایگاه دانش، راهنماهای کاربردی و یادداشت‌های تخصصی</span>
            </div>
            <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-foreground">
              {category ? `مقالات ${category}` : "مجلهٔ تخصصی هوش مصنوعی و بهره‌وری دیجیتال"}
              {pageLabel ? `، ${pageLabel}` : ""}
            </h1>
            <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
              تحلیل‌های عمیق درباره تازه‌ترین مدل‌های زبان بزرگ، راهنماهای گام‌به‌گام برنامه‌ریزی دیجیتال و ترفندهای عملی برای ارتقای راندمان کاری و تحصیلی
            </p>
          </div>

          {/* Search Bar */}
          <form onSubmit={handleSearchSubmit} className="relative z-10 mt-6 max-w-xl">
            <label htmlFor="blog-search" className="sr-only">
              جستجو در مقالات
            </label>
            <div className="relative flex items-center">
              <input
                id="blog-search"
                name="q"
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="جستجو در عنوان یا متن مقالات..."
                className="w-full rounded-2xl border border-border/80 bg-background/80 py-3 pr-11 pl-24 text-xs sm:text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none shadow-inner"
              />
              <Search className="pointer-events-none absolute right-3.5 h-4 w-4 text-muted-foreground" />
              <button
                type="submit"
                className="absolute left-2 rounded-xl bg-primary px-3.5 py-1.5 text-xs font-bold text-primary-foreground hover:bg-primary/90 transition-colors shadow-xs cursor-pointer"
              >
                جستجو
              </button>
            </div>
          </form>
        </div>

        {/* Category Filter Pills */}
        <div className="mb-8 flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
          {categories.map((cat) => {
            const isSelected = (!category && cat === "همه") || category === cat;
            return (
              <Link
                key={cat}
                to="/blog"
                search={{ ...(cat === "همه" ? {} : { category: cat }), ...(q ? { q } : {}) }}
                aria-current={isSelected ? "page" : undefined}
                className={cn(
                  "rounded-full px-4 py-2 text-xs font-bold transition-all whitespace-nowrap cursor-pointer shadow-xs",
                  isSelected
                    ? "bg-primary text-primary-foreground border border-primary/40 shadow-primary/20"
                    : "bg-secondary/60 text-muted-foreground hover:text-foreground hover:bg-secondary border border-border/60"
                )}
              >
                {cat}
              </Link>
            );
          })}
        </div>

        {/* Results Counter */}
        <div className="mb-6 flex items-center justify-between text-xs text-muted-foreground px-1">
          <span>
            {paginatedPosts.length > 0
              ? `نمایش مقاله‌های ${archiveNumber.format((currentPage - 1) * PAGE_SIZE + 1)} تا ${archiveNumber.format((currentPage - 1) * PAGE_SIZE + paginatedPosts.length)} از ${archiveNumber.format(filteredPosts.length)} مقاله`
              : "مقاله‌ای برای نمایش نیست"}
            {category && category !== "همه" ? ` در دسته «${category}»` : ""}
            {q ? ` برای عبارت «${q}»` : ""}
          </span>
          {(category || q) && (
            <button
              type="button"
              onClick={() => {
                setSearchInput("");
                navigate({ search: {} });
              }}
              className="text-primary hover:underline font-semibold cursor-pointer"
            >
              پاک‌سازی فیلترها
            </button>
          )}
        </div>

        {/* Articles Grid */}
        {paginatedPosts.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-border p-12 text-center space-y-3">
            <BookOpen className="mx-auto h-8 w-8 text-muted-foreground/60" />
            <p className="text-base font-bold text-foreground">مقاله‌ای با این مشخصات یافت نشد</p>
            <p className="text-xs text-muted-foreground max-w-sm mx-auto">
              می‌توانید کلمه کلیدی دیگری را جستجو کنید یا فیلتر دسته‌بندی را به «همه» تغییر دهید.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchInput("");
                navigate({ search: {} });
              }}
              className="mt-2 rounded-xl bg-primary px-4 py-2 text-xs font-bold text-primary-foreground"
            >
              مشاهده همه مقالات
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {paginatedPosts.map((post) => (
              <article
                key={post.slug}
                className="group relative flex flex-col justify-between rounded-3xl border border-border/80 bg-card/75 backdrop-blur-md overflow-hidden transition-all duration-300 hover:-translate-y-1 hover:border-primary/50 hover:shadow-xl hover:shadow-primary/5"
              >
                {/* Cover Image Container */}
                <div className="relative aspect-[16/10] w-full overflow-hidden bg-neutral-950">
                  <img
                    src={post.coverImage}
                    alt={post.coverAlt ?? `تصویر جلد مقالهٔ ${post.title}`}
                    width={340}
                    height={212}
                    loading="lazy"
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                    onError={(e) => {
                      (e.currentTarget as HTMLElement).style.display = "none";
                      const fallback = e.currentTarget.parentElement?.querySelector(".blog-fallback-cover");
                      if (fallback) (fallback as HTMLElement).style.display = "block";
                    }}
                  />
                  <div className="blog-fallback-cover absolute inset-0 hidden">
                    <BlogCoverGraphic slug={post.slug} category={post.category} />
                  </div>

                  <div className="absolute top-3 right-3 z-20 pointer-events-none" aria-hidden="true">
                    <span className="rounded-full bg-background/90 backdrop-blur-md border border-border/70 px-2.5 py-0.5 text-[11px] font-bold text-primary shadow-xs">
                      {post.category}
                    </span>
                  </div>
                </div>

                {/* Card Body */}
                <div className="flex flex-1 flex-col p-4 sm:p-5 justify-between gap-3">
                  <div className="space-y-2">
                    <h2 className="text-sm sm:text-[15px] font-bold leading-snug text-foreground">
                      <Link
                        to="/blog/$slug"
                        params={{ slug: post.slug }}
                        preload="intent"
                        className="focus:outline-none transition-colors group-hover:text-primary line-clamp-2 after:absolute after:inset-0 after:z-10"
                      >
                        {post.title}
                      </Link>
                    </h2>
                    <p className="text-xs text-muted-foreground/90 line-clamp-2 leading-relaxed font-normal">
                      {post.excerpt}
                    </p>
                  </div>

                  {/* Card Meta & Action Footer */}
                  <div className="pt-3 border-t border-border/50 flex items-center justify-between text-xs" aria-hidden="true">
                    <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                      <Clock className="h-3.5 w-3.5 text-primary/70" />
                      <span>{post.readTime}</span>
                    </div>

                    <span className="inline-flex items-center gap-1 text-xs font-bold text-primary group-hover:translate-x-[-3px] transition-transform">
                      <span>مطالعه مقاله</span>
                      <ArrowLeft className="h-3.5 w-3.5" />
                    </span>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}

        {/* Crawlable Pagination Controls */}
        {totalPages > 1 && (
          <nav aria-label="صفحه‌بندی مقالات" className="mt-12 flex items-center justify-center gap-2">
            {currentPage > 1 ? (
              <Link
                to="/blog"
                search={{ page: currentPage - 1 > 1 ? currentPage - 1 : undefined, category, q }}
                className="flex items-center gap-1 rounded-xl border border-border/80 bg-secondary/50 px-3 py-2 text-xs font-bold text-foreground hover:bg-secondary transition-colors"
                aria-label="صفحه قبلی"
              >
                <ChevronRight className="h-4 w-4" />
                <span>قبلی</span>
              </Link>
            ) : null}

            {Array.from({ length: totalPages }).map((_, idx) => {
              const pNum = idx + 1;
              const isCurrent = pNum === currentPage;
              return (
                <Link
                  key={pNum}
                  to="/blog"
                  search={{ page: pNum > 1 ? pNum : undefined, category, q }}
                  className={cn(
                    "grid h-9 w-9 place-items-center rounded-xl text-xs font-bold transition-all",
                    isCurrent
                      ? "bg-primary text-primary-foreground shadow-md shadow-primary/20 pointer-events-none"
                      : "border border-border/80 bg-secondary/50 text-foreground hover:bg-secondary"
                  )}
                  aria-current={isCurrent ? "page" : undefined}
                >
                  {pNum}
                </Link>
              );
            })}

            {currentPage < totalPages ? (
              <Link
                to="/blog"
                search={{ page: currentPage + 1, category, q }}
                className="flex items-center gap-1 rounded-xl border border-border/80 bg-secondary/50 px-3 py-2 text-xs font-bold text-foreground hover:bg-secondary transition-colors"
                aria-label="صفحه بعدی"
              >
                <span>بعدی</span>
                <ChevronLeft className="h-4 w-4" />
              </Link>
            ) : null}
          </nav>
        )}
      </div>
    </div>
  );
}
