import { Link } from "@tanstack/react-router";
import type { Crumb } from "@/lib/seo-pages";

export function PageBreadcrumbs({ crumbs }: { crumbs: Crumb[] }) {
  return (
    <nav aria-label="مسیر راهنما" className="mx-auto max-w-7xl px-4 pt-5 text-xs text-muted-foreground sm:px-6 lg:px-8">
      <ol className="flex flex-wrap items-center gap-2">
        <li><Link to="/" className="hover:text-primary">صفحه اصلی</Link></li>
        {crumbs.map((crumb, index) => (
          <li key={crumb.href} className="flex items-center gap-2">
            <span aria-hidden="true">/</span>
            {index === crumbs.length - 1 ? (
              <span aria-current="page" className="font-semibold text-foreground">{crumb.name}</span>
            ) : (
              <Link to={crumb.href} className="hover:text-primary">{crumb.name}</Link>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}
