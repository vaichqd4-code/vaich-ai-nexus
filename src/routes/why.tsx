import { PageBreadcrumbs } from "@/components/seo/PageBreadcrumbs";
import { breadcrumbSchema, jsonLdScript, pageHead } from "@/lib/seo-pages";
import { createFileRoute } from "@tanstack/react-router";
import { Features } from "@/components/sections/Features";
import { Trust } from "@/components/sections/Trust";
import { HowItWorks } from "@/components/sections/HowItWorks";
import { SupportCta } from "@/components/sections/SupportCta";

const crumbs = [{ name: "چرا وایچ", href: "/why" }];

export const Route = createFileRoute("/why")({
  head: () => ({
    ...pageHead("/why", "چرا از وایچ خرید کنیم؟ | وایچ", "با شیوهٔ تحویل اشتراک‌ها، پشتیبانی و دسترسی به پلنرهای دیجیتال در فروشگاه وایچ آشنا شوید."),
    scripts: [jsonLdScript(breadcrumbSchema(crumbs))],
  }),
  component: () => (
    <>
      <PageBreadcrumbs crumbs={crumbs} />
      <Features titleAs="h1" />
      <Trust />
      <HowItWorks />
      <SupportCta />
    </>
  ),
});
