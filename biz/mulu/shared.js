/* 栖木整装 · 案例库演示：数据、Excel 读写、二维码（客户端 app/ 和后台 admin/ 共用，数据存在本机浏览器里） */
(function (W) {
  var KEY = 'qm-mulu-demo-v1';
  var DAY = 864e5;

  var CATS = ['新房整装', '老房翻新', '小户型', '大平层 · 别墅', '局部改造'];
  var STYLES = ['现代简约', '奶油风', '原木风', '北欧', '轻奢', '美式', '复古混搭'];
  var DESIGNERS = [
    { id: 'd1', name: '陈一凡', years: 11, tag: '擅长现代、轻奢，大平层做得多' },
    { id: 'd2', name: '林悦', years: 8, tag: '擅长奶油风、小户型收纳' },
    { id: 'd3', name: '周慕白', years: 13, tag: '擅长原木、侘寂，别墅和老房改造' },
    { id: 'd4', name: '许诺', years: 6, tag: '擅长北欧、复古混搭，预算控制细' },
    { id: 'd5', name: '沈清', years: 9, tag: '擅长美式、法式，护墙板和线条' }
  ];
  var STYLE_DESIGNER = { '现代简约': 'd1', '轻奢': 'd1', '奶油风': 'd2', '原木风': 'd3', '北欧': 'd4', '复古混搭': 'd4', '美式': 'd5' };
  var BEDROOM = {
    '现代简约': ['br01', 'br02', 'br03', 'br04', 'br17'], '奶油风': ['br05', 'br07'], '原木风': ['br06', 'br09'],
    '北欧': ['br08', 'br05'], '轻奢': ['br10', 'br11', 'br12'], '美式': ['br13', 'br14'], '复古混搭': ['br15', 'br16']
  };
  var KITCHEN = ['kt01', 'kt03', 'kt09', 'kt06', 'kt02', 'kt10', 'kt05', 'kt11', 'kt04', 'kt07', 'kt08'];
  var BATH = ['ba04', 'ba02', 'ba05', 'ba09', 'ba03', 'ba08', 'ba06', 'ba07', 'ba01'];
  var DINING = ['dn01', 'dn02', 'dn03', 'dn04'];
  var EXTRA_LIVING = { '现代简约': ['lv05', 'lv07', 'lv09'], '复古混搭': ['lv37', 'lv39', 'lv41'] };

  // 材料小样：sw 是色块样式（app 里画成小方块）
  var MAT = {
    floorOak: ['实木复合地板', '北美白橡 · 人字拼', '客厅、卧室', 'oak'],
    floorWalnut: ['实木复合地板', '黑胡桃 · 直铺', '全屋', 'walnut'],
    tileGrey: ['大板瓷砖', '微水泥灰 · 750×1500', '客餐厅', 'concrete'],
    tileCream: ['柔光砖', '奶白 · 600×1200', '客餐厅、厨房', 'cream'],
    paintCream: ['艺术涂料', '奶咖色 · 肌理', '客厅背景墙', 'latte'],
    paintWhite: ['乳胶漆', '暖白 · 哑光', '全屋墙面', 'white'],
    paintGreen: ['乳胶漆', '橄榄绿 · 哑光', '主卧、书房', 'olive'],
    paintDark: ['乳胶漆', '炭黑 · 哑光', '客厅背景墙', 'charcoal'],
    stoneWhite: ['岩板台面', '鱼肚白 · 12mm', '厨房、岛台', 'marble'],
    stoneDark: ['岩板', '劳伦黑金 · 9mm', '电视墙、餐边柜', 'blackmarble'],
    cabinetWhite: ['全屋定制柜', '暖白 · 无把手', '衣柜、玄关柜', 'white'],
    cabinetWood: ['全屋定制柜', '原木色 · 木纹', '衣柜、书柜', 'oak'],
    panelWalnut: ['护墙板', '胡桃木饰面', '卧室床头墙', 'walnut'],
    panelWhite: ['护墙板', '白色线条 · 到顶', '客厅、主卧', 'white'],
    metal: ['金属线条', '拉丝香槟金', '柜门、墙面收口', 'gold'],
    light: ['无主灯', '磁吸轨道灯 · 3000K', '客餐厅', 'black'],
    tap: ['卫浴五金', '枪灰 · 恒温花洒', '卫生间', 'gun'],
    curtain: ['窗帘', '亚麻 · 燕麦色', '全屋', 'linen'],
    rattan: ['软装', '藤编 + 羊毛地毯', '客厅', 'rattan'],
    terrazzo: ['水磨石', '原样保留 · 抛光', '客厅地面', 'terrazzo']
  };
  var STYLE_MAT = {
    '现代简约': ['tileGrey', 'paintWhite', 'stoneWhite', 'cabinetWhite', 'light', 'tap'],
    '奶油风': ['tileCream', 'paintCream', 'stoneWhite', 'cabinetWhite', 'curtain', 'tap'],
    '原木风': ['floorOak', 'cabinetWood', 'paintWhite', 'stoneWhite', 'curtain', 'tap'],
    '北欧': ['floorOak', 'paintWhite', 'paintGreen', 'cabinetWhite', 'curtain'],
    '轻奢': ['stoneDark', 'metal', 'tileGrey', 'panelWalnut', 'light', 'tap'],
    '美式': ['floorWalnut', 'panelWhite', 'paintWhite', 'stoneWhite', 'curtain', 'tap'],
    '复古混搭': ['floorWalnut', 'paintDark', 'rattan', 'panelWalnut', 'stoneWhite']
  };
  var STYLE_WORD = { '现代简约': '现代简约', '奶油风': '奶油风', '原木风': '原木风', '北欧': '北欧风', '轻奢': '轻奢', '美式': '轻美式', '复古混搭': '复古混搭' };

  // 小区, 区, 分类, 风格, 户型, 几室几厅, 面积, 预算(万), 封面, 标题, 工期(天), 完工年月, 视频
  var RAW = [
    ['星澜府', '工业园区', 0, '奶油风', '三居', '三室两厅两卫', 128, 24.6, 'lv11', '给两只猫留了一面墙的家', 78, '2026-09', 'v1'],
    ['湖畔雅苑', '吴中区', 1, '原木风', '两居', '两室一厅一卫', 86, 15.8, 'lv17', '20 年老房拆到见砖，重新长出来', 82, '2026-08'],
    ['青樾里', '姑苏区', 2, '北欧', '一居', '一室一厅一卫', 52, 8.6, 'lv24', '52㎡ 一个人住，客厅放得下投影', 48, '2026-10'],
    ['檀悦府', '高新区', 3, '轻奢', '四居及以上', '四室两厅三卫', 186, 58, 'lv29', '挑高客厅配一盏 3 米吊灯', 120, '2026-07', 'v2'],
    ['金桂园', '相城区', 0, '现代简约', '三居', '三室两厅一卫', 112, 18.9, 'lv01', '预算卡在 19 万的全屋整装', 70, '2026-10'],
    ['滨河壹号', '工业园区', 0, '现代简约', '两居', '两室两厅一卫', 89, 16.2, 'lv03', '黑白灰，但一点也不冷', 65, '2026-06'],
    ['翠庭轩', '吴江区', 1, '美式', '三居', '三室两厅两卫', 136, 29.5, 'lv33', '老三居改成带壁炉的轻美式', 95, '2026-05'],
    ['云锦花园', '姑苏区', 4, '奶油风', '两居', '两室一厅一卫', 78, 6.8, 'lv12', '只动客厅和厨房，15 天住回去', 15, '2026-11'],
    ['望湖苑', '吴中区', 3, '原木风', '复式 / 别墅', '五室三厅四卫', 260, 96, 'lv20', '临湖别墅，大面积用了木和石', 150, '2026-04', 'v3'],
    ['观澜华庭', '高新区', 0, '复古混搭', '三居', '三室两厅两卫', 125, 23.8, 'lv40', '把旅行带回来的东西都挂上墙', 80, '2026-08'],
    ['春晓花园', '相城区', 2, '奶油风', '一居', '一室一厅一卫', 46, 7.9, 'lv10', '46㎡ 做出一个独立衣帽间', 45, '2026-09'],
    ['枫丹名邸', '工业园区', 3, '轻奢', '四居及以上', '四室两厅两卫', 168, 46.5, 'lv31', '大平层，会客厅和家庭厅分开', 110, '2026-06'],
    ['梧桐里', '姑苏区', 1, '复古混搭', '两居', '两室一厅一卫', 72, 13.6, 'lv38', '老公房的拱门和水磨石都留下了', 75, '2026-07'],
    ['玉兰苑', '吴江区', 0, '北欧', '三居', '三室两厅一卫', 105, 17.4, 'lv26', '带娃家庭，地面全换成耐磨木地板', 68, '2026-10'],
    ['时代天悦', '工业园区', 0, '现代简约', '三居', '三室两厅两卫', 118, 21.2, 'lv06', '无主灯 + 隐形门，墙面干干净净', 72, '2026-11'],
    ['晴川雅居', '吴中区', 0, '原木风', '两居', '两室两厅一卫', 92, 16.8, 'lv19', '原木和微水泥，住进去像在度假', 66, '2026-09'],
    ['白鹭湾', '相城区', 3, '美式', '复式 / 别墅', '四室三厅三卫', 220, 72, 'lv34', '三层叠墅，每一层一种用法', 140, '2026-03'],
    ['锦绣华府', '高新区', 0, '轻奢', '三居', '三室两厅两卫', 143, 32.8, 'lv30', '岩板加金属线条，克制的轻奢', 88, '2026-08'],
    ['南苑新村', '姑苏区', 1, '北欧', '两居', '两室一厅一卫', 64, 11.5, 'lv27', '给爸妈翻新的老两居，全屋没门槛', 60, '2026-10'],
    ['沁园', '吴江区', 2, '原木风', '一居', '一室一厅一卫', 58, 9.8, 'lv18', '小一居里一面到顶的书墙', 50, '2026-07'],
    ['东方水岸', '工业园区', 0, '奶油风', '三居', '三室两厅两卫', 132, 25.9, 'lv13', '奶油白加圆弧，全家都说软', 80, '2026-11', 'v4'],
    ['景和苑', '吴中区', 4, '现代简约', '三居', '三室一厅一卫', 98, 5.6, 'kt03', '只翻新厨房和卫生间，20 天完工', 20, '2026-10'],
    ['桃源新村', '相城区', 1, '美式', '三居', '三室一厅一卫', 95, 16.9, 'lv36', '老房换新，灰调的轻美式', 76, '2026-06'],
    ['澜岸', '高新区', 3, '现代简约', '四居及以上', '四室两厅三卫', 198, 52, 'lv08', '大平层留了一整面落地窗', 115, '2026-05'],
    ['静安里', '姑苏区', 2, '奶油风', '两居', '两室一厅一卫', 68, 12.3, 'lv14', '68㎡ 两居，次卧做成多功能房', 55, '2026-08'],
    ['绿洲公寓', '工业园区', 2, '现代简约', '一居', '一室一厅一卫', 42, 6.9, 'lv04', '42㎡ 小公寓，自住出租都合适', 40, '2026-09'],
    ['宸园', '吴中区', 0, '原木风', '三居', '三室两厅两卫', 126, 22.4, 'lv21', '原木色柜子做满，收纳翻一倍', 78, '2026-07'],
    ['御湖湾', '吴江区', 3, '复古混搭', '复式 / 别墅', '四室两厅三卫', 210, 64, 'lv43', '深色墙面的中古大宅', 130, '2026-04'],
    ['岚山苑', '相城区', 0, '北欧', '两居', '两室两厅一卫', 87, 14.6, 'lv25', '15 万以内的北欧两居', 62, '2026-11'],
    ['紫荆苑', '高新区', 1, '现代简约', '三居', '三室两厅一卫', 108, 19.8, 'lv02', '90 年代户型，重新划分动线', 85, '2026-06'],
    ['棠樾府', '工业园区', 0, '轻奢', '三居', '三室两厅两卫', 139, 34.5, 'lv32', '双层挑空的轻奢复式', 92, '2026-09'],
    ['花溪苑', '吴中区', 4, '原木风', '两居', '两室一厅一卫', 80, 4.8, 'lv22', '不拆不砸，软装改造两周完工', 14, '2026-11'],
    ['杏林苑', '姑苏区', 1, '奶油风', '三居', '三室一厅一卫', 102, 17.2, 'lv16', '老房翻新也能做奶油风', 80, '2026-05'],
    ['翡翠湾', '吴江区', 0, '复古混搭', '两居', '两室两厅一卫', 96, 17.9, 'lv42', '红地毯和藤编，热热闹闹的家', 70, '2026-10'],
    ['松鹤园', '相城区', 0, '美式', '三居', '三室两厅两卫', 130, 26.6, 'lv35', '经典轻美式，护墙板做到顶', 86, '2026-07'],
    ['长桥新苑', '高新区', 2, '北欧', '一居', '一室一厅一卫', 55, 8.2, 'lv28', '55㎡ 带阳台书房的北欧小屋', 46, '2026-08'],
    ['归云府', '工业园区', 3, '奶油风', '复式 / 别墅', '五室三厅四卫', 245, 82, 'lv15', '白色别墅，客厅挑高 6 米', 145, '2026-06'],
    ['和风苑', '吴中区', 0, '原木风', '三居', '三室两厅一卫', 115, 19.6, 'lv23', '侘寂原木，一屋子安静', 74, '2026-10']
  ];
  var DESC = {
    '现代简约': '墙面不做多余造型，靠柜体和灯光把层次做出来。收纳全部藏进墙里，台面上什么都不用放。',
    '奶油风': '大面积暖白和奶咖色，转角做成圆弧，灯光用 3000K 的暖色。看着软，用的材料都是好打理的。',
    '原木风': '木色从地面一直延伸到柜体，墙面留白。窗边做了一排矮柜，坐着晒太阳刚好。',
    '北欧': '浅木地板、白墙，局部用一点颜色提亮。家具都选了好挪动的，以后孩子长大换布局也方便。',
    '轻奢': '用岩板和金属线条收口，颜色控制在三种以内。灯光分了会客、观影、夜灯三档。',
    '美式': '护墙板和线条做到顶，地板用深色胡桃木。厨房做了 U 型操作台，一家人能同时下厨。',
    '复古混搭': '深色墙面压住空间，家具新旧混着摆。保留了原来的几样老物件，重新上漆以后成了家里的主角。'
  };
  var HL = {
    '现代简约': ['隐形门和墙面齐平', '电视墙整面收纳', '全屋无主灯'], '奶油风': ['弧形门洞和吊顶', '全屋暖光 3000K', '猫爬架嵌进墙里'],
    '原木风': ['窗边整排卧榻', '木饰面从地面延伸到柜', '微水泥卫生间'], '北欧': ['耐磨木地板全屋铺', '儿童房留了涂鸦墙', '活动家具好换布局'],
    '轻奢': ['岩板电视墙一整块', '香槟金线条收口', '三档灯光场景'], '美式': ['护墙板做到顶', 'U 型厨房', '壁炉做成装饰柜'],
    '复古混搭': ['保留原有拱门', '深色背景墙', '老家具翻新重用']
  };
  var LEADS = [
    ['张女士', '138****2716', 'visit', 0, 128, '20–35万', '新房 12 月底交房，想年后开工', 'new', 0.08],
    ['王先生', '139****0583', 'quote', 4, 112, '10–20万', '想要和这套差不多的，能不能控制在 18 万', 'new', 0.3],
    ['李女士', '135****6620', 'wx', 2, 52, '10万以内', '一居室，先加微信发户型图', 'new', 0.6],
    ['陈先生', '186****9035', 'visit', 8, 240, '35万以上', '别墅，周末才有空量房', 'new', 1.2],
    ['周女士', '137****4471', 'quote', 18, 64, '10–20万', '给父母装的，卫生间要防滑、要扶手', 'new', 1.7],
    ['刘先生', '150****3389', 'visit', 13, 108, '10–20万', '', 'contacted', 2.1],
    ['吴女士', '189****7012', 'quote', 20, 132, '20–35万', '喜欢这个颜色，柜子想多做一些', 'contacted', 2.6],
    ['徐先生', '133****5248', 'wx', 9, 125, '20–35万', '', 'contacted', 3.2],
    ['孙女士', '158****9916', 'visit', 1, 86, '10–20万', '老房子 20 年了，水电要全换', 'contacted', 3.9],
    ['朱先生', '177****0427', 'quote', 3, 186, '35万以上', '想看下这套的报价明细', 'contacted', 4.4],
    ['马女士', '136****8853', 'visit', 24, 68, '10–20万', '次卧想做成书房 + 客房', 'deal', 5.1],
    ['胡先生', '152****3374', 'wx', 5, 89, '10–20万', '', 'contacted', 5.8],
    ['郭女士', '187****6209', 'visit', 10, 46, '10万以内', '小户型，收纳是第一位', 'deal', 6.4],
    ['何先生', '139****1150', 'quote', 26, 126, '20–35万', '', 'contacted', 7.2],
    ['高女士', '135****7741', 'visit', 14, 118, '20–35万', '想做无主灯，担心不够亮', 'deal', 8.1],
    ['林先生', '138****4092', 'wx', 6, 136, '20–35万', '护墙板贵不贵', 'contacted', 8.9],
    ['罗女士', '151****6618', 'visit', 31, 80, '10万以内', '只想换软装，不想拆', 'deal', 9.6],
    ['郑先生', '188****2205', 'quote', 23, 198, '35万以上', '', 'contacted', 10.4],
    ['梁女士', '134****8890', 'visit', 15, 92, '10–20万', '原木风会不会显旧', 'deal', 11.5],
    ['宋先生', '159****3317', 'wx', 7, 78, '10万以内', '', 'contacted', 12.8],
    ['唐女士', '182****5524', 'visit', 33, 96, '10–20万', '喜欢地毯那个颜色', 'contacted', 13.6],
    ['冯先生', '136****0049', 'quote', 0, 128, '20–35万', '', 'deal', 14.7]
  ];
  var KIND = { visit: '预约量房', quote: '询价', wx: '加客服' };
  var STATUS = { 'new': '新线索', contacted: '已联系', deal: '已成交' };

  function rng(seed) { return function () { seed |= 0; seed = seed + 0x6D2B79F5 | 0; var t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

  function defaultCfg() {
    return {
      brand: '栖木整装', slogan: '一屋一方案 · 落地实景', city: '苏州', wx: 'qimu-kefu', reply: '30 分钟',
      cats: CATS.slice(),
      filters: [
        { id: 'style', name: '风格', field: 'style', on: true, opts: STYLES.map(function (s) { return { label: s }; }) },
        { id: 'layout', name: '户型', field: 'layout', on: true, opts: ['一居', '两居', '三居', '四居及以上', '复式 / 别墅'].map(function (s) { return { label: s }; }) },
        { id: 'area', name: '面积', field: 'area', range: true, on: true, opts: [
          { label: '60㎡以下', min: 0, max: 60 }, { label: '60–90㎡', min: 60, max: 90 }, { label: '90–120㎡', min: 90, max: 120 },
          { label: '120–150㎡', min: 120, max: 150 }, { label: '150㎡以上', min: 150, max: 99999 }] },
        { id: 'budget', name: '预算', field: 'budget', range: true, on: true, opts: [
          { label: '10万以内', min: 0, max: 10 }, { label: '10–20万', min: 10, max: 20 }, { label: '20–35万', min: 20, max: 35 },
          { label: '35万以上', min: 35, max: 99999 }] }
      ],
      fields: { layoutDesc: true, area: true, style: true, budget: true, community: true, designer: true, duration: true, done: true },
      actions: { visit: true, quote: true, wx: true }
    };
  }

  function seed() {
    var r = rng(20261202), now = Date.now();
    var bi = {}, ki = 0, bai = 0, di = 0, xi = {};
    var cases = RAW.map(function (a, i) {
      var style = a[3], area = a[6];
      var imgs = [{ k: a[8], room: a[8].indexOf('kt') === 0 ? '厨房' : '客厅' }];
      if (a[2] === 4 && a[8].indexOf('kt') === 0) {
        imgs.push({ k: KITCHEN[(ki++) % KITCHEN.length], room: '厨房' }, { k: BATH[(bai++) % BATH.length], room: '卫生间' }, { k: BATH[(bai++) % BATH.length], room: '卫生间' });
      } else {
        if (area >= 85 && EXTRA_LIVING[style]) { xi[style] = (xi[style] || 0); imgs.push({ k: EXTRA_LIVING[style][xi[style]++ % 3], room: '客厅' }); }
        if (area >= 100) imgs.push({ k: DINING[(di++) % DINING.length], room: '餐厅' });
        var bl = BEDROOM[style]; bi[style] = bi[style] || 0;
        imgs.push({ k: bl[bi[style]++ % bl.length], room: '主卧' });
        if (a[4] !== '一居' && a[4] !== '两居' && r() < .5) imgs.push({ k: 'br18', room: '儿童房' });
        imgs.push({ k: KITCHEN[(ki++) % KITCHEN.length], room: '厨房' });
        imgs.push({ k: BATH[(bai++) % BATH.length], room: '卫生间' });
        if (area >= 150) imgs.push({ k: 'st01', room: '书房' }, { k: a[4] === '复式 / 别墅' ? 'en02' : 'en01', room: a[4] === '复式 / 别墅' ? '楼梯' : '玄关' });
      }
      var views = Math.round(180 + r() * 2600 + (a[7] > 30 ? 600 : 0));
      return {
        id: 'c' + (i + 1), code: 'QM-' + (2401 + i), title: a[9], cat: CATS[a[2]], style: style, layout: a[4], layoutDesc: a[5],
        area: area, budget: a[7], community: a[0], district: a[1], designer: STYLE_DESIGNER[style], duration: a[10], done: a[11],
        imgs: imgs, video: a[12] || '', desc: DESC[style], hl: HL[style].slice(), mats: STYLE_MAT[style].slice(),
        status: (i === 29 || i === 35) ? 'off' : 'on', sort: i + 1, views: views, favs: Math.round(views * (0.06 + r() * 0.08)),
        featured: [0, 3, 8, 20].indexOf(i) >= 0, created: now - (RAW.length - i) * 2.3 * DAY
      };
    });
    var leads = LEADS.map(function (l, i) {
      return { id: 'L' + (1000 + LEADS.length - i), name: l[0], phone: l[1], kind: l[2], caseId: 'c' + (l[3] + 1), area: l[4], budget: l[5], note: l[6],
        status: l[7], time: now - l[8] * DAY - Math.round(r() * 3) * 36e5, from: i % 3 === 1 ? '分享卡片' : '小程序', owner: i % 2 ? '小周' : '小林' };
    });
    return { v: 1, cfg: defaultCfg(), cases: cases, leads: leads };
  }

  var mem = null;
  function load() {
    if (mem) return mem;
    try { var s = localStorage.getItem(KEY); if (s) { mem = JSON.parse(s); if (mem && mem.v === 1) return mem; } } catch (e) {}
    mem = seed(); save(mem); return mem;
  }
  function save(db) { mem = db; try { localStorage.setItem(KEY, JSON.stringify(db)); return true; } catch (e) { return false; } }
  function reset() {
    try {
      var del = [];
      for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); if (k && k.indexOf(KEY) === 0) del.push(k); }
      del.forEach(function (k) { localStorage.removeItem(k); });
    } catch (e) {}
    mem = null; return load();
  }
  function onChange(fn) { W.addEventListener('storage', function (e) { if (e.key === KEY) { mem = null; fn(load()); } }); }
  function me() { try { return JSON.parse(localStorage.getItem(KEY + '-me')) || { favs: [], leads: [] }; } catch (e) { return { favs: [], leads: [] }; } }
  function saveMe(m) { try { localStorage.setItem(KEY + '-me', JSON.stringify(m)); } catch (e) {} }

  // 图片：内置图在 ../img/，后台上传的存成 dataURL（键 up_xxx）
  function src(k, small) {
    if (!k) return '';
    if (k.indexOf('up_') === 0) { try { return localStorage.getItem(KEY + '-img-' + k) || ''; } catch (e) { return ''; } }
    return '../img/' + (small ? 's/' : '') + k + '.webp';
  }
  function putImg(dataUrl) {
    var k = 'up_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    try { localStorage.setItem(KEY + '-img-' + k, dataUrl); return k; } catch (e) { return null; }
  }
  function find(db, id) { for (var i = 0; i < db.cases.length; i++) if (db.cases[i].id === id) return db.cases[i]; return null; }
  function designer(id) { for (var i = 0; i < DESIGNERS.length; i++) if (DESIGNERS[i].id === id) return DESIGNERS[i]; return { id: id, name: id || '—', years: 0, tag: '' }; }
  function mat(k) { var m = MAT[k]; return m ? { name: m[0], spec: m[1], where: m[2], sw: m[3] } : { name: k, spec: '', where: '', sw: 'white' }; }
  function match(c, f, picked) {
    if (!picked || !picked.length) return true;
    for (var i = 0; i < picked.length; i++) {
      var o = f.opts[picked[i]]; if (!o) continue;
      if (f.range) { var v = +c[f.field]; if (v >= o.min && v < o.max) return true; }
      else if (c[f.field] === o.label) return true;
    }
    return false;
  }
  function money(w) { return (Math.round(w * 10) / 10) + ' 万'; }
  function ago(t) {
    var d = Date.now() - t;
    if (d < 6e4) return '刚刚'; if (d < 36e5) return Math.floor(d / 6e4) + ' 分钟前'; if (d < DAY) return Math.floor(d / 36e5) + ' 小时前';
    if (d < 7 * DAY) return Math.floor(d / DAY) + ' 天前';
    var x = new Date(t); return (x.getMonth() + 1) + '月' + x.getDate() + '日';
  }
  function stamp(t) { var x = new Date(t); function p(n) { return n < 10 ? '0' + n : n; } return x.getFullYear() + '-' + p(x.getMonth() + 1) + '-' + p(x.getDate()) + ' ' + p(x.getHours()) + ':' + p(x.getMinutes()); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  /* ---------- Excel：写 xlsx（不压缩的 zip）、读 xlsx / csv ---------- */
  var CRC = (function () { var t = [], c; for (var n = 0; n < 256; n++) { c = n; for (var k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  function crc32(u) { var c = 0xFFFFFFFF; for (var i = 0; i < u.length; i++) c = CRC[(c ^ u[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
  function utf8(s) { return new TextEncoder().encode(s); }
  function zip(files) { // files: [{name, data(string)}] → Uint8Array
    var parts = [], cen = [], off = 0;
    function u16(a, v) { a.push(v & 255, v >>> 8 & 255); } function u32(a, v) { a.push(v & 255, v >>> 8 & 255, v >>> 16 & 255, v >>> 24 & 255); }
    files.forEach(function (f) {
      var nm = utf8(f.name), d = utf8(f.data), crc = crc32(d), h = [];
      u32(h, 0x04034b50); u16(h, 20); u16(h, 0x0800); u16(h, 0); u16(h, 0); u16(h, 0x5821); u32(h, crc); u32(h, d.length); u32(h, d.length); u16(h, nm.length); u16(h, 0);
      var c = []; u32(c, 0x02014b50); u16(c, 20); u16(c, 20); u16(c, 0x0800); u16(c, 0); u16(c, 0); u16(c, 0x5821); u32(c, crc); u32(c, d.length); u32(c, d.length);
      u16(c, nm.length); u16(c, 0); u16(c, 0); u16(c, 0); u16(c, 0); u32(c, 0); u32(c, off);
      parts.push(new Uint8Array(h), nm, d); cen.push(new Uint8Array(c), nm); off += h.length + nm.length + d.length;
    });
    var cl = 0; cen.forEach(function (p) { cl += p.length; });
    var e = []; u32(e, 0x06054b50); u16(e, 0); u16(e, 0); u16(e, files.length); u16(e, files.length); u32(e, cl); u32(e, off); u16(e, 0);
    var all = parts.concat(cen, [new Uint8Array(e)]), n = 0; all.forEach(function (p) { n += p.length; });
    var out = new Uint8Array(n), o = 0; all.forEach(function (p) { out.set(p, o); o += p.length; }); return out;
  }
  function xesc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, ''); }
  function colName(i) { var s = ''; i++; while (i) { var m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); } return s; }
  function sheetXml(rows, widths) {
    var x = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
      '<sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>';
    if (widths) x += '<cols>' + widths.map(function (w, i) { return '<col min="' + (i + 1) + '" max="' + (i + 1) + '" width="' + w + '" customWidth="1"/>'; }).join('') + '</cols>';
    x += '<sheetData>';
    rows.forEach(function (r, ri) {
      x += '<row r="' + (ri + 1) + '">';
      r.forEach(function (v, ci) {
        if (v === '' || v == null) return;
        var ref = colName(ci) + (ri + 1), s = ri === 0 ? ' s="1"' : ' s="2"';
        if (typeof v === 'number' && isFinite(v)) x += '<c r="' + ref + '"' + s + '><v>' + v + '</v></c>';
        else x += '<c r="' + ref + '"' + s + ' t="inlineStr"><is><t xml:space="preserve">' + xesc(v) + '</t></is></c>';
      });
      x += '</row>';
    });
    return x + '</sheetData></worksheet>';
  }
  function xlsx(sheets) { // sheets: [{name, rows, widths}] → Blob
    var ns = 'http://schemas.openxmlformats.org/', files = [];
    files.push({ name: '[Content_Types].xml', data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="' + ns + 'package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>' +
      sheets.map(function (s, i) { return '<Override PartName="/xl/worksheets/sheet' + (i + 1) + '.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>'; }).join('') + '</Types>' });
    files.push({ name: '_rels/.rels', data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="' + ns + 'package/2006/relationships"><Relationship Id="rId1" Type="' + ns + 'officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>' });
    files.push({ name: 'xl/workbook.xml', data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="' + ns + 'spreadsheetml/2006/main" xmlns:r="' + ns + 'officeDocument/2006/relationships"><sheets>' +
      sheets.map(function (s, i) { return '<sheet name="' + xesc(s.name) + '" sheetId="' + (i + 1) + '" r:id="rId' + (i + 1) + '"/>'; }).join('') + '</sheets></workbook>' });
    files.push({ name: 'xl/_rels/workbook.xml.rels', data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="' + ns + 'package/2006/relationships">' +
      sheets.map(function (s, i) { return '<Relationship Id="rId' + (i + 1) + '" Type="' + ns + 'officeDocument/2006/relationships/worksheet" Target="worksheets/sheet' + (i + 1) + '.xml"/>'; }).join('') +
      '<Relationship Id="rId' + (sheets.length + 1) + '" Type="' + ns + 'officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>' });
    files.push({ name: 'xl/styles.xml', data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="' + ns + 'spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><name val="等线"/></font><font><b/><sz val="11"/><name val="等线"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFF1EBE2"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="3"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>' });
    sheets.forEach(function (s, i) { files.push({ name: 'xl/worksheets/sheet' + (i + 1) + '.xml', data: sheetXml(s.rows, s.widths) }); });
    return new Blob([zip(files)], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  }
  function download(blob, name) {
    var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
  }

  // 解压（deflate），读 Excel 存的 xlsx 用
  var LB = [3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258];
  var LE = [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0];
  var DB = [1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537, 2049, 3073, 4097, 6145, 8193, 12289, 16385, 24577];
  var DE = [0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 13, 13];
  function inflate(d) {
    var p = 0, bb = 0, bc = 0, out = [];
    function bits(n) { while (bc < n) { if (p >= d.length) throw new Error('数据不完整'); bb |= d[p++] << bc; bc += 8; } var v = bb & ((1 << n) - 1); bb >>>= n; bc -= n; return v; }
    function build(lens, n) {
      var cnt = new Uint16Array(16), sym = new Uint16Array(n), offs = new Uint16Array(16), i;
      for (i = 0; i < n; i++) cnt[lens[i]]++; cnt[0] = 0;
      for (i = 1; i < 16; i++) offs[i] = offs[i - 1] + cnt[i - 1];
      for (i = 0; i < n; i++) if (lens[i]) sym[offs[lens[i]]++] = i;
      return { cnt: cnt, sym: sym };
    }
    function dec(h) { var code = 0, first = 0, idx = 0; for (var len = 1; len < 16; len++) { code |= bits(1); var c = h.cnt[len]; if (code - c < first) return h.sym[idx + code - first]; idx += c; first += c; first <<= 1; code <<= 1; } throw new Error('解压出错'); }
    var last, i;
    do {
      last = bits(1); var type = bits(2);
      if (type === 0) { bb = 0; bc = 0; var len = d[p] | d[p + 1] << 8; p += 4; for (i = 0; i < len; i++) out.push(d[p++]); continue; }
      var lh, dh, lens;
      if (type === 1) {
        lens = []; for (i = 0; i < 288; i++) lens.push(i < 144 ? 8 : i < 256 ? 9 : i < 280 ? 7 : 8); lh = build(lens, 288);
        lens = []; for (i = 0; i < 30; i++) lens.push(5); dh = build(lens, 30);
      } else if (type === 2) {
        var nl = bits(5) + 257, nd = bits(5) + 1, nc = bits(4) + 4, ord = [16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15], cl = [];
        for (i = 0; i < 19; i++) cl.push(0); for (i = 0; i < nc; i++) cl[ord[i]] = bits(3);
        var ch = build(cl, 19); lens = [];
        while (lens.length < nl + nd) {
          var s = dec(ch), r, v = 0;
          if (s < 16) { lens.push(s); continue; }
          if (s === 16) { v = lens[lens.length - 1]; r = 3 + bits(2); } else if (s === 17) r = 3 + bits(3); else r = 11 + bits(7);
          while (r--) lens.push(v);
        }
        lh = build(lens.slice(0, nl), nl); dh = build(lens.slice(nl), nd);
      } else throw new Error('解压出错');
      for (;;) {
        var sy = dec(lh);
        if (sy < 256) out.push(sy);
        else if (sy === 256) break;
        else { sy -= 257; var l = LB[sy] + bits(LE[sy]), ds = dec(dh), dist = DB[ds] + bits(DE[ds]), st = out.length - dist; for (i = 0; i < l; i++) out.push(out[st + i]); }
      }
    } while (!last);
    return new Uint8Array(out);
  }
  function unzip(u) {
    function r16(o) { return u[o] | u[o + 1] << 8; } function r32(o) { return (u[o] | u[o + 1] << 8 | u[o + 2] << 16 | u[o + 3] << 24) >>> 0; }
    var e = u.length - 22; while (e >= 0 && r32(e) !== 0x06054b50) e--;
    if (e < 0) throw new Error('不是 xlsx 文件');
    var n = r16(e + 10), o = r32(e + 16), files = {};
    for (var i = 0; i < n; i++) {
      var method = r16(o + 10), csz = r32(o + 20), nl = r16(o + 28), xl = r16(o + 30), cl = r16(o + 32), lo = r32(o + 42);
      var name = new TextDecoder().decode(u.subarray(o + 46, o + 46 + nl));
      var ds = lo + 30 + r16(lo + 26) + r16(lo + 28), raw = u.subarray(ds, ds + csz);
      files[name] = { m: method, raw: raw }; o += 46 + nl + xl + cl;
    }
    return function (name) { var f = files[name]; if (!f) return null; var b = f.m === 0 ? f.raw : inflate(f.raw); return new TextDecoder().decode(b); };
  }
  function readXlsx(buf) {
    var get = unzip(new Uint8Array(buf)), P = new DOMParser();
    var ss = [], sx = get('xl/sharedStrings.xml');
    if (sx) { var si = P.parseFromString(sx, 'application/xml').getElementsByTagName('si'); for (var i = 0; i < si.length; i++) { var ts = si[i].getElementsByTagName('t'), t = ''; for (var j = 0; j < ts.length; j++) if (ts[j].parentNode.nodeName !== 'rPh') t += ts[j].textContent; ss.push(t); } }
    var path = 'xl/worksheets/sheet1.xml', wb = get('xl/workbook.xml'), rels = get('xl/_rels/workbook.xml.rels');
    if (wb && rels) {
      var sh = P.parseFromString(wb, 'application/xml').getElementsByTagName('sheet')[0];
      var rid = sh && (sh.getAttribute('r:id') || sh.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'id'));
      var rl = P.parseFromString(rels, 'application/xml').getElementsByTagName('Relationship');
      for (var k = 0; k < rl.length; k++) if (rl[k].getAttribute('Id') === rid) { var tg = rl[k].getAttribute('Target'); path = tg.charAt(0) === '/' ? tg.slice(1) : 'xl/' + tg; }
    }
    var x = get(path); if (!x) throw new Error('没读到工作表');
    var rows = [], rs = P.parseFromString(x, 'application/xml').getElementsByTagName('row');
    for (var a = 0; a < rs.length; a++) {
      var row = [], cs = rs[a].getElementsByTagName('c');
      for (var b = 0; b < cs.length; b++) {
        var c = cs[b], ref = c.getAttribute('r') || '', col = 0, m = ref.match(/^[A-Z]+/);
        if (m) { for (var q = 0; q < m[0].length; q++) col = col * 26 + m[0].charCodeAt(q) - 64; col--; } else col = row.length;
        var tp = c.getAttribute('t'), v = c.getElementsByTagName('v')[0], val = '';
        if (tp === 's') val = ss[+v.textContent] || '';
        else if (tp === 'inlineStr') { var it = c.getElementsByTagName('t'); for (var z = 0; z < it.length; z++) val += it[z].textContent; }
        else if (v) val = v.textContent;
        while (row.length < col) row.push(''); row[col] = val;
      }
      var rn = +rs[a].getAttribute('r') || rows.length + 1; while (rows.length < rn - 1) rows.push([]); rows.push(row);
    }
    return rows;
  }
  function readCsv(buf) {
    var u = new Uint8Array(buf), t = new TextDecoder('utf-8').decode(u);
    if (t.indexOf('�') >= 0) { try { t = new TextDecoder('gbk').decode(u); } catch (e) {} }
    t = t.replace(/^﻿/, '');
    var rows = [], row = [], f = '', q = false;
    for (var i = 0; i < t.length; i++) {
      var ch = t.charAt(i);
      if (q) { if (ch === '"') { if (t.charAt(i + 1) === '"') { f += '"'; i++; } else q = false; } else f += ch; }
      else if (ch === '"') q = true; else if (ch === ',') { row.push(f); f = ''; }
      else if (ch === '\n' || ch === '\r') { if (ch === '\r' && t.charAt(i + 1) === '\n') i++; row.push(f); rows.push(row); row = []; f = ''; }
      else f += ch;
    }
    if (f || row.length) { row.push(f); rows.push(row); }
    return rows;
  }
  function readTable(file) {
    return new Promise(function (ok, no) {
      var fr = new FileReader();
      fr.onload = function () { try { ok(/\.csv$/i.test(file.name) ? readCsv(fr.result) : readXlsx(fr.result)); } catch (e) { no(e); } };
      fr.onerror = function () { no(new Error('文件读不出来')); };
      fr.readAsArrayBuffer(file);
    });
  }

  /* ---------- 二维码（字节模式，纠错 M，版本 1–10） ---------- */
  var QR = (function () {
    var EXP = [], LOG = [], x = 1, i;
    for (i = 0; i < 255; i++) { EXP[i] = x; LOG[x] = i; x <<= 1; if (x & 256) x ^= 0x11d; }
    for (i = 255; i < 512; i++) EXP[i] = EXP[i - 255];
    function mul(a, b) { return a && b ? EXP[LOG[a] + LOG[b]] : 0; }
    function ecc(data, n) {
      var g = [1], j;
      for (i = 0; i < n; i++) { var q = []; for (j = 0; j <= g.length; j++) q.push(0); for (j = 0; j < g.length; j++) { q[j] ^= g[j]; q[j + 1] ^= mul(g[j], EXP[i]); } g = q; }
      var r = data.slice(); for (j = 0; j < n; j++) r.push(0);
      for (var a = 0; a < data.length; a++) { var c = r[a]; if (c) for (j = 0; j < g.length; j++) r[a + j] ^= mul(g[j], c); }
      return r.slice(data.length);
    }
    var T = [null, [10, [[1, 16]]], [16, [[1, 28]]], [26, [[1, 44]]], [18, [[2, 32]]], [24, [[2, 43]]], [16, [[4, 27]]], [18, [[4, 31]]], [22, [[2, 38], [2, 39]]], [22, [[3, 36], [2, 37]]], [26, [[4, 43], [1, 44]]]];
    var AL = [null, [], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34], [6, 22, 38], [6, 24, 42], [6, 26, 46], [6, 28, 50]];
    function make(text) {
      var bytes = Array.prototype.slice.call(utf8(text)), v, cap;
      for (v = 1; v <= 10; v++) { cap = 0; T[v][1].forEach(function (b) { cap += b[0] * b[1]; }); if (4 + (v < 10 ? 8 : 16) + bytes.length * 8 <= cap * 8) break; }
      if (v > 10) throw new Error('链接太长');
      var bits = [];
      function put(val, n) { for (var k = n - 1; k >= 0; k--) bits.push(val >>> k & 1); }
      put(4, 4); put(bytes.length, v < 10 ? 8 : 16); bytes.forEach(function (b) { put(b, 8); });
      put(0, Math.min(4, cap * 8 - bits.length)); while (bits.length % 8) bits.push(0);
      var data = []; for (i = 0; i < bits.length; i += 8) { var b = 0; for (var k = 0; k < 8; k++) b = b << 1 | bits[i + k]; data.push(b); }
      for (var pad = 0xEC; data.length < cap; pad ^= 0xEC ^ 0x11) data.push(pad);
      var blocks = [], ecs = [], o = 0;
      T[v][1].forEach(function (g) { for (var n = 0; n < g[0]; n++) { var blk = data.slice(o, o + g[1]); o += g[1]; blocks.push(blk); ecs.push(ecc(blk, T[v][0])); } });
      var cw = [], mx = 0; blocks.forEach(function (bk) { mx = Math.max(mx, bk.length); });
      for (i = 0; i < mx; i++) blocks.forEach(function (bk) { if (i < bk.length) cw.push(bk[i]); });
      for (i = 0; i < T[v][0]; i++) ecs.forEach(function (e) { cw.push(e[i]); });
      var size = 17 + 4 * v, M = [], F = [], y, xx;
      for (y = 0; y < size; y++) { M.push([]); F.push([]); for (xx = 0; xx < size; xx++) { M[y].push(false); F[y].push(false); } }
      function set(cx, cy, d) { M[cy][cx] = d; F[cy][cx] = true; }
      for (i = 0; i < size; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
      [[3, 3], [size - 4, 3], [3, size - 4]].forEach(function (c) {
        for (var dy = -4; dy <= 4; dy++) for (var dx = -4; dx <= 4; dx++) {
          var px = c[0] + dx, py = c[1] + dy; if (px < 0 || py < 0 || px >= size || py >= size) continue;
          var dist = Math.max(Math.abs(dx), Math.abs(dy)); set(px, py, dist !== 2 && dist !== 4);
        }
      });
      var al = AL[v], na = al.length;
      for (i = 0; i < na; i++) for (var j = 0; j < na; j++) {
        if ((i === 0 && j === 0) || (i === 0 && j === na - 1) || (i === na - 1 && j === 0)) continue;
        for (var ay = -2; ay <= 2; ay++) for (var ax = -2; ax <= 2; ax++) set(al[i] + ax, al[j] + ay, Math.max(Math.abs(ax), Math.abs(ay)) !== 1);
      }
      function fmt(mask) {
        var d = mask, rem = d; for (var k = 0; k < 10; k++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
        var bs = (d << 10 | rem) ^ 0x5412;
        function g(n) { return (bs >>> n & 1) !== 0; }
        for (k = 0; k <= 5; k++) set(8, k, g(k));
        set(8, 7, g(6)); set(8, 8, g(7)); set(7, 8, g(8));
        for (k = 9; k < 15; k++) set(14 - k, 8, g(k));
        for (k = 0; k < 8; k++) set(size - 1 - k, 8, g(k));
        for (k = 8; k < 15; k++) set(8, size - 15 + k, g(k));
        set(8, size - 8, true);
      }
      fmt(0);
      if (v >= 7) {
        var rem = v; for (i = 0; i < 12; i++) rem = (rem << 1) ^ ((rem >>> 11) * 0x1F25);
        var vb = v << 12 | rem;
        for (i = 0; i < 18; i++) { var bit = (vb >>> i & 1) !== 0, a2 = size - 11 + i % 3, b2 = Math.floor(i / 3); set(a2, b2, bit); set(b2, a2, bit); }
      }
      var bi = 0;
      for (var right = size - 1; right >= 1; right -= 2) {
        if (right === 6) right = 5;
        for (var vert = 0; vert < size; vert++) for (var jj = 0; jj < 2; jj++) {
          var cx = right - jj, up = ((right + 1) & 2) === 0, cy = up ? size - 1 - vert : vert;
          if (!F[cy][cx] && bi < cw.length * 8) { M[cy][cx] = (cw[bi >>> 3] >>> (7 - (bi & 7)) & 1) !== 0; bi++; }
        }
      }
      var MASKS = [function (x, y) { return (x + y) % 2 === 0; }, function (x, y) { return y % 2 === 0; }, function (x) { return x % 3 === 0; }, function (x, y) { return (x + y) % 3 === 0; },
        function (x, y) { return (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0; }, function (x, y) { return x * y % 2 + x * y % 3 === 0; },
        function (x, y) { return (x * y % 2 + x * y % 3) % 2 === 0; }, function (x, y) { return ((x + y) % 2 + x * y % 3) % 2 === 0; }];
      function apply(m) { for (var yy = 0; yy < size; yy++) for (var x3 = 0; x3 < size; x3++) if (!F[yy][x3] && MASKS[m](x3, yy)) M[yy][x3] = !M[yy][x3]; }
      function penalty() {
        var s = 0, yy, x3, run, dark = 0;
        for (yy = 0; yy < size; yy++) {
          run = 1; for (x3 = 1; x3 < size; x3++) { if (M[yy][x3] === M[yy][x3 - 1]) { run++; if (run === 5) s += 3; else if (run > 5) s++; } else run = 1; }
          run = 1; for (x3 = 1; x3 < size; x3++) { if (M[x3][yy] === M[x3 - 1][yy]) { run++; if (run === 5) s += 3; else if (run > 5) s++; } else run = 1; }
        }
        for (yy = 0; yy < size - 1; yy++) for (x3 = 0; x3 < size - 1; x3++) { var c = M[yy][x3]; if (c === M[yy][x3 + 1] && c === M[yy + 1][x3] && c === M[yy + 1][x3 + 1]) s += 3; }
        var pat = [true, false, true, true, true, false, true];
        for (yy = 0; yy < size; yy++) for (x3 = 0; x3 + 7 <= size; x3++) {
          var h = true, vv = true; for (var k = 0; k < 7; k++) { if (M[yy][x3 + k] !== pat[k]) h = false; if (M[x3 + k][yy] !== pat[k]) vv = false; }
          if (h) s += 40; if (vv) s += 40;
        }
        for (yy = 0; yy < size; yy++) for (x3 = 0; x3 < size; x3++) if (M[yy][x3]) dark++;
        return s + Math.floor(Math.abs(dark * 20 - size * size * 10) / (size * size)) * 10;
      }
      var best = 0, bp = 1e9;
      for (var m = 0; m < 8; m++) { apply(m); fmt(m); var pn = penalty(); if (pn < bp) { bp = pn; best = m; } apply(m); }
      apply(best); fmt(best);
      return { size: size, dark: function (cx, cy) { return M[cy][cx]; } };
    }
    return { make: make };
  })();

  W.QM = {
    KEY: KEY, DAY: DAY, KIND: KIND, STATUS: STATUS, STYLES: STYLES, DESIGNERS: DESIGNERS, MAT: MAT, STYLE_WORD: STYLE_WORD,
    load: load, save: save, reset: reset, onChange: onChange, me: me, saveMe: saveMe, src: src, putImg: putImg,
    find: find, designer: designer, mat: mat, match: match, money: money, ago: ago, stamp: stamp, esc: esc,
    xlsx: xlsx, download: download, readTable: readTable, qr: QR.make, defaultCfg: defaultCfg
  };
})(window);
