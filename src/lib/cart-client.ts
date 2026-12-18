import { useEffect, useSyncExternalStore } from "react";
import type { CartItemInput, CartQuote as ServerCartQuote } from "@/lib/cart-contract";

export const MAX_CART_QUANTITY = 10;
export const MAX_CART_LINES = 20;
const storageKey = "vaich-cart-v1";

export type CartItem = CartItemInput;
export type CartQuote = ServerCartQuote & { success: true };
export type CartOrder = CartQuote & {
  orderNumber: string;
  telegramUrl: string;
  orderMessage?: string;
};
export const cartKey = (item: Pick<CartItem, "slug" | "variantId">) =>
  JSON.stringify([item.slug, item.variantId ?? ""]);

const empty: CartItem[] = [];
let snapshot = empty;
let currentRaw: string | null | undefined;
const listeners = new Set<() => void>();

function getSnapshot() {
  let raw: string | null;
  try {
    raw = window.localStorage.getItem(storageKey);
  } catch {
    return snapshot;
  }
  if (raw === currentRaw) return snapshot;
  currentRaw = raw;
  try {
    const data: unknown = raw ? JSON.parse(raw) : [];
    const unique = new Map<string, CartItem>();
    if (Array.isArray(data)) {
      for (const entry of data.slice(0, MAX_CART_LINES)) {
        if (
          !entry ||
          typeof entry.slug !== "string" ||
          !entry.slug ||
          entry.slug.length > 200 ||
          (entry.variantId !== undefined &&
            (typeof entry.variantId !== "string" || entry.variantId.length > 200)) ||
          !Number.isInteger(entry.quantity) ||
          entry.quantity < 1 ||
          entry.quantity > MAX_CART_QUANTITY
        )
          continue;
        const item: CartItem = {
          slug: entry.slug,
          ...(entry.variantId ? { variantId: entry.variantId } : {}),
          quantity: entry.quantity,
        };
        unique.set(cartKey(item), item);
      }
    }
    snapshot = unique.size ? [...unique.values()] : empty;
  } catch {
    snapshot = empty;
  }
  return snapshot;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (event: StorageEvent) => {
    if (!event.key || event.key === storageKey) listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

function save(items: CartItem[]) {
  snapshot = items;
  try {
    const raw = JSON.stringify(items);
    window.localStorage.setItem(storageKey, raw);
    currentRaw = raw;
  } catch {
    // Keep the cart available in memory when storage is disabled.
  }
  for (const listener of listeners) listener();
}

export const useCart = () => useSyncExternalStore(subscribe, getSnapshot, () => empty);

const availabilityListeners = new Set<() => void>();
let cartAvailable: boolean | null = null;
let availabilityRequest: Promise<void> | undefined;
function subscribeAvailability(listener: () => void) {
  availabilityListeners.add(listener);
  return () => {
    availabilityListeners.delete(listener);
  };
}
export function useCartAvailability() {
  const available = useSyncExternalStore(
    subscribeAvailability,
    () => cartAvailable,
    () => null,
  );
  useEffect(() => {
    availabilityRequest ??= fetch("/api/cart/status", { cache: "no-store" })
      .then(async (response) => response.ok && (await response.json()).enabled === true)
      .catch(() => false)
      .then((enabled) => {
        cartAvailable = enabled;
        for (const listener of availabilityListeners) listener();
      });
  }, []);
  return available;
}

export function addCartItem(item: Omit<CartItem, "quantity">) {
  const items = getSnapshot();
  const existing = items.find((entry) => cartKey(entry) === cartKey(item));
  if (existing) {
    if (existing.quantity >= MAX_CART_QUANTITY) return false;
    setCartQuantity(item, existing.quantity + 1);
    return true;
  }
  if (items.length >= MAX_CART_LINES) return false;
  save([...items, { ...item, quantity: 1 }]);
  return true;
}

export function setCartQuantity(item: Omit<CartItem, "quantity">, quantity: number) {
  if (!Number.isInteger(quantity) || quantity < 0 || quantity > MAX_CART_QUANTITY) return;
  const items = getSnapshot();
  save(
    items.flatMap((entry) =>
      cartKey(entry) !== cartKey(item) ? [entry] : quantity ? [{ ...entry, quantity }] : [],
    ),
  );
}

export function clearQuotedCart(ordered: CartItem[]) {
  const wanted = new Map(ordered.map((item) => [cartKey(item), item.quantity]));
  save(
    getSnapshot().flatMap((item) => {
      const quantity = Math.max(0, item.quantity - (wanted.get(cartKey(item)) ?? 0));
      return quantity ? [{ ...item, quantity }] : [];
    }),
  );
}

export async function postCart<T extends CartQuote>(
  path: "/api/cart/quote" | "/api/cart/order",
  body: object,
  signal?: AbortSignal,
): Promise<T> {
  const response = await fetch(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    ...(signal ? { signal } : {}),
  });
  const result = await response.json().catch(() => null);
  if (!response.ok || result?.success !== true) {
    throw new Error(
      typeof result?.message === "string" ? result.message : "درخواست انجام نشد. دوباره تلاش کنید.",
    );
  }
  return result as T;
}
