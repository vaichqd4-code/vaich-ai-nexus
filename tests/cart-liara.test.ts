import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { openLiaraCart, liaraCartReady } from "../src/lib/cart-liara.server";
import type { CartOrderRow } from "../src/lib/cart-adapter.server";

test("Liara candidate stores cart receipts durably and never rebinds another Telegram chat", async () => {
  const dir = mkdtempSync(join(tmpdir(), "vaich-cart-test-"));
  const file = join(dir, "cart.sqlite");
  let store = openLiaraCart(file);
  const c = { code: "FIXTURE", kind: "percent", value: 10, active: true } as const;
  const order: CartOrderRow = {
    id: "6c5310df-8cf0-48d8-9d8b-9e4718936cdd",
    order_number: "VA-CART-FIXTURE",
    order_token: "67fb07da6429724202d9065b07aa2d35",
    order_message: "Fixture: 100,000 - 10,000 = 90,000 تومان",
    product_slug: null,
    product_name: "سبد خرید وایچ",
    amount: 90_000,
    customer_name: "آزمایشی",
    customer_phone: "09100000000",
    customer_email: "fixture@example.test",
    notes: null,
    status: "pending_receipt",
  };
  try {
    assert.equal(liaraCartReady(), false);
    await store.repository.createCoupon(c);
    await assert.rejects(() => store.repository.createCoupon(c), /از قبل/);
    await assert.rejects(
      () => store.repository.insertOrExisting(order, { ...c, value: 20 }),
      /شرایط/,
    );
    assert.deepEqual(await store.repository.listOrders(), []);
    assert.deepEqual(await store.repository.insertOrExisting(order, c), order);
    assert.equal(
      await store.repository.insertOrExisting(order, c).then((x) => x.order_token),
      order.order_token,
    );
    assert.equal(store.receiveReceipt("1001", "fixture_receipt"), false);
    assert.equal(store.linkReceipt(order.order_token, "1001"), order.order_message);
    assert.equal(store.linkReceipt(order.order_token, "1002"), undefined);
    assert.equal(store.receiveReceipt("1002", "fixture_receipt"), false);
    assert.equal(store.receiveReceipt("1001", "fixture_receipt"), true);
    assert.equal(store.linkReceipt(order.order_token, "1001"), order.order_message);
    store.close();
    store = openLiaraCart(file);
    const orders = await store.repository.listOrders();
    assert.equal(orders[0]?.status, "receipt_received");
    assert.equal(orders[0]?.amount, 90_000);
    assert.equal(Object.hasOwn(orders[0]!, "order_token"), false);
    assert.equal(Object.hasOwn(orders[0]!, "receipt_file_id"), false);
    await store.repository.updateCoupon(c.code, { ...c, active: false });
    assert.equal((await store.repository.coupon(c.code))?.active, false);
    await store.repository.deleteCoupon(c.code);
    assert.equal(await store.repository.coupon(c.code), undefined);
  } finally {
    store.close();
    rmSync(dir, { recursive: true, force: true });
  }
});
