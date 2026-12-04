/* 公用小工具。只用 ES5（要在 IE11、老 Chrome 上跑）：不用箭头函数、let/const、class、模板字符串、Promise、fetch。
   演示版：请求不发到服务器，交给 mock.js 在浏览器里处理；片子从 assets/img/ 读。 */
(function (w) {
  'use strict';
  var U = {};
  var doc = w.document;
  var cs = doc.currentScript || (function () { var ss = doc.getElementsByTagName('script'); return ss[ss.length - 1]; })();
  U.base = String(cs && cs.src || '').replace(/[^\/]*$/, '');   // …/biz/kaoshi/assets/

  U.$ = function (id) { return doc.getElementById(id); };

  U.esc = function (s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  };

  U.hasClass = function (el, c) {
    return (' ' + (el.getAttribute('class') || '') + ' ').indexOf(' ' + c + ' ') > -1;
  };
  U.addClass = function (el, c) {
    if (!U.hasClass(el, c)) { el.setAttribute('class', ((el.getAttribute('class') || '') + ' ' + c).replace(/^\s+/, '')); }
  };
  U.removeClass = function (el, c) {
    var s = (' ' + (el.getAttribute('class') || '') + ' ').replace(' ' + c + ' ', ' ');
    el.setAttribute('class', s.replace(/^\s+|\s+$/g, ''));
  };
  U.toggleClass = function (el, c, on) { if (on) { U.addClass(el, c); } else { U.removeClass(el, c); } };
  U.show = function (el, on) { U.toggleClass(el, 'hide', !on); };

  U.matches = function (el, sel) {
    var f = el.matches || el.msMatchesSelector || el.webkitMatchesSelector;
    return f ? f.call(el, sel) : false;
  };
  U.closest = function (el, sel) {
    while (el && el.nodeType === 1) {
      if (U.matches(el, sel)) { return el; }
      el = el.parentNode;
    }
    return null;
  };
  U.on = function (el, type, fn) { el.addEventListener(type, fn, false); };
  // 事件委托：root 里点到 sel 时调用 fn(e, 命中的元素)
  U.delegate = function (root, type, sel, fn) {
    U.on(root, type, function (e) {
      var t = U.closest(e.target, sel);
      if (t && (root === doc || root.contains(t))) { fn(e, t); }
    });
  };
  U.trim = function (s) { return String(s == null ? '' : s).replace(/^[\s　]+|[\s　]+$/g, ''); };

  U.icon = function (name, cls) {
    return '<svg class="ic' + (cls ? ' ' + cls : '') + '" aria-hidden="true" focusable="false"><use xlink:href="#i-' + name + '"></use></svg>';
  };

  U.img = function (name) { return (w.KaoshiAPI && w.KaoshiAPI.img(name)) || U.base + 'img/' + encodeURIComponent(name); };

  // 请求：cb(err, data)。err = {status, message}（演示版交给 mock.js，返回的格式跟原来的服务器一样）
  U.ajax = function (method, url, data, cb, opts) {
    opts = opts || {};
    if (opts.progress) { setTimeout(function () { opts.progress(1); }, 30); }
    w.KaoshiAPI.request(method, url, data, function (status, res) {
      if (status === 401 && opts.admin) { w.location.href = U.base + '../admin/login/'; return; }
      if (status >= 200 && status < 300) { cb(null, res || {}); return; }
      var msg = (res && res.error) ? res.error : '出错了（' + status + '），请再试一次';
      cb({ status: status, message: msg }, res);
    });
    return null;
  };

  // 本机存储：localStorage 不能用时退到 cookie
  U.store = {
    get: function (k) {
      try { var v = w.localStorage.getItem(k); if (v != null) { return v; } } catch (e) { /* 不支持 */ }
      var m = doc.cookie.match(new RegExp('(?:^|; )' + k + '=([^;]*)'));
      return m ? decodeURIComponent(m[1]) : null;
    },
    set: function (k, v) {
      var ok = false;
      try { w.localStorage.setItem(k, v); ok = true; } catch (e) { ok = false; }
      if (!ok && String(v).length < 3000) { doc.cookie = k + '=' + encodeURIComponent(v) + '; path=/; max-age=86400'; }
    },
    remove: function (k) {
      try { w.localStorage.removeItem(k); } catch (e) { /* 不支持 */ }
      doc.cookie = k + '=; path=/; max-age=0';
    }
  };

  U.pad = function (n) { return n < 10 ? '0' + n : String(n); };
  U.mmss = function (sec) {
    sec = Math.max(0, Math.ceil(sec));
    return U.pad(Math.floor(sec / 60)) + ':' + U.pad(sec % 60);
  };

  // ---------- 弹窗 ----------
  var openMasks = [];
  U.openModal = function (id, focusSel) {
    var m = U.$(id);
    U.show(m, true);
    openMasks.push(m);
    var f = focusSel ? m.querySelector(focusSel) : m.querySelector('input, .btn-primary, .btn');
    if (f) { setTimeout(function () { try { f.focus(); } catch (e) { /* 忽略 */ } }, 30); }
  };
  U.closeModal = function (id) {
    var m = U.$(id);
    U.show(m, false);
    for (var i = openMasks.length - 1; i >= 0; i--) { if (openMasks[i] === m) { openMasks.splice(i, 1); } }
  };
  U.on(doc, 'keydown', function (e) {
    if ((e.keyCode === 27) && openMasks.length) {
      var m = openMasks[openMasks.length - 1];
      if (m.getAttribute('data-esc') !== 'no') { U.closeModal(m.id); }
    }
  });

  var toastTimer = null;
  U.toast = function (msg, bad) {
    var t = U.$('toast');
    if (!t) { t = doc.createElement('div'); t.id = 'toast'; doc.body.appendChild(t); }
    t.className = 'toast' + (bad ? ' bad' : '');
    t.textContent = msg;
    U.show(t, true);
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { U.show(t, false); }, bad ? 4200 : 2600);
  };

  // ---------- 图片：在框里等比放大到合适大小（IE11 没有 object-fit） ----------
  U.fit = function (img, maxScale) {
    var box = img.parentNode;
    var nw = img.naturalWidth, nh = img.naturalHeight;
    if (!nw || !nh || !box) { return; }
    var bw = box.clientWidth - 16, bh = box.clientHeight - 16;
    if (bw <= 0 || bh <= 0) { return; }
    var s = Math.min(bw / nw, bh / nh, maxScale || 2);
    img.style.width = Math.floor(nw * s) + 'px';
    img.style.height = Math.floor(nh * s) + 'px';
    U.addClass(img, 'fitted');
  };
  U.fitAll = function (root, maxScale) {
    var imgs = root.querySelectorAll('img[data-fit]');
    for (var i = 0; i < imgs.length; i++) { U.fitWhenReady(imgs[i], maxScale); }
  };
  U.fitWhenReady = function (img, maxScale) {
    if (img.complete && img.naturalWidth) { U.fit(img, maxScale); return; }
    img.onload = function () { U.fit(img, maxScale); };
  };

  // ---------- 放大看片（全屏，可切图） ----------
  var Z = { list: [], idx: 0, built: false };
  function buildZoom() {
    var d = doc.createElement('div');
    d.id = 'zoom';
    d.className = 'zoom hide';
    d.setAttribute('role', 'dialog');
    d.setAttribute('aria-label', '放大看片');
    d.innerHTML =
      '<div class="zoom-bar"><div><span id="zoom-cap">图 1 / 1</span><span class="tip">键盘 ← → 切图，Esc 关闭</span></div>' +
      '<button class="btn btn-sm" type="button" id="zoom-close">关闭</button></div>' +
      '<div class="zoom-stage fitbox" id="zoom-stage"><img id="zoom-img" alt="放大的片子"></div>' +
      '<button class="zoom-nav zoom-prev" type="button" id="zoom-prev" aria-label="上一张">' + U.icon('left') + '</button>' +
      '<button class="zoom-nav zoom-next" type="button" id="zoom-next" aria-label="下一张">' + U.icon('right') + '</button>';
    doc.body.appendChild(d);
    U.on(U.$('zoom-close'), 'click', U.closeZoom);
    U.on(U.$('zoom-prev'), 'click', function () { Z.idx = (Z.idx - 1 + Z.list.length) % Z.list.length; renderZoom(); });
    U.on(U.$('zoom-next'), 'click', function () { Z.idx = (Z.idx + 1) % Z.list.length; renderZoom(); });
    U.on(U.$('zoom-stage'), 'click', function (e) { if (e.target.id === 'zoom-stage') { U.closeZoom(); } });
    U.on(doc, 'keydown', function (e) {
      if (U.hasClass(d, 'hide')) { return; }
      if (e.keyCode === 27) { U.closeZoom(); e.preventDefault(); }
      else if (e.keyCode === 37 && Z.list.length > 1) { U.$('zoom-prev').click(); e.preventDefault(); }
      else if (e.keyCode === 39 && Z.list.length > 1) { U.$('zoom-next').click(); e.preventDefault(); }
    });
    U.on(w, 'resize', function () { if (!U.hasClass(d, 'hide')) { U.fit(U.$('zoom-img'), 4); } });
    Z.built = true;
  }
  function renderZoom() {
    var img = U.$('zoom-img');
    img.style.width = ''; img.style.height = '';
    U.removeClass(img, 'fitted');
    img.onload = function () { U.fit(img, 4); };
    img.src = Z.list[Z.idx];
    if (img.complete && img.naturalWidth) { U.fit(img, 4); }
    U.$('zoom-cap').textContent = (Z.title ? Z.title + ' · ' : '') + '图 ' + (Z.idx + 1) + ' / ' + Z.list.length;
    var many = Z.list.length > 1;
    U.$('zoom-prev').style.visibility = many ? 'visible' : 'hidden';
    U.$('zoom-next').style.visibility = many ? 'visible' : 'hidden';
  }
  U.zoom = function (srcs, idx, title) {
    if (!Z.built) { buildZoom(); }
    Z.list = srcs; Z.idx = idx || 0; Z.title = title || '';
    U.show(U.$('zoom'), true);
    renderZoom();
    try { U.$('zoom-close').focus(); } catch (e) { /* 忽略 */ }
  };
  U.closeZoom = function () { var d = U.$('zoom'); if (d) { U.show(d, false); } };
  U.zoomOpen = function () { var d = U.$('zoom'); return !!d && !U.hasClass(d, 'hide'); };

  // ---------- 分页 ----------
  U.pager = function (total, page, size) {
    var pages = Math.max(1, Math.ceil(total / size));
    if (pages <= 1) { return ''; }
    var h = '<div class="pager">';
    if (page > 1) { h += '<a href="javascript:;" data-page="' + (page - 1) + '" aria-label="上一页">' + U.icon('left') + '</a>'; }
    var start = Math.max(1, page - 3), end = Math.min(pages, start + 6);
    start = Math.max(1, end - 6);
    for (var p = start; p <= end; p++) {
      h += p === page ? '<span class="on">' + p + '</span>' : '<a href="javascript:;" data-page="' + p + '">' + p + '</a>';
    }
    if (page < pages) { h += '<a href="javascript:;" data-page="' + (page + 1) + '" aria-label="下一页">' + U.icon('right') + '</a>'; }
    return h + '</div>';
  };

  U.on(doc, 'keydown', function (e) { if (e.keyCode === 9) { U.addClass(doc.documentElement, 'kbd'); } });
  U.on(doc, 'mousedown', function () { U.removeClass(doc.documentElement, 'kbd'); });

  w.U = U;
})(window);
