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


-- Dữ liệu mẫu (chạy sau 1-schema.sql). Chạy lại sẽ không tạo trùng.

insert into public.categories (id,name,name_vi,sort) values ('t-shirts','T-Shirts','Áo thun',0) on conflict (id) do nothing;
insert into public.categories (id,name,name_vi,sort) values ('hoodies','Hoodies & Sweatshirts','Hoodie & Áo nỉ',1) on conflict (id) do nothing;
insert into public.categories (id,name,name_vi,sort) values ('bags','Bags','Túi',2) on conflict (id) do nothing;
insert into public.categories (id,name,name_vi,sort) values ('accessories','Accessories','Phụ kiện',3) on conflict (id) do nothing;
insert into public.categories (id,name,name_vi,sort) values ('home','Home & Living','Nhà cửa',4) on conflict (id) do nothing;
insert into public.products (id,published,name,name_vi,category,price,label,featured,images,sku,print_area,tags,styles,colors,sizes,print_styles,production_time,description,description_vi,sort) values ('wash-sweatshirt',true,'Wash Sweatshirt','Áo nỉ Wash','hoodies','$13.49','New',array['best-sellers','new-arrivals']::text[],array['img/shop-details/product-big-2.png','img/shop-details/product-big-3.png','img/shop-details/product-big.png','img/shop-details/product-big-4.png']::text[],'POD-SWS-001','Front, Back',array['Unisex','Cotton']::text[],array['One side','Both sides']::text[],array['Black','Grey','Natural','Pink','Brown']::text[],array['S','M','L','XL','2XL']::text[],array['DTF','DTG']::text[],'2–4 days','Soft, vintage-washed sweatshirt with a relaxed fit. Your design is printed on the front and/or back using DTF or DTG for vivid, long-lasting colors.
Material: 100% cotton fleece.','Áo nỉ wash phong cách vintage, form rộng thoải mái. Thiết kế được in mặt trước và/hoặc mặt sau bằng DTF hoặc DTG cho màu sắc tươi và bền.
Chất liệu: 100% cotton nỉ.',0) on conflict (id) do nothing;
insert into public.products (id,published,name,name_vi,category,price,label,featured,images,sku,print_area,tags,styles,colors,sizes,print_styles,production_time,description,description_vi,sort) values ('pique-biker-jacket',true,'Piqué Biker Jacket','Áo khoác Piqué','hoodies','$67.24','',array['hot-sales']::text[],array['img/product/product-2.jpg']::text[],'POD-PIQUE-BIKE','Front','{}'::text[],array['One side','Both sides']::text[],array['Black','White']::text[],array['S','M','L','XL']::text[],array['DTF','DTG']::text[],'2–4 days','','',1) on conflict (id) do nothing;
insert into public.products (id,published,name,name_vi,category,price,label,featured,images,sku,print_area,tags,styles,colors,sizes,print_styles,production_time,description,description_vi,sort) values ('canvas-sneakers',true,'Canvas Sneakers','Giày sneaker canvas','accessories','$43.48','Sale',array['new-arrivals']::text[],array['img/product/product-3.jpg']::text[],'POD-CANVAS-SNE','Front','{}'::text[],'{}'::text[],array['Black','White']::text[],array['39','40','41','42','43']::text[],array['DTF','DTG']::text[],'2–4 days','','',2) on conflict (id) do nothing;
insert into public.products (id,published,name,name_vi,category,price,label,featured,images,sku,print_area,tags,styles,colors,sizes,print_styles,production_time,description,description_vi,sort) values ('suede-overshirt',true,'Suede Overshirt','Áo sơ mi khoác da lộn','hoodies','$60.90','',array['hot-sales']::text[],array['img/product/product-4.jpg']::text[],'POD-SUEDE-OVER','Front','{}'::text[],'{}'::text[],array['Black','White']::text[],array['S','M','L','XL']::text[],array['DTF','DTG']::text[],'2–4 days','','',3) on conflict (id) do nothing;
insert into public.products (id,published,name,name_vi,category,price,label,featured,images,sku,print_area,tags,styles,colors,sizes,print_styles,production_time,description,description_vi,sort) values ('leather-backpack',true,'Leather Backpack','Balo da','bags','$31.37','',array['new-arrivals']::text[],array['img/product/product-7.jpg']::text[],'POD-LEATHER-BA','Front','{}'::text[],'{}'::text[],array['Black','White']::text[],'{}'::text[],array['DTF','DTG']::text[],'2–4 days','','',4) on conflict (id) do nothing;
insert into public.products (id,published,name,name_vi,category,price,label,featured,images,sku,print_area,tags,styles,colors,sizes,print_styles,production_time,description,description_vi,sort) values ('contrast-pocket-tee',true,'T-shirt Contrast Pocket','Áo thun túi phối màu','t-shirts','$49.66','New',array['new-arrivals','best-sellers']::text[],array['img/product/product-5.jpg']::text[],'POD-CONTRAST-P','Front','{}'::text[],array['One side','Both sides']::text[],array['Black','White']::text[],array['S','M','L','XL']::text[],array['DTF','DTG']::text[],'2–4 days','','',5) on conflict (id) do nothing;
insert into public.products (id,published,name,name_vi,category,price,label,featured,images,sku,print_area,tags,styles,colors,sizes,print_styles,production_time,description,description_vi,sort) values ('basic-flowing-scarf',true,'Basic Flowing Scarf','Khăn choàng','accessories','$26.28','Sale',array['hot-sales']::text[],array['img/product/product-6.jpg']::text[],'POD-BASIC-FLOW','Front','{}'::text[],'{}'::text[],array['Black','White']::text[],'{}'::text[],array['DTF','DTG']::text[],'2–4 days','','',6) on conflict (id) do nothing;
insert into public.products (id,published,name,name_vi,category,price,label,featured,images,sku,print_area,tags,styles,colors,sizes,print_styles,production_time,description,description_vi,sort) values ('classic-polo',true,'Classic Polo Shirt','Áo polo cổ điển','t-shirts','$22.00','',array['best-sellers']::text[],array['img/product/product-8.jpg']::text[],'POD-CLASSIC-PO','Front','{}'::text[],array['One side','Both sides']::text[],array['Black','White']::text[],array['S','M','L','XL']::text[],array['DTF','DTG']::text[],'2–4 days','','',7) on conflict (id) do nothing;
insert into public.products (id,published,name,name_vi,category,price,label,featured,images,sku,print_area,tags,styles,colors,sizes,print_styles,production_time,description,description_vi,sort) values ('graphic-tee',true,'Graphic T-Shirt','Áo thun in hình','t-shirts','$12.99','Hot',array['best-sellers','hot-sales']::text[],array['img/product/product-9.jpg']::text[],'POD-GRAPHIC-TE','Front','{}'::text[],array['One side','Both sides']::text[],array['Black','White']::text[],array['S','M','L','XL']::text[],array['DTF','DTG']::text[],'2–4 days','','',8) on conflict (id) do nothing;
