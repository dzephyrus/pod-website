/* POD custom script — nạp SAU main.js
   Sản phẩm & danh mục đọc từ data/products.json và data/categories.json
   (sửa qua trang quản trị /admin/). */
(function ($) {
  // Cấu hình (Messenger, Supabase) nằm ở js/pod-config.js
  window.POD_MESSENGER = window.POD_MESSENGER || 'https://m.me/TEN_PAGE_CUA_BAN';

  /* ================= ĐA NGÔN NGỮ (EN mặc định / VI) ================= */
  var DICT = {
    'Home': 'Trang chủ', 'Shop': 'Sản phẩm', 'Pages': 'Trang', 'Blog': 'Blog', 'Contacts': 'Liên hệ',
    'About Us': 'Về chúng tôi', 'Shop Details': 'Chi tiết sản phẩm', 'Blog Details': 'Chi tiết bài viết',
    'Sign in': 'Đăng nhập', 'FAQs': 'Hỏi đáp',
    'Free shipping, 30-day return or refund guarantee.': 'Xem mẫu, nhắn tin, nhận báo giá — đơn giản và nhanh chóng.',
    'Shopping': 'Mua sắm', 'NewLetter': 'Bản tin', 'Contact Us': 'Liên hệ',
    'Be the first to know about new arrivals, look books, sales & promos!': 'Nhận thông tin sớm nhất về mẫu mới và ưu đãi!',
    'The customer is at the heart of our unique business model, which includes design.': 'Khách hàng là trung tâm của mọi sản phẩm chúng tôi giới thiệu.',
    'Best Sellers': 'Bán chạy', 'New Arrivals': 'Mới về', 'Hot Sales': 'Nổi bật',
    'Categories': 'Danh mục', 'Branding': 'Thương hiệu', 'Filter Price': 'Lọc theo giá', 'Size': 'Kích cỡ', 'Colors': 'Màu sắc', 'Tags': 'Thẻ',
    'All products': 'Tất cả sản phẩm'
  };
  var I18N_SEL = '.header__menu a, .slicknav_menu a, .header__top__links a, .offcanvas__links a, .header__top__left p, .offcanvas__text p,' +
                 '.footer h6, .footer__widget a, .footer__about p, .footer__newslatter p, .breadcrumb__links a, .breadcrumb__links span,' +
                 '.breadcrumb__text h4, .filter__controls li, .shop__sidebar__accordion .card-heading a, .pod-dict';
  var LANG = 'en';
  try { LANG = localStorage.getItem('podLang') || 'en'; } catch (e) {}

  function applyLang(lang) {
    LANG = lang;
    $('[data-vi]').each(function () {
      var $el = $(this);
      if ($el.data('en') === undefined) $el.data('en', $el.html());
      $el.html(lang === 'vi' && $el.attr('data-vi') ? $el.attr('data-vi') : $el.data('en'));
    });
    $(I18N_SEL).each(function () {
      if (this.children.length) return;
      var $el = $(this);
      if ($el.data('en') === undefined) $el.data('en', $.trim($el.text()));
      var en = $el.data('en');
      if (DICT[en]) $el.text(lang === 'vi' ? DICT[en] : en);
    });
    $('[data-vi-placeholder]').each(function () {
      var $el = $(this);
      if ($el.data('enph') === undefined) $el.data('enph', $el.attr('placeholder'));
      $el.attr('placeholder', lang === 'vi' ? $el.attr('data-vi-placeholder') : $el.data('enph'));
    });
    $('.pod-lang-current').html((lang === 'vi' ? 'VI' : 'EN') + ' <i class="arrow_carrot-down"></i>');
    $('[data-lang]').removeClass('is-active').filter('[data-lang="' + lang + '"]').addClass('is-active');
    document.documentElement.lang = lang;
    try { localStorage.setItem('podLang', lang); } catch (e) {}
    applyBrand();
  }

  /* ================= THƯƠNG HIỆU (từ js/pod-config.js) ================= */
  function applyBrand() {
    var S = window.POD_SITE; if (!S) return;
    $('.pod-text-logo').each(function () {
      var light = $(this).hasClass('pod-text-logo--light');
      var src = light ? (S.logoImgLight || S.logoImg) : S.logoImg;
      if (src) {
        $(this).addClass('has-img').html('<img src="' + src + '" alt="' + $('<i>').text(S.brand || '').html() + '">');
      } else if (S.logo) {
        $(this).html($('<i>').text(S.logo[0]).html() + '<span>' + $('<i>').text(S.logo[1] || '').html() + '</span>');
      }
    });
    if (S.brand && S.brand !== 'YOUR BRAND') {
      document.title = document.title.replace(/YOUR BRAND/g, S.brand);
      var w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, null), n;
      while ((n = w.nextNode())) if (n.nodeValue.indexOf('YOUR BRAND') >= 0) n.nodeValue = n.nodeValue.replace(/YOUR BRAND/g, S.brand);
    }
    $('.pod-year').text(new Date().getFullYear());
    if (S.email) $('.pod-email').text(S.email).filter('a').attr('href', 'mailto:' + S.email);
    if (S.phone) $('.pod-phone').text(S.phone).filter('a').attr('href', 'tel:' + S.phone.replace(/[^0-9+]/g, ''));
  }
  window.podApplyLang = function () { applyLang(LANG); };
  window.podLang = function () { return LANG; };
  $(document).on('click', '[data-lang]', function () { applyLang($(this).data('lang')); });

  /* ================= TIỆN ÍCH ================= */
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function tx(en, vi, tag, attrs) { // phần tử song ngữ
    tag = tag || 'span';
    return '<' + tag + (attrs ? ' ' + attrs : '') + (vi ? ' data-vi="' + esc(vi) + '"' : '') + '>' + esc(en) + '</' + tag + '>';
  }
  function detailUrl(p) { return './shop-details.html?id=' + encodeURIComponent(p.id); }
  function bindMessenger() { $('.js-messenger').attr({ href: window.POD_MESSENGER, target: '_blank', rel: 'noopener' }); }

  var DATA = null;
  function fromJson() {
    return $.when(
      $.ajax({ url: 'data/products.json', dataType: 'json', cache: false }),
      $.ajax({ url: 'data/categories.json', dataType: 'json', cache: false })
    ).then(function (p, c) {
      return { products: (p[0] && p[0].products) || [], categories: (c[0] && c[0].categories) || [] };
    });
  }
  function fromSupabase(cfg) {
    // Key mới (sb_publishable_...) chỉ gửi qua header apikey; key cũ (JWT) gửi thêm Authorization
    var h = { apikey: cfg.anonKey };
    if (/^eyJ/.test(cfg.anonKey)) h.Authorization = 'Bearer ' + cfg.anonKey;
    var base = cfg.url.replace(/\/+$/, '') + '/rest/v1/';
    return $.when(
      $.ajax({ url: base + 'products?select=*&published=eq.true&order=sort.asc,created_at.desc', headers: h, dataType: 'json' }),
      $.ajax({ url: base + 'categories?select=*&order=sort.asc,name.asc', headers: h, dataType: 'json' })
    ).then(function (p, c) { return { products: p[0] || [], categories: c[0] || [] }; });
  }
  function loadData() {
    if (DATA) return DATA;
    var cfg = window.POD_SUPABASE || {};
    var src = (cfg.url && cfg.anonKey) ? fromSupabase(cfg) : fromJson();
    DATA = src.then(null, function () { return fromJson(); }) // lỗi mạng -> dùng dữ liệu dự phòng
      .then(function (d) {
        d.products = d.products.filter(function (x) { return x && x.published !== false; });
        return d;
      });
    return DATA;
  }

  function card(p, cols) {
    var img = (p.images && p.images[0]) || 'img/product/product-1.jpg';
    var mix = (p.featured || []).join(' ');
    return '<div class="' + cols + ' mix ' + esc(mix) + '" data-cat="' + esc(p.category) + '">' +
      '<div class="product__item' + (p.label === 'Sale' ? ' sale' : '') + '" data-href="' + detailUrl(p) + '">' +
        '<div class="product__item__pic" style="background-image:url(\'' + esc(img) + '\')">' +
          (p.label ? '<span class="label">' + esc(p.label) + '</span>' : '') +
        '</div>' +
        '<div class="product__item__text">' +
          '<h6><a href="' + detailUrl(p) + '">' + tx(p.name, p.name_vi) + '</a></h6>' +
          '<h5>' + esc(p.price) + '</h5>' +
        '</div>' +
      '</div></div>';
  }

  // Bấm vào thẻ sản phẩm -> trang chi tiết
  $(document).on('click', '.product__item', function (e) {
    if ($(e.target).closest('a, label, input').length) return;
    var href = $(this).data('href') || './shop-details.html';
    window.location.href = href;
  });

  /* ================= TRANG CHỦ: sản phẩm nổi bật ================= */
  var $featured = $('#pod-featured');
  if ($featured.length) {
    loadData().done(function (d) {
      var list = d.products.filter(function (p) { return (p.featured || []).length; });
      if (!list.length) list = d.products;
      $featured.html(list.slice(0, 12).map(function (p) { return card(p, 'col-lg-3 col-md-6 col-sm-6'); }).join(''));
      applyLang(LANG);
      if (window.mixitup) mixitup($featured[0], { load: { filter: ($('.filter__controls li.active').data('filter') || 'all') } });
    }).fail(function () { $featured.html('<div class="col-12 text-center text-muted">Không tải được dữ liệu sản phẩm. Hãy mở trang qua web server (xem README).</div>'); });
  }

  /* ================= TRANG SHOP ================= */
  var $grid = $('#pod-shop-grid');
  if ($grid.length) {
    var state = { cat: '', q: '' };
    loadData().done(function (d) {
      var catName = {};
      d.categories.forEach(function (c) { catName[c.id] = c; });
      var params = new URLSearchParams(location.search);
      state.cat = params.get('cat') || '';
      function counts(id) { return d.products.filter(function (p) { return !id || p.category === id; }).length; }
      var html = '<li><a href="#" data-cat="">' + tx('All products', 'Tất cả sản phẩm') + ' (' + counts('') + ')</a></li>';
      d.categories.forEach(function (c) {
        html += '<li><a href="#" data-cat="' + esc(c.id) + '">' + tx(c.name, c.name_vi) + ' (' + counts(c.id) + ')</a></li>';
      });
      $('#pod-shop-cats').html(html);

      function render() {
        var q = state.q.toLowerCase();
        var list = d.products.filter(function (p) {
          if (state.cat && p.category !== state.cat) return false;
          if (q && (p.name + ' ' + (p.name_vi || '') + ' ' + (p.tags || []).join(' ')).toLowerCase().indexOf(q) < 0) return false;
          return true;
        });
        $grid.html(list.length ? list.map(function (p) { return card(p, 'pod-col5 col-md-4 col-6'); }).join('')
          : '<div class="col-12 text-center" style="padding:60px 0">' + tx('No products found.', 'Không tìm thấy sản phẩm.') + '</div>');
        $('#pod-shop-count').html(LANG === 'vi' ? 'Hiển thị ' + list.length + ' sản phẩm' : 'Showing ' + list.length + ' products');
        $('#pod-shop-cats a').removeClass('pod-active').filter('[data-cat="' + state.cat + '"]').addClass('pod-active');
        applyLang(LANG);
      }
      $('#pod-shop-cats').on('click', 'a', function (e) { e.preventDefault(); state.cat = $(this).data('cat') || ''; render(); });
      $('.shop__sidebar__search form').on('submit', function (e) { e.preventDefault(); });
      $('.shop__sidebar__search input').on('input', function () { state.q = this.value; render(); });
      $(document).on('click', '[data-lang]', render);
      render();
    });
  }

  /* ================= TRANG CHI TIẾT ================= */
  var $pdx = $('.pdx');
  var idx = 0;
  function pdxShow(i) {
    var $thumbs = $pdx.find('.pdx-thumb');
    if (!$thumbs.length) return;
    idx = (i + $thumbs.length) % $thumbs.length;
    var $t = $thumbs.eq(idx);
    $pdx.find('.pdx-main img').attr('src', $t.data('full') || $t.find('img').attr('src'));
    $thumbs.removeClass('active'); $t.addClass('active');
  }
  if ($pdx.length) {
    $pdx.on('click', '.pdx-thumb', function () { pdxShow($pdx.find('.pdx-thumb').index(this)); });
    $pdx.on('click', '.pdx-arrow--prev', function () { pdxShow(idx - 1); });
    $pdx.on('click', '.pdx-arrow--next', function () { pdxShow(idx + 1); });
    $pdx.on('click', '.pdx-opt-list button', function () {
      var $b = $(this);
      $b.addClass('active').siblings().removeClass('active');
      $b.closest('.pdx-opt').find('.pdx-opt-val').text($b.text());
    });
    function toast(msg) {
      var $t = $('.pdx-toast'); if (!$t.length) $t = $('<div class="pdx-toast"></div>').appendTo('body');
      $t.text(msg).addClass('show'); setTimeout(function () { $t.removeClass('show'); }, 2200);
    }
    function summary() {
      var lines = [$pdx.find('h1').text()];
      $pdx.find('.pdx-opt').each(function () {
        lines.push($(this).find('.pdx-opt-name').text() + ': ' + $(this).find('.pdx-opt-val').text());
      });
      lines.push(location.href);
      return lines.join('\n');
    }
    function copy(text) {
      if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(text);
      var ta = $('<textarea>').val(text).appendTo('body').select(); document.execCommand('copy'); ta.remove();
    }
    $pdx.on('click', '.pdx-order', function () {
      copy(summary());
      toast(LANG === 'vi' ? 'Đã chép thông tin sản phẩm — dán vào tin nhắn nhé!' : 'Product info copied — paste it into the chat!');
    });
    $pdx.on('click', '.pdx-copy-link', function () {
      copy(location.href); toast(LANG === 'vi' ? 'Đã chép link sản phẩm' : 'Link copied');
    });

    var id = new URLSearchParams(location.search).get('id');
    loadData().done(function (d) {
      var p = d.products.filter(function (x) { return x.id === id; })[0] || d.products[0];
      if (!p) return;
      var cat = d.categories.filter(function (c) { return c.id === p.category; })[0] || { name: p.category };
      document.title = p.name + ' | ' + ((window.POD_SITE && window.POD_SITE.brand) || 'YOUR BRAND');
      var imgs = (p.images && p.images.length) ? p.images : ['img/product/product-1.jpg'];
      $pdx.find('.pdx-main img').attr('src', imgs[0]).attr('alt', p.name);
      $pdx.find('.pdx-thumbs').html(imgs.map(function (src, i) {
        return '<button type="button" class="pdx-thumb' + (i ? '' : ' active') + '" data-full="' + esc(src) + '"><img src="' + esc(src) + '" alt=""><b>' + (i + 1) + '</b></button>';
      }).join(''));
      $pdx.find('.pdx-img-count').text(imgs.length);
      $pdx.find('.pdx-arrow').toggle(imgs.length > 1);
      idx = 0;
      $pdx.find('.pdx-cat').html('<a href="./shop.html?cat=' + encodeURIComponent(p.category) + '" style="color:inherit">' + tx(cat.name, cat.name_vi) + '</a>');
      $pdx.find('h1').html(tx(p.name, p.name_vi));
      var nOpts = [p.styles, p.colors, p.sizes, p.print_styles].reduce(function (n, a) { return n * Math.max(1, (a || []).length); }, 1);
      $pdx.find('.pdx-meta').html((p.sku ? 'SKU: ' + esc(p.sku) + ' · ' : '') + (p.print_area ? esc(p.print_area) + ' · ' : '') + nOpts + ' ' + tx('options', 'tuỳ chọn'));
      $pdx.find('.pdx-price-val').text(p.price);
      $pdx.find('.pdx-tags').html((p.tags || []).map(function (t) { return '<a href="./shop.html">#' + esc(t) + '</a>'; }).join(''));
      var groups = [['Style', 'Kiểu in', p.styles], ['Color', 'Màu', p.colors], ['Size', 'Kích cỡ', p.sizes], ['Print style', 'Công nghệ in', p.print_styles]];
      $pdx.find('.pdx-opts').html(groups.filter(function (g) { return g[2] && g[2].length; }).map(function (g) {
        return '<div class="pdx-opt"><div class="pdx-opt-label">' + tx(g[0], g[1], 'b', 'class="pdx-opt-name" style="font-weight:600"') +
          ': <span class="pdx-opt-val">' + esc(g[2][0]) + '</span></div><div class="pdx-opt-list">' +
          g[2].map(function (v, i) { return '<button type="button"' + (i ? '' : ' class="active"') + '>' + esc(v) + '</button>'; }).join('') + '</div></div>';
      }).join(''));
      $pdx.find('.pdx-prod-time').html(esc(p.production_time || '2–4 days'));
      function paras(t) { return esc(t || '').split(/\n+/).filter(Boolean).map(function (x) { return '<p>' + x + '</p>'; }).join(''); }
      $pdx.find('.pdx-desc-body').attr('data-vi', p.description_vi ? paras(p.description_vi) : null).removeData('en').html(paras(p.description));
      $pdx.find('.pdx-desc').toggle(!!(p.description || p.description_vi));
      applyLang(LANG);
    });
  }

  applyLang(LANG);
  bindMessenger();
  $('.pod-burger').on('click', function () { $('.pod-nav').toggleClass('open'); });
})(jQuery);
