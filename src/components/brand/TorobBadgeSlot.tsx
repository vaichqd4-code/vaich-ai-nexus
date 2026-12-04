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
      className="flex items-center justify-center transition-transform duration-200 hover:scale-105"
    >
      <img
        src="/torob-logo.png"
        width={76}
        height={76}
        loading="eager"
        decoding="async"
        alt="فروشگاه تاییدشده در ترب"
        className="max-h-[76px] w-auto object-contain block"
      />
    </a>
  );
}
