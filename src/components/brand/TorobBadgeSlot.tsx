const TOROB_STORE_URL =
  (import.meta.env.VITE_TOROB_STORE_URL as string | undefined) ||
  "https://torob.com/shop/534517/خدمات-دیجیتال-وایچ/";

export function TorobBadgeSlot() {
  return (
    <a
      href={TOROB_STORE_URL}
      target="_blank"
      rel="noopener noreferrer"
      title="فروشگاه تاییدشده در ترب (Torob)"
      className="group flex flex-col items-center justify-center gap-2 rounded-2xl border border-border/80 bg-white dark:bg-card p-3 shadow-xs hover:-translate-y-0.5 hover:border-rose-500/50 hover:shadow-md transition-all min-h-[112px] w-full text-center"
    >
      <svg
        width="40"
        height="40"
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="h-10 w-10 shrink-0 transition-transform duration-200 group-hover:scale-105"
      >
        <rect width="40" height="40" rx="12" fill="#D73948" fillOpacity="0.12" />
        <path
          d="M20 10.5C15.5 10.5 12.2 13.8 12.2 18.2C12.2 21.8 14.3 25 17.5 27.2C18.9 28.2 19.6 29 20 29.8C20.4 29 21.1 28.2 22.5 27.2C25.7 25 27.8 21.8 27.8 18.2C27.8 13.8 24.5 10.5 20 10.5Z"
          fill="#D73948"
        />
        <path
          d="M17.5 12.5C18.3 10.7 19.5 9.8 20.8 9.5C20.7 10.8 20.1 11.9 19.2 12.7"
          stroke="#10B981"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <circle cx="20" cy="18.5" r="2.6" fill="#FFFFFF" />
      </svg>
      <div className="leading-tight">
        <div className="text-[11px] font-black text-foreground">ترب (Torob)</div>
        <div className="text-[10px] font-medium text-rose-600 dark:text-rose-400">
          فروشگاه تاییدشده در ترب
        </div>
      </div>
    </a>
  );
}
