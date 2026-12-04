/* 登记 / 审批 / 查询演示：数据和动作（手机填报端、电脑后台共用）
   学校「A 学校」和所有人名、班级、手机号、材料都是编的（12-03 起一律用一看就假的值：小明、A 学校、12345678）。
   状态存在浏览器 localStorage，读写都包 try/catch。演示数据按打开那天往前排，隔天打开整体往后挪，不会过期。 */
(function(){
'use strict';
var KEY='dengji-demo-a-v2'; // 12-03 换成假数据后改了键，老访客浏览器里存的旧数据（旧人名、旧手机号）不再读
var WEEK=['周日','周一','周二','周三','周四','周五','周六'];

/* ---------- 日期 ---------- */
function p2(n){return (n<10?'0':'')+n}
function ymd(d){return d.getFullYear()+'-'+p2(d.getMonth()+1)+'-'+p2(d.getDate())}
function dn(s){var a=s.split('-');return Math.round(Date.UTC(+a[0],+a[1]-1,+a[2])/864e5)}
function ds(n){var d=new Date(n*864e5);return d.getUTCFullYear()+'-'+p2(d.getUTCMonth()+1)+'-'+p2(d.getUTCDate())}
var TODAY=ymd(new Date()),TN=dn(TODAY);
function nowHM(){var d=new Date();return p2(d.getHours())+':'+p2(d.getMinutes())}
function stamp(){return TODAY+' '+nowHM()}
function addDays(s,k){return ds(dn(s)+k)}
function wk(s){return WEEK[new Date(dn(s)*864e5).getUTCDay()]}
function md(s){var a=s.split('-');return (+a[1])+'月'+(+a[2])+'日'}
function mdd(s){var a=s.split('-');return a[1]+'-'+a[2]}
function dayLabel(s){var k=dn(s)-TN;if(k===0)return '今天';if(k===-1)return '昨天';if(k===1)return '明天';if(k===-2)return '前天';return mdd(s)}
// 「12-02 08:41」→「今天 08:41」
function when(t){if(!t)return '';var p=t.split(' ');return dayLabel(p[0])+(p[1]?' '+p[1]:'')}
function days(a,b){return dn(b)-dn(a)+1}

/* ---------- 随机（固定种子，每次恢复的数据一样） ---------- */
var seed=1202;
function rnd(){seed|=0;seed=seed+0x6D2B79F5|0;var t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}
function ri(a,b){return a+Math.floor(rnd()*(b-a+1))}
function pick(a){return a[Math.floor(rnd()*a.length)]}
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}

/* ---------- 学校（编的） ---------- */
var ORG={name:'A 学校',short:'A',sub:'九年一贯制 · 教职工 186 人',admin:'小红',adminRole:'教务处'};
var DEPTS=['语文组','数学组','英语组','理化生组','政史地组','体艺组','信息科技组','教务处','德育处','总务处','校办'];
var HEADS={'语文组':'小刚','数学组':'小李','英语组':'小王','理化生组':'小张','政史地组':'小芳','体艺组':'小华','信息科技组':'小军',
  '教务处':'小红','德育处':'小丽','总务处':'小强','校办':'小美'};
var VICE='小东'; // 分管校长
var CLASSES=['七年级 1 班','七年级 2 班','七年级 3 班','七年级 4 班','八年级 1 班','八年级 2 班','八年级 3 班','八年级 4 班','九年级 1 班','九年级 2 班','九年级 3 班'];
var UNITS=CLASSES.concat(['语文组','数学组','英语组','理化生组']);
// 随机人名：「小」+ 人名池里没被上面固定的人占掉的名（小杰、小雨…）；pname 照旧取两次随机数，后面生成的数据跟原来一样
var SUR='小';
var GIVEN=['杰','雨','龙','燕','峰','婷','斌','静','磊','敏','涛','慧','鹏','琳','宇','兰','飞','娟','勇','霞','亮','薇','超','玲','波'];
function pname(){return SUR.charAt(Math.floor(rnd()*SUR.length))+pick(GIVEN)}
// 随机手机号：12345678 起的 8 位假号（一看就假）；照旧取两次随机数
function pphone(){return String(12345678+pick([0,10,20,30,40,50,60,70])+ri(0,9))}
// 演示用的「我」：七年级 2 班班主任，查进度时输这个手机号能看到几条（含一条被退回的）
// 手机号 12345678901：填表、查进度要过「1 开头 11 位」的校验，所以这一个用 11 位的假号
var DEMO={name:'小明',phone:'12345678901',dept:'语文组',cls:'七年级 2 班'};

/* ---------- 按链接配置的演示（?p=<base64url 的 JSON>，12-03 加） ----------
   接待按客户说的需求现拼一个链接：单位名、1～2 张表、字段、审批几级、凭证叫什么、主题色，打开就是「XX 电器 · 质保登记」。
   链接谁都能改，当不可信输入：只认下面白名单里的键，每样限长，文字一律当纯文字显示（esc），读不出来就退回默认演示并提示一句。
   格式说明和拼链接的工具在 个人主页/_过程/dengji/（配置格式.md、preset_link.py），两边的限制要一致。 */
var LIM={org:20,short:2,sub:24,forms:2,name:12,voucher:8,who:6,levels:3,level:8,desc:40,gname:8,groups:20,group:12,fields:12,label:12,opts:10,opt:12,raw:2000};
// 主题色只能从这几种里挑：b 主色 b2 深一点 s 浅底 a 第二张表的颜色 sd/sd2 后台侧栏 tx/mu/hi/lk 侧栏上的字 t2 浅底上的小字
var THEMES={
 teal:  {b:'#1f7a6d',b2:'#165c52',s:'#e5f2ef',a:'#3b5bb5',as:'#e9eefb',sd:'#0f2e2a',sd2:'#1b413b',tx:'#bcd0cb',mu:'#86a49d',hi:'#e3eeeb',lk:'#9db8b1',t2:'#4d7f76'},
 blue:  {b:'#2457c5',b2:'#1b4399',s:'#e8eefb',a:'#1f7a6d',as:'#e5f2ef',sd:'#11214a',sd2:'#1d3163',tx:'#bdcae8',mu:'#8698c4',hi:'#e3e9f7',lk:'#a0b0d6',t2:'#4a63a0'},
 red:   {b:'#b3282d',b2:'#8c1f23',s:'#fbeaea',a:'#2457c5',as:'#e8eefb',sd:'#3b1214',sd2:'#551d20',tx:'#e6c3c4',mu:'#b88a8c',hi:'#f6e4e4',lk:'#d1a5a7',t2:'#9a4448'},
 orange:{b:'#b9560f',b2:'#91430b',s:'#fcefe4',a:'#2457c5',as:'#e8eefb',sd:'#38200e',sd2:'#4f2f17',tx:'#e3cdb9',mu:'#b39274',hi:'#f6eadf',lk:'#cfb08f',t2:'#93552a'},
 purple:{b:'#6b42b8',b2:'#533290',s:'#f0eafb',a:'#1f7a6d',as:'#e5f2ef',sd:'#22163d',sd2:'#332456',tx:'#cdc2e6',mu:'#9a8bbf',hi:'#ece6f7',lk:'#b3a6d6',t2:'#6a55a0'},
 green: {b:'#2f7d34',b2:'#235f27',s:'#e7f3e8',a:'#2457c5',as:'#e8eefb',sd:'#132a15',sd2:'#1f3f22',tx:'#bfd6c0',mu:'#87a889',hi:'#e3efe4',lk:'#a0bfa2',t2:'#4e7f51'},
 slate: {b:'#3d5068',b2:'#2c3b4e',s:'#e8edf3',a:'#1f7a6d',as:'#e5f2ef',sd:'#151c26',sd2:'#222c3a',tx:'#c2cad6',mu:'#8b96a6',hi:'#e6eaf0',lk:'#a6b0bf',t2:'#55657c'}};
function both(m){var r={},k;for(k in m)if(m.hasOwnProperty(k)){r[k]=m[k];r[m[k]]=m[k]}return r}
// 链接里用短键省长度，长键也认
var PK=both({o:'org',s:'short',d:'sub',c:'theme',f:'forms'}),FK=both({n:'name',v:'voucher',x:'prefix',w:'who',l:'levels',d:'desc',g:'groupName',gl:'groups',i:'fields'}),XK=both({n:'label',t:'type',o:'options',r:'required'});
var TCODE=both({t:'text',ta:'textarea',r:'radio',s:'select',d:'date',n:'number',p:'phone',i:'image',f:'file'});
var BADCH=/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff]/;
var NOLINK=/https?:|:\/\/|www\.|[a-z0-9-]\.(com|cn|net|org|top|xyz|cc|io|me|vip|shop|site|link|info)\b|@|\d{8,}/i;
var NOSENS=/密码|验证码|银行卡|卡号|支付|转账|汇款|收款|cvv/i;
function bad(m){throw new Error(m)}
function own(o,k){return Object.prototype.hasOwnProperty.call(o,k)}
function pickKeys(o,map,what){if(!o||typeof o!=='object'||Array.isArray(o))bad(what+'的格式不对');var r={},k;for(k in o)if(own(o,k)&&own(map,k))r[map[k]]=o[k];return r}
function str(v,max,what,opt){
  if(v==null||v===''){if(opt)return '';bad(what+'没写')}
  if(typeof v!=='string')bad(what+'要是文字');
  if(BADCH.test(v.replace(/[\t\n\r]/g,' ')))bad(what+'里有不认识的字符');
  v=v.replace(/\s+/g,' ').replace(/^ | $/g,'');
  if(!v){if(opt)return '';bad(what+'没写')}
  if(v.length>max)bad(what+'超过 '+max+' 个字');
  if(NOLINK.test(v))bad(what+'里不能放网址、电话、邮箱');
  if(NOSENS.test(v))bad(what+'里不能有密码、银行卡、支付这类');
  return v}
