/* ══════════════════════════════════════════════════════════════
   미래인 321 학습법 주간 계획표 — planner.js
   · 서버 없음: 모든 데이터는 이 브라우저의 localStorage에만 저장
   · 기준: 미래인 이성희 원장 2×2 모델(1번·2번·3번 / 공략·숙달·유지)
   ══════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  var STORAGE_KEY = 'miraein-weekly-planner-v1';
  var CATALOG = window.MIRAEIN_CATALOG || { books: [], lectures: [], notice: '' };
  var DAYS = [
    { key: 'mon', ko: '월' }, { key: 'tue', ko: '화' }, { key: 'wed', ko: '수' },
    { key: 'thu', ko: '목' }, { key: 'fri', ko: '금' }, { key: 'sat', ko: '토' }, { key: 'sun', ko: '일' }
  ];
  var PHASES = ['공략', '숙달', '유지'];
  var PHASE_CLS = { '공략': 'p-gong', '숙달': 'p-suk', '유지': 'p-yu' };
  var STATE_TXT = { 1: '1번', 2: '2번', 3: '3번' };

  /* ── 4유형 맞춤 처방 (기초자료 §6) ───────────────────────── */
  var TYPE_RX = {
    highlighter: {
      no: '① 형광펜·필기 열심히형',
      shortName: '형광펜·필기형',
      line: '형광펜으로 다시 읽기는 버리고, 노트를 덮고 오늘의 핵심 3줄을 백지에 꺼내 쓴 뒤 교재와 대조해 1·2·3번을 표시하세요.',
      cause: '재인(다시 보면 안다)만 높이고, 시험장에서 필요한 인출을 훈련하지 않습니다.',
      drop: '형광펜으로 다시 읽기',
      tonight: '교재 덮고 3줄 백지 인출 → 교재와 대조 → 1·2·3번 표시 → 내일 아침 2번·3번만 1분 꺼내기',
      quote: '“필기는 ‘이해한 기록’입니다. ‘꺼낼 수 있는 힘’은 노트를 덮고 한 줄 써 봐야 생깁니다.”'
    },
    lecture: {
      no: '② 인강 정주행형',
      shortName: '인강 정주행형',
      line: '처음부터 끝까지 정주행은 버리고, 예제가 나오면 일시정지 → 30초 먼저 풀기 → “왜 이 풀이지?” 한 줄을 적으세요.',
      cause: '수동 시청과 ‘배운 느낌(유창성 착각)’만 쌓이고, 자기설명이 빠져 있습니다.',
      drop: '처음부터 끝까지 정주행',
      tonight: '강의 중 예제 일시정지 → 30초 먼저 풀기 → “왜 이렇게 푸는지” 한 줄 → 강의 후 첫 3문항 풀기',
      quote: '“인강은 준비 운동입니다. 본 운동은 내 손입니다.”'
    },
    switcher: {
      no: '③ 문제집 갈아타기형',
      shortName: '문제집 갈아타기형',
      line: '새 문제집은 잠시 버리고, 첫 교재의 3번 단원으로 내려가 5분 예습 → 10분 백지 인출 → 질문 1개를 만드세요.',
      cause: '기초 구멍(3번)이 위 단원을 무너뜨리고, 새 책은 앞부분이 쉬워 “이번엔 되겠지” 착각을 다시 줍니다.',
      drop: '새 문제집 사기',
      tonight: '첫 교재 3번 단원 찾기 → 5분 예습(정의 2개·공식 1개·질문 1개) → 10분 백지 인출 → 막힌 것은 질문 1개로 적어 내일 선생님께',
      quote: '“책이 문제가 아니라 앞 단원의 구멍이 문제일 수 있습니다. 새 책 3권보다, 너덜너덜한 첫 교재 1권입니다.”'
    },
    exam: {
      no: '④ 시험장 실수·멘탈형',
      shortName: '시험장 실수·멘탈형',
      line: '유형별로 몰아 풀기는 버리고, 유형을 섞은 10문항을 시간 재고 풀며 “2분 넘게 안 보이면 별표 치고 넘어간다”를 한 문장으로 정하세요.',
      cause: '2번(자동화 부족) + 압박 때 작업기억 소모 + 유형 판별 훈련 부족 + 넘기는 규칙 없음.',
      drop: '유형별로 몰아 풀기',
      tonight: '유형 섞은 10문항 시간 재기 + if-then 문장 1개(“2분 넘게 안 보이면 → 별표 치고 바로 넘어간다”)',
      quote: '“아는 것과 시험장에서 맞히는 것은 다릅니다. 2번을 1번으로, 그리고 넘기는 규칙 하나를.”'
    }
  };

  /* ── 상태 ─────────────────────────────────────────────── */
  function defaultState() {
    return { v: 1, profile: null, week: null, preview: null, lastAdjust: null, evals: [] };
  }
  var state = loadState();
  var draft = { books: [], lectures: [] };       /* 탭1에서 편집 중인 교재·인강 목록 */
  var openBlocks = {};                            /* 펼쳐 둔 칸 */
  var toastTimer = null;

  function loadState() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaultState();
      var s = JSON.parse(raw);
      if (!s || s.v !== 1) return defaultState();
      s.evals = s.evals || [];
      return s;
    } catch (e) { return defaultState(); }
  }
  function saveState() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) { /* 저장 불가 시 조용히 무시 */ }
  }

  /* ── 작은 도우미 ──────────────────────────────────────── */
  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }
  function stripTags(s) { return String(s == null ? '' : s).replace(/<[^>]+>/g, ''); }
  function pad2(n) { return String(n).padStart(2, '0'); }
  function isoDate(d) { return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); }
  function parseISO(iso) { var p = iso.split('-').map(Number); return new Date(p[0], p[1] - 1, p[2]); }
  function addDays(iso, n) { var d = parseISO(iso); d.setDate(d.getDate() + n); return isoDate(d); }
  function mdLabel(iso) { var d = parseISO(iso); return (d.getMonth() + 1) + '.' + d.getDate(); }
  function dowKo(iso) { return '일월화수목금토'[parseISO(iso).getDay()]; }
  function rangeLabel(startIso) {
    var eIso = addDays(startIso, 6), s = parseISO(startIso), e = parseISO(eIso);
    return s.getFullYear() + '.' + (s.getMonth() + 1) + '.' + s.getDate() + '(' + dowKo(startIso) + ') ~ ' +
      e.getFullYear() + '.' + (e.getMonth() + 1) + '.' + e.getDate() + '(' + dowKo(eIso) + ')';
  }
  function shortRange(startIso) { return mdLabel(startIso) + '~' + mdLabel(addDays(startIso, 6)); }
  function pct(d, t) { return t ? Math.round(d / t * 100) : 0; }
  function toMin(hhmm) { var p = String(hhmm || '08:10').split(':').map(Number); return (p[0] || 0) * 60 + (p[1] || 0); }
  function fmtClock(min) { min = ((Math.round(min) % 1440) + 1440) % 1440; return pad2(Math.floor(min / 60)) + ':' + pad2(min % 60); }
  function roundUp30(min) { return Math.ceil(min / 30) * 30; }

  function upcomingMonday(now) {
    var d = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    var dow = d.getDay(); /* 0=일 */
    var diff = dow === 0 ? 1 : (1 - dow + 7) % 7;
    d.setDate(d.getDate() + diff);
    return isoDate(d);
  }

  function showToast(msg) {
    var el = $('toast');
    el.textContent = msg;
    el.classList.add('show');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('show'); }, 3600);
  }

  /* ══════════════════════════════════════════════════════
     과목 · 교재 도우미
     ══════════════════════════════════════════════════════ */
  function getSubjects(p) {
    var g = p.grades || {}, out = [];
    if (g.kor != null) out.push({ base: '국어', label: '국어', grade: g.kor });
    if (g.math != null) out.push({ base: '수학', label: '수학', grade: g.math });
    if (g.eng != null) out.push({ base: '영어', label: '영어', grade: g.eng });
    if (g.tam1 != null) out.push({ base: '탐구', label: (p.tam1name || '').trim() || '탐구 1', grade: g.tam1 });
    if (g.tam2 != null) out.push({ base: '탐구', label: (p.tam2name || '').trim() || '탐구 2', grade: g.tam2 });
    if (!out.length) {
      out.push({ base: '국어', label: '국어', grade: null }, { base: '수학', label: '수학', grade: null }, { base: '영어', label: '영어', grade: null });
    }
    return out.map(function (s, i) { return { s: s, i: i }; })
      .sort(function (a, b) {
        var ga = a.s.grade == null ? -1 : a.s.grade, gb = b.s.grade == null ? -1 : b.s.grade;
        return (gb - ga) || (a.i - b.i);
      })
      .map(function (x) { return x.s; });
  }
  function bookFor(p, subj) {
    var list = p.books || [];
    for (var i = 0; i < list.length; i++) if (list[i].subject === subj.base) return list[i];
    for (i = 0; i < list.length; i++) if (list[i].subject === '기타') return list[i];
    return null;
  }
  function lectureFor(p, subj) {
    var list = p.lectures || [];
    for (var i = 0; i < list.length; i++) if (list[i].subject === subj.base) return list[i];
    for (i = 0; i < list.length; i++) if (list[i].subject === '기타') return list[i];
    return null;
  }
  function taskVolume(base, focus) {
    var f = focus || 40;
    if (base === '수학') return '수학 ' + (f === 25 ? 15 : f === 50 ? 25 : 20) + '문항';
    if (base === '국어') return '국어 독서 지문 ' + (f === 25 ? 1 : 2) + '개 · 문학 ' + (f === 25 ? 6 : f === 50 ? 10 : 8) + '문항';
    if (base === '영어') return '영어 독해 지문 ' + (f === 25 ? 2 : f === 50 ? 4 : 3) + '개 · 단어 30개';
    if (base === '탐구') return '탐구 ' + (f === 25 ? 8 : f === 50 ? 12 : 10) + '문항';
    return '과제 ' + (f === 25 ? 15 : f === 50 ? 25 : 20) + '문항';
  }

  /* ══════════════════════════════════════════════════════
     주간 계획표 생성기
     ══════════════════════════════════════════════════════ */
  function previewDetail(base) {
    if (base === '국어') return '1분 훑기(제목·첫 문단·접속어에 동그라미) → 3분 질문 3개 만들기(답은 보지 않음) → 1분 질문 1개를 여백에 적고, 핵심 용어 2개 옆에 1·2·3번 표시.';
    if (base === '수학') return '1분: 새 단원 정의 2개·공식 1개 훑기(예제 풀이 금지) → 3분: “이 공식은 언제 쓰나?” 질문 3개 → 1분: 질문 1개 적고 정의·공식 옆에 1·2·3번 표시.';
    if (base === '영어') return '1분: 모르는 단어 3개 표시·첫 문장(주제문) 1줄 밑줄 → 3분: main idea·단어 뜻·듣기 상황 예측 질문 3개 → 1분: 질문 1개 적고 단어·구문 옆에 1·2·3번 표시.';
    if (base === '탐구') return '1분: 단원 목차·핵심 용어 2개 훑기 → 3분: 용어 뜻·비교 개념 질문 3개 → 1분: 질문 1개 적고 용어 옆에 1·2·3번 표시.';
    return '1분 훑기 → 3분 질문 3개 만들기(답은 보지 않음) → 1분 질문 1개 적고 1·2·3번 표시.';
  }

  function classInfo(s, bk, lc, type, isSat) {
    var parts = [];
    if (bk) parts.push('교재 ' + bk.title);
    if (lc) parts.push('인강 ' + lc.title);
    var title = isSat ? ('토요일 보강 · ' + s.label + ' (모의고사 또는 인강)') : ('본수업 · 인강 — ' + s.label);
    var sub = parts.length ? parts.join(' · ') : (isSat ? '모의고사 1세트 또는 약점 단원 보강' : '오늘 진도 — 예습 질문 1개는 수업에서 답 찾기');
    var detail = '수업 직후 1분: 예습 때 표시한 3번이 2번으로 바뀌었는지 번호를 다시 매긴다. 바뀐 개수가 오늘의 공략 성과.';
    if (type === 'lecture') detail = '인강은 예제가 나오면 <b>일시정지 → 30초 먼저 풀기 → “왜 이 풀이지?” 한 줄</b>. 강의 후 첫 3문항 바로 풀기. 정주행은 버린다.';
    else if (type === 'highlighter') detail = '수업 중 필기·형광펜은 줄이고, 수업 직후 1분에 노트를 덮고 핵심 3줄을 백지에 꺼내 쓴다 → 교재와 대조해 1·2·3번 표시.';
    else if (type === 'switcher') detail = '막힌 곳에서 멈추지 말고 질문 1개로 적어 둔다. 새 교재는 사지 않고 오늘 진도 안에서 끝낸다. 수업 직후 1분: 3번→2번 확인.';
    else if (type === 'exam') detail = '실전처럼 시간을 재며 푼다. “2분 넘게 안 보이면 별표 치고 넘어간다”를 수업 중에도 적용. 수업 직후 1분: 3번→2번 확인.';
    return { title: title, sub: sub, detail: detail };
  }

  function gongExtra(i, subj, ctx, p) {
    var blocked = ctx.blocked;
    var bk = bookFor(p, subj);
    if (ctx.goal === '공략') {
      if (i === 0) return {
        t: '막힌 3번 다시 뚫기 15분 · ' + subj.label,
        sub: blocked ? ('지난주 막힌 단원: ' + blocked) : '지난주 3번 단원으로 내려가기',
        d: (blocked ? '「' + esc(blocked) + '」 ' : '지난주 3번 단원 ') + subj.label + ': 5분 예습(정의 2개·공식 1개·질문 3개) → 질문 1개 적어 두기 → 오늘 수업·질문 응대에서 3번이 2번으로 바뀌었는지 확인.'
      };
      if (i === 1) return { t: '3번 → 2번 질문 카드 만들기 15분', sub: subj.label + ' 기준', d: '어제 수업에서 2번으로 바뀐 것 중 아직 ‘겨우 아는’ 것을 골라 질문 카드 1장을 쓴다 → 선생님께 물어볼 질문 1개로 바꾼다.' };
      return { t: '공략 보강 · 예습 번호 다시 매기기 15분', sub: subj.label + ' 기준', d: '수업 직후 1분: 예습 때 표시한 3번이 2번으로 바뀐 개수를 센다. 아직 3번인 것은 질문 1개로 정리해 선생님께 묻는다.' };
    }
    if (i === 0 && ctx.type === 'switcher') return {
      t: '첫 교재 3번 단원으로 내려가기 15분',
      sub: subj.label + (bk ? ' · ' + bk.title : ''),
      d: (bk ? '「' + esc(bk.title) + '」' : '첫 교재') + '에서 가장 약한 단원(3번)을 찾아 5분 예습 → 10분 백지 인출 → 질문 1개. 새 문제집은 사지 않는다.'
    };
    if (i === 0 && ctx.type === 'lecture') return {
      t: '인강 예제 다시 풀기 15분',
      sub: subj.label + ' 기준',
      d: '인강 예제가 나오면 일시정지 → 30초 먼저 풀기 → “왜 이 풀이지?” 한 줄. 강의 후 첫 3문항을 바로 푼다.'
    };
    if (i === 0) return { t: '공략 보강 · 새 단원 예습 15분 · ' + subj.label, sub: '정의 2개·공식 1개 훑기', d: '다음 단원의 정의 2개·공식 1개·예제 제목만 훑는다(예제 풀이 금지) → 질문 3개 만들기 → 여백에 질문 1개 적기.' };
    if (i === 1) return { t: '공략 보강 · 질문 1개 정리 15분', sub: subj.label + ' 기준', d: '오늘 수업에서 막힌 곳 1개를 질문 문장으로 바꿔 적어 두고 선생님께 묻는다. 질문의 답은 수업 뒤에 확인한다.' };
    return { t: '공략 보강 · 예습 번호 다시 매기기 15분', sub: subj.label + ' 기준', d: '수업 직후 1분: 예습 때 표시한 3번이 2번으로 바뀐 개수를 세고, 남은 3번은 질문 1개로 정리한다.' };
  }

  var CROSS = [
    { t: '교차 연습 · 2개 섞기 15분', d: '오늘 유형 1개 + 지난 2번 유형 1개를 단원명을 가리고 번갈아 풀기. 같은 유형 연속 3문제를 해설 없이(풀이 첫 줄의 이유까지) 맞히면 다음 단계로.' },
    { t: '교차 연습 · 2개 섞기 15분 (다른 과목)', d: '어제 섞은 두 유형 + 새 유형 1개를 섞어 3~4문항. 유형 이름을 가리고 어떤 전략을 쓸지 먼저 말한 뒤 푼다.' },
    { t: '교차 연습 · 전면 교차 10문항 시간 재기', d: '3~4개 유형을 섞어 제한 시간 안에 10문항. “2분 넘게 안 보이면 별표 치고 넘어간다”를 지킨다.' },
    { t: '오답 “왜” 1줄 · 개념/적용/습관 표시', d: '섞어 푼 10문항의 오답마다 원인을 개념·적용·습관 중 하나로 표시하고 2번·3번 목록에 올린다.' }
  ];
  var DPLUS = [
    { t: 'D+1 선별 복습 15분', d: '어제의 2번·3번만 책 덮고 다시 꺼내기 → 맞히면 번호 올리기(2번→1번), 틀리면 3번 유지.' },
    { t: 'D+3 선별 복습 15분', d: '아직 1번이 안 된 것 전부: 개념 1줄 + 대표 예제 다시 풀기 → 맞히면 2번→1번.' },
    { t: '백지 인출 15분 (당일 10분 룰)', d: '흰 종이 1장: 제목 → 핵심 3줄 → 공식·정의 1개 → 대표 예제 1개(풀이 단계만). 교재와 대조해 1·2·3번 표시.' },
    { t: 'D+7 확인 · 새 문제 1~2개', d: '그 주에 남은 2번·3번을 새 문제 1~2개로 확인. 맞히면 1번으로 지우고 아니면 2번·3번에 남긴다.' }
  ];
  var YU = [
    { t: '유지 · 지난주 1번 가볍게 점검 10분', d: '지난주에 1번으로 지운 것만 골라 10초 안에 바로 나오는지 확인. 안 나오면 2번으로 내려 둔다.' },
    { t: '유지 · 1번 단어·공식 10초 꺼내기', d: '1번 단어·공식·정의만 보고 10초 안에 답하기. 매번 처음부터 다 보지 않는다.' },
    { t: '유지 · 1번 섞어 전체 점검 10분', d: '큰 시험 전 가벼운 전체 점검: 1번까지 섞어 빠르게 훑고 흔들리는 것만 2번으로 표시.' },
    { t: '유지 · 1번 총점검 15분', d: '이번 주 1번 전체를 한 번에 점검. 맞히면 그대로 두고, 흔들리면 2번으로 내려 다음 주 숙달로.' }
  ];

  function sukExtra(i, subj, ctx) {
    if (ctx.goal === '숙달' || ctx.type === 'exam') {
      var c = CROSS[Math.min(i, CROSS.length - 1)];
      return { t: c.t, sub: subj.label + ' 기준', d: c.d };
    }
    if (ctx.type === 'highlighter' && i === 0) return {
      t: '3줄 백지 인출 15분', sub: subj.label + ' 기준',
      d: '노트·교재를 덮고 흰 종이에 오늘의 핵심 3줄을 쓴다 → 교재와 대조해 항목마다 1·2·3번 표시 → 내일 아침 2번·3번만 1분 꺼내기.'
    };
    var x = DPLUS[Math.min(i, DPLUS.length - 1)];
    return { t: x.t, sub: subj.label + ' 기준', d: x.d };
  }

  function pushBlock(day, weekNo, b) {
    b.id = weekNo + '-' + day.key + '-' + day.blocks.length;
    b.done = false;
    b.state = null;
    day.blocks.push(b);
    return b;
  }

  function buildWeek(st, opts) {
    var p = st.profile;
    var subj = getSubjects(p);
    var w = opts.weights;
    var goal = opts.goal || '기본';
    var type = p.type || 'none';
    var blocked = (opts.blocked || '').trim();
    var calmRoutine = !!opts.calmRoutine;
    var focus = p.focus || 40;
    var arrive = toMin(p.arrive || '08:10');
    var leave = toMin(p.leave || '22:00');
    var wake = toMin(p.wake || '07:00');
    var weekNo = opts.no;
    var ctx = { goal: goal, type: type, blocked: blocked, calmRoutine: calmRoutine };

    var extras = [[], [], [], [], [], [], []];
    var nGong = Math.max(0, Math.min(3, w['공략'] - 2));
    var nSuk = Math.max(0, Math.min(4, w['숙달'] - 2));
    var nYu = Math.max(0, Math.min(4, w['유지']));
    var gongDays = [0, 2, 4, 1], sukDays = [1, 2, 3, 4, 0], yuDays = [1, 3, 5, 6];
    var i;
    for (i = 0; i < nGong; i++) {
      var gd = gongDays[i], gs = subj[gd % subj.length];
      var gx = gongExtra(i, gs, ctx, p);
      extras[gd].push({ phase: '공략', kind: 'gongExtra', t: gx.t, sub: gx.sub, d: gx.d });
    }
    for (i = 0; i < nSuk; i++) {
      var sd = sukDays[i], ss = subj[sd % subj.length];
      var sx = sukExtra(i, ss, ctx);
      extras[sd].push({ phase: '숙달', kind: 'sukExtra', t: sx.t, sub: sx.sub, d: sx.d });
    }
    for (i = 0; i < nYu; i++) {
      var yd = yuDays[i];
      extras[yd].push({ phase: '유지', kind: 'yuExtra', t: YU[i].t, sub: '가볍게 — 시간 쓰지 않기', d: YU[i].d });
    }

    var days = [];
    for (var d = 0; d < 7; d++) {
      var day = { key: DAYS[d].key, ko: DAYS[d].ko, date: addDays(opts.startDate, d), blocks: [] };
      if (d < 6) {
        var s = subj[d % subj.length];
        var isSat = (d === 5);
        /* ① 예습 5분 (공략) */
        var ps = arrive, pe = arrive + 5;
        pushBlock(day, weekNo, {
          phase: '공략', kind: 'preview', time: fmtClock(ps), range: fmtClock(ps) + '–' + fmtClock(pe), startMin: ps, endMin: pe,
          title: '예습 5분 · ' + s.label,
          sub: isSat ? '토요일: 밀린 2번·3번 확인 포함' : '오늘 수업 전 — 내 머리 엑스레이, 3번 찾기',
          detail: previewDetail(s.base) + ((d === 0 && blocked) ? '<br><b>지난주 막힌 단원:</b> ‘' + esc(blocked) + '’도 함께 훑어 3번 표시.' : '')
        });
        /* ② 본수업 · 인강 (공략) */
        var bk = bookFor(p, s), lc = lectureFor(p, s);
        var cs = arrive + 15, ce = cs + 50;
        var ci = classInfo(s, bk, lc, type, isSat);
        pushBlock(day, weekNo, {
          phase: '공략', kind: 'class', time: fmtClock(cs), range: fmtClock(cs) + '–' + fmtClock(ce), startMin: cs, endMin: ce,
          title: ci.title, sub: ci.sub, detail: ci.detail
        });
        /* ③ 보강 칸 (공략·숙달·유지) */
        var slot = 0, base = arrive + 140;
        extras[d].forEach(function (ex) {
          var st = base + slot * 20; slot++;
          var dur = ex.phase === '유지' ? 10 : 15;
          pushBlock(day, weekNo, {
            phase: ex.phase, kind: ex.kind, time: fmtClock(st), range: fmtClock(st) + '–' + fmtClock(st + dur), startMin: st, endMin: st + dur,
            title: ex.t, sub: ex.sub, detail: ex.d
          });
        });
        /* ④ 분량 과제 (숙달) */
        var ts = leave - 160, te = ts + 60;
        if (ts < base + 120) { ts = base + 120; te = ts + 60; }
        var vol = taskVolume(s.base, focus);
        pushBlock(day, weekNo, {
          phase: '숙달', kind: 'task', time: fmtClock(ts), range: fmtClock(ts) + '–' + fmtClock(te), startMin: ts, endMin: te,
          title: '분량 과제 — ' + (isSat ? '밀린 과제·오답 ' : '') + vol,
          sub: bk ? ('쪽·문항 기준: ' + bk.title) : '시간이 아니라 쪽·문항으로 적기',
          detail: '다 푼 뒤 틀린 것에 1·2·3번 표시 → 1번은 지우고 2번·3번만 남긴다. 해설을 보기 전에 반드시 책을 덮고 먼저 푼다.'
        });
        /* ⑤ 하루 마무리 10분 (숙달) */
        var ws = leave - 20, we = ws + 10;
        if (ws < te + 10) { ws = te + 15; we = ws + 10; }
        var wrapDetail = '1분 오늘 핵심 3줄 떠올리기 → 5분 오늘의 2번·3번만 눈 감고 꺼내기 → 3분 못 꺼낸 것은 표시만(새로 외우지 않음) → 1분 내일 아침 첫 15분에 할 것 1개 정하기.';
        if (type === 'highlighter') wrapDetail += ' <b>형광펜형:</b> 노트를 덮고 핵심 3줄 백지 인출 → 교재와 대조 → 1·2·3번 표시 → 내일 아침 2번·3번만 1분 꺼내기.';
        if (calmRoutine) wrapDetail += ' <b>평정심 루틴:</b> 코로 두 번 들이마시고 입으로 길게 내쉬는 10초 3회 호흡 + if-then 문장(“2분 넘게 안 보이면 → 별표 치고 넘어간다”) 소리 없이 되뇌기.';
        pushBlock(day, weekNo, {
          phase: '숙달', kind: 'wrap', time: fmtClock(ws), range: fmtClock(ws) + '–' + fmtClock(we), startMin: ws, endMin: we,
          title: '하루 마무리 10분', sub: '오늘의 2번·3번만 눈 감고 꺼내기 — 잠들기 전', detail: wrapDetail
        });
      } else {
        /* ── 일요일: 주간 총복습 + 다음 주 계획 + 빈 버퍼 1칸 ── */
        var wStart = roundUp30(Math.max(wake + 120, 8 * 60 + 30));
        var wEnd = wStart + 90;
        pushBlock(day, weekNo, {
          phase: '숙달', kind: 'weekly', time: fmtClock(wStart), range: fmtClock(wStart) + '–' + fmtClock(wEnd), startMin: wStart, endMin: wEnd,
          title: '주간 2번·3번 총복습 90분', sub: '과목 섞어 30분×3 · 책 덮고 꺼내기',
          detail: '10분: 월~토의 2번·3번을 과목별 한 장에 모으기 → 20분×3과목: 국어→수학→영어 순서로 책 덮고 꺼내기(1번은 가볍게 섞기) → 10분: 틀린 것은 3번으로 내리고 맞힌 것은 번호 올리기.'
        });
        var pS = wEnd, pE = pS + 10;
        pushBlock(day, weekNo, {
          phase: '계획', kind: 'plan', time: fmtClock(pS), range: fmtClock(pS) + '–' + fmtClock(pE), startMin: pS, endMin: pE,
          title: '다음 주 계획 10분', sub: '분량·시각·장소 + 빈 버퍼 1칸 확인',
          detail: '다음 주 분량은 지난주 실제 분량 ±20% 안으로. 원장님께 보낼 3줄 요약을 적어 둔다(탭 3의 ‘일요일 주간 평가’에서 입력).'
        });
        var cur = pE + 5;
        extras[6].forEach(function (ex) {
          var dur = 10;
          pushBlock(day, weekNo, {
            phase: ex.phase, kind: ex.kind, time: fmtClock(cur), range: fmtClock(cur) + '–' + fmtClock(cur + dur), startMin: cur, endMin: cur + dur,
            title: ex.t, sub: ex.sub, detail: ex.d
          });
          cur += dur + 10;
        });
        var bS = Math.max(wEnd + 60, 14 * 60);
        if (bS < cur + 30) bS = cur + 30;
        pushBlock(day, weekNo, {
          phase: '버퍼', kind: 'buffer', time: fmtClock(bS), range: fmtClock(bS) + '–' + fmtClock(bS + 60), startMin: bS, endMin: bS + 60,
          title: '빈 버퍼 1칸 (60분)', sub: '밀린 2번·3번·오답용 — 미리 채우지 않기',
          detail: '밀린 것이 있으면 이 칸에서만 처리한다. 밀린 것을 몰아치지 않도록 미리 비워 둔 여유 칸이다.'
        });
      }
      days.push(day);
    }

    return {
      no: weekNo, startDate: opts.startDate,
      weights: { '공략': w['공략'], '숙달': w['숙달'], '유지': w['유지'] },
      goal: goal, notice: opts.notice || '', createdAt: new Date().toISOString(),
      review: { blocked: '', calm: null, cond: '' }, days: days
    };
  }

  /* ══════════════════════════════════════════════════════
     집계 · 조정 판정
     ══════════════════════════════════════════════════════ */
  function computeStats(week) {
    var s = {
      total: 0, done: 0,
      byPhase: { '공략': { t: 0, d: 0 }, '숙달': { t: 0, d: 0 }, '유지': { t: 0, d: 0 } },
      states: { 1: 0, 2: 0, 3: 0 }, none: 0,
      wrapDone: 0, wrapTotal: 0, weeklyDone: false, bufferDone: false
    };
    week.days.forEach(function (day) {
      day.blocks.forEach(function (b) {
        s.total++;
        if (b.done) s.done++;
        if (PHASES.indexOf(b.phase) >= 0) {
          s.byPhase[b.phase].t++;
          if (b.done) s.byPhase[b.phase].d++;
          if (b.state === 1 || b.state === 2 || b.state === 3) s.states[b.state]++;
          else s.none++;
        }
        if (b.kind === 'wrap') { s.wrapTotal++; if (b.done) s.wrapDone++; }
        if (b.kind === 'weekly' && b.done) s.weeklyDone = true;
        if (b.kind === 'buffer' && b.done) s.bufferDone = true;
      });
    });
    return s;
  }
  function dayStat(day) {
    var t = day.blocks.length, d = 0;
    day.blocks.forEach(function (b) { if (b.done) d++; });
    return { done: d, total: t };
  }
  function findBlock(id) {
    if (!state.week) return null;
    for (var i = 0; i < state.week.days.length; i++) {
      var bs = state.week.days[i].blocks;
      for (var j = 0; j < bs.length; j++) if (bs[j].id === id) return bs[j];
    }
    return null;
  }

  function decideAdjust(weights, stats, rv) {
    var n1 = stats.states[1], n2 = stats.states[2], n3 = stats.states[3];
    var labeled = n1 + n2 + n3;
    var goal = 'keep', next = { '공략': weights['공략'], '숙달': weights['숙달'], '유지': weights['유지'] };
    var reasonsHtml = [], reasonsPlain = [], changesPlain = [], label = '지난주 배분 유지';
    if (labeled === 0) {
      reasonsHtml.push('이번 주는 <b>1·2·3번 표시가 없어</b> 지난주 배분(공략 ' + weights['공략'] + ' · 숙달 ' + weights['숙달'] + ' · 유지 ' + weights['유지'] + ')을 그대로 유지합니다. 다음 주에는 꺼낸 뒤 꼭 1·2·3번을 표시해 보세요.');
      reasonsPlain.push('1·2·3번 표시가 없어 지난주 배분 유지');
    } else if (n3 >= n2 && n3 >= n1) {
      goal = '공략'; next = { '공략': 5, '숙달': 3, '유지': 2 }; label = '공략 강화';
      reasonsHtml.push('3번(모르는 것)이 <b>' + n3 + '개</b>로 가장 많아 — 예습 5분과 ‘막힌 3번 다시 뚫기’ 칸을 늘려 <b>공략</b>을 강화했습니다.');
      reasonsPlain.push('3번이 ' + n3 + '개로 가장 많아 공략 강화');
      if (rv.blocked) reasonsHtml.push('가장 막힌 단원 <b>「' + esc(rv.blocked) + '」</b>을(를) 다음 주 월요일 첫 공략 칸에 넣었습니다.');
    } else if (n2 >= n1) {
      goal = '숙달'; next = { '공략': 2, '숙달': 6, '유지': 2 }; label = '숙달 강화 · 교차 연습';
      reasonsHtml.push('2번(겨우 아는 것)이 <b>' + n2 + '개</b>로 가장 많아 — ‘2개 섞기 → 전면 교차 10문항’ <b>교차 연습</b> 칸을 늘려 <b>숙달</b>을 강화했습니다.');
      reasonsPlain.push('2번이 ' + n2 + '개로 가장 많아 숙달(교차 연습) 강화');
    } else {
      goal = '유지'; next = { '공략': 2, '숙달': 4, '유지': 4 }; label = '유지 중심';
      reasonsHtml.push('1번(완전 자동화)이 <b>' + n1 + '개</b>로 가장 많아 — ‘1번 가볍게 점검’ 칸을 늘려 <b>유지</b> 중심으로 조정했습니다. 매일 예습 5분·본수업은 그대로 두고 보강 칸만 유지로 돌렸습니다.');
      reasonsPlain.push('1번이 ' + n1 + '개로 가장 많아 유지 중심');
    }
    ['공략', '숙달', '유지'].forEach(function (k) {
      if (weights[k] !== next[k]) changesPlain.push(k + ' ' + weights[k] + '→' + next[k]);
    });
    var calmRoutine = false;
    if (rv.calm != null && rv.calm <= 2) {
      calmRoutine = true;
      reasonsHtml.push('평정심 점수 <b>' + rv.calm + '점</b> — 매일 하루 마무리에 ‘10초 3회 호흡 + if-then 문장’을 넣었습니다.');
      reasonsPlain.push('평정심 ' + rv.calm + '점이라 하루 마무리에 평정심 루틴 추가');
      changesPlain.push('하루 마무리에 평정심 루틴 추가');
    } else if (rv.calm != null && rv.calm >= 4) {
      reasonsHtml.push('평정심 <b>' + rv.calm + '점</b> — 지금 루틴을 그대로 유지합니다.');
    }
    if (goal === '공략' && rv.blocked) changesPlain.push('막힌 단원「' + rv.blocked + '」 공략 칸 반영');
    return { goal: goal, weights: next, reasonsHtml: reasonsHtml, reasonsPlain: reasonsPlain, changesPlain: changesPlain, label: label, calmRoutine: calmRoutine };
  }

  /* ══════════════════════════════════════════════════════
     ICS 캘린더 파일
     ══════════════════════════════════════════════════════ */
  function icsDateTime(iso, mins) {
    var d = parseISO(iso);
    mins = ((mins % 1440) + 1440) % 1440;
    return '' + d.getFullYear() + pad2(d.getMonth() + 1) + pad2(d.getDate()) + 'T' + pad2(Math.floor(mins / 60)) + pad2(mins % 60) + '00';
  }
  function icsStampUTC(d) {
    return '' + d.getUTCFullYear() + pad2(d.getUTCMonth() + 1) + pad2(d.getUTCDate()) + 'T' + pad2(d.getUTCHours()) + pad2(d.getUTCMinutes()) + pad2(d.getUTCSeconds()) + 'Z';
  }
  function icsEscape(s) {
    return String(s == null ? '' : s).replace(/\\/g, '\\\\').replace(/\r?\n/g, '\\n').replace(/;/g, '\\;').replace(/,/g, '\\,');
  }
  function foldIcsLine(line) {
    var enc = new TextEncoder();
    var out = [], cur = '', curLen = 0;
    for (var ch of String(line)) {
      var bl = enc.encode(ch).length;
      if (curLen + bl > 75 && cur.length) { out.push(cur); cur = ' ' + ch; curLen = 1 + bl; }
      else { cur += ch; curLen += bl; }
    }
    out.push(cur);
    return out.join('\r\n');
  }
  function buildICS(week) {
    var L = [
      'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Miraein Academy//Miraein 321 Learning Method//KO',
      'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
      'X-WR-CALNAME:' + icsEscape('미래인 321 학습법 ' + week.no + '주차'),
      'X-WR-CALDESC:' + icsEscape('미래인독학재수학원 · 자기주도학습관리 · 미래인 321 학습법 주간 계획표'),
      'X-WR-TIMEZONE:Asia/Seoul',
      'BEGIN:VTIMEZONE', 'TZID:Asia/Seoul', 'BEGIN:STANDARD', 'DTSTART:19700101T000000',
      'TZOFFSETFROM:+0900', 'TZOFFSETTO:+0900', 'TZNAME:KST', 'END:STANDARD', 'END:VTIMEZONE'
    ];
    var stamp = icsStampUTC(new Date());
    week.days.forEach(function (day, di) {
      day.blocks.forEach(function (b) {
        if (b.startMin == null || b.endMin == null) return;
        var summary = '[' + (b.phase || '일정') + '] ' + b.title;
        var desc = (b.sub ? stripTags(b.sub) + '\n' : '') + stripTags(b.detail) + '\n— 미래인 321 학습법 ' + week.no + '주차 · ' + DAYS[di].ko + '요일';
        var trigger = b.kind === 'preview' ? '-PT5M' : '-PT10M';
        L.push('BEGIN:VEVENT');
        L.push('UID:' + week.startDate + '-' + b.id + '@miraein-weekly');
        L.push('DTSTAMP:' + stamp);
        L.push('DTSTART;TZID=Asia/Seoul:' + icsDateTime(day.date, b.startMin));
        L.push('DTEND;TZID=Asia/Seoul:' + icsDateTime(day.date, b.endMin));
        L.push('SUMMARY:' + icsEscape(summary));
        L.push('DESCRIPTION:' + icsEscape(desc));
        L.push('LOCATION:' + icsEscape('미래인독학재수학원'));
        L.push('BEGIN:VALARM');
        L.push('ACTION:DISPLAY');
        L.push('DESCRIPTION:' + icsEscape(summary + ' 준비'));
        L.push('TRIGGER:' + trigger);
        L.push('END:VALARM');
        L.push('END:VEVENT');
      });
    });
    L.push('END:VCALENDAR');
    return L.map(foldIcsLine).join('\r\n') + '\r\n';
  }
  function downloadIcs() {
    if (!state.week) return;
    var ics = buildICS(state.week);
    var blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = '미래인_321학습법_' + state.week.no + '주차_' + state.week.startDate + '.ics';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
    showToast('📅 ' + state.week.no + '주차 .ics 캘린더 파일을 내려받았습니다 — 구글·아이폰·갤럭시 캘린더에 등록해 보세요.');
  }

  /* ══════════════════════════════════════════════════════
     탭 1 — 초기 진단
     ══════════════════════════════════════════════════════ */
  function fillGradeSelect(sel) {
    var html = '<option value="">선택 안 함</option>';
    for (var i = 1; i <= 9; i++) html += '<option value="' + i + '">' + i + '등급</option>';
    sel.innerHTML = html;
  }

  function matchCatalog(kind, subject, title) {
    var list = CATALOG[kind] || [];
    for (var i = 0; i < list.length; i++) if (list[i].subject === subject && list[i].title === title) return list[i];
    return null;
  }
  function refreshCatalogList(kind) {
    var isBook = kind === 'books';
    var subjSel = isBook ? $('book-subject') : $('lec-subject');
    var list = isBook ? $('bookList') : $('lecList');
    var items = (CATALOG[kind] || []).filter(function (x) { return x.subject === subjSel.value; });
    list.innerHTML = items.map(function (x) { return '<option value="' + esc(x.title) + '"></option>'; }).join('');
    updateMeta(kind);
  }
  function metaHtml(it) {
    return '<span class="mchip">' + esc(it.publisher) + '</span>' +
      '<span class="mchip">난도 ' + esc(it.level) + '</span>' +
      '<span class="mchip">' + esc(it.units + ' ' + it.unitName) + '</span>' +
      '<span class="mchip">추천 ' + esc(it.gradeBand) + '</span>' +
      '<span>샘플 메타정보(예시값)</span>';
  }
  function updateMeta(kind) {
    var isBook = kind === 'books';
    var subj = (isBook ? $('book-subject') : $('lec-subject')).value;
    var title = (isBook ? $('book-input') : $('lec-input')).value.trim();
    var el = isBook ? $('bookMeta') : $('lecMeta');
    if (!title) { el.innerHTML = ''; return; }
    var m = matchCatalog(kind, subj, title);
    if (m) el.innerHTML = metaHtml(m);
    else el.innerHTML = '<span>샘플 목록에 없는 ' + (isBook ? '교재' : '인강') + ' — 입력한 이름 그대로 추가됩니다.</span>';
  }
  function makeItem(kind, subject, title) {
    var m = matchCatalog(kind, subject, title);
    if (m) return { subject: subject, title: title, publisher: m.publisher, level: m.level, units: m.units, unitName: m.unitName, gradeBand: m.gradeBand, custom: false };
    return { subject: subject, title: title, custom: true };
  }
  function renderChips(kind) {
    var isBook = kind === 'books';
    var wrap = isBook ? $('bookChips') : $('lecChips');
    var empty = isBook ? $('bookEmpty') : $('lecEmpty');
    var arr = draft[kind];
    empty.hidden = arr.length > 0;
    wrap.innerHTML = arr.map(function (it, i) {
      var meta = it.custom ? '직접 입력' : [it.publisher, it.level && ('난도 ' + it.level), it.units && (it.units + it.unitName), it.gradeBand].filter(Boolean).join(' · ');
      return '<li class="chip-item"><span class="csub">' + esc(it.subject) + '</span><span>' + esc(it.title) + '</span>' +
        '<span class="cmeta">' + esc(meta) + '</span>' +
        '<button type="button" class="cdel" data-act="del" data-kind="' + kind + '" data-idx="' + i + '" aria-label="' + esc(it.title) + ' 삭제">×</button></li>';
    }).join('');
  }
  function addDraftItem(kind) {
    var isBook = kind === 'books';
    var subj = (isBook ? $('book-subject') : $('lec-subject')).value;
    var input = isBook ? $('book-input') : $('lec-input');
    var title = input.value.trim().replace(/\s+/g, ' ');
    if (!title) { showToast(isBook ? '교재명을 입력해 주세요.' : '인강 강좌명을 입력해 주세요.'); input.focus(); return; }
    var dup = draft[kind].some(function (x) { return x.subject === subj && x.title === title; });
    if (dup) { showToast('이미 추가한 항목입니다.'); return; }
    draft[kind].push(makeItem(kind, subj, title));
    input.value = '';
    updateMeta(kind);
    renderChips(kind);
    showToast((isBook ? '교재' : '인강') + '를 추가했습니다: ' + title);
  }

  function renderRx() {
    var checked = document.querySelector('input[name="stype"]:checked');
    var box = $('typeRx');
    if (!checked || !TYPE_RX[checked.value]) { box.hidden = true; box.innerHTML = ''; return; }
    var r = TYPE_RX[checked.value];
    box.hidden = false;
    box.innerHTML = '<span class="rx-label">맞춤 처방 1줄 · ' + esc(r.no) + '</span>' +
      '<p class="rx-line">' + esc(r.line) + '</p>' +
      '<div class="rx-meta"><span><b>진짜 원인</b> — ' + esc(r.cause) + '</span>' +
      '<span><b>버릴 것 1개</b> — ' + esc(r.drop) + '</span>' +
      '<span><b>오늘 밤 바꿀 것 1개</b> — ' + esc(r.tonight) + '</span></div>' +
      '<p class="rx-quote">' + esc(r.quote) + '</p>';
  }

  function setVal(id, v) { var el = $(id); if (el) el.value = v == null ? '' : v; }
  function setRadio(name, v) {
    var list = document.querySelectorAll('input[name="' + name + '"]');
    for (var i = 0; i < list.length; i++) list[i].checked = String(list[i].value) === String(v);
  }
  function getChecked(name) {
    var c = document.querySelector('input[name="' + name + '"]:checked');
    return c ? c.value : '';
  }

  function fillFormFromProfile(p) {
    if (!p) return;
    setVal('f-name', p.name); setVal('f-grade', p.grade); setVal('f-track', p.track); setVal('f-goal', p.goal);
    setVal('f-kor', p.grades.kor); setVal('f-math', p.grades.math); setVal('f-eng', p.grades.eng);
    setVal('f-tam1name', p.tam1name); setVal('f-tam1', p.grades.tam1);
    setVal('f-tam2name', p.tam2name); setVal('f-tam2', p.grades.tam2);
    setVal('f-wake', p.wake); setVal('f-sleep', p.sleep); setVal('f-arrive', p.arrive); setVal('f-leave', p.leave);
    setRadio('focus', p.focus || 40);
    setRadio('stype', p.type || '');
    draft.books = (p.books || []).map(function (x) { return Object.assign({}, x); });
    draft.lectures = (p.lectures || []).map(function (x) { return Object.assign({}, x); });
    renderChips('books'); renderChips('lectures'); renderRx();
  }

  function collectProfile() {
    function g(id) { var v = $(id).value; return v === '' ? null : Number(v); }
    return {
      name: $('f-name').value.trim(),
      grade: $('f-grade').value,
      track: $('f-track').value,
      goal: $('f-goal').value.trim(),
      grades: { kor: g('f-kor'), math: g('f-math'), eng: g('f-eng'), tam1: g('f-tam1'), tam2: g('f-tam2') },
      tam1name: $('f-tam1name').value.trim(),
      tam2name: $('f-tam2name').value.trim(),
      wake: $('f-wake').value || '07:00',
      sleep: $('f-sleep').value || '23:00',
      arrive: $('f-arrive').value || '08:10',
      leave: $('f-leave').value || '22:00',
      focus: Number(getChecked('focus') || 40),
      type: getChecked('stype'),
      books: draft.books.slice(),
      lectures: draft.lectures.slice()
    };
  }

  function fillExample() {
    setVal('f-name', '시범 학생');
    setVal('f-grade', '고등학교 3학년');
    setVal('f-track', '인문');
    setVal('f-goal', '수능 국어 2등급 · 수학 3등급');
    setVal('f-kor', '2'); setVal('f-math', '4'); setVal('f-eng', '3');
    setVal('f-tam1name', '생활과 윤리'); setVal('f-tam1', '3');
    setVal('f-tam2name', ''); setVal('f-tam2', '');
    setVal('f-wake', '07:00'); setVal('f-sleep', '23:30'); setVal('f-arrive', '08:10'); setVal('f-leave', '22:00');
    setRadio('focus', '40');
    setRadio('stype', 'lecture');
    draft.books = [makeItem('books', '수학', '쎈 수학 수1·수2'), makeItem('books', '국어', 'EBS 수능특강 국어영역 독서')];
    draft.lectures = [makeItem('lectures', '수학', '메가스터디 · 수학 수Ⅱ 개념 (예시)')];
    renderChips('books'); renderChips('lectures'); renderRx();
    $('diagError').hidden = true;
    showToast('예시 학생 데이터를 채웠습니다. 아래 “진단 저장”을 누르면 계획표가 만들어집니다.');
  }

  function onDiagSubmit(ev) {
    ev.preventDefault();
    var err = $('diagError');
    var nameEl = $('f-name');
    if (!nameEl.value.trim()) { err.textContent = '이름 또는 닉네임을 입력해 주세요.'; err.hidden = false; nameEl.classList.add('invalid'); nameEl.focus(); return; }
    nameEl.classList.remove('invalid');
    if (!getChecked('stype')) { err.textContent = '학습 성향 4유형 중 가장 가까운 것 하나를 골라 주세요.'; err.hidden = false; return; }
    err.hidden = true;
    var p = collectProfile();
    var first = !state.week;
    state.profile = p;
    if (first) {
      state.week = buildWeek(state, {
        no: 1, startDate: upcomingMonday(new Date()), weights: { '공략': 4, '숙달': 4, '유지': 2 },
        goal: '기본', blocked: '', calm: null, calmRoutine: false, notice: ''
      });
      state.lastAdjust = null;
      saveState();
      renderAll();
      activateTab(2);
      showToast('1주차 미래인 321 학습법 계획표가 만들어졌습니다 — 칸을 눌러 완료·1·2·3번을 표시해 보세요.');
    } else {
      saveState();
      renderAll();
      activateTab(2);
      showToast('진단을 저장했습니다. 계획표를 새로 만들려면 ‘이번 주 계획 다시 만들기’를 누르세요.');
    }
  }

  /* ══════════════════════════════════════════════════════
     탭 2 — 주간 계획표 렌더
     ══════════════════════════════════════════════════════ */
  function blockHTML(b) {
    var open = !!openBlocks[b.id];
    var phaseCls = 'pt-' + (b.phase || '버퍼');
    var isPhase = PHASES.indexOf(b.phase) >= 0;
    var stateCls = b.state ? ('st-' + b.state) : 'st-0';
    var stateTxt = isPhase ? (b.state ? STATE_TXT[b.state] : '미표시') : (b.kind === 'buffer' ? '여유' : '계획');
    var seg = '';
    if (isPhase) {
      seg = '<div class="state-seg" role="group" aria-label="1·2·3번 상태">' +
        [1, 2, 3].map(function (s) {
          return '<button type="button" data-act="state" data-id="' + b.id + '" data-state="' + s + '" class="' + (b.state === s ? 'on' : '') + '" aria-pressed="' + (b.state === s) + '">' + s + '번</button>';
        }).join('') +
        '<button type="button" data-act="state" data-id="' + b.id + '" data-state="0" class="' + (b.state == null ? 'on' : '') + '" aria-pressed="' + (b.state == null) + '">미표시</button></div>';
    }
    return '<li class="block' + (b.done ? ' done' : '') + (open ? ' open' : '') + '" data-block="' + b.id + '">' +
      '<button type="button" class="block-main" data-act="toggle" data-id="' + b.id + '" aria-expanded="' + open + '">' +
        '<span class="ptag ' + phaseCls + '">' + esc(b.phase || '버퍼') + '</span>' +
        '<span class="b-time">' + esc(b.time) + '</span>' +
        '<span class="b-text"><span class="b-title">' + esc(b.title) + '</span><span class="b-sub">' + esc(stripTags(b.sub || '')) + '</span></span>' +
        '<span class="b-right"><span class="b-state ' + stateCls + '">' + stateTxt + '</span>' +
        '<svg class="b-caret" viewBox="0 0 20 20" aria-hidden="true"><path d="M5 8l5 5 5-5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></span>' +
      '</button>' +
      '<div class="block-panel"' + (open ? '' : ' hidden') + '>' +
        '<p class="b-detail">' + b.detail + '</p>' +
        '<div class="b-actions">' +
          '<button type="button" class="chk" data-act="done" data-id="' + b.id + '" aria-pressed="' + b.done + '"><span class="ck">✓</span>' + (b.done ? '완료됨' : '완료 체크') + '</button>' + seg +
        '</div>' +
        '<p class="b-tip">' + (b.range ? esc(b.range) + ' · ' : '') + '1번 = 책 덮고 바로 나옴 · 2번 = 겨우 아는 것 · 3번 = 모르는 것</p>' +
      '</div>' +
    '</li>';
  }

  function dayCardHTML(day, week) {
    var st = dayStat(day);
    var todayIso = isoDate(new Date());
    var isToday = day.date === todayIso;
    return '<article class="day-card' + (isToday ? ' today' : '') + (day.key === 'sun' ? ' sunday' : '') + '" data-day="' + day.key + '">' +
      '<header class="day-head"><h3><span class="dow' + (day.key === 'sun' ? ' sun' : '') + '">' + day.ko + '</span>' +
      '<span class="day-date">' + mdLabel(day.date) + ' ' + (day.ko === '일' ? '일' : day.ko) + '요일</span>' + (isToday ? '<span class="today-tag">오늘</span>' : '') + '</h3>' +
      '<span class="day-stat' + (st.total && st.done === st.total ? ' full' : '') + '">' + st.done + '/' + st.total + ' 완료</span></header>' +
      '<ul class="blocks">' + day.blocks.map(blockHTML).join('') + '</ul></article>';
  }

  function renderTab2() {
    var has = !!(state.week && state.profile);
    $('planEmpty').hidden = has;
    $('planBody').hidden = !has;
    if (!has) return;
    var week = state.week, s = computeStats(week), p = state.profile, w = week.weights;
    $('planTitle').textContent = week.no + '주차 미래인 321 학습법 계획표';
    $('planSub').textContent = p.name + ' · ' + rangeLabel(week.startDate) + ' — 월~토: 예습 5분(공략) → 본수업·인강(공략) → 분량 과제(숙달) → 하루 마무리 10분(숙달), 일요일: 주간 2번·3번 총복습(숙달) + 빈 버퍼 1칸.';
    var notice = $('planNotice');
    if (week.notice) { notice.hidden = false; notice.innerHTML = week.notice; } else { notice.hidden = true; notice.innerHTML = ''; }
    $('balanceWeek').textContent = week.no + '주차 · ' + rangeLabel(week.startDate) + ' · ' + p.name + (p.grade ? ' (' + p.grade + (p.track ? ' · ' + p.track : '') + ')' : '');
    $('weightsChips').innerHTML = '<span class="w-chip">균형 목표</span>' +
      '<span class="w-chip c-gong">공략 <b>' + w['공략'] + '</b></span>' +
      '<span class="w-chip c-suk">숙달 <b>' + w['숙달'] + '</b></span>' +
      '<span class="w-chip c-yu">유지 <b>' + w['유지'] + '</b></span>';
    PHASES.forEach(function (ph) {
      var bp = s.byPhase[ph], pc = pct(bp.d, bp.t);
      var cls = PHASE_CLS[ph], key = cls.slice(2); /* gong / suk / yu */
      $('fill-' + key).style.width = pc + '%';
      $('val-' + key).innerHTML = '<b>' + pc + '%</b> · ' + bp.d + '/' + bp.t;
    });
    $('planStats').innerHTML =
      '<span class="b-stat">완료 <b>' + s.done + '/' + s.total + '칸</b></span>' +
      '<span class="b-stat s1">1번 <b>' + s.states[1] + '</b></span>' +
      '<span class="b-stat s2">2번 <b>' + s.states[2] + '</b></span>' +
      '<span class="b-stat s3">3번 <b>' + s.states[3] + '</b></span>' +
      '<span class="b-stat">미표시 <b>' + s.none + '</b></span>' +
      '<span class="b-stat">하루 마무리 10분 <b>' + s.wrapDone + '/' + s.wrapTotal + '</b></span>' +
      '<span class="b-stat">일요일 총복습 <b>' + (s.weeklyDone ? '완료' : '전') + '</b></span>';
    $('weekList').innerHTML = week.days.map(function (d) { return dayCardHTML(d, week); }).join('');
  }

  /* ══════════════════════════════════════════════════════
     탭 3 — 일요일 평가 · 다음 주 생성
     ══════════════════════════════════════════════════════ */
  function weightsDiffText(before, after) {
    return '공략 ' + before['공략'] + '→' + after['공략'] + ' · 숙달 ' + before['숙달'] + '→' + after['숙달'] + ' · 유지 ' + before['유지'] + '→' + after['유지'];
  }

  function renderAdjustCard() {
    var card = $('adjustCard');
    var a = state.lastAdjust;
    if (!a || !state.week || a.forWeekNo !== state.week.no) { card.hidden = true; card.innerHTML = ''; return; }
    card.hidden = false;
    var boxes = ['공략', '숙달', '유지'].map(function (k) {
      var up = a.after[k] > a.before[k], down = a.after[k] < a.before[k];
      return '<div class="a-box' + (up ? ' up' : '') + '"><small>' + k + (up ? ' ↑' : down ? ' ↓' : ' 그대로') + '</small><b>' + a.before[k] + '<span class="arrow">→</span>' + a.after[k] + '</b></div>';
    }).join('');
    card.innerHTML = '<h3>' + a.nextWeekNo + '주차 계획표가 준비되었습니다 <span class="a-tag">' + esc(a.label) + '</span></h3>' +
      '<p class="a-sub">' + esc(rangeLabel(a.nextStart)) + ' · 이번 주 1번 ' + a.states[1] + ' · 2번 ' + a.states[2] + ' · 3번 ' + a.states[3] + ' 기준</p>' +
      '<div class="a-grid">' + boxes + '</div>' +
      '<ul class="a-reasons">' + a.reasonsHtml.map(function (r) { return '<li>' + r + '</li>'; }).join('') + '</ul>' +
      '<div class="btn-row"><button type="button" class="btn btn-gold btn-sm" data-adj="view">' + a.nextWeekNo + '주차 계획표 보기 →</button>' +
      '<button type="button" class="btn btn-ghost-gold btn-sm" data-adj="regen">평가를 고쳐 다시 생성</button></div>';
  }

  function renderEvalLog() {
    var card = $('evalLogCard'), log = $('evalLog');
    if (!state.evals.length) { card.hidden = true; log.innerHTML = ''; return; }
    card.hidden = false;
    log.innerHTML = state.evals.slice().reverse().map(function (e) {
      return '<div class="eval-item"><div class="e-head">' + e.weekNo + '주차 (' + shortRange(e.startDate) + ') · 판정: ' + esc(e.label) + '</div>' +
        '완료 ' + e.done + '/' + e.total + ' (' + e.pct + '%) · 1번 ' + e.states[1] + ' · 2번 ' + e.states[2] + ' · 3번 ' + e.states[3] + ' · 평정심 ' + (e.calm != null ? e.calm + '/5' : '-') +
        (e.blocked ? '<br>막힌 단원: ' + esc(e.blocked) : '') + (e.cond ? ' · 컨디션: ' + esc(e.cond) : '') +
        '<br>다음 주 균형: ' + esc(weightsDiffText(e.before, e.after)) + '</div>';
    }).join('');
  }

  function renderTab3() {
    var has = !!(state.week && state.profile);
    $('reviewEmpty').hidden = has;
    $('reviewBody').hidden = !has;
    if (!has) return;
    var week = state.week, s = computeStats(week), p = state.profile;
    $('reviewWeekLabel').textContent = week.no + '주차 · ' + shortRange(week.startDate);
    $('kpiGrid').innerHTML =
      '<div class="kpi"><small>전체 완료율</small><strong>' + pct(s.done, s.total) + '%</strong><span>' + s.done + '/' + s.total + '칸 완료</span></div>' +
      '<div class="kpi"><small>1번 · 2×2 자동화</small><strong>' + s.states[1] + '</strong><span>책 덮고 바로 나옴</span></div>' +
      '<div class="kpi"><small>2번 · 겨우 아는 것</small><strong>' + s.states[2] + '</strong><span>위험 구간 — 숙달 대상</span></div>' +
      '<div class="kpi"><small>3번 · 모르는 것</small><strong>' + s.states[3] + '</strong><span>공략 대상 — 빈칸</span></div>';
    $('miniBars').innerHTML = PHASES.map(function (ph) {
      var bp = s.byPhase[ph], pc = pct(bp.d, bp.t);
      return '<div class="mbar-row"><span class="mname">' + ph + '</span><span class="mbar-track"><i class="' + PHASE_CLS[ph] + '" style="width:' + pc + '%"></i></span><b>' + bp.d + '/' + bp.t + ' · ' + pc + '%</b></div>';
    }).join('') +
      '<p class="hint" style="margin:4px 0 0">하루 마무리 10분 <b>' + s.wrapDone + '/' + s.wrapTotal + '일</b> · 일요일 총복습 <b>' + (s.weeklyDone ? '완료' : '미완료') + '</b> · 빈 버퍼 <b>' + (s.bufferDone ? '사용' : '여유') + '</b> · 미표시 <b>' + s.none + '</b></p>';

    /* 평가 입력값 복원 */
    var rv = week.review || (week.review = { blocked: '', calm: null, cond: '' });
    if ($('rBlocked').value !== rv.blocked) $('rBlocked').value = rv.blocked || '';
    if ($('rCond').value !== rv.cond) $('rCond').value = rv.cond || '';
    var calmBtns = document.querySelectorAll('#calmScale .calm-btn');
    for (var i = 0; i < calmBtns.length; i++) {
      var on = String(calmBtns[i].getAttribute('data-calm')) === String(rv.calm);
      calmBtns[i].classList.toggle('on', on);
      calmBtns[i].setAttribute('aria-checked', on ? 'true' : 'false');
    }
    renderAdjustCard();
    renderEvalLog();
    renderSummary();
  }

  function setCalm(v) {
    if (!state.week) return;
    state.week.review.calm = v;
    saveState();
    var calmBtns = document.querySelectorAll('#calmScale .calm-btn');
    for (var i = 0; i < calmBtns.length; i++) {
      var on = String(calmBtns[i].getAttribute('data-calm')) === String(v);
      calmBtns[i].classList.toggle('on', on);
      calmBtns[i].setAttribute('aria-checked', on ? 'true' : 'false');
    }
    renderSummary();
  }

  function onReviewSubmit(ev) {
    ev.preventDefault();
    if (!state.week) return;
    var rv = state.week.review;
    rv.blocked = $('rBlocked').value.trim();
    rv.cond = $('rCond').value.trim();
    if (rv.calm == null) { showToast('평정심 점수(1~5)를 먼저 골라 주세요.'); return; }
    var s = computeStats(state.week);
    var dec = decideAdjust(state.week.weights, s, rv);
    var nextNo = state.week.no + 1;
    var nextStart = addDays(state.week.startDate, 7);
    var notice = '지난주(' + state.week.no + '주차) 평가에서 <b>' + esc(dec.label) + '</b>(으)로 조정된 ' + nextNo + '주차 계획표입니다. 균형 목표 — ' + weightsDiffText(state.week.weights, dec.weights) + '.';
    var nextWeek = buildWeek(state, {
      no: nextNo, startDate: nextStart, weights: dec.weights, goal: dec.goal,
      blocked: rv.blocked, calm: rv.calm, calmRoutine: dec.calmRoutine, notice: notice
    });
    state.preview = nextWeek;
    state.lastAdjust = {
      forWeekNo: state.week.no, nextWeekNo: nextNo, nextStart: nextStart,
      before: Object.assign({}, state.week.weights), after: Object.assign({}, dec.weights),
      label: dec.label, reasonsHtml: dec.reasonsHtml, reasonsPlain: dec.reasonsPlain, changesPlain: dec.changesPlain,
      states: { 1: s.states[1], 2: s.states[2], 3: s.states[3] }
    };
    var rec = {
      weekNo: state.week.no, startDate: state.week.startDate, done: s.done, total: s.total, pct: pct(s.done, s.total),
      states: { 1: s.states[1], 2: s.states[2], 3: s.states[3] }, none: s.none,
      wrapDone: s.wrapDone, wrapTotal: s.wrapTotal, weeklyDone: s.weeklyDone,
      blocked: rv.blocked, calm: rv.calm, cond: rv.cond,
      label: dec.label, before: Object.assign({}, state.week.weights), after: Object.assign({}, dec.weights)
    };
    var replaced = false;
    for (var i = 0; i < state.evals.length; i++) if (state.evals[i].weekNo === rec.weekNo) { state.evals[i] = rec; replaced = true; break; }
    if (!replaced) state.evals.push(rec);
    saveState();
    renderTab3();
    showToast(nextNo + '주차 계획표가 만들어졌습니다 — “' + nextNo + '주차 계획표 보기”를 눌러 확인하세요.');
  }

  function viewPreview() {
    if (!state.preview) return;
    state.week = state.preview;
    state.preview = null;
    state.lastAdjust = null;
    saveState();
    renderAll();
    activateTab(2);
    showToast(state.week.no + '주차 계획표입니다. 이번 주도 화이팅!');
  }

  /* ══════════════════════════════════════════════════════
     원장님 상담용 요약 (텍스트 · 인쇄 HTML)
     ══════════════════════════════════════════════════════ */
  function gradeStr(p) {
    var out = [];
    if (p.grades.kor != null) out.push('국어 ' + p.grades.kor);
    if (p.grades.math != null) out.push('수학 ' + p.grades.math);
    if (p.grades.eng != null) out.push('영어 ' + p.grades.eng);
    if (p.grades.tam1 != null) out.push((p.tam1name || '탐구 1') + ' ' + p.grades.tam1);
    if (p.grades.tam2 != null) out.push((p.tam2name || '탐구 2') + ' ' + p.grades.tam2);
    return out.length ? out.join(' / ') : '(미입력)';
  }
  function itemsStr(arr) {
    return arr.map(function (b) {
      var meta = b.custom ? '직접 입력' : [b.publisher, b.level && ('난도 ' + b.level), b.units && (b.units + b.unitName), b.gradeBand].filter(Boolean).join(', ');
      return b.subject + ' ' + b.title + (meta ? ' (' + meta + ')' : '');
    }).join(' / ');
  }

  function summaryModel() {
    var p = state.profile, week = state.week;
    if (!p || !week) return null;
    var s = computeStats(week), rv = week.review || {};
    var adj = (state.lastAdjust && state.lastAdjust.forWeekNo === week.no) ? state.lastAdjust : null;
    return { p: p, week: week, s: s, rv: rv, adj: adj };
  }

  function summaryText() {
    var m = summaryModel();
    if (!m) return '진단과 계획표를 먼저 만들어 주세요.';
    var p = m.p, week = m.week, s = m.s, rv = m.rv, adj = m.adj, L = [];
    L.push('[미래인 321 학습법 상담 요약]');
    L.push('학생: ' + p.name + (p.grade ? ' (' + p.grade + (p.track ? ' · ' + p.track : '') + ')' : '') + (p.goal ? ' · 목표: ' + p.goal : ''));
    L.push('등급: ' + gradeStr(p));
    L.push('생활: 기상 ' + p.wake + ' · 취침 ' + p.sleep + ' · 등원 ' + p.arrive + ' · 하원 ' + p.leave + ' · 집중 ' + p.focus + '분');
    L.push('성향: ' + (TYPE_RX[p.type] ? TYPE_RX[p.type].shortName + ' → ' + TYPE_RX[p.type].line : '미선택'));
    L.push('교재: ' + (p.books.length ? itemsStr(p.books) : '(미입력)'));
    L.push('인강: ' + (p.lectures.length ? itemsStr(p.lectures) : '(미입력)'));
    L.push('');
    L.push('■ ' + week.no + '주차 (' + rangeLabel(week.startDate) + ') 주간 평가');
    L.push('· 완료 ' + s.done + '/' + s.total + '칸 (' + pct(s.done, s.total) + '%) — 공략 ' + s.byPhase['공략'].d + '/' + s.byPhase['공략'].t +
      ' · 숙달 ' + s.byPhase['숙달'].d + '/' + s.byPhase['숙달'].t + ' · 유지 ' + s.byPhase['유지'].d + '/' + s.byPhase['유지'].t);
    L.push('· 1번 ' + s.states[1] + ' · 2번 ' + s.states[2] + ' · 3번 ' + s.states[3] + ' (미표시 ' + s.none + ')');
    L.push('· 하루 마무리 10분 ' + s.wrapDone + '/' + s.wrapTotal + '일 · 일요일 총복습: ' + (s.weeklyDone ? '완료' : '미완료'));
    L.push('· 가장 막힌 단원(3번): ' + (rv.blocked || '(미입력)'));
    L.push('· 평정심: ' + (rv.calm != null ? rv.calm + '/5' : '(미입력)') + (rv.cond ? ' · 컨디션: ' + rv.cond : ''));
    if (adj) {
      L.push('');
      L.push('■ 다음 주(' + adj.nextWeekNo + '주차) 조정 결과 — ' + adj.label);
      L.push('· 균형: ' + weightsDiffText(adj.before, adj.after));
      L.push('· 판정: ' + adj.reasonsPlain.join(' / '));
      if (adj.changesPlain.length) L.push('· 반영: ' + adj.changesPlain.join(' / '));
    }
    L.push('');
    L.push('미래인독학재수학원 · 자기주도학습관리 · 미래인 321 학습법 · 상담 010-2506-9391');
    return L.join('\n');
  }

  function summaryHTML() {
    var m = summaryModel();
    if (!m) return '';
    var p = m.p, week = m.week, s = m.s, rv = m.rv, adj = m.adj;
    var rx = TYPE_RX[p.type];
    var h = '<h1>미래인 321 학습법 상담 요약</h1><p class="ps-sub">미래인독학재수학원 · 자기주도학습관리 · 상담 010-2506-9391</p>';
    h += '<table><tr><th>학생</th><td>' + esc(p.name) + (p.grade ? ' · ' + esc(p.grade) : '') + (p.track ? ' · ' + esc(p.track) : '') + (p.goal ? '<br>목표: ' + esc(p.goal) : '') + '</td></tr>';
    h += '<tr><th>최근 등급</th><td>' + esc(gradeStr(p)) + '</td></tr>';
    h += '<tr><th>생활 리듬</th><td>기상 ' + esc(p.wake) + ' · 취침 ' + esc(p.sleep) + ' · 등원 ' + esc(p.arrive) + ' · 하원 ' + esc(p.leave) + ' · 집중 ' + esc(p.focus) + '분</td></tr>';
    h += '<tr><th>학습 성향</th><td>' + (rx ? esc(rx.no) + '<br><b>처방:</b> ' + esc(rx.line) : '미선택') + '</td></tr>';
    h += '<tr><th>교재</th><td>' + (p.books.length ? esc(itemsStr(p.books)) : '(미입력)') + '</td></tr>';
    h += '<tr><th>인강</th><td>' + (p.lectures.length ? esc(itemsStr(p.lectures)) : '(미입력)') + '</td></tr></table>';
    h += '<h2>' + week.no + '주차 (' + esc(rangeLabel(week.startDate)) + ') 주간 평가</h2><ul>';
    h += '<li>완료 ' + s.done + '/' + s.total + '칸 (' + pct(s.done, s.total) + '%) — 공략 ' + s.byPhase['공략'].d + '/' + s.byPhase['공략'].t + ' · 숙달 ' + s.byPhase['숙달'].d + '/' + s.byPhase['숙달'].t + ' · 유지 ' + s.byPhase['유지'].d + '/' + s.byPhase['유지'].t + '</li>';
    h += '<li>1번 ' + s.states[1] + ' · 2번 ' + s.states[2] + ' · 3번 ' + s.states[3] + ' (미표시 ' + s.none + ')</li>';
    h += '<li>하루 마무리 10분 ' + s.wrapDone + '/' + s.wrapTotal + '일 · 일요일 총복습 ' + (s.weeklyDone ? '완료' : '미완료') + '</li>';
    h += '<li>가장 막힌 단원(3번): ' + esc(rv.blocked || '(미입력)') + '</li>';
    h += '<li>평정심 ' + (rv.calm != null ? rv.calm + '/5' : '(미입력)') + (rv.cond ? ' · 컨디션: ' + esc(rv.cond) : '') + '</li></ul>';
    if (adj) {
      h += '<h2>다음 주(' + adj.nextWeekNo + '주차) 조정 결과 — ' + esc(adj.label) + '</h2><ul>';
      h += '<li>균형: ' + esc(weightsDiffText(adj.before, adj.after)) + '</li>';
      adj.reasonsHtml.forEach(function (r) { h += '<li>' + r + '</li>'; });
      if (adj.changesPlain.length) h += '<li>반영: ' + esc(adj.changesPlain.join(' / ')) + '</li>';
      h += '</ul>';
    }
    h += '<p class="ps-foot">미래인독학재수학원 · 자기주도학습관리 · 상담 010-2506-9391 · 미래인 321 학습법(3번→2번→1번 · 공략·숙달·유지)</p>';
    return h;
  }

  function renderSummary() {
    $('summaryPreview').textContent = summaryText();
  }
  function copySummary() {
    var text = summaryText();
    function fallback() {
      var ta = document.createElement('textarea');
      ta.value = text; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      var ok = false;
      try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
      ta.remove();
      showToast(ok ? '원장님 상담용 요약을 복사했습니다.' : '복사에 실패했습니다 — 미리보기 글을 직접 선택해 복사해 주세요.');
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { showToast('원장님 상담용 요약을 복사했습니다.'); }, fallback);
    } else fallback();
  }
  function printSummary() {
    $('printSheet').innerHTML = summaryHTML();
    window.print();
  }

  /* ══════════════════════════════════════════════════════
     탭 전환 · 이벤트
     ══════════════════════════════════════════════════════ */
  function activateTab(n) {
    [1, 2, 3].forEach(function (i) {
      var btn = $('tabBtn' + i), panel = $('panel' + i);
      var on = i === Number(n);
      btn.setAttribute('aria-selected', on ? 'true' : 'false');
      btn.tabIndex = on ? 0 : -1;
      panel.hidden = !on;
    });
    try { window.scrollTo({ top: 0, behavior: 'auto' }); } catch (e) { window.scrollTo(0, 0); }
  }

  function regenCurrentWeek() {
    if (!state.week || !state.profile) return;
    var ok = window.confirm('이번 주 계획표를 새로 만들면 지금까지 체크한 완료·1·2·3번 표시가 초기화됩니다. 계속할까요?');
    if (!ok) return;
    var w = state.week;
    state.week = buildWeek(state, {
      no: w.no, startDate: w.startDate, weights: w.weights, goal: w.goal,
      blocked: (w.review && w.review.blocked) || '', calm: (w.review && w.review.calm) || null,
      calmRoutine: false, notice: w.notice || ''
    });
    openBlocks = {};
    saveState();
    renderAll();
    showToast(w.no + '주차 계획표를 다시 만들었습니다.');
  }

  function resetAll() {
    var ok = window.confirm('이 기기에 저장된 시범 데이터(진단·계획표·평가 기록)를 모두 지웁니다. 계속할까요?');
    if (!ok) return;
    try { localStorage.removeItem(STORAGE_KEY); } catch (e) { /* ignore */ }
    state = defaultState();
    draft = { books: [], lectures: [] };
    openBlocks = {};
    var form = $('diagForm');
    form.reset();
    setRadio('focus', '40');
    renderChips('books'); renderChips('lectures'); renderRx();
    $('diagError').hidden = true;
    renderAll();
    activateTab(1);
    showToast('저장된 시범 데이터를 초기화했습니다.');
  }

  function bindEvents() {
    /* 탭 */
    var tabs = document.querySelectorAll('.tab-btn');
    for (var i = 0; i < tabs.length; i++) {
      (function (btn) {
        btn.addEventListener('click', function () { activateTab(btn.getAttribute('data-tab')); });
        btn.addEventListener('keydown', function (e) {
          var cur = Number(btn.getAttribute('data-tab'));
          var next = null;
          if (e.key === 'ArrowRight') next = cur === 3 ? 1 : cur + 1;
          if (e.key === 'ArrowLeft') next = cur === 1 ? 3 : cur - 1;
          if (next) { e.preventDefault(); activateTab(next); $('tabBtn' + next).focus(); }
        });
      })(tabs[i]);
    }

    /* 탭 1 */
    $('diagForm').addEventListener('submit', onDiagSubmit);
    $('btnExample').addEventListener('click', fillExample);
    document.querySelectorAll('input[name="stype"]').forEach(function (r) { r.addEventListener('change', renderRx); });

    ['book', 'lec'].forEach(function (prefix) {
      var kind = prefix === 'book' ? 'books' : 'lectures';
      $(prefix + '-subject').addEventListener('change', function () { refreshCatalogList(kind); });
      $(prefix + '-input').addEventListener('input', function () { updateMeta(kind); });
      $(prefix + '-add').addEventListener('click', function () { addDraftItem(kind); });
      $(prefix + '-input').addEventListener('keydown', function (e) {
        if (e.key === 'Enter') { e.preventDefault(); addDraftItem(kind); }
      });
      $(prefix + 'Chips').addEventListener('click', function (e) {
        var btn = e.target.closest('button.cdel');
        if (!btn) return;
        var idx = Number(btn.getAttribute('data-idx'));
        draft[kind].splice(idx, 1);
        renderChips(kind);
      });
    });

    /* 탭 2 */
    $('btnGoDiag').addEventListener('click', function () { activateTab(1); });
    $('btnGoDiag3').addEventListener('click', function () { activateTab(1); });
    $('btnIcs').addEventListener('click', downloadIcs);
    $('btnRegen').addEventListener('click', regenCurrentWeek);

    $('weekList').addEventListener('click', function (e) {
      var el = e.target.closest('[data-act]');
      if (!el) return;
      var act = el.getAttribute('data-act'), id = el.getAttribute('data-id');
      var b = findBlock(id);
      if (!b) return;
      if (act === 'toggle') {
        if (openBlocks[id]) delete openBlocks[id]; else openBlocks[id] = true;
        renderTab2();
      } else if (act === 'done') {
        b.done = !b.done;
        saveState();
        renderTab2();
      } else if (act === 'state') {
        var st = Number(el.getAttribute('data-state'));
        b.state = st === 0 ? null : st;
        if (b.state && !b.done) b.done = true;
        saveState();
        renderTab2();
      }
    });

    /* 탭 3 */
    $('reviewForm').addEventListener('submit', onReviewSubmit);
    $('calmScale').addEventListener('click', function (e) {
      var btn = e.target.closest('.calm-btn');
      if (btn) setCalm(Number(btn.getAttribute('data-calm')));
    });
    $('rBlocked').addEventListener('input', function () {
      if (state.week) { state.week.review.blocked = $('rBlocked').value; saveState(); renderSummary(); }
    });
    $('rCond').addEventListener('input', function () {
      if (state.week) { state.week.review.cond = $('rCond').value; saveState(); renderSummary(); }
    });
    $('adjustCard').addEventListener('click', function (e) {
      var btn = e.target.closest('[data-adj]');
      if (!btn) return;
      if (btn.getAttribute('data-adj') === 'view') viewPreview();
      else { $('reviewForm').requestSubmit ? $('reviewForm').requestSubmit() : $('btnNextWeek').click(); }
    });
    $('btnCopy').addEventListener('click', copySummary);
    $('btnPrint').addEventListener('click', printSummary);
    $('btnReset').addEventListener('click', resetAll);
  }

  function renderAll() {
    renderTab2();
    renderTab3();
  }

  function init() {
    ['f-kor', 'f-math', 'f-eng', 'f-tam1', 'f-tam2'].forEach(function (id) { fillGradeSelect($(id)); });
    $('catalogNotice').textContent = CATALOG.notice || '';
    refreshCatalogList('books');
    refreshCatalogList('lectures');
    bindEvents();
    if (state.profile) fillFormFromProfile(state.profile);
    renderTab2();
    renderTab3();
    /* 첫 화면: 계획표가 이미 있으면 안내만, 없으면 탭 1 유지 */
    activateTab(1);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
