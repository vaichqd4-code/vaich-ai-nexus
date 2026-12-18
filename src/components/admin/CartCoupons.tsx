import { useState, type FormEvent } from "react";

type Coupon = { code: string; kind: "percent" | "fixed"; value: number; active: boolean };
type CartOrder = {
  orderNumber: string;
  productName: string;
  amountToman: number;
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  status: string;
  createdAt: string;
  orderMessage?: string;
};
const empty: Coupon = { code: "", kind: "percent", value: 10, active: true };
const field = "w-full rounded-xl border border-border bg-background px-3 py-2";
const button = "rounded-xl border border-border px-3 py-2 text-sm font-bold disabled:opacity-50";
const primary =
  "rounded-xl bg-primary px-4 py-2 text-sm font-bold text-primary-foreground disabled:opacity-50";

export function CartCoupons() {
  const [key, setKey] = useState("");
  const [draft, setDraft] = useState(empty);
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [editing, setEditing] = useState("");
  const [remove, setRemove] = useState("");
  const [connected, setConnected] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [orders, setOrders] = useState<CartOrder[] | null>(null);

  async function request(method: string, code = "", body?: Coupon) {
    const response = await fetch(
      "/api/cart/coupons" + (code ? "?code=" + encodeURIComponent(code) : ""),
      {
        method,
        cache: "no-store",
        headers: {
          Authorization: "Bearer " + key.trim(),
          ...(body ? { "Content-Type": "application/json" } : {}),
        },
        ...(body ? { body: JSON.stringify(body) } : {}),
      },
    );
    if (response.status === 401 || response.status === 403) {
      setConnected(false);
      setCoupons([]);
      setOrders(null);
    }
    const result = (await response.json()) as {
      success?: boolean;
      coupons?: Coupon[];
      message?: string;
    };
    if (!response.ok || !result.success)
      throw new Error(result.message || "دسترسی به کدهای تخفیف ممکن نیست.");
    return result;
  }

  async function loadOrders() {
    const response = await fetch("/api/cart/admin-orders", {
      cache: "no-store",
      headers: { Authorization: "Bearer " + key.trim() },
    });
    const result = (await response.json()) as {
      success?: boolean;
      orders?: CartOrder[];
      message?: string;
    };
    if (!response.ok || !result.success || !result.orders) {
      setOrders(null);
      throw new Error(result.message || "دریافت سفارش‌های سبد ممکن نشد.");
    }
    setOrders(result.orders);
  }

  async function run(action: () => Promise<void>) {
    if (busy) return;
    setBusy(true);
    setNotice("");
    try {
      await action();
    } catch (error) {
      setNotice(
        error instanceof Error && !/json|fetch|network/i.test(error.message)
          ? error.message
          : "درخواست انجام نشد. دوباره تلاش کنید.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function load() {
    const result = await request("GET");
    setCoupons(result.coupons ?? []);
    setConnected(true);
  }

  function reset() {
    setEditing("");
    setDraft(empty);
    setRemove("");
  }

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void run(async () => {
      await request(editing ? "PUT" : "POST", editing, {
        ...draft,
        code: draft.code.trim().toUpperCase(),
      });
      reset();
      await load();
      setNotice("کد تخفیف ذخیره شد.");
    });
  }

  return (
    <section
      className="space-y-5 rounded-3xl border border-border bg-card p-5 sm:p-7"
      dir="rtl"
      aria-labelledby="cart-coupons-title"
    >
      <div>
        <h2 id="cart-coupons-title" className="text-xl font-black">
          کدهای تخفیف سبد خرید
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          کد فعال را فقط با مشتری مدنظر به اشتراک بگذارید؛ هیچ کدی در فروشگاه نمایش عمومی ندارد.
        </p>
      </div>
      {!connected ? (
        <form
          className="grid gap-3 sm:grid-cols-[1fr_auto] sm:items-end"
          onSubmit={(event) => {
            event.preventDefault();
            void run(load);
          }}
        >
          <label className="grid gap-1 text-sm font-semibold">
            کلید خصوصی مدیریت تخفیف
            <input
              type="password"
              autoComplete="off"
              dir="ltr"
              minLength={32}
              required
              className={field}
              value={key}
              onChange={(event) => setKey(event.currentTarget.value)}
            />
          </label>
          <button type="submit" className={primary} disabled={busy}>
            باز کردن مدیریت تخفیف
          </button>
        </form>
      ) : (
        <>
          <button
            type="button"
            className={button}
            disabled={busy}
            onClick={() => {
              setConnected(false);
              setKey("");
              setCoupons([]);
              setOrders(null);
              reset();
              setNotice("");
            }}
          >
            قفل‌کردن مدیریت تخفیف
          </button>
          <form onSubmit={save} className="grid gap-3 sm:grid-cols-3">
            <label className="grid gap-1 text-sm font-semibold">
              نام کد
              <input
                className={field}
                dir="ltr"
                autoComplete="off"
                spellCheck={false}
                required
                readOnly={!!editing}
                pattern="[A-Za-z0-9_\\-]{3,32}"
                maxLength={32}
                value={draft.code}
                onChange={(event) => setDraft({ ...draft, code: event.currentTarget.value })}
              />
            </label>
            <label className="grid gap-1 text-sm font-semibold">
              نوع تخفیف
              <select
                className={field}
                value={draft.kind}
                onChange={(event) => {
                  const kind = event.currentTarget.value as Coupon["kind"];
                  setDraft({ ...draft, kind, value: kind === "fixed" ? 100000 : 10 });
                }}
              >
                <option value="percent">درصدی</option>
                <option value="fixed">مبلغ ثابت تومانی</option>
              </select>
            </label>
            <label className="grid gap-1 text-sm font-semibold">
              {draft.kind === "percent" ? "درصد" : "مبلغ (تومان)"}
              <input
                type="number"
                inputMode="numeric"
                min={1}
                max={draft.kind === "percent" ? 99 : 1000000000}
                step={1}
                required
                className={field}
                value={draft.value || ""}
                onChange={(event) =>
                  setDraft({ ...draft, value: Number(event.currentTarget.value) })
                }
              />
            </label>
            <div className="flex flex-wrap items-center gap-3 sm:col-span-3">
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={draft.active}
                  onChange={(event) => setDraft({ ...draft, active: event.currentTarget.checked })}
                />
                فعال
              </label>
              <button type="submit" className={primary} disabled={busy}>
                {editing ? "ذخیرهٔ تغییر" : "ایجاد کد"}
              </button>
              {editing && (
                <button type="button" className={button} disabled={busy} onClick={reset}>
                  انصراف
                </button>
              )}
            </div>
          </form>
          {coupons.length === 0 ? (
            <p className="text-sm text-muted-foreground">هنوز کدی ثبت نشده است.</p>
          ) : (
            <ul className="divide-y divide-border rounded-2xl border border-border">
              {coupons.map((coupon) => (
                <li key={coupon.code} className="flex flex-wrap items-center gap-3 p-3">
                  <div className="min-w-32 flex-1 text-sm">
                    <bdi dir="ltr" className="font-bold">
                      {coupon.code}
                    </bdi>
                    <p className="mt-1 text-muted-foreground">
                      {coupon.value.toLocaleString("fa-IR")}
                      {coupon.kind === "percent" ? "٪" : " تومان"} ·{" "}
                      {coupon.active ? "فعال" : "غیرفعال"}
                    </p>
                  </div>
                  <button
                    type="button"
                    className={button}
                    disabled={busy}
                    onClick={() => {
                      setDraft(coupon);
                      setEditing(coupon.code);
                      setRemove("");
                    }}
                  >
                    ویرایش
                  </button>
                  {remove === coupon.code ? (
                    <>
                      <button
                        type="button"
                        className={button}
                        disabled={busy}
                        onClick={() =>
                          void run(async () => {
                            await request("DELETE", coupon.code);
                            if (editing === coupon.code) reset();
                            else setRemove("");
                            await load();
                            setNotice("کد حذف شد.");
                          })
                        }
                      >
                        تأیید حذف
                      </button>
                      <button
                        type="button"
                        className={button}
                        disabled={busy}
                        onClick={() => setRemove("")}
                      >
                        انصراف
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      className={button}
                      disabled={busy}
                      onClick={() => setRemove(coupon.code)}
                    >
                      حذف
                    </button>
                  )}
                </li>
              ))}
            </ul>
          )}
          <section
            aria-labelledby="cart-admin-orders"
            className="space-y-3 border-t border-border pt-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 id="cart-admin-orders" className="font-bold">
                سفارش‌های اخیر سبد خرید
              </h3>
              <button
                type="button"
                className={button}
                disabled={busy}
                onClick={() => void run(loadOrders)}
              >
                {orders === null ? "نمایش سفارش‌ها" : "تازه‌سازی"}
              </button>
            </div>
            {orders?.length === 0 && (
              <p className="text-sm text-muted-foreground">سفارشی ثبت نشده است.</p>
            )}
            {orders && orders.length > 0 && (
              <ul className="space-y-2">
                {orders.map((order) => (
                  <li key={order.orderNumber}>
                    <details className="rounded-xl border border-border p-3 text-sm">
                      <summary className="cursor-pointer font-bold">
                        <bdi>{order.orderNumber}</bdi> · {order.productName} ·{" "}
                        {order.amountToman.toLocaleString("fa-IR")} تومان
                      </summary>
                      <p className="mt-2 text-muted-foreground">
                        {new Date(order.createdAt).toLocaleString("fa-IR")} ·{" "}
                        {order.status === "pending_receipt" ? "در انتظار رسید" : order.status}
                      </p>
                      <p className="mt-1">
                        {order.customerName} · <bdi dir="ltr">{order.customerPhone}</bdi>
                        {order.customerEmail && (
                          <>
                            {" "}
                            · <bdi dir="ltr">{order.customerEmail}</bdi>
                          </>
                        )}
                      </p>
                      {order.orderMessage && (
                        <p className="mt-3 whitespace-pre-wrap break-words rounded-lg bg-muted p-3">
                          {order.orderMessage}
                        </p>
                      )}
                    </details>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}
      <p className="min-h-5 text-sm" role="status">
        {notice}
      </p>
    </section>
  );
}
