/* ══════════════════════════════════════════════════════════════
   미래인 321 학습법 주간 계획표 — planner.js (v2)
   · 서버 없음: 모든 데이터는 이 브라우저의 localStorage에만 저장
   · 기준: 미래인 이성희 원장 321 모델(1번·완전 숙달·2번·3번 / 공략·숙달·유지)
   · v6.0: 30초 빠른 시작 · 과목 기본계수 가중치(수학1.4/국어1.2/영어1.0/탐구0.7 × 1+0.35×clamp(gap,0,3)) · taskVolume 40분 기준치 일치 · volScale 단일(이중 감산 제거) ·
         buildDaily 5과목 1회 보장 · 보강 칸 대칭·T>=80 · 상위권 5분 체크 · 단계적 조정/2과목 우선 · 2028 국어 영역(독서·작문/문학/화법과 언어) ·
         일요일 이월 상한(50%·2건)+초과분 비우기 · 식사 시간 수정·after22 24:00 상한 · 저장 실패 경고·JSON 백업 · 용어 순화(처음 뚫기/내 것 만들기/감각 유지) ·
         Plan B(핵심 50%) · 학생 폰 인계 링크/코드 · A4 일루미 3축 처방표 1장
   · v5.0: 단순 유지 — 상단 한 줄 요약(🎯 D-day+목표 · 오늘 달성률 · 🔥 연속 기록) · 3·2·1 체계적 복습 모아 보기(3번 다음 날·2번 3일 뒤·1번 일요일) · 일요일 복습 성적표 카드
   · v4.2: 표준 단원에 한국사1·한국사2 추가(6교과·20코스·81단원·436칩) · v4.1: 성적 기준점 1회
   · v4: 계획표 제목(선택) · 접이식 `+ 단원 고르기 (선택)`(2022 개정 표준 단원 칩 · 기본 닫힘) · `+ 테마 직접 적기 (인강용)`
   · v3.1: 창 최상단 메인 탭 2개(🎥 설명 영상 · 📖 사용설명서) · 사용설명서 100% 인라인(오프라인) · 버튼 문구 ‘🎥 영상 · 설명서’ · 여유 칸 배지 ‘여유 칸’
   · v3: 교차검증 반영(멀티과목형 보강 T>=85·상위권 유지 점검·일요일 여유·원래 시간 복원·JSON 백업/복원·
         오늘만 보기·요일 이동·원탭 완료·영상 미니 플레이어·2028 국어 영역·무료 안내 정비)
   · v2: 배치 방식 2종(요일별 과목 집중형 / 매일 시간대별 멀티과목형),
         미래인 표준 일과(08:30~22:00 · 점심 12~13 · 저녁 18~19 비움),
         고정 일정(🔒) 잠금 + 빈 시간 자동 배치, 세부 영역·약점/틀린 번호 추적,
         셀프체크 4항목(1~4) · 위기–극복–위대함 · 과목별 성취(1~4),
         A4 상담용 「미래인 주간 학습과정 점검표」 인쇄
   ══════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  var STORAGE_KEY = 'miraein-weekly-planner-v1';
  var CATALOG = window.MIRAEIN_CATALOG || { books: [], lectures: [], notice: '' };
  /* v4 — 2022 개정 표준 단원 목차 경량 번들(catalog-units-v4.js · 오프라인 포함) */
  var UNITS_CATALOG = window.MIRAEIN_UNITS || { subjects: [], cnNote: '' };
  var DAYS = [
    { key: 'mon', ko: '월' }, { key: 'tue', ko: '화' }, { key: 'wed', ko: '수' },
    { key: 'thu', ko: '목' }, { key: 'fri', ko: '금' }, { key: 'sat', ko: '토' }, { key: 'sun', ko: '일' }
  ];
  var DAY_KO = { mon: '월', tue: '화', wed: '수', thu: '목', fri: '금', sat: '토', sun: '일' };
  var DAY_KEYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];
  /* v2.4 — 이월: 다음 날 키(토요일 다음은 일요일 ‘최종 해야 할 일’, 일요일은 더 미룰 수 없음) */
  function nextDayKey(k) {
    var i = DAY_KEYS.indexOf(k);
    if (i < 0) return 'sun';
    return DAY_KEYS[Math.min(i + 1, DAY_KEYS.length - 1)];
  }
  var PHASES = ['공략', '숙달', '유지'];
  /* v6 — 학생 눈높이 용어: 공략(3번)→처음 뚫기(모르는 것) · 숙달(2번)→내 것 만들기(헷갈리는 것) · 유지(1번)→감각 유지(이미 아는 것) */
  var PHASE_STUDENT = { '공략': '처음 뚫기', '숙달': '내 것 만들기', '유지': '감각 유지' };
  function phaseKo(ph) { return PHASE_STUDENT[ph] || ph || ''; }
  var PHASE_CLS = { '공략': 'p-gong', '숙달': 'p-suk', '유지': 'p-yu', '고정': 'p-fix' };
  var STATE_TXT = { 1: '1번', 2: '2번', 3: '3번' };

  /* 미래인 표준 일과 — 오전 08:30~12:00 · 점심 12:00~13:00 · 오후 13:00~18:00 · 저녁 18:00~19:00 · 야간 19:00~22:00 */
  var STD_START = '08:30', STD_END = '22:00';
  var BAND_DEFS = [
    { key: 'morning', ko: '오전', s: 8 * 60 + 30, e: 12 * 60 },
    { key: 'afternoon', ko: '오후', s: 13 * 60, e: 18 * 60 },
    { key: 'night', ko: '야간', s: 19 * 60, e: 22 * 60 }
  ];
  var BREAKS = [{ s: 12 * 60, e: 13 * 60 }, { s: 18 * 60, e: 19 * 60 }]; /* 점심·저녁 휴식 기본값 — 프로필에서 수정 가능 */
  /* v6 — 식사(점심·저녁) 시간 수정 가능 · 기본값 12:00~13:00 / 18:00~19:00 · 시작>=종료면 그 휴식은 사용 안 함 */
  function defaultBreaks() { return { lunchS: '12:00', lunchE: '13:00', dinnerS: '18:00', dinnerE: '19:00' }; }
  function normalizeBreaks(b) {
    var d = defaultBreaks();
    if (!b || typeof b !== 'object') return d;
    function ok(t) { return /^([01]\d|2[0-3]):[0-5]\d$/.test(String(t || '')); }
    return {
      lunchS: ok(b.lunchS) ? b.lunchS : d.lunchS, lunchE: ok(b.lunchE) ? b.lunchE : d.lunchE,
      dinnerS: ok(b.dinnerS) ? b.dinnerS : d.dinnerS, dinnerE: ok(b.dinnerE) ? b.dinnerE : d.dinnerE
    };
  }
  function breaksForProfile(p) {
    var b = normalizeBreaks(p && p.breaks), out = [];
    function add(s, e) { var a = toMin(s), c = toMin(e); if (c > a) out.push({ s: a, e: c }); }
    add(b.lunchS, b.lunchE); add(b.dinnerS, b.dinnerE);
    return out;
  }
  /* v6 — 과목 기본 비중 계수(수학 1.4 / 국어 1.2 / 영어 1.0 / 탐구 각 0.7) */
  var SUBJ_BASE_COEF = { '국어': 1.2, '수학': 1.4, '영어': 1.0, '탐구': 0.7 };
  var URGENT_BOOST = 1.6;   /* 급한 과목(30초 빠른 시작에서 고른 과목) 가중치 가산 */
  var HS_WEEK = [19 * 60, 22 * 60], HS_SCHOOL = [8 * 60 + 30, 16 * 60 + 30];

  var AREA_KEYS = ['국어', '수학', '영어', '탐구1', '탐구2'];
  var MIN_PER_UNIT = { '국어': 20, '수학': 3, '영어': 15, '탐구': 4 };

  /* ── v2.2 2028 수능 단일 기준 ─────────────────────────────
     2028 수능: 국어(공통)·수학(공통)·영어·통합사회(필수)·통합과학(필수) — 계열·선택 과목 없음 */
  var SUBJ_IDS = ['kor', 'math', 'eng', 'tam1', 'tam2'];
  var AREA_KEY_NAME = { kor: '국어', math: '수학', eng: '영어', tam1: '탐구1', tam2: '탐구2' };
  var SUBJ_ROWS = {
    kor: { name: '국어', dot: '국', tag: '통합형(선택 없음)', unit: '지문', preset: '국어' },
    math: { name: '수학', dot: '수', tag: '통합형(선택 없음)', unit: '문항', preset: '수학' },
    eng: { name: '영어', dot: '영', tag: '', unit: '지문', preset: '영어' },
    tam1: { name: '통합사회', dot: '사', tag: '필수', unit: '문항', preset: '통합사회' },
    tam2: { name: '통합과학', dot: '과', tag: '필수', unit: '문항', preset: '통합과학' }
  };
  var SUBJ_LABELS = ['국어', '수학', '영어', '통합사회', '통합과학'];
  var SUBJ_AREAS = {
    /* v6 — 2028 수능 국어 필수 출제 영역: 독서·작문 / 문학 / 화법과 언어 */
    '국어': ['독서·작문', '문학', '화법과 언어'], '수학': ['대수', '미적분Ⅰ', '확률과 통계'], '영어': ['듣기', '독해', '어휘'],
    '통합사회': ['개념', '기출', '실모'], '통합과학': ['개념', '기출', '실모']
  };
  function presetOfAreaKey(k) {
    for (var i = 0; i < SUBJ_IDS.length; i++) if (AREA_KEY_NAME[SUBJ_IDS[i]] === k) return SUBJ_ROWS[SUBJ_IDS[i]].preset;
    return null;
  }
  /* 단위별 기준 시간(분) — 교재·인강 분량 비율(작업량)과 카드 분량 환산에 사용 */
  var UNIT_MIN = {
    '국어': { '문항': 4, '지문': 20, '강': 30, '쪽': 5 },
    '수학': { '문항': 3, '지문': 12, '강': 30, '쪽': 5 },
    '영어': { '문항': 2, '지문': 15, '강': 30, '쪽': 5 },
    '탐구': { '문항': 4, '지문': 10, '강': 30, '쪽': 5 }
  };
  var BK_UNITS = ['문항', '지문', '강', '쪽'];
  function unitMin(base, unit) {
    var m = UNIT_MIN[base] || UNIT_MIN['탐구'];
    return m[unit] || 5;
  }

  /* ── v2.2 구 저장 데이터(v2 / v2.1) → 2028 수능 기준 자동 변환 ─────────
     예전 저장본(curriculum 없음·'2027', 계열, 탐구 1·2 과목명, 선택 과목 세부 영역·교재)이
     남아 있어도 페이지를 여는 즉시 2028 기준으로 바꾼다. 등급·목표 등급·주간 목표·학습 시간·
     배치 방식·고정 일정·집중/쉬는 시간은 그대로 보존하고, 과목명·세부 영역·구 교재명만 정리한다. */
  var LEGACY_ITEM_TOKENS = ['생활과 윤리', '윤리와 사상', '한국지리', '세계지리', '세계사', '동아시아사', '정치와 법', '사회·문화',
    '언매', '화작', '언어와 매체', '화법과 작문', '수1', '수2', '수학Ⅰ', '수학Ⅱ', '수Ⅰ', '수Ⅱ', '확통', '기하',
    '물리학', '화학Ⅰ', '화학Ⅱ', '생명과학', '지구과학'];
  function hasLegacyToken(t) {
    t = String(t || '');
    for (var i = 0; i < LEGACY_ITEM_TOKENS.length; i++) if (t.indexOf(LEGACY_ITEM_TOKENS[i]) >= 0) return true;
    return /미적(?!분)/.test(t) || /미적분(?!Ⅰ)/.test(t) || /탐구 ?[12](?!\d)/.test(t);
  }
  function isLegacyItem(it) {
    if (!it) return false;
    if (it.subject === '탐구') return true;
    return hasLegacyToken(it.title);
  }
  function area2028(a) {
    var s = String(a || '').trim();
    if (!s) return '';
    if (s === '단어' || s === '어휘') return '어휘';
    /* v6 — 2028 국어 필수 영역명으로 통일 (독서·작문 / 문학 / 화법과 언어) */
    if (s === '독서' || s === '작문' || s === '독서와 작문' || s === '독서·작문') return '독서·작문';
    if (s === '화법·언어' || s === '화법과 언어' || s === '화법' || s === '언어') return '화법과 언어';
    if (s === '구문' || s === '언매' || s === '화작' || s === '수1' || s === '수2' || s === '수Ⅰ' || s === '수Ⅱ' || s === '수학Ⅰ' || s === '수학Ⅱ' || s === '확통' || s === '기하') return '';
    if (/미적(?!분)/.test(s)) return '';
    return s;
  }
  function normalizeAreas2028(areas) {
    var out = {};
    AREA_KEYS.forEach(function (k) {
      var src = (areas && areas[k]) || [], seen = {};
      out[k] = [];
      src.forEach(function (a) {
        var v = area2028(a);
        if (!v || seen[v]) return;
        seen[v] = 1; out[k].push(v);
      });
    });
    return out;
  }
  function isOldCurriculum(p) {
    if (!p) return false;
    if (p.curriculum !== '2028') return true;
    if (String(p.track || '').trim()) return true;
    if (String(p.tam1name || '').trim() && p.tam1name !== '통합사회') return true;
    if (String(p.tam2name || '').trim() && p.tam2name !== '통합과학') return true;
    return false;
  }
  function isLegacyProfile(p) {
    if (!p) return false;
    if (isOldCurriculum(p)) return true;
    var wg = p.weeklyGoals || {};
    for (var k in wg) if (Object.prototype.hasOwnProperty.call(wg, k) && SUBJ_LABELS.indexOf(k) < 0) return true;
    var a = p.areas || {};
    for (var i = 0; i < AREA_KEYS.length; i++) {
      var list = a[AREA_KEYS[i]] || [];
      for (var j = 0; j < list.length; j++) if (area2028(list[j]) !== list[j]) return true;
    }
    if ((p.books || []).some(isLegacyItem) || (p.lectures || []).some(isLegacyItem)) return true;
    var si = p.subjectItems || {};
    for (var s = 0; s < SUBJ_IDS.length; s++) {
      var arr = si[SUBJ_IDS[s]] || [];
      for (var q = 0; q < arr.length; q++) {
        var it = arr[q];
        if (!it || !String(it.title || '').trim()) continue;
        if (hasLegacyToken(it.title)) return true;
      }
    }
    return false;
  }
  function migrateProfile2028(p) {
    if (!p || !isLegacyProfile(p)) return false;
    var oldCur = isOldCurriculum(p);
    var wgOld = p.weeklyGoals || {};
    function pickGoal(name, oldName, fallback) {
      if (wgOld[name] != null && wgOld[name] !== '') return wgOld[name];
      if (oldName && wgOld[oldName] != null && wgOld[oldName] !== '') return wgOld[oldName];
      if (fallback && wgOld[fallback] != null && wgOld[fallback] !== '') return wgOld[fallback];
      return null;
    }
    var g1 = pickGoal('통합사회', String(p.tam1name || '').trim(), '탐구 1');
    var g2 = pickGoal('통합과학', String(p.tam2name || '').trim(), '탐구 2');
    p.weeklyGoals = {
      '국어': wgOld['국어'] != null ? wgOld['국어'] : null,
      '수학': wgOld['수학'] != null ? wgOld['수학'] : null,
      '영어': wgOld['영어'] != null ? wgOld['영어'] : null,
      '통합사회': g1, '통합과학': g2
    };
    p.curriculum = '2028';
    p.track = '';
    p.tam1name = '통합사회';
    p.tam2name = '통합과학';
    p.areas = normalizeAreas2028(p.areas);
    p.books = (p.books || []).filter(function (it) { return !isLegacyItem(it); });
    p.lectures = (p.lectures || []).filter(function (it) { return !isLegacyItem(it); });
    var si = p.subjectItems || {};
    SUBJ_IDS.forEach(function (id) {
      var arr = Array.isArray(si[id]) ? si[id] : [];
      si[id] = arr.filter(function (it) {
        var title = String((it && it.title) || '').trim();
        if (!title || hasLegacyToken(title)) return false;
        if (oldCur && id === 'tam1' && title.indexOf('통합사회') < 0) return false;
        if (oldCur && id === 'tam2' && title.indexOf('통합과학') < 0) return false;
        return true;
      }).map(function (it) {
        return { kind: it.kind === '인강' ? '인강' : '교재', title: String(it.title).trim(),
          vol: (it.vol === '' || it.vol == null) ? '' : it.vol, unit: BK_UNITS.indexOf(it.unit) >= 0 ? it.unit : '' };
      });
    });
    p.subjectItems = si;
    return true;
  }
  function weekHasLegacy(week) {
    if (!week || !week.days) return false;
    var hit = false;
    week.days.forEach(function (d) {
      (d.blocks || []).forEach(function (b) {
        if (b.subject && SUBJ_LABELS.indexOf(b.subject) < 0) hit = true;
        if (hasLegacyToken(String(b.title || '') + ' ' + String(b.sub || ''))) hit = true;
      });
    });
    if (week.notice && String(week.notice).indexOf('2027') >= 0) hit = true;
    return hit;
  }
  function scrubReviewQueue(list) {
    return (Array.isArray(list) ? list : []).filter(function (e) {
      if (!e || typeof e.key !== 'string' || (e.state !== 2 && e.state !== 3)) return false;
      if (e.subject && SUBJ_LABELS.indexOf(e.subject) < 0) return false;
      return !hasLegacyToken(String(e.subject || '') + ' ' + String(e.area || '') + ' ' + String(e.title || ''));
    });
  }
  var SELF_ITEMS = [
    { key: 'plan', ko: '공부 계획 실천' },
    { key: 'focus', ko: '집중 시간 확보' },
    { key: 'review', ko: '오답 복습 수행' },
    { key: 'repeat', ko: '교재 반복학습' }
  ];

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
      cause: '2번(숙달 부족) + 압박 때 작업기억 소모 + 유형 판별 훈련 부족 + 넘기는 규칙 없음.',
      drop: '유형별로 몰아 풀기',
      tonight: '유형 섞은 10문항 시간 재기 + 막힐 때 넘기는 규칙 문장 1개(“2분 넘게 안 보이면 → 별표 치고 바로 넘어간다”)',
      quote: '“아는 것과 시험장에서 맞히는 것은 다릅니다. 2번을 1번으로, 그리고 넘기는 규칙 하나를.”'
    }
  };

  /* ── 상태 ─────────────────────────────────────────────── */
  function defaultSchedule() {
    var o = {};
    DAYS.forEach(function (d) { o[d.key] = { start: STD_START, end: STD_END, off: false }; });
    return o;
  }
  function defaultAfter22() { return { on: false, start: '22:30', end: '23:30' }; }
  function defaultSelf() { return { plan: null, focus: null, review: null, repeat: null }; }
  function defaultReview() {
    return { blocked: '', calm: null, cond: '', self: defaultSelf(), crisis: '', weak: {}, achieve: {} };
  }
  function defaultState() {
    return { v: 2, profile: null, week: null, preview: null, lastAdjust: null, evals: [], reviewQueue: [], planB: '' };
  }

  var migrationInfo = null;   /* v2.2 자동 변환 결과 — init에서 계획표 재생성·저장에 사용 */
  var state = loadState();
  var draft = {
    books: [], lectures: [],
    areas: { '국어': [], '수학': [], '영어': [], '탐구1': [], '탐구2': [] },
    fixed: [],
    subjectItems: { kor: [], math: [], eng: [], tam1: [], tam2: [] }
  };
  var openBlocks = {};
  var toastTimer = null;
  var fxSelDays = [];

  function migrateV1(s) {
    var p = s.profile || {};
    var sch = defaultSchedule();
    var arr = p.arrive || STD_START, lv = p.leave || STD_END;
    DAYS.forEach(function (d) { if (d.key !== 'sun') sch[d.key] = { start: arr, end: lv, off: false }; });
    sch.sun = { start: '09:00', end: '18:00', off: false };
    p.areas = p.areas || {}; p.weeklyGoals = p.weeklyGoals || {};
    p.mode = 'daily'; p.schedule = sch; p.after22 = defaultAfter22(); p.fixed = [];
    p.hope = p.hope || ''; p.gpa = p.gpa || ''; p.special1 = p.special1 || ''; p.special2 = p.special2 || '';
    p.startDate = p.startDate || '';
    return { v: 2, profile: p, week: null, preview: null, lastAdjust: null, evals: s.evals || [], reviewQueue: [] };
  }
  /* v3 — 불러오기·백업 복원이 같은 보정(sanitize)을 쓰도록 분리 */
  function sanitizeState(s) {
    try {
        if (!s || typeof s !== "object") return null;
        if (s.v === 1) s = migrateV1(s);
        if (s.v !== 2) return null;
        s.evals = s.evals || [];
        /* 🔁 2번 졸업 큐 — 예전 저장 데이터에는 없으므로 항상 배열로 보정 */
        s.reviewQueue = Array.isArray(s.reviewQueue) ? s.reviewQueue.filter(function (e) { return e && typeof e.key === 'string' && (e.state === 2 || e.state === 3); }) : [];
        if (s.profile) {
          s.profile.schedule = s.profile.schedule || defaultSchedule();
          s.profile.after22 = s.profile.after22 || defaultAfter22();
          /* v6 — 식사 시간 수정값 · 급한 과목 · 빠른 시작 선택 보정 */
          s.profile.breaks = normalizeBreaks(s.profile.breaks);
          s.profile.urgent = Array.isArray(s.profile.urgent) ? s.profile.urgent.filter(function (x) { return SUBJ_LABELS.indexOf(x) >= 0; }).slice(0, 2) : [];
          s.profile.fixed = s.profile.fixed || [];
          s.profile.areas = s.profile.areas || {};
          s.profile.weeklyGoals = s.profile.weeklyGoals || {};
          s.profile.subjectItems = s.profile.subjectItems || {};
          /* v4 — 계획표 제목 · 고른 표준 단원/인강 테마 (없으면 빈 값으로 보정) */
          s.profile.title = String(s.profile.title || '').trim().slice(0, 40);
          s.profile.units = unitSanitize(s.profile.units);
          /* v5.0 — 🎯 D-day 목표일(선택) · 목표 한 줄은 profile.goal 재사용 (예전 저장본에는 없으므로 빈 값으로 보정) */
          s.profile.examDate = /^\d{4}-\d{2}-\d{2}$/.test(String(s.profile.examDate || '')) ? String(s.profile.examDate) : '';
          s.profile.goal = String(s.profile.goal || '').trim().slice(0, 60);
          /* v2.2 — 예전 저장본(curriculum 없음·'2027', 계열, 탐구 1·2, 선택 과목)을 여는 즉시 2028 기준으로 변환 */
          var profChanged = migrateProfile2028(s.profile);
          var queueBefore = s.reviewQueue.length;
          s.reviewQueue = scrubReviewQueue(s.reviewQueue);
          var weekLegacy = !!(s.week && weekHasLegacy(s.week));
          if (profChanged || weekLegacy || queueBefore !== s.reviewQueue.length) {
            migrationInfo = { migrated: true, profileChanged: profChanged, rebuildWeek: !!(s.profile && s.week && (profChanged || weekLegacy)) };
          }
        }
        if (typeof s.planB !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s.planB)) s.planB = '';
        if (s.week && s.week.review) {
          var r = s.week.review;
          r.self = r.self || defaultSelf(); r.weak = r.weak || {}; r.achieve = r.achieve || {}; r.crisis = r.crisis || '';
        }
        /* v2.4 — 이월(↩ 이월 · 일요일 최종 해야 할 일) 상태 보정: 예전 저장본에는 carry가 없다 */
        if (s.week) {
          /* v3 — 최초 생성 시점의 원래 종료 시각(origEndMin) 보존: 예전 저장본은 현재 값으로 채운다 */
          (s.week.days || []).forEach(function (d) {
            (d.blocks || []).forEach(function (b) {
              if (b && b.kind !== 'break' && b.origEndMin == null) b.origEndMin = b.endMin;
            });
          });
          s.week.carry = Array.isArray(s.week.carry) ? s.week.carry.filter(function (c) { return c && typeof c === 'object' && c.id; }) : [];
          s.week.carry.forEach(function (c) {
            if (c.status !== 'done') c.status = 'pending';
            c.minutes = Math.max(1, Math.round(Number(c.minutes) || 0) || 30);
            if (DAY_KEYS.indexOf(c.day) < 0) c.day = 'sun';
            if (DAY_KEYS.indexOf(c.srcDay) < 0) c.srcDay = 'mon';
          });
        }
      return s;
    } catch (e) { return null; }
  }
  function loadState() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaultState();
      var s = JSON.parse(raw);
      var out = sanitizeState(s);
      return out || defaultState();
    } catch (e) { return defaultState(); }
  }
  function showStorageWarn() {
    var el = document.getElementById('storageWarn');
    if (el) el.hidden = false;
  }
  function hideStorageWarn() {
    var el = document.getElementById('storageWarn');
    if (el) el.hidden = true;
  }
  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      hideStorageWarn();
      return true;
    } catch (e) {
      /* v6 — 저장 실패를 조용히 넘기지 않고 즉시 빨간 경고 배너 */
      showStorageWarn();
      return false;
    }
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
  function parseISO(iso) { var p = String(iso || '').split('-').map(Number); return new Date(p[0], (p[1] || 1) - 1, p[2] || 1); }
  function addDays(iso, n) { var d = parseISO(iso); d.setDate(d.getDate() + n); return isoDate(d); }
  function mdLabel(iso) { var d = parseISO(iso); return (d.getMonth() + 1) + '.' + d.getDate(); }
  function dowKo(iso) { return '일월화수목금토'[parseISO(iso).getDay()]; }
  function fmtDate(iso) { if (!iso) return ''; var d = parseISO(iso); return d.getFullYear() + '.' + (d.getMonth() + 1) + '.' + d.getDate(); }
  function rangeLabel(startIso) {
    var eIso = addDays(startIso, 6), s = parseISO(startIso), e = parseISO(eIso);
    return s.getFullYear() + '.' + (s.getMonth() + 1) + '.' + s.getDate() + '(' + dowKo(startIso) + ') ~ ' +
      e.getFullYear() + '.' + (e.getMonth() + 1) + '.' + e.getDate() + '(' + dowKo(eIso) + ')';
  }
  function shortRange(startIso) { return mdLabel(startIso) + '~' + mdLabel(addDays(startIso, 6)); }
  function monthWeekLabel(iso) { var d = parseISO(iso); return (d.getMonth() + 1) + '월 ' + Math.ceil(d.getDate() / 7) + '주차'; }
  function pct(d, t) { return t ? Math.round(d / t * 100) : 0; }
  function toMin(hhmm) { var p = String(hhmm || '08:30').split(':').map(Number); return (p[0] || 0) * 60 + (p[1] || 0); }
  function fmtClock(min) { min = ((Math.round(min) % 1440) + 1440) % 1440; return pad2(Math.floor(min / 60)) + ':' + pad2(min % 60); }
  function clampInt(v, a, b) { return Math.max(a, Math.min(b, Math.round(v))); }
  function numOrNull(v) { if (v === '' || v == null) return null; var n = Number(v); return isFinite(n) && n > 0 ? Math.round(n) : null; }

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
  function subjTag(base, label, grade) {
    var g = grade == null ? '-' : grade;
    if (base === '국어') return '국' + g;
    if (base === '수학') return '수' + g;
    if (base === '영어') return '영' + g;
    if (label === '통합사회') return '사' + g;
    if (label === '통합과학') return '과' + g;
    return label + g;
  }
  var TIER_KO = { basic: '기초권', mid: '중위권', top: '상위권', none: '등급 미입력' };
  function gradeTier(grade) {
    if (grade == null) return 'none';
    if (grade >= 4) return 'basic';
    if (grade === 3) return 'mid';
    return 'top';
  }
  /* v6 — 과목 기본계수 × (1 + 0.35 × clamp(현재등급 - 목표등급, 0, 3))
     · 탐구(5→1)가 수학(3→1)보다 시간이 더 많이 배정되던 문제 해소 (계수 1.4 vs 0.7)
     · 목표 등급을 잘못 입력해도 0·음수가 나오지 않게 0~3 클램프
     · 목표 미입력 시 현재 4등급 이하는 '현재-1'을 목표로 간주 */
  function subjectWeight(base, grade, target) {
    var coef = SUBJ_BASE_COEF[base] || 1;
    if (grade == null) return coef;
    var tgt = target;
    if (tgt == null || tgt === '') tgt = (grade >= 4) ? (grade - 1) : grade;
    var gap = Math.max(0, Math.min(3, grade - tgt));
    return coef * (1 + 0.35 * gap);
  }
  /* 가중 라운드로빈(부드러운 가중 배분): 격차가 큰 과목이 더 자주 배치된다 */
  function makeScheduler(subs) {
    var n = subs.length;
    var weights = subs.map(function (s) { return Math.max(0.05, s.weight || 1); });
    var total = weights.reduce(function (a, b) { return a + b; }, 0);
    var cur = subs.map(function () { return 0; });
    return function () {
      var best = 0, bestVal = -Infinity;
      for (var i = 0; i < n; i++) {
        cur[i] += weights[i];
        if (cur[i] > bestVal) { bestVal = cur[i]; best = i; }
      }
      cur[best] -= total;
      return subs[best];
    };
  }
  function tierNote(tier) {
    if (tier === 'basic') return '<b>기초권(4~9등급):</b> 진도 욕심을 줄이고 첫 교재 반복·정리, 공략(3→2) 비중을 높입니다.';
    if (tier === 'mid') return '<b>중위권(3등급):</b> 유형별 묶음으로 숙달(2→1)한 뒤 교차 전환으로 넘어갑니다.';
    if (tier === 'top') return '<b>상위권(1~2등급):</b> 유지 점검은 최소화, 실전 시간 압박·고난도 교차 연습으로 갑니다.';
    return '';
  }
  function taskWord(tier) {
    if (tier === 'basic') return '첫 교재 반복 과제';
    if (tier === 'top') return '실전 시간 압박 과제';
    return '분량 과제';
  }
  function taskDetail(tier, ctx) {
    var d = '다 푼 뒤 틀린 것에 1·2·3번 표시 → 1번은 지우고 2번·3번만 남긴다. 해설을 보기 전에 반드시 책을 덮고 먼저 푼다.';
    if (tier === 'basic') d += ' <b>기초권:</b> 새 문제로 넘어가지 말고 첫 교재의 같은 유형 3문제를 다시 푼다(반복·정리).';
    if (tier === 'mid') d += ' <b>중위권:</b> 유형별로 묶어 3문제씩 풀고, 다 맞히면 다음 날 다른 유형과 섞어(교차) 푼다.';
    if (tier === 'top') d += ' <b>상위권:</b> 시간을 재고(문항당 1분 30초) 풀고 2분 넘게 막히면 별표 후 넘긴다 — 고난도는 교차 연습으로.';
    if (ctx.lowFocus) d += ' <b>집중 시간 확보가 낮아 25분 기준으로 분량을 낮췄습니다.</b>';
    return d;
  }

  function subjItemsOf(p, id) {
    var arr = (p && p.subjectItems && p.subjectItems[id]) || [];
    var out = [];
    arr.forEach(function (it) {
      if (!it) return;
      var title = String(it.title || '').trim();
      if (!title) return;
      out.push({ kind: (it.kind === '인강' ? '인강' : '교재'), title: title, vol: numOrNull(it.vol), unit: BK_UNITS.indexOf(it.unit) >= 0 ? it.unit : '' });
    });
    return out;
  }
  function getSubjects(p, priorityLabel) {
    var g = (p && p.grades) || {}, out = [];
    var rows = SUBJ_ROWS;
    var urgent = (p && Array.isArray(p.urgent)) ? p.urgent : [];
    function wOf(base, label, grade, target) {
      var w = subjectWeight(base, grade, target);
      if (urgent.indexOf(label) >= 0) w *= URGENT_BOOST;
      return Math.round(w * 100) / 100;
    }
    function add(id, base, label, grade, areaKey) {
      if (grade == null) return;
      var areas = (((p || {}).areas || {})[areaKey] || []).slice();
      var q = ((p || {}).weeklyGoals || {})[label];
      var tgt = ((p || {}).targets || {})[id];
      var target = (tgt != null && tgt !== '') ? Number(tgt) : null;
      var unit = rows[id].unit;
      var items = subjItemsOf(p, id).map(function (it) { return { kind: it.kind, title: it.title, vol: it.vol, unit: it.unit || unit }; });
      out.push({
        id: id, base: base, label: label, grade: grade, areas: areas, target: target, items: items,
        gap: target != null ? (grade - target) : null, tier: gradeTier(grade), weight: wOf(base, label, grade, target),
        goal: (q != null && q !== '' && Number(q) > 0) ? Number(q) : null,
        unit: unit, tag: subjTag(base, label, grade)
      });
    }
    add('kor', '국어', '국어', g.kor, '국어');
    add('math', '수학', '수학', g.math, '수학');
    add('eng', '영어', '영어', g.eng, '영어');
    add('tam1', '탐구', '통합사회', g.tam1, '탐구1');
    add('tam2', '탐구', '통합과학', g.tam2, '탐구2');
    if (!out.length) {
      /* v6 — 등급을 하나도 안 넣은 학생(30초 빠른 시작)도 5과목 모두 기본계수로 배정 */
      [['kor', '국어', '국어', '지문', '국-'], ['math', '수학', '수학', '문항', '수-'], ['eng', '영어', '영어', '지문', '영-'],
       ['tam1', '탐구', '통합사회', '문항', '사-'], ['tam2', '탐구', '통합과학', '문항', '과-']].forEach(function (r) {
        out.push({ id: r[0], base: r[1], label: r[2], grade: null, areas: [], items: subjItemsOf(p, r[0]), target: null, gap: null, tier: 'none',
          weight: wOf(r[1], r[2], null, null), goal: null, unit: r[3], tag: r[4] });
      });
    }
    var idx = out.map(function (s, i) { return { s: s, i: i }; });
    idx.sort(function (a, b) {
      var ga = a.s.grade == null ? -1 : a.s.grade, gb = b.s.grade == null ? -1 : b.s.grade;
      return (gb - ga) || (a.i - b.i);
    });
    out = idx.map(function (x) { return x.s; });
    if (priorityLabel) {
      var pri = Array.isArray(priorityLabel) ? priorityLabel.slice() : [priorityLabel];
      var moved = [];
      pri.forEach(function (lbl) { out.forEach(function (s) { if (s.label === lbl && moved.indexOf(s) < 0) moved.push(s); }); });
      if (moved.length) out = moved.concat(out.filter(function (s) { return moved.indexOf(s) < 0; }));
    }
    return out;
  }
  /* 과목 카드에 입력한 교재·인강 목록이 있으면 그쪽을 먼저 본다(없으면 예전 교재·인강 칩) */
  function itemFirst(p, subj, kind) {
    var its = (subj && subj.items) || [], k;
    for (k = 0; k < its.length; k++) if (its[k].title && (its[k].kind === '인강') === (kind === '인강')) return { title: its[k].title, custom: true };
    return null;
  }
  function bookFor(p, subj) {
    var it = itemFirst(p, subj, '교재');
    if (it) return it;
    var list = (p && p.books) || [], i;
    for (i = 0; i < list.length; i++) if (list[i].subject === subj.label) return list[i];
    if (subj.base === '탐구') {
      for (i = 0; i < list.length; i++) if (list[i].subject === '탐구' && list[i].title.indexOf(subj.label) >= 0) return list[i];
      for (i = 0; i < list.length; i++) if (list[i].subject === '기타' && list[i].title.indexOf(subj.label) >= 0) return list[i];
      return null;
    }
    for (i = 0; i < list.length; i++) if (list[i].subject === subj.base) return list[i];
    for (i = 0; i < list.length; i++) if (list[i].subject === '기타') return list[i];
    return null;
  }
  function lectureFor(p, subj) {
    var it = itemFirst(p, subj, '인강');
    if (it) return it;
    var list = (p && p.lectures) || [], i;
    for (i = 0; i < list.length; i++) if (list[i].subject === subj.label) return list[i];
    if (subj.base === '탐구') {
      for (i = 0; i < list.length; i++) if (list[i].subject === '탐구' && list[i].title.indexOf(subj.label) >= 0) return list[i];
      for (i = 0; i < list.length; i++) if (list[i].subject === '기타' && list[i].title.indexOf(subj.label) >= 0) return list[i];
      return null;
    }
    for (i = 0; i < list.length; i++) if (list[i].subject === subj.base) return list[i];
    for (i = 0; i < list.length; i++) if (list[i].subject === '기타') return list[i];
    return null;
  }
  /* 과목 카드의 교재·인강 목록을 한 줄 설명으로 */
  function itemsSubLine(sj) {
    var its = (sj && sj.items) || [];
    var bk = [], lc = [];
    its.forEach(function (it) { if (it.kind === '인강') lc.push(it.title); else bk.push(it.title); });
    var parts = [];
    if (bk.length) parts.push('교재 ' + bk.join(' · '));
    if (lc.length) parts.push('인강 ' + lc.join(' · '));
    return parts.join(' · ');
  }
  /* 분량 과제 문구 — dur(분) 기준, low=true(집중 시간 낮음)면 25분 기준으로 0.625배 */
  /* v6 — 40분 기준치를 MIN_PER_UNIT 과 일치 (국어 독서 1지문+문학 4문항 / 수학 12문항 / 영어 독해 2지문+단어 20개 / 탐구 10문항)
     · 지문·강좌 등 단위는 정수 올림 + 최소 1단위 — 1단위 미만으로 깨지지 않는다 */
  function taskVolume(base, focus, dur, scale, label) {
    var ref = (dur || focus || 40) * (scale == null ? 1 : scale);
    var k = ref / 40;
    if (base === '수학') return '수학 ' + Math.max(1, Math.ceil(12 * k)) + '문항';
    if (base === '국어') return '국어 독서·작문 지문 ' + Math.max(1, Math.ceil(1 * k)) + '개 · 문학 ' + Math.max(1, Math.ceil(4 * k)) + '문항';
    if (base === '영어') return '영어 독해 지문 ' + Math.max(1, Math.ceil(2 * k)) + '개 · 단어 ' + Math.max(5, Math.ceil(20 * k / 5) * 5) + '개';
    if (base === '탐구') return (label || '통합') + ' ' + Math.max(1, Math.ceil(10 * k)) + '문항';
    return '과제 ' + Math.max(1, Math.ceil(12 * k)) + '문항';
  }

  /* ══════════════════════════════════════════════════════
     공부 내용 문구
     ══════════════════════════════════════════════════════ */
  function previewDetail(base) {
    var tip;
    if (base === '국어') tip = '1분 훑기(제목·첫 문단·접속어에 동그라미) → 3분: 모르는 곳에 밑줄 긋고 “이거 왜 그렇지?” 질문 3개 중 한 줄만 적기(답은 보지 않음) → 1분: 핵심 용어 2개 옆에 1·2·3번 표시.';
    else if (base === '수학') tip = '1분: 새 단원 정의 2개·공식 1개 훑기(예제 풀이 금지) → 3분: 모르는 곳에 밑줄 긋고 “이거 왜 그렇지?” 질문 3개 중 한 줄만 적기 → 1분: 정의·공식 옆에 1·2·3번 표시.';
    else if (base === '영어') tip = '1분: 모르는 단어 3개 표시·첫 문장(주제문) 1줄 밑줄 → 3분: “이거 왜 그렇지?” 질문 3개 중 한 줄만 적기(main idea·단어 뜻·듣기 상황) → 1분: 단어·구문 옆에 1·2·3번 표시.';
    else if (base === '탐구') tip = '1분: 단원 목차·핵심 용어 2개 훑기 → 3분: 모르는 곳에 밑줄 긋고 “이거 왜 그렇지?” 질문 3개 중 한 줄만 적기 → 1분: 용어 옆에 1·2·3번 표시.';
    else tip = '1분 훑기 → 모르는 곳에 밑줄 긋고 “이거 왜 그렇지?” 질문 3개 중 한 줄만 적기(답은 보지 않음) → 1·2·3번 표시.';
    return '<b>예습은 공략이 아니라 공략 준비</b>(본수업·인강 전): ' + tip + ' 밑줄 친 곳은 수업·인강에서 집중해서 공략(3번→2번)한다.';
  }
  function classDetail(type) {
    if (type === 'lecture') return '인강은 예제가 나오면 <b>일시정지 → 30초 먼저 풀기 → “왜 이 풀이지?” 한 줄</b>. 강의 후 첫 3문항 바로 풀기. 정주행은 버린다.';
    if (type === 'highlighter') return '수업 중 필기·형광펜은 줄이고, 수업 직후 1분에 노트를 덮고 핵심 3줄을 백지에 꺼내 쓴다 → 교재와 대조해 1·2·3번 표시.';
    if (type === 'switcher') return '막힌 곳에서 멈추지 말고 질문 1개로 적어 둔다. 새 교재는 사지 않고 오늘 진도 안에서 끝낸다. 수업 직후 1분: 3번→2번 확인.';
    if (type === 'exam') return '실전처럼 시간을 재며 푼다. “2분 넘게 안 보이면 별표 치고 넘어간다”를 수업 중에도 적용. 수업 직후 1분: 3번→2번 확인.';
    return '수업 직후 1분: 예습 때 표시한 3번이 2번으로 바뀌었는지 번호를 다시 매긴다. 바뀐 개수가 오늘의 공략 성과.';
  }
  function wrapDetail(ctx) {
    var d = '1분 오늘 핵심 3줄 떠올리기 → 5분 오늘의 2번·3번만 눈 감고 꺼내기 → 3분 못 꺼낸 것은 표시만(새로 외우지 않음) → 1분 내일 아침 첫 15분에 할 것 1개 정하기.';
    if (ctx.type === 'highlighter') d += ' <b>형광펜형:</b> 노트를 덮고 핵심 3줄 백지 인출 → 교재와 대조 → 1·2·3번 표시 → 내일 아침 2번·3번만 1분 꺼내기.';
    if (ctx.calmRoutine) d += ' <b>평정심 루틴:</b> 코로 두 번 들이마시고 입으로 길게 내쉬는 10초 3회 호흡 + 막힐 때 넘기는 규칙 문장(“2분 넘게 안 보이면 → 별표 치고 넘어간다”) 소리 없이 되뇌기.';
    if (ctx.lowReview) d += ' <b>오답 복습 보강:</b> 오늘 틀린 것 3개만 다시 풀기.';
    return d;
  }

  function gongExtra(i, subj, ctx, p) {
    var blocked = ctx.blocked;
    var bk = bookFor(p, subj);
    if (subj.tier === 'basic' && i === 0) return {
      t: '첫 교재 반복 · 3번 단원 다시 풀기 15분 · ' + subj.label,
      sub: bk ? ('첫 교재: ' + bk.title) : '첫 교재로 내려가기',
      d: '새 교재·새 문제를 사지 않는다. 첫 교재에서 표시한 3번(모름) 단원·유형 3문제만 다시 풀고 3번→2번으로 바꾼다(기초권 공략↑).'
    };
    if (ctx.goal === '공략') {
      if (i === 0) return {
        t: '막힌 3번 다시 뚫기 15분 · ' + subj.label,
        sub: blocked ? ('지난주 막힌 단원: ' + blocked) : '지난주 3번 단원으로 내려가기',
        d: (blocked ? '「' + esc(blocked) + '」 ' : '지난주 3번 단원 ') + subj.label + ': 5분 예습(정의 2개·공식 1개·질문 3개) → 질문 1개 적어 두기 → 수업·질문 응대에서 3번이 2번으로 바뀌었는지 확인.'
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
    if (i === 1) return { t: '공략 보강 · 질문 1개 정리 15분', sub: subj.label + ' 기준', d: '오늘 공부에서 막힌 곳 1개를 질문 문장으로 바꿔 적어 두고 선생님께 묻는다. 질문의 답은 나중에 확인한다.' };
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
    if (subj.tier === 'top' || ctx.goal === '숙달' || ctx.type === 'exam') {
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
  function yuExtra(i) {
    var y = YU[Math.min(i, YU.length - 1)];
    return { t: y.t, sub: '가볍게 — 시간 쓰지 않기', d: y.d };
  }

  /* ══════════════════════════════════════════════════════
     시간 계산 — 고정 일정 · 휴식 · 가용 시간
     ══════════════════════════════════════════════════════ */
  function segSub(segs, cut) {
    var out = segs.map(function (g) { return { s: g.s, e: g.e, after22: !!g.after22 }; });
    cut.forEach(function (c) {
      var nx = [];
      out.forEach(function (g) {
        if (c.e <= g.s || c.s >= g.e) { nx.push(g); return; }
        if (c.s > g.s) nx.push({ s: g.s, e: c.s, after22: g.after22 });
        if (c.e < g.e) nx.push({ s: c.e, e: g.e, after22: g.after22 });
      });
      out = nx;
    });
    return out.filter(function (g) { return g.e - g.s > 0; });
  }
  function fixedForDay(p, dayKey) {
    var out = [];
    ((p && p.fixed) || []).forEach(function (f) {
      if (!f.days || f.days.indexOf(dayKey) < 0) return;
      var s = toMin(f.start), e = toMin(f.end);
      if (e <= s) return;
      out.push({ s: s, e: e, title: f.title || '고정 일정' });
    });
    return out.sort(function (a, b) { return a.s - b.s; });
  }
  /* 하루의 ‘학습 가능 시간’ 조각들 — 요일 일정에서 휴식(12~13·18~19)과 고정 일정을 뺀 나머지 */
  function freeSegmentsForDay(p, dayKey) {
    var sc = ((p && p.schedule) || {})[dayKey] || {};
    if (sc.off || !sc.start || !sc.end) return [];
    var s = toMin(sc.start), e = toMin(sc.end);
    var segs = [];
    if (e > s) segs.push({ s: s, e: e, after22: false });
    var a22 = (p && p.after22) || {};
    if (a22.on && a22.start && a22.end) {
      var a = toMin(a22.start), b = toMin(a22.end);
      /* v6 — 22시 이후 추가는 자정(24:00) 상한. 종료가 시작보다 이르면(00:30 등) 24:00으로 처리 */
      if (b <= a) b = 1440;
      b = Math.min(b, 1440);
      if (e > a) a = Math.max(a, e + 10);
      if (b - a >= 20) segs.push({ s: a, e: b, after22: true });
    }
    segs = segSub(segs, breaksForProfile(p));
    fixedForDay(p, dayKey).forEach(function (f) { segs = segSub(segs, [f]); });
    return segs.filter(function (g) { return g.e - g.s >= 20; });
  }
  /* 멀티과목형: 오전(08:30~12:00) · 오후(13:00~18:00) · 야간(19:00~22:00) · 22시 이후 추가 */
  function bandsForSegments(segs) {
    var bands = [];
    segs.forEach(function (g) {
      if (g.after22) { bands.push({ key: 'extra', ko: '22시 이후 추가', s: g.s, e: g.e, after22: true }); return; }
      var hit = false;
      BAND_DEFS.forEach(function (bd) {
        var s = Math.max(g.s, bd.s), e = Math.min(g.e, bd.e);
        if (e - s >= 30) { bands.push({ key: bd.key, ko: bd.ko, s: s, e: e }); hit = true; }
      });
      if (!hit) bands.push({ key: 'focus', ko: '집중', s: g.s, e: g.e });
    });
    bands.sort(function (a, b) { return a.s - b.s; });
    return bands;
  }

  /* ══════════════════════════════════════════════════════
     주간 계획표 생성기
     ══════════════════════════════════════════════════════ */
  function buildWeek(st, opts) {
    var p = st.profile;
    var wSrc = opts.weights;
    var w = { '공략': wSrc['공략'], '숙달': wSrc['숙달'], '유지': wSrc['유지'] };
    var mode = p.mode === 'daily' ? 'daily' : 'multi';
    var subj = getSubjects(p, opts.priority);
    var focusBase = p.focus || 40;
    var restMin = (p.rest === 15) ? 15 : 10;   /* v2.1 쉬는 시간 — 기본 10분, 15분 선택 */
    var ctx = {
      goal: opts.goal || '기본', type: p.type || 'none', blocked: String(opts.blocked || '').trim(),
      calmRoutine: !!opts.calmRoutine, lowFocus: !!opts.lowFocus, lowReview: !!opts.lowReview
    };
    var weekNo = opts.no;
    /* v6 — 보강 칸 수 공식 대칭화: 가중치 1→0, 2→1, 3→2, 4→2, 5→3, 6→4 (공략·숙달·유지 동일 기준) */
    function extraCount(wv) { var t = [0, 0, 1, 2, 2, 3, 4]; return t[clampInt(wv, 0, 6)]; }
    var nGong = extraCount(w['공략']), nSuk = extraCount(w['숙달']), nYu = extraCount(w['유지']);
    var extras = [], i;
    for (i = 0; i < nGong; i++) extras.push({ phase: '공략', idx: i });
    for (i = 0; i < nSuk; i++) extras.push({ phase: '숙달', idx: i });
    for (i = 0; i < nYu; i++) extras.push({ phase: '유지', idx: i });

    var days = [];
    DAYS.forEach(function (dd, di) {
      days.push({ key: dd.key, ko: dd.ko, date: addDays(opts.startDate, di), off: false, span: '', fixedN: 0, blocks: [] });
    });

    function mk(day, o) {
      var b = {
        id: weekNo + '-' + day.key + '-' + day.blocks.length,
        phase: o.phase, kind: o.kind, locked: !!o.locked,
        startMin: o.s, endMin: o.e, origEndMin: o.e,
        time: fmtClock(o.s), range: fmtClock(o.s) + '–' + fmtClock(o.e),
        title: o.title, sub: o.sub || '', detail: o.detail || '',
        subject: o.subject || null, area: o.area || null,
        cap: !!o.cap, done: !!o.done, state: o.state != null ? o.state : null,
        volTask: !!o.volTask, koLabel: o.koLabel || ''
      };
      day.blocks.push(b);
      return b;
    }
    function addFixed(day) {
      fixedForDay(p, day.key).forEach(function (f) {
        mk(day, { phase: '고정', kind: 'fixed', s: f.s, e: f.e, locked: true, done: true, title: '🔒 ' + f.title, sub: '고정 일정 — 이 시간에는 학습 카드를 배치하지 않습니다.', detail: '' });
      });
    }
    var counters = { area: {} };
    var topYuUsed = 0;   /* v3 — 상위권 유지 점검 주 2~3회 상한 */
    var schedNext = makeScheduler(subj);
    /* v6 — 성취 2점 이하 과목 최대 2과목을 우선 순서로 */
    var priQueue = [];
    (Array.isArray(opts.priority) ? opts.priority : (opts.priority ? [opts.priority] : [])).forEach(function (lbl) {
      if (priQueue.indexOf(lbl) < 0 && subj.some(function (s) { return s.label === lbl; })) priQueue.push(lbl);
    });
    function nextArea(sj) {
      var c = counters.area[sj.id] || 0;
      var a = sj.areas.length ? sj.areas[c % sj.areas.length] : null;
      counters.area[sj.id] = c + 1;
      return a;
    }
    function takePriority() {
      if (!priQueue.length) return null;
      var lbl = priQueue.shift();
      for (var i = 0; i < subj.length; i++) if (subj[i].label === lbl) return subj[i];
      return null;
    }
    function nextSubject() {
      var pj = takePriority();
      if (pj) return pj;
      return schedNext();
    }

    if (mode === 'multi') buildMulti(); else buildDaily();
    applyItemSplit();
    applyBreaks();

    days.forEach(function (day) {
      day.blocks.sort(function (a, b) { return (a.startMin - b.startMin) || ((a.kind === 'fixed' ? 0 : 1) - (b.kind === 'fixed' ? 0 : 1)); });
      day.blocks.forEach(function (b, k) { b.id = weekNo + '-' + day.key + '-' + k; });
      day.fixedN = day.blocks.filter(function (b) { return b.kind === 'fixed'; }).length;
      var sc = (p.schedule || {})[day.key];
      day.span = (sc && !sc.off && sc.start && sc.end) ? (sc.start + '–' + sc.end) : '휴무';
      day.off = day.blocks.filter(function (b) { return b.kind !== 'fixed'; }).length === 0;
    });

    return {
      v: 2, ver: 6, no: weekNo, startDate: opts.startDate, label: monthWeekLabel(opts.startDate), mode: mode,
      weights: { '공략': w['공략'], '숙달': w['숙달'], '유지': w['유지'] },
      goal: opts.goal || '기본', notice: opts.notice || '', createdAt: new Date().toISOString(),
      lowFocus: !!ctx.lowFocus, calmRoutine: !!ctx.calmRoutine, lowReview: !!ctx.lowReview,
      review: defaultReview(), days: days, carry: []
    };

    /* ─────────── 교재·인강 다중 입력 — 분량 비율대로 과목 시간 나눠 배치 (v2.1) ─────────── */
    function weightedPickIdx(weights, n) {
      var total = weights.reduce(function (a, b) { return a + b; }, 0);
      var cur = weights.map(function () { return 0; });
      var out = [];
      for (var k = 0; k < n; k++) {
        var best = -1, bv = -Infinity;
        for (var i = 0; i < weights.length; i++) {
          if (weights[i] <= 0) continue;
          cur[i] += weights[i];
          if (cur[i] > bv) { bv = cur[i]; best = i; }
        }
        if (best < 0) best = 0;
        cur[best] -= total;
        out.push(best);
      }
      return out;
    }
    /* 블록 수 n을 교재·인강별 작업량(분량 × 단위 기준 시간) 비율로 나눠 정수 목표 블록 수 배정 */
    function itemBlockTargets(its, weights, n) {
      var total = weights.reduce(function (a, b) { return a + b; }, 0) || 1;
      var ideal = weights.map(function (w) { return n * w / total; });
      var maxCap = its.map(function (it) { return Math.max(0, Math.min(n, Math.floor(it.vol))); });
      var tgt = ideal.map(function (v, i) { return Math.min(maxCap[i], Math.floor(v)); });
      var sum = tgt.reduce(function (a, b) { return a + b; }, 0);
      /* 블록이 남으면: 이상치와의 차이가 가장 큰 항목부터 +1 (단, 분량(vol)을 넘지 않게) */
      var guard = 0;
      while (sum < n && guard++ < 500) {
        var bi = -1, bd = -Infinity;
        for (var i = 0; i < its.length; i++) {
          if (tgt[i] >= maxCap[i]) continue;
          var d = ideal[i] - tgt[i];
          if (d > bd) { bd = d; bi = i; }
        }
        if (bi < 0) break;
        tgt[bi]++; sum++;
      }
      /* 블록이 넘치면: 이상치보다 많은 항목부터 -1 */
      guard = 0;
      while (sum > n && guard++ < 500) {
        var ri = -1, rd = Infinity;
        for (var j = 0; j < its.length; j++) {
          if (tgt[j] <= 0) continue;
          var e = ideal[j] - tgt[j];
          if (e < rd) { rd = e; ri = j; }
        }
        if (ri < 0) break;
        tgt[ri]--; sum--;
      }
      return tgt;
    }
    function applyItemSplit() {
      subj.forEach(function (sj) {
        var its = (sj.items || []).filter(function (it) { return it.title && it.vol > 0; });
        if (!its.length) return;
        var blocks = [];
        days.forEach(function (day) {
          day.blocks.forEach(function (b) {
            if (b.kind === 'task' && b.volTask && b.subject === sj.label) blocks.push(b);
          });
        });
        if (!blocks.length) return;
        var weights = its.map(function (it) { return it.vol * unitMin(sj.base, it.unit); });
        var n = blocks.length;
        var tgt = itemBlockTargets(its, weights, n);
        var seq = weightedPickIdx(tgt, n);
        var counts = {}, used = {};
        seq.forEach(function (ix) { counts[ix] = (counts[ix] || 0) + 1; });
        var alloc = {};
        its.forEach(function (it, ix) {
          var c = counts[ix] || 0;
          if (!c) return;
          var base = Math.floor(it.vol / c), rem = it.vol % c, arr = [];
          for (var k = 0; k < c; k++) arr.push(base + (k < rem ? 1 : 0));
          alloc[ix] = arr;
        });
        blocks.forEach(function (b, bi) {
          var ix = seq[bi];
          var it = its[ix];
          var anyVol = its.some(function (x) { return x.vol > 0; });
          if (!anyVol) return;
          var k = used[ix] || 0; used[ix] = k + 1;
          var amount = (alloc[ix] && alloc[ix][k] != null) ? alloc[ix][k] : Math.max(1, Math.round(it.vol / n));
          b.item = it.title; b.itemKind = it.kind; b.itemVol = amount; b.itemUnit = it.unit;
          var head = b.koLabel ? (b.koLabel + ' · ') : '';
          b.title = head + sj.label + ' · [' + it.title + '] ' + amount + it.unit + (b.area ? ' · ' + b.area : '');
          b.sub = (it.kind === '인강' ? '인강 ' : '교재 ') + it.title + ' · 주간 목표 ' + it.vol + it.unit + ' (이번 칸 ' + amount + it.unit + ')';
        });
      });
    }

    /* ─────────── ☕ 쉬는 시간 — 학습 블록 사이 빈틈(과목 전환·긴 집중 뒤)에 휴식 바 (v2.1) ─────────── */
    function breakNote(prev, next, gap) {
      var psub = prev.subject || '', nsub = next.subject || '';
      if (next.kind === 'wrap') return '잠들기 전 마무리 전 — 눈 감고 숨 고르기';
      if (prev.kind === 'preview') return '예습 5분 끝 — 물 한 모금 하고 본수업 준비';
      if (psub && nsub && psub !== nsub) return '과목 전환 — 책 정리하고 물 한 모금, 눈을 쉬게 해 주세요';
      if (prev.endMin - prev.startMin >= 50) return '50분 넘게 집중했어요 — 일어나서 스트레칭·물 한 모금';
      return '1분 일어나서 눈을 쉬게 해 주세요';
    }
    function applyBreaks() {
      days.forEach(function (day) {
        day.blocks.sort(function (a, b) { return a.startMin - b.startMin; });
        var out = [];
        for (var i = 0; i < day.blocks.length; i++) {
          var b = day.blocks[i];
          out.push(b);
          var nx = day.blocks[i + 1];
          if (!nx) continue;
          if (b.kind === 'fixed' || nx.kind === 'fixed') continue;
          if (b.kind === 'break' || nx.kind === 'break') continue;
          var gap = nx.startMin - b.endMin;
          if (gap >= 5 && gap <= 25) {
            out.push({
              id: 'break', phase: '휴식', kind: 'break', locked: false,
              startMin: b.endMin, endMin: nx.startMin,
              time: fmtClock(b.endMin), range: fmtClock(b.endMin) + '–' + fmtClock(nx.startMin),
              title: '☕ 휴식 ' + gap + '분', sub: breakNote(b, nx, gap), detail: '',
              subject: null, area: null, cap: false, done: true, state: null, volTask: false, koLabel: ''
            });
          }
        }
        day.blocks = out;
      });
    }

    /* ─────────── 매일 시간대별 멀티과목형 ─────────── */
    function buildMulti() {
      var sessions = [];
      days.forEach(function (day, di) {
        addFixed(day);
        var segs = freeSegmentsForDay(p, day.key);
        if (!segs.length) return;
        var occ = [];
        var isSun = (di === 6);
        if (isSun) {
          /* v2.4 — 일요일은 ‘보충 & 주간 복습 데이’: 신규 과목 과제(본 계획)는 넣지 않는다 */
          sundayRecapBlocks(day, segs, occ);
          return;
        }
        var f0 = segs[0];
        if (f0.e - f0.s >= 25) {
          mk(day, {
            phase: '공략', kind: 'preview', s: f0.s, e: f0.s + 5,
            title: '예습 5분 — 공략 준비(밑줄·한 줄)', sub: '본수업·인강 전 준비 — 모르는 곳 밑줄 + ‘이거 왜 그렇지?’ 한 줄',
            detail: previewDetail(subj[0].base) + ((di === 0 && ctx.blocked) ? '<br><b>지난주 막힌 단원:</b> ‘' + esc(ctx.blocked) + '’도 함께 훑어 3번 표시.' : '')
          });
          occ.push({ s: f0.s, e: f0.s + 5 });
        }
        var beforeWrap = segSub(segs, occ);
        if (beforeWrap.length) {
          var lastC = beforeWrap[beforeWrap.length - 1];
          if (lastC.e - lastC.s >= 30) {
            mk(day, { phase: '숙달', kind: 'wrap', s: lastC.e - 10, e: lastC.e, title: '하루 마무리 10분', sub: '오늘의 2번·3번만 눈 감고 꺼내기 — 잠들기 전', detail: wrapDetail(ctx) });
            occ.push({ s: lastC.e - 10, e: lastC.e });
          }
        }
        var rest = segSub(segs, occ);
        bandsForSegments(rest).forEach(function (bd) {
          var L = bd.e - bd.s;
          /* v6 — 밴드 최소 길이 30분: 30~39분 조각에도 1칸(개념 또는 누적 복습) 배치 */
          if (L < 30) return;
          var n = clampInt(Math.ceil(L / 150), 1, 3);
          if (L < 70) n = 1;
          var gap = restMin;
          var T = Math.floor((L - (n - 1) * gap) / n);
          if (T < 30) { n = 1; T = L; gap = 0; }
          var cur = bd.s;
          for (var k = 0; k < n; k++) {
            sessions.push({ di: di, day: day, ko: bd.ko, after22: !!bd.after22, s: cur, e: cur + T, T: T, extra: null });
            cur += T + gap;
          }
        });
      });

      /* 과목·세부 영역 순환 배정 */
      sessions.forEach(function (sess) {
        sess.sj = nextSubject();
        sess.area = nextArea(sess.sj);
      });
      /* v6 — 보강 칸 후보 기준 T>=80 (표준 일과 오전·야간·짧은 하루에도 보강 칸이 살아남게) */
      var eligible = sessions.filter(function (sess) { return sess.T >= 80; });
      eligible.sort(function (a, b) { return (b.T - a.T) || (a.di - b.di) || (a.s - b.s); });
      if (eligible.length && extras.length) {
        var used = {};
        extras.forEach(function (ex, ei) {
          var pos = Math.floor((ei + 0.5) * eligible.length / extras.length);
          pos = Math.min(eligible.length - 1, pos);
          while (used[pos] && pos < eligible.length - 1) pos++;
          if (used[pos]) return;
          used[pos] = true;
          eligible[pos].extra = ex;
        });
      }
      sessions.forEach(function (sess) { emitSession(sess); });
    }

    function emitSession(sess) {
      var day = sess.day, sj = sess.sj, area = sess.area, T = sess.T, ko = sess.ko;
      var tier = sj.tier || 'mid';
      var bk = bookFor(p, sj), lc = lectureFor(p, sj);
      var labelTxt = sj.label + (area ? '(' + area + ')' : '');
      var classDur, taskDur = 0, checkDur = 0;
      if (T < 55) { classDur = T; }
      else {
        /* 성적대별 비율: 기초권 공략↑(수업·개념 비중 큼) / 상위권 개념↓·숙달↑·유지 최소화 */
        var ratio = tier === 'basic' ? 0.56 : tier === 'top' ? 0.36 : 0.45;
        classDur = clampInt(T * ratio, 20, tier === 'basic' ? 60 : 50);
        var rest1 = T - classDur - restMin;
        /* v6 — 상위권도 T>=100이면 5분 고난도 오답·실수 체크 허용 · T>=80(오전·야간)에도 5분 인출 점검 배치 */
        if (tier === 'top') {
          if (T >= 100 && rest1 >= 60 && topYuUsed < 3) { checkDur = 5; topYuUsed++; }
          else if (T >= 120 && rest1 >= 70 && topYuUsed < 3) { checkDur = 10; topYuUsed++; }
        } else if (T >= 120 && rest1 >= 70) checkDur = 10;
        else if (T >= 80 && rest1 >= 40) checkDur = 5;
        taskDur = rest1 - (checkDur ? checkDur + restMin : 0);
        if (taskDur < 25) { if (checkDur && tier === 'top') topYuUsed = Math.max(0, topYuUsed - 1); checkDur = 0; taskDur = rest1; }
      }
      var ex = sess.extra, exDur = 0;
      if (ex) {
        exDur = ex.phase === '유지' ? 10 : 15;
        /* v3 — T>=85 짧은 세션에서도 보강 칸이 버려지지 않게 수업 칸을 20분까지 줄여 자리 확보 */
        if (taskDur - exDur - restMin < 25) {
          var cut = Math.min(25 - (taskDur - exDur - restMin), Math.max(0, classDur - 20));
          if (cut > 0) { classDur -= cut; taskDur += cut; }
        }
        if (taskDur - exDur - restMin < 25) { ex = null; exDur = 0; }
        else taskDur -= exDur + restMin;
      }
      /* v6 — 이중 감산 제거: 더 보수적인 값 하나만 (기초권 0.7 · 집중 낮음 0.625 → 둘 다면 0.625) */
      var volScale = Math.min(ctx.lowFocus ? 0.625 : 1, tier === 'basic' ? 0.7 : 1);
      var cur = sess.s;
      var parts = [];
      var itemLine = itemsSubLine(sj);
      if (itemLine) parts.push(itemLine);
      if (!itemLine) { if (bk) parts.push('교재 ' + bk.title); if (lc) parts.push('인강 ' + lc.title); }
      mk(day, {
        phase: '공략', kind: 'class', s: cur, e: cur + classDur, subject: sj.label, area: area, cap: true,
        title: ko + ' · ' + labelTxt + ' — 개념·인강',
        sub: parts.length ? parts.join(' · ') : '오늘 진도 — 예습 질문 1개는 수업에서 답 찾기',
        detail: (tierNote(tier) ? tierNote(tier) + ' ' : '') + classDetail(ctx.type)
      });
      cur += classDur + restMin;
      if (ex) {
        var exObj = ex.phase === '공략' ? gongExtra(ex.idx, sj, ctx, p) : ex.phase === '숙달' ? sukExtra(ex.idx, sj, ctx) : yuExtra(ex.idx);
        mk(day, { phase: ex.phase, kind: 'extra', s: cur, e: cur + exDur, subject: sj.label, area: area, cap: true, title: ko + ' · ' + exObj.t, sub: exObj.sub, detail: exObj.d });
        cur += exDur + restMin;
      }
      if (taskDur > 0) {
        var vol = taskVolume(sj.base, focusBase, taskDur, volScale, sj.label);
        mk(day, {
          phase: '숙달', kind: 'task', s: cur, e: cur + taskDur, subject: sj.label, area: area, cap: true,
          volTask: true, koLabel: ko,
          title: ko + ' · ' + sj.label + (area ? ' ' + area : '') + ' — ' + taskWord(tier) + ' ' + vol,
          sub: bk ? ('쪽·문항 기준: ' + bk.title) : '시간이 아니라 쪽·문항으로 적기',
          detail: taskDetail(tier, ctx)
        });
        cur += taskDur + restMin;
      }
      if (checkDur > 0) {
        var isTopCheck = (tier === 'top');
        mk(day, {
          phase: '유지', kind: 'check', s: cur, e: cur + checkDur, subject: sj.label, area: area, cap: true,
          title: ko + ' · ' + sj.label + (isTopCheck ? ' — 고난도 오답·실수 체크 ' + checkDur + '분 (감각 유지)' : ' — 오답·인출 점검 ' + checkDur + '분'),
          sub: isTopCheck ? '실전에서 틀린 것만 ' + checkDur + '분 점검 · 맞히면 1번 감각 유지' : '오늘 틀린 것 3개만 다시 풀기 · 1번은 10초 꺼내기',
          detail: isTopCheck ? '상위권 유지 점검 — 실전·모의고사에서 틀린 것만 ' + checkDur + '분 동안 다시 보고, 10초 안에 떠오르면 1번 감각 유지·아니면 2번으로 내린다.' : '오늘 틀린 문제 3개만 골라 다시 풀고, 책 덮고 10초 안에 나오면 1번·아니면 2번으로 표시한다.'
        });
        cur += checkDur;
      }
    }

    /* ─────────── 요일별 과목 집중형 ─────────── */
    function buildDaily() {
      var availIdx = [], pool = [];
      days.forEach(function (day, di) {
        if (freeSegmentsForDay(p, day.key).length) { availIdx.push(di); if (di !== 6) pool.push(di); }
      });
      if (!pool.length) pool = availIdx.slice();
      /* v6 — 6일 중 최소 5일은 모든 과목 1회씩 보장(굶주림 차단) · 남는 날만 최고 가중치 과목에 추가 배정 */
      var daySubj = {};
      var byWeight = subj.slice().sort(function (a, b) { return (b.weight - a.weight) || 0; });
      var coverOrder = [];
      priQueue.forEach(function (lbl) { byWeight.forEach(function (s) { if (s.label === lbl && coverOrder.indexOf(s) < 0) coverOrder.push(s); }); });
      byWeight.forEach(function (s) { if (coverOrder.indexOf(s) < 0) coverOrder.push(s); });
      var topSubj = byWeight[0] || subj[0];
      pool.forEach(function (di, k) {
        daySubj[di] = (k < coverOrder.length) ? coverOrder[k] : topSubj;
      });
      var extrasByDay = {};
      if (pool.length) {
        extras.forEach(function (ex) {
          var idx = ex.phase === '공략' ? pool[(0 + 2 * ex.idx) % pool.length]
            : ex.phase === '숙달' ? pool[(1 + ex.idx) % pool.length]
              : pool[(2 + 2 * ex.idx) % pool.length];
          (extrasByDay[idx] = extrasByDay[idx] || []).push(ex);
        });
      }
      days.forEach(function (day, di) {
        addFixed(day);
        var segs = freeSegmentsForDay(p, day.key);
        if (!segs.length) return;
        if (di === 6) { dailySunday(day, segs); return; }
        dailyWeekday(day, di, segs, extrasByDay[di] || [], daySubj[di]);
      });
    }

    function dailyWeekday(day, di, segs, exs, sjOverride) {
      var sj = sjOverride || nextSubject();
      var area = nextArea(sj);
      var bk = bookFor(p, sj), lc = lectureFor(p, sj);
      var labelTxt = sj.label + (area ? '(' + area + ')' : '');
      var seg0 = segs[0];
      var cur = seg0.s;
      if (seg0.e - seg0.s >= 40) {
        mk(day, {
          phase: '공략', kind: 'preview', s: cur, e: cur + 5, subject: sj.label, area: area,
          title: '예습 5분 — 공략 준비(밑줄·한 줄) · ' + labelTxt, sub: '오늘 수업 전 준비 — 모르는 곳 밑줄 + ‘이거 왜 그렇지?’ 한 줄',
          detail: previewDetail(sj.base) + ((di === 0 && ctx.blocked) ? '<br><b>지난주 막힌 단원:</b> ‘' + esc(ctx.blocked) + '’도 함께 훑어 3번 표시.' : '')
        });
        cur += 5 + restMin;
      }
      var tier = sj.tier || 'mid';
      var room = seg0.e - cur;
      var classDur = clampInt(Math.min(tier === 'basic' ? 60 : tier === 'top' ? 40 : 50, room - 5), 25, tier === 'basic' ? 60 : 50);
      if (room < 35) classDur = Math.max(15, room - 5);
      var parts = [];
      var itemLine = itemsSubLine(sj);
      if (itemLine) parts.push(itemLine);
      if (!itemLine) { if (bk) parts.push('교재 ' + bk.title); if (lc) parts.push('인강 ' + lc.title); }
      mk(day, {
        phase: '공략', kind: 'class', s: cur, e: cur + classDur, subject: sj.label, area: area, cap: true,
        title: '본수업 · 인강 — ' + labelTxt,
        sub: parts.length ? parts.join(' · ') : '오늘 진도 — 예습 질문 1개는 수업에서 답 찾기',
        detail: (tierNote(tier) ? tierNote(tier) + ' ' : '') + classDetail(ctx.type)
      });
      cur += classDur + restMin;
      if (tier === 'top' && topYuUsed < 3 && seg0.e - cur >= 30) {
        mk(day, {
          phase: '유지', kind: 'check', s: cur, e: cur + 10, subject: sj.label, area: area, cap: true,
          title: '유지 10분 (실전 오답 점검) · ' + sj.label,
          sub: '실전에서 틀린 것만 10분 점검 · 맞히면 1번 유지',
          detail: '상위권 유지 점검 — 실전·모의고사에서 틀린 것만 10분 동안 다시 보고, 10초 안에 떠오르면 1번 유지·아니면 2번으로 내린다.'
        });
        topYuUsed++;
        cur += 10 + restMin;
      }

      var pendingEx = exs.slice();
      function placeExtras(seg, c, reserve) {
        var guard = 0;
        while (pendingEx.length && guard++ < 6) {
          var ex = pendingEx[0];
          var dur = ex.phase === '유지' ? 10 : 15;
          if (c + dur > seg.e - reserve) break;
          var exObj = ex.phase === '공략' ? gongExtra(ex.idx, sj, ctx, p) : ex.phase === '숙달' ? sukExtra(ex.idx, sj, ctx) : yuExtra(ex.idx);
          mk(day, { phase: ex.phase, kind: 'extra', s: c, e: c + dur, subject: sj.label, area: area, cap: true, title: exObj.t, sub: exObj.sub, detail: exObj.d });
          pendingEx.shift();
          c += dur + restMin;
        }
        return c;
      }
      var taskNo = 0;
      function placeTask(seg, c) {
        var stop = seg.e - 10 - restMin;   /* 마지막 10분은 하루 마무리 · 그 앞 restMin은 ☕ 휴식 */
        var rem = stop - c;
        var guard = 0;
        while (rem >= 25 && guard++ < 10) {
          var dur = rem > 100 ? 90 : rem;
          var vol = taskVolume(sj.base, focusBase, dur, Math.min(ctx.lowFocus ? 0.625 : 1, tier === 'basic' ? 0.7 : 1), sj.label);
          mk(day, {
            phase: '숙달', kind: 'task', s: c, e: c + dur, subject: sj.label, area: area, cap: true, volTask: true,
            title: (taskNo === 0 ? taskWord(tier) + ' — ' : taskWord(tier) + '(이어서) — ') + sj.label + (area ? ' ' + area : '') + ' · ' + vol,
            sub: bk ? ('쪽·문항 기준: ' + bk.title) : '시간이 아니라 쪽·문항으로 적기',
            detail: taskDetail(tier, ctx)
          });
          taskNo++;
          c += dur + restMin;
          rem = stop - c;
        }
        return c;
      }
      cur = placeExtras(seg0, cur, 45);
      cur = placeTask(seg0, cur);
      for (var k = 1; k < segs.length; k++) {
        var sg = segs[k];
        if (sg.after22) {
          var aDur = Math.min(60, sg.e - sg.s);
          if (aDur >= 25) {
            mk(day, {
              phase: '숙달', kind: 'task', s: sg.s, e: sg.s + aDur, subject: sj.label, area: area, cap: true,
              title: '22시 이후 추가 · ' + sj.label + ' — 오늘의 2번·3번 오답 다시 풀기 ' + aDur + '분',
              sub: bk ? ('쪽·문항 기준: ' + bk.title) : '오답 노트 기준',
              detail: '22시 이후 추가 학습 — 오늘 틀린 것 3개만 다시 풀고 1·2·3번을 다시 표시한다. 무리하면 30분에서 끊는다.'
            });
          }
          continue;
        }
        if (sg.e - sg.s < 30) continue;
        cur = placeExtras(sg, sg.s, 40);
        placeTask(sg, cur);
      }
      var lastSeg = segs[segs.length - 1];
      var wrapSeg = lastSeg;
      if (lastSeg.after22 && segs.length > 1) wrapSeg = segs[segs.length - 2];
      mk(day, { phase: '숙달', kind: 'wrap', s: wrapSeg.e - 10, e: wrapSeg.e, title: '하루 마무리 10분', sub: '오늘의 2번·3번만 눈 감고 꺼내기 — 잠들기 전', detail: wrapDetail(ctx) });
    }

    /* v2.4 — 일요일 ‘보충 & 주간 복습 데이’ (멀티과목형·요일별형 공통)
       신규 과목 과제는 넣지 않고 ① 주간 2번·3번 총복습 ② 다음 주 계획 ③ 밀린 공부 여유 칸 ④ 주간 보충(오답·2·3번) 만 배치한다.
       v3 — 주간 보충은 180분까지만 미리 채워 이월된 ‘최종 해야 할 일’ 자리를 남긴다.
       월~토에서 밀려 온 ‘최종 해야 할 일’과 🔁 누적 5분은 그날 카드에 자동으로 붙는다. */
    function sundayRecapBlocks(day, segs, occ) {
      var g0 = segs[0];
      var wDur = Math.min(90, g0.e - g0.s);
      if (wDur >= 30) {
        mk(day, {
          phase: '숙달', kind: 'weekly', s: g0.s, e: g0.s + wDur,
          title: '주간 2번·3번 총복습 ' + wDur + '분', sub: '과목 섞어 30분×3 · 책 덮고 꺼내기',
          detail: '10분: 월~토의 2번·3번을 과목별 한 장에 모으기 → 20분×과목: 책 덮고 꺼내기(1번은 가볍게 섞기) → 10분: 틀린 것은 3번으로 내리고 맞힌 것은 번호 올리기.'
        });
        occ.push({ s: g0.s, e: g0.s + wDur });
        var pS = g0.s + wDur + restMin;
        if (g0.e - pS >= 5) {
          var pE = Math.min(pS + 10, g0.e);
          mk(day, { phase: '계획', kind: 'plan', s: pS, e: pE, title: '다음 주 계획 10분', sub: '분량·시각·장소 + 밀린 공부 여유 칸 확인', detail: '다음 주 분량은 이번 주 실제 분량 ±20% 안으로. 탭 3의 ‘일요일 주간 평가’에서 3줄 요약을 남긴다.' });
          occ.push({ s: pS, e: pE });
        }
      }
      var rest0 = segSub(segs, occ);
      if (rest0.length) {
        var lc = rest0[rest0.length - 1];
        if (lc.e - lc.s >= 40) {
          var bDur = Math.min(60, lc.e - lc.s);
          mk(day, { phase: '버퍼', kind: 'buffer', s: lc.e - bDur, e: lc.e, title: '밀린 공부 여유 칸 (' + bDur + '분)', sub: '이월·밀린 2번·3번·오답용 — 미리 채우지 않기', detail: '밀린 것(이월된 최종 해야 할 일 포함)이 있으면 이 칸에서만 처리한다. 밀린 것을 몰아치지 않도록 미리 비워 둔 여유 칸이다.' });
          occ.push({ s: lc.e - bDur, e: lc.e });
        }
      }
      var recapTitles = ['주간 보충 — 오답·2번·3번 다시 풀기', '주간 보충 — 밀린 과제·오답 이어서 풀기', '주간 복습 — 2번·3번 책 덮고 꺼내기', '주간 복습 — 교차 연습·실전 점검', '주간 보충 — 남은 오답 마무리'];
      /* v6 — 일요일 이월(상한 50%·최대 2건)을 먼저 자리 잡게 하고, 주간 보충은 남은 예산만 사용 */
      var carryReserve = 0;
      if (st.week && st.week.startDate === opts.startDate && Array.isArray(st.week.carry)) {
        var sunSegs0 = freeSegmentsForDay(p, 'sun');
        var sunAvail0 = sunSegs0.reduce(function (a, g) { return a + (g.e - g.s); }, 0);
        var cap0 = Math.floor(sunAvail0 * 0.5), used0 = 0, cnt0 = 0;
        st.week.carry.forEach(function (c) {
          if (!c || c.status !== 'pending' || c.day !== 'sun') return;
          var m0 = Number(c.minutes) || 0;
          if (cnt0 < 2 && used0 + m0 <= cap0) { used0 += m0; cnt0++; }
        });
        carryReserve = used0;
      }
      var recapIdx = 0, recapBudget = Math.max(0, 180 - carryReserve);   /* v3 — 일요일을 미리 꽉 채우지 않아 이월분 자리를 남김 */
      segSub(segs, occ).forEach(function (sg) {
        var c = sg.s, guard = 0;
        while (sg.e - c >= 25 && guard++ < 8 && recapBudget >= 25) {
          var dur = Math.min(90, sg.e - c, recapBudget);
          if (dur < 25) break;
          var rt = recapTitles[Math.min(recapIdx++, recapTitles.length - 1)];
          mk(day, { phase: '숙달', kind: 'recap', s: c, e: c + dur, title: rt + ' ' + dur + '분', sub: '월~토에서 밀린 것·틀린 것만 — 새 과제는 넣지 않아요', detail: '주간 총복습에서 남은 2번·3번과 밀린 오답을 다시 풀고 번호를 올린다. 새 진도는 월요일부터.' });
          recapBudget -= dur;
          c += dur + restMin;
        }
      });
    }

    function dailySunday(day, segs) {
      sundayRecapBlocks(day, segs, []);
    }
  }

  /* ══════════════════════════════════════════════════════
     집계 · 조정 판정 · 적정 분량
     ══════════════════════════════════════════════════════ */
  function computeStats(week) {
    var s = {
      total: 0, done: 0, fixed: 0, breaks: 0,
      byPhase: { '공략': { t: 0, d: 0 }, '숙달': { t: 0, d: 0 }, '유지': { t: 0, d: 0 } },
      states: { 1: 0, 2: 0, 3: 0 }, none: 0,
      wrapDone: 0, wrapTotal: 0, weeklyDone: false, bufferDone: false
    };
    week.days.forEach(function (day) {
      day.blocks.forEach(function (b) {
        if (b.kind === 'fixed') { s.fixed++; return; }
        if (b.kind === 'break') { s.breaks++; return; }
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
    var t = 0, d = 0;
    day.blocks.forEach(function (b) { if (b.kind === 'fixed' || b.kind === 'break') return; t++; if (b.done) d++; });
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
  function findBlockDay(id) {
    if (!state.week) return null;
    for (var i = 0; i < state.week.days.length; i++) {
      var d = state.week.days[i];
      for (var j = 0; j < d.blocks.length; j++) if (d.blocks[j].id === id) return d;
    }
    return null;
  }

  /* ══════════════════════════════════════════════════════
     v2.4 — 매일 계획 수정 · 자동 이월(↩ 이월 · 일요일 최종 해야 할 일)
     · 오늘 못 함(내일로 미루기) → 빠진 분량을 다음 날로 자동 이월(↩ 이월 태그)
     · 다음 날에도 못 하면 목→금→토→일요일 ‘최종 해야 할 일’까지 계속 넘어간다
     · 시간·분량 수정으로 줄인 만큼도 다음 날로 이월되고, 기준을 벗어나면 노란 안내 1줄 + 되돌리기
     ══════════════════════════════════════════════════════ */
  var openCarry = {};
  var editBlockId = null;
  var editCarryId = null;
  function weekCarryList() {
    if (!state.week) return [];
    if (!Array.isArray(state.week.carry)) state.week.carry = [];
    return state.week.carry;
  }
  function carryPending(dayKey) {
    return weekCarryList().filter(function (c) { return c && c.status === 'pending' && (dayKey == null || c.day === dayKey); });
  }
  function carryTotals() {
    var out = { n: 0, mins: 0, sun: 0, sunMins: 0 };
    carryPending().forEach(function (c) {
      out.n++; out.mins += Number(c.minutes) || 0;
      if (c.day === 'sun') { out.sun++; out.sunMins += Number(c.minutes) || 0; }
    });
    return out;
  }
  /* v6 — 일요일 이월 상한: 가용 시간 50% · 최대 2건까지만 자동 배치, 나머지는 초과분(overflow)으로 */
  function sundayAvailMin() {
    if (!state.profile) return 0;
    return freeSegmentsForDay(state.profile, 'sun').reduce(function (a, g) { return a + (g.e - g.s); }, 0);
  }
  function sunCarrySplitFor(carry, profile) {
    var items = (Array.isArray(carry) ? carry : []).filter(function (c) { return c && c.status === 'pending' && c.day === 'sun'; });
    var avail = profile ? freeSegmentsForDay(profile, 'sun').reduce(function (a, g) { return a + (g.e - g.s); }, 0) : 0;
    var capMin = Math.floor(avail * 0.5);
    var active = [], overflow = [], used = 0;
    items.forEach(function (c) {
      var m = Number(c.minutes) || 0;
      if (active.length < 2 && (used + m <= capMin || (active.length === 0 && capMin > 0))) { active.push(c); used += m; }
      else overflow.push(c);
    });
    return { active: active, overflow: overflow, capMin: capMin, used: used, total: items.length };
  }
  function sunCarrySplit() {
    return sunCarrySplitFor(state.week ? state.week.carry : [], state.profile);
  }
  function clearSundayOverflow() {
    var sp = sunCarrySplit();
    if (!sp.overflow.length) return 0;
    var n = sp.overflow.length, mins = 0;
    sp.overflow.forEach(function (c) { mins += Number(c.minutes) || 0; carryRemove(c.id); });
    showToast('🧹 이번 주 미완료 ' + n + '건(' + mins + '분)을 비웠어요 — 새 주는 가볍게 다시 설계해요.');
    return n;
  }
  function carryFind(id) {
    var arr = weekCarryList();
    for (var i = 0; i < arr.length; i++) if (arr[i].id === id) return arr[i];
    return null;
  }
  function carryRemove(id) {
    var arr = weekCarryList();
    for (var i = arr.length - 1; i >= 0; i--) if (arr[i].id === id) arr.splice(i, 1);
  }
  function carryShortTitle(b) {
    var t = String(b.title || '');
    t = t.replace(/^(월|화|수|목|금|토|일|오전|오후|야간|집중)\s*·\s*/, '');
    t = t.replace(/^22시 이후 추가\s*·\s*/, '');
    if (b.subject) {
      var pfx = new RegExp('^' + rqEscRe(b.subject) + '\\s+');
      var stripped = t.replace(pfx, '');
      if (stripped !== t && stripped && !/^[—\-·]/.test(stripped)) t = stripped;
    }
    return t.trim();
  }
  /* 이월 카드 제목 — 과목이 이미 제목 앞에 있으면 과목을 두 번 쓰지 않는다 */
  function carryHead(c) {
    var t = String(c.title || '');
    if (c.subject && t.indexOf(c.subject) === 0) return t;
    return (c.subject ? c.subject + ' · ' : '') + t;
  }
  /* 일요일 최종 카드 — 과목·영역을 따로 보여 주므로 제목 앞의 영역 이름은 뺀다 */
  function carryFinalTitle(c) {
    var t = String(c.title || '');
    if (c.area) {
      var pfx = new RegExp('^' + rqEscRe(c.area) + '\\s*—\\s*');
      t = t.replace(pfx, '');
    }
    return t;
  }
  function carryNewId() {
    return 'c' + Date.now().toString(36) + Math.floor(Math.random() * 46656).toString(36);
  }
  function carryAddFromBlock(b, srcDayKey, minutes, why) {
    var list = weekCarryList();
    var target = (srcDayKey === 'sun') ? 'sun' : nextDayKey(srcDayKey);
    var item = {
      id: carryNewId(), srcId: b.id, srcDay: srcDayKey, day: target,
      subject: b.subject || null, area: b.area || null, phase: b.phase || '', kind: b.kind || '',
      title: carryShortTitle(b), sub: stripTags(b.sub || ''),
      minutes: Math.max(1, Math.round(minutes)), origMinutes: Math.max(1, Math.round(minutes)),
      state: b.state != null ? b.state : null, why: why || 'defer',
      status: 'pending', moved: 1, createdAt: new Date().toISOString()
    };
    list.push(item);
    return item;
  }
  function deferBlock(b, day) {
    if (!b || !day) return;
    if (day.key === 'sun') { showToast('일요일은 마지막 날이에요 — 최종 해야 할 일은 오늘 꼭 끝내요!'); return; }
    if (b.deferred) { showToast('이미 내일로 미뤄 두었어요.'); return; }
    var mins = b.endMin - b.startMin;
    if (mins <= 0) return;
    var item = carryAddFromBlock(b, day.key, mins, 'defer');
    b.deferred = true; b.deferTo = item.day; b.carryId = item.id; b.done = false;
    var t = carryTotals();
    if (item.day === 'sun') {
      var osp = sunCarrySplit();
      showToast('🔴 토요일까지 못 끝내 일요일 ‘최종 해야 할 일’에 담았어요 — ' + (b.subject ? b.subject + ' ' : '') + mins + '분' +
        (osp.overflow.length ? (' · 일요일 상한(가용 시간 50%·최대 2건)을 넘은 ' + osp.overflow.length + '건은 [이번 주 미완료 비우고 새 주 시작]으로 비울 수 있어요.') : (' (이월 남음 ' + t.n + '건 · ' + t.mins + '분)')));
    } else showToast('↩ 이월 — ' + (b.subject ? b.subject + ' ' : '') + mins + '분이 ' + DAY_KO[item.day] + '요일로 넘어갔어요 (이월 남음 ' + t.n + '건 · ' + t.mins + '분)');
  }
  function undeferBlock(b) {
    if (!b || !b.deferred) return;
    if (b.carryId) {
      var c = carryFind(b.carryId);
      if (c && c.status === 'pending') carryRemove(c.id);
    }
    b.deferred = false; delete b.deferTo; delete b.carryId;
    showToast('오늘 계획으로 되돌렸어요 — ' + carryShortTitle(b));
  }
  function carryDone(cid) {
    var c = carryFind(cid);
    if (!c || c.status !== 'pending') return;
    c.status = 'done'; c.doneAt = new Date().toISOString();
    delete openCarry[cid];
    var src = findBlock(c.srcId);
    if (src) src.carryDone = true;
    var t = carryTotals();
    showToast('✅ 이월 완료! ' + carryHead(c) + ' ' + c.minutes + '분 — ' + (t.n ? ('이월 남음 ' + t.n + '건 · ' + t.mins + '분') : '이월 남음 모두 해제!'));
  }
  function carryDefer(cid) {
    var c = carryFind(cid);
    if (!c || c.status !== 'pending') return;
    if (c.day === 'sun') { showToast('일요일 ‘최종 해야 할 일’은 더 미룰 수 없어요 — 오늘 꼭 끝내요!'); return; }
    var next = nextDayKey(c.day);
    c.day = next; c.moved = (c.moved || 1) + 1;
    delete openCarry[cid];
    var t = carryTotals();
    if (next === 'sun') {
      var osp2 = sunCarrySplit();
      showToast('🔴 토요일까지 못 끝내 일요일 ‘최종 해야 할 일’로 모았어요 — ' + carryHead(c) + ' ' + c.minutes + '분' +
        (osp2.overflow.length ? (' · 일요일 상한을 넘은 ' + osp2.overflow.length + '건은 비우기 버튼으로 정리할 수 있어요.') : (' (이월 남음 ' + t.n + '건 · ' + t.mins + '분)')));
    }
    else showToast('↩ 이월 — ' + carryHead(c) + ' ' + c.minutes + '분이 ' + DAY_KO[next] + '요일로 넘어갔어요 (이월 남음 ' + t.n + '건 · ' + t.mins + '분)');
  }
  /* 시간·분량 수정 — 기준 4가지에서 벗어난 부분만 노란 안내 1줄로 (막지 않는다) */
  function blockEditWarnings(day, b, prevEnd, newEnd, lost) {
    var warns = [];
    var durNew = newEnd - b.startMin, durOld = prevEnd - b.startMin;
    var others = (day.blocks || []).filter(function (x) { return x !== b && x.kind !== 'break'; });
    var fixedHit = others.filter(function (x) { return x.kind === 'fixed' && x.startMin < newEnd && x.endMin > b.startMin; });
    if (fixedHit.length) warns.push('고정 일정 ‘' + stripTags(fixedHit[0].title).replace(/^🔒\s*/, '') + '’과 겹쳐요');
    var nexts = (day.blocks || []).filter(function (x) { return x !== b && x.kind !== 'fixed' && x.startMin >= prevEnd - 1 && x.startMin < newEnd + 30; }).sort(function (p, q) { return p.startMin - q.startMin; });
    var nx = nexts.length ? nexts[0] : null;
    if (nx && !(fixedHit.length && nx.startMin >= fixedHit[0].endMin)) {
      var gap = nx.startMin - newEnd;
      if (newEnd > nx.startMin) {
        if (nx.kind === 'break') warns.push('☕ 휴식 빠짐 — ' + nx.range + ' 휴식 시간과 겹쳐요');
        else warns.push('휴식 빠짐 — 다음 일정(' + nx.time + ')과 겹쳐요');
      } else if (gap < 5 && nx.kind !== 'break') {
        warns.push('휴식 빠짐 — 다음 일정과 사이가 ' + Math.max(0, gap) + '분뿐이에요');
      }
    }
    if (lost > 0) warns.push('주간 분량 ' + lost + '분 감소 — ' + (b.deferred ? '이미 이월됨' : (day.key === 'sun' ? '일요일 최종 해야 할 일' : DAY_KO[nextDayKey(day.key)] + '요일')) + '로 이월');
    if (durNew < 5) warns.push('누적 5분 빠짐 — 5분 미만이면 누적 5분 복습이 사라져요');
    else if (durNew !== durOld && (day.blocks || []).filter(function (x) { return x !== b && PHASES.indexOf(x.phase) >= 0; }).length === 0) warns.push('누적 5분 빠짐 — 이 날 학습 칸이 이거 하나뿐이에요');
    return warns;
  }
  function applyBlockEdit(b, day, newMin) {
    if (!b || !day) return;
    newMin = clampInt(Number(newMin) || 0, 1, 300);
    var prevEnd = b.endMin, prevStart = b.startMin;
    /* v6 — 고정 일정과 겹치면 적용 차단 대신 고정 일정 앞에서 자동으로 잘라 저장 */
    var fHit = (day.blocks || []).filter(function (x) { return x !== b && x.kind === 'fixed' && x.startMin < prevStart + newMin && x.endMin > prevStart; }).sort(function (p, q) { return p.startMin - q.startMin; })[0];
    var autoCut = false;
    if (fHit) {
      var room = fHit.startMin - prevStart;
      if (room < 1) { showToast('고정 일정과 겹쳐 이 칸의 시간은 바꿀 수 없어요.'); return; }
      if (newMin > room) { newMin = room; autoCut = true; }
    }
    var oldMin = prevEnd - prevStart;
    var lost = oldMin - newMin;
    var prev = { endMin: prevEnd, carryIds: [] };
    if (lost > 0) {
      if (b.deferred) {
        /* 이미 내일로 넘긴 항목이면 연결된 이월 항목의 분량도 맞춰 줄인다 */
        var cc = b.carryId ? carryFind(b.carryId) : null;
        if (cc && cc.status === 'pending') { cc.minutes = newMin; cc.origMinutes = Math.max(cc.origMinutes || newMin, newMin); }
      } else {
        var item = carryAddFromBlock(b, day.key, lost, 'trim');
        prev.carryIds.push(item.id);
        b.editCarryId = item.id;
      }
    }
    b.endMin = prevStart + newMin;
    b.range = fmtClock(prevStart) + '–' + fmtClock(b.endMin);
    var warns = blockEditWarnings(day, b, prevEnd, b.endMin, lost);
    b.editWarn = (autoCut ? ('고정 일정 앞에서 ' + newMin + '분으로 자동 조정 · ') : '') + warns.join(' · ');
    b.editPrev = prev;
  }
  function undoBlockEdit(b) {
    if (!b || !b.editPrev) return;
    var pv = b.editPrev;
    (pv.carryIds || []).forEach(function (cid) {
      var c = carryFind(cid);
      if (c && c.status === 'pending') carryRemove(cid);
    });
    b.endMin = pv.endMin;
    b.range = fmtClock(b.startMin) + '–' + fmtClock(b.endMin);
    delete b.editPrev; delete b.editWarn; delete b.editCarryId;
    showToast('↩ 되돌렸어요 — ' + carryShortTitle(b) + ' ' + (b.endMin - b.startMin) + '분');
  }
  /* v3 — 최초 생성 시점의 원래 시간으로 복원 (여러 번 수정해도 origEndMin 유지) */
  function restoreBlockOrig(b) {
    if (!b) return;
    if (b.origEndMin == null) b.origEndMin = b.endMin;
    if (b.endMin === b.origEndMin) return;
    if (b.editCarryId) {
      var c = carryFind(b.editCarryId);
      if (c && c.status === 'pending') carryRemove(c.id);
    }
    b.endMin = b.origEndMin;
    b.range = fmtClock(b.startMin) + '–' + fmtClock(b.endMin);
    delete b.editPrev; delete b.editWarn; delete b.editCarryId;
    showToast('↩ 원래 시간으로 복원했어요 — ' + carryShortTitle(b) + ' ' + (b.endMin - b.startMin) + '분');
  }
  function applyCarryEdit(c, newMin) {
    if (!c) return;
    newMin = clampInt(Number(newMin) || 0, 1, 300);
    var prev = c.minutes;
    var lost = prev - newMin;
    c.prevMinutes = prev;
    c.minutes = newMin;
    var w = [];
    if (lost > 0) w.push('주간 분량 ' + lost + '분 감소');
    if (newMin < 5) w.push('누적 5분 빠짐 — 5분 미만이면 누적 5분 복습이 사라져요');
    c.editWarn = w.join(' · ');
  }
  function undoCarryEdit(c) {
    if (!c || c.prevMinutes == null) return;
    c.minutes = c.prevMinutes;
    delete c.prevMinutes; delete c.editWarn;
  }

  /* ══════════════════════════════════════════════════════
     🔁 누적 5분 — 1번 될 때까지 자동 누적 (2번 졸업 큐)
     · 학습 카드에서 2번·3번을 탭하면 state.reviewQueue에 등록/갱신
     · 같은 항목에서 1번을 탭하면 reviewQueue에서 자동 졸업(제거)
     · 매일 첫 학습 블록 전에 가장 오래 안 본 2·3번 최대 3개를 보여 주는 카드
     ══════════════════════════════════════════════════════ */
  var RQ_MAX = 3;
  var RQ_UNIT = {
    'class': '개념·인강', 'task': '숙달 과제', 'check': '오답·인출 점검', 'recap': '주간 보충',
    'preview': '예습 5분(공략 준비)', 'wrap': '하루 마무리 10분', 'weekly': '주간 2번·3번 총복습'
  };
  function rqEscRe(s) { return String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }
  function rqCleanTitle(b) {
    var t = String(b.title || '');
    t = t.replace(/^(월|화|수|목|금|토|일|오전|오후|야간|집중)\s*·\s*/, '');
    t = t.replace(/^22시 이후 추가\s*·\s*/, '');
    if (b.subject) t = t.replace(new RegExp('\\s*·\\s*' + rqEscRe(b.subject) + '\\s*$'), '');
    t = t.replace(/\s*\(\s*다른 과목\s*\)\s*$/, '');
    t = t.replace(/\s*\d+분\s*$/, '');
    return t.trim();
  }
  function rqUnitName(b) {
    if (RQ_UNIT[b.kind]) return RQ_UNIT[b.kind];
    return rqCleanTitle(b) || (b.phase ? b.phase + ' 보강' : '학습');
  }
  function rqKeyOf(b) {
    var kk = RQ_UNIT[b.kind] ? b.kind : (b.kind + ':' + rqUnitName(b));
    return [b.subject || '공통', b.area || '', kk].join('|');
  }
  function rqLabelOf(b) { return (b.subject || '공통') + (b.area ? ' ' + b.area : '') + ' · ' + rqUnitName(b); }
  function rqLabelE(e) { return (e.subject || '공통') + (e.area ? ' ' + e.area : '') + ' · ' + (e.title || ''); }
  function rqFindIndex(key) {
    var q = state.reviewQueue || [];
    for (var i = 0; i < q.length; i++) if (q[i].key === key) return i;
    return -1;
  }
  /* 카드의 1·2·3번 탭 → 큐 등록·갱신(2·3) / 자동 졸업(1) */
  function rqOnCardState(b, day) {
    if (!Array.isArray(state.reviewQueue)) state.reviewQueue = [];
    var q = state.reviewQueue, idx = rqFindIndex(rqKeyOf(b));
    if (b.state === 1) {
      if (idx >= 0) { q.splice(idx, 1); showToast('🎓 1번 졸업! ' + rqLabelOf(b) + ' — 누적 큐에서 뺐어요.'); }
      return;
    }
    if (b.state !== 2 && b.state !== 3) return;
    var now = new Date().toISOString();
    var date = (day && day.date) || isoDate(new Date());
    var item = {
      key: rqKeyOf(b), subject: b.subject || '공통', area: b.area || '', title: rqUnitName(b),
      phase: b.phase || '', state: b.state, lastDate: date, updatedAt: now
    };
    if (idx >= 0) { item.addedAt = q[idx].addedAt || now; q[idx] = item; }
    else { item.addedAt = now; q.push(item); }
    showToast('🔁 누적 큐에 담았어요 — ' + rqLabelOf(b) + ' ' + b.state + '번 (1번이 되면 자동 졸업)');
  }
  /* 가장 오래 안 본 순서(최근 표시일 오래된 순) */
  function rqSorted() {
    return (state.reviewQueue || []).slice().sort(function (a, b) {
      return String(a.lastDate || '').localeCompare(String(b.lastDate || '')) ||
        String(a.updatedAt || '').localeCompare(String(b.updatedAt || '')) ||
        String(a.key || '').localeCompare(String(b.key || ''));
    });
  }
  function rqTop() { return rqSorted().slice(0, RQ_MAX); }
  function rqGradByKey(key) {
    var q = state.reviewQueue || [], idx = rqFindIndex(key);
    if (idx < 0) return null;
    var e = q.splice(idx, 1)[0];
    showToast('🎓 1번 졸업! ' + rqLabelE(e) + ' — 누적 큐에서 뺐어요.');
    return e;
  }
  /* 아직 3번/2번 — 그대로 두고 다시 예약 (3번은 다음 날 · 2번은 3일 뒤) */
  function rqAgainByKey(key) {
    var q = state.reviewQueue || [], idx = rqFindIndex(key);
    if (idx < 0) return null;
    var e = q[idx], today = isoDate(new Date());
    var st = e.state === 3 ? 3 : 2;
    e.state = st;
    if (today > String(e.lastDate || '')) e.lastDate = today;   /* 오늘 다시 봤으니 다음 복습일이 오늘부터 다시 계산 */
    e.updatedAt = new Date().toISOString();
    v5LogReview(e, st, st, 'again');
    showToast(st === 3 ? ('아직 3번 — ' + rqLabelE(e) + ' 내일 다시 챙겨 드려요.') : ('아직 2번 — ' + rqLabelE(e) + ' 3일 뒤 다시 챙겨 드려요.'));
    return e;
  }
  /* v5.0 — 복습 항목 1줄: 밀림·오늘·예정 표시 + ✓ 복습 완료(원터치) + 아직 3번/2번 */
  function rqItemHTML(it) {
    var s = it.state === 3 ? 3 : 2;
    var stt = v5RqStatus(it);
    var dueTxt = mdLabel(stt.due);
    var rule = s === 3 ? '3번 처음 뚫기 · 다음 날 복습' : '2번 내 것 만들기 · 3일 간격';
    var when = stt.code === 'late' ? ('밀림 ' + stt.late + '일 · ' + dueTxt + ' 예정')
      : (stt.code === 'today' ? ('오늘 복습 · ' + dueTxt) : (stt.label + ' 예정 · ' + dueTxt));
    var goTxt = s === 3 ? '✓ 복습 완료 → 2번' : '✓ 복습 완료 → 1번 졸업';
    return '<li class="rq-item rq-' + stt.code + '" data-rq-key="' + esc(it.key) + '" data-rq-state="' + s + '" data-rq-due="' + esc(stt.due) + '" data-rq-code="' + stt.code + '">' +
      '<div class="rq-info">' +
        '<span class="rq-pill rq-pill-' + stt.code + '">' + esc(stt.label) + '</span>' +
        '<span class="rq-subj">' + esc(it.subject || '공통') + (it.area ? ' <em>' + esc(it.area) + '</em>' : '') + '</span>' +
        '<span class="rq-unit">' + esc(it.title || '') + '</span>' +
        '<span class="rq-meta"><span class="st-dot st-' + s + '">' + s + '</span>' + rule + ' · ' + esc(when) + '</span>' +
      '</div>' +
      '<div class="rq-btns">' +
        '<button type="button" class="rq-btn rq-go" data-act="rq-go" data-key="' + esc(it.key) + '">' + goTxt + '</button>' +
        '<button type="button" class="rq-btn rq-again" data-act="rq-again" data-key="' + esc(it.key) + '">' + (s === 3 ? '아직 3번' : '아직 2번') + '</button>' +
      '</div>' +
    '</li>';
  }
  /* v5.0 — 🔁 오늘 복습: 3·2·1 주기로 오늘 복습할 항목을 자동으로 모아 보기 (밀림 → 오늘 → 예정) */
  function rqCardHTML(day) {
    var lists = v5RqLists();
    var total = lists.total, dueN = lists.due.length, soonN = lists.soon.length;
    var body;
    if (!total) {
      body = '<p class="rq-empty">아직 쌓인 2·3번이 없어요 — 공부한 뒤 카드에서 <b>2번·3번</b>을 누르면 3번은 다음 날, 2번은 3일 뒤 자동으로 여기 모여요!</p>';
    } else {
      var dueTop = lists.due.slice(0, V5.RQ_DUE_MAX);
      var soonTop = lists.soon.slice(0, V5.RQ_SOON_MAX);
      body = '';
      if (dueTop.length) {
        body += '<ul class="rq-list rq-list-due">' + dueTop.map(function (x) { return rqItemHTML(x.it); }).join('') + '</ul>';
      } else {
        body += '<p class="rq-empty rq-empty-today">오늘 할 복습은 없어요 — 아래 예정 항목을 미리 해도 좋아요.</p>';
      }
      if (soonTop.length) {
        body += '<p class="rq-soon-head">예정 <b>' + soonN + '</b>개' + (soonN > soonTop.length ? ' (가까운 ' + soonTop.length + '개)' : '') + '</p>' +
          '<ul class="rq-list rq-list-soon">' + soonTop.map(function (x) { return rqItemHTML(x.it); }).join('') + '</ul>';
      }
      if (dueN > dueTop.length) body += '<p class="rq-foot">오늘·밀림 ' + dueN + '개 중 ' + dueTop.length + '개만 보여요.</p>';
    }
    return '<li class="rq-card" data-rq-day="' + esc(day.key) + '" data-rq-total="' + total + '" data-rq-due-count="' + dueN + '" data-rq-soon-count="' + soonN + '">' +
      '<div class="rq-head">' +
        '<strong class="rq-title">🔁 오늘 복습 — 3·2·1 자동 모아 보기</strong>' +
        '<span class="rq-time">오늘·밀림 ' + dueN + ' · 예정 ' + soonN + '</span>' +
      '</div>' +
      '<p class="rq-guide">3번(처음 뚫기)은 <b>다음 날</b> · 2번(내 것 만들기)은 <b>3일 뒤</b> · 1번(감각 유지)은 <b>일요일 점검</b>. 다 되면 <b>✓ 복습 완료</b> 한 번만 누르세요. <span class="rq-guide-sub">2번 → 1번 승급은 백지 테스트·오답 재풀이 통과 시에만!</span></p>' +
      body +
    '</li>';
  }

  /* ══════════════════════════════════════════════════════
     v5.0 — 단순 유지 · 3·2·1 복습 점검
     · 🎯 D-day + 목표 한 줄 (목표일 = profile.examDate · 목표 = profile.goal — localStorage 자동 저장)
     · 오늘 달성률 미니 바 (N/M 완료 · %) + 🔥 연속 기록 (그날 1칸 이상 완료한 날만 이어 셈 · 벌칙 없음)
     · 🔁 오늘 복습 — 3번(공략)=다음 날 · 2번(숙달)=3일 뒤 · 1번(유지)=일요일 점검 주기로 자동 모아 보기
       (밀림·오늘·예정 표시 · ✓ 복습 완료 한 번 → 3번은 2번으로 / 2번은 1번 졸업)
     · 📊 이번 주 321 복습 성적표 (완료율 · 3/2/1 복습 처리 건수 · 연속 기록 · 다음 주 우선 복습 대상)
     ══════════════════════════════════════════════════════ */
  var V5 = {
    K_DAILY: 'miraein-planner-daily-v1',        /* { 'YYYY-MM-DD': { done, total } } — 연속 기록용 날짜별 완료 칸 */
    K_RLOG: 'miraein-planner-review-log-v1',    /* [{ date, key, subject, area, title, from, to, action }] — 복습 처리 기록 */
    RQ_GAP: { 3: 1, 2: 3 },                     /* 3번 공략 → 다음 날(1일) · 2번 숙달 → 3일 뒤 · 1번 유지 → 주간(일요일) 점검 */
    RQ_DUE_MAX: 5,
    RQ_SOON_MAX: 2,
    LOG_MAX: 300,
    DAILY_KEEP_DAYS: 200
  };
  var tbGoalOpen = false;

  function v5ReadDaily() {
    var raw = cloudRead(V5.K_DAILY);
    if (!raw) return {};
    try { var o = JSON.parse(raw); return (o && typeof o === 'object' && !Array.isArray(o)) ? o : {}; } catch (e) { return {}; }
  }
  function v5WriteDaily(o) { cloudWrite(V5.K_DAILY, JSON.stringify(o)); }
  function v5ReadLog() {
    var raw = cloudRead(V5.K_RLOG);
    if (!raw) return [];
    try { var a = JSON.parse(raw); return Array.isArray(a) ? a : []; } catch (e) { return []; }
  }
  function v5WriteLog(a) { cloudWrite(V5.K_RLOG, JSON.stringify(a.slice(-V5.LOG_MAX))); }

  /* 이번 주 계획표의 날짜별 완료 칸을 연속 기록 저장소에 반영 (오늘·지난 날만) */
  function v5SyncDaily() {
    var hist = v5ReadDaily();
    if (!state.week || !state.week.days) return hist;
    var today = isoDate(new Date());
    var changed = false;
    state.week.days.forEach(function (d) {
      if (!d.date || d.date > today) return;
      var st = dayStat(d);
      if (!st.total) return;
      var cur = hist[d.date];
      if (st.done > 0 || d.date === today) {
        if (!cur || cur.done !== st.done || cur.total !== st.total) { hist[d.date] = { done: st.done, total: st.total }; changed = true; }
      }
    });
    if (changed) {
      var cut = addDays(today, -V5.DAILY_KEEP_DAYS);
      Object.keys(hist).forEach(function (k) { if (k < cut) delete hist[k]; });
      v5WriteDaily(hist);
    }
    return hist;
  }
  /* 🔥 연속 기록 — 그날 1칸 이상 완료하면 1일. 오늘 아직 덜 했어도 어제까지 이어진 기록은 그대로 보여 준다(끊김 문구 없음) */
  function v5Streak() {
    var hist = v5SyncDaily();
    function ok(d) { var h = hist[d]; return !!(h && Number(h.done) >= 1); }
    var today = isoDate(new Date());
    var d = ok(today) ? today : addDays(today, -1);
    var n = 0;
    while (ok(d)) { n++; d = addDays(d, -1); }
    return n;
  }

  /* 🎯 D-day + 목표 한 줄 */
  function v5Goal() {
    var p = state.profile || {};
    return { date: String(p.examDate || ''), goal: String(p.goal || '') };
  }
  function v5DaysLeft(iso) {
    if (!iso) return null;
    return Math.round((parseISO(iso) - parseISO(isoDate(new Date()))) / 86400000);
  }
  function v5DdayText() {
    var g = v5Goal();
    if (!g.date) return '';
    var d = v5DaysLeft(g.date);
    if (d > 0) return 'D-' + d;
    if (d === 0) return 'D-DAY';
    return 'D+' + Math.abs(d);
  }
  function v5SaveGoal(date, goal) {
    if (!state.profile) return;
    date = String(date || '').trim();
    if (date && !/^\d{4}-\d{2}-\d{2}$/.test(date)) date = '';
    goal = String(goal || '').trim().slice(0, 60);
    state.profile.examDate = date;
    state.profile.goal = goal;
    var fg = $('f-goal'); if (fg) fg.value = goal;
    saveState();
    tbGoalOpen = false;
    renderTab2();
    renderTab3();
    cloudNotify('체크갱신');
  }
  /* v6 — Plan B: 오늘 컨디션 난조 · 핵심 50%만 실행 */
  function planBDate() { return (typeof state.planB === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(state.planB)) ? state.planB : ''; }
  function planBActiveToday() { return planBDate() === isoDate(new Date()); }
  function planBInfo(day) {
    if (!planBActiveToday() || !day || day.date !== isoDate(new Date())) return null;
    var study = (day.blocks || []).filter(function (b) { return b.kind !== 'fixed' && b.kind !== 'break'; });
    if (!study.length) return null;
    var sorted = study.slice().sort(function (a, b) { return a.startMin - b.startMin; });
    var coreIds = [];
    sorted.forEach(function (b) {
      if (b.kind === 'preview' || b.kind === 'class' || b.kind === 'wrap' || b.kind === 'plan' || b.kind === 'weekly') coreIds.push(b.id);
    });
    var firstTask = sorted.filter(function (b) { return b.kind === 'task'; })[0];
    if (firstTask && coreIds.indexOf(firstTask.id) < 0) coreIds.push(firstTask.id);
    var need = Math.max(1, Math.ceil(sorted.length / 2));
    sorted.forEach(function (b) { if (coreIds.length < need && coreIds.indexOf(b.id) < 0 && b.kind !== 'extra' && b.kind !== 'check') coreIds.push(b.id); });
    var core = {}, skip = {};
    sorted.forEach(function (b) { if (coreIds.indexOf(b.id) >= 0) core[b.id] = true; else skip[b.id] = true; });
    return { core: core, skip: skip, coreN: coreIds.length, skipN: sorted.length - coreIds.length, total: sorted.length };
  }
  function togglePlanB() {
    if (planBActiveToday()) {
      state.planB = '';
      showToast('☀️ Plan B를 껐어요 — 원래 계획대로 이어가요.');
    } else {
      state.planB = isoDate(new Date());
      showToast('🌧 오늘은 Plan B — 핵심 50%만 실행해요. 핵심 표시 칸만 끝내도 오늘은 성공이에요!');
    }
    saveState();
    renderTab2();
  }
  /* 탭 2 맨 위 — 상단 한 줄 요약 (D-day·목표 / 오늘 달성률 미니 바 / 연속 기록) */
  function renderTodayBar() {
    var bar = $('todayBar');
    if (!bar) return;
    var has = !!(state.week && state.profile);
    bar.hidden = !has;
    if (!has) return;
    var g = v5Goal(), dday = v5DdayText();
    var dd = $('tbDday'), gt = $('tbGoalText'), btn = $('tbGoalBtn'), form = $('tbGoalForm');
    if (dd) { dd.textContent = dday ? ('🎯 ' + dday) : '🎯 D-day'; dd.classList.toggle('on', !!dday); }
    if (gt) {
      gt.textContent = g.goal || (dday ? '목표 한 줄 적기' : '목표일·목표 한 줄 정하기');
      gt.classList.toggle('empty', !g.goal);
    }
    if (btn) {
      btn.setAttribute('aria-expanded', tbGoalOpen ? 'true' : 'false');
      btn.title = (g.date ? '목표일 ' + fmtDate(g.date) + (dday ? ' (' + dday + ')' : '') + ' · ' : '') + '눌러서 목표일·목표 한 줄 고치기';
    }
    if (form) form.hidden = !tbGoalOpen;
    var today = isoDate(new Date());
    var day = null;
    for (var i = 0; i < state.week.days.length; i++) if (state.week.days[i].date === today) { day = state.week.days[i]; break; }
    var st, lab;
    if (day) { st = dayStat(day); lab = '오늘'; }
    else { st = computeStats(state.week); lab = '이번 주'; }
    var pc = pct(st.done, st.total);
    setText('tbTodayLabel', lab);
    setText('tbTodayCount', st.total ? (st.done + '/' + st.total + ' 완료 · ' + pc + '%') : '학습 칸 없음');
    var fill = $('tbMiniFill'); if (fill) fill.style.width = pc + '%';
    var mini = fill && fill.parentNode ? fill.parentNode : null;
    if (mini) mini.setAttribute('aria-label', lab + ' 달성률 ' + pc + '%');
    var streak = v5Streak();
    var ss = $('tbStreak');
    if (ss) { ss.textContent = '🔥 연속 기록 ' + streak + '일'; ss.classList.toggle('zero', streak === 0); }
    var pb = $('btnPlanB');
    if (pb) {
      var pbOn = planBActiveToday();
      pb.classList.toggle('on', pbOn);
      pb.setAttribute('aria-pressed', pbOn ? 'true' : 'false');
      pb.textContent = pbOn ? '🌧 Plan B 켜짐 · 핵심 50%만 실행 (끄기)' : '🌧 오늘 컨디션 난조 · 핵심 50%만 실행';
    }
  }

  /* ── 3·2·1 복습 주기 — 오늘 복습할 항목 자동 모아 보기 ── */
  function v5RqDue(it) {
    var base = (it && /^\d{4}-\d{2}-\d{2}$/.test(String(it.lastDate || ''))) ? it.lastDate : isoDate(new Date());
    var gap = V5.RQ_GAP[(it && it.state === 3) ? 3 : 2] || 3;
    return addDays(base, gap);
  }
  function v5RqStatus(it) {
    var due = v5RqDue(it);
    var diff = Math.round((parseISO(due) - parseISO(isoDate(new Date()))) / 86400000);
    if (diff < 0) return { code: 'late', due: due, late: -diff, sort: diff, label: '밀림 ' + (-diff) + '일' };
    if (diff === 0) return { code: 'today', due: due, late: 0, sort: 0, label: '오늘' };
    return { code: 'soon', due: due, late: 0, sort: diff, label: diff === 1 ? '내일' : (diff + '일 후') };
  }
  function v5RqLists() {
    var all = (state.reviewQueue || []).map(function (it) { return { it: it, st: v5RqStatus(it) }; });
    function cmp(a, b) {
      if (a.st.sort !== b.st.sort) return a.st.sort - b.st.sort;
      var as = a.it.state === 3 ? 0 : 1, bs = b.it.state === 3 ? 0 : 1;
      if (as !== bs) return as - bs;
      return String(a.it.key || '').localeCompare(String(b.it.key || ''));
    }
    var due = all.filter(function (x) { return x.st.code !== 'soon'; }).sort(cmp);
    var soon = all.filter(function (x) { return x.st.code === 'soon'; }).sort(cmp);
    return { due: due, soon: soon, total: all.length };
  }
  function v5LogReview(it, from, to, action) {
    var log = v5ReadLog();
    log.push({
      date: isoDate(new Date()), key: it.key, subject: it.subject || '', area: it.area || '', title: it.title || '',
      from: from, to: to, action: action, at: new Date().toISOString()
    });
    v5WriteLog(log);
  }
  /* ✓ 복습 완료 한 번 — 3번은 2번(숙달·3일 뒤)으로, 2번은 1번(유지) 졸업 */
  function v5RqComplete(key) {
    var q = state.reviewQueue || [], idx = rqFindIndex(key);
    if (idx < 0) return null;
    var e = q[idx], today = isoDate(new Date());
    if (e.state === 3) {
      e.state = 2; e.lastDate = today; e.updatedAt = new Date().toISOString();
      v5LogReview(e, 3, 2, 'done');
      showToast('✓ 3번 처음 뚫기 복습 완료 — 2번(내 것 만들기)으로 올라갔어요. 3일 뒤 다시 챙길게요.');
      return e;
    }
    var item = Object.assign({}, e);
    v5LogReview(item, 2, 1, 'done');
    q.splice(idx, 1);
    showToast('🎓 2번 내 것 만들기 복습 완료 — 1번(감각 유지) 졸업! 백지 테스트·오답 재풀이 통과 확인 후 일요일에 가볍게 점검해요.');
    return item;
  }

  /* 📊 3 · 일요일 점검 맨 위 — 이번 주 321 복습 성적표 (1장 요약) */
  function renderWeeklyReport() {
    var card = $('weeklyReportCard');
    if (!card) return;
    var has = !!(state.week && state.profile);
    card.hidden = !has;
    if (!has) return;
    var week = state.week, p = state.profile, s = computeStats(week);
    var pc = pct(s.done, s.total);
    var ttl = String(p.title || '').trim();
    setText('reportWeek', week.no + '주차 · ' + shortRange(week.startDate));
    setText('reportSub', [p.name || '학생', week.label, ttl].filter(Boolean).join(' · '));
    setText('reportRate', pc + '%');
    setText('reportRateSub', s.done + '/' + s.total + '칸 완료');
    var bars = $('reportPhaseBars');
    if (bars) bars.innerHTML = PHASES.map(function (ph) {
      var bp = s.byPhase[ph], p2 = pct(bp.d, bp.t);
      var cls = ph === '공략' ? 'rp-gong' : (ph === '숙달' ? 'rp-suk' : 'rp-yu');
      return '<div class="rp-bar"><span>' + phaseKo(ph) + '</span><i><b class="' + cls + '" style="width:' + p2 + '%"></b></i><em>' + p2 + '%</em></div>';
    }).join('');
    var wStart = /^\d{4}-\d{2}-\d{2}$/.test(String(week.startDate || '')) ? week.startDate : '';
    var wEnd = wStart ? addDays(wStart, 6) : '';
    var c3 = 0, c2 = 0;
    v5ReadLog().forEach(function (r) {
      if (!r || !r.date || !wStart || r.date < wStart || r.date > wEnd) return;
      if (r.from === 3) c3++; else if (r.from === 2) c2++;
    });
    setText('reportRev3', String(c3));
    setText('reportRev2', String(c2));
    setText('reportRev1', String(s.states[1]));
    setText('reportStreak', v5Streak() + '일');
    var host = $('reportNextList');
    if (host) {
      var next = (state.reviewQueue || []).slice().sort(function (a, b) {
        var as = a.state === 3 ? 0 : 1, bs = b.state === 3 ? 0 : 1;
        if (as !== bs) return as - bs;
        return String(a.lastDate || '').localeCompare(String(b.lastDate || '')) || String(a.key || '').localeCompare(String(b.key || ''));
      }).slice(0, 3);
      if (!next.length) {
        host.innerHTML = '<li class="rp-next-empty">다음 주 우선 복습 대상 없음 — 이번 주에 쌓인 2·3번이 없어요.</li>';
      } else {
        host.innerHTML = next.map(function (it) {
          var stt = v5RqStatus(it), stn = it.state === 3 ? 3 : 2;
          return '<li><span class="st-dot st-' + stn + '">' + stn + '</span>' +
            '<b>' + esc(it.subject || '공통') + (it.area ? ' ' + esc(it.area) : '') + '</b>' +
            '<span>' + esc(it.title || '') + '</span>' +
            '<em>' + (stn === 3 ? '3번 처음 뚫기' : '2번 내 것 만들기') + ' · ' + esc(stt.label) + '</em></li>';
        }).join('');
      }
    }
  }

  function computeCapacity(week, p) {
    var subs = getSubjects(p);
    var alloc = {}, taskMin = {}, totalMin = 0;
    week.days.forEach(function (d) {
      d.blocks.forEach(function (b) {
        if (!b.subject) return;
        if (b.cap) alloc[b.subject] = (alloc[b.subject] || 0) + (b.endMin - b.startMin);
        if (b.kind === 'task') taskMin[b.subject] = (taskMin[b.subject] || 0) + (b.endMin - b.startMin);
      });
    });
    Object.keys(alloc).forEach(function (k) { totalMin += alloc[k]; });
    return subs.map(function (s) {
      var t = taskMin[s.label] || 0;
      /* v6 — emitSession·computeCapacity 같은 배율 사용(이중 감산 없음 · 더 보수적인 값 하나만) */
      var volScale = Math.min((week.lowFocus ? 0.625 : 1), s.tier === 'basic' ? 0.7 : 1);
      var book = bookFor(p, s);
      var items = (s.items || []).filter(function (it) { return it.title; });
      var volItems = items.filter(function (it) { return it.vol > 0; });
      var baseRow = {
        label: s.label, tag: s.tag, role: (s.id === 'kor' || s.id === 'math') ? '통합형(선택 없음)' : ((s.id === 'tam1' || s.id === 'tam2') ? '필수' : ''), areas: s.areas, unit: s.unit,
        grade: s.grade, target: s.target, gap: s.gap, tier: s.tier, tierKo: TIER_KO[s.tier], weight: s.weight,
        share: pct(alloc[s.label] || 0, totalMin),
        mins: alloc[s.label] || 0, taskMin: t,
        book: book ? book.title : '', items: items, hasItems: items.length > 0
      };
      if (volItems.length) {
        /* v2.1 — 교재·인강별 주간 목표 분량 합계로 분량 초과를 계산 */
        var reqMin = 0, goalParts = [], sumPutn = [];
        volItems.forEach(function (it) {
          reqMin += it.vol * unitMin(s.base, it.unit);
          goalParts.push(it.title + ' ' + it.vol + it.unit);
          sumPutn.push(it.vol + it.unit);
        });
        var capMin = Math.round(t * volScale);
        var overMin = Math.max(0, reqMin - capMin);
        return Object.assign(baseRow, {
          adequate: Math.floor(capMin / MIN_PER_UNIT[s.base]),
          goal: null, over: overMin > 0, diff: overMin, multi: true,
          reqMin: reqMin, capMin: capMin, overMin: overMin,
          goalTxt: goalParts.join(' · '), goalSumTxt: sumPutn.join(' + ')
        });
      }
      var adequate = Math.floor(t * volScale / MIN_PER_UNIT[s.base]);
      return Object.assign(baseRow, {
        adequate: adequate, goal: s.goal, multi: false,
        over: s.goal != null && s.goal > adequate, diff: s.goal != null ? s.goal - adequate : 0
      });
    });
  }

  function decideAdjust(weights, stats, rv) {
    var n1 = stats.states[1], n2 = stats.states[2], n3 = stats.states[3];
    var labeled = n1 + n2 + n3;
    var goal = 'keep', next = { '공략': weights['공략'], '숙달': weights['숙달'], '유지': weights['유지'] };
    var reasonsHtml = [], reasonsPlain = [], changesPlain = [], label = '지난주 배분 유지';
    if (labeled === 0) {
      reasonsHtml.push('이번 주는 <b>1·2·3번 표시가 없어</b> 지난주 배분(공략 ' + weights['공략'] + ' · 숙달 ' + weights['숙달'] + ' · 유지 ' + weights['유지'] + ')을 그대로 유지합니다. 다음 주에는 꺼낸 뒤 꼭 1·2·3번을 표시해 보세요.');
      reasonsPlain.push('1·2·3번 표시가 없어 지난주 배분 유지');
    } else {
      /* v6 — 급격한 스윙 완화: 비율이 크게 기울 때만 강하게, 그 밖에는 완만하게 조정
         · 3번 비율 30% 이상이면 공략 최소 3 유지 (4→2 급락 방지) */
      var r3 = n3 / labeled, r2 = n2 / labeled, r1 = n1 / labeled;
      if (n3 >= n2 && n3 >= n1) {
        goal = '공략';
        if (r3 >= 0.45) { next = { '공략': 5, '숙달': 3, '유지': 2 }; label = '공략 강화'; }
        else { next = { '공략': 4, '숙달': 4, '유지': 2 }; label = '공략 보강 (완만)'; }
        reasonsHtml.push('3번(모름)이 <b>' + n3 + '개(' + Math.round(r3 * 100) + '%)</b>로 가장 많아 — 예습 5분(처음 뚫기 준비)과 ‘막힌 3번 다시 뚫기’ 칸을 늘려 <b>처음 뚫기</b>를 보강했습니다.');
        reasonsPlain.push('3번이 ' + n3 + '개로 가장 많아 공략 보강');
        if (rv.blocked) reasonsHtml.push('가장 막힌 단원 <b>「' + esc(rv.blocked) + '」</b>을(를) 다음 주 첫 공략 칸에 넣었습니다.');
      } else if (n2 >= n1) {
        goal = '숙달';
        if (r2 >= 0.55) { next = { '공략': 3, '숙달': 5, '유지': 2 }; label = '내 것 만들기 강화 · 교차 연습'; }
        else { next = { '공략': 3, '숙달': 4, '유지': 3 }; label = '내 것 만들기 보강 (완만)'; }
        reasonsHtml.push('2번(겨우 앎)이 <b>' + n2 + '개(' + Math.round(r2 * 100) + '%)</b>로 가장 많아 — ‘2개 섞기 → 전면 교차 10문항’ <b>교차 연습</b> 칸을 늘려 <b>내 것 만들기</b>를 보강했습니다.');
        reasonsPlain.push('2번이 ' + n2 + '개로 가장 많아 숙달(교차 연습) 보강');
      } else {
        goal = '유지';
        if (r1 >= 0.6) { next = { '공략': 2, '숙달': 4, '유지': 4 }; label = '감각 유지 중심'; }
        else { next = { '공략': 3, '숙달': 4, '유지': 3 }; label = '감각 유지 보강 (완만)'; }
        reasonsHtml.push('1번(완전 숙달)이 <b>' + n1 + '개(' + Math.round(r1 * 100) + '%)</b>로 가장 많아 — ‘1번 가볍게 점검’ 칸을 늘려 <b>감각 유지</b> 중심으로 조정했습니다. 매일 예습 5분·본수업은 그대로 두고 보강 칸만 감각 유지로 돌렸습니다.');
        reasonsPlain.push('1번이 ' + n1 + '개로 가장 많아 감각 유지 보강');
      }
      /* 3번 비율이 30% 이상이면 공략을 2로 떨어뜨리지 않는다 (최소 3 유지) */
      if (r3 >= 0.30 && next['공략'] < 3) next['공략'] = 3;
    }
    ['공략', '숙달', '유지'].forEach(function (k) {
      if (weights[k] !== next[k]) changesPlain.push(k + ' ' + weights[k] + '→' + next[k]);
    });
    var calmRoutine = false;
    if (rv.calm != null && rv.calm <= 2) {
      calmRoutine = true;
      reasonsHtml.push('평정심 점수 <b>' + rv.calm + '점</b> — 매일 하루 마무리에 ‘10초 3회 호흡 + 막힐 때 넘기는 규칙 문장’을 넣었습니다.');
      reasonsPlain.push('평정심 ' + rv.calm + '점이라 하루 마무리에 평정심 루틴 추가');
      changesPlain.push('하루 마무리에 평정심 루틴 추가');
    } else if (rv.calm != null && rv.calm >= 4) {
      reasonsHtml.push('평정심 <b>' + rv.calm + '점</b> — 지금 루틴을 그대로 유지합니다.');
    }
    if (goal === '공략' && rv.blocked) changesPlain.push('막힌 단원「' + rv.blocked + '」 공략 칸 반영');

    /* ── 셀프체크 4항목 · 과목별 성취 반영 ── */
    var sv = rv.self || {};
    var lowFocus = false, lowReview = false, priority = '';
    if (sv.focus != null && sv.focus <= 2) {
      lowFocus = true;
      reasonsHtml.push('셀프체크 <b>집중 시간 확보 ' + sv.focus + '점</b> — 다음 주 분량 과제를 25분 기준으로 낮춰 제안합니다.');
      reasonsPlain.push('셀프체크 집중 시간 ' + sv.focus + '점 → 분량 과제 25분 기준으로 낮춤');
      changesPlain.push('분량 과제 25분 기준으로 축소');
    }
    if (sv.review != null && sv.review <= 2) {
      lowReview = true;
      reasonsHtml.push('셀프체크 <b>오답 복습 수행 ' + sv.review + '점</b> — 하루 마무리에 “오늘 틀린 것 3개만 다시 풀기”를 넣었습니다.');
      reasonsPlain.push('셀프체크 오답 복습 ' + sv.review + '점 → 하루 마무리에 오답 3개 다시 풀기');
      changesPlain.push('하루 마무리에 오답 3개 다시 풀기');
    }
    if (sv.plan != null && sv.plan <= 2) {
      reasonsPlain.push('셀프체크 계획 실천 ' + sv.plan + '점 → 다음 주는 분량을 줄이고 정해진 시각에 앉기부터');
    }
    if (sv.repeat != null && sv.repeat <= 2) {
      reasonsPlain.push('셀프체크 교재 반복학습 ' + sv.repeat + '점 → 새 교재보다 지금 교재 되풀이 칸 먼저');
    }
    var ach = rv.achieve || {};
    var lowAch = [];
    Object.keys(ach).forEach(function (k) {
      var v = ach[k];
      if (v != null && v <= 2 && lowAch.length < 2) lowAch.push(k);
    });
    lowAch.forEach(function (k, ki) {
      var v = ach[k];
      if (ki === 0) priority = k;
      reasonsHtml.push('과목 성취 <b>' + esc(k) + ' ' + v + '점</b> — 다음 주 <b>' + esc(k) + '</b>을(를) ' + (ki === 0 ? '첫 ' : '두 번째 ') + '순서로 배치합니다.');
      reasonsPlain.push('성취 ' + k + ' ' + v + '점 → 다음 주 ' + (ki === 0 ? '첫' : '두 번째') + ' 순서 배치');
      changesPlain.push(k + (ki === 0 ? ' 첫 순서 배치' : ' 두 번째 우선 배치'));
    });
    var priority2 = lowAch[1] || '';
    return { goal: goal, weights: next, reasonsHtml: reasonsHtml, reasonsPlain: reasonsPlain, changesPlain: changesPlain, label: label, calmRoutine: calmRoutine, lowFocus: lowFocus, lowReview: lowReview, priority: priority, priority2: priority2 };
  }

  /* ══════════════════════════════════════════════════════
     ICS 캘린더 파일
     ══════════════════════════════════════════════════════ */
  function icsDateTime(iso, mins) {
    var d = parseISO(iso);
    var dayAdd = Math.floor(mins / 1440);
    mins = ((mins % 1440) + 1440) % 1440;
    if (dayAdd) d.setDate(d.getDate() + dayAdd);
    return '' + d.getFullYear() + pad2(d.getMonth() + 1) + pad2(d.getDate()) + 'T' + pad2(Math.floor(mins / 60)) + pad2(mins % 60) + '00';
  }
  function icsDateOnly(iso) {
    var d = parseISO(iso);
    return '' + d.getFullYear() + pad2(d.getMonth() + 1) + pad2(d.getDate());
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
  /* v2.4 — 이월 항목이 들어갈 빈 시간(분) 칸 찾기 (원래 블록·고정·휴식과 겹치지 않게) */
  function carrySlotsForWeek(week) {
    var out = {};
    /* v6 — 일요일 이월 상한 초과분(overflow)은 자동 배치하지 않는다 */
    var sunOv = {};
    sunCarrySplitFor(week.carry, state.profile).overflow.forEach(function (c) { sunOv[c.id] = 1; });
    DAY_KEYS.forEach(function (dk) {
      var day = null;
      week.days.forEach(function (d) { if (d.key === dk) day = d; });
      if (!day) return;
      var items = (week.carry || []).filter(function (c) { return c.status === 'pending' && c.day === dk && !(dk === 'sun' && sunOv[c.id]); });
      if (!items.length) return;
      var segs = state.profile ? freeSegmentsForDay(state.profile, dk) : [];
      var busy = day.blocks.filter(function (b) { return b.startMin != null && b.endMin != null; }).map(function (b) { return { s: b.startMin, e: b.endMin }; });
      var placed = [];
      items.forEach(function (c) {
        var mins = Math.max(5, Number(c.minutes) || 30);
        var free = segSub(segs, busy.concat(placed));
        var pick = null;
        free.forEach(function (g) { if (!pick && g.e - g.s >= mins) pick = { s: g.s, e: g.s + mins }; });
        /* v3 — 빈 시간이 부족하면 잘라 넣거나 23:00~23:59 심야로 밀어 넣지 않고 종일 일정(All-day)으로 표시 */
        /* v6 — 23:00~23:59 강제 밀어넣기 제거 · 자정(1440분) 넘김 방지 → 빈 자리가 없으면 종일 일정으로 */
        if (!pick || pick.s >= 23 * 60 || pick.e > 1440) {
          out[c.id] = { dayKey: dk, date: day.date, allDay: true, mins: mins };
          return;
        }
        placed.push(pick);
        out[c.id] = { dayKey: dk, date: day.date, s: pick.s, e: pick.e };
      });
    });
    return out;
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
        if (b.deferred) return;   /* v2.4 — 내일로 미룬 칸은 원래 날짜에서 빼고 이월 일정으로 넣는다 */
        var isBreak = b.kind === 'break';
        var summary = isBreak ? ('☕ 휴식 ' + Math.round(b.endMin - b.startMin) + '분')
          : (b.locked ? ('🔒 고정 · ' + String(b.title).replace(/^🔒\s*/, '')) : ('[' + (b.kind === 'preview' ? '공략 준비' : (b.phase || '일정')) + '] ' + b.title));
        var desc = isBreak
          ? ('쉬는 시간 — 계획표의 ☕ 휴식 바입니다. ' + stripTags(b.sub || '') + '\n— 미래인 321 학습법 ' + week.no + '주차 · ' + DAYS[di].ko + '요일')
          : (b.locked
            ? ('고정 일정 — 이 시간에는 학습 카드를 배치하지 않습니다.\n— 미래인 321 학습법 ' + week.no + '주차 · ' + DAYS[di].ko + '요일')
            : ((b.sub ? stripTags(b.sub) + '\n' : '') + stripTags(b.detail) + '\n— 미래인 321 학습법 ' + week.no + '주차 · ' + DAYS[di].ko + '요일'));
        var trigger = b.kind === 'preview' ? '-PT5M' : '-PT10M';
        L.push('BEGIN:VEVENT');
        L.push('UID:' + week.startDate + '-' + b.id + '@miraein-weekly');
        L.push('DTSTAMP:' + stamp);
        L.push('DTSTART;TZID=Asia/Seoul:' + icsDateTime(day.date, b.startMin));
        L.push('DTEND;TZID=Asia/Seoul:' + icsDateTime(day.date, b.endMin));
        L.push('SUMMARY:' + icsEscape(summary));
        L.push('DESCRIPTION:' + icsEscape(desc));
        if (!b.locked && !isBreak) {
          L.push('BEGIN:VALARM');
          L.push('ACTION:DISPLAY');
          L.push('DESCRIPTION:' + icsEscape(summary + ' 준비'));
          L.push('TRIGGER:' + trigger);
          L.push('END:VALARM');
        }
        L.push('END:VEVENT');
      });
    });
    /* v2.4 — ↩ 이월 · 일요일 최종 해야 할 일을 캘린더에도 반영 */
    var cslots = carrySlotsForWeek(week);
    var sunOvIcs = {};
    sunCarrySplitFor(week.carry, state.profile).overflow.forEach(function (c) { sunOvIcs[c.id] = 1; });
    (week.carry || []).filter(function (c) { return c.status === 'pending' && !sunOvIcs[c.id]; }).forEach(function (c) {
      var sl = cslots[c.id];
      if (!sl) return;
      var dayKo = DAY_KO[sl.dayKey];
      var summary = (sl.allDay ? '[↩ 이월 · 시간 미정] ' : '[↩ 이월] ') + (c.subject ? c.subject + ' · ' : '') + c.title;
      var desc = '↩ 이월 — ' + DAY_KO[c.srcDay] + '요일에서 넘어온 ' + c.minutes + '분 학습입니다. 오늘 끝내면 완료!' + (c.day === 'sun' ? '\n일요일 · 최종 해야 할 일 (토요일까지 못 끝낸 것)' : '') +
        (sl.allDay ? '\n빈 시간이 부족해 23시 이후 심야로 넣지 않고 종일 일정으로 표시했어요. 오늘 빈 칸에 직접 배치해 주세요.' : '') +
        '\n— 미래인 321 학습법 ' + week.no + '주차 · ' + dayKo + '요일';
      L.push('BEGIN:VEVENT');
      L.push('UID:' + week.startDate + '-carry-' + c.id + '@miraein-weekly');
      L.push('DTSTAMP:' + stamp);
      if (sl.allDay) {
        L.push('DTSTART;VALUE=DATE:' + icsDateOnly(sl.date));
        L.push('DTEND;VALUE=DATE:' + icsDateOnly(addDays(sl.date, 1)));
      } else {
        L.push('DTSTART;TZID=Asia/Seoul:' + icsDateTime(sl.date, sl.s));
        L.push('DTEND;TZID=Asia/Seoul:' + icsDateTime(sl.date, sl.e));
      }
      L.push('SUMMARY:' + icsEscape(summary));
      L.push('DESCRIPTION:' + icsEscape(desc));
      if (!sl.allDay) {
        L.push('BEGIN:VALARM');
        L.push('ACTION:DISPLAY');
        L.push('DESCRIPTION:' + icsEscape(summary + ' 준비'));
        L.push('TRIGGER:-PT10M');
        L.push('END:VALARM');
      }
      L.push('END:VEVENT');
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
    showToast('📅 ' + state.week.no + '주차 폰 캘린더 일정 파일을 내려받았습니다 — 별도 캘린더 "321 계획표"로 가져오면 기존 일정과 겹치지 않아요.');
  }

  /* ══════════════════════════════════════════════════════
     탭 1 — 초기 진단
     ══════════════════════════════════════════════════════ */
  function fillGradeSelect(sel) {
    var html = '<option value="">현재 등급</option>';
    for (var i = 1; i <= 9; i++) html += '<option value="' + i + '">' + i + '등급</option>';
    sel.innerHTML = html;
  }
  function fillTargetSelect(sel) {
    var html = '<option value="">목표 등급</option>';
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
    if (!subjSel || !list) return;   /* v3 — 교재·인강 입력은 과목 카드 안으로 통합 */
    var items = (CATALOG[kind] || []).filter(function (x) { return x.subject === subjSel.value; });
    list.innerHTML = items.map(function (x) { return '<option value="' + esc(x.title) + '"></option>'; }).join('');
    updateMeta(kind);
  }
  /* v3 — 과목 카드별 자동완성(datalist)에 샘플 카탈로그(참고용 예시) 채우기 */
  function refreshCatalogForSubjects() {
    SUBJ_IDS.forEach(function (id) {
      var dl = $('bkList-' + id);
      if (!dl) return;
      var name = SUBJ_ROWS[id].name;
      var opts = [];
      (CATALOG.books || []).forEach(function (x) {
        if (x.subject === name) opts.push('<option value="' + esc(x.title) + '" label="교재 · ' + esc(x.publisher + ' · 난도 ' + x.level) + ' (예시)"></option>');
      });
      (CATALOG.lectures || []).forEach(function (x) {
        if (x.subject === name) opts.push('<option value="' + esc(x.title) + '" label="인강 · ' + esc(x.publisher) + ' (예시)"></option>');
      });
      dl.innerHTML = opts.join('');
    });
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
    if (!wrap) return;   /* v3 — 예전 교재·인강 칩 UI 제거(과목 카드로 통합) */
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

  /* ── v2.2 2028 수능 기준 단일 · 과목별 교재·인강 다중 입력 ─────── */
  function setText(id, v) { var el = $(id); if (el) el.textContent = v; }
  function areaPresetList(areaKey) {
    var preset = presetOfAreaKey(areaKey);
    return preset ? (SUBJ_AREAS[preset] || []).slice() : [];
  }
  /* 세부 영역 칩 — 2028(국어: 독서·작문 / 문학 / 화법과 언어 · 수학: 대수·미적분Ⅰ·확률과 통계 / 영어: 듣기·독해·어휘 / 통합사회 / 통합과학) */
  function renderAreaChips() {
    AREA_KEYS.forEach(function (key) {
      var box = document.querySelector('.a-chips[data-key="' + key + '"]');
      if (!box) return;
      var sel = draft.areas[key] || [];
      var list = areaPresetList(key);
      sel.forEach(function (a) { if (list.indexOf(a) < 0) list.push(a); });
      box.innerHTML = list.map(function (a) {
        var on = sel.indexOf(a) >= 0;
        return '<button type="button" class="a-chip' + (on ? ' on' : '') + '" data-key="' + key + '" data-area="' + esc(a) + '" aria-pressed="' + on + '">' + esc(a) + '</button>';
      }).join('') + '<input class="a-custom input" data-key="' + key + '" type="text" maxlength="12" placeholder="직접 입력 + Enter" aria-label="' + key + ' 세부 영역 직접 입력">';
    });
  }
  function syncBookSubjectOptions() {
    var opts = ['국어', '수학', '영어', '통합사회', '통합과학', '기타'];
    ['book-subject', 'lec-subject'].forEach(function (id) {
      var sel = $(id);
      if (!sel) return;
      var prev = sel.value;
      sel.innerHTML = opts.map(function (o) { return '<option>' + o + '</option>'; }).join('');
      sel.value = opts.indexOf(prev) >= 0 ? prev : opts[0];
    });
  }
  function applyCurriculum(opts) {
    opts = opts || {};
    SUBJ_IDS.forEach(function (id) {
      var r = SUBJ_ROWS[id];
      setText('dot-' + id, r.dot);
      setText('nm-' + id, r.name);
      var tg = $('tag-' + id);
      if (tg) { tg.textContent = r.tag; tg.hidden = !r.tag; }
      setText('unit-' + id, r.unit);
      var disp = r.name + (r.tag ? '(' + r.tag + ')' : '');
      var curSel = $('f-' + id), tgtSel = $('t-' + id), gi = $('g-' + id);
      if (curSel) curSel.setAttribute('aria-label', disp + ' 현재 등급');
      if (tgtSel) tgtSel.setAttribute('aria-label', disp + ' 목표 등급');
      if (gi) gi.setAttribute('aria-label', disp + ' 주간 목표 분량');
      var gp = document.querySelector('.grade-pair[data-sj="' + id + '"]');
      if (gp) gp.setAttribute('aria-label', disp + ' 현재 등급 → 목표 등급');
      setText('anm-' + id, r.name);
      if (opts.resetAreas) {
        var list = areaPresetList(AREA_KEY_NAME[id]);
        draft.areas[AREA_KEY_NAME[id]] = (draft.areas[AREA_KEY_NAME[id]] || []).filter(function (a) { return list.indexOf(a) >= 0; });
      }
    });
    var sum = $('areaSummary');
    if (sum) sum.textContent = '세부 영역 (선택) — 국어: 독서·작문 / 문학 / 화법과 언어 · 수학: 대수·미적분Ⅰ·확률과 통계 / 영어: 듣기·독해·어휘 / 통합사회 / 통합과학';
    var note = $('currNote');
    if (note) note.textContent = '2028 수능 기준 (현 고1·고2 및 2028 N수 · 국어·수학 선택 폐지 / 통합사회·통합과학 필수)';
    syncBookSubjectOptions();
    renderAreaChips();
    SUBJ_IDS.forEach(function (id) {
      if (!draft.subjectItems[id] || !draft.subjectItems[id].length) draft.subjectItems[id] = [emptyBk(), emptyBk(), emptyBk()];
      renderBookRows(id);
    });
  }
  function defaultUnitFor(id) { return SUBJ_ROWS[id].unit; }
  function emptyBk() { return { kind: '교재', title: '', vol: '', unit: '' }; }
  function validDraftItems(id, all) {
    var arr = (draft.subjectItems[id] || []);
    var out = [];
    arr.forEach(function (r) {
      if (!r) return;
      var title = String(r.title || '').trim();
      if (!title) return;
      var vol = numOrNull(r.vol);
      if (vol != null) vol = Math.max(1, Math.round(vol));   /* v6 — 주간 분량은 1 이상 정수 */
      if (!all && vol == null) return;
      out.push({ kind: (r.kind === '인강' ? '인강' : '교재'), title: title, vol: vol, unit: r.unit || defaultUnitFor(id) });
    });
    return out;
  }
  function bkRowHTML(id, r, i) {
    var du = r.unit || defaultUnitFor(id);
    return '<div class="bk-row" data-idx="' + i + '">' +
      '<select class="input bk-kind" aria-label="유형">' + ['교재', '인강'].map(function (k) { return '<option' + ((r.kind || '교재') === k ? ' selected' : '') + '>' + k + '</option>'; }).join('') + '</select>' +
      '<input class="input bk-title" type="text" list="bkList-' + id + '" maxlength="40" placeholder="교재·인강 이름 (예: 마더텅, 현우진 시발점)" aria-label="교재·인강 이름" value="' + esc(r.title || '') + '">' +
      '<input class="input bk-vol" type="number" min="1" step="1" max="9999" inputmode="numeric" placeholder="주간 목표" aria-label="주간 목표 분량" value="' + esc(r.vol == null ? '' : r.vol) + '">' +
      '<select class="input bk-unit" aria-label="단위">' + BK_UNITS.map(function (u) { return '<option' + (du === u ? ' selected' : '') + '>' + u + '</option>'; }).join('') + '</select>' +
      '<button type="button" class="cdel bk-del" aria-label="삭제">×</button>' +
      '</div>';
  }
  function bkSummaryText(id) {
    var its = validDraftItems(id, true);
    if (!its.length) return '접힘 — 펼쳐서 교재·인강별 주간 목표 분량 넣기';
    return its.map(function (it) { return (it.kind === '인강' ? '인강 ' : '교재 ') + it.title + (it.vol ? ' ' + it.vol + it.unit : ''); }).join(' · ');
  }
  function renderBookRows(id) {
    var box = $('bk-' + id);
    if (!box) return;
    var arr = draft.subjectItems[id];
    if (!arr || !arr.length) arr = draft.subjectItems[id] = [emptyBk(), emptyBk(), emptyBk()];
    box.innerHTML = arr.map(function (r, i) { return bkRowHTML(id, r, i); }).join('');
    var sum = $('bsum-' + id);
    if (sum) sum.textContent = bkSummaryText(id);
  }
  function syncBookDraft(rowEl) {
    var card = rowEl.closest('.subj-card');
    if (!card) return null;
    var id = card.getAttribute('data-sj');
    var idx = Number(rowEl.getAttribute('data-idx'));
    var arr = draft.subjectItems[id] || (draft.subjectItems[id] = []);
    var r = arr[idx] || (arr[idx] = emptyBk());
    r.kind = rowEl.querySelector('.bk-kind').value;
    r.title = rowEl.querySelector('.bk-title').value.trim();
    var v = rowEl.querySelector('.bk-vol').value;
    r.vol = v === '' ? '' : Number(v);
    r.unit = rowEl.querySelector('.bk-unit').value;
    var sum = $('bsum-' + id);
    if (sum) sum.textContent = bkSummaryText(id);
    return { id: id, r: r };
  }
  function onBookRowEdit(e) {
    var row = e.target.closest ? e.target.closest('.bk-row') : null;
    if (!row) return;
    if (e.type === 'change' && e.target.classList.contains('bk-kind')) {
      var unitSel = row.querySelector('.bk-unit');
      var card = row.closest('.subj-card');
      var sid = card ? card.getAttribute('data-sj') : 'kor';
      if (unitSel) {
        if (e.target.value === '인강' && unitSel.value !== '강') unitSel.value = '강';
        else if (e.target.value === '교재' && unitSel.value === '강') unitSel.value = defaultUnitFor(sid);
      }
    }
    if (e.type === 'change' && e.target.classList.contains('bk-title')) {
      var card2 = row.closest('.subj-card');
      var sid2 = card2 ? card2.getAttribute('data-sj') : null;
      var nm2 = sid2 ? SUBJ_ROWS[sid2].name : '';
      var t2 = e.target.value.trim();
      var kSel = row.querySelector('.bk-kind'), uSel = row.querySelector('.bk-unit');
      if (t2 && nm2 && kSel && uSel) {
        var mBk = matchCatalog('books', nm2, t2), mLc = matchCatalog('lectures', nm2, t2);
        if (mLc && !mBk) { kSel.value = '인강'; uSel.value = '강'; }
        else if (mBk && !mLc && kSel.value === '인강') { kSel.value = '교재'; if (uSel.value === '강') uSel.value = defaultUnitFor(sid2); }
      }
    }
    syncBookDraft(row);
  }
  function onBookListClick(e) {
    var del = e.target.closest ? e.target.closest('.bk-del') : null;
    if (del) {
      var row = del.closest('.bk-row');
      var id0 = row.closest('.subj-card').getAttribute('data-sj');
      var idx = Number(row.getAttribute('data-idx'));
      var arr0 = draft.subjectItems[id0] || [];
      arr0.splice(idx, 1);
      if (!arr0.length) arr0.push(emptyBk());
      draft.subjectItems[id0] = arr0;
      renderBookRows(id0);
      return;
    }
    var add = e.target.closest ? e.target.closest('.bk-add') : null;
    if (add) {
      var id1 = add.getAttribute('data-sj');
      var arr1 = draft.subjectItems[id1] || (draft.subjectItems[id1] = [emptyBk(), emptyBk(), emptyBk()]);
      arr1.push(emptyBk());
      renderBookRows(id1);
      var list = $('bk-' + id1);
      var last = list ? list.querySelector('.bk-row:last-child .bk-title') : null;
      if (last) last.focus();
    }
  }
  function collectSubjectItems() {
    var out = {};
    SUBJ_IDS.forEach(function (id) {
      out[id] = validDraftItems(id, true).map(function (it) { return { kind: it.kind, title: it.title, vol: it.vol, unit: it.unit }; });
    });
    return out;
  }
  function toggleArea(key, area) {
    var arr = draft.areas[key] || (draft.areas[key] = []);
    var i = arr.indexOf(area);
    if (i >= 0) arr.splice(i, 1); else arr.push(area);
    renderAreaChips();
  }

  /* 요일별 공부 시간 · 고정 일정 */
  function fillSchedule(sch) {
    DAYS.forEach(function (d) {
      var v = (sch && sch[d.key]) || { start: STD_START, end: STD_END, off: false };
      $('sch-' + d.key + '-s').value = v.start || '';
      $('sch-' + d.key + '-e').value = v.end || '';
      $('sch-' + d.key + '-off').checked = !!v.off;
    });
  }
  function collectSchedule() {
    var o = {};
    DAYS.forEach(function (d) {
      var s = $('sch-' + d.key + '-s').value, e = $('sch-' + d.key + '-e').value;
      o[d.key] = { start: s || STD_START, end: e || STD_END, off: $('sch-' + d.key + '-off').checked };
    });
    return o;
  }
  function toggleAfter22() {
    var on = $('f-after22').checked;
    $('after22Row').hidden = !on;
    var hint = $('after22Hint');
    if (hint) {
      hint.hidden = !on;
      var s = ($('f-after22-s') || {}).value || '', e = ($('f-after22-e') || {}).value || '';
      if (on && s && e && toMin(e) <= toMin(s)) hint.textContent = '⚠️ 종료 시각이 시작보다 이르면 자정(24:00)까지로 처리해요 — 자정을 넘기는 일정은 만들지 않아요.';
      else hint.textContent = '22시 이후 추가 학습은 자정(24:00)이 상한이에요 — 자정을 넘기지 않게 저장합니다.';
    }
    updateSchedSummary();
  }
  function dayRunText(keys) {
    if (!keys.length) return '';
    if (keys.length >= 3) return keys[0] + '~' + keys[keys.length - 1];
    return keys.join('·');
  }
  function scheduleText(sch, a22) {
    var parts = [], cur = null;
    DAYS.forEach(function (d) {
      var v = (sch || {})[d.key] || {};
      var key = (v.off || !v.start || !v.end) ? '휴무' : (v.start + '~' + v.end);
      if (cur && cur.key === key) cur.days.push(d.ko);
      else { cur = { key: key, days: [d.ko] }; parts.push(cur); }
    });
    var txt = parts.map(function (p) { return dayRunText(p.days) + ' ' + p.key; }).join(' · ');
    if (a22 && a22.on && a22.start && a22.end) txt += ' · 22시 이후 추가 ' + a22.start + '~' + a22.end;
    return txt;
  }
  function fixedSummary(p) {
    return ((p && p.fixed) || []).map(function (f) {
      var ds = DAYS.map(function (d) { return d.ko; }).filter(function (ko, i) { return f.days.indexOf(DAYS[i].key) >= 0; });
      return f.title + ' ' + dayRunText(ds) + ' ' + f.start + '~' + f.end;
    }).join(', ');
  }
  function updateSchedSummary() {
    var el = $('schedSummary');
    if (!el) return;
    var sch = collectSchedule();
    var a22 = { on: $('f-after22').checked, start: $('f-after22-s').value, end: $('f-after22-e').value };
    var txt = scheduleText(sch, a22);
    var fx = fixedSummary({ fixed: draft.fixed });
    if (fx) txt += '  |  고정: ' + fx;
    el.textContent = '지금 공부 시간  ▶  ' + txt;
  }
  function renderFixedList() {
    var ul = $('fxList');
    if (!ul) return;
    $('fxEmpty').hidden = draft.fixed.length > 0;
    ul.innerHTML = draft.fixed.map(function (f, i) {
      var ds = DAYS.map(function (d) { return d.ko; }).filter(function (ko, di) { return f.days.indexOf(DAYS[di].key) >= 0; });
      return '<li class="chip-item fx-chip"><span class="csub">🔒 고정</span><span>' + esc(f.title) + '</span><span class="cmeta">' + esc(dayRunText(ds) + ' ' + f.start + '~' + f.end) + '</span>' +
        '<button type="button" class="cdel" data-fxdel="' + i + '" aria-label="' + esc(f.title) + ' 삭제">×</button></li>';
    }).join('');
  }
  function addFixedItem() {
    var title = $('fx-title').value.trim();
    if (!title) { showToast('고정 일정 이름을 입력해 주세요 (예: 학교).'); $('fx-title').focus(); return; }
    if (!fxSelDays.length) { showToast('고정 일정 요일을 하나 이상 골라 주세요.'); return; }
    var s = $('fx-start').value, e = $('fx-end').value;
    if (!s || !e || toMin(e) <= toMin(s)) { showToast('시작·종료 시각을 바르게 넣어 주세요.'); return; }
    var days = DAYS.map(function (d) { return d.key; }).filter(function (k) { return fxSelDays.indexOf(k) >= 0; });
    draft.fixed.push({ id: 'fx' + Date.now() + Math.floor(Math.random() * 1000), title: title, days: days, start: s, end: e });
    $('fx-title').value = '';
    renderFixedList(); updateSchedSummary();
    showToast('고정 일정을 추가했습니다: ' + title);
  }
  function renderFxDayButtons() {
    var btns = document.querySelectorAll('#fxDays .fx-day');
    for (var i = 0; i < btns.length; i++) {
      var on = fxSelDays.indexOf(btns[i].getAttribute('data-day')) >= 0;
      btns[i].classList.toggle('on', on);
      btns[i].setAttribute('aria-pressed', on ? 'true' : 'false');
    }
  }

  /* ── v2.3 1단계 — 학년 프리셋(고1·고2·N수생) · 배치 방식 2버튼 ── */
  function presetKeyOf(grade, mode) {
    if (mode === 'daily') {
      if (grade === '고등학교 1학년') return 'g1';
      if (grade === '고등학교 2학년') return 'g2';
      if (grade === '고등학교 3학년') return 'g3';
    }
    if (String(grade || '').indexOf('N수') === 0 && mode === 'multi') return 'nsu';
    return '';
  }
  function syncGradeUI() {
    var gradeEl = $('f-grade');
    var grade = gradeEl ? gradeEl.value : '';
    var mode = getChecked('mode') || 'multi';
    var key = presetKeyOf(grade, mode);
    var btns = document.querySelectorAll('.grade-preset .preset-btn');
    for (var i = 0; i < btns.length; i++) {
      var on = btns[i].getAttribute('data-preset') === key;
      btns[i].classList.toggle('on', on);
      btns[i].setAttribute('aria-pressed', on ? 'true' : 'false');
    }
    var el = $('gradePicked');
    if (!el) return;
    var ml = mode === 'daily' ? '요일별 집중형' : '매일 멀티과목형';
    if (key) el.innerHTML = '<b>' + esc(grade) + '</b> · ' + ml + ' 시간표로 맞춰졌어요';
    else if (grade) el.innerHTML = '<b>' + esc(grade) + '</b> · ' + ml;
    else el.textContent = '지금은 매일 멀티과목형 · 08:30~22:00 기본값이에요.';
  }
  function presetStd() {
    setRadio('mode', 'multi');
    DAYS.forEach(function (d) {
      $('sch-' + d.key + '-s').value = STD_START;
      $('sch-' + d.key + '-e').value = STD_END;
      $('sch-' + d.key + '-off').checked = false;
    });
    $('f-after22').checked = false;
    toggleAfter22();
    syncGradeUI();
    showToast('미래인 표준 일과(08:30~22:00)로 채웠습니다 — 점심 12:00~13:00 · 저녁 18:00~19:00은 비워 둡니다.');
  }
  function presetHs() {
    setRadio('mode', 'daily');
    ['mon', 'tue', 'wed', 'thu', 'fri'].forEach(function (k) {
      $('sch-' + k + '-s').value = '17:00'; $('sch-' + k + '-e').value = '22:00'; $('sch-' + k + '-off').checked = false;
    });
    ['sat', 'sun'].forEach(function (k) {
      $('sch-' + k + '-s').value = '09:00'; $('sch-' + k + '-e').value = '18:00'; $('sch-' + k + '-off').checked = false;
    });
    $('f-after22').checked = false;
    toggleAfter22();
    var has = draft.fixed.some(function (f) { return f.title === '학교'; });
    if (!has) draft.fixed.push({ id: 'fx' + Date.now(), title: '학교', days: ['mon', 'tue', 'wed', 'thu', 'fri'], start: '08:30', end: '16:30' });
    renderFixedList();
    updateSchedSummary();
    syncGradeUI();
    showToast('고등학생 프리셋 — 학교(월~금 08:30~16:30)는 🔒 고정, 그 외 빈 시간에만 학습 카드를 배치합니다.');
  }
  function presetNsu() {
    setRadio('mode', 'multi');
    DAYS.forEach(function (d) {
      $('sch-' + d.key + '-s').value = STD_START;
      $('sch-' + d.key + '-e').value = STD_END;
      $('sch-' + d.key + '-off').checked = false;
    });
    $('f-after22').checked = false;
    toggleAfter22();
    /* 고1·고2 프리셋이 자동으로 넣은 ‘학교 08:30~16:30’ 고정만 걸러 낸다 */
    draft.fixed = draft.fixed.filter(function (f) { return !(f.title === '학교' && f.start === '08:30' && f.end === '16:30'); });
    renderFixedList();
    updateSchedSummary();
    syncGradeUI();
    showToast('N수생 프리셋 — 매일 멀티과목형(08:30~22:00)으로 채웠습니다.');
  }
  function applyGradePreset(key) {
    if (key === 'g1') { setVal('f-grade', '고등학교 1학년'); presetHs(); }
    else if (key === 'g2') { setVal('f-grade', '고등학교 2학년'); presetHs(); }
    else if (key === 'g3') {
      setVal('f-grade', '고등학교 3학년'); presetHs();
      showToast('고3 프리셋 — 학교(월~금 08:30~16:30)는 🔒 고정, 저녁 빈 시간에만 학습 카드를 배치합니다.');
    }
    else { setVal('f-grade', 'N수 (재수)'); presetNsu(); }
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
    var wg = p.weeklyGoals || {};
    applyCurriculum();
    setVal('f-name', p.name); setVal('f-grade', p.grade); setVal('f-goal', p.goal);
    setVal('f-hope', p.hope || ''); setVal('f-gpa', p.gpa || ''); setVal('f-special1', p.special1 || '');
    setVal('f-special2', p.special2 || ''); setVal('f-startDate', p.startDate || '');
    setVal('f-kor', p.grades.kor); setVal('f-math', p.grades.math); setVal('f-eng', p.grades.eng);
    setVal('f-tam1', p.grades.tam1); setVal('f-tam2', p.grades.tam2);
    var tg = p.targets || {};
    setVal('t-kor', tg.kor); setVal('t-math', tg.math); setVal('t-eng', tg.eng); setVal('t-tam1', tg.tam1); setVal('t-tam2', tg.tam2);
    setVal('g-kor', wg['국어'] || ''); setVal('g-math', wg['수학'] || ''); setVal('g-eng', wg['영어'] || '');
    setVal('g-tam1', wg['통합사회'] || '');
    setVal('g-tam2', wg['통합과학'] || '');
    SUBJ_IDS.forEach(function (id) {
      var arr = (p.subjectItems && p.subjectItems[id]) || [];
      var rows = arr.map(function (x) { return { kind: x.kind === '인강' ? '인강' : '교재', title: x.title || '', vol: (x.vol == null ? '' : x.vol), unit: x.unit || '' }; });
      /* v3 — 예전 ‘지금 보는 교재·듣는 인강’ 칩(books/lectures)에만 있던 입력값을 과목 카드로 옮겨 그대로 유지 */
      if (!rows.some(function (r) { return String(r.title || '').trim(); })) {
        var nm = SUBJ_ROWS[id].name;
        (p.books || []).forEach(function (b) {
          if (!b || !b.title) return;
          if (b.subject === nm || (id === 'tam1' && b.subject === '탐구' && String(b.title).indexOf('통합사회') >= 0) || (id === 'tam2' && b.subject === '탐구' && String(b.title).indexOf('통합과학') >= 0)) rows.push({ kind: '교재', title: b.title, vol: '', unit: SUBJ_ROWS[id].unit });
        });
        (p.lectures || []).forEach(function (b) {
          if (!b || !b.title) return;
          if (b.subject === nm) rows.push({ kind: '인강', title: b.title, vol: '', unit: '강' });
        });
      }
      while (rows.length < 3) rows.push(emptyBk());
      draft.subjectItems[id] = rows;
      renderBookRows(id);
    });
    setRadio('mode', p.mode || 'multi');
    setRadio('focus', p.focus || 40);
    setRadio('rest', p.rest || 10);
    setRadio('stype', p.type || '');
    var brk = normalizeBreaks(p.breaks);
    setVal('f-break1-s', brk.lunchS); setVal('f-break1-e', brk.lunchE);
    setVal('f-break2-s', brk.dinnerS); setVal('f-break2-e', brk.dinnerE);
    fillSchedule(p.schedule);
    $('f-after22').checked = !!(p.after22 && p.after22.on);
    if (p.after22) { setVal('f-after22-s', p.after22.start || '22:30'); setVal('f-after22-e', p.after22.end || '23:30'); }
    $('after22Row').hidden = !$('f-after22').checked;
    AREA_KEYS.forEach(function (k) { draft.areas[k] = ((p.areas || {})[k] || []).slice(); });
    renderAreaChips();
    draft.fixed = (p.fixed || []).map(function (x) { return JSON.parse(JSON.stringify(x)); });
    renderFixedList();
    draft.books = (p.books || []).map(function (x) { return Object.assign({}, x); });
    draft.lectures = (p.lectures || []).map(function (x) { return Object.assign({}, x); });
    renderChips('books'); renderChips('lectures'); renderRx();
    updateSchedSummary();
    syncGradeUI();
    cloudSyncFromProfile();   /* v3.2 — 위 이름·학년 칸과 동기화 */
    /* v4 — 계획표 제목 · 고른 표준 단원/인강 테마 복원 */
    selectedUnits = unitSanitize((p && p.units) || []);
    renderUnitDrawer();
    renderUnitsCard();
    qRestoreFromProfile(p);   /* v6 — 30초 빠른 시작 선택값 복원 */
  }

  function collectProfile() {
    function g(id) { var v = $(id).value; return v === '' ? null : Number(v); }
    var targets = { kor: g('t-kor'), math: g('t-math'), eng: g('t-eng'), tam1: g('t-tam1'), tam2: g('t-tam2') };
    var wg = {};
    wg['국어'] = numOrNull($('g-kor').value);
    wg['수학'] = numOrNull($('g-math').value);
    wg['영어'] = numOrNull($('g-eng').value);
    wg['통합사회'] = numOrNull($('g-tam1').value);
    wg['통합과학'] = numOrNull($('g-tam2').value);
    var areas = {};
    AREA_KEYS.forEach(function (k) { areas[k] = (draft.areas[k] || []).slice(); });
    return {
      name: $('f-name').value.trim() || '학생',
      grade: $('f-grade').value,
      track: '',
      title: planTitleValue(),
      units: unitSanitize(selectedUnits),
      goal: $('f-goal').value.trim(),
      examDate: (state.profile && state.profile.examDate) || '',   /* v5.0 — 목표일(상단 D-day)은 세부 설정 저장에도 유지 */
      curriculum: '2028',
      hope: $('f-hope').value.trim(), gpa: $('f-gpa').value.trim(),
      special1: $('f-special1').value.trim(), special2: $('f-special2').value.trim(),
      startDate: $('f-startDate').value || '',
      grades: { kor: g('f-kor'), math: g('f-math'), eng: g('f-eng'), tam1: g('f-tam1'), tam2: g('f-tam2') },
      targets: targets,
      tam1name: '통합사회', tam2name: '통합과학',
      areas: areas, weeklyGoals: wg,
      mode: getChecked('mode') || 'multi',
      schedule: collectSchedule(),
      breaks: {
        lunchS: ($('f-break1-s') && $('f-break1-s').value) || '12:00', lunchE: ($('f-break1-e') && $('f-break1-e').value) || '13:00',
        dinnerS: ($('f-break2-s') && $('f-break2-s').value) || '18:00', dinnerE: ($('f-break2-e') && $('f-break2-e').value) || '19:00'
      },
      urgent: QK.urgent.slice(),
      quickSit: QK.sit || '', quickStart: QK.start || '', quickPace: QK.pace || '',
      after22: { on: $('f-after22').checked, start: $('f-after22-s').value || '22:30', end: $('f-after22-e').value || '23:30' },
      fixed: draft.fixed.map(function (f) { return { id: f.id, title: f.title, days: f.days.slice(), start: f.start, end: f.end }; }),
      wake: '07:00', sleep: '23:00',
      focus: Number(getChecked('focus') || 40),
      rest: Number(getChecked('rest') || 10),
      type: getChecked('stype'),
      books: draft.books.slice(),
      lectures: draft.lectures.slice(),
      subjectItems: collectSubjectItems()
    };
  }

  function fillExample() {
    /* 예시 = 2028 수능 기준 — 국어(공통)·수학(공통)·영어·통합사회(필수)·통합과학(필수), 계열 구분 없음 */
    applyCurriculum();
    SUBJ_IDS.forEach(function (id) { draft.subjectItems[id] = [emptyBk(), emptyBk(), emptyBk()]; renderBookRows(id); });
    setVal('f-name', '시범 학생');
    setVal('f-grade', '고등학교 2학년');
    setVal('f-goal', '수능 국어 2등급 · 수학 3등급');
    setVal('f-hope', '부산대 국어교육과'); setVal('f-gpa', '2.6');
    setVal('f-special1', '수능 국어 특강'); setVal('f-special2', '통합사회·통합과학 실모반');
    setVal('f-startDate', upcomingMonday(new Date()));
    setVal('f-kor', '3'); setVal('f-math', '4'); setVal('f-eng', '3');
    setVal('f-tam1', '3');
    setVal('f-tam2', '4');
    setVal('t-kor', '2'); setVal('t-math', '2'); setVal('t-eng', '3'); setVal('t-tam1', '2'); setVal('t-tam2', '3');
    setVal('g-kor', '24'); setVal('g-math', '90'); setVal('g-eng', '10'); setVal('g-tam1', '80'); setVal('g-tam2', '40');
    setRadio('mode', 'multi');
    DAYS.forEach(function (d) { $('sch-' + d.key + '-s').value = STD_START; $('sch-' + d.key + '-e').value = STD_END; $('sch-' + d.key + '-off').checked = false; });
    $('f-after22').checked = false; $('after22Row').hidden = true;
    draft.fixed = [];
    renderFixedList();
    draft.areas = {
      '국어': ['독서·작문', '문학'], '수학': ['대수', '확률과 통계'], '영어': ['어휘', '독해'],
      '탐구1': ['개념', '기출'], '탐구2': ['개념', '기출']
    };
    renderAreaChips();
    setRadio('focus', '40');
    setRadio('rest', '10');
    setRadio('stype', 'lecture');
    draft.books = [];
    draft.lectures = [];
    draft.subjectItems = {
      kor: [{ kind: '교재', title: 'EBS 수능특강 국어영역 독서·작문 (2028 예시)', vol: 24, unit: '지문' }, { kind: '인강', title: '메가스터디 · 국어 독서·작문 기본 개념 (2028 예시)', vol: '', unit: '강' }],
      math: [{ kind: '교재', title: '마더텅 수능기출 수학 대수 (2028 예시)', vol: 90, unit: '문항' }, { kind: '인강', title: '메가스터디 · 수학 대수 개념 (2028 예시)', vol: '', unit: '강' }],
      eng: [{ kind: '교재', title: '마더텅 수능기출문제집 영어 독해 (2028 예시)', vol: 10, unit: '지문' }],
      tam1: [{ kind: '교재', title: '자이스토리 통합사회 (2028 예시)', vol: 80, unit: '문항' }],
      tam2: [{ kind: '교재', title: '마더텅 통합과학 기출 (2028 예시)', vol: 40, unit: '문항' }]
    };
    SUBJ_IDS.forEach(function (id) { renderBookRows(id); });
    renderChips('books'); renderChips('lectures'); renderRx();
    updateSchedSummary();
    syncGradeUI();
    $('diagError').hidden = true;
    showToast('2028 수능 기준 예시 학생 데이터를 채웠습니다 — 아래 “내 321 계획표 만들기”를 누르세요.');
  }

  function hasAnyStudyTime(sch) {
    return DAYS.some(function (d) { var v = sch[d.key]; return v && !v.off && toMin(v.end) > toMin(v.start); });
  }

  function weekHasProgress(w) {
    if (!w || !w.days) return false;
    return w.days.some(function (d) {
      return (d.blocks || []).some(function (b) { return b.kind !== 'fixed' && b.kind !== 'break' && (b.done || (b.state && b.state >= 1)); });
    });
  }

  function onDiagSubmit(ev) {
    ev.preventDefault();
    var err = $('diagError');
    var nameEl = $('f-name');
    nameEl.classList.remove('invalid');
    /* v2.3 — 첫 화면은 딱 3단계: 학년·배치 방식(1) → 등급(2) → 계획표 만들기(3).
       이름·성향·세부 설정은 모두 선택값이라 비워 두어도 계획표가 만들어진다. */
    if (!getChecked('mode')) {
      err.textContent = '공부 배치 방식(요일별 집중형 / 매일 멀티과목형)을 골라 주세요.';
      err.hidden = false;
      try { err.scrollIntoView({ block: 'center' }); } catch (e) {}
      return;
    }
    if (!hasAnyStudyTime(collectSchedule())) {
      err.textContent = '요일별 공부 시간이 하루도 없습니다 — 아래 ‘세부 설정’의 공부 시간에서 시간을 넣거나 고1·고2·N수생 프리셋을 눌러 주세요.';
      err.hidden = false;
      var det = $('detAll');
      if (det && det.tagName === 'DETAILS') det.open = true;
      var sec = $('detSchedule');
      if (sec) { try { sec.scrollIntoView({ block: 'center' }); } catch (e) {} }
      return;
    }
    err.hidden = true;
    cloudPushName();
    var p = collectProfile();
    var first = !state.week;
    state.profile = p;
    if (first) {
      state.week = buildWeek(state, {
        no: 1, startDate: upcomingMonday(new Date()), weights: { '공략': 4, '숙달': 4, '유지': 2 },
        goal: '기본', blocked: '', calm: null, calmRoutine: false, notice: '', priority: p.urgent
      });
      state.lastAdjust = null;
      saveState();
      renderAll();
      activateTab(2);
      showToast('1주차 미래인 321 학습법 계획표가 만들어졌습니다 — 칸을 눌러 완료·1·2·3번을 표시해 보세요.');
    } else if (!weekHasProgress(state.week)) {
      /* 아직 체크한 칸이 없으면 바뀐 등급·시간으로 바로 다시 만든다 */
      var w0 = state.week;
      state.week = buildWeek(state, {
        no: w0.no || 1, startDate: w0.startDate || upcomingMonday(new Date()),
        weights: w0.weights || { '공략': 4, '숙달': 4, '유지': 2 }, goal: w0.goal || '기본',
        blocked: '', calm: null, calmRoutine: false, notice: '', priority: p.urgent
      });
      state.lastAdjust = null;
      saveState();
      renderAll();
      activateTab(2);
      showToast('바뀐 내용으로 이번 주 계획표를 바로 다시 만들었습니다.');
    } else {
      saveState();
      renderAll();
      activateTab(2);
      showToast('진단을 저장했습니다. 바뀐 등급으로 다시 배치하려면 ‘이번 주 계획 다시 만들기’를 누르세요.');
    }
    /* v3.2 — 계획 저장 → 학원 자동 연결로 즉시 전송 */
    cloudNotify('계획저장', true);
    if (!cloudStudentName()) showToast('학생 이름을 입력하면 학원 담당 선생님께 자동 연결돼요.');
    grSyncTop();   /* v3.3 — 성적 기록 카드의 이름·학년도 함께 동기화 */
    /* v4 — 계획표를 만들었으면 접이식 단원 서랍은 다시 닫아 다음 화면을 심플하게 유지 */
    var udr = $('unitDrawer'); if (udr) udr.open = false;
    var tform = $('themeForm'); if (tform) tform.hidden = true;
    var tbtn = $('btnThemeOpen'); if (tbtn) tbtn.setAttribute('aria-expanded', 'false');
  }

  /* ══════════════════════════════════════════════════════
     탭 2 — 주간 계획표 렌더
     ══════════════════════════════════════════════════════ */
  /* v2.4 — 시간·분량 수정 입력칸 · 이월 카드 · 일요일 최종 해야 할 일 카드 */
  function blockEditBoxHTML(b) {
    var mins = b.endMin - b.startMin;
    return '<div class="edit-box" data-edit="' + esc(b.id) + '">' +
      '<label class="edit-lab">시간(분) <input class="input edit-min" type="number" min="1" max="300" inputmode="numeric" value="' + mins + '" aria-label="시간 분 수정"></label>' +
      '<button type="button" class="edit-apply" data-act="edit-apply" data-id="' + esc(b.id) + '">적용</button>' +
      '<button type="button" class="edit-cancel" data-act="edit-cancel" data-id="' + esc(b.id) + '">취소</button>' +
      '</div><p class="edit-hint">줄인 시간만큼은 다음 날 계획으로 자동 이월돼요.</p>';
  }
  function carryEditBoxHTML(c) {
    return '<div class="edit-box" data-cedit="' + esc(c.id) + '">' +
      '<label class="edit-lab">남은 시간(분) <input class="input edit-min" type="number" min="1" max="300" inputmode="numeric" value="' + c.minutes + '" aria-label="이월 시간 분 수정"></label>' +
      '<button type="button" class="edit-apply" data-act="carry-edit-apply" data-cid="' + esc(c.id) + '">적용</button>' +
      '<button type="button" class="edit-cancel" data-act="carry-edit-cancel" data-cid="' + esc(c.id) + '">취소</button>' +
      '</div>';
  }
  function carryCardHTML(c) {
    var open = !!openCarry[c.id];
    var srcKo = DAY_KO[c.srcDay] || '';
    var isFinal = c.day === 'sun';
    var editOn = editCarryId === c.id;
    var warn = c.editWarn ? '<p class="edit-warn" role="status">⚠️ ' + esc(c.editWarn) + ' <button type="button" class="undo-btn" data-act="carry-edit-undo" data-cid="' + esc(c.id) + '">되돌리기</button></p>' : '';
    return '<li class="block block-carry' + (open ? ' open' : '') + '" data-carry="' + esc(c.id) + '">' +
      '<button type="button" class="block-main" data-act="carry-toggle" data-cid="' + esc(c.id) + '" aria-expanded="' + open + '">' +
        '<span class="ptag pt-carry">↩ 이월</span>' +
        '<span class="b-time">+' + c.minutes + '분</span>' +
        '<span class="b-text"><span class="b-title">' + esc(carryHead(c)) + '</span>' +
        '<span class="b-sub">' + esc(srcKo + '요일 ' + (c.origMinutes || c.minutes) + '분짜리에서 넘어옴' + (isFinal ? ' · 일요일 최종' : ' · ' + DAY_KO[c.day] + '요일 계획에 반영')) + '</span></span>' +
        '<span class="b-right"><span class="b-state b-carryst">이월</span>' +
        '<svg class="b-caret" viewBox="0 0 20 20" aria-hidden="true"><path d="M5 8l5 5 5-5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></span>' +
      '</button>' +
      '<div class="block-panel"' + (open ? '' : ' hidden') + '>' +
        '<p class="b-detail">' + esc(srcKo + '요일 계획 중 ' + (c.origMinutes || c.minutes) + '분을 오늘로 넘긴 것입니다.') + (isFinal ? ' <b>일요일은 최종 보충일이라 더 미룰 수 없어요.</b>' : ' 오늘 끝내면 <b>완료</b>, 또 못 하면 <b>오늘 못 함(내일로)</b>를 누르세요.') + '</p>' +
        '<div class="b-actions">' +
          '<button type="button" class="chk chk-done" data-act="carry-done" data-cid="' + esc(c.id) + '"><span class="ck">✓</span>완료</button>' +
          (isFinal ? '' : '<button type="button" class="edit-btn defer-btn" data-act="carry-defer" data-cid="' + esc(c.id) + '">⏭ 오늘 못 함(내일로)</button>') +
          '<button type="button" class="edit-btn time-btn" data-act="carry-edit-open" data-cid="' + esc(c.id) + '" aria-expanded="' + editOn + '">✎ 시간·분량 수정</button>' +
        '</div>' + warn + (editOn ? carryEditBoxHTML(c) : '') +
      '</div>' +
    '</li>';
  }
  function finalCardHTML() {
    var sp = sunCarrySplit();
    var items = sp.active;
    var tot = items.reduce(function (a, c) { return a + (Number(c.minutes) || 0); }, 0);
    var body;
    if (!items.length) {
      body = '<p class="final-empty">🎉 이번 주 이월 없음 — 월~토 계획을 다 지켰어요! 오늘은 <b>주간 복습</b>만 하면 돼요.</p>';
    } else {
      body = '<ul class="final-list">' + items.map(function (c) {
        return '<li class="final-row" data-final-item="' + esc(c.id) + '">' +
          '<span class="final-subj">' + esc(c.subject || '공부') + (c.area ? ' <em>' + esc(c.area) + '</em>' : '') + '</span>' +
          '<span class="final-title">' + esc(carryFinalTitle(c)) + '</span>' +
          '<span class="final-min">' + c.minutes + '분</span>' +
          '<button type="button" class="final-done" data-act="carry-done" data-cid="' + esc(c.id) + '">완료</button>' +
        '</li>';
      }).join('') + '</ul>';
    }
    var overHtml = '';
    if (sp.overflow.length) {
      var om = sp.overflow.reduce(function (a, c) { return a + (Number(c.minutes) || 0); }, 0);
      overHtml = '<div class="final-overflow" role="status">⚠️ <b>일요일 이월 상한 초과 ' + sp.overflow.length + '건 · ' + om + '분</b> — 일요일 가용 시간의 50%(최대 2건)까지는 자동 배치하고, 넘은 것은 이번 주 미완료로 비울 수 있어요.' +
        ' <button type="button" class="clear-overflow-btn" data-act="clear-overflow">이번 주 미완료 비우고 새 주 시작</button></div>';
    }
    return '<li class="final-card" data-final="1">' +
      '<div class="final-head"><strong>🔴 일요일 · 최종 해야 할 일</strong>' +
      '<span class="final-total">' + (items.length ? (items.length + '건 · ' + tot + '분') : '0건') + (sp.overflow.length ? (' · 상한 초과 ' + sp.overflow.length + '건') : '') + '</span></div>' +
      '<p class="final-guide">월~토에서 미루고 미뤄 여기까지 온 것만 모았어요. 일요일 가용 시간의 <b>50% · 최대 2건</b>까지만 자동 배치했어요. 끝내면 <b>완료</b>를 누르세요.</p>' + body + overHtml + '</li>';
  }

  function blockHTML(b, day, planb) {
    if (b.kind === 'break') {
      return '<li class="block block-break" data-block="' + b.id + '" data-break="1">' +
        '<div class="break-main">' +
          '<span class="b-time">' + esc(b.range) + '</span>' +
          '<span class="break-title">' + esc(b.title) + '</span>' +
          '<span class="break-note">' + esc(b.sub || '') + '</span>' +
        '</div></li>';
    }
    if (b.kind === 'fixed') {
      return '<li class="block block-fixed" data-block="' + b.id + '" data-fixed="1">' +
        '<div class="fixed-main">' +
          '<span class="ptag pt-고정">🔒 고정</span>' +
          '<span class="b-time">' + esc(b.range) + '</span>' +
          '<span class="b-text"><span class="b-title">' + esc(b.title) + '</span><span class="b-sub">' + esc(stripTags(b.sub || '')) + '</span></span>' +
        '</div></li>';
    }
    var open = !!openBlocks[b.id];
    var pbCore = !!(planb && planb.core[b.id]);
    var pbSkip = !!(planb && planb.skip[b.id]);
    var phaseCls = 'pt-' + (b.phase || '버퍼');
    var badgeTxt = b.kind === 'buffer' ? '여유 칸' : (phaseKo(b.phase) || '버퍼');
    if (b.kind === 'preview') { badgeTxt = '처음 뚫기 준비'; phaseCls = 'pt-공략'; }
    if (b.kind === 'recap') { badgeTxt = '보충'; phaseCls = 'pt-숙달'; }
    var isPhase = PHASES.indexOf(b.phase) >= 0;
    var stateCls = b.state ? ('st-' + b.state) : 'st-0';
    var stateTxt = b.deferred ? ('↩ ' + (DAY_KO[b.deferTo] || '') + ' 이월') : (isPhase ? (b.state ? STATE_TXT[b.state] : '미표시') : (b.kind === 'buffer' ? '여유' : '계획'));
    var seg = '';
    if (isPhase) {
      seg = '<div class="state-seg" role="group" aria-label="1·2·3번 상태">' +
        [1, 2, 3].map(function (s) {
          return '<button type="button" data-act="state" data-id="' + b.id + '" data-state="' + s + '" class="' + (b.state === s ? 'on' : '') + '" aria-pressed="' + (b.state === s) + '">' + s + '번</button>';
        }).join('') +
        '<button type="button" data-act="state" data-id="' + b.id + '" data-state="0" class="' + (b.state == null ? 'on' : '') + '" aria-pressed="' + (b.state == null) + '">미표시</button></div>';
    }
    /* v2.4 — 매일 계획 수정: 완료 / 오늘 못 함(내일로 미루기) / 시간·분량 수정 (+ 노란 안내 1줄 · 되돌리기) */
    var editOn = editBlockId === b.id;
    var editRow = '';
    if (isPhase) {
      editRow += '<div class="b-edit-row">';
      if (b.deferred) {
        editRow += '<button type="button" class="edit-btn is-deferred" data-act="undefer" data-id="' + b.id + '">↩ ' + esc(DAY_KO[b.deferTo] || '') + '요일로 이월됨 · 오늘 하기</button>';
      } else if (!(day && day.key === 'sun')) {
        editRow += '<button type="button" class="edit-btn defer-btn" data-act="defer" data-id="' + b.id + '">⏭ 오늘 못 함(내일로)</button>';
      }
      if (!b.deferred) editRow += '<button type="button" class="edit-btn time-btn" data-act="edit-open" data-id="' + b.id + '" aria-expanded="' + editOn + '">✎ 시간·분량 수정</button>';
      if (b.origEndMin != null && b.origEndMin !== b.endMin) editRow += '<button type="button" class="edit-btn restore-btn" data-act="edit-restore" data-id="' + b.id + '">↩ 원래 시간으로 복원</button>';
      editRow += '</div>';
    }
    var warnHtml = b.editWarn ? '<p class="edit-warn" role="status">⚠️ ' + esc(b.editWarn) + ' <button type="button" class="undo-btn" data-act="edit-undo" data-id="' + b.id + '">되돌리기</button></p>' : '';
    var editHtml = (editOn && isPhase && !b.deferred) ? blockEditBoxHTML(b) : '';
    return '<li class="block' + (b.done ? ' done' : '') + (b.deferred ? ' deferred' : '') + (b.editWarn ? ' warn' : '') + (open ? ' open' : '') + (pbCore ? ' planb-core' : '') + (pbSkip ? ' planb-skip' : '') + '" data-block="' + b.id + '">' +
      '<div class="block-main" role="button" tabindex="0" data-act="toggle" data-id="' + b.id + '" aria-expanded="' + open + '">' +
        '<span class="ptag ' + phaseCls + '">' + esc(badgeTxt) + '</span>' +
        (pbCore ? '<span class="planb-tag core">오늘 핵심</span>' : '') + (pbSkip ? '<span class="planb-tag skip">오늘은 건너뛰어도 OK</span>' : '') +
        '<span class="b-time">' + esc(b.time) + '</span>' +
        '<span class="b-text"><span class="b-title">' + esc(b.title) + '</span><span class="b-sub">' + esc(stripTags(b.sub || '')) + '</span></span>' +
        '<span class="b-right">' +
          '<button type="button" class="qchk' + (b.done ? ' on' : '') + '" data-act="qdone" data-id="' + b.id + '" aria-pressed="' + b.done + '" aria-label="완료 체크" title="완료 체크(카드를 펼치지 않고 바로 체크)"><span aria-hidden="true">✓</span></button>' +
          '<span class="b-state ' + stateCls + '">' + stateTxt + '</span>' +
        '<svg class="b-caret" viewBox="0 0 20 20" aria-hidden="true"><path d="M5 8l5 5 5-5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></span>' +
      '</div>' +
      '<div class="block-panel"' + (open ? '' : ' hidden') + '>' +
        '<p class="b-detail">' + b.detail + '</p>' +
        '<div class="b-actions">' +
          '<button type="button" class="chk" data-act="done" data-id="' + b.id + '" aria-pressed="' + b.done + '"><span class="ck">✓</span>' + (b.done ? '완료됨' : '완료 체크') + '</button>' + seg +
        '</div>' + editRow + warnHtml + editHtml +
        '<p class="b-tip">' + (b.range ? esc(b.range) + ' · ' : '') + (b.subject ? esc(b.subject + (b.area ? ' · ' + b.area : '')) + ' · ' : '') + '3번 = 모름(처음 뚫기) · 2번 = 겨우 앎(내 것 만들기) · 1번 = 완전 숙달(감각 유지)</p>' +
        '<p class="b-promo">2번 → 1번 승급 기준: <b>백지 테스트</b>(책 덮고 바로 설명) 또는 <b>오답 재풀이</b> 통과!</p>' +
      '</div>' +
    '</li>';
  }

  function dayCardHTML(day, week) {
    var st = dayStat(day);
    var todayIso = isoDate(new Date());
    var isToday = day.date === todayIso;
    var isSun = day.key === 'sun';
    var cls = 'day-card' + (isToday ? ' today' : '') + (isSun ? ' sunday' : '') + (day.off ? ' off' : '');
    /* v6 — 일요일은 상한(가용 50%·최대 2건) 안의 이월만 카드로 표시, 초과분은 overflow 안내로 */
    var carryHere = isSun ? sunCarrySplit().active : carryPending(day.key);
    var planb = planBInfo(day);
    /* v3 — 🔁 누적 5분 카드는 맨 위(rqHost) 1곳에만 표시 (7일 중복 제거) */
    var blocksInner = '';
    if (isSun) blocksInner += finalCardHTML();
    blocksInner += carryHere.map(carryCardHTML).join('');
    blocksInner += day.blocks.map(function (b) { return blockHTML(b, day, planb); }).join('');
    var hasInner = day.blocks.length || carryHere.length || isSun;
    /* v3 — 일요일 과부하 안내: 이월 ‘최종 해야 할 일’이 있으면 여유 칸·주간 보충을 대신해 먼저 처리 */
    var sunNote = '';
    if (isSun) {
      var sunSplit = sunCarrySplit();
      var sunCarry = sunSplit.active;
      if (sunCarry.length || sunSplit.overflow.length) {
        var scMins = sunCarry.reduce(function (a, c) { return a + (Number(c.minutes) || 0); }, 0);
        var sunCap = day.blocks.reduce(function (a, b) { return a + (b.kind === 'break' || b.kind === 'fixed' ? 0 : (b.endMin - b.startMin)); }, 0);
        var bufMins = day.blocks.filter(function (b) { return b.kind === 'buffer'; }).reduce(function (a, b) { return a + (b.endMin - b.startMin); }, 0);
        var recapMins = day.blocks.filter(function (b) { return b.kind === 'recap'; }).reduce(function (a, b) { return a + (b.endMin - b.startMin); }, 0);
        var overSun = scMins > (bufMins + recapMins);
        sunNote = '<div class="sun-overload-note" role="status">🔴 <b>일요일 최종 해야 할 일 ' + sunCarry.length + '건 · ' + scMins + '분</b> (가용 시간 ' + sunCap + '분의 50% = ' + sunSplit.capMin + '분 · 최대 2건 상한) — 밀린 공부 여유 칸(' + bufMins + '분)과 주간 보충(' + recapMins + '분)을 대신해서 <b>이월분부터</b> 끝내세요. ' +
          (overSun ? '<b>일요일 가용 시간(' + sunCap + '분)을 넘었어요 — 주간 총복습은 가볍게 보고 이월분만 처리하세요.</b>' : '남는 시간은 주간 총복습에 쓰면 돼요.') +
          (sunSplit.overflow.length ? ' <b>상한을 넘은 ' + sunSplit.overflow.length + '건은 아래 [이번 주 미완료 비우고 새 주 시작]으로 비울 수 있어요.</b>' : '') + '</div>';
      }
    }
    return '<article class="' + cls + '" data-day="' + day.key + '">' +
      '<header class="day-head"><h3><span class="dow' + (isSun ? ' sun' : '') + '">' + day.ko + '</span>' +
      '<span class="day-date">' + mdLabel(day.date) + ' ' + day.ko + '요일</span>' +
      (isToday ? '<span class="today-tag">오늘</span>' : '') +
      '<span class="day-span">' + esc(day.span || '') + '</span>' +
      (day.fixedN ? '<span class="day-fixed-tag">🔒 고정 ' + day.fixedN + '</span>' : '') +
      '</h3>' +
      '<span class="day-stat' + (st.total && st.done === st.total ? ' full' : '') + '">' + (st.total ? (st.done + '/' + st.total + ' 완료') : '학습 없음') + '</span></header>' +
      (isSun ? '<div class="day-theme-bar">일요일 · 보충 &amp; 주간 복습 데이 <span>월~토에서 밀린 최종 할 일 + 주간 복습</span></div>' : '') +
      (planb ? '<div class="planb-note" role="status">🌧 <b>오늘은 컨디션 난조 · Plan B</b> — <b>핵심 ' + planb.coreN + '칸</b>만 실행하면 오늘은 성공! 나머지 ' + planb.skipN + '칸은 오늘은 넘어가도 괜찮아요.</div>' : '') +
      sunNote +
      '<ul class="blocks">' + (hasInner ? blocksInner : '<li class="day-off">이 날은 배치된 학습 칸이 없습니다.</li>') + '</ul></article>';
  }

  function headStripHTML(p) {
    var arr = [];
    if (p.hope) arr.push('<span class="h-chip"><b>희망</b> ' + esc(p.hope) + '</span>');
    if (p.gpa) arr.push('<span class="h-chip"><b>내신</b> ' + esc(p.gpa) + '</span>');
    if (p.special1) arr.push('<span class="h-chip"><b>특강 1</b> ' + esc(p.special1) + '</span>');
    if (p.special2) arr.push('<span class="h-chip"><b>특강 2</b> ' + esc(p.special2) + '</span>');
    if (p.startDate) arr.push('<span class="h-chip"><b>시작일</b> ' + esc(fmtDate(p.startDate)) + '</span>');
    if (p.goal) arr.push('<span class="h-chip"><b>목표</b> ' + esc(p.goal) + '</span>');
    return arr.length ? arr.join('') : '';
  }
  function modeLabel(mode) { return mode === 'daily' ? '요일별 과목 집중형' : '매일 시간대별 멀티과목형'; }

  function renderCapacity() {
    var el = $('capacityCard');
    if (!el || !state.week || !state.profile) return;
    var rows = computeCapacity(state.week, state.profile);
    var modeTxt = (state.week.mode === 'daily' ? '① 요일별 과목 집중형' : '② 매일 시간대별 멀티과목형') + ' · 2028 수능 기준';
    el.innerHTML = '<h3 class="card-title">과목별 적정 분량 · 세부 영역 <span class="cap-mode">' + esc(modeTxt) + '</span></h3>' +
      '<ul class="cap-list">' + rows.map(function (r) {
        var chip, bookHtml, numsHtml;
        if (r.multi) {
          chip = r.over
            ? '<span class="cap-chip over">⚠️ 분량 초과 · 합계 ' + esc(r.goalSumTxt) + ' (약 ' + r.reqMin + '분) &gt; 가능 ' + r.capMin + '분 (' + r.overMin + '분 초과)</span>'
            : '<span class="cap-chip ok">적정 이내 · 합계 ' + esc(r.goalSumTxt) + ' (약 ' + r.reqMin + '분) ≤ 가능 ' + r.capMin + '분</span>';
          numsHtml = '과제 <b>' + r.taskMin + '분</b> · 시간 비중 <b>' + r.share + '%</b> · 가능 <b>' + r.capMin + '분</b>';
        } else {
          if (r.goal == null) chip = '<span class="cap-chip none">목표 미입력 · 적정 ' + r.adequate + esc(r.unit) + '</span>';
          else if (r.over) chip = '<span class="cap-chip over">⚠️ 분량 초과 · 목표 ' + r.goal + esc(r.unit) + ' &gt; 적정 ' + r.adequate + esc(r.unit) + ' (' + r.diff + esc(r.unit) + ' 초과)</span>';
          else chip = '<span class="cap-chip ok">적정 이내 · 목표 ' + r.goal + esc(r.unit) + ' ≤ 적정 ' + r.adequate + esc(r.unit) + '</span>';
          numsHtml = '과제 <b>' + r.taskMin + '분</b> · 시간 비중 <b>' + r.share + '%</b> · 적정 <b>' + r.adequate + '</b>' + esc(r.unit);
        }
        if (r.hasItems) {
          bookHtml = '<span class="cap-items">' + r.items.map(function (it) {
            return '<span class="cap-item' + (it.kind === '인강' ? ' lc' : '') + '">' + esc((it.kind === '인강' ? '인강 ' : '교재 ') + it.title + (it.vol ? ' ' + it.vol + it.unit : '')) + '</span>';
          }).join('') + '</span>';
        } else {
          bookHtml = r.book ? esc(r.book) : '<span class="cap-none-t">교재 미입력</span>';
        }
        var gline = (r.grade != null ? ('현재 ' + r.grade + (r.target != null ? ' → 목표 ' + r.target + '등급' : ' → 목표 미입력')) : '등급 미입력') +
          ' <i class="tier tier-' + r.tier + '">' + esc(r.tierKo) + '</i>';
        return '<li class="cap-row' + (r.over ? ' over' : '') + '" data-tier="' + r.tier + '">' +
          '<span class="cap-subj">' + esc(r.label) + (r.role ? '(' + esc(r.role) + ')' : '') + ' <small>' + esc(r.tag) + '</small><span class="cap-meta">' + gline + '</span></span>' +
          '<span class="cap-areas">' + (r.areas.length ? esc(r.areas.join(' · ')) : '<span class="cap-none-t">세부 영역 미선택</span>') + '</span>' +
          '<span class="cap-book' + (r.hasItems ? ' cap-book-multi' : '') + '">' + bookHtml + '</span>' +
          '<span class="cap-nums">' + numsHtml + '</span>' + chip + '</li>';
      }).join('') + '</ul>' +
      '<p class="hint cap-hint">적정 분량 = 이번 주 시간표에서 그 과목의 <b>분량 과제 시간</b>으로 가능한 양(국어 지문 20분 · 수학 문항 3분 · 영어 지문 15분 · 통합사회·통합과학 문항 4분 기준). <b>시간 비중</b>은 `현재 등급 − 목표 등급` 격차가 클수록 자동으로 커집니다. <b>성적대별 방식</b> — 기초권(4~9): 첫 교재 반복·공략↑, 문제 수 0.7배 / 중위권(3): 숙달(2→1)·유형 묶음→교차 / 상위권(1~2): 유지 최소화·실전 시간 압박·고난도 교차. 입력한 주간 목표가 적정량보다 많으면 <b>⚠️ 경고 칩</b>이 뜹니다. 교재·인강 목록에 분량을 넣으면 <b>단위별 기준 시간(문항 3~4분 · 지문 10~20분 · 강 30분 · 쪽 5분)으로 환산한 합계</b>로 초과를 계산합니다.</p>';
  }

  function weakTraceRows() {
    if (!state.profile || !state.week) return [];
    var subs = getSubjects(state.profile);
    var keys = [];
    subs.forEach(function (s) {
      var areas = s.areas.length ? s.areas : [''];
      areas.forEach(function (a) {
        keys.push({ key: s.label + '|' + a, name: s.label + (a ? ' · ' + a : '') });
      });
    });
    var list = state.evals.slice().sort(function (a, b) { return a.weekNo - b.weekNo; }).map(function (e) {
      return { no: e.weekNo, weak: e.weak || {}, cur: false };
    });
    var hasCur = false;
    list.forEach(function (x) { if (x.no === state.week.no) { hasCur = true; x.cur = true; x.weak = (state.week.review && state.week.review.weak) || x.weak; } });
    if (!hasCur) list.push({ no: state.week.no, weak: (state.week.review && state.week.review.weak) || {}, cur: true });
    var last4 = list.slice(-4);
    var rows = [];
    keys.forEach(function (k) {
      var vals = [], kw = '', any = false;
      last4.forEach(function (w) {
        var e = w.weak[k.key];
        var kv = e ? String(e.key || '').trim() : '';
        var wr = e ? String(e.wrong || '').trim() : '';
        var v = wr || (kv ? '0' : '');
        if (v) any = true;
        if (kv) kw = kv;
        vals.push({ v: v, cur: !!w.cur });
      });
      if (any) rows.push({ name: k.name, kw: kw || '(유형 미입력)', vals: vals });
    });
    return rows;
  }

  function renderWeakTrace() {
    var el = $('weakTraceCard');
    if (!el) return;
    var rows = weakTraceRows();
    if (!rows.length) {
      el.innerHTML = '<h3 class="card-title">이번 달 약점 추적</h3><p class="hint" style="margin:0">탭 3의 ‘일요일 평가’에서 세부 영역별 <b>취약 유형 키워드</b>와 <b>틀린 문항 번호</b>를 적으면, 여기에 주차별로 <b>‘/’ 누적</b>되어 보입니다. (예: 국어 · 독서 — 지문형시간소비 14,20 / 1 / 1(30분) / 0)</p>';
      return;
    }
    el.innerHTML = '<h3 class="card-title">이번 달 약점 추적 <span class="wt-legend">최근 4주 · ‘/’ 누적 · <b>굵게</b> = 이번 주</span></h3>' +
      '<ul class="wt-list">' + rows.map(function (r) {
        return '<li class="wt-row"><span class="wt-subj">' + esc(r.name) + '</span><span class="wt-key">' + esc(r.kw) + '</span><span class="wt-vals">' +
          r.vals.map(function (v) { return v.v ? (v.cur ? '<b>' + esc(v.v) + '</b>' : esc(v.v)) : '<span class="wt-empty">·</span>'; }).join(' <em>/</em> ') +
          '</span></li>';
      }).join('') + '</ul>';
  }

  function renderTab2() {
    var has = !!(state.week && state.profile);
    $('planEmpty').hidden = has;
    $('planBody').hidden = !has;
    if (!has) return;
    var week = state.week, s = computeStats(week), p = state.profile, w = week.weights;
    /* v4 — 계획표 제목 배너(제목을 적었을 때만 표시) */
    var ptb = $('planTitleBanner'), ptt = $('planTitleBannerText');
    var ptitleTxt = String(p.title || '').trim();
    if (ptb && ptt) {
      if (ptitleTxt) { ptt.textContent = ptitleTxt; ptb.hidden = false; } else { ptt.textContent = ''; ptb.hidden = true; }
    }
    $('planTitle').textContent = week.label + ' (' + shortRange(week.startDate) + ') · 미래인 321 학습법 주간 계획표';
    var modeTxt = week.mode === 'daily' ? '① 요일별 과목 집중형' : '② 매일 시간대별 멀티과목형(오전·오후·야간 3블록)';
    $('planSub').textContent = p.name + ' · ' + rangeLabel(week.startDate) + ' — ' + modeTxt + ' · 2028 수능 기준(국어·수학 통합형·선택 없음, 통합사회·통합과학 필수) · 점심·저녁 휴식은 비워 두고, 고정 일정(🔒)은 그대로 둔 채 월~토 빈 시간에만 배치합니다. 일요일은 보충 & 주간 복습 데이입니다.';
    var notice = $('planNotice');
    if (week.notice) { notice.hidden = false; notice.innerHTML = week.notice; } else { notice.hidden = true; notice.innerHTML = ''; }
    $('headStrip').innerHTML = headStripHTML(p);
    $('headStrip').hidden = !$('headStrip').innerHTML;
    renderUnitsCard();   /* v4 — 이번 주 단원 · 인강 테마 카드 */
    $('balanceWeek').textContent = week.no + '주차 · ' + week.label + ' · ' + rangeLabel(week.startDate) + ' · ' + p.name + (p.grade ? ' (' + p.grade + ')' : '');
    $('weightsChips').innerHTML = '<span class="w-chip">균형 목표</span>' +
      '<span class="w-chip c-gong">처음 뚫기 <b>' + w['공략'] + '</b></span>' +
      '<span class="w-chip c-suk">내 것 만들기 <b>' + w['숙달'] + '</b></span>' +
      '<span class="w-chip c-yu">감각 유지 <b>' + w['유지'] + '</b></span>' +
      '<span class="w-chip c-mode">' + esc(week.mode === 'daily' ? '요일별 집중형' : '시간대별 멀티과목형') + '</span>';
    PHASES.forEach(function (ph) {
      var bp = s.byPhase[ph], pc = pct(bp.d, bp.t);
      var cls = PHASE_CLS[ph], key = cls.slice(2); /* gong / suk / yu */
      $('fill-' + key).style.width = pc + '%';
      $('val-' + key).innerHTML = '<b>' + pc + '%</b> · ' + bp.d + '/' + bp.t;
    });
    var ct = carryTotals();
    $('planStats').innerHTML =
      '<span class="b-stat">완료 <b>' + s.done + '/' + s.total + '칸</b></span>' +
      '<span class="b-stat s1">1번 <b>' + s.states[1] + '</b></span>' +
      '<span class="b-stat s2">2번 <b>' + s.states[2] + '</b></span>' +
      '<span class="b-stat s3">3번 <b>' + s.states[3] + '</b></span>' +
      '<span class="b-stat">미표시 <b>' + s.none + '</b></span>' +
      '<span class="b-stat">하루 마무리 10분 <b>' + s.wrapDone + '/' + s.wrapTotal + '</b></span>' +
      '<span class="b-stat">일요일 총복습 <b>' + (s.weeklyDone ? '완료' : '전') + '</b></span>' +
      (ct.n ? '<span class="b-stat b-carry">↩ 이월 남음 <b>' + ct.n + '건 · ' + ct.mins + '분</b></span>' : '<span class="b-stat b-carry ok">↩ 이월 없음</span>') +
      (s.fixed ? '<span class="b-stat">🔒 고정 일정 <b>' + s.fixed + '</b></span>' : '');
    /* v2.4 — 상단 이월 배지(↩ 이월 남음) */
    var cb = $('carryBanner');
    if (cb) {
      if (ct.n) {
        var byDay = {};
        carryPending().forEach(function (c) { byDay[c.day] = (byDay[c.day] || 0) + (Number(c.minutes) || 0); });
        var parts = DAY_KEYS.filter(function (k) { return byDay[k]; }).map(function (k) { return (k === 'sun' ? '일요일 최종' : DAY_KO[k] + '요일') + ' ' + byDay[k] + '분'; });
        cb.hidden = false;
        cb.innerHTML = '<b>↩ 이월 남음</b> — ' + ct.n + '건 · ' + ct.mins + '분 (' + esc(parts.join(' · ')) + ') — 미룬 것은 다음 날 계획에 <b>↩ 이월</b>로 자동 반영돼요.';
      } else { cb.hidden = true; cb.innerHTML = ''; }
    }
    renderCapacity();
    renderWeakTrace();
    /* v3 — 🔁 누적 5분 카드는 맨 위 1곳에만 */
    var rqHost = $('rqHost');
    if (rqHost) { rqHost.hidden = false; rqHost.innerHTML = rqCardHTML({ key: 'top' }); }
    renderTodayBar();   /* v5.0 — 상단 한 줄 요약 (🎯 D-day·목표 · 오늘 달성률 미니 바 · 🔥 연속 기록) */
    /* v3 — [오늘만 보기 | 전체 보기] 토글 + 요일 빠른 이동(월~일) */
    var todayKey = dayOfDate(week, isoDate(new Date()));
    var bar = $('weekViewBar'); if (bar) bar.hidden = false;
    var vbT = $('vbToday'), vbA = $('vbAll');
    if (vbT) { vbT.classList.toggle('on', tab2View === 'today'); vbT.setAttribute('aria-pressed', tab2View === 'today'); }
    if (vbA) { vbA.classList.toggle('on', tab2View !== 'today'); vbA.setAttribute('aria-pressed', tab2View !== 'today'); }
    var shownKey = (tab2View === 'today') ? (tab2FocusDay || todayKey || (week.days[0] && week.days[0].key)) : null;
    var jumpBtns = document.querySelectorAll('#dayJump .dj-btn');
    for (var jb = 0; jb < jumpBtns.length; jb++) {
      var jk = jumpBtns[jb].getAttribute('data-jump');
      jumpBtns[jb].classList.toggle('today', jk === todayKey);
      jumpBtns[jb].classList.toggle('on', tab2View === 'today' && jk === shownKey);
    }
    var note2 = $('viewNote');
    if (note2) {
      if (tab2View === 'today') {
        if (todayKey && todayKey === shownKey) { note2.hidden = false; note2.innerHTML = '📅 오늘(' + DAY_KO[todayKey] + '요일) 계획만 보고 있어요 — <b>전체 보기</b>로 이번 주 전체를 볼 수 있어요.'; }
        else if (!todayKey) { note2.hidden = false; note2.innerHTML = '📅 이번 주 계획표 기간(' + shortRange(week.startDate) + ')에 오늘이 없어 <b>' + DAY_KO[shownKey] + '요일</b>을 먼저 보여 드려요 — 요일 버튼으로 옮겨 볼 수 있어요.'; }
        else { note2.hidden = false; note2.innerHTML = '📅 <b>' + DAY_KO[shownKey] + '요일</b> 계획을 보고 있어요 — <b>오늘만 보기</b>를 다시 누르면 오늘로 돌아와요.'; }
      } else { note2.hidden = true; note2.innerHTML = ''; }
    }
    var daysToShow = (tab2View === 'today') ? week.days.filter(function (d) { return d.key === shownKey; }) : week.days;
    $('weekList').innerHTML = daysToShow.map(function (d) { return dayCardHTML(d, week); }).join('');
  }

  /* ══════════════════════════════════════════════════════
     탭 3 — 일요일 평가 · 다음 주 생성
     ══════════════════════════════════════════════════════ */
  function weightsDiffText(before, after) {
    return '공략 ' + before['공략'] + '→' + after['공략'] + ' · 숙달 ' + before['숙달'] + '→' + after['숙달'] + ' · 유지 ' + before['유지'] + '→' + after['유지'];
  }
  function selfText(self) {
    if (!self) return '(미입력)';
    var parts = SELF_ITEMS.map(function (it) { return it.ko.replace('공부 계획 실천', '계획').replace('집중 시간 확보', '집중').replace('오답 복습 수행', '오답').replace('교재 반복학습', '반복') + ' ' + (self[it.key] != null ? self[it.key] : '-'); });
    return parts.join(' · ');
  }
  function selfAny(self) {
    return !!self && SELF_ITEMS.some(function (it) { return self[it.key] != null; });
  }

  function renderAdjustCard() {
    var card = $('adjustCard');
    var a = state.lastAdjust;
    if (!a || !state.week || a.forWeekNo !== state.week.no) { card.hidden = true; card.innerHTML = ''; return; }
    card.hidden = false;
    var boxes = ['공략', '숙달', '유지'].map(function (k) {
      var up = a.after[k] > a.before[k], down = a.after[k] < a.before[k];
      return '<div class="a-box' + (up ? ' up' : '') + '"><small>' + phaseKo(k) + (up ? ' ↑' : down ? ' ↓' : ' 그대로') + '</small><b>' + a.before[k] + '<span class="arrow">→</span>' + a.after[k] + '</b></div>';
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
        (e.self && selfAny(e.self) ? '<br>셀프체크: ' + esc(selfText(e.self)) : '') +
        (e.crisis ? '<br>위기–극복–위대함: ' + esc(e.crisis) : '') +
        '<br>다음 주 균형: ' + esc(weightsDiffText(e.before, e.after)) + '</div>';
    }).join('');
  }

  function renderWeakEditor() {
    var box = $('weakEditor');
    if (!box || !state.week || !state.profile) return;
    var rv = state.week.review;
    rv.weak = rv.weak || {};
    var subs = getSubjects(state.profile);
    var prev = null;
    state.evals.forEach(function (e) { if (e.weekNo < state.week.no && (!prev || e.weekNo > prev.weekNo)) prev = e; });
    var prevWeak = (prev && prev.weak) || {};
    var html = [];
    subs.forEach(function (sj) {
      var areas = sj.areas.length ? sj.areas : [''];
      areas.forEach(function (a) {
        var key = sj.label + '|' + a;
        var cur = rv.weak[key] || { key: '', wrong: '' };
        var pv = prevWeak[key] || {};
        var nm = sj.label + (a ? ' · ' + a : '');
        html.push('<div class="weak-row" data-key="' + esc(key) + '">' +
          '<span class="wk-name">' + esc(nm) + '</span>' +
          '<input class="input wk-key" type="text" maxlength="40" data-wk="key" aria-label="' + esc(nm + ' 취약 유형 키워드') + '" placeholder="' + esc(pv.key ? ('지난주: ' + pv.key) : '취약 유형 (예: 지문형시간소비)') + '" value="' + esc(cur.key || '') + '">' +
          '<input class="input wk-wrong" type="text" maxlength="40" data-wk="wrong" aria-label="' + esc(nm + ' 틀린 문항 번호') + '" placeholder="' + esc(pv.wrong ? ('지난주: ' + pv.wrong) : '틀린 번호 (예: 14, 20)') + '" value="' + esc(cur.wrong || '') + '">' +
          '</div>');
      });
    });
    box.innerHTML = html.join('');
  }

  function renderAchieveBox() {
    var box = $('achieveBox');
    if (!box || !state.week || !state.profile) return;
    var rv = state.week.review;
    rv.achieve = rv.achieve || {};
    var subs = getSubjects(state.profile);
    box.innerHTML = subs.map(function (sj) {
      var v = rv.achieve[sj.label];
      return '<div class="ach-row" data-subj="' + esc(sj.label) + '"><span class="ach-name">' + esc(sj.label) + ' <small>' + esc(sj.tag) + '</small></span>' +
        '<div class="ach-seg" role="radiogroup" aria-label="' + esc(sj.label + ' 성취 1~4') + '">' +
        [4, 3, 2, 1].map(function (n) {
          var on = String(v) === String(n);
          return '<button type="button" class="ach-btn' + (on ? ' on' : '') + '" data-ach="' + n + '" role="radio" aria-checked="' + on + '">' + n + '</button>';
        }).join('') + '</div></div>';
    }).join('');
  }

  function syncSelfButtons() {
    if (!state.week) return;
    var self = state.week.review.self || {};
    var rows = document.querySelectorAll('#selfCheck .self-row');
    for (var i = 0; i < rows.length; i++) {
      var key = rows[i].getAttribute('data-self');
      var btns = rows[i].querySelectorAll('.sc-btn');
      for (var j = 0; j < btns.length; j++) {
        var on = String(self[key]) === btns[j].getAttribute('data-self-val') && self[key] != null;
        btns[j].classList.toggle('on', on);
        btns[j].setAttribute('aria-checked', on ? 'true' : 'false');
      }
    }
  }

  function renderTab3() {
    var has = !!(state.week && state.profile);
    $('reviewEmpty').hidden = has;
    $('reviewBody').hidden = !has;
    if (!has) return;
    var week = state.week, s = computeStats(week), p = state.profile;
    $('reviewWeekLabel').textContent = week.no + '주차 · ' + shortRange(week.startDate) + ' · ' + week.label;
    /* v2.4 — 탭 3 일요일 점검에도 ‘일요일 · 최종 해야 할 일’을 같은 요약으로 연동 */
    var fCard = $('finalSummaryCard'), fList = $('finalSummaryList');
    if (fCard && fList) {
      var fsplit = sunCarrySplit();
      var fitems = fsplit.active;
      var fall = carryPending();
      var fmins = fitems.reduce(function (a, c) { return a + (Number(c.minutes) || 0); }, 0);
      fCard.hidden = false;
      fList.innerHTML = (fitems.length
        ? ('<p class="fs-lead">토요일까지 못 끝내고 <b>일요일 최종 해야 할 일</b>로 모인 것 — <b>' + fitems.length + '건 · ' + fmins + '분</b> (일요일 가용 시간의 50% · 최대 2건 상한)</p>' +
          '<ul class="final-list">' + fitems.map(function (c) {
            return '<li class="final-row" data-final-item="' + esc(c.id) + '"><span class="final-subj">' + esc(c.subject || '공부') + (c.area ? ' <em>' + esc(c.area) + '</em>' : '') + '</span><span class="final-title">' + esc(carryFinalTitle(c)) + '</span><span class="final-min">' + c.minutes + '분</span></li>';
          }).join('') + '</ul>')
        : ('<p class="final-empty">🎉 일요일 최종 해야 할 일 0건 — 월~토 계획을 모두 지켰어요! 오늘은 주간 복습만 하면 돼요.' + (fall.length ? ' (다른 날 이월 ' + fall.length + '건이 아직 남아 있어요)' : '') + '</p>')) +
        (fsplit.overflow.length ? ('<div class="final-overflow" role="status">⚠️ <b>일요일 이월 상한 초과 ' + fsplit.overflow.length + '건</b> — 이번 주 미완료로 비우고 새 주를 시작할 수 있어요. <button type="button" class="clear-overflow-btn" data-act="clear-overflow">이번 주 미완료 비우고 새 주 시작</button></div>') : '');
    }
    $('kpiGrid').innerHTML =
      '<div class="kpi"><small>전체 완료율</small><strong>' + pct(s.done, s.total) + '%</strong><span>' + s.done + '/' + s.total + '칸 완료</span></div>' +
      '<div class="kpi"><small>1번 · 완전 숙달</small><strong>' + s.states[1] + '</strong><span>변형도 실수 없이 빠르게</span></div>' +
      '<div class="kpi"><small>2번 · 겨우 앎</small><strong>' + s.states[2] + '</strong><span>복습 필수 — 숙달 대상</span></div>' +
      '<div class="kpi"><small>3번 · 모름</small><strong>' + s.states[3] + '</strong><span>예습 체크 — 공략 대상</span></div>';
    $('miniBars').innerHTML = PHASES.map(function (ph) {
      var bp = s.byPhase[ph], pc = pct(bp.d, bp.t);
      return '<div class="mbar-row"><span class="mname">' + phaseKo(ph) + '</span><span class="mbar-track"><i class="' + PHASE_CLS[ph] + '" style="width:' + pc + '%"></i></span><b>' + bp.d + '/' + bp.t + ' · ' + pc + '%</b></div>';
    }).join('') +
      '<p class="hint" style="margin:4px 0 0">하루 마무리 10분 <b>' + s.wrapDone + '/' + s.wrapTotal + '일</b> · 일요일 총복습 <b>' + (s.weeklyDone ? '완료' : '미완료') + '</b> · 밀린 공부 여유 칸 <b>' + (s.bufferDone ? '사용' : '여유') + '</b> · 미표시 <b>' + s.none + '</b>' + (s.fixed ? ' · 🔒 고정 일정 <b>' + s.fixed + '칸</b>' : '') + '</p>';

    /* v5.0 — 📊 이번 주 321 복습 성적표 카드 (딥네이비·샴페인골드 1장) */
    renderWeeklyReport();

    /* 평가 입력값 복원 */
    var rv = week.review || (week.review = defaultReview());
    if ($('rBlocked').value !== (rv.blocked || '')) $('rBlocked').value = rv.blocked || '';
    if ($('rCond').value !== (rv.cond || '')) $('rCond').value = rv.cond || '';
    if ($('rCrisis').value !== (rv.crisis || '')) $('rCrisis').value = rv.crisis || '';
    var calmBtns = document.querySelectorAll('#calmScale .calm-btn');
    for (var i = 0; i < calmBtns.length; i++) {
      var on = String(calmBtns[i].getAttribute('data-calm')) === String(rv.calm);
      calmBtns[i].classList.toggle('on', on);
      calmBtns[i].setAttribute('aria-checked', on ? 'true' : 'false');
    }
    syncSelfButtons();
    renderAchieveBox();
    renderWeakEditor();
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
    rv.crisis = $('rCrisis').value.trim();
    if (rv.calm == null) { showToast('평정심 점수(1~5)를 먼저 골라 주세요.'); return; }
    var s = computeStats(state.week);
    var dec = decideAdjust(state.week.weights, s, rv);
    var nextNo = state.week.no + 1;
    var nextStart = addDays(state.week.startDate, 7);
    var notice = '지난주(' + state.week.no + '주차) 평가에서 <b>' + esc(dec.label) + '</b>(으)로 조정된 ' + nextNo + '주차 계획표입니다. 균형 목표 — ' + weightsDiffText(state.week.weights, dec.weights) + '.';
    var nextWeek = buildWeek(state, {
      no: nextNo, startDate: nextStart, weights: dec.weights, goal: dec.goal,
      blocked: rv.blocked, calm: rv.calm, calmRoutine: dec.calmRoutine, notice: notice,
      lowFocus: dec.lowFocus, lowReview: dec.lowReview, priority: [dec.priority, dec.priority2].filter(Boolean)
    });
    state.preview = nextWeek;
    state.lastAdjust = {
      forWeekNo: state.week.no, nextWeekNo: nextNo, nextStart: nextStart,
      before: Object.assign({}, state.week.weights), after: Object.assign({}, dec.weights),
      label: dec.label, reasonsHtml: dec.reasonsHtml, reasonsPlain: dec.reasonsPlain, changesPlain: dec.changesPlain,
      states: { 1: s.states[1], 2: s.states[2], 3: s.states[3] },
      lowFocus: dec.lowFocus, lowReview: dec.lowReview, priority: dec.priority, priority2: dec.priority2 || ''
    };
    var rec = {
      weekNo: state.week.no, startDate: state.week.startDate, done: s.done, total: s.total, pct: pct(s.done, s.total),
      states: { 1: s.states[1], 2: s.states[2], 3: s.states[3] }, none: s.none,
      wrapDone: s.wrapDone, wrapTotal: s.wrapTotal, weeklyDone: s.weeklyDone,
      blocked: rv.blocked, calm: rv.calm, cond: rv.cond,
      self: Object.assign({}, rv.self || {}), crisis: rv.crisis,
      weak: JSON.parse(JSON.stringify(rv.weak || {})), achieve: Object.assign({}, rv.achieve || {}),
      label: dec.label, before: Object.assign({}, state.week.weights), after: Object.assign({}, dec.weights)
    };
    var replaced = false;
    for (var i = 0; i < state.evals.length; i++) if (state.evals[i].weekNo === rec.weekNo) { state.evals[i] = rec; replaced = true; break; }
    if (!replaced) state.evals.push(rec);
    saveState();
    renderTab3();
    showToast(nextNo + '주차 계획표가 만들어졌습니다 — “' + nextNo + '주차 계획표 보기”를 눌러 확인하세요.');
    /* v3.2 — 일요일 점검 저장 → 학원 자동 연결로 즉시 전송 */
    cloudNotify('일요일점검', true);
  }

  function viewPreview() {
    if (!state.preview) return;
    state.week = state.preview;
    state.preview = null;
    state.lastAdjust = null;
    openBlocks = {};
    openCarry = {}; editBlockId = null; editCarryId = null;
    saveState();
    renderAll();
    activateTab(2);
    showToast(state.week.no + '주차 계획표입니다. 이번 주도 화이팅!');
  }

  /* ══════════════════════════════════════════════════════
     원장님 상담용 요약 (텍스트 · A4 점검표 인쇄 HTML)
     ══════════════════════════════════════════════════════ */
  function gradeStr(p) {
    var out = [], tg = p.targets || {};
    function add(lbl, cur, tgt) {
      if (cur == null) return;
      out.push(lbl + ' ' + cur + (tgt != null ? '→' + tgt : ''));
    }
    add('국어', p.grades.kor, tg.kor); add('수학', p.grades.math, tg.math); add('영어', p.grades.eng, tg.eng);
    add('통합사회', p.grades.tam1, tg.tam1); add('통합과학', p.grades.tam2, tg.tam2);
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
    L.push('학생: ' + p.name + (p.grade ? ' (' + p.grade + ')' : '') + (p.goal ? ' · 목표: ' + p.goal : '') + (p.title ? ' · 계획표 제목: ' + p.title : ''));
    var head = [];
    if (p.hope) head.push('희망 ' + p.hope);
    if (p.gpa) head.push('내신 ' + p.gpa);
    if (p.special1) head.push('특강1 ' + p.special1);
    if (p.special2) head.push('특강2 ' + p.special2);
    if (p.startDate) head.push('시작일 ' + fmtDate(p.startDate));
    if (head.length) L.push('머리표: ' + head.join(' · '));
    L.push('등급: ' + gradeStr(p));
    L.push('수능 기준: 2028 (국어·수학 통합형·선택 없음 / 영어 / 통합사회·통합과학 필수)');
    var itemLines = [];
    SUBJ_IDS.forEach(function (id) {
      var its = subjItemsOf(p, id);
      if (its.length) itemLines.push((SUBJ_ROWS[id].name) + ': ' + its.map(function (it) { return (it.kind === '인강' ? '인강 ' : '') + it.title + (it.vol ? ' ' + it.vol + (it.unit || '') : ''); }).join(' / '));
    });
    if (itemLines.length) L.push('과목별 교재·인강: ' + itemLines.join(' || '));
    var uarrS = (selectedUnits && selectedUnits.length) ? selectedUnits : ((p && p.units) || []);
    if (uarrS.length) L.push('이번 주 단원 · 테마: ' + uarrS.map(unitItemFullText).join(' / '));
    L.push('배치: ' + modeLabel(week.mode) + ' · ' + scheduleText(p.schedule, p.after22) + (p.fixed && p.fixed.length ? ' · 고정: ' + fixedSummary(p) : ''));
    L.push('생활: 집중 ' + p.focus + '분');
    L.push('성향: ' + (TYPE_RX[p.type] ? TYPE_RX[p.type].shortName + ' → ' + TYPE_RX[p.type].line : '미선택'));
    var hasSubjectItems = SUBJ_IDS.some(function (id) { return subjItemsOf(p, id).length > 0; });
    if (!hasSubjectItems) {
      L.push('교재: ' + (p.books.length ? itemsStr(p.books) : '(미입력)'));
      L.push('인강: ' + (p.lectures.length ? itemsStr(p.lectures) : '(미입력)'));
    }
    L.push('');
    L.push('■ ' + week.label + ' (' + shortRange(week.startDate) + ') · ' + week.no + '주차 주간 평가');
    L.push('· 완료 ' + s.done + '/' + s.total + '칸 (' + pct(s.done, s.total) + '%) — 공략 ' + s.byPhase['공략'].d + '/' + s.byPhase['공략'].t +
      ' · 숙달 ' + s.byPhase['숙달'].d + '/' + s.byPhase['숙달'].t + ' · 유지 ' + s.byPhase['유지'].d + '/' + s.byPhase['유지'].t);
    L.push('· 1번 ' + s.states[1] + ' · 2번 ' + s.states[2] + ' · 3번 ' + s.states[3] + ' (미표시 ' + s.none + ')');
    L.push('· 하루 마무리 10분 ' + s.wrapDone + '/' + s.wrapTotal + '일 · 일요일 총복습: ' + (s.weeklyDone ? '완료' : '미완료'));
    L.push('· 가장 막힌 단원(3번): ' + (rv.blocked || '(미입력)'));
    L.push('· 평정심: ' + (rv.calm != null ? rv.calm + '/5' : '(미입력)') + (rv.cond ? ' · 컨디션: ' + rv.cond : ''));
    if (selfAny(rv.self)) L.push('· 셀프체크: ' + selfText(rv.self));
    if (rv.crisis) L.push('· 위기–극복–위대함: ' + rv.crisis);
    var ach = rv.achieve || {};
    var achKeys = Object.keys(ach).filter(function (k) { return ach[k] != null; });
    if (achKeys.length) L.push('· 과목 성취: ' + achKeys.map(function (k) { return k + ' ' + ach[k]; }).join(' · '));
    var wt = weakTraceRows();
    if (wt.length) {
      L.push('');
      L.push('■ 약점 추적 (주간 / 누적, 굵게 = 이번 주)');
      wt.forEach(function (r) { L.push('· ' + r.name + ' — ' + r.kw + ' : ' + r.vals.map(function (v) { return v.v || '·'; }).join(' / ')); });
    }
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

  /* ══ v6.0 — A4 1장 상담용 「일루미 3축 주간 학습 처방표」 ══ */
  function v6AxisModel() {
    var p = state.profile, week = state.week;
    if (!p || !week) return null;
    var subs = getSubjects(p);
    var caps = computeCapacity(week, p);
    var capBy = {};
    caps.forEach(function (r) { capBy[r.label] = r; });
    var byW = subs.slice().sort(function (a, b) { return (b.weight || 0) - (a.weight || 0) || ((b.grade || 0) - (a.grade || 0)); });
    var top = byW.slice(0, 2).map(function (s) {
      var its = (s.items || []).filter(function (it) { return it.title && it.vol > 0; });
      var goalTxt = '';
      if (its.length) goalTxt = its.map(function (it) { return it.title + ' ' + it.vol + it.unit; }).join(' · ');
      else if (s.goal != null) goalTxt = s.goal + s.unit + ' (주간 목표)';
      else if (capBy[s.label]) goalTxt = '적정 ' + capBy[s.label].adequate + s.unit + ' (주간)';
      return { label: s.label, weight: s.weight, goalTxt: goalTxt, share: capBy[s.label] ? capBy[s.label].share : 0 };
    });
    var perSub = {}, totalMin = 0;
    week.days.forEach(function (d) {
      (d.blocks || []).forEach(function (b) {
        if (b.kind === 'fixed' || b.kind === 'break') return;
        var m = b.endMin - b.startMin;
        if (b.subject && b.cap) {
          var o = perSub[b.subject] || (perSub[b.subject] = { total: 0, gong: 0, suk: 0, yu: 0 });
          o.total += m;
          if (b.phase === '공략') o.gong += m; else if (b.phase === '숙달') o.suk += m; else if (b.phase === '유지') o.yu += m;
        }
        if (b.phase && PHASES.indexOf(b.phase) >= 0) totalMin += m;
      });
    });
    var avail = 0;
    DAY_KEYS.forEach(function (k) { avail += freeSegmentsForDay(p, k).reduce(function (a, g) { return a + (g.e - g.s); }, 0); });
    return { p: p, week: week, top: top, perSub: perSub, totalMin: totalMin, avail: avail, avg: Math.round(totalMin / 7), subs: subs };
  }
  function fmtHours(mins) { mins = Math.max(0, Math.round(mins)); return Math.floor(mins / 60) + '시간 ' + pad2(mins % 60) + '분'; }
  function summaryHTML() {
    var m = summaryModel();
    if (!m) return '';
    var ax = v6AxisModel();
    var p = m.p, week = m.week;
    var h = '';
    h += '<div class="ps-v6">';
    h += '<h1>일루미대입 × 미래인독학재수학원 주간 학습 처방표</h1>';
    h += '<table class="ps-head ps-v6-head"><tbody>';
    h += '<tr><th>학생명</th><td>' + esc(p.name) + (p.grade ? ' <small>' + esc(p.grade) + '</small>' : '') + '</td><th>대상</th><td>2028 수능</td>' +
      '<th>적용 주차</th><td>' + esc(week.no + '주차 · ' + rangeLabel(week.startDate)) + '</td><th>주간 목표</th><td>' + esc(p.goal || '—') + '</td></tr>';
    h += '<tr><th>배치 방식</th><td>' + esc(week.mode === 'daily' ? '① 요일별 집중형' : '② 시간대별 멀티과목형') + '</td><th>공부 시간</th><td colspan="3">' + esc(scheduleText(p.schedule, p.after22)) + '</td><th>계획표 제목</th><td>' + esc(p.title || '—') + '</td></tr>';
    h += '</tbody></table>';
    h += '<h2>주간 321 시간표 요약 <small>3번 처음 뚫기 · 2번 내 것 만들기 · 1번 감각 유지</small></h2>';
    h += '<table class="ps-grid ps-v6-grid"><thead><tr><th>과목</th><th>주간 배정</th><th>3 · 2 · 1 비율 막대 (처음 뚫기 / 내 것 만들기 / 감각 유지)</th><th>주간 목표 · 교재</th></tr></thead><tbody>';
    (ax ? ax.subs : []).forEach(function (sj) {
      var o = (ax.perSub || {})[sj.label] || { total: 0, gong: 0, suk: 0, yu: 0 };
      var w1 = o.total ? Math.round(o.gong / o.total * 100) : 0;
      var w2 = o.total ? Math.round(o.suk / o.total * 100) : 0;
      var w3 = Math.max(0, 100 - w1 - w2);
      var its = (sj.items || []).filter(function (it) { return it.title; });
      var goalTxt = its.length ? its.map(function (it) { return it.title + (it.vol ? ' ' + it.vol + it.unit : ''); }).join(' · ')
        : (sj.goal != null ? (sj.goal + sj.unit) : '—');
      var gtxt = sj.grade != null ? (sj.grade + '등급' + (sj.target != null ? '→' + sj.target + '등급' : '')) : '등급 미입력';
      h += '<tr><th class="subj">' + esc(sj.label) + '<br><small>' + esc(gtxt) + '</small></th>' +
        '<td class="ps-v6-min">' + fmtHours(o.total) + '</td>' +
        '<td><span class="ps-stack"><i class="g" style="width:' + w1 + '%"></i><i class="s" style="width:' + w2 + '%"></i><i class="y" style="width:' + w3 + '%"></i></span>' +
        '<span class="ps-stack-txt">' + (o.total ? ('3번 ' + w1 + '% · 2번 ' + w2 + '% · 1번 ' + w3 + '%') : '배정 없음') + '</span></td>' +
        '<td>' + esc(goalTxt) + '</td></tr>';
    });
    h += '</tbody></table>';
    /* 하단 신규 영역: 일루미 3축 관리 진단 (A4 하단 3단 박스 고정 배치) */
    var topTxt = (ax && ax.top.length) ? ax.top.map(function (t) {
      return t.label + ' (' + t.share + '%)' + (t.goalTxt ? ' — ' + t.goalTxt : '');
    }).join(' / ') : '—';
    h += '<h2>일루미 3축 관리 진단</h2>';
    h += '<table class="ps-axes"><tbody><tr>';
    h += '<td class="ps-axis"><h3>① 학업역량</h3><small>이번 주 반드시 뚫을 핵심</small>' +
      '<p><b>자동</b> 최우선 공략 과목: ' + esc(topTxt) + '</p>' +
      '<p class="chk">☐ 2번 → 1번 승급 검증 기준 확인 (백지 테스트 / 오답 재풀이 통과 시에만 완료 처리)</p>' +
      '<p class="memo">원장 처방 메모: <span class="ps-line"></span></p></td>';
    h += '<td class="ps-axis"><h3>② 습관</h3><small>매일 지킬 최소 실행선과 Plan B</small>' +
      '<p><b>자동</b> 주간 목표 실행 시간: <b>일 평균 ' + fmtHours(ax ? ax.avg : 0) + '</b> · 가용 시간(식사·고정 일정 제외) 주 ' + fmtHours(ax ? ax.avail : 0) + '</p>' +
      '<p class="chk">☐ 평일 시작 시각 고정 (00:00 착석) &nbsp; ☐ 컨디션 난조 시 Plan B(핵심 50%) 적용 기준 합의</p>' +
      '<p class="memo">이번 주 지킬 최소 루틴 1가지: <span class="ps-line"></span></p></td>';
    h += '<td class="ps-axis"><h3>③ 심리</h3><small>주간 부담도 및 일요일 리셋 점검</small>' +
      '<p>학생 체감 난이도: (1) 매우 여유 &nbsp; (2) 적당함 &nbsp; (3) 약간 벅참 &nbsp; (4) 과부하</p>' +
      '<p class="chk">☐ 핵심 2건만 일요일 이월 &nbsp; ☐ 초과분은 죄책감 없이 비우고 다음 주 재설계</p>' +
      '<p class="memo">이번 주 응원·코멘트: <span class="ps-line"></span></p></td>';
    h += '</tr></tbody></table>';
    h += '<p class="ps-fixed-note">본 계획표는 현재 학습 상태와 가용 시간을 바탕으로 설계한 주간 실행안이며, 매주 일요일 점검을 통해 학생의 실제 속도에 맞게 조정합니다. 입력된 기록은 현재 기기의 브라우저에만 저장되므로 상담 후 [백업 저장]을 권장합니다.</p>';
    h += '</div>';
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
     v3 — 탭 2 보기 상태 · JSON 백업/복원 · 공유 · 영상 · 인앱 안내
     ══════════════════════════════════════════════════════ */
  var tab2View = 'all';        /* 'all' | 'today' */
  var tab2FocusDay = null;     /* 오늘만 보기에서 옮겨 본 요일 */
  function dayOfDate(week, iso) {
    if (!week || !week.days) return null;
    for (var i = 0; i < week.days.length; i++) if (week.days[i].date === iso) return week.days[i].key;
    return null;
  }
  function backupData() {
    var payload = { app: 'miraein-321-planner', version: 'v6.0', exportedAt: new Date().toISOString(), state: state };
    var blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    var d = new Date();
    a.href = url;
    a.download = '미래인_321계획표_백업_' + d.getFullYear() + pad2(d.getMonth() + 1) + pad2(d.getDate()) + '.json';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
    showToast('💾 내 데이터를 .json 파일로 백업했습니다 — 브라우저 기록을 지우기 전에 다시 불러올 수 있어요.');
  }
  function restoreDataText(text) {
    var parsed;
    try { parsed = JSON.parse(text); } catch (e) { showToast('백업 파일을 읽지 못했어요 — 올바른 .json 파일인지 확인해 주세요.'); return false; }
    var raw = (parsed && parsed.state) ? parsed.state : parsed;
    var next = sanitizeState(JSON.parse(JSON.stringify(raw)));
    if (!next) { showToast('이 계획표의 백업 파일이 아니에요 — 불러오지 않았습니다.'); return false; }
    state = next;
    saveState();
    openBlocks = {}; openCarry = {}; editBlockId = null; editCarryId = null;
    if (state.profile) fillFormFromProfile(state.profile);
    renderAll();
    if (state.profile && state.week) { tab2View = 'all'; tab2FocusDay = null; activateTab(2); }
    else activateTab(1);
    showToast('📥 백업에서 복원했습니다' + (state.week ? ' — ' + (state.week.no || 1) + '주차 계획표를 불러왔어요.' : '.'));
    return true;
  }
  function onRestoreFile(e) {
    var f = e.target.files && e.target.files[0];
    if (!f) return;
    var reader = new FileReader();
    reader.onload = function () {
      var ok = window.confirm('지금 이 기기에 저장된 데이터를 백업 파일로 바꿉니다. 계속할까요?');
      if (ok) restoreDataText(String(reader.result || ''));
      var inp = $('restoreFile'); if (inp) inp.value = '';
    };
    reader.onerror = function () { showToast('백업 파일을 읽지 못했어요.'); };
    reader.readAsText(f);
  }
  function shareSummary() {
    var text = summaryText();
    if (navigator.share && typeof navigator.share === 'function') {
      try {
        navigator.share({ title: '미래인 321 학습법 주간 계획표 · 상담 요약', text: text }).then(function () {
          showToast('📤 공유 창을 열었어요.');
        }, function (err) {
          if (err && err.name === 'AbortError') return;
          copySummary();
        });
      } catch (e) { copySummary(); }
    } else {
      copySummary();
      showToast('이 브라우저는 공유 기능이 없어 상담 요약을 복사했어요 — 카톡·문자에 붙여넣어 보내세요.');
    }
  }

  /* 🎥 321 설명 영상 미니 플레이어 — 누를 때만 youtube-nocookie iframe 지연 로드(온라인일 때만) */
  var VIDEOS = {
    '0': { id: 'G8n9lRfembQ', watch: 'https://www.youtube.com/watch?v=G8n9lRfembQ' },
    '2': { id: 'ZZPqKllK0Ts', watch: 'https://www.youtube.com/watch?v=ZZPqKllK0Ts' },
    '1': { id: 'qj_9iBatkfI', watch: 'https://www.youtube.com/watch?v=qj_9iBatkfI' }
  };
  var videoKey = '0', videoOpen = false, videoMain = 'video';
  function videoOnline() { return !(typeof navigator.onLine === 'boolean' && navigator.onLine === false); }
  /* v3.1 — 창 최상단 메인 탭: 🎥 설명 영상 | 📖 사용설명서(인라인·오프라인) */
  function showMainTab(name) {
    if (name !== 'guide') name = 'video';
    videoMain = name;
    var tabs = document.querySelectorAll('#videoPlayer .vp-main-tab');
    for (var i = 0; i < tabs.length; i++) {
      var on = tabs[i].getAttribute('data-vmain') === name;
      tabs[i].classList.toggle('on', on);
      tabs[i].setAttribute('aria-selected', on ? 'true' : 'false');
      tabs[i].tabIndex = on ? 0 : -1;
    }
    var pv = $('vpPaneVideo'), pg = $('vpPaneGuide'), ext = $('vpExtLink'), ti = $('vpTitle');
    if (pv) pv.hidden = name !== 'video';
    if (pg) pg.hidden = name !== 'guide';
    if (ext) ext.hidden = name !== 'video';
    if (ti) ti.textContent = name === 'guide' ? '📖 321 사용설명서' : '🎥 321 설명 영상';
    if (name === 'video') {
      showVideoTab(videoKey);
    } else {
      var fr0 = $('vpIframe'), off0 = $('vpOffline');
      if (fr0) { fr0.hidden = true; fr0.removeAttribute('src'); }
      if (off0) { off0.hidden = false; off0.textContent = '인터넷 연결 시 재생됩니다'; }
      var g = $('vpGuide'); if (g) g.scrollTop = 0;
    }
  }
  function showVideoTab(key) {
    if (!VIDEOS[key]) key = '0';
    videoKey = key;
    var tabs = document.querySelectorAll('#videoPlayer .vp-tab');
    for (var i = 0; i < tabs.length; i++) {
      var on = tabs[i].getAttribute('data-vid') === key;
      tabs[i].classList.toggle('on', on);
      tabs[i].setAttribute('aria-selected', on ? 'true' : 'false');
    }
    var ext = $('vpExtLink'); if (ext) ext.href = VIDEOS[key].watch;
    var fr = $('vpIframe'), off = $('vpOffline');
    if (!videoOnline()) {
      if (fr) { fr.hidden = true; fr.removeAttribute('src'); }
      if (off) { off.hidden = false; off.textContent = '인터넷 연결 시 재생됩니다'; }
      return;
    }
    if (fr) {
      fr.hidden = false;
      fr.src = 'https://www.youtube-nocookie.com/embed/' + VIDEOS[key].id + '?rel=0&autoplay=1&playsinline=1';
    }
    if (off) off.hidden = true;
  }
  function openVideo(key) {
    var box = $('videoPlayer'); if (!box) return;
    box.hidden = false; videoOpen = true;
    var openers = document.querySelectorAll('.js-video-open');
    for (var i = 0; i < openers.length; i++) openers[i].setAttribute('aria-expanded', 'true');
    if (videoMain === 'guide') showMainTab('guide');
    else showVideoTab(key || videoKey);
  }
  function closeVideo() {
    var box = $('videoPlayer'); if (!box) return;
    box.hidden = true; videoOpen = false;
    var openers = document.querySelectorAll('.js-video-open');
    for (var i = 0; i < openers.length; i++) openers[i].setAttribute('aria-expanded', 'false');
    var fr = $('vpIframe'); if (fr) { fr.removeAttribute('src'); fr.hidden = true; }
  }
  function bindVideo() {
    var openers = document.querySelectorAll('.js-video-open');
    for (var i = 0; i < openers.length; i++) (function (b) {
      b.addEventListener('click', function () { openVideo(b.getAttribute('data-vid') || videoKey); });
    })(openers[i]);
    var close = $('vpClose'); if (close) close.addEventListener('click', closeVideo);
    var tabs = document.querySelectorAll('#videoPlayer .vp-tab');
    for (var j = 0; j < tabs.length; j++) (function (t) {
      t.addEventListener('click', function () { showVideoTab(t.getAttribute('data-vid')); });
    })(tabs[j]);
    var mtabs = document.querySelectorAll('#videoPlayer .vp-main-tab');
    for (var k = 0; k < mtabs.length; k++) (function (t) {
      t.addEventListener('click', function () { showMainTab(t.getAttribute('data-vmain')); });
    })(mtabs[k]);
    var fr = $('vpIframe');
    if (fr) fr.addEventListener('error', function () {
      fr.hidden = true;
      var off = $('vpOffline'); if (off) { off.hidden = false; off.textContent = '인터넷 연결 시 재생됩니다'; }
    });
    window.addEventListener('offline', function () { if (videoOpen && videoMain === 'video') showVideoTab(videoKey); });
    window.addEventListener('online', function () { if (videoOpen && videoMain === 'video') showVideoTab(videoKey); });
  }
  function detectInApp() {
    var ua = navigator.userAgent || '';
    if (/KAKAOTALK/i.test(ua)) {
      var b = $('inappBanner'); if (b) b.hidden = false;
    }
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
    if (Number(n) === 2) renderTab2();
    if (Number(n) === 3) renderTab3();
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
      calmRoutine: false, notice: w.notice || '', lowFocus: !!w.lowFocus, priority: (state.profile && state.profile.urgent) || []
    });
    openBlocks = {};
    openCarry = {}; editBlockId = null; editCarryId = null;
    saveState();
    renderAll();
    showToast(w.no + '주차 계획표를 다시 만들었습니다.');
  }

  function resetAll() {
    var ok = window.confirm('내 계획표 기록 전체를 삭제합니다 — 설정·계획표·평가·복습 기록이 모두 지워지고 복구할 수 없어요. 계속할까요?');
    if (!ok) return;
    try { localStorage.removeItem(STORAGE_KEY); } catch (e) { /* ignore */ }
    state = defaultState();
    draft = { books: [], lectures: [], areas: { '국어': [], '수학': [], '영어': [], '탐구1': [], '탐구2': [] }, fixed: [], subjectItems: { kor: [], math: [], eng: [], tam1: [], tam2: [] } };
    openBlocks = {};
    openCarry = {}; editBlockId = null; editCarryId = null;
    fxSelDays = [];
    tab2View = 'all'; tab2FocusDay = null;
    var form = $('diagForm');
    form.reset();
    setRadio('mode', 'multi');
    SUBJ_IDS.forEach(function (id) { draft.subjectItems[id] = [emptyBk(), emptyBk(), emptyBk()]; });
    applyCurriculum({ resetAreas: true });
    fillSchedule(defaultSchedule());
    setVal('f-break1-s', '12:00'); setVal('f-break1-e', '13:00'); setVal('f-break2-s', '18:00'); setVal('f-break2-e', '19:00');
    QK = { sit: '', start: '', pace: '', urgent: [] };
    qRenderAll();
    $('f-after22').checked = false; $('after22Row').hidden = true;
    var a22h = $('after22Hint'); if (a22h) a22h.hidden = true;
    setRadio('focus', '40');
    setRadio('rest', '10');
    renderAreaChips(); renderFixedList();
    renderChips('books'); renderChips('lectures'); renderRx();
    updateSchedSummary();
    syncGradeUI();
    /* v4 — 계획표 제목 · 단원/테마 · 서랍 상태 초기화 */
    cloudWrite(K_PLAN_TITLE, null);
    cloudWrite(K_UNITS_DRAFT, null);
    /* v5.0 — 연속 기록 · 복습 처리 기록 초기화 */
    cloudWrite(V5.K_DAILY, null);
    cloudWrite(V5.K_RLOG, null);
    selectedUnits = [];
    unitView = { subjectId: '', courseId: '' };
    var udr = $('unitDrawer'); if (udr) udr.open = false;
    var tform = $('themeForm'); if (tform) tform.hidden = true;
    var tbtn = $('btnThemeOpen'); if (tbtn) tbtn.setAttribute('aria-expanded', 'false');
    renderUnitDrawer();
    renderUnitsCard();
    cloudSyncFromProfile();
    var detAll = $('detAll'); if (detAll) detAll.open = false;
    $('diagError').hidden = true;
    renderAll();
    activateTab(1);
    showToast('내 계획표 기록을 모두 삭제했습니다.');
  }

  /* ══ v6.0 — 원장 패드 → 학생 폰 인계 (서버 없음 · URL 해시 / Base64 코드) ══ */
  var QK = { sit: '', start: '', pace: '', urgent: [] };
  var QK_START_DEF = { hs: '18:00', nsu: '08:30' };
  function qStartOpts(sit) { return sit === 'nsu' ? ['08:30', '09:00'] : ['17:00', '18:00', '19:00']; }
  function qRenderStart() {
    var row = $('qStartRow'), host = $('qStartBtns'), lab = $('qStartLab');
    if (!row || !host) return;
    if (!QK.sit) { row.hidden = true; host.innerHTML = ''; return; }
    var opts = qStartOpts(QK.sit);
    if (opts.indexOf(QK.start) < 0) QK.start = QK_START_DEF[QK.sit] || opts[0];
    if (lab) lab.textContent = QK.sit === 'nsu' ? '매일 공부 시작 시각' : '평일 공부 시작 시각';
    host.innerHTML = opts.map(function (t) {
      var on = QK.start === t;
      return '<button type="button" class="q-start-btn' + (on ? ' on' : '') + '" data-start="' + t + '" aria-pressed="' + on + '">' + t + '</button>';
    }).join('');
    row.hidden = false;
  }
  function qRenderAll() {
    var qerr = $('quickError'); if (qerr) qerr.hidden = true;
    document.querySelectorAll('#quickForm .q-sit .q-opt').forEach(function (b) {
      var on = b.getAttribute('data-sit') === QK.sit; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    document.querySelectorAll('#quickForm .q-pace .q-opt').forEach(function (b) {
      var on = b.getAttribute('data-pace') === QK.pace; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    document.querySelectorAll('#qSubjBtns .q-chip').forEach(function (b) {
      var on = QK.urgent.indexOf(b.getAttribute('data-subj')) >= 0; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    qRenderStart();
  }
  function qRestoreFromProfile(p) {
    if (!p) return;
    QK.urgent = Array.isArray(p.urgent) ? p.urgent.slice() : [];
    QK.sit = (p.quickSit === 'hs' || p.quickSit === 'nsu') ? p.quickSit : '';
    QK.pace = (p.quickPace === 'light' || p.quickPace === 'standard' || p.quickPace === 'intense') ? p.quickPace : '';
    QK.start = /^\d{2}:\d{2}$/.test(String(p.quickStart || '')) ? p.quickStart : '';
    qRenderAll();
  }
  function qSetSchedule(keys, sMin, eMin) {
    var s = fmtClock(sMin), e = fmtClock(Math.min(eMin, 1439));
    keys.forEach(function (k) {
      var a = $('sch-' + k + '-s'), b = $('sch-' + k + '-e'), c = $('sch-' + k + '-off');
      if (a) a.value = s; if (b) b.value = e; if (c) c.checked = false;
    });
  }
  function applyQuickStart() {
    var err = $('quickError');
    function fail(msg) { if (err) { err.textContent = msg; err.hidden = false; try { err.scrollIntoView({ block: 'center' }); } catch (e) {} } }
    if (!QK.sit) return fail('1. 지금 어떤 상황인지 골라 주세요.');
    if (!QK.urgent.length) return fail('2. 이번 주 가장 급하게 올리고 싶은 과목을 1~2개 골라 주세요.');
    if (!QK.pace) return fail('3. 하루에 무리 없이 앉아 있을 수 있는 공부 시간을 골라 주세요.');
    if (err) err.hidden = true;
    var st = toMin(QK.start || QK_START_DEF[QK.sit]);
    var weekdays = ['mon', 'tue', 'wed', 'thu', 'fri'], weekend = ['sat', 'sun'];
    var allDays = DAY_KEYS.slice();
    if (QK.sit === 'hs') {
      setRadio('mode', 'daily');
      var wEnd, weS = 9 * 60, weE;
      if (QK.pace === 'light') { wEnd = Math.min(st + 180, 22 * 60); weE = 15 * 60; }
      else if (QK.pace === 'standard') { wEnd = 22 * 60; weE = 17 * 60; }
      else { wEnd = 22 * 60; weE = 22 * 60; }
      qSetSchedule(weekdays, st, wEnd);
      qSetSchedule(weekend, weS, weE);
      var hasSchool = draft.fixed.some(function (f) { return f.title === '학교' && f.start === '08:30' && f.end === '16:30'; });
      if (!hasSchool) draft.fixed.push({ id: 'fx' + Date.now(), title: '학교', days: weekdays.slice(), start: '08:30', end: '16:30' });
    } else {
      setRadio('mode', 'multi');
      var nEnd;
      if (QK.pace === 'light') nEnd = Math.min(st + 360, 22 * 60);
      else if (QK.pace === 'standard') nEnd = Math.min(st + 600, 22 * 60);
      else nEnd = 22 * 60;
      qSetSchedule(allDays, st, nEnd);
      draft.fixed = draft.fixed.filter(function (f) { return !(f.title === '학교' && f.start === '08:30' && f.end === '16:30'); });
    }
    $('f-after22').checked = false;
    toggleAfter22();
    renderFixedList(); updateSchedSummary(); syncGradeUI();
    cloudPushName();
    var p = collectProfile();
    var first = !state.week;
    state.profile = p;
    if (first) {
      state.week = buildWeek(state, { no: 1, startDate: upcomingMonday(new Date()), weights: { '공략': 4, '숙달': 4, '유지': 2 }, goal: '기본', blocked: '', calm: null, calmRoutine: false, notice: '', priority: p.urgent });
      state.lastAdjust = null;
    } else if (!weekHasProgress(state.week)) {
      var w0 = state.week;
      state.week = buildWeek(state, { no: w0.no || 1, startDate: w0.startDate || upcomingMonday(new Date()), weights: w0.weights || { '공략': 4, '숙달': 4, '유지': 2 }, goal: w0.goal || '기본', blocked: '', calm: null, calmRoutine: false, notice: '', priority: p.urgent });
      state.lastAdjust = null;
    }
    saveState();
    renderAll();
    var dm = $('detMain'); if (dm) dm.open = false;
    activateTab(2);
    cloudNotify('계획저장', true);
    if (first) showToast('🎉 30초 만에 1주차 미래인 321 계획표 완성! 급한 과목에 시간을 더 넣었어요 — 오늘 칸만 체크해 보세요.');
    else if (!weekHasProgress(state.week)) showToast('바뀐 내용으로 이번 주 계획표를 다시 만들었어요.');
    else showToast('진단을 저장했어요. 이번 주 계획을 새로 배치하려면 [이번 주 계획 다시 만들기]를 누르세요.');
  }
  function bindQuickEvents() {
    var qf = $('quickForm');
    if (qf) qf.addEventListener('submit', function (e) { e.preventDefault(); applyQuickStart(); });
    var qs = document.querySelectorAll('#quickForm .q-sit .q-opt');
    for (var i = 0; i < qs.length; i++) (function (b) {
      b.addEventListener('click', function () { QK.sit = b.getAttribute('data-sit'); QK.start = ''; qRenderAll(); });
    })(qs[i]);
    var qp = document.querySelectorAll('#quickForm .q-pace .q-opt');
    for (var j = 0; j < qp.length; j++) (function (b) {
      b.addEventListener('click', function () { QK.pace = b.getAttribute('data-pace'); qRenderAll(); });
    })(qp[j]);
    var qc = document.querySelectorAll('#qSubjBtns .q-chip');
    for (var k = 0; k < qc.length; k++) (function (b) {
      b.addEventListener('click', function () {
        var lab = b.getAttribute('data-subj'), ix = QK.urgent.indexOf(lab);
        if (ix >= 0) QK.urgent.splice(ix, 1);
        else if (QK.urgent.length >= 2) { showToast('급한 과목은 1~2개까지만 고를 수 있어요 — 하나를 빼고 다시 골라 주세요.'); return; }
        else QK.urgent.push(lab);
        qRenderAll();
      });
    })(qc[k]);
    var qsr = $('qStartBtns');
    if (qsr) qsr.addEventListener('click', function (e) {
      var b = e.target.closest('.q-start-btn'); if (!b) return;
      QK.start = b.getAttribute('data-start'); qRenderStart();
    });
    qRenderAll();
  }
  function b64urlFromBytes(u8) {
    var s = '';
    for (var i = 0; i < u8.length; i++) s += String.fromCharCode(u8[i]);
    return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  function bytesFromB64url(str) {
    str = String(str || '').replace(/-/g, '+').replace(/_/g, '/');
    while (str.length % 4) str += '=';
    var bin = atob(str), out = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }
  function deflateRawBytes(u8) {
    return new Response(new Blob([u8]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer().then(function (ab) { return new Uint8Array(ab); });
  }
  function inflateRawBytes(u8) {
    return new Response(new Blob([u8]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer().then(function (ab) { return new Uint8Array(ab); });
  }
  function buildHandoverCode() {
    var payload = JSON.stringify({ app: 'miraein-321-planner', v: 6, state: state });
    var u8 = new TextEncoder().encode(payload);
    if (typeof CompressionStream === 'function') {
      return deflateRawBytes(u8).then(function (z) { return 'z.' + b64urlFromBytes(z); }, function () { return 'j.' + b64urlFromBytes(u8); });
    }
    return Promise.resolve('j.' + b64urlFromBytes(u8));
  }
  function handoverBaseUrl() { return String(location.href).split('#')[0].split('?')[0]; }
  function applyHandoverPayload(text, quiet) {
    try {
      var parsed = JSON.parse(text);
      var raw = (parsed && parsed.state) ? parsed.state : parsed;
      var next = sanitizeState(JSON.parse(JSON.stringify(raw)));
      if (!next || !next.profile) { showToast('받은 링크/코드의 계획표를 읽지 못했어요.'); return false; }
      state = next;
      saveState();
      openBlocks = {}; openCarry = {}; editBlockId = null; editCarryId = null;
      fillFormFromProfile(state.profile);
      renderAll();
      tab2View = 'today'; tab2FocusDay = null;
      if (state.week) activateTab(2); else activateTab(1);
      if (!quiet) showToast('📱 받은 계획표를 열었어요 — 이제 오늘 칸만 체크하면 돼요!');
      return true;
    } catch (e) { showToast('받은 링크/코드를 읽지 못했어요 — 코드가 잘리지 않았는지 확인해 주세요.'); return false; }
  }
  function applyHandoverCode(code) {
    code = String(code || '').trim();
    if (!code) { showToast('코드를 붙여넣어 주세요.'); return false; }
    if (code.indexOf('#p=') >= 0) code = code.split('#p=')[1];
    if (code.indexOf('z.') === 0) {
      if (typeof DecompressionStream !== 'function') { showToast('이 브라우저에서는 압축 코드를 열 수 없어요 — 최신 브라우저(크롬·사파리)로 열어 주세요.'); return false; }
      inflateRawBytes(bytesFromB64url(code.slice(2))).then(function (u8) { applyHandoverPayload(new TextDecoder().decode(u8)); }, function () { showToast('받은 코드를 읽지 못했어요 — 코드가 잘리지 않았는지 확인해 주세요.'); });
      return true;
    }
    if (code.indexOf('j.') === 0) { applyHandoverPayload(new TextDecoder().decode(bytesFromB64url(code.slice(2)))); return true; }
    showToast('코드 형식이 아니에요 — [학생에게 보낼 링크/코드 복사]로 만든 코드를 붙여넣어 주세요.');
    return false;
  }
  function tryHandoverFromLocation() {
    var h = String(location.hash || '');
    if (h.indexOf('#p=') !== 0) return;
    var code = '';
    try { code = decodeURIComponent(h.slice(3)); } catch (e) { code = h.slice(3); }
    try { history.replaceState(null, '', handoverBaseUrl()); } catch (e) { /* ignore */ }
    applyHandoverCode(code);
  }
  function openHandover() {
    var modal = $('handoverModal');
    if (!modal) return;
    modal.hidden = false;
    if ($('hoPaste')) $('hoPaste').value = '';
    if (!state.week) {
      if ($('hoLink')) $('hoLink').value = '계획표를 만든 뒤에 보낼 링크가 만들어져요.';
      if ($('hoCode')) $('hoCode').value = '계획표를 만든 뒤에 보낼 코드가 만들어져요.';
      if ($('hoPaste')) { try { $('hoPaste').focus(); } catch (e) {} }
      return;
    }
    if ($('hoLink')) $('hoLink').value = '계획표를 준비하는 중…';
    if ($('hoCode')) $('hoCode').value = '계획표를 준비하는 중…';
    buildHandoverCode().then(function (code) {
      if ($('hoLink')) $('hoLink').value = handoverBaseUrl() + '#p=' + code;
      if ($('hoCode')) $('hoCode').value = code;
    });
  }
  function closeHandover() { var m = $('handoverModal'); if (m) m.hidden = true; }
  function copyTextarea(id, okMsg) {
    var el = $(id); if (!el) return;
    var val = el.value;
    function fallback() {
      el.select();
      var ok = false;
      try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
      showToast(ok ? okMsg : '복사에 실패했어요 — 상자 안의 글을 길게 눌러 직접 복사해 주세요.');
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(val).then(function () { showToast(okMsg); }, fallback);
    } else fallback();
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

    /* v6 — 30초 빠른 시작 */
    bindQuickEvents();

    /* 탭 1 */
    $('diagForm').addEventListener('submit', onDiagSubmit);
    $('btnExample').addEventListener('click', fillExample);
    /* v2.3 — 1단계 학년 프리셋(고1·고2·N수생) · 배치 방식 2버튼 */
    var gpBtns = document.querySelectorAll('.grade-preset .preset-btn');
    for (var gb = 0; gb < gpBtns.length; gb++) {
      (function (btn) {
        btn.addEventListener('click', function () { applyGradePreset(btn.getAttribute('data-preset')); });
      })(gpBtns[gb]);
    }
    document.querySelectorAll('input[name="mode"]').forEach(function (r) { r.addEventListener('change', syncGradeUI); });
    $('f-grade').addEventListener('change', syncGradeUI);
    $('detSubjects').addEventListener('input', onBookRowEdit);
    $('detSubjects').addEventListener('change', onBookRowEdit);
    $('detSubjects').addEventListener('click', onBookListClick);
    document.querySelectorAll('input[name="stype"]').forEach(function (r) { r.addEventListener('change', renderRx); });
    $('btnPresetStd').addEventListener('click', presetStd);
    $('btnPresetHs').addEventListener('click', presetHs);
    $('f-after22').addEventListener('change', toggleAfter22);
    $('after22Row').addEventListener('change', function () { toggleAfter22(); updateSchedSummary(); });
    $('schedTable').addEventListener('change', updateSchedSummary);
    $('schedTable').addEventListener('input', updateSchedSummary);
    ['f-break1-s', 'f-break1-e', 'f-break2-s', 'f-break2-e'].forEach(function (id) {
      var el = $(id); if (el) el.addEventListener('change', function () { if (state.profile) { /* 저장 시 반영 */ } updateSchedSummary(); });
    });

    $('fxDays').addEventListener('click', function (e) {
      var btn = e.target.closest('.fx-day');
      if (!btn) return;
      var d = btn.getAttribute('data-day');
      var i = fxSelDays.indexOf(d);
      if (i >= 0) fxSelDays.splice(i, 1); else fxSelDays.push(d);
      renderFxDayButtons();
    });
    $('fx-add').addEventListener('click', addFixedItem);
    $('fxList').addEventListener('click', function (e) {
      var btn = e.target.closest('[data-fxdel]');
      if (!btn) return;
      var idx = Number(btn.getAttribute('data-fxdel'));
      draft.fixed.splice(idx, 1);
      renderFixedList(); updateSchedSummary();
    });

    $('areaTable').addEventListener('click', function (e) {
      var chip = e.target.closest('.a-chip');
      if (chip) { toggleArea(chip.getAttribute('data-key'), chip.getAttribute('data-area')); return; }
    });
    $('areaTable').addEventListener('keydown', function (e) {
      if (e.key !== 'Enter') return;
      var inp = e.target.closest('.a-custom');
      if (!inp) return;
      e.preventDefault();
      var key = inp.getAttribute('data-key');
      var v = inp.value.trim().replace(/\s+/g, ' ');
      if (!v) return;
      var arr = draft.areas[key] || (draft.areas[key] = []);
      if (arr.indexOf(v) < 0) arr.push(v);
      renderAreaChips();
    });

    ['book', 'lec'].forEach(function (prefix) {
      var kind = prefix === 'book' ? 'books' : 'lectures';
      var subjEl = $(prefix + '-subject'), inputEl = $(prefix + '-input'), addEl = $(prefix + '-add'), chipsEl = $(prefix + 'Chips');
      if (!subjEl || !inputEl || !addEl || !chipsEl) return;   /* v3 — 과목 카드 입력으로 통합되어 제거됨 */
      subjEl.addEventListener('change', function () { refreshCatalogList(kind); });
      inputEl.addEventListener('input', function () { updateMeta(kind); });
      addEl.addEventListener('click', function () { addDraftItem(kind); });
      inputEl.addEventListener('keydown', function (e) {
        if (e.key === 'Enter') { e.preventDefault(); addDraftItem(kind); }
      });
      chipsEl.addEventListener('click', function (e) {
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
    /* v6 — Plan B 토글 · 학생 폰 인계 */
    var pbBtn = $('btnPlanB'); if (pbBtn) pbBtn.addEventListener('click', togglePlanB);
    var hb = $('btnHandover'); if (hb) hb.addEventListener('click', openHandover);
    var hoc = $('btnOpenCode'); if (hoc) hoc.addEventListener('click', openHandover);
    var hc = $('handoverClose'); if (hc) hc.addEventListener('click', closeHandover);
    var hcl = $('hoCopyLink'); if (hcl) hcl.addEventListener('click', function () { copyTextarea('hoLink', '🔗 링크를 복사했어요 — 카톡으로 붙여넣어 보내세요.'); });
    var hcc = $('hoCopyCode'); if (hcc) hcc.addEventListener('click', function () { copyTextarea('hoCode', '📋 코드를 복사했어요 — 카톡으로 붙여넣어 보내세요.'); });
    var hpo = $('hoOpenPaste'); if (hpo) hpo.addEventListener('click', function () { if (applyHandoverCode($('hoPaste') ? $('hoPaste').value : '')) closeHandover(); });
    var hm = $('handoverModal'); if (hm) hm.addEventListener('click', function (e) { if (e.target === hm) closeHandover(); });

    /* v5.0 — 상단 한 줄 요약: 🎯 D-day · 목표 한 줄 (누르면 그 자리에서 고치기) */
    var tbBtn = $('tbGoalBtn'), tbForm = $('tbGoalForm');
    if (tbBtn) tbBtn.addEventListener('click', function () {
      tbGoalOpen = !tbGoalOpen;
      if (tbGoalOpen) {
        var g0 = v5Goal();
        if ($('tbDate')) $('tbDate').value = g0.date;
        if ($('tbGoal')) $('tbGoal').value = g0.goal;
      }
      renderTodayBar();
      if (tbGoalOpen && $('tbGoal')) { try { $('tbGoal').focus(); } catch (e) {} }
    });
    if (tbForm) tbForm.addEventListener('submit', function (e) {
      e.preventDefault();
      v5SaveGoal($('tbDate') ? $('tbDate').value : '', $('tbGoal') ? $('tbGoal').value : '');
      var g2 = v5Goal();
      showToast((g2.date || g2.goal) ? ('🎯 목표를 저장했어요.' + (g2.date ? ' (' + v5DdayText() + ')' : '')) : '🎯 목표를 비웠어요.');
    });
    if ($('tbCancel')) $('tbCancel').addEventListener('click', function () { tbGoalOpen = false; renderTodayBar(); });
    if ($('tbClear')) $('tbClear').addEventListener('click', function () {
      v5SaveGoal('', '');
      showToast('🎯 목표일·목표 한 줄을 비웠어요.');
    });

    $('weekList').addEventListener('click', function (e) {
      var el = e.target.closest('[data-act]');
      if (!el) return;
      var act = el.getAttribute('data-act'), id = el.getAttribute('data-id'), cid = el.getAttribute('data-cid');
      /* v6 — 일요일 이월 상한 초과분 비우기 */
      if (act === 'clear-overflow') {
        if (clearSundayOverflow()) { saveState(); cloudNotify('체크갱신'); renderTab2(); renderTab3(); }
        return;
      }
      /* v3 — 접힌 카드 원탭 완료 체크 */
      if (act === 'qdone') {
        var qb = findBlock(id);
        if (!qb || qb.kind === 'fixed') return;
        qb.done = !qb.done;
        if (qb.done && qb.carryId) {
          var qc = carryFind(qb.carryId);
          if (qc && qc.status === 'pending') { qc.status = 'done'; qc.doneAt = new Date().toISOString(); }
        }
        saveState(); cloudNotify('체크갱신'); renderTab2(); return;
      }
      /* 🔁 오늘 복습 카드 — [✓ 복습 완료] / [아직 3번·2번] (구버전 rq-grad 버튼도 계속 동작) */
      if (act === 'rq-go') {
        if (v5RqComplete(el.getAttribute('data-key'))) { saveState(); cloudNotify('체크갱신'); renderTab2(); renderTab3(); }
        return;
      }
      if (act === 'rq-grad') {
        if (rqGradByKey(el.getAttribute('data-key'))) { saveState(); cloudNotify('체크갱신'); renderTab2(); }
        return;
      }
      if (act === 'rq-again') {
        if (rqAgainByKey(el.getAttribute('data-key'))) { saveState(); cloudNotify('체크갱신'); renderTab2(); }
        return;
      }
      /* v2.4 — ↩ 이월 카드 · 일요일 최종 해야 할 일 카드 동작 */
      if (cid) {
        if (act === 'carry-toggle') { if (openCarry[cid]) delete openCarry[cid]; else openCarry[cid] = true; renderTab2(); return; }
        if (act === 'carry-done') { carryDone(cid); saveState(); cloudNotify('체크갱신'); renderTab2(); return; }
        if (act === 'carry-defer') { carryDefer(cid); saveState(); cloudNotify('체크갱신'); renderTab2(); return; }
        if (act === 'carry-edit-open') { editCarryId = (editCarryId === cid) ? null : cid; renderTab2(); return; }
        if (act === 'carry-edit-cancel') { editCarryId = null; renderTab2(); return; }
        if (act === 'carry-edit-apply') {
          var cbox = document.querySelector('.block-carry[data-carry="' + cid + '"] .edit-min');
          if (cbox) { applyCarryEdit(carryFind(cid), cbox.value); editCarryId = null; saveState(); cloudNotify('체크갱신'); renderTab2(); }
          return;
        }
        if (act === 'carry-edit-undo') { undoCarryEdit(carryFind(cid)); saveState(); cloudNotify('체크갱신'); renderTab2(); return; }
      }
      var b = findBlock(id);
      if (!b || b.kind === 'fixed') return;
      var bday = findBlockDay(id);
      if (act === 'toggle') {
        if (openBlocks[id]) delete openBlocks[id]; else openBlocks[id] = true;
        renderTab2();
      } else if (act === 'done') {
        b.done = !b.done;
        /* 이월된 항목을 ‘완료’하면 연결된 이월 배지·남은 분량도 즉시 해제 */
        if (b.done && b.carryId) {
          var cc = carryFind(b.carryId);
          if (cc && cc.status === 'pending') { cc.status = 'done'; cc.doneAt = new Date().toISOString(); }
        }
        saveState();
        cloudNotify('체크갱신');
        renderTab2();
      } else if (act === 'state') {
        var st = Number(el.getAttribute('data-state'));
        b.state = st === 0 ? null : st;
        if (b.state && !b.done) b.done = true;
        if (b.done && b.carryId) {
          var cc2 = carryFind(b.carryId);
          if (cc2 && cc2.status === 'pending') { cc2.status = 'done'; cc2.doneAt = new Date().toISOString(); }
        }
        rqOnCardState(b, findBlockDay(id));   /* 2·3번 → 누적 큐 등록/갱신 · 1번 → 자동 졸업 */
        saveState();
        cloudNotify('체크갱신');
        renderTab2();
      } else if (act === 'defer') {
        deferBlock(b, bday);
        saveState();
        cloudNotify('체크갱신');
        renderTab2();
      } else if (act === 'undefer') {
        undeferBlock(b);
        saveState();
        cloudNotify('체크갱신');
        renderTab2();
      } else if (act === 'edit-open') {
        editBlockId = (editBlockId === id) ? null : id;
        if (editBlockId) openBlocks[id] = true;
        renderTab2();
      } else if (act === 'edit-cancel') {
        editBlockId = null;
        renderTab2();
      } else if (act === 'edit-apply') {
        var eb = document.querySelector('.block[data-block="' + id + '"] .edit-min');
        if (eb) {
          applyBlockEdit(b, bday, eb.value);
          editBlockId = null;
          var ew = b.editWarn ? ('⚠️ ' + b.editWarn) : '';
          saveState();
          cloudNotify('체크갱신');
          renderTab2();
          showToast(ew || ('✎ ' + carryShortTitle(b) + ' ' + (b.endMin - b.startMin) + '분으로 수정했어요.'));
        }
      } else if (act === 'edit-undo') {
        undoBlockEdit(b);
        editBlockId = null;
        saveState();
        cloudNotify('체크갱신');
        renderTab2();
      } else if (act === 'edit-restore') {
        restoreBlockOrig(b);
        editBlockId = null;
        saveState();
        cloudNotify('체크갱신');
        renderTab2();
      }
    });
    /* v3 — 키보드로 카드 펼치기 */
    $('weekList').addEventListener('keydown', function (e) {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      var main = e.target.closest ? e.target.closest('.block-main[role="button"]') : null;
      if (!main || e.target !== main) return;
      e.preventDefault();
      var kid = main.getAttribute('data-id');
      if (openBlocks[kid]) delete openBlocks[kid]; else openBlocks[kid] = true;
      renderTab2();
    });
    /* v5.0 — 🔁 오늘 복습 카드 위임 처리 (rqHost는 weekList 밖에 있어 따로 받는다) */
    var rqHostEl = $('rqHost');
    if (rqHostEl) rqHostEl.addEventListener('click', function (e) {
      var rel = e.target.closest('[data-act]');
      if (!rel) return;
      var ract = rel.getAttribute('data-act'), rkey = rel.getAttribute('data-key');
      if (ract === 'rq-go') {
        if (v5RqComplete(rkey)) { saveState(); cloudNotify('체크갱신'); renderTab2(); renderTab3(); }
        return;
      }
      if (ract === 'rq-grad') {
        if (rqGradByKey(rkey)) { saveState(); cloudNotify('체크갱신'); renderTab2(); renderTab3(); }
        return;
      }
      if (ract === 'rq-again') {
        if (rqAgainByKey(rkey)) { saveState(); cloudNotify('체크갱신'); renderTab2(); renderTab3(); }
        return;
      }
    });
    /* v3 — [오늘만 보기 | 전체 보기] · 요일 빠른 이동(월~일) */
    var wvb = $('weekViewBar');
    if (wvb) wvb.addEventListener('click', function (e) {
      var vb = e.target.closest('.vb-btn');
      if (vb) {
        tab2View = vb.getAttribute('data-view');
        if (tab2View === 'today') tab2FocusDay = null;
        renderTab2();
        return;
      }
      var dj = e.target.closest('.dj-btn');
      if (dj) {
        var k = dj.getAttribute('data-jump');
        if (tab2View === 'today') { tab2FocusDay = k; renderTab2(); }
        else {
          var card = document.querySelector('#weekList .day-card[data-day="' + k + '"]');
          if (card) { try { card.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (err) { card.scrollIntoView(); } }
        }
      }
    });

    /* 탭 3 */
    $('reviewForm').addEventListener('submit', onReviewSubmit);
    $('calmScale').addEventListener('click', function (e) {
      var btn = e.target.closest('.calm-btn');
      if (btn) setCalm(Number(btn.getAttribute('data-calm')));
    });
    $('selfCheck').addEventListener('click', function (e) {
      var btn = e.target.closest('.sc-btn');
      if (!btn || !state.week) return;
      var row = btn.closest('.self-row');
      var key = row.getAttribute('data-self');
      var val = Number(btn.getAttribute('data-self-val'));
      var self = state.week.review.self || (state.week.review.self = defaultSelf());
      self[key] = (self[key] === val) ? null : val;
      saveState(); syncSelfButtons(); renderSummary();
    });
    $('achieveBox').addEventListener('click', function (e) {
      var btn = e.target.closest('.ach-btn');
      if (!btn || !state.week) return;
      var row = btn.closest('.ach-row');
      var label = row.getAttribute('data-subj');
      var val = Number(btn.getAttribute('data-ach'));
      var ach = state.week.review.achieve || (state.week.review.achieve = {});
      ach[label] = (ach[label] === val) ? null : val;
      saveState(); renderAchieveBox(); renderSummary();
    });
    $('weakEditor').addEventListener('input', function (e) {
      var inp = e.target.closest('input[data-wk]');
      if (!inp || !state.week) return;
      var row = inp.closest('.weak-row');
      var key = row.getAttribute('data-key');
      var weak = state.week.review.weak || (state.week.review.weak = {});
      var ent = weak[key] || (weak[key] = { key: '', wrong: '' });
      ent[inp.getAttribute('data-wk')] = inp.value;
      saveState(); renderSummary();
    });
    $('rBlocked').addEventListener('input', function () {
      if (state.week) { state.week.review.blocked = $('rBlocked').value; saveState(); renderSummary(); }
    });
    $('rCond').addEventListener('input', function () {
      if (state.week) { state.week.review.cond = $('rCond').value; saveState(); renderSummary(); }
    });
    $('rCrisis').addEventListener('input', function () {
      if (state.week) { state.week.review.crisis = $('rCrisis').value; saveState(); renderSummary(); }
    });
    $('adjustCard').addEventListener('click', function (e) {
      var btn = e.target.closest('[data-adj]');
      if (!btn) return;
      if (btn.getAttribute('data-adj') === 'view') viewPreview();
      else { $('reviewForm').requestSubmit ? $('reviewForm').requestSubmit() : $('btnNextWeek').click(); }
    });
    var fsl = $('finalSummaryList');
    if (fsl) fsl.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-act="clear-overflow"]');
      if (!btn) return;
      if (clearSundayOverflow()) { saveState(); cloudNotify('체크갱신'); renderTab2(); renderTab3(); }
    });
    $('btnCopy').addEventListener('click', copySummary);
    var bs = $('btnShare'); if (bs) bs.addEventListener('click', shareSummary);
    $('btnPrint').addEventListener('click', printSummary);
    $('btnReset').addEventListener('click', resetAll);
    /* v3 — JSON 백업 · 불러오기 (푸터 + 상담 요약 쪽 버튼) */
    var bkbs = document.querySelectorAll('.js-backup');
    for (var bi = 0; bi < bkbs.length; bi++) bkbs[bi].addEventListener('click', backupData);
    var rsbs = document.querySelectorAll('.js-restore');
    for (var ri = 0; ri < rsbs.length; ri++) rsbs[ri].addEventListener('click', function () { var f = $('restoreFile'); if (f) f.click(); });
    var rfi = $('restoreFile'); if (rfi) rfi.addEventListener('change', onRestoreFile);
    /* v3 — 영상 미니 플레이어 · 카카오톡 인앱 안내 닫기 */
    bindVideo();
    var ic = $('inappClose');
    if (ic) ic.addEventListener('click', function () { var b = $('inappBanner'); if (b) b.hidden = true; });
  }

  function renderAll() {
    renderTab2();
    renderTab3();
  }

  function init() {
    tryHandoverFromLocation();   /* v6 — 학생 폰 인계 링크(#p=…)로 열었으면 바로 불러오기 */
    ['f-kor', 'f-math', 'f-eng', 'f-tam1', 'f-tam2'].forEach(function (id) { fillGradeSelect($(id)); });
    ['t-kor', 't-math', 't-eng', 't-tam1', 't-tam2'].forEach(function (id) { fillTargetSelect($(id)); });
    var cn = $('catalogNotice');
    if (cn) cn.textContent = '※ 참고용 예시 목록 — ' + (CATALOG.notice || '출판사·교재명·난도·단원 수·추천 등급대만 담은 참고용 샘플입니다. 난도·단원 수·추천 등급대는 예시값이며 실제 교재와 다를 수 있어요.');
    SUBJ_IDS.forEach(function (id) { if (!draft.subjectItems[id] || !draft.subjectItems[id].length) draft.subjectItems[id] = [emptyBk(), emptyBk(), emptyBk()]; });
    applyCurriculum();
    refreshCatalogForSubjects();
    renderFixedList();
    renderFxDayButtons();
    bindEvents();
    unitsInit();   /* v4 — 계획표 제목 · 접이식 표준 단원 서랍 · 인강 테마 */
    if (state.profile) {
      fillFormFromProfile(state.profile);
    } else {
      setRadio('mode', 'multi');
      fillSchedule(defaultSchedule());
      $('f-after22').checked = false;
      $('after22Row').hidden = true;
      setRadio('focus', '40');
      setRadio('rest', '10');
      updateSchedSummary();
    }
    syncGradeUI();
    /* v2.2 — 예전 저장 데이터(v2 / v2.1)를 2028 기준으로 자동 변환했으면 이번 주 계획표도 즉시 재생성하고 저장 */
    if (migrationInfo && migrationInfo.rebuildWeek && state.profile && state.week) {
      var w0 = state.week;
      state.week = buildWeek(state, {
        no: w0.no || 1, startDate: w0.startDate || upcomingMonday(new Date()),
        weights: w0.weights || { '공략': 4, '숙달': 4, '유지': 2 }, goal: w0.goal || '기본',
        blocked: '', calm: null, calmRoutine: false,
        notice: '수능 기준이 <b>2028 수능 기준</b>으로 통일되어, 저장해 둔 진단과 이번 주 계획표를 2028 기준으로 자동 변환했습니다.'
      });
      state.lastAdjust = null;
      saveState();
    } else if (migrationInfo && migrationInfo.migrated) {
      saveState();
    }
    /* v2.4 — v2.3까지 저장된 계획표(일요일에 신규 과목 과제가 있던 구조)는 체크한 칸이 없을 때만
       ‘월~토 본계획 + 일요일 보충 & 주간 복습 데이’ 구조로 다시 만든다. 진행 기록이 있으면 그대로 둔다. */
    var upgraded24 = false;
    if (state.profile && state.week && !(Number(state.week.ver) >= 2.4) && !weekHasProgress(state.week)) {
      var wv = state.week;
      state.week = buildWeek(state, {
        no: wv.no || 1, startDate: wv.startDate || upcomingMonday(new Date()),
        weights: wv.weights || { '공략': 4, '숙달': 4, '유지': 2 }, goal: wv.goal || '기본',
        blocked: '', calm: null, calmRoutine: false,
        notice: 'v2.4 — 월~토 본계획 · 일요일은 <b>보충 & 주간 복습 데이</b> 구조로 계획표를 다시 만들었습니다. 미룬 항목은 다음 날 <b>↩ 이월</b>로 자동 반영됩니다.'
      });
      saveState();
      upgraded24 = true;
    } else if (state.week) {
      if (!Array.isArray(state.week.carry)) state.week.carry = [];
    }
    renderTab2();
    renderTab3();
    detectInApp();
    cloudInit();   /* v3.2 — 학원 자동 연결 초기화 · 오프라인 큐 재전송 */
    gradeInit();   /* v3.3 — 📈 내 성적 변화 기록 (30초 · 성적변화_응답) */
    /* v3 — 재방문 시 저장된 주간 계획표가 있으면 2번 ‘내 계획표’ 탭의 오늘 요일로 자동 진입 */
    if (state.profile && state.week) {
      tab2View = 'today'; tab2FocusDay = null;
      activateTab(2);
    } else {
      activateTab(1);
    }
    if (migrationInfo && migrationInfo.rebuildWeek) showToast('2028 수능 기준으로 자동 변환했습니다 — 이번 주 계획표를 2028 기준으로 다시 만들었습니다.');
    else if (migrationInfo && migrationInfo.migrated) showToast('2028 수능 기준으로 자동 변환했습니다.');
    else if (upgraded24) showToast('v2.4 — 일요일 보충 & 주간 복습 데이 구조로 계획표를 다시 만들었습니다.');
  }

  /* ══════════════════════════════════════════════════════
     v3.2 — Google 시트 실시간 자동 연결 (학원 진행상황)
     · 계획저장 · 일요일점검 · 수동전송 → 즉시 전송
     · 체크갱신(완료 체크 · 1·2·3번 · 이월) → 15초 디바운스로 묶어 1행만 전송
     · 오프라인·실패 시 최근 스냅샷 1건만 localStorage 큐에 보관 → online/다음 실행 때 자동 재전송
     · 서버 비용 0원: Google Form formResponse POST → 연결된 Google 시트 탭으로 자동 적재
     ══════════════════════════════════════════════════════ */
  var CLOUD = {
    FORM_ID: '163eZXGU4QvELl-rhibrr2HPPGyBAiCnfR69ZG0eLWPc',
    VIEW_URL: 'https://docs.google.com/forms/d/e/1FAIpQLSfxEXvxxT175VEojvZ8V7oubFNNW2TJsmH_UaA24Q06o3-NZA/viewform',
    FORM_ACTION: 'https://docs.google.com/forms/d/e/1FAIpQLSfxEXvxxT175VEojvZ8V7oubFNNW2TJsmH_UaA24Q06o3-NZA/formResponse',
    ENTRIES: {
      name: 'entry.673692093',
      grade: 'entry.1599647523',
      event: 'entry.1004909877',
      week: 'entry.910707264',
      pct: 'entry.1592371597',
      s1: 'entry.1081604285',
      s2: 'entry.1940784470',
      s3: 'entry.1977843549',
      calm: 'entry.1357810683',
      blocked: 'entry.2022811324',
      plan: 'entry.784093120',
      cond: 'entry.1929329235',
      at: 'entry.1182532180',
      device: 'entry.365804250'
    },
    DEBOUNCE_MS: 15000,
    K_DEVICE: 'miraein-planner-device-id',
    K_QUEUE: 'miraein-planner-cloud-queue',
    K_LAST: 'miraein-planner-cloud-last',
    /* v3.3 — 초간단: 자동 전송 ON/OFF 토글 없음 · 항상 자동 저장 */
    BADGE: {
      saved: '☁️ 저장됨',
      wait: '📴 대기 중'
    }
  };
  var cloudTimer = null;
  var cloudPendingEvent = null;
  var cloudSending = false;
  var cloudBadgeTick = null;

  function cloudRead(key) { try { return localStorage.getItem(key); } catch (e) { return null; } }
  function cloudWrite(key, val) { try { if (val == null) localStorage.removeItem(key); else localStorage.setItem(key, val); } catch (e) {} }
  function cloudAutoOn() { return true; }   /* v3.3 — 항상 자동 전송 ON (토글 없음) */
  function cloudReadQueue() {
    var raw = cloudRead(CLOUD.K_QUEUE);
    if (!raw) return null;
    try { var q = JSON.parse(raw); return (q && typeof q === 'object' && q.payload) ? q : null; } catch (e) { return null; }
  }
  function cloudEnqueue(payload) { cloudWrite(CLOUD.K_QUEUE, JSON.stringify({ payload: payload, queuedAt: new Date().toISOString() })); }
  function cloudClearQueue() { cloudWrite(CLOUD.K_QUEUE, null); }
  function cloudReadLast() {
    var raw = cloudRead(CLOUD.K_LAST);
    if (!raw) return null;
    try { return JSON.parse(raw); } catch (e) { return null; }
  }
  function cloudDeviceId() {
    var id = cloudRead(CLOUD.K_DEVICE);
    if (id && /^[a-z0-9-]{8,}$/i.test(id)) return id;
    id = '';
    /* 랜덤 UUID(동명이인 구분용) — 한 번 만든 뒤 이 기기에 localStorage로 보관 */
    try { if (window.crypto && typeof window.crypto.randomUUID === 'function') id = window.crypto.randomUUID(); } catch (e) {}
    if (!id) {
      id = 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
        var r = Math.random() * 16 | 0, v = c === 'x' ? r : (r & 0x3 | 0x8);
        return v.toString(16);
      });
    }
    cloudWrite(CLOUD.K_DEVICE, id);
    return id;
  }

  function cloudGradeOf(gradeRaw) {
    var g = String(gradeRaw || '').trim();
    if (g === '고1' || g === '고2' || g === '고3' || g === 'N수생') return g;
    if (/1학년/.test(g)) return '고1';
    if (/2학년/.test(g)) return '고2';
    if (/3학년/.test(g)) return '고3';
    if (/N수/.test(g)) return 'N수생';
    return '';
  }
  function cloudStudentName() {
    var el = $('cloud-name'), f = $('f-name');
    var v = String((el && el.value) || (f && f.value) || '').trim();
    if (!v || v === '학생') return '';
    return v;
  }
  function cloudGradeValue() {
    var sel = $('cloud-grade');
    var v = sel ? cloudGradeOf(sel.value) : '';
    if (!v && state.profile) v = cloudGradeOf(state.profile.grade);
    return v;
  }

  /* 주간 계획 요약 — 과목 · 교재 · 주간 목표량 */
  function cloudPlanSummary() {
    var p = state.profile;
    if (!p) return '';
    var wg = p.weeklyGoals || {}, parts = [];
    SUBJ_IDS.forEach(function (id) {
      var nm = SUBJ_ROWS[id].name, unit = SUBJ_ROWS[id].unit || '';
      var goal = wg[nm];
      var its = subjItemsOf(p, id);
      if (!goal && !its.length) return;
      var txt = nm + ': ' + (its.length
        ? its.map(function (it) { return (it.kind === '인강' ? '인강 ' : '') + it.title + (it.vol ? ' ' + it.vol + (it.unit || '') : ''); }).join(', ')
        : '교재 미입력');
      if (goal) txt += ' → 주간목표 ' + goal + unit;
      parts.push(txt);
    });
    /* v4 — 고른 표준 단원 · 인강 테마도 주간 계획 요약에 포함(시트에 표준 단원으로 모임) */
    var uarr = (selectedUnits && selectedUnits.length) ? selectedUnits : ((p && p.units) || []);
    if (uarr.length) parts.push('단원·테마: ' + uarr.map(unitItemFullText).join(' / '));
    var head = [];
    if (p.goal) head.push('목표: ' + p.goal);
    var out = parts.join(' | ');
    if (head.length) out = head.join(' · ') + (out ? ' || ' + out : '');
    return out;
  }

  function cloudSnapshot(event) {
    if (!state.profile) return null;
    var name = cloudStudentName();
    if (!name) return null;   /* 이름 미입력 → ‘미입력’으로 보내지 않고 전송하지 않음 */
    var w = state.week;
    var st = w ? computeStats(w) : null;
    var rv = (w && w.review) || {};
    var cond = [];
    if (rv.cond) cond.push(String(rv.cond));
    if (rv.crisis) cond.push(String(rv.crisis));
    /* v4 — 계획표 제목은 시트의 기존 ‘주간 계획 요약’ 칸 앞에 [제목] prefix로 합친다(헤더 유지) */
    var planTxt = cloudPlanSummary();
    var ttl = planTitleValue();
    if (ttl) planTxt = '[' + ttl + ']' + (planTxt ? ' ' + planTxt : '');
    return {
      event: event,
      name: name,
      grade: cloudGradeValue(),
      week: ((w && w.no) || 1) + '주차',
      pct: String(pct(st ? st.done : 0, st ? st.total : 0)),
      s1: String(st ? st.states[1] : 0),
      s2: String(st ? st.states[2] : 0),
      s3: String(st ? st.states[3] : 0),
      calm: (rv.calm != null && rv.calm !== '') ? String(rv.calm) : '',
      blocked: String(rv.blocked || ''),
      plan: planTxt,
      cond: cond.join(' / '),
      at: new Date().toISOString(),
      device: cloudDeviceId()
    };
  }

  function cloudPayloadBody(snap) {
    var E = CLOUD.ENTRIES;
    var kv = [
      [E.name, snap.name], [E.grade, snap.grade], [E.event, snap.event], [E.week, snap.week],
      [E.pct, snap.pct], [E.s1, snap.s1], [E.s2, snap.s2], [E.s3, snap.s3],
      [E.calm, snap.calm], [E.blocked, snap.blocked], [E.plan, snap.plan], [E.cond, snap.cond],
      [E.at, snap.at], [E.device, snap.device]
    ];
    return kv.map(function (p) {
      return encodeURIComponent(p[0]) + '=' + encodeURIComponent(p[1] == null ? '' : String(p[1]));
    }).join('&');
  }

  function cloudPost(snap) {
    if (navigator.onLine === false) { cloudEnqueue(snap); cloudRenderBadge(); return Promise.resolve(false); }
    cloudSending = true;
    return fetch(CLOUD.FORM_ACTION, {
      method: 'POST',
      mode: 'no-cors',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8' },
      body: cloudPayloadBody(snap)
    }).then(function () {
      cloudSending = false;
      cloudClearQueue();
      cloudWrite(CLOUD.K_LAST, JSON.stringify({ at: Date.now(), event: snap.event }));
      cloudRenderBadge();
      return true;
    }).catch(function () {
      cloudSending = false;
      cloudEnqueue(snap);   /* 최근 스냅샷 1건만 보관(덮어쓰기) */
      cloudRenderBadge();
      return false;
    });
  }

  function cloudSend(event, force) {
    var snap = cloudSnapshot(event);
    if (!snap) { cloudRenderBadge(); return Promise.resolve(false); }
    return cloudPost(snap);
  }

  /* 체크박스 연타 → 15초 디바운스(마지막 1회만 전송) */
  function cloudNotify(event, immediate) {
    if (!state.profile) { cloudRenderBadge(); return; }
    if (immediate) {
      if (cloudTimer) { clearTimeout(cloudTimer); cloudTimer = null; cloudPendingEvent = null; }
      cloudSend(event, false);
      return;
    }
    cloudPendingEvent = event;
    if (cloudTimer) clearTimeout(cloudTimer);
    cloudTimer = setTimeout(function () {
      cloudTimer = null;
      var ev = cloudPendingEvent || event;
      cloudPendingEvent = null;
      cloudSend(ev, false);
    }, CLOUD.DEBOUNCE_MS);
    cloudRenderBadge();
  }

  /* 오프라인 큐 재전송 — window.online 이벤트 · 다음 앱 실행 시 */
  function cloudFlushQueue() {
    if (cloudSending) return Promise.resolve(false);
    var q = cloudReadQueue();
    if (!q) return Promise.resolve(false);
    if (!state.profile || !cloudStudentName()) return Promise.resolve(false);
    if (navigator.onLine === false) return Promise.resolve(false);
    var snap = cloudSnapshot((q.payload && q.payload.event) || '체크갱신');
    if (!snap) return Promise.resolve(false);
    return cloudPost(snap);
  }

  function cloudRenderBadge() {
    var b = $('cloudBadge'), tb = $('cloudTopBadge');
    var q = cloudReadQueue(), cls, text;
    if (q || navigator.onLine === false) { cls = 'wait'; text = CLOUD.BADGE.wait; }
    else { cls = 'on'; text = CLOUD.BADGE.saved; }
    if (b) { b.textContent = text; b.className = 'cloud-badge ' + cls; }
    if (tb) { tb.textContent = text; tb.className = 'cloud-topbadge ' + cls; }
  }

  /* 이름·학년 칸 양방향 동기화 (맨 위 칸 ↔ 세부 설정 칸) */
  function cloudPushName() {
    var cn = $('cloud-name'), fn = $('f-name');
    if (!cn || !fn) return;
    var v = String(cn.value || '').trim();
    if (v && fn.value !== v) fn.value = v;
  }
  function cloudOnNameInput() {
    var cn = $('cloud-name'), fn = $('f-name');
    if (!cn || !fn) return;
    if (fn.value !== cn.value) fn.value = cn.value;
    cloudRenderBadge();
  }
  function cloudOnNameDetailInput() {
    var cn = $('cloud-name'), fn = $('f-name');
    if (!cn || !fn) return;
    var v = String(fn.value || '').trim();
    if (v === '학생') v = '';
    if (cn.value !== v) cn.value = v;
    cloudRenderBadge();
  }
  function cloudOnGradeChange(from) {
    var cg = $('cloud-grade'), fg = $('f-grade');
    if (!cg || !fg) return;
    if (from === 'cloud') {
      var v = cg.value;
      if (v === '고1') fg.value = '고등학교 1학년';
      else if (v === '고2') fg.value = '고등학교 2학년';
      else if (v === '고3') fg.value = '고등학교 3학년';
      else if (v === 'N수생') { if (!/N수/.test(fg.value)) fg.value = 'N수 (재수)'; }
      else fg.value = '';
      try { syncGradeUI(); } catch (e) {}
    } else {
      cg.value = cloudGradeOf(fg.value);
    }
    cloudRenderBadge();
  }
  function cloudSyncFromProfile() {
    var p = state.profile;
    var cn = $('cloud-name'), cg = $('cloud-grade'), fn = $('f-name'), fg = $('f-grade');
    if (cn && fn) {
      var nm = String(fn.value || '').trim();
      if (nm === '학생') nm = '';
      if (!nm && p && p.name && p.name !== '학생') nm = p.name;
      if (nm) cn.value = nm;
      else if (cn.value && !fn.value) fn.value = cn.value;
    }
    if (cg && fg) cg.value = cloudGradeOf(fg.value || (p && p.grade) || '');
    planTitleSyncFromProfile();   /* v4 — 계획표 제목 칸도 함께 동기화 */
    cloudRenderBadge();
  }

  function bindCloud() {
    var cn = $('cloud-name'), cg = $('cloud-grade');
    if (cn) cn.addEventListener('input', cloudOnNameInput);
    if (cg) cg.addEventListener('change', function () { cloudOnGradeChange('cloud'); });
    var fn = $('f-name'), fg = $('f-grade');
    if (fn) fn.addEventListener('input', cloudOnNameDetailInput);
    if (fg) fg.addEventListener('change', function () { cloudOnGradeChange('detail'); });
    window.addEventListener('online', function () {
      cloudFlushQueue().then(function () { cloudRenderBadge(); });
      cloudRenderBadge();
    });
    window.addEventListener('offline', function () { cloudRenderBadge(); });
    if (cloudBadgeTick) clearInterval(cloudBadgeTick);
    cloudBadgeTick = setInterval(function () { if (!cloudTimer) cloudRenderBadge(); }, 30000);
  }

  function cloudInit() {
    bindCloud();
    cloudSyncFromProfile();
    /* 다음 앱 실행 시: 오프라인 큐에 남은 최근 1건이 있으면 자동 재전송 */
    cloudFlushQueue();
  }

  /* ══════════════════════════════════════════════════════
     v4 — 계획표 제목(선택) · 접이식 `+ 단원 고르기 (선택)` · `+ 테마 직접 적기 (인강용)`
     · 기본은 숨기고, 원할 때만 펼치기 — v3.3의 10초 설정은 그대로
     · 표준 단원은 catalog-units-v4.js(window.MIRAEIN_UNITS) 번들 — 외부 fetch 0(오프라인 100%)
     · 선택 결과는 profile.title / profile.units 에 저장(localStorage · JSON 백업 · 시트 자동 전송 포함)
     ══════════════════════════════════════════════════════ */
  var K_PLAN_TITLE = 'miraein-planner-plan-title-v1';
  var K_UNITS_DRAFT = 'miraein-planner-units-draft-v1';
  var selectedUnits = [];
  var unitView = { subjectId: '', courseId: '' };

  function unitCatalogSubjects() {
    return (UNITS_CATALOG && Array.isArray(UNITS_CATALOG.subjects)) ? UNITS_CATALOG.subjects : [];
  }
  function unitCnNote() {
    return (UNITS_CATALOG && UNITS_CATALOG.cnNote) || '2028학년도 수능 시행기본계획 공고 시 최종 확인 필요';
  }
  function unitCatalogCounts() {
    var subs = unitCatalogSubjects(), c = 0, u = 0, s = 0;
    subs.forEach(function (sj) {
      (sj.courses || []).forEach(function (co) {
        c++;
        (co.units || []).forEach(function (un) { u++; s += (un.subs || []).length; });
      });
    });
    return { subjects: subs.length, courses: c, units: u, subunits: s };
  }
  function unitSubjectById(id) {
    var subs = unitCatalogSubjects();
    for (var i = 0; i < subs.length; i++) if (subs[i].id === id) return subs[i];
    return null;
  }
  function unitFindUnit(unitId) {
    if (!unitId) return null;
    var subs = unitCatalogSubjects();
    for (var i = 0; i < subs.length; i++) {
      var courses = subs[i].courses || [];
      for (var j = 0; j < courses.length; j++) {
        var units = courses[j].units || [];
        for (var k = 0; k < units.length; k++) {
          if (units[k].id === unitId) return { subject: subs[i], course: courses[j], unit: units[k] };
        }
      }
    }
    return null;
  }
  function unitSanitize(list) {
    if (!Array.isArray(list)) return [];
    var out = [], seen = {};
    list.forEach(function (it) {
      if (!it || typeof it !== 'object') return;
      if (it.kind === 'theme') {
        var nm = String(it.name || '').trim().slice(0, 40);
        if (!nm) return;
        var linkId = String(it.linkId || ''), linkLabel = '', linkCourse = '', linkSubject = '';
        if (linkId) {
          var cu = unitFindUnit(linkId);
          if (cu) { linkLabel = cu.unit.name; linkCourse = cu.course.name; linkSubject = cu.subject.name; }
          else linkId = '';
        }
        out.push({
          kind: 'theme', id: String(it.id || ('th-' + Math.random().toString(36).slice(2, 10))),
          name: nm, linkId: linkId, linkLabel: linkLabel, linkCourse: linkCourse, linkSubject: linkSubject
        });
        return;
      }
      var f = unitFindUnit(String(it.unitId || ''));
      if (!f) return;
      var sub = String(it.sub || '');
      if (sub && (f.unit.subs || []).indexOf(sub) < 0) sub = '';
      var key = 'u|' + f.subject.id + '|' + f.course.id + '|' + f.unit.id + '|' + sub;
      if (seen[key]) return;
      seen[key] = 1;
      out.push({
        kind: 'unit', subjectId: f.subject.id, subject: f.subject.name,
        courseId: f.course.id, course: f.course.name,
        unitId: f.unit.id, unit: f.unit.name, sub: sub
      });
    });
    return out;
  }
  function unitItemTag(it) {
    if (it.kind === 'theme') return '인강 테마';
    return it.subject + ' · ' + it.course;
  }
  function unitItemName(it) {
    if (it.kind === 'theme') return '[' + it.name + ']' + (it.linkLabel ? ' · ' + it.linkLabel : '');
    return it.sub ? (it.unit + ' › ' + it.sub) : it.unit;
  }
  function unitItemFullText(it) {
    if (it.kind === 'theme') return '[' + it.name + ']' + (it.linkLabel ? ' · ' + it.linkLabel : '');
    return it.subject + ' · ' + it.course + ' · ' + (it.sub ? (it.unit + ' › ' + it.sub) : it.unit);
  }
  function unitPickedIndex(courseId, unitId, sub) {
    for (var i = 0; i < selectedUnits.length; i++) {
      var it = selectedUnits[i];
      if (it.kind === 'unit' && it.courseId === courseId && it.unitId === unitId && String(it.sub || '') === String(sub || '')) return i;
    }
    return -1;
  }
  function unitIsPicked(courseId, unitId, sub) {
    return unitPickedIndex(courseId, unitId, sub) >= 0;
  }

  /* ── 계획표 제목 ── */
  function planTitleValue() {
    var el = $('cloud-plan-title');
    var v = el ? String(el.value || '').trim() : '';
    if (!v && state.profile && state.profile.title) v = String(state.profile.title).trim();
    return v.slice(0, 40);
  }
  function planTitleSyncFromProfile() {
    var el = $('cloud-plan-title');
    if (!el) return;
    var v = '';
    if (state.profile) v = String(state.profile.title || '').trim();
    else v = String(cloudRead(K_PLAN_TITLE) || '');
    if (el.value !== v) el.value = v;
  }
  function onPlanTitleInput() {
    var el = $('cloud-plan-title');
    if (!el) return;
    var v = String(el.value || '').trim().slice(0, 40);
    cloudWrite(K_PLAN_TITLE, v || null);
    if (state.profile) { state.profile.title = v; saveState(); }
    cloudRenderBadge();
  }

  /* ── 선택한 단원 · 테마 저장 ── */
  function unitPersist() {
    if (state.profile) {
      state.profile.units = unitSanitize(selectedUnits);
      selectedUnits = state.profile.units.slice();
      saveState();
    }
    cloudWrite(K_UNITS_DRAFT, selectedUnits.length ? JSON.stringify(selectedUnits) : null);
    renderUnitDrawer();
    renderUnitsCard();
  }
  function unitToggleChip(unitId, sub) {
    var f = unitFindUnit(unitId);
    if (!f) return;
    sub = String(sub || '');
    if (sub && (f.unit.subs || []).indexOf(sub) < 0) sub = '';
    var idx = unitPickedIndex(f.course.id, f.unit.id, sub);
    if (idx >= 0) selectedUnits.splice(idx, 1);
    else selectedUnits.push({
      kind: 'unit', subjectId: f.subject.id, subject: f.subject.name,
      courseId: f.course.id, course: f.course.name,
      unitId: f.unit.id, unit: f.unit.name, sub: sub
    });
    unitPersist();
  }
  function unitMove(idx, dir) {
    var j = idx + dir;
    if (idx < 0 || idx >= selectedUnits.length || j < 0 || j >= selectedUnits.length) return;
    var t = selectedUnits[idx]; selectedUnits[idx] = selectedUnits[j]; selectedUnits[j] = t;
    unitPersist();
  }
  function unitRemove(idx) {
    if (idx < 0 || idx >= selectedUnits.length) return;
    selectedUnits.splice(idx, 1);
    unitPersist();
  }
  function unitAddTheme() {
    var nameEl = $('theme-name'), linkEl = $('theme-link');
    var nm = String((nameEl && nameEl.value) || '').trim().slice(0, 40);
    if (!nm) { showToast('테마 이름을 적어 주세요. 예: 뉴런 Theme 04'); if (nameEl) nameEl.focus(); return false; }
    var linkId = linkEl ? String(linkEl.value || '') : '';
    var cu = linkId ? unitFindUnit(linkId) : null;
    selectedUnits.push({
      kind: 'theme', id: 'th-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6),
      name: nm,
      linkId: cu ? cu.unit.id : '', linkLabel: cu ? cu.unit.name : '',
      linkCourse: cu ? cu.course.name : '', linkSubject: cu ? cu.subject.name : ''
    });
    if (nameEl) nameEl.value = '';
    unitPersist();
    showToast('테마 ‘[' + nm + ']' + (cu ? ' · ' + cu.unit.name : '') + '’를 추가했어요.');
    return true;
  }

  /* ── 그리기 ── */
  function unitItemRowHTML(it, i, total, p) {
    var isTheme = it.kind === 'theme';
    var delCls = (p === 'up') ? 'up-del' : 'uc-del';
    return '<li class="' + p + '-item' + (isTheme ? ' ' + p + '-theme' : '') + '" data-uidx="' + i + '">' +
      '<span class="' + p + '-no">' + (i + 1) + '</span>' +
      '<span class="' + p + '-main"><span class="' + p + '-tag' + (isTheme ? ' theme' : '') + '">' + esc(unitItemTag(it)) + '</span>' +
      '<span class="' + p + '-name">' + esc(unitItemName(it)) + '</span></span>' +
      '<span class="' + p + '-btns">' +
        '<button type="button" class="' + p + '-btn" data-uact="up" data-uidx="' + i + '" aria-label="위로"' + (i === 0 ? ' disabled' : '') + '>↑</button>' +
        '<button type="button" class="' + p + '-btn" data-uact="down" data-uidx="' + i + '" aria-label="아래로"' + (i === total - 1 ? ' disabled' : '') + '>↓</button>' +
        '<button type="button" class="' + p + '-btn ' + delCls + '" data-uact="del" data-uidx="' + i + '" aria-label="삭제">✕</button>' +
      '</span></li>';
  }
  function renderUnitPicked() {
    var list = $('unitPickedList'), empty = $('unitPickedEmpty');
    if (!list) return;
    if (!selectedUnits.length) { list.innerHTML = ''; if (empty) empty.hidden = false; return; }
    if (empty) empty.hidden = true;
    list.innerHTML = selectedUnits.map(function (it, i) { return unitItemRowHTML(it, i, selectedUnits.length, 'up'); }).join('');
  }
  function renderUnitsCard() {
    var card = $('unitsCard'), list = $('unitsCardList'), cnt = $('unitsCount');
    if (!card || !list) return;
    if (!selectedUnits.length) { card.hidden = true; list.innerHTML = ''; if (cnt) cnt.textContent = ''; return; }
    card.hidden = false;
    if (cnt) cnt.textContent = selectedUnits.length + '개';
    list.innerHTML = selectedUnits.map(function (it, i) { return unitItemRowHTML(it, i, selectedUnits.length, 'uc'); }).join('');
  }
  function renderUnitDrawer() {
    var subjHost = $('unitSubjChips'), courseHost = $('unitCourseChips'), chipHost = $('unitChipList');
    if (!subjHost || !courseHost || !chipHost) return;
    var subs = unitCatalogSubjects();
    if (!subs.length) { chipHost.innerHTML = '<p class="u-cn-note">표준 단원 목록을 불러오지 못했어요.</p>'; return; }
    var sj = unitSubjectById(unitView.subjectId) || subs[0];
    unitView.subjectId = sj.id;
    var co = null, courses = sj.courses || [];
    for (var i = 0; i < courses.length; i++) if (courses[i].id === unitView.courseId) co = courses[i];
    if (!co) co = courses[0] || null;
    unitView.courseId = co ? co.id : '';

    subjHost.innerHTML = subs.map(function (s) {
      var on = s.id === sj.id;
      return '<button type="button" class="u-subj' + (on ? ' on' : '') + '" data-usubj="' + esc(s.id) + '" aria-pressed="' + on + '">' + esc(s.name) + '</button>';
    }).join('');

    courseHost.innerHTML = courses.map(function (c) {
      var on = !!(co && c.id === co.id);
      var tag = c.exam ? '2028 수능' : (c.level || '공통');
      return '<button type="button" class="u-course' + (on ? ' on' : '') + '" data-ucourse="' + esc(c.id) + '" aria-pressed="' + on + '">' + esc(c.name) + ' <small>' + esc(tag) + '</small></button>';
    }).join('');

    var cnNote = unitCnNote(), anyCn = false, html = '';
    if (co) {
      (co.units || []).forEach(function (u) {
        var pu = unitIsPicked(co.id, u.id, '');
        var tip = u.cn ? (' title="' + esc(cnNote) + '"') : '';
        var mark = u.cn ? (' <span class="u-cn"' + tip + ' aria-label="확인 필요">ⓘ</span>') : '';
        if (u.cn) anyCn = true;
        html += '<div class="u-unitblock" data-unit="' + esc(u.id) + '">' +
          '<button type="button" class="u-chip u-chip-unit' + (pu ? ' on' : '') + '" data-unit-chip="' + esc(u.id) + '" data-usub="" aria-pressed="' + pu + '"' + tip + '>' + esc(u.name) + mark + '</button>';
        (u.subs || []).forEach(function (sub) {
          var p = unitIsPicked(co.id, u.id, sub);
          html += '<button type="button" class="u-chip u-chip-sub' + (p ? ' on' : '') + '" data-unit-chip="' + esc(u.id) + '" data-usub="' + esc(sub) + '" aria-pressed="' + p + '"' + tip + '>' + esc(sub) + (u.cn ? ' <span class="u-cn">ⓘ</span>' : '') + '</button>';
        });
        html += '</div>';
      });
    }
    chipHost.innerHTML = (html || '<p class="u-cn-note">이 코스에는 표시할 단원이 없어요.</p>') +
      (anyCn ? '<p class="u-cn-note">ⓘ 표시가 있는 단원은 2028학년도 수능 시행기본계획 공고 시 최종 확인 예정인 항목이에요.</p>' : '');

    renderUnitPicked();
  }
  function unitFillThemeLink() {
    var sel = $('theme-link');
    if (!sel) return;
    var cur = sel.value;
    var html = '<option value="">선택 안 함</option>';
    unitCatalogSubjects().forEach(function (s) {
      html += '<optgroup label="' + esc(s.name) + '">';
      (s.courses || []).forEach(function (c) {
        (c.units || []).forEach(function (u) {
          html += '<option value="' + esc(u.id) + '">' + esc(s.name + ' · ' + c.name + ' — ' + u.name) + '</option>';
        });
      });
      html += '</optgroup>';
    });
    sel.innerHTML = html;
    if (cur) sel.value = cur;
  }
  function bindUnits() {
    var dr = $('unitDrawer');
    if (dr) {
      var body = dr.querySelector('.unit-body') || dr;
      body.addEventListener('click', function (e) {
        var el = e.target.closest ? e.target.closest('button') : null;
        if (!el) return;
        if (el.id === 'btnThemeOpen') {
          var f = $('themeForm'); if (!f) return;
          f.hidden = !f.hidden;
          el.setAttribute('aria-expanded', String(!f.hidden));
          if (!f.hidden) { var ni = $('theme-name'); if (ni) { try { ni.focus({ preventScroll: true }); } catch (err) { ni.focus(); } } }
          return;
        }
        if (el.id === 'btnThemeAdd') { unitAddTheme(); return; }
        if (el.getAttribute('data-usubj')) {
          unitView.subjectId = el.getAttribute('data-usubj');
          var sj = unitSubjectById(unitView.subjectId);
          unitView.courseId = (sj && sj.courses && sj.courses[0]) ? sj.courses[0].id : '';
          renderUnitDrawer();
          return;
        }
        if (el.getAttribute('data-ucourse')) { unitView.courseId = el.getAttribute('data-ucourse'); renderUnitDrawer(); return; }
        if (el.hasAttribute('data-unit-chip')) { unitToggleChip(el.getAttribute('data-unit-chip'), el.getAttribute('data-usub') || ''); return; }
        var act = el.getAttribute('data-uact');
        if (act) {
          var idx = Number(el.getAttribute('data-uidx'));
          if (act === 'up') unitMove(idx, -1);
          else if (act === 'down') unitMove(idx, 1);
          else if (act === 'del') unitRemove(idx);
        }
      });
      var tn = $('theme-name');
      if (tn) tn.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); unitAddTheme(); } });
    }
    var cardList = $('unitsCardList');
    if (cardList) cardList.addEventListener('click', function (e) {
      var btn = e.target.closest ? e.target.closest('[data-uact]') : null;
      if (!btn) return;
      var idx = Number(btn.getAttribute('data-uidx'));
      var act = btn.getAttribute('data-uact');
      if (act === 'up') unitMove(idx, -1);
      else if (act === 'down') unitMove(idx, 1);
      else if (act === 'del') unitRemove(idx);
    });
    var editBtn = $('btnUnitsEdit');
    if (editBtn) editBtn.addEventListener('click', function () {
      activateTab(1);
      var dm = $('detMain'); if (dm) dm.open = true;   /* v6 — 세부 조정 안의 단원 서랍을 펼쳐 보이게 */
      var d = $('unitDrawer');
      if (d) {
        d.open = true;
        setTimeout(function () { try { d.scrollIntoView({ block: 'start' }); } catch (e) { d.scrollIntoView(); } }, 60);
      }
    });
    var cpt = $('cloud-plan-title');
    if (cpt) cpt.addEventListener('input', onPlanTitleInput);
  }
  function unitsInit() {
    if (state.profile && Array.isArray(state.profile.units)) selectedUnits = unitSanitize(state.profile.units);
    else {
      var raw = cloudRead(K_UNITS_DRAFT);
      selectedUnits = [];
      if (raw) { try { selectedUnits = unitSanitize(JSON.parse(raw)); } catch (e) { selectedUnits = []; } }
    }
    unitFillThemeLink();
    bindUnits();
    renderUnitDrawer();
    renderUnitsCard();
  }

  /* ══════════════════════════════════════════════════════
     v3.3 — 📈 내 성적 변화 기록 (30초 · Google Form → 성적변화_응답)
     · 고1·고2·고3: 내신(5등급제 1~5) ↔ 모의고사(9등급제 1~9) 토글
     · N수생: 9등급제(1~9) — 이전 수능/최근 시험 ↔ 최근 모의고사/수능
     · 시트 예전·이번 시험 값 앞에 [내신] / [모의고사] / [수능] 자동 prefix (중복 금지)
     · 성공하면 이 기기 localStorage 히스토리에도 카드로 남김 · 오프라인이면 다음에 자동 재전송
     ══════════════════════════════════════════════════════ */
  /* ══════════════════════════════════════════════════════
     v3.3 — 📈 내 성적 변화 기록 (30초 · Google Form → 성적변화_응답)
     v4.1 — 기준점 1회(과목·시험유형별): 처음 딱 1번 '기준 성적'을 저장하면
            그다음부터는 '이번 시험 성적'만 입력 → 기준 대비 변화 즉시 계산
     · 고1·고2·고3: 내신(5등급제 1~5) ↔ 모의고사(9등급제 1~9) 토글
     · N수생: 9등급제(1~9) — 기준점: 이전 수능/최근 시험 → 이후: 최근 모의고사/수능
     · 시트 예전·이번 시험 값 앞에 [내신] / [모의고사] / [수능] 자동 prefix (중복 금지)
     · 기준점(localStorage miraein-planner-grade-baselines-v1)은 '예전' 칸에 자동 채워져
       기존 성적변화_응답 시트 구조와 100% 호환
     ══════════════════════════════════════════════════════ */
  var GRADE = {
    FORM_ACTION: 'https://docs.google.com/forms/d/e/1FAIpQLSdZ7LV2ltSQMEEU7ZeOBbNI6VC1Bd_Q-uWc5PKNBPW2ds86-g/formResponse',
    K_HIST: 'miraein-planner-grade-history-v1',
    K_BASE: 'miraein-planner-grade-baselines-v1',
    ENTRIES: {
      name: 'entry.940699964',
      grade: 'entry.1913182917',
      subject: 'entry.1381725741',
      prevExam: 'entry.1959076265',
      prevScore: 'entry.1606740785',
      prevGrade: 'entry.1045159798',
      curExam: 'entry.331931770',
      curScore: 'entry.2028394736',
      curGrade: 'entry.831494459',
      week: 'entry.510939280',
      note: 'entry.669311287'
    },
    PREFIX: { '내신': '[내신]', '모의고사': '[모의고사]', '수능': '[수능]' },
    PH: {
      '내신': { prev: '예: 2026 2학기 중간고사', cur: '예: 2026 2학기 기말고사' },
      '모의고사': { prev: '예: 2026 9월 모의고사', cur: '예: 2026 10월 학평' },
      '수능': { prev: '이전 수능 (또는 최근 시험)', cur: '최근 모의고사 / 수능' }
    }
  };
  var grDraft = { subject: '', baseGrade: '', curGrade: '', type: '내신', _effType: '', base: null, editingBase: false };
  var grBusy = false;
  var grLastFocus = null;

  function grVal(id) { var el = $(id); return el ? String(el.value || '').trim() : ''; }
  function grReadHist() {
    var raw = cloudRead(GRADE.K_HIST);
    if (!raw) return [];
    try { var a = JSON.parse(raw); return Array.isArray(a) ? a : []; } catch (e) { return []; }
  }
  function grWriteHist(arr) { cloudWrite(GRADE.K_HIST, JSON.stringify(arr.slice(0, 60))); }

  /* v4.1 — 과목별(×시험 유형) 기준점 저장 */
  function grReadBases() {
    var raw = cloudRead(GRADE.K_BASE);
    if (!raw) return {};
    try { var o = JSON.parse(raw); return (o && typeof o === 'object' && !Array.isArray(o)) ? o : {}; } catch (e) { return {}; }
  }
  function grWriteBases(o) { cloudWrite(GRADE.K_BASE, JSON.stringify(o)); }
  function grBaseKey(subject, type) { return subject + '|' + type; }
  function grBaseGet(subject, type) {
    if (!subject) return null;
    var o = grReadBases(), b = o[grBaseKey(subject, type)];
    if (!b || typeof b !== 'object') return null;
    if (b.exam == null || b.score == null || b.grade == null || b.exam === '' || b.score === '' || b.grade === '') return null;
    return b;
  }
  function grBaseSet(subject, type, exam, score, grade) {
    var o = grReadBases();
    var b = { subject: subject, type: type, exam: String(exam).trim(), score: Number(score), grade: Number(grade), at: new Date().toISOString() };
    o[grBaseKey(subject, type)] = b;
    grWriteBases(o);
    return b;
  }
  /* v4.0 이하 히스토리가 있던 학생: 그 과목 마지막 기록의 '이번 성적'을 기준점으로 자동 이어받기 */
  function grSeedBaseFromHistory(subject, type) {
    var hist = grReadHist();
    for (var i = 0; i < hist.length; i++) {
      var r = hist[i];
      if (!r || r.subject !== subject || r.type !== type) continue;
      if (r.curExam == null || r.curScore == null || r.curGrade == null || r.curExam === '' || r.curScore === '' || r.curGrade === '') continue;
      if (isNaN(Number(r.curScore)) || isNaN(Number(r.curGrade))) continue;
      var b = { subject: subject, type: type, exam: String(r.curExam), score: Number(r.curScore), grade: Number(r.curGrade), at: new Date().toISOString(), seeded: true };
      var o = grReadBases(); o[grBaseKey(subject, type)] = b; grWriteBases(o);
      return b;
    }
    return null;
  }
  function grSyncBase() {
    var type = grEffectiveType();
    var base = grBaseGet(grDraft.subject, type);
    if (!base && grDraft.subject) base = grSeedBaseFromHistory(grDraft.subject, type);
    grDraft.base = base;
    if (!base) grDraft.editingBase = false;
  }
  function grMode() {
    if (!grDraft.subject) return 'none';
    if (grDraft.editingBase) return 'editbase';
    if (!grDraft.base) return 'baseline';
    return 'followup';
  }
  function grBaseText(b) {
    if (!b) return '';
    var out = [];
    if (b.exam) out.push(String(b.exam));
    out.push(String(b.score) + '점');
    if (b.grade !== '' && b.grade != null) out.push(String(b.grade) + '등급');
    return out.join(' ');
  }

  function grIsNsu() { var g = $('gr-grade'); return !!g && g.value === 'N수생'; }
  function grEffectiveType() { return grIsNsu() ? '수능' : (grDraft.type === '모의고사' ? '모의고사' : '내신'); }
  function grGradeCount() { return grEffectiveType() === '내신' ? 5 : 9; }

  function grWithPrefix(name, prefix) {
    var v = String(name || '').trim();
    if (!v) return v;
    if (/^\[(내신|모의고사|수능)\]/.test(v)) return v;   /* 이미 적혀 있으면 중복 금지 */
    return prefix ? (prefix + ' ' + v) : v;
  }

  /* 실시간 상승폭 미리보기 — +14점 · ▲1등급 / 떨어지면 따뜻한 격려 */
  function grDelta(s1, g1, s2, g2) {
    var hasS = s1 !== '' && s1 != null && s2 !== '' && s2 != null && !isNaN(Number(s1)) && !isNaN(Number(s2));
    var hasG = g1 !== '' && g1 != null && g2 !== '' && g2 != null && !isNaN(Number(g1)) && !isNaN(Number(g2));
    if (!hasS && !hasG) return { text: '', kind: 'idle' };
    var ds = hasS ? Number(s2) - Number(s1) : null;
    var dg = hasG ? Number(g1) - Number(g2) : null;   /* 양수 = 등급 상승 */
    var up = [], down = [], same = [];
    if (hasS) {
      if (ds > 0) up.push('+' + ds + '점');
      else if (ds < 0) down.push(ds + '점');
      else same.push('점수 그대로');
    }
    if (hasG) {
      if (dg > 0) up.push('▲' + dg + '등급');
      else if (dg < 0) down.push('▼' + Math.abs(dg) + '등급');
      else same.push('등급 유지');
    }
    if (up.length && !down.length) return { text: up.join(' · '), kind: 'up' };
    if (down.length && !up.length) {
      var dTxt = (hasS && ds < 0) ? (ds + '점') : ('등급 ' + dg);
      return { text: '이번엔 ' + dTxt + ', 같이 채워가요', kind: 'down' };
    }
    if (up.length && down.length) return { text: up.join(' · ') + ' · 이번엔 ' + down.join(' ') + ', 같이 채워가요', kind: 'down' };
    return { text: '변화 없음 — 꾸준함이 최고예요', kind: 'same' };
  }

  function grMarkScale(id, val) {
    var host = $(id); if (!host) return;
    var btns = host.querySelectorAll('.gr-gbtn');
    for (var i = 0; i < btns.length; i++) btns[i].setAttribute('aria-pressed', String(btns[i].getAttribute('data-grade')) === String(val) ? 'true' : 'false');
  }
  function grBuildScale() {
    var n = grGradeCount();
    [['gr-base-grade', grDraft.baseGrade], ['gr-cur-grade', grDraft.curGrade]].forEach(function (pair) {
      var host = $(pair[0]); if (!host) return;
      var html = '';
      for (var i = 1; i <= n; i++) {
        html += '<button type="button" class="gr-gbtn" data-grade="' + i + '" aria-pressed="' + (String(pair[1]) === String(i) ? 'true' : 'false') + '">' + i + '</button>';
      }
      host.innerHTML = html;
    });
  }
  function grUpdatePreview() {
    var box = $('grPreview'); if (!box) return;
    var idle = '이번 점수·등급을 입력하면 기준 대비 변화가 바로 보여요';
    if (grMode() !== 'followup' || !grDraft.base) { box.textContent = idle; box.className = 'grade-preview idle'; return; }
    var d = grDelta(grDraft.base.score, grDraft.base.grade, grVal('gr-cur-score'), grDraft.curGrade);
    if (!d.text) { box.textContent = idle; box.className = 'grade-preview idle'; return; }
    box.textContent = d.text;
    box.className = 'grade-preview ' + d.kind;
  }
  function grRefreshUI() {
    var mode = grMode();
    var hint = $('grSubjHint'), bar = $('grBaselineBar'), box = $('grBaselineBox'), cur = $('grCurBox'), prev = $('grPreview'), cancel = $('grBaselineCancel'), save = $('btnGradeSave');
    if (hint) hint.hidden = mode !== 'none';
    if (bar) bar.hidden = mode !== 'followup';
    if (box) box.hidden = !(mode === 'baseline' || mode === 'editbase');
    if (cur) cur.hidden = mode !== 'followup';
    if (prev) prev.hidden = mode !== 'followup';
    if (cancel) cancel.hidden = mode !== 'editbase';
    if (bar && grDraft.base) { var t = $('grBaselineText'); if (t) t.textContent = grBaseText(grDraft.base); }
    var lg = $('grBaselineLegend');
    if (lg) lg.innerHTML = mode === 'editbase' ? '<span class="gb-tag">수정</span> 기준 성적 바꾸기' : '<span class="gb-tag gold">처음 1번</span> 기준 성적';
    var bh = $('grBaselineHint');
    if (bh) bh.innerHTML = mode === 'editbase' ? '기준 성적을 바꾸면 앞으로의 변화폭도 이 기준으로 다시 계산돼요.' : '앞으로 이 점수·등급을 <b>기준점</b>으로 변화폭을 계산해요. 다음 시험부터는 이번 성적만 적으면 돼요.';
    if (save) {
      var sp = save.querySelector('span') || save;
      sp.textContent = mode === 'followup' ? '✨ 이번 성적 기록하기' : (mode === 'editbase' ? '✨ 기준 성적 수정 저장' : (mode === 'baseline' ? '✨ 기준 성적 저장하기' : '✨ 저장하기'));
    }
    grUpdatePreview();
  }

  function grApplyTypeUI(resetGrades) {
    var type = grEffectiveType(), nsu = grIsNsu();
    var row = $('grTypeRow'); if (row) row.hidden = nsu;
    var chips = $('grTypeChips');
    if (chips) {
      var btns = chips.querySelectorAll('.gr-type');
      for (var i = 0; i < btns.length; i++) btns[i].setAttribute('aria-pressed', btns[i].getAttribute('data-type') === type ? 'true' : 'false');
    }
    var ph = GRADE.PH[type] || GRADE.PH['내신'];
    var be = $('gr-base-exam'), ce = $('gr-cur-exam');
    if (be) be.placeholder = ph.prev;
    if (ce) ce.placeholder = ph.cur;
    var label = type === '내신' ? '5등급제' : '9등급제';
    var s0 = $('gr-grade-scheme-0'), s2 = $('gr-grade-scheme-2');
    if (s0) s0.textContent = label;
    if (s2) s2.textContent = label;
    var note = $('grTypeNote');
    if (note) {
      if (nsu) note.innerHTML = 'N수생은 <b>기준 성적</b>을 <b>이전 수능(또는 최근 시험)</b>으로 처음 딱 1번 저장하고, 그다음부터 <b>최근 모의고사 / 수능</b> 성적만 9등급제로 남겨요.';
      else if (type === '내신') note.innerHTML = '고등학생 <b>내신은 5등급제</b>(1~5등급)예요.';
      else note.innerHTML = '고등학생 <b>모의고사는 9등급제</b>(1~9등급)예요.';
    }
    var cnt = type === '내신' ? 5 : 9;
    if (resetGrades) { grDraft.baseGrade = ''; grDraft.curGrade = ''; grDraft.editingBase = false; }
    else {
      if (Number(grDraft.baseGrade) > cnt) grDraft.baseGrade = '';
      if (Number(grDraft.curGrade) > cnt) grDraft.curGrade = '';
    }
    grDraft._effType = type;
    grSyncBase();
    grBuildScale();
    grRefreshUI();
  }

  function grSyncTop() {
    var gn = $('gr-name'), gg = $('gr-grade'), cn = $('cloud-name'), cg = $('cloud-grade');
    if (!gn || !gg || !cn || !cg) return;
    var nm = String(gn.value || '').trim();
    if (!String(cn.value || '').trim() && nm) { cn.value = nm; var fn = $('f-name'); if (fn) fn.value = nm; }
    if (!cg.value && gg.value) { cg.value = gg.value; cloudOnGradeChange('cloud'); }
    cloudRenderBadge();
  }
  function grFillFromTop() {
    var gn = $('gr-name'), gg = $('gr-grade'), fn = $('f-name'), fg = $('f-grade');
    if (gn) { var nm = cloudStudentName(); if (!nm && fn) nm = String(fn.value || '').trim(); if (nm && nm !== '학생') gn.value = nm; }
    if (gg) { var g = cloudGradeValue(); if (!g && fg) g = cloudGradeOf(fg.value); if (g) gg.value = g; }
    var wk = $('gr-week');
    if (wk && !wk.value) wk.value = ((state.week && state.week.no) || 1) + '주차';
    grApplyTypeUI(false);
  }

  function grShowError(msg) {
    var e = $('grError'); if (!e) return;
    if (msg) { e.textContent = msg; e.hidden = false; } else { e.textContent = ''; e.hidden = true; }
  }
  function grMarkInvalid(id, bad) { var el = $(id); if (el) el.classList.toggle('invalid', !!bad); }

  function gradeOpen() {
    var m = $('gradeModal'); if (!m) return;
    grLastFocus = document.activeElement;
    grFillFromTop();
    grRenderHistory();
    grShowError('');
    m.hidden = false;
    document.body.classList.add('grade-open');
    var first = $('gr-name');
    if (first) { try { first.focus({ preventScroll: true }); } catch (e) {} }
  }
  function gradeClose() {
    var m = $('gradeModal'); if (!m) return;
    m.hidden = true;
    document.body.classList.remove('grade-open');
    if (grLastFocus && grLastFocus.focus) { try { grLastFocus.focus(); } catch (e) {} }
  }

  function grSelectSubject(subj) {
    grDraft.subject = subj;
    grDraft.baseGrade = ''; grDraft.curGrade = ''; grDraft.editingBase = false;
    ['gr-base-exam', 'gr-base-score', 'gr-cur-exam', 'gr-cur-score'].forEach(function (id) {
      var el = $(id); if (el) { el.value = ''; el.classList.remove('invalid'); }
    });
    grShowError('');
    grSyncBase();
    grBuildScale();
    grRefreshUI();
  }
  function grStartEditBase() {
    if (!grDraft.base) return;
    grDraft.editingBase = true;
    grDraft.baseGrade = String(grDraft.base.grade || '');
    var e = $('gr-base-exam'), s = $('gr-base-score');
    if (e) { e.value = grDraft.base.exam || ''; e.classList.remove('invalid'); }
    if (s) { s.value = grDraft.base.score == null ? '' : String(grDraft.base.score); s.classList.remove('invalid'); }
    grShowError('');
    grBuildScale();
    grRefreshUI();
    if (e) { try { e.focus({ preventScroll: true }); } catch (err) {} }
  }
  function grCancelEditBase() {
    grDraft.editingBase = false;
    grDraft.baseGrade = '';
    var e = $('gr-base-exam'), s = $('gr-base-score');
    if (e) { e.value = ''; e.classList.remove('invalid'); }
    if (s) { s.value = ''; s.classList.remove('invalid'); }
    grShowError('');
    grBuildScale();
    grRefreshUI();
  }
  function grResetInputs() {
    ['gr-cur-exam', 'gr-cur-score', 'gr-note'].forEach(function (id) {
      var el = $(id); if (el) { el.value = ''; el.classList.remove('invalid'); }
    });
    grDraft.curGrade = '';
    grMarkScale('gr-cur-grade', '');
    grUpdatePreview();
  }

  function grMarkSent(id) {
    var hist = grReadHist();
    for (var i = 0; i < hist.length; i++) { if (hist[i] && hist[i].id === id) { hist[i].sent = true; hist[i].sentAt = new Date().toISOString(); } }
    grWriteHist(hist);
  }
  function grPayloadBody(rec) {
    var E = GRADE.ENTRIES;
    var prefix = GRADE.PREFIX[rec.type] || '';
    var kv = [
      [E.name, rec.name || ''], [E.grade, rec.grade || ''], [E.subject, rec.subject || ''],
      [E.prevExam, grWithPrefix(rec.prevExam, prefix)], [E.prevScore, rec.prevScore == null ? '' : rec.prevScore], [E.prevGrade, rec.prevGrade ? (rec.prevGrade + '등급') : ''],
      [E.curExam, grWithPrefix(rec.curExam, prefix)], [E.curScore, rec.curScore == null ? '' : rec.curScore], [E.curGrade, rec.curGrade ? (rec.curGrade + '등급') : ''],
      [E.week, rec.week || ''], [E.note, rec.note || '']
    ];
    return kv.map(function (p) {
      return encodeURIComponent(p[0]) + '=' + encodeURIComponent(p[1] == null ? '' : String(p[1]));
    }).join('&');
  }
  function grPost(rec) {
    if (navigator.onLine === false) return Promise.resolve(false);
    return fetch(GRADE.FORM_ACTION, {
      method: 'POST',
      mode: 'no-cors',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8' },
      body: grPayloadBody(rec)
    }).then(function () {
      grMarkSent(rec.id);
      grRenderHistory();
      return true;
    }).catch(function () {
      grRenderHistory();
      return false;
    });
  }
  function grRetryPending() {
    if (navigator.onLine === false) return Promise.resolve();
    var pend = grReadHist().filter(function (r) { return r && r.sent === false; });
    var chain = Promise.resolve();
    pend.slice(0, 5).forEach(function (rec) { chain = chain.then(function () { return grPost(rec); }); });
    return chain;
  }

  function grRenderHistory() {
    var host = $('grHistory'), cnt = $('grHistCount');
    if (!host) return;
    var hist = grReadHist();
    if (cnt) cnt.textContent = hist.length ? (hist.length + '건') : '';
    if (!hist.length) { host.innerHTML = '<p class="gh-empty">아직 기록이 없어요 — 첫 기록을 남겨 보세요.</p>'; return; }
    var html = '';
    hist.forEach(function (r) {
      var d = grDelta(r.prevScore, r.prevGrade, r.curScore, r.curGrade);
      var kind = d.kind === 'up' ? 'up' : (d.kind === 'down' ? 'down' : 'same');
      var when = '';
      try { var dt = new Date(r.at); when = (dt.getMonth() + 1) + '월 ' + dt.getDate() + '일'; } catch (e) {}
      var prevTxt = String(r.prevScore == null ? '' : r.prevScore) + '점' + (r.prevGrade ? ' · ' + r.prevGrade + '등급' : '');
      var curTxt = String(r.curScore == null ? '' : r.curScore) + '점' + (r.curGrade ? ' · ' + r.curGrade + '등급' : '');
      html += '<article class="gh-card">' +
        '<div class="gh-top"><span class="gh-subj">' + esc(r.subject || '') + '</span>' +
          (r.type ? '<span class="gh-type">' + esc(r.type) + (r.type === '내신' ? ' · 5등급제' : ' · 9등급제') + '</span>' : '') +
          (r.sent === false ? '<span class="gh-pending">전송 대기</span>' : '') +
          '<span class="gh-date">' + esc(when) + '</span></div>' +
        '<p class="gh-flow"><b>' + esc(r.prevExam || '') + '</b> ' + esc(prevTxt) + ' <i>→</i> <b>' + esc(r.curExam || '') + '</b> ' + esc(curTxt) + '</p>' +
        '<div class="gh-foot"><span class="gh-delta ' + kind + '">' + esc(d.text || '변화 없음') + '</span>' +
          (r.week ? '<span class="gh-meta">' + esc(r.week) + '</span>' : '') +
          (r.note ? '<span class="gh-meta">' + esc(r.note) + '</span>' : '') + '</div></article>';
    });
    host.innerHTML = html;
  }

  /* v4.1 — 첫 기록: 기준 성적 저장 (Google 시트에는 이번 시험 기록이 들어올 때 기준점이 '예전' 칸에 자동으로 채워져 전송) */
  function grSaveBaseline(name, grade, subject, type) {
    var exam = grVal('gr-base-exam'), score = grVal('gr-base-score'), g = String(grDraft.baseGrade || '');
    var bad = [];
    var badName = !name, badGrade = !grade, badBE = !exam, badBS = (score === '' || isNaN(Number(score)));
    grMarkInvalid('gr-name', badName); if (badName) bad.push('학생 이름');
    grMarkInvalid('gr-grade', badGrade); if (badGrade) bad.push('학년');
    grMarkInvalid('gr-base-exam', badBE); if (badBE) bad.push('기준 시험 이름');
    grMarkInvalid('gr-base-score', badBS); if (badBS) bad.push('기준 점수');
    if (!g) bad.push('기준 등급');
    if (bad.length) { grShowError('빠진 칸을 채워 주세요: ' + bad.join(', ')); return; }
    grShowError('');
    var wasEdit = grDraft.editingBase;
    grDraft.base = grBaseSet(subject, type, exam, Number(score), g);
    grDraft.editingBase = false;
    grDraft.baseGrade = '';
    var be = $('gr-base-exam'), bs = $('gr-base-score');
    if (be) be.value = '';
    if (bs) bs.value = '';
    grSyncTop();
    grBuildScale();
    grRefreshUI();
    showToast(wasEdit ? '✨ 기준 성적을 바꿨어요.' : '✨ 기준 성적을 저장했어요 — 이제 시험 볼 때마다 이번 성적만 적으면 돼요.');
  }

  function gradeSubmit(e) {
    if (e && e.preventDefault) e.preventDefault();
    if (grBusy) return;
    var name = grVal('gr-name'), grade = grVal('gr-grade'), subject = grDraft.subject, type = grEffectiveType();
    if (!subject) { grShowError('과목을 먼저 골라 주세요.'); return; }
    if (grDraft.editingBase || !grDraft.base) { grSaveBaseline(name, grade, subject, type); return; }
    var base = grDraft.base;
    var curExam = grVal('gr-cur-exam'), curScore = grVal('gr-cur-score'), curGrade = String(grDraft.curGrade || '');
    var week = grVal('gr-week'), note = grVal('gr-note');
    var bad = [];
    var badName = !name, badGrade = !grade, badCE = !curExam, badCS = (curScore === '' || isNaN(Number(curScore)));
    grMarkInvalid('gr-name', badName); if (badName) bad.push('학생 이름');
    grMarkInvalid('gr-grade', badGrade); if (badGrade) bad.push('학년');
    grMarkInvalid('gr-cur-exam', badCE); if (badCE) bad.push('이번 시험 이름');
    grMarkInvalid('gr-cur-score', badCS); if (badCS) bad.push('이번 점수');
    if (!curGrade) bad.push('이번 등급');
    if (bad.length) { grShowError('빠진 칸을 채워 주세요: ' + bad.join(', ')); return; }
    grShowError('');
    var rec = {
      id: 'g' + Date.now() + '-' + Math.floor(Math.random() * 1000),
      at: new Date().toISOString(),
      name: name, grade: grade, type: type, subject: subject,
      prevExam: base.exam, prevScore: String(Number(base.score)), prevGrade: String(base.grade),
      curExam: curExam, curScore: String(Number(curScore)), curGrade: curGrade,
      week: week, note: note, sent: false, device: cloudDeviceId()
    };
    var hist = grReadHist();
    hist.unshift(rec);
    grWriteHist(hist);
    grSyncTop();
    grRenderHistory();
    grResetInputs();
    showToast('✨ 성적 변화를 저장했어요.');
    grBusy = true;
    var btn = $('btnGradeSave'); if (btn) btn.disabled = true;
    grPost(rec).then(function (ok) {
      grBusy = false;
      if (btn) btn.disabled = false;
      if (!ok) showToast(navigator.onLine === false ? '📴 오프라인 — 연결되면 자동으로 전송돼요.' : '저장했어요 — 연결되면 학원으로 다시 보낼게요.');
    });
  }

  function bindGrade() {
    var host = $('gr-subjects');
    if (host) host.addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('.gr-chip') : null; if (!b) return;
      var all = host.querySelectorAll('.gr-chip');
      for (var i = 0; i < all.length; i++) all[i].setAttribute('aria-pressed', all[i] === b ? 'true' : 'false');
      grSelectSubject(b.getAttribute('data-subject'));
    });
    var tr = $('grTypeChips');
    if (tr) tr.addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('.gr-type') : null; if (!b) return;
      grDraft.type = b.getAttribute('data-type') === '모의고사' ? '모의고사' : '내신';
      grApplyTypeUI(true);
    });
    [['gr-base-grade', 'baseGrade'], ['gr-cur-grade', 'curGrade']].forEach(function (pair) {
      var h = $(pair[0]); if (!h) return;
      h.addEventListener('click', function (e) {
        var b = e.target.closest ? e.target.closest('.gr-gbtn') : null; if (!b) return;
        grDraft[pair[1]] = b.getAttribute('data-grade');
        grMarkScale(pair[0], grDraft[pair[1]]);
        grShowError('');
        grUpdatePreview();
      });
    });
    var gg = $('gr-grade');
    if (gg) gg.addEventListener('change', function () {
      grMarkInvalid('gr-grade', false);
      grApplyTypeUI(grEffectiveType() !== grDraft._effType);
    });
    ['gr-base-score', 'gr-cur-score'].forEach(function (id) {
      var el = $(id); if (el) el.addEventListener('input', function () { el.classList.remove('invalid'); grShowError(''); grUpdatePreview(); });
    });
    ['gr-base-exam', 'gr-cur-exam', 'gr-name'].forEach(function (id) {
      var el = $(id); if (el) el.addEventListener('input', function () { el.classList.remove('invalid'); grShowError(''); });
    });
    var beBtn = $('grBaselineEdit'); if (beBtn) beBtn.addEventListener('click', grStartEditBase);
    var bcBtn = $('grBaselineCancel'); if (bcBtn) bcBtn.addEventListener('click', grCancelEditBase);
    var form = $('gradeForm'); if (form) form.addEventListener('submit', gradeSubmit);
    var opens = document.querySelectorAll('.js-grade-open');
    for (var i = 0; i < opens.length; i++) opens[i].addEventListener('click', gradeOpen);
    var c = $('gradeClose'); if (c) c.addEventListener('click', gradeClose);
    var m = $('gradeModal');
    if (m) m.addEventListener('click', function (e) { if (e.target === m) gradeClose(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && m && !m.hidden) gradeClose(); });
    window.addEventListener('online', function () { grRetryPending(); });
  }

  function gradeInit() {
    if (!$('gradeModal')) return;
    bindGrade();
    grApplyTypeUI(false);
    grRenderHistory();
    grRetryPending();   /* 이전에 오프라인으로 남긴 성적 기록 자동 재전송 */
    /* 상단 진입 카드가 화면에 보이면 고정 버튼은 숨김 (안내 문구 가림 방지) */
    var fab = $('btnGradeFab'), entry = $('btnGradeEntry');
    if (fab && entry && typeof IntersectionObserver === 'function') {
      try {
        var io = new IntersectionObserver(function (ents) {
          var vis = !!(ents && ents[0] && ents[0].isIntersecting);
          fab.hidden = vis;
        }, { threshold: 0.15 });
        io.observe(entry);
      } catch (e) {}
    }
  }

  window.MiraeinPlanner = {
    version: 'v6.0',
    title: planTitleValue,
    v6: {
      subjectWeight: subjectWeight,
      taskVolume: taskVolume,
      breaksForProfile: function () { return state.profile ? breaksForProfile(state.profile) : []; },
      sunCarrySplit: sunCarrySplit,
      planB: function () { return { date: planBDate(), active: planBActiveToday() }; },
      quick: function () { return { sit: QK.sit, start: QK.start, pace: QK.pace, urgent: QK.urgent.slice() }; },
      applyHandoverCode: applyHandoverCode,
      buildHandoverCode: buildHandoverCode,
      summaryHTML: function () { return summaryHTML(); },
      axis: v6AxisModel,
      clearSundayOverflow: clearSundayOverflow,
      openHandover: openHandover,
      closeHandover: closeHandover,
      togglePlanB: togglePlanB,
      build: function (opts) {
        var o = Object.assign({ no: 99, startDate: upcomingMonday(new Date()), weights: { '공략': 4, '숙달': 4, '유지': 2 }, goal: '기본', blocked: '', calm: null, calmRoutine: false, notice: '' }, opts || {});
        return buildWeek(state, o);
      },
      decideAdjust: decideAdjust,
      freeSegments: function (dayKey) { return state.profile ? freeSegmentsForDay(state.profile, dayKey) : []; },
      buildICS: function (week) { return buildICS(week || state.week); },
      getSubjects: function () { return state.profile ? getSubjects(state.profile) : []; },
      computeCapacity: function () { return (state.week && state.profile) ? computeCapacity(state.week, state.profile) : []; }
    },
    v5: {
      goal: function () { return v5Goal(); },
      dday: v5DdayText,
      streak: v5Streak,
      daily: function () { return v5ReadDaily(); },
      reviewLog: function () { return v5ReadLog(); },
      reviewStatus: function (key) {
        var q = state.reviewQueue || [];
        for (var i = 0; i < q.length; i++) if (q[i].key === key) { var st = v5RqStatus(q[i]); return { state: q[i].state, due: st.due, code: st.code, late: st.late, label: st.label }; }
        return null;
      },
      reviewLists: function () {
        var l = v5RqLists();
        function pack(x) { return { key: x.it.key, state: x.it.state, due: x.st.due, code: x.st.code, late: x.st.late, label: x.st.label }; }
        return { due: l.due.map(pack), soon: l.soon.map(pack), total: l.total };
      }
    },
    units: {
      catalog: function () { return { version: (UNITS_CATALOG && UNITS_CATALOG.version) || '', cnNote: unitCnNote(), counts: unitCatalogCounts() }; },
      selected: function () { return JSON.parse(JSON.stringify(selectedUnits)); },
      itemText: unitItemFullText,
      addTheme: unitAddTheme
    },
    grade: {
      formAction: GRADE.FORM_ACTION,
      entries: GRADE.ENTRIES,
      open: gradeOpen,
      close: gradeClose,
      history: function () { return JSON.parse(JSON.stringify(grReadHist())); },
      baselines: function () { return JSON.parse(JSON.stringify(grReadBases())); },
      baseline: function (subject, type) { var b = grBaseGet(subject || grDraft.subject, type || grEffectiveType()); return b ? JSON.parse(JSON.stringify(b)) : null; },
      payload: function (rec) { return grPayloadBody(rec || grReadHist()[0] || {}); },
      delta: function (s1, g1, s2, g2) { return grDelta(s1, g1, s2, g2); },
      state: function () {
        var m = $('gradeModal');
        return {
          open: !!(m && !m.hidden), subject: grDraft.subject, baseGrade: grDraft.baseGrade, curGrade: grDraft.curGrade,
          type: grEffectiveType(), gradeCount: grGradeCount(), mode: grMode(), editingBase: !!grDraft.editingBase,
          base: grDraft.base ? JSON.parse(JSON.stringify(grDraft.base)) : null,
          baseText: $('grBaselineText') ? $('grBaselineText').textContent : '',
          preview: $('grPreview') ? $('grPreview').textContent : '',
          previewClass: $('grPreview') ? $('grPreview').className : '',
          saveLabel: $('btnGradeSave') ? $('btnGradeSave').textContent.trim() : '',
          history: grReadHist().length
        };
      }
    },
    cloud: {
      formId: CLOUD.FORM_ID,
      viewUrl: CLOUD.VIEW_URL,
      snapshot: function (ev) { return cloudSnapshot(ev || '수동전송'); },
      send: function (ev) { return cloudSend(ev || '수동전송', true); },
      notify: cloudNotify,
      flush: cloudFlushQueue,
      autoOn: cloudAutoOn,
      state: function () {
        var b = $('cloudBadge'), tb = $('cloudTopBadge');
        return {
          auto: cloudAutoOn(), online: navigator.onLine !== false, queue: cloudReadQueue(),
          last: cloudReadLast(), sending: cloudSending, timer: !!cloudTimer,
          deviceId: cloudDeviceId(), badge: b ? b.textContent : '', topBadge: tb ? tb.textContent : ''
        };
      }
    },
    snapshot: function () { return JSON.parse(JSON.stringify(state)); },
    viewState: function () { return { view: tab2View, focusDay: tab2FocusDay }; },
    videoState: function () { var fr = $('vpIframe'), pg = $('vpPaneGuide'); return { open: videoOpen, key: videoKey, main: videoMain, src: (fr && fr.getAttribute('src')) || '', hidden: !!(fr && fr.hidden), guideVisible: !!(pg && !pg.hidden) }; },
    backupData: backupData,
    restoreDataText: restoreDataText,
    capacity: function () { return (state.week && state.profile) ? computeCapacity(state.week, state.profile) : []; },
    weakTrace: function () { return weakTraceRows(); },
    reviewQueue: function () { return JSON.parse(JSON.stringify(state.reviewQueue || [])); },
    reviewTop: function () { return rqTop().map(function (e) { return Object.assign({}, e); }); },
    carry: function () { return JSON.parse(JSON.stringify(state.week ? (state.week.carry || []) : [])); },
    carryPending: function () { return JSON.parse(JSON.stringify(carryPending())); },
    carryTotals: function () { return carryTotals(); }
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
