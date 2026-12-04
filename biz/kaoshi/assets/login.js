/* 老师后台登录。只用 ES5。 */
(function () {
  'use strict';
  var $ = U.$;
  $('pw').value = KaoshiAPI.password();   // 演示：密码先填好，直接点「登录」
  try { $('btn').focus(); } catch (e) { /* 忽略 */ }
  U.on($('login-form'), 'submit', function (e) {
    e.preventDefault();
    var pw = $('pw').value;
    var err = $('err');
    if (!pw) { err.textContent = '请输入密码'; U.show(err, true); return; }
    var btn = $('btn');
    btn.disabled = true;
    btn.textContent = '正在登录…';
    U.ajax('POST', '/api/login', { password: pw }, function (er) {
      btn.disabled = false;
      btn.textContent = '登录';
      if (er) {
        err.textContent = er.message;
        U.show(err, true);
        $('pw').value = '';
        try { $('pw').focus(); } catch (x) { /* 忽略 */ }
        return;
      }
      window.location.href = '../';
    });
  });
})();
