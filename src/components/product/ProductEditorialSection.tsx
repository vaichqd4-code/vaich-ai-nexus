import { PRODUCT_EDITORIAL_SOURCES, type ProductEditorial } from "@/data/productEditorial";

export function ProductEditorialSection({ entry, slug }: { entry: ProductEditorial; slug: string }) {
  const source = PRODUCT_EDITORIAL_SOURCES[slug];
  return (
    <div className="mt-8 space-y-5">
      <section aria-labelledby="product-decision" className="rounded-3xl border border-border/70 bg-card/70 p-5 sm:p-7">
        <h2 id="product-decision" className="text-base font-extrabold text-foreground sm:text-xl">{entry.secondary}</h2>
        <ul className="mt-4 list-disc space-y-2 ps-5 text-sm leading-7 text-muted-foreground">
          {entry.points.map(point => <li key={point}>{point}</li>)}
        </ul>
        {source && (
          <p className="mt-3 text-xs text-muted-foreground">
            برای بررسی محدودهٔ قابلیت‌ها و شرایط:{" "}
            <a className="text-primary underline underline-offset-4" href={source.href} rel="noopener noreferrer" target="_blank">
              {source.label}
            </a>
          </p>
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
