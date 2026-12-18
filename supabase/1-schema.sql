-- =====================================================================
--  POD website — cấu trúc dữ liệu Supabase
--  Chạy 1 lần trong Supabase: SQL Editor -> New query -> dán -> Run
-- =====================================================================

-- ---------- Bảng ----------
create table if not exists public.categories (
  id          text primary key,                 -- mã không dấu, vd: t-shirts
  name        text not null,                    -- tên tiếng Anh
  name_vi     text,                             -- tên tiếng Việt
  sort        int  not null default 0,
  created_at  timestamptz not null default now()
);

create table if not exists public.products (
  id              text primary key,             -- mã URL, vd: wash-sweatshirt
  published       boolean not null default true,
  name            text not null,
  name_vi         text,
  category        text references public.categories(id) on update cascade on delete set null,
  price           text,
  label           text default '',              -- '', New, Sale, Hot
  featured        text[] not null default '{}', -- best-sellers, new-arrivals, hot-sales
  images          text[] not null default '{}',
  sku             text,
  print_area      text,
  tags            text[] not null default '{}',
  styles          text[] not null default '{}',
  colors          text[] not null default '{}',
  sizes           text[] not null default '{}',
  print_styles    text[] not null default '{}',
  production_time text default '2–4 days',
  description     text,
  description_vi  text,
  sort            int not null default 0,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

-- Danh sách người được quyền quản trị
create table if not exists public.admins (
  user_id    uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

-- Tự cập nhật updated_at
create or replace function public.touch_updated_at() returns trigger
language plpgsql as $$ begin new.updated_at = now(); return new; end $$;
drop trigger if exists products_touch on public.products;
create trigger products_touch before update on public.products
  for each row execute function public.touch_updated_at();

-- Kiểm tra người đang đăng nhập có phải admin không
create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.admins where user_id = auth.uid());
$$;

-- ---------- Phân quyền (Row Level Security) ----------
alter table public.categories enable row level security;
alter table public.products   enable row level security;
alter table public.admins     enable row level security;

-- Khách xem website: đọc danh mục và sản phẩm đang hiển thị
drop policy if exists "categories_read" on public.categories;
create policy "categories_read" on public.categories for select using (true);
drop policy if exists "products_read" on public.products;
create policy "products_read" on public.products for select using (published or public.is_admin());

-- Chỉ admin được thêm / sửa / xoá
drop policy if exists "categories_admin" on public.categories;
create policy "categories_admin" on public.categories for all
  using (public.is_admin()) with check (public.is_admin());
drop policy if exists "products_admin" on public.products;
create policy "products_admin" on public.products for all
  using (public.is_admin()) with check (public.is_admin());

-- Người dùng chỉ thấy dòng admin của chính mình (để trang admin kiểm tra quyền)
drop policy if exists "admins_self" on public.admins;
create policy "admins_self" on public.admins for select using (user_id = auth.uid());

-- ---------- Quyền truy cập bảng ----------
-- Cấp quyền truy cập bảng cho website (project Supabase mới không tự cấp).
-- Quyền thực tế vẫn do các policy (RLS) trong 1-schema.sql quyết định:
-- khách chỉ đọc được, chỉ admin mới sửa được.
grant usage on schema public to anon, authenticated;
grant select on public.categories, public.products to anon, authenticated;
grant insert, update, delete on public.categories, public.products to authenticated;
grant select on public.admins to authenticated;
grant execute on function public.is_admin() to anon, authenticated;

-- ---------- Kho ảnh ----------
insert into storage.buckets (id, name, public)
values ('product-images', 'product-images', true)
on conflict (id) do nothing;

drop policy if exists "images_read" on storage.objects;
create policy "images_read" on storage.objects for select
  using (bucket_id = 'product-images');
drop policy if exists "images_admin_insert" on storage.objects;
create policy "images_admin_insert" on storage.objects for insert
  with check (bucket_id = 'product-images' and public.is_admin());
drop policy if exists "images_admin_update" on storage.objects;
create policy "images_admin_update" on storage.objects for update
  using (bucket_id = 'product-images' and public.is_admin());
drop policy if exists "images_admin_delete" on storage.objects;
create policy "images_admin_delete" on storage.objects for delete
  using (bucket_id = 'product-images' and public.is_admin());