function uniq(a,what){var s={};a.forEach(function(x){if(s['$'+x])bad(what+'有重复的「'+x+'」');s['$'+x]=1});return a}
function b64json(raw){
  if(typeof raw!=='string'||!raw||raw.length>LIM.raw)bad('链接太长或是空的');
  if(!/^[A-Za-z0-9_-]+={0,2}$/.test(raw))bad('不是 base64url');
  var s=raw.replace(/=+$/,'').replace(/-/g,'+').replace(/_/g,'/'),bin,txt,i;while(s.length%4)s+='=';
  try{bin=atob(s)}catch(e){bad('base64 解不开')}
  try{if(window.TextDecoder){var a=new Uint8Array(bin.length);for(i=0;i<bin.length;i++)a[i]=bin.charCodeAt(i);txt=new TextDecoder('utf-8',{fatal:true}).decode(a)}
    else txt=decodeURIComponent(escape(bin))}catch(e){bad('不是 UTF-8 文字')}
  try{return JSON.parse(txt)}catch(e){bad('不是 JSON')}}
function parsePreset(raw){
  var t=pickKeys(b64json(raw),PK,'配置'),P={};
  P.org=str(t.org,LIM.org,'单位名');
  P.short=str(t.short,LIM.short,'单位简称',1)||P.org.charAt(0);
  P.sub=str(t.sub,LIM.sub,'副标题',1);
  P.theme=typeof t.theme==='string'&&own(THEMES,t.theme)?t.theme:'teal';
  if(!Array.isArray(t.forms)||!t.forms.length)bad('没有表单');
  if(t.forms.length>LIM.forms)bad('表单超过 '+LIM.forms+' 张');
  var pre={};
  P.forms=t.forms.map(function(fo,fi){
    var a=pickKeys(fo,FK,'表单'),w='表单 '+(fi+1)+' 的',f={};
    f.name=str(a.name,LIM.name,w+'表单名');
    f.voucher=str(a.voucher,LIM.voucher,w+'凭证名',1)||'登记凭证';
    f.prefix=a.prefix==null||a.prefix===''?(fi?'SQ':'DJ'):a.prefix;
    if(typeof f.prefix!=='string'||!/^[A-Z]{1,4}$/.test(f.prefix))bad(w+'编号前缀只能是 1～4 个大写字母');
    if(pre[f.prefix])bad('两张表的编号前缀一样');pre[f.prefix]=1;
    f.who=str(a.who,LIM.who,w+'提交人叫法',1)||'提交人';
    var lv=a.levels==null||a.levels===''?['管理员']:typeof a.levels==='string'?[a.levels]:a.levels;
    if(!Array.isArray(lv)||!lv.length||lv.length>LIM.levels)bad(w+'审批要 1～'+LIM.levels+' 级');
    f.levels=lv.map(function(x,i){return str(x,LIM.level,w+'第 '+(i+1)+' 级审批')});
    f.desc=str(a.desc,LIM.desc,w+'说明',1);
    f.groupName=str(a.groupName,LIM.gname,w+'分组名',1);
    var gl=a.groups==null?[]:a.groups;
    if(!Array.isArray(gl)||gl.length>LIM.groups)bad(w+'分组名单最多 '+LIM.groups+' 个');
    f.groups=uniq(gl.map(function(x){return str(x,LIM.group,w+'分组名单')}),w+'分组名单');
    if(f.groups.length&&!f.groupName)f.groupName='分组';
    if(!Array.isArray(a.fields)||!a.fields.length)bad(w+'没有字段');
    if(a.fields.length>LIM.fields)bad(w+'字段超过 '+LIM.fields+' 个');
    var seen={};
    f.fields=a.fields.map(function(xo,xi){
      var b=pickKeys(xo,XK,'字段'),ww=w+'第 '+(xi+1)+' 个字段',x={};
      x.label=str(b.label,LIM.label,ww+'的名字');if(seen['$'+x.label])bad(ww+'和前面重名');seen['$'+x.label]=1;
      var ty=b.type==null||b.type===''?'text':b.type;if(typeof ty!=='string'||!own(TCODE,ty))bad(ww+'的类型不认识');x.type=TCODE[ty];
      if(x.type==='text'&&/手机/.test(x.label))x.type='phone';
      if(x.type==='radio'||x.type==='select'){var op=b.options;
        if(!Array.isArray(op)||op.length<2||op.length>LIM.opts)bad(ww+'的选项要 2～'+LIM.opts+' 个');
        x.opts=uniq(op.map(function(s){return str(typeof s==='number'?String(s):s,LIM.opt,ww+'的选项')}),ww+'的选项')}
      x.req=b.required===0||b.required===false?0:1;
      return x});
    return f});
  return P}
