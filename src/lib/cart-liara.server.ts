import { existsSync, lstatSync, readFileSync, realpathSync } from "node:fs";
import type { CartOrderRow, CartRepository, PublicOrderRow } from "./cart-adapter.server";
import { CartError, couponSchema } from "./cart-core.server";

const mount = "/var/vaich-cart";
const file = mount + "/cart.sqlite";

export function usesLiaraCartDisk(): boolean {
  return process.env["VAICH_CART_BACKEND"] === "liara-disk";
}

function hasPersistentCartMount() {
  try {
    return (
      realpathSync(mount) === mount &&
      readFileSync("/proc/self/mountinfo", "utf8")
        .split("\n")
        .some((line) => line.split(" ")[4] === mount) &&
      (!existsSync(file) || (lstatSync(file).isFile() && !lstatSync(file).isSymbolicLink()))
    );
  } catch {
    return false;
  }
}

export function liaraReceiptBotToken() {
  return process.env["VAICH_CART_RECEIPT_BOT_TOKEN"]?.trim();
}

export function liaraCartReady() {
  const newReceiptToken = liaraReceiptBotToken();
  const adminKey = process.env["VAICH_CART_ADMIN_TOKEN"];
  if (
    !usesLiaraCartDisk() ||
    !hasPersistentCartMount() ||
    !newReceiptToken ||
    newReceiptToken === process.env["TELEGRAM_BOT_TOKEN"]?.trim() ||
    !adminKey ||
    adminKey.length < 32 ||
    adminKey.length > 200 ||
    new Set(adminKey).size < 12 ||
    !/^[\x21-\x7e]+$/.test(adminKey)
  )
    return false;
  // A separate operator gate is set only after checking getWebhookInfo matches the existing receiver.
  if (process.env["VAICH_CART_RECEIPT_VERIFIED"] !== "true") return false;
  try {
    productionLiaraCart();
    return true;
  } catch {
    return false;
  }
}

const selectedOrder =
  "id,order_number,order_token,order_message,product_slug,product_name,amount,customer_name,customer_phone,customer_email,notes,status";
const adminFields =
  "order_number,order_message,product_name,amount,customer_name,customer_phone,customer_email,status,created_at";

