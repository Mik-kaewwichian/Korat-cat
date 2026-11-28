-- =============================================================================
-- KORAT CAT PRE-ORDER SYSTEM — COMPLETE SUPABASE SCHEMA
-- Run this entire script once in Supabase SQL Editor.
-- =============================================================================

create extension if not exists "pgcrypto";

-- 1. STORE SETTINGS (Single Row id = 1)
create table if not exists public.store_settings (
  id integer primary key default 1 check (id = 1),
  brand_name_en text not null default 'KORAT CAT',
  brand_name_th text not null default 'แมว โคราช',
  slogan text not null default 'The Silver-Blue Heritage Silk Collection',
  tagline text not null default 'Limited Batch Pre-order — Crafted with Korat Pride',
  story_title text not null default 'Born from Elegance & Fortune',
  story_description text not null default 'แรงบันดาลใจจากแมวมาเลศหรือแมวโคราช ขนสีเงินอมฟ้าและดวงตาสีเขียวมรกต ผสานงานตัดเย็บผ้าไหมและซิลูเอตสมัยใหม่อย่างประณีต',
  logo_url text not null default '',
  hero_video_url text not null default '',
  bank_name text not null default 'ธนาคารกสิกรไทย (KBANK)',
  bank_account_number text not null default '089-2-87654-1',
  bank_account_name text not null default 'บจก. แมว โคราช แฟชั่น (KORAT CAT CO., LTD.)',
  promptpay_id text not null default '0892876541',
  allow_pickup_deposit boolean not null default true,
  pickup_location text not null default 'หน้าลานย่าโม นครราชสีมา',
  pickup_schedule_text text not null default 'เปิดตัว 11.11 (11 พฤศจิกายน 2569) เวลา 10:00 - 20:00 น.',
  pickup_instructions text not null default 'แสดงรหัสคำสั่งจอง (Booking Code) และเบอร์โทรศัพท์ที่หน้าร้านเพื่อรับสินค้า',
  shipping_fee integer not null default 0 check (shipping_fee >= 0),
  phone text not null default '089-287-6541',
  email text not null default 'contact@koratcat.com',
  address text not null default 'ถ.ราชดำเนิน ต.ในเมือง อ.เมือง จ.นครราชสีมา 30000',
  line_url text not null default '',
  facebook_url text not null default '',
  instagram_url text not null default '',
  tiktok_url text not null default '',
  updated_at timestamptz not null default now()
);

insert into public.store_settings (id)
values (1)
on conflict (id) do nothing;

-- 2. ADMIN USERS
create table if not exists public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  display_name text not null,
  role text not null default 'admin' check (role in ('admin', 'super_admin')),
  created_at timestamptz not null default now()
);

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.admin_users where user_id = auth.uid()
  );
$$;

create or replace function public.is_super_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.admin_users where user_id = auth.uid() and role = 'super_admin'
  );
$$;

-- 3. PRODUCTS & VARIANTS
create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  category text not null check (category in ('Outerwear', 'Dresses', 'Tops', 'Bottoms', 'Accessories')),
  description text not null default '',
  price integer not null check (price >= 0),
  images text[] not null default '{}',
  size_chart jsonb not null default '[]'::jsonb,
  display_order integer not null default 1,
  is_featured boolean not null default false,
  is_open boolean not null default true,
  allow_deposit boolean not null default true,
  preorder_note text not null default 'ตัดเย็บตามลำดับการจอง (Made-to-Order) 3–5 วันทำการหลังยืนยันยอด',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.product_variants (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  color_name text not null,
  color_hex text not null default '#1E2E3E',
  size text not null,
  quota integer not null default 0 check (quota >= 0),
  booked_count integer not null default 0 check (booked_count >= 0),
  created_at timestamptz not null default now(),
  unique (product_id, color_name, size)
);

