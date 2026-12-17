import { PageBreadcrumbs } from "@/components/seo/PageBreadcrumbs";
import { breadcrumbSchema, jsonLdScript, pageHead } from "@/lib/seo-pages";
import { createFileRoute } from "@tanstack/react-router";
import { Faq, faqItems } from "@/components/sections/Faq";
import { SupportCta } from "@/components/sections/SupportCta";

const crumbs = [{ name: "پرسش‌های متداول", href: "/faq" }];

export const Route = createFileRoute("/faq")({
  head: () => ({
    ...pageHead("/faq", "پرسش‌های متداول خرید اشتراک | وایچ", "پاسخ پرسش‌های رایج دربارهٔ خرید، پرداخت، فعال‌سازی و تحویل اشتراک‌های هوش مصنوعی و خدمات دیجیتال وایچ."),
    scripts: [jsonLdScript(breadcrumbSchema(crumbs))],
  }),
  component: FaqPageComponent,
});

function FaqPageComponent() {
  const faqSchema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqItems.map((item) => ({
      "@type": "Question",
      name: item.q,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.a,
      },
    })),
  };

  return (
    <>
      <PageBreadcrumbs crumbs={crumbs} />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
      />
      <Faq titleAs="h1" />
      <SupportCta />
    </>
  );
}
