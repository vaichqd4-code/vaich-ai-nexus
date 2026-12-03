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
