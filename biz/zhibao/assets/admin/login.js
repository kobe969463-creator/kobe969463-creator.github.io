/* 登录页：点一个账号直接进入；「恢复初始数据」 */
(function () {
  'use strict';
  function $(s) { return document.querySelector(s); }
  function esc(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function render() {
    var box = $('#roles'); if (!box) return;
    box.innerHTML = window.ZB.people().slice(0, 5).map(function (p, i) {
      var role = p.owner ? '总负责人' : p.lead ? '品牌负责人' : '员工';
      var scope = p.owner ? '全部品牌 · 全部权限' : (p.brands.join('、') || '还没加进品牌') + (p.perms === 'settings' ? ' · 改设置、看登记' : p.perms === 'records' ? ' · 只看登记数据' : '');
      return '<button class="btn' + (i ? ' s' : '') + '" type="submit" data-u="' + esc(p.username) + '">' + role + ' · ' + esc(p.username) + '<small>' + esc(scope) + '</small></button>';
    }).join('');
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest('#roles [data-u]');
    if (b) $('#lgUser').value = b.getAttribute('data-u');
    if (e.target.closest('[data-reset]') && confirm('恢复到初始数据？在这里做过的修改、新的登记都会清掉。')) {
      window.ZB.reset();
      try { Object.keys(localStorage).forEach(function (k) { if (/^(zb-admin-|warranty-)/.test(k)) localStorage.removeItem(k); }); } catch (x) { /* 无所谓 */ }
      location.hash = ''; location.reload();
    }
  });
  render();
  new MutationObserver(function () { if ($('#adm').getAttribute('data-view') === 'login') render(); }).observe($('#adm'), { attributes: true, attributeFilter: ['data-view'] });
})();
