import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test from "node:test";
import { makeCartHandler, type CartRepository } from "../src/lib/cart-adapter.server";
import { CartError, type CartCatalog } from "../src/lib/cart-core.server";
import type { CartCoupon } from "../src/lib/cart-contract";

const secret = "local-cart-fixture-only-Separate-7b6e0d3f";
const origin = "https://vaich.ir";
const catalog: CartCatalog = [
  {
    slug: "primary",
    name: "نمونهٔ تست",
    price: 100_000,
    variants: [
      { id: "month", option1: "یک‌ماهه", price: 100_000 },
      { id: "year", option1: "یک‌ساله", price: 1_000_000, inStock: false },
    ],
  },
  { slug: "secondary", name: "نمونهٔ دوم", price: 210_000 },
];
const items = [
  { slug: "primary", variantId: "month", quantity: 2 },
  { slug: "secondary", quantity: 1 },
];

test("cart quotes, coupon management and verified manual receipt handoff use only the isolated repository", async () => {
  type Row = Parameters<CartRepository["insertOrExisting"]>[0];
  const orders = new Map<string, Row>();
  const coupons = new Map<string, CartCoupon>();
  let enabled = false;
  let live: CartCatalog = catalog;
  let canPersist = true;
  const repo: CartRepository = {
    async coupon(code) {
      return coupons.get(code);
    },
    async listCoupons() {
      return [...coupons.values()];
    },
    async createCoupon(coupon) {
      if (coupons.has(coupon.code)) throw new CartError(409, "duplicate");
      coupons.set(coupon.code, coupon);
    },
    async updateCoupon(code, coupon) {
      if (!coupons.has(code)) throw new CartError(404, "absent");
      coupons.delete(code);
      coupons.set(coupon.code, coupon);
    },
    async deleteCoupon(code) {
      coupons.delete(code);
    },
    async listOrders() {
      return [...orders.values()].map((o) => ({ ...o, created_at: "2026-12-18T00:00:00Z" }));
    },
    async insertOrExisting(order) {
      if (!canPersist) throw new Error("test storage unavailable");
      if (!orders.has(order.id)) orders.set(order.id, order);
      return orders.get(order.id)!;
    },
  };
  const handle = makeCartHandler({
    approvedCatalog: catalog,
    readCatalog: async () => live,
    repository: async () => repo,
    enabled: () => enabled,
    siteOrigin: origin,
    adminToken: () => secret,
  });
  const call = (
    mode: "quote" | "order" | "coupons" | "admin-orders",
    {
      method = "POST",
      body,
      query = "",
      auth,
      site = origin,
    }: { method?: string; body?: object; query?: string; auth?: string; site?: string } = {},
  ) =>
    handle(
      mode,
      new Request(`${origin}/api/cart/${mode}${query}`, {
        method,
        ...(body ? { body: JSON.stringify(body) } : {}),
        headers: {
          "Content-Type": "application/json",
          Origin: site,
          ...(auth ? { Authorization: `Bearer ${auth}` } : {}),
        },
      }),
    );

  assert.equal((await call("quote", { body: { items } })).status, 503);
  enabled = true;
  assert.equal((await call("coupons", { method: "GET" })).status, 401);
  assert.equal(
    (await call("coupons", { method: "GET", auth: secret, site: "https://example.test" })).status,
    403,
  );
  const coupon = { code: "TEST10", kind: "percent", value: 10, active: true };
  assert.equal((await call("coupons", { auth: secret, body: coupon })).status, 201);
  assert.equal((await call("coupons", { auth: secret, body: coupon })).status, 409);
  assert.equal((await call("coupons", { method: "GET", auth: secret })).status, 200);
  assert.equal(
    (
      await call("quote", {
        body: { items: [{ slug: "primary", variantId: "year", quantity: 1 }] },
      })
    ).status,
    409,
  );
  assert.equal(
    (await call("quote", { body: { items: [{ slug: "primary", quantity: 1 }] } })).status,
    409,
  );
  assert.equal((await call("quote", { body: { items: [items[0], items[0]] } })).status, 400);
  assert.equal((await call("quote", { body: { items, couponCode: "WRONG" } })).status, 422);
  live = catalog.map((p) => (p.slug === "secondary" ? { ...p, price: p.price + 1000 } : p));
  assert.equal((await call("quote", { body: { items } })).status, 409);
  live = catalog;

  const response = await call("quote", { body: { items, couponCode: coupon.code } });
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("cache-control"), "no-store");
  const quote = await response.json();
  assert.equal(quote.subtotalToman, 410_000);
  assert.equal(quote.discountToman, 41_000);
  assert.equal(quote.totalToman, 369_000);
  const payload = {
    items,
    couponCode: coupon.code,
    expectedTotalToman: 369_000,
    customerName: "نام نمونه",
    customerPhone: "۰۹۱۲۱۲۳۴۵۶۷",
    customerEmail: "cart-test@example.test",
    idempotencyKey: randomUUID(),
  };
  assert.equal((await call("order", { body: { ...payload, expectedTotalToman: 1 } })).status, 409);
  assert.equal((await call("order", { body: { ...payload, customerEmail: "bad" } })).status, 400);
  assert.equal(orders.size, 0);
  canPersist = false;
  const unavailable = await call("order", { body: payload });
  assert.equal(unavailable.status, 503);
  assert.equal((await unavailable.json()).telegramUrl, undefined);
  canPersist = true;
  const order = await call("order", { body: payload });
  assert.equal(order.status, 201);
  const details = await order.json();
  assert.equal(orders.size, 1);
  assert.equal((await call("admin-orders", { method: "GET" })).status, 401);
  const admin = await call("admin-orders", { method: "GET", auth: secret });
  assert.equal(admin.status, 200);
  const [adminRow] = (await admin.json()).orders;
  assert.equal(adminRow.customerEmail, "cart-test@example.test");
  assert.equal(adminRow.amountToman, 369_000);
  assert.equal(adminRow.order_token, undefined);

  assert.equal(orders.get(payload.idempotencyKey)?.customer_phone, "09121234567");
  assert.equal(orders.get(payload.idempotencyKey)?.status, "pending_receipt");
  assert.equal(orders.get(payload.idempotencyKey)?.order_message, details.orderMessage);
  assert.equal(new URL(details.telegramUrl).hostname, "t.me");
  assert.deepEqual(await (await call("order", { body: payload })).json(), details);
  assert.equal(
    (await call("order", { body: { ...payload, customerName: "نام متفاوت" } })).status,
    409,
  );

  assert.equal(
    (
      await call("coupons", {
        method: "PUT",
        auth: secret,
        query: "?code=TEST10",
        body: { ...coupon, kind: "fixed", value: 6000 },
      })
    ).status,
    200,
  );
  assert.equal(
    (await (await call("quote", { body: { items, couponCode: coupon.code } })).json()).totalToman,
    404_000,
  );
  assert.equal(
    (await call("coupons", { method: "DELETE", auth: secret, query: "?code=TEST10" })).status,
    200,
  );
  assert.equal((await call("quote", { body: { items, couponCode: coupon.code } })).status, 422);
});
