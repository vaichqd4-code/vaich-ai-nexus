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
      className="flex flex-col items-center justify-center rounded-2xl border border-border/80 bg-white dark:bg-card p-3 shadow-xs hover:-translate-y-0.5 hover:border-primary/50 hover:shadow-md transition-all min-h-[112px] w-full"
    >
      <img
        src="/torob-logo.png"
        width={76}
        height={76}
        loading="lazy"
        decoding="async"
        alt="فروشگاه تاییدشده در ترب"
        className="max-h-[76px] w-auto object-contain block"
      />
    </a>
  );
}
