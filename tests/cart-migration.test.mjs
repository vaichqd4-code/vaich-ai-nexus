import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const pglitePath = process.env.PGLITE_MODULE || "@electric-sql/pglite";

test("cart migration isolates coupons and cart PII and atomically saves canonical receipt orders in PostgreSQL", async () => {
  const { PGlite } = await import(pglitePath);
  const db = new PGlite();
  try {
    await db.exec(
      "create role anon; create role authenticated; create role service_role bypassrls;",
    );
    await db.exec(
      await readFile(
        new URL("../drizzle/migrations/0000_create_orders.sql", import.meta.url),
        "utf8",
      ),
    );
    await db.exec(
      await readFile(
        new URL("../supabase/migrations/20261218170000_create_cart_coupons.sql", import.meta.url),
        "utf8",
      ),
    );
    await db.exec("set role service_role");
    await db.exec("insert into public.cart_coupons values ('FIXTURE', 'percent', 10, true)");
    const id = "11b755fa-d2a2-411e-adba-9583eddb8a39";
    const order = {
      id,
      order_number: "VA-CART-11B755FAD2A2",
      order_token: "89a5edb42bb827544d8883acdcc2ad6f8",
      order_message: "local synthetic invoice",
      product_name: "synthetic fixture",
      customer_name: "Synthetic Fixture",
      customer_email: "cart-test@example.test",
      customer_phone: "09121234567",
      amount: 90000,
    };
    const persist = (value = 10, override = {}) =>
      db.query("select public.save_vaich_cart_order($1::jsonb, $2, $3, $4) as saved", [
        JSON.stringify({ ...order, ...override }),
        "FIXTURE",
        "percent",
        value,
      ]);
    await assert.rejects(() => persist(20), /cart_coupon_changed/);
    await assert.rejects(() => persist(10, { order_number: "VA-LEGACY" }), /invalid_cart_number/);
    let list = await db.query("select * from public.list_vaich_cart_orders()");
    assert.equal(list.rows.length, 0);
    const persisted = await persist();
    assert.equal(persisted.rows[0].saved.amount, 90000);
    assert.equal(persisted.rows[0].saved.status, "pending_receipt");
    const legacyShape = await db.query(
      "select customer_name, customer_phone, customer_email, notes from public.orders where id = $1",
      [id],
    );
    assert.deepEqual(legacyShape.rows[0], {
      customer_name: null,
      customer_phone: null,
      customer_email: null,
      notes: null,
    });
    const retried = await persist(10, { order_token: "e00fcfb5d0ed700ab31dd3257cb6bde2" });
    assert.equal(retried.rows[0].saved.order_token, order.order_token);
    await db.exec(
      "insert into public.orders(order_number,order_message,order_token,product_name) values ('LEGACY','legacy','test-legacy-token','legacy')",
    );
    list = await db.query("select * from public.list_vaich_cart_orders()");
    assert.equal(list.rows.length, 1);
    const legacy = await db.query(
      "select order_number from public.orders where order_number not like 'VA-CART-%'",
    );
    assert.deepEqual(legacy.rows, [{ order_number: "LEGACY" }]);
    assert.equal(list.rows[0].customer_email, "cart-test@example.test");
    assert.equal(list.rows[0].order_token, undefined);
    await db.exec("set role anon");
    await assert.rejects(() => db.query("select * from public.cart_coupons"), /permission denied/);
    await assert.rejects(
      () => db.query("select * from public.list_vaich_cart_orders()"),
      /permission denied/,
    );
    await db.exec("set role authenticated");
    await assert.rejects(
      () => db.query("select * from public.list_vaich_cart_orders()"),
      /permission denied/,
    );
    await assert.rejects(() => persist(), /permission denied/);
  } finally {
    await db.close();
  }
});
