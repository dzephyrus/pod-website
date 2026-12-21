/* =====================================================================
   CẤU HÌNH WEBSITE — chỉ cần sửa file này
   ===================================================================== */

// Thông tin thương hiệu — đổi ở đây là cập nhật toàn bộ website + trang admin
window.POD_SITE = {
  brand: 'DIVINE POD',          // tên đầy đủ (tiêu đề tab, nội dung)
  logoImg: 'img/logo-divine.png',            // logo ảnh (nền sáng). Để '' thì dùng logo chữ bên dưới
  logoImgLight: 'img/logo-divine-light.png', // logo ảnh màu trắng (footer nền tối)
  logo: ['DIVINE', 'POD'],      // logo chữ dự phòng: phần 1 màu đen, phần 2 màu xanh
  email: 'email@cuaban.com',
  phone: '09xx xxx xxx'
};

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
