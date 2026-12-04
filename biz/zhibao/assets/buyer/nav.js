/* 选品牌页、顶上的品牌切换 */
(function () {
  'use strict';
  var mode = window.ZB_MODE, cur = (new URLSearchParams(location.search).get('b') || '').toLowerCase();
  function esc(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  var list = window.ZB.brands();
  if (mode === 'pick') {
    document.title = '选择品牌 · Warranty Registration';
    document.getElementById('pickList').innerHTML = list.map(function (b) {
      return '<a class="pick" href="?b=' + encodeURIComponent(b.slug) + '">' + (b.logo ? '<img src="' + esc(b.logo) + '" alt="" width="48" height="48">' : '') +
        '<div><b>' + esc(b.name) + '</b><span>Warranty Registration</span></div><i aria-hidden="true">›</i></a>';
    }).join('');
  } else if (mode === 'buyer') {
    var sel = document.getElementById('brandSelect');
    sel.innerHTML = list.map(function (b) { return '<option value="' + esc(b.slug) + '"' + (b.slug === cur ? ' selected' : '') + '>' + esc(b.name) + '</option>'; }).join('');
    sel.addEventListener('change', function () { location.href = '?b=' + encodeURIComponent(sel.value); });
  }
})();
