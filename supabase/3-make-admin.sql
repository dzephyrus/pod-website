-- Cấp quyền quản trị cho một tài khoản.
-- 1) Tạo user trước: Authentication -> Users -> Add user -> Create new user (email + mật khẩu, tick Auto Confirm)
-- 2) Đổi email bên dưới rồi Run
insert into public.admins (user_id)
select id from auth.users where email = 'EMAIL_CUA_BAN@gmail.com'
on conflict do nothing;
