-- Additive: does not modify existing orders, manual receipt processing or payment.
create table public.cart_coupons (
  code text primary key check (code ~ '^[A-Z0-9][A-Z0-9_-]{2,31}$'),
  kind text not null check (kind in ('percent', 'fixed')),
  value integer not null check (
    (kind = 'percent' and value between 1 and 99)
    or (kind = 'fixed' and value between 1 and 1000000000)
  ),
  active boolean not null default false
);

alter table public.cart_coupons enable row level security;
revoke all on table public.cart_coupons from public, anon, authenticated;
grant select, insert, update, delete on table public.cart_coupons to service_role;

-- Dedicated index distinguishes new, validated cart orders from legacy receipts.
create table public.cart_order_ids (
  order_id uuid primary key references public.orders(id) on delete cascade,
  customer_name text not null,
  customer_phone text not null,
  customer_email text not null,
  notes text
);
alter table public.cart_order_ids enable row level security;
revoke all on table public.cart_order_ids from public, anon, authenticated;
grant select, insert on table public.cart_order_ids to service_role;

create function public.save_vaich_cart_order(
  proposed jsonb,
  expected_coupon_code text,
  expected_coupon_kind text,
  expected_coupon_value integer
) returns jsonb
language plpgsql
security invoker
set search_path = ''
as $$
declare
  incoming public.orders;
  stored public.orders;
  active_coupon public.cart_coupons;
  private_contact public.cart_order_ids;
begin
  incoming := pg_catalog.jsonb_populate_record(null::public.orders, proposed);
  if incoming.order_number is null or incoming.order_number !~ '^VA-CART-[0-9A-F]{12}$' then
    raise exception using errcode = 'P0001', message = 'invalid_cart_number';
  end if;
  -- Serialize two simultaneous submissions of the same stable request ID.
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(incoming.id::text, 0));
  select o.* into stored
  from public.orders o join public.cart_order_ids c on c.order_id = o.id
  where o.id = incoming.id;
  if found then
    select c.* into strict private_contact from public.cart_order_ids c where c.order_id = stored.id;
    return pg_catalog.to_jsonb(stored) || pg_catalog.jsonb_build_object(
      'customer_name', private_contact.customer_name, 'customer_phone', private_contact.customer_phone,
      'customer_email', private_contact.customer_email, 'notes', private_contact.notes
    );
  end if;

  if expected_coupon_code is not null then
    select c.* into active_coupon from public.cart_coupons c
    where c.code = expected_coupon_code and c.active for share;
    if not found or active_coupon.kind is distinct from expected_coupon_kind
      or active_coupon.value is distinct from expected_coupon_value then
      raise exception using errcode = 'P0001', message = 'cart_coupon_changed';
    end if;
  end if;

  insert into public.orders (
    id, order_number, order_token, order_message, product_slug, product_name, amount,
    status
  ) values (
    incoming.id, incoming.order_number, incoming.order_token, incoming.order_message,
    incoming.product_slug, incoming.product_name, incoming.amount, 'pending_receipt'
  ) returning * into stored;
  insert into public.cart_order_ids(order_id, customer_name, customer_phone, customer_email, notes)
  values(stored.id, incoming.customer_name, incoming.customer_phone, incoming.customer_email, incoming.notes);
  return pg_catalog.to_jsonb(stored) || pg_catalog.jsonb_build_object(
    'customer_name', incoming.customer_name, 'customer_phone', incoming.customer_phone,
    'customer_email', incoming.customer_email, 'notes', incoming.notes
  );
end;
$$;

revoke all on function public.save_vaich_cart_order(jsonb, text, text, integer) from public, anon, authenticated;
grant execute on function public.save_vaich_cart_order(jsonb, text, text, integer) to service_role;

create function public.list_vaich_cart_orders()
returns table (
  order_number text, product_name text, amount bigint, customer_name text,
  customer_phone text, customer_email text, status text, created_at timestamptz, order_message text
)
language sql stable
security invoker
set search_path = ''
as $$
  select o.order_number, o.product_name, o.amount, c.customer_name, c.customer_phone,
    c.customer_email, o.status, o.created_at, o.order_message
  from public.orders o join public.cart_order_ids c on c.order_id = o.id
  order by o.created_at desc limit 100;
$$;

revoke all on function public.list_vaich_cart_orders() from public, anon, authenticated;
grant execute on function public.list_vaich_cart_orders() to service_role;
