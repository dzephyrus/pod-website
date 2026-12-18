/* POD custom script — nạp SAU main.js */
(function ($) {
  // ===== CẤU HÌNH: đổi link Messenger của bạn ở đây =====
  window.POD_MESSENGER = 'https://m.me/TEN_PAGE_CUA_BAN';
  var DETAIL_PAGE = './shop-details.html';

  // Gắn link Messenger cho mọi nút có class .js-messenger
  $('.js-messenger').attr({ href: window.POD_MESSENGER, target: '_blank', rel: 'noopener' });

  // Biến tên sản phẩm thành link + bấm vào cả thẻ sản phẩm để sang trang chi tiết
  $('.product__item').each(function () {
    var $item = $(this);
    var link = $item.data('href') || DETAIL_PAGE;
    var $h6 = $item.find('.product__item__text h6').first();
    if ($h6.length && !$h6.find('a').length) {
      $h6.wrapInner('<a href="' + link + '"></a>');
    }
    $item.on('click', function (e) {
      if ($(e.target).closest('a, label, input').length) return;
      window.location.href = link;
    });
  });

  // Menu mobile cho trang chủ mới
  $('.pod-burger').on('click', function () { $('.pod-nav').toggleClass('open'); });
})(jQuery);
