/* 澄锐演示站的图：设备、横幅、车间、证书全部内联 SVG 现画，不用外链图片 */
(function(){
var uid = 0;
function nid(p){ uid += 1; return (p || 'g') + uid; }
function sh(hex, a){ // a>0 变亮，a<0 变暗（百分比）
  var n = parseInt(hex.slice(1), 16), r = n >> 16, g = n >> 8 & 255, b = n & 255, f = a < 0 ? 0 : 255, p = Math.abs(a) / 100;
  r = Math.round(r + (f - r) * p); g = Math.round(g + (f - g) * p); b = Math.round(b + (f - b) * p);
  return '#' + ((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1);
}
var W = '#eef1f5', B = '#1c5cab', BD = '#123f78', ST = '#b4bcc7', DK = '#2b323c', BELT = '#3b424c', OR = '#f08c1a', RED = '#d6392b',
  KR = '#c99b60', TAPE = '#e6cc98', WOOD = '#c79a63';
var DX = .5, DY = -.32; // 斜二测：深度方向

/* 长方体：正面 + 顶面 + 右侧面 */
function cub(x, y, w, h, d, c, o){
  o = o || {};
  var dx = d * DX, dy = d * DY, ln = o.line || sh(c, -34), sw = o.sw != null ? o.sw : .7;
  var s = 'stroke="' + ln + '" stroke-width="' + sw + '" stroke-linejoin="round"';
  return (o.noTop ? '' : '<path d="M' + x + ' ' + y + 'l' + dx + ' ' + dy + 'h' + w + 'l' + (-dx) + ' ' + (-dy) + 'z" fill="' + (o.top || sh(c, 16)) + '" ' + s + '/>') +
    '<path d="M' + (x + w) + ' ' + y + 'l' + dx + ' ' + dy + 'v' + h + 'l' + (-dx) + ' ' + (-dy) + 'z" fill="' + (o.side || sh(c, -13)) + '" ' + s + '/>' +
    '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" fill="' + (o.front || c) + '" ' + s + '/>';
}
/* 纸箱 */
function carton(x, y, w, h, d, o){
  o = o || {};
  var c = o.c || KR, dx = d * DX, dy = d * DY, s = '';
  if (o.open) {
    s += cub(x, y, w, h, d, c, {noTop: 1});
    s += '<path d="M' + x + ' ' + y + 'l' + dx + ' ' + dy + 'h' + w + 'l' + (-dx) + ' ' + (-dy) + 'z" fill="' + sh(c, -45) + '"/>';
    s += '<path d="M' + (x + dx) + ' ' + (y + dy) + 'h' + w + 'l-4 -18h' + (-w + 8) + 'z" fill="' + sh(c, -8) + '" stroke="' + sh(c, -30) + '" stroke-width=".7"/>';
    s += '<path d="M' + x + ' ' + y + 'h' + w + 'l-6 -14h' + (-w + 12) + 'z" fill="' + sh(c, 10) + '" stroke="' + sh(c, -30) + '" stroke-width=".7"/>';
    return s;
  }
  s += cub(x, y, w, h, d, c);
  var tw = Math.max(6, w * .14), cx = x + w / 2 - tw / 2;
  if (!o.noTape) {
    s += '<path d="M' + cx + ' ' + y + 'l' + dx + ' ' + dy + 'h' + tw + 'l' + (-dx) + ' ' + (-dy) + 'z" fill="' + TAPE + '" opacity=".9"/>';
    s += '<rect x="' + cx + '" y="' + y + '" width="' + tw + '" height="' + Math.min(h * .28, 16) + '" fill="' + TAPE + '" opacity=".9"/>';
  }
  if (o.straps) {
    var n = o.straps, i;
    for (i = 1; i <= n; i++) {
      var px = x + w * i / (n + 1) - 2;
      s += '<rect x="' + px + '" y="' + y + '" width="4" height="' + h + '" fill="#f4f6f8" stroke="#c9ced6" stroke-width=".5"/>' +
        '<path d="M' + px + ' ' + y + 'l' + dx + ' ' + dy + 'h4l' + (-dx) + ' ' + (-dy) + 'z" fill="#f4f6f8" stroke="#c9ced6" stroke-width=".5"/>';
    }
    if (o.cross) s += '<path d="M' + (x + dx / 2) + ' ' + (y + dy / 2 - 2) + 'h' + w + 'v4h' + (-w) + 'z" fill="#f4f6f8" stroke="#c9ced6" stroke-width=".5"/><path d="M' + (x + w) + ' ' + (y + dy / 2 - 2 + (-dy / 2)) + '" />' +
      '<path d="M' + (x + w + dx / 2) + ' ' + (y + dy / 2) + 'v' + h + 'l2 -1.3v' + (-h) + 'z" fill="#e7eaee"/>';
  }
  if (!o.plain && w > 40 && h > 30) s += '<path d="M' + (x + 8) + ' ' + (y + h - 10) + 'l4 -6 4 6M' + (x + 18) + ' ' + (y + h - 10) + 'l4 -6 4 6" fill="none" stroke="' + sh(c, -40) + '" stroke-width="1.2"/>' +
    '<rect x="' + (x + w - 30) + '" y="' + (y + h - 16) + '" width="22" height="9" fill="#f3ead8" opacity=".85"/>';
  return s;
}
function pallet(x, y, w, d){
  var s = cub(x, y + 8, w, 10, d, sh(WOOD, -18)), i;
  s += cub(x, y, w, 8, d, WOOD);
  for (i = 0; i < 5; i++) s += '<path d="M' + (x + w * i / 5 + w / 10) + ' ' + y + 'l' + (d * DX) + ' ' + (d * DY) + '" stroke="' + sh(WOOD, -22) + '" stroke-width=".8"/>';
  [0, .45, .9].forEach(function(f){ s += '<rect x="' + (x + w * f * .95) + '" y="' + (y + 8) + '" width="' + (w * .1) + '" height="10" fill="' + sh(WOOD, -30) + '"/>'; });
  return s;
}
function legs(xs, y, h, d, c){ return xs.map(function(x){ return cub(x, y, 8, h, 6, c || '#8d96a3') + '<rect x="' + (x - 3) + '" y="' + (y + h) + '" width="14" height="4" rx="1" fill="#4a525d"/>'; }).join(''); }
function rollers(x, y, w, d, gap){
  var s = cub(x, y, w, 10, d, ST, {top: '#cfd5dc'}), dx = d * DX, dy = d * DY, i;
  for (i = 8; i < w - 4; i += (gap || 16)) s += '<path d="M' + (x + i) + ' ' + y + 'l' + dx + ' ' + dy + '" stroke="#8a939f" stroke-width="3.2" stroke-linecap="round"/><path d="M' + (x + i - .8) + ' ' + (y - .8) + 'l' + dx + ' ' + dy + '" stroke="#eef1f4" stroke-width="1" stroke-linecap="round"/>';
  return s;
}
function belt(x, y, w, d){ return cub(x, y, w, 9, d, '#9aa3ae', {top: BELT}); }
function hmi(x, y, s){
  s = s || 1;
  return '<g transform="translate(' + x + ' ' + y + ') scale(' + s + ')">' + cub(0, 0, 40, 32, 8, '#dfe4ea') +
    '<rect x="4" y="4" width="32" height="20" rx="1.5" fill="#173152"/><rect x="7" y="7" width="12" height="3" fill="#4fb3ff"/><rect x="7" y="12" width="20" height="2" fill="#6c87a8"/><rect x="7" y="16" width="16" height="2" fill="#6c87a8"/><rect x="24" y="7" width="9" height="5" rx="1" fill="#2fbf71"/>' +
    '<circle cx="9" cy="28" r="2" fill="#2fbf71"/><circle cx="16" cy="28" r="2" fill="' + OR + '"/><circle cx="31" cy="28" r="3.2" fill="#f2c01e"/><circle cx="31" cy="28" r="2.2" fill="' + RED + '"/></g>';
}
function estop(x, y){ return '<circle cx="' + x + '" cy="' + y + '" r="5.5" fill="#f2c01e"/><circle cx="' + x + '" cy="' + y + '" r="3.6" fill="' + RED + '"/>'; }
function plate(x, y){ return '<rect x="' + x + '" y="' + y + '" width="26" height="9" rx="1.5" fill="' + B + '"/><path d="M' + (x + 4) + ' ' + (y + 4.5) + 'h18" stroke="#fff" stroke-width="1.6"/>'; }
function bottle(x, base, h, o){
  o = o || {};
  var w = h * .36, L = x, R = x + w, nL = x + w * .32, nR = x + w * .68, sY = base - h * .6, nY = base - h * .86, tY = base - h;
  var d = 'M' + L + ' ' + (base - 3) + 'Q' + L + ' ' + base + ' ' + (L + 3) + ' ' + base + 'H' + (R - 3) + 'Q' + R + ' ' + base + ' ' + R + ' ' + (base - 3) + 'V' + sY +
    'C' + R + ' ' + (sY - h * .12) + ' ' + nR + ' ' + (nY + h * .06) + ' ' + nR + ' ' + nY + 'V' + tY + 'H' + nL + 'V' + nY + 'C' + nL + ' ' + (nY + h * .06) + ' ' + L + ' ' + (sY - h * .12) + ' ' + L + ' ' + sY + 'Z';
  var s = '<path d="' + d + '" fill="' + (o.glass || '#dcedf8') + '" stroke="' + (o.edge || '#94bcd6') + '" stroke-width=".8"/>';
  if (o.fill !== 0) s += '<rect x="' + (L + 1.2) + '" y="' + (base - h * (o.lvl || .55)) + '" width="' + (w - 2.4) + '" height="' + Math.max(0, h * (o.lvl || .55) - 1.4) + '" rx="2" fill="' + (o.liq || '#7cc0ea') + '" opacity=".85"/>';
  if (o.label) s += '<rect x="' + L + '" y="' + (base - h * .5) + '" width="' + w + '" height="' + (h * .28) + '" fill="' + o.label + '"/><rect x="' + (L + w * .2) + '" y="' + (base - h * .42) + '" width="' + (w * .6) + '" height="' + (h * .05) + '" fill="#fff" opacity=".8"/>';
  if (o.cap) s += '<rect x="' + (nL - 1) + '" y="' + (tY - h * .07) + '" width="' + (nR - nL + 2) + '" height="' + (h * .09) + '" rx="1.5" fill="' + o.cap + '"/>';
  s += '<rect x="' + (L + w * .14) + '" y="' + (sY + 2) + '" width="' + (w * .1) + '" height="' + (base - sY - 8) + '" rx="1" fill="#fff" opacity=".55"/>';
  return s;
}
function jug(x, base, h, c, lab){ // 日化桶
  var w = h * .62;
  return '<path d="M' + x + ' ' + (base - 4) + 'V' + (base - h * .78) + 'Q' + x + ' ' + (base - h * .9) + ' ' + (x + w * .2) + ' ' + (base - h * .9) + 'H' + (x + w * .55) + 'V' + (base - h) + 'H' + (x + w * .8) + 'V' + (base - h * .9) + 'Q' + (x + w) + ' ' + (base - h * .88) + ' ' + (x + w) + ' ' + (base - h * .7) + 'V' + (base - 4) + 'Q' + (x + w) + ' ' + base + ' ' + (x + w - 4) + ' ' + base + 'H' + (x + 4) + 'Q' + x + ' ' + base + ' ' + x + ' ' + (base - 4) + 'Z" fill="' + c + '" stroke="' + sh(c, -25) + '" stroke-width=".8"/>' +
    '<path d="M' + (x + w * .12) + ' ' + (base - h * .8) + 'h' + (w * .3) + 'v' + (h * .18) + 'h' + (-w * .3) + 'z" fill="' + sh(c, 30) + '"/>' +
    (lab ? '<rect x="' + (x + w * .12) + '" y="' + (base - h * .52) + '" width="' + (w * .76) + '" height="' + (h * .34) + '" rx="2" fill="' + lab + '"/><rect x="' + (x + w * .22) + '" y="' + (base - h * .44) + '" width="' + (w * .5) + '" height="' + (h * .06) + '" fill="#fff" opacity=".8"/>' : '');
}
function bag(x, y, w, h, d){
  var dx = d * DX, dy = d * DY, c = '#ece4d2';
  return '<path d="M' + (x + 4) + ' ' + y + 'l' + dx + ' ' + dy + 'h' + (w - 8) + 'q6 0 4 6l' + (-dx + 2) + ' ' + (-dy - 2) + 'z" fill="' + sh(c, 8) + '" stroke="#b9ad93" stroke-width=".7"/>' +
    '<path d="M' + (x + w) + ' ' + (y + 4) + 'l' + dx + ' ' + dy + 'v' + (h - 8) + 'l' + (-dx) + ' ' + (-dy) + 'z" fill="' + sh(c, -12) + '" stroke="#b9ad93" stroke-width=".7"/>' +
    '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="5" fill="' + c + '" stroke="#b9ad93" stroke-width=".7"/><rect x="' + (x + w * .3) + '" y="' + (y + 3) + '" width="' + (w * .4) + '" height="' + (h - 6) + '" fill="' + B + '" opacity=".75"/>';
}
function film(x, y, w, h, d, idp){ // 缠绕膜：半透明 + 斜纹
  var dx = d * DX, dy = d * DY, pid = idp + 'f', s = '';
  s += '<defs><pattern id="' + pid + '" width="22" height="22" patternUnits="userSpaceOnUse" patternTransform="rotate(-14)"><rect width="22" height="22" fill="#dfeefa" fill-opacity=".38"/><path d="M0 4h22M0 15h22" stroke="#fff" stroke-opacity=".75" stroke-width="2"/></pattern></defs>';
  s += '<path d="M' + x + ' ' + y + 'h' + w + 'l' + dx + ' ' + dy + 'v' + h + 'l' + (-dx) + ' ' + (-dy) + 'h' + (-w) + 'z" fill="url(#' + pid + ')" stroke="#cfe3f4" stroke-width="1"/>';
  return s;
}

/* ---------- 设备 ---------- 480×360 画布，地面约 y=305 */
var M = {};
M.sealer = function(v){
  var s = '', long = v === 2;
  var x0 = long ? 30 : 50, x1 = long ? 450 : 410, L = x1 - x0;
  s += legs([x0 + 14 + 50, x1 - 22 + 50], 178, 92);
  s += rollers(x0, 200, L, 100, 18);
  s += legs([x0 + 14, x1 - 22], 210, 92);
  s += cub(x0, 210, L, 6, 2, '#8d96a3');
  // 后立柱
  s += cub(170 + 50, 56 - 32, 14, 146, 10, W) + cub(318 + 50, 56 - 32, 14, 146, 10, W);
  // 进口开口箱 + 中间箱 + 出口箱
  s += carton(x0 + 14, 150, 92, 52, 64, {open: 1});
  s += carton(196, 128, 110, 74, 64, v === 1 ? {} : {});
  s += carton(x1 - 78, 146, 70, 56, 58, {plain: 1});
  if (v === 1) { // 侧皮带
    s += cub(185, 150, 132, 34, 10, B) + '<rect x="190" y="160" width="122" height="14" rx="7" fill="' + BELT + '"/><circle cx="197" cy="167" r="5" fill="#59616c"/><circle cx="305" cy="167" r="5" fill="#59616c"/>';
  } else {
    s += cub(185, 176, 132, 10, 6, ST);
  }
  // 前立柱 + 顶机头
  s += cub(170, 56, 14, 146, 10, W) + cub(318, 56, 14, 146, 10, W);
  s += '<circle cx="177" cy="50" r="7" fill="none" stroke="#7c8694" stroke-width="2.4"/><circle cx="325" cy="50" r="7" fill="none" stroke="#7c8694" stroke-width="2.4"/>';
  s += cub(164, 84, 176, 40, 100, W, {top: '#f7f9fb'});
  s += '<rect x="164" y="84" width="176" height="9" fill="' + B + '"/>' + plate(296, 104);
  s += '<circle cx="200" cy="108" r="13" fill="' + TAPE + '" stroke="#b39765" stroke-width="1"/><circle cx="200" cy="108" r="6" fill="#8a6c3c"/>';
  s += '<path d="M222 120h40" stroke="#c7ced8" stroke-width="2"/>';
  if (long) { // 工字型：四角刀头
    s += cub(150, 160, 22, 30, 10, B) + cub(338, 160, 22, 30, 10, B) + '<circle cx="161" cy="170" r="5" fill="' + TAPE + '"/><circle cx="349" cy="170" r="5" fill="' + TAPE + '"/>';
  }
  s += hmi(348, 92) + estop(335, 150);
  return {b: s, focus: [150, 60, 210, 158]};
};
M.wrapper = function(v, id){
  var s = '', inline = v === 1;
  if (inline) s += rollers(10, 268, 120, 120, 16) + rollers(330, 268, 140, 120, 16);
  // 转盘
  s += '<path d="M78 286a132 34 0 0 0 264 0v-14a132 34 0 0 0 -264 0z" fill="#8d96a3"/>';
  s += '<ellipse cx="210" cy="272" rx="132" ry="34" fill="#c7ced7" stroke="#8a939f"/><ellipse cx="210" cy="272" rx="118" ry="28" fill="none" stroke="' + B + '" stroke-width="3"/>';
  // 托盘 + 货
  s += pallet(128, 262, 150, 80);
  var bx = 132, by = 262, i, j;
  for (j = 0; j < 3; j++) for (i = 0; i < 2; i++) s += carton(bx + i * 72, by - 52 * (j + 1), 72, 52, 74, {plain: 1, noTape: j < 2});
  s += film(bx, by - 52 * 2.6, 144, 52 * 2.6, 74, id);
  // 立柱 + 膜架
  s += cub(372, 30, 26, 262, 26, W) + '<rect x="372" y="30" width="26" height="12" fill="' + B + '"/>';
  if (inline) s += cub(150, 22, 250, 14, 20, W) + cub(185, 36, 70, 10, 74, ST);
  s += cub(318, 136, 52, 58, 30, B);
  s += '<rect x="326" y="96" width="22" height="134" rx="5" fill="#e9f3fb" stroke="#b8d3e8"/><ellipse cx="337" cy="96" rx="11" ry="4" fill="#f6fbff" stroke="#b8d3e8"/><rect x="333" y="96" width="8" height="134" fill="#fff" opacity=".7"/>';
  s += '<path d="M326 120L288 128v70l38 6z" fill="#e3f0fa" opacity=".55"/>';
  s += cub(392, 214, 54, 76, 30, W) + hmi(398, 222, .95) + estop(436, 270);
  return {b: s, focus: [270, 70, 200, 158]};
};
M.armwrap = function(v, id){
  var s = '';
  s += cub(40, 26, 24, 268, 24, W) + '<rect x="40" y="26" width="24" height="12" fill="' + B + '"/>';
  s += pallet(140, 270, 150, 80);
  var i, j;
  for (j = 0; j < 3; j++) for (i = 0; i < 2; i++) s += carton(144 + i * 72, 270 - 54 * (j + 1), 72, 54, 74, {plain: 1, noTape: j < 2});
  s += film(144, 270 - 54 * 2.5, 144, 54 * 2.5, 74, id);
  s += '<ellipse cx="236" cy="190" rx="150" ry="40" fill="none" stroke="' + OR + '" stroke-width="2" stroke-dasharray="7 7" opacity=".8"/>';
  s += cub(40, 26, 260, 22, 24, B);
  s += '<rect x="226" y="58" width="20" height="14" fill="#59616c"/>' + cub(226, 60, 160, 14, 10, '#59616c');
  s += cub(372, 60, 18, 176, 14, W);
  s += cub(332, 140, 40, 46, 24, B) + '<rect x="340" y="104" width="20" height="120" rx="5" fill="#e9f3fb" stroke="#b8d3e8"/><ellipse cx="350" cy="104" rx="10" ry="4" fill="#f6fbff" stroke="#b8d3e8"/>';
  s += cub(70, 220, 46, 72, 20, W) + hmi(74, 228, .95);
  return {b: s, focus: [200, 30, 210, 158]};
};
M.strapper = function(v){
  var s = '';
  if (v === 1) { // 低台半自动
    s += cub(90, 214, 300, 74, 110, W);
    s += '<rect x="90" y="214" width="300" height="10" fill="' + B + '"/><rect x="100" y="232" width="130" height="46" rx="3" fill="none" stroke="#c9d0d9"/><rect x="246" y="232" width="134" height="46" rx="3" fill="none" stroke="#c9d0d9"/>';
    s += '<circle cx="108" cy="294" r="7" fill="#3c434d"/><circle cx="372" cy="294" r="7" fill="#3c434d"/>';
    s += '<path d="M185 214l' + (110 * DX) + ' ' + (110 * DY) + 'h30l' + (-110 * DX) + ' ' + (-110 * DY) + 'z" fill="#d8dee5"/>';
    s += carton(160, 128, 150, 86, 80, {straps: 2, plain: 1, noTape: 1});
    s += '<circle cx="168" cy="254" r="15" fill="#f4f6f8" stroke="#b0b8c3" stroke-width="2"/><circle cx="168" cy="254" r="6" fill="#8d96a3"/>';
    s += hmi(320, 240, .8);
    return {b: s, focus: [140, 90, 220, 165]};
  }
  var x0 = v === 2 ? 20 : 70, x1 = v === 2 ? 460 : 410;
  if (v === 2) s += rollers(20, 200, 110, 110, 16) + rollers(350, 200, 110, 110, 16) + legs([30, 445], 210, 90);
  s += cub(130, 200, 220, 92, 110, W);
  s += '<rect x="130" y="200" width="220" height="10" fill="' + B + '"/><rect x="142" y="222" width="94" height="62" rx="3" fill="none" stroke="#c9d0d9"/><rect x="244" y="222" width="94" height="62" rx="3" fill="none" stroke="#c9d0d9"/>' + plate(150, 236);
  var ax = 222, top = v === 2 ? 40 : 62;
  s += cub(ax + 55, top - 35, 22, 200 - top + 35, 14, W); // 后柱
  s += carton(v === 2 ? 168 : 176, 112, 140, 88, 80, {straps: 1, cross: v === 2, plain: 1});
  if (v === 2) s += cub(232, 80, 70, 8, 60, '#8d96a3') + '<rect x="262" y="30" width="8" height="50" fill="#aab3be"/><rect x="258" y="20" width="16" height="22" rx="2" fill="' + B + '"/>';
  s += cub(ax, top, 22, 200 - top, 14, W);
  s += '<path d="M' + ax + ' ' + top + 'l' + (110 * DX) + ' ' + (110 * DY) + 'h22l' + (-110 * DX) + ' ' + (-110 * DY) + 'z" fill="' + B + '" stroke="' + BD + '" stroke-width=".7"/>';
  s += '<rect x="' + ax + '" y="' + top + '" width="22" height="16" fill="' + B + '" stroke="' + BD + '" stroke-width=".7"/>';
  s += '<circle cx="380" cy="168" r="17" fill="#f4f6f8" stroke="#b0b8c3" stroke-width="2.5"/><circle cx="380" cy="168" r="7" fill="#8d96a3"/>';
  s += hmi(360, 214, .85) + estop(140, 214);
  return {b: s, focus: [150, 40, 220, 165]};
};
M.filler = function(v){
  var s = '', i;
  s += cub(60, 196, 360, 96, 90, W) + '<rect x="60" y="196" width="360" height="10" fill="' + B + '"/>';
  for (i = 0; i < 3; i++) s += '<rect x="' + (72 + i * 116) + '" y="216" width="104" height="66" rx="3" fill="none" stroke="#c9d0d9"/>';
  // 后框
  s += cub(105, 50, 8, 150, 6, '#c3cad4') + cub(400, 50, 8, 150, 6, '#c3cad4');
  s += belt(20, 188, 440, 30);
  s += '<rect x="150" y="70" width="240" height="26" rx="13" fill="#d9dee5" stroke="#9aa4b0"/><rect x="160" y="74" width="220" height="5" rx="2.5" fill="#fff" opacity=".7"/>';
  for (i = 0; i < 8; i++) { var nx = 166 + i * 28; s += '<rect x="' + nx + '" y="96" width="6" height="44" fill="#b4bcc7"/><rect x="' + (nx - 2) + '" y="140" width="10" height="16" rx="2" fill="#8d96a3"/>'; }
  for (i = 0; i < 14; i++) { var bx2 = 28 + i * 30; s += bottle(bx2 + (i > 3 && i < 12 ? 0 : 0), 188, 40, {lvl: i < 4 ? .02 : (i < 12 ? .45 : .8), liq: '#e9b44c', cap: i > 11 ? '#c0392b' : null}); }
  // 前框 + 玻璃罩
  s += '<path d="M60 40h360l' + (90 * DX) + ' ' + (90 * DY) + 'v4H60z" fill="#d5dbe3"/>';
  s += cub(55, 32, 370, 12, 90, W) + '<rect x="55" y="32" width="370" height="5" fill="' + B + '"/>';
  s += '<rect x="64" y="44" width="352" height="148" fill="#cfe6f6" opacity=".22"/><path d="M90 52l40 110M300 52l30 90" stroke="#fff" stroke-width="6" opacity=".35"/>';
  s += cub(56, 44, 8, 152, 6, '#c3cad4') + cub(232, 44, 6, 152, 6, '#c3cad4') + cub(416, 44, 8, 152, 6, '#c3cad4');
  s += hmi(428, 70, .95) + estop(410, 214);
  return {b: s, focus: [140, 50, 220, 165]};
};
M.labeler = function(v){
  var s = '', i;
  s += cub(70, 210, 340, 82, 70, W) + '<rect x="70" y="210" width="340" height="9" fill="' + B + '"/>';
  s += '<rect x="84" y="228" width="150" height="54" rx="3" fill="none" stroke="#c9d0d9"/><rect x="246" y="228" width="150" height="54" rx="3" fill="none" stroke="#c9d0d9"/>';
  s += cub(200, 70, 120, 14, 40, '#8d96a3') + '<rect x="210" y="84" width="100" height="10" rx="5" fill="' + BELT + '"/>';
  s += cub(256, 30, 10, 54, 8, '#aab3be');
  s += belt(20, 202, 440, 26);
  for (i = 0; i < 13; i++) { var x = 30 + i * 32; s += bottle(x, 202, 92 * .62, {fill: 0, glass: '#fff6e6', edge: '#d5b88a', cap: '#2f8f5b', label: x > 250 ? '#2f8f5b' : null}); }
  // 贴标头
  s += cub(214, 236, 26, 58, 12, '#8d96a3');
  s += cub(170, 150, 90, 86, 20, W) + '<rect x="170" y="150" width="90" height="8" fill="' + B + '"/>';
  s += '<circle cx="196" cy="128" r="26" fill="#fbfbf8" stroke="#c9ced6" stroke-width="1.5"/><circle cx="196" cy="128" r="9" fill="' + TAPE + '"/><circle cx="196" cy="128" r="3" fill="#8a6c3c"/>';
  s += '<circle cx="238" cy="186" r="12" fill="#e9ece0" stroke="#c9ced6"/><circle cx="238" cy="186" r="4" fill="#8d96a3"/>';
  s += '<path d="M196 154L250 222l14 -4" fill="none" stroke="#2f8f5b" stroke-width="2.5"/>';
  s += '<path d="M350 120v74" stroke="#9aa4b0" stroke-width="5"/>' + hmi(334, 92, .95) + estop(398, 228);
  return {b: s, focus: [150, 70, 210, 158]};
};
M.rotary = function(v){
  var s = '', i;
  s += cub(90, 200, 300, 92, 130, W) + '<rect x="90" y="200" width="300" height="10" fill="' + B + '"/><rect x="104" y="224" width="130" height="58" rx="3" fill="none" stroke="#c9d0d9"/><rect x="246" y="224" width="130" height="58" rx="3" fill="none" stroke="#c9d0d9"/>';
  s += belt(10, 186, 110, 30) + belt(380, 186, 90, 30);
  s += '<ellipse cx="262" cy="180" rx="104" ry="30" fill="#c7ced7" stroke="#8a939f"/>';
  var pts = [];
  for (i = 0; i < 16; i++) { var a = Math.PI * 2 * i / 16; pts.push([262 + Math.cos(a) * 88 - 7, 178 + Math.sin(a) * 24]); }
  pts.sort(function(a, b){ return a[1] - b[1]; }).forEach(function(p){ s += jug(p[0], p[1], 32, '#f4f8fb', '#7b5bd6'); });
  s += '<rect x="246" y="60" width="32" height="118" fill="#c3cad4"/><rect x="230" y="40" width="64" height="30" rx="12" fill="#dfe4ea" stroke="#9aa4b0"/>';
  for (i = 0; i < 6; i++) s += '<path d="M262 70L' + (186 + i * 30) + ' 150" stroke="#b4bcc7" stroke-width="2.5"/>';
  for (i = 0; i < 3; i++) s += jug(30 + i * 28, 186, 32, '#f4f8fb', i < 3 ? null : '#7b5bd6');
  s += jug(392, 186, 32, '#f4f8fb', '#7b5bd6') + jug(422, 186, 32, '#f4f8fb', '#7b5bd6');
  s += '<path d="M80 30h370l' + (130 * DX) + ' ' + (130 * DY) + '" fill="none"/>';
  s += cub(80, 26, 360, 12, 130, W) + '<rect x="80" y="26" width="360" height="5" fill="' + B + '"/>';
  s += '<rect x="86" y="38" width="348" height="160" fill="#cfe6f6" opacity=".2"/><path d="M120 46l40 120M340 46l30 100" stroke="#fff" stroke-width="7" opacity=".3"/>';
  s += cub(82, 38, 8, 162, 6, '#c3cad4') + cub(432, 38, 8, 162, 6, '#c3cad4');
  s += hmi(30, 120, .95) + estop(400, 222);
  return {b: s, focus: [150, 30, 220, 165]};
};
M.robot = function(v){
  var s = '', i;
  // 围栏
  for (i = 0; i < 7; i++) s += '<rect x="' + (40 + i * 66) + '" y="70" width="5" height="160" fill="#f0c419" opacity=".9"/>';
  s += '<rect x="40" y="70" width="400" height="150" fill="url(#mesh)" opacity=".5"/><path d="M40 72h400M40 160h400" stroke="#f0c419" stroke-width="3"/>';
  s += '<defs><pattern id="mesh" width="10" height="10" patternUnits="userSpaceOnUse"><path d="M0 0l10 10M10 0L0 10" stroke="#9aa4b0" stroke-width=".6"/></pattern></defs>';
  // 输送线 + 箱
  s += rollers(10, 214, 150, 80, 15) + legs([20, 140], 224, 70);
  s += carton(20, 170, 56, 44, 50) + carton(86, 170, 56, 44, 50);
  // 托盘 + 垛
  s += pallet(300, 280, 150, 90);
  for (i = 0; i < 3; i++) s += carton(304 + i * 48, 238, 48, 42, 84, {plain: 1});
  s += carton(304, 196, 48, 42, 84, {plain: 1}) + carton(352, 196, 48, 42, 84, {plain: 1});
  // 机器人底座
  s += cub(178, 250, 76, 44, 50, '#59616c');
  s += '<path d="M180 252a40 12 0 0 0 80 0v-24a40 12 0 0 0 -80 0z" fill="' + BD + '"/><ellipse cx="220" cy="228" rx="40" ry="12" fill="' + B + '"/>';
  s += '<path d="M200 230V196h40v34z" fill="' + B + '"/>';
  // 大臂、小臂（平行四边形连杆）
  s += '<path d="M222 200L176 92" stroke="' + BD + '" stroke-width="30" stroke-linecap="round"/><path d="M222 200L176 92" stroke="' + B + '" stroke-width="24" stroke-linecap="round"/><path d="M214 190L172 96" stroke="#5a8fd0" stroke-width="5" stroke-linecap="round"/>';
  s += '<path d="M244 196L198 88" stroke="#7d8794" stroke-width="5"/>';
  s += '<path d="M150 98L378 74" stroke="' + BD + '" stroke-width="24" stroke-linecap="round"/><path d="M150 98L378 74" stroke="' + B + '" stroke-width="18" stroke-linecap="round"/><path d="M160 92L372 70" stroke="#5a8fd0" stroke-width="4" stroke-linecap="round"/>';
  s += '<circle cx="222" cy="202" r="17" fill="#e7ebf0" stroke="#8a939f" stroke-width="2"/><circle cx="222" cy="202" r="6" fill="#8a939f"/>';
  s += '<circle cx="176" cy="94" r="15" fill="#e7ebf0" stroke="#8a939f" stroke-width="2"/><circle cx="176" cy="94" r="5" fill="#8a939f"/>';
  s += '<rect x="370" y="74" width="16" height="36" fill="#7d8794"/><circle cx="378" cy="74" r="10" fill="#e7ebf0" stroke="#8a939f" stroke-width="2"/>';
  s += cub(348, 110, 66, 12, 50, OR) + cub(352, 122, 6, 40, 40, '#59616c') + cub(404, 122, 6, 40, 40, '#59616c');
  s += carton(358, 124, 46, 40, 42, {plain: 1});
  s += hmi(12, 120, .95);
  return {b: s, focus: [130, 40, 290, 216]};
};
M.highpal = function(v){
  var s = '', i, j;
  s += cub(120, 40, 12, 250, 10, B) + cub(400, 40, 12, 250, 10, B);
  s += pallet(170, 282, 190, 110);
  for (j = 0; j < 4; j++) for (i = 0; i < 3; i++) s += bag(176 + i * 60, 252 - j * 32, 60, 30, 100);
  s += cub(124, 96, 290, 14, 120, '#c3cad4') + '<path d="M124 96h290" stroke="' + OR + '" stroke-width="3"/>';
  for (i = 0; i < 4; i++) s += bag(140 + i * 66, 66, 62, 30, 90);
  s += cub(110, 30, 312, 16, 120, B) + '<rect x="110" y="30" width="312" height="6" fill="' + OR + '"/>';
  s += cub(60, 40, 12, 250, 10, B);
  s += '<path d="M0 270L120 118l20 6L20 280z" fill="#59616c"/><path d="M4 266L122 116" stroke="' + BELT + '" stroke-width="12"/>';
  s += bag(30, 208, 52, 26, 40) + bag(80, 146, 52, 26, 40);
  s += cub(416, 40, 12, 250, 10, B);
  s += cub(430, 180, 40, 100, 24, W) + hmi(432, 196, .9);
  return {b: s, focus: [100, 20, 280, 210]};
};
M.packer = function(v){
  var s = '', i, j;
  s += cub(70, 210, 340, 82, 90, W) + '<rect x="70" y="210" width="340" height="9" fill="' + B + '"/>';
  s += '<rect x="84" y="228" width="150" height="54" rx="3" fill="none" stroke="#c9d0d9"/><rect x="246" y="228" width="150" height="54" rx="3" fill="none" stroke="#c9d0d9"/>';
  s += cub(105, 56, 8, 156, 6, '#c3cad4') + cub(400, 56, 8, 156, 6, '#c3cad4');
  s += belt(10, 202, 150, 60);
  for (j = 0; j < 2; j++) for (i = 0; i < 5; i++) s += bottle(16 + i * 24 + j * 15, 202 - j * 10 + 0, 44, {liq: '#e98b4c', cap: '#1c5cab', label: '#f2f2f2', lvl: .8});
  s += rollers(200, 202, 240, 70, 15);
  s += carton(240, 140, 120, 62, 66, {open: 1});
  s += carton(380, 152, 70, 50, 56, {plain: 1});
  s += cub(150, 46, 300, 12, 20, '#8d96a3') + '<rect x="290" y="58" width="8" height="40" fill="#aab3be"/>';
  s += cub(240, 96, 120, 12, 50, BD);
  for (i = 0; i < 4; i++) s += bottle(250 + i * 26, 150, 44, {liq: '#e98b4c', cap: '#1c5cab', label: '#f2f2f2', lvl: .8});
  s += '<path d="M60 40h360l' + (90 * DX) + ' ' + (90 * DY) + '" fill="none"/>';
  s += cub(55, 34, 370, 12, 90, W) + '<rect x="55" y="34" width="370" height="5" fill="' + B + '"/>';
  s += '<rect x="64" y="46" width="352" height="160" fill="#cfe6f6" opacity=".18"/><path d="M180 54l40 110" stroke="#fff" stroke-width="6" opacity=".3"/>';
  s += cub(56, 46, 8, 164, 6, '#c3cad4') + cub(416, 46, 8, 164, 6, '#c3cad4');
  s += hmi(428, 80, .95) + estop(400, 228);
  return {b: s, focus: [200, 40, 230, 172]};
};

/* ---------- 背景 ---------- */
function studio(w, h, id){
  return '<defs><linearGradient id="' + id + 'bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f7f9fc"/><stop offset=".72" stop-color="#eaeff5"/><stop offset="1" stop-color="#dfe5ed"/></linearGradient>' +
    '<radialGradient id="' + id + 'sh"><stop offset="0" stop-color="#1d2a3a" stop-opacity=".22"/><stop offset="1" stop-color="#1d2a3a" stop-opacity="0"/></radialGradient></defs>' +
    '<rect width="' + w + '" height="' + h + '" fill="url(#' + id + 'bg)"/><ellipse cx="' + (w / 2) + '" cy="' + (h * .86) + '" rx="' + (w * .46) + '" ry="' + (h * .07) + '" fill="url(#' + id + 'sh)"/>';
}
function hall(w, h, id, tone){ // 车间：墙、高窗、钢梁、地坪黄线
  var wall = tone || '#dfe6ee', s = '', i;
  s += '<defs><linearGradient id="' + id + 'w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + sh(wall, -10) + '"/><stop offset="1" stop-color="' + wall + '"/></linearGradient>' +
    '<linearGradient id="' + id + 'fl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b9c3cf"/><stop offset="1" stop-color="#d3dae3"/></linearGradient></defs>';
  s += '<rect width="' + w + '" height="' + h + '" fill="url(#' + id + 'w)"/>';
  for (i = 0; i < w; i += 120) s += '<rect x="' + (i + 14) + '" y="' + (h * .08) + '" width="92" height="' + (h * .2) + '" fill="#f4f9ff" opacity=".85"/><path d="M' + (i + 60) + ' ' + (h * .08) + 'v' + (h * .2) + '" stroke="' + sh(wall, -18) + '" stroke-width="2"/>';
  s += '<path d="M0 ' + (h * .04) + 'H' + w + '" stroke="' + sh(wall, -30) + '" stroke-width="6"/>';
  for (i = 0; i < w; i += 60) s += '<path d="M' + i + ' ' + (h * .04) + 'l30 ' + (h * .05) + 'l30 ' + (-h * .05) + '" fill="none" stroke="' + sh(wall, -26) + '" stroke-width="1.5"/>';
  s += '<rect y="' + (h * .58) + '" width="' + w + '" height="' + (h * .42) + '" fill="url(#' + id + 'fl)"/><path d="M0 ' + (h * .58) + 'H' + w + '" stroke="' + sh(wall, -25) + '" stroke-width="1.5"/>';
  s += '<path d="M0 ' + (h * .93) + 'H' + w + '" stroke="#f0c419" stroke-width="4"/>';
  return s;
}

/* 产品图：view 0 正面棚拍；1 车间里镜像；2 局部特写；3 控制屏 */
function product(p, view){
  var id = nid('p'), m = M[p.art](p.v, id), vb = '0 0 480 360', s = '';
  if (view === 3) return panel(p, id);
  if (view === 2) { var f = m.focus; vb = f.join(' '); s = studio(480, 360, id); }
  else if (view === 1) s = hall(480, 360, id) + '<g transform="translate(480 0) scale(-1 1)">';
  else s = studio(480, 360, id);
  s += m.b + (view === 1 ? '</g>' : '');
  return '<svg viewBox="' + vb + '" preserveAspectRatio="xMidYMid meet" role="img" aria-label="' + p.name + '">' + s + '</svg>';
}
function panel(p, id){
  var s = studio(480, 360, id), i;
  s += '<rect x="70" y="40" width="340" height="250" rx="14" fill="#dfe4ea" stroke="#aab3be" stroke-width="2"/><rect x="88" y="58" width="304" height="186" rx="6" fill="#132a48"/>';
  s += '<rect x="88" y="58" width="304" height="26" fill="#1c3d66"/><text x="100" y="76" fill="#fff" font-size="12" font-weight="600">' + p.model + '  运行监控</text><text x="380" y="76" fill="#7fd3a6" font-size="11" text-anchor="end">● 运行中</text>';
  var labs = [['今日产量', '12,486'], ['当前速度', '22 /分'], ['运行时长', '7.6 h']];
  labs.forEach(function(l, k){ var x = 100 + k * 98; s += '<rect x="' + x + '" y="96" width="88" height="54" rx="4" fill="#1a3658"/><text x="' + (x + 8) + '" y="114" fill="#8fa7c4" font-size="10">' + l[0] + '</text><text x="' + (x + 8) + '" y="138" fill="#fff" font-size="17" font-weight="600">' + l[1] + '</text>'; });
  s += '<polyline points="104,226 132,208 160,214 188,196 216,200 244,184 272,190 300,174 328,180 376,166" fill="none" stroke="#4fb3ff" stroke-width="2.5"/>';
  for (i = 0; i < 4; i++) s += '<path d="M100 ' + (166 + i * 20) + 'H380" stroke="#24456e" stroke-width="1"/>';
  s += '<circle cx="110" cy="268" r="9" fill="#2fbf71"/><circle cx="140" cy="268" r="9" fill="' + OR + '"/><circle cx="370" cy="268" r="12" fill="#f2c01e"/><circle cx="370" cy="268" r="8.5" fill="' + RED + '"/>';
  return '<svg viewBox="0 0 480 360" role="img" aria-label="' + p.name + ' 控制屏">' + s + '</svg>';
}

/* 场景图（案例、行业、新闻）：车间背景 + 一两台设备 */
var SCN = {
  sealer: [['sealer', 0, 40, 60, .9], ['sealer', 2, 330, 130, .55]], wrapper: [['wrapper', 1, 60, 40, .9]], filler: [['filler', 0, 40, 50, .92]],
  labeler: [['labeler', 0, 40, 50, .92]], strapper: [['strapper', 0, 50, 46, .9]], palletizer: [['highpal', 0, 40, 30, .95]],
  packer: [['packer', 0, 40, 50, .92]], robot: [['robot', 0, 40, 40, .92]], line: [['packer', 0, -20, 90, .62], ['sealer', 0, 180, 98, .56], ['robot', 0, 330, 70, .66]]
};
function scene(kind, tone){
  var id = nid('s'), s = hall(480, 300, id, tone);
  (SCN[kind] || SCN.sealer).forEach(function(c){ s += '<g transform="translate(' + c[2] + ' ' + c[3] + ') scale(' + c[4] + ')">' + M[c[0]](c[1], id + c[0]).b + '</g>'; });
  return '<svg viewBox="0 0 480 300" preserveAspectRatio="xMidYMid slice" role="img" aria-hidden="true">' + s + '</svg>';
}

/* 新闻配图 */
function newsPic(kind){
  if (M[kind] || SCN[kind]) return scene(kind === 'robot' ? 'robot' : kind);
  var id = nid('n'), s = '';
  if (kind === 'booth') {
    s += '<rect width="480" height="300" fill="#1b2433"/>';
    for (var i = 0; i < 8; i++) s += '<circle cx="' + (30 + i * 60) + '" cy="16" r="4" fill="#fff6d8"/><path d="M' + (30 + i * 60) + ' 18l-26 120h52z" fill="#fff6d8" opacity=".05"/>';
    s += '<rect x="30" y="40" width="420" height="160" fill="#eef2f7"/><rect x="30" y="40" width="420" height="44" fill="' + B + '"/><text x="56" y="70" fill="#fff" font-size="20" font-weight="700" letter-spacing="2">澄锐包装机械</text><text x="430" y="68" fill="#cfe0f5" font-size="11" text-anchor="end">后段包装整线解决方案</text>';
    s += '<rect y="200" width="480" height="100" fill="#8a96a8"/><rect y="200" width="480" height="100" fill="' + B + '" opacity=".25"/>';
    s += '<g transform="translate(40 92) scale(.5)">' + M.robot(0, id).b + '</g><g transform="translate(250 112) scale(.45)">' + M.wrapper(0, id + 'w').b + '</g>';
    [70, 200, 330, 410].forEach(function(x, k){ s += '<circle cx="' + x + '" cy="' + (228 + k % 2 * 6) + '" r="9" fill="#2b3442"/><path d="M' + (x - 11) + ' ' + (292) + 'v-42q0-12 11-12t11 12v42z" fill="' + ['#2b3442', '#465267', '#36404f', '#56637a'][k] + '"/>'; });
  } else if (kind === 'delivery') {
    s += hall(480, 300, id, '#e5ebf2').replace(/#b9c3cf/, '#aab4c1');
    s += '<rect x="40" y="116" width="300" height="130" rx="4" fill="#f4f6f9" stroke="#a7b1be"/><rect x="40" y="116" width="300" height="18" fill="' + B + '"/><text x="56" y="129" fill="#fff" font-size="11" font-weight="600">澄锐包装机械</text>';
    s += cub(60, 150, 90, 80, 30, WOOD) + cub(160, 160, 80, 70, 30, WOOD) + cub(250, 170, 74, 60, 30, WOOD);
    [60, 160, 250].forEach(function(x){ s += '<path d="M' + (x + 6) + ' 190h60" stroke="' + sh(WOOD, -25) + '" stroke-width="2"/>'; });
    s += '<path d="M340 150h70l34 40v56h-104z" fill="' + B + '"/><path d="M352 160h52l24 30h-76z" fill="#cfe6f6"/>';
    s += '<circle cx="100" cy="254" r="18" fill="#2b323c"/><circle cx="100" cy="254" r="7" fill="#aab3be"/><circle cx="290" cy="254" r="18" fill="#2b323c"/><circle cx="290" cy="254" r="7" fill="#aab3be"/><circle cx="400" cy="254" r="18" fill="#2b323c"/><circle cx="400" cy="254" r="7" fill="#aab3be"/>';
  } else if (kind === 'factory') {
    return factory(480, 300);
  } else if (kind === 'honor') {
    s += '<rect width="480" height="300" fill="#eef2f7"/><rect y="220" width="480" height="80" fill="#d7dee8"/>';
    s += '<g transform="translate(60 40) scale(.5)">' + certInner('专精特新中小企业', 'a') + '</g><g transform="translate(200 30) scale(.56)">' + certInner('高新技术企业', 'b') + '</g><g transform="translate(350 50) scale(.46)">' + certInner('守合同重信用企业', 'a') + '</g>';
  } else if (kind === 'service') {
    s += hall(480, 300, id, '#e3e9f0');
    s += '<path d="M90 140h220l60 50v56H90z" fill="#f4f6f9" stroke="#a7b1be"/><path d="M314 150h40l40 36h-80z" fill="#cfe6f6"/><rect x="90" y="176" width="280" height="22" fill="' + B + '"/><text x="110" y="192" fill="#fff" font-size="13" font-weight="600">澄锐售后服务</text>';
    s += '<circle cx="150" cy="250" r="20" fill="#2b323c"/><circle cx="150" cy="250" r="8" fill="#aab3be"/><circle cx="330" cy="250" r="20" fill="#2b323c"/><circle cx="330" cy="250" r="8" fill="#aab3be"/>';
    s += '<circle cx="420" cy="170" r="12" fill="#3b4656"/><path d="M406 270v-70q0-16 14-16t14 16v70z" fill="' + B + '"/><rect x="408" y="160" width="24" height="6" rx="3" fill="' + OR + '"/>';
  }
  return '<svg viewBox="0 0 480 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true">' + s + '</svg>';
}

/* 厂区外景 */
function factory(w, h){
  w = w || 960; h = h || 540;
  var id = nid('f'), s = '', i, k = w / 960;
  s += '<defs><linearGradient id="' + id + 'sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8fc0ea"/><stop offset="1" stop-color="#e4f0fa"/></linearGradient></defs>';
  s += '<g transform="scale(' + k + ' ' + (h / 540) + ')">';
  s += '<rect width="960" height="540" fill="url(#' + id + 'sky)"/><ellipse cx="180" cy="90" rx="70" ry="18" fill="#fff" opacity=".7"/><ellipse cx="760" cy="70" rx="90" ry="20" fill="#fff" opacity=".6"/>';
  s += '<path d="M0 360h960v180H0z" fill="#c9d2dc"/><path d="M0 420h960v120H0z" fill="#aeb8c4"/><path d="M0 470h960" stroke="#fff" stroke-width="4" stroke-dasharray="40 30"/>';
  s += cub(380, 170, 520, 200, 120, '#e8edf2') + '<rect x="380" y="170" width="520" height="34" fill="' + B + '"/>';
  for (i = 0; i < 9; i++) s += '<rect x="' + (396 + i * 56) + '" y="222" width="40" height="70" fill="#bcd5ea" stroke="#9fb6cc"/>';
  s += '<rect x="420" y="300" width="90" height="70" fill="#8d96a3"/><rect x="540" y="300" width="90" height="70" fill="#8d96a3"/>';
  for (i = 0; i < 6; i++) s += '<path d="M420 ' + (308 + i * 10) + 'h90M540 ' + (308 + i * 10) + 'h90" stroke="#a6aeb9"/>';
  s += cub(120, 200, 250, 170, 80, '#f3f5f8') + '<rect x="120" y="200" width="250" height="26" fill="' + BD + '"/>';
  for (i = 0; i < 4; i++) for (var j = 0; j < 3; j++) s += '<rect x="' + (140 + i * 58) + '" y="' + (240 + j * 40) + '" width="40" height="26" fill="#a9cbe8" stroke="#8eb0cf"/>';
  s += '<text x="560" y="194" fill="#fff" font-size="20" font-weight="700" letter-spacing="3">澄锐包装机械</text><text x="140" y="219" fill="#fff" font-size="14" font-weight="600" letter-spacing="2">研发中心</text>';
  s += '<rect x="200" y="330" width="60" height="40" fill="#5a6b80"/>';
  for (i = 0; i < 9; i++) { var tx = 30 + i * 112; s += '<rect x="' + (tx + 14) + '" y="370" width="6" height="40" fill="#7a5a3c"/><circle cx="' + (tx + 17) + '" cy="356" r="24" fill="' + (i % 2 ? '#5f9e6e' : '#4f8c60') + '"/>'; }
  s += '</g>';
  return '<svg viewBox="0 0 ' + w + ' ' + h + '" preserveAspectRatio="xMidYMid slice" role="img" aria-label="澄锐厂区外景（示意）">' + s + '</svg>';
}
/* 车间 */
var WS = {
  assembly: [['sealer', 0, -10, 70, .62], ['sealer', 1, 150, 78, .6], ['strapper', 0, 310, 68, .6]],
  sheet: [['highpal', 0, 0, 40, .7], ['wrapper', 0, 270, 70, .6]],
  debug: [['packer', 0, -30, 80, .6], ['robot', 0, 160, 60, .62], ['wrapper', 1, 320, 80, .56]],
  store: [['strapper', 1, 0, 80, .58], ['labeler', 0, 160, 86, .56], ['filler', 0, 310, 84, .52]]
};
function workshop(kind){
  var id = nid('w'), s = hall(480, 300, id, kind === 'debug' ? '#e2e8ef' : '#dbe3ec');
  WS[kind].forEach(function(c){ s += '<g transform="translate(' + c[2] + ' ' + c[3] + ') scale(' + c[4] + ')">' + M[c[0]](c[1], id + c[0]).b + '</g>'; });
  return '<svg viewBox="0 0 480 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true">' + s + '</svg>';
}

/* 证书（无真实编号） */
function certInner(title, style){
  var c = style === 'b' ? '#a3242a' : '#b08a3c', s = '';
  s += '<rect x="0" y="0" width="300" height="400" fill="#fffdf6" stroke="' + c + '" stroke-width="10"/><rect x="16" y="16" width="268" height="368" fill="none" stroke="' + c + '" stroke-width="1.5"/>';
  s += '<circle cx="150" cy="78" r="26" fill="none" stroke="' + c + '" stroke-width="3"/><path d="M150 60l6 12 13 2-9 9 2 13-12-6-12 6 2-13-9-9 13-2z" fill="' + c + '"/>';
  s += '<text x="150" y="146" fill="#3a2a1a" font-size="' + (title.length > 7 ? 21 : 24) + '" font-weight="700" text-anchor="middle">' + title + '</text>';
  s += '<text x="150" y="182" fill="#6d5d4a" font-size="13" text-anchor="middle">苏州澄锐包装机械有限公司</text>';
  for (var i = 0; i < 5; i++) s += '<rect x="' + (52 + (i % 2) * 10) + '" y="' + (206 + i * 22) + '" width="' + (196 - (i % 2) * 20 - (i === 4 ? 60 : 0)) + '" height="5" rx="2.5" fill="#e3dccd"/>';
  s += '<text x="150" y="340" fill="#9c8f7c" font-size="11" text-anchor="middle">证书编号：演示</text>';
  s += '<circle cx="222" cy="318" r="30" fill="none" stroke="#c9302c" stroke-width="2.5" opacity=".75"/><circle cx="222" cy="318" r="23" fill="none" stroke="#c9302c" stroke-width="1" opacity=".75"/><path d="M222 304l4 9 9 1-7 6 2 9-8-5-8 5 2-9-7-6 9-1z" fill="#c9302c" opacity=".75"/>';
  return s;
}
function cert(title, style){ return '<svg viewBox="-6 -6 312 412" role="img" aria-label="' + title + '证书（示意）">' + certInner(title, style) + '</svg>'; }

/* 首页大图 3 张（1600×640，字在左，设备在右） */
function banner(k){
  var id = nid('b'), s = '', i;
  var tones = [['#0b2a52', '#174d8c'], ['#10233d', '#1f4a74'], ['#0c3157', '#1a5a8e']][k];
  s += '<defs><linearGradient id="' + id + 'g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="' + tones[0] + '"/><stop offset="1" stop-color="' + tones[1] + '"/></linearGradient>' +
    '<radialGradient id="' + id + 'l" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#9fd0ff" stop-opacity=".35"/><stop offset="1" stop-color="#9fd0ff" stop-opacity="0"/></radialGradient>' +
    '<pattern id="' + id + 'p" width="40" height="40" patternUnits="userSpaceOnUse"><path d="M40 0H0V40" fill="none" stroke="#fff" stroke-opacity=".05"/></pattern></defs>';
  s += '<rect width="1600" height="640" fill="url(#' + id + 'g)"/><rect width="1600" height="640" fill="url(#' + id + 'p)"/>';
  s += '<ellipse cx="1150" cy="330" rx="520" ry="300" fill="url(#' + id + 'l)"/>';
  // 背景货架 / 厂房剪影
  for (i = 0; i < 6; i++) s += '<rect x="' + (760 + i * 140) + '" y="120" width="8" height="380" fill="#fff" opacity=".06"/>';
  for (i = 0; i < 5; i++) s += '<path d="M760 ' + (160 + i * 80) + 'H1600" stroke="#fff" stroke-opacity=".06" stroke-width="6"/>';
  s += '<path d="M600 520H1600V640H600z" fill="#000" opacity=".18"/><path d="M640 520H1600" stroke="#fff" stroke-opacity=".18" stroke-width="2"/>';
  if (k === 0) {
    s += '<g transform="translate(790 250) scale(.74)">' + M.packer(0, id + 'a').b + '</g>';
    s += '<g transform="translate(1100 170) scale(.98)">' + M.robot(0, id + 'b').b + '</g>';
  } else if (k === 1) {
    s += '<g transform="translate(900 90) scale(1.2)">' + M.wrapper(1, id + 'a').b + '</g>';
  } else {
    s += '<g transform="translate(860 130) scale(1.1)">' + M.filler(0, id + 'a').b + '</g>';
  }
  // 尺寸线（图纸味）
  s += '<g stroke="#9fd0ff" stroke-opacity=".45" fill="none" stroke-width="1.2"><path d="M820 590H1540M820 582v16M1540 582v16"/></g><text x="1180" y="616" fill="#9fd0ff" fill-opacity=".6" font-size="14" text-anchor="middle" letter-spacing="2">' + ['WHOLE LINE · 整线交付', 'STRETCH WRAPPING · 在线缠绕', 'FILLING · 灌装贴标'][k] + '</text>';
  return '<svg viewBox="0 0 1600 640" preserveAspectRatio="xMaxYMid slice" aria-hidden="true">' + s + '</svg>';
}

/* 联系页示意图 */
function mapArt(){
  var s = '<rect width="480" height="300" fill="#eef2f6"/>', i;
  s += '<path d="M0 210C120 190 200 240 320 220S460 180 480 190V240C440 236 360 270 300 266S120 250 0 260z" fill="#cfe2f3"/>';
  for (i = 0; i < 6; i++) s += '<path d="M' + (i * 90 + 20) + ' 0V300" stroke="#fff" stroke-width="' + (i === 2 ? 12 : 6) + '"/>';
  for (i = 0; i < 4; i++) s += '<path d="M0 ' + (i * 80 + 30) + 'H480" stroke="#fff" stroke-width="' + (i === 1 ? 12 : 6) + '"/>';
  s += '<rect x="214" y="122" width="60" height="44" rx="4" fill="' + B + '" opacity=".16"/>';
  s += '<path d="M244 136c-14 0-24 10-24 23 0 17 24 37 24 37s24-20 24-37c0-13-10-23-24-23z" transform="translate(0 -58)" fill="' + OR + '"/><circle cx="244" cy="100" r="8" fill="#fff"/>';
  s += '<rect x="178" y="146" width="132" height="28" rx="14" fill="#fff" stroke="#d5dce5"/><text x="244" y="165" font-size="13" text-anchor="middle" fill="#1d2735" font-weight="600">澄锐 · 演示地址</text>';
  s += '<text x="466" y="288" font-size="11" text-anchor="end" fill="#8a95a5">示意图，非真实地图</text>';
  return '<svg viewBox="0 0 480 300" preserveAspectRatio="xMidYMid slice" role="img" aria-label="位置示意图">' + s + '</svg>';
}

/* 行业图标（线性） */
var IND_ICON = {
  food: '<path d="M9 3h6M10 3v3l-2 3v11a1 1 0 0 0 1 1h6a1 1 0 0 0 1-1V9l-2-3V3"/><path d="M8 13h8"/>',
  daily: '<path d="M8 8h8l1 3v9a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1v-9z"/><path d="M10 8V5h4v3M14 5h3v2"/>',
  ecom: '<path d="M3 8l9-4 9 4-9 4z"/><path d="M3 8v8l9 4 9-4V8M12 12v8"/>',
  pharma: '<rect x="4" y="9" width="16" height="7" rx="3.5" transform="rotate(-40 12 12.5)"/><path d="M9.5 8.5l5 5"/>',
  appliance: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M5 9h14M9 6h2"/>',
  chem: '<path d="M10 3v6L5 18a2 2 0 0 0 1.8 3h10.4A2 2 0 0 0 19 18l-5-9V3"/><path d="M9 3h6M7.5 14h9"/>'
};
function indIcon(k){ return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + IND_ICON[k] + '</svg>'; }

/* 分类图标：用对应设备的缩略 */
var CAT_ART = {fx: ['sealer', 0], cr: ['wrapper', 0], db: ['strapper', 0], gz: ['filler', 0], md: ['robot', 0]};
function catArt(c){ var a = CAT_ART[c], id = nid('c'); return '<svg viewBox="20 0 460 330" aria-hidden="true">' + M[a[0]](a[1], id).b + '</svg>'; }

var LOGO = '<svg viewBox="0 0 40 40" aria-hidden="true"><rect width="40" height="40" rx="8" fill="' + B + '"/><path d="M20 8l11 6v12l-11 6-11-6V14z" fill="none" stroke="#fff" stroke-width="2.4" stroke-linejoin="round"/><path d="M9 14l11 6 11-6M20 20v12" fill="none" stroke="#fff" stroke-width="2.4" stroke-linejoin="round"/><path d="M20 20l11-6v12l-11 6z" fill="' + OR + '"/></svg>';

window.ART = {product: product, scene: scene, newsPic: newsPic, factory: factory, workshop: workshop, cert: cert, banner: banner, mapArt: mapArt, indIcon: indIcon, catArt: catArt, LOGO: LOGO};
})();
