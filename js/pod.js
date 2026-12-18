/* POD custom script — nạp SAU main.js */
(function ($) {
  // ===== CẤU HÌNH: đổi link Messenger của bạn ở đây =====
  window.POD_MESSENGER = 'https://m.me/TEN_PAGE_CUA_BAN';
  var DETAIL_PAGE = './shop-details.html';

  /* ---------------- ĐA NGÔN NGỮ (EN mặc định / VI) ----------------
     - Phần tử có thuộc tính data-vi="..."  -> đổi sang nội dung đó khi chọn Tiếng Việt.
     - Chữ dùng chung (menu, footer...) dịch qua bảng DICT bên dưới.         */
  var DICT = {
    'Home': 'Trang chủ', 'Shop': 'Sản phẩm', 'Pages': 'Trang', 'Blog': 'Blog', 'Contacts': 'Liên hệ',
    'About Us': 'Về chúng tôi', 'Shop Details': 'Chi tiết sản phẩm', 'Blog Details': 'Chi tiết bài viết',
    'Sign in': 'Đăng nhập', 'FAQs': 'Hỏi đáp',
    'Free shipping, 30-day return or refund guarantee.': 'Xem mẫu, nhắn tin, nhận báo giá — đơn giản và nhanh chóng.',
    'Shopping': 'Mua sắm', 'NewLetter': 'Bản tin', 'Contact Us': 'Liên hệ',
    'Be the first to know about new arrivals, look books, sales & promos!': 'Nhận thông tin sớm nhất về mẫu mới và ưu đãi!',
    'The customer is at the heart of our unique business model, which includes design.': 'Khách hàng là trung tâm của mọi sản phẩm chúng tôi giới thiệu.',
    'Best Sellers': 'Bán chạy', 'New Arrivals': 'Mới về', 'Hot Sales': 'Nổi bật',
    'Categories': 'Danh mục', 'Branding': 'Thương hiệu', 'Filter Price': 'Lọc theo giá', 'Size': 'Kích cỡ', 'Colors': 'Màu sắc', 'Tags': 'Thẻ'
  };
  var I18N_SEL = '.header__menu a, .slicknav_menu a, .header__top__links a, .offcanvas__links a, .header__top__left p, .offcanvas__text p,' +
                 '.footer h6, .footer__widget a, .footer__about p, .footer__newslatter p, .breadcrumb__links a, .breadcrumb__links span,' +
                 '.breadcrumb__text h4, .filter__controls li, .shop__sidebar__accordion .card-heading a';

  function applyLang(lang) {
    $('[data-vi]').each(function () {
      var $el = $(this);
      if ($el.data('en') === undefined) $el.data('en', $el.html());
      $el.html(lang === 'vi' ? $el.attr('data-vi') : $el.data('en'));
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
  }
  var saved = 'en';
  try { saved = localStorage.getItem('podLang') || 'en'; } catch (e) {}
  $(document).on('click', '[data-lang]', function () { applyLang($(this).data('lang')); });
  applyLang(saved);
  window.podLang = function () { return $('html').attr('lang') || 'en'; };

  // Gắn link Messenger cho mọi nút có class .js-messenger
  $('.js-messenger').attr({ href: window.POD_MESSENGER, target: '_blank', rel: 'noopener' });

  // Tên sản phẩm thành link + bấm vào cả thẻ sản phẩm để sang trang chi tiết
  $('.product__item').each(function () {
    var $item = $(this);
    var link = $item.data('href') || DETAIL_PAGE;
    var $h6 = $item.find('.product__item__text h6').first();
    if ($h6.length && !$h6.find('a').length) $h6.wrapInner('<a href="' + link + '"></a>');
    $item.on('click', function (e) {
      if ($(e.target).closest('a, label, input').length) return;
      window.location.href = link;
    });
  });

  /* ---------------- TRANG CHI TIẾT ---------------- */
  var $pdx = $('.pdx');
  if ($pdx.length) {
    var $thumbs = $pdx.find('.pdx-thumb'), idx = 0;
    function show(i) {
      idx = (i + $thumbs.length) % $thumbs.length;
      var $t = $thumbs.eq(idx);
      $pdx.find('.pdx-main img').attr('src', $t.data('full') || $t.find('img').attr('src'));
      $thumbs.removeClass('active'); $t.addClass('active');
    }
    $thumbs.on('click', function () { show($thumbs.index(this)); });
    $pdx.find('.pdx-arrow--prev').on('click', function () { show(idx - 1); });
    $pdx.find('.pdx-arrow--next').on('click', function () { show(idx + 1); });

    $pdx.find('.pdx-opt-list').on('click', 'button', function () {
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
      if (navigator.clipboard) return navigator.clipboard.writeText(text);
      var ta = $('<textarea>').val(text).appendTo('body').select(); document.execCommand('copy'); ta.remove();
      return $.Deferred().resolve();
    }
    // Nhắn tin: tự chép thông tin sản phẩm đã chọn để khách dán vào Messenger
    $pdx.find('.pdx-order').on('click', function () {
      copy(summary());
      toast(podLang() === 'vi' ? 'Đã chép thông tin sản phẩm — dán vào tin nhắn nhé!' : 'Product info copied — paste it into the chat!');
    });
    $pdx.find('.pdx-copy-link').on('click', function () {
      copy(location.href); toast(podLang() === 'vi' ? 'Đã chép link sản phẩm' : 'Link copied');
    });
  }
})(jQuery);