function fnv(s){var h=2166136261;for(var i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)>>>0}return h}
var PRESET=null,PERR='',PRAW='',PSEED=0,PPL={};
(function(){
  var m=/[?&]p=([^&#]*)/.exec(location.search||'');if(!m)return;
  var raw=m[1];try{raw=decodeURIComponent(raw)}catch(e){}
  try{PRESET=parsePreset(raw);PRAW=raw}catch(e){PRESET=null;PERR=String(e&&e.message||e);try{console.warn('dengji 配置没读出来：'+PERR)}catch(x){}}
})();
if(PRESET){
  PSEED=fnv(JSON.stringify(PRESET));KEY='dengji-demo-p-'+PSEED.toString(36);
  // 每一级审批的人（编的，按配置算，打开几次都一样）
  seed=PSEED^0x2f6b;var used={};
  PRESET.forms.forEach(function(f,i){PPL['f'+(i+1)]=f.levels.map(function(){var n,k=0;do{n=pname()}while(used[n]&&++k<9);used[n]=1;return n})});
  var lv0=PRESET.forms[0].levels;
  // 12-03 夜以前配的链接，没说单位名时单位简称写的是「演示」：左上角换成单位名去掉「你们」的两个字（「你们单位」→「单位」），PRESET 不动（种子、存的数据照旧）
  ORG={name:PRESET.org,short:PRESET.short==='演示'?(PRESET.org.replace(/^你们/,'').slice(0,2)||PRESET.org.charAt(0)):PRESET.short,sub:PRESET.sub,admin:PPL.f1[lv0.length-1],adminRole:lv0[lv0.length-1]};
  (function(){var t=THEMES[PRESET.theme],st=document.documentElement.style,m={'--brand':t.b,'--brand-2':t.b2,'--brand-soft':t.s,'--blue':t.a,'--blue-soft':t.as,
    '--side':t.sd,'--side-2':t.sd2,'--side-tx':t.tx,'--side-mute':t.mu,'--side-hi':t.hi,'--side-link':t.lk,'--brand-tx2':t.t2},k;for(k in m)st.setProperty(k,m[k])})();
}
// 几份配置的数据都存在本机，最多留最近 4 份，免得把浏览器存满
function keepRecent(){if(!PRESET)return;try{var ix='dengji-demo-p-idx',a=JSON.parse(localStorage.getItem(ix)||'[]');if(!Array.isArray(a))a=[];
  a=[KEY].concat(a.filter(function(k){return k!==KEY&&typeof k==='string'&&k.indexOf('dengji-demo-p-')===0}));
  a.slice(4).forEach(function(k){localStorage.removeItem(k)});localStorage.setItem(ix,JSON.stringify(a.slice(0,4)))}catch(e){}}

/* 带配置时的表单：字段键 p1…p12；认出谁是姓名、手机号、分组，凭证、列表、统计都按这几个来 */
var NAME_RE=/姓名|名字|联系人|申请人|报名人|报送人|提交人|填表人|负责人|经办人|参会人|参赛人|学员|客户名|收件人|代表/;
function isNameLabel(l){return NAME_RE.test(l)&&!/单位|公司|电话|手机|号/.test(l)}
function presetForms(){
  var th=THEMES[PRESET.theme];
  return PRESET.forms.map(function(pf,fi){
    var fields=pf.fields.map(function(x,i){var o={k:'p'+(i+1),label:x.label,type:x.type,req:x.req};if(x.opts)o.opts=x.opts.slice();
      if(x.type==='phone'){o.ph='用来查进度';o.tip='凭手机号或编号查审核进度'}return o});
    var gx=null;
    if(pf.groupName){gx=fields.filter(function(x){return x.label===pf.groupName})[0]||null;
      if(gx&&pf.groups.length&&gx.type!=='radio'){gx.type='select';gx.opts=pf.groups.slice()}
      else if(gx&&gx.type!=='select'&&gx.type!=='radio')gx=null;
      if(!gx&&pf.groups.length){gx={k:'pg',label:pf.groupName,type:'select',req:1,opts:pf.groups.slice()};
        var at=fields.length;for(var j=fields.length-1;j>=0;j--){if(fields[j].type==='image'||fields[j].type==='file')at=j;else break}fields.splice(at,0,gx)}}
    if(!gx)gx=fields.filter(function(x){return x.type==='select'})[0]||null;
    var nameF=fields.filter(function(x){return x.type==='text'&&isNameLabel(x.label)})[0],phoneF=fields.filter(function(x){return x.type==='phone'})[0];
    var whoF=nameF||(!phoneF&&fields.filter(function(x){return x.type==='text'})[0])||null;
    var rest=fields.filter(function(x){return x!==whoF&&x!==phoneF&&/^(text|select|radio)$/.test(x.type)});
    var titleF=rest[0]||null,sumF=fields.filter(function(x){return x!==whoF&&x!==phoneF&&x!==titleF&&/^(text|select|radio|date|number)$/.test(x.type)}).slice(0,2);
    var lv=pf.levels;
    return {id:'f'+(fi+1),gen:1,name:pf.name,prefix:pf.prefix,voucher:pf.voucher,color:fi?th.a:th.b,who:pf.who,
      groupKey:gx?gx.k:'',groupName:gx?gx.label:'',nameKey:nameF?nameF.k:'',phoneKey:phoneF?phoneF.k:'',whoKey:whoF?whoF.k:'',titleKey:titleF?titleF.k:'',sumKeys:sumF.map(function(x){return x.k}),
      desc:pf.desc||('填好提交，'+(lv.length>1?'依次由'+lv.join('、'):'由'+lv[0])+'审核；通过后出'+pf.voucher+'，驳回的改好能重新提交。'),
      levels:lv.slice(),levelRule:lv.length>1?lv.length+' 级依次审批':'一级审核',fields:fields}})}

/* 按字段类型和字段名编像样的演示值（名字猜得出意思的给像样的值，猜不出的给短的中性文字） */
var CO1=['B ','C ','D ','E ','F ','G ','H ','J ','K ','L ','M ','N '],CO2=['五金','建材','贸易','科技','食品','物流','包装','电子','纺织','印务','家居','机电'],CO3=['公司','公司','商行','厂'];
var TITLES=['总经理','副总经理','董事长','销售总监','办公室主任','财务经理','创始人','合伙人','市场部经理','运营总监'];
var GOODS=['不锈钢保温杯','电热水壶','儿童水杯','塑料收纳箱','陶瓷餐具套装','LED 台灯','移动电源','硅胶奶瓶','木质积木','纯棉毛巾'];
var PASSN=['同意','已核对，同意','资料齐全','信息无误'];
function wopt(o,L){if(o.indexOf('合格')>=0&&o.indexOf('不合格')>=0)return rnd()<.85?'合格':'不合格';
  if(/^是否/.test(L))return rnd()<.7?o[0]:pick(o.slice(1));
  return wpick(o.map(function(x,j){return [x,o.length-j+1]}))}
function gdate(L,day){
  if(/出生|生日/.test(L))return (1965+ri(0,37))+'-'+p2(ri(1,12))+'-'+p2(ri(1,28));
  if(/预约|到访|开始|计划|活动|报名|参加|入住|出发|到期|截止|上门|会议|举办|入场/.test(L))return addDays(day,ri(1,20));
  if(/检测|送检|发生|报修|故障|申请|登记|填报|提交|到货|收货/.test(L))return addDays(day,-ri(0,3));
  if(/购买|购机|采购|签订|安装|开通|下单/.test(L))return addDays(day,-ri(3,90));
  if(/生产|出厂|制造/.test(L))return addDays(day,-ri(20,200));
  return addDays(day,-ri(0,7))}
function gnum(L){
  if(/人数|同行|随行|陪同|携带|家属/.test(L))return wpick([[0,5],[1,4],[2,2],[3,1]]);
  if(/金额|价格|费用|单价|总价|元|价/.test(L))return ri(5,500)*10;
  if(/年龄|岁/.test(L))return ri(22,60);
  if(/面积|平米|平方/.test(L))return ri(30,180);
  if(/重量|公斤|千克|斤|kg/i.test(L))return ri(1,50);
  if(/数量|件数|台数|个数|份数|箱数|套数|张数/.test(L))return ri(1,10);
  return ri(1,20)}
function gnote(L,long){
  if(/故障|问题|症状|损坏/.test(L))return pick(['开机没反应','有异响','加热不均匀','按键失灵','显示屏不亮'])+(long?'，'+pick(['麻烦尽快处理','白天电话联系','周末在家']):'');
  if(/原因|事由/.test(L))return pick(['按计划办理','资料已备齐','之前填的信息有误，重新登记']);
  if(/需求|要求|建议/.test(L))return pick(['希望尽快安排','没有特别要求','按标准流程处理']);
  return long?pick(['情况已说明，请审核','按要求填写，资料齐全','如有问题请电话联系','详见附件']):pick(['无','已电话沟通过','资料已备齐','请尽快处理'])}
function gtext(L,day){
  if(isNameLabel(L))return pname();
  if(/手机|电话/.test(L))return maskPhone(pphone());
  if(/人数|数量|件数|台数|个数|份数|年龄|面积|重量/.test(L))return String(gnum(L));
  if(/性别/.test(L))return pick(['男','女']);
  if(/颜色/.test(L))return pick(['白色','黑色','灰色','蓝色']);
  if(/时间|时段/.test(L))return pick(['上午 9:00-12:00','下午 14:00-17:00','晚上 18:00-20:00']);
  if(/房号|门牌|房间/.test(L))return ri(1,6)+'-'+ri(1,3)+'-'+(ri(1,26)*100+ri(1,4));
  if(/位置|部位/.test(L))return pick(['厨房','卫生间','客厅','阳台','主卧','走廊']);
  if(/单位|公司|企业|机构|工厂|厂家|商家|门店|店铺|委托方|送检方|供应商/.test(L))return pick(CO1)+pick(CO2)+pick(CO3);
  if(/职务|职位|岗位|职称|头衔/.test(L))return pick(TITLES);
  if(/地址|住址|地点/.test(L))return pick(['杭州','苏州','南京','宁波','上海'])+' · 地点 '+pick(['A','B','C','D','E','F'])+(ri(1,299),'');
  if(/批次|批号/.test(L))return 'B'+addDays(day,-ri(1,30)).replace(/-/g,'')+'-'+p2(ri(1,24));
  if(/型号/.test(L))return pick(['KX','HT','ZR','MJ','DS'])+'-'+pick(['A','B','C','S'])+ri(10,99)*10;
  if(/规格/.test(L))return pick(['500ml','1.5L','30×40cm','标准款','加大款','12 只装']);
  if(/单号|订单/.test(L))return String(ri(2000,2699))+String(ri(10000000,99999999))+String(ri(1000,9999));
  if(/编号|序列号|SN|条码|识别码|机身号|序号|编码|代码|证号/i.test(L))return 'SN'+day.slice(2,4)+day.slice(5,7)+ri(100000,999999);
  if(/样品|品名|产品名|商品|物品|货品|名称/.test(L))return pick(GOODS);
  if(/车牌/.test(L))return pick(['A','B','C','D'])+'·'+(ri(0,25),'')+(ri(1000,9999),'12345');
  if(/身份证/.test(L))return (ri(1000,9999),'123456789012345678');
  if(/邮箱|email/i.test(L))return 'demo'+ri(10,99)+'@example.com';
  if(/微信/.test(L))return 'wx_demo'+ri(100,999);
  if(/部门|科室|小组|班组/.test(L))return pick(['行政部','财务部','销售部','技术部','生产部','售后部']);
  if(/城市|地区|区域|片区/.test(L))return pick(['城南区','高新区','经开区','城北区','临江区']);
  if(/项目|类型|类别|种类/.test(L))return pick(['常规','加急','复检','专项']);
  if(/金额|价格|费用|单价|总价/.test(L))return String(ri(5,500)*10);
  if(/备注|说明|原因|事由|描述|情况|意见|内容|问题|故障|需求|要求/.test(L))return gnote(L,0);
  return pick(['常规','标准','已核对','A 类','B 类'])}
var DOC_RE=/凭证|发票|小票|收据|票据|单据|证明|证书|执照|合同|报告|证件|资质|授权|说明书|保修卡/;
function gimg(L){var n=rnd()<.7?1:2,a=[],doc=DOC_RE.test(L);
  for(var j=0;j<n;j++)a.push({n:L+(n>1?' '+(j+1):'')+'.jpg',u:doc?docImg(L,'示意图',/发票/.test(L)?'发票专用章':/凭证|小票|收据|票据|单据/.test(L)?'收讫':'专用章'):photoImg(j+ri(0,3),L+' '+(j+1))});
  return a}
function gfile(L,fname){var nm=L.replace(/附件|文件|上传/g,'')||'附件';if(nm.length<=2&&fname)nm=fname.slice(0,2)+nm;
  var ext=/表|清单|明细|台账|名单/.test(L)?'xlsx':/方案|说明|材料|申请/.test(L)?'docx':'pdf';
  return [{n:nm+'-'+ri(100,999)+'.'+ext,s:ri(80,2400)*1024,u:docImg(nm,'示意图')}]}
function sval(f,x,day){
  if(x.type==='phone')return pphone();
  if(x.type==='radio'||x.type==='select')return wopt(x.opts||[''],x.label);
  if(x.type==='date')return gdate(x.label,day);
  if(x.type==='number')return String(gnum(x.label));
  if(x.type==='image')return gimg(x.label);
  if(x.type==='file')return gfile(x.label,f.name);
  if(x.type==='textarea')return gnote(x.label,1);
  return gtext(x.label,day)}
function genV(f,day){var v={};f.fields.forEach(function(x){v[x.k]=sval(f,x,day)});return v}
// 驳回原因：按配置的字段名拼（「购机凭证」看不清…），图片、附件、日期的排前面
function rejReasons(f){var a=[[],[],[],[]];f.fields.forEach(function(x){var L='「'+x.label+'」';
  if(x.type==='image')a[0].push(L+'看不清，请重新拍照上传');
  else if(x.type==='file')a[1].push(L+'不完整，请上传完整的文件');
  else if(x.type==='date')a[2].push(L+'填得不对，请核对后重新提交');
  else if(x.type==='phone')a[3].push(L+'打不通，请核对后重新提交');
  else if(x.type==='text'&&x.k!==f.nameKey){
    if(/单位|公司|企业|机构/.test(x.label))a[3].push(L+'请写全称');
    else if(/编号|号|码|批次|型号/.test(x.label))a[3].push(L+'和实际对不上，请核对后重新提交');
    else if(/名称|品名/.test(x.label))a[3].push(L+'写得不具体，请写清楚')}});
  return a[0].concat(a[1],a[2],a[3]).slice(0,4).concat(['信息不完整，请补全后重新提交'])}
function byOf(f,v){return (f.nameKey&&v[f.nameKey])||(f.phoneKey&&v[f.phoneKey]?maskPhone(v[f.phoneKey]):'')||f.who}
// 某个时间之后：当天晚些，或者第二天上午（不超过今天）
function later(t){var d=t.slice(0,10),h=+t.slice(11,13),m=+t.slice(14,16);
  if(dn(d)<TN&&(h>=18||rnd()<.45))return addDays(d,1)+' '+tm(8,12);
  var k=Math.min(23*60+55,h*60+m+ri(20,180));return d+' '+p2(Math.floor(k/60))+':'+p2(k%60)}
function seedPreset(){
  seed=PSEED|0;var R=[],forms=presetForms(),cnt=forms.length===1?[30]:[18,12],raw=[],f0=forms[0],demo='';
  forms.forEach(function(f,fi){for(var i=0;i<cnt[fi];i++){var day=addDays(TODAY,-Math.min(13,Math.floor(Math.pow(rnd(),1.15)*14)));raw.push({f:f,day:day,t:tm(8,21),v:genV(f,day)})}});
  // 演示用的「我」：有手机号字段就固定一个手机号，名下一条被驳回待重报、一条今天刚交；没有手机号就留一条被驳回的编号给人查
  function fine(f,v){f.fields.forEach(function(x){if(x.opts&&x.opts.indexOf('不合格')>=0&&v[x.k]==='不合格')v[x.k]='合格'});return v}
  if(f0.phoneKey)[[-3,'20:14','rejected'],[0,'07:41','pending']].forEach(function(m){var day=addDays(TODAY,m[0]),v=fine(f0,genV(f0,day));
    v[f0.phoneKey]=DEMO.phone;if(f0.nameKey)v[f0.nameKey]=DEMO.name;raw.push({f:f0,day:day,t:m[1],v:v,mine:1,st:m[2]})});
  else{var dd=addDays(TODAY,-2);raw.push({f:f0,day:dd,t:'19:32',v:fine(f0,genV(f0,dd)),mine:1,demo:1,st:'rejected'})}
  // 1. 排状态：越近的越可能待审；再补够数，保证待审、驳回、重报的都有
  raw.forEach(function(x){x.age=TN-dn(x.day);if(x.st)return;var u=rnd();
    x.st=x.age===0?(u<.8?'pending':'approved'):x.age<=2?(u<.45?'pending':u<.8?'approved':'rejected'):(u<.72?'approved':'rejected');
    if(x.st==='rejected'&&x.age>=2&&rnd()<.5)x.resub=1;
    x.f.fields.forEach(function(y){if(!x.bad&&x.v[y.k]==='不合格'&&x.age>0){x.st='rejected';x.resub=0;x.bad='「'+y.label+'」是不合格，不能出'+x.f.voucher}})});
  var free=raw.filter(function(x){return !x.mine&&!x.bad});
  function need(n,test,from,set){var have=raw.filter(test).length;from.filter(function(x){return x.st==='approved'&&!x.resub}).slice(0,Math.max(0,n-have)).forEach(set)}
  var n=raw.length;free.sort(function(a,b){return a.age-b.age});
  need(Math.round(n*.2),function(x){return x.st==='pending'&&!x.resub},free,function(x){x.st='pending'});
  var old=free.filter(function(x){return x.age>=2}).reverse();
  need(Math.max(3,Math.round(n*.1)),function(x){return x.st==='rejected'&&!x.resub},old,function(x){x.st='rejected'});
  need(Math.max(3,Math.round(n*.1)),function(x){return x.resub},old.filter(function(x){return x.age>=3}),function(x){x.st='rejected';x.resub=1});
  // 2. 按状态生成审批记录（最近那条重报的留着待审）
  raw.sort(function(a,b){return (a.day+a.t)<(b.day+b.t)?-1:1});
  for(var q=raw.length-1;q>=0;q--)if(raw[q].resub){raw[q].keep=1;break}
  raw.forEach(function(x){
    var f=x.f,at=x.day+' '+x.t,lv=f.levels.length,ppl=PPL[f.id],t=at,rs=rejReasons(f);
    var r={code:mkCode(f.prefix,x.day,R),f:f.id,at:at,v:x.v,st:'pending',lv:lv,step:0,log:[{at:at,t:'submit',by:byOf(f,x.v)}],ver:1};
    if(x.demo)demo=r.code;
    function pass1(){t=later(t);r.log.push({at:t,t:'pass',by:ppl[r.step],role:f.levels[r.step],note:rnd()<.25?pick(PASSN):''});r.step++}
    if(x.st==='pending'){if(lv>1&&rnd()<(x.age?.5:.2))pass1()}
    else if(x.st==='approved'){while(r.step<lv)pass1();r.st='approved'}
    else{var k=x.bad?lv-1:lv>1&&!x.mine&&rnd()<.35?1:0;while(r.step<k)pass1();t=later(t);
      r.log.push({at:t,t:'reject',by:ppl[r.step],role:f.levels[r.step],note:x.bad||(x.mine?rs[0]:pick(rs))});r.st='rejected';
      // 改好重报了：再审一遍，老一点的已经过了
      if(x.resub){t=later(t);if(x.keep){var kt=addDays(TODAY,-ri(0,1))+' '+tm(8,20);if(kt>t)t=kt}r.ver=2;r.st='pending';r.step=0;r.log.push({at:t,t:'resubmit',by:byOf(f,x.v),note:'已按要求修改'});
        var rd=dn(t.slice(0,10));if(!x.keep&&rd<TN&&(rd<TN-1||rnd()<.5)){while(r.step<lv)pass1();r.st='approved'}}}
    R.push(r)});
  return {v:1,base:TODAY,forms:forms,recs:R,mine:[],demo:demo}}
function sampleV(fid){var f=form(fid);if(!f||!f.gen)return null;var s=seed;seed=fnv(fid+TODAY)|0;var v=genV(f,TODAY);seed=s;
  f.fields.forEach(function(x){if(x.opts&&x.opts.indexOf('合格')>=0&&v[x.k]==='不合格')v[x.k]='合格'});
  if(f.phoneKey)v[f.phoneKey]=DEMO.phone;if(f.nameKey)v[f.nameKey]=DEMO.name;return v}

/* ---------- 表单（后台「表单设置」能改） ---------- */
var TYPES={text:'单行文字',textarea:'多行文字',phone:'手机号',number:'数字',radio:'单选',select:'下拉选择',date:'日期',image:'图片',file:'附件'};
function defaultForms(){if(PRESET)return presetForms();return [
 {id:'qj',name:'请假销假',prefix:'QJ',voucher:'请假单',color:'#1f7a6d',groupKey:'dept',groupName:'部门',
  desc:'教职工请假。部门负责人审批，超过 3 天再报分管校长；回校当天点「销假」。',
  levels:['部门负责人','分管校长'],levelRule:'超过 3 天走两级',
  fields:[
   {k:'name',label:'姓名',type:'text',req:1,ph:'请输入姓名'},
   {k:'phone',label:'手机号',type:'phone',req:1,ph:'用来查进度',tip:'凭手机号或编号查审批进度'},
   {k:'dept',label:'所在部门',type:'select',req:1,opts:DEPTS.slice()},
   {k:'kind',label:'请假类型',type:'radio',req:1,opts:['事假','病假','年休假','婚假','丧假','产假 / 陪产假','外出培训']},
   {k:'start',label:'开始日期',type:'date',req:1},
   {k:'end',label:'结束日期',type:'date',req:1},
   {k:'reason',label:'请假事由',type:'textarea',req:1,ph:'简单写一下原因'},
   {k:'sub',label:'课务安排',type:'text',req:0,ph:'谁代课 / 怎么调课，没课可不填'},
   {k:'att',label:'证明材料',type:'image',req:0,tip:'病假请拍病历或诊断证明，最多 3 张'}
  ]},
 {id:'bs',name:'材料报送',prefix:'BS',voucher:'报送回执',color:'#3b5bb5',groupKey:'unit',groupName:'报送单位',
  desc:'各班、各教研组按时报送材料，教务处审核；不合格的退回，改好后重新报送。',
  levels:['教务处'],levelRule:'一级审核',
  fields:[
   {k:'item',label:'报送事项',type:'select',req:1,opts:['期中质量分析','11 月家访记录','安全教育台账（11 月）','课后服务考勤表（11 月）','教研活动记录（11 月）']},
   {k:'unit',label:'报送单位',type:'select',req:1,opts:UNITS.slice()},
   {k:'name',label:'报送人',type:'text',req:1,ph:'请输入姓名'},
   {k:'phone',label:'手机号',type:'phone',req:1,ph:'用来查进度'},
   {k:'files',label:'材料附件',type:'file',req:1,tip:'Word、PDF、Excel 都行，最多 5 个'},
   {k:'photos',label:'现场照片',type:'image',req:0,tip:'家访、活动类请附 2~6 张照片'},
   {k:'note',label:'补充说明',type:'textarea',req:0,ph:'有没报全的、需要说明的写这里'}
  ]}
]}
// 报送事项的截止日（相对今天）
var DUE={'期中质量分析':-12,'11 月家访记录':-2,'安全教育台账（11 月）':1,'课后服务考勤表（11 月）':3,'教研活动记录（11 月）':5};

/* ---------- 示意图：病历、材料首页、现场照片（SVG，不用外部图） ---------- */
function svgUri(s){return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(s)}
function docImg(title,sub,stampTxt){
  var ln='';for(var i=0;i<9;i++){var w=180-((i*37)%70);ln+='<rect x="34" y="'+(128+i*22)+'" width="'+w+'" height="7" rx="3.5" fill="#d9dde3"/>'}
  return svgUri('<svg xmlns="http://www.w3.org/2000/svg" width="300" height="400" viewBox="0 0 300 400"><rect width="300" height="400" fill="#f1efe9"/>'+
   '<rect x="14" y="12" width="272" height="378" rx="4" fill="#fff" stroke="#e2dfd6"/>'+
   '<text x="150" y="62" font-size="21" font-weight="700" text-anchor="middle" fill="#2a2d33" font-family="PingFang SC,Microsoft YaHei,sans-serif">'+esc(title)+'</text>'+
   '<text x="150" y="90" font-size="12" text-anchor="middle" fill="#8a8f98" font-family="PingFang SC,Microsoft YaHei,sans-serif">'+esc(sub||'')+'</text>'+
   '<line x1="34" y1="106" x2="266" y2="106" stroke="#2a2d33" stroke-width="1.2"/>'+ln+
   (stampTxt?'<g transform="rotate(-14 214 330)" opacity=".78"><circle cx="214" cy="330" r="38" fill="none" stroke="#c8372d" stroke-width="3"/><text x="214" y="336" font-size="13" font-weight="700" text-anchor="middle" fill="#c8372d" font-family="PingFang SC,Microsoft YaHei,sans-serif">'+esc(stampTxt)+'</text></g>':'')+
   '</svg>')}
function photoImg(n,cap){
  var pal=[['#cfe0d8','#8fb3a2','#5d8a76'],['#e3dccd','#c2ae8a','#8c7553'],['#d6dfea','#9fb2c9','#647d9c'],['#ead9d4','#c9a296','#94675b']][n%4];
  return svgUri('<svg xmlns="http://www.w3.org/2000/svg" width="400" height="300" viewBox="0 0 400 300"><rect width="400" height="300" fill="'+pal[0]+'"/>'+
   '<circle cx="'+(80+n*53%240)+'" cy="78" r="30" fill="#fff" opacity=".55"/>'+
   '<path d="M0 220 L90 150 L170 200 L260 120 L400 210 L400 300 L0 300Z" fill="'+pal[1]+'"/><path d="M0 260 L120 210 L240 250 L400 220 L400 300 L0 300Z" fill="'+pal[2]+'"/>'+
   '<rect x="12" y="262" width="'+(cap.length*15+20)+'" height="26" rx="13" fill="rgba(0,0,0,.35)"/><text x="22" y="280" font-size="14" fill="#fff" font-family="PingFang SC,Microsoft YaHei,sans-serif">'+esc(cap)+'</text></svg>')}

/* ---------- 演示数据 ---------- */
var LEAVE_REASON={
 '事假':['孩子学校开家长会，需要请半天以上','老家房子过户，要回去签字','家里老人复查，陪同去医院','搬家，周末办不完','孩子发烧在家没人照看'],
 '病假':['急性肠胃炎，医生建议休息','腰椎间盘突出复发，需理疗','重感冒发烧 38.6℃','拔智齿后肿痛','甲状腺复查 + 调药'],
 '年休假':['按计划休年假，课已调好','年假，回老家一趟'],'婚假':['本人结婚，婚假 10 天'],'丧假':['外祖母去世，回老家奔丧'],
 '产假 / 陪产假':['爱人生产，陪产假'],'外出培训':['市里初中数学骨干教师培训','区信息科技教研活动（外校）','省班主任能力提升培训']};
var LEAVE_W=[['事假',9],['病假',8],['年休假',3],['外出培训',4],['婚假',1],['丧假',1],['产假 / 陪产假',1]];
function wpick(a){var t=0,i;for(i=0;i<a.length;i++)t+=a[i][1];var r=rnd()*t;for(i=0;i<a.length;i++){r-=a[i][1];if(r<0)return a[i][0]}return a[0][0]}
var REJ_QJ=['这周三、周四是期末联考，原则上不批事假，能否改到下周？','课务还没排好，先跟教务处把代课老师定下来再提交','病假超过 2 天要附医院证明，补上照片再提交'];
var REJ_BS=['缺 3 户的家访照片，补齐后重新报送','质量分析没写「下一步改进措施」，按模板第 4 部分补上','用的是旧模板，请下载 11 月新模板重填','签字页没有班主任签名，签好拍照重新上传','考勤表 11 月 18 日那周的数据是空的'];
var FILE_EXT={'期中质量分析':['期中质量分析','docx'],'11 月家访记录':['家访记录表','docx'],'安全教育台账（11 月）':['安全教育台账','xlsx'],'课后服务考勤表（11 月）':['课后服务考勤','xlsx'],'教研活动记录（11 月）':['教研活动记录','pdf']};

function mkCode(prefix,day,list){var c=day.replace(/-/g,''),n=1;list.forEach(function(r){if(r.code.indexOf(prefix+c)===0)n++});return prefix+c+'-'+(n<10?'00':n<100?'0':'')+n}
function tm(h1,h2){return p2(ri(h1,h2))+':'+p2(ri(0,59))}
function seedData(){
  if(PRESET){var o=seedPreset();R0(o.recs);return o}
  seed=1202;var R=[];
  // 请假：近 30 天 40 条
  var qj=[];
  for(var i=0;i<40;i++){
    var dOff=-Math.floor(Math.pow(rnd(),1.25)*30),cday=addDays(TODAY,dOff),kind=wpick(LEAVE_W);
    var dept=pick(DEPTS),nm=pname(),len=kind==='婚假'?10:kind==='产假 / 陪产假'?15:kind==='年休假'?ri(2,5):kind==='外出培训'?ri(1,3):kind==='丧假'?3:ri(1,2)+(rnd()<.15?2:0);
    var start=kind==='病假'?cday:addDays(cday,ri(0,4)),end=addDays(start,len-1);
    var v={name:nm,phone:pphone(),dept:dept,kind:kind,start:start,end:end,reason:pick(LEAVE_REASON[kind]),
      sub:rnd()<.7?(pick(['课已和','由','请'])+pname()+(rnd()<.5?'老师代上':'老师调课')+'，作业已布置'):'',att:[]};
    if(kind==='病假')v.att=[{n:'诊断证明.jpg',u:docImg('诊断证明书','B 医院 · 门诊','诊断专用章')}].concat(rnd()<.4?[{n:'病历.jpg',u:docImg('门诊病历','姓名 '+nm)}]:[]);
    qj.push({f:'qj',day:cday,t:tm(7,21),v:v});
  }
  // 再放两条固定的给「我」（小明）：一条批了待销假、一条今天刚交待审
  qj.push({f:'qj',day:addDays(TODAY,-3),t:'07:52',mine:1,v:{name:DEMO.name,phone:DEMO.phone,dept:DEMO.dept,kind:'事假',start:TODAY,end:TODAY,reason:'孩子幼儿园开放日，需要到场半天以上',sub:'七 2 第 3、4 节和小林老师对调',att:[]},force:'approved'});
  qj.push({f:'qj',day:TODAY,t:'07:36',mine:1,v:{name:DEMO.name,phone:DEMO.phone,dept:DEMO.dept,kind:'外出培训',start:addDays(TODAY,6),end:addDays(TODAY,7),reason:'区初中语文整本书阅读教研活动（外校，两天）',sub:'两天的课已和教务处报备，由小雪老师代上',att:[]},force:'pending'});
  qj.sort(function(a,b){return (a.day+a.t)<(b.day+b.t)?-1:1});
  qj.forEach(function(x){
    var code=mkCode('QJ',x.day,R),at=x.day+' '+x.t,v=x.v,d=days(v.start,v.end),lv=d>3?2:1;
    var r={code:code,f:'qj',at:at,v:v,st:'pending',lv:lv,step:0,log:[{at:at,t:'submit',by:v.name}],ver:1};
    var age=TN-dn(x.day),st=x.force||(age<=1?(rnd()<.75?'pending':'approved'):(rnd()<.1?'rejected':'approved'));
    var head=HEADS[v.dept];if(head===v.name)head=VICE;
    var a1=addDays(x.day,age>0&&rnd()<.4?1:0)+' '+tm(8,17);if(a1<at)a1=x.day+' '+(+x.t.slice(0,2)<21?p2(+x.t.slice(0,2)+1)+x.t.slice(2):x.t);
    if(st==='rejected'){r.st='rejected';r.log.push({at:a1,t:'reject',by:head,role:'部门负责人',note:pick(REJ_QJ)})}
    else if(st==='approved'){
      r.log.push({at:a1,t:'pass',by:head,role:'部门负责人',note:rnd()<.3?pick(['同意，注意身体','同意','课务已核对，同意']):''});r.step=1;
      if(lv===2){if(age<=1&&rnd()<.6){r.st='pending'}else{r.log.push({at:a1.slice(0,11)+tm(14,18),t:'pass',by:VICE,role:'分管校长',note:''});r.step=2}}
      if(r.step>=lv){r.st='approved';
        if(dn(v.end)<TN&&!(x.mine)){var bd=addDays(v.end,1);if(dn(bd)>TN)bd=TODAY;r.st='done';r.back={date:bd,at:bd+' '+tm(7,9)};r.log.push({at:r.back.at,t:'back',by:v.name,note:'已返校'})}}
    }
    R.push(r);
  });
  // 材料报送：各单位按事项报
  var items=defaultForms()[1].fields[0].opts,bs=[];
  items.forEach(function(it){
    var due=DUE[it],units=it.indexOf('教研')===0?['语文组','数学组','英语组','理化生组']:CLASSES,rate=due<-5?1:due<0?.9:due<2?.62:due<4?.36:.12;
    units.forEach(function(u){
      if(u===DEMO.cls&&it==='11 月家访记录'){bs.push({it:it,u:u,day:addDays(TODAY,-4),t:'21:14',mine:1,force:'rejected'});return}
      if(rnd()>rate)return;
      var dd=addDays(TODAY,due-ri(0,5));if(dn(dd)>TN)dd=TODAY;bs.push({it:it,u:u,day:dd,t:tm(7,22)});
    });
  });
  bs.sort(function(a,b){return (a.day+a.t)<(b.day+b.t)?-1:1});
  bs.forEach(function(x){
    var nm=x.mine?DEMO.name:pname(),ph=x.mine?DEMO.phone:pphone(),fe=FILE_EXT[x.it],isVisit=x.it==='11 月家访记录';
    var v={item:x.it,unit:x.u,name:nm,phone:ph,files:[{n:x.u.replace(/ /g,'')+'-'+fe[0]+'.'+fe[1],s:ri(38,900)*1024,u:docImg(fe[0],x.u+' · '+ORG.name)}],photos:[],note:''};
    if(isVisit||x.it.indexOf('教研')===0){var k=ri(2,4);for(var j=0;j<k;j++)v.photos.push({n:'现场'+(j+1)+'.jpg',u:photoImg(j+ri(0,3),isVisit?'家访 '+(j+1):'教研活动 '+(j+1))})}
    if(x.mine){v.photos=v.photos.slice(0,2);v.note='本月走访 12 户，照片先传 2 张，其余在整理'}
    else if(rnd()<.25)v.note=pick(['11 月 24 日那次家访对象请假，改到 12 月补','附件 2 是电子签名版','考勤表按新模板填的']);
    var at=x.day+' '+x.t,r={code:mkCode('BS',x.day,R),f:'bs',at:at,v:v,st:'pending',lv:1,step:0,log:[{at:at,t:'submit',by:nm}],ver:1};
    var age=TN-dn(x.day),st=x.force||(age===0?'pending':age<=2?(rnd()<.55?'pending':rnd()<.7?'approved':'rejected'):(rnd()<.7?'approved':'rejected'));
    var a1=addDays(x.day,age>0?1:0)+' '+tm(9,17);
    if(st==='approved'){r.st='approved';r.step=1;r.log.push({at:a1,t:'pass',by:ORG.admin,role:'教务处',note:''})}
    else if(st==='rejected'){r.st='rejected';var note=x.mine?'只传了 2 张照片，12 户都要有照片（每户 1 张就行），补齐后重新报送':pick(REJ_BS);
      if(x.mine)a1=addDays(x.day,1)+' 10:26';
      r.log.push({at:a1,t:'reject',by:ORG.admin,role:'教务处',note:note});
      // 有一部分已经改好重报，又回到待审
      if(!x.mine&&age>=2&&rnd()<.5){var a2=addDays(a1.slice(0,10),ri(0,1));if(dn(a2)>TN)a2=TODAY;a2+=' '+tm(18,22);r.ver=2;r.st='pending';
        r.log.push({at:a2,t:'resubmit',by:nm,note:'已按要求补充'});
        if(TN-dn(a2.slice(0,10))>=1&&rnd()<.6){r.st='approved';r.step=1;r.log.push({at:addDays(a2.slice(0,10),1)+' '+tm(9,11),t:'pass',by:ORG.admin,role:'教务处',note:''})}}}
    R.push(r);
  });
  R0(R,1);
  // 留两位「假期刚结束还没销假」的（逾期未销假），其余过去的都销了
  R.filter(function(r){return r.st==='done'&&r.f==='qj'&&dn(r.v.end)>=TN-3}).sort(function(a,b){return a.v.end<b.v.end?1:-1}).slice(0,2).forEach(function(r){
    r.st='approved';delete r.back;r.log=r.log.filter(function(l){return l.t!=='back'})});
  R.sort(function(a,b){return a.at<b.at?1:-1});
  return {v:1,base:TODAY,forms:defaultForms(),recs:R,mine:[]};
}
// 今天的时间都压到早上 6~9 点（不管几点打开，都不会出现「还没到的时间」）；带配置的数据顺手按时间倒排
function R0(R,keep){
  function early(t){if(!t||t.slice(0,10)!==TODAY)return t;var m=+t.slice(11,13)*60+(+t.slice(14,16)),k=360+Math.floor(m*179/1440);return TODAY+' '+p2(Math.floor(k/60))+':'+p2(k%60)}
  R.forEach(function(r){r.at=early(r.at);r.log.forEach(function(l){l.at=early(l.at)});if(r.back)r.back.at=early(r.back.at)});
  if(!keep)R.sort(function(a,b){return a.at<b.at?1:-1})}

/* ---------- 读写 ---------- */
var S=null;
function shift(o){ // 隔了几天再打开：所有日期整体往后挪
  if(!o.base||o.base===TODAY)return o;var k=TN-dn(o.base);
  var s=JSON.stringify(o).replace(/(\d{4})-(\d{2})-(\d{2})/g,function(m){return ds(dn(m)+k)});
  o=JSON.parse(s);o.base=TODAY;return o}
function load(){
  keepRecent();
  try{var raw=localStorage.getItem(KEY);if(raw){var o=JSON.parse(raw);if(o&&o.v===1&&o.recs){S=shift(o);return S}}}catch(e){}
  S=seedData();save();return S}
function save(){try{localStorage.setItem(KEY,JSON.stringify(S));return true}catch(e){
  // 存满了：先清掉别的配置留下的数据再试一次
  if(PRESET)try{for(var i=localStorage.length-1;i>=0;i--){var k=localStorage.key(i);if(k&&k!==KEY&&k.indexOf('dengji-demo-p-')===0)localStorage.removeItem(k)}localStorage.setItem(KEY,JSON.stringify(S));return true}catch(x){}
  return false}}
function reset(){try{localStorage.removeItem(KEY)}catch(e){}S=seedData();save();return S}
function reload(){S=null;return load()}

/* ---------- 查询和状态 ---------- */
function form(id){return S.forms.filter(function(f){return f.id===id})[0]}
function rec(code){return S.recs.filter(function(r){return r.code===code})[0]}
function nDays(r){return r.v.start&&r.v.end?days(r.v.start,r.v.end):0}
function overdue(r){return r.f==='qj'&&r.st==='approved'&&r.v.end&&dn(r.v.end)<TN}
function onLeave(r){return r.f==='qj'&&r.st==='approved'&&r.v.start&&dn(r.v.start)<=TN&&dn(r.v.end)>=TN}
function stKey(r){if(overdue(r))return 'over';return r.st}
var ST={pending:'待审核',approved:'已通过',rejected:'已驳回',done:'已销假',over:'逾期未销假'};
function stName(r){
  if(r.st==='pending'){var f=form(r.f),nx=f&&f.levels[r.step];return (r.ver>1?'重报待审':'待审核')+(r.lv>1&&nx?' · '+nx:'')}
  if(r.st==='rejected')return r.f==='bs'?'已退回':'已驳回';
  if(r.f==='qj'&&r.st==='approved'){if(overdue(r))return '逾期未销假';if(onLeave(r))return '请假中';if(dn(r.v.start)>TN)return '已批准';return '待销假'}
  return ST[r.st]}
function lastReject(r){for(var i=r.log.length-1;i>=0;i--)if(r.log[i].t==='reject')return r.log[i];return null}
function nextRole(r){var f=form(r.f);return r.st==='pending'?f.levels[r.step]:''}
function phoneOf(r){var f=form(r.f);return f&&f.gen?(f.phoneKey?r.v[f.phoneKey]||'':''):r.v.phone}
function byPhoneOrCode(q){q=String(q||'').replace(/\s/g,'').toUpperCase();if(!q)return [];
  return S.recs.filter(function(r){return r.code===q||phoneOf(r)===q})}
function gv(r,k){var f=form(r.f),x=k&&f.fields.filter(function(y){return y.k===k})[0],v=r.v[k];if(v==null||v===''||(typeof v!=='string'&&typeof v!=='number'))return '';return x&&x.type==='phone'?maskPhone(String(v)):String(v)}
function who(r){var f=form(r.f);if(f&&f.gen)return gv(r,f.whoKey)||(f.phoneKey&&r.v[f.phoneKey]?maskPhone(r.v[f.phoneKey]):'')||f.who;return r.f==='bs'?r.v.unit:r.v.name}
function title(r){var f=form(r.f);if(f&&f.gen)return gv(r,f.titleKey)||f.name;return r.f==='bs'?r.v.item:(r.v.kind+' '+nDays(r)+' 天')}
// 带配置时列表第二行：再挑两项短的
function summary(r){var f=form(r.f);if(!f||!f.gen)return '';return (f.sumKeys||[]).map(function(k){return gv(r,k)}).filter(Boolean).join(' · ')}
function groupOf(r){var f=form(r.f);return r.v[f.groupKey]||'未填'}

/* ---------- 动作 ---------- */
function submit(fid,v){
  var f=form(fid),at=stamp(),r={code:mkCode(f.prefix,TODAY,S.recs),f:fid,at:at,v:v,st:'pending',lv:1,step:0,log:[{at:at,t:'submit',by:f.gen?byOf(f,v):v.name||''}],ver:1};
  if(fid==='qj'&&nDays(r)>3)r.lv=Math.min(2,f.levels.length);
  if(f.gen)r.lv=f.levels.length;
  S.recs.unshift(r);if(S.mine.indexOf(r.code)<0)S.mine.unshift(r.code);
  if(!save()){S.recs.shift();S.mine.shift();return null}return r}
function resubmit(code,v,note){var r=rec(code);if(!r)return null;var old=r.v;r.v=v;r.st='pending';r.step=0;r.ver++;
  var f=form(r.f);if(r.f==='qj')r.lv=nDays(r)>3?2:1;r.log.push({at:stamp(),t:'resubmit',by:f.gen?byOf(f,v):v.name||'',note:note||'已按要求修改'});
  if(!save()){r.v=old;return null}return r}
// 演示里管理员能代每一级审，记录上写那一级该批的人
function approver(r){var f=form(r.f);if(f&&f.gen)return (PPL[r.f]||[])[r.step]||ORG.admin;if(r.f!=='qj')return ORG.admin;if(r.step>0)return VICE;var h=HEADS[r.v.dept];return h&&h!==r.v.name?h:VICE}
function pass(code,note){var r=rec(code);if(!r||r.st!=='pending')return r;var f=form(r.f);
  r.log.push({at:stamp(),t:'pass',by:approver(r),role:f.levels[r.step]||'审核',note:note||''});r.step++;if(r.step>=r.lv)r.st='approved';save();return r}
function reject(code,note){var r=rec(code);if(!r||r.st!=='pending')return r;var f=form(r.f);
  r.log.push({at:stamp(),t:'reject',by:approver(r),role:f.levels[r.step]||'审核',note:note});r.st='rejected';save();return r}
function back(code,date,note){var r=rec(code);if(!r||r.st!=='approved')return r;r.st='done';r.back={date:date||TODAY,at:stamp()};
  r.log.push({at:r.back.at,t:'back',by:r.v.name,note:note||'已返校'});save();return r}

/* ---------- 显示用 ---------- */
function maskPhone(p){return p&&p.length===11?p.slice(0,3)+'****'+p.slice(7):p}
function fmtSize(b){return b>1048576?(b/1048576).toFixed(1)+' MB':Math.max(1,Math.round(b/1024))+' KB'}
function valText(fd,val){
  if(val==null||val==='')return '';
  if(PRESET&&fd.type==='phone')return maskPhone(String(val));
  if(fd.type==='image')return val.length?val.length+' 张图片':'';
  if(fd.type==='file')return val.map(function(x){return x.n}).join('、');
  if(fd.type==='date')return val;
  return String(val)}
var LOGT={submit:'提交',resubmit:'修改后重新提交',pass:'审核通过',reject:'驳回',back:'销假'};
function logText(r,l){if(l.t==='reject'&&r.f==='bs')return '退回重报';if(l.t==='pass'&&l.role&&r.lv>1)return l.role+'同意';return LOGT[l.t]}

// 凭证上的查询码（演示用的码样子：三个角的定位块 + 按编号算出来的点阵）
function qr(text,size){var n=25,h=2166136261,i,x,y,cells=[];for(i=0;i<text.length;i++){h^=text.charCodeAt(i);h=Math.imul(h,16777619)>>>0}
  function fin(cx,cy){return x>=cx&&x<cx+7&&y>=cy&&y<cy+7}
  for(y=0;y<n;y++)for(x=0;x<n;x++){
    var f=fin(0,0)?[0,0]:fin(n-7,0)?[n-7,0]:fin(0,n-7)?[0,n-7]:null,on;
    if(f){var dx=x-f[0],dy=y-f[1];on=dx===0||dx===6||dy===0||dy===6||(dx>=2&&dx<=4&&dy>=2&&dy<=4)}
    else if((x<8&&y<8)||(x>n-9&&y<8)||(x<8&&y>n-9))on=false;
    else{h^=(x*31+y*17);h=Math.imul(h,16777619)>>>0;on=(h>>>7)%5<2}
    if(on)cells.push('M'+x+' '+y+'h1v1h-1z')}
  return '<svg class="qr" viewBox="-2 -2 '+(n+4)+' '+(n+4)+'" width="'+(size||96)+'" height="'+(size||96)+'" aria-hidden="true"><rect x="-2" y="-2" width="'+(n+4)+'" height="'+(n+4)+'" fill="#fff"/><path d="'+cells.join('')+'" fill="#111"/></svg>'}

// 电子凭证（填报端、后台、打印共用一个样子）
function voucher(r){
  var f=form(r.f),k=stKey(r),rows=[],rj=lastReject(r);
  if(f.gen)rows=vRows(r,f);
  else if(r.f==='qj')rows=[['姓名',r.v.name],['部门',r.v.dept],['类型',r.v.kind],['时间',mdd(r.v.start)+' 至 '+mdd(r.v.end)+'，共 '+nDays(r)+' 天'],['事由',r.v.reason]];
  else rows=[['事项',r.v.item],['报送单位',r.v.unit],['报送人',r.v.name],['附件',(r.v.files||[]).length+' 个'+((r.v.photos||[]).length?'，照片 '+r.v.photos.length+' 张':'')]];
  if(r.back)rows.push(['销假',md(r.back.date)+' 返校']);
  var passBy=r.log.filter(function(l){return l.t==='pass'}).map(function(l){return l.role+' '+l.by}).join('、');
  var stamp=k==='approved'||k==='done'||k==='over'?'<div class="vc__stamp ok">'+(k==='done'?'已销假':'已通过')+'<small>'+(f.gen?esc(ORG.name.slice(0,6)):ORG.short+'·'+(r.f==='qj'?'审批':'教务处'))+'</small></div>':
    k==='rejected'?'<div class="vc__stamp no">'+(r.f==='bs'?'已退回':'已驳回')+'</div>':'<div class="vc__stamp wait">待审核</div>';
  return '<div class="vc" style="--vc:'+f.color+'"><div class="vc__hd"><b>'+esc(ORG.name)+'</b><span>'+esc(f.voucher)+'</span></div>'+
   '<div class="vc__code"><small>编号</small><b>'+r.code+'</b></div>'+
   '<dl class="vc__kv">'+rows.map(function(x){return '<dt>'+esc(x[0])+'</dt><dd>'+esc(x[1])+'</dd>'}).join('')+'</dl>'+
   (rj&&r.st==='rejected'?'<p class="vc__rj"><b>'+(r.f==='bs'?'退回原因':'驳回原因')+'</b>'+esc(rj.note)+'</p>':'')+
   '<div class="vc__ft">'+qr(r.code,84)+'<div><p>提交 '+r.at+(r.ver>1?' · 第 '+r.ver+' 次':'')+'</p>'+(passBy&&r.st!=='rejected'?'<p>审批 '+esc(passBy)+'</p>':'')+'<p>凭编号'+(f.gen&&!f.phoneKey?'':'或手机号')+'查进度</p></div></div>'+stamp+'</div>'}

// 带配置的凭证：前 6 项文字字段（手机号打码、太长截断），图片附件合成一行
function vRows(r,f){var rows=[],media=[];
  f.fields.forEach(function(x){var v=r.v[x.k];if(v==null||v===''||(typeof v!=='string'&&typeof v!=='number'&&!v.length))return;
    if(x.type==='image'){media.push(v.length+' 张图片');return}if(x.type==='file'){media.push(v.length+' 个文件');return}
    if(rows.length>=6)return;var s=x.type==='phone'?maskPhone(String(v)):String(v);if(s.length>40)s=s.slice(0,40)+'…';rows.push([x.label,s])});
  if(media.length)rows.push(['附件',media.join('，')]);return rows}

/* ---------- 导出 Excel（真的 .xlsx：几张 XML 用不压缩的 zip 打包） ---------- */
function u8(s){if(window.TextEncoder)return new TextEncoder().encode(s);var b=unescape(encodeURIComponent(s)),a=new Uint8Array(b.length);for(var i=0;i<b.length;i++)a[i]=b.charCodeAt(i);return a}
var CRC=(function(){var t=[],c,n,k;for(n=0;n<256;n++){c=n;for(k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;t[n]=c>>>0}return t})();
function crc32(a){var c=-1;for(var i=0;i<a.length;i++)c=CRC[(c^a[i])&255]^(c>>>8);return (c^-1)>>>0}
function zip(files){
  var parts=[],cen=[],off=0;
  function h16(v){return [v&255,v>>>8&255]}function h32(v){return [v&255,v>>>8&255,v>>>16&255,v>>>24&255]}
  files.forEach(function(f){var nm=u8(f.n),d=u8(f.d),c=crc32(d);
    var lh=[].concat([0x50,0x4b,3,4],h16(20),h16(0x0800),h16(0),h16(0),h16(0x21),h32(c),h32(d.length),h32(d.length),h16(nm.length),h16(0));
    parts.push(new Uint8Array(lh),nm,d);
    cen.push(new Uint8Array([].concat([0x50,0x4b,1,2],h16(20),h16(20),h16(0x0800),h16(0),h16(0),h16(0x21),h32(c),h32(d.length),h32(d.length),h16(nm.length),h16(0),h16(0),h16(0),h16(0),h32(0),h32(off))),nm);
    off+=lh.length+nm.length+d.length});
  var cs=0;cen.forEach(function(x){cs+=x.length});
  var end=new Uint8Array([].concat([0x50,0x4b,5,6],h16(0),h16(0),h16(files.length),h16(files.length),h32(cs),h32(off),h16(0)));
  var all=parts.concat(cen,[end]),len=0;all.forEach(function(x){len+=x.length});
  var out=new Uint8Array(len),p=0;all.forEach(function(x){out.set(x,p);p+=x.length});return out}
function xesc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]}).replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g,'')}
function colName(i){var s='';i++;while(i>0){var m=(i-1)%26;s=String.fromCharCode(65+m)+s;i=Math.floor((i-1)/26)}return s}
function xlsx(sheetName,rows,widths){
  var sd=rows.map(function(row,ri2){return '<row r="'+(ri2+1)+'">'+row.map(function(v,ci){var ref=colName(ci)+(ri2+1),s=ri2===0?' s="1"':'';
    if(typeof v==='number')return '<c r="'+ref+'"'+s+'><v>'+v+'</v></c>';
    return '<c r="'+ref+'" t="inlineStr"'+s+'><is><t xml:space="preserve">'+xesc(v)+'</t></is></c>'}).join('')+'</row>'}).join('');
  var cols='<cols>'+(widths||[]).map(function(w,i){return '<col min="'+(i+1)+'" max="'+(i+1)+'" width="'+w+'" customWidth="1"/>'}).join('')+'</cols>';
  var X='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
  return zip([
   {n:'[Content_Types].xml',d:X+'<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>'},
   {n:'_rels/.rels',d:X+'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>'},
   {n:'xl/workbook.xml',d:X+'<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="'+xesc(String(sheetName).replace(/[\[\]:*?\/\\']/g,' ').slice(0,31)||'Sheet1')+'" sheetId="1" r:id="rId1"/></sheets></workbook>'},
   {n:'xl/_rels/workbook.xml.rels',d:X+'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>'},
   {n:'xl/styles.xml',d:X+'<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><name val="等线"/></font><font><b/><sz val="11"/><name val="等线"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFE8F1EE"/></patternFill></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="2"><xf/><xf fontId="1" fillId="2" applyFont="1" applyFill="1"/></cellXfs></styleSheet>'},
   {n:'xl/worksheets/sheet1.xml',d:X+'<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>'+cols+'<sheetData>'+sd+'</sheetData><autoFilter ref="A1:'+colName(rows[0].length-1)+rows.length+'"/></worksheet>'}
  ])}
function exportRows(list,fid){
  var f=form(fid),flds=f.fields,head=['编号','提交时间','状态'].concat(flds.map(function(x){return x.label}));
  if(fid==='qj')head.push('天数','销假日期');head.push('审核人','审核时间',f.gen?'驳回原因':'驳回 / 退回原因','提交次数');
  var rows=[head];
  list.forEach(function(r){var lastA=null;r.log.forEach(function(l){if(l.t==='pass'||l.t==='reject')lastA=l});var rj=r.st==='rejected'?lastReject(r):null;
    var row=[r.code,r.at,stName(r)].concat(flds.map(function(x){return valText(x,r.v[x.k])}));
    if(fid==='qj')row.push(nDays(r),r.back?r.back.date:'');
    row.push(lastA?lastA.by:'',lastA?lastA.at:'',rj?rj.note:'',r.ver);rows.push(row)});
  return rows}
function download(name,bytes,mime){
  var blob=new Blob([bytes],{type:mime});
  if(window.navigator&&navigator.msSaveOrOpenBlob){navigator.msSaveOrOpenBlob(blob,name);return true}
  var a=document.createElement('a'),u=URL.createObjectURL(blob);a.href=u;a.download=name;a.style.display='none';document.body.appendChild(a);a.click();
  setTimeout(function(){URL.revokeObjectURL(u);a.remove()},1500);return true}
var inApp=/MicroMessenger|AliApp|Fleamarket|IdleFish|DingTalk/i.test(navigator.userAgent);

// 图片压缩成小图存本地（演示存在浏览器里，存不了原图）
function shrink(file,cb){
  var rd=new FileReader();rd.onload=function(){var img=new Image();img.onload=function(){
    var m=900,w=img.width,h=img.height,k=Math.min(1,m/Math.max(w,h)),c=document.createElement('canvas');c.width=Math.round(w*k);c.height=Math.round(h*k);
    c.getContext('2d').drawImage(img,0,0,c.width,c.height);var u;try{u=c.toDataURL('image/jpeg',.72)}catch(e){u=rd.result}cb(u)};
    img.onerror=function(){cb(null)};img.src=rd.result};rd.onerror=function(){cb(null)};rd.readAsDataURL(file)}

// 驳回常用原因：带配置的按字段名拼
function quick(fid){var f=form(fid);return f&&f.gen?rejReasons(f):null}
window.DJ={KEY:KEY,ORG:ORG,P:PRESET,PERR:PERR,QS:PRESET?'?p='+PRAW:'',PHKEY:PRESET?'dengji-myphone-'+PSEED.toString(36):'dengji-myphone',THEMES:THEMES,
  phoneOf:phoneOf,summary:summary,sampleV:sampleV,quick:quick,ppl:PPL,DEPTS:DEPTS,CLASSES:CLASSES,UNITS:UNITS,DEMO:DEMO,TYPES:TYPES,DUE:DUE,TODAY:TODAY,
  load:load,save:save,reset:reset,reload:reload,get S(){return S||load()},defaultForms:defaultForms,
  form:form,rec:rec,nDays:nDays,overdue:overdue,onLeave:onLeave,stKey:stKey,stName:stName,lastReject:lastReject,nextRole:nextRole,
  byPhoneOrCode:byPhoneOrCode,who:who,title:title,groupOf:groupOf,submit:submit,resubmit:resubmit,pass:pass,reject:reject,back:back,
  esc:esc,when:when,dayLabel:dayLabel,md:md,mdd:mdd,wk:wk,addDays:addDays,dn:dn,days:days,stamp:stamp,maskPhone:maskPhone,fmtSize:fmtSize,
  valText:valText,logText:logText,voucher:voucher,qr:qr,xlsx:xlsx,exportRows:exportRows,download:download,inApp:inApp,shrink:shrink,docImg:docImg};
})();
