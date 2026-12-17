import { Link } from "@tanstack/react-router";
import { getRelatedInternalLinks } from "@/data/internalLinksMap";

export function RelatedLinksModule({
  currentPath,
  title = "راهنماهای مرتبط برای انتخاب بهتر",
  preferredProduct,
}: {
  currentPath: string;
  title?: string;
  preferredProduct?: string | undefined;
}) {
  const links = getRelatedInternalLinks(currentPath, 4, preferredProduct);
  if (!links.length) return null;

  return (
    <section aria-label={title} className="mt-10 rounded-3xl border border-border/70 bg-card/60 p-5 sm:p-6">
      <h2 className="mb-4 text-base font-extrabold text-foreground sm:text-lg">{title}</h2>
      <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {links.map((link) => (
          <li key={link.slug}>
            <Link
              to={link.kind === "product" ? "/products/$slug" : "/blog/$slug"}
              params={{ slug: link.slug }}
              className="group block h-full rounded-2xl border border-border/60 bg-background/70 p-3.5 transition-all hover:border-primary/50 hover:bg-primary/5"
            >
              <span className="text-sm font-bold leading-snug text-foreground group-hover:text-primary">{link.anchorText}</span>
              <span className="mt-1.5 block text-xs text-muted-foreground">{link.description}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
