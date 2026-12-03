import { useEffect, useRef } from "react";

/**
 * EmallsBadgeSlot
 * ----------------
 * Paste the official HTML/script snippet from emalls.ir in `OFFICIAL_EMALLS_SNIPPET`
 * below (or set `VITE_EMALLS_BADGE_CODE` in `.env`) once store verification completes.
 * External scripts are executed asynchronously (`defer` / non-blocking) to preserve PageSpeed 95+.
 */
const OFFICIAL_EMALLS_SNIPPET = (import.meta.env.VITE_EMALLS_BADGE_CODE as string | undefined) || "";

export function EmallsBadgeSlot() {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const snippet = OFFICIAL_EMALLS_SNIPPET.trim();
    if (!snippet || !containerRef.current) return;

    const el = containerRef.current;
    el.innerHTML = snippet;

    // Re-execute any <script> tags asynchronously so external badge scripts never block rendering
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
        className="flex flex-col items-center justify-center rounded-2xl border border-border/80 bg-white dark:bg-card p-3 shadow-xs hover:-translate-y-0.5 hover:border-primary/50 hover:shadow-md transition-all min-h-[112px] w-full"
      />
    );
  }

  return (
    <a
      href="https://emalls.ir"
      target="_blank"
      rel="noopener noreferrer nofollow"
      title="فروشگاه تاییدشده در ایمالز (Emalls)"
      className="group flex flex-col items-center justify-center gap-2 rounded-2xl border border-border/80 bg-white dark:bg-card p-3 shadow-xs hover:-translate-y-0.5 hover:border-emerald-500/50 hover:shadow-md transition-all min-h-[112px] w-full text-center"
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
        <rect width="40" height="40" rx="12" fill="#10B981" fillOpacity="0.12" />
        <path
          d="M12 15.5C12 13.8431 13.3431 12.5 15 12.5H25C26.6569 12.5 28 13.8431 28 15.5V25.5C28 27.1569 26.6569 28.5 25 28.5H15C13.3431 28.5 12 27.1569 12 25.5V15.5Z"
          stroke="#10B981"
          strokeWidth="2"
        />
        <path
          d="M16.5 16.5V14.5C16.5 12.567 18.067 11 20 11C21.933 11 23.5 12.567 23.5 14.5V16.5"
          stroke="#10B981"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <path
          d="M16.5 21.5L19 24L24 19"
          stroke="#10B981"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <div className="leading-tight">
        <div className="text-[11px] font-black text-foreground">ایمالز (Emalls)</div>
        <div className="text-[10px] font-medium text-emerald-600 dark:text-emerald-400">فروشگاه تاییدشده</div>
      </div>
    </a>
  );
}
