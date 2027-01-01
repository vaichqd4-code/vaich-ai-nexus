import { getCatalogFacts } from "@/data/catalogFactsDec20";
import { getVerifiedAiModelNotes } from "@/data/verifiedAiModels";
import { PRODUCT_EDITORIAL_SOURCES, type ProductEditorial } from "@/data/productEditorial";

export function ProductEditorialSection({ entry, slug }: { entry: ProductEditorial; slug: string }) {
  const source = PRODUCT_EDITORIAL_SOURCES[slug];
  const modelNotes = getVerifiedAiModelNotes(slug);
  const catalogFacts = getCatalogFacts(slug);
  const modelSources = [...(modelNotes?.sources ?? []), ...(catalogFacts?.sources ?? [])];
  const additionalFacts = modelNotes && slug !== "chatgpt-plus" ? catalogFacts?.highlights ?? [] : [];
  return (
    <div className="mt-8 space-y-5">
      <section aria-labelledby="product-decision" className="rounded-3xl border border-border/70 bg-card/70 p-5 sm:p-7">
        <h2 id="product-decision" className="text-base font-extrabold text-foreground sm:text-xl">{entry.secondary}</h2>
        <ul className="mt-4 list-disc space-y-2 ps-5 text-sm leading-7 text-muted-foreground">
          {entry.points.map(point => <li key={point}>{point}</li>)}
        </ul>
        {additionalFacts.length > 0 && (
          <ul aria-label="جزئیات بررسی‌شدهٔ پلن" className="mt-4 list-disc space-y-2 ps-5 text-sm leading-7 text-muted-foreground">
            {additionalFacts.map(fact => <li key={fact}>{fact}</li>)}
          </ul>
        )}
        {(source || modelSources.length > 0) && (
          <ul aria-label="منابع رسمی قابلیت‌ها و شرایط" className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-xs">
            {[...new Map([...(source ? [source] : []), ...modelSources].map(ref => [ref.href, ref])).values()].map(ref => (
              <li key={ref.href}>
                <a className="text-primary underline underline-offset-4" href={ref.href} rel="noopener noreferrer" target="_blank">
                  {ref.label}
                </a>
              </li>
            ))}
          </ul>
        )}
      </section>
      <section aria-labelledby="product-faq" className="rounded-3xl border border-border/70 bg-card/70 p-5 sm:p-7">
        <h2 id="product-faq" className="text-base font-extrabold text-foreground sm:text-xl">پرسش‌های متداول</h2>
        <div className="mt-4 space-y-3">
          {entry.faq.map(({ question, answer }) => (
            <details key={question} className="rounded-2xl border border-border/70 bg-background/60 p-4">
              <summary className="cursor-pointer text-sm font-bold leading-6 text-foreground">{question}</summary>
              <p className="mt-2 text-sm leading-7 text-muted-foreground">{answer}</p>
            </details>
          ))}
        </div>
      </section>
    </div>
  );
}