-- 4. BOOKINGS & BOOKING ITEMS (Single Source of Truth — Slip verification lives here)
create table if not exists public.bookings (
  id uuid primary key default gen_random_uuid(),
  booking_code text not null unique,
  customer_name text not null,
  customer_phone text not null,
  customer_email text not null default '',
  fulfillment_method text not null check (fulfillment_method in ('pickup', 'delivery')),
  shipping_address text not null default '',
  shipping_postal_code text not null default '',
  shipping_province text not null default '',
  shipping_district text not null default '',
  shipping_subdistrict text not null default '',
  payment_plan text not null check (payment_plan in ('deposit_50', 'full_100')),
  subtotal_amount integer not null check (subtotal_amount >= 0),
  shipping_fee integer not null default 0 check (shipping_fee >= 0),
  total_amount integer not null check (total_amount >= 0),
  payable_amount integer not null check (payable_amount >= 0),
  paid_amount integer not null default 0 check (paid_amount >= 0),
  balance_due integer not null default 0 check (balance_due >= 0),
  slip_path text not null default '',
  slip_status text not null default 'pending' check (slip_status in ('pending', 'approved', 'rejected')),
  slip_verified_at timestamptz,
  slip_verified_by uuid references auth.users(id) on delete set null,
  slip_reject_reason text not null default '',
  order_status text not null default 'pending_slip' check (
    order_status in (
      'pending_slip',
      'slip_approved',
      'in_production',
      'ready_for_pickup',
      'shipped',
      'completed',
      'cancelled'
    )
  ),
  pickup_date_note text not null default '',
  courier_name text not null default '',
  tracking_number text not null default '',
  customer_note text not null default '',
  admin_note text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.booking_items (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  variant_id uuid references public.product_variants(id) on delete set null,
  product_name text not null,
  category text not null default '',
  color_name text not null,
  color_hex text not null default '#1E2E3E',
  size text not null,
  unit_price integer not null check (unit_price >= 0),
  quantity integer not null check (quantity > 0),
  line_total integer not null check (line_total >= 0)
);

create index if not exists idx_bookings_code on public.bookings (booking_code);
create index if not exists idx_bookings_phone on public.bookings (customer_phone);
create index if not exists idx_bookings_status on public.bookings (order_status, slip_status);
create index if not exists idx_booking_items_booking on public.booking_items (booking_id);
create index if not exists idx_variants_product on public.product_variants (product_id);

-- 5. ATOMIC GUEST BOOKING RPC (Prevents overselling & client-side price tampering)
create or replace function public.create_guest_booking(
  p_customer_name text,
  p_customer_phone text,
  p_customer_email text,
  p_fulfillment_method text,
  p_shipping_address text,
  p_shipping_postal_code text,
  p_shipping_province text,
  p_shipping_district text,
  p_shipping_subdistrict text,
  p_payment_plan text,
  p_slip_path text,
  p_customer_note text,
  p_items jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_item jsonb;
  v_variant record;
  v_qty integer;
  v_subtotal integer := 0;
  v_shipping_fee integer := 0;
  v_total integer := 0;
  v_payable integer := 0;
  v_balance integer := 0;
  v_effective_plan text;
  v_booking_id uuid;
  v_booking_code text;
  v_settings record;
  v_all_allow_deposit boolean := true;
begin
  if jsonb_array_length(coalesce(p_items, '[]'::jsonb)) = 0 then
    raise exception 'Cart is empty';
  end if;

  if p_fulfillment_method not in ('pickup', 'delivery') then
    raise exception 'Invalid fulfillment method';
  end if;

  select * into v_settings from public.store_settings where id = 1;

  -- Lock variants in deterministic order & validate stock/open status
  for v_item in select * from jsonb_array_elements(p_items)
  loop
    v_qty := (v_item->>'quantity')::integer;
    if v_qty is null or v_qty <= 0 then
      raise exception 'Invalid quantity';
    end if;

    select
      pv.id as variant_id,
      pv.product_id,
      pv.color_name,
      pv.color_hex,
      pv.size,
      pv.quota,
      pv.booked_count,
      p.name as product_name,
      p.category,
      p.price,
      p.is_open,
      p.allow_deposit
    into v_variant
    from public.product_variants pv
    join public.products p on p.id = pv.product_id
    where pv.id = (v_item->>'variant_id')::uuid
    for update of pv;

    if not found then
      raise exception 'Product variant not found';
    end if;

    if not v_variant.is_open then
      raise exception 'สินค้า "%" ปิดรับพรีออเดอร์แล้ว', v_variant.product_name;
    end if;

    if (v_variant.booked_count + v_qty) > v_variant.quota then
      raise exception 'สินค้า "% (% / %)" เหลือโควตาไม่เพียงพอ (เหลือ % ชิ้น)',
        v_variant.product_name, v_variant.color_name, v_variant.size,
        greatest(0, v_variant.quota - v_variant.booked_count);
    end if;

    if not v_variant.allow_deposit then
      v_all_allow_deposit := false;
    end if;

    v_subtotal := v_subtotal + (v_variant.price * v_qty);
  end loop;

  if p_fulfillment_method = 'delivery' then
    v_shipping_fee := coalesce(v_settings.shipping_fee, 0);
    v_effective_plan := 'full_100';
  else
    v_shipping_fee := 0;
    if p_payment_plan = 'deposit_50' and coalesce(v_settings.allow_pickup_deposit, true) and v_all_allow_deposit then
      v_effective_plan := 'deposit_50';
    else
      v_effective_plan := 'full_100';
    end if;
  end if;

  v_total := v_subtotal + v_shipping_fee;
  if v_effective_plan = 'deposit_50' then
    v_payable := ceil(v_total::numeric / 2.0)::integer;
    v_balance := v_total - v_payable;
  else
    v_payable := v_total;
    v_balance := 0;
  end if;

  -- Generate unique KC-YYYYMMDD-XXXX code
  loop
    v_booking_code := 'KC-' || to_char(now() at time zone 'Asia/Bangkok', 'YYYYMMDD') || '-' ||
      upper(substring(replace(gen_random_uuid()::text, '-', ''), 1, 4));
    exit when not exists (select 1 from public.bookings where booking_code = v_booking_code);
  end loop;

  insert into public.bookings (
    booking_code,
    customer_name,
    customer_phone,
    customer_email,
    fulfillment_method,
    shipping_address,
    shipping_postal_code,
    shipping_province,
    shipping_district,
    shipping_subdistrict,
    payment_plan,
    subtotal_amount,
    shipping_fee,
    total_amount,
    payable_amount,
    paid_amount,
    balance_due,
    slip_path,
    slip_status,
    order_status,
    customer_note
  ) values (
    v_booking_code,
    trim(p_customer_name),
    regexp_replace(trim(p_customer_phone), '[^0-9]', '', 'g'),
    trim(coalesce(p_customer_email, '')),
    p_fulfillment_method,
    trim(coalesce(p_shipping_address, '')),
    trim(coalesce(p_shipping_postal_code, '')),
    trim(coalesce(p_shipping_province, '')),
    trim(coalesce(p_shipping_district, '')),
    trim(coalesce(p_shipping_subdistrict, '')),
    v_effective_plan,
    v_subtotal,
    v_shipping_fee,
    v_total,
    v_payable,
    0,
    v_balance,
    coalesce(p_slip_path, ''),
    'pending',
    'pending_slip',
    trim(coalesce(p_customer_note, ''))
  )
  returning id into v_booking_id;

  -- Insert items & update booked_count
  for v_item in select * from jsonb_array_elements(p_items)
  loop
    v_qty := (v_item->>'quantity')::integer;

    select
      pv.id as variant_id,
      pv.product_id,
      pv.color_name,
      pv.color_hex,
      pv.size,
      p.name as product_name,
      p.category,
      p.price
    into v_variant
    from public.product_variants pv
    join public.products p on p.id = pv.product_id
    where pv.id = (v_item->>'variant_id')::uuid;

    insert into public.booking_items (
      booking_id, product_id, variant_id, product_name, category,
      color_name, color_hex, size, unit_price, quantity, line_total
    ) values (
      v_booking_id, v_variant.product_id, v_variant.variant_id, v_variant.product_name, v_variant.category,
      v_variant.color_name, v_variant.color_hex, v_variant.size, v_variant.price, v_qty, v_variant.price * v_qty
    );

    update public.product_variants
    set booked_count = booked_count + v_qty
    where id = v_variant.variant_id;
  end loop;

  return jsonb_build_object(
    'booking_id', v_booking_id,
    'booking_code', v_booking_code,
    'total_amount', v_total,
    'payable_amount', v_payable,
    'balance_due', v_balance,
    'payment_plan', v_effective_plan
  );
end;
$$;

-- 6. ATOMIC ORDER STATUS UPDATE + STOCK RESTORATION RPC
create or replace function public.admin_update_booking(
  p_booking_id uuid,
  p_order_status text default null,
  p_slip_status text default null,
  p_pickup_date_note text default null,
  p_courier_name text default null,
  p_tracking_number text default null,
  p_slip_reject_reason text default null,
  p_admin_note text default null,
  p_mark_balance_paid boolean default false
)
returns public.bookings
language plpgsql
security definer
set search_path = public
as $$
declare
  v_booking public.bookings;
  v_item record;
  v_next_status text;
  v_next_slip text;
  v_next_paid integer;
  v_next_balance integer;
begin
  select * into v_booking from public.bookings where id = p_booking_id for update;
  if not found then
    raise exception 'Booking not found';
  end if;

  v_next_status := coalesce(p_order_status, v_booking.order_status);
  v_next_slip := coalesce(p_slip_status, v_booking.slip_status);
  v_next_paid := v_booking.paid_amount;
  v_next_balance := v_booking.balance_due;

  -- Stock sync on cancel / un-cancel
  if v_booking.order_status <> 'cancelled' and v_next_status = 'cancelled' then
    for v_item in select variant_id, quantity from public.booking_items where booking_id = p_booking_id
    loop
      if v_item.variant_id is not null then
        update public.product_variants
        set booked_count = greatest(0, booked_count - v_item.quantity)
        where id = v_item.variant_id;
      end if;
    end loop;
    v_next_paid := 0;
    v_next_balance := 0;
  elsif v_booking.order_status = 'cancelled' and v_next_status <> 'cancelled' then
    for v_item in select variant_id, quantity from public.booking_items where booking_id = p_booking_id
    loop
      if v_item.variant_id is not null then
        update public.product_variants
        set booked_count = booked_count + v_item.quantity
        where id = v_item.variant_id;
      end if;
    end loop;
  end if;

  -- Sync payment amounts with slip decision
  if v_next_slip = 'approved' then
    if v_booking.order_status = 'pending_slip' and p_order_status is null then
      v_next_status := 'slip_approved';
    end if;
    if p_mark_balance_paid or v_next_status = 'completed' then
      v_next_paid := v_booking.total_amount;
      v_next_balance := 0;
    else
      v_next_paid := greatest(v_booking.paid_amount, v_booking.payable_amount);
      v_next_balance := greatest(0, v_booking.total_amount - v_next_paid);
    end if;
  elsif v_next_slip = 'rejected' then
    v_next_paid := 0;
    v_next_balance := v_booking.total_amount;
  elsif v_next_status = 'completed' and v_booking.slip_status = 'approved' then
    v_next_paid := v_booking.total_amount;
    v_next_balance := 0;
  end if;

  -- If admin moves booking past pending_slip while slip was still pending, auto-approve slip ONLY if explicitly passed
  update public.bookings
  set
    order_status = v_next_status,
    slip_status = v_next_slip,
    paid_amount = v_next_paid,
    balance_due = v_next_balance,
    slip_verified_at = case
      when p_slip_status in ('approved', 'rejected') then now()
      else slip_verified_at
    end,
    pickup_date_note = coalesce(p_pickup_date_note, pickup_date_note),
    courier_name = coalesce(p_courier_name, courier_name),
    tracking_number = coalesce(p_tracking_number, tracking_number),
    slip_reject_reason = coalesce(p_slip_reject_reason, slip_reject_reason),
    admin_note = coalesce(p_admin_note, admin_note),
    updated_at = now()
  where id = p_booking_id
  returning * into v_booking;

  return v_booking;
end;
$$;

-- 7. ROW LEVEL SECURITY (RLS)
alter table public.store_settings enable row level security;
alter table public.admin_users enable row level security;
alter table public.products enable row level security;
alter table public.product_variants enable row level security;
alter table public.bookings enable row level security;
alter table public.booking_items enable row level security;

-- Public read for store settings, products, and variants
drop policy if exists "Public can read store settings" on public.store_settings;
create policy "Public can read store settings"
  on public.store_settings for select using (true);

drop policy if exists "Admins can update store settings" on public.store_settings;
create policy "Admins can update store settings"
  on public.store_settings for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Public can read products" on public.products;
create policy "Public can read products"
  on public.products for select using (true);

drop policy if exists "Admins can manage products" on public.products;
create policy "Admins can manage products"
  on public.products for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Public can read variants" on public.product_variants;
create policy "Public can read variants"
  on public.product_variants for select using (true);

drop policy if exists "Admins can manage variants" on public.product_variants;
create policy "Admins can manage variants"
  on public.product_variants for all using (public.is_admin()) with check (public.is_admin());

-- Admin users & Bookings: strictly admin-only via RLS (guest booking & tracking run via Next.js server routes)
drop policy if exists "Admins can read admin_users" on public.admin_users;
create policy "Admins can read admin_users"
  on public.admin_users for select using (public.is_admin());

drop policy if exists "Super admins can manage admin_users" on public.admin_users;
create policy "Super admins can manage admin_users"
  on public.admin_users for all using (public.is_super_admin()) with check (public.is_super_admin());

drop policy if exists "Admins can manage bookings" on public.bookings;
create policy "Admins can manage bookings"
  on public.bookings for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Admins can manage booking_items" on public.booking_items;
create policy "Admins can manage booking_items"
  on public.booking_items for all using (public.is_admin()) with check (public.is_admin());

-- 8. STORAGE BUCKETS
insert into storage.buckets (id, name, public)
values ('store-assets', 'store-assets', true)
on conflict (id) do nothing;

insert into storage.buckets (id, name, public)
values ('payment-slips', 'payment-slips', false)
on conflict (id) do nothing;

-- Storage policies
drop policy if exists "Public read store-assets" on storage.objects;
create policy "Public read store-assets"
  on storage.objects for select
  using (bucket_id = 'store-assets');

drop policy if exists "Admins write store-assets" on storage.objects;
create policy "Admins write store-assets"
  on storage.objects for all
  using (bucket_id = 'store-assets' and public.is_admin())
  with check (bucket_id = 'store-assets' and public.is_admin());

drop policy if exists "Admins read payment-slips" on storage.objects;
create policy "Admins read payment-slips"
  on storage.objects for select
  using (bucket_id = 'payment-slips' and public.is_admin());
