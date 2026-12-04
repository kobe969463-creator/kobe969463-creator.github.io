/* A 公司 演示站：hash 路由 + 渲染 + 留言表单。纯前端，不连后端，留言只存本机 localStorage。 */
(function(){
var CO = window.CO, P = window.PRODUCTS, CATS = window.CATS, INDS = window.INDS, CASES = window.CASES, NEWS = window.NEWS, A = window.ART;
var $ = function(s, r){ return (r || document).querySelector(s); }, $$ = function(s, r){ return [].slice.call((r || document).querySelectorAll(s)); };
function esc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
function byId(arr, id){ return arr.filter(function(x){ return x.id === id; })[0]; }
function cat(id){ return byId(CATS, id); }
function ind(id){ return byId(INDS, id); }
function load(k, d){ try { var v = localStorage.getItem('cr_' + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }
function save(k, v){ try { localStorage.setItem('cr_' + k, JSON.stringify(v)); } catch (e) {} }
var S = {keep: false, form: {}};

function svg(p){ return '<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + '</svg>'; }
var I = {
  search: svg('<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4 4"/>'), menu: svg('<path d="M4 7h16M4 12h16M4 17h16"/>'), x: svg('<path d="M6 6l12 12M18 6 6 18"/>'),
  right: svg('<path d="m9 5 7 7-7 7"/>'), left: svg('<path d="m15 5-7 7 7 7"/>'), arrow: svg('<path d="M5 12h14M13 6l6 6-6 6"/>'),
  phone: svg('<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a1 1 0 0 1-1 1A16 16 0 0 1 4 5a1 1 0 0 1 1-1"/>'),
  mail: svg('<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>'), pin: svg('<path d="M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>'),
  clock: svg('<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>'), check: svg('<path d="m5 12.5 4.2 4.2L19 7"/>'),
  home: svg('<path d="M4 10.5 12 4l8 6.5V20a1 1 0 0 1-1 1h-5v-6h-4v6H5a1 1 0 0 1-1-1z"/>'), grid: svg('<rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/>'),
  case: svg('<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2M3 13h18"/>'), msg: svg('<path d="M4 5h16v11H9l-5 4z"/><path d="M8 9.5h8M8 12.5h5"/>'),
  plan: svg('<path d="M4 20l4-1L19 8l-3-3L5 16z"/><path d="M14 7l3 3"/>'), box: svg('<path d="M3 8l9-4 9 4-9 4z"/><path d="M3 8v8l9 4 9-4V8M12 12v8"/>'),
  line: svg('<path d="M3 17h18M5 17v-5h5v5M12 17V9h7v8"/><circle cx="7" cy="20" r="1"/><circle cx="17" cy="20" r="1"/>'), wrench: svg('<path d="M15 4a4 4 0 0 0-3.8 5.2L4 16.5 7.5 20l7.3-7.2A4 4 0 0 0 20 9l-2.5 2.5-3-3L17 6a4 4 0 0 0-2-2z"/>'),
  chat: svg('<path d="M4 5h16v11H9l-5 4z"/>'), doc: svg('<path d="M7 3h7l5 5v13H7z"/><path d="M14 3v5h5M10 13h6M10 17h4"/>'), flask: svg('<path d="M9 3h6M10 3v6L5 18a2 2 0 0 0 1.8 3h10.4A2 2 0 0 0 19 18l-5-9V3"/>'),
  gear: svg('<circle cx="12" cy="12" r="3"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M5.6 18.4l2.1-2.1M16.3 7.7l2.1-2.1"/>'),
  truck: svg('<path d="M3 6h11v10H3zM14 10h4l3 3v3h-7"/><circle cx="7" cy="18" r="1.8"/><circle cx="17" cy="18" r="1.8"/>'), headset: svg('<path d="M4 14v-2a8 8 0 0 1 16 0v2"/><rect x="3" y="14" width="4" height="6" rx="1.5"/><rect x="17" y="14" width="4" height="6" rx="1.5"/>')
};

/* ---------- 外壳 ---------- */
/* 「网站制作：智启代码」里的品牌名点了新标签页开官网（12-03 夜 Rick：logo 都跳官网）；样子靠 style.css 末尾 a.zq-home 那条，跟原来一样 */
var ZQ = '<a class="zq-home" href="https://zhiqicode.com/" target="_blank" rel="noopener">智启代码</a>';
var NAV = [['', '首页'], ['about', '关于我们'], ['products', '产品中心'], ['industry', '应用行业'], ['cases', '客户案例'], ['news', '新闻动态'], ['contact', '联系我们']];
function navKey(p){ return {product: 'products', 'case': 'cases', article: 'news'}[p] || p; }
function searchForm(cls){ return '<form class="hsearch ' + (cls || '') + '" role="search" data-search><input type="search" name="q" placeholder="搜索产品，如：封箱机" aria-label="搜索产品" enterkeyhint="search"><button type="submit" aria-label="搜索">' + I.search + '</button></form>'; }
function shell(route){
  var cur = navKey(route.split('/')[0]);
  function links(){ return NAV.map(function(n){ return '<a class="' + (cur === n[0] ? 'on' : '') + '" href="#/' + n[0] + '">' + n[1] + '</a>'; }).join(''); }
  $('#shell').innerHTML =
    '<div class="demo"><div class="wrap"><span>网站制作：' + ZQ + '</span><a href="../">返回案例介绍</a></div></div>' +
    '<div class="topbar"><div class="wrap"><span>欢迎访问 ' + CO.name + ' · 专注后段包装设备 18 年</span><div class="r"><span>' + I.phone + '服务热线：<b>' + CO.tel + '</b></span><span>' + I.mail + CO.mail + '</span></div></div></div>' +
    '<header class="hd"><div class="wrap"><a class="logo" href="#/" aria-label="A 公司 首页">' + A.LOGO + '<span><b>A 公司</b><small>' + CO.en + '</small></span></a>' +
    '<nav class="nav" aria-label="主导航">' + links() + '</nav>' + searchForm() +
    '<button class="menu-btn" type="button" data-act="menu" aria-label="打开菜单">' + I.menu + '</button></div></header>';
  $('#drawer').innerHTML = '<div class="drawer__hd"><b>A 公司</b><button class="drawer__x" type="button" data-act="menu-x" aria-label="关闭菜单">' + I.x + '</button></div>' + searchForm() +
    '<nav aria-label="手机导航">' + NAV.map(function(n){ return '<a class="' + (cur === n[0] ? 'on' : '') + '" href="#/' + n[0] + '">' + n[1] + I.right + '</a>'; }).join('') + '</nav>' +
    '<div class="drawer__ft"><p>服务热线：<b>' + CO.tel + '</b></p><p>' + CO.mail + '</p><a class="btn btn--acc" href="#/contact">在线留言</a></div>';
  var bar = [['', '首页', I.home], ['products', '产品中心', I.grid], ['cases', '客户案例', I['case']], ['contact', '在线留言', I.msg]];
  $('#mbar').innerHTML = bar.map(function(b){ var on = cur === b[0]; return '<a class="' + (b[0] === 'contact' ? 'hl' : (on ? 'on' : '')) + '" href="#/' + b[0] + (b[0] === 'contact' && route.split('/')[0] === 'product' ? '?p=' + route.split('/')[1] : '') + '">' + b[2] + '<span>' + b[1] + '</span></a>'; }).join('');
}
function footer(){
  return '<section class="cta"><div class="wrap"><div><h2>告诉我们您的产品和产能，免费出一版包装线方案</h2><p>工程师 1 个工作日内回复，可约到工厂看机、带样品试机。</p></div>' +
    '<div class="cta__r"><div class="cta__tel"><span>服务热线</span><b>' + CO.tel + '</b></div><a class="btn btn--acc" href="#/contact">在线留言</a></div></div></section>' +
    '<footer class="ft"><div class="wrap ft__top">' +
    '<div class="ft__about"><a class="logo" href="#/">' + A.LOGO + '<span><b>A 公司</b><small>' + CO.en + '</small></span></a><p class="ft__intro">2008 年成立于苏州，专注封箱、缠绕、打包、灌装贴标、码垛装箱等后段包装设备，提供单机和整线方案。</p></div>' +
    '<div><h4>产品中心</h4><ul>' + CATS.map(function(c){ return '<li><a href="#/products?cat=' + c.id + '">' + c.name + '</a></li>'; }).join('') + '</ul></div>' +
    '<div><h4>关于我们</h4><ul><li><a href="#/about">公司简介</a></li><li><a href="#/about?s=history">发展历程</a></li><li><a href="#/about?s=honor">资质荣誉</a></li><li><a href="#/about?s=plant">厂房车间</a></li><li><a href="#/industry">应用行业</a></li></ul></div>' +
    '<div class="ft__col3"><h4>案例与资讯</h4><ul><li><a href="#/cases">客户案例</a></li><li><a href="#/news?cat=company">公司新闻</a></li><li><a href="#/news?cat=industry">行业资讯</a></li><li><a href="#/news?cat=expo">展会活动</a></li></ul></div>' +
    '<div class="ft__c"><h4>联系我们</h4><ul><li>' + I.phone + '<span>服务热线：' + CO.tel + '</span></li><li>' + I.mail + '<span>邮箱：' + CO.mail + '</span></li><li>' + I.pin + '<span>地址：' + CO.addr + '</span></li><li>' + I.clock + '<span>' + CO.hours + '</span></li></ul></div>' +
    '</div><div class="ft__bt"><div class="wrap"><span>© 2026 ' + CO.name + ' 版权所有</span><span>网站制作：' + ZQ + ' · <a href="../">返回案例介绍</a></span></div></div></footer>';
}

/* ---------- 小部件 ---------- */
function st(t, en, p, cls){ return '<div class="st ' + (cls || '') + '"><h2>' + t + '</h2><small>' + en + '</small><i></i>' + (p ? '<p>' + p + '</p>' : '') + '</div>'; }
function pcard(p){
  return '<article class="pcard"><a class="pcard__img" href="#/product/' + p.id + '">' + A.product(p, 0) + (p.hot ? '<span class="pcard__tag">热销</span>' : '') + '</a>' +
    '<div class="pcard__b"><h3><a href="#/product/' + p.id + '">' + p.name + '</a></h3><span class="md">' + p.model + '</span><p>' + p.short + '</p>' +
    '<div class="pcard__ft"><a class="btn btn--line" href="#/product/' + p.id + '">查看详情</a><a class="btn btn--p" href="#/contact?p=' + p.id + '">在线询价</a></div></div></article>';
}
function ccard(c){
  return '<a class="ccard" href="#/case/' + c.id + '"><div class="ccard__img">' + A.scene(c.scene) + '</div><div class="ccard__b"><span class="tag">' + ind(c.ind).name + '</span><h3>' + c.title + '</h3><p>' + c.need + '</p>' +
    '<div class="ccard__n">' + c.nums.map(function(n){ return '<div><b>' + n[0] + '</b><span>' + n[1] + '</span></div>'; }).join('') + '</div></div></a>';
}
function ncat(k){ return (window.NEWS_CATS.filter(function(c){ return c[0] === k; })[0] || [])[1]; }
function ncard(n){
  return '<a class="ncard" href="#/article/' + n.id + '"><div class="ncard__img">' + A.newsPic(n.pic) + '</div><div class="ncard__b"><div class="ncard__m"><span class="tag">' + ncat(n.cat) + '</span><span>' + n.date + '</span></div><h3>' + n.title + '</h3><p>' + n.sum + '</p></div></a>';
}
function pban(t, en, art){ return '<section class="pban">' + (art || A.banner(1)) + '<div class="wrap"><h1>' + t + '</h1><small>' + en + '</small></div></section>'; }
function crumb(items, extra){
  return '<div class="crumb"><div class="wrap"><div class="crumb__p"><a href="#/">首页</a>' + items.map(function(it, i){ return '<i>/</i>' + (i < items.length - 1 && it[1] ? '<a href="' + it[1] + '">' + it[0] + '</a>' : '<span>' + it[0] + '</span>'); }).join('') + '</div>' + (extra || '') + '</div></div>';
}

/* ---------- 首页 ---------- */
var SLIDES = [
  {k: '后段包装整线解决方案', h: '从装箱到码垛缠绕<br>一条线交给 A 公司', p: '封箱、打包、码垛、缠绕设备自主研发生产，按您的产品和产能出整线方案，厂内预调试后再发货。', a: ['#/industry', '查看行业方案'], b: ['#/contact', '免费获取方案']},
  {k: '在线全自动缠绕机 CR-CR5000A', h: '进托、缠绕、剪膜<br>全程无人值守', p: '预拉伸 250%，一卷膜多缠三成托盘；直接接入输送线，每小时 40–60 托。', a: ['#/product/cr50', '了解这台设备'], b: ['#/products?cat=cr', '全部缠绕机']},
  {k: '灌装 · 贴标 · 装箱', h: '食品日化灌装线<br>换瓶型 15 分钟', p: '伺服计量灌装误差 ±0.5%，贴标不歪不起皱，接触部分 316L 不锈钢。', a: ['#/product/gz8', '看灌装机'], b: ['#/cases?ind=food', '食品饮料案例']}
];
function home(){
  var hot = P.filter(function(p){ return p.hot; }).slice(0, 8);
  var flow = [['咨询沟通', '了解产品、产能和场地', I.chat], ['方案设计', '出布局图和设备配置', I.doc], ['打样试机', '带样品来厂试机', I.flask], ['生产制造', '厂内预调试后发货', I.gear], ['安装培训', '工程师上门装机教学', I.truck], ['售后保障', '华东 4 小时到场', I.headset]];
  return '<section class="hero" aria-roledescription="carousel" aria-label="首页大图">' +
    SLIDES.map(function(s, i){
      return '<div class="slide' + (i === 0 ? ' on' : '') + '" aria-hidden="' + (i !== 0) + '"><div class="slide__art"><div class="pc">' + A.banner(i) + '</div><div class="m">' + A.banner(i).replace('viewBox="0 0 1600 640" preserveAspectRatio="xMaxYMid slice"', 'viewBox="760 70 840 540" preserveAspectRatio="xMidYMid slice"') + '</div></div>' +
        '<div class="wrap slide__txt"><span class="kicker">' + s.k + '</span><h2>' + s.h + '</h2><p>' + s.p + '</p><div class="slide__btns"><a class="btn btn--acc" href="' + s.a[0] + '">' + s.a[1] + '</a><a class="btn btn--ghost" href="' + s.b[0] + '">' + s.b[1] + '</a></div></div></div>';
    }).join('') +
    '<button class="hero__arr hero__arr--l" type="button" data-act="prev" aria-label="上一张">' + I.left + '</button><button class="hero__arr hero__arr--r" type="button" data-act="next" aria-label="下一张">' + I.right + '</button>' +
    '<div class="hero__dots"><div class="wrap">' + SLIDES.map(function(s, i){ return '<button type="button" class="' + (i === 0 ? 'on' : '') + '" data-go="' + i + '" aria-label="第 ' + (i + 1) + ' 张"></button>'; }).join('') + '</div></div></section>' +
    '<section class="promise"><div class="wrap"><ul>' + [['免费方案设计', '按产品和场地出布局', I.plan], ['带样品试机', '来厂或寄样都行', I.box], ['单机到整线', '一家对接到底', I.line], ['终身维护', '一年质保，备件常备', I.wrench]].map(function(x){ return '<li><span class="pi">' + x[2] + '</span><div><b>' + x[0] + '</b><span>' + x[1] + '</span></div></li>'; }).join('') + '</ul></div></section>' +
    '<section class="sec"><div class="wrap">' + st('产品中心', 'Product Center', '五大类后段包装设备，可单机采购，也可组成整线') +
    '<div class="cats">' + CATS.map(function(c){ return '<a class="cat" href="#/products?cat=' + c.id + '"><div class="cat__art">' + A.catArt(c.id) + '</div><b>' + c.name + '</b><small>' + c.en + '</small><span>' + c.desc + '</span></a>'; }).join('') + '</div>' +
    '<div class="pgrid">' + hot.map(pcard).join('') + '</div><div class="sec__more"><a class="btn btn--line" href="#/products">查看全部产品 ' + I.arrow + '</a></div></div></section>' +
    '<section class="sec sec--g"><div class="wrap"><div class="about"><div class="about__img">' + A.factory(960, 600) + '<div class="about__badge"><b>18 年</b><span>专注后段包装设备</span></div></div>' +
    '<div><span class="kicker">ABOUT US · 关于 A 公司</span><h2>把包装线上的重活、累活，<br>交给机器去做</h2><p>' + CO.name + '成立于 2008 年，是一家集研发、生产、销售和服务于一体的包装机械企业，主营封箱机、缠绕机、打包机、灌装贴标机和码垛装箱设备。</p><p>我们的设备服务于食品饮料、日化、电商仓储、医药、家电、化工建材等行业，产品销往全国并出口东南亚、中东等 20 多个国家和地区。</p>' +
    '<a class="btn btn--p" href="#/about">了解 A 公司 ' + I.arrow + '</a></div></div>' + numsHtml() + '</div></section>' +
    '<section class="sec sec--ind"><div class="wrap">' + st('应用行业', 'Industries', '不同行业的包装痛点不一样，我们按行业出方案', 'st--dark') +
    '<div class="inds">' + INDS.map(function(d){ return '<a class="ind" href="#/industry?i=' + d.id + '">' + A.scene(d.scene) + '<div class="ind__t"><b>' + A.indIcon(d.id) + d.name + '</b><span>' + d.desc + '</span></div></a>'; }).join('') + '</div></div></section>' +
    '<section class="sec"><div class="wrap">' + st('客户案例', 'Cases', '1,600 多家客户的选择，挑几个有代表性的') + '<div class="cgrid">' + [CASES[0], CASES[1], CASES[2]].map(ccard).join('') + '</div><div class="sec__more"><a class="btn btn--line" href="#/cases">查看更多案例 ' + I.arrow + '</a></div></div></section>' +
    '<section class="sec sec--g"><div class="wrap">' + st('合作流程', 'How we work', '从第一次沟通到设备稳定运行，每一步都有专人对接') +
    '<ol class="flow">' + flow.map(function(f, i){ return '<li><div class="fi">' + f[2] + '<em>' + (i + 1) + '</em></div><b>' + f[0] + '</b><span>' + f[1] + '</span></li>'; }).join('') + '</ol></div></section>' +
    '<section class="sec"><div class="wrap">' + st('新闻动态', 'News', '') + '<div class="ngrid">' + NEWS.slice(0, 3).map(ncard).join('') + '</div><div class="sec__more"><a class="btn btn--line" href="#/news">更多新闻 ' + I.arrow + '</a></div></div></section>';
}
function numsHtml(){ return '<ul class="nums"><li><b>2008<em>年</em></b><span>在苏州成立</span></li><li><b>32,000<em>㎡</em></b><span>自有厂房面积</span></li><li><b>86<em>项</em></b><span>国家专利</span></li><li><b>1,600<em>+</em></b><span>服务客户</span></li></ul>'; }
var heroT, heroI = 0;
function bindHome(){
  heroI = 0; clearInterval(heroT);
  var hero = $('.hero');
  function go(i){
    var sl = $$('.slide'), dots = $$('.hero__dots button');
    if (!sl.length) return;
    heroI = (i + sl.length) % sl.length;
    sl.forEach(function(s, k){ s.classList.toggle('on', k === heroI); s.setAttribute('aria-hidden', k !== heroI); });
    dots.forEach(function(d, k){ d.classList.toggle('on', k === heroI); });
  }
  function start(){ clearInterval(heroT); if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) heroT = setInterval(function(){ go(heroI + 1); }, 5000); }
  hero.addEventListener('click', function(e){
    var b = e.target.closest('[data-go],[data-act]'); if (!b) return;
    if (b.dataset.go != null) go(+b.dataset.go); else if (b.dataset.act === 'prev') go(heroI - 1); else if (b.dataset.act === 'next') go(heroI + 1);
    start();
  });
  hero.addEventListener('mouseenter', function(){ clearInterval(heroT); });
  hero.addEventListener('mouseleave', start);
  var x0 = null;
  hero.addEventListener('touchstart', function(e){ x0 = e.touches[0].clientX; }, {passive: true});
  hero.addEventListener('touchend', function(e){ if (x0 == null) return; var dx = e.changedTouches[0].clientX - x0; if (Math.abs(dx) > 40) { go(heroI + (dx < 0 ? 1 : -1)); start(); } x0 = null; });
  window.__hero = go;
  start();
}

/* ---------- 产品中心 ---------- */
function match(p, q){ if (!q) return true; q = q.toLowerCase(); var c = cat(p.cat); return (p.name + p.model + p.short + c.name + c.desc).toLowerCase().indexOf(q) > -1; }
function plist(params){
  var c = cat(params.cat), q = (params.q || '').trim();
  var list = P.filter(function(p){ return (!c || p.cat === c.id) && match(p, q); });
  var title = c ? c.name : (q ? '搜索结果' : '全部产品');
  var chips = [['', '全部']].concat(CATS.map(function(x){ return [x.id, x.name]; }));
  return pban('产品中心', 'Product Center', A.banner(0)) +
    crumb([['产品中心', '#/products']].concat(c ? [[c.name]] : (q ? [['搜索：' + esc(q)]] : []))) +
    '<div class="page"><div class="wrap plist"><aside class="side"><div class="sbox"><div class="sbox__hd">产品分类<small>CATEGORIES</small></div><nav class="scat">' +
    '<a class="' + (!c ? 'on' : '') + '" href="#/products" data-keep>全部产品<em>' + P.length + '</em></a>' +
    CATS.map(function(x){ return '<a class="' + (c && c.id === x.id ? 'on' : '') + '" href="#/products?cat=' + x.id + '" data-keep>' + x.name + '<em>' + P.filter(function(p){ return p.cat === x.id; }).length + '</em></a>'; }).join('') + '</nav></div>' +
    '<form class="psearch" data-psearch role="search"><input type="search" name="q" value="' + esc(q) + '" placeholder="搜索型号或名称" aria-label="搜索产品"><button type="submit" aria-label="搜索">' + I.search + '</button></form>' +
    '<div class="sbox"><div class="sbox__hd">选型咨询<small>CONTACT</small></div><div class="sbox__b">不知道选哪台？告诉我们产品和产能，工程师帮您选。<b>' + CO.tel + '</b><a class="btn btn--acc" href="#/contact">在线留言</a></div></div></aside>' +
    '<div><nav class="pchips" aria-label="产品分类">' + chips.map(function(x){ return '<a class="' + ((c ? c.id : '') === x[0] ? 'on' : '') + '" href="#/products' + (x[0] ? '?cat=' + x[0] : '') + '" data-keep>' + x[1] + '</a>'; }).join('') + '</nav>' +
    '<div class="ptool"><div class="ptool__h"><h2>' + title + '</h2></div><p>' + (q ? '「' + esc(q) + '」' : '') + '共 <b>' + list.length + '</b> 款产品' + (c ? ' · ' + c.desc : '') + '</p>' +
    '<form class="psearch pm" data-psearch role="search"><input type="search" name="q" value="' + esc(q) + '" placeholder="搜索型号或名称，如 CR-FX50" aria-label="搜索产品"><button type="submit" aria-label="搜索">' + I.search + '</button></form></div>' +
    (list.length ? '<div class="pgrid">' + list.map(pcard).join('') + '</div>' :
      '<div class="empty"><b>没有找到「' + esc(q) + '」相关的产品</b>换个词试试，或直接留言告诉我们您要包装什么，工程师帮您选型。<div class="empty__sug">' + ['封箱机', '缠绕机', '打包机', '码垛'].map(function(w){ return '<a href="#/products?q=' + encodeURIComponent(w) + '">' + w + '</a>'; }).join('') + '</div><a class="btn btn--p" href="#/products">查看全部产品</a></div>') +
    '</div></div></div>';
}
function bindProducts(){}

/* ---------- 产品详情 ---------- */
var VIEWS = ['整机', '车间实拍（示意）', '关键部位', '控制屏'];
function detail(id){
  var p = byId(P, id);
  if (!p) return notFound();
  var c = cat(p.cat), rel = P.filter(function(x){ return x.cat === p.cat && x.id !== p.id; }).concat(P.filter(function(x){ return x.cat !== p.cat && x.hot; })).slice(0, 4);
  return pban('产品中心', 'Product Center', A.banner(0)) + crumb([['产品中心', '#/products'], [c.name, '#/products?cat=' + c.id], [p.name]]) +
    '<div class="page" style="padding-bottom:0"><div class="wrap pd"><div class="gal"><div class="gal__main" id="galMain">' + A.product(p, 0) + '<span class="gal__cap">' + VIEWS[0] + '</span></div>' +
    '<div class="gal__th">' + VIEWS.map(function(v, i){ return '<button type="button" class="' + (i === 0 ? 'on' : '') + '" data-view="' + i + '" aria-label="' + v + '">' + A.product(p, i) + '</button>'; }).join('') + '</div></div>' +
    '<div class="pi"><span class="tag">' + c.name + '</span><h1>' + p.name + '</h1><p class="md">型号：<b>' + p.model + '</b></p><p class="pi__s">' + p.short + '</p>' +
    '<ul class="kp">' + p.params.slice(0, 3).map(function(r){ return '<li><span>' + r[0] + '</span><b>' + r[1] + '</b></li>'; }).join('') + '</ul>' +
    '<div class="pi__btns"><a class="btn btn--acc" href="#/contact?p=' + p.id + '" data-ask>' + I.msg + '在线询价</a><a class="btn btn--line" href="#/products?cat=' + c.id + '">同类产品</a></div>' +
    '<div class="pi__tel">' + I.phone + '<span>选型咨询</span><b>' + CO.tel + '</b></div>' +
    '<div class="pi__pro"><span>' + I.check + '免费方案设计</span><span>' + I.check + '可带样品试机</span><span>' + I.check + '整机一年质保</span><span>' + I.check + '上门安装培训</span></div></div></div></div>' +
    '<nav class="ptabs" aria-label="产品详情目录"><div class="wrap">' + [['feat', '产品特点'], ['spec', '技术参数'], ['inds', '适用行业'], ['rel', '相关产品']].map(function(t, i){ return '<button type="button" class="' + (i === 0 ? 'on' : '') + '" data-to="' + t[0] + '">' + t[1] + '</button>'; }).join('') + '</div></nav>' +
    '<div class="wrap" style="padding-bottom:76px">' +
    '<section class="psec" id="feat"><h2>产品特点</h2><ul class="feats">' + p.feats.map(function(f, i){ return '<li><em>0' + (i + 1) + '</em><b>' + f[0] + '</b><span>' + f[1] + '</span></li>'; }).join('') + '</ul></section>' +
    '<section class="psec" id="spec"><h2>技术参数</h2><table class="tbl"><tbody><tr><th>产品型号</th><td>' + p.model + '</td></tr>' + p.params.map(function(r){ return '<tr><th>' + r[0] + '</th><td>' + r[1] + '</td></tr>'; }).join('') + '</tbody></table><p class="tbl__note">参数可按您的产品定制，以最终技术协议为准。</p></section>' +
    '<section class="psec" id="inds"><h2>适用行业</h2><div class="itags">' + p.inds.map(function(k){ var d = ind(k); return '<a href="#/industry?i=' + k + '">' + A.indIcon(k) + d.name + '</a>'; }).join('') + '</div></section>' +
    '<section class="psec" id="rel"><h2>相关产品</h2><div class="pgrid">' + rel.map(pcard).join('') + '</div></section></div>';
}
function bindDetail(){
  var id = location.hash.split('/')[2], p = byId(P, id); if (!p) return;
  $$('.gal__th button').forEach(function(b){
    b.addEventListener('click', function(){
      var v = +b.dataset.view;
      $('#galMain').innerHTML = A.product(p, v) + '<span class="gal__cap">' + VIEWS[v] + '</span>';
      $$('.gal__th button').forEach(function(x){ x.classList.toggle('on', x === b); });
    });
  });
  bindTabs();
}
function bindTabs(){
  var tabs = $$('.ptabs button');
  tabs.forEach(function(b){ b.addEventListener('click', function(){ var el = document.getElementById(b.dataset.to); if (el) window.scrollTo({top: el.getBoundingClientRect().top + window.scrollY - (parseInt(getComputedStyle(document.documentElement).getPropertyValue('--hd')) || 70) - 60, behavior: 'smooth'}); }); });
}
function spy(){
  var tabs = $$('.ptabs button'); if (!tabs.length) return;
  var cur = tabs[0];
  tabs.forEach(function(b){ var el = document.getElementById(b.dataset.to); if (el && el.getBoundingClientRect().top < 200) cur = b; });
  tabs.forEach(function(b){ b.classList.toggle('on', b === cur); });
}

/* ---------- 应用行业 ---------- */
function industry(params){
  return pban('应用行业', 'Industries', A.banner(2)) + crumb([['应用行业']]) +
    '<div class="page"><div class="wrap">' + st('按行业找方案', 'Solutions by industry', '同样是封箱码垛，饮料厂和电商仓要解决的问题完全不同') +
    INDS.map(function(d){
      var cs = CASES.filter(function(c){ return c.ind === d.id; })[0];
      return '<section class="indrow" id="ind-' + d.id + '"><div class="indrow__img">' + A.scene(d.scene) + '</div><div><h2>' + A.indIcon(d.id) + d.name + '</h2><p>' + d.desc + '</p>' +
        '<h3>这个行业常遇到的问题</h3><ul class="pains">' + d.pains.map(function(x){ return '<li>' + x + '</li>'; }).join('') + '</ul>' +
        '<h3>推荐设备</h3><div class="rec">' + d.recs.map(function(id){ var p = byId(P, id); return '<a href="#/product/' + id + '">' + p.name + '</a>'; }).join('') + '</div>' +
        (cs ? '<a class="more" href="#/case/' + cs.id + '">看案例：' + cs.client + ' ' + I.arrow + '</a>' : '') + '</div></section>';
    }).join('') + '</div></div>';
}
function bindIndustry(params){ if (params.i) { var el = document.getElementById('ind-' + params.i); if (el) setTimeout(function(){ window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 90); }, 30); } }

/* ---------- 客户案例 ---------- */
function cases(params){
  var k = params.ind || '', list = CASES.filter(function(c){ return !k || c.ind === k; });
  return pban('客户案例', 'Cases', A.banner(0)) + crumb([['客户案例']]) +
    '<div class="page"><div class="wrap"><nav class="filt" aria-label="按行业筛选"><a class="' + (!k ? 'on' : '') + '" href="#/cases" data-keep>全部行业</a>' +
    INDS.map(function(d){ return '<a class="' + (k === d.id ? 'on' : '') + '" href="#/cases?ind=' + d.id + '" data-keep>' + d.name + '</a>'; }).join('') + '</nav>' +
    '<div class="cgrid">' + list.map(ccard).join('') + '<a class="ccard ccard--ask" href="#/contact"><div class="ccard__b"><span class="tag">定制方案</span><h3>没找到和您一样的产线？</h3><p>A 公司做过 1,600 多家客户的项目，大多数行业都有类似经验。留言告诉我们您的产品和产能，工程师帮您找参考案例、出方案。</p><span class="btn btn--acc">在线留言</span></div></a></div></div></div>';
}
function caseDetail(id){
  var c = byId(CASES, id); if (!c) return notFound();
  var d = ind(c.ind), more = CASES.filter(function(x){ return x.id !== c.id; }).sort(function(a, b){ return (b.ind === c.ind) - (a.ind === c.ind); }).slice(0, 3);
  return pban('客户案例', 'Cases', A.banner(0)) + crumb([['客户案例', '#/cases'], [d.name, '#/cases?ind=' + d.id], [c.client]]) +
    '<div class="page"><div class="wrap"><div class="cd"><div><span class="tag">' + d.name + '</span><h1>' + c.title + '</h1><div class="cd__img">' + A.scene(c.scene) + '</div>' +
    '<section class="cd__sec"><h2>客户需求</h2><p>' + c.need + '</p></section>' +
    '<section class="cd__sec"><h2>解决方案</h2><p>' + c.plan + '</p><div class="mprods">' + c.prods.map(function(id){ var p = byId(P, id); return '<a class="mprod" href="#/product/' + id + '"><div>' + A.product(p, 0) + '</div><div><b>' + p.name + '</b><span>' + p.model + '</span></div></a>'; }).join('') + '</div></section>' +
    '<section class="cd__sec"><h2>项目效果</h2><ul class="cd__nums">' + c.nums.map(function(n){ return '<li><b>' + n[0] + '</b><span>' + n[1] + '</span></li>'; }).join('') + '</ul></section></div>' +
    '<aside class="aside"><div class="info"><div class="sbox__hd">项目信息<small>PROJECT</small></div><dl><dt>客户</dt><dd>' + c.client + '</dd><dt>行业</dt><dd>' + d.name + '</dd><dt>主要设备</dt><dd>' + c.prods.map(function(id){ return byId(P, id).model; }).join(' / ') + '</dd><dt>服务内容</dt><dd>方案设计 · 生产 · 安装调试 · 培训</dd></dl></div>' +
    '<div class="askbox"><h3>想做类似的产线？</h3><p>告诉我们您的产品和产能，免费出一版方案。</p><b>' + CO.tel + '</b><a class="btn btn--acc" href="#/contact">在线留言</a></div></aside></div>' +
    '<section class="related"><h2>更多案例</h2><div class="cgrid">' + more.map(ccard).join('') + '</div></section></div></div>';
}

/* ---------- 新闻 ---------- */
function news(params){
  var k = params.cat || '', list = NEWS.filter(function(n){ return !k || n.cat === k; });
  var tabs = '<nav class="subnav" aria-label="新闻分类"><a class="' + (!k ? 'on' : '') + '" href="#/news" data-keep>全部</a>' + window.NEWS_CATS.map(function(c){ return '<a class="' + (k === c[0] ? 'on' : '') + '" href="#/news?cat=' + c[0] + '" data-keep>' + c[1] + '</a>'; }).join('') + '</nav>';
  return pban('新闻动态', 'News', A.banner(1)) + crumb([['新闻动态', k ? '#/news' : ''], k ? [ncat(k)] : null].filter(Boolean), tabs) +
    '<div class="page"><div class="wrap"><ul class="nlist">' + list.map(function(n){
      var d = n.date.split('-');
      return '<li><a class="nitem" href="#/article/' + n.id + '"><div class="nitem__d"><b>' + d[2] + '</b><span>' + d[0] + '.' + d[1] + '</span></div><div class="nitem__img">' + A.newsPic(n.pic) + '</div>' +
        '<div><span class="tag">' + ncat(n.cat) + '</span><h3>' + n.title + '</h3><span class="nitem__dm">' + n.date + '</span><p>' + n.sum + '</p><span class="more">阅读全文 ' + I.arrow + '</span></div></a></li>';
    }).join('') + '</ul></div></div>';
}
function article(id){
  var i = -1; NEWS.forEach(function(n, k){ if (n.id === id) i = k; });
  if (i < 0) return notFound();
  var n = NEWS[i], prev = NEWS[i - 1], next = NEWS[i + 1];
  return pban('新闻动态', 'News', A.banner(1)) + crumb([['新闻动态', '#/news'], [ncat(n.cat), '#/news?cat=' + n.cat], ['正文']]) +
    '<div class="page"><div class="wrap cd"><article class="art"><h1>' + n.title + '</h1><div class="art__m"><span>发布时间：' + n.date + '</span><span>分类：' + ncat(n.cat) + '</span><span>来源：A 公司</span></div>' +
    '<div class="art__img">' + A.newsPic(n.pic) + '</div><div class="art__b">' + n.body.map(function(p){ return '<p>' + p + '</p>'; }).join('') + '</div>' +
    '<nav class="pn">' + (prev ? '<a href="#/article/' + prev.id + '"><span>上一篇</span>' + prev.title + '</a>' : '<a href="#/news"><span>上一篇</span>没有了，返回新闻列表</a>') + (next ? '<a href="#/article/' + next.id + '"><span>下一篇</span>' + next.title + '</a>' : '<a href="#/news"><span>下一篇</span>没有了，返回新闻列表</a>') + '</nav></article>' +
    '<aside class="aside"><div class="info"><div class="sbox__hd">最新动态<small>LATEST</small></div><ul class="latest">' + NEWS.filter(function(x){ return x.id !== n.id; }).slice(0, 5).map(function(x){ return '<li><a href="#/article/' + x.id + '">' + x.title + '<span>' + x.date + '</span></a></li>'; }).join('') + '</ul></div>' +
    '<div class="askbox"><h3>有包装设备需求？</h3><p>工程师 1 个工作日内回复。</p><b>' + CO.tel + '</b><a class="btn btn--acc" href="#/contact">在线留言</a></div></aside></div></div>';
}

/* ---------- 关于我们 ---------- */
var AB = [['intro', '公司简介'], ['history', '发展历程'], ['culture', '企业文化'], ['honor', '资质荣誉'], ['plant', '厂房车间']];
function about(params){
  var certs = [['高新技术企业', 'b'], ['ISO 9001 质量体系', 'a'], ['CE 符合性声明', 'a'], ['发明专利证书', 'b'], ['专精特新中小企业', 'a'], ['守合同重信用企业', 'b']];
  var ws = [['assembly', '装配车间', '封箱、打包等标准机型流水装配'], ['sheet', '重型结构车间', '码垛机、缠绕机等大型钢结构'], ['debug', '整线调试区', '3,000㎡，整线厂内联调、客户到厂验收'], ['store', '成品待发区', '每台设备出厂前满负荷试机 48 小时']];
  return pban('关于我们', 'About Us', A.factory(1600, 640)) +
    crumb([['关于我们']], '<nav class="subnav" aria-label="关于我们">' + AB.map(function(a, i){ return '<button type="button" class="' + ((params.s || 'intro') === a[0] ? 'on' : '') + '" data-ab="' + a[0] + '">' + a[1] + '</button>'; }).join('') + '</nav>') +
    '<section class="sec ab-sec" id="ab-intro"><div class="wrap"><div class="intro"><div><span class="kicker">COMPANY PROFILE</span><h2>18 年，只做后段包装设备</h2>' +
    '<p>' + CO.name + '成立于 2008 年，位于江苏苏州，是一家专业研发、生产后段包装设备的高新技术企业。公司现有员工 260 余人，其中研发技术人员 60 余人，自有厂房 32,000 平方米。</p>' +
    '<p>主要产品包括自动封箱机、托盘缠绕机、全自动打包机、灌装贴标机、机器人码垛机和装箱机，可以单机供货，也能按客户的产品和场地设计整条后段包装线。</p>' +
    '<p>我们相信，好设备不是参数表上的数字，而是在客户车间里每天稳定地跑。每台设备出厂前都要满负荷试机 48 小时。</p></div><div class="intro__img">' + A.factory(960, 600) + '</div></div>' + numsHtml() + '</div></section>' +
    '<section class="sec sec--g ab-sec" id="ab-history"><div class="wrap">' + st('发展历程', 'Milestones') + '<ol class="tl">' + window.HISTORY.map(function(h){ return '<li><b>' + h[0] + '</b><i></i><span>' + h[1] + '</span></li>'; }).join('') + '</ol></div></section>' +
    '<section class="sec ab-sec" id="ab-culture"><div class="wrap">' + st('企业文化', 'Culture') + '<ul class="cult">' +
    [['Mission', '使命', '让每一条包装线都少用人、少出错、少停机。'], ['Vision', '愿景', '成为中小工厂最信得过的包装设备伙伴。'], ['Values', '价值观', '务实、专注、守信。说到的参数做到，答应的工期守住。'], ['Quality', '质量方针', '每台设备出厂前满负荷试机 48 小时，问题不出厂。']].map(function(c){ return '<li><small>' + c[0] + '</small><b>' + c[1] + '</b><span>' + c[2] + '</span></li>'; }).join('') + '</ul></div></section>' +
    '<section class="sec sec--g ab-sec" id="ab-honor"><div class="wrap">' + st('资质荣誉', 'Honors', '证书图片为示意') + '<div class="certs">' + certs.map(function(c){ return '<figure><div class="cimg">' + A.cert(c[0], c[1]) + '</div><figcaption>' + c[0] + '</figcaption></figure>'; }).join('') + '</div></div></section>' +
    '<section class="sec ab-sec" id="ab-plant"><div class="wrap">' + st('厂房车间', 'Our Plant') + '<div class="wsg">' + ws.map(function(w){ return '<figure>' + A.workshop(w[0]) + '<figcaption>' + w[1] + '<span>' + w[2] + '</span></figcaption></figure>'; }).join('') + '</div></div></section>';
}
function bindAbout(params){
  $$('[data-ab]').forEach(function(b){ b.addEventListener('click', function(){ abGo(b.dataset.ab, true); }); });
  if (params.s) setTimeout(function(){ abGo(params.s, false); }, 30);
}
function abGo(k, smooth){
  var el = document.getElementById('ab-' + k); if (!el) return;
  window.scrollTo({top: el.getBoundingClientRect().top + window.scrollY - (window.innerWidth < 980 ? 60 : 76), behavior: smooth ? 'smooth' : 'auto'});
  $$('[data-ab]').forEach(function(b){ b.classList.toggle('on', b.dataset.ab === k); });
}

/* ---------- 联系我们 ---------- */
function prodOptions(sel){
  return '<option value="">请选择（可不选）</option>' + CATS.map(function(c){ return '<optgroup label="' + c.name + '">' + P.filter(function(p){ return p.cat === c.id; }).map(function(p){ return '<option value="' + p.id + '"' + (sel === p.id ? ' selected' : '') + '>' + p.name + ' ' + p.model + '</option>'; }).join('') + '</optgroup>'; }).join('') +
    '<optgroup label="其他"><option value="line"' + (sel === 'line' ? ' selected' : '') + '>整线方案</option><option value="other"' + (sel === 'other' ? ' selected' : '') + '>其他 / 还没想好</option></optgroup>';
}
function contactInfo(){
  return '<ul class="cinfo">' + [[I.phone, '服务热线', CO.tel], [I.mail, '商务邮箱', CO.mail], [I.pin, '公司地址', CO.addr], [I.clock, '工作时间', CO.hours]].map(function(x){ return '<li><span class="pi">' + x[0] + '</span><div><span>' + x[1] + '</span><b>' + x[2] + '</b></div></li>'; }).join('') + '</ul>';
}
function contact(params){
  var p = params.p ? byId(P, params.p) : null, f = S.form;
  var msg = f.msg != null ? f.msg : (p ? '您好，我想了解 ' + p.name + '（' + p.model + '）的报价和交期。我们的产品是：' : '');
  return pban('联系我们', 'Contact Us', A.banner(1)) + crumb([['联系我们']]) +
    '<div class="page"><div class="wrap">' + contactInfo() + '<div class="cform"><form class="form" id="lyForm" novalidate><h2>在线留言</h2><p>填写需求后，工程师会在 1 个工作日内联系您。带 <i style="color:var(--err);font-style:normal">*</i> 的为必填。</p>' +
    '<div class="fgrid"><div class="fld"><label for="f-name">您的姓名<i>*</i></label><input id="f-name" name="name" autocomplete="name" placeholder="如：小明" value="' + esc(f.name || '') + '"><span class="er">请填写姓名</span></div>' +
    '<div class="fld"><label for="f-tel">联系电话<i>*</i></label><input id="f-tel" name="tel" type="tel" inputmode="tel" autocomplete="tel" placeholder="手机或座机" value="' + esc(f.tel || '') + '"><span class="er">请填写正确的手机号或座机号</span></div>' +
    '<div class="fld"><label for="f-co">公司名称</label><input id="f-co" name="co" autocomplete="organization" placeholder="选填" value="' + esc(f.co || '') + '"></div>' +
    '<div class="fld"><label for="f-prod">感兴趣的产品</label><select id="f-prod" name="prod">' + prodOptions(f.prod || (p ? p.id : '')) + '</select></div>' +
    '<div class="fld fld--w"><label for="f-msg">留言内容<i>*</i></label><textarea id="f-msg" name="msg" rows="5" placeholder="说说您要包装的产品、包装方式、每小时产量，有场地尺寸更好">' + esc(msg) + '</textarea><span class="er">请写几句您的需求（至少 5 个字）</span></div></div>' +
    '<div class="form__ft"><button class="btn btn--acc" type="submit">提交留言</button><p>留言只保存在您这台设备上，不会发送出去。</p></div></form>' +
    '<div><div class="cmap">' + A.mapArt() + '</div><div class="route"><h3>来厂看机</h3><ul><li><b>高铁</b>苏州站下车约 40 分钟车程</li><li><b>机场</b>上海虹桥机场约 1.5 小时车程</li><li><b>自驾</b>导航「A 公司」即可</li></ul></div></div></div></div></div>';
}
function bindContact(){
  var f = $('#lyForm'); if (!f) return;
  function val(n){ return (f.elements[n].value || '').trim(); }
  function check(n){
    var v = val(n), ok = true;
    if (n === 'name') ok = v.length >= 1;
    if (n === 'tel') ok = /^(1[3-9]\d{9}|0\d{2,3}-?\d{7,8}|400-?\d{3}-?\d{4})$/.test(v.replace(/\s/g, ''));
    if (n === 'msg') ok = v.length >= 5;
    f.elements[n].closest('.fld').classList.toggle('bad', !ok);
    f.elements[n].setAttribute('aria-invalid', !ok);
    return ok;
  }
  ['name', 'tel', 'msg'].forEach(function(n){
    f.elements[n].addEventListener('blur', function(){ if (val(n)) check(n); });
    f.elements[n].addEventListener('input', function(){ if (f.elements[n].closest('.fld').classList.contains('bad')) check(n); });
  });
  ['name', 'tel', 'co', 'prod', 'msg'].forEach(function(n){ f.elements[n].addEventListener('change', function(){ S.form[n] = f.elements[n].value; }); });
  f.addEventListener('submit', function(e){
    e.preventDefault();
    var bad = ['name', 'tel', 'msg'].filter(function(n){ return !check(n); });
    if (bad.length) { f.elements[bad[0]].focus(); return; }
    var d = new Date(), pad = function(x){ return (x < 10 ? '0' : '') + x; };
    var rec = {no: 'LY' + d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate()) + String(Math.floor(1000 + Math.random() * 9000)), time: d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes()),
      name: val('name'), tel: val('tel'), co: val('co'), prod: val('prod'), msg: val('msg')};
    var all = load('msgs', []); all.unshift(rec); save('msgs', all.slice(0, 20)); save('last', rec);
    S.form = {};
    location.hash = '#/contact/done';
  });
}
function done(){
  var r = load('last', null);
  if (!r) return contact({});
  var p = byId(P, r.prod), pn = p ? p.name + ' ' + p.model : (r.prod === 'line' ? '整线方案' : (r.prod === 'other' ? '其他 / 还没想好' : '未选择'));
  var mask = r.tel.length > 7 ? r.tel.slice(0, 3) + '****' + r.tel.slice(-4) : r.tel;
  return pban('联系我们', 'Contact Us', A.banner(1)) + crumb([['联系我们', '#/contact'], ['留言成功']]) +
    '<div class="page"><div class="wrap"><div class="done"><div class="done__ic">' + I.check + '</div><h1>留言已提交，谢谢您的信任</h1><div class="done__no">留言编号 <b>' + r.no + '</b></div>' +
    '<p>我们会尽快联系您，工作日通常 2 小时内回电。如需加急，请拨打服务热线 ' + CO.tel + '。</p>' +
    '<table class="tbl"><tbody><tr><th>提交时间</th><td>' + r.time + '</td></tr><tr><th>联系人</th><td>' + esc(r.name) + (r.co ? '（' + esc(r.co) + '）' : '') + '</td></tr><tr><th>联系电话</th><td>' + esc(mask) + '</td></tr><tr><th>感兴趣的产品</th><td>' + esc(pn) + '</td></tr><tr><th>留言内容</th><td>' + esc(r.msg) + '</td></tr></tbody></table>' +
    '<p class="done__note">这条留言保存在您这台设备的浏览器里。正式使用时，新留言可以通知到微信或邮箱。</p>' +
    '<div class="done__btns"><a class="btn btn--p" href="#/products">继续看产品</a><a class="btn btn--line" href="#/">返回首页</a></div></div></div></div>';
}

function notFound(){ return '<div class="page"><div class="wrap"><div class="empty"><b>页面不存在</b>可能链接有误。<br><a class="btn btn--p" href="#/">返回首页</a></div></div></div>'; }

/* ---------- 路由 ---------- */
function parse(){
  var h = location.hash.replace(/^#\/?/, ''), q = h.indexOf('?'), path = q > -1 ? h.slice(0, q) : h, params = {};
  if (q > -1) h.slice(q + 1).split('&').forEach(function(kv){ var p = kv.split('='); if (p[0]) params[decodeURIComponent(p[0])] = decodeURIComponent((p[1] || '').replace(/\+/g, ' ')); });
  return {path: path, params: params};
}
function render(){
  var r = parse(), parts = r.path.split('/'), html, bind, title = '';
  var keep = S.keep; S.keep = false;
  if (parts[0] !== 'contact') S.form = {};
  clearInterval(heroT);
  switch (parts[0]) {
    case 'about': html = about(r.params); bind = bindAbout; title = '关于我们'; break;
    case 'products': html = plist(r.params); bind = bindProducts; title = '产品中心'; break;
    case 'product': html = detail(parts[1]); bind = bindDetail; var p = byId(P, parts[1]); title = p ? p.name + ' ' + p.model : '产品'; break;
    case 'industry': html = industry(r.params); bind = bindIndustry; title = '应用行业'; break;
    case 'cases': html = cases(r.params); title = '客户案例'; break;
    case 'case': html = caseDetail(parts[1]); var c = byId(CASES, parts[1]); title = c ? c.title : '客户案例'; break;
    case 'news': html = news(r.params); title = '新闻动态'; break;
    case 'article': html = article(parts[1]); var n = byId(NEWS, parts[1]); title = n ? n.title : '新闻动态'; break;
    case 'contact': if (parts[1] === 'done') { html = done(); title = '留言成功'; } else { html = contact(r.params); bind = bindContact; title = '联系我们'; } break;
    default: html = home(); bind = bindHome;
  }
  var y = window.scrollY;
  shell(r.path);
  $('#app').innerHTML = html + footer();
  document.title = (title ? title + ' - ' : '') + 'A 公司' + (title ? '' : ' - 封箱机 缠绕机 打包机 码垛机');
  window.scrollTo(0, keep ? y : 0);
  if (bind) bind(r.params);
  closeMenu();
}
function closeMenu(){ $('#drawer').classList.remove('on'); $('#scrim').classList.remove('on'); document.body.style.overflow = ''; }
window.addEventListener('hashchange', render);
document.addEventListener('click', function(e){
  var a = e.target.closest('[data-act]');
  if (a && a.dataset.act === 'menu') { $('#drawer').classList.add('on'); $('#scrim').classList.add('on'); document.body.style.overflow = 'hidden'; return; }
  if (a && a.dataset.act === 'menu-x') return closeMenu();
  if (e.target.id === 'scrim') return closeMenu();
  var k = e.target.closest('[data-keep]'); if (k) S.keep = true;
  var l = e.target.closest('a[href^="#"]'); if (l && l.getAttribute('href') === location.hash) { closeMenu(); }
});
document.addEventListener('submit', function(e){
  var f = e.target;
  if (f.matches('[data-search],[data-psearch]')) {
    e.preventDefault();
    var q = (f.elements.q.value || '').trim();
    if (f.matches('[data-psearch]')) S.keep = true;
    location.hash = '#/products' + (q ? '?q=' + encodeURIComponent(q) : '');
  }
});
document.addEventListener('keydown', function(e){ if (e.key === 'Escape') closeMenu(); });
window.addEventListener('scroll', spy, {passive: true});
render();
})();
