import { cn } from "@/lib/utils";

export const PRESET_LOGOS: Record<string, string> = {
  gemini: "/gemini-60d-icon.webp",
  "gemini-pro": "/gemini-pro-18m-icon.webp",
  "gemini-plus": "/gemini-plus-icon.webp",
  "super-grok": "/grok-logo.jpg",
  grok: "/grok-logo.jpg",
  "higgsfield-ai": "/higgsfield-logo.jpg",
  higgsfield: "/higgsfield-logo.jpg",
  "capcut-pro": "/capcut-logo.jpg",
  capcut: "/capcut-logo.jpg",
  netflix: "/netflix-logo.jpg",
  spotify: "/spotify-logo.jpg",
  chatgpt: "/chatgpt-logo.svg",
  "chatgpt-plus": "/chatgpt-logo.svg",
  "اشتراک chatgpt plus شخصی": "/chatgpt-logo.svg",
  claude: "/claude-icon.webp",
  "claude-pro": "/claude-icon.webp",
  copilot: "/microsoft-copilot-logo.svg",
  "microsoft-copilot-pro": "/microsoft-copilot-logo.svg",
  "telegram-premium": "/telegram-premium-icon.webp",
  "telegram-stars": "/telegram-stars-icon.webp",
  "canva-pro": "/canva-pro-icon.webp",
};

export function getProductLogo(slug: string, iconUrl?: string): string | undefined {
  if (iconUrl && iconUrl.trim().length > 0) {
    const raw = iconUrl.trim();
    if (raw.startsWith("/product-logos/")) return raw;
    if (raw.includes("Claude-") || raw.includes("claude-icon") || raw.toLowerCase().includes("claude")) return "/claude-icon.webp";
    if (raw.toLowerCase().includes("copilot")) return "/microsoft-copilot-logo.svg";
    if (raw.includes("gemini-plus")) return "/gemini-plus-icon.webp";
    if (raw.includes("377481f6") || raw.includes("gemini-pro-18m-icon") || raw.includes("gemini-pro")) return "/gemini-pro-18m-icon.webp";
    if (raw.includes("7ea4822f") || raw.includes("gemini-60d-icon") || raw.includes("gemini")) return "/gemini-60d-icon.webp";
    if (raw.includes("grok")) return "/grok-logo.jpg";
    if (raw.includes("higgsfield")) return "/higgsfield-logo.jpg";
    if (raw.includes("capcut")) return "/capcut-logo.jpg";
    if (raw.includes("netflix")) return "/netflix-logo.jpg";
    if (raw.includes("spotify")) return "/spotify-logo.jpg";
    if (raw.includes("telegram-premium")) return "/telegram-premium-icon.webp";
    if (raw.includes("telegram-stars")) return "/telegram-stars-icon.webp";
    if (raw.includes("canva-pro")) return "/canva-pro-icon.webp";
    return raw;
  }
  if (!slug) return undefined;
  if (PRESET_LOGOS[slug]) return PRESET_LOGOS[slug];

  const sLower = slug.toLowerCase();
  if (sLower.includes("telegram-premium")) return PRESET_LOGOS["telegram-premium"];
  if (sLower.includes("telegram-stars") || sLower.includes("stars")) return PRESET_LOGOS["telegram-stars"];
  if (sLower.includes("canva")) return PRESET_LOGOS["canva-pro"];
  if (sLower.includes("grok")) return PRESET_LOGOS["super-grok"];
  if (sLower.includes("higgsfield")) return PRESET_LOGOS["higgsfield-ai"];
  if (sLower.includes("capcut")) return PRESET_LOGOS["capcut-pro"];
  if (sLower.includes("netflix")) return PRESET_LOGOS["netflix"];
  if (sLower.includes("spotify")) return PRESET_LOGOS["spotify"];
  if (sLower === "gemini-plus" || sLower.includes("gemini-plus")) return PRESET_LOGOS["gemini-plus"];
  if (sLower === "gemini-pro" || sLower.includes("gemini-pro") || sLower.includes("18")) return PRESET_LOGOS["gemini-pro"];
  if (sLower === "gemini" || sLower.includes("gemini")) return PRESET_LOGOS["gemini"];
  if (sLower.includes("chatgpt") || sLower.includes("gpt")) return PRESET_LOGOS["chatgpt"];
  if (sLower.includes("claude")) return PRESET_LOGOS["claude"];
  if (sLower.includes("copilot")) return PRESET_LOGOS["copilot"];
  return undefined;
}

export function isSquareStorefrontLogo(logo?: string) {
  return Boolean(logo?.startsWith("/product-logos/") && logo.endsWith("-square.webp"));
}

export function ServiceIcon({
  slug,
  iconUrl,
  className,
  imgClassName,
  alt,
  imageFit = "contain",
}: {
  slug: string;
  iconUrl?: string | undefined;
  className?: string | undefined;
  imgClassName?: string | undefined;
  alt?: string;
  imageFit?: ("contain" | "cover") | undefined;
}) {
  const logo = getProductLogo(slug, iconUrl);
  const squareLogo = isSquareStorefrontLogo(logo);
  const fill = imageFit === "cover" || squareLogo;
  const cleanSlug = slug ? slug.replace(/^vaich[-_]?/i, "") : "";
  const initial = cleanSlug ? cleanSlug.charAt(0).toUpperCase() : "AI";

  return (
    <span
      className={cn(
        "grid h-14 w-14 shrink-0 place-items-center rounded-2xl sm:rounded-3xl border border-border/80 bg-linear-to-b from-secondary/70 to-secondary/40 shadow-[0_0_28px_-16px_var(--neon-blue)] transition-all overflow-hidden",
        fill ? "p-0" : "p-1.5 sm:p-2",
        className,
      )}
      style={{
        WebkitMaskImage: "-webkit-radial-gradient(white, black)",
        maskImage: "radial-gradient(white, black)",
        transform: "translateZ(0)",
      }}
    >
      {logo ? (
        <span
          className={cn(
            "h-full w-full overflow-hidden flex items-center justify-center",
            fill ? "rounded-2xl sm:rounded-3xl" : "rounded-xl sm:rounded-2xl",
          )}
          style={{
            WebkitMaskImage: "-webkit-radial-gradient(white, black)",
            maskImage: "radial-gradient(white, black)",
            transform: "translateZ(0)",
          }}
        >
          <img
            src={logo}
            alt={alt ?? slug}
            width={logo.startsWith("/product-logos/") ? 640 : 96}
            height={squareLogo ? 640 : logo.startsWith("/product-logos/") ? 448 : 96}
            decoding="async"
            className={cn(
              fill
                ? "h-full w-full object-cover object-center"
                : "h-full w-full object-contain object-center rounded-xl sm:rounded-2xl drop-shadow-sm",
              imgClassName,
            )}
            loading="eager"
            fetchPriority="high"
          />
        </span>
      ) : (
        <span className="text-neon-blue text-lg font-black">
          {initial}
        </span>
      )}
    </span>
  );
}
