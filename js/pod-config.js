/* =====================================================================
   CẤU HÌNH WEBSITE — chỉ cần sửa file này
   ===================================================================== */

// Link Messenger (nút "Nhắn tin" trên toàn website)
window.POD_MESSENGER = 'https://m.me/TEN_PAGE_CUA_BAN';

// Kết nối Supabase (lấy ở Supabase: Project Settings -> API)
// - url: Project URL
// - anonKey: anon / publishable key (key công khai, an toàn để đặt ở đây)
// TUYỆT ĐỐI không dán service_role / secret key vào đây.
// Để trống thì website dùng dữ liệu dự phòng trong thư mục data/.
window.POD_SUPABASE = {
  url: 'https://bbdbnljindhkiqrnkkth.supabase.co',
  anonKey: 'sb_publishable_8Jg5UgJkyCUZK8S_J1EdMw_jpqnnfS7'
};
