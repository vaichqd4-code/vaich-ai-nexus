export type CartItemInput = { slug: string; variantId?: string | undefined; quantity: number };
export type CartLine = CartItemInput & {
  name: string;
  variantLabel?: string | undefined;
  unitPriceToman: number;
  lineTotalToman: number;
};
export type CartQuote = {
  lineItems: CartLine[];
  subtotalToman: number;
  discountToman: number;
  totalToman: number;
  couponCode?: string | undefined;
};
export type CartCoupon = {
  code: string;
  kind: "percent" | "fixed";
  value: number;
  active: boolean;
};
export type CartOrderInput = {
  items: CartItemInput[];
  couponCode?: string | undefined;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  notes?: string | undefined;
  expectedTotalToman: number;
  idempotencyKey: string;
};
