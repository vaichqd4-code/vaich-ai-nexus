import { Link } from "@tanstack/react-router";
import { getRelatedInternalLinks } from "@/data/internalLinksMap";

export function RelatedLinksModule({
  currentPath,
  title = "مطالب و محصولات مرتبط در وایچ",
}: {
  currentPath: string;
  title?: string;
}) {
  const links = getRelatedInternalLinks(currentPath, 4);
  if (links.length === 0) return null;

  return (
    <section
      aria-label={title}
      className="mt-10 rounded-3xl border border-border/70 bg-card/60 p-5 sm:p-6 backdrop-blur-md"
    >
      <div className="mb-4 flex items-center justify-between gap-2">
        <h2 className="text-base sm:text-lg font-extrabold text-foreground">{title}</h2>
        <span className="text-xs font-medium text-muted-foreground">پیشنهادهای مرتبط</span>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {links.map((link) => (
          <Link
            key={link.href}
            to={link.href as any}
            className="group flex flex-col justify-between rounded-2xl border border-border/60 bg-background/70 p-3.5 transition-all hover:border-primary/50 hover:bg-primary/5"
          >
            <div className="flex items-start justify-between gap-2">
              <span className="text-sm font-bold text-foreground group-hover:text-primary transition-colors leading-snug">
                {link.anchorText}
              </span>
              {link.badge && (
                <span className="shrink-0 rounded-full bg-primary/15 px-2 py-0.5 text-[10px] font-bold text-primary">
                  {link.badge}
                </span>
              )}
            </div>
            <p className="mt-1.5 text-xs text-muted-foreground line-clamp-2">{link.description}</p>
          </Link>
        ))}
      </div>
    </section>
  );
}