export function openLiaraCart(path: string) {
  const sqlite = process.getBuiltinModule?.("node:sqlite") as
    typeof import("node:sqlite") | undefined;
  if (!sqlite) throw new Error("SQLite is unavailable in this runtime");
  const db = new sqlite.DatabaseSync(path, { enableForeignKeyConstraints: true });
  db.exec(`
    PRAGMA busy_timeout = 5000;
    PRAGMA journal_mode = WAL;
    PRAGMA synchronous = FULL;
    CREATE TABLE IF NOT EXISTS cart_coupons (
      code TEXT PRIMARY KEY NOT NULL, kind TEXT NOT NULL, value INTEGER NOT NULL,
      active INTEGER NOT NULL CHECK(active IN (0,1))
    ) STRICT;
    CREATE TABLE IF NOT EXISTS cart_orders (
      id TEXT PRIMARY KEY NOT NULL, order_number TEXT UNIQUE NOT NULL, order_token TEXT UNIQUE NOT NULL,
      order_message TEXT NOT NULL, product_slug TEXT, product_name TEXT NOT NULL,
      amount INTEGER NOT NULL CHECK(amount > 0),
      customer_name TEXT, customer_phone TEXT, customer_email TEXT, notes TEXT,
      status TEXT NOT NULL CHECK(status IN ('pending_receipt','identified','receipt_received')),
      created_at TEXT NOT NULL, linked_at TEXT, telegram_chat_id TEXT, receipt_file_id TEXT
    ) STRICT;
    CREATE INDEX IF NOT EXISTS cart_recent_tg ON cart_orders(telegram_chat_id, linked_at DESC);
  `);

  const tx = <T>(run: () => T): T => {
    db.exec("BEGIN IMMEDIATE");
    try {
      const result = run();
      db.exec("COMMIT");
      return result;
    } catch (error) {
      db.exec("ROLLBACK");
      throw error;
    }
  };

  function findCoupon(code: string) {
    const row = db
      .prepare("SELECT code, kind, value, active FROM cart_coupons WHERE code=?")
      .get(code);
    return row ? couponSchema.parse({ ...row, active: row["active"] === 1 }) : undefined;
  }

  const repository: CartRepository = {
    async coupon(code) {
      return findCoupon(code);
    },
    async listCoupons() {
      return db
        .prepare("SELECT code, kind, value, active FROM cart_coupons ORDER BY code LIMIT 500")
        .all()
        .map((row) => couponSchema.parse({ ...row, active: row["active"] === 1 }));
    },
    async createCoupon(value) {
      tx(() => {
        if (findCoupon(value.code)) throw new CartError(409, "این کد تخفیف از قبل وجود دارد.");
        db.prepare("INSERT INTO cart_coupons VALUES(?,?,?,?)").run(
          value.code,
          value.kind,
          value.value,
          value.active ? 1 : 0,
        );
      });
    },
    async updateCoupon(code, value) {
      tx(() => {
        if (!findCoupon(code)) throw new CartError(404, "این کد تخفیف پیدا نشد.");
        if (code !== value.code && findCoupon(value.code))
          throw new CartError(409, "این کد تخفیف از قبل وجود دارد.");
        db.prepare("UPDATE cart_coupons SET code=?, kind=?, value=?, active=? WHERE code=?").run(
          value.code,
          value.kind,
          value.value,
          value.active ? 1 : 0,
          code,
        );
      });
    },
    async deleteCoupon(code) {
      db.prepare("DELETE FROM cart_coupons WHERE code=?").run(code);
    },
    async insertOrExisting(order, coupon) {
      return tx(() => {
        const previous = db
          .prepare("SELECT " + selectedOrder + " FROM cart_orders WHERE id=?")
          .get(order.id);
        if (previous) return previous as unknown as CartOrderRow;
        if (coupon) {
          const latest = findCoupon(coupon.code);
          if (
            !latest ||
            !latest.active ||
            latest.kind !== coupon.kind ||
            latest.value !== coupon.value
          ) {
            throw new CartError(409, "شرایط کد تخفیف تغییر کرد. لطفاً مبلغ را دوباره بررسی کنید.");
          }
        }
        db.prepare(
          "INSERT INTO cart_orders (" +
            selectedOrder +
            ",created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)",
        ).run(
          order.id,
          order.order_number,
          order.order_token,
          order.order_message,
          order.product_slug,
          order.product_name,
          order.amount,
          order.customer_name,
          order.customer_phone,
          order.customer_email,
          order.notes,
          "pending_receipt",
          new Date().toISOString(),
        );
        return order;
      });
    },
    async listOrders() {
      return db
        .prepare("SELECT " + adminFields + " FROM cart_orders ORDER BY created_at DESC LIMIT 100")
        .all() as unknown as PublicOrderRow[];
    },
  };

  return {
    repository,
    close() {
      db.close();
    },
    linkReceipt(token: string, chat: string) {
      if (!/^[\da-f]{32}$/.test(token) || !/^\d{1,20}$/.test(chat)) return undefined;
      // The first private Telegram chat that presents the order token owns the link.
      return db
        .prepare(
          `
        UPDATE cart_orders SET telegram_chat_id=?, linked_at=?,
          status=CASE WHEN status='pending_receipt' THEN 'identified' ELSE status END
        WHERE order_token=? AND (telegram_chat_id IS NULL OR telegram_chat_id=?)
        RETURNING order_message
      `,
        )
        .get(chat, new Date().toISOString(), token, chat)?.["order_message"] as string | undefined;
    },
    receiveReceipt(chat: string, fileId: string): boolean {
      if (!/^\d{1,20}$/.test(chat) || !/^[\w-]{10,512}$/.test(fileId)) return false;
      const result = db
        .prepare(
          `
        UPDATE cart_orders SET receipt_file_id=?, status='receipt_received'
        WHERE id=(SELECT id FROM cart_orders WHERE telegram_chat_id=? ORDER BY linked_at DESC LIMIT 1)
      `,
        )
        .run(fileId, chat);
      return result.changes === 1;
    },
  };
}

let connected: ReturnType<typeof openLiaraCart> | undefined;
export function productionLiaraCart() {
  if (!usesLiaraCartDisk() || !hasPersistentCartMount())
    throw new Error("Missing mounted cart storage");
  return (connected ??= openLiaraCart(file));
}
