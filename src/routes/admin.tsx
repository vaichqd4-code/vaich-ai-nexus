import { createFileRoute } from "@tanstack/react-router";
import { lazy, Suspense } from "react";
import { getLiveSiteConfigFn } from "@/lib/site-config.server";

const LazyAdminPage = lazy(() =>
  import("@/components/admin/AdminPage").then((m) => ({ default: m.AdminPage }))
);

export const Route = createFileRoute("/admin")({
  loader: async () => await getLiveSiteConfigFn(),
  headers: () => ({
    "Cache-Control": "no-store, no-cache, must-revalidate",
  }),
  head: () => ({
    meta: [
      { title: "پنل مدیریت فروشگاه | VAICH" },
      { name: "robots", content: "noindex, nofollow" },
    ],
    links: [{ rel: "canonical", href: "https://vaich.ir/admin" }],
  }),
  component: AdminPageWrapper,
});

export function AdminPage() {
  return <AdminPageWrapper />;
}

function AdminPageWrapper() {
  const initialConfig = Route.useLoaderData();
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-background grid place-items-center">
          <div className="flex flex-col items-center gap-3">
            <div className="h-10 w-10 animate-spin rounded-full border-4 border-primary border-t-transparent" />
            <p className="text-sm text-muted-foreground font-medium">در حال بارگذاری پنل مدیریت...</p>
          </div>
        </div>
      }
    >
      <LazyAdminPage initialConfig={initialConfig} />
    </Suspense>
  );
}
