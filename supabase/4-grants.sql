-- Cấp quyền truy cập bảng cho website (project Supabase mới không tự cấp).
-- Quyền thực tế vẫn do các policy (RLS) trong 1-schema.sql quyết định:
-- khách chỉ đọc được, chỉ admin mới sửa được.
grant usage on schema public to anon, authenticated;
grant select on public.categories, public.products to anon, authenticated;
grant insert, update, delete on public.categories, public.products to authenticated;
grant select on public.admins to authenticated;
grant execute on function public.is_admin() to anon, authenticated;
