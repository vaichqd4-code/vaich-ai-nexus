import { useEffect, useRef } from "react";

/**
 * EmallsBadgeSlot
 * ----------------
 * Official Emalls trust badge for vaich.ir (Shop ID: 104263).
 * Optionally overridable via `VITE_EMALLS_BADGE_CODE` in `.env`.
 */
const OFFICIAL_EMALLS_SNIPPET = (import.meta.env.VITE_EMALLS_BADGE_CODE as string | undefined) || "";

export function EmallsBadgeSlot() {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const snippet = OFFICIAL_EMALLS_SNIPPET.trim();
    if (!snippet || !containerRef.current) return;

    const el = containerRef.current;
    el.innerHTML = snippet;

    const scripts = Array.from(el.querySelectorAll("script"));
    for (const oldScript of scripts) {
      const s = document.createElement("script");
      for (const attr of Array.from(oldScript.attributes)) {
        s.setAttribute(attr.name, attr.value);
      }
      s.async = true;
      s.defer = true;
      if (oldScript.textContent) {
        s.textContent = oldScript.textContent;
      }
      oldScript.parentNode?.replaceChild(s, oldScript);
    }
  }, []);

  if (OFFICIAL_EMALLS_SNIPPET.trim()) {
    return (
      <div
        ref={containerRef}
        className="flex items-center justify-center transition-transform duration-200 hover:scale-105"
      />
    );
  }

  return (
    <a
      href="https://emalls.ir/Shop/104263/"
      target="_blank"
      rel="noopener noreferrer"
      title="نشان اعتباری ایمالز"
      className="flex items-center justify-center transition-transform duration-200 hover:scale-105"
    >
      <img
        src="https://service.emalls.ir/neshan?id=104263"
        width={75}
        height={112}
        loading="eager"
        decoding="async"
        referrerPolicy="origin"
        alt="نشان اعتباری ایمالز"
        style={{ margin: "3px" }}
        className="max-h-[84px] w-auto object-contain block"
        onError={(e) => {
          if (!e.currentTarget.dataset.fallback) {
            e.currentTarget.dataset.fallback = "1";
            e.currentTarget.src = "/emalls-logo.svg";
          }
        }}
      />
    </a>
  );
}
