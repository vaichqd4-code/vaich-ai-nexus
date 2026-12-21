import { PageBreadcrumbs } from "@/components/seo/PageBreadcrumbs";
import { breadcrumbSchema, jsonLdScript, pageHead } from "@/lib/seo-pages";
import { matchesProductCategory, PRODUCT_CATEGORIES } from "@/lib/catalog-seo";
import { useEffect, useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Search } from "lucide-react";
import { Section } from "@/components/layout/Section";
import { ProductCard } from "@/components/product/ProductCard";
import { HowItWorks } from "@/components/sections/HowItWorks";
import { SupportCta } from "@/components/sections/SupportCta";
import { getProductCardTitle } from "@/lib/product-card-title";
import { useDynamicProducts } from "@/lib/products";
import { getStorefrontCatalogConfig } from "@/lib/site-config.server";

type ProductsSearch = {
  q?: string;
  category?: string;
};

const catalogCrumb = { name: "محصولات و اشتراک‌ها", href: "/products" };
const catalogTitle = "محصولات و اشتراک‌های وایچ";

function productCategorySeo(search: ProductsSearch) {
  const category = PRODUCT_CATEGORIES.find((item) => item.id === search.category);
  const href = category ? `/products?category=${encodeURIComponent(category.id)}` : "/products";
  return { category, href, crumbs: category ? [catalogCrumb, { name: category.label, href }] : [catalogCrumb] };
}

export const Route = createFileRoute("/products/")({
  validateSearch: (search: Record<string, unknown>): ProductsSearch => {
    const q = typeof search.q === "string" && search.q.trim() ? search.q.trim() : undefined;
    const category =
      typeof search.category === "string" && search.category.trim() && search.category !== "all"
        ? search.category.trim()
        : undefined;
    return {
      ...(q ? { q } : {}),
      ...(category ? { category } : {}),
    };
  },
  head: ({ match }) => {
    const search = match.search;
    const { category, href, crumbs } = productCategorySeo(search);
    return {
      ...pageHead(href, category ? `${category.label} | وایچ` : `${catalogTitle} | کاتالوگ خرید`,
        category?.summary ?? "قیمت، موجودی و پلن‌های اشتراک هوش مصنوعی، تلگرام، ابزارهای طراحی و پلنرهای گوگل‌شیت را در کاتالوگ وایچ بررسی کنید.",
        Boolean(search.q) || Boolean(search.category && search.category !== "all" && !category)),
      scripts: [jsonLdScript(breadcrumbSchema(crumbs))],
    };
  },
  loader: async () => await getStorefrontCatalogConfig(),
  component: ProductsPage,
});

function ProductsPage() {
  const initialConfig = Route.useLoaderData();
  const { q, category } = Route.useSearch();
  const [search, setSearch] = useState(q || "");
  const selectedCategory = category || "all";
  const { category: categoryInfo, crumbs } = productCategorySeo({ ...(category ? { category } : {}) });
  const { products } = useDynamicProducts(initialConfig);

  useEffect(() => {
    setSearch(q || "");
  }, [q]);

  const categories = [{ id: "all", label: "همه محصولات" }, ...PRODUCT_CATEGORIES];

  const filteredProducts = useMemo(() => {
    let result = products;

    // Filter by selected category pill
    if (selectedCategory !== "all") {
      result = result.filter((p) => matchesProductCategory(p, selectedCategory));
    }

    const query = search.trim().toLowerCase();
    if (!query) return result;

    return result.filter((product) => {
      const searchableText = [
        getProductCardTitle(product),
        product.slug,
        product.description,
        product.duration ?? "",
      ]
        .join(" ")
        .toLowerCase();

      return searchableText.includes(query);
    });
  }, [search, selectedCategory, products]);

  return (
    <>
      <PageBreadcrumbs crumbs={crumbs} />
      <Section
        className="aurora"
        title={categoryInfo?.label ?? catalogTitle}
        titleAs="h1"
        subtitle={categoryInfo?.summary ?? "سرویس موردنظر خود را انتخاب کنید و تفاوت پلن‌ها را بررسی کنید."}
      >
        {/* Search & Category Filter Pills */}
        <div className="mb-8 space-y-4">
          <label htmlFor="product-search" className="sr-only">
            جستجوی محصول
          </label>

          <div className="relative mx-auto max-w-2xl">
            <input
              id="product-search"
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="جستجوی محصول (مثال: پلنر، تلگرام پرمیوم، استارز، کانوا، Gemini, ChatGPT)..."
              className="w-full rounded-2xl border border-border bg-card/70 px-5 py-3.5 pr-5 pl-12 text-right text-sm sm:text-base outline-none transition-all duration-300 placeholder:text-muted-foreground focus:border-neon-purple/60 focus:ring-2 focus:ring-neon-purple/20 shadow-xs"
              dir="rtl"
              autoComplete="off"
            />

            <span
              aria-hidden="true"
              className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground"
            >
              <Search className="w-5 h-5" />
            </span>
          </div>

          {/* Quick Filter Pills */}
          <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
            {categories.map((cat) => {
              const isActive = selectedCategory === cat.id;
              return (
                <Link
                  key={cat.id}
                  to="/products"
                  search={{ ...(cat.id === "all" ? {} : { category: cat.id }), ...(search.trim() ? { q: search.trim() } : {}) }}
                  aria-current={isActive ? "page" : undefined}
                  className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-all ${isActive
                    ? "bg-primary text-white shadow-md shadow-primary/25 ring-2 ring-primary/30"
                    : "border border-border/80 bg-card/70 text-muted-foreground hover:bg-secondary hover:text-foreground"
                    }`}
                >
                  {cat.label}
                </Link>
              );
            })}
          </div>
        </div>

        {/* Products */}
        {filteredProducts.length > 0 ? (
          <div className="grid grid-cols-2 gap-2.5 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
            {filteredProducts.map((product, idx) => (
              <ProductCard key={product.slug} product={product} headingAs="h2" eager={idx < 4} />
            ))}
          </div>
        ) : (
          <div className="rounded-3xl border border-border bg-card/70 px-6 py-12 text-center">
            <p className="text-lg font-bold">محصولی با این مشخصات پیدا نشد</p>
            <p className="mt-2 text-sm text-muted-foreground">
              فیلتر را به حالت «همه محصولات» برگردانید یا عبارت دیگری را جستجو کنید.
            </p>
            <Link to="/products" search={{}} onClick={() => setSearch("")}
              className="mt-4 rounded-full bg-primary px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-primary/90 transition-all"
            >
              نمایش همه محصولات
            </Link>
          </div>
        )}
      </Section>

      <HowItWorks />
      <SupportCta />
    </>
  );
}
