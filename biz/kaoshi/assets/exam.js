/* 学生端：开始 → 答题 → 交卷 → 成绩。只用 ES5。 */
(function () {
  'use strict';
  var $ = U.$;
  var KEY = 'huxi_exam_id';

  var S = {
    id: null, name: '', grade: '',
    questions: [], answers: [], cur: 0,
    deadline: 0,          // 本机时间的截止时刻（毫秒），按服务器剩余秒数换算
    tick: null, saveTimer: null, saving: false, dirty: false, offline: false,
    submitting: false, submitted: false, config: null
  };

  function view(name) {
    U.show($('v-loading'), false);
    U.show($('v-start'), name === 'start');
    U.show($('v-exam'), name === 'exam');
    U.show($('v-result'), name === 'result');
    window.scrollTo(0, 0);
  }

  function localKey() { return 'huxi_ans_' + S.id; }

  // 这个浏览器标签页正在用的考试（刷新不问「是不是你」；换个人、重开浏览器才问）
  function tabGet() { try { return window.sessionStorage.getItem('huxi_tab'); } catch (e) { return null; } }
  function tabSet(id) { try { if (id) { window.sessionStorage.setItem('huxi_tab', id); } else { window.sessionStorage.removeItem('huxi_tab'); } } catch (e) { /* 不支持 */ } }

  // ---------- 开始页 ----------
  function loadConfig(cb) {
    U.ajax('GET', '/api/config', null, function (err, c) {
      if (err) { cb(err); return; }
      S.config = c;
      // 年级手动填，后台「年级选项」只当输入提示
      var h = '';
      for (var i = 0; i < c.grades.length; i++) { h += '<option value="' + U.esc(c.grades[i]) + '"></option>'; }
      try { $('gr-list').innerHTML = h; } catch (x) { /* 老 IE 填不进提示列表也不影响手动填 */ }
      var minText = c.seconds % 60 === 0 ? (c.seconds / 60) + ' 分钟' : c.seconds + ' 秒';
      $('f-count').textContent = c.count + ' 道题';
      $('f-min').textContent = minText;
      $('r-min').textContent = minText + '到了自动交卷';
      U.show($('empty-bank'), c.count === 0);
      $('start-btn').disabled = c.count === 0;
      cb(null);
    });
  }

  function showStart(pending, done) {
    view('start');
    $('nm').value = '小明';      // 演示：姓名年级先填好，直接点「开始考试」
    $('gr').value = '2023级';
    U.show($('start-err'), false);
    U.show($('resume'), !!pending);
    U.show($('start-fields'), !pending);
    U.show($('last-done'), !!done);
    if (pending) {
      var who = pending.name + ' · ' + pending.grade;
      $('resume-t').innerHTML = '<b>' + U.esc(who) + '</b>，还剩 ' + Math.max(1, Math.ceil(pending.remaining / 60)) + ' 分钟。';
      $('resume-btn').textContent = '接着考（' + who + '）';
      $('resume-btn').setAttribute('data-id', pending.id);
      setTimeout(function () { try { $('resume-btn').focus(); } catch (e) { /* 忽略 */ } }, 50);
      return;
    }
    if (done) {
      $('last-done-t').textContent = '上一位（' + done.name + ' · ' + done.grade + '）已经交卷。';
      $('last-view').setAttribute('data-id', done.id);
    }
    setTimeout(function () { try { $('start-btn').focus(); } catch (e) { /* 忽略 */ } }, 50);
  }

  U.on($('resume-btn'), 'click', function () {
    var id = $('resume-btn').getAttribute('data-id');
    tabSet(id);
    loadExam(id);
  });
  U.on($('notme-btn'), 'click', function () {
    // 只是这台电脑不再记着那场，服务器上那场照常到点自动交卷
    U.store.remove(KEY);
    tabSet(null);
    showStart();
  });
  U.on($('last-view'), 'click', function () {
    S.id = $('last-view').getAttribute('data-id');
    tabSet(S.id);
    loadResult();
  });

  function startErr(msg) {
    var p = $('start-err');
    p.textContent = msg;
    U.show(p, true);
  }

  U.on($('start-form'), 'submit', function (e) {
    e.preventDefault();
    var name = U.trim($('nm').value), grade = U.trim($('gr').value);
    if (/^\d{4}$/.test(grade)) { grade += '级'; }   // 只填了 2023 就补成 2023级，后台按年级筛时才对得上
    if (!name) { startErr('请填写姓名'); $('nm').focus(); return; }
    if (!grade) { startErr('请填写年级'); $('gr').focus(); return; }
    var btn = $('start-btn');
    if (btn.disabled) { return; }
    btn.disabled = true;
    btn.textContent = '正在出题…';
    U.ajax('POST', '/api/exam/start', { name: name, grade: grade }, function (err, res) {
      btn.disabled = false;
      btn.textContent = '开始考试';
      if (err) { startErr(err.message); return; }
      U.store.set(KEY, res.id);
      tabSet(res.id);
      loadExam(res.id);
    });
  });

  // ---------- 答题 ----------
  function loadExam(id) {
    U.ajax('GET', '/api/exam/state?id=' + encodeURIComponent(id), null, function (err, st) {
      if (err) {
        if (err.status === 404) { U.store.remove(KEY); showStart(); return; }
        $('v-loading').textContent = err.message + '。请刷新页面再试。';
        return;
      }
      S.id = st.id; S.name = st.name; S.grade = st.grade;
      if (st.submitted) { loadResult(); return; }
      S.questions = st.questions;
      S.answers = st.answers || [];
      // 断网时存在本机的答案，比服务器上的新
      var local = null;
      try { local = JSON.parse(U.store.get(localKey()) || 'null'); } catch (e) { local = null; }
      var merged = false;
      if (local && local.length === S.questions.length) {
        for (var i = 0; i < local.length; i++) {
          if (local[i] && local[i] !== S.answers[i]) { S.answers[i] = local[i]; merged = true; }
        }
      }
      for (var j = 0; j < S.questions.length; j++) { if (S.answers[j] == null) { S.answers[j] = ''; } }
      S.deadline = (new Date()).getTime() + st.remaining * 1000;
      S.cur = 0;
      var savedCur = parseInt(U.store.get('huxi_cur_' + S.id), 10);
      if (savedCur >= 0 && savedCur < S.questions.length) { S.cur = savedCur; }
      $('e-who').textContent = S.name + ' · ' + S.grade;
      $('e-total').textContent = S.questions.length;
      buildSheet();
      view('exam');
      renderQ();
      startTick();
      if (merged) { S.dirty = true; saveNow(); }
    });
  }

  function buildSheet() {
    var h = '';
    for (var i = 0; i < S.questions.length; i++) {
      h += '<li><a href="javascript:;" data-q="' + i + '">' + (i + 1) + '</a></li>';
    }
    $('e-sheet').innerHTML = h;
  }

  function filled(i) { return U.trim(S.answers[i]) !== ''; }

  function refreshSheet() {
    var links = $('e-sheet').getElementsByTagName('a');
    var done = 0;
    for (var i = 0; i < links.length; i++) {
      var f = filled(i);
      if (f) { done++; }
      var cls = (f ? 'done' : '') + (i === S.cur ? ' cur' : '');
      links[i].className = cls.replace(/^\s+/, '');
      if (i === S.cur) { links[i].setAttribute('aria-current', 'step'); } else { links[i].removeAttribute('aria-current'); }
      links[i].setAttribute('aria-label', '第 ' + (i + 1) + ' 题' + (f ? '（已填）' : '（未填）'));
    }
    $('e-done').textContent = done;
    $('e-todo').textContent = S.questions.length - done;
  }

  function renderQ() {
    var q = S.questions[S.cur];
    var n = S.questions.length;
    $('e-cur').textContent = S.cur + 1;
    var hint = $('e-hint');
    if (q.hint) { hint.textContent = '提示：' + q.hint; U.show(hint, true); } else { U.show(hint, false); }
    var film = $('e-film');
    var imgs = q.images || [];
    film.className = 'film' + (imgs.length === 1 ? ' film-1' : '');
    var h = '';
    for (var i = 0; i < imgs.length; i++) {
      h += '<figure>' +
        '<div class="film-img fitbox" data-zoom="' + i + '" role="button" tabindex="0" aria-label="放大图 ' + (i + 1) + '">' +
        '<img data-fit src="' + U.img(imgs[i]) + '" alt="第 ' + (S.cur + 1) + ' 题 图 ' + (i + 1) + '"></div>' +
        (imgs.length > 1 ? '<figcaption>图 ' + (i + 1) + '</figcaption>' : '') +
        '<button class="zoom-btn" type="button" data-zoom="' + i + '">' + U.icon('zoom') + '放大</button>' +
        '</figure>';
    }
    film.innerHTML = h;
    sizeFilm();
    U.fitAll(film, 2);
    $('ans').value = S.answers[S.cur] || '';
    $('e-prev').innerHTML = U.icon('left') + '<span>上一题</span>';
    $('e-next').innerHTML = '<span>下一题</span>' + U.icon('right');
    $('e-prev').disabled = S.cur === 0;
    $('e-next').disabled = S.cur === n - 1;
    refreshSheet();
    U.store.set('huxi_cur_' + S.id, String(S.cur));
  }

  // 片子框高度：让片子、诊断输入框、上一题 / 下一题 / 交卷在一屏里都看得见（按浏览器可视高度算，IE11 也能用）
  function sizeFilm() {
    var film = $('e-film');
    var boxes = film.querySelectorAll('.film-img');
    if (!boxes.length) { return; }
    var n = boxes.length, i;
    for (i = 0; i < n; i++) { boxes[i].style.height = '300px'; }
    var stacked = window.innerWidth <= 760 && n > 1;
    var scrollY = window.pageYOffset || document.documentElement.scrollTop || 0;
    var fr = film.getBoundingClientRect();
    var bottom = Math.max($('e-submit').getBoundingClientRect().bottom, $('save-msg').getBoundingClientRect().bottom);
    var below = bottom - fr.bottom;            // 片子下面到按钮底部的距离，跟片子多高无关
    var chrome = fr.height - (stacked ? 300 * n : 300); // 片子框之外的内边距、边框、间隔
    var avail = window.innerHeight - (fr.top + scrollY) - below - chrome - 12;
    var h = stacked ? Math.floor(avail / n) : Math.floor(avail);
    var minH = window.innerWidth <= 760 ? 150 : 200;
    h = Math.max(minH, Math.min(h, 720));
    for (i = 0; i < n; i++) { boxes[i].style.height = h + 'px'; }
  }

  function zoomCurrent(idx) {
    var imgs = S.questions[S.cur].images || [];
    var list = [];
    for (var i = 0; i < imgs.length; i++) { list.push(U.img(imgs[i])); }
    U.zoom(list, idx, '第 ' + (S.cur + 1) + ' 题');
  }

  U.delegate($('e-film'), 'click', '[data-zoom]', function (e, t) {
    zoomCurrent(parseInt(t.getAttribute('data-zoom'), 10) || 0);
  });
  U.delegate($('e-film'), 'keydown', '.film-img', function (e, t) {
    if (e.keyCode === 13 || e.keyCode === 32) { e.preventDefault(); zoomCurrent(parseInt(t.getAttribute('data-zoom'), 10) || 0); }
  });

  var resizeTimer = null;
  U.on(window, 'resize', function () {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(function () { if (!U.hasClass($('v-exam'), 'hide')) { sizeFilm(); U.fitAll($('e-film'), 2); } }, 150);
  });

  function goto(i) {
    if (i < 0 || i >= S.questions.length || i === S.cur) { return; }
    commitInput();
    S.cur = i;
    window.scrollTo(0, 0);
    renderQ();
    if (S.dirty) { saveNow(); }
  }

  U.delegate($('e-sheet'), 'click', 'a', function (e, t) {
    e.preventDefault();
    goto(parseInt(t.getAttribute('data-q'), 10));
  });
  U.on($('e-prev'), 'click', function () { goto(S.cur - 1); });
  U.on($('e-next'), 'click', function () { goto(S.cur + 1); });

  // 输入：每次改动都记下，停顿一下就存到服务器，同时存一份在本机
  function commitInput() {
    if (S.submitted) { return; }
    var v = $('ans').value;
    if (v !== S.answers[S.cur]) {
      S.answers[S.cur] = v;
      S.dirty = true;
      U.store.set(localKey(), JSON.stringify(S.answers));
      refreshSheet();
    }
  }
  function onInput() {
    commitInput();
    if (S.dirty) {
      setSaveMsg('正在保存…', 'saving');
      clearTimeout(S.saveTimer);
      S.saveTimer = setTimeout(saveNow, 700);
    }
  }
  U.on($('ans'), 'input', onInput);
  U.on($('ans'), 'keyup', onInput);       // 老 IE 的中文输入法有时不触发 input
  U.on($('ans'), 'change', onInput);
  U.on($('ans'), 'blur', function () { commitInput(); if (S.dirty) { saveNow(); } });
  U.on($('ans'), 'keydown', function (e) {
    if (e.keyCode === 13) {           // 回车 = 下一题
      e.preventDefault();
      if (S.cur < S.questions.length - 1) { goto(S.cur + 1); try { $('ans').focus(); } catch (x) { /* 忽略 */ } }
      else { commitInput(); saveNow(); }
    }
  });

  function setSaveMsg(text, cls) {
    var m = $('save-msg');
    m.textContent = text;
    m.className = cls || '';
  }

  function saveNow() {
    clearTimeout(S.saveTimer);
    if (!S.id || S.submitted || S.submitting) { return; }
    if (S.saving) { S.saveTimer = setTimeout(saveNow, 500); return; }
    S.saving = true;
    S.dirty = false;
    var snapshot = S.answers.slice();
    U.ajax('POST', '/api/exam/save', { id: S.id, answers: snapshot }, function (err, res) {
      S.saving = false;
      if (err) {
        S.dirty = true;
        setOffline(true);
        setSaveMsg('暂时没保存到服务器，已存在这台电脑上，会自动重试', 'failed');
        S.saveTimer = setTimeout(saveNow, 3000);
        return;
      }
      setOffline(false);
      if (res.submitted) { onServerSubmitted(); return; }
      S.deadline = (new Date()).getTime() + res.remaining * 1000;
      if (!S.dirty) { setSaveMsg('已自动保存，翻到别的题再回来还在'); }
    }, { timeout: 10000 });
  }

  function setOffline(on) {
    S.offline = on;
    U.show($('net-bar'), on);
  }

  // ---------- 倒计时（以服务器开考时间为准） ----------
  function startTick() {
    clearInterval(S.tick);
    S.tick = setInterval(tick, 500);
    tick();
  }
  function tick() {
    var left = (S.deadline - (new Date()).getTime()) / 1000;
    $('e-left').textContent = U.mmss(left);
    U.toggleClass($('e-timer'), 'out', left <= 300);
    if (left <= 0 && !S.submitting && !S.submitted) {
      clearInterval(S.tick);
      submit(true);
    }
  }

  // 每分钟跟服务器对一次时间（防止电脑休眠、改了系统时间）
  setInterval(function () {
    if (S.id && !S.submitted && !S.submitting && !S.saving && !U.hasClass($('v-exam'), 'hide')) {
      if (S.dirty) { saveNow(); return; }
      U.ajax('GET', '/api/exam/state?id=' + encodeURIComponent(S.id), null, function (err, st) {
        if (err) { setOffline(err.status === 0); return; }
        setOffline(false);
        if (st.submitted) { onServerSubmitted(); return; }
        S.deadline = (new Date()).getTime() + st.remaining * 1000;
      });
    }
  }, 60000);

  // ---------- 交卷 ----------
  U.on($('e-submit'), 'click', function () {
    commitInput();
    var miss = [];
    for (var i = 0; i < S.questions.length; i++) { if (!filled(i)) { miss.push(i + 1); } }
    var body = '';
    if (miss.length) {
      body = '<p>还有 <b>' + miss.length + '</b> 道题没填，没填的按 0 分算：</p><div class="miss">';
      for (var j = 0; j < miss.length; j++) { body += '<span>第 ' + miss[j] + ' 题</span>'; }
      body += '</div>';
    } else {
      body = '<p>' + S.questions.length + ' 道题都填了。</p>';
    }
    $('m-submit-body').innerHTML = body;
    U.openModal('m-submit', '#m-submit-back');
  });
  U.on($('m-submit-back'), 'click', function () {
    U.closeModal('m-submit');
    var miss = -1;
    for (var i = 0; i < S.questions.length; i++) { if (!filled(i)) { miss = i; break; } }
    if (miss >= 0) { goto(miss); }
    try { $('ans').focus(); } catch (e) { /* 忽略 */ }
  });
  U.on($('m-submit-ok'), 'click', function () {
    U.closeModal('m-submit');
    submit(false);
  });

  function submit(auto) {
    if (S.submitting || S.submitted) { return; }
    commitInput();
    S.submitting = true;
    clearTimeout(S.saveTimer);
    U.closeModal('m-submit');
    U.closeZoom();
    $('m-busy-p').textContent = auto ? '时间到了，正在自动交卷，请不要关闭页面。' : '请稍等，不要关闭页面。';
    U.openModal('m-busy');
    var tries = 0;
    function send() {
      tries++;
      U.ajax('POST', '/api/exam/submit', { id: S.id, answers: S.answers.slice(), auto: !!auto }, function (err) {
        if (err) {
          if (err.status === 404) { U.closeModal('m-busy'); S.submitting = false; U.store.remove(KEY); showStart(); return; }
          setOffline(err.status === 0);
          $('m-busy-p').textContent = '交卷没发出去（' + err.message + '），正在重试第 ' + tries + ' 次…答案已存在这台电脑上。';
          setTimeout(send, 3000);
          return;
        }
        setOffline(false);
        S.submitted = true;
        S.submitting = false;
        clearInterval(S.tick);
        U.store.remove(localKey());
        U.store.remove('huxi_cur_' + S.id);
        U.closeModal('m-busy');
        if (auto) { showTimeUp(); } else { loadResult(); }
      }, { timeout: 15000 });
    }
    send();
  }

  // 服务器那边已经交了（比如时间到了服务器先交了）
  function onServerSubmitted() {
    if (S.submitted) { return; }
    S.submitted = true;
    clearInterval(S.tick);
    clearTimeout(S.saveTimer);
    U.store.remove(localKey());
    showTimeUp();
  }

  function showTimeUp() {
    $('e-left').textContent = '00:00';
    U.addClass($('e-timer'), 'out');
    var n = S.questions.length, done = 0;
    for (var i = 0; i < n; i++) { if (filled(i)) { done++; } }
    var mins = S.config ? (S.config.seconds % 60 === 0 ? (S.config.seconds / 60) + ' 分钟' : S.config.seconds + ' 秒') : '考试时间';
    $('m-timeup-p1').textContent = mins + '已到，系统已自动交卷。';
    $('m-timeup-p2').innerHTML = '你填了 <b>' + done + '</b> 道题' + (n - done > 0 ? '，没填的 ' + (n - done) + ' 道按 0 分算。' : '。');
    U.openModal('m-timeup', '#m-timeup-ok');
  }
  U.on($('m-timeup-ok'), 'click', function () { U.closeModal('m-timeup'); loadResult(); });

  // ---------- 成绩 ----------
  function loadResult() {
    U.ajax('GET', '/api/exam/result?id=' + encodeURIComponent(S.id), null, function (err, r) {
      if (err) {
        if (err.status === 409) { loadExam(S.id); return; }
        U.toast(err.message, true);
        setTimeout(loadResult, 3000);
        return;
      }
      renderResult(r);
    });
  }

  var R = null;
  function renderResult(r) {
    R = r;
    tabSet(r.id);
    S.submitted = true;
    $('r-who').textContent = r.name + ' · ' + r.grade;
    $('r-score').textContent = r.score;
    $('r-total').textContent = '/ ' + r.total + ' 分';
    $('r-time').textContent = r.submitted;
    $('r-used').textContent = r.usedText + (r.auto ? '（到时自动交卷）' : '');
    $('r-tally').innerHTML =
      '<span class="tag tag-ok">' + U.icon('check') + '答对 ' + r.correct + ' 题</span>' +
      '<span class="tag tag-bad">' + U.icon('x') + '答错 ' + r.wrong + ' 题</span>' +
      (r.blank ? '<span class="tag tag-idle">' + U.icon('dash') + '未填 ' + r.blank + ' 题</span>' : '');
    var h = '';
    for (var i = 0; i < r.questions.length; i++) {
      var q = r.questions[i];
      var imgs = q.images || [];
      var th = '';
      for (var k = 0; k < imgs.length; k++) {
        th += '<a class="thumb fitbox" href="javascript:;" data-q="' + i + '" data-i="' + k + '" aria-label="放大第 ' + (i + 1) + ' 题 图 ' + (k + 1) + '"><img src="' + U.img(imgs[k]) + '" alt="第 ' + (i + 1) + ' 题片子"></a>';
      }
      var blank = U.trim(q.answer) === '';
      var tag = q.correct ? '<span class="tag tag-ok">' + U.icon('check') + '对</span>'
        : (blank ? '<span class="tag tag-idle">' + U.icon('dash') + '未填</span>' : '<span class="tag tag-bad">' + U.icon('x') + '错</span>');
      h += '<li class="qrow"><div class="qthumb">' + th + '</div><div class="qmain">' +
        '<div class="qhead"><b>第 ' + (i + 1) + ' 题</b>' + tag + (q.hint ? '<span class="qhint">提示：' + U.esc(q.hint) + '</span>' : '') + '</div>' +
        '<div class="kv"><span class="k">你填的</span><span class="v ' + (blank ? 'blank-ans' : (q.correct ? 'yours' : 'yours wrong')) + '">' + (blank ? '没有填' : U.esc(q.answer)) + '</span></div>' +
        '<div class="kv"><span class="k">正确答案</span><span class="v right">' + U.esc(q.diagnosis) + '</span></div>' +
        (q.analysis ? '<div class="kv"><span class="k">分析</span><span class="v ana">' + U.esc(q.analysis) + '</span></div>' : '') +
        '</div></li>';
    }
    $('r-list').innerHTML = h;
    view('result');
  }

  U.delegate($('r-list'), 'click', '.thumb', function (e, t) {
    e.preventDefault();
    var q = R.questions[parseInt(t.getAttribute('data-q'), 10)];
    var list = [];
    for (var i = 0; i < q.images.length; i++) { list.push(U.img(q.images[i])); }
    U.zoom(list, parseInt(t.getAttribute('data-i'), 10) || 0, '第 ' + (parseInt(t.getAttribute('data-q'), 10) + 1) + ' 题');
  });

  U.on($('r-home'), 'click', function () {
    U.store.remove(KEY);
    tabSet(null);
    S = { id: null, questions: [], answers: [], cur: 0, config: S.config };
    showStart();
  });

  // ---------- 进页面 ----------
  loadConfig(function (err) {
    if (err) { $('v-loading').textContent = err.message + '。请确认考试电脑上的程序开着，然后刷新页面。'; return; }
    var id = U.store.get(KEY);
    if (!id) { showStart(); return; }
    if (tabGet() === id) { loadExam(id); return; }
    U.ajax('GET', '/api/exam/state?id=' + encodeURIComponent(id), null, function (er, st) {
      if (er) {
        if (er.status === 404) { U.store.remove(KEY); }
        showStart();
        return;
      }
      if (st.submitted) { showStart(null, st); } else { showStart(st); }
    });
  });
})();
