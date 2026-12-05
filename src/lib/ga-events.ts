export function trackGaEvent(eventName: string, params?: Record<string, unknown>) {
  if (typeof window === "undefined") return;
  try {
    const gtag = (window as any).gtag;
    if (typeof gtag === "function") {
      gtag("event", eventName, params || {});
    }
  } catch {
    // ignore analytics errors
  }
}

export function initScrollDepthTracking() {
  if (typeof window === "undefined") return () => {};
  const fired = new Set<number>();
  const onScroll = () => {
    const docHeight = document.documentElement.scrollHeight - window.innerHeight;
    if (docHeight <= 0) return;
    const pct = Math.round((window.scrollY / docHeight) * 100);
    for (const threshold of [50, 90]) {
      if (pct >= threshold && !fired.has(threshold)) {
        fired.add(threshold);
        trackGaEvent("scroll", { percent_scrolled: threshold, page_path: window.location.pathname });
      }
    }
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  return () => window.removeEventListener("scroll", onScroll);
}
