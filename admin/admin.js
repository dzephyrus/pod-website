/* =====================================================================
   Trang quản trị POD — Supabase
   ===================================================================== */
(function () {
  'use strict';

  var CFG = window.POD_SUPABASE || {};
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var view = $('#view');
  var BUCKET = 'product-images';
  var FEATURED = [['best-sellers', 'Bán chạy'], ['new-arrivals', 'Mới về'], ['hot-sales', 'Nổi bật']];
  var LABELS = ['', 'New', 'Sale', 'Hot'];

  // Thương hiệu từ js/pod-config.js
  (function brand() {
    var S = window.POD_SITE; if (!S) return;
    var e = function (t) { return String(t || '').replace(/[&<>]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]; }); };
    Array.prototype.forEach.call(document.querySelectorAll('.login-logo'), function (el) {
      if (S.logoImg) el.innerHTML = '<img src="../' + e(S.logoImg) + '" alt="' + e(S.brand) + '">';
      else if (S.logo) el.innerHTML = e(S.logo[0]) + '<span>' + e(S.logo[1]) + '</span>';
    });
    if (S.brand) {
      document.title = 'Quản trị — ' + S.brand;
      var t = document.querySelector('.topbar-site span'); if (t) t.textContent = S.brand;
    }
  })();

  function show(id) { ['login', 'reset', 'setup', 'app'].forEach(function (x) { $('#' + x).hidden = x !== id; }); }

  if (!CFG.url || !CFG.anonKey || !window.supabase) { show('setup'); return; }
  var sb = window.supabase.createClient(CFG.url, CFG.anonKey);

  /* ---------------- Tiện ích ---------------- */
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function img(src) { if (!src) return ''; return /^(https?:|data:|blob:)/.test(src) ? src : '../' + src.replace(/^\.?\//, ''); }
  function slugify(s) {
    return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'd')
      .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60);
  }
  function fmtDate(d) { if (!d) return ''; var x = new Date(d); return x.toLocaleDateString('vi-VN') + ' ' + x.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }); }
  function toast(msg, err) {
    var t = document.createElement('div'); t.className = 'toast' + (err ? ' err' : ''); t.textContent = msg;
    $('#toasts').appendChild(t); setTimeout(function () { t.remove(); }, err ? 6000 : 3000);
  }
  function confirmBox(title, text, okText) {
    return new Promise(function (res) {
      $('#modal-title').textContent = title; $('#modal-text').textContent = text; $('#modal-ok').textContent = okText || 'Xoá';
      $('#modal').hidden = false;
      function done(v) { $('#modal').hidden = true; $('#modal-ok').onclick = $('#modal-cancel').onclick = null; res(v); }
      $('#modal-ok').onclick = function () { done(true); };
      $('#modal-cancel').onclick = function () { done(false); };
    });
  }
  function errMsg(e) {
    var m = (e && (e.message || e.error_description)) || String(e);
    if (/duplicate key/.test(m)) return 'Mã URL này đã tồn tại, hãy đổi mã khác.';
    if (/row-level security|permission/i.test(m)) return 'Tài khoản không có quyền quản trị.';
    if (/Invalid login/i.test(m)) return 'Sai email hoặc mật khẩu.';
    return m;
  }

  /* ---------------- Dữ liệu ---------------- */
  var cache = { cats: null };
  function loadCats(force) {
    if (cache.cats && !force) return Promise.resolve(cache.cats);
    return sb.from('categories').select('*').order('sort').order('name').then(function (r) {
      if (r.error) throw r.error; cache.cats = r.data; return r.data;
    });
  }
  function catName(cats, id) { var c = cats.filter(function (x) { return x.id === id; })[0]; return c ? c.name_vi || c.name : '—'; }

  /* ---------------- Đăng nhập ---------------- */
  var USER = null;
  function startApp(session) {
    USER = session.user;
    sb.from('admins').select('user_id').eq('user_id', USER.id).maybeSingle().then(function (r) {
      if (r.error || !r.data) {
        sb.auth.signOut(); show('login');
        var m = $('#login-msg'); m.className = 'login-msg err';
        m.textContent = 'Tài khoản này chưa được cấp quyền quản trị.';
        return;
      }
      $('#user-email').textContent = USER.email;
      show('app'); route();
    });
  }
  $('#login-form').addEventListener('submit', function (e) {
    e.preventDefault();
    var f = e.target, btn = f.querySelector('button'), m = $('#login-msg');
    btn.disabled = true; m.textContent = '';
    sb.auth.signInWithPassword({ email: f.email.value.trim(), password: f.password.value }).then(function (r) {
      btn.disabled = false;
      if (r.error) { m.className = 'login-msg err'; m.textContent = errMsg(r.error); return; }
      startApp(r.data.session);
    });
  });
  $('#forgot').addEventListener('click', function (e) {
    e.preventDefault();
    var email = $('#login-form').email.value.trim(), m = $('#login-msg');
    if (!email) { m.className = 'login-msg err'; m.textContent = 'Nhập email trước rồi bấm "Quên mật khẩu".'; return; }
    sb.auth.resetPasswordForEmail(email, { redirectTo: location.href.split('#')[0] }).then(function (r) {
      m.className = 'login-msg ' + (r.error ? 'err' : 'ok');
      m.textContent = r.error ? errMsg(r.error) : 'Đã gửi email đặt lại mật khẩu. Kiểm tra hộp thư nhé.';
    });
  });
  $('#reset-form').addEventListener('submit', function (e) {
    e.preventDefault();
    var m = $('#reset-msg');
    sb.auth.updateUser({ password: e.target.password.value }).then(function (r) {
      if (r.error) { m.className = 'login-msg err'; m.textContent = errMsg(r.error); return; }
      toast('Đã đổi mật khẩu'); history.replaceState(null, '', location.pathname + '#/');
      sb.auth.getSession().then(function (s) { startApp(s.data.session); });
    });
  });
  $('#logout').addEventListener('click', function () { sb.auth.signOut().then(function () { location.hash = ''; show('login'); }); });

  var booted = false;
  sb.auth.onAuthStateChange(function (event, session) {
    if (event === 'PASSWORD_RECOVERY') { show('reset'); booted = true; return; }
    if (booted) return;
    booted = true;
    if (session) startApp(session); else show('login');
  });

  /* ---------------- Khung & router ---------------- */
  $('#burger').addEventListener('click', function () { $('#sidebar').classList.toggle('open'); });
  window.addEventListener('hashchange', function () { if (USER) route(); });
  var dirty = false;
  window.addEventListener('beforeunload', function (e) { if (dirty) { e.preventDefault(); e.returnValue = ''; } });

  function setNav(key) {
    $$('#sidebar a').forEach(function (a) { a.classList.remove('active'); });
    var grp = $('.nav-group');
    var inProducts = /^products|^categories/.test(key);
    grp.classList.toggle('open', inProducts);
    if (inProducts) $('[data-nav="products"]').classList.add('active');
    var a = $('[data-nav="' + key + '"]'); if (a) a.classList.add('active');
    $('#sidebar').classList.remove('open');
  }
  function route() {
    if (dirty && !window.confirm('Bạn có thay đổi chưa lưu. Rời trang?')) { dirty = false; return; }
    dirty = false;
    var h = location.hash.replace(/^#\/?/, '');
    var parts = h.split('/');
    window.scrollTo(0, 0);
    if (parts[0] === 'products' && parts[1] === 'new') { setNav('products-new'); return editProduct(null); }
    if (parts[0] === 'products' && parts[1] === 'edit') { setNav('products-all'); return editProduct(decodeURIComponent(parts[2] || '')); }
    if (parts[0] === 'products') { setNav('products-all'); return listProducts(); }
    if (parts[0] === 'categories') { setNav('categories'); return listCategories(); }
    setNav('dashboard'); dashboard();
  }

  /* ================= BẢNG TIN ================= */
  function dashboard() {
    view.innerHTML = '<div class="loading">Đang tải…</div>';
    Promise.all([sb.from('products').select('id,name,name_vi,price,published,images,updated_at').order('updated_at', { ascending: false }), loadCats(true)])
      .then(function (r) {
        if (r[0].error) throw r[0].error;
        var ps = r[0].data, cats = r[1];
        var on = ps.filter(function (p) { return p.published; }).length;
        var recent = ps.slice(0, 6);
        view.innerHTML =
          '<div class="page-head"><h1>Bảng tin</h1></div>' +
          '<div class="stats">' +
            stat('fa-shopping-bag', ps.length, 'Tổng sản phẩm') + stat('fa-eye', on, 'Đang hiển thị') +
            stat('fa-eye-slash', ps.length - on, 'Đang ẩn') + stat('fa-folder-open', cats.length, 'Danh mục') +
          '</div>' +
          '<div class="dash-grid">' +
            '<div class="card"><div class="card-head">Cập nhật gần đây <a href="#/products">Xem tất cả</a></div>' +
              (recent.length ? '<table class="wp-table" style="border:0"><tbody>' + recent.map(function (p) {
                return '<tr><td class="col-thumb"><img class="thumb" src="' + esc(img(p.images[0])) + '" alt=""></td>' +
                  '<td><a class="title" href="#/products/edit/' + encodeURIComponent(p.id) + '">' + esc(p.name_vi || p.name) + '</a>' +
                  '<div class="muted" style="font-size:12px">' + esc(fmtDate(p.updated_at)) + '</div></td>' +
                  '<td class="hide-sm">' + esc(p.price) + '</td><td>' + status(p.published) + '</td></tr>';
              }).join('') + '</tbody></table>' : '<div class="card-body muted">Chưa có sản phẩm nào.</div>') +
            '</div>' +
            '<div class="card"><div class="card-head">Thao tác nhanh</div><div class="card-body quick">' +
              '<a href="#/products/new"><i class="fa fa-plus-circle"></i> Thêm sản phẩm mới</a>' +
              '<a href="#/categories"><i class="fa fa-folder-open"></i> Quản lý danh mục</a>' +
              '<a href="../shop.html" target="_blank"><i class="fa fa-external-link"></i> Xem trang sản phẩm</a>' +
            '</div></div>' +
          '</div>';
      }).catch(fail);
  }
  function stat(icon, n, label) { return '<div class="card stat"><i class="fa ' + icon + '"></i><div><b>' + n + '</b><span>' + label + '</span></div></div>'; }
  function status(on) { return on ? '<span class="badge on">Hiển thị</span>' : '<span class="badge off">Đang ẩn</span>'; }
  function fail(e) { console.error(e); view.innerHTML = '<div class="empty">Có lỗi: ' + esc(errMsg(e)) + '</div>'; }

  /* ================= DANH SÁCH SẢN PHẨM ================= */
  var listState = { status: 'all', cat: '', q: '' };
  function listProducts() {
    view.innerHTML = '<div class="loading">Đang tải…</div>';
    Promise.all([sb.from('products').select('*').order('sort').order('created_at', { ascending: false }), loadCats()])
      .then(function (r) {
        if (r[0].error) throw r[0].error;
        var all = r[0].data, cats = r[1];
        view.innerHTML =
          '<div class="page-head"><h1>Sản phẩm</h1><a class="btn" href="#/products/new">Thêm sản phẩm</a></div>' +
          '<ul class="subsubsub" id="st"></ul>' +
          '<div class="tablenav">' +
            '<select id="f-cat"><option value="">Tất cả danh mục</option>' + cats.map(function (c) { return '<option value="' + esc(c.id) + '">' + esc(c.name_vi || c.name) + '</option>'; }).join('') + '</select>' +
            '<div class="search"><input type="search" id="f-q" placeholder="Tìm sản phẩm…"></div>' +
          '</div>' +
          '<div id="tbl"></div>';
        $('#f-cat').value = listState.cat; $('#f-q').value = listState.q;
        $('#f-cat').onchange = function () { listState.cat = this.value; draw(); };
        $('#f-q').oninput = function () { listState.q = this.value; draw(); };

        function draw() {
          var n = { all: all.length, on: 0, off: 0 };
          all.forEach(function (p) { n[p.published ? 'on' : 'off']++; });
          $('#st').innerHTML = [['all', 'Tất cả'], ['on', 'Đang hiển thị'], ['off', 'Đang ẩn']].map(function (s) {
            return '<li><a href="#" data-st="' + s[0] + '" class="' + (listState.status === s[0] ? 'current' : '') + '">' + s[1] + ' <span class="muted">(' + n[s[0]] + ')</span></a></li>';
          }).join('');
          $$('#st a').forEach(function (a) { a.onclick = function (e) { e.preventDefault(); listState.status = a.dataset.st; draw(); }; });

          var q = listState.q.toLowerCase();
          var list = all.filter(function (p) {
            if (listState.status === 'on' && !p.published) return false;
            if (listState.status === 'off' && p.published) return false;
            if (listState.cat && p.category !== listState.cat) return false;
            if (q && (p.name + ' ' + (p.name_vi || '') + ' ' + (p.sku || '')).toLowerCase().indexOf(q) < 0) return false;
            return true;
          });
          if (!list.length) { $('#tbl').innerHTML = '<div class="empty">Không có sản phẩm nào. <a href="#/products/new">Thêm sản phẩm</a></div>'; return; }
          $('#tbl').innerHTML = '<table class="wp-table"><thead><tr><th class="col-thumb"></th><th>Tên sản phẩm</th><th class="hide-sm">Danh mục</th><th>Giá</th><th class="hide-sm">Nhãn</th><th>Trạng thái</th><th class="hide-sm">Cập nhật</th></tr></thead><tbody>' +
            list.map(function (p) {
              var eid = encodeURIComponent(p.id);
              return '<tr data-id="' + esc(p.id) + '">' +
                '<td class="col-thumb"><a href="#/products/edit/' + eid + '"><img class="thumb" src="' + esc(img(p.images[0])) + '" alt=""></a></td>' +
                '<td><a class="title" href="#/products/edit/' + eid + '">' + esc(p.name) + (p.name_vi ? '<small>' + esc(p.name_vi) + '</small>' : '') + '</a>' +
                  '<div class="row-actions"><a href="#/products/edit/' + eid + '">Sửa</a>' +
                  '<button class="btn-link" data-act="toggle">' + (p.published ? 'Ẩn' : 'Hiển thị') + '</button>' +
                  '<a href="../shop-details.html?id=' + eid + '" target="_blank">Xem</a>' +
                  '<button class="btn-link danger" data-act="del">Xoá</button></div></td>' +
                '<td class="hide-sm">' + esc(catName(cats, p.category)) + '</td>' +
                '<td>' + esc(p.price) + '</td>' +
                '<td class="hide-sm">' + (p.label ? '<span class="badge lbl">' + esc(p.label) + '</span>' : '—') + '</td>' +
                '<td>' + status(p.published) + '</td>' +
                '<td class="hide-sm muted" style="font-size:12px">' + esc(fmtDate(p.updated_at)) + '</td></tr>';
            }).join('') + '</tbody></table>';
          $$('#tbl [data-act]').forEach(function (b) {
            b.onclick = function () {
              var id = b.closest('tr').dataset.id, p = all.filter(function (x) { return x.id === id; })[0];
              if (b.dataset.act === 'toggle') {
                sb.from('products').update({ published: !p.published }).eq('id', id).then(function (r) {
                  if (r.error) return toast(errMsg(r.error), true);
                  p.published = !p.published; toast(p.published ? 'Đã hiển thị sản phẩm' : 'Đã ẩn sản phẩm'); draw();
                });
              } else {
                confirmBox('Xoá sản phẩm?', '"' + (p.name_vi || p.name) + '" sẽ bị xoá vĩnh viễn. Nếu chỉ muốn tạm ẩn, hãy dùng "Ẩn".').then(function (ok) {
                  if (!ok) return;
                  deleteProduct(p).then(function () { all = all.filter(function (x) { return x.id !== id; }); toast('Đã xoá sản phẩm'); draw(); });
                });
              }
            };
          });
        }
        draw();
      }).catch(fail);
  }

  function storagePath(url) { var m = String(url).match(/\/storage\/v1\/object\/public\/product-images\/(.+)$/); return m ? decodeURIComponent(m[1]) : null; }
  function deleteProduct(p) {
    return sb.from('products').delete().eq('id', p.id).then(function (r) {
      if (r.error) { toast(errMsg(r.error), true); throw r.error; }
      var paths = (p.images || []).map(storagePath).filter(Boolean);
      if (paths.length) sb.storage.from(BUCKET).remove(paths);
    });
  }

  /* ================= THÊM / SỬA SẢN PHẨM ================= */
  function editProduct(id) {
    view.innerHTML = '<div class="loading">Đang tải…</div>';
    var isNew = !id;
    var pQ = isNew ? Promise.resolve({ data: null }) : sb.from('products').select('*').eq('id', id).maybeSingle();
    Promise.all([pQ, loadCats()]).then(function (r) {
      if (r[0].error) throw r[0].error;
      if (!isNew && !r[0].data) { view.innerHTML = '<div class="empty">Không tìm thấy sản phẩm. <a href="#/products">Quay lại danh sách</a></div>'; return; }
      var cats = r[1];
      var p = r[0].data || {
        id: '', published: true, name: '', name_vi: '', category: cats[0] ? cats[0].id : null, price: '', label: '', featured: [],
        images: [], sku: '', print_area: 'Front', tags: [], styles: ['One side', 'Both sides'], colors: ['Black', 'White'],
        sizes: ['S', 'M', 'L', 'XL'], print_styles: ['DTF', 'DTG'], production_time: '2–4 days', description: '', description_vi: ''
      };
      p = JSON.parse(JSON.stringify(p));
      var slugTouched = !isNew;

      view.innerHTML =
        '<div class="page-head"><h1>' + (isNew ? 'Thêm sản phẩm mới' : 'Sửa sản phẩm') + '</h1>' + (isNew ? '' : '<a class="btn" href="#/products/new">Thêm mới</a>') + '</div>' +
        '<div class="edit-grid">' +
        '<div>' +
          '<input type="text" class="edit-title" id="e-name" placeholder="Tên sản phẩm (tiếng Anh)" value="' + esc(p.name) + '">' +
          '<input type="text" id="e-name-vi" placeholder="Tên sản phẩm (tiếng Việt)" value="' + esc(p.name_vi) + '" style="margin-bottom:8px">' +
          '<div class="permalink">Đường dẫn: <span class="muted">…/shop-details.html?id=</span>' +
            (isNew ? '<input type="text" id="e-id" value="' + esc(p.id) + '">' : '<b>' + esc(p.id) + '</b>') +
            (isNew ? '' : ' <a href="../shop-details.html?id=' + encodeURIComponent(p.id) + '" target="_blank" class="btn" style="padding:2px 8px;margin-left:6px">Xem</a>') +
          '</div>' +

          '<div class="card box"><div class="card-head">Ảnh sản phẩm <span class="muted" style="font-weight:400;font-size:12px">Ảnh đầu tiên là ảnh chính · kéo thả ảnh vào ô để tải lên</span></div>' +
            '<div class="card-body"><div class="gallery" id="gallery"></div><input type="file" id="e-files" accept="image/*" multiple hidden></div></div>' +

          '<div class="card box"><div class="card-head">Mô tả</div><div class="card-body">' +
            '<div class="tabs"><button type="button" class="active" data-tab="en">Tiếng Anh</button><button type="button" data-tab="vi">Tiếng Việt</button></div>' +
            '<textarea id="e-desc" placeholder="Mô tả sản phẩm (tiếng Anh). Mỗi dòng là một đoạn.">' + esc(p.description) + '</textarea>' +
            '<textarea id="e-desc-vi" placeholder="Mô tả sản phẩm (tiếng Việt). Mỗi dòng là một đoạn." hidden>' + esc(p.description_vi) + '</textarea>' +
          '</div></div>' +

          '<div class="card box"><div class="card-head">Tuỳ chọn sản phẩm <span class="muted" style="font-weight:400;font-size:12px">Gõ rồi nhấn Enter để thêm</span></div><div class="card-body opt-grid">' +
            chipField('styles', 'Kiểu in', 'vd: One side') + chipField('colors', 'Màu', 'vd: Black') +
            chipField('sizes', 'Size', 'vd: XL') + chipField('print_styles', 'Công nghệ in', 'vd: DTF') +
          '</div></div>' +
        '</div>' +

        '<div class="side">' +
          '<div class="card box"><div class="card-head">Đăng</div><div class="card-body">' +
            '<div class="publish-row"><span>Hiển thị trên website</span><label class="switch"><input type="checkbox" id="e-pub"' + (p.published ? ' checked' : '') + '><span></span></label></div>' +
            (isNew ? '' : '<div class="publish-row"><span>Cập nhật</span><b>' + esc(fmtDate(p.updated_at)) + '</b></div>') +
          '</div><div class="publish-foot">' +
            (isNew ? '<span></span>' : '<button class="btn-link danger" id="e-del">Xoá</button>') +
            '<button class="btn btn-primary" id="e-save">' + (isNew ? 'Đăng sản phẩm' : 'Cập nhật') + '</button>' +
          '</div></div>' +

          '<div class="card box"><div class="card-head">Danh mục</div><div class="card-body"><div class="check-list" id="e-cat">' +
            cats.map(function (c) { return '<label><input type="radio" name="cat" value="' + esc(c.id) + '"' + (c.id === p.category ? ' checked' : '') + '> ' + esc(c.name_vi || c.name) + '</label>'; }).join('') +
            (cats.length ? '' : '<span class="muted">Chưa có danh mục</span>') +
          '</div><a href="#/categories" style="font-size:13px;display:inline-block;margin-top:8px">+ Thêm danh mục</a></div></div>' +

          '<div class="card box"><div class="card-head">Giá & hiển thị</div><div class="card-body">' +
            '<label>Giá<input type="text" id="e-price" value="' + esc(p.price) + '" placeholder="vd: $13.49 hoặc 250.000đ"></label>' +
            '<label>Nhãn trên ảnh<select id="e-label">' + LABELS.map(function (l) { return '<option value="' + l + '"' + (l === (p.label || '') ? ' selected' : '') + '>' + (l || 'Không có') + '</option>'; }).join('') + '</select></label>' +
            '<div style="font-weight:500;margin-bottom:4px">Hiện ở trang chủ (tab)</div><div class="check-list" id="e-feat">' +
              FEATURED.map(function (f) { return '<label><input type="checkbox" value="' + f[0] + '"' + ((p.featured || []).indexOf(f[0]) >= 0 ? ' checked' : '') + '> ' + f[1] + '</label>'; }).join('') +
            '</div>' +
          '</div></div>' +

          '<div class="card box"><div class="card-head">Thông tin thêm</div><div class="card-body">' +
            '<label>SKU<input type="text" id="e-sku" value="' + esc(p.sku) + '"></label>' +
            '<label>Vùng in<input type="text" id="e-area" value="' + esc(p.print_area) + '" placeholder="vd: Front, Back"></label>' +
            '<label>Thời gian sản xuất<input type="text" id="e-time" value="' + esc(p.production_time) + '"></label>' +
            '<div style="font-weight:500;margin-bottom:5px">Tag</div>' + chipBox('tags', 'vd: Unisex') +
          '</div></div>' +

          '<div class="card box"><div class="card-head">Xem trước</div><div class="card-body"><div class="preview-card" id="preview"></div></div></div>' +
        '</div></div>';

      // ---- tabs mô tả
      $$('.tabs button').forEach(function (b) {
        b.onclick = function () {
          $$('.tabs button').forEach(function (x) { x.classList.toggle('active', x === b); });
          $('#e-desc').hidden = b.dataset.tab !== 'en'; $('#e-desc-vi').hidden = b.dataset.tab !== 'vi';
        };
      });

      // ---- chips
      ['styles', 'colors', 'sizes', 'print_styles', 'tags'].forEach(function (k) { bindChips(k, p); });

      // ---- slug tự động
      if (isNew) {
        $('#e-id').oninput = function () { slugTouched = true; };
        $('#e-name').addEventListener('input', function () { if (!slugTouched) $('#e-id').value = slugify(this.value); });
      }

      // ---- ảnh
      drawGallery();
      function drawGallery() {
        var g = $('#gallery');
        g.innerHTML = p.images.map(function (src, i) {
          return '<div class="gimg" data-i="' + i + '"><img src="' + esc(img(src)) + '" alt="">' + (i === 0 ? '<span class="main-tag">Ảnh chính</span>' : '') +
            '<div class="tools">' +
              (i > 0 ? '<button type="button" data-a="left" title="Đưa lên trước"><i class="fa fa-arrow-left"></i></button>' : '') +
              (i > 0 ? '<button type="button" data-a="main" title="Đặt làm ảnh chính"><i class="fa fa-star"></i></button>' : '') +
              '<button type="button" data-a="del" title="Xoá ảnh"><i class="fa fa-trash"></i></button>' +
            '</div></div>';
        }).join('') + '<div class="dropzone" id="drop"><i class="fa fa-cloud-upload"></i><span>Bấm hoặc kéo thả ảnh vào đây</span></div>';
        $$('.gimg [data-a]', g).forEach(function (b) {
          b.onclick = function () {
            var i = +b.closest('.gimg').dataset.i, a = b.dataset.a;
            if (a === 'del') p.images.splice(i, 1);
            if (a === 'left') { var t = p.images[i - 1]; p.images[i - 1] = p.images[i]; p.images[i] = t; }
            if (a === 'main') p.images.unshift(p.images.splice(i, 1)[0]);
            dirty = true; drawGallery(); preview();
          };
        });
        var d = $('#drop');
        d.onclick = function () { $('#e-files').click(); };
        d.ondragover = function (e) { e.preventDefault(); d.classList.add('drag'); };
        d.ondragleave = function () { d.classList.remove('drag'); };
        d.ondrop = function (e) { e.preventDefault(); d.classList.remove('drag'); upload(e.dataTransfer.files); };
      }
      $('#e-files').onchange = function () { upload(this.files); this.value = ''; };

      function upload(files) {
        files = Array.prototype.filter.call(files || [], function (f) { return /^image\//.test(f.type); });
        if (!files.length) return;
        var folder = (isNew ? ($('#e-id').value || slugify($('#e-name').value) || 'new') : p.id);
        var ph = document.createElement('div'); ph.className = 'gimg uploading'; ph.textContent = 'Đang tải ' + files.length + ' ảnh…';
        $('#gallery').insertBefore(ph, $('#drop'));
        Promise.all(files.map(function (f) {
          return resize(f).then(function (blob) {
            var name = folder + '/' + Date.now() + '-' + Math.random().toString(36).slice(2, 7) + '.' + (blob.type === 'image/png' ? 'png' : 'jpg');
            return sb.storage.from(BUCKET).upload(name, blob, { contentType: blob.type, cacheControl: '31536000' }).then(function (r) {
              if (r.error) throw r.error;
              return sb.storage.from(BUCKET).getPublicUrl(name).data.publicUrl;
            });
          });
        })).then(function (urls) {
          p.images = p.images.concat(urls); dirty = true; drawGallery(); preview(); toast('Đã tải ' + urls.length + ' ảnh lên');
        }).catch(function (e) { ph.remove(); toast('Tải ảnh lỗi: ' + errMsg(e), true); });
      }

      // ---- xem trước
      function preview() {
        var lbl = $('#e-label').value;
        $('#preview').innerHTML = '<div class="pic" style="background-image:url(\'' + esc(img(p.images[0])) + '\')">' + (lbl ? '<span>' + esc(lbl) + '</span>' : '') + '</div>' +
          '<div class="txt"><b>' + esc($('#e-name').value || 'Tên sản phẩm') + '</b>' + esc($('#e-price').value) + '</div>';
      }
      ['#e-name', '#e-price', '#e-label'].forEach(function (s) { $(s).addEventListener('input', preview); $(s).addEventListener('change', preview); });
      preview();
      view.addEventListener('input', function () { dirty = true; });
      view.addEventListener('change', function () { dirty = true; });

      // ---- lưu
      $('#e-save').onclick = function () {
        var btn = this;
        var data = {
          name: $('#e-name').value.trim(), name_vi: $('#e-name-vi').value.trim() || null,
          published: $('#e-pub').checked,
          category: ($('input[name=cat]:checked') || {}).value || null,
          price: $('#e-price').value.trim(), label: $('#e-label').value,
          featured: $$('#e-feat input:checked').map(function (x) { return x.value; }),
          images: p.images, sku: $('#e-sku').value.trim() || null, print_area: $('#e-area').value.trim() || null,
          production_time: $('#e-time').value.trim() || null,
          description: $('#e-desc').value.trim() || null, description_vi: $('#e-desc-vi').value.trim() || null,
          tags: p.tags, styles: p.styles, colors: p.colors, sizes: p.sizes, print_styles: p.print_styles
        };
        if (!data.name) { toast('Nhập tên sản phẩm (tiếng Anh)', true); $('#e-name').focus(); return; }
        if (isNew) {
          data.id = slugify($('#e-id').value || data.name);
          if (!data.id) { toast('Mã đường dẫn không hợp lệ', true); return; }
        }
        btn.disabled = true;
        var q = isNew ? sb.from('products').insert(data) : sb.from('products').update(data).eq('id', p.id);
        q.then(function (r) {
          btn.disabled = false;
          if (r.error) return toast(errMsg(r.error), true);
          dirty = false;
          toast(isNew ? 'Đã đăng sản phẩm' : 'Đã cập nhật sản phẩm');
          if (isNew) location.hash = '#/products/edit/' + encodeURIComponent(data.id);
          else editProduct(p.id);
        });
      };
      if (!isNew) $('#e-del').onclick = function () {
        confirmBox('Xoá sản phẩm?', '"' + (p.name_vi || p.name) + '" sẽ bị xoá vĩnh viễn cùng ảnh đã tải lên.').then(function (ok) {
          if (ok) deleteProduct(p).then(function () { dirty = false; toast('Đã xoá sản phẩm'); location.hash = '#/products'; });
        });
      };
    }).catch(fail);
  }

  function chipBox(key, ph) { return '<div class="chips" data-key="' + key + '"><input type="text" placeholder="' + esc(ph) + '"></div>'; }
  function chipField(key, label, ph) { return '<div style="margin-bottom:12px"><div style="font-weight:500;margin-bottom:5px">' + label + '</div>' + chipBox(key, ph) + '</div>'; }
  function bindChips(key, p) {
    var box = $('.chips[data-key="' + key + '"]'), input = $('input', box);
    p[key] = p[key] || [];
    function draw() {
      $$('.chip', box).forEach(function (c) { c.remove(); });
      p[key].forEach(function (v, i) {
        var c = document.createElement('span'); c.className = 'chip';
        c.innerHTML = esc(v) + '<button type="button" title="Xoá">×</button>';
        $('button', c).onclick = function () { p[key].splice(i, 1); dirty = true; draw(); };
        box.insertBefore(c, input);
      });
    }
    function add() {
      input.value.split(',').map(function (s) { return s.trim(); }).filter(Boolean).forEach(function (v) { if (p[key].indexOf(v) < 0) p[key].push(v); });
      input.value = ''; dirty = true; draw();
    }
    input.onkeydown = function (e) {
      if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); add(); }
      if (e.key === 'Backspace' && !input.value && p[key].length) { p[key].pop(); dirty = true; draw(); }
    };
    input.onblur = function () { if (input.value.trim()) add(); };
    box.onclick = function (e) { if (e.target === box) input.focus(); };
    draw();
  }

  // Thu nhỏ ảnh trước khi tải lên (tối đa 1600px) để web nhanh
  function resize(file) {
    return new Promise(function (res) {
      if (!/^image\/(jpeg|png|webp)$/.test(file.type)) return res(file);
      var im = new Image(), url = URL.createObjectURL(file);
      im.onload = function () {
        var max = 1600, w = im.naturalWidth, h = im.naturalHeight, k = Math.min(1, max / Math.max(w, h));
        if (k === 1 && file.size < 600000) { URL.revokeObjectURL(url); return res(file); }
        var c = document.createElement('canvas'); c.width = Math.round(w * k); c.height = Math.round(h * k);
        var ctx = c.getContext('2d');
        var type = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
        if (type === 'image/jpeg') { ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height); }
        ctx.drawImage(im, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        c.toBlob(function (b) { res(b || file); }, type, 0.85);
      };
      im.onerror = function () { URL.revokeObjectURL(url); res(file); };
      im.src = url;
    });
  }

  /* ================= DANH MỤC ================= */
  function listCategories() {
    view.innerHTML = '<div class="loading">Đang tải…</div>';
    Promise.all([loadCats(true), sb.from('products').select('category')]).then(function (r) {
      var cats = r[0], counts = {};
      (r[1].data || []).forEach(function (x) { counts[x.category] = (counts[x.category] || 0) + 1; });
      var editing = null;
      view.innerHTML = '<div class="page-head"><h1>Danh mục sản phẩm</h1></div>' +
        '<div class="cat-grid"><div><h2 id="c-head">Thêm danh mục mới</h2><form id="c-form">' +
          '<label>Tên (tiếng Anh)<input type="text" name="name" required></label>' +
          '<label>Tên (tiếng Việt)<input type="text" name="name_vi"></label>' +
          '<label>Mã (slug)<input type="text" name="id"><div class="hint">Không dấu, gạch ngang. Để trống sẽ tự tạo từ tên.</div></label>' +
          '<label>Thứ tự<input type="number" name="sort" value="' + cats.length + '"></label>' +
          '<button class="btn btn-primary" type="submit" id="c-submit">Thêm danh mục</button> <button class="btn" type="button" id="c-cancel" hidden>Huỷ</button>' +
        '</form></div><div id="c-tbl"></div></div>';
      var f = $('#c-form');
      function draw() {
        $('#c-tbl').innerHTML = cats.length ? '<table class="wp-table"><thead><tr><th>Tên</th><th class="hide-sm">Mã</th><th>Số SP</th></tr></thead><tbody>' +
          cats.map(function (c) {
            return '<tr data-id="' + esc(c.id) + '"><td><span class="title">' + esc(c.name_vi || c.name) + '</span><div class="muted" style="font-size:12px">' + esc(c.name) + '</div>' +
              '<div class="row-actions"><button class="btn-link" data-act="edit">Sửa</button><a href="../shop.html?cat=' + encodeURIComponent(c.id) + '" target="_blank">Xem</a><button class="btn-link danger" data-act="del">Xoá</button></div></td>' +
              '<td class="hide-sm muted">' + esc(c.id) + '</td><td>' + (counts[c.id] || 0) + '</td></tr>';
          }).join('') + '</tbody></table>' : '<div class="empty">Chưa có danh mục nào.</div>';
        $$('#c-tbl [data-act]').forEach(function (b) {
          b.onclick = function () {
            var c = cats.filter(function (x) { return x.id === b.closest('tr').dataset.id; })[0];
            if (b.dataset.act === 'edit') {
              editing = c; f.name.value = c.name; f.name_vi.value = c.name_vi || ''; f.id.value = c.id; f.sort.value = c.sort;
              $('#c-head').textContent = 'Sửa danh mục'; $('#c-submit').textContent = 'Cập nhật'; $('#c-cancel').hidden = false; f.name.focus();
            } else {
              confirmBox('Xoá danh mục?', '"' + (c.name_vi || c.name) + '" sẽ bị xoá. ' + (counts[c.id] ? counts[c.id] + ' sản phẩm trong danh mục này sẽ thành "không có danh mục".' : '')).then(function (ok) {
                if (!ok) return;
                sb.from('categories').delete().eq('id', c.id).then(function (r) {
                  if (r.error) return toast(errMsg(r.error), true);
                  toast('Đã xoá danh mục'); cache.cats = null; listCategories();
                });
              });
            }
          };
        });
      }
      function reset() { editing = null; f.reset(); f.sort.value = cats.length; $('#c-head').textContent = 'Thêm danh mục mới'; $('#c-submit').textContent = 'Thêm danh mục'; $('#c-cancel').hidden = true; }
      $('#c-cancel').onclick = reset;
      f.onsubmit = function (e) {
        e.preventDefault();
        var data = { name: f.name.value.trim(), name_vi: f.name_vi.value.trim() || null, sort: +f.sort.value || 0, id: slugify(f.id.value || f.name.value) };
        if (!data.id) return toast('Mã không hợp lệ', true);
        var q = editing ? sb.from('categories').update(data).eq('id', editing.id) : sb.from('categories').insert(data);
        q.then(function (r) {
          if (r.error) return toast(errMsg(r.error), true);
          toast(editing ? 'Đã cập nhật danh mục' : 'Đã thêm danh mục'); cache.cats = null; dirty = false; listCategories();
        });
      };
      draw();
    }).catch(fail);
  }
})();
