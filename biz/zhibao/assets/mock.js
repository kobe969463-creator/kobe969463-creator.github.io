/* 多品牌质保激活系统：浏览器里的数据层（买家页 app/ 和后台 admin/ 共用一份，存在本机浏览器）。
   页面照常请求 /b/<品牌>/api/… 和 /api/admin/…，这里接住并照服务端的规则处理：一小时操作期限、配置快照、平行 / 严格核验、
   评分门槛、礼物按星级显示、填写页、分享和邮件点击、截图、入口和点进来人数、订单库共用 + ASIN 归属、按品牌的权限。 */
(function (W) {
  'use strict';
  var KEY = 'zb-data-v1', STALE = 2 * 86400;   // 两天没打开就按最新日期重新铺一遍（图表、近 7 天才有数）
  var SEED = W.ZB_SEED;
  var HOUR = 3600, PAGE = 100, MAX_SHOTS = 3, MAX_IMAGE_B64 = 699050, KEEP_SHOT_DATA = 6;
  var ORDER_RE = /^\d{3}-\d{7}-\d{7}$/, ASIN_RE = /^B[A-Z0-9]{9}$/, EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
  var SLUG_RE = /^[a-z0-9][a-z0-9-]{0,38}[a-z0-9]$/, CODE_RE = /^[a-z0-9][a-z0-9-]{0,31}$/, USERNAME_RE = /^[A-Za-z0-9_]{3,32}$/;
  var RESERVED = ['admin', 'www', 'api', 'mail', 'manage'];
  var LANGS = ['EN', 'DE', 'FR', 'IT', 'ES'], FORM_FIELDS = ['payout', 'address', 'phone'], FIELD_MODES = ['off', 'optional', 'required'];
  var FORM_TEXT_KEYS = ['title', 'payout', 'address', 'phone', 'next', 'invalid'];
  var MAIN = '主链接';
  var BUYER_PATH = '/biz/zhibao/app/';
  var MEDIA_PREFIX = '/biz/zhibao/assets/media/';

  // ---------- 小工具 ----------
  function now() { return Math.floor(Date.now() / 1000); }
  function clone(v) { return v == null ? v : JSON.parse(JSON.stringify(v)); }
  function int(v, d) { var n = Number(v); return isFinite(n) && v !== '' && v !== null && typeof v !== 'boolean' ? Math.trunc(n) : (d === undefined ? NaN : d); }
  function str(v) { return v == null ? '' : String(v); }
  function rand(n) { var a = new Uint8Array(n); (W.crypto || {}).getRandomValues ? W.crypto.getRandomValues(a) : a.forEach(function (_, i) { a[i] = Math.random() * 256; }); return Array.prototype.map.call(a, function (x) { return ('0' + x.toString(16)).slice(-2); }).join(''); }
  function Err(code, status, message, extra) { var e = new Error(message || code); e.api = true; e.code = code; e.status = status || 400; e.msg = message || ''; e.extra = extra || null; return e; }
  var partsCache = {};
  function fmt(tz) {
    return partsCache[tz] || (partsCache[tz] = new Intl.DateTimeFormat('en-US', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }));
  }
  function parts(ts, tz) { var o = {}; fmt(tz).formatToParts(new Date(ts * 1000)).forEach(function (p) { o[p.type] = p.value; }); if (o.hour === '24') o.hour = '00'; return o; }
  function parisDay(ts) { var p = parts(ts, 'Europe/Paris'); return p.year + '-' + p.month + '-' + p.day; }
  function localText(ts, tz) { var p = parts(ts, tz); return p.year + '-' + p.month + '-' + p.day + ' ' + p.hour + ':' + p.minute; }
  function addDays(day, n) { var t = new Date(day + 'T12:00:00Z'); t.setUTCDate(t.getUTCDate() + n); return t.toISOString().slice(0, 10); }
  function validDay(s) { if (!/^\d{4}-\d{2}-\d{2}$/.test(str(s))) return false; var t = new Date(s + 'T12:00:00Z'); return !isNaN(t) && t.toISOString().slice(0, 10) === s; }
  function stable(v) {
    if (Array.isArray(v)) return '[' + v.map(stable).join(',') + ']';
    if (v && typeof v === 'object') return '{' + Object.keys(v).sort().map(function (k) { return JSON.stringify(k) + ':' + stable(v[k]); }).join(',') + '}';
    return JSON.stringify(v === undefined ? null : v);
  }
  function hash(s) { var h1 = 0x811c9dc5, h2 = 0x01000193; for (var i = 0; i < s.length; i++) { var c = s.charCodeAt(i); h1 = Math.imul(h1 ^ c, 16777619); h2 = Math.imul(h2 ^ c, 2246822519); } return ((h1 >>> 0).toString(16) + (h2 >>> 0).toString(16)).padStart(16, '0'); }
  function revision(cfg) { var c = Object.assign({}, cfg); delete c._revision; return hash(stable(c)); }

  // ---------- 数据：第一次打开从种子铺好，按「现在」整体平移时间 ----------
  var db = null;
  function build() {
    var S = SEED, t = now(), shift = t - S.T0;
    var d = { v: 1, base: t, seq: {}, sessions: {}, attempts: {}, media: {}, shots: [] };
    d.defaultConfig = S.defaultConfig;
    d.brands = S.brands.map(function (b) { return { id: b.id, slug: b.slug, name: b.name, status: b.status, domains: b.domains || '', created_at: b.created_at + shift, config: clone(b.config) }; });
    d.users = S.users.map(function (u) { return { id: u.id, username: u.username, password: S.password, is_owner: u.is_owner, can_orders: u.can_orders, created_at: u.created_at + shift }; });
    d.memberships = S.memberships.map(function (m) { return { user_id: m[0], brand_id: m[1], is_lead: m[2], can_settings: m[3], can_records: m[4], can_delete: m[5] }; });
    d.orders = S.orders.map(function (o) { return [o[0], o[1], o[2] + shift, parisDay(o[2] + shift), o[3], o[4] + shift]; });
    d.asinBrands = {}; S.asinBrands.forEach(function (a) { d.asinBrands[a[0]] = [a[1], a[2] + shift]; });
    d.entries = S.entries.map(function (e) { return { id: e.id, brand_id: e.brand_id, code: e.code, name: e.name, status: e.status, created_at: e.created_at + shift }; });
    d.giftSets = clone(S.giftSets);
    d.regs = S.regs.map(function (r) {
      var x = clone(r);
      ['created_at', 'started_at', 'updated_at', 'completed_at'].forEach(function (k) { if (x[k] != null) x[k] += shift; });
      if (x.completion && x.completion.completedAt) x.completion.completedAt += shift;
      x.day = parisDay(x.created_at); x.token = ''; return x;
    });
    d.items = S.items.map(function (i) { return { id: i[0], registration_id: i[1], asin: i[2], channel: i[3], share_clicked: i[4] }; });
    var today = parisDay(t);
    d.visits = {}; S.visits.forEach(function (v) { d.visits[v[0] + '|' + v[1] + '|' + addDays(today, -v[2])] = v[3]; });
    function mx(list, k) { return list.reduce(function (m, x) { return Math.max(m, x[k] || 0); }, 0); }
    d.seq = { brand: mx(d.brands, 'id'), user: mx(d.users, 'id'), entry: mx(d.entries, 'id'), reg: mx(d.regs, 'id'), item: d.items.reduce(function (m, i) { return Math.max(m, i.id); }, 0), shot: 0 };
    return d;
  }
  function load() {
    if (db) return db;
    try { var s = localStorage.getItem(KEY); if (s) { var d = JSON.parse(s); if (d && d.v === 1 && now() - d.base < STALE) { db = d; return db; } } } catch (e) { /* 读不了就重新铺 */ }
    db = build(); persist(); return db;
  }
  function persist() {
    if (!db) return;
    var s = JSON.stringify(db);
    for (var i = 0; i < 4; i++) {
      try { localStorage.setItem(KEY, s); return; } catch (e) {
        var withData = db.shots.filter(function (x) { return x.data; });   // 存满了：先丢最早几张截图的图片内容（记录还在）
        if (!withData.length) return;
        withData.slice(0, Math.max(1, Math.ceil(withData.length / 2))).forEach(function (x) { x.data = ''; });
        s = JSON.stringify(db);
      }
    }
  }
  function trimShots() { var withData = db.shots.filter(function (x) { return x.data; }); withData.slice(0, Math.max(0, withData.length - KEEP_SHOT_DATA)).forEach(function (x) { x.data = ''; }); }
  function reset() { try { localStorage.removeItem(KEY); } catch (e) { /* 无所谓 */ } db = null; return load(); }
  W.addEventListener('storage', function (e) { if (e.key === KEY) db = null; });   // 另一个标签页（买家页 / 后台）改了，下次请求重新读
  function nextId(k) { db.seq[k] = (db.seq[k] || 0) + 1; return db.seq[k]; }

  // ---------- 品牌 ----------
  function bySlug(slug) { slug = str(slug).toLowerCase(); return db.brands.find(function (b) { return b.slug === slug; }) || null; }
  function byId(id) { return db.brands.find(function (b) { return b.id === id; }) || null; }
  function hostsOf(b) { return str(b.domains).split(',').map(function (x) { return x.trim().toLowerCase(); }).filter(Boolean); }
  function giftsOf(snap) { return typeof snap.gifts === 'number' ? (db.giftSets[snap.gifts] || []) : (snap.gifts || []); }
  function giftSetIndex(gifts) {
    var s = JSON.stringify(gifts);
    for (var i = db.giftSets.length - 1; i >= 0; i--) if (JSON.stringify(db.giftSets[i]) === s) return i;
    db.giftSets.push(clone(gifts)); return db.giftSets.length - 1;
  }
  function getConfig(id) { var b = byId(id); if (!b) throw Err('BRAND_NOT_FOUND', 404); var c = clone(b.config); c._revision = revision(c); return c; }
  function saveConfig(id, cfg, expected) {
    if (!cfg || typeof cfg !== 'object') throw Err('INVALID_CONFIG');
    var b = byId(id); if (!b) throw Err('BRAND_NOT_FOUND', 404);
    if (expected !== revision(b.config)) throw Err('CONFIG_CONFLICT', 409);
    var n = clone(cfg); delete n._revision;
    b.config = n; b.name = str(n.brandName);
    return revision(n);
  }
  function createBrand(slug, name) {
    slug = str(slug).trim().toLowerCase();
    if (!SLUG_RE.test(slug) || RESERVED.indexOf(slug) >= 0) throw Err('INVALID_SLUG');
    if (bySlug(slug)) throw Err('BRAND_EXISTS', 409);
    var cfg = clone(db.defaultConfig); cfg.brandName = name;
    var b = { id: nextId('brand'), slug: slug, name: name, status: 'active', domains: '', created_at: now(), config: cfg };
    db.brands.push(b); return b.id;
  }
  function giftForm(g) {
    var f = (g || {}).form;
    if (f && typeof f === 'object') {
      var fields = f.fields && typeof f.fields === 'object' ? f.fields : {}, out = {};
      FORM_FIELDS.forEach(function (k) { out[k] = FIELD_MODES.indexOf(fields[k]) >= 0 ? fields[k] : 'off'; });
      return { enabled: f.enabled === true, fields: out, texts: f.texts && typeof f.texts === 'object' ? f.texts : {} };
    }
    var on = (g || {}).collectPayout === true;
    return { enabled: on, fields: { payout: on ? 'optional' : 'off', address: 'off', phone: 'off' }, texts: {} };
  }
  function formOn(g) { var f = giftForm(g); return f.enabled && FORM_FIELDS.some(function (k) { return f.fields[k] !== 'off'; }); }
  function bad(message) { return Err('INVALID_CONFIG', 400, message); }
  function hasOrdersFor(bid) { return db.orders.some(function (o) { var a = db.asinBrands[o[1]]; return !a || a[0] === bid; }); }
  function validateFlow(cfg, bid) {
    var mode = cfg.verificationMode === undefined ? 'parallel' : cfg.verificationMode;
    if (['none', 'parallel', 'strict'].indexOf(mode) < 0) throw bad('订单模式不对');
    var th = int(cfg.ratingThreshold === undefined ? 5 : cfg.ratingThreshold, 0);
    if (!(th >= 1 && th <= 5)) throw bad('星级门槛要在 1～5 之间');
    if (['off', 'optional', 'required'].indexOf(cfg.screenshotMode === undefined ? 'off' : cfg.screenshotMode) < 0) throw bad('截图设置不对');
    var days = cfg.activationWindowDays === undefined ? 0 : cfg.activationWindowDays;
    if ([0, 7, 15, 30].indexOf(days) < 0) throw bad('激活期限只能是不限、7、15、30 天');
    if (days && mode !== 'strict') throw bad('只有严格核验才能设购买期限');
    if (mode === 'strict' && !hasOrdersFor(bid)) throw bad('严格核验前请先导入订单，并把这个品牌的 ASIN 选上；订单库里没有这个品牌能用的订单时不能开启严格核验');
  }
  function langDict(d, max) { return d && typeof d === 'object' && !Array.isArray(d) && Object.keys(d).every(function (k) { return LANGS.indexOf(k) >= 0 && typeof d[k] === 'string' && d[k].length <= max; }); }
  function validateGifts(cfg) {
    var gifts = cfg.gifts === undefined ? [] : cfg.gifts, seen = {};
    if (!Array.isArray(gifts)) throw bad('礼物列表不对');
    gifts.forEach(function (g) {
      var gid = str((g || {}).id);
      if (!gid || seen[gid]) throw bad('礼物编号为空或重复');
      seen[gid] = 1;
      var ms = g.minStars === undefined ? 0 : g.minStars;
      if (typeof ms === 'boolean' || [0, 1, 2, 3, 4, 5].indexOf(ms) < 0) throw bad('礼物 ' + gid + ' 的「评分几星才显示」不对');
      var form = g.form;
      if (form == null) { if (typeof (g.collectPayout === undefined ? false : g.collectPayout) !== 'boolean') throw bad('礼物 ' + gid + ' 的「选了要填 PayPal 收款信息」开关不对'); }
      else {
        var fields = form && typeof form === 'object' ? form.fields : null;
        if (typeof (form.enabled === undefined ? false : form.enabled) !== 'boolean' || !fields || typeof fields !== 'object' ||
            Object.keys(fields).some(function (k) { return FORM_FIELDS.indexOf(k) < 0 || FIELD_MODES.indexOf(fields[k]) < 0; })) throw bad('礼物 ' + gid + ' 下一步要填的项不对');
        if (form.enabled && !Object.keys(fields).some(function (k) { return fields[k] !== 'off'; })) throw bad('礼物 ' + gid + ' 勾了「下一步请买家填信息」，至少选一项要填的');
        var texts = form.texts === undefined ? {} : form.texts;
        if (!texts || typeof texts !== 'object' || Object.keys(texts).some(function (l) { var d = texts[l]; return LANGS.indexOf(l) < 0 || !d || typeof d !== 'object' || Object.keys(d).some(function (k) { return FORM_TEXT_KEYS.indexOf(k) < 0 || typeof d[k] !== 'string' || d[k].length > 500; }); }))
          throw bad('礼物 ' + gid + ' 填写页的文字不对（五种语言，每句最多 500 字）');
      }
      var mail = g.emailReply || {};
      if (!langDict(mail.notices || {}, 500)) throw bad('礼物 ' + gid + ' 的分享体验页提示不对（五种语言，每种最多 500 字）');
      if (!langDict(mail.prompts || {}, 500)) throw bad('礼物 ' + gid + ' 邮件按钮上面那句不对（五种语言，每种最多 500 字）');
      if (mail.enabled) { var bodies = mail.bodies || {}; if (LANGS.some(function (l) { return !str(bodies[l]).trim(); })) throw bad('请填写礼物 ' + gid + ' 的五种语言邮件正文'); }
    });
  }
  var BG_URL = /^(\/biz\/zhibao\/assets\/media\/[0-9a-f]{8,64}\.[a-z0-9]{2,5}|data:image\/(webp|png|jpeg);base64,[A-Za-z0-9+/=]+|https?:\/\/[^\s"'()\\<>]+)?$/;
  function validateLook(cfg) {
    var bg = cfg.background;
    if (bg == null) return;
    if (typeof bg !== 'object') throw bad('背景设置不对');
    ['desktop', 'mobile'].forEach(function (k) { var v = bg[k] === undefined ? '' : bg[k]; if (typeof v !== 'string' || !BG_URL.test(v || '')) throw bad('背景图地址不对：上传图片，或者填 https:// 开头的网址'); });
    var blur = /^(\d{1,2}(?:\.\d+)?)px$/.exec(str(bg.blur === undefined ? '0px' : bg.blur));
    if (!blur || +blur[1] > 30) throw bad('背景图模糊只能是 0～30');
    var sh = /^rgba\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(0|1|0?\.\d+)\s*\)$/.exec(str(bg.overlay === undefined ? 'rgba(0,0,0,0.1)' : bg.overlay));
    if (!sh || +sh[1] > 255 || +sh[2] > 255 || +sh[3] > 255 || +sh[4] > 1) throw bad('背景图变暗不对');
    [['card', 80, '表单框透明度'], ['cardBlur', 30, '表单框后面的模糊']].forEach(function (x) { var v = bg[x[0]] === undefined ? 0 : bg[x[0]]; if (typeof v !== 'number' || !Number.isInteger(v) || v < 0 || v > x[1]) throw bad(x[2] + '只能是 0～' + x[1]); });
  }

  // ---------- 账号 ----------
  function userByName(n) { n = str(n).toLowerCase(); return db.users.find(function (u) { return u.username.toLowerCase() === n; }) || null; }
  function membership(uid, bid) { return db.memberships.find(function (m) { return m.user_id === uid && m.brand_id === bid; }) || null; }
  function canUploadOrders(u) { return !!(u.is_owner || u.can_orders); }
  function permsFor(u, bid) {
    if (u.is_owner) return { settings: true, orders: true, records: true, delete: true, lead: true, member: true };
    var m = membership(u.id, bid);
    if (!m) return { settings: false, orders: false, records: false, delete: false, lead: false, member: false };
    return { settings: !!m.can_settings, orders: canUploadOrders(u), records: !!m.can_records, delete: !!m.can_delete, lead: !!m.is_lead, member: true };
  }
  function need(u, bid, p) { if (!permsFor(u, bid)[p]) throw Err('FORBIDDEN', 403, '没有这个权限'); }
  function needOrders(u) { if (!canUploadOrders(u)) throw Err('FORBIDDEN', 403, '没有上传订单的权限'); }
  function visibleBrands(u) {
    var rows = u.is_owner ? db.brands.slice() : db.brands.filter(function (b) { return membership(u.id, b.id); });
    rows.sort(function (a, b) { return a.id - b.id; });
    return rows.map(function (b) { return { id: b.id, slug: b.slug, name: b.name, status: b.status, perms: permsFor(u, b.id) }; });
  }
  function me(u) { return { username: u.username, role: u.is_owner ? 'owner' : 'member', isOwner: !!u.is_owner, canUploadOrders: canUploadOrders(u), brands: visibleBrands(u) }; }
  function checkNew(username, password) {
    if (!USERNAME_RE.test(str(username))) throw Err('INVALID_USERNAME', 400, '用户名须为 3～32 位英文字母、数字或下划线');
    var n = str(password).length; if (n < 12 || n > 128) throw Err('INVALID_PASSWORD', 400, '密码须为 12 至 128 个字符');
  }
  function createUser(username, password, owner) {
    checkNew(username, password);
    if (userByName(username)) throw Err('USER_EXISTS', 409, '用户名已存在');
    var u = { id: nextId('user'), username: username, password: password, is_owner: owner ? 1 : 0, can_orders: 0, created_at: now() };
    db.users.push(u); return u.id;
  }
  function login(username, password, quick) {
    var k = str(username).toLowerCase(), ts = now(), att = db.attempts[k];
    if (att && att.locked > ts) throw Err('LOCKED', 429, '连续输错 5 次，约 15 分钟后再试');
    var u = userByName(username);
    if (!u || (!quick && u.password !== str(password))) {
      var f = ((att && att.f) || 0) + 1;
      db.attempts[k] = f >= 5 ? { f: 0, locked: ts + 900 } : { f: f, locked: 0 };
      throw Err('BAD_LOGIN', 401, '用户名或密码不对');
    }
    delete db.attempts[k];
    var token = rand(32);
    Object.keys(db.sessions).forEach(function (t) { if (db.sessions[t].exp < ts) delete db.sessions[t]; });
    db.sessions[token] = { uid: u.id, exp: ts + 7 * 86400 };
    return token;
  }
  function userForToken(t) { var s = t && db.sessions[t]; if (!s || s.exp <= now()) return null; return db.users.find(function (u) { return u.id === s.uid; }) || null; }
  function dropSessions(uid) { Object.keys(db.sessions).forEach(function (t) { if (db.sessions[t].uid === uid) delete db.sessions[t]; }); }
  function listUsers() {
    return db.users.slice().sort(function (a, b) { return a.id - b.id; }).map(function (u) {
      return { username: u.username, isOwner: !!u.is_owner, uploadOrders: canUploadOrders(u), createdAt: u.created_at,
        memberships: db.memberships.filter(function (m) { return m.user_id === u.id; }).map(function (m) { return { brandId: m.brand_id, lead: !!m.is_lead, settings: !!m.can_settings, records: !!m.can_records, delete: !!m.can_delete }; }) };
    });
  }
  function memberUser(username, what) { var u = userByName(username); if (!u || u.is_owner) throw Err('USER_NOT_FOUND', 404, what || '没有这个账号，或是总负责人（总负责人始终有全部权限）'); return u; }

  // ---------- 订单库 ----------
  function brandOfAsin(a) { var x = db.asinBrands[a]; return x ? x[0] : null; }
  function orderItemsFor(order, bid) {
    return db.orders.filter(function (o) { var b = brandOfAsin(o[1]); return o[0] === order && (b == null || b === bid); })
      .sort(function (a, b) { return a[1] < b[1] ? -1 : a[1] > b[1] ? 1 : 0; })
      .map(function (o) { return { asin: o[1], sales_channel: o[4], purchase_day: o[3] }; });
  }
  function summary(days, bid) {
    var rows = bid == null ? db.orders : db.orders.filter(function (o) { return brandOfAsin(o[1]) === bid; });
    var ids = {}; rows.forEach(function (o) { ids[o[0]] = 1; });
    var out = { db_orders: Object.keys(ids).length, db_items: rows.length };
    if (bid == null) {
      var all = {}, un = {}; db.orders.forEach(function (o) { all[o[1]] = 1; if (brandOfAsin(o[1]) == null) un[o[1]] = 1; });
      out.db_asins = Object.keys(all).length; out.unassigned_asins = Object.keys(un).length;
    }
    if (days != null) {
      var from = days ? addDays(parisDay(now()), -(days - 1)) : '', g = {};
      rows.forEach(function (o) { if (from && o[3] < from) return; var x = g[o[3]] || (g[o[3]] = { o: {}, n: 0 }); x.o[o[0]] = 1; x.n++; });
      out.range_days = Object.keys(g).sort().map(function (d) { return { day: d, orders: Object.keys(g[d].o).length, items: g[d].n }; });
    }
    return out;
  }
  function asinList() {
    var g = {};
    db.orders.forEach(function (o) { var x = g[o[1]] || (g[o[1]] = { asin: o[1], o: {}, last: '' }); x.o[o[0]] = 1; if (o[3] > x.last) x.last = o[3]; });
    return Object.keys(g).map(function (a) { var x = g[a]; return { asin: a, orders: Object.keys(x.o).length, lastDay: x.last, brandId: brandOfAsin(a) }; })
      .sort(function (a, b) { return ((a.brandId != null) - (b.brandId != null)) || (b.orders - a.orders) || (a.asin < b.asin ? -1 : 1); });
  }
  function assign(pairs) {
    if (!Array.isArray(pairs) || !pairs.length || pairs.length > 5000) throw Err('INVALID_INPUT', 400, '没有要改的 ASIN');
    var todo = pairs.map(function (p) {
      var asin = p && typeof p === 'object' ? str(p.asin).trim().toUpperCase() : '';
      if (!ASIN_RE.test(asin)) throw Err('INVALID_ASIN', 400, 'ASIN 格式不对', { asin: asin });
      var bid = p.brandId; return [asin, bid === null || bid === undefined || bid === '' || bid === 0 ? null : int(bid)];
    });
    todo.forEach(function (t) { if (t[1] != null && !byId(t[1])) throw Err('BRAND_NOT_FOUND', 400, '没有这个品牌', { brandId: t[1] }); });
    var ts = now();
    todo.forEach(function (t) { if (t[1] == null) delete db.asinBrands[t[0]]; else db.asinBrands[t[0]] = [t[1], ts]; });
    return { ok: true, changed: todo.length };
  }
  function parsePurchase(v) {
    if (v == null || v === '') return null;
    if (typeof v === 'number') { var ms = Date.UTC(1899, 11, 30) + v * 86400000; return isFinite(ms) ? Math.floor(ms / 1000) : null; }
    var t = str(v).trim(); if (!t) return null;
    if (/^\d{4}-\d{2}-\d{2} \d/.test(t)) t = t.replace(' ', 'T');
    var m = /^(\d{4}-\d{2}-\d{2})(T\d{2}(:\d{2}(:\d{2}(\.\d+)?)?)?)?(Z|[+-]\d{2}(:?\d{2})?)?$/.exec(t);
    if (!m || !validDay(m[1])) return null;
    var s = m[1] + (m[2] ? m[2] + (m[3] ? '' : ':00') : 'T00:00') + (m[6] ? (m[6] === 'Z' ? 'Z' : m[6].length === 3 ? m[6] + ':00' : m[6].replace(/^([+-]\d{2})(\d{2})$/, '$1:$2')) : 'Z');
    var ms2 = Date.parse(s); return isNaN(ms2) ? null : Math.floor(ms2 / 1000);
  }
  function csvParse(text, delim) {
    var rows = [], row = [], cell = '', q = false, i = 0, c;
    for (; i < text.length; i++) {
      c = text[i];
      if (q) { if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += c; }
      else if (c === '"' && cell === '') q = true;
      else if (c === delim) { row.push(cell); cell = ''; }
      else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(cell); rows.push(row); row = []; cell = ''; }
      else cell += c;
    }
    if (cell !== '' || row.length) { row.push(cell); rows.push(row); }
    return rows;
  }
  async function inflate(bytes) {
    var ds = new DecompressionStream('deflate-raw'), w = ds.writable.getWriter(); w.write(bytes); w.close();
    return new Uint8Array(await new Response(ds.readable).arrayBuffer());
  }
  async function xlsxRows(buf) {   // 只读第一个工作表：zip 目录 → sheet1.xml + sharedStrings.xml
    if (typeof DecompressionStream === 'undefined') throw Err('UNREADABLE_FILE');
    var u8 = new Uint8Array(buf), dv = new DataView(buf), eocd = -1;
    for (var i = u8.length - 22; i >= Math.max(0, u8.length - 70000); i--) if (dv.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
    if (eocd < 0) throw Err('UNREADABLE_FILE');
    var n = dv.getUint16(eocd + 10, true), p = dv.getUint32(eocd + 16, true), files = {}, dec = new TextDecoder();
    for (var k = 0; k < n; k++) {
      if (dv.getUint32(p, true) !== 0x02014b50) break;
      var method = dv.getUint16(p + 10, true), csize = dv.getUint32(p + 20, true), nl = dv.getUint16(p + 28, true), el = dv.getUint16(p + 30, true), cl = dv.getUint16(p + 32, true), off = dv.getUint32(p + 42, true);
      files[dec.decode(u8.subarray(p + 46, p + 46 + nl))] = { method: method, csize: csize, off: off };
      p += 46 + nl + el + cl;
    }
    async function read(name) {
      var f = files[name]; if (!f) return null;
      var start = f.off + 30 + dv.getUint16(f.off + 26, true) + dv.getUint16(f.off + 28, true), raw = u8.subarray(start, start + f.csize);
      return dec.decode(f.method === 8 ? await inflate(raw) : raw);
    }
    var sheetName = files['xl/worksheets/sheet1.xml'] ? 'xl/worksheets/sheet1.xml' : Object.keys(files).filter(function (x) { return /^xl\/worksheets\/[^/]+\.xml$/.test(x); }).sort()[0];
    var xml = sheetName && await read(sheetName); if (!xml) throw Err('UNREADABLE_FILE');
    var P = new DOMParser(), shared = [], ss = await read('xl/sharedStrings.xml');
    if (ss) Array.prototype.forEach.call(P.parseFromString(ss, 'application/xml').getElementsByTagName('si'), function (si) { shared.push(Array.prototype.map.call(si.getElementsByTagName('t'), function (t) { return t.textContent; }).join('')); });
    var out = [];
    Array.prototype.forEach.call(P.parseFromString(xml, 'application/xml').getElementsByTagName('row'), function (r) {
      var row = [];
      Array.prototype.forEach.call(r.getElementsByTagName('c'), function (c) {
        var ref = c.getAttribute('r') || '', col = 0, letters = (/^[A-Z]+/.exec(ref) || [''])[0];
        for (var j = 0; j < letters.length; j++) col = col * 26 + letters.charCodeAt(j) - 64;
        col = col ? col - 1 : row.length;
        var t = c.getAttribute('t'), v = c.getElementsByTagName('v')[0], val = null;
        if (t === 's') val = shared[int(v && v.textContent, 0)];
        else if (t === 'inlineStr') val = Array.prototype.map.call(c.getElementsByTagName('t'), function (x) { return x.textContent; }).join('');
        else if (t === 'str' || t === 'b') val = v ? v.textContent : '';
        else if (v) { var num = Number(v.textContent); val = isFinite(num) ? num : v.textContent; }
        while (row.length < col) row.push(null);
        row[col] = val;
      });
      out.push(row);
    });
    return out;
  }
  async function parseOrders(file) {
    if (file.size > 5 * 1024 * 1024) throw Err('FILE_TOO_LARGE', 400, '', { limit: 5 * 1024 * 1024 });
    var name = str(file.name).toLowerCase(), buf = await file.arrayBuffer(), u8 = new Uint8Array(buf), table;
    if (/\.(xlsx|xlsm|xls)$/.test(name) || (u8[0] === 0x50 && u8[1] === 0x4b)) table = await xlsxRows(buf);
    else {
      var text;
      if (u8[0] === 0xef && u8[1] === 0xbb && u8[2] === 0xbf) text = new TextDecoder().decode(u8.subarray(3));
      else if ((u8[0] === 0xff && u8[1] === 0xfe) || (u8[0] === 0xfe && u8[1] === 0xff)) text = new TextDecoder(u8[0] === 0xff ? 'utf-16le' : 'utf-16be').decode(u8.subarray(2));
      else { try { text = new TextDecoder('utf-8', { fatal: true }).decode(u8); } catch (e) { try { text = new TextDecoder('gbk').decode(u8); } catch (e2) { text = new TextDecoder().decode(u8); } } }
      var delim = /\.tsv$/.test(name) ? '\t' : ',';
      if (!/\.(csv|tsv)$/.test(name)) { var first = text.split('\n', 1)[0]; delim = (first.split('\t').length > first.split(',').length) ? '\t' : ','; }
      table = csvParse(text, delim);
    }
    if (!table.length) throw Err('EMPTY_FILE');
    var t = function (v) { return v == null ? '' : str(v).trim(); };
    var header = table[0].map(function (h) { return t(h).toLowerCase(); });
    var REQ = ['merchant-order-id', 'purchase-date', 'sales-channel', 'asin'];
    var missing = REQ.filter(function (c) { return header.indexOf(c) < 0; });
    if (missing.length) throw Err('MISSING_COLUMNS', 400, '', { missing: missing });
    var ci = REQ.map(function (c) { return header.indexOf(c); }), body = table.slice(1);
    while (body.length && !body[body.length - 1].some(function (x) { return t(x); })) body.pop();
    if (body.length > 20000) throw Err('TOO_MANY_ROWS', 400, '', { limit: 20000, rows: body.length });
    var rows = [], problems = [], skipped = 0;
    body.forEach(function (r, idx) {
      var cell = ci.map(function (i) { return i < r.length ? r[i] : null; });
      if (!cell.some(function (x) { return t(x); })) return;
      var order = t(cell[0]), asin = t(cell[3]).toUpperCase(), channel = t(cell[2]), why = null, epoch = null;
      if (!ORDER_RE.test(order)) why = '订单号格式不对';
      else if (!asin) why = 'ASIN 为空';
      else if (!ASIN_RE.test(asin)) why = 'ASIN 格式不对';
      else if (!channel) why = '销售站点为空';
      else { epoch = parsePurchase(typeof cell[1] === 'number' ? cell[1] : t(cell[1])); if (epoch == null) why = '购买时间认不出来'; }
      if (why) { skipped++; if (problems.length < 50) problems.push({ row: idx + 2, why: why }); return; }
      rows.push([order, asin, epoch, channel]);
    });
    return { rows: rows, problems: problems, skipped: skipped, total_rows: body.length };
  }
  function writeOrders(rows) {
    var ts = now(), latest = {}, dup = 0, index = {};
    rows.forEach(function (r) { var k = r[0] + '|' + r[1]; if (latest[k]) dup++; latest[k] = r; });
    db.orders.forEach(function (o, i) { index[o[0] + '|' + o[1]] = i; });
    var added = 0, updated = 0, days = {};
    Object.keys(latest).forEach(function (k) {
      var r = latest[k], day = parisDay(r[2]), row = [r[0], r[1], r[2], day, r[3], ts];
      if (index[k] != null) { db.orders[index[k]] = row; updated++; } else { db.orders.push(row); added++; }
      var d = days[day] || (days[day] = { o: {}, n: 0 }); d.o[r[0]] = 1; d.n++;
    });
    return { added: added, updated: updated + dup, total: rows.length, by_day: Object.keys(days).sort().map(function (d) { return { day: d, orders: Object.keys(days[d].o).length, items: days[d].n }; }) };
  }

  // ---------- 入口 ----------
  function buyerUrl(b, code) {
    var dom = hostsOf(b)[0];
    if (dom) return 'https://' + dom + (code ? '/r/' + code : '/');
    return location.origin + BUYER_PATH + '?b=' + encodeURIComponent(b.slug) + (code ? '&r=' + encodeURIComponent(code) : '');
  }
  function entryName(n) { n = str(n).trim().slice(0, 60); if (!n) throw Err('INVALID_INPUT', 400, '入口名称不能空'); return n; }
  function activeEntryId(bid, code) {
    code = str(code).trim().toLowerCase();
    if (!code || !CODE_RE.test(code)) return null;
    var e = db.entries.find(function (x) { return x.brand_id === bid && x.code === code && x.status === 'active'; });
    return e ? e.id : null;
  }
  function entryList(b, days) {
    days = days || 30;
    var start = addDays(parisDay(now()), -(days - 1)), counts = {}, seen = {};
    db.regs.forEach(function (r) { if (r.brand_id !== b.id) return; var k = r.entry_id || 0, c = counts[k] || (counts[k] = [0, 0]); if (r.day >= start) c[0]++; c[1]++; });
    Object.keys(db.visits).forEach(function (key) { var p = key.split('|'); if (+p[0] !== b.id) return; var k = +p[1], n = db.visits[key], c = seen[k] || (seen[k] = [0, 0]); if (p[2] >= start) c[0] += n; c[1] += n; });
    function nums(eid) { var r = counts[eid] || [0, 0], v = seen[eid] || [0, 0]; return { registrations: r[0], registrationsTotal: r[1], visits: v[0], visitsTotal: v[1], rate: v[0] ? Math.round(r[0] * 1000 / v[0]) / 10 : null }; }
    var rows = db.entries.filter(function (e) { return e.brand_id === b.id; }).sort(function (a, c) { return a.id - c.id; })
      .map(function (e) { return Object.assign({ id: e.id, code: e.code, name: e.name, status: e.status, url: buyerUrl(b, e.code) }, nums(e.id)); });
    return { days: days, main: Object.assign({ name: MAIN, url: buyerUrl(b) }, nums(0)), entries: rows };
  }

  // ---------- 买家登记流程 ----------
  function findGift(snap, gid) { return giftsOf(snap).find(function (g) { return g.id === gid; }) || null; }
  function giftName(g, lang) { var i = g.i18n || {}; return (i[lang] || i.EN || {}).title || g.id; }
  function shareOn(snap, g) { var v = (g || {}).shareExperienceEnabled; return !!(v == null ? snap.shareExperienceEnabled : v); }
  function emailStatus(r, snap) { var g = r.gift_id ? findGift(snap, r.gift_id) : null; if (!g || !(g.emailReply || {}).enabled) return '/'; return r.email_clicked ? '是' : '否'; }
  function statusOf(r, ts) { if (r.completion) return '已完成'; return (ts || now()) >= r.started_at + HOUR ? '已超时未完成' : '进行中'; }
  function stages(r, snap) {
    var g = r.gift_id ? findGift(snap, r.gift_id) : null, form = g && formOn(g) ? ['payout'] : [], five = r.flow_type === 'five';
    var actions = five && (r.rating || 0) >= int(snap.ratingThreshold || 5, 5) ? ['actions'] : [];
    if (snap.ratingFirst) return (five ? ['rating'] : []).concat(['gift'], actions, form);
    return ['gift'].concat(form, five ? ['rating'] : [], actions);
  }
  function prevStage(r, snap) {
    var seq = stages(r, snap);
    if (r.stage === 'complete') return seq.length ? seq[seq.length - 1] : null;
    var i = seq.indexOf(r.stage); if (i < 0) return null;
    return i ? seq[i - 1] : 'info';
  }
  function sessionResult(r, token) {
    var snap = r.snapshot;
    var res = {
      data: { name: r.name, email: r.email, order_number: r.order_number, giftId: r.gift_id || '', gift_type: r.gift_name || '', rating: r.rating == null ? null : r.rating,
        screenshotId: r.screenshot_id == null ? null : r.screenshot_id, payout: r.payout || '', address: r.address || '', phone: r.phone || '' },
      stage: r.stage, prev: prevStage(r, snap), version: r.version, expiresAt: (r.started_at + HOUR) * 1000,
      snapshot: { gifts: clone(giftsOf(snap)), products: clone(snap.products || []), screenshotMode: snap.screenshotMode || 'off', shareExperienceEnabled: snap.shareExperienceEnabled === undefined ? true : snap.shareExperienceEnabled },
      completion: r.completion ? clone(r.completion) : null
    };
    if (token) res.activationToken = token;
    return res;
  }
  function getReg(bid, order) { return db.regs.find(function (r) { return r.brand_id === bid && r.order_number === order; }) || null; }
  function expired(r, ts) { if (ts >= r.started_at + HOUR) throw Err(r.completion ? 'ALREADY_ACTIVATED' : 'ACTIVATION_TIMED_OUT', 409); }
  function regItems(r) { return db.items.filter(function (i) { return i.registration_id === r.id; }); }
  function activate(b, name, email, order, entry) {
    name = str(name).trim().slice(0, 200); email = str(email).trim().toLowerCase().slice(0, 254); order = str(order).trim();
    if (!name || !EMAIL_RE.test(email)) throw Err('INVALID_INPUT');
    if (!ORDER_RE.test(order)) throw Err('INVALID_ORDER');
    if (b.status !== 'active') throw Err('BRAND_DISABLED', 404);
    var cfg = b.config, ts = now(), token = rand(32), r = getReg(b.id, order);
    if (r) {
      expired(r, ts);
      Object.assign(r, { name: name, email: email, token: token, stage: r.snapshot.ratingFirst && r.flow_type === 'five' ? 'rating' : 'gift', version: r.version + 1, updated_at: ts });
    } else {
      var items = orderItemsFor(order, b.id), mode = cfg.verificationMode || 'parallel';
      if (mode === 'strict') {
        if (!items.length) throw Err('ORDER_NOT_FOUND', 404);
        var days = int(cfg.activationWindowDays || 0, 0);
        if (days && parisDay(ts) > addDays(items.map(function (i) { return i.purchase_day; }).sort()[0], days)) throw Err('ACTIVATION_EXPIRED', 410);
      }
      var matched = (mode === 'parallel' || mode === 'strict') && items.length > 0;
      var products = matched ? items.map(function (i) { return { asin: i.asin, channel: i.sales_channel }; }) : [];
      var snap = { verificationMode: mode, ratingThreshold: int(cfg.ratingThreshold || 5, 5), screenshotMode: cfg.screenshotMode || 'off', gifts: giftSetIndex(cfg.gifts || []),
        products: products, shareExperienceEnabled: cfg.shareExperienceEnabled === undefined ? true : cfg.shareExperienceEnabled, ratingFirst: true };
      r = { id: nextId('reg'), brand_id: b.id, order_number: order, name: name, email: email, created_at: ts, day: parisDay(ts), started_at: ts, updated_at: ts, completed_at: null,
        rating: null, gift_id: '', gift_name: '', verification: mode === 'none' ? '未核验' : (matched ? '通过' : '未匹配'), email_clicked: 0,
        flow_type: matched ? 'five' : 'three', stage: matched ? 'rating' : 'gift', version: 1, snapshot: snap, completion: null, token: token,
        screenshot_id: null, entry_id: activeEntryId(b.id, entry), payout: '', address: '', phone: '' };
      db.regs.push(r);
      (products.length ? products : [{ asin: '', channel: '' }]).forEach(function (p) { db.items.push({ id: nextId('item'), registration_id: r.id, asin: p.asin, channel: p.channel, share_clicked: 0 }); });
    }
    return sessionResult(r, token);
  }
  function authReg(b, body, ts) {
    var order = str(body.order_number), token = body.activation_token, r = ORDER_RE.test(order) ? getReg(b.id, order) : null;
    if (!r || !token || token !== r.token) throw Err('INVALID_SESSION', 401);
    expired(r, ts); return r;
  }
  function complete(r, snap, ts) {
    r.completion = { giftId: r.gift_id, giftName: r.gift_name, emailStatus: emailStatus(r, snap), completedAt: ts };
    r.stage = 'complete'; if (r.completed_at == null) r.completed_at = ts;
  }
  function giftAllowed(g, rating) { var need = int((g || {}).minStars || 0, 0); return need <= 0 || (rating || 0) >= need; }
  function clearGiftState(r) { r.email_clicked = 0; r.screenshot_id = null; r.payout = ''; r.address = ''; r.phone = ''; regItems(r).forEach(function (i) { i.share_clicked = 0; }); }
  var PAYOUT_LINK_RE = /^(https?:\/\/\S+|(www\.)?paypal\.me\/\S+)$/i, PHONE_RE = /^\+?[0-9][0-9 ()./-]{4,23}$/;
  var FORM_OK = {
    payout: function (v) { return EMAIL_RE.test(v) || PAYOUT_LINK_RE.test(v); },
    address: function (v) { return v.length >= 5; },
    phone: function (v) { return PHONE_RE.test(v) && (v.match(/\d/g) || []).length >= 6; }
  };
  function act(b, body) {
    var action = str(body.action), ts = now(), r = authReg(b, body, ts);
    if (int(body.version || 0, 0) !== r.version) throw Err('FLOW_CHANGED', 409);
    var snap = r.snapshot, stage = r.stage, g;
    if (action === 'gift-draft' || action === 'gift') {
      if (stage !== 'gift') throw Err('FLOW_CHANGED', 409);
      var gid = str(body.gift_id), lang = str(body.language || 'EN').toUpperCase();
      var enabled = giftsOf(snap).filter(function (x) { return x.enabled === true && giftAllowed(x, r.rating); });
      if (enabled.length && !enabled.some(function (x) { return x.id === gid; })) throw Err('INVALID_SESSION', 401);
      if (!enabled.length) gid = '';
      g = gid ? findGift(snap, gid) : null;
      if (gid !== r.gift_id) clearGiftState(r);
      r.gift_id = gid; r.gift_name = g ? giftName(g, lang) : '';
      if (action === 'gift') {
        var form = g && formOn(g);
        if (snap.ratingFirst) {
          if (r.flow_type === 'five' && (r.rating || 0) >= int(snap.ratingThreshold || 5, 5)) r.stage = 'actions';
          else if (form) r.stage = 'payout'; else complete(r, snap, ts);
        } else if (form) r.stage = 'payout';
        else if (r.flow_type === 'five') r.stage = 'rating'; else complete(r, snap, ts);
      }
    } else if (action === 'payout') {
      if (stage !== 'payout') throw Err('FLOW_CHANGED', 409);
      var fields = giftForm(r.gift_id ? findGift(snap, r.gift_id) : null).fields, values = {};
      FORM_FIELDS.forEach(function (k) {
        var mode = fields[k], v = mode === 'off' ? '' : str(body[k]).trim().replace(/\s*\n\s*/g, ', ').slice(0, 300);
        if ((mode === 'required' && !v) || (v && !FORM_OK[k](v))) throw Err('INVALID_PAYOUT');
        values[k] = v;
      });
      r.payout = values.payout; r.address = values.address; r.phone = values.phone;
      if (!snap.ratingFirst && r.flow_type === 'five') r.stage = 'rating'; else complete(r, snap, ts);
    } else if (action === 'rating-draft' || action === 'rating') {
      if (stage !== 'rating') throw Err('FLOW_CHANGED', 409);
      var rating = int(body.rating);
      if (isNaN(rating) || rating < 1 || rating > 5) throw Err('INVALID_INPUT');
      r.rating = rating;
      if (snap.ratingFirst) {
        g = r.gift_id ? findGift(snap, r.gift_id) : null;
        if (g && !giftAllowed(g, rating)) { r.gift_id = ''; r.gift_name = ''; clearGiftState(r); }
        if (action === 'rating') r.stage = 'gift';
      } else if (action === 'rating') {
        if (rating >= int(snap.ratingThreshold || 5, 5)) r.stage = 'actions'; else complete(r, snap, ts);
      }
    } else if (action === 'share') {
      if (stage !== 'actions') throw Err('FLOW_CHANGED', 409);
      g = r.gift_id ? findGift(snap, r.gift_id) : null;
      var asin = str(body.asin).toUpperCase(), hit = regItems(r).find(function (i) { return i.asin === asin && i.asin !== ''; });
      if (!hit || !shareOn(snap, g)) throw Err('INVALID_SESSION', 401);
      hit.share_clicked = 1;
    } else if (action === 'email') {
      if (stage !== 'actions' && stage !== 'complete') throw Err('FLOW_CHANGED', 409);
      g = r.gift_id ? findGift(snap, r.gift_id) : null;
      if (!g || !(g.emailReply || {}).enabled) throw Err('INVALID_SESSION', 401);
      r.email_clicked = 1;
      if (r.completion) r.completion.emailStatus = '是';
    } else if (action === 'complete') {
      if (stage === 'complete') return sessionResult(r);
      if (stage !== 'actions') throw Err('FLOW_CHANGED', 409);
      if (snap.screenshotMode === 'required' && !r.screenshot_id) throw Err('SCREENSHOT_REQUIRED', 400);
      g = r.gift_id ? findGift(snap, r.gift_id) : null;
      if (snap.ratingFirst && g && formOn(g)) r.stage = 'payout'; else complete(r, snap, ts);
    } else if (action === 'back') {
      var prev = prevStage(r, snap);
      if (prev == null || prev === 'info') throw Err('FLOW_CHANGED', 409);
      r.stage = prev;
    } else throw Err('INVALID_INPUT');
    r.version++; r.updated_at = ts;
    return sessionResult(r);
  }
  function addScreenshot(b, body) {
    var ts = now(), image = str(body.image);
    if (!image) throw Err('INVALID_IMAGE');
    if (image.length > MAX_IMAGE_B64) throw Err('IMAGE_TOO_LARGE');
    var head; try { head = atob(image.slice(0, 8)); } catch (e) { throw Err('INVALID_IMAGE'); }
    if (head.charCodeAt(0) !== 0xff || head.charCodeAt(1) !== 0xd8 || head.charCodeAt(2) !== 0xff) throw Err('INVALID_IMAGE');
    var r = authReg(b, body, ts);
    if (int(body.version || 0, 0) !== r.version) throw Err('FLOW_CHANGED', 409);
    if (r.stage !== 'actions' || (r.snapshot.screenshotMode || 'off') === 'off') throw Err('FLOW_CHANGED', 409);
    var sid = nextId('shot');
    db.shots.push({ id: sid, registration_id: r.id, gift_id: r.gift_id, data: image, size: Math.floor(image.length * 3 / 4), created_at: ts });
    r.screenshot_id = sid; r.version++; r.updated_at = ts;
    var mine = db.shots.filter(function (s) { return s.registration_id === r.id; }).sort(function (a, c) { return c.id - a.id; });
    mine.slice(MAX_SHOTS).forEach(function (s) { db.shots.splice(db.shots.indexOf(s), 1); });
    trimShots();
    return sessionResult(r);
  }
  function shotBlob(s) {
    if (!s || !s.data) return null;
    var bin = atob(s.data), u8 = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
    return new Blob([u8], { type: 'image/jpeg' });
  }
  function recordVisit(bid, code, nav, test) {
    if (test || nav === 'reload' || nav === 'back_forward') return false;
    code = str(code).trim().toLowerCase();
    var eid = code ? activeEntryId(bid, code) : 0;
    if (code && eid == null) return false;
    var k = bid + '|' + (eid || 0) + '|' + parisDay(now()); db.visits[k] = (db.visits[k] || 0) + 1;
    return true;
  }

  // ---------- 登记记录 ----------
  var HEADERS = ['序号', '品牌', '入口', 'Name', 'Email', 'Order ID', 'ASIN', 'Gift Selection', 'PayPal 收款信息', '收货地址', '手机号', 'Email Button Clicked',
    '核验结果', '分享体验', '星级', '流程类型', '完成状态', '截图', 'Europe Time (Local)', 'China Time (CST)'];
  function dayRange(a, b, strict) {
    if (!validDay(str(a)) || !validDay(str(b))) throw Err('INVALID_RANGE', 400, '日期格式要写成 2026-10-28');
    if (a > b) { if (strict) throw Err('INVALID_RANGE', 400, '开始日期不能晚于结束日期'); var t = a; a = b; b = t; }
    return [a, b];
  }
  function defaultRange(days) { var today = parisDay(now()); return [addDays(today, -((days || 7) - 1)), today]; }
  function rangeOf(q) { var d = defaultRange(); return dayRange(q.get('from') || d[0], q.get('to') || d[1]); }
  function giftExportName(r, snap) { var g = r.gift_id ? findGift(snap, r.gift_id) : null; if (g) return ((g.i18n || {}).EN || {}).title || g.id; return r.gift_name || ''; }
  function formText(r, snap, field) { var g = r.gift_id ? findGift(snap, r.gift_id) : null; if (!g || !formOn(g) || giftForm(g).fields[field] === 'off') return '/'; return r[field] || '未填'; }
  function rowCells(n, it, r) {
    var snap = r.snapshot, b = byId(r.brand_id), e = r.entry_id ? db.entries.find(function (x) { return x.id === r.entry_id; }) : null;
    return [n, b ? b.name : '', (e && e.name) || MAIN, r.name, r.email, r.order_number, it.asin, giftExportName(r, snap), formText(r, snap, 'payout'), formText(r, snap, 'address'), formText(r, snap, 'phone'),
      emailStatus(r, snap), r.verification, it.share_clicked ? '是' : '/', r.rating ? r.rating : '', { three: '三步', five: '五步' }[r.flow_type] || '历史流程', statusOf(r),
      r.screenshot_id ? '已上传' : '未上传', localText(r.created_at, 'Europe/Paris'), localText(r.created_at, 'Asia/Shanghai')];
  }
  function iterRows(ids, s, e) {
    var regs = {}; db.regs.forEach(function (r) { if (ids.indexOf(r.brand_id) >= 0 && r.day >= s && r.day <= e) regs[r.id] = r; });
    return db.items.filter(function (i) { return regs[i.registration_id]; }).map(function (i) { return [i, regs[i.registration_id]]; })
      .sort(function (x, y) { return (x[1].created_at - y[1].created_at) || (x[1].id - y[1].id) || (x[0].id - y[0].id); });
  }
  function stats(bid, s, e) {
    var regs = db.regs.filter(function (r) { return r.brand_id === bid && r.day >= s && r.day <= e; });
    var emails = {}, mail = { '是': 0, '否': 0, '/': 0 }, gifts = 0, trend = {}, dist = {}, items = 0;
    regs.forEach(function (r) {
      emails[r.email.trim().toLowerCase()] = 1; mail[emailStatus(r, r.snapshot)]++;
      (trend[r.day] || (trend[r.day] = [0, 0]))[0]++;
      var n = regItems(r).length; trend[r.day][1] += n; items += n;
      if (r.completion && r.gift_name) { gifts++; var nm = giftExportName(r, r.snapshot); dist[nm] = (dist[nm] || 0) + 1; }
    });
    var days = Object.keys(trend).sort().slice(-90);
    return { stats: { emails: Object.keys(emails).length, orders: regs.length, items: items, giftsSelected: gifts, emailYes: mail['是'], emailNo: mail['否'], emailNone: mail['/'] },
      trend: days.map(function (d) { return { day: d, orders: trend[d][0], items: trend[d][1] }; }),
      giftDistribution: Object.keys(dist).map(function (k) { return { gift: k, count: dist[k] }; }).sort(function (a, b) { return b.count - a.count; }) };
  }
  function queryRecords(bid, s, e, page) {
    page = Math.max(1, int(page, 1) || 1);
    var all = iterRows([bid], s, e);
    var rows = all.slice((page - 1) * PAGE, page * PAGE).map(function (x, i) { return { id: x[1].id, itemId: x[0].id, cells: rowCells((page - 1) * PAGE + i + 1, x[0], x[1]), screenshot: !!x[1].screenshot_id }; });
    return Object.assign({ from: s, to: e, page: page, pageSize: PAGE, total: all.length, headers: HEADERS, rows: rows }, stats(bid, s, e));
  }
  function csvCell(v) { var s = str(v); if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; return /[",\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; }
  function exportCsv(ids, s, e) {
    var lines = [HEADERS.map(csvCell).join(',')];
    iterRows(ids, s, e).forEach(function (x, i) { lines.push(rowCells(i + 1, x[0], x[1]).map(csvCell).join(',')); });
    return '﻿' + lines.join('\r\n') + '\r\n';
  }
  function regsIn(bid, s, e) { return db.regs.filter(function (r) { return r.brand_id === bid && r.day >= s && r.day <= e; }); }
  function cleanupPreview(bid, s, e) {
    var regs = regsIn(bid, s, e), ids = regs.map(function (r) { return r.id; });
    var shots = db.shots.filter(function (x) { return ids.indexOf(x.registration_id) >= 0; });
    return { registrations: regs.length, screenshots: shots.length, megabytes: Math.round(shots.reduce(function (n, x) { return n + x.size; }, 0) / 1048576 * 100) / 100 };
  }
  function cleanupDelete(bid, s, e, expected) {
    var p = cleanupPreview(bid, s, e);
    if (!expected || typeof expected !== 'object' || expected.registrations !== p.registrations || expected.screenshots !== p.screenshots) throw Err('DATA_CHANGED', 409, '查询后数据发生了变化，请重新查询再删除');
    var ids = {}; regsIn(bid, s, e).forEach(function (r) { ids[r.id] = 1; });
    db.regs = db.regs.filter(function (r) { return !ids[r.id]; });
    db.items = db.items.filter(function (i) { return !ids[i.registration_id]; });
    db.shots = db.shots.filter(function (x) { return !ids[x.registration_id]; });
    return { deletedRegistrations: p.registrations, deletedScreenshots: p.screenshots };
  }
  function overview(days) {
    var rg = defaultRange(days || 30), s = rg[0], e = rg[1];
    var out = db.brands.slice().sort(function (a, b) { return a.id - b.id; }).map(function (b) {
      var regs = regsIn(b.id, s, e), items = regs.reduce(function (n, r) { return n + regItems(r).length; }, 0);
      var lib = db.orders.filter(function (o) { return brandOfAsin(o[1]) === b.id; }), ids = {}; lib.forEach(function (o) { ids[o[0]] = 1; });
      return { id: b.id, slug: b.slug, name: b.name, status: b.status, domains: b.domains, url: buyerUrl(b), registrations: regs.length, registrationItems: items, libraryOrders: Object.keys(ids).length, libraryItems: lib.length };
    });
    return { from: s, to: e, brands: out, totals: { registrations: out.reduce(function (n, x) { return n + x.registrations; }, 0), registrationItems: out.reduce(function (n, x) { return n + x.registrationItems; }, 0) }, library: summary() };
  }
  function runStatus() {
    var ts = now(), last = db.regs.reduce(function (m, r) { return !m || r.created_at > m.created_at ? r : m; }, null);
    var checks = [];
    db.brands.filter(function (b) { return b.status === 'active'; }).sort(function (a, b) { return a.id - b.id; }).forEach(function (b) {
      var miss = [], cfg = b.config || {};
      if (!str(cfg.supportEmail).trim()) miss.push('没填客服邮箱（悬浮客服按钮和礼物邮件打不开）');
      if (!str(cfg.brandName).trim()) miss.push('没填买家页上的品牌名称');
      if (!Object.keys(db.asinBrands).some(function (a) { return db.asinBrands[a][0] === b.id; })) miss.push('还没有选给这个品牌的 ASIN（订单核验只能靠还没选品牌的 ASIN）');
      if (miss.length) checks.push({ brand: b.name || b.slug, problems: miss });
    });
    return { now: ts, startedAt: db.base, demo: false, lastRegistration: last ? { at: last.created_at, brand: (byId(last.brand_id) || {}).name || '' } : null,
      lastCompleted: db.regs.reduce(function (m, r) { return Math.max(m, r.completed_at || 0); }, 0) || null,
      lastImport: db.orders.reduce(function (m, o) { return Math.max(m, o[5]); }, 0) || null,
      registrations24h: db.regs.filter(function (r) { return r.created_at > ts - 86400; }).length, errors24h: 0, checks: checks, errors: [] };
  }

  // ---------- 后台传图片：在浏览器里压好，存成 data: 地址 ----------
  var SIDE = { logo: 400, favicon: 128, 'bg-desktop': 1600, 'bg-mobile': 1000, gift: 300 };
  function loadImage(file) {
    return new Promise(function (ok, no) { var url = URL.createObjectURL(file), img = new Image(); img.onload = function () { URL.revokeObjectURL(url); ok(img); }; img.onerror = function () { URL.revokeObjectURL(url); no(Err('INVALID_IMAGE', 400, '读不了这张图片，请换一张 JPG 或 PNG')); }; img.src = url; });
  }
  async function saveMedia(file, kind) {
    if (!SIDE[kind]) throw Err('INVALID_KIND', 400, '图片用途不对');
    if (!file || !file.size) throw Err('EMPTY_FILE', 400, '没有选图片');
    if (file.size > 10 * 1024 * 1024) throw Err('IMAGE_TOO_LARGE', 400, '图片太大，最多 10 MB');
    if (!/^image\/(jpeg|png|webp|gif|bmp|avif)$/.test(file.type)) throw Err('INVALID_IMAGE', 400, '只收 JPG、PNG、WebP、GIF、BMP 图片');
    var img = await loadImage(file), k = Math.min(1, SIDE[kind] / Math.max(img.naturalWidth, img.naturalHeight));
    var c = document.createElement('canvas'); c.width = Math.max(1, Math.round(img.naturalWidth * k)); c.height = Math.max(1, Math.round(img.naturalHeight * k));
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    var url = kind === 'favicon' ? c.toDataURL('image/png') : c.toDataURL('image/webp', 0.82);
    if (!/^data:image\/(webp|png)/.test(url)) url = c.toDataURL('image/png');
    return { url: url, width: c.width, height: c.height, size: Math.floor(url.length * 3 / 4) };
  }
  function dataUrlBlob(u) { var m = /^data:([^;]+);base64,(.*)$/.exec(u), bin = atob(m[2]), a = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i); return new Blob([a], { type: m[1] }); }

  // ---------- 接口路由 ----------
  function brandForAdmin(slug) { var b = bySlug(slug); if (!b) throw Err('BRAND_NOT_FOUND', 404); return b; }
  function brandForBuyer(slug) { var b = bySlug(slug); if (!b || b.status !== 'active') throw Err('BRAND_NOT_FOUND', 404); return b; }
  function current(ctx) { var u = userForToken(ctx.token); if (!u) throw Err('Unauthorized', 401, '请先登录'); return u; }
  function ownerOnly(ctx) { var u = current(ctx); if (!u.is_owner) throw Err('FORBIDDEN', 403, '只有总负责人能做这件事'); return u; }
  function obj(body) { if (!body || typeof body !== 'object' || Array.isArray(body) || body instanceof FormData) throw Err('INVALID_INPUT', 400, '请求内容不对'); return body; }
  function rangeDays(r) { return r === 'all' ? 0 : ['3', '7', '30'].indexOf(r) >= 0 ? int(r) : 7; }
  function file(name, blob) { return { file: blob, name: name }; }

  async function route(method, path, q, body, ctx) {
    var m, u, b, p;
    if ((m = /^\/b\/([^/]+)(\/.*)$/.exec(path))) {
      var slug = decodeURIComponent(m[1]), sub = m[2];
      if (sub === '/api/config' && method === 'GET') { var c = getConfig(brandForBuyer(slug).id); return c; }
      if (sub === '/api/activate' && method === 'POST') { body = obj(body); return activate(brandForBuyer(slug), body.name, body.email, body.order_number, body.entry); }
      if (sub === '/api/visit' && method === 'POST') { body = obj(body); return { counted: recordVisit(brandForBuyer(slug).id, body.entry, str(body.nav || 'navigate'), !!body.test) }; }
      if (sub === '/api/client-error') return { ok: true };
      if (sub === '/api/gift' && method === 'POST') return act(brandForBuyer(slug), obj(body));
      if (sub === '/api/resume' && method === 'POST') { b = brandForBuyer(slug); return sessionResult(authReg(b, obj(body), now())); }
      if (sub === '/api/registration-screenshot' && method === 'POST') return addScreenshot(brandForBuyer(slug), obj(body));
      if (sub === '/api/registration-screenshot/view' && method === 'POST') {
        b = brandForBuyer(slug); var rr = authReg(b, obj(body), now());
        var bl = shotBlob(db.shots.find(function (s) { return s.id === rr.screenshot_id && s.registration_id === rr.id; }));
        if (!bl) throw Err('INVALID_IMAGE', 404); return file('', bl);
      }
      // 后台按品牌的接口
      if (sub === '/api/config' && method === 'POST') {
        u = current(ctx); b = brandForAdmin(slug); need(u, b.id, 'settings'); body = obj(body);
        validateFlow(body, b.id); validateGifts(body); validateLook(body);
        return { revision: saveConfig(b.id, body, body._revision) };
      }
      if (sub === '/api/admin/media' && method === 'POST') {
        u = current(ctx); b = brandForAdmin(slug); need(u, b.id, 'settings');
        return saveMedia(body && body.get ? body.get('file') : null, str(body && body.get ? body.get('kind') : ''));
      }
      if (sub === '/api/admin/orders/verification' && method === 'POST') {
        u = current(ctx); b = brandForAdmin(slug); need(u, b.id, 'settings'); p = obj(body);
        var cfg = getConfig(b.id);
        Object.assign(cfg, { verificationMode: p.mode, ratingThreshold: p.ratingThreshold, screenshotMode: p.screenshotMode, activationWindowDays: p.activationWindowDays === undefined ? 0 : p.activationWindowDays,
          activationExpiredMessages: p.activationExpiredMessages || cfg.activationExpiredMessages });
        cfg.orderVerificationEnabled = cfg.verificationMode !== 'none';
        validateFlow(cfg, b.id);
        return { revision: saveConfig(b.id, cfg, p.revision) };
      }
      if (sub === '/api/admin/orders/summary' && method === 'GET') { u = current(ctx); b = brandForAdmin(slug); need(u, b.id, 'member'); return summary(rangeDays(q.get('range') || '7'), b.id); }
      if (sub === '/api/admin/entries' && method === 'GET') { u = current(ctx); b = brandForAdmin(slug); need(u, b.id, 'member'); return entryList(b); }
      if (sub === '/api/admin/entries' && method === 'POST') {
        u = current(ctx); b = brandForAdmin(slug); need(u, b.id, 'settings'); p = obj(body);
        var name = entryName(p.name), code = str(p.code).trim().toLowerCase() || rand(3);
        if (!CODE_RE.test(code)) throw Err('INVALID_INPUT', 400, '入口编号只能用小写字母、数字和横线，最多 32 位');
        if (db.entries.some(function (e) { return e.brand_id === b.id && e.code === code; })) throw Err('ENTRY_EXISTS', 409, '这个入口编号已经有了');
        var ne = { id: nextId('entry'), brand_id: b.id, code: code, name: name, status: 'active', created_at: now() }; db.entries.push(ne);
        return { id: ne.id };
      }
      if (sub === '/api/admin/entries/update' && method === 'POST') {
        u = current(ctx); b = brandForAdmin(slug); need(u, b.id, 'settings'); p = obj(body);
        if (p.status != null && p.status !== 'active' && p.status !== 'disabled') throw Err('INVALID_INPUT', 400, '状态只能是启用或停用');
        var en = db.entries.find(function (e) { return e.id === int(p.id, 0) && e.brand_id === b.id; });
        if (!en) throw Err('ENTRY_NOT_FOUND', 404, '没有这个入口');
        if (p.name != null) en.name = entryName(p.name);
        if (p.status) en.status = p.status;
        return { ok: true };
      }
      if ((m = /^\/api\/admin\/entries\/(\d+)\/qr\.png$/.exec(sub)) && method === 'GET') {
        u = current(ctx); b = brandForAdmin(slug); need(u, b.id, 'member');
        var eid = int(m[1], 0), ecode = '';
        if (eid) { var ee = db.entries.find(function (e) { return e.id === eid && e.brand_id === b.id; }); if (!ee) throw Err('ENTRY_NOT_FOUND', 404, '没有这个入口'); ecode = ee.code; }
        var png = await W.ZBQR.toDataURL(buyerUrl(b, ecode), { errorCorrectionLevel: 'M', scale: 10, margin: 4 });
        return file('entry-' + b.slug + '-' + (ecode || 'main') + '.png', dataUrlBlob(png));
      }
      if (sub === '/api/admin/records' && method === 'GET') { u = current(ctx); b = brandForAdmin(slug); need(u, b.id, 'records'); var rg = rangeOf(q); return queryRecords(b.id, rg[0], rg[1], q.get('page') || 1); }
      if (sub === '/api/admin/records.csv' && method === 'GET') {
        u = current(ctx); b = brandForAdmin(slug); need(u, b.id, 'records'); var r2 = rangeOf(q);
        return file('records-' + b.slug + '-' + r2[0] + '-' + r2[1] + '.csv', new Blob([exportCsv([b.id], r2[0], r2[1])], { type: 'text/csv;charset=utf-8' }));
      }
      if (sub === '/api/admin/records/screenshot' && method === 'GET') {
        u = current(ctx); b = brandForAdmin(slug); need(u, b.id, 'records');
        var reg = db.regs.find(function (x) { return x.id === int(q.get('id'), 0) && x.brand_id === b.id; });
        var shot = reg && reg.screenshot_id ? db.shots.find(function (s) { return s.id === reg.screenshot_id; }) : null;
        if (!shot) throw Err('NOT_FOUND', 404, '这条登记当前没有关联的截图');
        var sb = shotBlob(shot); if (!sb) throw Err('NOT_FOUND', 404, '截图文件不在了');
        return file('screenshot-' + reg.id + '.jpg', sb);
      }
      if (sub === '/api/admin/records/cleanup' && method === 'POST') {
        u = current(ctx); b = brandForAdmin(slug); need(u, b.id, 'delete'); p = obj(body);
        var cr = dayRange(p.from, p.to, true);
        if (p.mode === 'delete') return cleanupDelete(b.id, cr[0], cr[1], p.expected);
        return Object.assign({ from: cr[0], to: cr[1] }, cleanupPreview(b.id, cr[0], cr[1]));
      }
      throw Err('NOT_FOUND', 404);
    }
    if (path === '/api/client-error') return { ok: true };
    if (path.indexOf('/api/admin/') !== 0) throw Err('NOT_FOUND', 404);
    var a = path.slice('/api/admin/'.length);
    if (a === 'login' && method === 'POST') { p = obj(body); var tk = login(p.username, p.password, p.quick === true); u = userForToken(tk); return Object.assign({ token: tk }, me(u)); }
    if (a === 'sign' && method === 'POST') {
      u = userForToken(ctx.token); if (!u) throw Err('Unauthorized', 401, '请先登录');
      var target = new URL(str(obj(body).url), location.origin);
      var got = await route('GET', target.pathname, target.searchParams, null, ctx);
      if (!got || !got.file) throw Err('INVALID_INPUT', 400, '这个链接不能生成下载地址');
      return { url: URL.createObjectURL(got.file), filename: got.name, expiresAt: now() + 1800 };
    }
    if (a === 'me' && method === 'GET') return Object.assign(me(current(ctx)), { demo: false });
    if (a === 'logout' && method === 'POST') { current(ctx); delete db.sessions[ctx.token]; return { ok: true }; }
    if (a === 'password' && method === 'POST') {
      u = current(ctx); p = obj(body);
      if (str(p.currentPassword) !== u.password) throw Err('BAD_PASSWORD', 400, '当前密码不对');
      checkNew(u.username, p.newPassword); u.password = str(p.newPassword); dropSessions(u.id); return { ok: true };
    }
    if (a === 'brands' && method === 'GET') return { brands: visibleBrands(current(ctx)) };
    if (a === 'brands' && method === 'POST') { ownerOnly(ctx); p = obj(body); return { id: createBrand(p.slug, str(p.name).trim()) }; }
    if (a === 'brands/update' && method === 'POST') {
      ownerOnly(ctx); p = obj(body); b = byId(int(p.id, 0)); if (!b) throw Err('BRAND_NOT_FOUND', 404);
      var st = p.status === undefined ? b.status : p.status; if (st !== 'active' && st !== 'disabled') throw Err('INVALID_INPUT');
      b.status = st;
      b.domains = str(p.domains === undefined ? b.domains : p.domains).split(',').map(function (d) { return d.trim().toLowerCase(); }).filter(Boolean).join(',');
      if ('name' in p) { var nm = str(p.name).trim().slice(0, 60) || b.name; b.config.brandName = nm; b.name = nm; }
      return { ok: true };
    }
    if (a === 'users' && method === 'GET') { ownerOnly(ctx); return { users: listUsers() }; }
    if (a === 'users' && method === 'POST') {
      ownerOnly(ctx); p = obj(body); b = brandForAdmin(p.brandSlug);
      var uid = createUser(str(p.username), p.password, false);
      db.memberships.push({ user_id: uid, brand_id: b.id, is_lead: p.lead ? 1 : 0, can_settings: 0, can_records: 0, can_delete: 0 });
      return { id: uid };
    }
    if (a === 'users/permission' && method === 'POST') {
      ownerOnly(ctx); p = obj(body); var un = str(p.username), done = false;
      if ('canUploadOrders' in p) { memberUser(un).can_orders = p.canUploadOrders ? 1 : 0; done = true; }
      var keys = [['canManageSettings', 'can_settings'], ['canViewRecords', 'can_records'], ['canDelete', 'can_delete']].filter(function (k) { return k[0] in p; });
      if (keys.length) {
        b = brandForAdmin(p.brandSlug); var mu = memberUser(un), mm = membership(mu.id, b.id);
        if (!mm) throw Err('USER_NOT_FOUND', 404, '这个账号不是该品牌的成员');
        keys.forEach(function (k) { mm[k[1]] = p[k[0]] ? 1 : 0; }); done = true;
      }
      if (!done) throw Err('INVALID_INPUT', 400, '没说要改哪项权限');
      return { ok: true };
    }
    if (a === 'users/brand' && method === 'POST') {
      ownerOnly(ctx); p = obj(body); b = brandForAdmin(p.brandSlug);
      var bu = memberUser(str(p.username), '没有这个账号，或是总负责人（总负责人管全部品牌）');
      if (p.remove) db.memberships = db.memberships.filter(function (x) { return !(x.user_id === bu.id && x.brand_id === b.id); });
      else { var ex = membership(bu.id, b.id); if (!ex) db.memberships.push(ex = { user_id: bu.id, brand_id: b.id, is_lead: 0, can_settings: 0, can_records: 0, can_delete: 0 }); ex.is_lead = p.lead ? 1 : 0; }
      return { ok: true };
    }
    if (a === 'users/password' && method === 'POST') {
      ownerOnly(ctx); p = obj(body); var ru = userByName(p.username);
      if (!ru) throw Err('USER_NOT_FOUND', 404, '没有这个账号');
      if (ru.is_owner) throw Err('OWNER_PROTECTED', 400, '总负责人的密码在「账号安全」里自己改');
      checkNew(ru.username, p.password); ru.password = str(p.password); dropSessions(ru.id); delete db.attempts[ru.username.toLowerCase()];
      return { ok: true };
    }
    if (a === 'users/delete' && method === 'POST') {
      ownerOnly(ctx); var du = userByName(obj(body).username);
      if (!du) throw Err('USER_NOT_FOUND', 404, '没有这个账号');
      if (du.is_owner) throw Err('OWNER_PROTECTED', 400, '总负责人不能直接删除，先移交');
      db.users = db.users.filter(function (x) { return x !== du; }); db.memberships = db.memberships.filter(function (x) { return x.user_id !== du.id; }); dropSessions(du.id);
      return { ok: true };
    }
    if (a === 'users/transfer-owner' && method === 'POST') {
      u = ownerOnly(ctx); var nu = userByName(obj(body).username);
      if (!nu || nu.id === u.id) throw Err('USER_NOT_FOUND', 404, '没有这个账号');
      db.memberships = db.memberships.filter(function (x) { return x.user_id !== nu.id && x.user_id !== u.id; });
      nu.is_owner = 1; u.is_owner = 0;
      db.brands.forEach(function (x) { db.memberships.push({ user_id: u.id, brand_id: x.id, is_lead: 0, can_settings: 0, can_records: 1, can_delete: 0 }); });
      return { ok: true };
    }
    if (a === 'orders/import' && method === 'POST') {
      needOrders(current(ctx));
      var f = body && body.get ? body.get('file') : null;
      if (!f || typeof f.arrayBuffer !== 'function') throw Err('EMPTY_FILE');
      var parsed = await parseOrders(f);
      var res = parsed.rows.length ? writeOrders(parsed.rows) : { added: 0, updated: 0, total: 0, by_day: [] };
      res.skipped = parsed.skipped; res.problems = parsed.problems; res.total_rows = parsed.total_rows;
      var mine = {}; parsed.rows.forEach(function (r) { mine[r[1]] = 1; });
      res.new_asins = Object.keys(mine).sort().filter(function (x) { return brandOfAsin(x) == null; });
      return Object.assign(res, summary());
    }
    if (a === 'orders/summary' && method === 'GET') { needOrders(current(ctx)); return summary(rangeDays(q.get('range') || '7')); }
    if (a === 'asins' && method === 'GET') { needOrders(current(ctx)); return { asins: asinList(), brands: db.brands.slice().sort(function (x, y) { return x.id - y.id; }).map(function (x) { return { id: x.id, slug: x.slug, name: x.name }; }) }; }
    if (a === 'asins' && method === 'POST') { needOrders(current(ctx)); return assign(obj(body).assign); }
    if (a === 'status' && method === 'GET') { ownerOnly(ctx); return runStatus(); }
    if (a === 'overview' && method === 'GET') { ownerOnly(ctx); return overview(); }
    if (a === 'export.csv' && method === 'GET') {
      ownerOnly(ctx); var er = rangeOf(q), ids = db.brands.map(function (x) { return x.id; });
      return file('records-all-' + er[0] + '-' + er[1] + '.csv', new Blob([ids.length ? exportCsv(ids, er[0], er[1]) : ''], { type: 'text/csv;charset=utf-8' }));
    }
    throw Err('NOT_FOUND', 404);
  }

  function respond(status, data) {
    if (data && data.file) return new Response(data.file, { status: status, headers: { 'Content-Type': data.file.type || 'application/octet-stream' } });
    return new Response(JSON.stringify(data), { status: status, headers: { 'Content-Type': 'application/json' } });
  }
  var realFetch = W.fetch ? W.fetch.bind(W) : null;
  function isApi(p) { return /^\/api\//.test(p) || /^\/b\/[^/]+\/api\//.test(p); }
  W.fetch = function (input, init) {
    var url = typeof input === 'string' ? input : (input && input.url) || String(input);
    var u = new URL(url, location.href);
    if (u.origin !== location.origin || !isApi(u.pathname)) return realFetch(input, init);
    init = init || {};
    var method = (init.method || 'GET').toUpperCase(), headers = init.headers || {}, auth = headers.Authorization || headers.authorization || '';
    var body = init.body;
    if (typeof body === 'string') { try { body = JSON.parse(body); } catch (e) { body = null; } }
    var ctx = { token: /^bearer /i.test(auth) ? auth.slice(7).trim() : '' };
    return new Promise(function (ok) { setTimeout(ok, method === 'GET' ? 60 : 140); }).then(async function () {
      load();
      try {
        var data = await route(method, u.pathname, u.searchParams, body, ctx);
        if (method === 'POST' && !/\/api\/admin\/sign$/.test(u.pathname)) persist();
        return respond(200, data);
      } catch (e) {
        if (!e || !e.api) { if (W.console) console.warn(e); return respond(500, { error: 'SERVER_ERROR' }); }
        if (e.code === 'BAD_LOGIN' || e.code === 'LOCKED') persist();
        var out = Object.assign({ error: e.code }, e.extra || {}); if (e.msg) out.message = e.msg;
        return respond(e.status, out);
      }
    });
  };

  // 页面上直接用的几样（买家页认品牌、选品牌页列品牌、后台一键进入）
  W.ZB = {
    brand: function (slug) { load(); var b = bySlug(slug); return b ? { slug: b.slug, name: b.name, status: b.status, logo: b.config.brandLogoUrl || '', bg: (b.config.background || {}).mobile || '' } : null; },
    brands: function () { load(); return db.brands.filter(function (b) { return b.status === 'active'; }).sort(function (a, b) { return a.id - b.id; }).map(function (b) { return { slug: b.slug, name: b.name, logo: b.config.brandLogoUrl || '', title: b.config.pageTitle || '' }; }); },
    entryOk: function (slug, code) { load(); var b = bySlug(slug); return !!(b && activeEntryId(b.id, code)); },
    people: function () {
      load();
      return db.users.slice().sort(function (a, b) { return (b.is_owner - a.is_owner) || (a.id - b.id); }).map(function (u) {
        var ms = db.memberships.filter(function (m) { return m.user_id === u.id; });
        return { username: u.username, owner: !!u.is_owner, lead: ms.some(function (m) { return m.is_lead; }), brands: ms.map(function (m) { return (byId(m.brand_id) || {}).name; }).filter(Boolean),
          perms: ms.some(function (m) { return m.can_settings; }) ? 'settings' : ms.some(function (m) { return m.can_records; }) ? 'records' : '' };
      });
    },
    reset: function () { reset(); }
  };
})(window);
