/* 老师后台：成绩 / 单次详情 / 题库 / 加题改题 / 运行状态 / 改密码。只用 ES5。 */
(function () {
  'use strict';
  var $ = U.$;
  var main = $('main');
  var A = { admin: true };
  var ST = {
    filter: { grade: '', from: '', to: '', hideEmpty: true },
    scores: [], scoresPage: 1, bankPage: 1,
    bank: [], detail: null, form: null, delAction: null
  };
  var SCORE_SIZE = 30, BANK_SIZE = 20;

  function get(url, cb) { U.ajax('GET', url, null, cb, A); }
  function post(url, data, cb, opts) {
    var o = opts || {};
    o.admin = true;
    U.ajax('POST', url, data, cb, o);
  }
  function setTab(name) {
    var as = $('tabs').getElementsByTagName('a');
    for (var i = 0; i < as.length; i++) { U.toggleClass(as[i], 'on', as[i].getAttribute('data-tab') === name); }
  }
  function loading() { main.innerHTML = '<div class="panel"><div class="loading">正在读取…</div></div>'; }
  function failed(err) {
    main.innerHTML = '<div class="panel"><div class="empty"><b>没读出来</b>' + U.esc(err.message) + '<br><a href="javascript:location.reload()">刷新页面</a></div></div>';
  }
  function thumbs(imgs, group, title) {
    var h = '<div class="mini">';
    for (var i = 0; i < imgs.length; i++) {
      h += '<a class="thumb fitbox" href="javascript:;" data-zoom-group="' + U.esc(group) + '" data-i="' + i + '" data-title="' + U.esc(title) + '" aria-label="放大' + U.esc(title) + ' 图 ' + (i + 1) + '"><img src="' + U.img(imgs[i]) + '" alt=""></a>';
    }
    return h + '</div>';
  }
  function kwHTML(kws) {
    var h = '<div class="kw">';
    for (var i = 0; i < (kws || []).length; i++) { h += '<span>' + U.esc(kws[i]) + '</span>'; }
    return h + '</div>';
  }
  // 缩略图点开放大：同一组的图一起切
  var zoomGroups = {};
  U.delegate(main, 'click', '[data-zoom-group]', function (e, t) {
    e.preventDefault();
    var g = zoomGroups[t.getAttribute('data-zoom-group')] || [];
    var list = [];
    for (var i = 0; i < g.length; i++) { list.push(U.img(g[i])); }
    U.zoom(list, parseInt(t.getAttribute('data-i'), 10) || 0, t.getAttribute('data-title'));
  });

  // ---------- 路由 ----------
  function route() {
    var h = (location.hash || '').replace(/^#\/?/, '');
    var parts = h.split('/');
    U.closeZoom();
    if (parts[0] === 'detail' && parts[1]) { setTab('scores'); showDetail(parts[1]); }
    else if (parts[0] === 'bank') { setTab('bank'); showBank(); }
    else if (parts[0] === 'new') { setTab('bank'); showForm(0); }
    else if (parts[0] === 'edit' && parts[1]) { setTab('bank'); showForm(parseInt(parts[1], 10)); }
    else if (parts[0] === 'status') { setTab('status'); showStatus(); }
    else { setTab('scores'); showScores(); }
    window.scrollTo(0, 0);
  }
  U.on(window, 'hashchange', route);

  // ---------- 成绩列表 ----------
  function query() {
    var f = ST.filter;
    return 'grade=' + encodeURIComponent(f.grade) + '&from=' + encodeURIComponent(f.from) + '&to=' + encodeURIComponent(f.to) + (f.hideEmpty ? '&hideEmpty=1' : '');
  }
  // 日期：认 2026-11-07、2026/11/7、20261107；返回当天 0 点的时间戳，不认返回 null，空返回 0
  function parseDay(s) {
    if (s === '') { return 0; }
    var m = s.match(/^(\d{4})\D?(\d{1,2})\D?(\d{1,2})\D?$/);
    if (!m) { return null; }
    var y = +m[1], mo = +m[2], d = +m[3];
    var t = new Date(y, mo - 1, d);
    if (y < 2000 || y > 2100 || t.getFullYear() !== y || t.getMonth() !== mo - 1 || t.getDate() !== d) { return null; }
    return t.getTime();
  }

  function showScores() {
    if (!$('scores-panel')) {
      main.innerHTML =
        '<div class="ad-title"><h3>成绩<small id="sc-count"></small></h3></div>' +
        '<div class="panel" id="scores-panel">' +
        '<div class="filters">' +
        '<label class="field"><span class="lbl">年级</span><select class="select" id="f-grade"><option value="">全部年级</option></select></label>' +
        '<div class="field"><span class="lbl">交卷日期 <small>不填就是全部</small></span><div class="range">' +
        '<label class="date"><input class="input" id="f-from" placeholder="如 2026-11-07" aria-label="开始日期" maxlength="12"></label>' +
        '<span class="to">至</span>' +
        '<label class="date"><input class="input" id="f-to" placeholder="如 2026-11-07" aria-label="结束日期" maxlength="12"></label>' +
        '</div></div>' +
        '<label class="chk"><input type="checkbox" id="f-hide" checked>隐藏未作答</label>' +
        '<button class="btn btn-link clear hide" type="button" id="f-clear">清空筛选</button>' +
        '<span class="spacer"></span>' +
        '<button class="btn btn-primary" type="button" id="f-export">' + U.icon('download') + '<span>导出 Excel</span></button>' +
        '</div>' +
        '<p class="err-txt hide" id="f-err" style="padding:0 20px"></p>' +
        '<div id="scores-body"><div class="loading">正在读取…</div></div>' +
        '</div>';
      $('f-from').value = ST.filter.from;
      $('f-to').value = ST.filter.to;
      $('f-hide').checked = ST.filter.hideEmpty;
      U.on($('f-hide'), 'click', applyFilter);
      U.on($('f-grade'), 'change', applyFilter);
      U.on($('f-from'), 'change', applyFilter);
      U.on($('f-to'), 'change', applyFilter);
      U.on($('f-from'), 'keydown', function (e) { if (e.keyCode === 13) { applyFilter(); } });
      U.on($('f-to'), 'keydown', function (e) { if (e.keyCode === 13) { applyFilter(); } });
      U.on($('f-clear'), 'click', function () {
        ST.filter = { grade: '', from: '', to: '', hideEmpty: $('f-hide').checked };
        $('f-grade').value = ''; $('f-from').value = ''; $('f-to').value = '';
        U.removeClass($('f-from'), 'bad'); U.removeClass($('f-to'), 'bad'); U.show($('f-err'), false);
        ST.scoresPage = 1;
        loadScores();
      });
      U.on($('f-export'), 'click', function () {
        if (!readFilter()) { return; }
        exportExcel();
      });
      U.delegate($('scores-body'), 'click', '[data-page]', function (e, t) {
        ST.scoresPage = parseInt(t.getAttribute('data-page'), 10);
        renderScores();
      });
    }
    loadScores();
  }
  function readFilter() {
    var from = U.trim($('f-from').value), to = U.trim($('f-to').value);
    var err = $('f-err');
    var tf = parseDay(from), tt = parseDay(to);
    U.toggleClass($('f-from'), 'bad', tf === null);
    U.toggleClass($('f-to'), 'bad', tt === null);
    if (tf === null || tt === null) {
      err.textContent = '日期格式像 2026-11-07';
      U.show(err, true);
      return false;
    }
    if (tf && tt && tf > tt) {
      err.textContent = '开始日期不能晚于结束日期';
      U.show(err, true);
      return false;
    }
    U.show(err, false);
    ST.filter = { grade: $('f-grade').value, from: from, to: to, hideEmpty: $('f-hide').checked };
    return true;
  }
  function applyFilter() {
    if (!readFilter()) { return; }
    ST.scoresPage = 1;
    loadScores();
  }
  function loadScores() {
    get('/api/admin/results?' + query(), function (err, res) {
      if (!$('scores-body')) { return; }
      if (err) {
        if (err.status === 400) { $('f-err').textContent = err.message; U.show($('f-err'), true); return; }
        $('scores-body').innerHTML = '<div class="empty"><b>没读出来</b>' + U.esc(err.message) + '</div>';
        return;
      }
      var sel = $('f-grade');
      var h = '<option value="">全部年级</option>';
      for (var i = 0; i < res.grades.length; i++) { h += '<option>' + U.esc(res.grades[i]) + '</option>'; }
      sel.innerHTML = h;
      sel.value = ST.filter.grade;
      ST.scores = res.items;
      ST.inProgress = res.inProgress;
      ST.hiddenEmpty = res.hiddenEmpty || 0;
      renderScores();
    });
  }
  function renderScores() {
    var f = ST.filter;
    var filtered = f.grade || f.from || f.to;
    U.show($('f-clear'), !!filtered);
    var list = ST.scores, n = list.length;
    $('sc-count').textContent = '共 ' + n + ' 条' + (ST.hiddenEmpty ? '（另有 ' + ST.hiddenEmpty + ' 条未作答没显示）' : '') + (ST.inProgress ? ' · 正在考 ' + ST.inProgress + ' 人' : '');
    if (!n) {
      $('scores-body').innerHTML = '<div class="empty"><b>' + (filtered ? '没有符合条件的成绩' : '还没有人交卷') + '</b>' +
        (filtered ? '换个年级或日期试试' : '学生交卷后，成绩会出现在这里') + '</div>';
      return;
    }
    var pages = Math.max(1, Math.ceil(n / SCORE_SIZE));
    if (ST.scoresPage > pages) { ST.scoresPage = pages; }
    var start = (ST.scoresPage - 1) * SCORE_SIZE, end = Math.min(n, start + SCORE_SIZE);
    var h = '<table class="tbl tbl-scores"><thead><tr><th>姓名</th><th>年级</th><th>分数</th><th>交卷时间</th><th></th></tr></thead><tbody>';
    for (var i = start; i < end; i++) {
      var r = list[i];
      h += '<tr' + (i === end - 1 ? ' class="last"' : '') + '>' +
        '<td class="c-name" data-label="姓名"><b>' + U.esc(r.name) + '</b>' + (r.attempts > 1 ? '<span class="again">第 ' + r.attempt + ' 次</span>' : '') + '</td>' +
        '<td class="c-grade" data-label="年级">' + U.esc(r.grade) + '</td>' +
        '<td class="c-score score" data-label="分数">' + r.score + (r.empty ? '<span class="tag tag-idle tag-empty">未作答</span>' : '') + '</td>' +
        '<td class="c-time t" data-label="交卷时间">' + U.esc(r.submitted) + (r.auto ? '<span class="auto-mark">到时自动交</span>' : '') + '</td>' +
        '<td class="c-view r"><a class="btn btn-sm" href="#/detail/' + encodeURIComponent(r.id) + '">查看</a></td></tr>';
    }
    h += '</tbody></table><div class="tbl-foot"><span>按交卷时间排列，最新的在上面' + (pages > 1 ? ' · 第 ' + (start + 1) + '–' + end + ' 条' : '') + '</span>' +
      (pages > 1 ? U.pager(n, ST.scoresPage, SCORE_SIZE) : '<span>共 ' + n + ' 条</span>') + '</div>';
    $('scores-body').innerHTML = h;
  }

  // 导出 Excel：演示版在浏览器里生成 .xlsx（两张表：成绩、每题作答）。微信里下载不了文件，改成弹出预览
  function exportExcel() {
    var x = KaoshiAPI.exportData(query());
    if (x.error) { $('f-err').textContent = x.error; U.show($('f-err'), true); return; }
    if (/MicroMessenger/i.test(navigator.userAgent)) { showExportPreview(x); return; }
    var blob = MiniXlsx.build(x.sheets);
    if (window.navigator.msSaveOrOpenBlob) { window.navigator.msSaveOrOpenBlob(blob, x.name); }
    else {
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = x.name;
      document.body.appendChild(a);
      a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); a.parentNode.removeChild(a); }, 4000);
    }
    U.toast('已导出 ' + x.count + ' 条成绩，文件在浏览器的下载文件夹');
  }
  function showExportPreview(x) {
    var rows = x.sheets[0].rows, keep = [0, 1, 2, 7];
    var h = '<table class="xl-tbl"><thead><tr>';
    for (var c = 0; c < keep.length; c++) { h += '<th>' + U.esc(rows[0][keep[c]]) + '</th>'; }
    h += '</tr></thead><tbody>';
    for (var r = 1; r < rows.length && r <= 12; r++) {
      h += '<tr>';
      for (var k = 0; k < keep.length; k++) { var v = rows[r][keep[k]]; h += '<td>' + U.esc(v && typeof v === 'object' ? v.text.slice(0, 16) : v) + '</td>'; }
      h += '</tr>';
    }
    h += '</tbody></table>';
    $('m-xl-name').textContent = x.name;
    $('m-xl-sum').textContent = '共 ' + x.count + ' 条成绩，另有一张「每题作答」表' + (x.count > 12 ? '；这里只列前 12 条' : '');
    $('m-xl-body').innerHTML = h;
    U.openModal('m-xl', '#m-xl-ok');
  }
  U.on($('m-xl-ok'), 'click', function () { U.closeModal('m-xl'); });

  // ---------- 单次详情 ----------
  function showDetail(id) {
    loading();
    get('/api/admin/result?id=' + encodeURIComponent(id), function (err, r) {
      if (err) { failed(err); return; }
      ST.detail = r;
      zoomGroups = {};
      var h = '<a class="back" href="#/scores">' + U.icon('left') + '返回成绩列表</a>' +
        '<div class="panel"><div class="detail-head"><h3>' + U.esc(r.name) + ' · ' + U.esc(r.grade) + '</h3>' +
        '<div class="meta"><span>交卷 <b>' + U.esc(r.submitted) + '</b></span><span>用时 <b>' + U.esc(r.usedText) + '</b>' + (r.auto ? '（到时自动交卷）' : '') + '</span>' +
        '<span>对 <b>' + r.correct + '</b> · 错 <b>' + r.wrong + '</b> · 未填 <b>' + r.blank + '</b></span></div>' +
        '<div class="sc"><b>' + r.score + '</b><span>分</span></div></div>' +
        '<table class="tbl tbl-detail"><thead><tr><th>题</th><th>片子</th><th>学生填的</th><th>结果</th><th>正确答案</th><th>判分关键词</th></tr></thead><tbody>';
      for (var i = 0; i < r.questions.length; i++) {
        var q = r.questions[i];
        var key = 'd' + i;
        zoomGroups[key] = q.images || [];
        var blank = U.trim(q.answer) === '';
        var tag = q.correct ? '<span class="tag tag-ok">' + U.icon('check') + '对</span>'
          : (blank ? '<span class="tag tag-idle">' + U.icon('dash') + '未填</span>' : '<span class="tag tag-bad">' + U.icon('x') + '错</span>');
        h += '<tr' + (i === r.questions.length - 1 ? ' class="last"' : '') + '>' +
          '<td class="c-no qno" data-label="题">' + (i + 1) + '<small>' + U.esc(q.no) + ' 号</small></td>' +
          '<td class="c-pic" data-label="片子">' + thumbs(q.images || [], key, '第 ' + (i + 1) + ' 题') + '</td>' +
          '<td data-label="学生填的" class="c-ans ' + (blank ? 'muted' : (q.correct ? 'ok-txt' : 'wrong-txt')) + '">' + (blank ? '没有填' : U.esc(q.answer)) + '</td>' +
          '<td class="c-res" data-label="结果">' + tag + '</td>' +
          '<td data-label="正确答案"><div>' + U.esc(q.diagnosis) +
          (q.hint ? '<div><span class="qhint">提示：' + U.esc(q.hint) + '</span></div>' : '') +
          (q.analysis ? '<div><button type="button" class="ana-toggle" data-ana="' + i + '">看分析</button><p class="ana-txt hide" id="ana-' + i + '">' + U.esc(q.analysis) + '</p></div>' : '') +
          '</div></td>' +
          '<td data-label="关键词">' + kwHTML(q.keywords) + '</td></tr>';
      }
      h += '</tbody></table><div class="detail-foot"><button class="btn btn-sm btn-link red" type="button" id="del-result">' + U.icon('trash') + '<span>删除这条成绩</span></button></div></div>';
      main.innerHTML = h;
      U.on($('del-result'), 'click', function () {
        confirmDel('删除这条成绩？', U.esc(r.name) + '（' + U.esc(r.grade) + '）' + U.esc(r.submitted) + ' 的 ' + r.score + ' 分。删除后找不回来，一般只用来删测试时留下的记录。', function (done) {
          post('/api/admin/result/delete', { id: r.id }, function (er) {
            done();
            if (er) { U.toast(er.message, true); return; }
            U.toast('已删除');
            location.hash = '#/scores';
          });
        });
      });
    });
  }
  U.delegate(main, 'click', '[data-ana]', function (e, t) {
    var p = $('ana-' + t.getAttribute('data-ana'));
    var open = U.hasClass(p, 'hide');
    U.show(p, open);
    t.textContent = open ? '收起分析' : '看分析';
  });

  // ---------- 题库 ----------
  function showBank() {
    loading();
    get('/api/admin/questions', function (err, res) {
      if (err) { failed(err); return; }
      ST.bank = res.items;
      ST.groups = res.groups;
      ST.drawGroups = res.drawGroups;
      ST.perExam = res.perExam || 10;
      renderBank();
    });
  }
  function renderBank() {
    var list = ST.bank, n = list.length;
    zoomGroups = {};
    var h = '<div class="ad-title"><h3>题库<small>共 ' + n + ' 题 · ' + ST.groups + ' 种病</small></h3>' +
      '<a class="btn btn-primary" href="#/new">' + U.icon('plus') + '<span>加题</span></a></div>' +
      (ST.drawGroups < ST.perExam ? '<p class="warn-bar" id="few-groups">现在只有 ' + ST.drawGroups + ' 种病，每场只能出 ' + ST.drawGroups + ' 道题</p>' : '') +
      '<div class="panel">';
    if (!n) {
      h += '<div class="empty"><b>题库是空的</b>点右上角「加题」，传片子、填诊断和关键词</div></div>';
      main.innerHTML = h;
      return;
    }
    var pages = Math.max(1, Math.ceil(n / BANK_SIZE));
    if (ST.bankPage > pages) { ST.bankPage = pages; }
    var start = (ST.bankPage - 1) * BANK_SIZE, end = Math.min(n, start + BANK_SIZE);
    h += '<table class="tbl tbl-bank"><thead><tr><th style="width:90px">题号</th><th>片子</th><th>诊断（标准答案）</th><th>关键词（写到任一个算对）</th><th style="width:150px"></th></tr></thead><tbody>';
    for (var i = start; i < end; i++) {
      var q = list[i];
      var key = 'b' + q.id;
      zoomGroups[key] = q.images;
      var sameGroup = q.group !== defaultGroup(q.no);
      h += '<tr' + (i === end - 1 ? ' class="last"' : '') + '>' +
        '<td class="c-no qno" data-label="题号">' + U.esc(q.no) + (sameGroup ? '<small>分组 ' + U.esc(q.group) + '</small>' : '') + '</td>' +
        '<td class="c-pic" data-label="片子">' + thumbs(q.images, key, q.no + ' 号') + '</td>' +
        '<td data-label="诊断" class="c-dx dx">' + U.esc(q.diagnosis) + (q.hint ? '<div><span class="qhint">提示：' + U.esc(q.hint) + '</span></div>' : '') + '</td>' +
        '<td data-label="关键词">' + kwHTML(q.keywords) + '</td>' +
        '<td class="c-ops r"><div class="ops"><a class="btn btn-sm btn-link" href="#/edit/' + q.id + '">' + U.icon('edit') + '<span>改</span></a>' +
        '<button class="btn btn-sm btn-link red" type="button" data-del="' + q.id + '">' + U.icon('trash') + '<span>删</span></button></div></td></tr>';
    }
    h += '</tbody></table><div class="tbl-foot"><span>' + (pages > 1 ? '第 ' + (start + 1) + '–' + end + ' 题，' : '') + '共 ' + n + ' 题 · 题号小数点前相同的算同一种病，一场只抽一道</span>' +
      U.pager(n, ST.bankPage, BANK_SIZE) + '</div></div>';
    main.innerHTML = h;
  }
  function defaultGroup(no) {
    var m = String(no).match(/^([^.．]+)[.．]/);
    return m ? m[1] : String(no);
  }
  U.delegate(main, 'click', '.tbl-foot [data-page]', function (e, t) {
    if (!$('scores-body')) { ST.bankPage = parseInt(t.getAttribute('data-page'), 10); renderBank(); window.scrollTo(0, 0); }
  });
  U.delegate(main, 'click', '[data-del]', function (e, t) {
    var id = parseInt(t.getAttribute('data-del'), 10);
    var q = null;
    for (var i = 0; i < ST.bank.length; i++) { if (ST.bank[i].id === id) { q = ST.bank[i]; } }
    if (q) { askDeleteQuestion(q, function () { showBank(); }); }
  });
  function askDeleteQuestion(q, after) {
    confirmDel('删除 ' + U.esc(q.no) + ' 号题？', '删除后考试不会再抽到这道题。已经考过的成绩不受影响。', function (done) {
      post('/api/admin/question/delete', { id: q.id }, function (er) {
        done();
        if (er) { U.toast(er.message, true); return; }
        U.toast(q.no + ' 号题已删除');
        after();
      });
    });
  }

  // ---------- 删除确认（通用） ----------
  function confirmDel(titleHTML, textHTML, action) {
    $('m-del-title').innerHTML = titleHTML;
    $('m-del-p').innerHTML = textHTML;
    ST.delAction = action;
    $('m-del-ok').disabled = false;
    $('m-del-ok').textContent = '删除';
    U.openModal('m-del', '#m-del-no');
  }
  U.on($('m-del-no'), 'click', function () { U.closeModal('m-del'); });
  U.on($('m-del-ok'), 'click', function () {
    if (!ST.delAction) { return; }
    var btn = $('m-del-ok');
    btn.disabled = true;
    ST.delAction(function () { btn.disabled = false; U.closeModal('m-del'); ST.delAction = null; });
  });

  // ---------- 加题 / 改题 ----------
  function showForm(id) {
    if (id) {
      loading();
      get('/api/admin/question?id=' + id, function (err, q) {
        if (err) { failed(err); return; }
        renderForm(q);
      });
    } else {
      renderForm({ id: 0, no: '', group: '', diagnosis: '', keywords: [], analysis: '', hint: '', images: [] });
    }
  }
  function renderForm(q) {
    ST.form = { id: q.id, images: q.images.slice(), keywords: q.keywords.slice(), groupTouched: !!q.id && q.group !== defaultGroup(q.no), saving: false };
    var isEdit = !!q.id;
    main.innerHTML =
      '<a class="back" href="#/bank">' + U.icon('left') + '返回题库</a>' +
      '<form class="panel" id="q-form" autocomplete="off">' +
      '<div class="detail-head"><h3>' + (isEdit ? '改题 · ' + U.esc(q.no) + ' 号' : '加题') + '</h3></div>' +
      '<div class="form">' +
      '<div class="col field"><label class="lbl" for="f-no">题号</label><input class="input" id="f-no" maxlength="20" placeholder="比如 26 或 4.7"><small>小数点前相同的算同一种病，比如 3.1、3.2 一场只出一道</small></div>' +
      '<div class="col r field"><label class="lbl" for="f-grp">同一种病的分组 <small>一般不用改</small></label><input class="input" id="f-grp" maxlength="20" placeholder="跟着题号自动填"><small>同一组的题一场只抽一道。两个题号其实是同一种病时（比如 1 和 2 都是大叶性肺炎），把分组写成一样</small></div>' +
      '<div class="col field"><label class="lbl" for="f-dx">诊断（标准答案）</label><input class="input" id="f-dx" maxlength="100"><small>交卷后作为「正确答案」显示</small></div>' +
      '<div class="col r field"><span class="lbl">关键词 <small>学生写到其中任一个就算对</small></span><div class="chips" id="chips"></div><small>输入一个按回车，可以加好几个；不分大小写，空格和标点不影响</small></div>' +
      '<div class="full field"><span class="lbl">片子 <small>可以传多张，考试时并排显示</small></span>' +
      '<div class="pics" id="pics"></div>' +
      '<label class="drop" id="drop" for="f-file">' + U.icon('upload') + '<b>点这里选片子，或把图片拖进来</b><small>一次可以选多张 · JPG、PNG</small></label>' +
      '<input class="file-in" type="file" id="f-file" accept="image/jpeg,image/png,image/gif,image/bmp" multiple>' +
      '<p class="up-msg hide" id="up-msg"></p></div>' +
      '<div class="full field"><label class="lbl" for="f-hint">提示 <small>可不填，考试时显示在片子上面，比如「患者 HIV（+）」</small></label><input class="input" id="f-hint" maxlength="100"></div>' +
      '<div class="full field"><label class="lbl" for="f-ana">分析 <small>交卷后显示给学生，可不填</small></label><textarea class="textarea" id="f-ana" placeholder="比如：双肺弥漫磨玻璃密度影……"></textarea></div>' +
      '</div>' +
      '<p class="form-err hide" id="form-err" role="alert"></p>' +
      '<div class="form-actions">' +
      '<button class="btn btn-primary btn-lg" type="submit" id="f-save">保存</button>' +
      '<a class="btn btn-lg" href="#/bank">取消</a>' +
      (isEdit ? '<button class="btn btn-danger" type="button" id="f-del">' + U.icon('trash') + '<span>删除这道题</span></button>' : '') +
      '</div></form>';
    $('f-no').value = q.no;
    $('f-grp').value = q.group;
    $('f-dx').value = q.diagnosis;
    $('f-hint').value = q.hint;
    $('f-ana').value = q.analysis;
    renderChips();
    renderPics();
    U.on($('f-no'), 'input', syncGroup);
    U.on($('f-no'), 'keyup', syncGroup);
    U.on($('f-grp'), 'input', function () { ST.form.groupTouched = U.trim($('f-grp').value) !== ''; });
    U.on($('f-file'), 'change', function () { uploadFiles($('f-file').files); });
    var drop = $('drop');
    U.on(drop, 'dragover', function (e) { e.preventDefault(); U.addClass(drop, 'over'); });
    U.on(drop, 'dragenter', function (e) { e.preventDefault(); U.addClass(drop, 'over'); });
    U.on(drop, 'dragleave', function () { U.removeClass(drop, 'over'); });
    U.on(drop, 'drop', function (e) {
      e.preventDefault();
      U.removeClass(drop, 'over');
      if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files.length) { uploadFiles(e.dataTransfer.files); }
    });
    U.on($('q-form'), 'submit', function (e) { e.preventDefault(); saveForm(); });
    if (isEdit) { U.on($('f-del'), 'click', function () { askDeleteQuestion(q, function () { location.hash = '#/bank'; }); }); }
    if (!isEdit) { try { $('f-no').focus(); } catch (x) { /* 忽略 */ } }
  }
  function syncGroup() {
    if (!ST.form.groupTouched) { $('f-grp').value = defaultGroup(U.trim($('f-no').value)); }
  }

  // 关键词小标签
  function renderChips() {
    var box = $('chips');
    var h = '';
    for (var i = 0; i < ST.form.keywords.length; i++) {
      h += '<span class="chip">' + U.esc(ST.form.keywords[i]) + '<a href="javascript:;" data-chip="' + i + '" aria-label="去掉 ' + U.esc(ST.form.keywords[i]) + '">' + U.icon('x') + '</a></span>';
    }
    h += '<input id="chip-in" placeholder="' + (ST.form.keywords.length ? '再加一个，按回车' : '输入后按回车添加') + '" aria-label="添加关键词" maxlength="50">';
    box.innerHTML = h;
    var inp = $('chip-in');
    U.on(inp, 'keydown', function (e) {
      if (e.keyCode === 13 || e.keyCode === 188 || e.keyCode === 186) { // 回车、逗号、分号
        e.preventDefault();
        if (addChips(inp.value)) { renderChips(); $('chip-in').focus(); }
      } else if (e.keyCode === 8 && inp.value === '' && ST.form.keywords.length) {
        ST.form.keywords.pop(); renderChips(); $('chip-in').focus();
      }
    });
    U.on(inp, 'focus', function () { U.addClass(box, 'focus'); });
    U.on(inp, 'blur', function () { U.removeClass(box, 'focus'); if (addChips(inp.value)) { renderChips(); } });
  }
  function addChips(text) {
    var parts = String(text).split(/[\/／、,，;；|]/);
    var added = false;
    for (var i = 0; i < parts.length; i++) {
      var p = U.trim(parts[i]);
      if (!p) { continue; }
      var dup = false;
      for (var j = 0; j < ST.form.keywords.length; j++) { if (ST.form.keywords[j] === p) { dup = true; } }
      if (!dup) { ST.form.keywords.push(p); added = true; }
    }
    if (!added && U.trim(text)) { $('chip-in').value = ''; }
    return added;
  }
  U.delegate(main, 'click', '[data-chip]', function (e, t) {
    e.preventDefault();
    ST.form.keywords.splice(parseInt(t.getAttribute('data-chip'), 10), 1);
    renderChips();
  });
  U.delegate(main, 'click', '#chips', function (e) {
    if (e.target.id === 'chips') { $('chip-in').focus(); }
  });

  // 片子
  function renderPics() {
    var h = '';
    zoomGroups.form = ST.form.images;
    for (var i = 0; i < ST.form.images.length; i++) {
      h += '<div class="pic"><a class="p-img fitbox" href="javascript:;" data-zoom-group="form" data-i="' + i + '" data-title="片子"><img src="' + U.img(ST.form.images[i]) + '" alt="图 ' + (i + 1) + '"></a>' +
        '<div class="p-bar">图 ' + (i + 1) +
        '<span>' + (i > 0 ? '<button class="btn btn-sm btn-link" type="button" data-left="' + i + '" aria-label="往前挪">' + U.icon('left') + '</button>' : '') +
        '<button class="btn btn-sm btn-link red" type="button" data-rmpic="' + i + '">删除</button></span></div></div>';
    }
    $('pics').innerHTML = h;
  }
  U.delegate(main, 'click', '[data-rmpic]', function (e, t) {
    ST.form.images.splice(parseInt(t.getAttribute('data-rmpic'), 10), 1);
    renderPics();
  });
  U.delegate(main, 'click', '[data-left]', function (e, t) {
    var i = parseInt(t.getAttribute('data-left'), 10);
    var im = ST.form.images;
    var tmp = im[i - 1]; im[i - 1] = im[i]; im[i] = tmp;
    renderPics();
  });
  function upMsg(text, bad) {
    var m = $('up-msg');
    m.textContent = text;
    m.className = 'up-msg' + (bad ? ' bad' : '');
    U.show(m, !!text);
  }
  function uploadFiles(files) {
    if (!files || !files.length) { return; }
    if (typeof FormData === 'undefined') { upMsg('这个浏览器太老，传不了图片，请换 Chrome 或 IE11', true); return; }
    var fd = new FormData();
    for (var i = 0; i < files.length; i++) { fd.append('files', files[i]); }
    upMsg('正在上传 ' + files.length + ' 张…');
    ST.form.uploading = true;
    post('/api/admin/upload', fd, function (err, res) {
      ST.form.uploading = false;
      try { $('f-file').value = ''; } catch (x) { /* 忽略 */ }
      if (err) { upMsg('上传失败：' + err.message, true); return; }
      for (var k = 0; k < res.images.length; k++) { ST.form.images.push(res.images[k]); }
      renderPics();
      if (res.failed && res.failed.length) { upMsg('这几张没传上：' + res.failed.join('、'), true); }
      else { upMsg('传好了 ' + res.images.length + ' 张'); }
    }, { timeout: 120000, progress: function (p) { upMsg('正在上传… ' + Math.round(p * 100) + '%'); } });
  }
  function formErr(msg) {
    var p = $('form-err');
    p.textContent = msg;
    U.show(p, !!msg);
  }
  function saveForm() {
    if (ST.form.saving) { return; }
    if (ST.form.uploading) { formErr('图片还在上传，等传完再保存'); return; }
    addChips($('chip-in').value);   // 输了关键词没按回车就点保存，也算上
    renderChips();
    var data = {
      id: ST.form.id,
      no: U.trim($('f-no').value),
      group: U.trim($('f-grp').value),
      diagnosis: U.trim($('f-dx').value),
      keywords: ST.form.keywords,
      hint: U.trim($('f-hint').value),
      analysis: U.trim($('f-ana').value),
      images: ST.form.images
    };
    if (!data.no) { formErr('请填题号'); $('f-no').focus(); return; }
    if (!data.diagnosis) { formErr('请填诊断（标准答案）'); $('f-dx').focus(); return; }
    if (!data.keywords.length) { formErr('请至少填一个关键词，不然这道题谁都答不对'); $('chip-in').focus(); return; }
    if (!data.images.length) { formErr('请至少传一张片子'); return; }
    formErr('');
    ST.form.saving = true;
    var btn = $('f-save');
    btn.disabled = true;
    btn.textContent = '正在保存…';
    post('/api/admin/question/save', data, function (err, q) {
      ST.form.saving = false;
      btn.disabled = false;
      btn.textContent = '保存';
      if (err) { formErr(err.message); return; }
      U.toast((data.id ? '已保存 ' : '已加好 ') + q.no + ' 号题' + (data.id ? '' : '，下次考试就能抽到'));
      location.hash = '#/bank';
    });
  }

  // ---------- 运行状态 ----------
  function showStatus() {
    loading();
    get('/api/admin/status', function (err, s) {
      if (err) { failed(err); return; }
      var addrs = '';
      for (var i = 0; i < s.addrs.length; i++) { addrs += '<div><span class="path">' + U.esc(s.addrs[i]) + '</span></div>'; }
      var mins = s.seconds % 60 === 0 ? (s.seconds / 60) + ' 分钟' : s.seconds + ' 秒';
      var h = '<div class="ad-title"><h3>运行状态<small>版本 ' + U.esc(s.version) + '</small></h3></div>' +
        '<div class="panel"><div class="stats">' +
        stat('题库', s.questions + ' 题 · ' + s.groups + ' 种病') +
        stat('成绩', s.results + ' 条') +
        stat('正在考', s.inProgress + ' 人') +
        stat('考试时长', mins + ' · 每场 ' + s.count + ' 题') +
        stat('启动时间', s.started, true) +
        stat('已经运行', s.uptime, true) +
        stat('老师密码', s.passwordChanged ? '已改过' : '还是初始密码', true) +
        stat('端口', String(s.port), true) +
        '</div>' +
        '<div class="sec-h">考试地址</div><div class="sec-b">' + (addrs || '没找到内网地址') + '<p style="margin:8px 0 0">别的电脑打不开时：先确认这台电脑的防火墙点过「允许访问」，再请信息科放开这台电脑的 ' + s.port + ' 端口。</p></div>' +
        '<div class="sec-h">数据存在哪</div><div class="sec-b"><span class="path">' + U.esc(s.dataDir) + '</span>' +
        '<p style="margin:8px 0 0">题、片子、成绩、日志都在这个 data 文件夹里。重装系统、换电脑前，把整个 data 文件夹和程序一起拷走就行。</p></div>' +
        '</div>' +
        '<div class="panel"><div class="sec-h">年级选项</div><div class="sec-b grade-ed">' +
        '<textarea class="textarea" id="g-list" aria-label="年级选项，一行一个"></textarea>' +
        '<p>学生开始页「年级」下拉里的选项，<b>一行一个</b>。</p><p>比如每年新来一届，加一行「2026级」。</p>' +
        '<button class="btn btn-primary" type="button" id="g-save">保存年级</button></div></div>' +
        '<div class="panel"><div class="sec-h">最近 50 行日志</div><div class="sec-b" style="padding-bottom:12px">完整日志在 data 文件夹的「日志.txt」，出问题时可以发给我们。</div>' +
        '<pre class="loglines" id="loglines"></pre></div>' +
        '<div class="panel"><div class="sec-h">初始数据</div><div class="sec-b reset-b"><p>题库、成绩、密码恢复成刚打开时的样子。</p>' +
        '<button class="btn" type="button" id="demo-reset">恢复初始数据</button></div></div>';
      main.innerHTML = h;
      $('g-list').value = s.grades.join('\n');
      $('loglines').textContent = s.log.length ? s.log.join('\n') : '（还没有日志）';
      var pre = $('loglines');
      pre.scrollTop = pre.scrollHeight;
      U.on($('demo-reset'), 'click', function () {
        confirmDel('恢复初始数据？', '加的题、考的成绩、改的密码都会恢复成刚打开时的样子。', function (done) {
          KaoshiAPI.reset();
          done();
          U.toast('已恢复初始数据');
          showStatus();
        });
        $('m-del-ok').textContent = '重置';
      });
      U.on($('g-save'), 'click', function () {
        var lines = $('g-list').value.split(/\r?\n/);
        var gs = [];
        for (var k = 0; k < lines.length; k++) { var g = U.trim(lines[k]); if (g) { gs.push(g); } }
        post('/api/admin/settings', { grades: gs }, function (er, res) {
          if (er) { U.toast(er.message, true); return; }
          $('g-list').value = res.grades.join('\n');
          U.toast('年级选项已保存，学生刷新开始页就能看到');
        });
      });
    });
  }
  function stat(k, v, sm) { return '<div class="stat"><em>' + k + '</em><b' + (sm ? ' class="sm"' : '') + '>' + U.esc(v) + '</b></div>'; }

  // ---------- 改密码 / 退出 ----------
  function pwdErr(msg) { var p = $('pwd-err'); p.textContent = msg; U.show(p, !!msg); }
  U.on($('btn-pwd'), 'click', function () {
    $('p0').value = ''; $('p1').value = ''; $('p2').value = '';
    pwdErr('');
    U.openModal('m-pwd', '#p0');
  });
  U.on($('pwd-cancel'), 'click', function () { U.closeModal('m-pwd'); });
  U.on($('pwd-form'), 'submit', function (e) {
    e.preventDefault();
    var p0 = $('p0').value, p1 = $('p1').value, p2 = $('p2').value;
    if (!p0) { pwdErr('请输入原密码'); return; }
    if (p1 === p0) { pwdErr('新密码不能和原来一样'); return; }
    if (p1.length < 6) { pwdErr('新密码至少 6 位'); return; }
    if (p1 !== p2) { pwdErr('两次输入的新密码不一样'); return; }
    var btn = $('pwd-ok');
    btn.disabled = true;
    post('/api/admin/password', { old: p0, 'new': p1 }, function (err) {
      btn.disabled = false;
      if (err) { pwdErr(err.message); return; }
      U.closeModal('m-pwd');
      U.toast('密码已改好，下次用新密码登录');
    });
  });
  U.on($('btn-logout'), 'click', function () {
    post('/api/admin/logout', {}, function () { window.location.href = 'login/'; });
  });

  route();
})();
