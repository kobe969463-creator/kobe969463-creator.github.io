/* 演示版：考试程序原来的接口（Go，api_exam.go / api_admin.go）照搬到浏览器里，数据存在这台设备的浏览器（localStorage）。
   判分、抽题、自动交卷、成绩筛选的规则跟原程序一样。只用 ES5。 */
(function (w) {
  'use strict';
  var KEY = 'kaoshi-demo-v1';          // 题库、成绩、设置、日志
  var IMG_KEY = KEY + '-img';          // 老师在演示里自己传的片子（压成 jpg 的 dataURL）
  var OUT_KEY = KEY + '-out';          // 点了「退出」= '1'
  var FAIL_KEY = KEY + '-fail';        // 密码输错次数 / 锁到什么时候
  var SEED = w.KAOSHI_SEED || { questions: [], exams: [], grades: [] };
  var SECONDS = 40 * 60, COUNT = 10, GRACE = 30, VERSION = '1.0.0', PORT = 8080;
  var DATA_DIR = 'D:\\呼吸科影像考试\\data';
  var INIT_PW = '12345678';

  var memImgs = {};   // 存不进 localStorage 的上传图片，至少这次打开还能看
  var seedImgs = {};
  (function () {
    for (var i = 0; i < SEED.questions.length; i++) {
      for (var k = 0; k < SEED.questions[i].images.length; k++) { seedImgs[SEED.questions[i].images[k]] = true; }
    }
  })();

  // ---------- 小工具 ----------
  function now() { return Math.floor(new Date().getTime() / 1000); }
  function pad(n) { return n < 10 ? '0' + n : String(n); }
  function d2(t) { return new Date(t * 1000); }
  function fmtTime(unix) {
    if (!unix) { return ''; }
    var d = d2(unix);
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes());
  }
  function fmtLong(unix) { var d = d2(unix); return fmtTime(unix) + ':' + pad(d.getSeconds()); }
  function fmtDur(sec) { if (sec < 0) { sec = 0; } return Math.floor(sec / 60) + ' 分 ' + pad(sec % 60) + ' 秒'; }
  function token(n) {
    var cs = 'abcdefghijklmnopqrstuvwxyz0123456789', s = '';
    for (var i = 0; i < n; i++) { s += cs.charAt(Math.floor(Math.random() * cs.length)); }
    return s;
  }
  function fakeIP() { return '192.168.1.' + (21 + Math.floor(Math.random() * 38)); }
  function trim(s) { return String(s == null ? '' : s).replace(/^[\s\u3000]+|[\s\u3000]+$/g, ''); }
  function runeLen(s) { return Array.from ? Array.from(String(s)).length : String(s).length; }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function lsGet(k) { try { return w.localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { w.localStorage.setItem(k, v); return true; } catch (e) { return false; } }
  function lsDel(k) { try { w.localStorage.removeItem(k); } catch (e) { /* 不支持 */ } }

  // ---------- 数据：第一次打开按 seed 生成，日期按访客的「今天」往前推 ----------
  var db = null;
  function seedDB() {
    var t = new Date();
    var y = t.getFullYear(), m = t.getMonth(), d = t.getDate();
    function at(rel) { return Math.floor(new Date(y, m, d - rel[0], 0, 0, rel[1]).getTime() / 1000); }
    var x = {
      v: 1, nextQid: 1, grades: SEED.grades.slice(), pw: INIT_PW, pwChanged: '',
      started: Math.floor(new Date(y, m, d - 26, 7, 52, 18).getTime() / 1000),
      questions: [], exams: [], log: []
    };
    var ev = [];
    for (var i = 0; i < SEED.questions.length; i++) {
      var q = clone(SEED.questions[i]);
      x.questions.push(q);
      if (q.id >= x.nextQid) { x.nextQid = q.id + 1; }
    }
    for (var j = 0; j < SEED.exams.length; j++) {
      var s = SEED.exams[j];
      var st = at(s.start);
      var e = {
        id: token(24), name: s.name, grade: s.grade, started_at: st, duration: s.duration, deadline: st + s.duration,
        questions: s.questions, answers: s.answers, results: s.results, submitted_at: st + s.used, auto: s.auto,
        score: s.score, correct: s.correct, wrong: s.wrong, blank: s.blank
      };
      x.exams.push(e);
      var ip = fakeIP();
      ev.push([st, '开考：' + e.name + '（' + e.grade + '），' + e.questions.length + ' 道题，来自 ' + ip]);
      ev.push([e.submitted_at, '交卷：' + e.name + '（' + e.grade + '）' + e.score + ' 分，对 ' + e.correct + ' 错 ' + e.wrong + ' 未填 ' + e.blank + '，' + (e.auto ? '到时自动交卷' : '手动交卷')]);
      if (j % 9 === 4) { ev.push([e.submitted_at + 1200, '后台登录（192.168.1.20）']); }
      if (j % 9 === 5) { ev.push([e.submitted_at + 300, '导出 Excel：' + (j + 1) + ' 条成绩（年级= 日期=～）']); }
    }
    ev.push([x.started, '启动：版本 ' + VERSION + '，端口 ' + PORT + '，考试时长 ' + SECONDS + ' 秒，数据文件夹 ' + DATA_DIR]);
    ev.push([x.started + 2, '导入初始题库：' + x.questions.length + ' 道题，缺图 0 张']);
    ev.push([x.started + 2, '生成初始密码，已写入 初始密码.txt']);
    ev.push([x.started + 380, '后台登录（192.168.1.20）']);
    ev.sort(function (a, b) { return a[0] - b[0]; });
    for (var k = 0; k < ev.length; k++) { x.log.push(fmtLong(ev[k][0]) + '  ' + ev[k][1]); }
    return x;
  }
  var memDB = null;   // 浏览器存不了（无痕模式、存满了）就留在内存里，这次打开照样能用
  function load() {
    var x = memDB;
    if (!x) {
      var raw = lsGet(KEY);
      if (raw) { try { x = JSON.parse(raw); } catch (e) { x = null; } }
    }
    if (!x || x.v !== 1 || !x.questions) { db = seedDB(); save(); x = db; }
    db = x;
    finalizeOverdue();
    return db;
  }
  function save() { if (memDB || !lsSet(KEY, JSON.stringify(db))) { memDB = db; } }
  function logf(msg) {
    db.log.push(fmtLong(now()) + '  ' + msg);
    if (db.log.length > 400) { db.log = db.log.slice(db.log.length - 400); }
  }
  function uploads() {
    var u = {};
    try { u = JSON.parse(lsGet(IMG_KEY) || '{}') || {}; } catch (e) { u = {}; }
    for (var k in memImgs) { if (memImgs.hasOwnProperty(k)) { u[k] = memImgs[k]; } }
    return u;
  }

  // ---------- 判分：去掉空格和全半角标点，全角转半角，小写；写到任一关键词算对 ----------
  var STRIP;
  try { STRIP = new RegExp('[\\s\\p{P}\\p{S}\\p{C}]', 'gu'); }
  catch (e) { STRIP = /[\s\u0000-\u002f\u003a-\u0040\u005b-\u0060\u007b-\u00bf\u2000-\u206f\u3000-\u303f\uff00-\uff0f\uff1a-\uff20\uff3b-\uff40\uff5b-\uff65]/g; }
  function normalize(s) {
    s = String(s || '').replace(/\u3000/g, '').replace(/[\uff01-\uff5e]/g, function (c) { return String.fromCharCode(c.charCodeAt(0) - 0xfee0); });
    return s.replace(STRIP, '').toLowerCase();
  }
  function judge(ans, kws) {
    var a = normalize(ans);
    if (!a) { return false; }
    for (var i = 0; i < kws.length; i++) { var k = normalize(kws[i]); if (k && a.indexOf(k) > -1) { return true; } }
    return false;
  }

  // ---------- 题 ----------
  function noParts(no) {
    var ps = String(no).split(/[.．\-]/), out = [];
    for (var i = 0; i < ps.length; i++) {
      if (!trim(ps[i])) { continue; }
      var f = parseFloat(trim(ps[i]));
      out.push(isNaN(f) || !/^[\d.]+$/.test(trim(ps[i])) ? 1e9 : f);
    }
    return out;
  }
  function lessNo(a, b) {
    var pa = noParts(a), pb = noParts(b);
    for (var i = 0; i < pa.length && i < pb.length; i++) { if (pa[i] !== pb[i]) { return pa[i] < pb[i] ? -1 : 1; } }
    if (pa.length !== pb.length) { return pa.length < pb.length ? -1 : 1; }
    return a < b ? -1 : (a > b ? 1 : 0);
  }
  function listQuestions() {
    var out = [];
    for (var i = 0; i < db.questions.length; i++) { if (!db.questions[i].deleted) { out.push(db.questions[i]); } }
    return out.sort(function (a, b) { return lessNo(a.no, b.no); });
  }
  function pubQ(q) { return { id: q.id, no: q.no, group: q.group, diagnosis: q.diagnosis, keywords: q.keywords.slice(), analysis: q.analysis, hint: q.hint, images: q.images.slice() }; }
  function getQuestion(id) {
    for (var i = 0; i < db.questions.length; i++) { if (db.questions[i].id === id && !db.questions[i].deleted) { return db.questions[i]; } }
    return null;
  }
  function defaultGroup(no) { var i = String(no).search(/[.．]/); return i > 0 ? String(no).slice(0, i) : String(no); }
  function splitKeywords(s) {
    var ps = String(s).split(/[\/／、,，;；|\n]/), out = [];
    for (var i = 0; i < ps.length; i++) { var p = trim(ps[i]); if (p) { out.push(p); } }
    return out;
  }
  function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  // 同一组（同一种病）一场只出一道；有图的题才抽
  function pickQuestions(qs, n) {
    var by = {}, keys = [];
    for (var i = 0; i < qs.length; i++) {
      if (!qs[i].images.length) { continue; }
      if (!by[qs[i].group]) { by[qs[i].group] = []; keys.push(qs[i].group); }
      by[qs[i].group].push(qs[i]);
    }
    shuffle(keys);
    keys = keys.slice(0, n);
    var out = [];
    for (var k = 0; k < keys.length; k++) { var g = by[keys[k]]; out.push(g[Math.floor(Math.random() * g.length)]); }
    return out;
  }

  // ---------- 考试 ----------
  function findExam(id) {
    for (var i = 0; i < db.exams.length; i++) { if (db.exams[i].id === id) { return db.exams[i]; } }
    return null;
  }
  function remaining(e) { return Math.max(0, e.deadline - now()); }
  function cleanAnswers(a, n) {
    var out = [];
    for (var i = 0; i < n; i++) {
      var s = trim(a && a[i] != null ? a[i] : '');
      if (runeLen(s) > 200) { s = Array.from(s).slice(0, 200).join(''); }
      out.push(s);
    }
    return out;
  }
  // 交卷判分。answers 为 null 时用已保存的答案；过了宽限期客户端发来的答案也不认
  function finalize(e, answers, auto) {
    if (e.submitted_at) { return; }
    var t = now();
    var ans = (answers && t <= e.deadline + GRACE) ? answers : e.answers;
    ans = cleanAnswers(ans, e.questions.length);
    if (t >= e.deadline) { auto = true; }
    var res = [], c = 0, wr = 0, b = 0;
    for (var i = 0; i < e.questions.length; i++) {
      res[i] = judge(ans[i], e.questions[i].keywords || []);
      if (res[i]) { c++; } else if (ans[i] === '') { b++; } else { wr++; }
    }
    e.answers = ans; e.results = res; e.submitted_at = Math.min(t, e.deadline); e.auto = !!auto;
    e.score = c * 10; e.correct = c; e.wrong = wr; e.blank = b;
    logf('交卷：' + e.name + '（' + e.grade + '）' + e.score + ' 分，对 ' + c + ' 错 ' + wr + ' 未填 ' + b + '，' + (auto ? '到时自动交卷' : '手动交卷'));
  }
  // 学生关了页面没回来的，到点后自己交卷（原程序服务器每 15 秒查一次）
  function finalizeOverdue() {
    var t = now(), changed = false;
    for (var i = 0; i < db.exams.length; i++) {
      var e = db.exams[i];
      if (!e.submitted_at && e.deadline < t - GRACE) { finalize(e, null, true); changed = true; }
    }
    if (changed) { save(); }
  }
  function resultPayload(e, withKw) {
    var qs = [];
    for (var i = 0; i < e.questions.length; i++) {
      var q = e.questions[i];
      var r = { no: q.no, images: q.images || [], hint: q.hint, answer: e.answers[i] || '', correct: !!e.results[i], diagnosis: q.diagnosis, analysis: q.analysis };
      if (withKw) { r.keywords = q.keywords || []; }
      qs.push(r);
    }
    var used = Math.min(e.submitted_at - e.started_at, e.duration);
    return {
      id: e.id, name: e.name, grade: e.grade, score: e.score, total: e.questions.length * 10,
      correct: e.correct, wrong: e.wrong, blank: e.blank, auto: e.auto,
      started: fmtTime(e.started_at), submitted: fmtTime(e.submitted_at), used: used, usedText: fmtDur(used), questions: qs
    };
  }

  // ---------- 成绩筛选 ----------
  function parseDay(s) {
    s = trim(s);
    if (!s) { return 0; }
    var m = s.match(/^(\d{4})\D?(\d{1,2})\D?(\d{1,2})\D?$/);
    if (!m) { return null; }
    var y = +m[1], mo = +m[2], d = +m[3];
    var t = new Date(y, mo - 1, d);
    if (y < 2000 || y > 2100 || t.getFullYear() !== y || t.getMonth() !== mo - 1 || t.getDate() !== d) { return null; }
    return Math.floor(t.getTime() / 1000);
  }
  function queryResults(q) {
    var grade = trim(q.grade || ''), hideEmpty = q.hideEmpty === '1';
    var from = parseDay(q.from || ''), to = parseDay(q.to || '');
    if (from === null || to === null) { return { err: '日期格式像 2026-11-07' }; }
    if (to) { var td = d2(to); to = Math.floor(new Date(td.getFullYear(), td.getMonth(), td.getDate() + 1).getTime() / 1000); }
    if (from && to && from >= to) { return { err: '开始日期不能晚于结束日期' }; }
    var done = [];
    for (var i = 0; i < db.exams.length; i++) { if (db.exams[i].submitted_at) { done.push(db.exams[i]); } }
    done.sort(function (a, b) { return (a.submitted_at - b.submitted_at) || (a.started_at - b.started_at); });
    var count = {}, all = [];
    for (var j = 0; j < done.length; j++) {
      var e = done[j], key = e.name + '\u0000' + e.grade;
      count[key] = (count[key] || 0) + 1;
      var used = Math.min(e.submitted_at - e.started_at, e.duration);
      all.push({ id: e.id, name: e.name, grade: e.grade, score: e.score, total: e.questions.length * 10, correct: e.correct, wrong: e.wrong, blank: e.blank,
        submitted: fmtTime(e.submitted_at), auto: e.auto, used: fmtDur(used), attempt: count[key], empty: e.correct === 0 && e.wrong === 0, _ts: e.submitted_at, _e: e });
    }
    var out = [], hidden = 0;
    for (var k = all.length - 1; k >= 0; k--) {
      var r = all[k];
      r.attempts = count[r.name + '\u0000' + r.grade];
      if (grade && r.grade !== grade) { continue; }
      if (from && r._ts < from) { continue; }
      if (to && r._ts >= to) { continue; }
      if (hideEmpty && r.empty) { hidden++; continue; }
      out.push(r);
    }
    return { list: out, hidden: hidden };
  }
  function inProgress() {
    var n = 0, t = now();
    for (var i = 0; i < db.exams.length; i++) { if (!db.exams[i].submitted_at && db.exams[i].deadline >= t) { n++; } }
    return n;
  }
  function groupsOf(qs, needImg) {
    var g = {}, n = 0;
    for (var i = 0; i < qs.length; i++) { if ((!needImg || qs[i].images.length) && !g[qs[i].group]) { g[qs[i].group] = true; n++; } }
    return n;
  }

  // ---------- 登录 ----------
  function authed() { return lsGet(OUT_KEY) !== '1'; }
  function fails() { try { return JSON.parse(lsGet(FAIL_KEY) || 'null') || { n: 0, until: 0 }; } catch (e) { return { n: 0, until: 0 }; } }
  function lockedFor() { var f = fails(); return f.until > now() ? f.until - now() : 0; }
  function fail() {
    var f = fails();
    if (f.until && f.until <= now()) { f = { n: 0, until: 0 }; }
    f.n++;
    if (f.n >= 5) { f.until = now() + 300; }
    lsSet(FAIL_KEY, JSON.stringify(f));
    return f.n >= 5 ? 0 : 5 - f.n;
  }

  // ---------- 接口 ----------
  function ok(body) { return { status: 200, body: body }; }
  function er(status, msg) { return { status: status, body: { error: msg } }; }

  var GET = {
    '/api/config': function () {
      var qs = listQuestions();
      return ok({ grades: db.grades, minutes: SECONDS / 60, seconds: SECONDS, count: Math.min(COUNT, groupsOf(qs, true)), version: VERSION });
    },
    '/api/exam/state': function (q) {
      var e = findExam(q.id);
      if (!e) { return er(404, '找不到这场考试'); }
      if (!e.submitted_at && now() > e.deadline + GRACE) { finalize(e, null, true); save(); }
      var qs = [];
      for (var i = 0; i < e.questions.length; i++) { qs.push({ images: e.questions[i].images || [], hint: e.questions[i].hint }); }
      return ok({ id: e.id, name: e.name, grade: e.grade, submitted: !!e.submitted_at, remaining: remaining(e), duration: e.duration, questions: qs, answers: cleanAnswers(e.answers, e.questions.length) });
    },
    '/api/exam/result': function (q) {
      var e = findExam(q.id);
      if (!e) { return er(404, '找不到这场考试'); }
      if (!e.submitted_at) { return er(409, '还没交卷'); }
      return ok(resultPayload(e, false));
    },
    '/api/admin/results': function (q) {
      var r = queryResults(q);
      if (r.err) { return er(400, r.err); }
      var seen = {}, grades = [], extra = [];
      for (var i = 0; i < db.grades.length; i++) { if (!seen[db.grades[i]]) { seen[db.grades[i]] = true; grades.push(db.grades[i]); } }
      for (var j = 0; j < db.exams.length; j++) {
        var g = db.exams[j].grade;
        if (db.exams[j].submitted_at && !seen[g]) { seen[g] = true; extra.push(g); }
      }
      extra.sort();
      var items = [];
      for (var k = 0; k < r.list.length; k++) { var it = {}, s = r.list[k]; for (var p in s) { if (s.hasOwnProperty(p) && p.charAt(0) !== '_') { it[p] = s[p]; } } items.push(it); }
      return ok({ items: items, inProgress: inProgress(), grades: grades.concat(extra), hiddenEmpty: r.hidden });
    },
    '/api/admin/result': function (q) {
      var e = findExam(q.id);
      if (!e) { return er(404, '找不到这条成绩'); }
      if (!e.submitted_at) { return er(409, '这场考试还没交卷'); }
      return ok(resultPayload(e, true));
    },
    '/api/admin/questions': function () {
      var qs = listQuestions(), items = [];
      for (var i = 0; i < qs.length; i++) { items.push(pubQ(qs[i])); }
      return ok({ items: items, groups: groupsOf(qs, false), drawGroups: groupsOf(qs, true), perExam: COUNT });
    },
    '/api/admin/question': function (q) {
      var it = getQuestion(parseInt(q.id, 10));
      return it ? ok(pubQ(it)) : er(404, '找不到这道题（可能已经删了）');
    },
    '/api/admin/status': function () {
      var qs = listQuestions(), results = 0;
      for (var i = 0; i < db.exams.length; i++) { if (db.exams[i].submitted_at) { results++; } }
      var up = now() - db.started, h = Math.floor(up / 3600);
      var upText = h >= 24 ? Math.floor(h / 24) + ' 天 ' + (h % 24) + ' 小时' : h + ' 小时 ' + Math.floor(up / 60) % 60 + ' 分';
      return ok({
        version: VERSION, started: fmtLong(db.started), uptime: upText, dataDir: DATA_DIR,
        questions: qs.length, groups: groupsOf(qs, false), results: results, inProgress: inProgress(),
        minutes: SECONDS / 60, seconds: SECONDS, count: COUNT, addrs: ['http://192.168.1.20:' + PORT], port: PORT,
        grades: db.grades, log: db.log.slice(-50), passwordChanged: !!db.pwChanged
      });
    }
  };

  var POST = {
    '/api/exam/start': function (d) {
      var name = String(d.name || '').split(/\s+/).join(' ').replace(/^ | $/g, ''), grade = trim(d.grade);
      if (!name) { return er(400, '请填写姓名'); }
      if (runeLen(name) > 20) { return er(400, '姓名太长了'); }
      if (!grade || runeLen(grade) > 20) { return er(400, '请选择年级'); }
      var picked = pickQuestions(listQuestions(), COUNT);
      if (!picked.length) { return er(400, '题库里还没有题，请老师先在后台加题'); }
      var snap = [];
      for (var i = 0; i < picked.length; i++) {
        var q = picked[i];
        snap.push({ qid: q.id, no: q.no, group: q.group, diagnosis: q.diagnosis, keywords: q.keywords.slice(), analysis: q.analysis, hint: q.hint, images: q.images.slice() });
      }
      var t = now(), id = token(24);
      db.exams.push({ id: id, name: name, grade: grade, started_at: t, duration: SECONDS, deadline: t + SECONDS, questions: snap,
        answers: cleanAnswers([], snap.length), results: [], submitted_at: 0, auto: false, score: 0, correct: 0, wrong: 0, blank: 0 });
      logf('开考：' + name + '（' + grade + '），' + snap.length + ' 道题，来自 ' + fakeIP());
      save();
      return ok({ id: id });
    },
    '/api/exam/save': function (d) {
      var e = findExam(d.id);
      if (!e) { return er(404, '找不到这场考试'); }
      if (e.submitted_at) { return ok({ submitted: true, remaining: 0 }); }
      if (now() > e.deadline + GRACE) { finalize(e, null, true); save(); return ok({ submitted: true, remaining: 0 }); }
      e.answers = cleanAnswers(d.answers, e.questions.length);
      save();
      return ok({ submitted: false, remaining: remaining(e) });
    },
    '/api/exam/submit': function (d) {
      var e = findExam(d.id);
      if (!e) { return er(404, '找不到这场考试'); }
      finalize(e, d.answers || null, !!d.auto);
      save();
      return ok({ ok: true });
    },
    '/api/login': function (d) {
      var lf = lockedFor();
      if (lf > 0) { return er(429, '密码输错太多次，请 ' + (Math.floor(lf / 60) + 1) + ' 分钟后再试'); }
      if (String(d.password || '') !== db.pw) {
        var left = fail();
        logf('后台登录失败（192.168.1.20）');
        save();
        return left === 0 ? er(429, '密码输错 5 次，请 5 分钟后再试') : er(401, '密码不对，还能再试 ' + left + ' 次');
      }
      lsDel(FAIL_KEY);
      lsDel(OUT_KEY);
      logf('后台登录（192.168.1.20）');
      save();
      return ok({ ok: true });
    },
    '/api/admin/logout': function () { lsSet(OUT_KEY, '1'); return ok({ ok: true }); },
    '/api/admin/password': function (d) {
      var lf = lockedFor();
      if (lf > 0) { return er(429, '原密码输错太多次，请 ' + (Math.floor(lf / 60) + 1) + ' 分钟后再试'); }
      if (String(d.old || '') !== db.pw) {
        var left = fail();
        return left === 0 ? er(429, '原密码输错 5 次，请 5 分钟后再试') : er(400, '原密码不对，还能再试 ' + left + ' 次');
      }
      var nw = String(d['new'] || '');
      if (nw === d.old) { return er(400, '新密码不能和原来一样'); }
      if (runeLen(nw) < 6) { return er(400, '新密码至少 6 位'); }
      if (runeLen(nw) > 64) { return er(400, '新密码太长了'); }
      lsDel(FAIL_KEY);
      db.pw = nw;
      db.pwChanged = fmtLong(now());
      logf('后台密码已修改（192.168.1.20）');
      save();
      return ok({ ok: true });
    },
    '/api/admin/result/delete': function (d) {
      var e = findExam(d.id);
      if (!e) { return er(404, '找不到这条成绩'); }
      db.exams.splice(db.exams.indexOf(e), 1);
      logf('删除成绩：' + e.name + '（' + e.grade + '）' + e.score + ' 分 ' + fmtTime(e.submitted_at));
      save();
      return ok({ ok: true });
    },
    '/api/admin/question/save': function (d) {
      var q = {
        id: parseInt(d.id, 10) || 0, no: trim(String(d.no || '').replace(/．/g, '.')), group: trim(d.group), diagnosis: trim(d.diagnosis),
        analysis: trim(d.analysis), hint: trim(d.hint), keywords: [], images: []
      };
      var seen = {}, ups = uploads();
      for (var i = 0; i < (d.keywords || []).length; i++) {
        var ps = splitKeywords(d.keywords[i]);
        for (var j = 0; j < ps.length; j++) { if (!seen[ps[j]]) { seen[ps[j]] = true; q.keywords.push(ps[j]); } }
      }
      for (var k = 0; k < (d.images || []).length; k++) { var im = d.images[k]; if (seedImgs[im] || ups[im]) { q.images.push(im); } }
      if (!q.no) { return er(400, '请填题号'); }
      if (runeLen(q.no) > 20) { return er(400, '题号太长了'); }
      if (!q.diagnosis) { return er(400, '请填诊断（标准答案）'); }
      if (!q.keywords.length) { return er(400, '请至少填一个关键词，不然这道题谁都答不对'); }
      if (!q.images.length) { return er(400, '请至少传一张片子'); }
      if (!q.group) { q.group = defaultGroup(q.no); }
      var qs = listQuestions();
      for (var n = 0; n < qs.length; n++) { if (qs[n].no === q.no && qs[n].id !== q.id) { return er(400, '题号 ' + q.no + ' 已经有了，换一个'); } }
      if (!q.id) {
        q.id = db.nextQid++;
        db.questions.push(q);
        logf('加题：' + q.no + ' 号 ' + q.diagnosis + '（' + q.images.length + ' 张图）');
      } else {
        var old = getQuestion(q.id);
        if (!old) { return er(404, '找不到这道题（可能已经删了）'); }
        db.questions[db.questions.indexOf(old)] = q;
        logf('改题：' + q.no + ' 号 ' + q.diagnosis);
      }
      save();
      return ok(pubQ(q));
    },
    '/api/admin/question/delete': function (d) {
      var q = getQuestion(parseInt(d.id, 10));
      if (!q) { return er(404, '找不到这道题'); }
      q.deleted = true;   // 只做标记删除：考过的成绩里还要显示片子
      logf('删题：' + q.no + ' 号 ' + q.diagnosis);
      save();
      return ok({ ok: true });
    },
    '/api/admin/settings': function (d) {
      var gs = [], seen = {};
      for (var i = 0; i < (d.grades || []).length; i++) {
        var g = trim(d.grades[i]);
        if (!g || seen[g]) { continue; }
        if (runeLen(g) > 20) { return er(400, '年级「' + g + '」太长了'); }
        seen[g] = true;
        gs.push(g);
      }
      if (!gs.length) { return er(400, '至少留一个年级'); }
      db.grades = gs;
      logf('年级选项改为：' + gs.join('、'));
      save();
      return ok({ grades: gs });
    }
  };

  // 上传片子：在浏览器里缩到长边 1200、压成 jpg，存起来
  function upload(fd, cb) {
    var files = fd && fd.getAll ? fd.getAll('files') : [];
    if (!files.length) { cb(er(400, '没收到图片')); return; }
    var names = [], bad = [], left = files.length;
    var stored = {};
    try { stored = JSON.parse(lsGet(IMG_KEY) || '{}') || {}; } catch (e) { stored = {}; }
    function done() {
      if (--left > 0) { return; }
      if (names.length) {
        if (!lsSet(IMG_KEY, JSON.stringify(stored))) {
          for (var i = 0; i < names.length; i++) { memImgs[names[i]] = stored[names[i]]; }
        }
        load(); logf('上传片子 ' + names.length + ' 张'); save();
      }
      cb(ok({ images: names, failed: bad }));
    }
    function one(f) {
      if (f.size > 15 * 1048576) { bad.push(f.name + '（超过 15MB）'); done(); return; }
      if (!/^image\/(jpeg|png|gif|bmp|webp)$/i.test(f.type || '')) { bad.push(f.name + '（不是 JPG / PNG 图片）'); done(); return; }
      var rd = new FileReader();
      rd.onerror = function () { bad.push(f.name); done(); };
      rd.onload = function () {
        var img = new Image();
        img.onerror = function () { bad.push(f.name + '（不是 JPG / PNG 图片）'); done(); };
        img.onload = function () {
          var s = Math.min(1, 1200 / Math.max(img.naturalWidth, img.naturalHeight));
          var c = document.createElement('canvas');
          c.width = Math.max(1, Math.round(img.naturalWidth * s));
          c.height = Math.max(1, Math.round(img.naturalHeight * s));
          var g = c.getContext('2d');
          g.fillStyle = '#000';
          g.fillRect(0, 0, c.width, c.height);
          g.drawImage(img, 0, 0, c.width, c.height);
          var name = token(16) + '.jpg';
          stored[name] = c.toDataURL('image/jpeg', 0.82);
          names.push(name);
          done();
        };
        img.src = rd.result;
      };
      rd.readAsDataURL(f);
    }
    for (var i = 0; i < files.length; i++) { one(files[i]); }
  }

  function parseQuery(s) {
    var q = {};
    if (!s) { return q; }
    var ps = s.split('&');
    for (var i = 0; i < ps.length; i++) {
      if (!ps[i]) { continue; }
      var kv = ps[i].split('=');
      try { q[decodeURIComponent(kv[0])] = decodeURIComponent((kv[1] || '').replace(/\+/g, ' ')); } catch (e) { /* 忽略 */ }
    }
    return q;
  }

  // 跟原来的 XMLHttpRequest 一样异步返回：cb(status, body)
  function request(method, url, data, cb) {
    var i = url.indexOf('?');
    var path = i > -1 ? url.slice(0, i) : url, q = parseQuery(i > -1 ? url.slice(i + 1) : '');
    var delay = 60 + Math.floor(Math.random() * 120);
    setTimeout(function () {
      load();
      if (path.indexOf('/api/admin/') === 0 && !authed()) { cb(401, { error: '请先登录老师后台', login: true }); return; }
      if (method === 'POST' && path === '/api/admin/upload') { upload(data, function (r) { cb(r.status, r.body); }); return; }
      var h = (method === 'GET' ? GET : POST)[path];
      var r = h ? h(method === 'GET' ? q : (data || {})) : er(404, '出错了（404），请再试一次');
      cb(r.status, clone(r.body));
    }, delay);
  }

  // ---------- 导出 Excel（两张表：成绩、每题作答；跟原程序导出的列一样） ----------
  function excelDate(unix) {
    var d = d2(unix);
    return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate(), d.getHours(), d.getMinutes(), d.getSeconds()) / 86400000 + 25569;
  }
  function exportData(qs) {
    load();
    var r = queryResults(parseQuery(qs));
    if (r.err) { return { error: r.err }; }
    var s1 = [['姓名', '年级', '分数', '满分', '答对', '答错', '未填', '交卷时间', '用时', '交卷方式', '第几次', '备注']];
    var s2 = [['姓名', '年级', '交卷时间', '第几题', '题号', '学生填的', '对错', '正确答案']];
    for (var i = 0; i < r.list.length; i++) {
      var row = r.list[i], e = row._e;
      s1.push([row.name, row.grade, row.score, row.total, row.correct, row.wrong, row.blank, { date: excelDate(e.submitted_at), text: fmtLong(e.submitted_at) },
        row.used, row.auto ? '到时自动交卷' : '手动交卷', row.attempt, row.empty ? '未作答' : '']);
      for (var k = 0; k < e.questions.length; k++) {
        var okk = !!e.results[k], a = e.answers[k] || '';
        s2.push([row.name, row.grade, { date: excelDate(e.submitted_at), text: fmtLong(e.submitted_at) }, k + 1, e.questions[k].no, a, okk ? '对' : (a === '' ? '未填' : '错'), e.questions[k].diagnosis]);
      }
    }
    var t = new Date();
    var name = '呼吸科影像考试成绩-' + t.getFullYear() + pad(t.getMonth() + 1) + pad(t.getDate()) + '-' + pad(t.getHours()) + pad(t.getMinutes()) + '.xlsx';
    logf('导出 Excel：' + r.list.length + ' 条成绩（年级=' + (parseQuery(qs).grade || '') + ' 日期=' + (parseQuery(qs).from || '') + '～' + (parseQuery(qs).to || '') + '）');
    save();
    return {
      name: name, count: r.list.length,
      sheets: [
        { name: '成绩', rows: s1, widths: [12, 10, 8, 8, 8, 8, 8, 21, 14, 14, 8, 10] },
        { name: '每题作答', rows: s2, widths: [12, 10, 21, 8, 8, 26, 8, 30] }
      ]
    };
  }

  w.KaoshiAPI = {
    request: request,
    authed: function () { return authed(); },
    password: function () { load(); return db.pw; },
    img: function (name) {
      if (seedImgs[name]) { return null; }
      if (memImgs[name]) { return memImgs[name]; }
      var u = uploads();
      return u[name] || null;
    },
    exportData: exportData,
    reset: function () { lsDel(KEY); lsDel(IMG_KEY); lsDel(OUT_KEY); lsDel(FAIL_KEY); memImgs = {}; memDB = null; db = null; load(); }
  };
})(window);
