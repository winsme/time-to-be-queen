/* ================= 여왕이 되는 시간 — game.js =================
   100% original story, characters and names. No borrowed trademarks.
   Core: time flow, stats, activities, classes/jobs, audience, battle,
   saving and screens. Extra screens live in shop.js / scene.js / explore.js
   ================================================================ */
(function () {
  'use strict';

  /* ---------------- helpers ---------------- */
  var $ = function (id) { return document.getElementById(id); };
  function rnd(a, b) { return Math.floor(Math.random() * (b - a + 1)) + a; }
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function fmt(n) { return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
  function after(ms, fn) { if (typeof setTimeout === 'function') { return setTimeout(fn, ms); } fn(); return 0; }
  function closestData(el, key) {
    while (el) {
      if (el.dataset && el.dataset[key] != null) return el;
      el = el.parentNode;
    }
    return null;
  }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  /* 속성값에 HTML 한 벌을 넣을 때 (data-i18n-html) — 태그는 살리고 따옴표만 막는다 */
  function escA(s) {
    return String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;');
  }
  function safeName(v) {
    var t = String(v || '').replace(/[<>&"'\\\/]/g, '').trim().slice(0, 8);
    return t || '세라';
  }
  var MON_EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var STAT_CEIL = { 10: 66, 11: 110, 12: 220, 13: 345, 14: 480, 15: 620, 16: 770, 17: 900, 18: 1000 };
  function waGwa(name) {
    var c = String(name).charCodeAt(String(name).length - 1);
    if (c >= 0xAC00 && c <= 0xD7A3) return ((c - 0xAC00) % 28) ? '과' : '와';
    return '와';
  }
  function round1(v) { return Math.round(v * 10) / 10; }

  /* ---------------- storage ---------------- */
  var K_SAVE = 'save_v1', K_ARCH = 'archive_v1', K_SET = 'settings_v1', K_SLOTS = 'save_slots_v1';
  var store = {
    get: function (k, d) {
      try { var v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); }
      catch (e) { return d; }
    },
    set: function (k, v) {
      try { localStorage.setItem(k, JSON.stringify(v)); return true; }
      catch (e) { return false; }
    }
  };

  /* ---------------- static data ---------------- */
  var SLOTS = ['상순', '중순', '하순'];
  var STAT_META = [
    { k: 'hp', n: '체력', c: '#d95f4b' },
    { k: 'str', n: '근력', c: '#b97a3f' },
    { k: 'int', n: '지력', c: '#4f83bd' },
    { k: 'grace', n: '기품', c: '#c9a253' },
    { k: 'charm', n: '매력', c: '#d87b9c' },
    { k: 'moral', n: '도덕성', c: '#3f9772' },
    { k: 'faith', n: '신앙심', c: '#8b7cc0' },
    { k: 'art', n: '예술성', c: '#d97a52' },
    { k: 'sense', n: '감수성', c: '#57a894' },
    { k: 'stress', n: '피로도', c: '#8a8496' }
  ];
  var LABEL = {};
  STAT_META.forEach(function (m) { LABEL[m.k] = m.n; });

  var SEASONS = [
    { m: [12, 1, 2], label: '❄ 겨울', key: 'winter', tint: 'rgba(150,180,225,.20)' },
    { m: [3, 4, 5], label: '🌸 봄', key: 'spring', tint: 'rgba(255,190,205,.16)' },
    { m: [6, 7, 8], label: '☀ 여름', key: 'summer', tint: 'rgba(255,205,120,.18)' },
    { m: [9, 10, 11], label: '🍂 가을', key: 'autumn', tint: 'rgba(240,165,90,.20)' }
  ];
  function season() {
    for (var i = 0; i < SEASONS.length; i++) if (SEASONS[i].m.indexOf(S.month) >= 0) return SEASONS[i];
    return SEASONS[0];
  }

  /* ---- profile: zodiac & blood type ---- */
  var ZODIAC = [
    { id: 'aries', n: '양자리', ico: '♈', from: [3, 21], to: [4, 19], fx: { str: 6, hp: 4 }, trait: '불같은 추진력' },
    { id: 'taurus', n: '황소자리', ico: '♉', from: [4, 20], to: [5, 20], fx: { hp: 6, moral: 3 }, trait: '한결같은 인내' },
    { id: 'gemini', n: '쌍둥이자리', ico: '♊', from: [5, 21], to: [6, 21], fx: { sense: 5, int: 4 }, trait: '재빠른 머리' },
    { id: 'cancer', n: '게자리', ico: '♋', from: [6, 22], to: [7, 22], fx: { grace: 4, moral: 5 }, trait: '깊은 정' },
    { id: 'leo', n: '사자자리', ico: '♌', from: [7, 23], to: [8, 22], fx: { grace: 6, charm: 5 }, trait: '빛나는 기품' },
    { id: 'virgo', n: '처녀자리', ico: '♍', from: [8, 23], to: [9, 22], fx: { int: 6, moral: 3 }, trait: '꼼꼼한 손끝' },
    { id: 'libra', n: '천칭자리', ico: '♎', from: [9, 23], to: [10, 23], fx: { grace: 5, art: 5 }, trait: '균형 잡힌 미' },
    { id: 'scorpio', n: '전갈자리', ico: '♏', from: [10, 24], to: [11, 22], fx: { int: 4, faith: 5 }, trait: '비밀스러운 통찰' },
    { id: 'sagittarius', n: '사수자리', ico: '♐', from: [11, 23], to: [12, 21], fx: { sense: 6, str: 3 }, trait: '자유로운 영혼' },
    { id: 'capricorn', n: '염소자리', ico: '♑', from: [12, 22], to: [1, 19], fx: { moral: 6, hp: 3 }, trait: '묵직한 책임감' },
    { id: 'aquarius', n: '물병자리', ico: '♒', from: [1, 20], to: [2, 18], fx: { int: 5, sense: 4 }, trait: '남다른 생각' },
    { id: 'pisces', n: '물고기자리', ico: '♓', from: [2, 19], to: [3, 20], fx: { art: 6, faith: 4 }, trait: '물결 같은 감성' }
  ];
  function zodiacOf(m, d) {
    m = +m; d = +d;
    var idx = m * 100 + d;
    for (var i = 0; i < ZODIAC.length; i++) {
      var z = ZODIAC[i];
      var a = z.from[0] * 100 + z.from[1], b = z.to[0] * 100 + z.to[1];
      if (a <= b) { if (idx >= a && idx <= b) return z; }
      else { if (idx >= a || idx <= b) return z; }
    }
    return ZODIAC[0];
  }
  var BLOOD = [
    { id: 'A', n: 'A형', fx: { moral: 4, grace: 3 }, trait: '차분하고 성실한 성격' },
    { id: 'B', n: 'B형', fx: { charm: 4, sense: 3 }, trait: '자유분방하고 호기심 많은 성격' },
    { id: 'O', n: 'O형', fx: { hp: 4, str: 3 }, trait: '튼튼하고 넉넉한 성격' },
    { id: 'AB', n: 'AB형', fx: { int: 4, art: 3 }, trait: '섬세하고 재능이 갈래진 성격' }
  ];
  function bloodOf(id) {
    for (var i = 0; i < BLOOD.length; i++) if (BLOOD[i].id === id) return BLOOD[i];
    return BLOOD[0];
  }
  function fxText(fx) {
    var p = [];
    for (var k in fx) p.push(LABEL[k] + ' ' + (fx[k] > 0 ? '+' : '') + fx[k]);
    return p.join(' · ');
  }

  /* ---- body growth ---- */
  var HEIGHT = { 10: 138, 11: 144.5, 12: 151, 13: 156.5, 14: 159.5, 15: 161, 16: 162, 17: 162.5, 18: 163 };
  function heightAt(age, month, slot) {
    var h0 = HEIGHT[clamp(age, 10, 18)], h1 = HEIGHT[clamp(age + 1, 10, 18)];
    var p = ((clamp(month, 1, 12) - 1) * 3 + clamp(slot, 0, 2)) / 36;
    return round1(h0 + (h1 - h0) * p);
  }
  function idealWeight(h) { return round1((h - 100) * 0.9); }
  function shapeOf(b) {
    if (!b || !b.h) return { id: 'normal', n: '보통', fx: { charm: 2 } };
    var bmi = b.w / Math.pow(b.h / 100, 2);
    if (bmi < 17.5) return { id: 'thin', n: '마름', fx: { charm: -3, hp: -2 } };
    if (bmi < 23.5) return { id: 'normal', n: '보통', fx: { charm: 2 } };
    return { id: 'chubby', n: '통통', fx: { hp: 3, charm: -2 } };
  }
  function defaultBody(age, month, slot) {
    var h = heightAt(age || 10, month || 1, slot || 0);
    return { h: h, w: idealWeight(h) };
  }

  var DIETS = {
    normal: { n: '일반 식사', ico: '🍲', cost: 0, desc: '평범한 밥상. 돈이 들지 않는다.', fx: {}, w: 0.12 },
    rich: { n: '호화 영양식', ico: '🍖', cost: 25, desc: '고기와 과일을 넉넉히. 체력과 매력이 오르고 살이 조금 붙는다.', fx: { hp: [3, 5], charm: [1, 2], stress: [-3, -1] }, w: 0.5 },
    light: { n: '가벼운 식단', ico: '🥗', cost: 10, desc: '채소와 빵 위주. 몸이 가벼워져 매력이 오르고 살이 빠진다.', fx: { charm: [2, 3], hp: [-1, 0], stress: [0, 1] }, w: -0.42 }
  };

  var CLASS_LV = [
    { lv: 1, n: '초급', cnt: 0, fx: 1.0, cost: 1.0, stress: 1.0 },
    { lv: 2, n: '중급', cnt: 6, fx: 1.45, cost: 1.7, stress: 0.1 },
    { lv: 3, n: '상급', cnt: 15, fx: 1.9, cost: 2.6, stress: 0.2 }
  ];

  var CLASSES = [
    { id: 'sword', n: '검술', ico: '🗡️', cost: 0, scene: 'event_training', fx: { str: [7, 10], hp: [2, 4], stress: [6, 8] },
      lines: ['목검이 허공을 가르며 낮게 울렸다. 손바닥에 굳은살이 앉았다.', '발디딤이 한결 단단해졌다. 스승이 고개를 끄덕였다.', '검을 쥔 팔이 떨릴 때까지 휘둘렀다. 땀이 흙을 적셨다.'],
      grade: ['목검을 쥐는 손이 아직 어색하다.', '스승의 발놀림을 한 번에 따라 했다. 숨이 턱까지 찼다.', '검끝이 스승의 손목을 스치자, 마당이 조용해졌다.'] },
    { id: 'magic', n: '마법', ico: '✨', cost: 20, scene: 'scene_magic', fx: { int: [7, 10], sense: [2, 4], stress: [7, 9] },
      lines: ['손끝에서 작은 빛이 떠올랐다가 산산이 흩어졌다.', '주문의 억양을 고치자 촛불이 스스로 타올랐다.', '고서의 글자가 눈앞에서 천천히 풀려 갔다.'],
      grade: ['주문이 손끝에서 흔들렸다. 다시, 다시.', '빛의 원이 손바닥 위에 떠서 한 바퀴 돌았다.', '서고의 공기가 불었고, 손끝에 별이 하나 잡혔다.'] },
    { id: 'etiquette', n: '예법', ico: '👑', cost: 10, scene: 'scene_court', fx: { grace: [6, 9], charm: [2, 3], stress: [5, 7] },
      lines: ['치맛자락을 쥔 손끝이 우아해졌다. 인사를 마치자 방이 조용해졌다.', '식탁 예법을 다시 익혔다. 접시를 놓는 소리조차 달라졌다.', '걸음걸이를 고치자 등이 절로 펴졌다.'],
      grade: ['무릎을 굽히는 각도가 조금 어긋났다.', '홀을 가로지르는 걸음이 흔들리지 않았다.', '예법 교사가 처음으로 고개를 숙여 인사했다.'] },
    { id: 'study', n: '학문', ico: '📚', cost: 15, scene: 'scene_study', fx: { int: [6, 8], moral: [1, 3], stress: [6, 8] },
      lines: ['왕국의 역사를 밤늦게까지 읽었다. 등잔 기름이 줄었다.', '수학 문제를 풀어내자 스승이 웃었다.', '지도 위에 국경선을 그리며 왕국의 모양을 외웠다.'],
      grade: ['글자가 자꾸 미끄러진다. 한 장을 세 번 읽었다.', '낡은 연대기의 모순을 스스로 찾아냈다.', '스승이 대답을 고치고, 다음 책을 쥐여 주었다.'] },
    { id: 'art', n: '미술·음악', ico: '🎻', cost: 15, scene: 'scene_study', fx: { art: [7, 10], sense: [2, 4], stress: [5, 7] },
      lines: ['붓끝에 물감이 번졌다. 창밖의 빛이 그대로 종이에 옮겨졌다.', '현을 짚는 손이 부드러워졌다. 낮은 음이 방을 채웠다.', '빈 악보에 멜로디를 적어 내려갔다.'],
      grade: ['붓이 마음대로 움직이지 않았다.', '두 번째 화음이 맞아떨어졌다. 방이 밝아진 기분이었다.', '스승이 악보를 두고 한참 들여다보았다.'] },
    { id: 'theology', n: '신학', ico: '🕯️', cost: 5, scene: 'scene_magic', fx: { faith: [7, 10], moral: [2, 3], stress: [4, 6] },
      lines: ['성당의 긴 의자에 앉아 오래 기도했다. 마음이 가라앉았다.', '성서의 한 구절을 하루 종일 곱씹었다.', '촛불을 밝히고 별의 이름을 하나씩 외웠다.'],
      grade: ['기도가 자꾸 딴 곳으로 흘렀다.', '긴 의자에 무릎을 꿇고, 처음으로 아무것도 바라지 않았다.', '늙은 신부가 옆자리에 앉아 조용히 운을 뗐다.'] },
    { id: 'dance', n: '무용', ico: '💃', cost: 12, scene: 'event_spring', fx: { charm: [7, 10], grace: [3, 5], hp: [2, 4], stress: [6, 8] },
      lines: ['거울 앞에서 발끝을 세웠다. 팔을 뻗을 때마다 숨이 길어졌다.', '무도회의 왈츠 곡에 맞춰 혼자 돌았다. 치맛자락이 부채처럼 펴졌다.', '한 걸음, 두 걸음. 바닥에 그린 발자국이 점점 예뻐졌다.'],
      grade: ['박자를 세 번 놓쳤다. 발등이 아팠다.', '돌 때 중심이 흔들리지 않았다. 선생님이 손뼉을 쳤다.', '마지막 회전에서 방이 조용해졌다. 누가 숨을 삼킨 소리였다.'] },
    { id: 'poetry', n: '시·문학', ico: '✒️', cost: 10, scene: 'scene_study', fx: { sense: [8, 11], int: [3, 5], art: [3, 5], stress: [5, 7] },
      lines: ['빈 종이 앞에서 오래 앉아 있었다. 첫 줄이 마지막까지 남았다.', '고서의 시 한 편을 옮겨 적다가, 그만 펜을 멈췄다.', '창밖의 소리를 단어로 바꿔 보았다. 바람이 두 글자가 됐다.'],
      grade: ['말이 자꾸 미끄러졌다. 지운 자리가 종이를 찢었다.', '두 번째 연이 비로소 제자리를 찾았다.', '스승이 다 읽고도 한참을 말이 없었다. 그게 답이었다.'] },
    { id: 'martial', n: '격투술', ico: '🥊', cost: 8, scene: 'event_training', fx: { hp: [6, 9], str: [6, 9], grace: [-1, 0], stress: [8, 10] },
      lines: ['모래 주머니를 스무 번 두드렸다. 손등이 벌겋게 달아올랐다.', '주먹을 쥐는 법부터 다시 배웠다. 팔꿈치가 아니라 발에서 힘이 왔다.', '매트 위에서 구르고 일어났다. 숨이 차도 자세는 무너지지 않았다.'],
      grade: ['수비를 두 번 뚫렸다. 어깨가 저렸다.', '한 번의 스텝으로 상대의 중심을 무너뜨렸다.', '관장이 장갑을 내리고 고개를 끄덕였다. "이제 실전에 세워도 되겠다."'] },
    { id: 'commerce', n: '상업·경제', ico: '🪙', cost: 18, scene: 'scene_work', fx: { int: [5, 7], grace: [2, 4], sense: [1, 3], stress: [5, 7] },
      lines: ['장부의 숫자를 맞추다 보니 해가 졌다. 수입과 지출이 처음으로 맞아떨어졌다.', '시장의 값을 하루 종일 적어 다녔다. 같은 빵이 세 곳에서 세 값이었다.', '상단의 규칙을 배웠다. 신용이 가장 비싼 물건이라는 말을 들었다.'],
      grade: ['계산이 두 번 틀렸다. 장부에 먹칠이 번졌다.', '값이 오르는 규칙을 스스로 찾아냈다. 적어 둘 만했다.', '상단주가 장부를 덮으며 말했다. "이 아이는 남는 장사를 하겠군."'] }
  ];

  var JOBS = [
    { id: 'farm', n: '농장 일손', ico: '🌾', pay: [55, 80], scene: 'scene_work', fx: { str: [2, 4], hp: [1, 3], stress: [7, 9] }, req: {},
      lines: ['밀밭에서 허리를 펴는 일은 생각보다 무거웠다.', '건초 더미를 옮기고 나니 손이 얼얼했다.', '농부 아저씨가 웃으며 동전 몇 닢을 더 쥐여 주었다.'] },
    { id: 'inn', n: '여관 심부름', ico: '🍺', pay: [80, 110], scene: 'scene_work', fx: { charm: [1, 2], grace: [1, 2], stress: [8, 10] }, req: {},
      lines: ['쟁반을 들고 층계를 오르내렸다. 손님들이 웃어 주었다.', '여관 주인장이 접시 닦는 법을 가르쳐 주었다.', '늦은 손님의 방에 촛불을 갖다 드렸다.'] },
    { id: 'church', n: '성당 봉사', ico: '🕯️', pay: [45, 65], scene: 'scene_magic', fx: { faith: [2, 4], moral: [1, 3], stress: [5, 7] }, req: {},
      lines: ['마당을 쓸고 성상의 먼지를 닦았다. 마음이 조용해졌다.', '가난한 이들의 몫으로 빵을 나눠 드렸다.', '늙은 신부님이 오래된 이야기를 들려주었다.'] },
    { id: 'bookshop', n: '서점 점원', ico: '📖', pay: [70, 95], scene: 'scene_study', fx: { int: [2, 4], stress: [6, 8] }, req: {},
      lines: ['서가의 책을 손님 손끝에 맞춰 건넸다.', '먼지 쌓인 장부를 정리하며 오래된 책 제목을 외웠다.', '점장님이 손님 대하는 법을 일러 주었다.'] },
    { id: 'court', n: '궁정 시종', ico: '🏰', pay: [120, 165], scene: 'scene_court', fx: { grace: [3, 5], moral: [1, 2], stress: [9, 11] }, req: { grace: 120, age: 13 },
      lines: ['대리석 복도에서 하루 종일 걸었다. 등이 아팠다.', '귀족의 이름과 얼굴을 하나씩 익혔다.', '왕실의 작은 다과회를 준비하며 시선을 익혔다.'] },
    { id: 'tavern', n: '주점 접객', ico: '🍷', pay: [110, 155], scene: 'scene_work', fx: { charm: [3, 5], sense: [1, 2], stress: [9, 12] }, req: { age: 16 },
      lines: ['주점의 촛불 아래에서 노래가 오갔다. 사람들이 그녀를 불렀다.', '취객의 말을 받아 넘기며 웃는 법을 익혔다.', '늦은 밤까지 잔을 나르며 온갖 사연을 들었다.'] },
    { id: 'tailor', n: '양장점 조수', ico: '🧵', pay: [85, 120], scene: 'scene_work', fx: { charm: [2, 4], art: [2, 4], grace: [1, 2], stress: [6, 9] }, req: {},
      lines: ['옷본을 잡고 실밥을 뜯었다. 천이 손끝에서 천천히 모양을 갖췄다.', '손님의 어깨를 재며 "이쪽이 조금 더 흘러야 예쁘다"는 말을 들었다.', '단추를 백 개 꿰맸다. 손가락에 곰보가 났다.'] },
    { id: 'smith', n: '대장간 보조', ico: '🔨', pay: [115, 155], scene: 'scene_work', fx: { str: [3, 5], hp: [2, 4], stress: [9, 12] }, req: {},
      lines: ['풀무를 밟아 불을 살렸다. 숨을 쉴 때마다 쇠가 달아올랐다.', '모루 위에서 망치를 내리쳤다. 팔이 울리는 감각이 남았다.', '식은 칼날을 숫돌에 갈았다. 대장장이가 날을 손으로 훑어 보았다.'] },
    { id: 'nursery', n: '보육원 봉사', ico: '🧸', pay: [50, 75], scene: 'scene_rest', fx: { moral: [3, 5], sense: [2, 4], faith: [1, 2], stress: [5, 7] }, req: {},
      lines: ['아이들의 손을 씻기고 밥을 먹였다. 하루가 금방 갔다.', '울던 아이를 무릎에 앉혀 이름을 불러 주었다. 울음이 뚝 그쳤다.', '낡은 동화책을 읽어 주었다. 아이들이 같은 대목에서 웃었다.'] },
    { id: 'tutor', n: '가정교사', ico: '📐', pay: [130, 175], scene: 'scene_study', fx: { int: [3, 5], grace: [2, 3], stress: [7, 9] }, req: { age: 13, int: 70 },
      lines: ['상단 집 아이에게 셈을 가르쳤다. 설명하다 보니 내가 더 또렷해졌다.', '글씨를 바로잡아 주었다. 어머니가 차 값을 내왔다.', '아이가 처음으로 문제를 스스로 풀었다. 그 얼굴을 오래 봤다.'] }
  ];

  /* ================= 2차 확장: 나이에 따라 열리는 고급 교육 ================= */
  [
    { id: 'strategy', n: '전략전술', ico: '🗺️', cost: 30, scene: 'scene_study', req: { age: 15, int: 120 },
      fx: { int: [8, 11], sense: [3, 5], stress: [7, 9] },
      lines: ['모래 위에 지형을 그리고 군을 세웠다. 한 칸 옮길 때마다 병이 하나씩 죽고 살았다.', '낡은 전투 기록을 읽으며 “여기서 왜 물러섰을까”를 하루 종일 따졌다.', '스승이 지도 한 장을 덮으며 물었다. “이긴 쪽이 아니라, 살린 쪽을 보십시오.”'],
      grade: ['지형을 두 번 잘못 읽었다. 말이 아니라 병이 죽었다고 상상하니 손이 떨렸다.', '포위망을 스스로 찾아냈다. 스승이 지도를 돌려 놓고 한참 보았다.', '스승이 자기 지팡이를 그녀 앞에 세워 두었다. “오늘부터는 제가 묻겠습니다.”'] },
    { id: 'kingship', n: '제왕학', ico: '👑', cost: 40, scene: 'scene_court', req: { age: 17, grace: 150 },
      fx: { grace: [8, 11], int: [4, 6], moral: [2, 4], stress: [7, 9] },
      lines: ['재상이 왕국의 세입 장부를 펼쳤다. 숫자 뒤에 사람이 있다는 말을 처음으로 알았다.', '법 조문을 한 줄씩 읽으며, 그 법이 누구를 구하고 누구를 벌하는지 적어 내려갔다.', '옥좌가 아니라 회의실에 앉아, 반대하는 신하의 말을 끝까지 들었다.'],
      grade: ['말을 너무 빨리 했다. 재상이 고개만 저었다.', '자기 판단과 반대 의견을 함께 적었다. 그것이 통과됐다.', '늙은 재상이 말했다. “오늘 답변은 제가 배우겠습니다.”'] },
    { id: 'alchemy', n: '고위 연금술', ico: '⚗️', cost: 38, scene: 'scene_magic', req: { age: 17, int: 180 },
      fx: { int: [9, 12], art: [3, 5], sense: [2, 4], stress: [8, 10] },
      lines: ['금과 은의 무게를 천 번 달아 같은 값을 찾았다. 마지막에 남은 건 비커의 물때였다.', '증류기에 푸른 불꽃이 올랐다. 실패한 세 번째 시도에서야 냄새가 달라졌다.', '변환진의 글자를 다시 그렸다. 손끝이 저리고 등줄기가 서늘했다.'],
      grade: ['폭발이 있었다. 눈썹 절반이 타고, 다음 주문은 더 조심스러웠다.', '변환진이 두 바퀴 돌았다. 액체 색이 예상과 달라 조금 더 보았다.', '늙은 연금술사가 처음으로 자신의 노트를 넘겨주었다. “여기서부터는 당신 몫.”'] },
    { id: 'courtier', n: '궁정 사교술', ico: '🎭', cost: 32, scene: 'scene_court', req: { age: 17, charm: 160 },
      fx: { charm: [8, 11], grace: [4, 6], sense: [2, 4], stress: [5, 7] },
      lines: ['어떤 말을 하지 않고 넘기는 것이 예법인지 배웠다. 침묵이 대답이 되는 밤이 있었다.', '대화의 빈틈을 찾아 한마디를 얹었다. 테이블의 시선이 그쪽으로 모였다.', '웃는 얼굴로 거절하는 법을 연습했다. 손님은 웃으면서도 물러섰다.'],
      grade: ['말이 미끄러졌다. 누가 웃자 방이 조용해졌다.', '두 사람 사이에 놓인 긴장을 문장 하나로 풀었다.', '사교의 교사가 부채를 접으며 말했다. “이제 제가 배울 차례군요.”'] }
  ].forEach(function (c) { CLASSES.push(c); });

  /* ================= 2차 확장: 나이별 해금 고급·밤 아르바이트 ================= */
  [
    { id: 'guard', n: '왕국 경비대', ico: '🛡️', pay: [190, 260], scene: 'scene_work', req: { age: 15, str: 120 },
      fx: { str: [3, 5], hp: [2, 4], moral: [1, 2], stress: [10, 13] },
      lines: ['성벽 위를 네 번 순찰했다. 새벽 바람이 창끝에 달라붙었다.', '늙은 경비병이 횃불을 들고 앞장섰다. “이 길은 발소리부터 다릅니다.”', '문을 두드리는 사람을 세워 두고 신분을 확인했다. 다친 아이였다.'],
      grade: ['졸음이 왔다. 순찰은 무사했지만 혼났다.', '수상한 짐수레를 세워 살폈다. 밀반입 물품이 나왔다.', '대장이 어깨를 두드렸다. “오늘 밤 성문은 안심입니다.”'] },
    { id: 'banquet', n: '궁정 연회장 보조', ico: '🕯️', pay: [210, 290], scene: 'scene_court', req: { age: 15, grace: 140 },
      fx: { grace: [3, 5], charm: [2, 4], sense: [1, 2], stress: [9, 12] },
      lines: ['촛대 백 개를 세우고 자리를 나눴다. 귀빈의 이름과 좌석을 다 외웠다.', '잔이 비는 순간을 읽고 미리 채웠다. 아무도 그 손길을 눈치채지 못했다.', '연회가 끝난 빈 홀에서 구두를 벗고 잠깐 앉아 있었다.'],
      grade: ['잔을 하나 쓸었다. 조용히 치웠다.', '좌석 배치를 바꿔 원한 귀족 두 명을 떼어놓았다. 사교실이 조용해졌다.', '연회장 주관이 말했다. “다음 연회도 같은 손이었으면 좋겠군.”'] },
    { id: 'librarian', n: '왕립 도서관 사서', ico: '📚', pay: [230, 300], scene: 'scene_study', req: { age: 17, int: 200 },
      fx: { int: [4, 6], sense: [1, 3], grace: [1, 2], stress: [7, 9] },
      lines: ['서가의 먼지를 털고 분류 번호를 다시 붙였다. 도서관이 하루 종일 조용했다.', '어느 학자가 찾는 책을 반나절 만에 찾아냈다. 그는 세 번 고개를 숙였다.', '금서 보관실의 열쇠를 받았다. 무게가 생각보다 무거웠다.'],
      grade: ['번호를 하나 잘못 붙였다. 하루가 걸려 찾았다.', '오래된 필사본의 낙장을 찾아냈다. 사서장이 기록에 이름을 넣었다.', '사서장이 열쇠를 맡기며 말했다. “이 방은 기억하는 사람만 지킬 수 있습니다.”'] },
    { id: 'bartender', n: '야간 바텐더', ico: '🍸', pay: [320, 430], night: true, scene: 'bg_night', req: { age: 17, charm: 160 },
      fx: { charm: [4, 7], sense: [2, 4], int: [1, 3], moral: [-4, -2], grace: [-3, -1], stress: [12, 16] },
      lines: ['자정이 지나자 손님들의 말이 길어졌다. 잔을 닦으며 대부분을 흘려 들었다.', '이름을 묻지 않기로 한 규칙을 지켰다. 그래서 모두가 이곳에 왔다.', '취한 사내가 값을 두 배로 내밀었지만, 잔은 한 잔만 채웠다.'],
      grade: ['잔을 깨뜨렸다. 값은 급여에서 빠지고 기품도 조금 상했다.', '손님의 사연을 받아 넘기며 웃었다. 팁이 두둑했다.', '주인이 말했다. “이 아이는 값이 아니라 때를 아는군.”'] },
    { id: 'dealer', n: '비밀 카드장 딜러', ico: '🃏', pay: [390, 520], night: true, scene: 'bg_night', req: { age: 17, int: 180, charm: 150 },
      fx: { int: [3, 6], sense: [3, 5], charm: [3, 5], moral: [-5, -3], grace: [-4, -2], stress: [13, 17] },
      lines: ['초록 테이블 위에 카드가 펼쳐졌다. 손님들의 얼굴보다 손을 보았다.', '오늘은 누구에게도 지지 않는 판을 짰다. 웃는 얼굴로 세 판을 흘려보냈다.', '가면 쓴 손님이 이름을 물었지만, 카드를 한 장 더 돌려 대답을 대신했다.'],
      grade: ['카드가 미끄러졌다. 단속의 눈이 잠시 이쪽으로 왔다.', '판을 읽어 손님의 기분을 맞춰 주었다. 팁이 주머니를 무겁게 했다.', '주인장이 말했다. “이제 이 방의 계산은 이 아이에게 맡기지.”'] }
  ].forEach(function (j) { JOBS.push(j); });

  var VACATIONS = {
    spring: { n: '봄 꽃놀이', ico: '🌸', cost: 150, fx: { stress: [-58, -48], charm: [2, 4], sense: [3, 5] },
      lines: ['벚꽃이 흐드러진 언덕에서 종일 누워 있었다. 꽃잎이 이불처럼 덮여 왔다.', '꽃잎을 주워 책갈피에 끼웠다. 봄이 그대로 남았다.'] },
    summer: { n: '여름 바다', ico: '🏖️', cost: 170, fx: { stress: [-62, -52], hp: [2, 4], charm: [2, 3] },
      lines: ['바닷바람이 치맛자락을 밀어냈다. 물빛이 손끝에서 부서졌다.', '등대까지 걸어갔다. 파도 소리가 하루 종일 따라왔다.'] },
    autumn: { n: '가을 단풍', ico: '🍂', cost: 150, fx: { stress: [-56, -46], art: [3, 5], sense: [2, 4] },
      lines: ['단풍 든 길을 걸었다. 낙엽이 발목까지 쌓여 걸음마다 소리가 났다.', '스케치북에 산을 옮겨 담았다. 물감이 아까웠다.'] },
    winter: { n: '겨울 온천', ico: '❄', cost: 180, fx: { stress: [-64, -54], hp: [3, 5], grace: [1, 3] },
      lines: ['눈 내리는 온천 마을에 다녀왔다. 김이 자욱한 방에서 하루를 통째로 쉬었다.', '눈을 밟으며 시장에 들렀다. 손난로를 하나 샀다.'] }
  };

  /* ================= 난이도 · 아빠의 내력 ================= */
  var DIFFS = {
    easy: {
      id: 'easy', n: '하', tag: '여유',
      desc: '급여가 넉넉하고 피로가 천천히 쌓입니다. 레아와 몬스터도 한결 부드럽습니다.',
      pay: 1.25, cost: 0.8, stress: 0.72, ill: 0.45, rival: 0.9, contest: 0.86, foe: 0.86, start: 1.15
    },
    normal: {
      id: 'normal', n: '중', tag: '표준',
      desc: '휴식과 알바를 번갈아 짜야 하는 기본 난이도. 레아를 이기려면 집중 육성이 필요합니다.',
      pay: 1.0, cost: 1.0, stress: 1.0, ill: 1.0, rival: 1.0, contest: 1.0, foe: 1.0, start: 1.0
    },
    hard: {
      id: 'hard', n: '상', tag: '도전',
      desc: '수강료가 오르고 피로·질병이 사납습니다. 레아와 보스가 한 단계 강해집니다.',
      pay: 0.84, cost: 1.3, stress: 1.28, ill: 1.7, rival: 1.12, contest: 1.16, foe: 1.2, start: 0.85
    }
  };
  var ORIGINS = {
    noble: {
      id: 'noble', room: 'noble', n: '전성기 누린 명문 귀족', short: '명문 귀족', ico: '⚜️',
      gold: 900, fx: { grace: 8, moral: 4 },
      perk: '기품 +8 · 도덕성 +4 · 왕실 알현 호감', payMul: 1, eff: {}, royal: true, outfit: 'start_noble', outfitName: '금장식 벨벳 귀족 드레스', outfitDesc: '금자수·벨벳·레이스가 있는 화려한 중세 귀족 드레스',
      line: '한때 왕실의 초대를 받던 가문. 지금은 작은 저택이지만 이름은 아직 남아 있다.'
    },
    knight: {
      id: 'knight', room: 'knight', n: '전직 왕국 기사단장', short: '기사단장', ico: '⚔️',
      gold: 550, fx: { str: 8, hp: 6 },
      perk: '근력 +8 · 체력 +6 · 검술·격투 수업 효율 +20%', payMul: 1, eff: { sword: 1.2, martial: 1.2 }, outfit: 'start_knight', outfitName: '기사 가문의 갑주복', outfitDesc: '은빛 흉갑과 견갑이 있는 중세 기사복',
      line: '왕국의 성문을 지키던 검. 은퇴한 뒤에도 새벽마다 마당에서 검을 휘두른다.'
    },
    mage: {
      id: 'mage', room: 'mage', n: '은거한 대마법사', short: '대마법사', ico: '🔮',
      gold: 450, fx: { int: 8, sense: 4 },
      perk: '지력 +8 · 감수성 +4 · 마법 수업 효율 +20%', payMul: 1, eff: { magic: 1.2, theology: 1.15 }, outfit: 'start_mage', outfitName: '별자수 마법사 로브', outfitDesc: '금빛 별자수가 놓인 남보라색 마법사 로브',
      line: '탑에서 내려온 마법사. 벽에는 아직도 지워지지 않은 별자리 주문이 남아 있다.'
    },
    merchant: {
      id: 'merchant', room: 'merchant', n: '대륙의 대상인', short: '대상인', ico: '🪙',
      gold: 700, fx: { sense: 4, int: 3 },
      perk: '알바 급여 +18% · 상업 수업 효율 +15%', payMul: 1.18, eff: { commerce: 1.15 }, outfit: 'start_merchant', outfitName: '실용적인 상인 옷', outfitDesc: '가죽 조끼와 동전 주머니가 있는 실용적인 중세 상인 옷',
      line: '대륙을 여덟 번 건넌 상단의 주인. 지금은 창고에 옛 장부만 쌓여 있다.'
    },
    drifter: {
      id: 'drifter', room: 'mercenary', n: '가난한 떠돌이 용병', short: '떠돌이 용병', ico: '🪵',
      gold: 250, fx: { hp: 16, moral: 4 },
      perk: '체력 +16 · 도덕성 +4 · 휴대용 텐트 1개 지급 · 초반부터 알바와 피로 관리가 필수', payMul: 0.95, eff: {}, outfit: 'start_drifter', outfitName: '헝겊 패치와 가죽 갑옷', outfitDesc: '헝겊 패치·소박한 앞치마에 낡은 가죽 갑옷 조끼와 보호대를 더한 가난한 용병 자녀의 옷',
      line: '전장을 떠돌던 용병. 남은 것은 낡은 외투와, 끝까지 지킨 몇 개의 약속뿐이다.'
    }
  };
  var DIFF_ORDER = ['easy', 'normal', 'hard'];
  var ORIGIN_ORDER = ['noble', 'knight', 'mage', 'merchant', 'drifter'];
  /* 4단계 — 아빠 5직업 16비트 캐릭터(1단계 제작 rv_spr_father_*.webp) */
  var ORIGIN_DAD_SPR = { noble: 'byeolbit', knight: 'knight', mage: 'mage', merchant: 'merchant', drifter: 'drifter' };
  var pickedDiff = 'normal', pickedOrigin = 'noble';

  function diffDef() { return DIFFS[(S && S.diff) || pickedDiff] || DIFFS.normal; }
  function originDef() { return ORIGINS[(S && S.origin) || pickedOrigin] || ORIGINS.noble; }
  function dnum(k) { var d = diffDef(); return typeof d[k] === 'number' ? d[k] : 1; }
  function originPay() { var o = originDef(); return o.payMul || 1; }
  function classEff(id) { var o = originDef(); return (o.eff && o.eff[id]) ? o.eff[id] : 1; }
  function roomBgOf(oid) {
    var o = ORIGINS[(S && S.origin) || oid || pickedOrigin] || ORIGINS.noble;
    return A('bg_room_' + (o.room || 'noble') + '.webp');
  }
  function startGoldOf(oid) {
    var o = ORIGINS[oid] || ORIGINS.noble;
    return Math.round(o.gold * dnum('start'));
  }

  var RESTS = [
    { id: 'rest', n: '자유 휴식', ico: '🌙', cost: 0, scene: 'scene_rest', fx: { stress: [-32, -26], hp: [3, 6] }, req: {},
      lines: ['이불 속에서 늦잠을 잤다. 세상이 잠시 멈춘 것 같았다.', '창가에 앉아 하루 종일 구름을 보았다.', '아무것도 하지 않는 하루도 필요하다.'] },
    { id: 'onsen', n: '따뜻한 유황 온천', ico: '♨️', cost: 160, scene: 'bg_trip_onsen', act: 'tripOnsen', track: 'onsen', trip: true,
      fx: { stress: [-56, -48], hp: [2, 4], moral: [1, 3] }, req: {},
      lines: ['유황 냄새가 흐릿한 탕에서 하루를 통째로 담갔다. 손끝까지 힘이 풀렸다.', '탕가에 앉아 부채를 부쳤다. 김이 얼굴을 쓸고 지나갔다.'] },
    { id: 'mountain', n: '푸른 숲 산장', ico: '🏔️', cost: 180, scene: 'bg_trip_mountain', act: 'tripMountain', track: 'mountain', trip: true,
      fx: { stress: [-50, -42], hp: [2, 3], sense: [3, 5] }, req: {},
      lines: ['산길을 반나절 올랐다. 숨은 찼지만 머릿속이 맑아졌다.', '산장 마당의 모닥불 앞에 앉았다. 불티가 별처럼 떠올랐다.'] },
    { id: 'ski', n: '하얀 설산 스키장', ico: '⛷️', cost: 200, scene: 'bg_trip_ski', act: 'tripSki', track: 'ski', trip: true,
      fx: { stress: [-48, -40], hp: [3, 4], charm: [2, 3] }, req: {},
      lines: ['설원을 가르며 내려왔다. 눈보라가 웃음소리를 앞질렀다.', '스키 폴을 짚고 턴을 돌았다. 다리에 힘이 붙었다.'] },
    { id: 'beach', n: '푸른 파도 해변', ico: '🏖️', cost: 180, scene: 'bg_trip_beach', act: 'tripBeach', track: 'beach', trip: true,
      fx: { stress: [-52, -44], charm: [3, 4], sense: [3, 4] }, req: {},
      lines: ['모래사장을 맨발로 걸었다. 파도가 발목을 자꾸 붙잡았다.', '물가에서 공을 굴렸다. 파도가 반짝이며 밀려왔다.'] },
    { id: 'vacation', n: '계절 바캉스', ico: '🌴', cost: 160, scene: 'bg_trip_onsen', act: 'tripOnsen', track: 'onsen', trip: true,
      fx: { stress: [-56, -48], charm: [2, 4], sense: [2, 4] }, req: {},
      lines: ['낯선 길을 걷고 낯선 방에서 잤다. 마음의 짐이 가벼워졌다.'] }
  ];

  var TALKS = [
    { id: 'warm', n: '다정한 대화', ico: '💬', desc: '오늘 있었던 일을 물어본다. 피로도가 풀리고 마음이 가까워진다.', aff: [3, 5], fx: { stress: [-6, -3] },
      lines: ['"오늘은 어떤 하루였니?" 그녀는 잠시 웃다가 이야기를 시작했다.', '무릎을 마주하고 앉아 이야기를 나눴다. 목소리가 부드러워졌다.', '별 이야기, 책 이야기, 시시한 이야기. 그런 것으로 하루가 다 갔다.'] },
    { id: 'praise', n: '칭찬하기', ico: '🌟', desc: '정말 잘한 일을 짚어 준다. 자신감과 매력이 오른다.', aff: [4, 6], fx: { charm: [1, 2], stress: [-4, -2] },
      lines: ['"오늘 정말 멋졌다." 목덜미가 순간 붉어졌다.', '"네가 자랑스럽구나." 그녀는 고개를 끄덕이며 손을 꼭 쥐었다.', '칭찬은 정확해야 한다. 무엇이 좋았는지 하나하나 짚어 주었다.'] },
    { id: 'strict', n: '엄격한 훈육', ico: '📏', desc: '흐트러진 자세와 태도를 바로잡는다. 도덕성은 오르나 사이가 조금 멀어진다.', aff: [-3, -1], fx: { moral: [2, 4], stress: [3, 6] },
      lines: ['"한 번 더 그런 말을 하면 안 된다." 방이 조용해졌다.', '잘못을 짚어 주었다. 눈가가 붉어졌지만 고개는 끄덕였다.', '규율은 사랑의 다른 이름이다. 그날은 그렇게 말해 두었다.'] },
    { id: 'past', n: '가문 이야기', ico: '⚜️', desc: '몰락한 가문의 옛이야기를 들려준다. 자부심과 도덕성·기품이 오른다.', aff: [2, 4], fx: { moral: [1, 3], grace: [1, 2], stress: [-3, -1] },
      lines: ['\"우리 가문은 왕의 대관식에서 촛불을 들던 집안이란다.\" 딸은 처음 듣는 이름을 조용히 따라 불렀다.', '\"한때는 이 방에 초대받은 귀족들이 가득했지. 지금은 둘이지만 예법은 그대로 남아 있단다.\"', '낡은 문장이 새겨진 은식기를 꺼내 닦았다. 손때가 앉은 자리가 가문의 나이였다.'] },
    { id: 'pocket', n: '용돈 주기', ico: '🪙', desc: '30G를 쥐여 준다. 기분이 좋아지고 매력이 조금 오른다.', aff: [4, 7], gold: -30, fx: { charm: [1, 2], stress: [-3, -1] },
      lines: ['동전 주머니를 쥐여 주자 눈이 동그래졌다.', '"아껴 써야 해." 대답 대신 활짝 웃는 얼굴이 돌아왔다.', '작은 지갑을 사 주었다. 지갑 끈을 매만지는 손이 즐거워 보였다.'] }
  ];

  var AREAS = [
    { id: 'forest', n: '별빛 숲', ico: '🌲', lv: 1, minAge: 10, gold: [70, 140], stress: [8, 12], seed: 7301,
      desc: '저택 뒤편의 숲. 들짐승과 떠돌이 도적이 있지만 아이도 걸어 들어갈 수 있다. 진흙탕에서는 기력이 더 닳는다.' },
    { id: 'temple', n: '고대 신전', ico: '🏛️', lv: 2, minAge: 12, gold: [160, 280], stress: [11, 15], seed: 5147,
      desc: '이끼에 덮인 신전. 아직 숨 쉬는 석상과 봉인된 문, 바닥 함정이 남아 있다.' },
    { id: 'cave', n: '수정 동굴', ico: '💎', lv: 3, minAge: 13, gold: [230, 390], stress: [12, 17], seed: 3313,
      desc: '빛이 닿지 않는 수정 동굴. 시야가 좁고 바닥 함정이 숨어 있지만, 수정 궤짝의 보상이 크다. 지형 효과: 시야 제한 · 함정.' },
    { id: 'desert', n: '사막 유적', ico: '🏜️', lv: 4, minAge: 14, gold: [280, 470], stress: [13, 18], seed: 7717,
      desc: '모래에 반쯤 묻힌 옛 왕국의 유적. 모래밭에서는 발이 빠지고, 석상 사이에는 함정이 있다. 지형 효과: 모래밭(기력 추가 소모) · 함정.' },
    { id: 'dark', n: '마왕령', ico: '🌑', lv: 5, minAge: 15, gold: [320, 560], stress: [14, 19], seed: 9901,
      desc: '국경 너머 검은 땅. 겁이 많은 사람은 돌아오지 못한다.' },
    /* --- 2차 확장: 세 곳의 새 지역 --- */
    { id: 'snow', n: '얼음 설산 동굴', ico: '❄️', lv: 6, minAge: 16, gold: [340, 560], stress: [15, 20], seed: 4471,
      desc: '해마다 눈이 더 깊어지는 산. 얼음판에서는 미끄러져 한 칸 더 나아간다. 지형 효과: 미끄러짐.' },
    { id: 'volcano', n: '화산 용암 유적', ico: '🌋', lv: 7, minAge: 17, gold: [420, 700], stress: [17, 23], seed: 6121,
      desc: '용암이 흐르는 옛 신전의 터. 뜨거운 바닥에서는 기력이 더 닳는다. 지형 효과: 열기.' },
    { id: 'sky', n: '하늘 부유 성채', ico: '☁️', lv: 8, minAge: 18, gold: [520, 860], stress: [19, 26], seed: 8837,
      desc: '구름 위에 떠 있는 백색 성채. 강한 바람이 걸음을 흔든다. 지형 효과: 바람.' }
  ];

  var AREA_SKILL = { forest: 'poison', temple: 'curse', cave: 'curse', desert: 'burn', dark: 'drain', snow: 'freeze', volcano: 'burn', sky: 'shield' };
  var FOES = {
    forest: [
      { n: '이끼 늑대', hp: 30, atk: 5, ico: '🐺', img: 'foe_moss_wolf.webp', sk: 'poison' },
      { n: '숲의 떠돌이 도적', hp: 34, atk: 6, ico: '🗡️', img: 'foe_forest_bandit.webp', sk: 'double' },
      { n: '덩굴 골렘', hp: 44, atk: 5, ico: '🌿', img: 'foe_vine_golem.webp', sk: 'shield' }
    ],
    temple: [
      { n: '석상 수호자', hp: 52, atk: 9, ico: '🗿', img: 'foe_statue_guardian.webp', sk: 'shield' },
      { n: '망령 기사', hp: 58, atk: 10, ico: '👻', img: 'foe_wraith_knight.webp', sk: 'curse' },
      { n: '봉인된 골렘', hp: 70, atk: 9, ico: '🪨', img: 'foe_sealed_golem.webp', sk: 'shield' }
    ],
    cave: [
      { n: '수정 박쥐 떼', hp: 58, atk: 10, ico: '🦇', img: 'foe_shadow_hunter.webp', sk: 'double' },
      { n: '망령 광부', hp: 68, atk: 11, ico: '⛏️', img: 'foe_wraith_knight.webp', sk: 'curse' },
      { n: '수정 골렘', hp: 82, atk: 11, ico: '💎', img: 'foe_sealed_golem.webp', sk: 'shield' }
    ],
    desert: [
      { n: '모래 도적', hp: 70, atk: 12, ico: '🏜️', img: 'foe_forest_bandit.webp', sk: 'double' },
      { n: '태양 주술사', hp: 80, atk: 14, ico: '☀️', img: 'foe_lava_shaman.webp', sk: 'burn' },
      { n: '석상 파수꾼', hp: 96, atk: 13, ico: '🗿', img: 'foe_statue_guardian.webp', sk: 'shield' }
    ],
    dark: [
      { n: '그림자 사냥꾼', hp: 78, atk: 14, ico: '🌑', img: 'foe_shadow_hunter.webp', sk: 'double' },
      { n: '타락한 성기사', hp: 90, atk: 15, ico: '⚔️', img: 'foe_fallen_paladin.webp', sk: 'drain' },
      { n: '흑염의 마수', hp: 105, atk: 16, ico: '🔥', img: 'foe_black_flame.webp', sk: 'burn' }
    ],
    snow: [
      { n: '서리 늑대', hp: 96, atk: 16, ico: '🐺', img: 'foe_ice_wolf.webp', sk: 'freeze' },
      { n: '얼어붙은 망령', hp: 112, atk: 18, ico: '🧊', img: 'foe_frost_revenant.webp', sk: 'freeze' },
      { n: '서릿발 골렘', hp: 128, atk: 17, ico: '🪨', img: 'foe_sealed_golem.webp' }
    ],
    volcano: [
      { n: '용암 사냥개', hp: 118, atk: 20, ico: '🐕', img: 'foe_magma_hound.webp', sk: 'burn' },
      { n: '불탄 주술사', hp: 132, atk: 22, ico: '🔮', img: 'foe_lava_shaman.webp', sk: 'curse' },
      { n: '재의 성기사', hp: 148, atk: 21, ico: '⚔️', img: 'foe_fallen_paladin.webp' }
    ],
    sky: [
      { n: '하늘의 하피', hp: 140, atk: 23, ico: '🕊️', img: 'foe_sky_harpy.webp', sk: 'double' },
      { n: '구름 수호병', hp: 158, atk: 24, ico: '☁️', img: 'foe_cloud_sentinel.webp', sk: 'shield' },
      { n: '천공의 기사', hp: 172, atk: 26, ico: '🛡️', img: 'foe_wraith_knight.webp' }
    ]
  };
  var BOSSES = {
    forest: { n: '고대 수호수 엘더트', hp: 66, atk: 7, ico: '🌳', img: 'forest_treant.webp', gold: [140, 200] },
    temple: { n: '신전 대수호상 아우레우스', hp: 118, atk: 12, ico: '🗿', img: 'temple_colossus.webp', gold: [260, 360] },
    cave: { n: '수정 여왕 크리스탈리아', hp: 155, atk: 15, ico: '💎', img: 'cave_queen.webp', gold: [380, 540] },
    desert: { n: '황금 스핑크스', hp: 185, atk: 17, ico: '🦁', img: 'desert_sphinx.webp', gold: [470, 650] },
    dark: { n: '마왕군 총사령관 베리알', hp: 190, atk: 18, ico: '👹', img: 'dark_commander.webp', gold: [520, 720] },
    snow: { n: '설산의 서릿룡', hp: 260, atk: 22, ico: '🐲', img: 'boss_frost_wyrm.webp', gold: [700, 960] },
    volcano: { n: '마그마 군주 이그니스', hp: 340, atk: 26, ico: '🌋', img: 'volcano_lord.webp', gold: [900, 1240] },
    sky: { n: '천공 심판자 세라핌', hp: 430, atk: 30, ico: '👼', img: 'sky_valkyrie.webp', gold: [1200, 1650] }
  };

  /* 여름·겨울의 어느 달에도 열리지 않는 두 번의 큰 축제 — 4월 봄 축전 / 10월 수확제 */
  var FEST_SEASON = {
    4: { key: 'spring', n: '봄 왕국 축전', ico: '🌸', bg: 'event_spring',
      note: '봄의 별빛 왕국, <b>봄 왕국 축전</b>이 열렸습니다. 무도회와 백일장, 친선 검술제가 한자리에 모였습니다.' },
    10: { key: 'autumn', n: '왕국 수확제', ico: '🍂', bg: 'event_festival',
      note: '가을의 별빛 왕국, <b>왕국 수확제</b>가 열렸습니다. 한 해의 끝을 장식하는 무대입니다.' }
  };
  var FEST = {
    /* 4월 · 봄 왕국 축전 */
    ball: { m: 4, n: '왕실 무도회', ico: '💃', act: 'festBall', bg: 'event_spring',
      s: function (s) { return s.grace * 1.1 + s.charm * 0.85 + s.art * 0.2; },
      desc: '기품과 매력으로 겨루는 봄밤의 왈츠. 예법과 눈빛이 곧 점수다.' },
    poem: { m: 4, n: '봄날 백일장', ico: '✒️', act: 'festPoem', bg: 'event_spring',
      s: function (s) { return s.int * 1.0 + s.art * 0.75 + s.sense * 0.5; },
      desc: '꽃잎이 흩날리는 마당에서 겨루는 글과 그림. 지력과 감수성이 무기다.' },
    duel: { m: 4, n: '친선 검술제', ico: '🤺', act: 'festDuel', bg: 'event_spring',
      s: function (s) { return s.str * 1.0 + s.hp * 0.6 + s.fame * 10; },
      desc: '봄 햇살 아래 나무 검으로 겨루는 친선 시합. 근력과 체력이 말한다.' },
    /* 10월 · 가을 수확제 */
    fight: { m: 10, n: '무투 대회', ico: '🗡️', act: 'festDuel', bg: 'event_festival',
      s: function (s) { return s.str * 1.0 + s.hp * 0.55 + s.fame * 12; },
      desc: '근력과 체력으로 겨루는 왕국 최고의 결투.' },
    art: { m: 10, n: '예술 경연', ico: '🎻', act: 'festArt', bg: 'event_festival',
      s: function (s) { return s.art * 1.0 + s.sense * 0.6 + s.grace * 0.25; },
      desc: '노래와 그림으로 이름을 남기는 무대.' },
    beauty: { m: 10, n: '왕국 미인 대회', ico: '👑', act: 'festBeauty', bg: 'event_festival',
      s: function (s) { return s.charm * 1.0 + s.grace * 0.7 + s.art * 0.15; },
      desc: '기품과 매력이 별빛처럼 빛나는 자리.' }
  };

  var EVENTS = [
    { t: '길에서 은화 몇 닢이 든 낡은 지갑을 주웠다.', fx: { gold: [20, 55] } },
    { t: '광장의 떠돌이 악단 연주를 한참 들었다.', fx: { sense: [1, 3], stress: [-3, -1] } },
    { t: '이웃집 아주머니가 갓 구운 과자를 건넸다.', fx: { hp: [1, 3], stress: [-4, -2] } },
    { t: '밤새 뒤척이며 잠을 설쳤다.', fx: { stress: [4, 7] } },
    { t: '창가에 앉은 새끼 고양이와 한참을 마주 보았다.', fx: { sense: [1, 2], stress: [-5, -2] } },
    { t: '책방 주인이 오래된 시집을 빌려 주었다.', fx: { int: [1, 2], art: [1, 2] } },
    { t: '성당의 종소리가 유난히 길게 울렸다.', fx: { faith: [1, 3] } },
    { t: '급한 비를 맞고 뛰어오다 발목을 접질렸다.', fx: { hp: [-2, -1], stress: [3, 6] } }
  ];

  var AUDIENCE = [
    { lv: 1, id: 'guard', n: '수문장 알현', ico: '🛡️', req: { grace: 55 }, desc: '성문을 지키는 수문장과 인사를 나눈다. 궁정의 소문을 조금 듣는다.',
      fx: { fame: 1, grace: [3, 5], moral: [1, 2] }, aff: 2,
      lines: ['수문장은 그녀의 인사를 받고 잠깐 눈을 크게 떴다. "예법을 아는 아이군요."', '성문 옆 초소에서 차 한 잔을 얻어 마셨다. 성 안의 소문이 오갔다.'] },
    { lv: 2, id: 'noble', n: '신하 알현', ico: '📜', req: { grace: 130, fame: 1 }, desc: '재상과 신하들의 앞에서 인사를 올린다. 기품이 이름을 얻는다.',
      fx: { fame: 2, grace: [5, 8], charm: [2, 4] }, aff: 4,
      lines: ['기다란 탁자 끝에서 재상이 서류를 내려놓았다. "이름이 알려져 있더군요."', '신하들이 그녀의 걸음걸이를 눈으로 따라갔다. 아무도 웃지 않았고, 그것이 칭찬이었다.'] },
    { lv: 3, id: 'royal', n: '왕족 알현', ico: '👑', req: { grace: 210, fame: 3, etiquette: 2 }, desc: '왕과 왕족 앞에서 정식으로 인사를 올린다. 왕국의 문이 열린다.',
      fx: { fame: 4, grace: [8, 12], charm: [3, 5] }, aff: 7,
      lines: ['홀의 문이 열리고, 백 개의 촛불이 한꺼번에 흔들렸다. 왕이 손을 들었다.', '왕좌 아래에서 그녀는 완전히 멈추지 않고 한 걸음 더 나아가 인사했다. 그 한 걸음을 아무도 나무라지 않았다.'] }
  ];

  var ENDINGS = [
    { id: 'queen', title: '별빛의 여왕', rank: 'SSS', gate: function (s) { return s.grace >= 650 && s.charm >= 550 && s.int >= 450 && s.fame >= 3 && s.audienceLv >= 3; },
      text: '왕좌는 생각만큼 차갑지 않았다. 그녀가 앉은 자리에서 왕국은 처음으로 계절을 제대로 맞이했다. 백성들은 은발의 여왕을 두고 "별이 내려와 다스린다"고 말했고, 그 말은 오래 남았다.' },
    { id: 'general', title: '철벽의 대장군', rank: 'SS', gate: function (s) { return s.str >= 750 && s.hp >= 550 && s.fame >= 2; },
      text: '성을 지킨 것은 마법도 성벽도 아니었다. 성문 앞에서 마지막까지 물러서지 않은 한 사람이었다. 기사단은 그녀의 이름을 첫 번째 깃발에 새겼고, 신병들은 그 깃발을 보며 검을 들었다.' },
    { id: 'archmage', title: '별을 읽는 대마법사', rank: 'SS', gate: function (s) { return s.int >= 750 && s.sense >= 350; },
      text: '탑 꼭대기에서 그녀는 별의 궤도를 손끝으로 다시 그렸다. 스승들이 평생 풀지 못한 주문이 열여덟 살이 되기 전에 그녀의 이름을 얻었다. 밤하늘에는 그녀가 붙인 이름의 별이 몇 개 더 늘었다.' },
    { id: 'saint', title: '빛을 잇는 대성녀', rank: 'SS', gate: function (s) { return s.faith >= 750 && s.moral >= 550; },
      text: '병든 자들의 손을 잡고, 굶주린 이들의 집을 찾아다녔다. 사람들은 그녀의 그림자만 봐도 마음이 놓인다고 했다. 성당의 가장 오래된 벽에 그녀의 이름이 새겨졌다.' },
    { id: 'painter', title: '궁정의 화가', rank: 'S', gate: function (s) { return s.art >= 700 && s.sense >= 450; },
      text: '그녀가 그린 왕국의 봄은 사람들을 울렸다. 궁정의 긴 복도 끝, 가장 밝은 벽에 그 그림이 걸렸다. 아이들은 그 그림 앞에서 자기 마을을 찾는다.' },
    { id: 'musician', title: '궁정의 악사', rank: 'S', gate: function (s) { return s.art >= 520 && s.charm >= 380; },
      text: '연회가 끝난 뒤에도 사람들은 그녀의 연주를 기다렸다. 낮은 음이 홀을 채우면, 그날의 소란은 조용히 잦아들었다. 왕은 그녀에게 계절마다 새 곡을 청했다.' },
    { id: 'royal', title: '왕성의 후원자', rank: 'S', gate: function (s) { return s.audienceLv >= 2 && s.grace >= 450 && s.fame >= 4; },
      text: '궁정의 이름난 인사들이 그녀의 이름을 먼저 불렀다. 무도회의 초대장은 계절마다 책상 위에 쌓였고, 그녀는 그중 몇 장만 골라 갔다. 한 번의 알현이 만든 인연이 왕국의 결정을 몇 번이나 바꾸었다.' },
    { id: 'steward', title: '왕실의 집사', rank: 'A', gate: function (s) { return s.grace >= 600 && s.moral >= 480; },
      text: '왕실의 크고 작은 일이 그녀의 손을 거쳐 흘러갔다. 아무도 그녀를 눈여겨보지 않았지만, 그녀가 쉬는 날이면 궁정은 하루 만에 흐트러졌다. 신뢰란 그런 것이다.' },
    { id: 'merchant', title: '은발의 대상인', rank: 'S', gate: function (s) { return s.gold >= 6000; },
      text: '작은 지갑 하나로 시작한 장부가 창고 서른 개를 세웠다. 그녀는 값을 깎지 않고도 물건을 팔았고, 약속은 문서로 남겼다. 상단의 배는 그녀의 이름을 달고 먼 바다까지 갔다.' },
    { id: 'adventurer', title: '지도에 없는 모험가', rank: 'A', gate: function (s) { return s.str >= 450 && s.sense >= 380 && s.fame >= 1; },
      text: '지도 끝에는 늘 빈 공간이 있었다. 그녀는 그 빈 곳을 채우러 떠났다. 돌아올 때마다 이야기가 하나씩 늘었고, 여관의 아이들은 그 이야기를 외워서 되풀이했다.' },
    { id: 'wanderer', title: '떠도는 검객', rank: 'B', gate: function (s) { return s.str >= 520 && s.hp >= 300; },
      text: '정착하지 않기로 했다. 검 한 자루와 낡은 망토, 그게 전부였다. 어디서든 하룻밤을 지내고 다시 길을 나섰다. 자유는 외롭고, 그 외로움은 그녀가 고른 것이었다.' },
    { id: 'teacher', title: '마을의 선생님', rank: 'A', gate: function (s) { return s.int >= 400 && s.moral >= 300; },
      text: '작은 마을의 학교에는 아이가 열둘뿐이었다. 그녀는 그 열둘의 이름을 모두 외웠다. 몇 년 뒤 그중 하나가 왕성의 시험에 붙어 돌아왔을 때, 그녀는 조용히 웃기만 했다.' },
    { id: 'knight', title: '성문의 검사', rank: 'A', gate: function (s) { return s.str >= 400 && s.hp >= 350; },
      text: '성을 지키는 일은 매일 같은 자리에서 매일 같은 자세로 서는 일이었다. 사람들은 그녀를 모르지만, 그녀가 선 자리에서 성문은 한 번도 열리지 않았다. 그것으로 충분했다.' },
    { id: 'scribe', title: '왕성의 서기관', rank: 'B', gate: function (s) { return s.int >= 420; },
      text: '문서고의 등잔은 늘 그녀의 자리에서 가장 오래 켜져 있었다. 왕국의 모든 계약과 약속이 그녀의 손을 거쳐 남았다. 이름은 남지 않아도 기록은 남는 법이다.' },
    { id: 'bride', title: '봄의 신부', rank: 'B', gate: function (s) { return s.charm >= 380 && s.grace >= 300; },
      text: '화려한 소문 없이, 조용한 예식이 있었다. 꽃이 가장 좋은 계절이었고, 초대받은 사람은 스물 남짓이었다. 그날 그녀는 아무 말 없이 오래 웃었다.' },
    { id: 'invalid', title: '긴 병상', rank: 'C', gate: function (s) { return s.stress >= 80 || s.hp <= 45 || (s.ill || 0) > 0 || !!s.sickFinal; },
      text: '몸이 먼저 지쳤다. 창밖의 계절은 그대로 흘러갔지만 방 안의 시간은 멈춰 있었다. 그녀는 이불 위에 손을 얹고, 아직 읽지 못한 책 목록을 천천히 적어 내려갔다.' },
    { id: 'plain', title: '이름 없는 나날', rank: 'C', gate: function () { return true; },
      text: '왕국은 그녀의 이름을 기억하지 못한다. 하지만 저택의 창문은 매일 같은 시각에 불이 켜졌고, 밥상은 매일 따뜻했다. 어떤 삶은 기록되지 않아도 충분히 충실하다.' }
  ];

  /* ================= 2차 확장: 여섯 개의 새 결말 ================= */
  var NEW_ENDINGS = [
    { id: 'dark', title: '검은 왕관의 그림자', rank: 'X', hidden: true,
      gate: function (s) { return s.moral <= 30 && s.night >= 8 && s.charm >= 420 && (s.rumor || 0) >= 3; },
      text: '밤에만 열리는 문이 있었고, 그녀는 그 문의 열쇠를 오래 가지고 있었다. 왕국은 마지막까지 그녀의 이름을 밝히지 않았다. 다만 어떤 밤에는 아무도 모르는 손이 사람들의 빚을 대신 갚았고, 그 손의 값은 훗날 조용히 청구되었다. 그녀는 그 값을 다 갚을 생각이 없었다.' },
    { id: 'chancellor', title: '왕국 재상', rank: 'SSS',
      gate: function (s) { return s.int >= 700 && s.grace >= 520 && s.audienceLv >= 3 && s.fame >= 5 && classLvOf('kingship') >= 2; },
      text: '국경을 다시 긋는 회의에서 가장 오래 말한 사람은 왕이 아니었다. 그녀가 지도를 밀어 놓자 신하들이 조용히 목을 끄덕였다. 그녀는 이름을 외워 두었고, 세금을 낮추고 다리를 놓았다. 백성들은 왕을 보지 못했지만 길이 좋아졌다고 말했다.' },
    { id: 'consort', title: '왕자의 반려', rank: 'SS',
      gate: function (s) { return (s.prince || 0) >= 70 && s.grace >= 480 && s.charm >= 520; },
      text: '편지가 마흔 통쯤 쌓인 뒤에야 답이 왔다. 결혼식은 왕관이 아니라 달빛 아래에서 조용히 열렸다. 그녀는 왕실의 문턱을 넘으면서도 자기 발로 걸었다. 그것이 둘이 지킨 유일한 약속이었다.' },
    { id: 'alchemist', title: '대연금술사', rank: 'SS',
      gate: function (s) { return s.int >= 720 && classCntOf('alchemy') >= 6 && s.sense >= 300; },
      text: '탈은 것을 돌려놓는 배합을 찾아낸 밤, 그녀는 아무에게도 말하지 않았다. 다음 달에 탑의 동료들이 모두 사라졌고, 그녀는 혼자 남아 기록을 마쳤다. 지금도 그 배합은 세상에 세 벌뿐 존재하며, 그중 하나가 이 노트에 가려 남아 있다.' },
    { id: 'legend', title: '전설의 모험가', rank: 'SS',
      gate: function (s) { return s.clears >= 4 && s.str >= 560 && s.sense >= 420; },
      text: '설산의 용, 화산의 거인, 하늘의 수호자. 여러 곳을 돌아온 자에게는 이름 대신 노래가 붙었다. 지도의 빈 곳을 채운다는 것은 결국, 누군가 다시 돌아올 자리를 남기는 일이었다. 그녀는 그 자리를 모두 남기고 돌아왔다.' },
    { id: 'nightowner', title: '밤의 사교계 오너', rank: 'S',
      gate: function (s) { return s.night >= 7 && s.charm >= 460 && s.grace >= 340 && s.gold >= 3500; },
      text: '샹들리에 밑에서 누가 무슨 말을 하는지, 그녀는 잔을 놓는 순서로 알아냈다. 사람들은 그녀의 살롱을 “별이 쉬는 방”이라 불렀다. 그 방의 문을 열고 닫는 이는 하나뿐이었고, 그녀는 그를 두 번 다시 잊지 않았다.' },
    /* ================= 유료 수준 확장: 아홉 개의 새 결말 (도박장·라이벌·숨겨진 결말) ================= */
    { id: 'denlegend', title: '전설의 승부사', rank: 'X', hidden: true, img: 'end_denlegend.webp',
      gate: function (s) { return s.denRep >= 110 && s.denHands >= 30 && s.denNet > 0; },
      text: '지하 도박장의 검은 장갑 딜러가 처음으로 자리에서 일어났다. "오늘 밤의 테이블은 아가씨의 것입니다." 그날 이후 그 방에서는 그녀의 이름 대신 별명만 오갔다. 이긴 돈보다 무서운 것은, 질 줄 모르는 손이 아니라 멈출 줄 아는 손이었다. 그녀는 마지막 판에서 칩을 거두고 조용히 일어났다. 전설은 그렇게 완성됐다.' },
    { id: 'denowner', title: '지하 살롱의 주인', rank: 'SS', hidden: true, img: 'end_denowner.webp',
      gate: function (s) { return s.denRep >= 60 && s.gold >= 8000 && s.charm >= 380; },
      text: '간판 없는 지하 문은 어느새 그녀의 문이 되어 있었다. 촛불 자리부터 검은 장갑 자리까지, 규칙은 하나였다. 빚으로 사람을 묶지 않을 것. 이상하게도 그 규칙 덕분에 살롱은 더 번성했다. 귀족과 상인과 정보꾼이 같은 테이블에 앉는 밤, 그녀는 등불 아래에서 잔을 들었다. 왕국의 밤은 그녀의 것이었다.' },
    { id: 'denruin', title: '빈 지갑의 새벽', rank: 'D', hidden: true, img: 'end_denruin.webp',
      gate: function (s) { return s.denHands >= 25 && s.denNet <= -3000 && s.gold <= 800; },
      text: '새벽 골목, 젖은 돌바닥에 카드 한 장이 떨어져 있었다. 지갑은 가벼웠고 머리는 무거웠다. 이길 때마다 한 판만 더, 질 때마다 만회하려고 한 판만 더. 그 한 판이 아홉 해를 갉아먹었다. 그래도 그녀는 지갑을 주머니에 넣고 집 쪽으로 걸었다. 아빠가 기다리는 집으로. 다시 시작하는 데는 그걸로 충분할지도 몰랐다.' },
    { id: 'rivaltrio', title: '세 라이벌의 맹세', rank: 'SSS', img: 'end_rivaltrio.webp',
      gate: function (s) { return s.bondLea >= 70 && s.bondKailyn >= 70 && s.bondLuna >= 70; },
      text: '축제의 마지막 밤, 네 사람은 무대 뒤편에서 몰래 손을 포갰다. 레아는 부채를 접었고, 카일린은 목검을 내려놓았고, 루나는 수첩을 덮었다. "다음 십 년도, 서로를 이기려고 애쓰자." 그 약속은 왕관보다 단단했다. 훗날 왕국의 큰일마다 네 사람의 이름이 함께 불렸고, 사람들은 그들을 두고 네 개의 별이라 했다.' },
    { id: 'leapair', title: '레아와 왈츠를', rank: 'SS', img: 'end_leapair.webp',
      gate: function (s) { return s.bondLea >= 80 && s.grace >= 420 && s.charm >= 420; },
      text: '무도회의 마지막 곡이 흘렀다. 레아가 먼저 손을 내밀었다. "오늘은 경쟁이 아니에요. 그냥, 같이 춰요." 두 사람의 왈츠에 홀 전체가 숨을 죽였다. 공작가의 외동딸과 몰락한 가문의 딸. 그날 이후 사교계의 중심은 언제나 두 사람 사이, 그 반 걸음의 거리였다.' },
    { id: 'kailynpair', title: '카일린과 나란히', rank: 'SS', img: 'end_kailynpair.webp',
      gate: function (s) { return s.bondKailyn >= 80 && s.str >= 420 && s.hp >= 320; },
      text: '변경의 성벽 위, 두 사람은 나란히 서서 새벽을 맞았다. 카일린이 말했다. "등을 맡길 수 있는 사람이 생길 줄은 몰랐어." 검을 맞대던 사이에서 등을 맞대는 사이로. 기사단은 두 사람을 쌍둥이 검이라 불렀고, 그 이름은 국경의 마을마다 전해졌다.' },
    { id: 'lunapair', title: '루나와 별을 세며', rank: 'SS', img: 'end_lunapair.webp',
      gate: function (s) { return s.bondLuna >= 80 && s.int >= 460 && s.sense >= 320; },
      text: '탑의 가장 높은 방, 두 사람은 밤마다 별의 궤도를 함께 그렸다. 루나가 안경을 고쳐 쓰며 말했다. "혼자 세던 별을 둘이 세면, 두 배로 빨리 끝날 줄 알았어요. 그런데 자꾸 새로 보이네요." 두 사람이 함께 쓴 천문서는 왕립 아카데미의 교재가 되었고, 첫 장에는 두 이름이 나란히 적혔다.' },
    { id: 'starrecorder', title: '별의 기록자', rank: 'SSS', hidden: true, img: 'end_starrecorder.webp',
      gate: function (s) { return s.int >= 560 && s.sense >= 520 && s.aff >= 85; },
      text: '아빠와 함께 본 별똥별의 이름을, 그녀는 끝내 찾아냈다. 관측소의 큰 책에 아홉 해의 하늘을 한 줄 한 줄 적어 내려간 기록은 왕국의 보물이 되었다. 마지막 페이지에는 이렇게 적혀 있었다. "별은 멀리 있지만, 기록하는 손은 곁에 있었다. 아빠, 고마워요."' },
    { id: 'festivalqueen', title: '축제의 여왕', rank: 'SS', img: 'end_festivalqueen.webp',
      gate: function (s) { return s.festWins >= 4 && s.charm >= 420 && s.grace >= 380 && s.fame >= 4; },
      text: '꽃관을 쓴 그녀가 무대에 오르자 광장이 환호로 뒤덮였다. 봄의 무도회도, 가을의 수확제도, 그녀가 서는 자리가 곧 축제의 중심이었다. 왕관은 없었지만 백성들은 이미 그녀를 여왕이라 불렀다. 축제의 여왕. 그 이름은 해마다 꽃이 필 때 함께 피어났다.' }
  ];
  var END_ORDER = ['dark', 'denruin', 'chancellor', 'consort', 'rivaltrio', 'alchemist', 'legend',
    'denlegend', 'denowner', 'nightowner', 'queen', 'general', 'starrecorder', 'archmage', 'saint',
    'leapair', 'kailynpair', 'lunapair', 'festivalqueen', 'painter', 'musician', 'royal', 'steward',
    'merchant', 'adventurer', 'wanderer', 'teacher', 'knight', 'scribe', 'bride', 'invalid', 'plain'];
  (function () {
    var byId = {};
    ENDINGS.forEach(function (e) { byId[e.id] = e; });
    NEW_ENDINGS.forEach(function (e) { byId[e.id] = e; });
    var all = [];
    END_ORDER.forEach(function (id) { if (byId[id]) all.push(byId[id]); });
    ENDINGS.length = 0;
    all.forEach(function (e) {
      if (!e.img) e.img = 'end_' + e.id + '.webp';
      ENDINGS.push(e);
    });
  })();

  /* ---------------- state ---------------- */
  var S = null;
  var settings = store.get(K_SET, { muted: false, bgm: 0.45 });
  if (!settings.bgm) settings.bgm = 0.45;
  if (settings.voice == null) settings.voice = true;
  if (typeof settings.voiceVol !== 'number') settings.voiceVol = 0.9;
  if (['all', 'fast', 'skip'].indexOf(settings.sceneMode) < 0) settings.sceneMode = 'all';
  if (typeof settings.tutorialSeen !== 'boolean') settings.tutorialSeen = false;
  if (!settings.dexHints || typeof settings.dexHints !== 'object') settings.dexHints = {};
  var sheetLock = false;
  function paceLabel() { return settings.sceneMode === 'fast' ? '빠른 진행' : (settings.sceneMode === 'skip' ? '장면 스킵' : '모두 보기'); }
  function paceRowHtml() {
    return '<div class="pace-row" role="group" aria-label="장면 진행 속도">' +
      [['all', '모두 보기'], ['fast', '빠른 진행'], ['skip', '장면 스킵']].map(function (x) {
        return '<button class="' + (settings.sceneMode === x[0] ? 'on' : '') + '" data-act="menu" data-id="pace:' + x[0] + '">' + x[1] + '</button>';
      }).join('') + '</div>';
  }
  var currentTab = 'class';
  var B = null;          // battle state
  var sayTimer = null, sayText = '', sayFull = '', sayShown = '';

  function freshState(name, oid, did) {
    var og = ORIGINS[oid || pickedOrigin] || ORIGINS.noble;
    var oldDiff = pickedDiff; if (did) pickedDiff = did;
    var g0 = Math.round(og.gold * ((DIFFS[pickedDiff] || DIFFS.normal).start || 1));
    pickedDiff = oldDiff;
    return {
      v: 3, name: name, age: 10, month: 1, slot: 0,
      diff: did || pickedDiff, origin: og.id,
      gold: g0, aff: 50, fame: 0,
      st: { hp: 60, str: 35, int: 45, grace: 30, charm: 40, moral: 45, faith: 30, art: 30, sense: 40, stress: 0 },
      diet: 'normal', ill: 0, turns: 0, talkSlot: 0,
      fest: {}, diary: [], ended: false, endId: null, createdAt: Date.now(),
      /* --- new --- */
      bday: { m: 3, d: 14 }, blood: 'A', zodiac: 'pisces',
      body: defaultBody(10, 1, 0),
      wardrobe: { own: ['basic', og.outfit], outfit: og.outfit, startOutfit: og.outfit, ownA: [], acc: [] },
      classCnt: {}, jobCnt: {}, audience: 0, audienceLv: 0, monthLog: [], items: { potion: 0 },
      vac: null, bdayYear: 0, rivalWins: 0, rivalLosses: 0, chat: [],
      plan: {}, planUsed: {}, lastPlan: null, recent: [],
      /* --- 2차 확장 --- */
      arms: { weapon: 'none', weaponLv: 0, tent: og.id === 'drifter' ? 1 : 0, elixir: 0 }, prince: 0, princeLetters: 0,
      bond: { lea: 0, kailyn: 0, luna: 0 }, cleared: {}, rumor: 0, nightShifts: 0,
      dramaSeen: {}, flags: {}, fun: defaultFun(),
      village: { npc: {}, fame: 0, fameTier: 0, quest: null, questDone: {}, fest: {}, bonus: {},
        loot: [], promise: null, celebrate: null, exploreBest: {}, bargainMonth: '', affSlot: {}, actSlot: {} },
      pet: { egg: 1, eggs: 0, star: 0, id: '', bond: 0, wins: 0, patDay: '', pat: 0, feedDay: '', seen: {}, petName: '' }
    };
  }

  /* fill anything the saved data predates, without touching what is there */
  function migrate(s) {
    if (!s || typeof s !== 'object') return s;
    if (!s.st || typeof s.st !== 'object') s.st = freshState('세라').st;
    ['hp', 'str', 'int', 'grace', 'charm', 'moral', 'faith', 'art', 'sense', 'stress'].forEach(function (k) {
      if (typeof s.st[k] !== 'number') s.st[k] = freshState('세라').st[k];
    });
    if (typeof s.age !== 'number') s.age = 10;
    if (typeof s.month !== 'number') s.month = 1;
    if (typeof s.slot !== 'number') s.slot = 0;
    if (typeof s.gold !== 'number') s.gold = 300;
    if (!s.diff || !DIFFS[s.diff]) s.diff = 'normal';
    if (!s.origin || !ORIGINS[s.origin]) s.origin = 'noble';
    if (typeof s.aff !== 'number') s.aff = 50;
    if (typeof s.fame !== 'number') s.fame = 0;
    if (typeof s.ill !== 'number') s.ill = 0;
    if (typeof s.turns !== 'number') s.turns = 0;
    if (typeof s.talkSlot !== 'number') s.talkSlot = 0;
    if (typeof s.rivalWins !== 'number') s.rivalWins = 0;
    if (typeof s.rivalLosses !== 'number') s.rivalLosses = 0;
    if (!Array.isArray(s.chat)) s.chat = [];
    if (typeof s.ended !== 'boolean') s.ended = false;
    if (!s.diet || !DIETS[s.diet]) s.diet = 'normal';
    if (!s.fest || typeof s.fest !== 'object') s.fest = {};
    if (!Array.isArray(s.diary)) s.diary = [];
    if (!s.bday || typeof s.bday.m !== 'number') s.bday = { m: 3, d: 14 };
    if (!s.blood) s.blood = 'A';
    var z = zodiacOf(s.bday.m, s.bday.d);
    if (!s.zodiac) s.zodiac = z.id;
    if (!s.body || typeof s.body.h !== 'number' || !s.body.h) s.body = defaultBody(s.age, s.month, s.slot);
    if (typeof s.body.w !== 'number') s.body.w = idealWeight(s.body.h);
    if (!s.wardrobe || typeof s.wardrobe !== 'object') s.wardrobe = { own: ['basic'], outfit: 'basic', ownA: [], acc: [] };
    if (!Array.isArray(s.wardrobe.own) || s.wardrobe.own.indexOf('basic') < 0) s.wardrobe.own = ['basic'].concat(s.wardrobe.own || []);
    if (!Array.isArray(s.wardrobe.ownA)) s.wardrobe.ownA = [];
    if (!Array.isArray(s.wardrobe.acc)) s.wardrobe.acc = [];
    if (!s.wardrobe.outfit || s.wardrobe.own.indexOf(s.wardrobe.outfit) < 0) s.wardrobe.outfit = 'basic';
    var startOutfitId = (ORIGINS[s.origin] || ORIGINS.noble).outfit;
    if (s.wardrobe.own.indexOf(startOutfitId) < 0) s.wardrobe.own.push(startOutfitId);
    /* 아빠 직업 시작 복장이 없던 옛 저장(startOutfit 없음)은 나이와 상관없이
       기본 옷에서 직업 복장으로 갈아입힌다. 13세 이상 옛 저장이 모두 같은
       기본 옷으로 보이던 문제 방지. 이미 시작 복장이 기록된 저장에서 일부러
       기본 옷을 입은 경우는 건드리지 않는다(12세 이하는 기존 동작 유지). */
    var isOldSave = !s.wardrobe.startOutfit;
    if (isOldSave) s.wardrobe.startOutfit = startOutfitId;
    if (s.wardrobe.outfit === 'basic' && (isOldSave || s.age <= 12)) s.wardrobe.outfit = startOutfitId;
    if (!s.classCnt || typeof s.classCnt !== 'object') s.classCnt = {};
    if (!s.jobCnt || typeof s.jobCnt !== 'object') s.jobCnt = {};
    if (typeof s.audience !== 'number') s.audience = 0;
    if (typeof s.audienceLv !== 'number') s.audienceLv = 0;
    if (!Array.isArray(s.monthLog)) s.monthLog = [];
    if (!s.plan || typeof s.plan !== 'object' || Array.isArray(s.plan)) s.plan = {};
    if (!s.planUsed || typeof s.planUsed !== 'object' || Array.isArray(s.planUsed)) s.planUsed = {};
    if (!Array.isArray(s.lastPlan)) s.lastPlan = null;
    if (!Array.isArray(s.recent)) s.recent = [];
    if (!s.items || typeof s.items.potion !== 'number') s.items = { potion: s.items && s.items.potion ? s.items.potion : 0 };
    if (typeof s.bdayYear !== 'number') s.bdayYear = 0;
    if (!s.pet || typeof s.pet !== 'object') s.pet = { egg: 1, eggs: 0, star: 0, id: '', bond: 0, wins: 0, patDay: '', pat: 0, feedDay: '', seen: {} };
    /* --- 2차 확장: 밤일 · 라이벌 · 모험 --- */
    if (!s.arms || typeof s.arms !== 'object') s.arms = { weapon: 'none', weaponLv: 0, tent: 0, elixir: 0 };
    if (!s.arms.weapon) s.arms.weapon = 'none';
    if (typeof s.arms.tent !== 'number') s.arms.tent = 0;
    if (typeof s.arms.elixir !== 'number') s.arms.elixir = 0;
    if (typeof s.prince !== 'number') s.prince = 0;
    if (typeof s.princeLetters !== 'number') s.princeLetters = 0;
    if (!s.bond || typeof s.bond !== 'object') s.bond = { lea: 0, kailyn: 0, luna: 0 };
    ['lea', 'kailyn', 'luna'].forEach(function (k) { if (typeof s.bond[k] !== 'number') s.bond[k] = 0; });
    if (!s.cleared || typeof s.cleared !== 'object') s.cleared = {};
    if (typeof s.rumor !== 'number') s.rumor = 0;
    if (typeof s.nightShifts !== 'number') s.nightShifts = 0;
    if (!s.dramaSeen || typeof s.dramaSeen !== 'object') s.dramaSeen = {};
    if (!s.flags || typeof s.flags !== 'object') s.flags = {};
    if (!s.village || typeof s.village !== 'object') s.village = {};
    (function (v) {
      if (!v.npc || typeof v.npc !== 'object') v.npc = {};
      if (typeof v.fame !== 'number') v.fame = 0;
      if (typeof v.fameTier !== 'number') v.fameTier = 0;
      if (!('quest' in v)) v.quest = null;
      if (!v.questDone || typeof v.questDone !== 'object') v.questDone = {};
      if (!v.fest || typeof v.fest !== 'object') v.fest = {};
      if (!v.bonus || typeof v.bonus !== 'object') v.bonus = {};
      if (!Array.isArray(v.loot)) v.loot = [];
      if (!('promise' in v)) v.promise = null;
      if (!('celebrate' in v)) v.celebrate = null;
      if (!v.exploreBest || typeof v.exploreBest !== 'object') v.exploreBest = {};
      if (typeof v.bargainMonth !== 'string') v.bargainMonth = '';
      if (!v.affSlot || typeof v.affSlot !== 'object') v.affSlot = {};
      if (!v.actSlot || typeof v.actSlot !== 'object') v.actSlot = {};
    })(s.village);
    if (s.age > 18) { /* 옛 기록(18세 초과)은 마지막 순으로 맞춘다 */
      s.age = 18;
      if (!s.ended) { s.month = 12; s.slot = 2; }
    }
    s.fun = normalizeFun(s.fun);
    if (s.v == null) s.v = 1;
    return s;
  }

  function save() {
    if (!S) return;
    S.savedAt = Date.now();
    var copy = {};
    for (var k in S) copy[k] = S[k];
    store.set(K_SAVE, copy);
  }
  function saveTimeText(ts) {
    if (!ts) return '저장 시각 기록 없음';
    var d = new Date(ts);
    function p2(n) { return (n < 10 ? '0' : '') + n; }
    return (d.getMonth() + 1) + '월 ' + d.getDate() + '일 ' + p2(d.getHours()) + ':' + p2(d.getMinutes());
  }
  function hardSave() { save(); toast('자동 저장 완료 · ' + S.name + ' ' + S.age + '세 ' + S.month + '월 · ' + saveTimeText(S.savedAt)); }
  /* ---- 저장 슬롯: 자동 저장(K_SAVE)과 수동 슬롯 3개를 분리한다 ---- */
  function cloneState(s) { try { return JSON.parse(JSON.stringify(s)); } catch (e) { return s; } }
  function manualSlots() {
    var arr = store.get(K_SLOTS, []);
    if (!Array.isArray(arr)) arr = [];
    while (arr.length < 3) arr.push(null);
    return arr.slice(0, 3).map(function (s) { return (s && s.name) ? migrate(s) : null; });
  }
  function writeManualSlots(arr) { store.set(K_SLOTS, arr.slice(0, 3)); }
  function slotInfoText(s) {
    if (!s) return '비어 있는 슬롯';
    return esc(s.name) + ' · ' + s.age + '세 ' + s.month + '월 ' + SLOTS[s.slot || 0] +
      ' · 소지금 ' + fmt(s.gold) + 'G<br>저장 시각 · ' + saveTimeText(s.savedAt);
  }

  /* ---------------- 백업 · 복원 (세이브 코드 / .json 파일) ----------------
     지금 진행 기록과 수동 슬롯을 한 줄 코드나 .json 파일로 내보내
     다른 브라우저·기기에서 그대로 이어할 수 있다.
     코드 = TTBQ1: + base64(LZW 12비트) + ':' + 검사값(FNV-1a) */
  var BK_PREFIX = 'TTBQ1:';
  var bkState = { code: '', copied: false, paste: '', err: '', jump: false };
  var bkPending = null;
  var bkOpenMark = '';

  function bkToUtf8(str) {
    if (window.TextEncoder) { try { return new TextEncoder().encode(str); } catch (e) {} }
    var out = [], i, c;
    for (i = 0; i < str.length; i++) {
      c = str.charCodeAt(i);
      if (c < 0x80) out.push(c);
      else if (c < 0x800) out.push(0xc0 | (c >> 6), 0x80 | (c & 63));
      else if (c >= 0xd800 && c < 0xdc00 && i + 1 < str.length) {
        var c2 = str.charCodeAt(++i);
        var cp = 0x10000 + ((c - 0xd800) << 10) + (c2 - 0xdc00);
        out.push(0xf0 | (cp >> 18), 0x80 | ((cp >> 12) & 63), 0x80 | ((cp >> 6) & 63), 0x80 | (cp & 63));
      } else out.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
    }
    return new Uint8Array(out);
  }
  function bkFromUtf8(u8) {
    if (window.TextDecoder) { try { return new TextDecoder().decode(u8); } catch (e) {} }
    var s2 = '', i;
    for (i = 0; i < u8.length; i++) s2 += '%' + ('0' + u8[i].toString(16)).slice(-2);
    try { return decodeURIComponent(s2); } catch (e2) { return ''; }
  }
  function bkBytesToB64(u8) {
    var out = '', i;
    for (i = 0; i < u8.length; i++) out += String.fromCharCode(u8[i]);
    return btoa(out).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  function bkB64ToBytes(str) {
    var s2 = String(str || '').replace(/-/g, '+').replace(/_/g, '/');
    while (s2.length % 4) s2 += '=';
    var bin = atob(s2), u8 = new Uint8Array(bin.length), i;
    for (i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
    return u8;
  }
  function bkHash(str) {
    var h = 0x811c9dc5, i, c;
    function step(x) {
      h = (h + ((h << 1) + (h << 4) + (h << 7) + (h << 8) + (h << 24))) >>> 0;
      h = (h ^ x) >>> 0;
    }
    for (i = 0; i < str.length; i++) {
      c = str.charCodeAt(i);
      step(c & 255);
      step((c >> 8) & 255);
    }
    return ('0000000' + h.toString(16)).slice(-8);
  }
  /* LZW — 12비트 고정 폭(사전이 차면 새 난수를 더 넣지 않는다). 읽기 쪽도 같은 규칙이라 안전하다. */
  function bkLzwEncode(u8) {
    var out = [], acc = 0, nb = 0, dict = Object.create(null), next = 256, w = '', i, c, wc;
    function put(code) {
      acc = (acc << 12) | code; nb += 12;
      while (nb >= 8) { out.push((acc >> (nb - 8)) & 255); nb -= 8; }
      acc &= (1 << nb) - 1;
    }
    for (i = 0; i < u8.length; i++) {
      c = String.fromCharCode(u8[i]);
      if (!w) { w = c; continue; }
      wc = w + c;
      if (dict[wc] !== undefined) { w = wc; continue; }
      put(w.length === 1 ? w.charCodeAt(0) : dict[w]);
      if (next < 4096) dict[wc] = next++;
      w = c;
    }
    if (w) put(w.length === 1 ? w.charCodeAt(0) : dict[w]);
    if (nb > 0) out.push((acc << (8 - nb)) & 255);
    return new Uint8Array(out);
  }
  function bkLzwDecode(u8) {
    var acc = 0, nb = 0, dict = [], next = 256, prev = null, out = [], i, k, entry;
    for (i = 0; i < u8.length; i++) {
      acc = (acc << 8) | u8[i]; nb += 8;
      while (nb >= 12) {
        k = (acc >> (nb - 12)) & 4095;
        nb -= 12;
        acc &= (1 << nb) - 1;
        if (prev === null) {
          if (k > 255) throw new Error('bad head');
          entry = String.fromCharCode(k);
        } else if (k < 256) {
          entry = String.fromCharCode(k);
        } else if (k < next && dict[k] !== undefined) {
          entry = dict[k];
        } else if (k === next) {
          entry = prev + prev.charAt(0);
        } else {
          throw new Error('bad code');
        }
        out.push(entry);
        if (prev !== null && next < 4096) dict[next++] = prev + entry.charAt(0);
        prev = entry;
      }
    }
    var str = out.join(''), res = new Uint8Array(str.length);
    for (i = 0; i < str.length; i++) res[i] = str.charCodeAt(i) & 255;
    return res;
  }

  function bkCurrentState() {
    var onTitle = $('titleLayer') && !$('titleLayer').hidden;
    if (S && S.name && !onTitle && !S.ended) return cloneState(S);
    var sv = savedGame();
    if (sv) return sv;
    return (S && S.name) ? cloneState(S) : null;
  }
  function bkBundleJson() {
    var cur = bkCurrentState();
    if (!cur || !cur.name) return null;
    var slots = manualSlots().map(function (x) { return x ? cloneState(x) : null; });
    return JSON.stringify({ t: 'TTBQ', v: 1, at: Date.now(), auto: cur, slots: slots });
  }
  function bkEncode(json) {
    return BK_PREFIX + bkBytesToB64(bkLzwEncode(bkToUtf8(json))) + ':' + bkHash(json);
  }
  function bkCheckPack(pack) {
    if (!pack || pack.t !== 'TTBQ' || !pack.auto || typeof pack.auto.name !== 'string') return null;
    function stateOk(a) {
      return !!a && typeof a.name === 'string' && !!a.name &&
        typeof a.age === 'number' && a.age >= 10 && a.age <= 18 &&
        typeof a.month === 'number' && a.month >= 1 && a.month <= 12 &&
        typeof a.gold === 'number' && isFinite(a.gold) &&
        !!a.st && typeof a.st === 'object';
    }
    if (!stateOk(pack.auto)) return null;
    var st;
    try { st = migrate(cloneState(pack.auto)); } catch (e) { return null; }
    if (!st || !st.name) return null;
    var arr = [null, null, null];
    var raw = (pack.slots && pack.slots.length) ? pack.slots.slice(0, 3) : [];
    for (var i = 0; i < raw.length; i++) {
      var x = raw[i];
      if (!stateOk(x)) continue;
      var m;
      try { m = migrate(cloneState(x)); } catch (e2) { m = null; }
      if (m && m.name) arr[i] = m;
    }
    return { auto: st, slots: arr, at: pack.at || 0 };
  }
  function bkParseAny(text) {
    var raw = String(text || '').replace(/^[\s\u200b]+/, '').replace(/[\s\u200b]+$/, '');
    if (!raw) return { err: '세이브 코드를 입력해 주세요.' };
    if (raw.charAt(0) === '{') {
      var pack0;
      try { pack0 = JSON.parse(raw); } catch (e0) { return { err: '파일을 읽지 못했습니다. 이 게임에서 내보낸 JSON 파일인지 확인해 주세요.' }; }
      var p0 = bkCheckPack(pack0);
      return p0 ? { pack: p0 } : { err: '이 게임의 세이브 파일이 아닙니다.' };
    }
    if (raw.indexOf(BK_PREFIX) !== 0) return { err: '세이브 코드가 아닙니다. TTBQ1: 로 시작하는 코드를 붙여넣어 주세요.' };
    var rest = raw.slice(BK_PREFIX.length);
    var cut = rest.lastIndexOf(':');
    if (cut <= 0) return { err: '코드가 짧습니다. 복사한 코드를 빠짐없이 붙여넣어 주세요.' };
    var sum = rest.slice(cut + 1).toLowerCase();
    if (!/^[0-9a-f]{8}$/.test(sum)) return { err: '코드 끝의 검사값이 없습니다. 코드를 처음부터 다시 복사해 주세요.' };
    var json, bytes;
    try {
      bytes = bkLzwDecode(bkB64ToBytes(rest.slice(0, cut)));
      json = bkFromUtf8(bytes);
    } catch (e1) { return { err: '코드가 손상되었습니다. 빠지거나 바뀐 글자가 없는지 확인해 주세요.' }; }
    if (!json || bkHash(json) !== sum) return { err: '코드가 손상되었습니다(검사값 불일치). 다시 복사해 주세요.' };
    var pack1;
    try { pack1 = JSON.parse(json); } catch (e2) { return { err: '코드 내용을 읽지 못했습니다. 다시 복사해 주세요.' }; }
    var p1 = bkCheckPack(pack1);
    return p1 ? { pack: p1 } : { err: '코드 안에 진행 기록이 없습니다.' };
  }

  function bkCopyNow(text) {
    var ok = false;
    try {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', 'readonly');
      ta.style.cssText = 'position:fixed;left:-9999px;top:0;width:1px;height:1px;opacity:0;';
      document.body.appendChild(ta);
      ta.select();
      try { ta.setSelectionRange(0, text.length); } catch (e2) {}
      ok = document.execCommand('copy');
      document.body.removeChild(ta);
    } catch (e) { ok = false; }
    return ok;
  }
  function bkCodeMake() {
    var json = bkBundleJson();
    if (!json) { toast('내보낼 진행 기록이 없습니다'); return; }
    var code = bkEncode(json);
    bkState.code = code;
    bkState.err = '';
    bkState.copied = bkCopyNow(code);
    bkState.jump = true;
    sheetSaves();
    toast(bkState.copied ? '세이브 코드를 복사했습니다 (' + code.length + '자)' : '세이브 코드를 만들었습니다 · 아래 코드를 길게 눌러 복사해 주세요');
    if (!bkState.copied && navigator.clipboard && navigator.clipboard.writeText) {
      try {
        navigator.clipboard.writeText(code).then(function () {
          bkState.copied = true;
          try { sheetSaves(); } catch (e) {}
        }, function () {});
      } catch (e3) {}
    }
  }
  function bkFileSave() {
    var json = bkBundleJson();
    if (!json) { toast('내보낼 진행 기록이 없습니다'); return; }
    var d = new Date();
    function p2(n) { return (n < 10 ? '0' : '') + n; }
    var name = 'queen-save-' + d.getFullYear() + p2(d.getMonth() + 1) + p2(d.getDate()) + '.json';
    var url = '';
    try {
      if (window.Blob && window.URL && URL.createObjectURL) url = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
    } catch (e) { url = ''; }
    if (!url) url = 'data:application/json;charset=utf-8,' + encodeURIComponent(json);
    try {
      var a = document.createElement('a');
      a.href = url;
      a.download = name;
      a.rel = 'noopener';
      a.style.display = 'none';
      document.body.appendChild(a);
      a.click();
      after(4000, function () {
        try { document.body.removeChild(a); } catch (e2) {}
        try { if (url.indexOf('blob:') === 0) URL.revokeObjectURL(url); } catch (e3) {}
      });
      toast('세이브 파일을 내보냈습니다 · ' + name);
    } catch (e4) {
      toast('파일 저장을 시작하지 못했습니다 · 코드 복사를 이용해 주세요');
    }
  }
  function bkError(msg) {
    bkState.err = msg || '코드를 읽지 못했습니다';
    bkState.jump = true;
    sheetSaves();
    toast(bkState.err);
  }
  function bkImportText(text) {
    var r = bkParseAny(text);
    if (!r.pack) { bkError(r.err); return false; }
    bkState.err = '';
    bkConfirm(r.pack);
    return true;
  }
  function bkConfirm(pack) {
    bkPending = pack;
    var cur = bkCurrentState();
    var now = cur ? (esc(cur.name) + ' · ' + cur.age + '세 ' + cur.month + '월') : '없음';
    var line = esc(pack.auto.name) + ' · ' + pack.auto.age + '세 ' + pack.auto.month + '월 ' + SLOTS[pack.auto.slot || 0] +
      ' · 소지금 ' + fmt(pack.auto.gold) + 'G<br>저장 시각 · ' + saveTimeText(pack.auto.savedAt);
    var filled = [];
    for (var i = 0; i < 3; i++) if (pack.slots[i]) filled.push('슬롯 ' + (i + 1));
    var h = '<div class="confirm-box"><b>이 기록으로 불러올까요?</b><p>' + line + '</p>' +
      '<p>지금 자동 저장 <b>' + now + '</b> 이 이 기록으로 바뀝니다.' +
      (filled.length ? '<br>수동 슬롯은 비어 있는 칸에만 채웁니다 · 담긴 기록 ' + filled.join(' · ') : '<br>담긴 수동 슬롯은 없습니다.') +
      '</p></div>' +
      '<button class="btn btn-main wide" data-act="menu" data-id="bkDo">불러오기 확정</button>' +
      '<button class="btn btn-ghost wide" data-act="menu" data-id="tab:saves" style="margin-top:8px">취소하고 슬롯으로 돌아가기</button>';
    openSheet('백업 · 확인', h);
  }
  function bkApply(pack) {
    if (!pack || !pack.auto) { toast('불러올 기록이 없습니다'); return; }
    var st = migrate(cloneState(pack.auto));
    if (!st || !st.name) { toast('기록을 복원하지 못했습니다'); return; }
    st.savedAt = st.savedAt || Date.now();
    var copy = {};
    for (var k in st) copy[k] = st[k];
    store.set(K_SAVE, copy);
    var arr = manualSlots(), added = 0;
    for (var i = 0; i < 3; i++) {
      if (!arr[i] && pack.slots[i]) { arr[i] = cloneState(pack.slots[i]); added++; }
    }
    if (added) writeManualSlots(arr);
    bkState = { code: '', copied: false, paste: '', err: '', jump: false };
    bkPending = null;
    if (st.ended) {
      S = st;
      showTitle();
      toast('결말이 난 기록이라 표지에 담아 두었습니다');
      return;
    }
    loadFromState(st, '백업 기록');
    if (added) after(1400, function () { toast('수동 슬롯 ' + added + '칸도 채웠습니다'); });
  }
  function bkWire() {
    var f = $('bkFile');
    if (f && !f.__bk) {
      f.__bk = 1;
      f.addEventListener('change', function () {
        var file = f.files && f.files[0];
        if (!file) return;
        if (file.size > 4 * 1024 * 1024) { bkError('파일이 너무 큽니다 · 4MB 이하의 .json 파일을 골라 주세요'); return; }
        var fr = new FileReader();
        fr.onload = function () { bkImportText(String(fr.result || '')); };
        fr.onerror = function () { bkError('파일을 읽지 못했습니다'); };
        try { fr.readAsText(file, 'utf-8'); } catch (e) { bkError('파일을 읽지 못했습니다'); }
      });
    }
    var ta = $('bkPaste');
    if (ta) {
      ta.value = bkState.paste || '';
      ta.addEventListener('input', function () { bkState.paste = ta.value; });
    }
    var cd = $('bkCode');
    if (cd && !cd.__bk) {
      cd.__bk = 1;
      cd.addEventListener('focus', function () { try { cd.select(); } catch (e) {} });
    }
    if (bkState.jump) {
      bkState.jump = false;
      after(30, function () {
        var sec = $('bkSec');
        if (sec && sec.scrollIntoView) { try { sec.scrollIntoView({ block: 'nearest' }); } catch (e) {} }
      });
    }
  }
  function bkSectionHtml() {
    var h = '<div class="bk-sec" id="bkSec">' +
      '<div class="bk-h">🔐 백업 · 복원</div>' +
      '<p class="sheet-note">진행 기록을 코드나 JSON 파일로 내보내 다른 브라우저·기기에서 이어할 수 있습니다.</p>';
    if (!settings.tipBackup) h += '<p class="bk-tip">💡 세이브 코드·파일로 백업할 수 있어요</p>';
    if (bkState.code) {
      h += '<div class="bk-code"><textarea id="bkCode" readonly="readonly" spellcheck="false" data-noi18n>' + esc(bkState.code) + '</textarea>' +
        '<p class="bk-note">' + (bkState.copied
          ? '클립보드에 복사했습니다 · 코드를 길게 눌러 직접 복사할 수도 있습니다.'
          : '자동 복사가 막혀 있습니다 · 위 코드를 길게 눌러 전체 선택 후 복사해 주세요.') + '</p></div>';
    }
    h += '<div class="bk-btns">' +
      '<button class="bk-btn" type="button" data-act="menu" data-id="bkCopy">📋 세이브 코드 복사</button>' +
      '<button class="bk-btn" type="button" data-act="menu" data-id="bkFileSave">💾 파일로 저장(.json)</button>' +
      '</div>';
    if (!bkState.code) h += '<p class="bk-note">코드 한 줄에 지금 진행 기록이 담깁니다. 복사가 막히면 직접 고를 수 있는 입력창이 나타납니다.</p>';
    h += '<div class="bk-paste"><textarea id="bkPaste" spellcheck="false" autocomplete="off" data-noi18n placeholder="' + (isEnLang() ? 'Paste your save code here (TTBQ1:…)' : '여기에 세이브 코드를 붙여넣으세요 (TTBQ1:…)') + '"></textarea>' +
      '<button class="bk-btn main" type="button" data-act="menu" data-id="bkLoad">코드로 불러오기</button></div>' +
      (bkState.err ? '<p class="bk-err">' + esc(bkState.err) + '</p>' : '') +
      '<div class="bk-file-row"><span class="bk-file-lb">JSON 파일</span>' +
      '<input type="file" id="bkFile" accept=".json,application/json" data-noi18n>' +
      '</div>' +
      '<p class="bk-note">불러오면 자동 저장이 그 기록으로 바뀌고, 수동 슬롯은 비어 있는 칸에만 채웁니다.</p>' +
      '</div>';
    return h;
  }

  function saveToSlot(i) {
    if (!S) { toast('저장할 진행 기록이 없습니다'); return false; }
    S.savedAt = Date.now();
    var arr = manualSlots();
    arr[i] = cloneState(S);
    writeManualSlots(arr);
    save(); /* 자동 저장도 지금 상태로 맞춘다 */
    toast('슬롯 ' + (i + 1) + '에 저장 완료 · ' + S.name + ' ' + S.age + '세 ' + S.month + '월 · ' + saveTimeText(S.savedAt));
    sfx.ok();
    return true;
  }
  function loadFromState(s, label) {
    if (!s || !s.name) { toast('불러올 기록이 없습니다'); return false; }
    statsOpen = false; /* 상태바는 기본 접힘 — 필요하면 ^ 로 펼친다 */
    S = migrate(cloneState(s));
    shownStage = null; shownOutfit = null;
    closeSheet();
    if ($('titleLayer')) $('titleLayer').hidden = true;
    if ($('introLayer')) $('introLayer').hidden = true;
    if ($('endingLayer')) $('endingLayer').hidden = true;
    openingBg(false);
    save();
    renderAll();
    playBgm();
    say(JW(label, '을') + ' 불러왔습니다. ' + S.name + ' ' + S.age + '세 ' + S.month + '월 ' + SLOTS[S.slot || 0] + '부터 이어갑니다.');
    funBootstrap(false);
    try { if (window.EARLY && EARLY.onLoad) EARLY.onLoad(); } catch (ehL) {}
    try { if (window.LIVING) setTimeout(function () { LIVING.onSessionStart(); }, 1800); } catch (lvL) {}
    toast(label + ' 불러오기 완료 · ' + S.name + ' ' + S.age + '세 ' + S.month + '월');
    sfx.ok();
    return true;
  }
  function yearKey() { return 'y' + S.age; }

  /* ---------------- audio ---------------- */
  var actx = null;
  var bgmEl = null, bgmReady = false;
  function audio() {
    if (settings.muted) return null;
    try {
      if (!actx) {
        var AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        actx = new AC();
      }
      if (actx.state === 'suspended' && actx.resume) actx.resume();
      return actx;
    } catch (e) { return null; }
  }
  function tone(freq, dur, type, vol, delay) {
    var c = audio(); if (!c) return;
    try {
      var t0 = c.currentTime + (delay || 0);
      var o = c.createOscillator(), g = c.createGain();
      o.type = type || 'sine';
      o.frequency.setValueAtTime(freq, t0);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(vol || 0.05, t0 + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(g); g.connect(c.destination);
      o.start(t0); o.stop(t0 + dur + 0.03);
    } catch (e) {}
  }
  /* 📳 햅틱 — 안드로이드 웹/웹뷰 진동. 음소거(settings.muted)면 울리지 않고 미지원 환경은 조용히 넘어간다 */
  function haptic(pattern) {
    try { if (!settings.muted && navigator && navigator.vibrate) navigator.vibrate(pattern); } catch (e) {}
  }
  var sfx = {
    click: function () { tone(520, 0.05, 'triangle', 0.035); },
    ok: function () { tone(660, 0.07, 'triangle', 0.045); tone(880, 0.08, 'triangle', 0.035, 0.06); },
    coin: function () { tone(880, 0.06, 'square', 0.03); tone(1320, 0.09, 'square', 0.026, 0.05); },
    hurt: function () { tone(180, 0.16, 'sawtooth', 0.045); },
    fanfare: function () { [523, 659, 784, 1047].forEach(function (f, i) { tone(f, 0.16, 'triangle', 0.05, i * 0.1); }); },
    lvl: function () { tone(784, 0.1, 'sine', 0.05); tone(1047, 0.16, 'sine', 0.04, 0.09); }
  };

  /* ---- 딸의 목소리 (미리 녹음한 신경망 합성 음성 · 나이대별 4톤) ----
     중요한 대사만 음성 파일로 이 파일 안에 넣어 둬서 어느 폰에서든 같은 목소리가 난다.
     원래 높고 밝은 목소리를 바탕으로, 10세는 제일 높고 맑고 경쾌하게,
     11~12세는 조금 낮게, 13~15세는 또렷하게, 16~18세는 낮고 차분하게 단계별로 낮아진다.
     아빠 호칭은 전 나이대 '아빠'로 통일한다. */
  var VOICE_BANDS = {
    young10: { label: '10세',     pitch: 1.28, rate: 1.09 },
    young12: { label: '11~12세',  pitch: 1.13, rate: 1.06 },
    teen:    { label: '13~15세',  pitch: 0.98, rate: 1.00 },
    late:    { label: '16~18세',  pitch: 0.84, rate: 0.95 }
  };
  var VOICE_LINES = {
    greet:    { young: '아빠! 저 왔어요. 오늘도 같이 놀아요!', teen: '아빠, 저예요. 오늘은 무슨 일이에요?', late: '아빠, 저 왔어요. 오늘 하루는 어떠셨어요?' },
    praise:   { young: '헤헤, 아빠가 칭찬해 주니까 기분이 날아가요!', teen: '…고마워요. 아빠한테 들으니까 더 기쁘네요.', late: '고마워요, 아빠. 더 열심히 할게요.' },
    great:    { young: '우와! 저 해냈어요! 아빠, 보셨어요?', teen: '해냈어요! 아빠, 저 좀 대단하지 않아요?', late: '해냈어요, 아빠. 믿어 주셔서 고마워요.' },
    win:      { young: '이겼다! 아빠, 저 최고죠?', teen: '이겼어요! 역시 저라니까요.', late: '이겼어요, 아빠. 가문의 이름에 부끄럽지 않았죠?' },
    scold:    { young: '힝… 아빠, 미안해요. 다음엔 잘할게요.', teen: '알겠어요… 너무 화내지 마세요.', late: '죄송해요, 아빠. 같은 실수는 하지 않을게요.' },
    tired:    { young: '아빠… 저 조금만 쉴래요. 졸려요.', teen: '아빠, 오늘은 좀 지쳤어요. 쉬어도 돼요?', late: '아빠, 오늘은 조금 쉬고 싶어요.' },
    birthday: { young: '생일이다! 아빠, 케이크 먹어요!', teen: '생일이에요. 아빠, 선물 기대해도 돼요?', late: '생일이에요, 아빠. 함께해 주셔서 고마워요.' },
    night:    { young: '아빠… 어두워서 조금 무서워요.', teen: '밤이라 그런지 조용하네요, 아빠.', late: '밤공기가 차네요, 아빠. 조심하세요.' },
    shy:      { young: '헤헤… 아빠, 저 부끄러워요.', teen: '아, 아빠… 그런 말 하면 부끄럽잖아요.', late: '아빠… 조금 부끄럽네요.' },
    ageup:    { young: '아빠, 저 이제 열세 살이에요! 조금 컸죠?', teen: '아빠, 저 열여섯 살이 됐어요. 이제 어른이 다 됐죠?', late: '아빠, 열여덟 살이 됐어요. 여기까지 키워 주셔서 고마워요.' },
    rival:    { young: '아빠, 저 질 수 없어요. 꼭 이길 거예요!', teen: '아빠, 이번 대결은 제가 이길 거예요. 지켜봐 주세요!', late: '아빠, 물러서지 않겠어요. 제 실력을 보여 드릴게요.' },
    ending:   { young: '아빠… 저, 여왕이 될 수 있을까요?', teen: '아빠, 여기까지 왔어요. 이제 마지막이에요.', late: '아빠… 긴 시간이었어요. 이제, 제 차례예요.' },
    festival: { young: '아빠, 축제예요! 오늘은 꼭 이름을 남길 거예요!', teen: '아빠, 축제예요! 오늘은 꼭 이름을 남길 거예요!', late: '아빠, 축제예요. 오늘은 꼭 이름을 남길게요.' },
    adventure:{ young: '아빠, 다녀올게요. 무서워도 물러서지 않을게요!', teen: '아빠, 다녀올게요. 무서워도 물러서지 않을게요!', late: '아빠, 다녀올게요. 물러서지 않겠어요.' },
    shop:     { young: '아빠, 이거 어때요? 저한테 잘 어울리죠?', teen: '아빠, 이거 어때요? 저한테 잘 어울리죠?', late: '아빠, 이거 어때요? 잘 어울리나요?' },
    denwin:   { young: '해냈어요, 아빠! 오늘은 운이 제 편이었어요!', teen: '해냈어요, 아빠! 오늘은 운이 제 편이었어요!', late: '해냈어요, 아빠. 오늘은 운이 제 편이었네요.' },
    denlose:  { young: '아빠… 오늘은 졌어요. 그래도 다음엔 이길 거예요.', teen: '아빠… 오늘은 졌어요. 그래도 다음엔 이길 거예요.', late: '아빠… 오늘은 졌어요. 다음엔 이길게요.' },
    goal:     { young: '아빠, 목표에 한 걸음 더 가까워졌어요!', teen: '아빠, 목표에 한 걸음 더 가까워졌어요!', late: '아빠, 목표에 한 걸음 더 가까워졌어요.' },
    sick:     { young: '아빠… 몸이 조금 무거워요. 곁에 있어 주세요.', teen: '아빠… 몸이 조금 무거워요. 곁에 있어 주세요.', late: '아빠… 몸이 조금 무겁네요. 곁에 있어 주세요.' },
    audience: { young: '아빠, 왕성에서 인사를 올렸어요. 떨렸지만 해냈어요!', teen: '아빠, 왕성에서 인사를 올렸어요. 떨렸지만 해냈어요!', late: '아빠, 왕성에서 인사를 올렸어요. 해냈어요.' }
  };
  var voiceAt = 0, voiceEl = null, voiceStopT = 0, voiceSeq = 0;
  var voiceCtx = null, voiceBuf = null, voiceBufState = 0, voiceBufCbs = null;
  var voiceSrcNode = null, voiceGainNode = null, voiceWhen = 0, voiceEndAt = 0;
  function voiceBandOf(age) {
    var a = (typeof age === 'number') ? age : ((S && S.age) || 10);
    return a >= 16 ? 'late' : (a >= 13 ? 'teen' : (a >= 11 ? 'young12' : 'young10'));
  }
  function initVoice() {
    if (!voiceEl) {
      voiceEl = document.createElement('audio');
      voiceEl.preload = 'none';
      try { voiceEl.setAttribute('playsinline', ''); } catch (e0) {}
    }
  }
  function clearVoiceStop() {
    if (voiceStopT) { try { clearTimeout(voiceStopT); } catch (e0) {} voiceStopT = 0; }
  }
  function voiceStopWebAudio() {
    voiceEndAt = 0;
    if (!voiceSrcNode) return;
    var n = voiceSrcNode; voiceSrcNode = null;
    try { n.onended = null; } catch (e0) {}
    try { n.stop(); } catch (e1) {}
    try { n.disconnect(); } catch (e2) {}
  }
  function stopVoice() {
    clearVoiceStop();
    voiceSeq++;
    voiceStopWebAudio();
    try { if (voiceEl) { voiceEl.pause(); voiceEl.currentTime = 0; } } catch (e) {}
    voiceLast.seg = null; voiceLast.engine = '';
  }
  /* 4단계 성우 보이스 — 3연령대(10~12 child / 13~15 teen / 16~18 adult)
     · 한국어: 20키×4밴드 = 80개 개별 MP3 (voice_<key>_<band>.mp3)
     · 영어:   20키×3연령대 = 60구간을 하나의 오디오 스프라이트 assets/a/voice_en_sprite.mp3 에 담고
               fetch → decodeAudioData(WebAudio) 로 구간 [start, dur](초)을 샘플 단위로 정밀 재생한다
               (BufferSource.start(when, offset, duration)). itch 평면 ZIP 1,000파일 한도도 준수(파일 1개).
               WebAudio 를 못 쓰는 환경은 <audio> seek + 타이머 정지로 넘어가되, 구간 탐색이 불가능하면
               엉뚱한 구간을 재생하지 않고 조용히 멈춘다.
     · EN 모드에서는 어떤 키가 들어와도 한국어 MP3로 절대 폴백하지 않는다. */
  var VOICE_AGE_OF = { young10: 'child', young12: 'child', teen: 'teen', late: 'adult' };
  var VOICE_EN_KEYS = { greet: 1, praise: 1, great: 1, win: 1, scold: 1, tired: 1, birthday: 1, night: 1, shy: 1, ageup: 1, rival: 1, ending: 1, festival: 1, adventure: 1, shop: 1, denwin: 1, denlose: 1, goal: 1, sick: 1, audience: 1 };
  var VOICE_EN_SPRITE_FILE = 'voice_en_sprite.mp3';
  var VOICE_EN_SPRITE_VER = '?v=3'; /* 2026-12-21 영문 전 보이스(20키) 스프라이트 — 구 음원 캐시 무력화 */
  /* [start, dur] 초 — 0.30s 무음 간격 사이에서 구간별 0.06s 앞당김·0.12s 여유 정지 */
  var VOICE_EN_SPRITE = {
    'greet_child': [0.240, 3.084],
    'greet_teen': [3.744, 2.910],
    'greet_adult': [7.074, 2.397],
    'praise_child': [9.891, 3.315],
    'praise_teen': [13.626, 3.050],
    'praise_adult': [17.096, 2.696],
    'great_child': [20.212, 2.893],
    'great_teen': [23.524, 2.981],
    'great_adult': [26.926, 3.950],
    'win_child': [31.295, 2.343],
    'win_teen': [34.059, 2.770],
    'win_adult': [37.249, 4.901],
    'scold_child': [42.569, 3.941],
    'scold_teen': [46.931, 3.210],
    'scold_adult': [50.561, 3.530],
    'tired_child': [54.511, 3.756],
    'tired_teen': [58.686, 3.460],
    'tired_adult': [62.566, 2.660],
    'birthday_child': [65.646, 3.132],
    'birthday_teen': [69.198, 4.120],
    'birthday_adult': [73.738, 3.212],
    'night_child': [77.370, 4.142],
    'night_teen': [81.931, 2.530],
    'night_adult': [84.882, 2.864],
    'shy_child': [88.165, 2.603],
    'shy_teen': [91.188, 3.150],
    'shy_adult': [94.758, 2.957],
    'ageup_child': [98.135, 3.824],
    'ageup_teen': [102.379, 4.080],
    'ageup_adult': [106.879, 4.047],
    'rival_child': [111.346, 2.892],
    'rival_teen': [114.658, 3.270],
    'rival_adult': [118.348, 3.382],
    'ending_child': [122.150, 2.805],
    'ending_teen': [125.375, 3.946],
    'ending_adult': [129.741, 4.864],
    'festival_child': [135.025, 3.930],
    'festival_teen': [139.375, 4.440],
    'festival_adult': [144.235, 5.432],
    'adventure_child': [150.087, 4.597],
    'adventure_teen': [155.104, 4.515],
    'adventure_adult': [160.039, 2.790],
    'shop_child': [163.249, 2.901],
    'shop_teen': [166.570, 3.487],
    'shop_adult': [170.477, 3.126],
    'denwin_child': [174.023, 3.055],
    'denwin_teen': [177.498, 3.390],
    'denwin_adult': [181.308, 3.379],
    'denlose_child': [185.106, 4.343],
    'denlose_teen': [189.870, 4.028],
    'denlose_adult': [194.318, 3.842],
    'goal_child': [198.580, 2.392],
    'goal_teen': [201.391, 2.610],
    'goal_adult': [204.421, 3.078],
    'sick_child': [207.919, 4.488],
    'sick_teen': [212.827, 4.320],
    'sick_adult': [217.567, 4.291],
    'audience_child': [222.279, 4.218],
    'audience_teen': [226.917, 5.040],
    'audience_adult': [232.377, 3.652]
  };
  var voiceLast = { file: '', at: 0, ok: true, tries: 0, band: 'young10', seg: null, sprite: '', engine: '' };
  function voiceIsEn() {
    try { return (typeof window.LANG === 'string' && window.LANG.toLowerCase().indexOf('en') === 0); } catch (e0) {}
    return false;
  }
  /* 한국어 파일 이름은 KO 모드에서만 쓰인다 — EN 모드에서 한국어 MP3 로의 폴백 경로 자체를 두지 않는다 */
  function voiceFileFor(key, band) {
    if (voiceIsEn()) return VOICE_EN_SPRITE_FILE;
    return 'voice_' + key + '_' + (band || 'young10') + '.mp3';
  }
  function voiceGetCtx() {
    if (voiceCtx) return voiceCtx;
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      voiceCtx = new AC();
    } catch (e) { voiceCtx = null; }
    return voiceCtx;
  }
  function voiceLoadSprite(cb) {
    if (voiceBufState === 2) { cb(true); return; }
    if (voiceBufState === 3) { cb(false); return; }
    if (voiceBufState === 1) { voiceBufCbs.push(cb); return; }
    voiceBufState = 1; voiceBufCbs = [cb];
    var finish = function (ok) {
      voiceBufState = ok ? 2 : 3;
      var l = voiceBufCbs || []; voiceBufCbs = null;
      for (var i = 0; i < l.length; i++) { try { l[i](ok); } catch (e) {} }
    };
    try {
      var ac = voiceGetCtx();
      if (!ac || typeof fetch !== 'function') { finish(false); return; }
      var url = A(VOICE_EN_SPRITE_FILE) + VOICE_EN_SPRITE_VER;
      fetch(url).then(function (r) {
        if (!r.ok) throw new Error('http ' + r.status);
        return r.arrayBuffer();
      }).then(function (ab) {
        return new Promise(function (res, rej) {
          var ok = function (b) { res(b); }, bad = function (e) { rej(e || new Error('decode')); };
          try { ac.decodeAudioData(ab, ok, bad); } catch (e2) { bad(e2); }
        });
      }).then(function (buf) {
        if (!buf || !buf.duration) { finish(false); return; }
        voiceBuf = buf; finish(true);
      }).catch(function () { finish(false); });
    } catch (e3) { finish(false); }
  }
  function voicePlayWebAudio(seg, my, vol) {
    try {
      var ac = voiceGetCtx();
      if (!ac || !voiceBuf) return false;
      if (ac.state === 'suspended' && ac.resume) {
        try { var rp = ac.resume(); if (rp && rp.catch) rp.catch(function () {}); } catch (e0) {}
      }
      voiceStopWebAudio();
      var src = ac.createBufferSource();
      src.buffer = voiceBuf;
      var g = ac.createGain();
      g.gain.value = vol;
      src.connect(g); g.connect(ac.destination);
      var when = ac.currentTime + 0.03;
      src.start(when, seg[0], seg[1]);   /* 구간 시작·길이를 샘플 단위로 지정 — 타이머 정지 불필요 */
      voiceSrcNode = src; voiceGainNode = g;
      voiceWhen = when; voiceEndAt = Date.now() + Math.round(seg[1] * 1000);
      voiceLast.ok = true; voiceLast.engine = 'webaudio';
      src.onended = function () { if (voiceSrcNode === src) voiceSrcNode = null; };
      return true;
    } catch (e) { return false; }
  }
  /* WebAudio 를 못 쓸 때의 <audio> 폴백 — 구간 탐색이 가능할 때만 재생하고, 아니면 조용히 멈춘다 */
  function speakEnAudioFallback(seg, my) {
    clearVoiceStop();
    var url = A(VOICE_EN_SPRITE_FILE) + VOICE_EN_SPRITE_VER;
    voiceLast.engine = 'audio';
    try {
      voiceEl.volume = Math.max(0, Math.min(1, settings.voiceVol));
      if (!voiceEl.src || String(voiceEl.src).indexOf('voice_en_sprite') < 0) { voiceEl.preload = 'auto'; voiceEl.src = url; }
      var canSeek = function () {
        try {
          var sk = voiceEl.seekable;
          for (var i = 0; i < sk.length; i++) if (seg[0] >= sk.start(i) - 0.01 && seg[0] <= sk.end(i) - 0.05) return true;
        } catch (e0) {}
        return false;
      };
      var tries = 0;
      var startAt = function () {
        if (my !== voiceSeq) return;
        if (!canSeek()) {
          if (tries++ < 40 && voiceEl.readyState >= 1) { voiceStopT = after(80, startAt); return; }
          voiceLast.ok = false; voiceLast.engine = 'audio-unseekable';
          return;
        }
        try {
          voiceEl.currentTime = seg[0];
          voiceLast.ok = true; voiceLast.engine = 'audio';
          var pr = voiceEl.play();
          if (pr && pr.catch) pr.catch(function () { voiceLast.ok = false; });
          clearVoiceStop();
          voiceStopT = after(Math.max(150, seg[1] * 1000 + 60), function () {
            voiceStopT = 0;
            if (my !== voiceSeq) return;
            try { if (voiceEl && !voiceEl.paused) voiceEl.pause(); } catch (e1) {}
          });
        } catch (e1) { voiceLast.ok = false; }
      };
      if (voiceEl.readyState >= 1) startAt();
      else {
        var onMeta = function () { try { voiceEl.removeEventListener('loadedmetadata', onMeta); } catch (e1) {} startAt(); };
        voiceEl.addEventListener('loadedmetadata', onMeta);
        try { voiceEl.load(); } catch (e2) {}
      }
    } catch (e) {}
  }
  function speakEnSprite(key, band, my) {
    var age = VOICE_AGE_OF[band] || 'child';
    var segKey = key + '_' + age;
    var seg = VOICE_EN_SPRITE[segKey] || VOICE_EN_SPRITE['greet_' + age] || VOICE_EN_SPRITE['greet_child'];
    clearVoiceStop();
    voiceStopWebAudio();
    var url = A(VOICE_EN_SPRITE_FILE) + VOICE_EN_SPRITE_VER;
    voiceLast.file = VOICE_EN_SPRITE_FILE + '#' + segKey;
    voiceLast.seg = [seg[0], seg[1]];
    voiceLast.sprite = url;
    voiceLast.engine = '';
    var vol = Math.max(0, Math.min(1, settings.voiceVol));
    var go = function (ok) {
      if (my !== voiceSeq) return;
      if (!ok || !voicePlayWebAudio(seg, my, vol)) speakEnAudioFallback(seg, my);
    };
    if (voiceBufState === 2) go(true);
    else {
      voiceLast.ok = false; voiceLast.engine = 'loading';
      voiceLoadSprite(go);
    }
  }
  function speakLine(key, band) {
    if (!VOICE_LINES[key]) key = 'greet';
    if (!VOICE_BANDS[band]) band = 'young10';
    initVoice();
    var my = ++voiceSeq;
    voiceLast.at = Date.now(); voiceLast.tries++; voiceLast.band = band;
    if (voiceIsEn()) { speakEnSprite(key, band, my); return; }   /* EN: 스프라이트 전용 · 한국어 MP3 절대 재생 안 함 */
    try {
      clearVoiceStop();
      voiceStopWebAudio();
      var file = voiceFileFor(key, band);
      voiceLast.file = file; voiceLast.seg = null; voiceLast.engine = 'ko';
      voiceEl.preload = 'none';
      voiceEl.src = A(file) + '?v=2'; /* 2026-12-20 전 연령대 보이스 재녹음 — 구 음원 캐시 무력화 */
      voiceEl.volume = Math.max(0, Math.min(1, settings.voiceVol));
      var pr = voiceEl.play();
      if (pr && pr.catch) pr.catch(function () { voiceLast.ok = false; });
      voiceLast.ok = true;
    } catch (e) {}
  }
  function voiceDiag() {
    var b = (typeof voiceBandOf === 'function' && S) ? voiceBandOf() : 'young10';
    var en = voiceIsEn();
    var playing = false, pos = 0, ctxState = voiceCtx ? voiceCtx.state : 'none';
    if (voiceLast.engine === 'webaudio' && voiceSrcNode && voiceCtx && voiceLast.seg) {
      pos = Math.round((voiceLast.seg[0] + Math.max(0, voiceCtx.currentTime - voiceWhen)) * 1000) / 1000;
      playing = voiceCtx.currentTime < voiceWhen + voiceLast.seg[1];
    } else if (voiceEl && !voiceEl.paused && String(voiceEl.src).indexOf('voice_en_sprite') >= 0 && voiceLast.seg) {
      playing = true; pos = Math.round((voiceEl.currentTime || 0) * 1000) / 1000;
    }
    return { file: voiceLast.file, tries: voiceLast.tries, band: b, ageBand: VOICE_AGE_OF[b] || 'child',
      lang: (typeof window.LANG === 'string' ? window.LANG : 'ko'), muted: !!settings.muted, voice: settings.voice !== false,
      mode: en ? 'en-sprite' : 'ko-files', seg: voiceLast.seg, sprite: VOICE_EN_SPRITE_FILE, spriteUrl: voiceLast.sprite,
      engine: voiceLast.engine, ctxState: ctxState, bufState: voiceBufState, bufDuration: voiceBuf ? Math.round(voiceBuf.duration * 1000) / 1000 : 0,
      spriteSegments: Object.keys(VOICE_EN_SPRITE).length, spritePlaying: playing, spriteTime: pos,
      enKeys: Object.keys(VOICE_EN_KEYS), ageMap: VOICE_AGE_OF };
  }
  function voice(key) {
    if (!S || settings.muted || settings.voice === false) return;
    var t = Date.now();
    if (t - voiceAt < 1200) return;
    voiceAt = t;
    speakLine(key, voiceBandOf());
  }
  function voicePreview(band) {
    if (settings.muted) { toast('소리가 꺼져 있어요. 먼저 소리를 켜 주세요'); return; }
    voiceAt = Date.now();
    speakLine('greet', VOICE_BANDS[band] ? band : voiceBandOf());
  }
  function voicePanelHtml() {
    var band = voiceBandOf();
    var on = settings.voice !== false;
    var h = '<div class="voice-panel">';
    h += '<div class="row"><div class="ico">' + (on ? '🗣️' : '🔕') + '</div>' +
      '<div class="txt"><div class="nm">딸의 목소리 <span class="tag">' + (on ? '켜짐' : '꺼짐') + '</span></div>' +
      '<div class="sub">지금은 <b>' + VOICE_BANDS[band].label + ' 톤</b>으로 말해요. 10세는 높고 밝고 경쾌하게, 나이가 들수록 조금씩 낮아지고 차분해집니다.</div></div>' +
      '<button class="go' + (on ? ' alt' : '') + '" data-act="menu" data-id="voice">' + (on ? '끄기' : '켜기') + '</button></div>';
    h += '<div class="voice-vol"><label for="voiceVolRange">목소리 크기</label>' +
      '<input id="voiceVolRange" type="range" min="0" max="100" step="5" value="' + Math.round(settings.voiceVol * 100) + '">' +
      '<b id="voiceVolNum">' + Math.round(settings.voiceVol * 100) + '%</b></div>';
    h += '<div class="voice-prev"><span>나이대별 미리 듣기</span><div class="voice-prev-btns">';
    ['young10', 'young12', 'teen', 'late'].forEach(function (b) {
      h += '<button class="go' + (b === band ? '' : ' alt') + '" data-act="menu" data-id="voicePrev:' + b + '">' +
        VOICE_BANDS[b].label + (b === band ? ' · 지금' : '') + '</button>';
    });
    h += '</div></div></div>';
    return h;
  }

  /* ---- background music (a real <audio> element, so it plays on iPhone too) ---- */
  function initBgm() {
    bgmEl = $('bgmAudio');
    if (!bgmEl) return;
    try { bgmEl.volume = settings.bgm; bgmEl.loop = true; } catch (e) {}
    bgmReady = true;
  }
  function playBgm() {
    if (!bgmReady || !bgmEl || settings.muted) return;
    /* 칩튠 장면곡(저택·마을·필드·동굴·보스·수확제·밤)이 돌고 있으면
       기본 bgm.mp3 을 겹쳐 틀지 않는다 — 곡이 겹치는 첫 번째 원인이었다 */
    try {
      if (window.RG_AUDIO && RG_AUDIO.scene && RG_AUDIO.scene()) {
        if (bgmEl.pause && !bgmEl.paused) bgmEl.pause();
        return;
      }
    } catch (e0) {}
    try { if (sceneEl && sceneEl.pause && !sceneEl.paused) sceneEl.pause(); } catch (e1) {}
    try {
      if (!bgmEl.getAttribute('src')) bgmEl.src = A('bgm.mp3');
      var p = bgmEl.play();
      if (p && p.catch) p.catch(function () {});
    } catch (e) {}
  }
  function syncBgm() {
    if (!bgmReady || !bgmEl) return;
    try {
      bgmEl.volume = settings.muted ? 0 : settings.bgm;
      if (sceneEl) sceneEl.volume = settings.muted ? 0 : settings.bgm;
      if (window.RG_AUDIO) RG_AUDIO.sync();
      if (settings.muted) {
        if (bgmEl.pause) bgmEl.pause();
        if (sceneEl && sceneEl.pause) sceneEl.pause();
      } else if (window.RG_AUDIO && RG_AUDIO.scene()) {
        /* 칩튠 곡이 도는 중 — 기본곡·장면 mp3 는 그대로 멈춰 둔다 */
        if (bgmEl.pause && !bgmEl.paused) bgmEl.pause();
        if (sceneEl && sceneEl.pause && !sceneEl.paused) sceneEl.pause();
        RG_AUDIO.bgm(RG_AUDIO.scene());
      } else if (sceneEl && sceneKey) {
        if (bgmEl.pause && !bgmEl.paused) bgmEl.pause();
        var sp = sceneEl.play();
        if (sp && sp.catch) sp.catch(function () {});
      } else { playBgm(); }
    } catch (e) {}
  }
  function armBgmOnce() {
    var go = function () {
      /* 첫 터치에 오디오 컨텍스트를 반드시 깨운다 (안드로이드 suspended) */
      try { if (window.RG_AUDIO && RG_AUDIO.unlock) RG_AUDIO.unlock(); } catch (eU) {}
      if (window.RG_AUDIO && RG_AUDIO.scene()) {
        try { RG_AUDIO.bgm(RG_AUDIO.scene()); } catch (eA) {}
        if (bgmEl && bgmEl.pause && !bgmEl.paused) bgmEl.pause();
        if (sceneEl && sceneEl.pause && !sceneEl.paused) sceneEl.pause();
      } else if (sceneEl && sceneKey && !settings.muted) {
        var sp = sceneEl.play();
        if (sp && sp.catch) sp.catch(function () {});
        if (bgmEl && bgmEl.pause && !bgmEl.paused) bgmEl.pause();
      } else {
        playBgm();
      }
      document.removeEventListener('pointerdown', go);
      document.removeEventListener('touchstart', go);
      document.removeEventListener('click', go);
    };
    document.addEventListener('pointerdown', go);
    document.addEventListener('touchstart', go);
    document.addEventListener('click', go);
  }

  /* ---- scene music: 수업 / 알바 / 전투마다 트랙이 바뀌고 방으로 돌아오면 원래 곡 ---- */
  var sceneEl = null, sceneKey = '';
  var SCENE_TRACK = {
    study: 'bgm_study.mp3', work: 'bgm_work.mp3', battle: 'bgm_battle.mp3',
    onsen: 'bgm_trip_onsen.mp3', mountain: 'bgm_trip_mountain.mp3',
    ski: 'bgm_trip_ski.mp3', beach: 'bgm_trip_beach.mp3'
  };
  function initSceneBgm() {
    sceneEl = $('bgmSceneAudio');
    if (!sceneEl) return;
    try { sceneEl.loop = true; sceneEl.volume = settings.bgm; } catch (e) {}
  }
  /* 4단계: 5대 마을·비밀섬은 마을별 테마곡, 던전은 분위기별 테마곡(8지역 → 5곡)으로 */
  var DUN_BGM = { forest: 'dun_forest', temple: 'dun_ruins', cave: 'dun_crystal', desert: 'dun_ruins', dark: 'dun_volcano', snow: 'dun_snow', volcano: 'dun_volcano', sky: 'dun_crystal' };
  function bgmKeyOf(key) {
    try {
      if (key === 'village' && window.RG_TOWN && RG_TOWN.id) {
        var tid = RG_TOWN.id();
        if (tid === 'island') return 'island';
        var f = RG_AUDIO && RG_AUDIO.sceneFile ? RG_AUDIO.sceneFile('town_' + tid) : null;
        if (f) return 'town_' + tid;
      }
      if (key === 'field' || key === 'cave' || (typeof key === 'string' && key.indexOf('dun_') === 0)) {
        var aid = (window.RG_EXPLORE && RG_EXPLORE.areaId) ? RG_EXPLORE.areaId() : '';
        if (aid && DUN_BGM[aid]) return DUN_BGM[aid];
        if (key === 'cave') return 'cave';
        if (typeof key === 'string' && key.indexOf('dun_') === 0) return 'cave';
        return 'field';
      }
    } catch (e) {}
    return key;
  }
  function rgBgmScene(key) {
    /* 마을·필드·동굴·보스·수확제·밤은 공용 BGM 엔진이 맡는다 (겹쳐 재생 금지) */
    key = bgmKeyOf(key);
    if (window.RG_AUDIO) {
      if (key && RG_AUDIO.hasScene(key)) {
        try { if (sceneEl && sceneEl.pause && !sceneEl.paused) sceneEl.pause(); } catch (e1) {}
        try { if (bgmEl && bgmEl.pause && !bgmEl.paused) bgmEl.pause(); } catch (e2) {}
        sceneKey = '';
        RG_AUDIO.bgm(key);
        return;
      }
      RG_AUDIO.bgm(null);
    }
    if (!sceneEl) return;
    try {
      if (!key) {
        sceneKey = '';
        if (sceneEl.pause && !sceneEl.paused) sceneEl.pause();
        if (!settings.muted) playBgm();
        return;
      }
      if (!SCENE_TRACK[key]) { if (!settings.muted) playBgm(); return; }
      if (sceneKey !== key) {
        sceneKey = key;
        sceneEl.src = A(SCENE_TRACK[key]);
        try { sceneEl.load(); } catch (e) {}
      }
      sceneEl.volume = settings.muted ? 0 : settings.bgm;
      if (settings.muted) { if (sceneEl.pause) sceneEl.pause(); return; }
      if (bgmEl && bgmEl.pause && !bgmEl.paused) bgmEl.pause();
      var p = sceneEl.play();
      if (p && p.catch) p.catch(function () {});
    } catch (e) {}
  }
  /* 별빛 왕도 밖 외출(구역 방문) 곡 — 예전엔 없는 RG.bgmOut 을 불러 곡이 안 바뀌었다 */
  function rgBgmOut(id) {
    var map = { night: 'night', temple: 'mansion', barracks: 'mansion', guild: 'mansion',
      market: 'village', street: 'village', port: 'village', harbor: 'village' };
    rgBgmScene(map[id] || 'village');
  }

  /* ---------------- micel ---------------- */
  function toast(msg) {
    var t = $('toast');
    if (!t) return;
    /* 결말 화면이 떠 있으면 뒤늦게 도착한 알림은 띄우지 않는다 */
    var end = $('endingLayer');
    if (end && !end.hidden) return;
    t.textContent = msg;
    t.hidden = false;
    clearTimeout(t._h);
    t._h = after(1900, function () { t.hidden = true; });
  }

  function floaters(list) {
    var box = $('floaters');
    if (!box || !list.length) return;
    var y = 54;
    list.slice(0, 4).forEach(function (f, i) {
      var sp = document.createElement('span');
      if (f.minus) sp.className = 'minus';
      sp.textContent = f.t;
      sp.style.left = (36 + Math.random() * 28) + '%';
      sp.style.top = (y + i * 15) + '%';
      box.appendChild(sp);
      after(1600, function () { if (sp.parentNode) sp.parentNode.removeChild(sp); });
    });
  }

  /* ---------------- dialogue ---------------- */
  var sayPages = [], sayPageIdx = 0, sayWho = '', sayLastTap = 0;
  /* ---- 표정 시스템: 상태·스케줄·사건·대화에 따라 나이대별 얼굴이 바뀐다 ----
     10~12세 child / 13~15세 teen / 16~18세 late, 각 11종
     (미소·활짝 웃음·집중·결의·피곤함·걱정·아픔·부끄러움·놀람·뾰로통·윙크) */
  var EXPR_LABEL = { smile: '미소', laugh: '활짝 웃음', serious: '집중', determined: '결의',
    tired: '피곤함', worried: '걱정', sick: '아픔', shy: '부끄러움', surprise: '놀람', pout: '뾰로통', wink: '윙크' };
  var exprNow = null, exprUntil = 0, exprTimer = null;
  function exprForState() {
    if (!S) return 'smile';
    if (S.ill > 0) return 'sick';                          /* 아프면 아픔 전용 표정 */
    var stress = (S.st && S.st.stress) || 0;
    if (stress >= 58) return 'tired';                      /* 지치면 피곤한 표정 */
    if ((S.aff || 0) >= 82 && stress <= 30) return 'laugh';
    if ((S.aff || 0) <= 28) return 'pout';
    return 'smile';
  }
  function currentExpr() {
    if (S && S.ill > 0) return 'sick';   /* 앓는 동안은 사건·축제 표정보다 아픔이 우선 */
    if (exprNow && Date.now() < exprUntil) return exprNow;
    return exprForState();
  }
  function exprSrc(expr) {
    try {
      if (window.RG_ACTOR && RG_ACTOR.face && S) return RG_ACTOR.face(stageOf(S.age), expr || currentExpr());
    } catch (e) {}
    return S ? girlSrc(stageOf(S.age), outfitOf()) : '';
  }
  function paintExpr() {
    if (!S) return;
    var e = currentExpr(), src = exprSrc(e);
    if (!src) return;
    var im = $('exprFace');
    if (im && im.getAttribute('src') !== src) im.src = src;
    var lb = $('exprLabel');
    if (lb) lb.textContent = EXPR_LABEL[e] || e;
    var chip = $('exprChip');
    if (chip) chip.dataset.expr = e;
    if (window.RG_STACK_LEFT) window.RG_STACK_LEFT();
    if (MOTION) MOTION.onExpr(e);
    var df = $('dlgFace');
    if (df && df.getAttribute('src') !== src) df.src = src;
  }
  function setExpr(expr, ms) {
    if (!EXPR_LABEL[expr]) expr = 'smile';
    exprNow = expr;
    exprUntil = Date.now() + (ms || 3200);
    paintExpr();
    if (MOTION) MOTION.react(expr);
    if (exprTimer) clearTimeout(exprTimer);
    exprTimer = after((ms || 3200) + 80, function () {
      if (Date.now() >= exprUntil) { exprNow = null; paintExpr(); }
    });
  }

  /* ---------------- 딸의 표정 · 몸짓 (메인 방) ----------------
     일러스트 원본은 그대로 두고, 그림 전체를 아주 작게 흔들어 숨쉬고
     기지개·갸웃·폴짝 같은 몸짓을 하게 만든다. 표정은 이미 들어 있는
     나이대별 얼굴 그림(child/teen/late · 11종)을 그대로 쓴다. */
  var MOTION = (function () {
    var E = {}, bound = false;
    var actTimer = null, idleTimer = null, emoteTimer = null, playTimer = null;
    var lastEmote = 0, lastReact = 0, lastPat = 0, lastVoice = 0, lastChip = null;
    var ACTS = ['leanL', 'leanR', 'hop', 'stretch', 'shy', 'think', 'giggle'];
    var QUIET = ['sheetWrap', 'sceneLayer', 'mapLayer', 'battleLayer', 'chatLayer',
                 'endingLayer', 'outLayer', 'townLayer', 'titleLayer', 'introLayer', 'miniLayer'];

    function onScreen() {
      if (document.hidden) return false;
      if (typeof S === 'undefined' || !S) return false;
      var app = $('app');
      if (app && app.hidden) return false;
      for (var i = 0; i < QUIET.length; i++) {
        var el = $(QUIET[i]);
        if (el && !el.hidden) return false;
      }
      return true;
    }
    function pick(list) { return list[Math.floor(Math.random() * list.length)]; }

    function play(name) {
      var el = E.act;
      if (!el || !name) return;
      var dur = { hop: 1100, stretch: 1750, leanL: 1550, leanR: 1550, shy: 1850,
                  think: 2150, startle: 760, giggle: 1200 }[name] || 1200;
      clearTimeout(playTimer);
      el.className = 'gm gm-act';
      void el.offsetWidth;
      el.classList.add('act-' + name);
      playTimer = after(dur + 60, function () { el.className = 'gm gm-act'; });
    }

    function emote(kind, text, faceExpr, force) {
      var el = E.emote;
      if (!el || !onScreen()) return;
      var now = Date.now();
      if (!force && now - lastEmote < 650) return;
      lastEmote = now;
      var glyph = { heart: '♥', note: '♪', spark: '✦', tired: '⋯', think: '?' }[kind] || '♥';
      el.setAttribute('data-k', kind || 'heart');
      var face = E.faceWrap, fimg = E.face, fsrc = null;
      if (faceExpr && fimg) { try { fsrc = exprSrc(faceExpr); } catch (e) { fsrc = null; } }
      if (fsrc) {
        if (fimg.getAttribute('src') !== fsrc) fimg.setAttribute('src', fsrc);
        face.hidden = false;
        el.classList.add('has-face');
      } else {
        if (face) face.hidden = true;
        el.classList.remove('has-face');
      }
      if (E.emoteG) E.emoteG.textContent = glyph;
      if (E.emoteT) E.emoteT.textContent = text || '';
      el.classList.remove('on');
      void el.offsetWidth;
      el.classList.add('on');
      clearTimeout(emoteTimer);
      emoteTimer = after(2800, function () { el.classList.remove('on'); });
    }

    function onExpr(e) {
      if (e === lastChip) return;
      lastChip = e;
      var chip = E.chip;
      if (!chip) return;
      chip.classList.remove('pop');
      void chip.offsetWidth;
      chip.classList.add('pop');
    }

    /* 대사·사건으로 표정이 바뀌면 몸도 작게 반응한다 */
    function react(expr) {
      if (!onScreen()) return;
      var now = Date.now();
      if (now - lastReact < 3400) return;
      lastReact = now;
      var move = { laugh: 'giggle', wink: 'giggle', smile: 'hop', shy: 'shy', pout: 'leanL',
                   surprise: 'startle', determined: 'stretch', serious: 'think',
                   tired: 'think', worried: 'shy', sick: 'think' };
      var kind = { laugh: 'heart', wink: 'note', smile: 'note', shy: 'heart', pout: 'tired',
                   worried: 'tired', tired: 'tired', sick: 'tired',
                   surprise: 'spark', determined: 'spark', serious: 'spark' };
      play(move[expr] || null);
      emote(kind[expr] || 'note');
    }

    function shortLine() {
      var a = (S && S.age) || 10;
      if (S && S.ill > 0) return a < 13 ? '아빠… 손이 따뜻해요' : '…손이 따뜻하네요';
      if (S && S.st && S.st.stress >= 72) return a < 13 ? '…조금만 쉴래요' : '…조금 쉬고 싶어요';
      var lines = a < 13
        ? ['히히!', '간지러워요, 아빠', '아빠! ♥', '한 번 더!']
        : (a < 16
          ? ['…뭐예요, 아빠', '헤헤, 간지러워요', '갑자기 왜요? ♥', '조금 부끄러운데요…']
          : ['…고마워요, 아빠', '후훗, 어른한테 이러시면', '마음은 받았어요 ♥', '…잠깐만요, 아빠']);
      return pick(lines);
    }

    function spawnHearts(fx) {
      var box = E.fx;
      if (!box) return;
      var n = 5 + Math.floor(Math.random() * 4);
      var cx = Math.max(18, Math.min(82, (fx == null ? .5 : fx) * 100));
      for (var i = 0; i < n; i++) {
        var s = document.createElement('i');
        s.textContent = Math.random() < .78 ? '♥' : '✦';
        s.style.setProperty('--bx', Math.max(6, Math.min(94, cx + (Math.random() - .5) * 26)).toFixed(1) + '%');
        s.style.setProperty('--by', (44 + Math.random() * 26).toFixed(1) + '%');
        s.style.setProperty('--dx', ((Math.random() - .5) * 46).toFixed(0) + 'px');
        s.style.setProperty('--rt', ((Math.random() - .5) * 60).toFixed(0) + 'deg');
        s.style.setProperty('--fs', (12 + Math.random() * 7).toFixed(1) + 'px');
        s.style.animationDelay = (i * 55) + 'ms';
        box.appendChild(s);
        (function (el, d) {
          after(d, function () { if (el.parentNode) el.parentNode.removeChild(el); });
        })(s, 2000 + i * 60);
      }
    }

    /* 쓰다듬기 · 톡 치기: 즉시 표정 + 몸짓 + 하트 + 목소리 */
    function pat(e) {
      if (!onScreen()) return;
      var now = Date.now();
      if (now - lastPat < 350) return;
      lastPat = now;
      var fig = $('stageFigure');
      var r = fig && fig.getBoundingClientRect ? fig.getBoundingClientRect() : null;
      var fx = (e && e.clientX != null && r && r.width) ? (e.clientX - r.left) / r.width : .5;
      var aff = (S.aff || 0);
      var cur = currentExpr();
      var cand = (aff <= 24 && Math.random() < .45) ? ['surprise', 'shy', 'smile']
        : (aff <= 40 ? ['shy', 'smile', 'wink'] : ['laugh', 'smile', 'shy', 'wink']);
      var fresh = cand.filter(function (x) { return x !== cur; });
      var expr = pick(fresh.length ? fresh : cand);
      lastReact = now;
      setExpr(expr, 2600);
      play(fx < .44 ? 'leanL' : (fx > .56 ? 'leanR' : 'hop'));
      after(250, function () { play('giggle'); });
      emote('heart', shortLine(), expr, true);
      spawnHearts(fx);
      sfx.ok();
      if (now - lastVoice > 9000 && !settings.muted && settings.voice !== false) {
        lastVoice = now;
        voice(expr === 'surprise' ? 'greet' : 'shy');
      }
    }

    /* 대기 중 표정: 가끔 윙크·활짝 웃음·부끄럼 같은 표정이 스쳤다 사라진다 */
    function idleExpr() {
      if (!onScreen()) return;
      var dlg = $('dialog');
      if (dlg && !dlg.hidden) return;
      if (exprNow && Date.now() < exprUntil) return;
      var cur = currentExpr();
      var stress = (S.st && S.st.stress) || 0;
      var pool;
      if (S.ill > 0) pool = ['sick', 'tired'];
      else if (stress >= 58) pool = ['tired', 'worried'];
      else if ((S.aff || 0) >= 82) pool = ['laugh', 'wink', 'smile'];
      else if ((S.aff || 0) <= 28) pool = ['pout', 'worried'];
      else pool = ['wink', 'laugh', 'shy', 'surprise', 'smile'];
      var can = pool.filter(function (x) { return x !== cur; });
      if (!can.length) can = pool;
      setExpr(pick(can), 1500 + Math.random() * 900);
    }

    function scheduleAct() {
      clearTimeout(actTimer);
      actTimer = after(5200 + Math.random() * 4600, function () {
        if (onScreen()) play(pick(ACTS));
        scheduleAct();
      });
    }
    function idleLoop() {
      clearTimeout(idleTimer);
      idleTimer = after(9000 + Math.random() * 6000, function () {
        idleExpr();
        idleLoop();
      });
    }

    function bind() {
      if (bound) return;
      E.act = $('gmAct');
      E.chip = $('exprChip');
      E.emote = $('emote');
      E.emoteG = $('emoteG');
      E.emoteT = $('emoteT');
      E.faceWrap = $('emFaceWrap');
      E.face = $('emFace');
      E.fx = $('patFx');
      if (!E.act) return;
      bound = true;
      scheduleAct();
      idleLoop();
    }

    return { bind: bind, pat: pat, react: react, onExpr: onExpr, play: play, emote: emote };
  })();
  function exprForText(text) {
    var t = String(text || '');
    if (/앓아|아프|아파|몸이 무겁|머리가 무겁|열이 나|몸져/.test(t)) return 'sick';
    if (/피곤|지쳐|지쳤|졸려|쉬고 싶|힘들|몸이 무거웠/.test(t)) return 'tired';
    if (/부끄|수줍|얼굴이 붉|귀가 붉|목덜미가.*붉/.test(t)) return 'shy';
    if (/깜짝|놀라|눈이 동그래|무서/.test(t)) return 'surprise';
    if (/해냈|이겼|우승|대성공|최고예요|활짝 웃|기뻐|행복/.test(t)) return 'laugh';
    if (/미안|죄송|서운|눈물이|아쉬|실패/.test(t)) return 'pout';
    if (/열심히|물러서지|꼭 이길|집중|쪽지 시험|시험을/.test(t)) return 'determined';
    return null;
  }
  function dlgFaceSrc() { return exprSrc(currentExpr()); }
  function hideDialog() {
    if (sayTimer) { clearInterval(sayTimer); sayTimer = null; }
    sayFull = ''; sayPages = []; sayPageIdx = 0;
    var dlg = $('dialog');
    if (dlg) dlg.hidden = true;
    var ap = $('app');
    if (ap && ap.classList) ap.classList.remove('dlg-open');
    var t = $('dlgText');
    if (t) t.textContent = '';
  }
  function showSayPage() {
    var t = $('dlgText');
    if (!t) return;
    var dlg = $('dialog');
    if (dlg) {
      dlg.hidden = false;
      if (dlg.classList) { dlg.classList.remove('intro'); dlg.classList.remove('gone'); }
      var ap = $('app');
      if (ap && ap.classList) ap.classList.add('dlg-open');
      if ($('btnSkipGuide')) $('btnSkipGuide').hidden = true;
      stageTipOn = false;
    }
    if ($('dlgName')) $('dlgName').textContent = sayWho || (S ? S.name : '세라');
    /* 말풍선 높이만큼 전신 일러스트를 위로 — 치마 밑단·구두가 가려지지 않게 */
    try {
      var ap2 = $('app');
      if (ap2 && dlg) {
        var dh = Math.round((dlg.offsetHeight || 148) - 6);
        ap2.style.setProperty('--dlg-h', dh + 'px');
      }
    } catch (eD) {}
    var face = $('dlgFace');
    if (face) { var src = dlgFaceSrc(); if (src && face.getAttribute('src') !== src) face.setAttribute('src', src); }
    if (sayTimer) { clearInterval(sayTimer); sayTimer = null; }
    sayFull = sayPages[sayPageIdx] || '';
    /* 영문 모드에서는 완성문을 먼저 번역한 뒤 그 글자를 한 자씩 찍는다.
       (한국어 조각을 번역하며 찍으면 'Dad, 저녁이다! Today…' 처럼 섞인다) */
    sayShown = (window.RG_I18N && RG_I18N.isEn) ? RG_I18N.t(sayFull) : sayFull;
    t.textContent = '';
    var i = 0;
    var step = function () {
      i += 2;
      t.textContent = sayShown.slice(0, i);
      if (i >= sayShown.length) {
        if (sayTimer) { clearInterval(sayTimer); sayTimer = null; }
        var nx = $('dlgNext');
        if (nx) { nx.hidden = false; nx.textContent = sayPageIdx < sayPages.length - 1 ? '다음 터치 ▼' : '닫기 터치 ✕'; }
      }
      /* 2026-12-23 — 타이핑 중에도 마지막 줄이 잘려 보이지 않게 아래로 따라 스크롤 */
      try { if (dlg && dlg.scrollHeight > dlg.clientHeight + 1) dlg.scrollTop = dlg.scrollHeight; } catch (eSc) {}
    };
    if ($('dlgNext')) { $('dlgNext').hidden = false; $('dlgNext').textContent = '터치하면 전체 표시 ▼'; }
    step();
    /* 2026-12-23 — 영문 번역문이 한글 원문보다 길 때 글자 수가 모자라 문장이 잘리던 문제: 표시 길이 기준으로 찍는다 */
    if (i < sayShown.length) sayTimer = setInterval(step, 20);
  }
  /* ---------------- 대화 순서 지키기 ----------------
     대화창이 떠 있는 동안 다른 연출(인사·제안·드라마·라이벌 조우)이 끼어들면
     읽던 문장이 갑자기 바뀌어 '깨진' 것처럼 보인다. 그런 연출은 창이 닫힌 뒤로 미룬다. */
  var dlgWait = [], sayOnDone = null;
  function dialogOpen() { var d = $('dialog'); return !!(d && !d.hidden); }
  function sheetUp() { var s2 = $('sheetWrap'); return !!(s2 && !s2.hidden); }
  function afterDialog(fn) {
    if (typeof fn !== 'function') return false;
    if (dialogOpen()) { dlgWait.push(fn); return true; }
    return false;
  }
  function flushDialogWait() {
    if (!dlgWait.length) return;
    var q = dlgWait; dlgWait = [];
    var i = 0;
    var step = function () {
      if (i >= q.length) return;
      var fn = q[i];
      /* 그사이 새 대화나 시트가 떠 있으면 순서를 양보하고 기다린다 */
      if (dialogOpen() || sheetUp()) { dlgWait = q.slice(i).concat(dlgWait); return; }
      i++;
      try { fn(); } catch (e) {}
      if (i < q.length) after(700, step);
    };
    after(160, step);
  }
  /* 인사·제안처럼 '끼어들면 안 되는' 연출은 대화·시트·한 달 실행이 모두 끝난 뒤로 */
  var idleWait = [];
  function busyForAmbient() {
    if (dialogOpen() || sheetUp() || batch) return true;
    var l = $('endingLayer'); if (l && !l.hidden) return true;
    return false;
  }
  function afterIdle(fn) {
    if (typeof fn !== 'function') return false;
    if (busyForAmbient()) { idleWait.push(fn); return true; }
    return false;
  }
  function flushIdle(fn) {
    if (!idleWait.length) return;
    var q = idleWait; idleWait = [];
    var i = 0;
    var step = function () {
      if (i >= q.length) return;
      if (busyForAmbient()) { idleWait = q.slice(i).concat(idleWait); return; }
      i++;
      try { q[i - 1](); } catch (e) {}
      if (i < q.length) after(800, step);
    };
    after(240, step);
  }

  function say(text, who, onDone) {
    if (!$('dlgText')) return;
    if (focusUI) setFocus(false);
    sayOnDone = (typeof onDone === 'function') ? onDone : null;
    sayWho = who || '';
    var exSay = exprForText(text);
    if (exSay && (!who || (S && who === S.name))) setExpr(exSay, 3800);
    sayPages = String(text).split(/\n\s*\n/).filter(function (x) { return x.trim(); });
    if (!sayPages.length) sayPages = [String(text)];
    sayPageIdx = 0;
    showSayPage();
  }
  function advanceSay() {
    /* 진행은 click 한 곳에서만 받으므로 시간차 차단은 두지 않는다.
       (빠른 연속 터치가 씹혀 창이 안 사라지는 문제 방지) */
    var dlg = $('dialog');
    if (!dlg || dlg.hidden) return false;
    if (stageTipOn) return hideIntro();
    if (sayTimer) { /* 타이핑 중이면 먼저 전체 표시 */
      clearInterval(sayTimer); sayTimer = null;
      var t = $('dlgText');
      if (t) t.textContent = sayShown || sayFull;
      var nx = $('dlgNext');
      if (nx) { nx.hidden = false; nx.textContent = sayPageIdx < sayPages.length - 1 ? '다음 터치 ▼' : '닫기 터치 ✕'; }
      return true;
    }
    if (sayPageIdx < sayPages.length - 1) {
      sayPageIdx++;
      showSayPage();
      return true;
    }
    hideDialog();
    var dcb = sayOnDone; sayOnDone = null;
    if (dcb) after(60, dcb);
    flushDialogWait();
    flushIdle();
    if (S && !S.ended && fun().pending.length) pumpFunSoon();
    return true;
  }
  function skipSay() { advanceSay(); }
  function bindDialogTap() {
    var dlg = $('dialog');
    if (!dlg || dlg.dataset.tapBound) return;
    dlg.dataset.tapBound = '1';
    /* 터치 한 번 = 대사 한 단계. pointerdown과 click이 겹쳐 두 단계씩
       넘어가거나, 중복 방지 시간차에 걸려 안 넘어가는 일이 없게 click에서만 진행한다. */
    dlg.addEventListener('pointerdown', function (e) { e.stopPropagation(); });
    dlg.addEventListener('click', function (e) {
      e.stopPropagation();
      advanceSay();
    });
    dlg.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ' || e.key === 'Spacebar') {
        e.preventDefault();
        e.stopPropagation();
        advanceSay();
      }
    });
  }

  /* a short guide bar at the bottom of the stage — never covers her face,
     and one tap anywhere on the stage folds it away */
  function sayIntro(kicker, body, tip) {
    var dlg = $('dialog');
    if (!dlg) return;
    if (sayTimer) { clearInterval(sayTimer); sayTimer = null; }
    sayFull = '';
    dlg.hidden = false;
    if (dlg.classList) { dlg.classList.remove('gone'); dlg.classList.add('intro'); }
    if ($('dlgName')) $('dlgName').textContent = kicker || '안내';
    var face0 = $('dlgFace');
    if (face0) { var src0 = dlgFaceSrc(); if (src0) face0.setAttribute('src', src0); }
    var t = $('dlgText');
    if (t) t.innerHTML = body + (tip ? '<span class="dlg-tip">' + tip + '</span>' : '');
    if ($('dlgNext')) $('dlgNext').hidden = true;
    if ($('btnSkipGuide')) $('btnSkipGuide').hidden = false;
    stageTipOn = true;
    bindGuideTap();
  }
  /* the guide bar really leaves the screen: it is hidden, not just restyled */
  function hideIntro() {
    var dlg = $('dialog');
    if (!dlg || !stageTipOn) return false;
    if (dlg.classList) { dlg.classList.remove('intro'); dlg.classList.add('gone'); }
    dlg.hidden = true;
    if ($('btnSkipGuide')) $('btnSkipGuide').hidden = true;
    var t = $('dlgText');
    if (t) t.innerHTML = '';
    if ($('dlgName')) $('dlgName').textContent = S ? S.name : '세라';
    stageTipOn = false;
    return true;
  }
  var stageTipOn = false;

  /* while the guide bar is up, ANY touch anywhere on the screen folds it away.
     capture phase, so no overlay or stopped propagation can swallow the tap. */
  var guideTapBound = false;
  function bindGuideTap() {
    if (guideTapBound) return;
    guideTapBound = true;
    var kill = function () { if (stageTipOn) hideIntro(); };
    document.addEventListener('pointerdown', kill, true);
    document.addEventListener('touchstart', kill, true);
    document.addEventListener('click', kill, true);
  }

  /* ---------------- 화면 집중 모드 (HUD · 대사 바 접기) ---------------- */
  var focusUI = false;
  function setFocus(on) {
    var app = $('app');
    if (!app) return;
    focusUI = !!on;
    if (app.classList) app.classList.toggle('focus-ui', focusUI);
    var chip = $('uiChip');
    if (chip) chip.hidden = !focusUI;
    if (!focusUI && $('chipStage')) $('chipStage').hidden = false;
    sfx.click();
  }
  function isOnDialog(el) {
    while (el) { if (el.id === 'dialog') return true; el = el.parentNode; }
    return false;
  }
  function isOnGirl(e) {
    var w = $('girlWrap');
    if (!w || !w.getBoundingClientRect) return false;
    var r = w.getBoundingClientRect();
    if (!r || !r.width) return false;
    var x = e.clientX, y = e.clientY;
    if (x == null || y == null) return false;
    return x >= r.left - 6 && x <= r.right + 6 && y >= r.top - 4 && y <= r.bottom + 4;
  }
  function onStageTap(e) {
    if (!S) return;
    if (hideIntro()) return;
    if (e.target && e.target.id === 'btnFullView') return;
    if (isOnDialog(e.target)) { advanceSay(); return; }
    var dlg = $('dialog');
    if (dlg && !dlg.hidden) { advanceSay(); return; }
    /* 대사창이 닫혀 있을 때 딸을 톡 치면 표정·몸짓으로 반응한다 */
    if (isOnGirl(e) && MOTION) { MOTION.pat(e); return; }
    if (focusUI) { setFocus(false); return; }
  }

  /* ---------------- effects ---------------- */
  function roll(spec) {
    var out = {};
    for (var k in spec) {
      var v = spec[k];
      out[k] = Array.isArray(v) ? rnd(v[0], v[1]) : v;
    }
    return out;
  }
  function applyFx(fx, opt) {
    opt = opt || {};
    var changed = [];
    var _goldTouched = false;
    for (var k in fx) {
      var v = fx[k];
      if (!v) { changed.push({ k: k, v: 0 }); continue; }
      if (k === 'gold') {
        var before0 = S.gold;
        S.gold = Math.max(0, S.gold + v);
        changed.push({ k: 'gold', v: S.gold - before0 });
        if (S.gold !== before0) _goldTouched = true;
      } else if (k === 'fame') {
        S.fame = Math.max(0, Math.min(20, S.fame + v));
        changed.push({ k: 'fame', v: v });
      } else if (k === 'stress') {
        var before = S.st.stress;
        S.st.stress = clamp(S.st.stress + v, 0, 100);
        changed.push({ k: 'stress', v: round1(S.st.stress - before) });
      } else if (LABEL[k]) {
        var old = S.st[k] || 0;
        var add = v;
        /* 2026-12-23 밸런스 2차: 나이대마다 완만한 성장 한계(소프트 상한)를 둔다.
           어린 시절엔 천천히, 나이가 들며 한계가 올라가 마지막 해에 ~1,000에 닿는다.
           (한 스탯 몰빵으로 11세 100 돌파·후반 999·경연 점수 폭주가 나오던 문제) */
        if (v > 0) {
          var _ageC = STAT_CEIL[Math.max(10, Math.min(18, S.age || 10))] || 900;
          var _soft = clamp((_ageC - old) / Math.max(40, _ageC - 40), 0.05, 1);
          add = v * _soft;
        }
        S.st[k] = clamp(old + add, 0, 999);
        changed.push({ k: k, v: round1(S.st[k] - old) });
      }
    }
    /* 2026-12-23 — 골드 변화는 화면에 바로 반영(경연 상금·진로 선물·모험 보상 지연 제거) */
    if (_goldTouched) { try { renderTop(); } catch (eRT) {} }
    return changed;
  }
  function fxSummary(fx) {
    var parts = [];
    for (var k in fx) {
      var v = fx[k];
      if (!v) continue;
      if (k === 'gold') parts.push((v > 0 ? '+' : '') + fmt(v) + 'G');
      else if (k === 'fame') parts.push('명성 ' + (v > 0 ? '+' : '') + v);
      else if (k === 'stress') parts.push('피로 ' + (v > 0 ? '+' : '') + v);
      else parts.push(LABEL[k] + ' ' + (v > 0 ? '+' : '') + v);
    }
    return parts.join(' · ');
  }
  function floatList(fx) {
    var out = [];
    for (var k in fx) {
      if (!fx[k]) continue;
      if (k === 'gold') out.push({ t: (fx[k] > 0 ? '+' : '') + fmt(fx[k]) + ' G', minus: fx[k] < 0 });
      else if (k === 'stress') out.push({ t: '피로 ' + (fx[k] > 0 ? '+' : '') + fx[k], minus: fx[k] > 0 });
      else if (k === 'fame') out.push({ t: '명성 +' + fx[k] });
      else out.push({ t: LABEL[k] + ' ' + (fx[k] > 0 ? '+' : '') + fx[k], minus: fx[k] < 0 });
    }
    return out;
  }

  function affMult() {
    if (S.aff >= 85) return 1.15;
    if (S.aff >= 65) return 1.07;
    if (S.aff <= 20) return 0.9;
    return 1;
  }
  function scaled(fx) {
    var out = {}, m = affMult();
    for (var k in fx) {
      var v = fx[k];
      if (k === 'stress' || k === 'gold') out[k] = Math.round(v);
      else out[k] = Math.round(v * m);
    }
    return out;
  }

  /* ---- equipment / body bonuses (read by the shop module too) ---- */
  function equipBonus() {
    var out = {};
    if (window.RG_SHOP && RG_SHOP.bonus) {
      try { var b = RG_SHOP.bonus(); for (var k in b) out[k] = (out[k] || 0) + b[k]; } catch (e) {}
    }
    if (window.RG_EXPLORE && RG_EXPLORE.bonus) {
      try { var e2 = RG_EXPLORE.bonus(); for (var k2 in e2) out[k2] = (out[k2] || 0) + e2[k2]; } catch (e3) {}
    }
    if (window.RG_PET && RG_PET.bonus) {
      try { var p2 = RG_PET.bonus(); for (var k3 in p2) out[k3] = (out[k3] || 0) + p2[k3]; } catch (e4) {}
    }
    return out;
  }
  function bodyBonus() {
    var sh = shapeOf(S && S.body);
    return sh.fx;
  }
  function totalBonus(k) {
    var b = equipBonus(), e = b[k] || 0;
    var bb = bodyBonus();
    return e + (bb[k] || 0);
  }
  function nightCount() {
    var j = S.jobCnt || {};
    return (j.bartender || 0) + (j.dealer || 0);
  }
  function clearCount() {
    var n = 0, c = S.cleared || {};
    for (var k in c) if (c[k]) n++;
    return n;
  }
  function statView() {
    var v = {};
    for (var k in S.st) v[k] = S.st[k] + totalBonus(k);
    var vb = (S.village && S.village.bonus) || {};
    for (var bk in vb) if (v[bk] != null) v[bk] += vb[bk];
    v.ill = S.ill || 0;
    v.sickFinal = (S.flags && S.flags.sickFinal) ? 1 : 0;
    v.gold = S.gold;
    v.fame = S.fame;
    v.aff = S.aff;
    v.audienceLv = S.audienceLv || 0;
    v.prince = S.prince || 0;
    v.night = nightCount();
    v.clears = clearCount();
    v.rumor = S.rumor || 0;
    v.bondLea = bondOf('lea'); v.bondKailyn = bondOf('kailyn'); v.bondLuna = bondOf('luna');
    var dn = (S.village && S.village.den) || {};
    v.denRep = dn.rep || 0; v.denNet = dn.net || 0; v.denHands = dn.hands || 0;
    v.denWins = dn.wins || 0; v.denBestStreak = dn.bestStreak || 0; v.denChips = dn.chips || 0;
    v.festWins = 0; v.festPodiums = 0;
    Object.keys(S.fest || {}).forEach(function (k) {
      var fr = S.fest[k];
      if (fr && fr.rank === 1) v.festWins++;
      if (fr && fr.rank <= 2) v.festPodiums++;
    });
    v.villageFame = (S.village && S.village.fame) || 0;
    v.npcBest = 0;
    Object.keys((S.village && S.village.npc) || {}).forEach(function (k) {
      v.npcBest = Math.max(v.npcBest, S.village.npc[k] || 0);
    });
    return v;
  }

  /* ---- class / job progression ---- */
  function classCntOf(id) { return (S.classCnt && S.classCnt[id]) || 0; }
  function classLvOf(id) {
    var c = classCntOf(id);
    if (c >= CLASS_LV[2].cnt) return 3;
    if (c >= CLASS_LV[1].cnt) return 2;
    return 1;
  }
  function classCostOf(item) {
    var lv = classLvOf(item.id), m = CLASS_LV[lv - 1].cost;
    var base = item.cost ? Math.round(item.cost * m) : (lv - 1) * 12;
    return Math.max(0, Math.round(base * dnum('cost') * 1.12));
  }
  function classNextOf(id) {
    var lv = classLvOf(id), cnt = classCntOf(id);
    if (lv >= 3) return null;
    return { need: CLASS_LV[lv].cnt - cnt, to: CLASS_LV[lv].n };
  }
  function jobRepOf(id) { return Math.min(5, Math.floor(((S.jobCnt && S.jobCnt[id]) || 0) / 3)); }
  function jobPayMul(id) { return 0.9 + jobRepOf(id) * 0.16; }

  /* ================= monthly plan (상순·중순·하순) ================= */
  var planEditSlot = null;

  function actDef(kind, id) {
    var list = kind === 'class' ? CLASSES : (kind === 'job' ? JOBS : (kind === 'rest' ? RESTS : null));
    if (!list) return null;
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return null;
  }
  function specOf(k, id) { return { k: k, id: id }; }
  function planGet(slot) {
    if (!S.plan || typeof S.plan !== 'object') S.plan = {};
    var sp = S.plan[slot];
    if (!sp || !sp.k || !sp.id) return null;
    if (!actDef(sp.k, sp.id)) return null;
    return sp;
  }
  function planItem(sp) {
    if (!sp) return null;
    if (sp.k === 'rest' && sp.id === 'vacation') return vacationItem();
    return actDef(sp.k, sp.id);
  }
  function planSet(slot, kind, id) {
    if (!S.plan || typeof S.plan !== 'object') S.plan = {};
    S.plan[slot] = { k: kind, id: id };
    try { save(); } catch (ePS) {}   /* 2026-12-23 — 편성 중인 계획도 즉시 저장(새로고침 후 복원) */
  }
  function planDel(slot) { if (S.plan) { try { delete S.plan[slot]; } catch (e) { S.plan[slot] = null; } } }
  function planMark(slot, sp) {
    if (!S.planUsed || typeof S.planUsed !== 'object') S.planUsed = {};
    S.planUsed[slot] = sp ? { k: sp.k, id: sp.id } : { k: 'other', id: '' };
  }
  function planRemain() { var a = []; for (var i = S.slot; i < 3; i++) a.push(i); return a; }

  function specCost(sp) {
    var it = planItem(sp);
    if (!it) return 0;
    if (sp.k === 'class') return classCostOf(it);
    return it.cost || 0;
  }
  /* expected gain of one planned slot (no dice, average of the range) */
  function specEst(sp) {
    var it = planItem(sp), out = { cost: specCost(sp), payLo: 0, payHi: 0, fx: {} };
    if (!it) return out;
    if (sp.k === 'job' && it.pay) {
      out.payLo = Math.round(it.pay[0] * jobPayMul(it.id));
      out.payHi = Math.round(it.pay[1] * jobPayMul(it.id));
    }
    var lv = sp.k === 'class' ? classLvOf(it.id) : 1;
    var mul = sp.k === 'class' ? CLASS_LV[lv - 1].fx : 1;
    var stMul = sp.k === 'class' ? (1 + CLASS_LV[lv - 1].stress) : 1;
    var am = affMult();
    var src = it.fx || {};
    for (var k in src) {
      var v = src[k], avg = Array.isArray(v) ? (v[0] + v[1]) / 2 : v;
      if (k === 'stress') out.fx.stress = (out.fx.stress || 0) + Math.round(avg * stMul);
      else out.fx[k] = (out.fx[k] || 0) + Math.round(avg * mul * am);
    }
    return out;
  }
  function planTotals() {
    var rem = planRemain(), t = { cost: 0, payLo: 0, payHi: 0, fx: {}, filled: 0, n: rem.length };
    for (var i = 0; i < rem.length; i++) {
      var sp = planGet(rem[i]);
      if (!sp) continue;
      t.filled++;
      var e = specEst(sp);
      t.cost += e.cost; t.payLo += e.payLo; t.payHi += e.payHi;
      for (var k in e.fx) t.fx[k] = (t.fx[k] || 0) + e.fx[k];
    }
    return t;
  }

  /* what a job/class needs before it can be taken */
  function reqProblem(kind, item) {
    var r = item && item.req;
    if (!r) return null;
    if (r.age && S.age < r.age) return r.age + '세부터 할 수 있습니다 (지금 ' + S.age + '세, ' + (r.age - S.age) + '년 남음)';
    var map = { grace: '기품', int: '지력', charm: '매력', str: '근력', hp: '체력', moral: '도덕성', art: '예술성', sense: '감수성', faith: '신앙심' };
    for (var k in map) {
      if (r[k] && (S.st[k] || 0) < r[k]) return JW(map[k], '이') + ' ' + (r[k] - Math.round(S.st[k] || 0)) + ' 모자랍니다 (지금 ' + Math.round(S.st[k] || 0) + ' / 필요 ' + r[k] + ')';
    }
    return null;
  }
  /* remember what was actually done, for the chat */
  function noteAct(res) {
    if (!S.recent) S.recent = [];
    S.recent.push({
      n: res.item.n, ico: res.item.ico || '·', kind: res.kind, tier: res.tier,
      tierName: res.tierName || '', month: S.month, slot: S.slot, age: S.age
    });
    if (S.recent.length > 14) S.recent = S.recent.slice(-14);
  }

  /* ---- activity outcome tiers ---- */
  var TIER = {
    great: { n: '대성공', fx: 1.6, pay: 1.32, stress: 1.15, cls: 'great' },
    good: { n: '성공', fx: 1.1, pay: 1.06, stress: 1.0, cls: 'good' },
    plain: { n: '보통', fx: 0.9, pay: 0.82, stress: 0.9, cls: 'plain' },
    fail: { n: '실패', fx: 0.35, pay: 0.3, stress: 1.5, cls: 'fail' }
  };
  function pickTier(kind) {
    var r = Math.random();
    var luck = 0;
    if (S.aff >= 70) luck += 0.05;
    if (S.st.stress < 30) luck += 0.04;
    if (S.st.stress > 80) luck -= 0.06;
    if ((S.streak || 0) >= 3) luck -= 0.08;
    else if ((S.streak || 0) >= 2) luck -= 0.03;
    if (kind === 'rest') return r < 0.45 ? 'great' : 'good';
    if (r < 0.12 + luck) return 'great';
    if (r < 0.62 + luck) return 'good';
    if (r < 0.90 + luck) return 'plain';
    return 'fail';
  }

  /* ---------------- core actions ---------------- */
  function blockedByIllness() {
    if (S.ill > 0) {
      toast('몸져누워 있습니다. 병원에 가거나 휴식이 필요합니다.');
      setExpr('sick', 5200);
      say('이불 속에서 일어나지 못한다. 머리가 무겁다…');
      return true;
    }
    return false;
  }

  /* roll one activity into a result the scene can perform */
  function rollActivity(kind, item) {
    var tier = pickTier(kind);
    /* 컨디션 대성공: 피로가 낮고 친밀도가 높으면 한 번 더 터진다 */
    var promoted = false;
    if (tier !== 'great' && kind !== 'rest' && !item.night) {
      var ch = 0;
      if (S.st.stress <= 20 && (S.aff || 0) >= 40) ch = 0.10;
      if (S.st.stress <= 25 && (S.aff || 0) >= 60) ch = Math.max(ch, 0.18);
      if (S.st.stress <= 12 && (S.aff || 0) >= 80) ch = Math.max(ch, 0.30);
      if (ch && Math.random() < ch) { tier = 'great'; promoted = true; }
    }
    var t = TIER[tier];
    var lv = kind === 'class' ? classLvOf(item.id) : 1;
    var lvFx = kind === 'class' ? CLASS_LV[lv - 1].fx : 1;
    var lvStress = kind === 'class' ? CLASS_LV[lv - 1].stress : 0;
    var base = scaled(roll(item.fx || {}));
    var streak = S.streak || 0;
    var over = streak >= 2 ? (streak >= 3 ? 1.34 : 1.16) : 1;
    var eff = kind === 'class' ? classEff(item.id) : 1;
    var fx = {};
    for (var k in base) {
      if (k === 'stress') fx.stress = Math.round(base.stress * (1 + lvStress) * t.stress * dnum('stress') * 1.08 * over);
      else fx[k] = Math.round(base[k] * lvFx * t.fx * eff * (k === 'hp' && item.id === 'onsen' ? 1 : 1));
    }
    if (promoted) {
      for (var pk in fx) {
        if (pk === 'stress' || pk === 'gold') continue;
        fx[pk] = Math.round((fx[pk] || 0) * 1.5);
      }
    }
    if (tier === 'fail') fx.stress = (fx.stress || 0) + 5;
    var pay = 0;
    if (kind === 'job') {
      pay = Math.round(rnd(item.pay[0], item.pay[1]) * jobPayMul(item.id) * t.pay * dnum('pay') * originPay());
      fx.gold = (fx.gold || 0) + pay;
      if (S.fame < 8 && (tier === 'great' || jobRepOf(item.id) >= 4) && Math.random() < 0.16) fx.fame = 1;
    }
    /* 밤일: 보수는 높지만 한 번씩 사고가 난다 */
    var risk = '';
    if (item.night) {
      if (Math.random() < 0.24) {
        var cut = Math.round(pay * (0.45 + Math.random() * 0.25));
        pay -= cut;
        fx.gold = Math.max(0, (fx.gold || 0) - cut);
        fx.stress = (fx.stress || 0) + 4;
        S.rumor = Math.min(9, (S.rumor || 0) + 1);
        risk = (S.rumor >= 3)
          ? '단속이 들어왔다. 잔금 ' + fmt(cut) + 'G를 뜯기고, 소문이 조금 번졌다.'
          : '취한 손님과 실랑이가 붙었다. ' + fmt(cut) + 'G를 손해 봤다.';
        if (S.rumor >= 5 && S.fame > 0 && Math.random() < 0.5) fx.fame = -1;
      } else if (tier === 'great') {
        risk = '밤의 손님들이 그녀의 이름을 기억했다. 팁이 두둑했다.';
      }
    }
    if (promoted && pay) { var bonusPay = Math.round(pay * 0.4); pay += bonusPay; fx.gold = (fx.gold || 0) + bonusPay; }
    var line = (item.seasonLines && item.seasonLines[season().key]) || pick(item.lines || ['...']);
    var gradeLine = item.grade ? item.grade[lv - 1] : null;
    var react = {
      great: ['완벽했다. 손끝까지 뜻대로 움직였다.', '오늘은 무언가가 달랐다. 스스로도 알았다.', '숨을 고르는 순간, 벽이 하나 넘어갔다.'],
      good: ['무난하게 해냈다. 나쁘지 않은 하루.', '한 걸음 나아갔다. 그걸로 충분했다.', '해낼 만한 일이었다. 손에 감각이 남았다.'],
      plain: ['몸이 무거웠다. 절반쯤에서 멈췄다.', '집중이 흩어졌다. 겨우 끝까지 갔다.', '오늘은 잘 풀리지 않았다.'],
      fail: ['결국 손을 놓았다. 눈물이 날 것 같았다.', '실수를 되풀이했다. 스승이 한숨을 쉬었다.', '아무것도 남지 않은 하루였다.']
    }[tier];
    return {
      kind: kind, item: item, tier: tier, tierName: t.n, tierCls: t.cls, fx: fx, pay: pay,
      act: item.act || null, track: item.track || null, nightRisk: risk,
      level: lv, levelName: CLASS_LV[lv - 1].n, line: line, gradeLine: gradeLine,
      reactLine: pick(react)
    };
  }

  /* ================= 장면 실행 (안전) =================
     2026-12-14 수정: 장면 플레이어가 둘로 나뉘었다.
       · RG_SCENE     — scenes.js: steps 가 있는 '장면 스펙'(별지기·신전 기도·마을 컷신)
       · RG_ACT_SCENE — scene.js: 스케줄 활동 결과(res)를 #sceneLayer 에서 재생
     예전에는 둘 다 window.RG_SCENE 이라 나중에 로드되는 scenes.js 가 활동 플레이어를 덮어썼고,
     활동 결과에는 steps 가 없어 RG_SCENE.play 가 false 를 돌려주면서 '모두 보기'와
     '빠른 진행'이 모두 장면 스킵처럼 넘어갔다. 이제는 종류별로 갈라 부르고,
     어느 쪽이 실패해도 반드시 cb() 가 불린다. */
  function playScene(res, cb) {
    var done = false;
    function go() { if (done) return; done = true; try { cb && cb(); } catch (e) {} }
    try { closeSheet(); } catch (e) {}
    if (!res) { go(); return; }
    if (settings.sceneMode === 'skip') { go(); return; }        /* 결과 요약으로 바로 */
    /* 1) 장면 스펙(steps) → 마을 컷신 플레이어 */
    if (res.steps && res.steps.length) {
      try {
        if (window.RG_SCENE && typeof RG_SCENE.play === 'function' && RG_SCENE.play(res, go) === true) return;
      } catch (e) {}
      go(); return;
    }
    /* 2) 활동 결과 → 활동 장면 플레이어 (all 은 정상 속도, fast 는 빠른 진행 속도) */
    try {
      if (window.RG_ACT_SCENE && typeof RG_ACT_SCENE.play === 'function' && RG_ACT_SCENE.play(res, go) === true) return;
    } catch (e) {}
    go();
  }

  function commitActivity(res) {
    /* 활동을 적용하기 전 값을 남겨 두면, 상태창이 이번 달에 오르거나 내린 폭을 화살표로 보여 준다 */
    try {
      var mkNow = S.age * 12 + S.month;
      if (statMonthKey !== mkNow) { statMonthKey = mkNow; statBase = snapStats(); }
    } catch (e) {}
    var item = res.item, kind = res.kind;
    if (kind === 'class') {
      S.classCnt[item.id] = classCntOf(item.id) + 1;
      var newLv = classLvOf(item.id);
      if (newLv > res.level) after(120, function () { toast(item.n + ' ' + CLASS_LV[newLv - 1].n + '으로 올랐습니다!'); });
      if (item.id === 'sword' || item.id === 'farm') bumpWeight(0.16);
    }
    if (kind === 'job') {
      S.jobCnt[item.id] = ((S.jobCnt && S.jobCnt[item.id]) || 0) + 1;
      if (item.night) S.nightShifts = (S.nightShifts || 0) + 1;
      var r = jobRepOf(item.id);
      if (r > Math.floor((S.jobCnt[item.id] - 1) / 3)) after(120, function () { toast('일솜씨 평가가 올랐습니다 (★' + r + ')'); });
    }
    if (kind === 'rest') {
      S.streak = 0;
      if (item.trip) {
        S.vac = item.id; bumpWeight(-0.12);
        if (item.id === 'onsen') { S.ill = 0; }
        else if (S.ill > 0) S.ill = Math.max(0, S.ill - 1);
      } else {
        bumpWeight(-0.06);
        if (S.ill > 0) S.ill = Math.max(0, S.ill - 1);
      }
    } else {
      S.streak = (S.streak || 0) + 1;
    }
    applyFx(res.fx);
    noteAct(res);
    /* 스케줄 결과 표정: 수업은 집중·결의, 알바는 힘듦, 대성공은 활짝, 실패는 뾰로통 */
    var exAct = S.ill > 0 ? 'sick'
      : res.tier === 'great' ? 'laugh'
      : res.tier === 'fail' ? 'pout'
      : kind === 'job' ? 'tired'
      : kind === 'class' ? 'determined'
      : kind === 'rest' ? 'smile' : 'smile';
    if (S.ill <= 0 && S.st.stress >= 78 && res.tier !== 'great') exAct = 'tired';
    setExpr(exAct, 4600);
    if (res.tier === 'great') after(320, function () { voice('great'); });
    if (item.night) after(200, function () { voice('night'); });
    if (S.st.stress >= 85) after(1200, function () { voice('tired'); });
    return res.fx;
  }

  function bumpWeight(d) {
    if (!S.body) S.body = defaultBody(S.age, S.month, S.slot);
    S.body.w = round1(clamp(S.body.w + d, idealWeight(S.body.h) * 0.75, idealWeight(S.body.h) * 1.4));
  }

  function doActivity(kind, id) {
    if (S.ended) return;
    var item = null;
    var list = kind === 'class' ? CLASSES : (kind === 'job' ? JOBS : RESTS);
    list.forEach(function (x) { if (x.id === id) item = x; });
    if (!item) return;
    if (kind === 'rest' && id === 'vacation') item = vacationItem();
    if (S.ill > 0 && kind !== 'rest') { blockedByIllness(); return; }

    var prob = kind === 'rest' ? null : reqProblem(kind, item);
    if (prob) { toast(prob); return; }
    var cost = kind === 'class' ? classCostOf(item) : (item.cost || 0);
    if (kind === 'rest' && id === 'vacation') cost = vacationItem().cost;
    if (cost && S.gold < cost) { toast('소지금이 부족합니다'); return; }
    if (cost) S.gold -= cost;

    var res = rollActivity(kind, item);
    res.cost = cost;
    closeSheet();

    playScene(res, function () { finishActivity(res); });
  }

  function finishActivity(res) {
    commitActivity(res);
    try { if (window.LIVING) LIVING.onActivity(res); } catch (lvE) {}
    floaters(floatList(res.fx));
    var head = res.item.n + ' · ' + (res.tierName || '');
    var tail = fxSummary(res.fx);
    say(head + '\n' + (tail ? tail : '아무 일도 없었다.'), S.name);
    advance();
    renderAll();
  }

  function vacationItem() {
    var v = VACATIONS[season().key] || VACATIONS.spring;
    return {
      id: 'vacation', n: v.n, ico: v.ico, cost: v.cost, scene: 'scene_rest', fx: v.fx,
      lines: v.lines, seasonLines: null, req: { age: 10 }, vac: season().key
    };
  }

  function doTalk(id) {
    if (S.ended) return;
    var t = null;
    TALKS.forEach(function (x) { if (x.id === id) t = x; });
    if (!t) return;
    if (t.gold && S.gold + t.gold < 0) { toast('용돈을 줄 만큼의 돈이 없습니다'); return; }
    if (S.talkSlot >= 3) { toast('오늘은 이미 충분히 이야기했습니다'); return; }

    var affGain = rnd(t.aff[0], t.aff[1]);
    affGain = Math.round(affGain * (S.aff >= 90 ? 0.4 : (S.aff >= 70 ? 0.7 : 1)));
    if (affGain === 0) affGain = S.aff >= 90 ? 0 : 1;
    S.aff = clamp(S.aff + affGain, 0, 100);

    var fx = roll(t.fx || {});
    if (S.talkSlot >= 2) { if (fx.stress) fx.stress = Math.round(fx.stress / 2); }
    if (t.gold) fx.gold = t.gold;
    applyFx(fx);
    S.talkSlot++;

    setExpr({ warm: 'smile', praise: 'shy', strict: 'pout', past: 'determined', pocket: 'surprise' }[t.id] || 'smile', 4200);
    say(pick(t.lines) + '\n\n' + (affGain > 0 ? '친밀도 +' + affGain : '조금 멀어진 것 같다') +
      (fxSummary(fx) ? ' · ' + fxSummary(fx) : ''));
    try { if (window.LIVING) LIVING.onTalk(t.id); } catch (lvE) {}
    if (t.id === 'praise') voice('praise');
    else if (t.id === 'scold' || t.id === 'strict') voice('scold');
    floaters([{ t: '친밀도 ' + (affGain >= 0 ? '+' : '') + affGain, minus: affGain < 0 }].concat(floatList(fx)));
    sfx.ok();
    closeSheet();
    renderAll();
    save();
  }

  function setDiet(id) {
    if (DIETS[id]) {
      S.diet = id;
      toast(DIETS[id].n + '으로 정했습니다');
      sfx.ok();
      closeSheet();
      renderAll();
      save();
    }
  }

  /* ---- royal audience ---- */
  function i18nPart(x) { try { return (window.RG_I18N && RG_I18N.t) ? RG_I18N.t(x) : x; } catch (e) { return x; } }
  function audienceProblems(a) {
    var out = [];
    if (S.audienceLv >= a.lv && a.lv < 3) out.push('이미 만난 자리입니다. 다음 단계 알현에 도전해 보세요');
    if (S.age < 12 && a.lv >= 2) out.push('12세부터 나아갈 수 있습니다 (지금 ' + S.age + '세)');
    if (a.req.grace && statView().grace < a.req.grace) out.push('기품이 ' + (a.req.grace - Math.round(statView().grace)) + ' 모자랍니다 (지금 ' + Math.round(statView().grace) + ' / 필요 ' + a.req.grace + ')');
    var vFameBonus = (S.village && S.village.fame >= 70) ? 2 : ((S.village && S.village.fame >= 30) ? 1 : 0);
    if (a.req.fame && S.fame + vFameBonus < a.req.fame) out.push('명성이 ' + (a.req.fame - S.fame - vFameBonus) + ' 모자랍니다 (지금 ' + S.fame + (vFameBonus ? ' + 마을 명성 보정 ' + vFameBonus : '') + ' / 필요 ' + a.req.fame + ')');
    if (a.req.etiquette && classLvOf('etiquette') < a.req.etiquette) out.push('예법 수업이 ' + CLASS_LV[a.req.etiquette - 1].n + ' 단계여야 합니다 (지금 ' + CLASS_LV[classLvOf('etiquette') - 1].n + ')');
    return out;
  }
  function audienceAvail(a) { return audienceProblems(a).length === 0; }
  function doAudience(id) {
    if (S.ended) return;
    var a = null;
    AUDIENCE.forEach(function (x) { if (x.id === id) a = x; });
    if (!a) return;
    if (blockedByIllness()) return;
    if (!audienceAvail(a)) { toast(audienceProblems(a).map(i18nPart).join(' · ')); return; }
    closeSheet();
    var fx = roll(a.fx);
    var res = {
      kind: 'audience', item: { id: a.id, n: a.n, ico: a.ico, scene: 'scene_court', lines: a.lines },
      tier: 'good', tierName: '성공', tierCls: 'good', fx: fx, pay: 0,
      level: 1, levelName: '', line: pick(a.lines), gradeLine: null,
      reactLine: '홀의 공기가 그녀의 인사를 따라 움직였다.'
    };
    playScene(res, function () { finishAudience(a, fx); });
  }
  function finishAudience(a, fx) {
    applyFx(fx);
    S.audience = (S.audience || 0) + 1;
    if (a.lv > (S.audienceLv || 0)) {
      S.audienceLv = a.lv;
      after(160, function () { toast('궁정 인맥이 넓어졌습니다 (알현 ' + a.lv + '단계)'); });
    }
    S.aff = clamp(S.aff + a.aff, 0, 100);
    floaters(floatList(fx));
    sfx.fanfare();
    after(350, function () { voice('audience'); });
    var famLine = originDef().royal
      ? '\n궁정의 늙은 시종이 그녀의 성을 듣고 잠시 멈춰 섰다. \"그 가문의 아이가 아직 있군요.\"'
      : '';
    say(a.n + '을 마치고 돌아왔다.' + famLine + '\n\n' + (fxSummary(fx) || '') + ' · 친밀도 +' + a.aff);
    advance();
    renderAll();
  }

  /* ---------------- turn flow ---------------- */
  /* the slot being left is finished: keep what was done there for the month strip */
  function markSlotDone() {
    if (!S.planUsed || typeof S.planUsed !== 'object') S.planUsed = {};
    if (!S.planUsed[S.slot]) S.planUsed[S.slot] = { k: 'other', id: '' };
    planDel(S.slot);
  }

  function advance() {
    if (demoOn() && S && S.demoDone) { save(); renderAll(); showDemoClear(); return; }
    var prevAge = S.age, prevMonth = S.month;
    try { if (window.EARLY && EARLY.onMonthEnd) EARLY.onMonthEnd(prevAge, prevMonth); } catch (ehE) {}
    markSlotDone();
    var d = DIETS[S.diet];
    if (d && d.cost) {
      /* 보유 식자재(낚시·텃밭)로 이번 순 식비를 아낀다 — 1~2개를 쓰고 그만큼 깎는다 */
      var fsave = { cut: 0, used: [] };
      try { fsave = (window.RG_LIFE && RG_LIFE.dietSave) ? RG_LIFE.dietSave(d.cost) : fsave; } catch (eFs) {}
      var pay = Math.max(0, d.cost - (fsave.cut || 0));
      if (S.gold >= pay) {
        S.gold -= pay; applyFx(roll(d.fx));
        if (fsave.cut > 0) toast('🥬 ' + fsave.used.join(' · ') + ' 으로 식비 ' + fsave.cut + 'G 를 아꼈습니다');
      } else { S.diet = 'normal'; toast('식비가 모자라 일반 식사로 바뀌었습니다'); }
    } else if (d) { applyFx(roll(d.fx)); }
    /* 생활비 — 나이가 들수록 조금씩 늘어난다 (골드 인플레이션 완화) */
    var living = 3 + Math.round(S.age * 0.8);
    if (S.gold >= living) S.gold -= living;

    /* body: height grows with the calendar, weight follows diet */
    if (!S.body) S.body = defaultBody(S.age, S.month, S.slot);
    var prevH = S.body.h;
    S.body.h = heightAt(S.age, S.month, S.slot);
    var drift = DIETS[S.diet] ? DIETS[S.diet].w : 0.12;
    S.body.w = round1(S.body.w + drift + (S.body.h - prevH) * 0.55);
    var ideal = idealWeight(S.body.h);
    S.body.w = round1(clamp(S.body.w, ideal * 0.72, ideal * 1.42));

    if (S.st.stress >= 72 && Math.random() < 0.5) S.st.grace = Math.max(0, S.st.grace - 1);
    if (S.ill > 0) {
      S.ill--;
      if (S.ill === 0) toast('병이 나았습니다');
    }
    if (Math.random() < 0.07 && !S.ended) {
      var ev = pick(EVENTS);
      var fx = roll(ev.fx);
      applyFx(fx);
      toast(ev.t + '  (' + fxSummary(fx) + ')');
      floaters(floatList(fx));
    }
    if (!batch && S.age >= 11 && S.turns - (fun().rivalLast || -99) >= 6 && Math.random() < 0.075 && !S.ended) {
      fun().rivalLast = S.turns;
      var _re = function () { rivalEncounter(); };
      if (!afterDialog(_re)) _re();
    } else if (batch && S.age >= 11 && S.turns - (fun().rivalLast || -99) >= 9 && Math.random() < 0.05 && !S.ended) {
      fun().rivalLast = S.turns;
      queueFun({ type: 'rival', key: 'r' + S.turns });
    } else if (!batch && !S.ended) dramaTick();

    S.talkSlot = 0;
    S.turns++;
    S.slot++;
    if (S.slot > 2) {
      S.slot = 0;
      S.month++;
      S.monthLog = [];
      /* keep the month that just ended as "last plan" and start the new month empty */
      if (S.planUsed && (S.planUsed[0] || S.planUsed[1] || S.planUsed[2])) {
        S.lastPlan = [S.planUsed[0] || null, S.planUsed[1] || null, S.planUsed[2] || null];
      }
      S.planUsed = {};
      S.plan = {};
      if (S.month > 12) {
        if (demoOn() && S.age >= 10) {
          /* 무료 1년 데모: 별력 1년(10세 1~12월)을 마치면 다음 해로 넘어가지 않고 DEMO CLEAR! 안내를 띄운다 */
          S.month = 12; S.slot = 2; S.demoDone = 1; batch = null; save(); renderAll(); showDemoClear(); return;
        }
        S.month = 1;
        S.age++;
        if (S.age === 13 || S.age === 16 || S.age === 18) {
          var upBand = S.age === 13 ? 'young12' : (S.age === 16 ? 'teen' : 'late');
          after(700, function () {
            if (!settings.muted && settings.voice !== false) speakLine('ageup', upBand);
          });
        }
        closeYear(S.age - 1);
        /* 18세 12월이 끝나면 바로 최종 엔딩 판정 — 다음 해로 넘어가지 않는다 */
        if (S.age > 18) { S.age = 18; S.month = 12; S.slot = 2; finishGame(); return; }
      }
    }

    if (S.ill === 0 && S.st.stress >= 82 && Math.random() < (S.st.stress - 76) / 34 * dnum('ill')) {
      S.ill = rnd(1, 2);
      if (S.age >= 18 && S.month >= 10) { S.flags = S.flags || {}; S.flags.sickFinal = 1; }
      sfx.hurt();
      setExpr('sick', 7000);
      toast('앓아누웠습니다! 병원에 데려가세요');
      after(600, function () { voice('sick'); });
    }

    try {
      if (window.EARLY && EARLY.onMonthStart && S.slot === 0 && (S.age !== prevAge || S.month !== prevMonth)) {
        EARLY.onMonthStart(S.age, S.month, prevAge, prevMonth);
      }
    } catch (ehE2) {}
    try {
      if (window.LIVING && S.slot === 0 && (S.age !== prevAge || S.month !== prevMonth)) {
        LIVING.onMonthStart(S.age, S.month, prevAge, prevMonth);
      }
    } catch (lvE) {}
    checkBirthday();
    funOnAdvance(prevAge, prevMonth);
    if (careerDue()) after(900, function () { if (careerDue()) { toast('💬 진로 이야기를 나누고 싶어 합니다 · 기록 > 진로'); } });
    save();
  }

  /* ================= 2차 확장: 라이벌 3인 ================= */
  var RIVALS = {
    lea: { id: 'lea', n: '레아 아르덴', img: 'rival.webp', field: '사교', stat: 'grace',
      tier: ['공작가의 외동딸, 또래 중 으뜸', '해마다 무대의 가장 높은 곳에 서는 영애', '왕국이 인정하는 라이벌, 늘 반 걸음 앞에서 기다린다'] },
    kailyn: { id: 'kailyn', n: '카일린 로웬', img: 'rival_martial.webp', field: '무술', stat: 'str',
      tier: ['변경 백작가의 둘째, 훈련장에서 자란 아이', '왕국 검술제를 휩쓴 붉은 머리', '성문 앞에서 그녀와 겨루어 본 자만 안다'] },
    luna: { id: 'luna', n: '루나 베스', img: 'rival_magic.webp', field: '마법', stat: 'int',
      tier: ['왕립 아카데미 수석, 안경 너머가 더 무섭다', '탑의 시험을 최연소로 통과한 학생', '별의 이름을 그녀보다 많이 외는 사람은 없다'] }
  };
  function rivalById(id) { return RIVALS[id] || RIVALS.lea; }
  function bondOf(id) { return (S.bond && S.bond[id]) || 0; }
  var BOND_GIFT = {
    lea: { n: '레아의 편지', fx: { grace: 2, charm: 1 }, line: '레아가 짧은 편지를 두고 갔다. "다음 무대는 양보하지 않아. 그 전에, 이건 받아 둬."' },
    kailyn: { n: '카일린의 붕대', fx: { str: 2, hp: 2 }, line: '카일린이 손목에 감아 준 붕대는 마지막 한 겹까지 깨끗했다. "전투에서 손부터 챙기는 거야."' },
    luna: { n: '루나의 수첩', fx: { int: 2, sense: 1 }, line: '루나가 아무 말 없이 수첩 한 권을 밀어 냈다. 첫 장에는 그녀의 이름과 별자리가 적혀 있었다.' }
  };
  function bondStage(id) {
    var v = (S.bond && S.bond[id]) || 0;
    if (v >= 70) return 3;
    if (v >= 45) return 2;
    if (v >= 20) return 1;
    if (v > -20) return 0;
    return -1;
  }
  var STAGE_NAME = { 3: '각별한 사이', 2: '깊은 신뢰', 1: '친구', 0: '견제', '-1': '앙숙' };
  function bondAdd(id, n) {
    if (!S.bond) S.bond = { lea: 0, kailyn: 0, luna: 0 };
    var before = bondStage(id);
    S.bond[id] = clamp((S.bond[id] || 0) + n, -100, 100);
    var after2 = bondStage(id);
    if (after2 > before && after2 >= 2) {
      var g = BOND_GIFT[id];
      if (g) {
        if (!S.bondGift) S.bondGift = {};
        if (!S.bondGift[id + after2]) {
          S.bondGift[id + after2] = true;
          applyFx(g.fx);
          after(420, function () {
            toast('🎁 ' + g.n + ' — ' + JW((rivalById(id) || {}).n, '과') + ' ' + STAGE_NAME[after2]);
            say(g.line + '\n\n' + fxSummary(g.fx));
          });
        }
      }
    }
    return S.bond[id];
  }
  function bondLabel(v) {
    if (v >= 60) return '절친';
    if (v >= 25) return '친구';
    if (v > -20) return '견제';
    if (v > -50) return '경쟁';
    return '앙숙';
  }
  /* 지금 가장 가까운 분야의 라이벌이 먼저 나타난다 */
  function rivalForNow() {
    var v = statView();
    var order = [['kailyn', v.str || 0], ['luna', (v.int || 0) + (v.sense || 0) * 0.4], ['lea', (v.grace || 0) + (v.charm || 0) * 0.5]];
    order.sort(function (a, b) { return b[1] - a[1]; });
    return rivalById(order[0][0]);
  }
  function festRival(kind) {
    if (kind === 'fight' || kind === 'duel') return rivalById('kailyn');
    if (kind === 'poem') return rivalById('lea');
    if (kind === 'art') return rivalById('lea');
    if (kind === 'beauty' || kind === 'ball') return rivalById('lea');
    return rivalForNow();
  }

  /* 라이벌과의 조우 — 선택지로 경쟁 / 우정 루트가 갈린다 */
  function rivalEncounter() {
    if (!S || S.ended) return;
    var r = rivalForNow();
    var b = bondOf(r.id);
    var tierIdx = S.age <= 12 ? 0 : (S.age <= 15 ? 1 : 2);
    var lines = {
      lea: ['무도회장 복도에서 마주쳤다. 부채를 접으며 이쪽을 보았다.', '마차 창을 열고 말을 걸어왔다. "다음 무대, 기대할게요."', '성문 앞에서 기다리고 있었다. "여기서 한 번, 같이 해볼래요?"'],
      kailyn: ['훈련장에서 마주쳤다. 목검이 어깨에 걸려 있었다. "한 판?"', '성벽 위에서 팔짱을 끼고 서 있었다. "그 검, 아직 안 부러졌어?"', '길거리에서 손을 들어 인사했다. 손바닥에 굳은살이 가득했다.'],
      luna: ['서고에서 마주쳤다. 안경 너머로 책을 내려다보았다.', '탑 계단에서 마주쳤다. 손끝에 작은 별이 떠 있었다. "읽어 봤어요?"', '광장에서 주문을 시험하다 말고 이쪽을 보았다. "한 번 겨뤄 볼래요?"']
    }[r.id];
    var head = r.n + ' · ' + r.field + ' 라이벌 (' + bondLabel(b) + ')';
    var h = '<div class="rival-note"><img src="' + r.img + '" alt="' + esc(r.n) + '"><div><b>' + esc(r.n) + ' · ' + r.field + ' 라이벌</b>' +
      '<span>' + r.tier[tierIdx] + '</span><span class="rv-sub">지금 사이 · ' + bondLabel(b) + ' (' + b + ')</span></div></div>';
    h += '<p class="sheet-note">' + esc(r.id ? pick(lines) : '') + '</p>';
    h += rowAct('⚔️', '1:1 대결을 받는다', '실력으로 겨룹니다. 이기면 명성과 골드, 지면 자극을 받습니다.<div style="margin-top:3px">경쟁 루트 · 사이가 조금 멀어집니다</div>', 'rival', r.id + ':duel', { btn: '대결' });
    h += rowAct('💬', '이야기를 나눈다', '짧은 장면이 펼쳐집니다. 선택에 따라 사이와 능력치가 달라집니다.', 'rival', r.id + ':talk', { btn: '대화' });
    h += rowAct('🎲', '미니게임으로 겨룬다', (r.id === 'kailyn' ? '검술 대련' : (r.id === 'luna' ? '룬 외우기' : '활쏘기')) + '으로 실력을 겨룹니다. 잘하면 사이가 가까워집니다.', 'rival', r.id + ':mini', { btn: '겨루기' });
    h += rowAct('🤝', '함께 훈련한다', '같이 땀을 흘립니다. 사이가 가까워지고 능력치가 오릅니다.<div style="margin-top:3px">우정 루트 · 절친이 되면 협력 이벤트가 열립니다</div>', 'rival', r.id + ':train', { btn: '훈련' });
    h += rowAct('👋', '웃으며 지나간다', '가볍게 인사하고 헤어집니다. 사이는 그대로입니다.', 'rival', r.id + ':pass', { btn: '지나가기' });
    openSheet(head, h);
    voice('rival');
    save();
  }

  function doRival(idstr) {
    var p = String(idstr).split(':'), r = rivalById(p[0]), how = p[1];
    closeSheet();
    if (how === 'talk') {
      var scenes = RIVAL_SCENES[r.id];
      var sc = scenes[(fun().rivalChatSeen[r.id] || 0) % scenes.length];
      fun().rivalChatSeen[r.id] = (fun().rivalChatSeen[r.id] || 0) + 1;
      currentFunEvent = { id: 'rival_' + r.id + '_' + sc.title, ico: '💬', title: sc.title, text: sc.text, choices: sc.choices, rival: r.id };
      var hh = '<div class="rival-note"><img src="' + r.img + '" alt="' + esc(r.n) + '"><div><b>' + esc(r.n) + ' · ' + r.field + ' 라이벌</b>' +
        '<span>지금 사이 · ' + bondLabel(bondOf(r.id)) + ' (' + bondOf(r.id) + ')</span></div></div>' +
        '<p class="sheet-note ev-text">' + esc(sc.text) + '</p>';
      sc.choices.forEach(function (c, i) {
        hh += '<button class="ev-choice" data-act="fun" data-id="evChoice:' + i + '">' +
          '<span class="ec-ico">' + (c.mini ? MINI_DEFS[c.mini].ico : '·') + '</span><span><b>' + esc(c.t) + '</b>' +
          '<span>' + esc(c.sub || '') + '</span></span></button>';
      });
      openSheet('💬 ' + sc.title, hh, true, 'event');
      voice('rival');
      save();
      return;
    }
    if (how === 'mini') {
      var miniId = r.id === 'kailyn' ? 'sword' : (r.id === 'luna' ? 'rune' : 'archery');
      after(60, function () { openMini(miniId, { context: 'rival', rival: r.id }); });
      return;
    }
    if (how === 'pass') {
      bondAdd(r.id, 1);
      say(r.n + '과 눈인사만 나누고 헤어졌다.\n\n' + r.field + ' 라이벌 · 사이 ' + bondLabel(bondOf(r.id)));
      renderAll(); save(); return;
    }
    if (how === 'train') {
      var st = r.stat;
      var gain = roll(st === 'grace' ? { grace: [3, 5], charm: [1, 2] } : (st === 'str' ? { str: [3, 5], hp: [1, 3] } : { int: [3, 5], sense: [1, 3] }));
      applyFx(gain);
      var nb = bondAdd(r.id, 12);
      S.aff = clamp(S.aff + 2, 0, 100);
      floaters(floatList(gain));
      voice(nb >= 60 ? 'praise' : 'greet');
      say(r.n + '과 마주 서서 오래 훈련했다. 말없이 검이 부딪히는 소리만 났다.\n\n' +
        (fxSummary(gain) || '') + '\n' + r.field + ' 라이벌 · 사이 ' + bondLabel(nb) + ' (' + nb + ')' +
        (nb >= 60 ? '\n\n이제는 라이벌이라기보다, 같은 자리에 서는 친구다.' : ''));
      if (nb >= 60 && !S.flags['bond_' + r.id]) {
        S.flags['bond_' + r.id] = true;
        after(400, function () { toast('🤝 ' + r.n + '과 절친이 되었습니다'); });
      }
      renderAll(); save(); return;
    }
    /* 대결 */
    var v = statView();
    /* 분야별 보조 능력치: 레아는 매력, 카일린은 체력, 루나는 감수성 */
    var sub = r.id === 'lea' ? (v.charm || 0) * 0.2 : (r.id === 'kailyn' ? (v.hp || 0) * 0.12 : (v.sense || 0) * 0.15);
    var mine = Math.round((v[r.stat] || 0) * 1.05 + sub + rnd(0, 60));
    var their = rivalScore(S.age, r.id);
    var win = mine >= their;
    var gold = win ? 120 + 30 * (S.age - 9) : 0;
    var fx2 = roll(win ? { fame: 1, gold: gold, stress: [4, 7] } : { stress: [7, 11], sense: [1, 2] });
    applyFx(fx2);
    if (win) { S.rivalWins = (S.rivalWins || 0) + 1; bondAdd(r.id, -8); try { if (window.RG_CG) setTimeout(function () { RG_CG.show('duel', isEnLang() ? ('Duel Victory · vs. ' + ({ kailyn: 'Kailyn', lea: 'Lea', luna: 'Luna' }[r.id] || r.n)) : (r.n + '과의 결투 승리')); }, 900); } catch (eCG) {} }
    else { S.rivalLosses = (S.rivalLosses || 0) + 1; bondAdd(r.id, -4); }
    floaters(floatList(fx2));
    if (win) sfx.fanfare(); else sfx.hurt();
    say((win ? '⚔ ' + JW(r.n, '을') + ' 이겼다!' : '⚔ ' + r.n + '에게 졌다.') +
      '\n\n내 점수 ' + fmt(mine) + ' · ' + r.n + ' ' + fmt(their) +
      '\n' + (fxSummary(fx2) || '') + '\n' + r.field + ' 라이벌 · 사이 ' + bondLabel(bondOf(r.id)));
    renderAll(); save();
  }

  /* ================= 2차 확장: 왕실·왕자·길거리 돌발 이벤트 ================= */
  var DRAMAS = [
    { id: 'king', once: true, w: 2, minAge: 14, cond: function () { return S.fame >= 2 || S.audienceLv >= 2; },
      title: '왕의 부름', kicker: '👑 왕실 알현',
      text: '성의 사자가 저택 문을 두드렸다. 홀에 들어서자 왕이 손을 들었다. "자네의 이름이 여러 번 들렸네. 무슨 일을 하고 있는지 직접 듣고 싶군."',
      choices: [
        { t: '정중하게 예를 갖추고 아뢴다', fx: { fame: 2, grace: [5, 8] }, aff: 4, line: '왕은 고개를 끄덕였다. "예법이 몸에 배었군. 드문 일이지."' },
        { t: '떨리지만 솔직하게 아뢴다', fx: { fame: 1, moral: [3, 5], charm: [2, 3] }, aff: 6, line: '왕이 잠시 웃었다. "솔직함은 값이 비싸지. 오늘 그것을 샀네."' },
        { t: '한 걸음 물러나 아무 말도 하지 않는다', fx: { grace: [2, 4], stress: [2, 3] }, aff: 1, line: '홀이 조용해졌다. 왕은 손을 내저었다. "됐네. 다음에 다시 부르지."' }
      ] },
    { id: 'queen', once: true, w: 2, minAge: 15, cond: function () { return (statView().grace || 0) >= 220; },
      title: '왕비의 다과 초대', kicker: '👑 왕비의 방',
      text: '왕비가 작은 다과회에 그녀를 불렀다. 탁자 위에는 찻잔이 둘뿐이었다. "오늘은 예법 이야기는 하지 말아요. 그냥 앉아 있어요."',
      choices: [
        { t: '조용히 차를 따르며 이야기를 듣는다', fx: { grace: [4, 6], sense: [2, 4], stress: [-8, -4] }, aff: 5, line: '왕비가 오래 웃었다. "이런 아이가 궁정에 하나쯤 있어야 하는데."' },
        { t: '요즘 왕국의 걱정을 조심스레 묻는다', fx: { int: [3, 5], fame: 1, moral: [2, 3] }, aff: 3, line: '왕비는 대답 대신 창밖을 보았다. "그 질문을 하는 사람이 필요했어요."' }
      ] },
    { id: 'prince', w: 3, minAge: 15, cond: function () { return S.age >= 15; },
      title: '왕자를 만나다', kicker: '🌙 우연한 조우',
      text: '정원의 장미 곁에 낯선 사내가 서 있었다. 옷차림은 수수했지만 신발이 달랐다. 그는 책을 덮으며 말했다. "이 정원에는 처음이신가요?"',
      choices: [
        { t: '같이 정원을 걷는다', fx: { charm: [2, 4], sense: [2, 3], stress: [-6, -3] }, prince: 12, line: '한 시간을 걸었는데도 누가 먼저인지 모를 만큼 이야기가 이어졌다. 헤어질 때 그는 이름을 묻지 않았다.' },
        { t: '예를 갖추고 물러난다', fx: { grace: [3, 5], fame: 1 }, prince: 6, line: '그가 잠시 눈을 크게 떴다. "예법을 아는군요. 다음에 다시 뵙죠."' },
        { t: '농담을 하나 건넨다', fx: { charm: [3, 5], sense: [1, 2] }, prince: 9, line: '그가 웃음을 참지 못했다. 정원사가 고개를 돌렸다.' }
      ] },
    { id: 'letter', w: 2, minAge: 16, cond: function () { return (S.prince || 0) >= 25; },
      title: '왕자의 편지', kicker: '💌 편지',
      text: '봉랍이 찍힌 편지가 도착했다. 문장은 짧았고, 마지막 줄에만 잉크가 번져 있었다. "다음 달, 같은 정원에서."',
      fx: { charm: [1, 2], stress: [-6, -2] }, prince: 10,
      line: '편지를 접어 책 사이에 넣었다. 손끝이 한참 떨렸다.' },
    { id: 'scout', w: 2, minAge: 13, cond: function () { return S.fame >= 1; },
      title: '길거리 스카우트', kicker: '🎩 낯선 제안',
      text: '광장에서 낯선 사내가 말을 걸었다. "당신, 무대에 서 본 적 있죠? 우리 극단에 자리가 하나 있어요."',
      choices: [
        { t: '이야기를 들어 본다', fx: { gold: [120, 220], fame: 1, stress: [3, 5] }, line: '계약서에 서명하고 작은 무대에 섰다. 박수 소리가 생각보다 오래 남았다.' },
        { t: '정중히 거절한다', fx: { moral: [1, 2], stress: [-2, 0] }, line: '"지금은 할 일이 있습니다." 사내는 명함을 남기고 갔다.' }
      ] },
    { id: 'merchant', w: 2, minAge: 12, cond: function () { return true; },
      title: '수상한 상인', kicker: '🕯️ 골목의 상인',
      text: '골목 끝에서 후드를 쓴 상인이 짐수레를 열었다. "물약, 텐트, 값은 시장보다 싸요. 다만 영수증은 없습니다."',
      choices: [
        { t: '물약을 산다 (60G)', gold: -60, item: 'potion', fx: {}, line: '물약 한 병을 받았다. 뚜껑에 낙서가 있었다.' },
        { t: '텐트를 산다 (90G)', gold: -90, item: 'tent', fx: {}, line: '접힌 텐트 한 벌을 받았다. 가볍고 튼튼해 보였다.' },
        { t: '사지 않는다', fx: { moral: [0, 1] }, line: '상인은 어깨를 으쓱하고 골목으로 사라졌다.' }
      ] },
    { id: 'bard', w: 1, minAge: 11, cond: function () { return true; },
      title: '거리의 음유시인', kicker: '🎻 광장의 노래',
      text: '광장 한복판에서 늙은 음유시인이 노래하고 있었다. 가사에는 낯익은 성의 이름이 나왔다.',
      fx: { art: [2, 4], sense: [2, 3], stress: [-5, -2] }, once: false,
      line: '동전을 놓고 한 곡을 다 들었다. 노래는 끝까지 그 가문을 칭찬하지 않았다. 그래서 더 오래 남았다.' },
    { id: 'child', w: 1, minAge: 11, cond: function () { return S.gold >= 40; },
      title: '길거리의 아이', kicker: '🧺 골목 어귀',
      text: '골목에서 아이가 빈 바구니를 들고 서 있었다. 발이 얼어 보였다.',
      fx: { moral: [3, 5], faith: [1, 2], gold: -30, sense: [1, 2] }, once: false,
      line: '빵과 동전을 쥐여 주었다. 아이는 고맙다는 말 대신 도망쳤다. 다음 날 문 앞에 작은 돌이 놓여 있었다.' }
  ];

  function openDrama(ev) {
    var h = '<div class="sheet-note">' + esc(ev.text) + '</div>';
    if (ev.choices) {
      ev.choices.forEach(function (c, i) {
        var dis = c.gold && S.gold + c.gold < 0;
        h += '<div class="row' + (dis ? ' bad' : '') + '"><div class="ico">·</div><div class="txt"><div class="nm">' + esc(c.t) + '</div>' +
          (c.fx && fxSummary(roll(c.fx)) ? '<div class="sub">' + fxSummary(roll(c.fx)) + '</div>' : '') + '</div>' +
          (dis ? '' : '<button class="go" data-act="drama" data-id="' + ev.id + ':' + i + '">선택</button>') + '</div>';
      });
    } else {
      h += '<button class="btn btn-main wide" data-act="drama" data-id="' + ev.id + ':-1">알겠다</button>';
    }
    openSheet(ev.kicker + ' · ' + ev.title, h);
  }

  function doDrama(idstr) {
    var p = String(idstr).split(':'), id = p[0], idx = +p[1];
    var ev = null;
    DRAMAS.forEach(function (x) { if (x.id === id) ev = x; });
    if (!ev) { closeSheet(); return; }
    var choice = (ev.choices && idx >= 0) ? ev.choices[idx] : null;
    closeSheet();
    if (choice) {
      if (choice.gold) { if (S.gold + choice.gold < 0) { toast('골드가 부족합니다'); return; } S.gold += choice.gold; }
      if (choice.item === 'potion') S.items.potion = (S.items.potion || 0) + 1;
      if (choice.item === 'tent') { if (!S.arms) S.arms = { weapon: 'none', tent: 0 }; S.arms.tent = (S.arms.tent || 0) + 1; }
      if (choice.prince) S.prince = Math.min(100, (S.prince || 0) + choice.prince);
      if (id === 'letter') S.princeLetters = (S.princeLetters || 0) + 1;
      if (choice.fx) applyFx(roll(choice.fx));
      if (choice.aff) S.aff = clamp(S.aff + choice.aff, 0, 100);
      say((choice.line || '') + (choice.fx && fxSummary(roll(choice.fx)) ? '\n\n' + fxSummary(roll(choice.fx)) : ''));
    } else {
      if (ev.prince) S.prince = Math.min(100, (S.prince || 0) + ev.prince);
      if (id === 'letter') S.princeLetters = (S.princeLetters || 0) + 1;
      if (ev.fx) {
        var fx = roll(ev.fx);
        if (fx.gold && fx.gold < 0 && S.gold + fx.gold < 0) fx.gold = -Math.min(S.gold, 30);
        applyFx(fx);
        floaters(floatList(fx));
        say((ev.line || '') + (fxSummary(fx) ? '\n\n' + fxSummary(fx) : ''));
      } else {
        say(ev.line || '');
      }
    }
    if (id === 'prince' && Math.random() < 0.5) voice('shy');
    else if (id === 'letter') voice('birthday');
    sfx.ok();
    renderAll(); save();
  }

  function dramaTick() {
    if (!S || S.ended || S.ill > 0) return;
    if (Math.random() > 0.12) return;
    var pool = [];
    for (var i = 0; i < DRAMAS.length; i++) {
      var d = DRAMAS[i];
      if (d.minAge && S.age < d.minAge) continue;
      if (d.once && S.dramaSeen[d.id]) continue;
      if (d.cond && !d.cond()) continue;
      pool.push(d);
    }
    if (!pool.length) return;
    var wsum = 0;
    pool.forEach(function (d) { wsum += (d.w || 1); });
    var wr = Math.random() * wsum, ev = pool[pool.length - 1];
    for (var wi = 0; wi < pool.length; wi++) { wr -= (pool[wi].w || 1); if (wr < 0) { ev = pool[wi]; break; } }
    S.dramaSeen[ev.id] = (S.dramaSeen[ev.id] || 0) + 1;
    after(220, function () {
      if (!S || S.ended) return;
      var run = function () { if (S && !S.ended) openDrama(ev); };
      if (!afterDialog(run)) run();
    });
  }

  /* (옛 단일 라이벌 조우는 위의 3인 라이벌 시스템으로 대체됨) */

  function addGold(n) {
    if (!S) return 0;
    S.gold = Math.max(0, Math.round((S.gold || 0) + n));
    save();
    renderTop();
    return S.gold;
  }

  /* ---------------- 생일 선물 (프메2식) ---------------- */
  var BDAY_GIFTS = [
    { id: 'money', n: '용돈 봉투', ico: '💰', cost: 200, aff: 6, fx: { stress: -4 },
      desc: '생일이라면 역시 이것. 봉투 두께가 마음을 대신한다.' },
    { id: 'dress', n: '금빛 꽃잎 드레스', ico: '🌸', cost: 380, aff: 9, fx: { charm: 3, grace: 2 }, outfit: 'dress',
      desc: '꽃잎이 겹겹이 쌓인 실크 드레스. 입는 순간 어깨가 펴진다.' },
    { id: 'book', n: '전문 서적 한 권', ico: '📚', cost: 120, aff: 5, fx: { int: 3, faith: 1 },
      desc: '그 나이에 맞춘 두꺼운 책. 표지가 조금 낡아서 더 좋다.' },
    { id: 'ruby', n: '별빛 루비 귀걸이', ico: '💎', cost: 300, aff: 9, fx: { charm: 2, grace: 2 }, acc: 'ruby',
      desc: '귀에서 사슬로 떨어지는 작은 루비. 빛이 닿으면 별이 하나 돈다.' },
    { id: 'cake', n: '직접 만든 케이크', ico: '🎂', cost: 60, aff: 7, fx: { stress: -8, hp: 1 },
      desc: '모양은 조금 삐뚤지만 크림을 정성껏 올렸다.' }
  ];
  function V3(age, c, t, l, a) { return age <= 12 ? c : (age <= 15 ? t : (age <= 18 ? l : (a === undefined ? l : a))); }
  function giftReaction(g) {
    var a = S.age;
    if (g.id === 'money') return V3(a, '우와, 봉투다! 이걸로 뭐 살까 고민해도 돼요?', '…이렇게까지 주셔도 되나요? 고맙게 쓸게요.', '이런 건 제가 받아도 되는지 모르겠습니다. 그래도 감사합니다.');
    if (g.id === 'dress') return V3(a, '어머, 예뻐! 지금 입어 봐도 돼요?', '이런 드레스는 처음이에요. 아빠가 고른 거예요?', '이 옷이라면 광장에 서도 부끄럽지 않겠습니다.');
    if (g.id === 'book') return V3(a, '이거 재밌을 것 같아요! 오늘 밤에 다 읽을래요.', '책이라니… 아빠답네요. 고맙게 읽을게요.', '고맙습니다. 서재에 놓고 천천히 읽겠습니다.');
    if (g.id === 'ruby') return V3(a, '반짝반짝! 세상에 이런 게 있어요?', '귀에 다는 거예요? …조금 부끄럽지만 예쁘네요.', '이런 귀걸이는 값이 있을 텐데, 감사히 받겠습니다.');
    return V3(a, '케이크는 제가 도와드린 거예요! 같이 먹어요!', '아빠가 직접 만들었어요? 조금 삐뚤지만… 맛있을 것 같아요.', '직접 만드셨습니까. 이런 생일은 처음입니다.');
  }
  function checkBirthday() {
    if (!S.bday) return;
    if (S.month === S.bday.m && S.slot === 0 && S.bdayYear !== S.age) {
      S.bdayYear = S.age;
      if (batch) queueFun({ type: 'birthday', key: 'b' + S.age });
      else after(400, function () { openBirthday(); });
    }
  }
  function openBirthday() {
    var z = zodiacOf(S.bday.m, S.bday.d);
    var h = '<div class="bday-head"><span class="bd-cake">🎂</span><div><b>' + esc(S.name) + '의 ' + S.age + '세 생일</b>' +
      '<span>' + S.bday.m + '월 ' + S.bday.d + '일 · ' + z.ico + ' ' + z.n + ' · 친밀도 ' + Math.round(S.aff) + '</span></div></div>';
    h += '<p class="sheet-note">딸의 생일입니다. 어떤 선물을 건네시겠습니까? 선물마다 마음이 움직이는 방향이 다릅니다.</p>';
    h += '<div class="gift-grid">';
    BDAY_GIFTS.forEach(function (g) {
      var own = !!(g.outfit && S.wardrobe && S.wardrobe.own.indexOf(g.outfit) >= 0);
      var ownA = !!(g.acc && S.wardrobe && S.wardrobe.ownA.indexOf(g.acc) >= 0);
      var dupe = own || ownA;
      var afford = S.gold >= g.cost;
      var can = afford && !dupe;
      h += '<button class="gift-card' + (can ? '' : ' off') + '" data-act="bday" data-id="' + g.id + '"' + (can ? '' : ' disabled') + '>' +
        '<span class="gc-ico">' + g.ico + '</span>' +
        '<b>' + g.n + (dupe ? ' <i>' + (isEnLang() ? 'Owned' : '보유') + '</i>' : '') + '</b>' +
        '<span class="gc-desc">' + g.desc + '</span>' +
        '<span class="gc-cost">' + (dupe ? (isEnLang() ? 'Already owned — cannot buy again' : '이미 보유 중 · 중복 구매 불가') : (g.cost + 'G · 친밀도 +' + g.aff + (Object.keys(g.fx).length ? ' · ' + fxSummary(g.fx) : ''))) + '</span>' +
        '</button>';
    });
    h += '</div>';
    h += '<button class="btn btn-ghost wide" data-act="bday" data-id="pass" style="margin-top:8px">이번 생일은 그냥 지나간다</button>';
    openSheet('생일 · ' + z.n, h, true);
  }
  function doBirthdayGift(id) {
    if (id === 'pass') { closeSheet(); toast('생일이 조용히 지나갔다'); return; }
    var g = null;
    BDAY_GIFTS.forEach(function (x) { if (x.id === id) g = x; });
    if (!g) return;
    /* 2026-12-23 — 이미 가진 드레스·장신구를 생일 선물로 또 사지 못하게 막는다 */
    var _dupe = (g.outfit && S.wardrobe && S.wardrobe.own.indexOf(g.outfit) >= 0) || (g.acc && S.wardrobe && S.wardrobe.ownA.indexOf(g.acc) >= 0);
    if (_dupe) { toast(isEnLang() ? 'You already own this — pick another gift' : '이미 보유 중인 선물입니다 · 다른 선물을 골라 주세요'); return; }
    if (S.gold < g.cost) { toast('소지금이 부족합니다'); return; }
    S.gold -= g.cost;
    applyFx(g.fx);
    S.aff = clamp((S.aff || 0) + g.aff, 0, 100);
    if (g.outfit) {
      if (!S.wardrobe) S.wardrobe = { own: ['basic'], outfit: 'basic', ownA: [], acc: [] };
      if (S.wardrobe.own.indexOf(g.outfit) < 0) S.wardrobe.own.push(g.outfit);
      S.wardrobe.outfit = g.outfit;
    }
    if (g.acc) {
      if (!S.wardrobe) S.wardrobe = { own: ['basic'], outfit: 'basic', ownA: [], acc: [] };
      if (!S.wardrobe.ownA) S.wardrobe.ownA = [];
      if (S.wardrobe.ownA.indexOf(g.acc) < 0) S.wardrobe.ownA.push(g.acc);
      S.wardrobe.acc = (S.wardrobe.acc || []).filter(function (a) { return a !== g.acc; });
      S.wardrobe.acc.push(g.acc);
    }
    var line = giftReaction(g);
    var extra = JW(esc(S.name), '이') + ' 선물을 받아 들고 한참을 들여다보았다.';
    var h = '<div class="bday-say">' + esc(line) + '</div>' +
      '<p class="sheet-note">' + esc(extra) + '</p>' +
      '<p class="sheet-note">친밀도 +' + g.aff + (Object.keys(g.fx).length ? ' · ' + fxSummary(g.fx) : '') + ' · -' + g.cost + 'G</p>' +
      '<button class="btn btn-main wide" data-act="bdayClose">고맙다, 딸아</button>';
    openSheet('생일 · 선물', h, true);
    setFaceSafe('laugh');
    voice('birthday');
    try { if (window.LIVING) LIVING.onGift(g); } catch (lvE) {}
    save(); renderAll();
  }
  function setFaceSafe(expr) {
    setExpr(expr, 3600);
    if (window.RG_CHAT && RG_CHAT.setFace) { try { RG_CHAT.setFace(expr); } catch (e) {} }
  }

  function closeYear(age) {
    var fa = S.fest['y' + age], fb = S.fest['y' + age + 's'];
    var best = (fa && fb) ? (fa.rank <= fb.rank ? fa : fb) : (fa || fb);
    S.diary.push({
      age: age,
      note: '별력 ' + (age - 9) + '년을 마쳤다.',
      fest: best || null,
      body: { h: S.body.h, w: S.body.w },
      st: { hp: S.st.hp, str: S.st.str, int: S.st.int, grace: S.st.grace, charm: S.st.charm, art: S.st.art, faith: S.st.faith, moral: S.st.moral, sense: S.st.sense }
    });
    sfx.lvl();
  }

  function finishGame() {
    S.ended = true;
    batch = null;
    var e = pickEnding();
    S.endId = e.id;
    save();
    archiveAdd(e);
    renderAll();
    showEnding(e);
  }

  function pickEnding() {
    var view = statView();
    for (var i = 0; i < ENDINGS.length; i++) {
      if (ENDINGS[i].gate(view)) return ENDINGS[i];
    }
    return ENDINGS[ENDINGS.length - 1];
  }

  function archiveAdd(e) {
    var arr = store.get(K_ARCH, []);
    if (!Array.isArray(arr)) arr = [];
    arr = arr.filter(function (a) { return a && a.id !== e.id; });
    arr.unshift({
      id: e.id, title: e.title, rank: e.rank, name: S.name, at: Date.now(),
      age: S.age, month: S.month,
      st: { hp: S.st.hp, str: S.st.str, int: S.st.int, grace: S.st.grace, charm: S.st.charm, moral: S.st.moral, faith: S.st.faith, art: S.st.art, sense: S.st.sense },
      gold: S.gold, fame: S.fame, aff: S.aff,
      /* 명예의 전당 공유 카드를 나중에도 그대로 다시 뽑을 수 있게 그때 값을 통째로 남긴다 */
      card: (function () {
        try {
          if (!window.RG_SHARECARD || !RG_SHARECARD.snapshot) return null;
          var c = RG_SHARECARD.snapshot();
          if (c) { c.id = e.id; c.title = e.title; c.rank = e.rank; c.at = Date.now(); }
          return c;
        } catch (err) { return null; }
      })()
    });
    store.set(K_ARCH, arr.slice(0, 40));
  }

  /* ---------------- 2회차 왕실 계승 특전 (New Game+) ----------------
     엔딩 도감(archive_v1)에 고유 엔딩을 1종 이상 달성한 기록이 있으면
     새 게임 시작(이름 짓기 화면 · 10세 입주 직후)에 특전이 자동 적용된다.
     · 계승 자금 : 달성한 고유 엔딩 1종당 +500G (최대 +2,500G)
     · 여왕의 유품 : 특별 장신구 「별빛의 계관」 지급 + 기본 능력치 +10 */
  var RANK_W = { 'SSS': 10, 'SS': 9, 'S': 8, 'X': 7, 'A': 6, 'B': 4, 'C': 2 };
  var QUEEN_RELIC_ID = 'queen_relic';
  var QUEEN_RELIC_NM = '여왕의 유품 · 별빛의 계관';
  var LEGACY_GOLD_PER_END = 500, LEGACY_GOLD_MAX = 2500, LEGACY_STAT = 10;
  function legacyInfo() {
    var arr = store.get(K_ARCH, []);
    if (!Array.isArray(arr) || !arr.length) return null;
    var seen = {}, n = 0, best = null, bestW = -1;
    arr.forEach(function (a) {
      if (!a || !a.id) return;
      if (!seen[a.id]) { seen[a.id] = 1; n++; }
      var w = RANK_W[a.rank] || 1;
      if (w > bestW) { bestW = w; best = a; }
    });
    if (!n) return null;
    var gold = Math.min(LEGACY_GOLD_MAX, n * LEGACY_GOLD_PER_END);
    var stat = LEGACY_STAT;
    var title = bestW >= 10 ? '별빛의 가문' : bestW >= 9 ? '왕관의 가문' : bestW >= 8 ? '은빛의 가문'
      : bestW >= 6 ? '이름을 되찾은 가문' : '다시 서는 가문';
    return { n: n, best: best ? best.rank : '-', bestTitle: best ? best.title : '', gold: gold, stat: stat, title: title,
      relic: QUEEN_RELIC_ID, relicName: QUEEN_RELIC_NM };
  }
  function pastRuns() {
    var arr = store.get(K_ARCH, []);
    return Array.isArray(arr) ? arr : [];
  }
  /* 지난 회차 기록 — 표지·앨범에서 지난 삶의 명장면을 돌아본다 */
  function sheetPastRuns() {
    var arr = pastRuns();
    var h = '<p class="sheet-note">지난 회차에 남긴 기록입니다. 같은 가문이 이어지면 새 삶에도 조금씩 남습니다.</p>';
    if (S && S.legacy) {
      h += '<div class="talk-season">' + (isEnLang()
        ? '👑 Royal Legacy Bonus · ' + houseTitleEn(S.legacy.title || 'House') + ' · Endings ' + S.legacy.n + ' · All stats +' + S.legacy.stat + (S.legacy.gold ? ' · Legacy funds +' + fmt(S.legacy.gold) + ' G' : '')
        : '👑 2회차 왕실 계승 특전 · ' + esc(S.legacy.title || '가문') + ' · 결말 ' + S.legacy.n + '회 · 기본 능력치 +' + S.legacy.stat + (S.legacy.gold ? ' · 계승 자금 +' + fmt(S.legacy.gold) + 'G' : '')) + '</div>';
    }
    if (!arr.length) {
      h += '<p class="sheet-note">아직 남긴 회차가 없습니다. 18세까지 키우면 이곳에 한 장씩 쌓입니다.</p>';
      RG.openSheet('⚜️ 지난 회차 기록', h + '<div class="sheet-btns"><button class="go alt" data-past="close">닫기</button></div>');
      return;
    }
    arr.forEach(function (a, i) {
      var when = ''; try { when = saveTimeText(a.at); } catch (e) {}
      h += '<div class="sheet-row"><div class="sheet-ico">' + (a.rank === 'SSS' ? '👑' : (a.rank === 'S' || a.rank === 'SS' ? '⚜️' : '📜')) + '</div>' +
        '<div class="sheet-tx"><b>' + esc(a.title || '결말') + ' · ' + esc(a.rank || '') + '</b>' +
        '<i>' + esc(a.name || '') + ' · 친밀도 ' + (a.aff || 0) + ' · 명성 ' + (a.fame || 0) + '</i>' +
        '<i>' + esc(when) + (a.st ? (' · 기품 ' + a.st.grace + ' · 매력 ' + a.st.charm) : '') + '</i></div>' +
        '<button class="past-card" data-card="' + i + '" type="button" aria-label="명예의 전당 공유 카드">🖼️ 카드</button></div>';
    });
    h += '<div class="sheet-btns"><button class="go alt" data-past="close">닫기</button></div>';
    RG.openSheet('⚜️ 지난 회차 기록 · ' + arr.length + '회', h);
    var body = document.getElementById('sheetBody');
    if (body) body.querySelectorAll('[data-past]').forEach(function (b) { b.onclick = function () { try { RG.closeSheet(); } catch (e) {} }; });
    if (body) body.querySelectorAll('[data-card]').forEach(function (b) {
      b.onclick = function () {
        var idx = +b.dataset.card;
        var rec = pastRuns()[idx];
        if (!rec || !window.RG_SHARECARD) return;
        sfx.ok();
        try { RG.closeSheet(); } catch (e) {}
        window.RG_SHARECARD.open({ entry: rec });
      };
    });
  }

  function paintLegacy() {
    var lg = legacyInfo();
    var tEl = $('titleLegacy'), iEl = $('introLegacy');
    var html = '';
    if (lg) html = legacyChipHTML(lg);
    [tEl, iEl].forEach(function (el) {
      if (!el) return;
      if (lg) { el.hidden = false; el.innerHTML = html; }
      else { el.hidden = true; el.innerHTML = ''; }
      Array.prototype.forEach.call(el.querySelectorAll('.lg-past'), function (b) {
        b.onclick = function () { sfx.ok(); sheetPastRuns(); };
      });
    });
    var nb = $('btnTitleNew');
    if (nb) nb.textContent = lg ? (isEnLang() ? 'New Game · Royal Legacy Bonus' : '새로 시작하기 · 2회차 왕실 계승 특전') : (isEnLang() ? 'New Game' : '새로 시작하기');
  }

  /* ---------------- 2회차 왕실 계승 특전 — 표시 문구 · 여왕의 유품 · 안내 카드 ---------------- */
  function isEnLang() { try { return window.LANG === 'en'; } catch (e) { return false; } }
  function houseTitleEn(t) {
    return { '별빛의 가문': 'House of Starlight', '왕관의 가문': 'House of the Crown', '은빛의 가문': 'House of Silver',
      '이름을 되찾은 가문': 'House of the Restored Name', '다시 서는 가문': 'House That Rises Again' }[t] || t;
  }
  function legacyChipHTML(lg) {
    if (isEnLang()) {
      return '<b>👑 Royal Legacy Bonus · 2nd Run</b>' +
        '<span>Ending dex ' + lg.n + ' achieved · Best rank ' + lg.best + ' · ' + houseTitleEn(lg.title) + '</span>' +
        '<span>Legacy funds +' + fmt(lg.gold) + ' G · Queen\'s Keepsake 「Starry Diadem」 granted · All stats +' + lg.stat + '</span>' +
        '<button class="btn btn-ghost lg-past" type="button" style="margin-top:6px;pointer-events:auto">⚜️ View past runs</button>';
    }
    return '<b>👑 2회차 왕실 계승 특전 적용</b>' +
      '<span>엔딩 도감 ' + lg.n + '종 달성 · 최고 등급 ' + lg.best + ' · ' + lg.title + '</span>' +
      '<span>계승 자금 +' + fmt(lg.gold) + 'G · 여왕의 유품 「별빛의 계관」 지급 · 기본 능력치 +' + lg.stat + '</span>' +
      '<button class="btn btn-ghost lg-past" type="button" style="margin-top:6px;pointer-events:auto">⚜️ 지난 회차 기록 보기</button>';
  }
  function hasQueenRelic() {
    try { return !!(S && S.wardrobe && Array.isArray(S.wardrobe.ownA) && S.wardrobe.ownA.indexOf(QUEEN_RELIC_ID) >= 0); } catch (e) { return false; }
  }
  function grantQueenRelic() {
    if (!S || !S.wardrobe) return false;
    if (!Array.isArray(S.wardrobe.ownA)) S.wardrobe.ownA = [];
    if (!Array.isArray(S.wardrobe.acc)) S.wardrobe.acc = [];
    var fresh = S.wardrobe.ownA.indexOf(QUEEN_RELIC_ID) < 0;
    if (fresh) S.wardrobe.ownA.push(QUEEN_RELIC_ID);
    if (S.wardrobe.acc.indexOf(QUEEN_RELIC_ID) < 0) S.wardrobe.acc.push(QUEEN_RELIC_ID);
    return fresh;
  }
  function legacyCss() {
    if ($('lgwCss')) return;
    var st = document.createElement('style'); st.id = 'lgwCss';
    st.textContent =
      '#lgwWrap{position:fixed;inset:0;z-index:89;display:flex;align-items:center;justify-content:center;padding:18px 16px;background:rgba(8,5,16,.68);font-family:var(--font-body,sans-serif);color:#f2e6c8;animation:lgwIn .22s ease both}' +
      '#lgwWrap[hidden]{display:none}' +
      '@keyframes lgwIn{0%{opacity:0}100%{opacity:1}}' +
      '.lgw-card{position:relative;width:100%;max-width:342px;max-height:calc(100vh - 40px);overflow:auto;border-radius:16px;border:2px solid #c9a45e;' +
      'background:linear-gradient(180deg,#262247 0%,#16132e 55%,#0c0a1c 100%);box-shadow:0 0 0 1px #2a1a08,0 0 0 4px rgba(8,6,12,.8),0 14px 44px rgba(0,0,0,.65),inset 0 1px 0 rgba(255,232,176,.25);' +
      'padding:16px 15px 14px;text-align:center}' +
      '.lgw-crown{font-size:34px;line-height:1;margin-bottom:4px;filter:drop-shadow(0 2px 2px rgba(0,0,0,.5))}' +
      '.lgw-title{font-family:var(--font-title,serif);font-weight:900;font-size:18.5px;line-height:1.2;color:#ffe6a8;margin:0 0 3px;letter-spacing:.02em;text-shadow:0 2px 0 #3a2410}' +
      '.lgw-sub{font-size:11px;line-height:1.5;color:#b9a888;margin:0 0 10px}' +
      '.lgw-row{display:flex;gap:9px;align-items:flex-start;text-align:left;padding:8px 10px;border-radius:11px;background:rgba(255,232,176,.07);border:1px solid rgba(201,164,94,.38);margin-top:7px}' +
      '.lgw-row .ic{flex:none;font-size:19px;line-height:1.25}' +
      '.lgw-row b{display:block;font-family:var(--font-title,serif);font-weight:800;font-size:13px;line-height:1.3;color:#ffe9b0}' +
      '.lgw-row span{display:block;font-size:11px;line-height:1.5;color:#dccba6;margin-top:1px}' +
      '.lgw-btn{margin-top:13px;width:100%;min-height:46px;border-radius:12px;border:2px solid #ffe08a;background:linear-gradient(180deg,#e9b957 0%,#b6762a 100%);color:#2a1506;' +
      'font-family:var(--font-title,serif);font-weight:900;font-size:15px;letter-spacing:.02em;cursor:pointer;box-shadow:0 3px 0 #6a3c10,inset 0 1px 0 rgba(255,246,208,.7)}' +
      '.lgw-btn:active{transform:translateY(2px)}';
    document.head.appendChild(st);
  }
  function legacyWelcomeShow(lg) {
    if (!lg || $('lgwWrap')) return;
    legacyCss();
    var en = isEnLang();
    var wrap = document.createElement('div');
    wrap.id = 'lgwWrap';
    wrap.setAttribute('role', 'dialog');
    wrap.setAttribute('aria-modal', 'true');
    wrap.innerHTML =
      '<div class="lgw-card">' +
      '<div class="lgw-crown" aria-hidden="true">👑</div>' +
      '<h3 class="lgw-title">' + (en ? 'Royal Legacy Bonus · 2nd Run' : '2회차 왕실 계승 특전') + '</h3>' +
      '<p class="lgw-sub">' + (en ? 'The memories of your past journey carry into this new life' : '지난 여정의 기억이 새 삶에 이어집니다') + '</p>' +
      '<div class="lgw-row"><span class="ic">🪙</span><div><b>' + (en ? 'Legacy Funds' : '계승 자금') + '</b><span>' +
        (en ? '+' + fmt(lg.gold) + ' G (' + lg.n + ' endings × 500 G) · added to your starting gold'
            : '+' + fmt(lg.gold) + 'G (달성한 엔딩 ' + lg.n + '종 × 500G) · 시작 소지금에 더해집니다') +
      '</span></div></div>' +
      '<div class="lgw-row"><span class="ic">👑</span><div><b>' + (en ? 'Queen\'s Keepsake · Starry Diadem' : QUEEN_RELIC_NM) + '</b><span>' +
        (en ? 'Granted and worn · All stats +' + lg.stat + ' · check My Room or Shop > Accessories'
            : '지급·착용 완료 · 기본 능력치 +' + lg.stat + ' · 내 방과 상점 > 장신구에서 확인할 수 있어요') +
      '</span></div></div>' +
      '<div class="lgw-row"><span class="ic">📖</span><div><b>' + (en ? 'Ending Collection' : '엔딩 도감') + '</b><span>' +
        (en ? lg.n + ' / ' + ENDINGS.length + ' collected · Best rank ' + lg.best + ' · ' + houseTitleEn(lg.title)
            : lg.n + ' / ' + ENDINGS.length + '종 달성 · 최고 등급 ' + lg.best + ' · ' + lg.title) +
      '</span></div></div>' +
      '<button class="lgw-btn" id="lgwOk" type="button">' + (en ? 'Begin the New Life' : '새 삶 시작하기') + '</button>' +
      '</div>';
    document.body.appendChild(wrap);
    var ok = $('lgwOk');
    if (ok) ok.onclick = function () {
      sfx.ok();
      var w = $('lgwWrap');
      if (w && w.parentNode) w.parentNode.removeChild(w);
    };
    try {
      toast(en ? '👑 Royal Legacy Bonus applied — +' + fmt(lg.gold) + ' G · Queen\'s Keepsake granted'
               : '👑 2회차 왕실 계승 특전 적용 — 계승 자금 +' + fmt(lg.gold) + 'G · 여왕의 유품 지급');
    } catch (e) {}
  }
  function legacyWelcomeQueue(lg) {
    if (!lg) return;
    var tries = 0;
    function ready() {
      try {
        if (window.EARLY && EARLY.opening && EARLY.opening()) return false;
        if (window.EARLY && EARLY.blockCards && EARLY.blockCards()) return false;
      } catch (e) {}
      var eh = $('ehOpen'); if (eh && !eh.hidden) return false;
      var sw = $('sheetWrap'); if (sw && !sw.hidden) return false;
      return true;
    }
    function tick() {
      if (!S || S.ended) return;
      if (ready() || tries >= 150) { legacyWelcomeShow(lg); return; }
      tries++;
      after(400, tick);
    }
    after(700, tick);
  }

  /* ---------------- battle (turn based, shared by the map) ---------------- */
  function battleBgOf(area) {
    var id = area || 'forest';
    var bgMap = { cave: 'dark', desert: 'temple' }; /* 새 지역은 기존 원본 배경을 재사용 */
    if (bgMap[id]) id = bgMap[id];
    if (!BOSSES[area] && !bgMap[area]) id = 'forest';
    return A('bg_battle_' + id + '.webp');
  }
  function foeAnim(cls) {
    var ar = $('btArena');
    if (!ar || !ar.classList) return;
    ar.classList.remove('hit'); ar.classList.remove('crit');
    ar.classList.add(cls);
    after(cls === 'crit' ? 620 : 460, function () { if (ar && ar.classList) ar.classList.remove(cls); });
  }
  function screenFlash() {
    var f = $('btFlash');
    if (!f || !f.classList) return;
    f.classList.remove('on');
    f.classList.add('on');
    after(340, function () { if (f && f.classList) f.classList.remove('on'); });
  }

  function openBattle(opt) {
    if (S.ended) return;
    B = {
      place: opt.place || '', foe: null, over: false, onEnd: opt.onEnd || null,
      boss: !!opt.boss, tag: opt.tag || '', area: opt.area || '',
      meMax: Math.round(24 + statView().hp * 0.25 + statView().str * 0.15),
      mpMax: Math.round(10 + statView().int * 0.05),
      gold: 0, kills: 0, log: []
    };
    B.meHp = B.meMax; B.mp = B.mpMax;
    var w0 = currentWeapon();
    B.pAtk = Math.round(4 + statView().str * 0.1 + statView().hp * 0.02 + (w0.atk || 0));
    B.pMag = Math.round(4 + statView().int * 0.11 + statView().sense * 0.03 + (w0.mag || 0));
    B.pDef = Math.round(1 + statView().hp * 0.01 + statView().str * 0.03);
    B.ward = 0;

    var f = opt.foe;
    var fm = 1.1 * dnum('foe');
    var fhp = Math.max(6, Math.round(f.hp * fm));
    B.foe = { n: f.n, hp: fhp, max: fhp, atk: Math.max(1, Math.round(f.atk * fm)), ico: f.ico || '👹', img: f.img || '',
      sk: f.sk || AREA_SKILL[opt.area] || 'poison', shield: 0, elite: !!f.elite };
    B.poison = 0; B.burn = 0; B.frozen = 0;
    B.phase = 'fight'; B.guard = false;
    $('battleLayer').hidden = false;
    if ($('btPlace')) $('btPlace').textContent = B.place;
    if ($('btMe')) $('btMe').textContent = S.name;
    if ($('btStage')) $('btStage').textContent = B.tag || (B.boss ? '지역 보스' : '조우');
    if ($('btLog')) $('btLog').innerHTML = '';
    var bg = $('battleBg');
    if (bg) bg.src = battleBgOf(B.area);
    var arena = $('btArena');
    if (arena) {
      arena.className = 'foe-arena air-' + (B.area || 'forest') + (B.boss ? ' boss' : '');
      if (arena.classList) { arena.classList.remove('hit'); arena.classList.remove('crit'); }
    }
    var fi = $('btFoeImg');
    if (fi) {
      if (B.foe.img) { fi.src = B.foe.img; fi.hidden = false; }
      else { fi.hidden = true; }
    }
    if ($('btFoeIco')) $('btFoeIco').textContent = B.foe.ico || '';
    if (rgBgmScene) rgBgmScene('battle');
    B.log = [];
    bLog((B.boss ? '👑 ' : '') + '<b>' + esc(f.n) + '</b>' + JOJ(f.n, '이') + (B.boss ? ' 앞을 가로막았다!' : ' 덤벼들었다.'), 'sys');
    $('btActs').hidden = false;
    if ($('btContinue')) $('btContinue').hidden = true;
    if (window.RG_ACTOR && RG_ACTOR.setLook) RG_ACTOR.setLook(stageOf(S.age), outfitOf());
    heroCut('battle_sword');
    showSpells(false);
    renderPotion();
    bRender();
    return B;
  }

  function renderPotion() {
    var el = $('btPotion');
    if (!el) return;
    var n = (S.items && S.items.potion) || 0;
    var e = (S.arms && S.arms.elixir) || 0;
    el.textContent = '물약 ' + n + (e ? ' · 영약 ' + e : '');
    el.disabled = n <= 0 && e <= 0;
    if (n <= 0 && e <= 0) el.classList.add('off'); else el.classList.remove('off');
  }

  function bLog(html, cls) {
    if (!B) return;
    B.log.push('<p' + (cls ? ' class="' + cls + '"' : '') + '>' + html + '</p>');
    var el = $('btLog');
    if (el) { el.innerHTML = B.log.join(''); el.scrollTop = el.scrollHeight; }
  }
  function bRender() {
    if (!B) return;
    var mh = Math.max(0, Math.round(B.meHp)), mm = B.meMax || 1;
    if ($('btMeBar')) $('btMeBar').style.width = clamp(mh / mm * 100, 0, 100) + '%';
    if ($('btMeHp')) $('btMeHp').textContent = mh + '/' + mm;
    if ($('btMp')) $('btMp').textContent = B.mp;
    if (B.foe) {
      if ($('btFoeName')) $('btFoeName').textContent = B.foe.n;
      if ($('btFoeBar')) $('btFoeBar').style.width = clamp(B.foe.hp / B.foe.max * 100, 0, 100) + '%';
      if ($('btFoeHp')) $('btFoeHp').textContent = Math.max(0, B.foe.hp) + '/' + B.foe.max;
    } else {
      if ($('btFoeName')) $('btFoeName').textContent = '—';
      if ($('btFoeBar')) $('btFoeBar').style.width = '0%';
      if ($('btFoeHp')) $('btFoeHp').textContent = '—';
    }
    renderPotion();
  }

  /* ---------------- weapons & spells (2차 확장) ---------------- */
  var WEAPONS = [
    { id: 'none', n: '맨손', ico: '✊', atk: 0, mag: 0, price: 0, desc: '무기 없이 싸운다. 값은 없지만 한계도 분명하다.' },
    { id: 'shortsword', n: '훈련용 단검', ico: '🗡️', atk: 3, mag: 0, price: 180, desc: '가볍고 빠른 단검. 검술 수업과 잘 맞는다.' },
    { id: 'knightsword', n: '기사의 장검', ico: '⚔️', atk: 7, mag: 0, price: 520, desc: '균형이 좋은 장검. 성문 앞에서도 흔들리지 않는다.' },
    { id: 'starblade', n: '별빛 대검', ico: '🌟', atk: 11, mag: 6, price: 1200, desc: '날을 따라 별가루가 흐르는 대검. 검과 마법을 함께 쓴다.' },
    { id: 'staff', n: '학자의 지팡이', ico: '🪄', atk: 2, mag: 6, price: 260, desc: '끝에 수정이 박힌 지팡이. 주문의 위력이 오른다.' },
    { id: 'grimoire', n: '비전 마도서', ico: '📕', atk: 1, mag: 12, price: 640, desc: '한 손에 펼쳐 든 마도서. 손끝의 빛이 두 배가 된다.' },
    { id: 'worldspark', n: '성운의 홀', ico: '🔮', atk: 6, mag: 16, price: 1400, desc: '탑의 마지막 유물. 하늘 성채에서도 겁나지 않는다.' }
  ];
  function weaponOf(id) {
    for (var i = 0; i < WEAPONS.length; i++) if (WEAPONS[i].id === id) return WEAPONS[i];
    return WEAPONS[0];
  }
  function currentWeapon() {
    var id = (S && S.arms && S.arms.weapon) || 'none';
    return weaponOf(id);
  }

  var SPELLS = [
    { id: 'fire', n: '화염구', ico: '🔥', mp: 6, mul: 1.15, desc: '불꽃을 던져 태운다' },
    { id: 'ice', n: '빙결창', ico: '❄️', mp: 7, mul: 1.2, slow: true, desc: '얼음 창을 꽂아 적의 공격을 늦춘다' },
    { id: 'thunder', n: '번개 연쇄', ico: '⚡', mp: 9, mul: 0.78, hits: 2, desc: '두 번 연달아 내리친다' },
    { id: 'heal', n: '치유의 빛', ico: '✨', mp: 8, heal: 0.36, desc: '상처를 덮어 회복한다' },
    { id: 'ward', n: '보호 결계', ico: '🛡️', mp: 5, ward: true, desc: '결계로 받아내는 피해를 줄인다' },
    { id: 'starfall', n: '별의 참격', ico: '🌠', mp: 12, mul: 1.6, desc: '별빛을 하나로 모아 베어 낸다' }
  ];
  function spellOf(id) {
    for (var i = 0; i < SPELLS.length; i++) if (SPELLS[i].id === id) return SPELLS[i];
    return null;
  }

  /* 전투 화면의 딸 — 액션 컷으로 실제로 움직인다 */
  function heroCut(kind) {
    var cv = $('btHeroCanvas');
    if (cv && window.RG_ACTOR && RG_ACTOR.playAt) {
      try { RG_ACTOR.setLook(stageOf(S.age), outfitOf()); RG_ACTOR.playAt(cv, kind); } catch (e) {}
    }
  }

  function showSpells(on) {
    var box = $('btSpells');
    if (!box) return;
    if (!on) { box.hidden = true; return; }
    var h = '';
    SPELLS.forEach(function (sp) {
      var off = B.mp < sp.mp;
      h += '<button class="sp" data-spell="' + sp.id + '"' + (off ? ' disabled' : '') + '>' +
        '<i>' + sp.ico + '</i><b>' + sp.n + '</b><span>' + sp.mp + ' 기력</span></button>';
    });
    box.innerHTML = h;
    box.hidden = false;
  }

  function battleAction(act) {
    if (!B || B.phase !== 'fight' || !B.foe || B.over) return;
    var foe = B.foe;
    if (act === 'magic') { showSpells(true); return; }
    showSpells(false);
    /* 빙결: 이번 차례는 움직이지 못한다 */
    if (B.frozen > 0 && act !== 'potion') {
      B.frozen--;
      bLog('❄ 몸이 얼어붙어 움직이지 못했다!', 'sys');
      bRender();
      enemyPhase(foe);
      return;
    }

    if (act === 'attack') {
      heroCut('battle_sword');
      var w = currentWeapon();
      var dmg = Math.max(1, Math.round((B.pAtk + w.atk) * (0.85 + Math.random() * 0.35)) - Math.round(foe.atk * 0.25));
      if (foe.shield > 0) { dmg = Math.max(1, Math.round(dmg * 0.5)); foe.shield--; bLog(esc(foe.n) + '의 방어막이 충격을 나눠 받았다', 'sys'); }
      foe.hp -= dmg;
      bLog(esc(S.name) + (w.id === 'none' ? '의 주먹' : '의 ' + w.n) + ' — <span class="dmg">' + dmg + '</span> 피해', '');
      foeAnim('hit');
      sfx.click();
    } else if (act.indexOf('spell:') === 0) {
      var sp = spellOf(act.slice(6));
      if (!sp) return;
      if (B.mp < sp.mp) { bLog('기력이 모자라 주문을 외우지 못했다.', 'sys'); bRender(); return; }
      B.mp -= sp.mp;
      heroCut('battle_cast');
      if (sp.heal) {
        var amt = Math.round(B.meMax * sp.heal);
        B.meHp = Math.min(B.meMax, B.meHp + amt);
        bLog(sp.ico + ' ' + sp.n + ' — <span class="heal">' + amt + '</span> 회복', 'heal');
        sfx.ok();
      } else if (sp.ward) {
        B.ward = 3;
        bLog(sp.ico + ' ' + sp.n + ' — 잠시 적의 공격을 막아 낸다', 'sys');
        tone(660, 0.12, 'sine', 0.04);
      } else {
        var mul = sp.mul * (1 + (currentWeapon().mag || 0) * 0.02);
        var hits = sp.hits || 1, total = 0;
        for (var i2 = 0; i2 < hits; i2++) {
          var d2 = Math.max(1, Math.round(B.pMag * mul * (0.95 + Math.random() * 0.2)));
          if (foe.shield > 0 && i2 === 0) { d2 = Math.max(1, Math.round(d2 * 0.5)); foe.shield--; }
          foe.hp -= d2; total += d2;
        }
        if (sp.slow && foe.atk > 3) { foe.atk = Math.max(3, foe.atk - 2); bLog('얼음이 적의 움직임을 붙잡았다 (적 공격 -2)', 'sys'); }
        bLog(sp.ico + ' ' + sp.n + ' — <span class="dmg">' + total + '</span> 피해' + (hits > 1 ? ' (' + hits + '연격)' : ''), '');
        foeAnim('crit');
        tone(sp.id === 'fire' ? 420 : (sp.id === 'thunder' ? 900 : 760), 0.12, 'triangle', 0.045);
      }
    } else if (act === 'guard') {
      B.guard = true;
      B.mp = Math.min(B.mpMax, B.mp + 2);
      bLog('숨을 고르며 자세를 낮췄다.', 'sys');
    } else if (act === 'potion') {
      var potions = (S.items && S.items.potion) || 0;
      var elix = (S.arms && S.arms.elixir) || 0;
      if (potions <= 0 && elix <= 0) { bLog('물약이 없다.', 'sys'); bRender(); return; }
      if (potions > 0) {
        S.items.potion--;
        var heal = Math.round(B.meMax * 0.45);
        B.meHp = Math.min(B.meMax, B.meHp + heal);
        bLog('물약을 들이켰다 — <span class="heal">' + heal + '</span> 회복', 'heal');
      } else {
        S.arms.elixir--;
        B.mp = B.mpMax;
        var heal2 = Math.round(B.meMax * 0.5);
        B.meHp = Math.min(B.meMax, B.meHp + heal2);
        bLog('고급 영약을 들이켰다 — 기력 회복 · <span class="heal">' + heal2 + '</span> 회복', 'heal');
      }
      sfx.ok();
    } else if (act === 'flee') {
      if (B.boss) { bLog('보스에게서는 도망칠 수 없다!', 'sys'); }
      else if (Math.random() < 0.6) {
        bLog('발을 돌려 달아났다.', 'sys');
        endBattle('flee');
        return;
      } else bLog('도망치지 못했다!', 'sys');
    }
    bRender();

    if (foe.hp <= 0) {
      B.kills++;
      bLog('✔ ' + JW(esc(foe.n), '을') + ' 쓰러뜨렸다.', 'gold');
      sfx.lvl();
      endBattle('win');
      return;
    }

    enemyPhase(foe);
  }

  /* 적의 한 차례: 상태이상 · 속성 스킬 · 방어막 · 연격 */
  var FOE_SKILL_NAME = {
    poison: '독니', curse: '저주의 손길', drain: '생명 흡수', freeze: '빙결의 숨결',
    burn: '화염 숨결', shield: '수호의 방벽', double: '연속 공격'
  };
  function foeSkillTurn(foe, def) {
    var sk = foe.sk || 'poison';
    var dmg;
    if (sk === 'poison') {
      dmg = Math.max(1, Math.round(foe.atk * 0.55) - Math.round(def * 0.4));
      B.meHp -= dmg; B.poison = 3;
      bLog('☠ ' + esc(foe.n) + '의 ' + FOE_SKILL_NAME.poison + ' — <span class="dmg">' + dmg + '</span> 피해, 독이 들었다 (3턴)', '');
      return true;
    }
    if (sk === 'curse') {
      dmg = Math.max(1, Math.round(foe.atk * 0.7) - def);
      B.meHp -= dmg;
      bLog('🕯 ' + esc(foe.n) + '의 ' + FOE_SKILL_NAME.curse + ' — <span class="dmg">' + dmg + '</span> 피해, 기력이 흐려진다', '');
      B.mp = Math.max(0, B.mp - 2);
      return true;
    }
    if (sk === 'drain') {
      dmg = Math.max(1, Math.round(foe.atk * 0.75) - def);
      B.meHp -= dmg;
      var back = Math.round(dmg * 0.6);
      foe.hp = Math.min(foe.max, foe.hp + back);
      bLog('🩸 ' + esc(foe.n) + '의 ' + FOE_SKILL_NAME.drain + ' — <span class="dmg">' + dmg + '</span> 피해, 적이 ' + back + ' 회복', '');
      return true;
    }
    if (sk === 'freeze') {
      dmg = Math.max(1, Math.round(foe.atk * 0.5) - Math.round(def * 0.3));
      B.meHp -= dmg; B.frozen = 1;
      bLog('❄ ' + esc(foe.n) + '의 ' + FOE_SKILL_NAME.freeze + ' — <span class="dmg">' + dmg + '</span> 피해, 몸이 얼었다', '');
      return true;
    }
    if (sk === 'burn') {
      dmg = Math.max(1, Math.round(foe.atk * 0.5) - Math.round(def * 0.35));
      B.meHp -= dmg; B.burn = 2;
      bLog('🔥 ' + esc(foe.n) + '의 ' + FOE_SKILL_NAME.burn + ' — <span class="dmg">' + dmg + '</span> 피해, 옷자락에 불이 붙었다', '');
      return true;
    }
    if (sk === 'shield') {
      foe.shield = 3;
      bLog('🛡 ' + JW(esc(foe.n), '이') + ' ' + FOE_SKILL_NAME.shield + '을 두르며 다음 타격을 막아 세운다', 'sys');
      return true;
    }
    if (sk === 'double') {
      var a1 = Math.max(1, Math.round(foe.atk * 0.62) - def);
      var a2 = Math.max(1, Math.round(foe.atk * 0.62) - def);
      B.meHp -= a1 + a2;
      bLog('⚡ ' + esc(foe.n) + '의 ' + FOE_SKILL_NAME.double + ' — <span class="dmg">' + a1 + '</span> + <span class="dmg">' + a2 + '</span> 피해', '');
      return true;
    }
    return false;
  }
  function enemyPhase(foe) {
    if (!B || !foe) return;
    var wardBonus = B.ward > 0 ? 4 : 0;
    if (B.ward > 0) B.ward--;
    var def = B.pDef + wardBonus + (B.guard ? Math.round(foe.atk * 0.6) : 0);
    var used = false;
    if (Math.random() < 0.38) used = foeSkillTurn(foe, def);
    if (!used) {
      var fd = Math.max(1, Math.round(foe.atk * (0.9 + Math.random() * 0.25)) - def);
      B.meHp -= fd;
      bLog(esc(foe.n) + '의 공격 — <span class="dmg">' + fd + '</span> 피해', '');
    }
    B.guard = false;
    /* 상태이상 지속 피해 */
    if (B.poison > 0) {
      B.poison--;
      B.meHp -= 2;
      bLog('☠ 독이 퍼진다 — 2 피해' + (B.poison ? ' (' + B.poison + '턴 남음)' : ' (이제 괜찮다)'), 'sys');
    }
    if (B.burn > 0) {
      B.burn--;
      B.meHp -= 3;
      bLog('🔥 불이 옮겨붙었다 — 3 피해' + (B.burn ? ' (' + B.burn + '턴 남음)' : ''), 'sys');
    }
    sfx.hurt();
    screenFlash();
    bRender();
    if (B.meHp <= 0) {
      bLog('눈앞이 어두워졌다…', 'sys');
      endBattle('lose');
    }
  }

  function endBattle(result) {
    if (!B || B.over) return;
    B.over = true;
    var cb = B.onEnd, boss = B.boss, foe = B.foe ? B.foe.n : '';
    B.phase = '';
    if (rgBgmScene) rgBgmScene('');
    $('battleLayer').hidden = true;
    /* 2026-12-12 — 전투가 끝나면 전투 화면의 딸 액션 컷도 멈춘다.
       숨은 레이어에서 계속 돌면 다음 활동 장면과 겹쳐 그려지고(이중 노출),
       폰에서는 프레임이 밀려 잔상처럼 보였다. */
    if (window.RG_ACTOR && RG_ACTOR.stopAt) { try { RG_ACTOR.stopAt($('btHeroCanvas')); } catch (e) {} }
    var info = { result: result, boss: boss, foe: foe };
    B = null;
    if (cb) { cb(info); return; }
    settleTrip(result);
  }

  /* the old three-encounter journey is gone: trips are the maps now */
  function startTrip(areaId) {
    if (S.ended) return;
    var a = null;
    AREAS.forEach(function (x) { if (x.id === areaId) a = x; });
    if (!a) return;
    if (demoOn() && a.id !== 'forest') { toast(demoIsEn() ? '🔒 Full Version — this dungeon is in the full game' : '🔒 Full Version — 이 던전은 정식판에서 열립니다'); return; }
    if (blockedByIllness()) return;
    if (!areaUnlocked(a.id)) { toast(areaLockNote(a) + ' (' + a.n + ')'); return; }
    var questEarly = window.RG_VILLAGE && RG_VILLAGE.questArea && RG_VILLAGE.questArea() === a.id;
    if (S.age < a.minAge && !questEarly) { toast(JW(a.n, '은') + ' ' + a.minAge + '세부터 걸어 들어갈 수 있습니다'); return; }
    if (window.RG_VILLAGE && RG_VILLAGE.onTripStart) RG_VILLAGE.onTripStart(a);
    if (S.st.stress >= 92) { toast('너무 지쳐 있습니다. 먼저 쉬어야 합니다'); return; }
    closeSheet();
    if (window.RG_EXPLORE) RG_EXPLORE.open(a);
  }

  function settleTrip(result, extra) {
    extra = extra || {};
    var a = extra.area || AREAS[0];
    var gained = extra.gold || 0, kills = extra.kills || 0;
    var stressBase = rnd(a.stress[0], a.stress[1]);
    var fx = { gold: gained, stress: [stressBase, stressBase] };
    if (result === 'lose') {
      var loss = Math.round(S.gold * 0.15);
      fx = { gold: -loss, stress: [20, 26], hp: [-6, -3] };
      S.ill = Math.max(S.ill, 1);
    }
    if (result === 'clear' || extra.boss) {
      fx.str = [2, 4];
      fx.sense = [1, 3];
      fx.fame = (S.fame < 8 && Math.random() < 0.55) ? 1 : 0;
    }
    if (result === 'explore') {
      fx.sense = [1, 2];
      fx.str = [1, 2];
    }
    if (extra.boss) {
      if (!S.cleared) S.cleared = {};
      S.cleared[a.id] = true;
      fx.fame = Math.min(20, (fx.fame || 0) + 1);
    }
    var r = roll(fx);
    applyFx(r);
    floaters(floatList(r));
    var text;
    var bits = [];
    if (extra.chests) bits.push('보물 ' + extra.chests + '개');
    if (kills) bits.push('전투 ' + kills + '승');
    if (extra.steps) bits.push(extra.steps + '걸음');
    if (result === 'clear') {
      text = a.n + '의 보스를 쓰러뜨리고 돌파해 돌아왔다.';
      sfx.fanfare();
    } else if (result === 'explore') {
      text = JW(a.n, '을') + ' 탐험률 ' + (extra.exploreRate || 35) + '%까지 살펴보고 귀환했다. 보스는 아직 남아 있다.';
      sfx.ok();
    } else if (result === 'flee') {
      text = '숨을 몰아쉬며 저택으로 돌아왔다.';
    } else {
      text = '정신을 차려 보니 저택의 침대 위였다. 누군가 데려다준 모양이다.';
      sfx.hurt();
    }
    if (bits.length) text += '\n' + bits.join(' · ');
    if (fxSummary(r)) text += '\n\n' + fxSummary(r);
    say(text);
    if (window.RG_VILLAGE && RG_VILLAGE.onTripReturn) {
      var vmsg = RG_VILLAGE.onTripReturn(result, a, extra);
      if (vmsg) say(text + '\n\n' + vmsg);
    }
    advance();
    renderAll();
    checkAchv();
    if (extra.boss) after(650, function () { openChapterClear(a, extra); });
  }

  /* 보스 처치 → 다음 장 해금 안내 + 바로 이동 */
  function openChapterClear(a, extra) {
    var nx = nextAreaOf(a.id);
    var h = '<div class="chapter-clear">' +
      '<div class="cc-badge">👑 지역 돌파</div>' +
      '<b class="cc-title">' + esc(a.n) + '의 ' + JW(esc((BOSSES[a.id] || {}).n || '보스'), '을') + ' 쓰러뜨렸습니다</b>' +
      '<p class="cc-sub">' + esc(S.name) + '의 이름이 이 변경에 조금 더 남았습니다.' +
      (extra && extra.kills ? ' 전투 ' + extra.kills + '승.' : '') + '</p></div>';
    if (nx) {
      var young = S.age < nx.minAge;
      var wasLocked = !areaCleared(nx.id);
      h += '<div class="row" style="align-items:flex-start"><div class="ico">' + nx.ico + '</div>' +
        '<div class="txt"><div class="nm">' + nx.n + ' <span class="tag on">해금</span></div>' +
        '<div class="sub">' + nx.desc + '<div style="margin-top:3px">보수 ' + fmt(nx.gold[0]) + '~' + fmt(nx.gold[1]) + 'G · 보스 ' + BOSSES[nx.id].n +
        (young ? '<div style="margin-top:3px;color:#a44c3a">단, ' + nx.minAge + '세부터 입장할 수 있습니다 (지금 ' + S.age + '세)</div>' : '') +
        '</div></div>' +
        (young ? '' : '<button class="go" data-act="chapterNext" data-id="' + nx.id + '">입장</button>') +
        '</div>';
      h += '<button class="btn btn-ghost wide" data-act="chapterClose" style="margin-top:8px">' +
        (young ? '숙성될 때까지 기다리기' : '오늘은 여기까지') + '</button>';
    } else {
      h += '<p class="sheet-note">여덟 지역을 모두 돌파했습니다. 이제 남은 것은 왕국의 마지막 무대뿐입니다.</p>';
      h += '<button class="btn btn-main wide" data-act="chapterClose">돌아가기</button>';
    }
    openSheet('지역 돌파', h, true);
  }

  /* ---------------- festival ---------------- */
  function festKey() { return yearKey() + (S.month === 4 ? 's' : ''); }
  /* 한 달 실행 중 축제 시트를 그냥 닫았을 때: 이번 달 실행은 축제를 건너뛰고 이어간다
     (그대로 두면 batchStep 이 같은 축제를 다시 열어 진행이 멈춘 것처럼 보인다) */
  var skipFestKey = null, festSheetBatch = false;
  function festivalDue() {
    if (S.ended || S.slot !== 1) return false;
    if (S.month !== 4 && S.month !== 10) return false;
    return !S.fest[festKey()];
  }

  function rivalName() { return '레아'; }
  /* 라이벌 실력 곡선: 기품·매력(레아)은 수업 성장폭이 커서 높게, 근력(카일린)은
     성장폭이 작아 낮게 잡아 일반 육성 기준 세 분야 승률을 맞춘다. */
  var RIVAL_MUL = { lea: 1.06, kailyn: 0.94, luna: 0.98 };
  function rivalBase(age, rivalId) {
    return (120 + 92 * Math.max(0, age - 10)) * (RIVAL_MUL[rivalId] || 1);
  }
  function rivalScore(age, rivalId) {
    var base = rivalBase(age, rivalId);
    var w = (S.rivalWins || 0) - (S.rivalLosses || 0);
    return Math.round((base * (0.93 + Math.random() * 0.2) + w * 5) * dnum('rival'));
  }
  function rivalTier() {
    if (S.age <= 12) return '레아 아르덴 · 공작가의 외동딸, 또래 중 으뜸이라 불린다';
    if (S.age <= 15) return '레아 아르덴 · 공작가의 영애, 해마다 무대의 가장 높은 곳에 섰다';
    return '레아 아르덴 · 이제는 왕국이 인정하는 라이벌, 늘 반 걸음 앞에서 기다린다';
  }

  function openFestival() {
    festSheetBatch = !!batch;
    var season = FEST_SEASON[S.month] || FEST_SEASON[10];
    var need = Math.round((132 + 116 * (S.age - 10)) * dnum('contest'));
    var html = '<div class="fest-banner">' +
      '<img src="' + A('' + season.bg + '.webp') + '" alt="' + season.n + '"></div>';
    html += '<p class="sheet-note">' + season.note +
      ' 해마다 <b>4월과 10월</b>, 두 번의 무대가 열립니다. 이번 무대의 기준 점수는 <b>' + fmt(need) + '점</b>입니다.</p>';
    var fr = festRival(S.month === 4 ? 'ball' : 'fight');
    var frTier = fr.tier[S.age <= 12 ? 0 : (S.age <= 15 ? 1 : 2)];
    html += '<div class="rival-note"><img src="' + fr.img + '" alt="라이벌 ' + esc(fr.n) + '"><div><b>라이벌 · ' + esc(fr.n) + ' (' + fr.field + ')</b>' +
      '<span>' + frTier + '</span><span class="rv-sub">이번 무대에도 출전합니다. 점수가 겹치면 그녀가 이깁니다.</span></div></div>';
    html += '<div class="row"><div class="ico">🎲</div><div class="txt"><div class="nm">축제 미니게임으로 몸 풀기</div>' +
      '<div class="sub">' + (S.month === 4 ? '활쏘기' : '요리 대결') + ' · 출전 전에 손을 풀고 보상도 받을 수 있습니다 (월 1회)</div></div>' +
      '<button class="go alt" data-act="fun" data-id="mini:' + (S.month === 4 ? 'archery' : 'cooking') + '">놀기</button></div>';
    Object.keys(FEST).forEach(function (k) {
      var f = FEST[k];
      if (f.m !== S.month) return;
      var sc = Math.round(f.s(statView()));
      html += '<div class="row">' +
        '<div class="ico">' + f.ico + '</div>' +
        '<div class="txt"><div class="nm">' + f.n + '</div>' +
        '<div class="sub">' + f.desc + '</div>' +
        '<div class="sub">예상 점수 <b>' + fmt(sc) + '</b> / 기준 ' + fmt(need) + '</div></div>' +
        '<button class="go" data-act="fest" data-id="' + k + '">출전</button></div>';
    });
    openSheet(season.n, html, true, 'festival');
  }

  function doFestival(kind) {
    var f = FEST[kind];
    if (!f) return;
    festSheetBatch = false;
    var season = FEST_SEASON[S.month] || FEST_SEASON[10];
    var need = Math.round((132 + 116 * (S.age - 10)) * dnum('contest'));
    var score = Math.round(f.s(statView()) * (0.9 + Math.random() * 0.22));
    var rv = rivalScore(S.age, festRival(kind).id);
    var fr3 = festRival(kind), frBond = bondOf(fr3.id);
    if (frBond >= 60) rv = Math.round(rv * 0.94);
    else if (frBond <= -40) rv = Math.round(rv * 1.06);
    var bar = Math.max(need, rv);
    var baseRank = score >= bar ? 1 : (score >= bar * 0.62 ? 2 : 3);
    closeSheet();

    var applyFest = function (rank, sc, rvv) {
      if (!rank) rank = baseRank;
      if (!sc) sc = score;
      if (!rvv) rvv = rv;
      var gold = rank === 1 ? 300 + 90 * (S.age - 9) : (rank === 2 ? 140 + 45 * (S.age - 9) : 0);
      var fame = rank === 1 ? 3 : (rank === 2 ? 1 : 0);
      var aff = rank === 1 ? 8 : (rank === 2 ? 4 : 1);
      if (rank === 1) { S.rivalWins = (S.rivalWins || 0) + 1; fame += 1; }
      else { S.rivalLosses = (S.rivalLosses || 0) + 1; }

      S.fest[festKey()] = { kind: kind, rank: rank, score: sc, rival: rvv, at: Date.now() };
      var fx = roll({ gold: gold, fame: fame, stress: [rank === 1 ? 4 : 2, rank === 1 ? 7 : 4] });
      applyFx(fx);
      S.aff = clamp(S.aff + aff, 0, 100);
      save();

      checkAchv();
      var fr2 = festRival(kind);
      var rivalLine = rank === 1
        ? JW(fr2.n, '이') + ' 잠시 숨을 삼키더니, 이내 고개를 숙였다. "…다음엔 이대로 두지 않아. 축하해, ' + S.name + '."'
        : (rank === 2
          ? JW(fr2.n, '이') + ' 다가와 말했다. "아깝네요. 반 걸음 차이예요. 다음 무대에서 봐요."'
          : JW(fr2.n, '은') + ' 무대 위에서 한 번도 이쪽을 보지 않았다. 그게 가장 아팠다.');
      var head = rank === 1 ? '🏆 ' + f.n + ' 우승!' : (rank === 2 ? '🥈 ' + f.n + ' 준우승' : '🎗 ' + f.n + ' 참가');
      var body = rank === 1
        ? '관중석이 일어났다. 왕국 전체가 그녀의 이름을 외쳤다.'
        : (rank === 2 ? '아쉽지만 값진 자리였다. 사람들이 그녀를 기억했다.' : '이번에는 빛나지 못했다. 무대 아래에서 다음을 기약했다.');

      var res = {
        kind: 'event', item: { id: kind, n: f.n, ico: f.ico, scene: f.bg, lines: [] },
        tier: rank === 1 ? 'great' : (rank === 2 ? 'good' : 'plain'),
        tierName: rank === 1 ? '우승' : (rank === 2 ? '준우승' : '참가'),
        tierCls: rank === 1 ? 'great' : (rank === 2 ? 'good' : 'plain'),
        fx: fx, pay: 0, act: f.act, rank: rank, score: sc, need: need, auto: batch ? 2600 : 0,
        rival: { n: fr3.n, img: fr3.img, score: rvv },
        line: season.n + '의 ' + f.n + '이 시작됐다. ' + (rank === 1 ? '무대의 불빛이 그녀에게로 모였다.' : '무대 위의 공기가 차갑게 가라앉았다.'),
        gradeLine: '심사 점수 ' + fmt(sc) + ' · 기준 ' + fmt(need) + ' · 라이벌 ' + fr3.n + ' ' + fmt(rvv),
        reactLine: rivalLine
      };
      var done = function () {
        floaters(floatList(fx));
        var afterWin = function () {
          skipFestKey = null;
          advance();
          renderAll();
          if (batch) { batch.paused = false; after(520, batchStep); }
        };
        say(head + '\n' + body + '\n\n' + rivalLine + '\n\n점수 ' + fmt(sc) + ' (기준 ' + fmt(need) + ' · ' + fr3.n + ' ' + fmt(rvv) + ')' +
          (fxSummary(fx) ? '\n' + fxSummary(fx) : ''), null, afterWin);
        if (rank === 1) { sfx.fanfare(); voice('festival'); } else sfx.ok();
      };
      playScene(res, done);
    };

    if (window.RG_FEST && RG_FEST.run && !batch) {
      RG_FEST.run(kind, { label: f.n, festName: season.n, score: score, need: need, age: S.age }, function (out) {
        applyFest(out && out.rank, (out && out.score) || score, (out && out.rival) || rv);
      });
      return;
    }
    applyFest(baseRank, score, rv);
  }

  /* ---------------- rendering ---------------- */
  function renderTop() {
    /* 아빠 직업(origin)이 곧 메인 HUD 테마 — noble/knight/mage/merchant/drifter */
    var th = (S && S.origin && ORIGINS[S.origin]) ? S.origin : 'noble';
    if (document.documentElement.getAttribute('data-theme') !== th) {
      document.documentElement.setAttribute('data-theme', th);
    }
    try { initRoomFx(); } catch (e0) {}
    try { paintCmdIcons(); } catch (e1) {}
    var bgEl = $('stageBg');
    if (bgEl) {
      var want = roomBgOf();
      if (bgEl.getAttribute('src') !== want) { bgEl.src = want; if (bgEl.classList) { bgEl.classList.remove('bgswap'); void bgEl.offsetWidth; bgEl.classList.add('bgswap'); } }
    }
    $('tbAge').textContent = S.age;
    $('tbDate').textContent = season().label + ' · 별력 ' + (S.age - 9) + '년 · ' + S.month + '월 ' + SLOTS[S.slot];
    if ($('tbSeason')) $('tbSeason').textContent = season().label;
    $('tbGold').textContent = fmt(S.gold);
    $('chipStage').textContent = S.age <= 12 ? '어린 시절 · 10~12세' : (S.age <= 15 ? '소녀 시절 · 13~15세' : '꽃피는 시절 · 16~18세');
    var affChip = $('chipAff');
    if (affChip) affChip.innerHTML = '♥ <b>' + Math.round(S.aff) + '</b>';
    var fam = $('chipFame');
    if (fam) {
      if (S.fame > 0) { fam.hidden = false; fam.innerHTML = '명성 <b>' + S.fame + '</b>'; }
      else fam.hidden = true;
    }
    var gl = $('stageGlow');
    if (gl) gl.style.background = 'radial-gradient(70% 55% at 50% 30%, ' + season().tint + ', rgba(0,0,0,0) 72%),' +
      'linear-gradient(180deg, rgba(12,8,20,.22) 0%, rgba(12,8,20,0) 26%, rgba(12,8,20,.08) 62%, rgba(12,8,20,.55) 100%)';
  }

  var STAT_ICON = { hp: '❤️', str: '⚔️', int: '📖', grace: '👑', charm: '🌸',
    moral: '🕊️', faith: '✨', art: '🎨', sense: '🌿', fame: '⭐' };
  /* 2026-12-23 등급 기준을 새 성장 곡선(18세 최고 ~900, 상향 1,000)에 맞춘다 */
  var GRADE_STEPS = [[700, 'EX'], [480, 'SSS'], [340, 'SS'], [240, 'S'], [150, 'A'],
    [95, 'B'], [60, 'C'], [30, 'D'], [0, 'E']];
  var FAME_STEPS = [[20, 'SSS'], [15, 'SS'], [12, 'S'], [8, 'A'], [5, 'B'], [3, 'C'], [1, 'D'], [0, 'E']];
  function _stepGrade(steps, v) {
    for (var i = 0; i < steps.length; i++) {
      if (v >= steps[i][0]) {
        var next = i > 0 ? steps[i - 1] : null;
        return { g: steps[i][1], next: next ? (next[0] - v) : 0, nextG: next ? next[1] : '' };
      }
    }
    return { g: 'E', next: 0, nextG: '' };
  }
  function gradeOf(v) { return _stepGrade(GRADE_STEPS, v); }
  function fameGradeOf(v) { return _stepGrade(FAME_STEPS, v); }
  var prevStats = {};
  var statBase = null, statMonthKey = null; /* 이번 달 첫 활동 직전의 능력치 — 변화 화살표(▲/▼)의 기준 */
  function snapStats() {
    var v = statView(), o = {};
    ['hp', 'str', 'int', 'grace', 'charm', 'moral', 'faith', 'art', 'sense'].forEach(function (k) { o[k] = Math.round(v[k] || 0); });
    o.fame = S.fame || 0;
    return o;
  }
  var statsOpen = false; /* 다크 HUD 상태바: 기본은 접힘 — 방과 세라가 시원하게 보이고, ^ 로 10개 능력치를 펼친다 */
  var CHEV_UP = '<svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true">' +
    '<path d="M5.5 14.5 12 8l6.5 6.5" fill="none" stroke="currentColor" stroke-width="2.2" ' +
    'stroke-linecap="round" stroke-linejoin="round"/></svg>';
  function statRowsMeta() {
    var rows = STAT_META.filter(function (m) { return m.k !== 'stress'; });
    rows.push({ k: 'fame', n: '명성', c: '#e8c97e' });
    return rows;
  }
  function renderStats() {
    if (!S) return;
    var v = statView();
    var stress = Math.round(S.st.stress || 0);
    var slotN = ['상순', '중순', '하순'][S.slot] || '';
    var sCls = stress >= 80 ? ' danger' : (stress >= 55 ? ' warn' : '');
    var face = '';
    try { face = exprSrc(currentExpr()) || ''; } catch (e) {}
    var w = Math.max(0, Math.min(100, stress));
    var h = '<div class="hud-band">' +
      (face ? '<img class="hb-face" src="' + face + '" alt="">' : '') +
      '<div class="hb-id"><b class="hb-name">' + esc(S.name) + '</b>' +
      '<span class="hb-sub">' + S.age + '세 ' + S.month + '월 ' + slotN + '</span></div>' +
      '<button type="button" class="hb-toggle" data-stat-act="toggle" aria-expanded="' + statsOpen +
      '" aria-label="' + (statsOpen ? '상태창 간단히 보기' : '상태창 자세히 보기') + '">' + CHEV_UP + '</button>' +
      '</div>' +
      '<div class="hud-fat' + sCls + '"><span class="hf-l">피로도</span>' +
      '<span class="hf-bar"><b style="width:' + w + '%"></b></span>' +
      '<span class="hf-num">' + stress + '</span></div>';
    if (stress >= 55 || S.ill > 0) {
      h += '<div class="hud-alert"><span>' + (S.ill > 0 ? '앓아누웠습니다!' : '피로가 높습니다') + '</span>' +
        '<button type="button" data-stat-act="hospital">치료·온천</button></div>';
    }
    h += goalChipHTML();
    h += eventChipHTML();
    if (statsOpen) {
      /* 이번 달 첫 값(월초)을 기준으로 오르내린 폭만 화살표로 보여 준다.
         게임을 막 시작한 10세 1월(진행 0순)에는 비교할 과거가 없으므로 화살표를 띄우지 않는다. */
      var rows = statRowsMeta();
      var mk = S.age * 12 + S.month;
      if (!statBase || statMonthKey !== mk) {
        statBase = {}; statMonthKey = mk;
        rows.forEach(function (m) { statBase[m.k] = m.k === 'fame' ? (S.fame || 0) : Math.round(v[m.k] || 0); });
      }
      var vals = rows.map(function (m) {
        var val = m.k === 'fame' ? (S.fame || 0) : Math.round(v[m.k] || 0);
        var prev = statBase[m.k];
        var delta = ((S.turns || 0) > 0 && prev != null && prev !== val) ? (val > prev ? ' up' : ' down') : '';
        prevStats[m.k] = val;
        return { m: m, val: val, delta: delta, arrow: delta === ' up' ? '▲' : (delta === ' down' ? '▼' : '') };
      });
      h += '<div class="hud-open"><div class="hud-stat-grid">';
      vals.forEach(function (r) {
        var m = r.m, val = r.val;
        var pct = m.k === 'fame' ? Math.min(100, val / 20 * 100) : (val > 0 ? Math.max(4, Math.min(100, val / 800 * 100)) : 0);
        var gr = m.k === 'fame' ? fameGradeOf(val) : gradeOf(val);
        h += '<div class="hs"' + (gr.next ? ' title="' + (isEnLang() ? ('Next rank ' + gr.nextG + ' · +' + gr.next + ' more') : ('다음 등급 ' + gr.nextG + '까지 +' + gr.next)) + '"' : '') + '>' +
          '<span class="hs-l">' + m.n + '</span>' +
          '<span class="hs-bar"><b style="width:' + pct + '%;background:' + m.c + '"></b></span>' +
          '<span class="hs-v' + r.delta + '">' + r.arrow + val + '</span>' +
          '<span class="hs-g">' + gr.g + '</span></div>';
      });
      h += '</div>';
      var shp = shapeOf(S.body);
      var eq = window.RG_SHOP ? RG_SHOP.equippedName() : '';
      h += '<div class="hud-body"><span>' + round1(S.body.h) + 'cm · ' + round1(S.body.w) + 'kg · ' + shp.n + '</span>' +
        (eq ? '<span class="bd-outfit">' + esc(eq) + '</span>' : '<span class="bd-outfit"></span>') +
        '<span class="bd-aff">친밀도 <b>♥ ' + Math.round(S.aff || 0) + '</b></span></div>';
      h += '</div>';
    }
    var box = $('stats');
    box.classList.toggle('open', !!statsOpen);
    box.classList.toggle('closed', !statsOpen);
    box.innerHTML = h;
    var faceImg = box.querySelector('.hb-face');
    if (faceImg) faceImg.onerror = function () {
      var fb = girlSrc(stageOf(S.age), outfitOf());
      if (faceImg.getAttribute('src') !== fb) faceImg.src = fb;
    };
    var tg = box.querySelector('[data-stat-act="toggle"]');
    if (tg) tg.addEventListener('click', function (e) {
      e.stopPropagation(); statsOpen = !statsOpen; renderStats();
    });
    var band = box.querySelector('.hud-band');
    if (band) {
      band.setAttribute('role', 'button');
      band.setAttribute('tabindex', '0');
      band.setAttribute('aria-label', '상태창 · 터치하면 자세히 보거나 간단히 봅니다');
      band.addEventListener('click', function (e) {
        if (e.target && e.target.closest && e.target.closest('[data-stat-act]')) return;
        statsOpen = !statsOpen; renderStats();
      });
      band.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); statsOpen = !statsOpen; renderStats(); }
      });
    }
    var btn = box.querySelector('[data-stat-act="hospital"]');
    if (btn) btn.addEventListener('click', function () { hideDialog(); sheetHospital(); });
    var gb = box.querySelector('[data-stat-act="goal"]');
    if (gb) gb.addEventListener('click', function (e) {
      if (e && e.stopPropagation) e.stopPropagation();
      try { openGoalSheet(); } catch (eGS) {}
    });
    var eb = box.querySelector('[data-stat-act="event"]');
    if (eb) eb.addEventListener('click', function (e) {
      if (e && e.stopPropagation) e.stopPropagation();
      try { openMonthEvent(); } catch (eEV) {}
    });
  }

  /* 2026-12-16 — 목표 표시를 메인 화면 1줄 칩으로 (사용자 지시).
     칩을 누를 때만 진로·목표 상세 시트가 열린다.
     교육·알바·일정 실행(batch) 중과 활동 장면이 열린 동안에는 띄우지 않는다. */
  function goalChipHTML() {
    if (!S || S.ended) return '';
    try { if (batch) return ''; } catch (eB) {}
    try { if (sceneOpen()) return ''; } catch (eS) {}
    var p = null;
    try { p = goalProgress(); } catch (eG) { p = null; }
    var ch = 0;
    try { ch = chapterOf(S.age); } catch (eC) {}
    var done = false, label = '🎯 목표 정하기', num = '', pct = 0;
    if (p && p.g && p.g.chapter === ch) {
      done = !!p.g.done;
      label = '🎯 ' + p.t.n + ' · ' + (LABEL[p.t.stat] || p.t.stat);
      var need = p.next != null ? p.next : p.g.targets[p.g.targets.length - 1];
      var abs = Math.round(p.g.base + need);
      num = done ? '달성 🏆' : (Math.round(p.cur) + '/' + abs);
      pct = done ? 100 : Math.round(p.pct);
    }
    return '<button type="button" class="hud-goal' + (done ? ' done' : '') + '" data-stat-act="goal"' +
      ' aria-label="목표와 진로 자세히 보기">' +
      '<span class="hg-t">' + esc(label) + '</span>' +
      (num ? '<span class="hg-n">' + num + '</span>' : '') +
      (num && !done ? '<span class="hg-bar"><b style="width:' + pct + '%"></b></span>' : '') +
      '<span class="hg-go">›</span></button>';
  }

  /* 2026-12-16 (사용자 확정) — 이번 달 사건은 자동으로 화면을 덮지 않는다.
     메인 화면의 작은 알림 칩을 눌렀을 때만 열리고, 그 달(계절 첫 달)을 넘기면 칩도 함께 사라진다. */
  function pendingEventItem() {
    if (!S || S.ended) return null;
    var f;
    try { f = fun(); } catch (eF) { return null; }
    var keep = 'm' + curMonthKey();
    var arr = (f && f.pending) || [];
    for (var i = 0; i < arr.length; i++) {
      if (arr[i] && arr[i].type === 'event' && arr[i].key === keep) return arr[i];
    }
    return null;
  }
  function eventChipHTML() {
    if (!S || S.ended) return '';
    try { if (batch) return ''; } catch (eB) {}
    try { if (sceneOpen()) return ''; } catch (eS) {}
    if (!pendingEventItem()) return '';
    return '<button type="button" class="hud-goal hud-event" data-stat-act="event"' +
      ' aria-label="이번 달 사건 열기">' +
      '<span class="hg-t">🎲 이번 달 사건 · 열기</span><span class="hg-go">›</span></button>';
  }

  function stageOf(age) { return age <= 12 ? 'child' : (age <= 15 ? 'teen' : 'late'); } /* 10~12 / 13~15 / 16~18 */
  function outfitOf() {
    var o = S && S.wardrobe ? S.wardrobe.outfit : 'basic';
    return o || 'basic';
  }
  function girlSrc(stage, outfit) {
    var o = outfit || 'basic';
    if (o.indexOf('start_') === 0) {
      if (stage === 'child') return A('girl_child_' + o + '.webp');
      o = { start_noble: 'dress', start_knight: 'knight', start_mage: 'suit', start_merchant: 'basic', start_drifter: 'cloak' }[o] || 'basic';
    }
    if (o === 'basic') return A('girl_' + stage + '.webp');
    return A('girl_' + stage + '_' + o + '.webp');
  }
  var shownStage = null, shownOutfit = null;
  function renderGirl() {
    var st = stageOf(S.age), of = outfitOf();
    var img = $('girl'), wrap = $('girlWrap');
    if (!img) return;
    var src = girlSrc(st, of);
    img.onerror = function () {
      var fb = girlSrc(st, 'basic');
      if (img.getAttribute('src') !== fb) img.src = fb;
    };
    if (shownStage === null && shownOutfit === null) {
      shownStage = st; shownOutfit = of;
      img.src = src;
      renderAcc();
      return;
    }
    if (shownStage === st && shownOutfit === of) { renderAcc(); return; }
    var firstStage = shownStage === null;
    shownStage = st; shownOutfit = of;
    var host = wrap || img;
    host.classList.add('swap');
    after(180, function () {
      img.src = src;
      host.classList.remove('swap');
      renderAcc();
    });
  }
  function renderAcc() {
    var img = $('girl');
    if (!img) return;
    var ids = (S && S.wardrobe && S.wardrobe.acc) || [];
    if (window.RG_ACC) {
      try { RG_ACC.render(img, ids, stageOf(S.age), outfitOf()); return; } catch (e) {}
    }
    var old = $('accLayer');
    if (old) old.innerHTML = '';
  }

  function renderCmd() {
    var sick = S.ill > 0;
    var h = $('cmdHospital');
    if (h) { if (sick) h.classList.add('alert'); else h.classList.remove('alert'); }
    var sp = $('cmdHospitalLabel');
    if (sp) sp.textContent = sick ? '병원!' : '병원';
  }

  function busyLayer() {
    var sc = $('sceneLayer'), mp = $('mapLayer');
    return (sc && !sc.hidden) || (mp && !mp.hidden);
  }

  function initRoomFx() {
    /* 창가 빛줄기 속을 떠도는 먼지 — 코드로만 만든다(0MB). 한 번만 채운다. */
    var box = $('rxDust');
    if (!box || box.childElementCount) return;
    for (var i = 0; i < 14; i++) {
      var d = document.createElement('i');
      var x = 5 + Math.random() * 38, y = 20 + Math.random() * 68;
      d.style.left = x.toFixed(1) + '%';
      d.style.top = y.toFixed(1) + '%';
      var sz = (1.2 + Math.random() * 1.6).toFixed(1);
      d.style.width = sz + 'px';
      d.style.height = sz + 'px';
      d.style.animationDuration = (9 + Math.random() * 11).toFixed(1) + 's';
      d.style.animationDelay = (-Math.random() * 20).toFixed(1) + 's';
      d.style.setProperty('--dx', (Math.random() * 46 - 16).toFixed(0) + 'px');
      box.appendChild(d);
    }
  }
  function paintCmdIcons() {
    /* 하단 메뉴 9칸의 세공 아이콘은 첫 화면에서 바로 보여야 하므로 지연 없이 채운다 */
    var imgs = document.querySelectorAll('#cmdbar .cmd i.ci img[data-a]');
    for (var i = 0; i < imgs.length; i++) {
      var p2 = imgs[i].getAttribute('data-a');
      if (!p2) continue;
      var u = A(p2);
      if (imgs[i].getAttribute('src') !== u) imgs[i].src = u;
    }
  }
  function renderAll() {
    after(0, refreshButlerDot);
    if (!S) return;
    renderTop();
    renderStats();
    renderGirl();
    paintExpr();
    renderCmd();
    try { if (window.RG_PET && RG_PET.refresh) RG_PET.refresh(); } catch (e5) {}
    try { applyOnboardMenus(); } catch (eOnb2) {}
    var introOpen = $('introLayer') && !$('introLayer').hidden;
    var sheetClosed = $('sheetWrap') && $('sheetWrap').hidden;
    if (!S.ended && !batch && !introOpen && sheetClosed && !sheetLock && !busyLayer() && festivalDue() &&
        !($('miniLayer') && !$('miniLayer').hidden)) {
      after(420, function () {
        if (S && festivalDue() && !sheetLock && $('sheetWrap').hidden && !busyLayer()) openFestival();
      });
    }
    if (S && !S.ended && fun().pending.length) pumpFunSoon();
  }

  /* ---------------- sheets ---------------- */
  var __sheetClosed = { title: '', at: 0, n: 0 };
  function openSheet(title, html, locked, mode) {
    spotHide();
    /* 같은 시트가 닫히자마자 다시 열리는 폭주를 막는다 —
       (문 닫기·큐 재진입이 서로 물려 같은 창이 무한히 뜨던 제보 대응) */
    if (!locked && __sheetClosed.title === title && (performance.now() - __sheetClosed.at) < 420) {
      if (__sheetClosed.n >= 2) return;
      __sheetClosed.n++;
    } else {
      __sheetClosed.n = 0;
    }
    hideDialog();
    sheetLock = !!locked;
    var wrap = $('sheetWrap');
    if (mode === 'event') {
      /* 사건 카드는 상태창·하단 버튼과 겹치지 않게, 그 위쪽 빈 영역 안에만 둔다 */
      var top = 54, bottom = 246;
      try {
        var tb = document.querySelector('.topbar');
        var st = $('stats');
        if (tb) top = Math.round(tb.getBoundingClientRect().bottom) + 6;
        if (st) bottom = Math.round(window.innerHeight - st.getBoundingClientRect().top) + 6;
      } catch (e) {}
      top = Math.max(8, Math.min(top, 96));
      bottom = Math.max(8, Math.min(bottom, Math.round(window.innerHeight * 0.40)));
      wrap.style.setProperty('--ev-top', top + 'px');
      wrap.style.setProperty('--ev-bottom', bottom + 'px');
      wrap.classList.add('event-mode');
    } else {
      wrap.classList.remove('event-mode');
    }
    if (mode === 'festival') wrap.classList.add('fest-mode');
    else wrap.classList.remove('fest-mode');
    $('sheetTitle').textContent = title;
    $('sheetBody').innerHTML = html;
    wrap.hidden = false;
    $('sheetClose').hidden = !!locked;
    $('sheetBody').scrollTop = 0;
  }
  function closeSheet() {
    if (spotPending) after(420, spotTry);
    try { if (S && S.onboard) applyOnboardMenus(); } catch (eOb) {}
    if (bkOpenMark === 'show') {
      bkOpenMark = '';
      settings.tipBackup = true;
      try { store.set(K_SET, settings); } catch (eT) {}
    }
    try { __sheetClosed.title = $('sheetTitle').textContent || ''; __sheetClosed.at = performance.now(); } catch (e) {}
    $('sheetWrap').classList.remove('event-mode');
    $('sheetWrap').classList.remove('fest-mode');
    $('sheetWrap').hidden = true;
    $('sheetBody').innerHTML = '';
    sheetLock = false;
    /* 한 달 실행 중이던 축제 시트를 그냥 닫았다면 실행을 멈춘 채 두지 않는다 */
    if (festSheetBatch) {
      festSheetBatch = false;
      if (batch && batch.paused) {
        skipFestKey = festKey();
        batch.paused = false;
        after(420, batchStep);
      }
    }
    if (S && !S.ended && fun().pending.length) pumpFunSoon();
    flushIdle();
  }

  function rowAct(ico, name, sub, act, id, opts) {
    opts = opts || {};
    var btn = opts.disabled
      ? '<button class="go locked" data-act="locked" data-lock="' + esc(opts.lockNote || '아직 조건을 갖추지 못했습니다') + '">' + (opts.btn || '조건 확인') + '</button>'
      : '<button class="go' + (opts.alt ? ' alt' : '') + '" data-act="' + act + '" data-id="' + id + '">' + (opts.btn || '실행') + '</button>';
    return '<div class="row' + (opts.disabled ? ' bad' : '') + '">' +
      '<div class="ico">' + ico + '</div>' +
      '<div class="txt"><div class="nm">' + name + (opts.tag ? ' <span class="tag">' + opts.tag + '</span>' : '') + '</div>' +
      '<div class="sub">' + sub + (opts.disabled && opts.lockNote ? '<div class="lock-note">' + esc(opts.lockNote) + '</div>' : '') + '</div></div>' +
      btn + '</div>';
  }

  function sheetTalk() {
    var h = '<p class="sheet-note">' + esc(S.name) + waGwa(S.name) + ' 이야기를 나눕니다. 대화는 시간을 쓰지 않지만, 한 순간에 세 번까지만 마음이 움직입니다.</p>';
    h += '<div class="lines"><span class="pill">친밀도 ' + S.aff + ' / 100</span><span class="pill">이번 순 대화 ' + S.talkSlot + ' / 3</span></div>';
    TALKS.forEach(function (t) {
      var sub = t.desc;
      var dis = (t.gold && S.gold + t.gold < 0) || S.talkSlot >= 3;
      var lockNote = S.talkSlot >= 3 ? '이번 순 대화는 세 번을 다 썼습니다. 다음 순에 다시 이야기해 주세요'
        : (t.gold && S.gold + t.gold < 0 ? '골드가 ' + fmt(-(S.gold + t.gold)) + 'G 모자랍니다 (지금 ' + fmt(S.gold) + 'G / 필요 ' + fmt(-t.gold) + 'G)' : '');
      h += rowAct(t.ico, t.n, sub, 'talk', t.id, { disabled: dis, lockNote: lockNote, btn: '대화' });
    });
    if (S.bday) {
      var z = zodiacOf(S.bday.m, S.bday.d);
      h += '<p class="sheet-note" style="margin-top:8px">생일 ' + S.bday.m + '월 ' + S.bday.d + '일 · ' + z.ico + ' ' + z.n + ' · ' + bloodOf(S.blood).n + '</p>';
    }
    openSheet('대화', h);
  }

  /* 식단 효과를 깔끔한 태그 칩으로 — 범위는 그대로 보여 준다 */
  function dietTagsHTML(d) {
    var out = [];
    out.push('<i class="' + (d.cost ? 'cost' : 'free') + '">' + (d.cost ? d.cost + 'G / 순' : '비용 없음') + '</i>');
    var any = false;
    for (var k in d.fx) {
      var v = d.fx[k];
      if (!v || (Array.isArray(v) && !v[0] && !v[1])) continue;
      any = true;
      var txt = Array.isArray(v) ? (v[0] === v[1] ? '' + v[0] : v[0] + '~' + v[1]) : (v > 0 ? '+' + v : '' + v);
      var nm = k === 'stress' ? '피로' : (k === 'hp' ? '체력' : (LABEL[k] || k));
      var good = k === 'stress' ? (Array.isArray(v) ? v[1] <= 0 : v <= 0) : (Array.isArray(v) ? v[0] >= 0 : v >= 0);
      out.push('<i class="' + (good ? 'up' : 'down') + '">' + nm + ' ' + txt + '</i>');
    }
    if (!any) out.push('<i class="keep">체중 유지</i>');
    else if (d.w > 0) out.push('<i class="down">체중 +</i>');
    else if (d.w < 0) out.push('<i class="up">체중 −</i>');
    return '<div class="dc-tags">' + out.join('') + '</div>';
  }

  function bodyGaugeHTML() {
    var b = S.body || { w: 0, h: 0 };
    var bmi = b.h ? (b.w / Math.pow(b.h / 100, 2)) : 21;
    var pct = clamp((bmi - 15) / 12 * 100, 2, 98);
    var zThin = 21, zChub = 71;
    var sh = shapeOf(b);
    var lab = [['thin', '마름'], ['normal', '보통'], ['chubby', '통통']];
    var h = '<div class="body-gauge"><div class="bg-h"><b>체형 · ' + sh.n + '</b>' +
      '<span>BMI ' + round1(bmi) + '</span></div>' +
      '<div class="bg-track"><i style="left:' + zThin + '%"></i><i style="left:' + zChub + '%"></i>' +
      '<span class="bg-pin" style="left:' + pct + '%"></span></div>' +
      '<div class="bg-labels">' + lab.map(function (x) {
        return '<span class="' + (sh.id === x[0] ? 'on' : '') + '">' + x[1] + '</span>';
      }).join('') + '</div>' +
      '<div class="bg-nums"><span>몸무게 <b>' + round1(b.w) + 'kg</b></span><span>키 <b>' + round1(b.h) + 'cm</b></span>' +
      '<span class="std">표준 ' + idealWeight(b.h) + 'kg</span></div></div>';
    return h;
  }

  function sheetDiet() {
    var h = '<p class="sheet-note">한 순(10일)마다 자동으로 지출되는 식사입니다. 식단은 키와 체중, 체형에도 천천히 영향을 줍니다.</p>';
    /* 보유 식자재 배지 — 냉장고에 있는 물고기·채소가 식비를 깎아 준다 */
    try {
      var haveF = window.RG_LIFE && RG_LIFE.pantryCount ? RG_LIFE.pantryCount('fish') : 0;
      var haveC = window.RG_LIFE && RG_LIFE.pantryCount ? RG_LIFE.pantryCount('crop') : 0;
      var haveAll = haveF + haveC;
      var cur = DIETS[S.diet] || DIETS.normal;
      var cut = Math.min(Math.ceil((cur.cost || 0) * 0.5), Math.min(2, haveAll) * 4);
      h += '<div class="diet-card on" style="margin-bottom:8px"><div class="dc-top"><span class="dc-ico">🥬</span>' +
        '<div class="dc-nm">보유 식자재 ' + haveAll + '개 <span class="dc-now">냉장고</span></div></div>' +
        '<div class="dc-desc">물고기 ' + haveF + ' · 채소 ' + haveC + ' — 다음 순 식비에서 ' +
        (haveAll ? '<b>최대 ' + cut + 'G</b>를 아낍니다 (식자재 1~2개 사용)' : '아직 없습니다. 낚시·텃밭으로 채우면 식비가 줄어듭니다') + '</div></div>';
    } catch (eBadge) {}

    Object.keys(DIETS).forEach(function (k) {
      var d = DIETS[k];
      var on = S.diet === k;
      var lack = d.cost && S.gold < d.cost;
      h += '<div class="diet-card' + (on ? ' on' : '') + '">' +
        '<div class="dc-top"><span class="dc-ico">' + d.ico + '</span>' +
        '<div class="dc-nm">' + d.n + (on ? ' <span class="dc-now">현재</span>' : '') + '</div>' +
        (on ? '' : '<button class="dc-go" data-act="diet" data-id="' + k + '">선택</button>') + '</div>' +
        '<div class="dc-desc">' + d.desc + '</div>' +
        dietTagsHTML(d) +
        (lack && !on ? '<div class="dc-warn">소지금 ' + fmt(S.gold) + 'G로는 첫 순 식비가 ' + fmt(d.cost - S.gold) + 'G 모자랍니다 · 골드가 부족하면 일반 식사로 돌아갑니다</div>' : '') +
        '</div>';
    });
    h += bodyGaugeHTML();
    openSheet('식단', h);
  }

  /* ---------------- schedule: 한 달을 세 칸으로 ---------------- */
  function monthLogOf(slot) {
    var arr = S.monthLog || [];
    for (var i = 0; i < arr.length; i++) if (arr[i] && arr[i].slot === slot) return arr[i];
    return null;
  }
  function planCardHTML(slot) {
    var done = slot < S.slot;
    var sp = done ? ((S.planUsed && S.planUsed[slot]) || null) : planGet(slot);
    var other = !!(sp && sp.k === 'other');
    var it = (sp && !other) ? planItem(sp) : null;
    var cls = 'plan-card';
    if (done) cls += ' done';
    if (!done && slot === S.slot) cls += ' on';
    if (!it) cls += ' empty';
    var ico = it ? it.ico : (done ? '✔' : '＋');
    var nm = it ? it.n : (done ? '지나간 순' : '비어 있음');
    var sub = '';
    if (it) {
      var e = specEst(sp);
      var bits = [];
      if (sp.k === 'job') bits.push('급여 ' + fmt(e.payLo) + '~' + fmt(e.payHi) + 'G');
      else if (e.cost) bits.push((sp.k === 'class' ? '수강료 ' : '비용 ') + e.cost + 'G');
      else bits.push('무료');
      var f = [];
      for (var k in e.fx) {
        if (!e.fx[k]) continue;
        f.push((k === 'stress' ? '피로' : (LABEL[k] || k)) + ' ' + (e.fx[k] > 0 ? '+' : '') + e.fx[k]);
      }
      sub = bits.join(' · ') + (f.length ? '<br>' + f.slice(0, 3).join(' · ') : '');
    } else if (done) {
      var ml = monthLogOf(slot);
      sub = ml ? (ml.tierName || '완료') + (ml.pay ? ' · ' + fmt(ml.pay) + 'G' : '') : (other ? '다른 일로 보냄' : '기록 없음');
    } else {
      sub = '눌러서 배정';
    }
    return '<button class="' + cls + '" data-act="planPick" data-id="' + slot + '"' + (done ? ' disabled' : '') + '>' +
      '<span class="pc-k">' + SLOTS[slot] + (slot === S.slot && !done ? '<i>이번</i>' : '') + '</span>' +
      '<span class="pc-ico">' + ico + '</span>' +
      '<b class="pc-name">' + esc(nm) + '</b>' +
      '<span class="pc-sub">' + sub + '</span>' +
      '</button>';
  }

  /* 2026-12-16 — 스케줄·결과 요약의 큰 목표 배너를 없애고, '기다리는 일'만 한 줄로 남긴다.
     목표 진행도는 메인 화면의 1줄 칩과 「목표와 진로」 시트가 보여 준다(사용자 지시). */
  function planBannerHTML() {
    var f = fun();
    var kinds = [];
    (f.pending || []).forEach(function (x) {
      if (x.type === 'goalPick') return;   /* 2026-12-16 — 목표 선택은 메인 1줄 칩이 맡는다 */
      var k = x.type === 'event' ? '이번 달 사건' :
        (x.type === 'rival' ? '라이벌 조우' : (x.type === 'birthday' ? '생일' : '목표 달성 소식'));
      if (kinds.indexOf(k) < 0) kinds.push(k);
    });
    if (!kinds.length) return '';
    return '<div class="plan-banner"><span class="pb-ico">📬</span><div class="pb-tx">' +
      '<span class="pb-k">기다리는 일</span>' +
      '<b class="pb-t">' + esc(kinds.join(' · ')) + '</b>' +
      '<span class="pb-s"><span>눌러서 확인하세요</span></span></div>' +
      '<button class="pb-btn" data-act="fun" data-id="pending">확인하기</button></div>';
  }

  /* 2026-12-23 — 3개월 연속 실행 전에 몇 개월을 어떤 편성으로 돌릴지 미리 보여 준다 */
  function upcomingMonthsText(n) {
    var out = [];
    for (var i = 0; i < n; i++) {
      var mm = S.month + i, aa = S.age;
      while (mm > 12) { mm -= 12; aa++; }
      out.push(isEnLang() ? (MON_EN[mm - 1] + (aa !== S.age ? ' (age ' + aa + ')' : '')) : (mm + '월'));
    }
    return out[0] + ' → ' + out[out.length - 1];
  }
  function planSlotNames(useLast) {
    var names = [], en = isEnLang();
    for (var i = 0; i < 3; i++) {
      var sp = planGet(i);
      if (!sp && useLast && Array.isArray(S.lastPlan) && S.lastPlan[i]) sp = S.lastPlan[i];
      var it = sp ? planItem(sp) : null;
      var nm = it ? it.n : (en ? 'Free Rest' : '자유 휴식');
      if (en) { try { nm = RG_I18N.t(nm); } catch (e1) {} }
      names.push(nm);
    }
    return names;
  }
  function planPreviewHTML(n, useLast) {
    var en = isEnLang();
    var names = planSlotNames(useLast);
    return '<div class="plan-pv">' +
      '<b>' + (en ? (n + '-month preview · ' + upcomingMonthsText(n)) : ('3개월 미리보기 · ' + n + '개월 (' + upcomingMonthsText(n) + ')')) + '</b>' +
      '<span>' + (en ? 'Same plan every month: ' : '매달 같은 편성으로 실행: ') + '<i>' + esc(names.join(' · ')) + '</i></span>' +
      '<span>' + (en ? 'Birthdays, rivals and proposals wait until the run ends — they will not stop it.' : '생일·라이벌·제안은 연속 실행을 멈추지 않고 끝난 뒤 차례로 열립니다.') + '</span></div>';
  }
  function planOverviewHTML() {
    var rem = planRemain();
    var tot = planTotals();
    var h = planBannerHTML();
    /* 초반 훅: 진로 갈림길 · 이달의 변수 · 새 소식 카드 */
    try { if (window.EARLY && EARLY.planChipHTML) h += EARLY.planChipHTML(); } catch (ehC) {}
    try { if (window.LIVING && LIVING.chipHTML) h += LIVING.chipHTML(); } catch (lvC) {}
    if (S.ill > 0) {
      var canPay = S.gold >= 200;
      h += '<div class="ill-banner" style="display:flex;align-items:center;gap:9px;margin:0 0 9px;padding:10px 11px;border-radius:13px;background:linear-gradient(160deg,rgba(255,226,220,.96),rgba(255,244,236,.9));border:1.5px solid rgba(196,70,60,.6);box-shadow:0 2px 10px rgba(120,20,10,.16)">' +
        '<span style="font-size:24px;line-height:1">🤒</span><div style="flex:1;min-width:0"><b style="display:block;font-size:13px;color:#7a1f16">' + (isEnLang() ? 'She is ill in bed' : '앓아누워 있습니다') + '</b>' +
        '<span style="display:block;font-size:11px;line-height:1.45;color:#6a3a30;margin-top:2px">' + (isEnLang() ? 'Only rest-only schedules can run. Visit the hospital (200G) to cure her at once.' : '휴식만 채운 편성만 실행할 수 있습니다. 병원 진찰·치료(200G)로 바로 낫게 해 주세요.') + '</span></div>' +
        '<button class="btn btn-main ib-go" data-act="illHeal" style="flex:none;padding:9px 11px;border-radius:11px;font-weight:800;white-space:nowrap">' + (isEnLang() ? '🏥 Hospital' : '🏥 병원 가기') + '</button></div>';
      if (!canPay && S.gold < 200) {
        h += '<p class="plan-warn">' + (isEnLang() ? 'Treatment costs 200G — you have ' + fmt(S.gold) + 'G. Rest a while to recover.' : '진찰·치료비 200G가 필요합니다 (지금 ' + fmt(S.gold) + 'G). 휴식으로 버티며 골드를 모으세요.') + '</p>';
      }
    }
    h += presetRowHTML();
    h += '<div class="plan-hint"><span class="ph-i">❖</span><span>' + season().label + ' <b>' + S.month + '월</b> · ' +
      '칸을 눌러 활동을 고르고 <b>한 달 실행</b>' +
      (tot.filled < tot.n ? ' · 빈 칸은 자유 휴식' : '') +
      '</span><button class="plan-help-btn" data-act="planHelp" aria-label="편성 안내">?</button></div>';
    h += '<div class="plan-help" id="planHelp">' +
      '<p data-i18n-html="Plan a whole month at once in <b>early · mid · late</b> slots. Press <b>Run Month</b> and three scenes unfold one after another.">한 달을 <b>상순·중순·하순</b> 세 칸으로 한 번에 편성합니다. <b>한 달 실행</b>을 누르면 세 장면이 이어서 펼쳐집니다.</p>' +
      '<p data-i18n-html="In a month when the season changes (Mar · Jun · Sep · Dec) a choice event visits once; if you don\'t open it that month, it passes quietly. Empty slots are filled with <b>Free Rest</b> when you run.">계절이 바뀌는 달(3·6·9·12월)에 선택 사건이 한 번 찾아오고, 그 달에 열지 않으면 조용히 지나갑니다. 비어 있는 칸은 실행할 때 <b>자유 휴식</b>으로 채워집니다.</p>' +
      '<p data-i18n-html="Adventure or Royal Audience uses up that part of the month, and the remaining parts go as planned. Mini-games can be practised any time in <b>Record &gt; Mini-games</b>.">무사수행·왕실 알현을 다녀오면 그 순을 쓰고, 남은 순은 편성한 대로 이어집니다. 미니게임은 <b>기록 &gt; 미니게임</b>에서 언제든 연습할 수 있습니다.</p>' +
      '</div>';
    h += '<div class="plan-grid">';
    for (var i = 0; i < 3; i++) h += planCardHTML(i);
    h += '</div>';
    h += '<div class="plan-quick">' +
      '<button class="pq" data-act="planFillFirst">상순 활동으로 채우기</button>' +
      '<button class="pq" data-act="planLast"' + (S.lastPlan ? '' : ' disabled') + '>지난달 편성</button>' +
      '<button class="pq" data-act="planClear">비우기</button>' +
      '</div>';

    var after = S.gold - tot.cost + tot.payLo;
    h += '<div class="plan-sum">' +
      '<div class="ps-row"><span>예상 수강료·비용</span><b class="neg">' + (tot.cost ? '-' + fmt(tot.cost) + 'G' : '0G') + '</b></div>' +
      '<div class="ps-row"><span>예상 급여</span><b class="pos">' + (tot.payLo || tot.payHi ? '+' + fmt(tot.payLo) + '~' + fmt(tot.payHi) + 'G' : '0G') + '</b></div>' +
      '<div class="ps-row"><span>예상 피로</span><b class="' + (S.st.stress + (tot.fx.stress || 0) >= 86 ? 'neg' : '') + '">' +
      (tot.fx.stress ? (tot.fx.stress > 0 ? '+' : '') + tot.fx.stress : '0') + ' · ' + Math.round(S.st.stress) + ' → ' +
      Math.round(clamp(S.st.stress + (tot.fx.stress || 0), 0, 100)) + '</b></div>' +
      '<div class="ps-row"><span>실행 후 소지금</span><b>' + fmt(after) + 'G</b></div>' +
      '</div>';

    var chips = '';
    for (var k in tot.fx) {
      if (k === 'stress' || !tot.fx[k]) continue;
      chips += '<i>' + (LABEL[k] || k) + ' ' + (tot.fx[k] > 0 ? '+' : '') + tot.fx[k] + '</i>';
    }
    if (chips) h += '<div class="plan-fx">' + chips + '</div>';
    h += planPreviewHTML(3, true);

    if (tot.cost > S.gold) {
      h += '<p class="plan-warn">골드가 <b>' + fmt(tot.cost - S.gold) + 'G</b> 부족합니다. 수강료가 낮은 활동으로 바꾸거나 지금은 실행할 수 없습니다.</p>';
    }
    if (S.st.stress + (tot.fx.stress || 0) >= 86) {
      h += '<p class="plan-warn">피로가 86을 넘으면 달을 마치기 전에 앓아누울 수 있습니다.</p>';
    }
    h += '<div class="plan-pace"><span>장면</span>' + paceRowHtml() + '</div>';
    var runFrom = SLOTS[S.slot] + (rem.length > 1 ? ' → ' + SLOTS[2] : '');
    h += tot.cost > S.gold
      ? '<button class="btn btn-main wide plan-run" data-act="locked" data-lock="골드가 ' + fmt(tot.cost - S.gold) + 'G 모자랍니다 (지금 ' + fmt(S.gold) + 'G / 필요 ' + fmt(tot.cost) + 'G). 수강료가 낮은 활동으로 바꾸거나 아르바이트를 먼저 넣어 주세요">한 달 실행 · ' + runFrom + '</button>'
      : '<button class="btn btn-main wide plan-run" data-act="planRun">한 달 실행 · ' + runFrom + '</button>';
    h += '<div class="plan-quick" style="margin-top:7px">' +
      '<button class="pq" data-act="fun" data-id="repeatRun">지난달 편성으로 실행</button>' +
      '<button class="pq" data-act="fun" data-id="runMonths:3">3개월 연속 편성</button></div>';
    return h;
  }

  function planPickerHTML() {
    var slot = planEditSlot;
    var h = '<p class="sheet-note"><b>' + SLOTS[slot] + '</b>에 배정할 활동을 고르세요. <b>3칸 모두</b>를 누르면 남은 칸이 같은 활동으로 한 번에 채워집니다.</p>';
    h += '<div class="tabs">' +
      ['class:수업', 'job:아르바이트', 'rest:휴식'].map(function (x) {
        var p = x.split(':');
        return '<button class="tab' + (currentTab === p[0] ? ' on' : '') + '" data-act="tab" data-id="' + p[0] + '">' + p[1] + '</button>';
      }).join('') + '</div>';
    h += '<button class="pq wide back" data-act="planBack">← 편성으로 돌아가기</button>';

    var rows = [];
    if (currentTab === 'class') {
      CLASSES.forEach(function (c) { rows.push({ k: 'class', id: c.id, it: c }); });
    } else if (currentTab === 'job') {
      JOBS.forEach(function (j) { rows.push({ k: 'job', id: j.id, it: j }); });
    } else {
      RESTS.forEach(function (r) {
        if (r.id === 'vacation') return;   /* 옛 세이브 호환용 — 목록에는 여행 4종만 */
        rows.push({ k: 'rest', id: r.id, it: r });
      });
    }

    rows.forEach(function (r) {
      var it = r.it, sp = specOf(r.k, r.id);
      var e = specEst(sp);
      var prob = r.k === 'rest' ? null : reqProblem(r.k, it);
      var dis = !!prob || (e.cost > S.gold);
      var sub = '';
      if (r.k === 'job') sub = '급여 ' + fmt(e.payLo) + '~' + fmt(e.payHi) + 'G';
      else if (e.cost) sub = (r.k === 'class' ? '수강료 ' : '비용 ') + e.cost + 'G';
      else sub = '비용 없음';
      var f = [];
      for (var k in e.fx) {
        if (!e.fx[k]) continue;
        f.push((k === 'stress' ? '피로' : (LABEL[k] || k)) + ' ' + (e.fx[k] > 0 ? '+' : '') + e.fx[k]);
      }
      if (f.length) sub += ' · ' + f.join(' · ');
      if (r.k === 'class') sub += '<div style="margin-top:3px">' + CLASS_LV[classLvOf(it.id) - 1].n + (classNextOf(it.id) ? ' · 다음 단계까지 ' + classNextOf(it.id).need + '회' : ' · 최고 단계') + '</div>';
      if (r.k === 'job') sub += '<div style="margin-top:3px">일솜씨 ' + '★'.repeat(jobRepOf(it.id)) + '☆'.repeat(5 - jobRepOf(it.id)) + ' (' + ((S.jobCnt && S.jobCnt[it.id]) || 0) + '회)</div>';
      var lockNote2 = prob || (e.cost > S.gold ? '골드가 ' + fmt(e.cost - S.gold) + 'G 모자랍니다 (지금 ' + fmt(S.gold) + 'G / 필요 ' + fmt(e.cost) + 'G)' : '');
      if (lockNote2) sub += '<div class="lock-note">' + lockNote2 + '</div>';
      var on = (function () { var p = planGet(slot); return p && p.k === r.k && p.id === r.id; })();
      h += '<div class="row' + (dis ? ' bad' : '') + '">' +
        '<div class="ico">' + it.ico + '</div>' +
        '<div class="txt"><div class="nm">' + esc(it.n) + (on ? ' <span class="tag on">배정됨</span>' : '') + '</div>' +
        '<div class="sub">' + sub + '</div></div>' +
        (dis ? '<button class="go locked" data-act="locked" data-lock="' + esc(lockNote2) + '">배정</button>'
             : '<div class="go2">' +
          '<button class="go" data-act="planSet" data-id="' + r.k + ':' + r.id + '">배정</button>' +
          '<button class="go alt" data-act="planAll" data-id="' + r.k + ':' + r.id + '">3칸 모두</button>' +
          '</div>') +
        '</div>';
    });
    h += '<p class="sheet-note" style="margin-top:6px">수업은 6회·15회를 채우면 중급·상급으로 올라 효과와 수강료가 함께 커집니다.</p>';
    return h;
  }

  function sheetSchedule() {
    if (S.ended) return;
    if (planEditSlot !== null && planEditSlot < S.slot) planEditSlot = null;
    if (planEditSlot !== null && planEditSlot > 2) planEditSlot = null;
    if (planEditSlot === null) {
      openSheet('스케줄', planOverviewHTML());
    } else {
      openSheet('스케줄 · ' + SLOTS[planEditSlot] + ' 편성', planPickerHTML());
    }
  }

  /* ---------------- 한 달 연속 실행 ---------------- */
  var batch = null;

  function batchNextLabel() {
    var nx = S.slot + 1;
    if (nx > 2) return '월말 정산';
    if ((S.month === 4 || S.month === 10) && nx === 1 && !S.fest[festKey()]) return '축제의 무대';
    var it = planItem(planGet(nx));
    return SLOTS[nx] + (it ? ' · ' + it.n : '');
  }

  /* 병상일 때는 '남은 칸이 모두 휴식/빈칸'이면 한 달 실행을 허용한다 (소프트락 해소) */
  function illRestOk() {
    var rem = planRemain();
    for (var i = 0; i < rem.length; i++) { var p = planGet(rem[i]); if (p && p.k !== 'rest') return false; }
    return true;
  }
  function planSnapNow() {
    var snap = [];
    for (var i = 0; i < 3; i++) { var p = planGet(i); snap.push(p && p.k && p.id && p.k !== 'other' ? { k: p.k, id: p.id } : { k: 'rest', id: 'rest' }); }
    return snap;
  }
  function startBatch(n) {
    var rem = planRemain();
    var auto = 0;
    rem.forEach(function (i) { if (!planGet(i)) { planSet(i, 'rest', 'rest'); auto++; } });
    var tot = planTotals();
    if (tot.cost > S.gold) {
      toast('골드가 ' + fmt(tot.cost - S.gold) + 'G 부족합니다. 편성을 조금 줄여 주세요');
      sheetSchedule();
      return false;
    }
    var snap = planSnapNow();
    batch = { log: [], gold0: S.gold, stress0: S.st.stress, month0: S.month, age0: S.age, auto: auto,
      monthsLeft: Math.max(0, (n || 1) - 1), monthsDone: 1, planned: Math.max(1, n || 1), planSnap: snap,
      startAge: S.age, startMonth: S.month, endAge: S.age, endMonth: S.month, months: [{ age: S.age, month: S.month }], lastBeat: Date.now() };
    planEditSlot = null;
    closeSheet();
    if (auto) toast('비어 있던 ' + auto + '칸은 자유 휴식으로 채웠습니다');
    save();
    after(settings.sceneMode === 'all' ? 180 : 50, batchStep);
    return true;
  }
  function runMonth() {
    if (!S || S.ended) return;
    if (batch) { if (!clearStaleBatch()) return; }
    if (S.ill > 0) {
      if (!illRestOk()) { toast('몸져누워 있습니다. 병원에 가거나 휴식만 남겨 주세요'); sheetSchedule(); return; }
      toast('몸져누워 있어 휴식만 진행합니다');
    }
    startBatch(1);
  }
  /* 같은 편성(지금 편성)을 n개월 연속 실행 */
  function runMonths(n) {
    if (!S || S.ended) return;
    if (batch) { if (!clearStaleBatch()) return; }
    n = Math.max(1, n || 1);
    if (S.ill > 0) {
      if (!illRestOk()) { toast('몸져누워 있습니다. 병원에 가거나 휴식만 남겨 주세요'); sheetSchedule(); return; }
      toast('몸져누워 있어 휴식만 진행합니다');
    }
    /* 2026-12-23 — 요약 시트에서 누르면 이번 달 편성이 비어 있어 지난달 편성이 휴식×3으로
       덮이던 문제: 빈 편성이면 지난달 편성을 그대로 채운 뒤 연속 실행한다. */
    var anyPlan = false;
    planRemain().forEach(function (i) { if (planGet(i)) anyPlan = true; });
    if (!anyPlan && Array.isArray(S.lastPlan) && applyLastPlan()) {
      toast(isEnLang() ? 'No plan set for this month — filled with last month\'s plan' : '이번 달 편성이 비어 있어 지난달 편성으로 채웠습니다');
    }
    startBatch(n);
  }
  /* 집행 중 표시(batch)만 남은 채 아무것도 돌지 않는 먹통을 스스로 푼다 */
  function clearStaleBatch() {
    if (!batch) return true;
    if (sheetUp()) return false;
    /* 2026-12-23 — 활동 장면(sceneLayer)이 떠 있는 것은 정상 진행이다. 장면을 빼먹어서
       정상 속도(1700+1500+1500ms=4.7초) 장면 도중 4초 만에 '멈춰 있던 진행'으로 잘못 회수됐다. */
    var ids = ['festLayer', 'sceneLayer', 'miniLayer', 'battleLayer', 'mapLayer', 'townLayer', 'outLayer', 'campLayer', 'chatLayer'];
    for (var i = 0; i < ids.length; i++) { var e = $(ids[i]); if (e && !e.hidden) return false; }
    var now = Date.now();
    if (!batch.lastBeat) batch.lastBeat = now;
    if (batch.paused) { batch.pausedAt = 0; return false; }
    /* 4초 → 20초: 정상 연출·전환을 회수로 오인하지 않도록 충분히 기다린 뒤에만 먹통으로 본다 */
    if (now - batch.lastBeat < 20000) return false;
    batch = null;
    try { renderAll(); } catch (e) {}
    return true;
  }
  /* 장면 연출이 한 박자 진행할 때마다 호출되어 마지막 진행 시각을 갱신한다 (scene.js에서 호출) */
  function batchBeat() { if (batch && !batch.paused) batch.lastBeat = Date.now(); }

  /* 한 달 실행이 paused 상태로 남아 아무것도 못 하는 경우를 스스로 푼다.
     (축제 시트가 다른 시트로 밀리거나 닫히는 경로가 하나라도 어긋나면 진행이 멈춘 것처럼 보였다) */
  function batchWatchdog() {
    if (batch && !batch.paused) { try { if (clearStaleBatch()) { batch = null; toast(isEnLang() ? 'A stuck run was cleared — please press Run again' : '멈춰 있던 진행을 정리했습니다. 다시 실행해 주세요'); } } catch (eSW) {} }
    if (!batch || !batch.paused) { return; }
    if (dialogOpen() || sheetUp()) { batch.pausedAt = 0; return; }
    var ids2 = ['festLayer', 'sceneLayer', 'miniLayer', 'battleLayer', 'mapLayer', 'townLayer', 'outLayer', 'campLayer', 'chatLayer'];
    for (var k = 0; k < ids2.length; k++) {
      var e2 = $(ids2[k]);
      if (e2 && !e2.hidden) { batch.pausedAt = 0; return; }
    }
    var now2 = Date.now();
    if (!batch.pausedAt) { batch.pausedAt = now2; return; }
    if (now2 - batch.pausedAt < 1600) return;
    batch.paused = false; batch.pausedAt = 0;
    skipFestKey = festKey();
    batchStep();
  }
  if (typeof setInterval === 'function') setInterval(function () { try { batchWatchdog(); } catch (e) { } }, 700);

  function batchStep() {
    if (!batch) return;
    batch.lastBeat = Date.now();
    if (!S || S.ended) { batch = null; renderAll(); return; }
    if (S.age !== batch.age0 || S.month !== batch.month0) { finishMonth(); return; }
    if (festivalDue() && skipFestKey !== festKey()) { batch.paused = true; openFestival(); return; }
    var sp = planGet(S.slot) || specOf('rest', 'rest');
    if (S.ill > 0 && sp.k !== 'rest') {
      /* 병상: 이번 달 남은 칸은 휴식으로 대신 진행 (갇힘 없음) */
      toast('몸져누워 ' + JW(SLOTS[S.slot], '은') + ' 휴식으로 대신합니다');
      sp = specOf('rest', 'rest');
    }
    batchExec(sp);
  }

  function batchExec(sp) {
    var kind = sp.k, item = planItem(sp), cost = 0;
    if (!item) { sp = specOf('rest', 'rest'); kind = 'rest'; item = planItem(sp); }
    if (kind !== 'rest') {
      var prob = reqProblem(kind, item);
      if (prob) {
        toast(item.n + ' 대신 휴식 (' + prob + ')');
        sp = specOf('rest', 'rest'); kind = 'rest'; item = planItem(sp);
      }
    }
    cost = kind === 'rest' ? (item.cost || 0) : specCost(sp);
    if (cost > S.gold) {
      toast('골드가 모자라 ' + JW(SLOTS[S.slot], '은') + ' 휴식으로');
      sp = specOf('rest', 'rest'); kind = 'rest'; item = planItem(sp); cost = 0;
    }
    if (cost) S.gold -= cost;
    planMark(S.slot, sp);
    planDel(S.slot);
    var res = rollActivity(kind, item);
    res.cost = cost;
    res.slotIdx = S.slot;
    res.nextLabel = batchNextLabel();
    res.auto = settings.sceneMode === 'fast' ? 450 : 1700; /* month run: results close by themselves */
    playScene(res, function () { batchCommit(res); });
  }

  function batchCommit(res) {
    if (batch) batch.lastBeat = Date.now();
    commitActivity(res);
    floaters(floatList(res.fx));
    var row = {
      slot: res.slotIdx, n: res.item.n, ico: res.item.ico || '·', kind: res.kind,
      tier: res.tier, tierName: res.tierName || '', tierCls: res.tierCls || 'good',
      fx: res.fx, cost: res.cost || 0, pay: res.pay || 0
    };
    S.monthLog.push(row);
    if (batch) batch.log.push(row);
    say(res.item.n + ' · ' + (res.tierName || '') + (fxSummary(res.fx) ? '\n' + fxSummary(res.fx) : ''), S.name);
    advance();
    renderAll();
    if (batch) after(settings.sceneMode === 'all' ? 460 : 120, batchStep);
  }

  /* 연속 실행 스냅샷(그 달에 실제로 돌린 편성)을 다음 달 남은 칸에 다시 채운다 */
  function applySnapPlan(snap) {
    if (!snap) return 0;
    var ok = 0;
    planRemain().forEach(function (i) {
      var e = snap[i];
      if (!e || !e.k || e.k === 'other') return;
      var it = actDef(e.k, e.id);
      if (!it) return;
      if (e.k !== 'rest' && reqProblem(e.k, it)) return;
      planSet(i, e.k, e.id); ok++;
    });
    return ok;
  }
  function finishMonth() {
    var b = batch;
    if (!b) return;
    b.monthsDone = (b.monthsDone || 1);
    var _lm = (b.months && b.months.length) ? b.months[b.months.length - 1] : { age: S.age, month: S.month };
    b.endAge = _lm.age; b.endMonth = _lm.month;
    var stopWhy = '';
    /* 2026-12-23 — 생일·라이벌·제안 같은 기다리는 일이 있어도 연속 실행을 멈추지 않는다.
       (예전에는 생일이 대기 중이면 1개월에서 끊겨 3개월 편성이 1개월 만에 멈춘 것처럼 보였다)
       밀린 생일·라이벌·제안은 연속 실행과 요약이 끝난 뒤 차례로 열린다. */
    if (b.monthsLeft > 0 && !S.ended && S.ill <= 0 && !stopWhy) {
      b.monthsLeft--;
      b.monthsDone++;
      b.month0 = S.month; b.age0 = S.age;
      b.months.push({ age: S.age, month: S.month });
      b.endAge = S.age; b.endMonth = S.month;
      b.log = [];
      applySnapPlan(b.planSnap);
      save();
      renderAll();
      toast(isEnLang()
        ? ('⏩ Same plan · moving on to ' + MON_EN[S.month - 1] + ' — ' + b.monthsLeft + (b.monthsLeft === 1 ? ' month' : ' months') + ' left')
        : ('⏩ 같은 편성으로 ' + S.month + '월을 이어서 진행합니다 (남은 ' + b.monthsLeft + '개월)'));
      after(settings.sceneMode === 'all' ? 420 : 160, batchStep);
      return;
    }
    b.stopped = stopWhy || (S.ill > 0 ? 'ill' : (S.ended ? 'ended' : ''));
    batch = null;
    save();
    renderAll();
    flushIdle();
    if (S.ended) return;
    openMonthSummary(b);
  }

  function monthRangeText(b) {
    var en = isEnLang();
    var MN = MON_EN;
    var sa = b.startAge, sm = b.startMonth, ea = b.endAge, em = b.endMonth;
    var one = function (a, m) { return en ? (MN[m - 1] || m) + (sa !== ea ? ' (age ' + a + ')' : '') : (m + '월'); };
    if (b.monthsDone > 1) {
      var rng = one(sa, sm) + '–' + one(ea, em);
      return en ? (rng + ' · ' + b.monthsDone + ' months') : (b.monthsDone + '개월 (' + rng + ')');
    }
    return en ? ((MN[sm - 1] || sm) + ' · 1 month') : (sm + '월 · 1개월');
  }
  function openMonthSummary(b) {
    var dGold = S.gold - b.gold0;
    var dStress = Math.round(S.st.stress - b.stress0);
    var en = isEnLang();
    var headNote;
    if (en) {
      headNote = (b.monthsDone > 1)
        ? '<b>' + monthRangeText(b) + '</b> · ' + esc(S.name) + ' moves on to age ' + S.age + ', ' + ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][S.month - 1] + ' (early). Below are the ' + b.monthsDone + ' months run and the last month\'s three slots.'
        : '<b>Monthly Summary · ' + esc(S.name) + '</b> moves on to age ' + S.age + ', ' + ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][S.month - 1] + ' (early). Here are the three slots of the month.';
    } else {
      headNote = (b.monthsDone > 1)
        ? '<b>' + monthRangeText(b) + '</b> · ' + JW(esc(S.name), '은') + ' ' + S.age + '세 ' + S.month + '월 상순으로 넘어갑니다. ' + b.monthsDone + '개월을 이어서 진행했고, 아래는 마지막 달 세 순의 결과입니다.'
        : '<b>' + b.month0 + '월 월간 결과 요약</b> · ' + JW(esc(S.name), '은') + ' ' + S.age + '세 ' + S.month + '월 상순으로 넘어갑니다. 세 순의 결과를 한 장으로 정리했어요.';
    }
    if (b.monthsDone > 1 && b.stopped) {
      var whyEn = b.stopped === 'ill' ? 'illness' : 'a milestone';
      var whyKo = b.stopped === 'birthday' ? '생일' : (b.stopped === 'goalPick' ? '목표 선택' : (b.stopped === 'ill' ? '병상' : '중요한 일'));
      headNote += en ? (' (Stopped after ' + b.monthsDone + ' of ' + b.planned + ' months: ' + whyEn + '.)')
                     : (' (' + b.planned + '개월 중 ' + b.monthsDone + '개월 진행 후 ' + whyKo + ' 때문에 멈췄습니다.)');
    }
    var h = '<p class="sheet-note">' + headNote + '</p>';
    var adv = butlerAdvice().slice(0, 2);
    if (adv.length) {
      h += '<div class="butler-card"><img src="' + A('butler.webp') + '" alt="집사 알프레드">' +
        '<div><b>집사 · ' + BUTLER.n + '</b><span>' + esc(adv[0].t) + '</span></div></div>';
    }
    if (b.log.length) {
      b.log.forEach(function (r) {
        var bits = [];
        for (var k in (r.fx || {})) {
          if (!r.fx[k]) continue;
          bits.push((k === 'stress' ? '피로' : (k === 'gold' ? '골드' : (LABEL[k] || k))) + ' ' + (r.fx[k] > 0 ? '+' : '') + (k === 'gold' ? fmt(r.fx[k]) : r.fx[k]));
        }
        h += '<div class="row">' +
          '<div class="ico">' + r.ico + '</div>' +
          '<div class="txt"><div class="nm">' + esc(r.n) + ' <span class="tag">' + esc(r.tierName) + '</span></div>' +
          '<div class="sub">' + (bits.join(' · ') || '변화 없음') + '</div></div></div>';
      });
    }
    h += '<div class="plan-sum">' +
      '<div class="ps-row"><span>소지금 변화</span><b class="' + (dGold < 0 ? 'neg' : 'pos') + '">' + (dGold > 0 ? '+' : '') + fmt(dGold) + 'G</b></div>' +
      '<div class="ps-row"><span>피로 변화</span><b class="' + (dStress > 0 ? 'neg' : 'pos') + '">' + (dStress > 0 ? '+' : '') + dStress + ' · 지금 ' + Math.round(S.st.stress) + '</b></div>' +
      '<div class="ps-row"><span>친밀도 · 명성</span><b>♥ ' + Math.round(S.aff) + ' · ★ ' + S.fame + '</b></div>' +
      '</div>';
    var agg = {};
    (b.log || []).forEach(function (r) { for (var kk in (r.fx || {})) agg[kk] = (agg[kk] || 0) + r.fx[kk]; });
    var aggBits = [];
    for (var ak in agg) { if (agg[ak] && ak !== 'stress') aggBits.push((ak === 'gold' ? '골드' : (LABEL[ak] || ak)) + ' ' + (agg[ak] > 0 ? '+' : '') + (ak === 'gold' ? fmt(agg[ak]) : agg[ak])); }
    if (aggBits.length) h += '<p class="sheet-note" style="margin-top:8px">이번 달 능력 변화 합계 · <b>' + aggBits.join(' · ') + '</b></p>';
    h += planBannerHTML();
    h += planPreviewHTML(3, true);
    h += '<div class="plan-pace"><span>장면</span>' + paceRowHtml() + '</div>';
    h += '<button class="btn btn-main wide" data-act="planOpen">' + S.month + '월 편성하기</button>';
    h += '<div class="plan-quick" style="margin-top:8px">' +
      '<button class="pq" data-act="fun" data-id="repeatRun">같은 편성으로 다음 달 실행</button>' +
      '<button class="pq" data-act="fun" data-id="runMonths:3">같은 편성 3개월 연속</button>' +
      '<button class="pq" data-act="fun" data-id="hub">🎲 미니게임·목표</button></div>';
    h += '<button class="btn btn-ghost wide" data-act="sumClose" style="margin-top:8px">닫기</button>';
    var _sumTitle;
    if (b.monthsDone > 1) {
      var _rngT = (MON_EN[b.startMonth - 1] || b.startMonth) + '–' + (MON_EN[b.endMonth - 1] || b.endMonth);
      _sumTitle = isEnLang() ? (b.monthsDone + '-Month Summary · ' + _rngT)
        : ((b.startAge === b.endAge ? (b.startMonth + '–' + b.endMonth + '월') : (b.startMonth + '월–' + b.endMonth + '월')) + ' · ' + b.monthsDone + '개월 결과 요약');
    } else _sumTitle = isEnLang() ? ((MON_EN[b.month0 - 1] || b.month0) + ' Summary') : (b.month0 + '월 결과 요약');
    openSheet(_sumTitle, h);
  }

  function openSheetPlanFromSummary() {
    planEditSlot = null;
    sheetSchedule();
  }

  /* ================= 업적 · 칭호 ================= */
  var ACHV = [
    { id: 'first_boss', n: '첫 보스 격파', t: '변경의 문을 처음 열었다', gold: 180, fame: 1, ico: '👑' },
    { id: 'duelist', n: '무대의 단골', t: '축제에서 세 번 이름을 남겼다', gold: 260, fame: 2, ico: '🏆' },
    { id: 'allround', n: '만능 우등생', t: '여덟 능력치가 모두 60을 넘었다', gold: 320, fame: 2, ico: '🎓' },
    { id: 'bond60', n: '세 사람의 친구', t: '라이벌 셋과 인연 60을 넘겼다', gold: 280, fame: 2, ico: '🤝' },
    { id: 'rich', n: '금고지기', t: '소지금 5,000G를 모았다', gold: 120, fame: 1, ico: '💰' },
    { id: 'night1', n: '밤의 첫걸음', t: '밤 아르바이트를 처음 나갔다', gold: 90, fame: 1, ico: '🌙' },
    { id: 'scholar', n: '왕립 도서관 열람증', t: '지력 80에 이르렀다', gold: 200, fame: 1, ico: '📚' },
    { id: 'grace80', n: '궁정의 예법', t: '기품 80에 이르렀다', gold: 200, fame: 2, ico: '⚜️' },
    { id: 'mini_s', n: '축제의 달인', t: '미니게임에서 S등급을 받았다', gold: 240, fame: 1, ico: '🎲' },
    { id: 'mini_all', n: '다섯 가지 재주', t: '미니게임 다섯 종을 모두 해 봤다', gold: 300, fame: 2, ico: '🃏' },
    { id: 'goal_done', n: '목표를 이룬 아이', t: '중반 목표의 최종 고비를 넘었다', gold: 380, fame: 2, ico: '🎯' },
    { id: 'event12', n: '이야기가 많은 해', t: '계절 사건을 8번 겪었다', gold: 220, fame: 1, ico: '✉️' },
    { id: 'den_first', n: '지하의 첫 승리', t: '사설 도박장에서 처음 이겼다', gold: 150, fame: 1, ico: '🃏' },
    { id: 'den_rep30', n: '카드꾼', t: '도박장 평판 30에 이르러 고액 테이블이 열렸다', gold: 300, fame: 2, ico: '🎩' },
    { id: 'den_streak5', n: '멈출 줄 아는 손', t: '도박장에서 5연승을 기록했다', gold: 320, fame: 2, ico: '🔥' },
    { id: 'den_legend', n: '전설의 승부사', t: '도박장 평판 110, 전설의 자리에 올랐다', gold: 600, fame: 3, ico: '👑' },
    { id: 'rival_all70', n: '세 라이벌의 맹세', t: '레아·카일린·루나 모두 인연 70을 넘겼다', gold: 420, fame: 3, ico: '🤝' },
    { id: 'rival_80', n: '각별한 인연', t: '라이벌 한 사람과 인연 80을 넘겼다', gold: 300, fame: 2, ico: '💛' },
    { id: 'fest4', n: '축제의 여왕', t: '축제에서 네 번 우승했다', gold: 400, fame: 3, ico: '🌸' },
    { id: 'npc90', n: '마을의 절친', t: '마을 NPC 한 사람과 친밀도 90을 넘겼다', gold: 280, fame: 2, ico: '🏘️' },
    { id: 'event36', n: '이야기가 많은 삶', t: '계절 사건을 24번 겪었다', gold: 360, fame: 2, ico: '📖' },
    { id: 'wardrobe8', n: '옷장이 가득해', t: '의상을 여덟 벌 모았다', gold: 260, fame: 1, ico: '👗' },
    { id: 'acc5', n: '반짝이는 수집가', t: '장신구를 다섯 개 모았다', gold: 260, fame: 1, ico: '💎' },
    { id: 'dex5', n: '결말 수집가', t: '엔딩 도감에 다섯 가지 결말을 모았다', gold: 500, fame: 3, ico: '🏆' },
    { id: 'pet_friend', n: '한 뼘 친구', t: '파트너 펫과 유대 60을 넘겼다', gold: 240, fame: 1, ico: '🐾' },
    { id: 'pet_max', n: '별빛의 동반자', t: '파트너 펫과 유대 100을 채웠다', gold: 500, fame: 3, ico: '💎' }
  ];
  /* 칭호: 업적 수·특정 업적으로 해금되고, 기록 화면에 표시된다 */
  var TITLES = [
    { id: 't0', n: '몰락한 가문의 딸', req: function (g, n) { return true; }, how: '처음부터' },
    { id: 't1', n: '별빛 저택의 아가씨', req: function (g, n) { return n >= 3; }, how: '업적 3개' },
    { id: 't2', n: '마을의 작은 별', req: function (g, n) { return n >= 6; }, how: '업적 6개' },
    { id: 't3', n: '축제의 단골', req: function (g, n) { return !!g.fest4 || n >= 9; }, how: '축제 우승 4회 또는 업적 9개' },
    { id: 't4', n: '카드꾼 아가씨', req: function (g, n) { return !!g.den_rep30; }, how: '도박장 평판 30' },
    { id: 't5', n: '세 라이벌의 친구', req: function (g, n) { return !!g.rival_all70; }, how: '세 라이벌 인연 70' },
    { id: 't6', n: '왕국이 주목하는 이름', req: function (g, n) { return n >= 14; }, how: '업적 14개' },
    { id: 't7', n: '전설의 승부사', req: function (g, n) { return !!g.den_legend; }, how: '도박장 평판 110' },
    { id: 't8', n: '별이 내려온 아이', req: function (g, n) { return n >= 20; }, how: '업적 20개' },
    { id: 't9', n: '별빛의 동반자', req: function (g, n) { return !!g.pet_max; }, how: '펫 유대 100' }
  ];
  function titleState() {
    var got = achvState();
    var n = ACHV.filter(function (a) { return got[a.id]; }).length;
    var unlocked = TITLES.filter(function (t) { return t.req(got, n); });
    var cur = null;
    unlocked.forEach(function (t) { if (S.titleId === t.id) cur = t; });
    if (!cur) cur = unlocked[unlocked.length - 1] || TITLES[0];
    return { got: got, count: n, unlocked: unlocked, current: cur };
  }
  function achvState() {
    if (!S.achv || typeof S.achv !== 'object' || Array.isArray(S.achv)) S.achv = {};
    return S.achv;
  }
  function checkAchv() {
    if (!S) return [];
    var got = achvState(), fresh = [];
    function give(id) {
      if (got[id]) return;
      var a = null;
      for (var i = 0; i < ACHV.length; i++) if (ACHV[i].id === id) a = ACHV[i];
      if (!a) return;
      got[id] = { at: Date.now(), age: S.age, month: S.month };
      S.gold = (S.gold || 0) + a.gold;
      S.fame = Math.min(20, (S.fame || 0) + a.fame);
      fresh.push(a);
    }
    var v = statView();
    if (clearCount() >= 1) give('first_boss');
    if ((S.rivalWins || 0) >= 3) give('duelist');
    if (['hp', 'str', 'int', 'grace', 'charm', 'art', 'faith', 'moral', 'sense'].every(function (k) { return (v[k] || 0) >= 60; })) give('allround');
    if (bondOf('lea') >= 60 && bondOf('kailyn') >= 60 && bondOf('luna') >= 60) give('bond60');
    if ((S.gold || 0) >= 5000) give('rich');
    if ((S.nightShifts || 0) >= 1) give('night1');
    if ((v.int || 0) >= 80) give('scholar');
    if ((v.grace || 0) >= 80) give('grace80');
    var fn = fun();
    if (Object.keys(fn.mini.lastGrade).some(function (k) { return fn.mini.lastGrade[k] === 'S'; }) ||
        Object.keys(fn.mini.best).some(function (k) { return fn.mini.best[k] >= 88; })) give('mini_s');
    if (['archery', 'haggle', 'rune', 'sword', 'cooking'].every(function (k) { return (fn.mini.plays[k] || 0) > 0; })) give('mini_all');
    if (fn.goalHistory.some(function (g) { return g.stage >= 3; }) || (fn.goal && fn.goal.done)) give('goal_done');
    if ((fn.eventCount || 0) >= 8) give('event12');   /* 2026-12-16 — 계절(3·6·9·12월) 사건 기준: 총 36번 중 8번 */
    if ((v.denWins || 0) >= 1) give('den_first');
    if ((v.denRep || 0) >= 30) give('den_rep30');
    if ((v.denBestStreak || 0) >= 5) give('den_streak5');
    if ((v.denRep || 0) >= 110) give('den_legend');
    if (v.bondLea >= 70 && v.bondKailyn >= 70 && v.bondLuna >= 70) give('rival_all70');
    if (Math.max(v.bondLea, v.bondKailyn, v.bondLuna) >= 80) give('rival_80');
    if ((v.festWins || 0) >= 4) give('fest4');
    if ((v.npcBest || 0) >= 90) give('npc90');
    if ((fn.eventCount || 0) >= 24) give('event36');   /* 2026-12-16 — 계절 사건 기준: 총 36번 중 24번 */
    if (S.wardrobe && (S.wardrobe.own || []).length >= 8) give('wardrobe8');
    if (S.wardrobe && (S.wardrobe.ownA || []).length >= 5) give('acc5');
    try {
      var pv = S.pet || {};
      if (pv.id && (pv.bond || 0) >= 60) give('pet_friend');
      if (pv.id && (pv.bond || 0) >= 100) give('pet_max');
    } catch (e6) {}
    var arch = store.get(K_ARCH, []);
    if (Array.isArray(arch) && arch.length >= 5) give('dex5');
    if (fresh.length) {
      save();
      fresh.forEach(function (a, i) {
        after(300 + i * 900, function () {
          toast('🏅 업적 달성 · ' + a.n + ' (' + a.gold + 'G)');
          sfx.lvl();
        });
      });
    }
    return fresh;
  }
  function achvList() {
    var got = achvState();
    return ACHV.map(function (a) { return { a: a, at: got[a.id] || null }; });
  }

  /* ---------------- 진로 고민 · 포부 (프메3식) ---------------- */
  var CAREER = [
    { k: 'grace', route: '궁정·왕실', ico: '👑',
      worry: '요즘 궁정 예법을 배우는데, 사람들 눈을 보면 가끔 숨이 막혀요. 저 잘하고 있는 걸까요?',
      cheer: '아빠가 보기엔 넌 사람을 편하게 만드는 얼굴이야. 그건 배워서 안 되는 거야.',
      advice: '예법은 마음을 가리는 옷이 아니라, 마음을 보여 주는 그릇이란다.' },
    { k: 'int', route: '학자·마법', ico: '📚',
      worry: '책은 재밌는데, 제가 원하는 게 공부인지 아닌지 모르겠어요. 그냥 도망치는 걸까요?',
      cheer: '도망치는 사람은 책을 들고 도망치지 않아. 넌 이미 답을 알고 있어.',
      advice: '배움은 왕관보다 오래가. 다만 배운 걸 아무에게도 보여 주지 않으면 의미가 없지.' },
    { k: 'str', route: '기사·무인', ico: '⚔️',
      worry: '저는 강해지고 싶어요. 그런데 강해지면 사람들이 저를 무서워할까 봐 겁이 나요.',
      cheer: '강한 사람이 다 무서운 건 아니야. 무서운 사람은 강해지려는 사람이지.',
      advice: '칼은 지키는 데 써라. 그러면 아무도 널 무서워하지 않는다.' },
    { k: 'art', route: '예술가', ico: '🎻',
      worry: '노래하는 게 좋은데, 이게 직업이 될 수 있을까요? 아빠는 뭐라고 생각하세요?',
      cheer: '네가 노래할 때 사람들이 조용해지는 걸 봤어. 그게 답이야.',
      advice: '예술은 배고파도 하는 거지만, 배부르면 더 잘 된단다.' },
    { k: 'charm', 'route': '사교·왕대인', ico: '🌹',
      worry: '사람들 앞에 서면 다들 웃는데, 그 웃음이 진짜인지 모르겠어요.',
      cheer: '웃음이 진짜인지 궁금한 사람은 그만큼 진짜를 원한다는 뜻이야.',
      advice: '매력은 쓰는 만큼 줄어드는 게 아니라, 나누는 만큼 늘어난다.' },
    { k: 'faith', route: '성직·신전', ico: '🕯️',
      worry: '기도를 하면 마음이 편해지는데, 이게 믿음인지 제가 지친 것인지 모르겠어요.',
      cheer: '지쳐서 기도하는 마음도 진짜 믿음이란다. 그렇게 앞에 서는 사람은 안 흔들려.',
      advice: '믿음은 대답보다 태도에 남는 거야. 다른 사람에게 어떻게 하느냐, 그게 믿음이지.' },
    { k: 'moral', route: '봉사·치유', ico: '💗',
      worry: '다들 더 높은 곳만 보고 있어요. 저는 누군가를 돕는 일을 하고 싶은데, 그게 욕심 없는 걸까요?',
      cheer: '욕심이 없는 게 아니야. 가장 어려운 욕심이지. 그래서 사람이 되는 거야.',
      advice: '남을 돕겠다는 사람은 자기 건강도 챙겨야 한단다. 그래야 오래 돕지.' }
  ];
  function topStatKey() {
    var v = statView(), best = 'int', bw = -1;
    ['grace', 'int', 'str', 'art', 'charm', 'faith', 'moral', 'sense'].forEach(function (k) {
      if ((v[k] || 0) > bw) { bw = v[k] || 0; best = k; }
    });
    return best;
  }
  function careerDue() {
    return S && S.age >= 12 && S.careerYear !== S.age && !S.ended;
  }
  function openCareer() {
    var key = topStatKey(), c = null;
    CAREER.forEach(function (x) { if (x.k === key) c = x; });
    if (!c) c = CAREER[1];
    S.careerYear = S.age;
    var h = '<div class="career-head"><span>' + c.ico + '</span><div><b>' + esc(S.name) + '의 고민</b>' +
      '<span>' + S.age + '세 · ' + S.month + '월 · ' + c.route + ' 쪽으로 자라고 있다</span></div></div>';
    h += '<div class="career-say">' + V3(S.age, '"아빠, ' + c.worry + '"', '"아빠, ' + c.worry + '"', '"아빠, ' + c.worry + '"') + '</div>';
    h += '<p class="sheet-note">어떻게 답하시겠습니까?</p>';
    h += '<button class="out-opt career-opt" data-act="career" data-id="cheer">응원한다 — 넌 잘하고 있어</button>';
    h += '<button class="out-opt career-opt" data-act="career" data-id="advice">조언한다 — 이렇게 해보렴</button>';
    h += '<button class="out-opt career-opt" data-act="career" data-id="listen">듣기만 한다 — 네 말을 더 들려줘</button>';
    openSheet('진로 · ' + c.route, h);
  }
  function doCareerReply(id) {
    var key = topStatKey(), c = null;
    CAREER.forEach(function (x) { if (x.k === key) c = x; });
    if (!c) c = CAREER[1];
    var st = {};
    var line = '', sys = '';
    if (id === 'cheer') {
      st[c.k] = 2; st.charm = 1; st.stress = -3;
      S.aff = clamp((S.aff || 0) + 6, 0, 100);
      line = c.cheer; sys = (LABEL[c.k] || c.k) + ' +2 · 매력 +1 · 피로 -3 · 친밀도 +6';
      voice('praise');
    } else if (id === 'advice') {
      st[c.k] = 4; st.moral = 1; st.stress = 2;
      S.aff = clamp((S.aff || 0) + 3, 0, 100);
      line = c.advice; sys = (LABEL[c.k] || c.k) + ' +4 · 도덕성 +1 · 피로 +2 · 친밀도 +3';
      voice('great');
    } else {
      st.stress = -6; st.sense = 1;
      S.aff = clamp((S.aff || 0) + 8, 0, 100);
      line = V3(S.age, '아빠가 들어줘서 기분이 좋아요. 나머지는 나중에 말할게요.',
        '들어 주셔서 고마워요. 말하고 나니 조금 가벼워졌어요.',
        '들어 주셔서 감사합니다. 말하다 보니 정리가 되었습니다.');
      sys = '피로 -6 · 감수성 +1 · 친밀도 +8';
      voice('shy');
    }
    applyFx(st);
    save(); renderAll(); checkAchv();
    var h = '<div class="bday-say">' + esc(line) + '</div>' +
      '<p class="sheet-note">' + esc(sys) + '</p>' +
      '<button class="btn btn-main wide" data-act="careerClose">알겠다, 딸아</button>';
    openSheet('진로 · 이야기', h);
  }

  /* ---------------- 지역 해금 (보스를 잡으면 다음 장이 열린다) ---------------- */
  function areaIndex(id) {
    for (var i = 0; i < AREAS.length; i++) if (AREAS[i].id === id) return i;
    return -1;
  }
  function areaById(id) {
    for (var i = 0; i < AREAS.length; i++) if (AREAS[i].id === id) return AREAS[i];
    return null;
  }
  function areaCleared(id) { return !!(S.cleared && S.cleared[id]); }
  function areaUnlocked(id) {
    var i = areaIndex(id);
    if (i <= 0) return true;
    if (areaCleared(AREAS[i - 1].id)) return true;   /* 앞 장 보스를 잡았으면 열린다 */
    if (window.RG_VILLAGE && RG_VILLAGE.areaUnlockedByVillage && RG_VILLAGE.areaUnlockedByVillage(id)) return true;
    return S.age >= AREAS[i].minAge;                  /* 그 전에도 나이가 되면 열린다 */
  }
  function nextAreaOf(id) {
    var i = areaIndex(id);
    return (i >= 0 && i + 1 < AREAS.length) ? AREAS[i + 1] : null;
  }
  function areaLockNote(a) {
    if (areaUnlocked(a.id)) return '';
    var prev = AREAS[areaIndex(a.id) - 1];
    return i18nPart('앞 장 「' + prev.n + '」의 보스를 처치하면 열립니다');
  }

  function sheetAdventure() {
    var h = '';
    if (window.RG_VILLAGE && RG_VILLAGE.adventureNote) h += RG_VILLAGE.adventureNote();
    h += '<p class="sheet-note">한 순(10일)을 씁니다. 64×48 탐험 맵에서 직접 걸어 다니며 보물과 보스를 찾습니다. 보스를 쓰러뜨리거나 탐험률 35%를 채워야 귀환 포탈로 돌파할 수 있어요. <b>피로 ' + Math.round(S.st.stress) + '</b></p>';
    AREAS.forEach(function (a) {
      var demoLock = demoOn() && a.id !== 'forest';
      var locked = !areaUnlocked(a.id);
      var young = S.age < a.minAge && !(window.RG_VILLAGE && RG_VILLAGE.questArea && RG_VILLAGE.questArea() === a.id);
      var tired = S.st.stress >= 92;
      var dis = demoLock || locked || young || tired;
      var cleared = areaCleared(a.id);
      var note = [];
      if (demoLock) note.push('<span class="tag warn">🔒 Full Version</span>');
      else if (cleared) note.push('<span class="tag on">돌파</span>');
      if (locked) note.push('<span class="tag warn">잠김</span>');
      else if (!young && !cleared && !demoLock) note.push('<span class="tag">해금</span>');
      var sub = a.desc + '<div style="margin-top:3px">보수 ' + fmt(a.gold[0]) + '~' + fmt(a.gold[1]) + 'G · 피로 +' + a.stress[0] + '~' + a.stress[1] +
        ' · 보스 ' + BOSSES[a.id].n + '</div>' +
        (demoLock ? '<div style="margin-top:3px;color:#a44c3a">' + demoLockText() + '</div>' : '') +
        (locked && !demoLock ? '<div style="margin-top:3px;color:#a44c3a">' + areaLockNote(a) + '</div>' : '') +
        (young && !locked && !demoLock ? '<div style="margin-top:3px;color:#a44c3a">' + a.minAge + '세부터 걸어 들어갈 수 있습니다 (지금 ' + S.age + '세)</div>' : '') +
        (tired && !locked && !demoLock ? '<div style="margin-top:3px;color:#a44c3a">피로가 92를 넘어 출발할 수 없습니다. 먼저 쉬어 주세요</div>' : '');
      h += '<div class="row' + (dis ? ' bad' : '') + '" style="align-items:flex-start">' +
        '<div class="ico">' + a.ico + '</div>' +
        '<div class="txt"><div class="nm">' + a.n + ' ' + note.join(' ') + '</div><div class="sub">' + sub + '</div></div>' +
        (dis ? '<button class="go locked" data-act="locked" data-lock="' + esc(demoLock ? demoLockText() : i18nPart(locked ? areaLockNote(a) : (young ? a.minAge + '세부터 걸어 들어갈 수 있습니다 (지금 ' + S.age + '세)' : '피로가 92를 넘어 출발할 수 없습니다. 먼저 쉬어 주세요'))) + '">출발</button>'
             : '<button class="go" data-act="trip" data-id="' + a.id + '">출발</button>') +
        '</div>';
    });
    h += '<div style="margin:10px 0 0;border-radius:12px;overflow:hidden;border:1px solid rgba(120,90,50,.25)">' +
      '<img src="' + A('event_adventure.webp') + '" alt="무사수행" style="display:block;width:100%;height:auto"></div>';
    openSheet('무사수행', h);
  }

  function courtCardHTML(a) {
    var v = statView();
    var curGrace = Math.round(v.grace);
    var vFameBonus2 = (S.village && S.village.fame >= 70) ? 2 : ((S.village && S.village.fame >= 30) ? 1 : 0);
    var curFame = S.fame + vFameBonus2;
    var lvEt = classLvOf('etiquette');
    var ok = audienceAvail(a);
    var done = (S.audienceLv >= a.lv && a.lv < 3);
    var conds = [], ratios = [];
    if (a.req.grace) {
      var okG = curGrace >= a.req.grace;
      conds.push('<i class="' + (okG ? 'ok' : 'bad') + '">' + (okG ? '기품 ' + a.req.grace + ' 충족' : '기품 ' + (a.req.grace - curGrace) + ' 부족') + '</i>');
      ratios.push(Math.min(1, curGrace / a.req.grace));
    }
    if (a.req.fame) {
      var okF = curFame >= a.req.fame;
      conds.push('<i class="' + (okF ? 'ok' : 'bad') + '">' + (okF ? '명성 ' + a.req.fame + ' 충족' : '명성 ' + (a.req.fame - curFame) + ' 부족') + '</i>');
      ratios.push(Math.min(1, curFame / a.req.fame));
    }
    if (a.req.etiquette) {
      var okE = lvEt >= a.req.etiquette;
      conds.push('<i class="' + (okE ? 'ok' : 'bad') + '">예법 ' + CLASS_LV[a.req.etiquette - 1].n + (okE ? ' 충족' : ' 필요') + '</i>');
      ratios.push(Math.min(1, lvEt / a.req.etiquette));
    }
    if (a.lv >= 2) {
      var okA = S.age >= 12;
      conds.push('<i class="' + (okA ? 'ok' : 'bad') + '">' + (okA ? '12세 이상' : '12세 필요') + '</i>');
      ratios.push(Math.min(1, S.age / 12));
    }
    if (done) conds.unshift('<i class="ok">이미 만남</i>');
    var pct = ratios.length ? Math.round(Math.min.apply(null, ratios) * 100) : (done ? 100 : 0);
    var rew = fxSummary(roll(a.fx)).split(' · ');
    var h = '<div class="court-card ' + (ok ? 'open' : 'lock') + '">' +
      '<div class="cc-top"><span class="cc-ico">' + a.ico + '</span>' +
      '<div class="cc-nm">' + a.n + ' <span class="cc-lv">' + a.lv + '단계</span></div>' +
      (ok ? '<button class="cc-go" data-act="audience" data-id="' + a.id + '">알현</button>'
          : '<button class="cc-go lock" data-act="locked" data-lock="' + esc(audienceProblems(a).map(i18nPart).join(' · ')) + '">조건 미달</button>') +
      '</div>' +
      '<div class="cc-cond">' + conds.join('') + '</div>' +
      '<div class="cc-bar"><b class="' + (pct >= 100 ? 'full' : '') + '" style="width:' + Math.max(3, pct) + '%"></b></div>' +
      '<div class="cc-rew"><span class="cr-l">보상</span>' +
      rew.map(function (x, i) { return '<i class="' + (i === 0 ? 'gold' : '') + '">' + x + '</i>'; }).join('') +
      '<i class="gold">친밀도 +' + a.aff + '</i></div></div>';
    return h;
  }

  function sheetCourt() {
    var st = statView();
    var vfb = (S.village && S.village.fame >= 70) ? 2 : ((S.village && S.village.fame >= 30) ? 1 : 0);
    var h = '<div class="court-top">' +
      '<span class="cs gold"><span class="csi">⚜️</span>기품 <b>' + Math.round(st.grace) + '</b></span>' +
      '<span class="cs"><span class="csi">📯</span>명성 <b>' + S.fame + '</b>' + (vfb ? '<span>+' + vfb + '</span>' : '') + '</span>' +
      '<span class="cs"><span class="csi">👑</span>알현 <b>' + (S.audienceLv || 0) + '</b>/3</span>' +
      '<span class="cs"><span class="csi">🕰️</span>' + S.age + '세</span></div>';
    h += '<div class="court-fig"><img src="' + A('scene_court.webp') + '" alt="왕성"></div>';
    AUDIENCE.forEach(function (a) { h += courtCardHTML(a); });
    h += '<p class="sheet-note" style="margin-top:6px">알현은 한 순을 씁니다. 단계를 올릴수록 궁정의 문이 넓어지고, 인맥은 특별한 결말의 조건이 됩니다.</p>';
    openSheet('왕실 알현', h);
  }

  var HEALS = {
    cure: { n: '진찰과 치료', ico: '🩺', cost: 200, slots: 1, stress: 40, desc: '병을 즉시 낫게 하고 피로를 40 내립니다.' },
    spa: { n: '온천 요양', ico: '🌿', cost: 450, slots: 2, stress: 70, desc: '따뜻한 온천에서 이틀을 쉬며 피로를 70 내리고 체력이 조금 오릅니다.' }
  };
  function healNeeded(kind) {
    /* 2026-12-23 — 병도 없고 피로도 낮으며 체력도 넉넉하면 200G/450G 치료는 불필요 */
    var stress = Math.round(S.st.stress || 0);
    if (kind === 'cure') return S.ill > 0 || stress >= 10;
    if (kind === 'spa') return S.ill > 0 || stress >= 20 || (S.st.hp || 0) < 80;
    return true;
  }
  function sheetHospital() {
    var stress = Math.round(S.st.stress);
    var h = '<div class="court-top">' +
      '<span class="cs gold"><span class="csi">🩺</span>피로 <b>' + stress + '</b>/100</span>' +
      '<span class="cs"><span class="csi">💰</span>소지금 <b>' + fmt(S.gold) + 'G</b></span>' +
      '<span class="cs"><span class="csi">' + (S.ill > 0 ? '🤒' : '🌿') + '</span>' + (S.ill > 0 ? '앓아누움' : '건강') + '</span></div>';
    h += '<p class="sheet-note">' + (S.ill > 0 ? '지금 <b>' + JW(esc(S.name), '이') + ' 앓아누워 있습니다.</b>' : '지금은 건강합니다. 그래도 진찰은 언제든 받을 수 있습니다.') + '</p>';
    Object.keys(HEALS).forEach(function (k) {
      var m = HEALS[k];
      var lack = m.cost - S.gold;
      var after = Math.max(0, stress - m.stress);
      var need = healNeeded(k);
      var dis = lack > 0 || !need;
      var lockTx = !need
        ? (isEnLang() ? 'Not needed right now — she is healthy and her fatigue is low' : '지금은 필요하지 않습니다 · 건강하고 피로도 낮은 상태입니다')
        : ('골드가 ' + fmt(lack) + 'G 모자랍니다 (지금 ' + fmt(S.gold) + 'G / 필요 ' + m.cost + 'G)');
      h += '<div class="diet-card' + (need ? '' : ' off') + '">' +
        '<div class="dc-top"><span class="dc-ico">' + m.ico + '</span>' +
        '<div class="dc-nm">' + m.n + '</div>' +
        '<button class="dc-go' + (dis ? ' off' : '') + '" data-act="' + (dis ? 'locked" data-lock="' + esc(lockTx) + '"' : 'heal" data-id="' + k + '"') + '>' +
        (k === 'spa' ? '요양' : '치료') + '</button></div>' +
        '<div class="dc-desc">' + m.desc + '</div>' +
        '<div class="dc-tags"><i class="cost">' + m.cost + 'G</i><i class="free">' + m.slots + '순</i>' +
        '<i class="up">피로 ' + stress + ' → ' + after + '</i></div>' +
        (!need ? '<div class="dc-warn">' + lockTx + '</div>' : (lack > 0 ? '<div class="dc-warn">골드가 ' + fmt(lack) + 'G 모자랍니다 · 지금 ' + fmt(S.gold) + 'G / 필요 ' + m.cost + 'G</div>' : '')) +
        '</div>';
    });
    h += '<p class="sheet-note" style="margin-top:6px">치료·요양은 시간을 쓰는 선택이라, 누르면 비용과 소요 시간을 한 번 더 확인합니다.</p>';
    openSheet('병원', h);
  }
  function sheetHealConfirm(kind) {
    var m = HEALS[kind];
    if (!m) return;
    if (!healNeeded(kind)) { toast(isEnLang() ? 'Treatment is not needed right now' : '지금은 치료가 필요하지 않습니다 · 건강하고 피로도 낮은 상태입니다'); return; }
    if (S.gold < m.cost) { toast('골드가 ' + fmt(m.cost - S.gold) + 'G 모자랍니다 (지금 ' + fmt(S.gold) + 'G / 필요 ' + m.cost + 'G)'); return; }
    var afterStress = Math.max(0, Math.round(S.st.stress) - m.stress);
    var h = '<div class="confirm-box"><b>' + m.ico + ' ' + JW(m.n, '을') + ' 진행할까요?</b>' +
      '<p>' + m.desc + '<br>비용 <b>' + m.cost + 'G</b> (소지금 ' + fmt(S.gold) + 'G → ' + fmt(S.gold - m.cost) + 'G)<br>' +
      '소요 시간 <b>' + m.slots + '순</b> · 피로 ' + Math.round(S.st.stress) + ' → ' + afterStress + '</p></div>';
    var _enH = isEnLang();
    var _hn = _enH ? (kind === 'spa' ? 'Hot-Spring Therapy' : 'Examination & Treatment') : m.n;
    var _slots = _enH ? (m.slots === 1 ? '1 part' : m.slots + ' parts') : (m.slots + '순');
    h += '<button class="btn btn-main wide" data-act="healNow" data-id="' + kind + '">' + _hn + (_enH ? ' — Confirm' : ' 확정') + ' · ' + m.cost + 'G · ' + _slots + '</button>';
    h += '<button class="btn btn-ghost wide" data-act="healCancel" style="margin-top:8px">취소하고 병원으로 돌아가기</button>';
    openSheet('병원 · 확인', h);
  }

  var menuTab = 'record';
  function menuTabsHtml() {
    return '<div class="menu-tabs">' +
      [['record', '기록'], ['settings', '설정'], ['saves', '저장 슬롯']].map(function (x) {
        return '<button class="' + (menuTab === x[0] ? 'on' : '') + '" data-act="menu" data-id="tab:' + x[0] + '">' + x[1] + '</button>';
      }).join('') + '</div>';
  }
  function sheetSaves() {
    menuTab = 'saves';
    bkOpenMark = settings.tipBackup ? '' : 'show';
    var h = menuTabsHtml();
    var onTitle = $('titleLayer') && !$('titleLayer').hidden;
    var auto = savedGame();
    h += '<p class="sheet-note">자동 저장과 수동 슬롯 3개가 분리되어 있습니다. 각 슬롯에 이름·나이·월·저장 시각이 표시됩니다.</p>';
    h += '<div class="row" style="align-items:flex-start"><div class="ico">💾</div>' +
      '<div class="txt"><div class="nm">자동 저장 <span class="tag">auto</span></div>' +
      '<div class="sub">' + slotInfoText(auto) + '</div>' +
      '<div class="save-actions">' +
      (auto && !auto.ended ? '<button class="go" data-act="menu" data-id="loadAuto">자동 저장 불러오기</button>' : '') +
      (!onTitle && S && !S.ended ? '<button class="go alt" data-act="menu" data-id="save">지금 자동 저장</button>' : '') +
      '</div></div></div>';
    manualSlots().forEach(function (s, i) {
      h += '<div class="row" style="align-items:flex-start"><div class="ico">' + (s ? '📖' : '▫️') + '</div>' +
        '<div class="txt"><div class="nm">수동 슬롯 ' + (i + 1) + (s ? '' : ' <span class="tag">비어 있음</span>') + '</div>' +
        '<div class="sub">' + slotInfoText(s) + '</div>' +
        '<div class="save-actions">' +
        (!onTitle && S && !S.ended ? '<button class="go" data-act="menu" data-id="saveSlot:' + i + '">여기에 저장</button>' : '') +
        (s ? '<button class="go alt" data-act="menu" data-id="loadSlot:' + i + '">불러오기</button>' : '') +
        (s ? '<button class="go locked" data-act="menu" data-id="delSlot:' + i + '">삭제</button>' : '') +
        '</div></div></div>';
    });
    h += bkSectionHtml();
    if (onTitle) h += '<p class="sheet-note">표지에서는 불러오기만 할 수 있습니다. 게임 중에는 기록 메뉴의 저장 슬롯에서 수동 저장할 수 있어요.</p>';
    openSheet('저장 슬롯', h);
    bkWire();
  }
  function sheetSaveConfirm(kind, i) {
    var s = manualSlots()[i];
    var h = '';
    if (kind === 'save') {
      h = '<div class="confirm-box"><b>슬롯 ' + (i + 1) + '에 덮어쓸까요?</b>' +
        '<p>기존 기록 · ' + slotInfoText(s) + '<br>새 기록 · ' + esc(S.name) + ' · ' + S.age + '세 ' + S.month + '월 ' + SLOTS[S.slot] + ' · 소지금 ' + fmt(S.gold) + 'G</p></div>' +
        '<button class="btn btn-main wide" data-act="menu" data-id="saveSlotNow:' + i + '">덮어쓰고 저장</button>';
    } else if (kind === 'load') {
      h = '<div class="confirm-box"><b>슬롯 ' + (i + 1) + '을 불러올까요?</b>' +
        '<p>' + slotInfoText(s) + '<br>불러오면 자동 저장도 이 기록으로 바뀝니다. 지금 진행을 남기려면 먼저 다른 슬롯에 저장해 주세요.</p></div>' +
        '<button class="btn btn-main wide" data-act="menu" data-id="loadSlotNow:' + i + '">불러오기 확정</button>';
    } else {
      h = '<div class="confirm-box"><b>슬롯 ' + (i + 1) + '을 삭제할까요?</b><p>' + slotInfoText(s) + '</p></div>' +
        '<button class="btn btn-main wide" data-act="menu" data-id="delSlotNow:' + i + '">삭제 확정</button>';
    }
    h += '<button class="btn btn-ghost wide" data-act="menu" data-id="tab:saves" style="margin-top:8px">취소하고 슬롯으로 돌아가기</button>';
    openSheet('저장 슬롯 · 확인', h);
  }
  function sheetSettings() {
    menuTab = 'settings';
    var h = menuTabsHtml();
    h += rowAct(S.diff === 'hard' ? '🔥' : (S.diff === 'easy' ? '🌿' : '⚖️'), '난이도 · 아빠의 내력',
      '지금 난이도는 ' + diffDef().n + '(' + diffDef().tag + '), 내력은 ' + originDef().n + '입니다.', 'menu', 'difficulty', { btn: '변경' });
    h += '<div class="row" style="align-items:flex-start"><div class="ico">⏩</div><div class="txt">' +
      '<div class="nm">장면 진행 속도 <span class="tag">' + paceLabel() + '</span></div>' +
      '<div class="sub">모두 보기 · 빠른 진행 · 장면 스킵 중 고릅니다. 스킵해도 월간 결과 요약은 한 장으로 보여줍니다.</div>' +
      paceRowHtml() + '</div></div>';
    h += rowAct(settings.muted ? '🔇' : '🔔', '배경음과 효과음', settings.muted ? '지금은 꺼져 있습니다.' : '지금은 켜져 있습니다. (BGM·효과음 함께)', 'menu', 'mute', { btn: settings.muted ? '켜기' : '끄기' });
    h += voicePanelHtml();
    h += rowAct('❓', '튜토리얼 다시 보기', '튜토리얼 안내를 다시 봅니다. 평소에는 처음 한 번만 나옵니다.', 'menu', 'tutorial', { btn: '보기' });
    h += rowAct('🕯️', '새로 시작', '자동 저장을 지우고 처음부터 시작합니다. (엔딩 도감과 수동 슬롯은 남습니다)', 'menu', 'restart', { btn: '새 게임' });
    h += '<p class="sheet-note" style="margin-top:8px">이야기와 그림, 음악은 모두 이 게임을 위해 새로 만든 것입니다.</p>';
    openSheet('설정', h);
  }
  function sheetMenu(tab) {
    if (tab) menuTab = tab;
    if (menuTab === 'settings') { sheetSettings(); return; }
    if (menuTab === 'saves') { sheetSaves(); return; }
    menuTab = 'record';
    var h = menuTabsHtml();
    var z = zodiacOf(S.bday.m, S.bday.d);
    h += '<div class="lines"><span class="pill">' + esc(S.name) + ' · ' + S.age + '세</span><span class="pill">친밀도 ' + S.aff + '</span>' +
      '<span class="pill">명성 ' + S.fame + '</span><span class="pill">' + S.turns + '순 진행</span>' +
      '<span class="pill">' + z.ico + ' ' + z.n + '</span><span class="pill">' + bloodOf(S.blood).n + '</span>' +
      '<span class="pill">' + round1(S.body.h) + 'cm · ' + round1(S.body.w) + 'kg</span>' +
      '<span class="pill">칭호 · ' + esc(titleState().current.n) + '</span></div>';
    h += rowAct('🎲', '미니게임 · 중반 목표', '활쏘기·시장 흥정 블랙잭·룬 외우기·검술 대련·요리 대결과 나이대 목표 진행도를 봅니다.', 'fun', 'hub', { btn: '열기' });
    h += rowAct('🎩', '집사에게 조언 듣기', '알프레드가 피로·질병·축제·생일·진로·초반 수입을 짚어 드립니다.', 'menu', 'butler', { btn: '듣기' });
    h += rowAct('💾', '저장 슬롯', '자동 저장과 수동 슬롯 3개를 따로 관리합니다.<br>마지막 자동 저장 · <b>' + saveTimeText(S.savedAt) + '</b> (' + S.age + '세 ' + S.month + '월)', 'menu', 'tab:saves', { btn: '열기' });
    h += rowAct('📖', '기록', '해마다의 기록과 두 축제의 성적, 몸의 성장을 봅니다.', 'menu', 'diary', { btn: '열기' });
    h += rowAct('📔', '딸의 일기장', '그달의 활동과 속마음이 쌓입니다. 몰래 훔쳐볼 수도 있습니다(들키면 크게 서운해합니다).', 'lv', 'diary', { btn: '펼치기' });
    h += rowAct('🗣️', '마을 소문 듣기', '도박장·신전·무사수행·축제에서 한 일이 다섯 마을에 어떻게 도는지 봅니다.', 'lv', 'rumor', { btn: '듣기' });
    h += rowAct('🫖', '아빠 컨디션', '무리하면 쓰러집니다. 지금 컨디션 <b>' + Math.round(((S.live && S.live.dad) ? S.live.dad.hp : 100)) + '</b> / 100', 'lv', 'rest', { btn: '쉬기' });
    h += rowAct('❓', '게임 안내', '진행 방식과 능력치·수업 숙련도·알현·결말을 짧게 설명합니다.', 'menu', 'guide', { btn: '보기' });
    h += rowAct('🏆', '엔딩 도감', '지금까지 만난 결말과 단계별 해금 힌트를 봅니다. 모두 <b>' + ENDINGS.length + '종</b>입니다.', 'menu', 'dex', { btn: '열기' });
    h += rowAct('🖼️', '갤러리', '배경·표정·의상·결말 일러스트를 모읍니다. 나이가 들고 옷을 모을수록 열립니다.', 'menu', 'gallery', { btn: '열기' });
    var achvGot = achvList().filter(function (x) { return x.at; }).length;
    if (careerDue() || S.careerYear) {
      var cRoute = '';
      CAREER.forEach(function (x) { if (x.k === topStatKey()) cRoute = x.route; });
      h += rowAct('💬', '딸의 고민 · 진로', careerDue() ? '지금 이야기하고 싶어 합니다 (' + S.age + '세)' : ('최근 상담 ' + S.careerYear + '세 · ' + cRoute + ' 쪽'), 'menu', 'career', { btn: careerDue() ? '듣기' : '다시' });
    }
    h += rowAct('🏅', '업적과 칭호', '이룬 업적 <b>' + achvGot + '</b> / ' + ACHV.length + ' · 보상 골드와 명성', 'menu', 'achv', { btn: '보기' });
    var bondTxt = ['lea', 'kailyn', 'luna'].map(function (id) {
      var r = rivalById(id);
      return esc(r.n) + ' ' + bondLabel(bondOf(id));
    }).join(' · ');
    h += rowAct('⚔️', '라이벌 3인', bondTxt + (S.prince ? '<div style="margin-top:3px">왕자 호감 ' + S.prince + ' / 100</div>' : ''), 'menu', 'bonds', { btn: '보기' });
    var wcur = currentWeapon();
    h += rowAct('🗡️', '장비와 모험', (wcur.id === 'none' ? '맨손' : wcur.n) + ' · 텐트 ' + ((S.arms && S.arms.tent) || 0) + '벌 · 물약 ' + ((S.items && S.items.potion) || 0), 'menu', 'gear', { btn: '상점' });
    h += rowAct('⚙️', '설정', '난이도·장면 속도·소리·목소리·튜토리얼을 바꿉니다.', 'menu', 'tab:settings', { btn: '열기' });
    openSheet('기록', h);
  }

  function sheetGuide() {
    var rows = [
      ['🕰️', '진행', '한 달을 상순·중순·하순 세 칸으로 나눠 보냅니다. 10세 1월부터 18세 12월까지, 모두 108개월입니다.'],
      ['📜', '스케줄', '스케줄을 열면 이번 달 세 칸이 보입니다. 칸을 눌러 수업·아르바이트·휴식을 배정하고 <b>한 달 실행</b>을 누르면 상순→중순→하순 장면이 이어서 펼쳐집니다. 예상 수강료·급여·피로를 실행 전에 확인할 수 있습니다.',
        'Open the Schedule to see this month\'s three slots. Tap a slot to assign classes, part-time work or rest, then press <b>Run Month</b> to play the early → mid → late scenes in order. You can check expected tuition, pay and fatigue before running.'],
      ['📜', '수업', '초급·중급·상급으로 숙련도가 오릅니다. 같은 수업을 6회·15회 들으면 단계가 오르고, 수강료와 상승폭이 함께 커집니다.'],
      ['🌾', '아르바이트', '같은 일을 세 번 하면 일솜씨 평가(★)가 오릅니다. 평가가 높으면 급여가 오르고 이름도 알려집니다.'],
      ['👗', '상점', '의상과 장신구를 사서 입을 수 있습니다. 능력치가 조금 오르고, 방 안의 모습이 실제로 바뀝니다.'],
      ['🧺', '대량구매', '상점 &gt; 모험 탭에서 회복 물약·휴대용 텐트·고급 영약을 한 번에 여러 개 살 수 있습니다. −/+ 버튼이나 숫자를 직접 입력해 수량을 정하면 총 가격과 소지금으로 살 수 있는 최대 개수가 함께 표시됩니다.'],
      ['🗣️', '딸의 목소리', '10~12세, 13~15세, 16~18세 세 구간으로 목소리와 말투가 달라집니다. 기록 메뉴에서 켜고 끄거나 크기를 조절하고, 나이대별로 미리 들어볼 수 있습니다.'],
      ['👑', '알현', '기품과 명성이 오르면 왕성의 수문장·신하·왕족을 만날 수 있습니다. 인맥은 특별한 결말의 조건이 됩니다.'],
      ['🍲', '식단·몸', '식단과 활동에 따라 체중이 변하고, 나이에 따라 키가 자랍니다. 체형은 매력과 체력에 조금씩 영향을 줍니다.'],
      ['🌫️', '피로도', '80을 넘으면 몸이 상하고, 88을 넘은 채로 진행하면 앓아눕습니다. 병원이나 휴식이 필요합니다.'],
      ['⚔️', '무사수행', '별빛 숲·고대 신전·수정 동굴·사막 유적·마왕령·설산·화산·하늘 성채 여덟 지역을 탐험합니다. 큰 십자키·방향키·칸 터치·스와이프로 이동하고, 미니맵 금색 점선이 보스 방까지의 길입니다. ✕는 이동 불가, ⚠는 함정이며, 얼음판 미끄러짐·모래밭·열기·바람·시야 제한 같은 지형 효과가 지역마다 다릅니다. 보스를 쓰러뜨리거나 탐험률 35%를 채워야 귀환 포탈로 돌파할 수 있습니다.'],
      ['🎪', '수확제', '매년 10월 중순에 열립니다. 무투·예술·미인 중 하나에 출전해 능력치로 등수를 정합니다.'],
      ['⚔️', '전투', '주문을 누르면 화염구·빙결창·번개 연쇄·치유의 빛·보호 결계·별의 참격 여섯 가지 속성 마법을 고를 수 있습니다. 상점에서 무기를 사면 검격과 주문이 함께 강해집니다.'],
      ['⛺', '텐트', '상점에서 텐트를 사면 무사수행 중 모닥불을 피우고 기력을 크게 회복할 수 있습니다. 밤에는 몬스터가 몰려올 수도 있습니다.'],
      ['🌙', '밤일', '17세부터 밤 아르바이트가 열립니다. 보수는 매우 높지만 도덕성과 기품이 깎이고, 단속·소문 같은 위험이 따릅니다.'],
      ['🏘️', '마을 직접 이동', '마을 버튼을 누르면 세라를 직접 움직여 광장·시장·사원·탑·병영·밤 마을을 걸어 다닙니다. D-pad·스와이프·탭 이동이 되고, 건물 앞에서는 들어가기, NPC 앞에서는 말 걸기가 뜹니다. 아래 「🐎 다른 마을 이동 · 지도」 버튼으로 항구·온천·사막·하늘 마을로 갈 수 있습니다.'],
      ['🧑‍🤝‍🧑', '마을 NPC', '상인·음유시인·왕자·대장장이·사제·마법사 선생·병영 교관 등과 대화하면 친밀도가 오릅니다. 친해지면 선물·할인·전용 이벤트와 능력치 보너스가 생기고 결말 판정에도 더해집니다.'],
      ['🎪', '계절 축제', '4월 봄 축제, 7월 여름 밤 시장, 10월 가을 수확제, 12월 겨울 눈 축제가 그 달에만 열립니다. 축제 종목은 실제 미니게임으로 겨루고, 한정 아이템도 살 수 있습니다.'],
      ['✉️', '이번 달 사건', '계절이 바뀔 때(3·6·9·12월) 한 번 찾아옵니다. 메인 화면의 알림 칩 「🎲 이번 달 사건 · 열기」를 누르면 열리고, 그 달에 열지 않으면 조용히 지나갑니다. 손님·소문·라이벌과의 장면 등 선택에 따라 능력치·골드·인연이 달라지고, 가볍게 넘길 수도 있습니다.'],
      ['🎯', '중반 목표', '10~12세, 13~15세, 16~18세 나이대마다 무술 대회·왕궁 무도회·마법 시험 중 하나를 목표로 고릅니다. 세 고비를 넘을 때마다 보상과 라이벌 장면이 이어집니다.'],
      ['🎲', '미니게임 5종', '활쏘기(움직이는 과녁+바람), 시장 흥정 블랙잭(베팅금을 걸고 상인과 룬 카드 대결), 룬 외우기(순서 기억), 검술 대련(방향 막기+반격), 요리 대결(레시피 순서+불 조절). 보상은 한 달에 게임마다 한 번, 연습은 언제든 가능합니다. 기록 > 미니게임에서 열 수 있습니다.'],
      ['📈', '시장 가격', '상점 물가가 매달 바뀝니다. 상인 아빠의 자녀는 다음 달 가격을 미리 보고 추가 할인도 받습니다. 마을 명성과 상인 친밀도로 값이 내려가고, 시장 흥정 블랙잭에서 이기면 이번 달 추가 할인이 붙습니다.'],
      ['📜', '소문·의뢰', '광장에서 소문을 듣고 NPC에게 의뢰를 받으세요. 의뢰는 무사수행 지역 해금·보스전과 이어지고, 전리품은 마을 상인에게 팔 수 있습니다. 보스를 잡으면 마을에서 축하 행사가 열립니다.'],
      ['🌌', '밤 마을', '15세부터 야시장·뒷골목이 열리고, 무사수행 탐험을 많이 하면 더 일찍 열립니다. 밤 전용 희귀 물품, 별보기, 비밀 이벤트가 있습니다. 뒷골목 지하에는 간판 없는 사설 도박장이 숨어 있는데, 블랙잭·포커(족보 대결·블러핑·표정 읽기)·바카라(플레이어/뱅커/타이, 타이 8:1)를 합니다. 칩 교환소에서 게임 돈(G)을 칩으로 바꿔 소액·중액·고액 테이블에서 겨루고, 연승 기록과 도박장 평판이 쌓입니다. 실제 돈은 들어가지 않습니다.'],
      ['💾', '저장 슬롯', '자동 저장과 수동 슬롯 3개가 분리되어 있습니다. 기록 메뉴의 저장 슬롯에서 이름·나이·월·저장 시각을 보고 저장·불러오기·삭제할 수 있습니다.'],
      ['⏩', '빠른 진행', '스케줄의 빠른 편성(균형·집중·돈벌이·회복)으로 세 칸을 한 번에 채우고, 같은 편성으로 다음 달 실행이나 3개월 연속 실행도 할 수 있습니다. 기록 > 설정에서 모두 보기·빠른 진행·장면 스킵도 고를 수 있습니다.'],
      ['🖼️', '갤러리·칭호', '기록 메뉴의 갤러리에서 배경·표정·의상·결말 일러스트를 모읍니다. 업적을 이루면 칭호가 해금되고, 업적 화면에서 골라 달 수 있습니다.'],
      ['🃏', '도박장 결말', '도박장 평판과 누적 손익, 라이벌과의 인연으로도 특별한 결말에 닿을 수 있습니다. 숨겨진 결말의 힌트는 엔딩 도감에서 단계별로 열립니다.'],
      ['🏆', '결말', '18세 12월 마지막 날, 능력치와 인맥으로 ' + ENDINGS.length + '가지 결말 중 하나에 닿습니다. 미발견 결말은 도감에서 힌트를 단계별로 열 수 있습니다.']
    ];
    var h = '<p class="sheet-note">처음이시면 이것만 읽어도 충분합니다.</p>';
    rows.forEach(function (r) {
      h += '<div class="row" style="align-items:flex-start">' +
        '<div class="ico">' + r[0] + '</div>' +
        '<div class="txt"><div class="nm">' + r[1] + '</div><div class="sub"' + (r[3] ? ' data-i18n-html="' + escA(r[3]) + '"' : '') + '>' + r[2] + '</div></div></div>';
    });
    openSheet('게임 안내', h);
  }

  function sheetBonds() {
    var h = '<p class="sheet-note">세 사람의 라이벌과의 사이입니다. 함께 훈련하면 가까워지고, 대결하면 멀어집니다. 절친(60 이상)이 되면 축제에서 반 걸음 양보하고, 앙숙(-40 이하)이면 더 사납게 나옵니다.</p>';
    ['lea', 'kailyn', 'luna'].forEach(function (id) {
      var r = rivalById(id), b = bondOf(id);
      var w = clamp((b + 100) / 2, 0, 100);
      h += '<div class="rival-note"><img src="' + r.img + '" alt="' + esc(r.n) + '"><div><b>' + esc(r.n) + ' · ' + r.field + '</b>' +
        '<span>' + r.tier[S.age <= 12 ? 0 : (S.age <= 15 ? 1 : 2)] + '</span>' +
        '<span class="rv-sub">' + bondLabel(b) + ' (' + b + ')</span>' +
        '<span class="bond-bar"><b style="width:' + w + '%"></b></span></div></div>';
    });
    h += '<div class="lines" style="margin-top:8px"><span class="pill">왕자 호감 ' + (S.prince || 0) + ' / 100</span>' +
      '<span class="pill">편지 ' + (S.princeLetters || 0) + '통</span>' +
      '<span class="pill">축제 전적 ' + (S.rivalWins || 0) + '승 ' + (S.rivalLosses || 0) + '패</span></div>';
    openSheet('라이벌과 인연', h);
  }

  function sheetDiary() {
    var h = '';
    if (!S.diary.length) h += '<p class="sheet-note">아직 한 해를 마치지 않았습니다.</p>';
    S.diary.slice().reverse().forEach(function (d) {
      var fest = d.fest ? (FEST[d.fest.kind].n + ' ' + (d.fest.rank === 1 ? '우승' : d.fest.rank === 2 ? '준우승' : '참가')) : '수확제 불참';
      var body = d.body ? '<br>' + round1(d.body.h) + 'cm · ' + round1(d.body.w) + 'kg' : '';
      h += '<div class="row" style="align-items:flex-start">' +
        '<div class="ico">📖</div>' +
        '<div class="txt"><div class="nm">' + d.age + '세 · 별력 ' + (d.age - 9) + '년</div>' +
        '<div class="sub">' + fest + body + '<br>체력 ' + d.st.hp + ' · 근력 ' + d.st.str + ' · 지력 ' + d.st.int + ' · 기품 ' + d.st.grace + ' · 매력 ' + d.st.charm +
        '<br>예술 ' + d.st.art + ' · 신앙 ' + d.st.faith + ' · 도덕 ' + d.st.moral + ' · 감수 ' + d.st.sense + '</div></div></div>';
    });
    openSheet('육성 일기 · 별력의 기록', h);
  }

  function sheetAchv() {
    checkAchv();
    var list = achvList();
    var got = list.filter(function (x) { return x.at; }).length;
    var ts = titleState();
    var h = '<p class="sheet-note">업적 <b>' + got + '</b> / ' + list.length + ' · 업적을 이루면 골드와 명성이 함께 옵니다.<br>' +
      '지금 칭호는 <b>「' + esc(ts.current.n) + '」</b>입니다. 해금된 칭호를 눌러 바꿀 수 있어요.</p>';
    h += '<div>';
    TITLES.forEach(function (t) {
      var un = ts.unlocked.indexOf(t) >= 0;
      h += un
        ? '<button class="title-chip' + (ts.current.id === t.id ? ' on' : '') + '" data-act="menu" data-id="title:' + t.id + '">' + esc(t.n) + '</button>'
        : '<span class="title-chip locked">🔒 ' + esc(t.n) + ' · ' + esc(t.how) + '</span>';
    });
    h += '</div>';
    h += '<div class="achv-grid">';
    list.forEach(function (x) {
      var a = x.a;
      h += '<div class="achv-card' + (x.at ? ' on' : '') + '">' +
        '<span class="ac-ico">' + (x.at ? a.ico : '🔒') + '</span>' +
        '<b>' + esc(a.n) + '</b>' +
        '<span class="ac-t">' + esc(a.t) + '</span>' +
        '<span class="ac-r">' + (x.at ? (x.at.age + '세 · ' + x.at.month + '월 달성') : '아직') + ' · ' + a.gold + 'G</span>' +
        '</div>';
    });
    h += '</div>';
    openSheet('업적 · 칭호', h);
  }

  var END_HINTS = {
    queen: ['왕실 루트', '기품·매력·지력을 함께 높이고 왕족 알현까지 마치세요.', '기품 650·매력 550·지력 450 안팎, 명성 3 이상, 알현 3단계가 필요합니다.'],
    general: ['기사 루트', '근력과 체력을 끝까지 밀어 올리세요.', '근력 750·체력 550 안팎과 명성 2 이상이 필요합니다.'],
    archmage: ['학자 루트', '지력을 중심으로 감수성을 곁들이세요.', '지력 750·감수성 350 안팎이 필요합니다.'],
    saint: ['성직 루트', '신앙심과 도덕성을 함께 쌓으세요.', '신앙심 750·도덕성 550 안팎이 필요합니다.'],
    painter: ['예술 루트', '예술성과 감수성을 깊게 파세요.', '예술성 700·감수성 450 안팎이 필요합니다.'],
    musician: ['예술·사교 루트', '예술성과 매력을 함께 올리세요.', '예술성 520·매력 380 안팎이 필요합니다.'],
    royal: ['왕실 인맥 루트', '알현을 이어 가며 기품과 명성을 쌓으세요.', '알현 2단계 이상, 기품 450·명성 4 안팎이 필요합니다.'],
    steward: ['궁정 실무 루트', '기품과 도덕성을 꾸준히 올리세요.', '기품 600·도덕성 480 안팎이 필요합니다.'],
    merchant: ['상인 루트', '돈을 모으는 데 집중하세요.', '소지금 6,000G 이상으로 마치면 됩니다.'],
    adventurer: ['모험 루트', '근력·감수성을 올리고 무사수행으로 이름을 알리세요.', '근력 450·감수성 380·명성 1 안팎이 필요합니다.'],
    wanderer: ['검객 루트', '근력을 중심으로 체력을 받쳐 주세요.', '근력 520·체력 300 안팎이 필요합니다.'],
    teacher: ['교육 루트', '지력과 도덕성을 함께 올리세요.', '지력 400·도덕성 300 안팎이 필요합니다.'],
    knight: ['기사 루트', '근력과 체력을 균형 있게 올리세요.', '근력 400·체력 350 안팎이 필요합니다.'],
    scribe: ['학자 루트', '지력을 꾸준히 올리세요.', '지력 420 안팎이면 닿을 수 있습니다.'],
    bride: ['사교 루트', '매력과 기품을 함께 올리세요.', '매력 380·기품 300 안팎이 필요합니다.'],
    invalid: ['휴식이 필요한 결말', '피로를 너무 오래 방치하면 닿는 결말입니다.', '피로 80 이상, 체력 45 이하, 또는 마지막 겨울에 앓아누우면 됩니다.'],
    plain: ['평범한 나날', '특별한 조건 없이 맞이하는 결말입니다.', '다른 결말 조건을 채우지 않으면 이 결말이 됩니다.'],
    dark: ['밤의 루트', '밤일과 소문을 쌓되 도덕성은 낮아집니다. 매력이 중요합니다.', '도덕성 30 이하, 밤일 8회 이상, 매력 420·소문 3 안팎이 필요합니다.'],
    chancellor: ['재상 루트', '지력·기품·알현·제왕학을 함께 갖추세요.', '지력 700·기품 520·알현 3단계·명성 5·제왕학 중급 이상이 필요합니다.'],
    consort: ['왕자 인연 루트', '왕자와의 인연을 깊게 쌓고 기품·매력을 올리세요.', '왕자 호감 70·기품 480·매력 520 안팎이 필요합니다.'],
    alchemist: ['연금술 루트', '지력과 감수성, 고위 연금술 수강이 필요합니다.', '지력 720·연금술 6회·감수성 300 안팎이 필요합니다.'],
    legend: ['전설 모험 루트', '여러 지역의 보스를 쓰러뜨리고 근력·감수성을 올리세요.', '지역 돌파 4곳 이상, 근력 560·감수성 420 안팎이 필요합니다.'],
    denlegend: ['도박장 루트 · 숨겨진 결말', '밤 마을 지하 도박장에서 평판을 끝까지 쌓고, 이긴 채로 마치세요.', '도박장 평판 110(전설의 승부사) 이상, 30판 이상, 누적 손익이 플러스여야 합니다.'],
    denowner: ['도박장 루트 · 숨겨진 결말', '도박장 귀빈이 되고 큰돈과 매력을 함께 갖추세요.', '도박장 평판 60 이상, 소지금 8,000G 이상, 매력 380 안팎이 필요합니다.'],
    denruin: ['도박장 루트 · 숨겨진 결말', '도박장에서 크게 잃고 빈손으로 마치면 닿는 결말입니다.', '25판 이상, 누적 손실 3,000칩 이상, 소지금 800G 이하로 마치면 됩니다.'],
    rivaltrio: ['라이벌 루트', '레아·카일린·루나 셋 모두와 각별한 사이가 되세요.', '세 라이벌 모두 인연 70 이상이 필요합니다. 월간 사건과 목표 장면에서 가까워지세요.'],
    leapair: ['레아 인연 루트', '레아와 깊이 친해지고 기품·매력을 올리세요.', '레아 인연 80 이상, 기품·매력 420 안팎이 필요합니다.'],
    kailynpair: ['카일린 인연 루트', '카일린과 깊이 친해지고 근력·체력을 올리세요.', '카일린 인연 80 이상, 근력 420·체력 320 안팎이 필요합니다.'],
    lunapair: ['루나 인연 루트', '루나와 깊이 친해지고 지력·감수성을 올리세요.', '루나 인연 80 이상, 지력 460·감수성 320 안팎이 필요합니다.'],
    starrecorder: ['별의 루트 · 숨겨진 결말', '지력과 감수성을 함께 깊게 파고, 아빠와의 친밀도를 끝까지 쌓으세요.', '지력 560·감수성 520 안팎, 친밀도 85 이상이 필요합니다.'],
    festivalqueen: ['축제 루트', '봄·가을 축제에서 여러 번 우승하고 매력·기품을 올리세요.', '축제 우승 4회 이상, 매력 420·기품 380·명성 4 안팎이 필요합니다.'],
    nightowner: ['밤 사교 루트', '밤일을 이어 가며 매력·기품·소지금을 쌓으세요. 도덕성이 너무 낮고 소문이 번지면 다른 밤의 결말이 먼저 옵니다.', '밤일 7회 이상, 매력 460·기품 340·소지금 3,500G 안팎이 필요합니다. 도덕성 30 이하·소문 3 이상이면 검은 왕관 쪽으로 기울어요.']
  };
  function dexHintLevel(id) { return Math.max(0, Math.min(3, settings.dexHints[id] || 0)); }
  /* ================= 엔딩 도감 수집률 (2026-12-16) =================
     세이브(save_v1)와 따로 남는 결말 기록(archive_v1)만 센다 — 새 게임을 시작해도 도감은 그대로.
     기록이 없어도 표지에서 열 수 있고, 미발견 결말은 실루엣과 단계별 힌트로만 보인다. */
  function dexGot() {
    var arr = store.get(K_ARCH, []);
    var got = {};
    (Array.isArray(arr) ? arr : []).forEach(function (a) { if (a && a.id) got[a.id] = a; });
    return got;
  }
  function dexCount() {
    var got = dexGot(), n = 0;
    ENDINGS.forEach(function (e) { if (got[e.id]) n++; });
    return n;
  }
  function dexPct(n) { return ENDINGS.length ? Math.round(n / ENDINGS.length * 100) : 0; }
  /* 달성한 결말의 마지막 날 — 지금은 모두 18세 12월이지만, 기록에 남은 값을 먼저 쓴다 */
  function endWhenText(g) {
    var age = (g && g.age) ? g.age : 18, mon = (g && g.month) ? g.month : 12;
    return age + '세 ' + mon + '월';
  }
  function endDateText(g) {
    if (!g || !g.at) return '';
    var d = new Date(g.at);
    function p2(n) { return (n < 10 ? '0' : '') + n; }
    return d.getFullYear() + '.' + p2(d.getMonth() + 1) + '.' + p2(d.getDate());
  }
  /* 표지·설정·결말 화면의 「엔딩 도감」 버튼에 지금 수집률을 같이 적는다 */
  function paintDexBtn() {
    var n = dexCount();
    var label = '엔딩 도감 · ' + n + ' / ' + ENDINGS.length + ' (' + dexPct(n) + '%)';
    ['btnTitleDex', 'btnIntroDex', 'btnEndDex'].forEach(function (id) {
      var el = $(id);
      if (el) el.textContent = label;
    });
  }
  function sheetDex() {
    var got = dexGot();
    var gotN = dexCount(), pct = dexPct(gotN);
    var h = '<p class="sheet-note">발견한 결말 <b>' + gotN + '</b> / ' + ENDINGS.length + ' <b>(' + pct + '%)</b>' +
      '<span class="dex-rate" aria-hidden="true"><b style="width:' + pct + '%"></b></span></p>' +
      '<p class="sheet-note">미발견 결말은 카드를 눌러 힌트를 단계별로 열 수 있습니다. 처음에는 루트만, 다음에는 핵심 능력, 마지막에는 대략적인 수치를 알려줍니다.</p>';
    /* 달성한 결말을 앞에 모은다 — 도감을 열면 모은 것이 먼저 보이고, 미발견은 뒤에 실루엣으로 남는다.
       같은 무리 안에서는 END_ORDER(등급 순)를 지킨다. */
    var order = {};
    ENDINGS.forEach(function (e, i) { order[e.id] = i; });
    var list = ENDINGS.slice().sort(function (a, b) {
      var ga = got[a.id] ? 0 : 1, gb = got[b.id] ? 0 : 1;
      return ga !== gb ? ga - gb : (order[a.id] - order[b.id]);
    });
    h += '<div class="dex-grid">';
    list.forEach(function (e) {
      var g = got[e.id];
      var hint = (END_HINTS[e.id] || ['아직 알려지지 않은 루트'])[0];
      var when = g ? (endDateText(g) ? endWhenText(g) + ' · ' + endDateText(g) : endWhenText(g)) : '';
      h += '<button class="dex-card' + (g ? '' : ' locked') + '" data-act="dexview" data-id="' + e.id + '">' +
        '<span class="dex-art"><img src="' + e.img + '" alt="' + esc(g ? e.title : '미발견 결말') + '" loading="lazy"></span>' +
        '<span class="dex-rank">' + e.rank + '</span>' +
        '<b class="dex-name">' + (g ? esc(e.title) : '???') + '</b>' +
        (g ? '<span class="dex-sub">' + esc(g.name) + ' · ' + when + '</span>'
           : '<span class="dex-sub">힌트 1 · ' + esc(hint) + '</span>') +
        '</button>';
    });
    h += '</div>';
    h += '<p class="sheet-note" style="margin-top:8px">결말 카드를 누르면 일러스트와 전문, 또는 단계별 힌트를 봅니다.</p>';
    openSheet('엔딩 도감 · ' + ENDINGS.length + '종', h);
  }

  function sheetDexView(id) {
    var e = null;
    ENDINGS.forEach(function (x) { if (x.id === id) e = x; });
    if (!e) return;
    var arr = store.get(K_ARCH, []);
    var g = null;
    (Array.isArray(arr) ? arr : []).forEach(function (a) { if (a.id === id && !g) g = a; });
    /* 2026-12-23 — 미발견 결말은 일러스트를 숨기고 실루엣 상자로만 보여 준다(스포일러 방지) */
    var h = g
      ? '<div class="dex-hero"><img src="' + e.img + '" alt="' + esc(e.title) + '"></div>'
      : '<div class="dex-hero locked"><span class="dex-hero-q">?</span><span class="dex-hero-t">' + (isEnLang() ? 'Undiscovered ending' : '미발견 결말') + '</span></div>';
    h += '<div class="lines" style="margin-top:8px"><span class="pill">' + e.rank + '</span><span class="pill">' + (g ? '달성' : '미발견') + '</span>' +
      (g ? '<span class="pill">' + esc(g.name) + ' · 친밀도 ' + (g.aff || 0) + '</span>' : '') +
      (g ? '<span class="pill">' + esc(endWhenText(g)) + ' 달성</span>' : '') +
      (g && endDateText(g) ? '<span class="pill">' + endDateText(g) + '</span>' : '') + '</div>';
    if (g) {
      h += '<p class="sheet-note" style="margin-top:8px">' + esc(e.text) + '</p>';
    } else {
      var hints = END_HINTS[e.id] || ['아직 알려지지 않은 루트', '다른 육성 방향을 시도해 보세요.', '능력치를 한쪽으로 깊게 파 보세요.'];
      var lv = Math.max(1, dexHintLevel(e.id));
      h += '<div class="dex-hint"><b>해금 힌트 ' + lv + ' / 3단계</b>';
      for (var i = 0; i < lv; i++) h += '<p>힌트 ' + (i + 1) + ' · ' + esc(hints[i]) + '</p>';
      if (lv < 3) h += '<button class="btn btn-main wide" data-act="dexhint" data-id="' + e.id + '" style="margin-top:8px">힌트 ' + (lv + 1) + '단계 더 보기</button>';
      else h += '<p>힌트를 모두 열었습니다. 이 조건을 목표로 다시 육성해 보세요.</p>';
      h += '</div>';
    }
    h += '<button class="pq wide back" data-act="dexback">← 도감으로 돌아가기</button>';
    openSheet(g ? e.title : '미발견 결말 · ' + e.rank, h);
  }


  /* ================= 갤러리 · 튜토리얼 (유료 수준 확장) ================= */
  var OUTFIT_NAMES = { basic: '별무리 데일리 원피스', dress: '금빛 꽃잎 드레스', knight: '성광의 발키리 갑주',
    cloak: '별빛 로열 케이프', resort: '리조트 세일러 원피스', suit: '별빛 마공학 슈트',
    academy: '왕립 아카데미 제복', dancer: '석양빛 무희 드레스', winter: '눈꽃 축제 코트 드레스',
    starcourt: '별빛 궁정 드레스', start_noble: '금장식 벨벳 귀족 드레스', start_knight: '기사 가문의 갑주복',
    start_mage: '별자수 마법사 로브', start_merchant: '실용적인 상인 옷', start_drifter: '헝겊 패치와 가죽 갑옷' };
  function galleryItems() {
    var den = (S.village && S.village.den) || {};
    var arch = store.get(K_ARCH, []);
    var gotEnd = {};
    (Array.isArray(arch) ? arch : []).forEach(function (a) { gotEnd[a.id] = a; });
    var bg = [
      { img: 'bg_spring_garden.webp', n: '봄 왕궁 정원', sub: '꽃피는 봄날의 분수와 성', un: true, how: '' },
      { img: 'bg_summer_market.webp', n: '여름 밤 시장', sub: '등불이 줄줄이 걸린 거리', un: S.age >= 11, how: '11세부터' },
      { img: 'bg_winter_festival.webp', n: '겨울 눈 축제', sub: '얼음 백조와 눈 덮인 광장', un: S.age >= 12, how: '12세부터' },
      { img: 'bg_den.webp', n: '사설 도박장', sub: '간판 없는 지하의 등불 자리', un: !!den.visited || (den.rep || 0) > 0, how: '도박장에 들어가면' },
      { img: 'village_night.webp', n: '밤 마을 뒷골목', sub: '야시장과 수상한 지하 문', un: S.age >= 15, how: '15세부터' },
      { img: 'event_festival.webp', n: '왕국 수확제', sub: '가을 무대의 불빛', un: S.age >= 11, how: '11세부터' }
    ];
    var exprs = [['smile', '미소'], ['laugh', '활짝 웃음'], ['serious', '집중하는 표정'], ['determined', '결의에 찬 표정'], ['tired', '피곤한 표정'], ['worried', '걱정스러운 표정'], ['sick', '아프고 힘든 표정'], ['shy', '부끄러운 표정'], ['surprise', '놀란 표정'], ['pout', '뾰로통한 표정'], ['wink', '장난스러운 윙크']];
    var stages = [['child', '10~12세', 10], ['teen', '13~15세', 13], ['late', '16~18세', 16]];
    var faces = [];
    stages.forEach(function (st) {
      exprs.forEach(function (ex) {
        faces.push({ img: 'face_' + st[0] + '_' + ex[0] + '.webp', n: st[1] + ' · ' + ex[1],
          sub: '새 표정 일러스트', un: S.age >= st[2], how: st[2] + '세부터', cls: 'face' });
      });
    });
    var own = (S.wardrobe && S.wardrobe.own) || ['basic'];
    var outfits = Object.keys(OUTFIT_NAMES).map(function (id) {
      return { img: null, outfit: id, n: OUTFIT_NAMES[id],
        sub: own.indexOf(id) >= 0 ? '보유 중 · 지금 나이대 모습' : '상점에서 살 수 있습니다',
        un: own.indexOf(id) >= 0, how: '상점에서 구매', cls: 'outfit' };
    });
    var ends = ENDINGS.map(function (e) {
      return { img: null, endImg: e.img, n: gotEnd[e.id] ? e.title : '미발견 결말',
        sub: 'RANK ' + e.rank + (gotEnd[e.id] ? ' · 달성' : ' · 도감에서 힌트 확인'),
        un: !!gotEnd[e.id], how: '결말 달성 시' };
    });
    return [
      { title: '배경', items: bg },
      { title: '표정 · 나이대별 표정 33종', items: faces },
      { title: '의상', items: outfits },
      { title: '결말 일러스트', items: ends }
    ];
  }
  function galImgSrc(it) {
    if (it.outfit) return girlSrc(stageOf(S.age), it.outfit);
    if (it.endImg) return it.endImg;
    return A(it.img);
  }
  function sheetGallery() {
    var secs = galleryItems();
    var total = 0, open = 0;
    secs.forEach(function (sec) { sec.items.forEach(function (it) { total++; if (it.un) open++; }); });
    var h = '<p class="sheet-note">모은 일러스트 <b>' + open + '</b> / ' + total +
      '<br>카드를 누르면 크게 봅니다. 잠긴 그림은 나이·의상·결말·도박장 방문으로 열립니다.</p>';
    secs.forEach(function (sec, si) {
      h += '<div class="gal-sec">' + esc(sec.title) + '</div><div class="gal-grid">';
      sec.items.forEach(function (it, ii) {
        h += '<button class="gal-card ' + (it.cls || '') + (it.un ? '' : ' locked') + '" data-act="menu" data-id="gal:' + si + ':' + ii + '">' +
          '<img src="' + galImgSrc(it) + '" alt="' + esc(it.un ? it.n : '잠긴 일러스트') + '" loading="lazy">' +
          '<b>' + (it.un ? esc(it.n) : '🔒 ' + esc(it.n)) + '</b>' +
          '<span>' + esc(it.un ? it.sub : it.how) + '</span></button>';
      });
      h += '</div>';
    });
    openSheet('갤러리', h);
    /* 2026-12-23 — 갤러리가 중간 스크롤 상태로 열리던 문제: 항상 맨 위에서 연다 */
    var _gb = $('sheetBody'); if (_gb) _gb.scrollTop = 0;
  }
  function sheetGalleryView(si, ii) {
    var sec = galleryItems()[si];
    var it = sec && sec.items[ii];
    if (!it) { sheetGallery(); return; }
    var h = '<div class="dex-hero"><img src="' + galImgSrc(it) + '" alt="' + esc(it.un ? it.n : '잠긴 일러스트') + '"' +
      (it.un ? '' : ' style="filter:grayscale(1) brightness(.45) blur(2px)"') + '></div>';
    h += '<p class="sheet-note" style="margin-top:10px"><b>' + esc(it.un ? it.n : '아직 잠긴 일러스트') + '</b><br>' +
      esc(it.un ? it.sub : ('여는 법 · ' + it.how)) + '</p>';
    h += '<button class="pq wide back" data-act="menu" data-id="gallery">← 갤러리로 돌아가기</button>';
    openSheet(it.un ? it.n : '갤러리 · 잠김', h);
  }

  var TUTORIAL = [
    { img: 'bg_spring_garden.webp', t: '아홉 해의 이야기',
      b: '열 살 소녀를 <b>18세 12월까지, 108개월</b> 키우는 게임입니다. 매달 상순·중순·하순 세 칸에 수업·아르바이트·휴식을 배정하고, 마지막 날 능력치와 인연으로 <b>32가지 결말</b> 중 하나에 닿습니다.',
      en: 'Raise a ten-year-old girl through <b>108 months</b> — from January at ten to <b>December at eighteen</b>. Each month has three slots, early, mid and late; fill them with lessons, part-time work or rest, and on the last day her stats and bonds carry her to one of <b>32 endings</b>.' },
    { img: 'scene_study.webp', t: '스케줄 짜기',
      b: '아래 <b>스케줄</b> 버튼에서 세 칸을 채우고 <b>한 달 실행</b>을 누르세요. 칸을 누르면 수업·아르바이트 목록이 열리고, 실행 전에 수강료·급여·피로를 미리 볼 수 있습니다. 빠른 편성과 3개월 연속 실행도 있어요.',
      en: 'Fill the three slots from the <b>Schedule</b> button below, then press <b>Run Month</b>. Tap a slot to open the lesson and part-time lists; you can preview tuition, pay and fatigue before you run. There are Quick Plans and a three-month run too.' },
    { img: 'event_festival.webp', t: '피로와 골드',
      b: '피로가 <b>80</b>을 넘으면 몸이 상합니다. 휴식·병원·온천으로 풀어 주세요. 골드가 부족하면 아르바이트, 돈이 모이면 상점에서 의상·장신구·모험용품을 사세요. 소모품은 <b>대량구매</b>가 됩니다.',
      en: 'When <b>Fatigue</b> passes <b>80</b>, her condition suffers. Ease it with rest, the hospital or a hot spring. If gold runs short, take a part-time job; when it adds up, buy outfits, accessories and adventure supplies at the shop. Consumables can be bought <b>in bulk</b>.' },
    { img: 'village_plaza.webp', t: '마을과 사람들',
      b: '<b>마을</b>에서는 직접 걸어 다니며 NPC와 이야기할 수 있습니다. 친해지면 선물·할인·전용 이벤트가 열리고, 15세부터는 밤 마을과 <b>사설 도박장</b>(블랙잭·포커·바카라)도 열립니다. 실제 돈은 들어가지 않아요.',
      en: 'In the <b>village</b> you can walk around and talk to NPCs. Growing close opens gifts, discounts and exclusive events, and from fifteen the night village and the <b>private gambling den</b> (blackjack, poker, baccarat) open too. No real money is involved.' },
    { img: 'event_training.webp', t: '사건·목표·미니게임',
      b: '계절이 바뀔 때(3·6·9·12월) <b>선택 사건</b>이 한 번 찾아오고, 나이대마다 <b>목표</b>를 고릅니다. 활쏘기·흥정 블랙잭·룬 외우기·검술 대련·요리 대결 <b>미니게임 5종</b>은 기록 메뉴에서 언제든 연습할 수 있어요.',
      en: 'Once a season (March, June, September, December) a <b>choice event</b> arrives, and at each age range you choose a <b>goal</b>. The <b>five mini-games</b> — archery, haggling blackjack, rune memory, fencing and a cooking contest — can be practised any time from the Record menu.' },
    { img: 'bg_winter_festival.webp', t: '저장과 수집',
      b: '진행은 <b>자동 저장</b>되고, 수동 슬롯 3개도 따로 있습니다. 표지의 <b>이어하기·저장 슬롯</b>으로 언제든 돌아오세요. <b>엔딩 도감·업적·칭호·갤러리</b>에서 모으는 재미도 준비되어 있습니다. 자, 시작해 볼까요?',
      en: 'Progress is <b>autosaved</b>, and there are three manual slots as well. Come back any time with <b>Continue</b> or <b>Save Slots</b> on the title screen. The <b>ending collection, achievements, titles and gallery</b> are there to collect too. Shall we begin?' }
  ];
  function sheetTutorial(step) {
    var i = Math.max(0, Math.min(TUTORIAL.length - 1, step || 0));
    var t = TUTORIAL[i];
    var h = '<div class="tut-hero"><img src="' + A(t.img) + '" alt=""></div>';
    h += '<p class="sheet-note" style="font-size:13px;line-height:1.75"><b>' + (i + 1) + ' / ' + TUTORIAL.length + ' · ' + esc(t.t) + '</b><br>' +
      '<span' + (t.en ? ' data-i18n-html="' + escA(t.en) + '"' : '') + '>' + t.b + '</span></p>';
    h += '<div class="tut-dots">' + TUTORIAL.map(function (_, j) {
      return '<i class="' + (j === i ? 'on' : '') + '"></i>';
    }).join('') + '</div>';
    h += '<div class="tut-nav">' +
      (i > 0
        ? '<button class="btn btn-ghost" data-act="menu" data-id="tut:' + (i - 1) + '">← 이전</button>'
        : '<button class="btn btn-ghost" data-act="menu" data-id="tutDone">건너뛰기</button>') +
      (i < TUTORIAL.length - 1
        ? '<button class="btn btn-main" data-act="menu" data-id="tut:' + (i + 1) + '">다음 →</button>'
        : '<button class="btn btn-main" data-act="menu" data-id="tutDone">육성 시작하기</button>') +
      '</div>';
    openSheet('튜토리얼', h);
  }

  /* ---------------- ending ---------------- */
  /* 명예의 전당 공유 카드 버튼 — 엔딩 화면 버튼 줄 위에 한 줄로 */
  function paintEndCardBtn(e) {
    var btns = document.querySelector('#endingLayer .ending-btns');
    if (!btns || !btns.parentNode) return;
    var row = $('endCardRow');
    if (!row) {
      row = document.createElement('div');
      row.id = 'endCardRow';
      row.className = 'ending-card-row';
      row.innerHTML = '<button class="btn btn-card" id="btnEndCard" type="button">🖼️ 명예의 전당 공유 카드</button>';
      btns.parentNode.insertBefore(row, btns);
    }
    var btn = $('btnEndCard');
    if (!btn) return;
    btn.onclick = function () {
      if (!window.RG_SHARECARD) { toast('공유 카드를 만들 수 없습니다'); return; }
      sfx.ok();
      var pl = null;
      try { pl = RG_SHARECARD.snapshot(); } catch (err) { pl = null; }
      if (pl && e) { pl.id = e.id; pl.title = e.title; pl.rank = e.rank; }
      window.RG_SHARECARD.open(pl ? { payload: pl } : {});
    };
  }

  function showEnding(e) {
    hideDialog();
    haptic([20, 18, 20, 18, 45]);   /* 📳 엔딩 달성 — 길게 울리는 여운 */
    $('endingLayer').hidden = false;
    /* 2026-12-23 — 엔딩 오버레이 아래에 HUD(메뉴 버튼·목표 칩)가 가려진 채 남지 않게 숨긴다 */
    try {
      document.body.classList.add('ending-on');
      /* 엔딩 제목을 가리던 상단 진로 알림 배지(toast)를 바로 숨긴다 */
      var _tEnd = $('toast'); if (_tEnd) { if (_tEnd._h) clearTimeout(_tEnd._h); _tEnd.hidden = true; _tEnd.textContent = ''; }
      var _fEnd = $('floaters'); if (_fEnd) _fEnd.style.display = 'none';
      var _hcb = $('cmdbar'); if (_hcb) _hcb.style.visibility = 'hidden';
      var _hst = $('stats'); if (_hst) _hst.style.visibility = 'hidden';
      var _hdg = $('dialog'); if (_hdg) _hdg.hidden = true;
    } catch (eHid) {}
    $('endKicker').textContent = '18세 12월 · 마지막 날';
    $('endTitle').textContent = e.title;
    $('endRank').textContent = 'RANK ' + e.rank;
    /* 다음 회차에 붙는 계승 혜택 — 결과 화면 위쪽 제목 아래에서 한눈에 보이게 */
    var ngEl = $('endNg');
    if (ngEl) {
      var lgN = legacyInfo();
      if (lgN) {
        ngEl.hidden = false;
        ngEl.textContent = isEnLang()
          ? '👑 Royal Legacy Bonus · 2nd Run — Legacy funds +' + fmt(lgN.gold) + ' G · Queen\'s Keepsake 「Starry Diadem」 (All stats +' + lgN.stat + ')'
          : '👑 2회차 왕실 계승 특전 · 계승 자금 +' + fmt(lgN.gold) + 'G · 여왕의 유품 「별빛의 계관」 (기본 능력치 +' + lgN.stat + ')';
      } else { ngEl.hidden = true; ngEl.textContent = ''; }
    }
    var art = $('endArt');
    if (art) { art.src = A(e.img || ('end_' + e.id + '.webp')); art.alt = e.title; }
    var famTail = S.origin === 'noble'
      ? '\n\n몰락한 가문의 이름은 그날 다시 불렸다. 아빠는 오래된 문장이 새겨진 은식기를 닦아 두었다.'
      : '\n\n아빠가 물려준 것은 이름이 아니라 저택과 규율이었다. 그것으로 충분했다.';
    var vilTail = '';
    if (S.village && S.village.fame >= 50) vilTail = '\n\n마을 사람들은 그녀의 이름을 오래 기억했다. 광장의 분수 앞에서는 지금도 그녀 이야기가 오간다.';
    else if (S.village && S.village.fame >= 20) vilTail = '\n\n마을의 상인과 사제, 교관들은 그녀가 지나갈 때마다 먼저 인사를 건넸다.';
    var petTail = (window.RG_PET && RG_PET.endingLine) ? RG_PET.endingLine() : '';
    var lvRec = '';
    try { if (window.LIVING && LIVING.endingRecollections) lvRec = LIVING.endingRecollections(); } catch (lvE) {}
    $('endText').textContent = e.text + famTail + vilTail + petTail + lvRec;
    try {
      var lvBox = $('lvReportBox');
      if (!lvBox) {
        lvBox = document.createElement('div');
        lvBox.id = 'lvReportBox';
        var stEl = $('endStats');
        if (stEl && stEl.parentNode) stEl.parentNode.insertBefore(lvBox, stEl);
        else $('endingLayer').appendChild(lvBox);
      }
      if (window.LIVING && LIVING.reportHTML) { LIVING.css && LIVING.css(); lvBox.innerHTML = LIVING.reportHTML(); }
    } catch (lvE2) {}
    $('endTimeline').innerHTML =
      '<figure><img src="' + girlSrc('child', outfitOf()) + '" alt="10세"><figcaption>10세</figcaption></figure>' +
      '<figure><img src="' + girlSrc('teen', outfitOf()) + '" alt="13세"><figcaption>13세</figcaption></figure>' +
      '<figure><img src="' + girlSrc('late', outfitOf()) + '" alt="16세"><figcaption>16세</figcaption></figure>' +
      '<figure><img src="' + girlSrc('late', outfitOf()) + '" alt="18세"><figcaption>18세</figcaption></figure>' +
      (function () {
        try {
          if (!window.RG_PET || !RG_PET.hasPet()) return '';
          var pid = RG_PET.petId(), st = RG_PET.stageOf(RG_PET.ensure().bond), uri = RG_PET.imgUri(pid, st);
          return uri ? '<figure class="pet-end"><img src="' + uri + '" alt="파트너"><figcaption>' + RG_PET.name() + '</figcaption></figure>' : '';
        } catch (e2) { return ''; }
      })();
    /* 2026-12-22 — 엔딩 표 수치를 메인 화면과 같은 최종 스탯 소스(statView: 장신구·펫·신체·마을 보너스·계승 포함)로 통일 */
    var st = statView();
    var order = ['hp', 'str', 'int', 'grace', 'charm', 'moral', 'faith', 'art', 'sense'];
    var h = '';
    order.forEach(function (k) {
      h += '<div class="es"><span>' + LABEL[k] + '</span><b>' + Math.max(0, Math.round(st[k] || 0)) + '</b></div>';
    });
    h += '<div class="es"><span>소지금</span><b>' + fmt(S.gold) + ' G</b></div>';
    h += '<div class="es"><span>친밀도 · 명성</span><b>' + Math.round(st.aff || 0) + ' · ' + Math.round(st.fame || 0) + '</b></div>';
    h += '<div class="es"><span>신체</span><b>' + round1(S.body.h) + 'cm · ' + round1(S.body.w) + 'kg</b></div>';
    h += '<div class="es"><span>알현</span><b>' + (S.audienceLv || 0) + '단계</b></div>';
    /* 이번 결말까지 남은 도감 수집률 — 아래 능력치 표에 한 줄 더 */
    var dN = dexCount();
    h += '<div class="es end-dex"><span>엔딩 도감</span><b>' + dN + ' / ' + ENDINGS.length + ' (' + dexPct(dN) + '%)</b></div>';
    $('endStats').innerHTML = h;
    paintEndCardBtn(e);
    paintDexBtn();
    sfx.fanfare();
    after(900, function () { voice('ending'); });
    after(600, function () { voice(e.id === 'dark' ? 'night' : 'win'); });
  }

  /* ---------------- intro / start ---------------- */
  function fillBirthdayInputs() {
    var m = $('bdM'), d = $('bdD');
    if (!m || !d) return;
    if (!m.options || !m.options.length) {
      var hm = '';
      for (var i = 1; i <= 12; i++) hm += '<option value="' + i + '">' + i + '월</option>';
      m.innerHTML = hm;
      m.value = '3';
    }
    syncDays();
    if (m._bound) return;
    m._bound = true;
    m.addEventListener('change', function () { syncDays(); syncSign(); });
    d.addEventListener('change', syncSign);
  }
  function syncDays() {
    var m = $('bdM'), d = $('bdD');
    if (!m || !d) return;
    var mm = +m.value;
    var days = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][mm - 1];
    var cur = +d.value || 14;
    var h = '';
    for (var i = 1; i <= days; i++) h += '<option value="' + i + '">' + i + '일</option>';
    d.innerHTML = h;
    d.value = String(Math.min(cur, days));
  }
  var pickedBlood = 'A';
  function syncSign() {
    var m = $('bdM'), d = $('bdD');
    if (!m || !d) return;
    var z = zodiacOf(m.value, d.value);
    var el = $('introSign');
    if (el) el.innerHTML = z.ico + ' <b>' + z.n + '</b> · ' + z.trait + '<br>' + fxText(z.fx) + ' 으로 시작합니다';
  }
  function syncBlood() {
    var b = bloodOf(pickedBlood);
    var el = $('introBloodNote');
    if (el) el.innerHTML = b.trait + ' · ' + fxText(b.fx);
    var box = $('introBlood');
    if (box && box.children) {
      for (var i = 0; i < box.children.length; i++) {
        var c = box.children[i];
        if (c.dataset && c.dataset.blood === pickedBlood) c.classList.add('on');
        else c.classList.remove('on');
      }
    }
  }

  /* ---- title: 난이도 / 아빠의 내력 ---- */
  function syncDiff() {
    var box = $('introDiff');
    if (box && box.children) {
      for (var i = 0; i < box.children.length; i++) {
        var b = box.children[i];
        if (b.dataset && b.dataset.diff === pickedDiff) b.classList.add('on');
        else b.classList.remove('on');
      }
    }
    var d = DIFFS[pickedDiff] || DIFFS.normal;
    var el = $('introDiffNote');
    if (el) el.innerHTML = '<b>' + d.n + ' · ' + d.tag + '</b> — ' + d.desc;
  }
  function syncOrigin() {
    var box = $('introOrigin');
    if (box) {
      var h = '';
      for (var i = 0; i < ORIGIN_ORDER.length; i++) {
        var o = ORIGINS[ORIGIN_ORDER[i]];
        /* 2026-12-21 — 직업 카드에서 아빠 스프라이트를 빼고 딸의 시작 복장 썸네일 + 설명만 둔다 */
        h += '<button class="og" data-origin="' + o.id + '">' +
          '<img class="og-thumb" src="' + A('girl_child_' + o.outfit + '.webp') + '" alt="">' +
          '<span class="og-txt"><b>' + o.ico + ' ' + esc(o.n) + '</b><span>' + esc(o.perk) + '</span>' +
          '<span>시작 소지금 <b>' + fmt(startGoldOf(o.id)) + 'G</b>' + (o.id === 'drifter' ? ' · 텐트 1개' : '') + '</span>' +
          '<span>시작 복장 · ' + esc(o.outfitName) + '</span></span></button>';
      }
      box.innerHTML = h;
      for (var j = 0; j < box.children.length; j++) {
        var c = box.children[j];
        if (c.dataset && c.dataset.origin === pickedOrigin) c.classList.add('on');
        else c.classList.remove('on');
        /* 2026-12-23 — 배경 카드 선택이 위임 핸들러에만 기대지 않도록 카드 자체에도 클릭 핸들러를 단다 */
        if (c.dataset && c.dataset.origin) {
          c.onclick = function () {
            if (pickedOrigin !== this.dataset.origin) { pickedOrigin = this.dataset.origin; syncOrigin(); sfx.click(); }
          };
        }
      }
    }
    var og = ORIGINS[pickedOrigin] || ORIGINS.noble;
    /* 2026-12-21 — 아치형 미리보기 위에 겹치던 작은 아빠 스프라이트는 제거(딸 전신만 보이게).
       아래 직업 이름표만 고른 직업에 맞춰 바꾼다. */
    try {
      var dadTx = $('introDadTx');
      if (dadTx) dadTx.textContent = (window.LANG === 'en' ? 'Dad · ' : '아빠 · ') + og.n;
    } catch (eDad) {}
    var art = $('introArtImg');
    if (art) art.src = A('girl_child_' + og.outfit + '.webp');
    /* 상단 소개 문구도 고른 아빠 직업에 맞춘다 (귀족 문구가 고정돼 있으면
       미리보기 옷만 바뀌고 이야기는 똑같아 보인다). 엔딩 본 저장의 안내
       문구는 showSetup이 따로 넣으므로 여기서는 건드리지 않는다. */
    var lede = $('introLede');
    if (lede) {
      var sv = null;
      try { sv = savedGame(); } catch (e) {}
      if (!(sv && sv.ended)) lede.textContent = og.line + ' 열 살 소녀와 당신의 아홉 해가 여기서 시작됩니다.';
    }
    var el2 = $('introOriginNote');
    if (el2) {
      var roomName = { noble: '샹들리에가 남은 귀족 저택의 방', merchant: '융단과 금화가 있는 상인의 방', mage: '마도서와 수정구슬의 서재', knight: '장검과 문장이 걸린 기사 가문의 방', mercenary: '벽난로가 따뜻한 용병의 오두막' }[og.room] || '귀족 저택의 방';
      var lgI = legacyInfo();
      var lgGoldTx = lgI ? (isEnLang() ? ' <b>(+ legacy funds ' + fmt(lgI.gold) + ' G)</b>' : ' <b>(+ 계승 자금 ' + fmt(lgI.gold) + 'G)</b>') : '';
      el2.innerHTML = '시작 소지금 <b>' + fmt(startGoldOf(og.id)) + 'G</b>' + lgGoldTx + (og.id === 'drifter' ? ' · 휴대용 텐트 1개' : '') + ' · ' + esc(og.perk) +
        '<br>시작 복장 · <b>' + esc(og.outfitName) + '</b> — ' + esc(og.outfitDesc) +
        '<br>집 · <b>' + roomName + '</b><br>' + esc(og.line);
    }
  }

  function startGame(name, opts) {
    try { if (window.LIVING) setTimeout(function () { LIVING.onSessionStart(); }, 2600); } catch (lvE) {}
    opts = opts || {};
    statsOpen = false;
    shownStage = null; shownOutfit = null;
    S = freshState(safeName(name), pickedOrigin, pickedDiff);
    S.diff = pickedDiff; S.origin = pickedOrigin;
    var og = ORIGINS[pickedOrigin] || ORIGINS.noble;
    var m = $('bdM'), d = $('bdD');
    S.bday = { m: +(m && m.value ? m.value : 3), d: +(d && d.value ? d.value : 14) };
    S.blood = pickedBlood;
    var z = zodiacOf(S.bday.m, S.bday.d);
    S.zodiac = z.id;
    for (var k in z.fx) S.st[k] = clamp(S.st[k] + z.fx[k], 0, 999);
    var b = bloodOf(S.blood);
    for (var k2 in b.fx) S.st[k2] = clamp(S.st[k2] + b.fx[k2], 0, 999);
    for (var k3 in og.fx) S.st[k3] = clamp(S.st[k3] + og.fx[k3], 0, 999);
    var lg = legacyInfo();
    var legacyApplied = null;
    if (lg && !opts.noLegacy) {
      S.gold += lg.gold;
      ['hp', 'str', 'int', 'grace', 'charm', 'moral', 'faith', 'art', 'sense'].forEach(function (k4) {
        S.st[k4] = clamp(Number(S.st[k4] || 0) + lg.stat, 0, 999);
      });
      S.legacy = { n: lg.n, best: lg.best, gold: lg.gold, stat: lg.stat, title: lg.title, relic: lg.relic, relicName: lg.relicName };
      /* 여왕의 유품 — 특별 장신구 지급(자동 착용) · 내 방 · 상점 장신구에서 확인 */
      grantQueenRelic();
      /* 선배의 추억 — 지난 회차의 기념품과 한 줄 기억 */
      S.keepsake = { title: QUEEN_RELIC_NM, id: lg.relic, n: lg.n, best: lg.best, family: lg.title };
      legacyApplied = lg;
      try {
        if (window.RG_ALBUM && RG_ALBUM.add) {
          var enL = isEnLang();
          RG_ALBUM.add('👑', enL ? 'Royal Legacy Bonus · 2nd Run' : '2회차 왕실 계승 특전 · ' + lg.title,
            enL ? 'The ' + lg.n + ' ending(s) of your past run carry into this life. Legacy funds +' + fmt(lg.gold) + ' G and the Queen\'s Keepsake 「Starry Diadem」 await in the drawer. Best rank ' + lg.best + '.'
                : '지난 회차 ' + lg.n + '종의 결말이 이번 삶에 이어졌다. 계승 자금 +' + fmt(lg.gold) + 'G, 여왕의 유품 「별빛의 계관」이 서랍 속에 놓여 있다. 최고 등급 ' + lg.best + '.');
        }
      } catch (e) {}
    }
    try { if (!legacyInfo()) S.onboard = 1; } catch (eOnb) {}
    save();
    $('introLayer').hidden = true;
    if ($('titleLayer')) $('titleLayer').hidden = true;
    openingBg(false);
    $('endingLayer').hidden = true;
    renderAll();
    playBgm();
    /* 초반 훅: 직접 걷는 1분 오프닝이 열리면 인사말·튜토리얼은 오프닝이 끝난 뒤로 미룬다 */
    var ehOpening = false;
    try { ehOpening = !!(window.EARLY && EARLY.onNewGame && EARLY.onNewGame()); } catch (ehErr) { ehOpening = false; }
    if (!ehOpening) {
      /* 2026-12-16 — 긴 5장 팝업 튜토리얼은 띄우지 않는다.
         대신 스케줄 버튼에 1줄 스포트라이트 팁을 띄운다(applyOnboardMenus).
         튜토리얼은 설정의 「튜토리얼 다시 보기」에서 언제든 볼 수 있다. */
      settings.tutorialSeen = true;
      store.set(K_SET, settings);
      after(450, function () {
        say(S.name + waGwa(S.name) + ' 함께 사는 아홉 해가 시작됩니다. 스케줄에서 이번 달 세 칸을 짜 주세요.');
      });
    }
    funBootstrap(true);
    after(700, function () { voice('greet'); });
    tone(523, 0.14, 'sine', 0.05);
    after(140, function () { tone(784, 0.22, 'sine', 0.045); });
    /* 2회차 왕실 계승 특전 — 10세 입주 직후 축하 안내 카드 + 토스트 */
    if (legacyApplied) after(520, function () { legacyWelcomeQueue(legacyApplied); });
  }


  /* ---------------- 초반 단순화 (2026-12-16) ----------------
     처음 시작한 유저는 1~2개월차에 핵심 메뉴만 보고, 3개월차부터 전부 열린다.
     긴 5장 팝업 튜토리얼 대신, 필요한 순간에 1줄 팁만 띄운다.
     기존 세이브·2회차(S.onboard 없음)는 처음부터 전부 열린다. */
  var lastOnbStage = 0;
  var spotT = 0;

  function onboardStage() {
    if (!S || S.ended || !S.onboard) return 9;
    var m = (S.age - 10) * 12 + S.month;
    if (m <= 1) return 1;
    if (m === 2) return 2;
    return 9;
  }
  function spotHide() {
    if (spotT) { clearTimeout(spotT); spotT = 0; }
    var el = $('spotTip');
    if (el && el.parentNode) el.parentNode.removeChild(el);
    var on = document.querySelectorAll('.cmd.spot');
    for (var i = 0; i < on.length; i++) on[i].classList.remove('spot');
  }
  function spotPlace(tip, target) {
    if (!tip || !target) return;
    var r = target.getBoundingClientRect();
    if (r.width < 4) { spotHide(); return; }
    var tw = Math.min(300, Math.max(150, window.innerWidth - 26));
    tip.style.width = tw + 'px';
    var left = Math.round(r.left + r.width / 2 - tw / 2);
    left = Math.max(10, Math.min(left, window.innerWidth - tw - 10));
    var th = tip.getBoundingClientRect().height || 40;
    var top = Math.round(r.top - th - 12);
    if (top < 64) top = Math.round(r.bottom + 12);
    tip.style.left = left + 'px';
    tip.style.top = top + 'px';
  }
  function spotShow(target, text, ms, done) {
    spotHide();
    if (!target || !target.getBoundingClientRect) return false;
    if (sheetBusy()) return false;
    var r0 = target.getBoundingClientRect();
    if (r0.width < 4 || r0.height < 4) return false;
    var tip = document.createElement('div');
    tip.id = 'spotTip';
    tip.className = 'spot-tip';
    tip.innerHTML = '<span>' + esc(text) + '</span>';
    document.body.appendChild(tip);
    target.classList.add('spot');
    spotPlace(tip, target);
    after(30, function () {
      if (!tip.parentNode) return;
      spotPlace(tip, target);
      tip.classList.add('on');
    });
    target.addEventListener('click', function () { spotHide(); }, false);
    spotT = setTimeout(spotHide, ms || 9000);
    /* 2.5초 넘게 화면에 남았을 때만 '본 것'으로 친다 (시트가 덮으면 다시 띄운다) */
    after(2500, function () {
      if (!tip.parentNode) return;
      if (done) { try { done(); } catch (eS) {} }
    });
    return true;
  }
  /* 팁은 시트·연출이 닫힌 뒤에만 띄운다 (갈림길 카드 위로 겹치지 않게) */
  var spotPending = null, spotTries = 0;
  function sheetBusy() {
    if ($('sheetWrap') && !$('sheetWrap').hidden) return true;
    try { if (window.EARLY && EARLY.opening && EARLY.opening()) return true; } catch (eOp) {}
    try { return !!(busyLayer && busyLayer()); } catch (eB) { return false; }
  }
  function spotQueue(sel, text, ms, done) {
    /* 2026-12-16 (사용자 지시) — 하단 버튼 위에 뜨던 1줄 스포트라이트 팁도 띄우지 않는다.
       팁 말풍선이 상태창의 피로도 숫자와 아래 화면을 가렸다. 같은 안내는
       시작 직후 대사창("…스케줄에서 이번 달 세 칸을 짜 주세요")과
       설정 → 게임 안내 / 튜토리얼 다시 보기에 그대로 남아 있다. */
    return;
  }
  function spotTry() {
    if (!spotPending) return;
    if (sheetBusy()) { if (spotTries++ < 40) after(520, spotTry); return; }
    var el = document.querySelector(spotPending.sel);
    if (!el || el.offsetParent === null) { if (spotTries++ < 20) after(600, spotTry); return; }
    var p = spotPending;
    if (!spotShow(el, p.text, p.ms, p.done)) { if (spotTries++ < 40) after(600, spotTry); return; }
    spotPending = null;
  }
  function applyOnboardMenus() {
    var root = document.documentElement;
    var st = onboardStage();
    if (st >= 9) {
      if (S && S.onboard) S.onboard = 0;
      root.removeAttribute('data-onb');
      root.removeAttribute('data-onb-hosp');
      lastOnbStage = 9;
      return;
    }
    root.setAttribute('data-onb', String(st));
    var needHosp = !!(S && (S.ill > 0 || (S.st && S.st.stress >= 70)));
    if (needHosp) root.setAttribute('data-onb-hosp', '1');
    else root.removeAttribute('data-onb-hosp');
    if (st === 1 && !settings.spotSchedule) {
      spotQueue('#cmdbar [data-cmd="schedule"]', '이번 달 세 칸은 여기 스케줄에서 짜요', 9000, function () {
        settings.spotSchedule = true;
        try { store.set(K_SET, settings); } catch (e1) {}
      });
    }
    if (lastOnbStage && lastOnbStage < st && st === 2) {
      spotQueue('#cmdbar [data-cmd="out"]', '마을이 열렸어요 · 외출·요리는 여기서', 9000, null);
    }
    lastOnbStage = st;
  }

  /* ---- 오프닝 표지 / 이야기 만들기 (같은 배경이 이어진다) ---- */
  function savedGame() {
    var s = migrate(store.get(K_SAVE, null));
    return (s && s.name) ? s : null;
  }

  function openingBg(on) {
    var bg = $('openingBg');
    if (!bg) return;
    bg.hidden = !on;
  }

  function showTitle() {
    var saved = savedGame();
    S = saved || S;
    if ($('titleLayer')) $('titleLayer').hidden = false;
    if ($('introLayer')) $('introLayer').hidden = true;
    if ($('endingLayer')) $('endingLayer').hidden = true;
    if ($('sheetWrap')) $('sheetWrap').hidden = true;
    openingBg(true);
    var rb = $('btnTitleResume');
    if (rb) {
      var can = !!(saved && !saved.ended);
      rb.hidden = !can;
      rb.textContent = can
        ? '이어하기 · ' + saved.name + ' ' + saved.age + '세 ' + saved.month + '월 ' + SLOTS[saved.slot || 0] + ' · ' + fmt(saved.gold) + 'G · ' + saveTimeText(saved.savedAt)
        : '이어하기';
    }
    paintLegacy();
    paintDexBtn();
  }

  function showSetup() {
    if ($('titleLayer')) $('titleLayer').hidden = true;
    if ($('introLayer')) $('introLayer').hidden = false;
    openingBg(true);
    fillBirthdayInputs();
    syncSign();
    syncBlood();
    syncDiff();
    var saved = savedGame();
    var lede = $('introLede');
    if (lede && saved && saved.ended) {
      lede.textContent = saved.name + '의 이야기는 끝났습니다. 새 이야기를 시작해 보세요.';
    }
    syncOrigin();
    paintLegacy();
    paintDexBtn();
    if ($('nameInput')) $('nameInput').value = '세라';
    var box = $('introBtns');
    if (box) {
      box.hidden = false;
      box.innerHTML = '<button class="btn btn-main" id="btnStart">육성 시작</button>';
      var bs = $('btnStart');
      if (bs) bs.addEventListener('click', function () { sfx.ok(); startGame($('nameInput').value); });
    }
  }

  /* 다른 곳에서 부르는 옛 이름 — 이제 표지로 돌아간다 */
  function showIntro() { showTitle(); }

  /* ---------------- events ---------------- */
  function onSheetClick(e) {
    var el = closestData(e.target, 'act');
    if (!el) return;
    var act = el.dataset.act, id = el.dataset.id;
    sfx.click();
    if (act === 'tab') { currentTab = id; sheetSchedule(); return; }
    if (act === 'act') { var p = id.split(':'); doActivity(p[0], p[1]); return; }
    if (act === 'planPick') { planEditSlot = +id; sheetSchedule(); return; }
    if (act === 'planBack') { planEditSlot = null; sheetSchedule(); return; }
    if (act === 'planHelp') {
      var ph = $('planHelp');
      if (ph) { ph.classList.toggle('on'); el.classList.toggle('on'); }
      return;
    }
    if (act === 'planSet' || act === 'planAll') {
      var pp = id.split(':');
      var targets = (act === 'planAll') ? planRemain() : (planEditSlot === null ? [] : [planEditSlot]);
      if (targets.length) {
        targets.forEach(function (i) { planSet(i, pp[0], pp[1]); });
        toast(act === 'planAll' ? '남은 칸을 ' + (planItem(specOf(pp[0], pp[1])) || {}).n + '으로 채웠습니다' : '배정했습니다');
      }
      planEditSlot = null; sheetSchedule(); return;
    }
    if (act === 'planFillFirst') {
      var rem = planRemain(), first = planGet(0);
      for (var i0 = 0; i0 < rem.length && !first; i0++) first = planGet(rem[i0]);
      if (!first) { toast('먼저 한 칸에 활동을 배정해 주세요'); return; }
      for (var i1 = 0; i1 < rem.length; i1++) planSet(rem[i1], first.k, first.id);
      sheetSchedule(); return;
    }
    if (act === 'planLast') {
      if (!Array.isArray(S.lastPlan)) { toast('지난달 편성이 없습니다'); return; }
      var ok = 0;
      planRemain().forEach(function (i2) {
        var e = S.lastPlan[i2];
        if (!e || !e.k || e.k === 'other') return;
        var it = actDef(e.k, e.id);
        if (!it) return;
        if (e.k !== 'rest' && reqProblem(e.k, it)) return;
        planSet(i2, e.k, e.id); ok++;
      });
      toast(ok ? '지난달 편성을 불러왔습니다' : '불러올 편성이 없습니다');
      sheetSchedule(); return;
    }
    if (act === 'planClear') { S.plan = {}; try { save(); } catch (ePC) {} toast('편성을 비웠습니다'); sheetSchedule(); return; }
    if (act === 'fun') { onFunAct(id); return; }
    if (act === 'planRun') { runMonth(); return; }
    if (act === 'planOpen') { planEditSlot = null; sheetSchedule(); return; }
    if (act === 'sumClose') { closeSheet(); return; }
    if (act === 'talk') { doTalk(id); return; }
    if (act === 'rival') { doRival(id); return; }
    if (act === 'drama') { doDrama(id); return; }
    if (act === 'locked') {
      var lk = el.dataset.lock || '아직 조건을 갖추지 못했습니다';
      if (demoOn() && !/Full Version/.test(lk) && /(\d+\s*세|age\s*\d+|\d+\s*yrs)/i.test(lk)) lk += ' · 🔒 Full Version';
      toast(lk); return;
    }
    if (act === 'dexview') { sheetDexView(id); return; }
    if (act === 'dexhint') {
      settings.dexHints[id] = Math.min(3, Math.max(1, dexHintLevel(id)) + 1);
      store.set(K_SET, settings);
      sheetDexView(id);
      return;
    }
    if (act === 'dexback') { sheetDex(); return; }
    if (act === 'diet') { setDiet(id); return; }
    if (act === 'trip') { startTrip(id); return; }
    if (act === 'chapterNext') {
      closeSheet();
      after(220, function () {
        var na = areaById(id);
        if (!na) return;
        if (S.age < na.minAge) { toast(na.minAge + '세부터 입장할 수 있습니다'); return; }
        startTrip(id);
      });
      return;
    }
    if (act === 'chapterClose') { closeSheet(); return; }
    if (act === 'bday') { doBirthdayGift(id); return; }
    if (act === 'bdayClose') { closeSheet(); return; }
    if (act === 'career') { doCareerReply(id); return; }
    if (act === 'careerClose') { closeSheet(); renderAll(); return; }
    if (act === 'fest') { doFestival(id); return; }
    if (act === 'heal') { sheetHealConfirm(id); return; }
    if (act === 'illHeal') { closeSheet(); sheetHospital(); return; }
    if (act === 'healNow') { doHeal(id); return; }
    if (act === 'healCancel') { sheetHospital(); return; }
    if (act === 'audience') { doAudience(id); return; }
    if (act === 'lv') {
      if (id === 'diary') { if (window.LIVING) LIVING.openDiary(); return; }
      if (id === 'rumor') { if (window.LIVING) LIVING.openRumor(); return; }
      if (id === 'rest') { RG_ACTS.lvRest && RG_ACTS.lvRest(''); return; }
      return;
    }
    if (RG_ACTS[act]) { RG_ACTS[act](id); return; }
    if (act === 'menu') {
      if (id.indexOf('tab:') === 0) { sheetMenu(id.slice(4)); return; }
      if (id.indexOf('pace:') === 0) {
        settings.sceneMode = id.slice(5);
        store.set(K_SET, settings);
        toast('장면 진행을 ' + paceLabel() + '(으)로 바꿨습니다');
        if (!$('sheetWrap').hidden && $('sheetTitle').textContent === '스케줄') sheetSchedule();
        else if (menuTab === 'settings') sheetSettings();
        else if (batch === null && $('sheetTitle').textContent.indexOf('결과 요약') >= 0) { /* 요약은 그대로 두고 토스트만 */ }
        return;
      }
      if (id === 'tutorial') { sheetTutorial(0); return; }
      if (id.indexOf('tut:') === 0) { sheetTutorial(+id.slice(4)); return; }
      if (id === 'tutDone') {
        settings.tutorialSeen = true; store.set(K_SET, settings);
        closeSheet();
        if (S && !S.ended) { say(S.name + waGwa(S.name) + ' 함께 사는 아홉 해가 시작됩니다. 스케줄에서 이번 달 세 칸을 짜 주세요.'); pumpFunSoon(); }
        return;
      }
      if (id === 'gallery') { sheetGallery(); return; }
      if (id.indexOf('gal:') === 0) { var gp = id.split(':'); sheetGalleryView(+gp[1], +gp[2]); return; }
      if (id.indexOf('title:') === 0) {
        S.titleId = id.slice(6); save();
        toast('칭호를 「' + titleState().current.n + '」(으)로 바꿨습니다');
        sheetAchv(); return;
      }
      if (id === 'save') { hardSave(); sheetSaves(); return; }
      if (id === 'bkCopy') { bkCodeMake(); return; }
      if (id === 'bkFileSave') { bkFileSave(); return; }
      if (id === 'bkLoad') {
        var bpTa = $('bkPaste');
        var bpVal = bpTa ? bpTa.value : (bkState.paste || '');
        bkState.paste = bpVal;
        bkState.err = '';
        bkImportText(bpVal);
        return;
      }
      if (id === 'bkDo') { var bpk = bkPending; bkPending = null; if (bpk) bkApply(bpk); return; }
      if (id === 'loadAuto') { loadFromState(savedGame(), '자동 저장'); return; }
      if (id.indexOf('saveSlotNow:') === 0) { if (saveToSlot(+id.slice(12))) sheetSaves(); return; }
      if (id.indexOf('saveSlot:') === 0) {
        var si2 = +id.slice(9);
        if (manualSlots()[si2]) sheetSaveConfirm('save', si2);
        else if (saveToSlot(si2)) sheetSaves();
        return;
      }
      if (id.indexOf('loadSlotNow:') === 0) { loadFromState(manualSlots()[+id.slice(12)], '슬롯 ' + (+id.slice(12) + 1)); return; }
      if (id.indexOf('loadSlot:') === 0) { sheetSaveConfirm('load', +id.slice(9)); return; }
      if (id.indexOf('delSlotNow:') === 0) {
        var di = +id.slice(11), arr2 = manualSlots(); arr2[di] = null; writeManualSlots(arr2);
        toast('슬롯 ' + (di + 1) + '을 삭제했습니다'); sheetSaves(); return;
      }
      if (id.indexOf('delSlot:') === 0) { sheetSaveConfirm('del', +id.slice(8)); return; }
      if (id === 'diary') { sheetDiary(); return; }
      if (id === 'guide') { sheetGuide(); return; }
      if (id === 'butler') { sheetButler(); return; }
      if (id === 'difficulty') { sheetDiff(); return; }
      if (id.indexOf('diff:') === 0) { setDiff(id.slice(5)); return; }
      if (id === 'dex') { sheetDex(); return; }
      if (id === 'achv') { sheetAchv(); return; }
      if (id === 'career') { openCareer(); return; }
      if (id.indexOf('voicePrev:') === 0) { voicePreview(id.slice(10)); return; }
      if (id === 'voice') {
        settings.voice = settings.voice === false;
        store.set(K_SET, settings);
        if (!settings.voice) stopVoice();
        toast(settings.voice ? '딸의 목소리를 켰습니다' : '딸의 목소리를 껐습니다');
        sheetSettings();
        if (settings.voice) voicePreview(voiceBandOf());
        return;
      }
      if (id === 'bonds') { sheetBonds(); return; }
      if (id === 'gear') { closeSheet(); if (RG_SHOP) { RG_SHOP.tab('adventure'); RG.cmds.shop(); } return; }
      if (id === 'mute') {
        settings.muted = !settings.muted;
        if (settings.muted) stopVoice();
        store.set(K_SET, settings);
        syncBgm();
        toast(settings.muted ? '소리를 껐습니다' : '소리를 켰습니다');
        sheetSettings();
        return;
      }
      if (id === 'restart') {
        var h = '<p class="sheet-note">정말 새로 시작할까요? 자동 저장의 ' + esc(S.name) + ' 기록은 사라집니다. (엔딩 도감과 수동 슬롯은 남습니다)</p>' +
          '<div class="row"><div class="ico">🕯️</div><div class="txt"><div class="nm">새 이야기</div>' +
          '<div class="sub">이름과 생일을 새로 정하고 10세 1월부터 시작합니다.</div></div>' +
          '<button class="go" data-act="menu" data-id="restartNow">시작</button></div>' +
          '<div class="row"><div class="ico">↩️</div><div class="txt"><div class="nm">그만두기</div>' +
          '<div class="sub">지금 기록을 그대로 둡니다.</div></div>' +
          '<button class="go" data-act="menu" data-id="close">닫기</button></div>';
        openSheet('새로 시작', h);
        return;
      }
      if (id === 'restartNow') {
        store.set(K_SAVE, null);
        closeSheet();
        S = null;
        shownStage = null; shownOutfit = null;
        $('stats').innerHTML = '';
        showIntro();
        return;
      }
      if (id === 'close') { closeSheet(); return; }
    }
  }

  function doHeal(kind) {
    if (!healNeeded(kind)) { toast(isEnLang() ? 'Treatment is not needed right now' : '지금은 치료가 필요하지 않습니다 · 건강하고 피로도 낮은 상태입니다'); closeSheet(); return; }
    if (kind === 'cure') {
      if (S.gold < 200) { toast('돈이 부족합니다'); return; }
      S.gold -= 200;
      S.ill = 0;
      S.st.stress = clamp(S.st.stress - 40, 0, 100);
      say('의사가 맥을 짚고 고개를 끄덕였다. "이제 괜찮아요. 다만 무리하지 마세요."');
      sfx.ok();
      closeSheet(); advance(); renderAll(); return;
    }
    if (kind === 'spa') {
      if (S.gold < 450) { toast('돈이 부족합니다'); return; }
      S.gold -= 450;
      S.ill = 0;
      S.st.stress = clamp(S.st.stress - 70, 0, 100);
      S.st.hp = clamp(S.st.hp + 6, 0, 999);
      say('따뜻한 물에 오래 몸을 담갔다. 손끝까지 힘이 돌아왔다.');
      sfx.ok();
      closeSheet();
      advance(); advance();
      renderAll();
    }
  }

  function onCmdClick(e) {
    var el = closestData(e.target, 'cmd');
    if (!el && e.target.parentNode) el = closestData(e.target.parentNode, 'cmd');
    if (!el) return;
    if (S && S.ended) return;
    var c = el.dataset.cmd;
    hideDialog();
    sfx.click();
    if (RG_CMDS[c]) { RG_CMDS[c](); return; }
    if (c === 'talk') { if (window.RG_CHAT) RG_CHAT.open(); else sheetTalk(); }
    else if (c === 'diet') sheetDiet();
    else if (c === 'schedule') sheetSchedule();
    else if (c === 'adventure') sheetAdventure();
    else if (c === 'court') sheetCourt();
    else if (c === 'hospital') sheetHospital();
    else if (c === 'menu') sheetMenu('record');
  }

  /* ================= 집사 알프레드 ================= */
  var BUTLER = { n: '알프레드', title: '집사' };

  function careerLine() {
    var v = statView();
    var routes = [
      { s: (v.grace || 0) * 1.15 + (v.charm || 0) * 0.9, n: '왕실 루트', t: '기품과 매력이 높으니 왕실 루트가 유망합니다. 예법과 알현에 마지막 순을 쓰시지요.' },
      { s: (v.int || 0) * 1.15 + (v.faith || 0) * 0.7, n: '학자·성직 루트', t: '지력과 신앙이 높으니 학자·성직 루트가 유망합니다. 학문과 신학을 이어 가시지요.' },
      { s: (v.art || 0) * 1.15 + (v.sense || 0) * 0.9, n: '예술 루트', t: '예술성과 감수성이 높으니 예술 루트가 유망합니다. 미술·음악과 시를 권합니다.' },
      { s: (v.str || 0) * 1.1 + (v.hp || 0) * 0.8, n: '기사 루트', t: '근력과 체력이 높으니 기사 루트가 유망합니다. 검술과 격투술을 더 밀어 보십시오.' }
    ];
    routes.sort(function (a, b) { return b.s - a.s; });
    return routes[0].t;
  }

  function butlerAlert() {
    if (!S) return false;
    if (S.ill > 0) return true;
    if (S.st.stress >= 70) return true;
    if (S.month === 3 || S.month === 9) return true;
    if (S.bday && ((S.month % 12) + 1 === S.bday.m)) return true;
    return false;
  }

  function butlerAdvice() {
    var out = [];
    var v = statView();
    var d = diffDef();
    if (S.onboard) {
      var obs = onboardStage();
      if (obs === 1) out.push({ ico: '🏛️', k: '첫 달', t: '이번 달은 스케줄에서 세 칸을 짜고, 남는 순은 휴식과 대화로 채우시면 됩니다. 마을·상점·무사수행은 달이 지나며 하나씩 열립니다.' });
      else if (obs === 2) out.push({ ico: '🚪', k: '마을 개방', t: '이번 달부터 마을로 나가실 수 있습니다. 외출과 요리는 마을 화면에서 하십니다. 상점과 무사수행은 다음 달에 열립니다.' });
    }
    if (S.ill > 0) out.push({ ico: '🩺', warn: true, k: '건강', t: '아가씨가 앓아누우셨습니다. 오늘은 편성을 비우시고 병원에 모셔 가십시오. 무리하시면 한 달을 잃으십니다.' });
    if (S.st.stress >= 70) out.push({ ico: '🌙', warn: true, k: '피로', t: '피로가 ' + Math.round(S.st.stress) + '입니다. 이대로 몰아붙이면 다음 순에 앓아누우실 수 있습니다. 하순 한 칸은 휴식이나 여행으로 비워 두시지요.' });
    else if (S.st.stress >= 55) out.push({ ico: '🍵', k: '피로', t: '피로가 ' + Math.round(S.st.stress) + '까지 올랐습니다. 저녁 대화나 가벼운 휴식으로 조금 덜어 두시면 다음 달이 편합니다.' });
    if (S.month === 3 || S.month === 9) out.push({ ico: '🎪', k: '축제', t: (S.month === 3 ? '4월 봄 왕국 축전' : '10월 왕국 수확제') + '이 다음 달입니다. 출전하실 종목을 정하고, 그 능력치에 이번 달 마지막 순을 쓰시면 좋겠습니다.' });
    if (S.bday && ((S.month % 12) + 1 === S.bday.m)) out.push({ ico: '🎂', k: '생일', t: '다음 달은 아가씨의 생일입니다. 작은 선물 한 가지와 따뜻한 한 마디면 마음이 크게 움직입니다.' });
    if (S.talkSlot === 0) out.push({ ico: '💬', k: '대화', t: '이번 달 아직 대화를 나누지 않으셨습니다. 대화 세 번은 어떤 수업보다 값집니다.' });
    if (S.gold < 60 && S.month > 1) out.push({ ico: '🪙', warn: true, k: '살림', t: '금고가 ' + fmt(S.gold) + 'G입니다. 다음 달 수강료를 감당하시려면 이번 순은 알바로 채우시는 편이 안전합니다.' });
    if (S.age <= 12 || S.gold < 280) {
      var bestJob = null;
      JOBS.forEach(function (j) {
        if (j.night || reqProblem('job', j)) return;
        if (!bestJob || j.pay[1] > bestJob.pay[1]) bestJob = j;
      });
      var jobTxt = bestJob ? ('지금 할 수 있는 일 중에서는 「' + bestJob.n + '」이 한 순에 ' + fmt(bestJob.pay[0]) + '~' + fmt(bestJob.pay[1]) + 'G로 가장 좋습니다. ') : '';
      out.push({ ico: '🪙', k: '초반 수입', t: jobTxt + '초반에는 수업-아르바이트-휴식의 세 칸 리듬을 권합니다. 한 달에 알바 한 칸만 넣어도 수강료와 식비를 감당하기 쉬워지고, 병원 치료 200G·온천 요양 450G가 부담될 때는 휴식과 대화로 피로를 먼저 낮추십시오. 무사수행 전에는 상점 > 모험에서 회복 물약을 수량만큼 한 번에 사 두시면 좋습니다.' });
    }
    if (S.gold < 450 && S.st.stress >= 55 && !S.ill) {
      out.push({ ico: '🌿', k: '요양비', t: '온천 요양은 450G·2순이라 지금 소지금 ' + fmt(S.gold) + 'G로는 ' + fmt(450 - S.gold) + 'G가 모자랍니다. 먼저 휴식 한 칸과 대화로 피로를 낮추고, 알바로 요양비를 모으신 뒤 병원에 가시는 편이 안전합니다.' });
    }
    var gp = goalProgress();
    if (gp && !gp.g.done) {
      out.push({ ico: '🎯', k: '중반 목표', t: gp.t.n + ' 목표까지 ' + LABEL[gp.t.stat] + ' +' + Math.max(0, (gp.next || 0) - gp.gained) +
        '가 남았습니다 (남은 기간 약 ' + gp.monthsLeft + '개월). ' + gp.t.classes.map(function (id) { return (actDef('class', id) || {}).n; }).join('·') +
        ' 수업과 ' + MINI_DEFS[gp.t.mini].n + ' 연습이 도움이 됩니다.' });
    } else if (!gp) {
      out.push({ ico: '🎯', k: '중반 목표', t: '아직 이 나이대의 목표를 정하지 않으셨습니다. 스케줄에서 무술 대회·왕궁 무도회·마법 시험 중 하나를 골라 보십시오. 목표가 있으면 다음 달이 기다려집니다.' });
    }
    if (fun().pending.length) {
      out.push({ ico: '✉️', k: '기다리는 일', t: JW(funPendingNote(), '이') + ' 기다리고 있습니다. 편성 전에 먼저 확인하시지요.' });
    }
    out.push({ ico: '🧭', k: '진로', t: careerLine() });
    if (S.audienceLv < 3 && (v.grace || 0) >= (AUDIENCE[S.audienceLv] ? AUDIENCE[S.audienceLv].req.grace : 999)) {
      out.push({ ico: '👑', k: '알현', t: '기품이 ' + Math.round(v.grace) + '에 이르렀습니다. 다음 단계 알현을 올리실 수 있습니다. 궁정의 문이 하나 열립니다.' });
    }
    if (originDef().royal && S.fame < 3) {
      out.push({ ico: '⚜️', k: '가문', t: '옛 가문의 이름은 아직 궁정에 남아 있습니다. 알현과 축전으로 이름을 다시 새기면, 잊힌 가문이 아니라 되찾은 가문이 됩니다.' });
    }
    if (d.id !== 'easy' && S.st.stress >= 60 && !S.ill) {
      out.push({ ico: '📜', k: '편성', t: '난이도 ' + d.n + '에서는 사흘 연속 수업·알바를 몰아넣으면 실패가 늘고 병이 들기 쉽습니다. 수업-알바-휴식의 세 칸 리듬을 권합니다.' });
    }
    return out;
  }

  function sheetButler() {
    var list = butlerAdvice();
    var h = '<div class="butler-card"><img src="' + A('butler.webp') + '" alt="집사 알프레드">' +
      '<div><b>집사 · ' + BUTLER.n + '</b><span>' + esc(S.name) + ' 아가씨 ' + S.age + '세 · ' + S.month + '월 ' +
      RG.SLOTS[S.slot] + ' · 난이도 ' + diffDef().n + ' · ' + esc(originDef().short) + '</span></div></div>';
    list.forEach(function (a) {
      h += '<div class="but-adv' + (a.warn ? ' warn' : '') + '"><span class="bi">' + a.ico + '</span>' +
        '<span class="bt"><b>' + a.k + '</b>' + a.t + '</span></div>';
    });
    h += '<p class="sheet-note">필요하실 때 언제든 부르십시오. 저는 이 저택에서 가장 오래된 사람입니다.</p>';
    openSheet('집사 조언', h);
  }

  function sheetDiff() {
    var h = '<p class="sheet-note">난이도는 언제든 바꾸실 수 있습니다. 이미 지난 달의 결과는 그대로 남습니다.</p>';
    DIFF_ORDER.forEach(function (k) {
      var d = DIFFS[k];
      h += '<div class="row"><div class="ico">' + (k === 'easy' ? '🌿' : k === 'hard' ? '🔥' : '⚖️') + '</div>' +
        '<div class="txt"><div class="nm">' + d.n + ' · ' + d.tag + (S.diff === k ? ' <span style="color:#c9a253">(지금)</span>' : '') + '</div>' +
        '<div class="sub">' + esc(d.desc) + '</div></div>' +
        '<button class="go" data-act="menu" data-id="diff:' + k + '">' + (S.diff === k ? '유지' : '변경') + '</button></div>';
    });
    openSheet('난이도', h);
  }

  function setDiff(id) {
    if (!DIFFS[id]) return;
    S.diff = id; save();
    toast('난이도를 ' + DIFFS[id].n + '(' + DIFFS[id].tag + ')로 바꿨습니다');
    sheetSettings();
  }

  function refreshButlerDot() {
    var dot = $('tbButlerDot');
    if (!dot) return;
    dot.hidden = !butlerAlert();
  }

  /* ================= 재미 확장: 월간 사건 · 중반 목표 · 라이벌 장면 · 미니게임 =================
     108개월이 반복으로 느껴지지 않도록, 계절마다 선택 사건이 하나씩 오고,
     나이대마다 목표를 골라 쫓고, 축제·시장·훈련장에서 실제로 손으로 하는
     미니게임 다섯 종을 즐길 수 있다. 보상은 한 달에 게임마다 한 번만
     받을 수 있어 연습은 마음껏, 농사는 못 하게 막았다. */
  function defaultFun() {
    return {
      v: 1, pending: [], seen: {}, log: [], lastEventKey: '', eventCount: 0,
      goal: null, goalHistory: [], goalPickChapter: -1,
      mini: { best: {}, plays: {}, rewardMonth: {}, lastGrade: {} },
      haggleRate: 0, haggleMonth: '', rivalLast: -99, rivalChatSeen: {}
    };
  }
  function normalizeFun(f) {
    var d = defaultFun();
    if (!f || typeof f !== 'object' || Array.isArray(f)) return d;
    for (var k in d) if (f[k] === undefined) f[k] = d[k];
    if (!Array.isArray(f.pending)) f.pending = [];
    if (!Array.isArray(f.log)) f.log = [];
    if (!Array.isArray(f.goalHistory)) f.goalHistory = [];
    if (!f.seen || typeof f.seen !== 'object') f.seen = {};
    if (!f.rivalChatSeen || typeof f.rivalChatSeen !== 'object') f.rivalChatSeen = {};
    if (!f.mini || typeof f.mini !== 'object') f.mini = d.mini;
    ['best', 'plays', 'rewardMonth', 'lastGrade'].forEach(function (k) {
      if (!f.mini[k] || typeof f.mini[k] !== 'object') f.mini[k] = {};
    });
    return f;
  }
  function fun() {
    if (!S.fun) S.fun = defaultFun();
    return normalizeFun(S.fun);
  }
  function monthKeyOf(age, month) { return age * 12 + month; }
  function curMonthKey() { return monthKeyOf(S.age, S.month); }
  function chapterOf(age) { return age <= 12 ? 0 : (age <= 15 ? 1 : 2); }
  var CHAPTERS = [
    { n: '첫 무대', ages: '10~12세', desc: '아직은 작지만, 처음 이름을 알리는 시기' },
    { n: '이름을 알리는 해', ages: '13~15세', desc: '왕국이 그녀를 알아보기 시작하는 시기' },
    { n: '왕관에 닿는 길', ages: '16~18세', desc: '결말이 가까워지는 마지막 시기' }
  ];
  function funLog(title, text) {
    var f = fun();
    f.log.unshift({ age: S.age, month: S.month, title: title, text: text });
    f.log = f.log.slice(0, 40);
  }
  function queueFun(item) {
    var f = fun();
    for (var i = 0; i < f.pending.length; i++) {
      if (f.pending[i].type === item.type && f.pending[i].key === item.key) return;
    }
    f.pending.push(item);
  }

  /* ---------------- 중반 목표 ---------------- */
  var GOAL_TRACKS = {
    martial: { id: 'martial', n: '무술 대회', ico: '⚔️', stat: 'str', sub: 'hp', mini: 'sword',
      rival: 'kailyn', classes: ['sword', 'martial'],
      desc: '검과 몸을 단련해 대회 무대에서 카일린과 어깨를 나란히 한다.',
      final: '대회 결승 무대에 서는 것' },
    ball: { id: 'ball', n: '왕궁 무도회', ico: '💃', stat: 'grace', sub: 'charm', mini: 'archery',
      rival: 'lea', classes: ['etiquette', 'dance'],
      desc: '예법과 매력을 갈고닦아 무도회의 중심에 서고, 레아를 넘어선다.',
      final: '무도회 첫 곡의 주인공이 되는 것' },
    magic: { id: 'magic', n: '마법 시험', ico: '🔮', stat: 'int', sub: 'sense', mini: 'rune',
      rival: 'luna', classes: ['magic', 'study'],
      desc: '주문과 학문을 파고들어 탑의 시험을 통과하고, 루나와 겨룬다.',
      final: '탑의 최종 시험에 합격하는 것' }
  };
  function goalTargets(chapter) {
    /* 나이대가 오를수록 요구 상승폭이 커진다 (수업 단계 상승과 맞춘 값) */
    return chapter === 0 ? [55, 120, 195] : (chapter === 1 ? [70, 150, 240] : [80, 170, 270]);
  }
  function pickGoal(trackId) {
    var t = GOAL_TRACKS[trackId];
    if (!t) return;
    var f = fun(), ch = chapterOf(S.age), v = statView();
    f.goal = {
      chapter: ch, track: trackId, startAge: S.age, startMonth: S.month,
      base: Math.round(v[t.stat] || 0), baseSub: Math.round(v[t.sub] || 0),
      targets: goalTargets(ch), claimed: [false, false, false], done: false,
      miniBestAtStart: (f.mini.best[t.mini] || 0)
    };
    f.goalPickChapter = ch;
    f.pending = f.pending.filter(function (x) { return x.type !== 'goalPick'; });
    funLog('목표 선택', CHAPTERS[ch].n + ' · ' + JW(t.n, '을') + ' 목표로 정했다.');
    save();
  }
  function goalProgress() {
    var f = fun(), g = f.goal;
    if (!g) return null;
    var t = GOAL_TRACKS[g.track];
    var v = statView();
    var cur = Math.round(v[t.stat] || 0);
    var gained = cur - g.base;
    var stage = 0;
    while (stage < 3 && gained >= g.targets[stage]) stage++;
    var next = stage < 3 ? g.targets[stage] : null;
    var pct = next ? clamp(gained / next * 100, 0, 100) : 100;
    var monthsLeft = Math.max(0, (12 + chEndAge(g.chapter) * 12) - curMonthKey());
    return { g: g, t: t, cur: cur, gained: gained, stage: stage, next: next, pct: pct, monthsLeft: monthsLeft };
  }
  function chEndAge(ch) { return [12, 15, 18][ch]; }
  function goalReward(stage, chapter) {
    var mul = 1 + chapter * 0.7;
    if (stage === 0) return { gold: Math.round(150 * mul), stress: -6 };
    if (stage === 1) return { gold: Math.round(320 * mul), fame: 1, stress: -8 };
    return { gold: Math.round(650 * mul), fame: 2, stress: -10 };
  }
  function checkGoal() {
    if (!S || S.ended) return;
    var f = fun(), g = f.goal;
    if (!g || g.done) return;
    if (g.chapter !== chapterOf(S.age)) return;
    var p = goalProgress();
    for (var i = 0; i < 3; i++) {
      if (!g.claimed[i] && p.gained >= g.targets[i]) {
        g.claimed[i] = true;
        var rw = goalReward(i, g.chapter);
        rw[p.t.stat] = 3 + i * 2;
        applyFx(rw);
        S.aff = clamp(S.aff + 3 + i * 2, 0, 100);
        var label = ['첫 고비', '중간 고비', '최종 목표'][i];
        funLog('목표 달성', p.t.n + ' · ' + label + '를 넘었다. (' + LABEL[p.t.stat] + ' +' + p.gained + ')');
        toast('🎯 목표 달성 · ' + p.t.n + ' ' + label + ' · ' + fxSummary(rw));
        sfx.lvl();
        after(400, function () { voice('goal'); });
        if (i === 2) {
          g.done = true;
          f.goalHistory.push({ chapter: g.chapter, track: g.track, stage: 3, atAge: S.age });
          queueFun({ type: 'goalDone', key: 'g' + g.chapter + g.track });
        }
        save();
        try { renderStats(); } catch (eRS) {}
      }
    }
  }
  function finalizeGoal(oldChapter) {
    var f = fun(), g = f.goal;
    if (!g || g.chapter !== oldChapter) return;
    var p = goalProgress();
    var stage = g.claimed.filter(Boolean).length;
    if (!g.done) {
      f.goalHistory.push({ chapter: g.chapter, track: g.track, stage: stage, atAge: S.age });
      funLog('목표 마감', CHAPTERS[oldChapter].n + ' · ' + JW(p.t.n, '은') + ' ' + stage + '/3단계까지 닿았다.');
      if (stage >= 2) { applyFx({ gold: 200, fame: 1 }); toast('🎯 ' + p.t.n + ' 목표를 훌륭히 마쳤습니다 · +200G · 명성 +1'); }
      else if (stage === 1) { applyFx({ gold: 90 }); toast('🎯 ' + p.t.n + ' 목표의 첫 고비를 넘긴 채 마쳤습니다 · +90G'); }
      else toast('🎯 ' + p.t.n + ' 목표는 아쉽게 닿지 못했습니다. 다음 나이대에서 다시 도전하세요');
    }
    f.goal = null;
    save();
  }
  function goalCardHTML(compact) {
    var f = fun();
    var ch = chapterOf(S.age);
    var p = goalProgress();
    var h = '<div class="fun-card">';
    if (!p || p.g.chapter !== ch) {
      h += '<div class="fc-k">중반 목표 · ' + CHAPTERS[ch].ages + '</div>' +
        '<div class="fc-t">🎯 ' + CHAPTERS[ch].n + '의 목표를 정하세요</div>' +
        '<div class="fc-s">' + CHAPTERS[ch].desc + '. 무술 대회·왕궁 무도회·마법 시험 중 하나를 고르면, ' +
        '나이대가 끝날 때까지 세 고비를 쫓으며 보상과 라이벌 장면이 이어집니다.</div>' +
        '<div class="fun-btns"><button data-act="fun" data-id="goalPick">목표 고르기</button></div>';
    } else {
      var rival = rivalById(p.t.rival);
      h += '<div class="fc-k">중반 목표 · ' + CHAPTERS[ch].n + ' (' + CHAPTERS[ch].ages + ')</div>' +
        '<div class="fc-t">' + p.t.ico + ' ' + p.t.n + (p.g.done ? ' · 달성 완료 🏆' : '') + '</div>' +
        '<div class="fc-s">' + LABEL[p.t.stat] + ' <b>' + p.cur + '</b> (목표 시작 ' + p.g.base + ' · +' + Math.max(0, p.gained) + ')' +
        (p.next ? ' · 다음 고비까지 <b>+' + (p.next - p.gained) + '</b>' : ' · 세 고비를 모두 넘었습니다') +
        '<br>라이벌 ' + esc(rival.n) + ' · 사이 ' + bondLabel(bondOf(p.t.rival)) +
        (p.g.done ? '' : ' · 남은 기간 약 ' + p.monthsLeft + '개월') + '</div>' +
        '<div class="fun-bar"><b style="width:' + Math.round(p.pct) + '%"></b></div>' +
        '<div class="fun-miles">' + p.g.targets.map(function (tg, i) {
          return '<span class="' + (p.g.claimed[i] ? 'on' : '') + '">' + (p.g.claimed[i] ? '✔ ' : '') +
            ['첫 고비', '중간 고비', '최종 목표'][i] + ' +' + tg + '</span>';
        }).join('') + '</div>';
      if (!compact) {
        h += '<div class="fun-btns">' +
          '<button data-act="fun" data-id="mini:' + p.t.mini + '">' + MINI_DEFS[p.t.mini].ico + ' ' + MINI_DEFS[p.t.mini].n + ' 연습</button>' +
          '<button class="alt" data-act="fun" data-id="hub">미니게임 전체</button></div>';
      }
    }
    h += '</div>';
    return h;
  }
  function openGoalPick() {
    var ch = chapterOf(S.age), v = statView();
    var h = '<p class="sheet-note"><b>' + CHAPTERS[ch].n + '</b> (' + CHAPTERS[ch].ages + ') — ' + CHAPTERS[ch].desc + '.' +
      '<br>목표는 이 나이대가 끝날 때까지 이어지고, 고비를 넘을 때마다 골드·명성·친밀도가 옵니다. ' +
      '지금 가장 높은 쪽을 고르면 수월하고, 약한 쪽을 고르면 그만큼 크게 자랍니다.</p>';
    Object.keys(GOAL_TRACKS).forEach(function (id) {
      var t = GOAL_TRACKS[id], rival = rivalById(t.rival);
      var tg = goalTargets(ch);
      h += '<button class="ev-choice" data-act="fun" data-id="goalSet:' + id + '">' +
        '<span class="ec-ico">' + t.ico + '</span><span><b>' + t.n + ' · ' + LABEL[t.stat] + ' ' + Math.round(v[t.stat] || 0) + '</b>' +
        '<span>' + t.desc + '<br>고비 · ' + LABEL[t.stat] + ' +' + tg[0] + ' → +' + tg[1] + ' → +' + tg[2] +
        ' · 라이벌 ' + esc(rival.n) + ' · 관련 미니게임 ' + MINI_DEFS[t.mini].n + '</span></span></button>';
    });
    h += '<button class="pq wide back" data-act="fun" data-id="goalLater">나중에 정하기 (스케줄에서 언제든)</button>';
    openSheet('🎯 ' + CHAPTERS[ch].n + '의 목표', h);
  }
  /* 2026-12-16 — 메인 1줄 목표 칩을 눌렀을 때 열리는 '진로·목표 상세' 시트(사용자 지시). */
  function openGoalSheet() {
    if (!S) return;
    var f = fun();
    var h = '';
    try { if (window.EARLY && EARLY.forkHTML) h += EARLY.forkHTML(); } catch (eF) {}
    h += goalCardHTML(false);
    var note = funPendingNote();
    if (note) h += '<p class="sheet-note" style="margin-top:8px">기다리는 일 · <b>' + esc(note) + '</b></p>';
    if (f.goalHistory && f.goalHistory.length) {
      h += '<p class="sheet-note" style="margin-top:10px"><b>지난 목표</b></p>';
      f.goalHistory.slice(-3).reverse().forEach(function (g) {
        var t2 = GOAL_TRACKS[g.track];
        if (!t2) return;
        h += '<div class="row"><div class="ico">' + t2.ico + '</div><div class="txt">' +
          '<div class="nm">' + esc(t2.n) + ' · ' + (g.stage >= 3 ? '달성' : g.stage + '/3') + '</div>' +
          '<div class="sub">' + esc(CHAPTERS[g.chapter].n) + ' · ' + g.atAge + '세</div></div></div>';
      });
    }
    h += '<button class="btn btn-ghost wide" data-act="fun" data-id="goalClose" style="margin-top:10px">닫기</button>';
    openSheet('🎯 목표와 진로', h);
    var body = document.getElementById('sheetBody');
    if (body) {
      var fkb = body.querySelector('[data-fkg]');
      if (fkb) fkb.onclick = function () {
        closeSheet();
        after(60, function () { try { window.EARLY.fork(); } catch (e) {} });
      };
    }
  }
  function openGoalDone() {
    var f = fun();
    var hist = f.goalHistory[f.goalHistory.length - 1];
    var t = hist ? GOAL_TRACKS[hist.track] : null;
    if (!t) return;
    var rival = rivalById(t.rival);
    var lines = {
      martial: '결승 무대에서 검을 거두자 관중이 일어섰다. 카일린이 먼저 손을 내밀었다. "…오늘은 네가 위야. 다음엔 내가 이겨."',
      ball: '첫 곡이 시작되자 홀의 시선이 한곳으로 모였다. 레아가 부채를 접으며 웃었다. "오늘 밤의 주인공은 당신이네요. 인정할게요."',
      magic: '탑의 종이 울렸다. 합격자 명단 맨 위에 그녀의 이름이 있었다. 루나가 안경을 고쳐 쓰며 말했다. "…예상보다 빨랐네요. 축하해요."'
    };
    var h = '<div class="rival-note"><img src="' + rival.img + '" alt="' + esc(rival.n) + '"><div><b>' + t.ico + ' ' + t.n + ' 최종 목표 달성</b>' +
      '<span>' + CHAPTERS[hist.chapter].n + '의 목표였던 「' + t.final + '」' + JOJ(t.final, '을') + ' 해냈습니다.</span></div></div>' +
      '<p class="sheet-note" style="font-size:12.5px">' + esc(lines[t.id]) + '</p>' +
      '<button class="btn btn-main wide" data-act="fun" data-id="goalDoneOk">자랑스럽게 돌아가기</button>';
    openSheet('🏆 목표 달성', h);
    setFaceSafe('determined');
    voice('goal');
  }

  /* ---------------- 매달 선택 사건 ---------------- */
  function evChoice(t, sub, fx, line, extra) {
    var c = { t: t, sub: sub, fx: fx, line: line };
    if (extra) for (var k in extra) c[k] = extra[k];
    return c;
  }
  var MONTH_EVENTS = [
    { id: 'guest', ico: '🚪', title: '갑작스러운 손님', minAge: 10,
      text: '저녁 무렵, 먼 친척이라는 노부인이 저택을 찾아왔다. 옛 가문의 이야기를 아는 듯, 차를 마시며 그녀를 오래 바라보았다.',
      choices: [
        evChoice('정중히 맞아 옛이야기를 듣는다', '기품·도덕성↑ · 피로 조금↑', { grace: [3, 5], moral: [2, 3], stress: [2, 4] }, '노부인은 돌아가며 말했다. "이 집의 예법은 아직 살아 있구나."', { aff: 3 }),
        evChoice('직접 차와 과자를 대접한다', '매력↑ · 친밀도↑', { charm: [3, 4], sense: [1, 2], stress: [1, 3] }, '서툰 손놀림이었지만 노부인은 웃으며 과자를 두 개나 먹었다.', { aff: 5 }),
        evChoice('피곤하다며 일찍 방으로 보낸다', '피로↓ · 기품 조금↓', { stress: [-7, -4], grace: [-2, -1] }, '조용한 밤을 얻었지만, 문 닫히는 소리가 조금 오래 남았다.', { aff: -1 })
      ] },
    { id: 'rumor', ico: '🗣️', title: '마을에 도는 소문', minAge: 10,
      text: '시장에서 그녀의 이름이 오르내린다는 소문이 들려왔다. 좋은 말 반, 부풀려진 말 반이었다.',
      choices: [
        evChoice('광장에 나가 직접 모습을 보인다', '매력·명성 기회 · 피로↑', { charm: [2, 4], stress: [3, 5] }, '사람들이 그녀를 보고 수군거림을 멈췄다. 소문은 얼굴을 보면 힘을 잃는다.', { fameChance: 0.45 }),
        evChoice('신경 쓰지 않고 할 일을 한다', '도덕성·감수성↑', { moral: [2, 4], sense: [1, 3], stress: [-2, 0] }, '며칠 뒤 소문은 다른 이야기에 밀려 사라졌다.'),
        evChoice('소문의 출처를 캐묻는다', '지력↑ · 피로↑', { int: [2, 4], stress: [4, 6] }, '출처는 질투 많은 상인의 입이었다. 알고 나니 허무했다.')
      ] },
    { id: 'rain', ico: '🌧️', title: '비 오는 오후', minAge: 10, months: [3, 4, 5, 6, 7, 8, 9],
      text: '갑자기 비가 쏟아져 마당의 빨래와 장작이 젖기 시작했다. 하인은 한 명뿐이고, 비는 점점 거세졌다.',
      choices: [
        evChoice('직접 뛰어나가 함께 걷는다', '체력·도덕성↑ · 피로↑', { hp: [2, 4], moral: [2, 3], stress: [4, 6] }, '흠뻑 젖었지만 장작은 지켰다. 아빠가 수건을 들고 현관에서 기다리고 있었다.', { aff: 5 }),
        evChoice('창가에서 비 구경을 하며 시를 쓴다', '감수성·예술성↑ · 피로↓', { sense: [3, 5], art: [2, 3], stress: [-6, -3] }, '빗소리를 옮긴 시 한 편이 남았다. 빨래는 내일 다시 널면 된다.'),
        evChoice('따뜻한 차를 끓여 하인에게 건넨다', '신앙·친밀도↑', { faith: [2, 3], moral: [1, 2], stress: [-3, -1] }, '하인이 젖은 손으로 찻잔을 받았다. "아가씨도 참…"', { aff: 3 })
      ] },
    { id: 'letter_friend', ico: '✉️', title: '이름 없는 편지', minAge: 11,
      text: '문틈에 편지 한 통이 끼워져 있었다. 보낸 이는 없고, 안에는 짧은 응원 한 줄과 말린 꽃이 들어 있었다.',
      choices: [
        evChoice('꽃을 책갈피에 끼워 둔다', '감수성↑ · 피로↓', { sense: [2, 4], stress: [-6, -3] }, '누군지 몰라도, 응원받는 기분은 오래 남았다.', { aff: 2 }),
        evChoice('답장을 써서 문 앞에 둔다', '예술성·매력↑', { art: [2, 3], charm: [1, 3], stress: [1, 2] }, '다음 날 답장은 사라져 있었다. 대신 작은 조약돌이 놓여 있었다.'),
        evChoice('장난이라 여기고 버린다', '지력 조금↑', { int: [1, 2] }, '편지는 사라졌지만, 그 한 줄은 며칠 동안 머릿속에 남았다.')
      ] },
    { id: 'market_day', ico: '🧺', title: '시장 장날', minAge: 10,
      text: '오늘은 한 달에 한 번 서는 큰 장날. 골목마다 노점이 늘어서고, 흥정 소리가 저택까지 들려왔다.',
      choices: [
        evChoice('상인과 블랙잭으로 흥정한다', '룬 카드 블랙잭 · 베팅금을 걸고 흥정', {}, '상인이 룬 카드를 섞으며 자리를 권했다.', { mini: 'haggle' }),
        evChoice('장바구니를 들고 알뜰히 장을 본다', '감수성↑ · 골드 조금 절약', { sense: [2, 3], gold: [30, 70], stress: [2, 3] }, '값을 비교해 가며 산 덕에 동전이 남았다.'),
        evChoice('구경만 하며 거리를 걷는다', '매력↑ · 피로↓', { charm: [1, 3], stress: [-5, -2] }, '사지는 않았지만 눈이 즐거운 오후였다.')
      ] },
    { id: 'stray', ico: '🐈', title: '길 잃은 고양이', minAge: 10,
      text: '저택 담장 아래에서 새끼 고양이가 울고 있었다. 목에는 낡은 방울이 달려 있어 주인이 있는 듯했다.',
      choices: [
        evChoice('주인을 찾아 마을을 돈다', '도덕성↑ · 마을 명성↑ · 피로↑', { moral: [3, 5], stress: [4, 6] }, '해 질 무렵 주인을 찾았다. 할머니는 눈물을 글썽이며 과일 바구니를 안겼다.', { villageFame: 4, gold: [0, 40] }),
        evChoice('하룻밤 재우고 먹이를 준다', '감수성·신앙↑ · 피로↓', { sense: [2, 4], faith: [1, 2], stress: [-4, -2] }, '고양이는 무릎 위에서 잠들었다. 다음 날 아침, 스스로 담을 넘어갔다.', { aff: 3 }),
        evChoice('모른 척 지나간다', '피로↓ · 도덕성 조금↓', { stress: [-3, -1], moral: [-2, -1] }, '울음소리가 한참 따라왔다. 그날 밤 꿈에도 나왔다.')
      ] },
    { id: 'exam', ico: '📝', title: '스승의 쪽지 시험', minAge: 10,
      text: '스승이 예고 없이 쪽지 시험을 냈다. 요즘 배운 것들이 머릿속에서 뒤엉켜 있었다.',
      choices: [
        evChoice('침착하게 아는 것부터 쓴다', '지력↑ · 피로↑', { int: [4, 6], stress: [3, 5] }, '다 쓰지는 못했지만 스승이 고개를 끄덕였다. "생각하는 순서가 좋아졌구나."'),
        evChoice('솔직히 모른다고 말한다', '도덕성↑ · 친밀도↑', { moral: [3, 4], int: [1, 2] }, '스승은 화내지 않았다. 대신 그 부분을 처음부터 다시 가르쳐 주었다.', { aff: 3 }),
        evChoice('옆자리 답을 슬쩍 본다', '지력 조금↑ · 도덕성↓', { int: [2, 3], moral: [-4, -2], stress: [2, 4] }, '점수는 나왔지만 마음이 찜찜했다. 아빠에게는 말하지 못했다.', { aff: -2 })
      ] },
    { id: 'festival_prep', ico: '🎪', title: '축제 준비 소동', minAge: 10, months: [3, 9],
      text: '다음 달 축제를 앞두고 마을이 분주했다. 광장 무대를 꾸미는 일손이 부족하다는 소식이 왔다.',
      choices: [
        evChoice('무대 꾸미기를 돕는다', '예술성·마을 명성↑ · 피로↑', { art: [3, 5], stress: [4, 6] }, '꽃과 천으로 꾸민 무대가 완성됐다. 축제 날, 그 무대를 보면 뿌듯할 것이다.', { villageFame: 5 }),
        evChoice('출전 종목을 정해 연습한다', '목표 능력치 연습 · 피로↑', { stress: [3, 5] }, '축제까지 남은 시간을 세어 보며 연습 계획을 세웠다.', { goalTrain: true }),
        evChoice('집에서 조용히 쉰다', '피로 크게↓', { stress: [-12, -8], hp: [1, 2] }, '축제 전의 휴식도 준비의 일부다.')
      ] },
    { id: 'snow', ico: '❄️', title: '첫눈 내리는 날', minAge: 10, months: [12, 1, 2],
      text: '아침에 일어나니 세상이 하얗게 덮여 있었다. 마당의 발자국은 아직 그녀의 것뿐이었다.',
      choices: [
        evChoice('눈사람을 크게 만든다', '체력·감수성↑ · 피로↑', { hp: [2, 4], sense: [2, 3], stress: [3, 5] }, '아빠의 낡은 목도리를 둘러 준 눈사람이 현관을 지켰다.', { aff: 4 }),
        evChoice('창가에서 눈 내리는 풍경을 그린다', '예술성↑ · 피로↓', { art: [3, 5], stress: [-5, -2] }, '흰 종이에 흰 눈을 그리는 법을 배운 날이었다.'),
        evChoice('따뜻한 방에서 책을 읽는다', '지력↑ · 피로↓', { int: [3, 4], stress: [-6, -3] }, '눈 오는 날의 독서는 유난히 깊이 남았다.')
      ] },
    { id: 'heat', ico: '☀️', title: '무더운 한낮', minAge: 10, months: [6, 7, 8],
      text: '한낮의 더위가 저택을 눌렀다. 우물물은 미지근하고, 부채질도 소용이 없었다.',
      choices: [
        evChoice('시냇가에 발을 담근다', '체력·감수성↑ · 피로↓', { hp: [1, 3], sense: [2, 3], stress: [-8, -5] }, '차가운 물에 발을 담그자 더위가 한결 물러갔다.'),
        evChoice('그늘에서 낮잠을 잔다', '피로 크게↓', { stress: [-14, -10] }, '매미 소리를 자장가 삼아 푹 잤다.'),
        evChoice('더위를 이기며 훈련을 이어 간다', '근력·체력↑ · 피로↑↑', { str: [3, 5], hp: [2, 3], stress: [8, 11] }, '땀으로 흠뻑 젖었지만, 이런 날의 훈련은 몸에 남는다.')
      ] },
    { id: 'harvest', ico: '🌾', title: '수확의 계절', minAge: 10, months: [9, 10, 11],
      text: '마을 농가에서 일손을 구한다는 소식이 왔다. 곡식 자루를 나르는 일이라 보수는 넉넉했다.',
      choices: [
        evChoice('하루 일손을 돕는다', '근력↑ · 골드↑ · 피로↑', { str: [2, 4], gold: [90, 150], stress: [6, 8] }, '해 질 무렵, 농부가 곡식 한 자루와 동전을 함께 건넸다.', { villageFame: 3 }),
        evChoice('수확한 곡식으로 요리를 배운다', '요리 미니게임 · 감수성↑', {}, '농가의 부엌에서 제철 요리를 배우기로 했다.', { mini: 'cooking' }),
        evChoice('단풍길을 산책한다', '감수성·예술성↑ · 피로↓', { sense: [2, 4], art: [1, 3], stress: [-6, -3] }, '낙엽 밟는 소리가 하루 종일 따라왔다.')
      ] },
    { id: 'blossom', ico: '🌸', title: '꽃피는 봄날', minAge: 10, months: [3, 4, 5],
      text: '저택 뒤 언덕에 꽃이 만발했다. 바람이 불 때마다 꽃잎이 방 안까지 날아들었다.',
      choices: [
        evChoice('활쏘기 연습을 한다', '활쏘기 미니게임 · 체력·명성', {}, '꽃잎 흩날리는 언덕에 과녁을 세웠다.', { mini: 'archery' }),
        evChoice('꽃다발을 만들어 아빠에게 준다', '매력↑ · 친밀도↑↑', { charm: [2, 4], stress: [-4, -2] }, '아빠는 꽃다발을 식탁 한가운데 꽂아 두었다. 며칠 동안 그 자리에 있었다.', { aff: 7 }),
        evChoice('꽃잎을 모아 향낭을 만든다', '예술성·감수성↑', { art: [2, 4], sense: [1, 3], stress: [-3, -1] }, '말린 꽃잎 향이 서랍 속에 오래 남았다.')
      ] },
    { id: 'old_book', ico: '📚', title: '서고의 낡은 책', minAge: 12,
      text: '서고 구석에서 표지가 떨어진 책을 발견했다. 왕국의 옛 지도와 지워진 이름들이 빼곡했다.',
      choices: [
        evChoice('밤새 읽어 본다', '지력·감수성↑ · 피로↑', { int: [4, 6], sense: [2, 3], stress: [4, 6] }, '지워진 이름 중 하나가 가문의 성이었다. 심장이 뛰었다.'),
        evChoice('아빠에게 보여 주고 묻는다', '기품·도덕성↑ · 친밀도↑', { grace: [2, 4], moral: [2, 3] }, '아빠는 오래 침묵하다가 옛이야기를 조금 들려주었다.', { aff: 6 }),
        evChoice('제자리에 돌려놓는다', '피로↓', { stress: [-4, -2] }, '아직은 알 때가 아닌 것 같았다. 책은 그 자리에 남았다.')
      ] },
    { id: 'injured', ico: '🩹', title: '다친 여행자', minAge: 11,
      text: '저택 앞길에서 발목을 다친 여행자가 주저앉아 있었다. 다음 마을까지는 한참이었다.',
      choices: [
        evChoice('부축해 저택에서 쉬게 한다', '도덕성·신앙↑ · 피로↑', { moral: [4, 6], faith: [2, 3], stress: [3, 5] }, '여행자는 떠나며 작은 부적을 건넸다. "은혜는 갚는 법입니다."', { villageFame: 4 }),
        evChoice('물과 빵만 건네고 길을 알려 준다', '도덕성↑', { moral: [2, 3], stress: [1, 2] }, '여행자는 고맙다며 절뚝이며 길을 떠났다.'),
        evChoice('바쁘다며 지나친다', '도덕성↓ · 피로↓', { moral: [-4, -2], stress: [-3, -1] }, '뒤돌아보지 않으려 했지만, 그 모습이 자꾸 떠올랐다.')
      ] },
    { id: 'dream', ico: '🌙', title: '이상한 꿈', minAge: 10,
      text: '왕관 쓴 여인이 거울 속에서 그녀를 바라보는 꿈을 꿨다. 여인의 얼굴은 그녀와 닮아 있었다.',
      choices: [
        evChoice('꿈을 일기에 적어 둔다', '감수성·예술성↑', { sense: [3, 4], art: [1, 3], stress: [-2, 0] }, '적어 두니 꿈이 조금 덜 무섭고, 조금 더 선명해졌다.'),
        evChoice('아빠에게 꿈 이야기를 한다', '친밀도↑ · 피로↓', { stress: [-6, -3], faith: [1, 2] }, '아빠는 웃으며 말했다. "그 여인은 미래의 너란다."', { aff: 5 }),
        evChoice('잊으려 애쓰며 일찍 일어난다', '체력↑ · 피로↑', { hp: [1, 3], stress: [3, 5] }, '새벽 마당을 돌며 꿈을 털어 냈다.')
      ] },
    { id: 'contest_notice', ico: '📜', title: '대회 공고문', minAge: 12,
      text: '광장 게시판에 각종 대회 공고가 붙었다. 검술제, 백일장, 무도회… 이름이 실린 공고문을 한참 바라보았다.',
      choices: [
        evChoice('검술 대련으로 몸을 푼다', '검술 대련 미니게임 · 근력↑', {}, '연병장으로 향해 목검을 들었다.', { mini: 'sword' }),
        evChoice('룬 주문을 복습한다', '룬 외우기 미니게임 · 지력↑', {}, '탑의 시험을 떠올리며 룬을 외우기 시작했다.', { mini: 'rune' }),
        evChoice('공고문을 베껴 와 계획을 세운다', '지력·기품↑', { int: [2, 3], grace: [2, 3], stress: [1, 3] }, '달력에 대회 날짜를 표시했다. 목표가 눈에 보이니 마음이 단단해졌다.')
      ] },
    { id: 'merchant_offer', ico: '🪙', title: '상인의 제안', minAge: 12,
      text: '상단주가 찾아와 제안했다. "아가씨의 이름으로 작은 가게를 열어 보지 않겠습니까? 이익은 나누지요."',
      choices: [
        evChoice('장부를 살펴보고 투자한다 (150G)', '골드 변동 · 지력↑', { int: [3, 5], stress: [2, 4] }, '장부는 꼼꼼했다. 몇 달 뒤, 작은 이익이 돌아올지도 모른다.', { cost: 150, invest: true }),
        evChoice('정중히 거절한다', '기품·도덕성↑', { grace: [2, 4], moral: [1, 3] }, '"아직은 배울 때입니다." 상단주는 고개를 끄덕였다.'),
        evChoice('블랙잭 한 판으로 조건을 정한다', '룬 카드 블랙잭 · 베팅금을 걸고 흥정', {}, '상단주가 룬 카드를 꺼냈다. "값은 카드로 정합시다."', { mini: 'haggle' })
      ] },
    { id: 'temple_bell', ico: '🔔', title: '신전의 종소리', minAge: 10,
      text: '새벽, 신전의 종이 평소보다 길게 울렸다. 마을 사람들이 하나둘 신전으로 향했다.',
      choices: [
        evChoice('함께 기도하러 간다', '신앙·도덕성↑ · 피로↓', { faith: [4, 6], moral: [1, 3], stress: [-6, -3] }, '종소리 아래에서 마음이 고요해졌다.', { villageFame: 2 }),
        evChoice('종소리를 들으며 노래를 만든다', '예술성·감수성↑', { art: [3, 5], sense: [2, 3], stress: [-3, -1] }, '종소리의 음을 악보에 옮겼다.'),
        evChoice('이불 속에서 더 잔다', '피로 크게↓', { stress: [-12, -8] }, '종소리는 자장가가 되었다.')
      ] },
    { id: 'lost_child', ico: '🧒', title: '길 잃은 아이', minAge: 13,
      text: '시장 한복판에서 아이가 울며 엄마를 찾고 있었다. 사람들은 바쁘게 지나칠 뿐이었다.',
      choices: [
        evChoice('손을 잡고 엄마를 찾아 준다', '도덕성·매력↑ · 마을 명성↑', { moral: [3, 5], charm: [2, 3], stress: [3, 5] }, '엄마를 찾은 아이가 그녀의 치맛자락을 꼭 쥐었다가 놓았다.', { villageFame: 5, aff: 2 }),
        evChoice('상인에게 맡기고 간다', '도덕성 조금↑', { moral: [1, 2] }, '상인이 아이를 안아 달랬다. 뒤돌아보니 울음은 그쳐 있었다.'),
        evChoice('모른 척 지나간다', '도덕성↓', { moral: [-3, -2], stress: [-2, 0] }, '그날 저녁, 괜히 마음이 무거웠다.')
      ] },
    { id: 'star_fall', ico: '🌠', title: '별똥별', minAge: 10,
      text: '밤하늘에 별똥별이 길게 떨어졌다. 소원을 빌 시간은 아주 짧았다.',
      choices: [
        evChoice('눈을 감고 소원을 빈다', '감수성·신앙↑ · 피로↓', { sense: [3, 5], faith: [1, 3], stress: [-6, -3] }, '무슨 소원을 빌었는지는 비밀이었다. 아빠에게도 말하지 않았다.', { aff: 2 }),
        evChoice('별자리 책을 꺼내 찾아본다', '지력↑ · 피로↑', { int: [3, 5], stress: [2, 4] }, '떨어진 별의 이름을 찾아냈다. 루나에게 자랑할 수 있겠다.', { bond: { luna: 3 } }),
        evChoice('아빠를 깨워 함께 본다', '친밀도↑↑ · 피로↑', { sense: [2, 3], stress: [2, 3] }, '졸린 눈의 아빠와 나란히 앉아 밤하늘을 보았다.', { aff: 7 })
      ] }
  ];

  /* ================= 유료 수준 확장: 나이대·계절·축제·NPC 호감도 전용 사건 =================
     조건(maxAge·npc·bondMin·denRepMin 등)을 채운 달에만 등장한다. */
  MONTH_EVENTS = MONTH_EVENTS.concat([
    /* ---- 나이대 전용: 10~12세 ---- */
    { id: 'kid_hide', ico: '🫣', title: '저택 숨바꼭질', minAge: 10, maxAge: 12,
      text: '하인의 아이들이 저택 마당에서 숨바꼭질을 하자고 졸랐다. 술래는 그녀였다. 커튼 뒤에서 킥킥대는 소리가 새어 나왔다.',
      choices: [
        evChoice('못 찾은 척 오래 헤맨다', '매력·감수성↑ · 친밀도↑', { charm: [2, 4], sense: [1, 3], stress: [-5, -2] }, '아이들의 웃음소리가 마당을 채웠다. 아빠가 창가에서 그 모습을 오래 바라보았다.', { aff: 4 }),
        evChoice('단숨에 모두 찾아낸다', '지력·체력↑', { int: [2, 3], hp: [1, 3], stress: [1, 3] }, '"아가씨 눈이 제일 무서워요!" 아이들이 항복을 선언했다.'),
        evChoice('아빠를 술래로 끌어들인다', '친밀도↑↑ · 피로↓', { stress: [-7, -4], charm: [1, 2] }, '아빠는 커튼 뒤에 숨은 아이를 일부러 못 찾았다. 그날 저녁 식탁에서는 웃음이 끊이지 않았다.', { aff: 7 })
      ] },
    { id: 'kid_tooth', ico: '🦷', title: '흔들리는 이', minAge: 10, maxAge: 12,
      text: '앞니 하나가 흔들렸다. 거울 앞에서 혀로 밀어 볼 때마다 기분이 이상했다. 어른이 되는 건 이런 기분일까.',
      choices: [
        evChoice('용기 내어 스스로 뽑는다', '체력·도덕성↑ · 피로 조금↑', { hp: [2, 3], moral: [1, 2], stress: [2, 3] }, '뽑힌 이를 손바닥에 올려놓고 한참 보았다. 아빠가 작은 상자에 넣어 주었다.', { aff: 3 }),
        evChoice('자연히 빠질 때까지 기다린다', '감수성↑ · 피로↓', { sense: [2, 3], stress: [-3, -1] }, '며칠 뒤 사과를 베어 물다 툭, 빠졌다. 새 이가 나는 자리가 간질간질했다.'),
        evChoice('아빠에게 실로 묶어 달라고 한다', '친밀도↑ · 매력↑', { charm: [1, 3], stress: [1, 2] }, '문고리에 실을 묶고 눈을 꼭 감았다. 하나, 둘… 아빠의 웃음소리와 함께 끝났다.', { aff: 5 })
      ] },
    { id: 'kid_fort', ico: '🏰', title: '담요 요새', minAge: 10, maxAge: 12, months: [11, 12, 1, 2],
      text: '추운 저녁, 의자와 담요로 거실에 요새를 만들었다. 요새 안은 좁고 따뜻했고, 바깥세상은 멀게 느껴졌다.',
      choices: [
        evChoice('요새에서 책을 읽는다', '지력·감수성↑ · 피로↓', { int: [2, 4], sense: [1, 2], stress: [-6, -3] }, '촛불 대신 등잔을 켜고 읽은 모험담은 유난히 실감 났다.'),
        evChoice('아빠를 요새로 초대한다', '친밀도↑↑', { stress: [-5, -2] }, '아빠는 무릎을 굽혀 요새에 들어왔다. "이 요새, 제법 튼튼하구나."', { aff: 8 }),
        evChoice('요새를 왕궁이라 선포한다', '기품·매력↑', { grace: [2, 3], charm: [1, 3] }, '담요 왕궁의 첫 칙령은 "오늘 저녁은 푸딩"이었다. 칙령은 즉시 시행됐다.')
      ] },
    /* ---- 나이대 전용: 13~15세 ---- */
    { id: 'teen_mirror', ico: '🪞', title: '거울 앞의 오후', minAge: 13, maxAge: 15,
      text: '거울 속 얼굴이 어제와 조금 달랐다. 키도, 눈빛도. 어른도 아이도 아닌 사이의 얼굴을 한참 들여다보았다.',
      choices: [
        evChoice('머리 모양을 바꿔 본다', '매력↑ · 피로↓', { charm: [3, 5], stress: [-4, -2] }, '옆머리 땋기를 조금 다르게 묶어 보았다. 거울 속 그녀가 살짝 웃었다.'),
        evChoice('자세를 바로잡고 걸어 본다', '기품·체력↑', { grace: [3, 4], hp: [1, 2], stress: [1, 3] }, '레아처럼 걷는 연습을 했다. 아직은 어색했지만, 어제보다는 나았다.'),
        evChoice('일기에 지금의 마음을 적는다', '감수성·예술성↑', { sense: [3, 4], art: [1, 3], stress: [-3, -1] }, '적어 두니 막연하던 기분이 문장이 되었다. 몇 년 뒤 읽으면 웃을지도 모른다.')
      ] },
    { id: 'teen_letter', ico: '💌', title: '책 사이에 낀 편지', minAge: 13, maxAge: 15,
      text: '서고의 책 사이에서 낡은 편지 한 통을 발견했다. 젊은 시절 아빠가 누군가에게 쓰다 만 편지였다. 마지막 줄은 지워져 있었다.',
      choices: [
        evChoice('조용히 제자리에 끼워 둔다', '도덕성·감수성↑', { moral: [3, 4], sense: [2, 3] }, '아빠에게도 젊은 날이 있었다는 것. 그것만으로 마음이 조금 따뜻해졌다.'),
        evChoice('아빠에게 슬쩍 물어본다', '친밀도↑ · 기품↑', { grace: [1, 3], stress: [1, 2] }, '아빠는 잠시 웃다가 말했다. "지운 줄이 제일 솔직한 줄이었단다."', { aff: 6 }),
        evChoice('지워진 줄을 상상해 시로 쓴다', '예술성·감수성↑', { art: [3, 5], sense: [1, 2] }, '상상 속 편지는 해피엔딩이었다. 실제로는 어땠을까.')
      ] },
    { id: 'teen_rebel', ico: '🌧️', title: '괜히 서러운 날', minAge: 13, maxAge: 15,
      text: '별일도 없는데 눈물이 났다. 아빠의 잔소리 한마디가 유난히 크게 들린 날이었다. 방 문을 닫고 한참 앉아 있었다.',
      choices: [
        evChoice('먼저 사과하러 나간다', '도덕성·친밀도↑', { moral: [2, 4], stress: [-4, -2] }, '아빠도 마침 차를 들고 오던 참이었다. 둘 다 조금 웃었다.', { aff: 7 }),
        evChoice('산책하며 마음을 가라앉힌다', '체력·감수성↑ · 피로↓', { hp: [1, 3], sense: [2, 3], stress: [-8, -5] }, '언덕 위에서 본 노을이 마음을 조금씩 풀어 주었다.'),
        evChoice('연습에 몰두해 털어 낸다', '목표 능력치 연습 · 피로↑', { stress: [3, 5] }, '땀을 흘리고 나니 서러움도 함께 흘러갔다.', { goalTrain: true })
      ] },
    /* ---- 나이대 전용: 16~18세 ---- */
    { id: 'late_future', ico: '🧭', title: '열여덟의 문턱', minAge: 16, maxAge: 18,
      text: '졸업과 진로, 그리고 이 저택을 떠날지도 모른다는 생각. 어른이 된다는 것은 선택지가 늘어나는 일이자, 되돌릴 수 없는 일이기도 했다.',
      choices: [
        evChoice('지금까지의 기록을 정리한다', '지력·기품↑', { int: [3, 5], grace: [2, 3], stress: [1, 3] }, '일기장을 넘기다 보니, 아홉 해가 한 권에 다 들어 있었다.'),
        evChoice('아빠와 앞으로의 이야기를 한다', '친밀도↑↑ · 도덕성↑', { moral: [2, 3], stress: [-4, -2] }, '"네가 고른 길이면 응원하마." 그 한마디가 어떤 조언보다 컸다.', { aff: 8 }),
        evChoice('아직은 오늘에 집중한다', '체력·매력↑', { hp: [2, 3], charm: [2, 3], stress: [2, 4] }, '미래는 내일의 그녀에게 맡기기로 했다. 오늘의 그녀는 오늘을 살았다.')
      ] },
    { id: 'late_key', ico: '🗝️', title: '저택의 열쇠', minAge: 16, maxAge: 18, affMin: 60,
      text: '아빠가 서랍에서 낡은 열쇠 꾸러미를 꺼냈다. "이제 네가 맡아도 될 것 같구나." 저택의 모든 문을 여는 열쇠였다.',
      choices: [
        evChoice('두 손으로 받아 든다', '기품·도덕성↑ · 친밀도↑', { grace: [3, 5], moral: [2, 3] }, '열쇠는 생각보다 무거웠다. 그 무게가 싫지 않았다.', { aff: 7 }),
        evChoice('서고의 잠긴 방부터 열어 본다', '지력·감수성↑', { int: [3, 5], sense: [2, 3], stress: [1, 3] }, '잠겨 있던 방에는 가문의 옛 기록이 가득했다. 이름의 무게를 다시 배웠다.'),
        evChoice('"아직 아빠가 맡아 주세요"라고 한다', '친밀도↑ · 피로↓', { stress: [-5, -3], charm: [1, 2] }, '아빠는 웃으며 열쇠를 도로 넣었다. "그래, 천천히 가자꾸나."', { aff: 5 })
      ] },
    /* ---- 계절 전용 ---- */
    { id: 'spring_garden', ico: '🌷', title: '봄 정원의 초대', minAge: 10, months: [3, 4, 5], bg: 'bg_spring_garden.webp',
      text: '왕궁 정원이 봄꽃으로 가득 찼다는 소식이 왔다. 분수 곁에서는 악단이 연습을 하고, 꽃잎이 물 위에 떠다녔다.',
      choices: [
        evChoice('정원을 거닐며 꽃 이름을 외운다', '감수성·지력↑ · 피로↓', { sense: [3, 5], int: [1, 3], stress: [-6, -3] }, '꽃 이름 스무 개를 외웠다. 루나에게 자랑할 거리가 생겼다.', { bond: { luna: 3 } }),
        evChoice('분수 앞에서 노래를 흥얼거린다', '예술성·매력↑', { art: [3, 4], charm: [2, 3], stress: [-3, -1] }, '지나가던 악단이 반주를 맞춰 주었다. 작은 연주회가 열렸다.'),
        evChoice('꽃다발을 만들어 저택에 둔다', '매력↑ · 친밀도↑', { charm: [2, 3], stress: [-4, -2] }, '식탁 위 꽃다발 덕분에 저녁이 환해졌다.', { aff: 5 })
      ] },
    { id: 'summer_market', ico: '🏮', title: '여름 밤 시장', minAge: 10, months: [6, 7, 8], bg: 'bg_summer_market.webp',
      text: '여름 밤, 마을 거리에 등불이 줄줄이 걸렸다. 과일과 천, 향신료 냄새가 밤공기에 섞여 들었다.',
      choices: [
        evChoice('등불 아래에서 흥정을 해 본다', '룬 카드 블랙잭 · 베팅금을 걸고 흥정', {}, '상인이 룬 카드를 섞으며 자리를 권했다.', { mini: 'haggle' }),
        evChoice('제철 과일을 사서 나눠 먹는다', '체력·매력↑ · 골드 조금↓', { hp: [2, 3], charm: [1, 3], gold: [-40, -20], stress: [-6, -3] }, '차가운 과일 한 입에 더위가 물러갔다.', { aff: 4 }),
        evChoice('등불 거리를 그림으로 남긴다', '예술성·감수성↑', { art: [3, 5], sense: [1, 3] }, '밤의 색을 종이에 옮기는 법을 배운 밤이었다.')
      ] },
    { id: 'winter_festival', ico: '🦢', title: '겨울 눈 축제', minAge: 10, months: [12, 1], bg: 'bg_winter_festival.webp',
      text: '광장에 얼음 백조가 서고, 노점마다 따뜻한 등불이 켜졌다. 겨울 축제가 시작된 것이다.',
      choices: [
        evChoice('얼음 백조 앞에서 소원을 빈다', '신앙·감수성↑ · 피로↓', { faith: [2, 4], sense: [2, 3], stress: [-6, -3] }, '입김이 하얗게 번졌다. 소원은 비밀이었다.', { aff: 3 }),
        evChoice('눈싸움에 끼어든다', '체력·근력↑ · 피로↑', { hp: [2, 4], str: [1, 3], stress: [3, 5] }, '카일린이 던진 눈덩이에 정통으로 맞았다. 복수전은 다음 해에.', { bond: { kailyn: 4 } }),
        evChoice('따뜻한 음료를 사서 나눈다', '도덕성·매력↑ · 골드 조금↓', { moral: [2, 3], charm: [1, 3], gold: [-50, -30] }, '노점 할머니가 덤으로 하나 더 얹어 주었다.', { villageFame: 3 })
      ] },
    { id: 'autumn_letter', ico: '🍁', title: '단풍잎 편지', minAge: 11, months: [9, 10, 11],
      text: '가장 붉은 단풍잎 한 장을 주웠다. 잎맥이 마치 글자 같았다. 가을은 편지를 쓰고 싶어지는 계절이다.',
      choices: [
        evChoice('라이벌에게 안부 편지를 쓴다', '예술성↑ · 라이벌과 가까워짐', { art: [2, 4], stress: [-3, -1] }, '단풍잎을 봉투에 함께 넣었다. 답장이 올지는 모르지만, 쓰는 동안 즐거웠다.', { bond: { lea: 4, kailyn: 4, luna: 4 } }),
        evChoice('잎을 책갈피로 말린다', '감수성↑ · 피로↓', { sense: [2, 4], stress: [-5, -2] }, '겨울에 이 책을 펼치면 가을이 다시 열릴 것이다.'),
        evChoice('단풍길을 뛰며 체력을 기른다', '체력·근력↑ · 피로↑', { hp: [3, 4], str: [1, 3], stress: [4, 6] }, '낙엽 밟는 소리가 발걸음마다 따라왔다.')
      ] },
    /* ---- 축제 달 전용 ---- */
    { id: 'fest_eve_ball', ico: '💃', title: '무도회 전날 밤', minAge: 10, months: [4],
      text: '봄 왕국 축전의 무도회가 내일이다. 드레스를 걸어 놓고 거울 앞에서 마지막으로 걸음걸이를 점검했다.',
      choices: [
        evChoice('왈츠 스텝을 복습한다', '기품·매력↑ · 피로↑', { grace: [3, 5], charm: [1, 3], stress: [2, 4] }, '발끝이 음악을 기억하고 있었다. 내일은 괜찮을 것 같다.'),
        evChoice('일찍 잠자리에 든다', '피로 크게↓ · 체력↑', { stress: [-12, -8], hp: [1, 2] }, '무대 전날의 휴식도 실력이다.'),
        evChoice('레아에게 응원 쪽지를 보낸다', '매력↑ · 레아와 가까워짐', { charm: [2, 3] }, '짧은 쪽지였다. "내일, 좋은 무대 만들어요." 답장은 없었지만 부채 그림이 그려진 카드가 돌아왔다.', { bond: { lea: 6 } })
      ] },
    { id: 'fest_eve_harvest', ico: '🎪', title: '수확제 전날', minAge: 10, months: [10],
      text: '왕국 수확제가 내일이다. 광장에는 무대가 세워지고, 마을 사람들은 마지막 점검에 분주했다.',
      choices: [
        evChoice('무대 점검을 돕는다', '예술성·마을 명성↑ · 피로↑', { art: [2, 4], stress: [3, 5] }, '조명 등불의 위치를 손봐 주었다. 내일 무대가 더 빛날 것이다.', { villageFame: 4 }),
        evChoice('출전 종목을 마지막으로 연습한다', '목표 능력치 연습 · 피로↑', { stress: [3, 5] }, '손끝의 감각이 살아났다. 남은 건 무대뿐이다.', { goalTrain: true }),
        evChoice('축제 음식을 미리 맛본다', '체력·감수성↑ · 피로↓', { hp: [2, 3], sense: [1, 3], stress: [-5, -2] }, '수확제의 맛은 역시 전날 밤이 제일 설렌다.')
      ] },
    /* ---- NPC 호감도 전용 ---- */
    { id: 'npc_merchant_secret', ico: '🧳', title: '상인의 비밀 장부', minAge: 12, npc: { id: 'merchant', min: 30 },
      text: '수상한 상인이 목소리를 낮췄다. "아가씨한테만 보여 드리는 겁니다." 비밀 장부에는 다음 달 물가가 빼곡히 적혀 있었다.',
      choices: [
        evChoice('장부를 꼼꼼히 읽는다', '지력·감수성↑ · 상인과 가까워짐', { int: [3, 5], sense: [2, 3] }, '값이 오를 물건과 내릴 물건이 눈에 들어왔다. 상인은 만족스럽게 웃었다.', { npcAff: { merchant: 6 } }),
        evChoice('블랙잭으로 장부 값을 정한다', '룬 카드 블랙잭 · 베팅금을 걸고 흥정', {}, '상인이 룬 카드를 꺼냈다. "정보 값은 카드로 정합시다."', { mini: 'haggle' }),
        evChoice('"비밀은 비밀로 둘게요"라고 약속한다', '도덕성·매력↑ · 상인과 가까워짐', { moral: [2, 3], charm: [2, 3] }, '"역시 아가씨는 믿을 만하군요." 상인의 눈이 가늘어졌다.', { npcAff: { merchant: 8 } })
      ] },
    { id: 'npc_bard_song', ico: '🎻', title: '음유시인의 새 노래', minAge: 10, npc: { id: 'bard', min: 30 },
      text: '음유시인이 새 노래를 들려주겠다며 그녀를 불렀다. 가사 속 주인공은 어딘가 그녀를 닮아 있었다.',
      choices: [
        evChoice('후렴을 함께 부른다', '예술성·매력↑ · 음유시인과 가까워짐', { art: [3, 5], charm: [2, 3], stress: [-4, -2] }, '광장 사람들이 박수를 쳤다. 노래 속 주인공은 오늘 조금 더 유명해졌다.', { npcAff: { bard: 7 }, fameChance: 0.4 }),
        evChoice('가사의 다음 절을 지어 준다', '예술성·지력↑ · 골드↑', { art: [3, 4], int: [1, 3], gold: [60, 120] }, '"그 절, 제가 사겠습니다!" 음유시인이 동전을 꺼냈다.', { npcAff: { bard: 5 } }),
        evChoice('부끄러워 얼굴을 가린다', '매력↑ · 피로↓', { charm: [2, 4], stress: [-3, -1] }, '음유시인이 웃으며 노래를 더 크게 불렀다.', { npcAff: { bard: 4 } })
      ] },
    { id: 'npc_smith_blade', ico: '⚒️', title: '브람의 새 검', minAge: 12, npc: { id: 'smith', min: 30 },
      text: '대장장이 브람이 갓 벼린 검을 보여 주었다. "아가씨 손에 맞는 무게로 맞춰 봤소. 한번 쥐어 보시오."',
      choices: [
        evChoice('검을 쥐고 자세를 잡아 본다', '근력·체력↑ · 브람과 가까워짐', { str: [3, 5], hp: [1, 3], stress: [2, 4] }, '손바닥에 착 감겼다. 브람이 수염 속에서 웃었다.', { npcAff: { smith: 7 } }),
        evChoice('검술 대련으로 시험해 본다', '검술 대련 미니게임 · 근력↑', {}, '연병장으로 향해 목검 대신 새 검의 균형을 익혔다.', { mini: 'sword' }),
        evChoice('풀무질을 도와준다', '근력·도덕성↑ · 브람과 가까워짐', { str: [2, 3], moral: [1, 3], stress: [3, 5] }, '"아가씨가 오면 대장간이 밝아지는구먼."', { npcAff: { smith: 6 } })
      ] },
    { id: 'npc_priest_garden', ico: '🕊️', title: '사제의 정원', minAge: 10, npc: { id: 'priest', min: 30 },
      text: '사제가 신전 뒤편의 작은 정원으로 안내했다. 약초와 꽃이 줄지어 자라고, 벌 소리가 나른했다.',
      choices: [
        evChoice('약초 이름을 배운다', '지력·신앙↑ · 사제와 가까워짐', { int: [2, 4], faith: [2, 3], stress: [-4, -2] }, '잎 모양만 보고도 이름을 말할 수 있게 됐다.', { npcAff: { priest: 7 } }),
        evChoice('정원 일을 돕는다', '도덕성·체력↑ · 사제와 가까워짐', { moral: [3, 4], hp: [1, 2], stress: [2, 3] }, '흙 묻은 손을 씻으며 사제가 말했다. "오늘 정원은 아가씨 덕에 웃는군요."', { npcAff: { priest: 6 }, villageFame: 3 }),
        evChoice('벤치에 앉아 조용히 쉰다', '피로 크게↓ · 신앙↑', { stress: [-12, -8], faith: [1, 3] }, '종소리와 벌 소리 사이에서 마음이 가라앉았다.')
      ] },
    { id: 'npc_mage_rune', ico: '🧙', title: '마법사 선생의 숙제', minAge: 11, npc: { id: 'mage', min: 30 },
      text: '마법사 선생이 룬 문자가 적힌 카드를 부채처럼 펼쳤다. "오늘은 이걸 다 외우면 합격이다."',
      choices: [
        evChoice('룬 외우기에 도전한다', '룬 외우기 미니게임 · 지력↑', {}, '카드를 응시하며 순서를 머릿속에 새겼다.', { mini: 'rune' }),
        evChoice('룬의 뜻부터 질문한다', '지력·감수성↑ · 선생과 가까워짐', { int: [3, 5], sense: [1, 2] }, '"좋은 질문이다." 선생의 눈이 빛났다. 외우는 것보다 이해가 먼저였다.', { npcAff: { mage: 7 } }),
        evChoice('밤새 복습하겠다고 약속한다', '지력↑ · 피로↑', { int: [4, 6], stress: [4, 6] }, '약속은 지켰다. 다음 날 선생이 고개를 끄덕였다.', { npcAff: { mage: 5 } })
      ] },
    { id: 'npc_librarian_key', ico: '📚', title: '사서의 열쇠', minAge: 12, npc: { id: 'librarian', min: 60 },
      text: '사서가 작은 열쇠를 건넸다. "귀중본 서고는 아무에게나 열지 않아요. 아가씨는 예외입니다."',
      choices: [
        evChoice('귀중본을 조심스럽게 읽는다', '지력·감수성↑↑ · 사서와 가까워짐', { int: [5, 7], sense: [2, 4], stress: [2, 4] }, '백 년 전 왕국의 지도가 펼쳐졌다. 지금은 사라진 마을의 이름이 있었다.', { npcAff: { librarian: 8 } }),
        evChoice('낡은 책의 수선을 돕는다', '예술성·도덕성↑ · 사서와 가까워짐', { art: [2, 4], moral: [2, 3] }, '실과 바늘로 책등을 꿰매자 사서가 감탄했다.', { npcAff: { librarian: 6 } }),
        evChoice('열쇠를 돌려주며 감사한다', '기품·도덕성↑', { grace: [2, 4], moral: [2, 3] }, '"믿음에 보답하는 분이군요." 사서가 미소 지었다.', { npcAff: { librarian: 5 } })
      ] },
    { id: 'npc_instructor_dawn', ico: '🛡️', title: '교관의 새벽 훈련', minAge: 12, npc: { id: 'instructor', min: 30 },
      text: '병영 교관이 새벽 훈련에 초대했다. "아가씨 정도면 신병들보다 낫소. 본보기가 되어 주시오."',
      choices: [
        evChoice('신병들과 함께 훈련한다', '근력·체력↑ · 교관과 가까워짐', { str: [3, 5], hp: [2, 4], stress: [5, 7] }, '훈련이 끝나자 신병들이 경례를 했다. 교관이 짧게 끄덕였다.', { npcAff: { instructor: 7 }, fameChance: 0.35 }),
        evChoice('활쏘기로 본보기를 보인다', '활쏘기 미니게임 · 체력↑', {}, '과녁 앞에 서자 병영이 조용해졌다.', { mini: 'archery' }),
        evChoice('훈련 후 식사를 함께한다', '체력·매력↑ · 교관과 가까워짐', { hp: [2, 3], charm: [1, 3], stress: [-4, -2] }, '병영의 수프는 의외로 맛있었다.', { npcAff: { instructor: 5 } })
      ] },
    { id: 'npc_nun_soup', ico: '🌿', title: '수녀의 수프', minAge: 10, npc: { id: 'nun', min: 30 },
      text: '수녀가 김이 오르는 수프 그릇을 건넸다. "얼굴이 조금 지쳐 보여요. 먹고 가요."',
      choices: [
        evChoice('감사히 먹고 설거지를 돕는다', '도덕성·체력↑ · 수녀와 가까워짐', { moral: [3, 4], hp: [2, 3], stress: [-6, -3] }, '수녀가 앞치마를 건네며 웃었다. 부엌이 따뜻했다.', { npcAff: { nun: 7 } }),
        evChoice('수프 만드는 법을 배운다', '요리 미니게임 · 감수성↑', {}, '수녀의 부엌에서 제철 수프를 배우기로 했다.', { mini: 'cooking' }),
        evChoice('고민을 털어놓는다', '감수성↑ · 피로↓ · 수녀와 가까워짐', { sense: [2, 3], stress: [-8, -5] }, '수녀는 끝까지 들어 주었다. 그것만으로 마음이 가벼워졌다.', { npcAff: { nun: 6 } })
      ] },
    { id: 'npc_prince_garden', ico: '🤴', title: '왕자와의 산책', minAge: 14, npc: { id: 'prince', min: 40 },
      text: '왕자가 정원 산책을 청했다. 수행원들은 멀찍이 물러나 있었고, 분수 소리만 가까웠다.',
      choices: [
        evChoice('왕국의 이야기를 나눈다', '기품·지력↑ · 왕자와 가까워짐', { grace: [3, 5], int: [1, 3] }, '왕자는 그녀의 의견을 진지하게 들었다. "궁정에서도 이런 이야기는 듣기 어렵습니다."', { npcAff: { prince: 8 } }),
        evChoice('꽃 이름을 알려 준다', '매력·감수성↑ · 왕자와 가까워짐', { charm: [3, 4], sense: [1, 3], stress: [-3, -1] }, '왕자는 꽃 이름을 하나하나 따라 외웠다.', { npcAff: { prince: 7 } }),
        evChoice('예법대로 인사하고 물러난다', '기품↑', { grace: [3, 4] }, '흠잡을 데 없는 인사였다. 왕자가 오래 바라보았다.', { npcAff: { prince: 3 } })
      ] },
    { id: 'npc_barkeep_tip', ico: '🍸', title: '바텐더의 귀띔', minAge: 15, npc: { id: 'barkeep', min: 30 },
      text: '야간 바텐더가 잔을 닦으며 귀띔했다. "오늘 밤 지하 테이블에 큰손이 온다더군요. 아가씨, 운이 좋을지도 몰라요."',
      choices: [
        evChoice('귀띔에 감사하고 팁을 건넨다', '매력↑ · 도박장 평판↑ · 골드 조금↓', { charm: [2, 3], gold: [-60, -30] }, '"역시 아가씨는 경우가 밝으시군요." 바텐더가 윙크했다.', { npcAff: { barkeep: 6 }, denRep: 3 }),
        evChoice('큰손의 버릇을 캐묻는다', '감수성·지력↑ · 바텐더와 가까워짐', { sense: [3, 4], int: [1, 2] }, '왼쪽 눈썹이 떨리면 블러핑이라는 것까지 알아냈다.', { npcAff: { barkeep: 5 } }),
        evChoice('오늘은 쉬겠다고 한다', '피로↓ · 도덕성↑', { stress: [-7, -4], moral: [1, 2] }, '"현명한 선택입니다. 테이블은 도망가지 않아요."')
      ] },
    { id: 'npc_informant_note', ico: '🗝️', title: '정보꾼의 쪽지', minAge: 15, npc: { id: 'informant', min: 30 },
      text: '정보꾼이 쪽지 한 장을 슬쩍 건넸다. 왕궁의 인사 이동과, 누군가 그녀의 이름을 언급했다는 내용이 적혀 있었다.',
      choices: [
        evChoice('쪽지를 외우고 불태운다', '지력·감수성↑ · 정보꾼과 가까워짐', { int: [3, 4], sense: [2, 3] }, '정보는 머릿속에, 증거는 재 속에. 정보꾼이 만족스럽게 끄덕였다.', { npcAff: { informant: 7 } }),
        evChoice('정보 값을 후하게 쳐준다', '매력↑ · 골드↓ · 정보꾼과 가까워짐', { charm: [2, 3], gold: [-120, -80] }, '"아가씨와는 거래할 맛이 나지요."', { npcAff: { informant: 8 } }),
        evChoice('"소문은 소문일 뿐"이라며 웃는다', '기품·매력↑', { grace: [2, 3], charm: [2, 3] }, '정보꾼이 어깨를 으쓱했다. "그 여유, 오래 가시길."', { npcAff: { informant: 4 } })
      ] },
    /* ---- 도박장 평판 전용 ---- */
    { id: 'den_invite', ico: '🎩', title: '검은 장갑의 초대', minAge: 15, denRepMin: 30, bg: 'bg_den.webp',
      text: '간판 없는 지하 문 앞에서 검은 장갑의 딜러가 기다리고 있었다. "고액 테이블의 자리가 비었습니다. 아가씨를 모시러 왔습니다."',
      choices: [
        evChoice('초대에 응해 지하로 내려간다', '매력·감수성↑ · 도박장 평판↑', { charm: [2, 4], sense: [2, 3], stress: [2, 4] }, '등불 아래 칩 더미가 반짝였다. 오늘 밤의 승부는 이제부터다.', { denRep: 4 }),
        evChoice('오늘은 구경만 하겠다고 한다', '감수성↑ · 피로↓', { sense: [2, 4], stress: [-4, -2] }, '큰손들의 표정을 읽는 것만으로도 공부가 됐다.', { denRep: 2 }),
        evChoice('정중히 사양하고 집으로 간다', '도덕성·기품↑ · 피로↓', { moral: [2, 3], grace: [1, 3], stress: [-5, -3] }, '"멈출 줄 아는 분이 진짜 승부사지요." 딜러가 고개를 숙였다.')
      ] },
    { id: 'den_rumor', ico: '🃏', title: '테이블의 소문', minAge: 15, denRepMin: 60, bg: 'bg_den.webp',
      text: '지하 살롱에서 그녀의 별명이 오르내린다는 소문이 들려왔다. 이긴 판보다, 멈춘 판이 더 유명하다는 이야기였다.',
      choices: [
        evChoice('소문을 즐기며 한 판 더 한다', '매력↑ · 도박장 평판↑ · 피로↑', { charm: [3, 4], stress: [3, 5] }, '관중이 모여들었다. 별명은 오늘 밤 더 단단해졌다.', { denRep: 5, fameChance: 0.3 }),
        evChoice('소문의 출처를 찾아간다', '감수성·지력↑', { sense: [3, 4], int: [1, 3] }, '출처는 그녀에게 진 귀족이었다. 알고 나니 허무했다.'),
        evChoice('조용히 칩을 환전하고 나온다', '도덕성↑ · 골드↑', { moral: [2, 3], gold: [80, 160], stress: [-3, -1] }, '환전소의 동전 소리가 경쾌했다. 오늘은 여기까지.')
      ] }
  ]);
  /* 라이벌과의 짧은 장면 — 월간 사건으로도, 조우에서도 만난다 */
  var RIVAL_SCENES = {
    lea: [
      { title: '레아의 부채', text: '무도회장 복도에서 레아가 부채를 접으며 말을 걸었다. "다음 무대, 기대하고 있어요. …그 드레스, 잘 어울리네요."',
        choices: [
          evChoice('웃으며 칭찬을 돌려준다', '매력·기품↑ · 레아와 가까워짐', { charm: [2, 4], grace: [1, 3] }, '레아의 눈이 잠시 동그래졌다. "…흥, 말은 잘하네요." 귀가 조금 붉었다.', { bond: { lea: 8 } }),
          evChoice('"다음 무대에서 봐요"라고 맞선다', '기품↑ · 경쟁심↑', { grace: [3, 5], stress: [2, 3] }, '레아가 미소 지었다. "좋아요. 그 말, 후회하게 해 드릴게요."', { bond: { lea: -3 } }),
          evChoice('예법대로 인사하고 지나간다', '기품↑', { grace: [2, 3] }, '흠잡을 데 없는 인사였다. 레아가 부채 너머로 오래 바라보았다.', { bond: { lea: 2 } })
        ] },
      { title: '레아의 고민', text: '정원 벤치에 레아가 혼자 앉아 있었다. 늘 당당하던 어깨가 오늘은 조금 처져 있었다. "…아무것도 아니에요."',
        choices: [
          evChoice('옆에 앉아 조용히 함께 있는다', '감수성↑ · 레아와 가까워짐', { sense: [2, 4], stress: [-3, -1] }, '한참 뒤 레아가 작게 말했다. "…고마워요. 이런 건 처음이라."', { bond: { lea: 12 }, aff: 2 }),
          evChoice('차 한 잔을 건넨다', '매력↑ · 레아와 가까워짐', { charm: [2, 3] }, '레아는 찻잔을 두 손으로 감쌌다. "공작가에서는 이런 거, 아무도 안 해 줘요."', { bond: { lea: 9 } }),
          evChoice('못 본 척 지나간다', '피로↓', { stress: [-4, -2] }, '자존심 강한 그녀에게는 그게 배려일지도 모른다.', { bond: { lea: 1 } })
        ] }
    ],
    kailyn: [
      { title: '카일린의 목검', text: '훈련장에서 카일린이 목검을 던져 주었다. "받아. 오늘은 봐주는 거 없이 간다."',
        choices: [
          evChoice('검술 대련을 받아들인다', '검술 대련 미니게임 · 카일린과 겨룸', {}, '목검을 쥐고 마주 섰다. 카일린의 눈이 빛났다.', { mini: 'sword', rival: 'kailyn' }),
          evChoice('함께 기초 자세를 연습한다', '근력·체력↑ · 가까워짐', { str: [3, 4], hp: [1, 3], stress: [3, 5] }, '"자세는 나쁘지 않네." 카일린의 칭찬은 늘 짧았다.', { bond: { kailyn: 9 } }),
          evChoice('다음에 하자며 물러난다', '피로↓', { stress: [-4, -2] }, '"겁먹었어?" 카일린이 웃으며 목검을 거뒀다.', { bond: { kailyn: -2 } })
        ] },
      { title: '카일린의 상처', text: '카일린의 손등에 긁힌 상처가 있었다. 본인은 대수롭지 않다는 듯 손을 흔들었다. "이 정도는 매일 생겨."',
        choices: [
          evChoice('손수건으로 감아 준다', '도덕성↑ · 가까워짐', { moral: [2, 3], sense: [1, 2] }, '카일린이 손을 빼려다 멈췄다. "…이런 거, 익숙하지 않은데."', { bond: { kailyn: 11 } }),
          evChoice('"다음엔 지지 마"라고 농담한다', '매력↑ · 가까워짐', { charm: [2, 3] }, '카일린이 크게 웃었다. "좋아, 그 말 기억해 둘게."', { bond: { kailyn: 7 } }),
          evChoice('훈련법을 물어본다', '근력↑', { str: [2, 4], stress: [2, 3] }, '카일린은 신이 나서 자세를 하나하나 보여 주었다.', { bond: { kailyn: 4 } })
        ] }
    ],
    luna: [
      { title: '루나의 문제', text: '서고에서 루나가 책을 밀어 냈다. "이 문제, 풀 수 있어요? 탑 시험에 나왔던 거예요."',
        choices: [
          evChoice('룬 외우기로 실력을 보인다', '룬 외우기 미니게임 · 루나와 겨룸', {}, '루나가 안경을 고쳐 썼다. "좋아요. 시작하죠."', { mini: 'rune', rival: 'luna' }),
          evChoice('함께 머리를 맞대고 푼다', '지력·감수성↑ · 가까워짐', { int: [3, 5], sense: [1, 2], stress: [2, 4] }, '답이 나오자 루나가 작게 끄덕였다. "…혼자보다 빨랐네요."', { bond: { luna: 10 } }),
          evChoice('솔직히 어렵다고 말한다', '도덕성↑ · 가까워짐', { moral: [2, 3], int: [1, 2] }, '루나는 의외로 친절하게 풀이를 설명해 주었다.', { bond: { luna: 6 } })
        ] },
      { title: '루나의 별', text: '밤하늘 아래 루나가 손끝으로 별을 짚었다. "저 별, 이름 알아요? …모르면 가르쳐 줄게요."',
        choices: [
          evChoice('별 이름을 배운다', '지력·감수성↑ · 가까워짐', { int: [2, 4], sense: [2, 3], stress: [-3, -1] }, '루나의 목소리는 별 이야기할 때만 조금 빨라졌다.', { bond: { luna: 11 } }),
          evChoice('별에 얽힌 이야기를 들려준다', '예술성·매력↑ · 가까워짐', { art: [2, 3], charm: [1, 3] }, '루나가 책을 덮었다. "…그 이야기는 처음 들어요. 계속해 봐요."', { bond: { luna: 8 } }),
          evChoice('춥다며 먼저 들어간다', '피로↓', { stress: [-5, -3] }, '루나는 혼자 남아 별을 마저 셌다.', { bond: { luna: -1 } })
        ] }
      ]
  };
  var currentFunEvent = null;
  function pickMonthEvent() {
    var f = fun();
    var pool = MONTH_EVENTS.filter(function (e) {
      if (e.minAge && S.age < e.minAge) return false;
      if (e.maxAge && S.age > e.maxAge) return false;
      if (e.months && e.months.indexOf(S.month) < 0) return false;
      if (e.npc) {
        var na = (S.village && S.village.npc && S.village.npc[e.npc.id]) || 0;
        if (e.npc.id === 'prince') na = Math.max(na, S.prince || 0);
        if (na < e.npc.min) return false;
      }
      if (e.bondMin && bondOf(e.bondMin.id) < e.bondMin.min) return false;
      if (e.denRepMin && (((S.village && S.village.den) || {}).rep || 0) < e.denRepMin) return false;
      if (e.goldMin && S.gold < e.goldMin) return false;
      if (e.stressMin && S.st.stress < e.stressMin) return false;
      if (e.affMin && S.aff < e.affMin) return false;
      return true;
    });
    if (!pool.length) pool = MONTH_EVENTS.filter(function (e) { return !e.npc && !e.bondMin && !e.denRepMin; });
    /* 세 달에 한 번쯤은 라이벌 장면이 끼어든다 */
    if (S.age >= 11 && f.eventCount % 3 === 2) {
      var rid = pick(['lea', 'kailyn', 'luna']);
      var scenes = RIVAL_SCENES[rid];
      var sc = scenes[(f.rivalChatSeen[rid] || 0) % scenes.length];
      return { id: 'rival_' + rid + '_' + sc.title, ico: '💬', title: sc.title, text: sc.text, choices: sc.choices, rival: rid };
    }
    if (window.RG_STAGE2 && RG_STAGE2.extraEvents) {
      try { var ex = RG_STAGE2.extraEvents() || []; if (ex.length) pool = ex.concat(pool); } catch (e) {}
    }
    pool.sort(function (a, b) {
      var d = (f.seen[a.id] || 0) - (f.seen[b.id] || 0);
      if (d) return d;
      var sa = (a.npc || a.bondMin || a.denRepMin) ? 0 : 1;
      var sb = (b.npc || b.bondMin || b.denRepMin) ? 0 : 1;
      return sa - sb;
    });
    var least = f.seen[pool[0].id] || 0;
    var cand = pool.filter(function (e) { return (f.seen[e.id] || 0) <= least; });
    return pick(cand);
  }
  function openMonthEvent() {
    var ev = pickMonthEvent();
    currentFunEvent = ev;
    var exEv = S.ill > 0 ? 'sick' : (exprForText(ev.title + ' ' + ev.text) || (ev.rival ? 'determined' : 'surprise'));
    setExpr(exEv, 9000);
    var h = '';
    h += '<div class="ev-face"><img src="' + exprSrc(exEv) + '" alt=""><span>' + esc(S.name) + ' · ' + (EXPR_LABEL[exEv] || '') + '</span></div>';
    if (ev.bg) h += '<div class="ev-bg"><img src="' + A(ev.bg) + '" alt=""></div>';
    h += '<p class="sheet-note ev-text">' + esc(ev.text) + '</p>';
    ev.choices.forEach(function (c, i) {
      var dis = c.cost && S.gold < c.cost;
      h += '<button class="ev-choice" data-act="fun" data-id="evChoice:' + i + '"' + (dis ? ' disabled' : '') + '>' +
        '<span class="ec-ico">' + (c.mini ? MINI_DEFS[c.mini].ico : '·') + '</span><span><b>' + esc(c.t) + '</b>' +
        '<span>' + esc(c.sub || '') + (dis ? ' · 골드가 ' + fmt(c.cost - S.gold) + 'G 모자랍니다' : '') + '</span></span></button>';
    });
    h += '<button class="pq wide back" data-act="fun" data-id="evSkip">가볍게 넘기기 (피로 -3)</button>';
    openSheet(ev.ico + ' ' + S.month + '월의 사건 · ' + ev.title, h, true, 'event');
  }
  function resolveMonthEvent(choiceIdx) {
    var ev = currentFunEvent;
    if (!ev) { closeSheet(); return; }
    var f = fun();
    f.pending = f.pending.filter(function (p) { return p.type !== 'event'; });
    f.seen[ev.id] = (f.seen[ev.id] || 0) + 1;
    f.eventCount++;
    currentFunEvent = null;
    closeSheet();
    if (choiceIdx < 0) {
      applyFx({ stress: -3 });
      funLog(S.month + '월의 사건', ev.title + ' — 가볍게 넘겼다.');
      checkAchv();   /* 넘겨도 사건은 센다 — 업적(계절 사건 8·24번)이 바로 잡히도록 */
      say(ev.title + '.\n\n오늘은 조용히 지나가기로 했다. 피로 -3');
      save(); renderAll(); pumpFunSoon();
      return;
    }
    var c = ev.choices[choiceIdx];
    if (c.alliance) {
      funLog(S.month + '월의 사건', ev.title + ' — 5인 연합과 맞섰다.');
      save();
      after(120, function () { try { RG_STAGE2.startAlliance(); } catch (e) {} });
      return;
    }
    if (c.grand) {
      funLog(S.month + '월의 사건', ev.title + ' — 광장으로 나갔다.');
      save();
      after(120, function () { try { RG_STAGE2.openGrand(); } catch (e) {} });
      return;
    }
    if (c.mini) {
      funLog(S.month + '월의 사건', ev.title + ' — ' + c.t);
      save();
      openMini(c.mini, { context: 'event', rival: c.rival || ev.rival || null, eventTitle: ev.title });
      return;
    }
    var fx = roll(c.fx || {});
    if (c.cost) fx.gold = (fx.gold || 0) - c.cost;
    if (c.invest) fx.gold = (fx.gold || 0) + (Math.random() < 0.65 ? rnd(220, 380) : rnd(40, 110));
    if (c.goalTrain) {
      var p = goalProgress();
      if (p) fx[p.t.stat] = (fx[p.t.stat] || 0) + rnd(3, 5);
      else fx.grace = (fx.grace || 0) + 2;
    }
    if (c.fameChance && Math.random() < c.fameChance) fx.fame = (fx.fame || 0) + 1;
    applyFx(fx);
    if (c.aff) S.aff = clamp(S.aff + c.aff, 0, 100);
    if (c.bond) Object.keys(c.bond).forEach(function (id) { bondAdd(id, c.bond[id]); });
    if (c.villageFame && S.village) S.village.fame = (S.village.fame || 0) + c.villageFame;
    if (c.npcAff && S.village) {
      if (!S.village.npc) S.village.npc = {};
      Object.keys(c.npcAff).forEach(function (id) {
        S.village.npc[id] = clamp((S.village.npc[id] || 0) + c.npcAff[id], 0, 100);
        if (id === 'prince') S.prince = clamp(Math.max(S.prince || 0, S.village.npc[id]), 0, 100);
      });
    }
    if (c.denRep && S.village) {
      if (!S.village.den) S.village.den = {};
      S.village.den.rep = (S.village.den.rep || 0) + c.denRep;
    }
    if (c.flag) { S.flags = S.flags || {}; S.flags[c.flag] = 1; }
    funLog(S.month + '월의 사건', ev.title + ' — ' + c.t);
    setExpr(S.ill > 0 ? 'sick' : (fx.stress >= 5 ? 'tired' : ((c.aff && c.aff > 0) ? 'laugh' : (exprForText(c.line) || 'smile'))), 4600);
    checkGoal(); checkAchv();
    say(ev.title + '.\n\n' + c.line + (fxSummary(fx) ? '\n\n' + fxSummary(fx) : '') +
      (c.aff ? ' · 친밀도 ' + (c.aff > 0 ? '+' : '') + c.aff : ''));
    save(); renderAll(); pumpFunSoon();
  }

  /* ---------------- 미니게임 ---------------- */
  var MINI_DEFS = {
    archery: { id: 'archery', n: '활쏘기', ico: '🏹', bg: 'event_training.webp', stat: 'hp',
      desc: '움직이는 과녁과 바람을 읽고 타이밍 맞춰 쏜다. 화살 5발.',
      how: '과녁이 좌우로 움직입니다. <b>쏘기</b>를 누른 순간 화살이 날아가고, 바람 표시만큼 옆으로 밀립니다. 가운데에 가까울수록 높은 점수예요. 체력이 높으면 과녁이 조금 느려집니다.',
      reward: { hp: 3, str: 2 } },
    haggle: { id: 'haggle', n: '시장 흥정 블랙잭', ico: '🃏', bg: 'village_market.webp', stat: 'sense',
      desc: '상인과 룬 카드 블랙잭 한 판. 베팅금을 걸고, 이기면 할인+회수, 지면 베팅금을 잃고 정가.',
      how: '베팅금(G)을 걸고 검·잔·동전·지팡이 룬 카드로 <b>21에 가깝게</b> 만드세요. 21을 넘으면 버스트 패배, 상인은 17 이상에서 멈춥니다. 히트·스탠드·더블 다운·항복을 고를 수 있고, 처음 두 장이 21인 블랙잭이면 큰 할인이 붙어요. 이기면 할인에 베팅금 회수+상금, 지면 베팅금을 잃고 정가, 비기면 베팅금만 돌려받습니다. 상인 아빠면 할인율 +3% 보너스!',
      reward: { sense: 2, charm: 2 } },
    rune: { id: 'rune', n: '룬 주문 외우기', ico: '🔮', bg: 'scene_magic.webp', stat: 'int',
      desc: '빛나는 룬의 순서를 외워 그대로 누른다. 세 라운드, 점점 길어진다.',
      how: '룬이 하나씩 빛나는 순서를 잘 보세요. 끝나면 같은 순서로 눌러야 합니다. 틀리면 그 라운드는 거기서 끝나요. 지력이 높으면 빛나는 속도가 조금 느려집니다.',
      reward: { int: 3, sense: 2 } },
    sword: { id: 'sword', n: '검술 대련', ico: '⚔️', bg: 'village_barracks.webp', stat: 'str',
      desc: '상대의 공격 방향을 읽고 막아 낸 뒤 반격한다. 여덟 번의 공방.',
      how: '상대가 몸을 기울이는 방향을 보고 <b>같은 방향 막기</b>를 누르세요. 막으면 바로 <b>반격</b> 버튼이 빛납니다. 빨리 반격할수록 점수가 높아요. 근력이 높으면 반응 시간이 길어집니다.',
      reward: { str: 3, hp: 2 } },
    cooking: { id: 'cooking', n: '요리 대결', ico: '🍳', bg: 'event_festival.webp', stat: 'sense',
      desc: '레시피 순서를 외워 재료를 넣고, 마지막 불 조절까지 맞힌다.',
      how: '레시피가 잠깐 보였다가 가려집니다. 재료를 <b>순서대로</b> 누르고, 마지막에는 움직이는 불 바늘이 초록 구간에 올 때 멈추세요. 감수성이 높으면 레시피를 더 오래 볼 수 있어요.',
      reward: { sense: 3, moral: 1 } }
  };
  var MINI_ORDER = ['archery', 'haggle', 'rune', 'sword', 'cooking'];
  function miniRewardAvail(id) {
    return fun().mini.rewardMonth[id] !== curMonthKey();
  }
  function miniGrade(score) {
    return score >= 88 ? 'S' : (score >= 72 ? 'A' : (score >= 52 ? 'B' : (score >= 32 ? 'C' : 'D')));
  }
  function sheetMiniHub() {
    var f = fun();
    var h = goalCardHTML(true);
    h += '<p class="sheet-note">축제·시장·훈련장에서 즐기는 짧은 게임입니다. <b>보상은 한 달에 게임마다 한 번</b>만 받을 수 있고, 연습은 언제든 할 수 있어요. 능력치가 높으면 게임이 조금 쉬워집니다.</p>';
    h += '<div class="mini-grid">';
    MINI_ORDER.forEach(function (id) {
      var d = MINI_DEFS[id];
      var best = f.mini.best[id];
      var avail = miniRewardAvail(id);
      h += '<button class="mini-card' + (id === 'cooking' ? ' wide' : '') + '" data-act="fun" data-id="mini:' + id + '">' +
        '<span class="mc-ico">' + d.ico + '</span><b>' + d.n + '</b><span>' + d.desc + '</span>' +
        '<span class="mc-best">' + (best !== undefined && best !== null ? '최고 ' + best + '점 · ' + (f.mini.lastGrade[id] || '') + '등급' : '아직 기록 없음') +
        ' · ' + (avail ? '이번 달 보상 가능' : '이번 달 보상 받음 · 연습 가능') + '</span></button>';
    });
    h += '</div>';
    if (f.log.length) {
      h += '<p class="sheet-note" style="margin-top:4px"><b>최근 기록</b></p><ul class="fun-log">';
      f.log.slice(0, 6).forEach(function (l) {
        h += '<li><b>' + l.age + '세 ' + l.month + '월 · ' + esc(l.title) + '</b><br>' + esc(l.text) + '</li>';
      });
      h += '</ul>';
    }
    openSheet('🎲 미니게임 · 목표', h);
  }

  var MG = null; /* 진행 중인 미니게임 */
  function miniLayer() {
    var el = $('miniLayer');
    if (!el) {
      el = document.createElement('div');
      el.id = 'miniLayer';
      el.className = 'mini-layer';
      el.hidden = true;
      el.innerHTML = '<div class="mini-box" role="dialog" aria-modal="true"><div id="miniInner"></div></div>';
      document.body.appendChild(el);
    }
    return el;
  }
  function mgTimer(ms, fn) {
    var id = setTimeout(fn, ms);
    if (MG) MG.timers.push(id);
    return id;
  }
  function mgClearTimers() {
    if (!MG) return;
    MG.timers.forEach(function (id) { clearTimeout(id); clearInterval(id); });
    MG.timers = [];
    if (MG.raf) cancelAnimationFrame(MG.raf);
    MG.raf = 0;
  }
  function openMini(id, ctx) {
    if (!S || S.ended || !MINI_DEFS[id]) return;
    ctx = ctx || {};
    mgClearTimers();
    MG = { id: id, ctx: ctx, timers: [], raf: 0, score: 0, done: false, started: false };
    var d = MINI_DEFS[id];
    var avail = miniRewardAvail(id);
    var ctxNote = ctx.context === 'festival' ? '축제 종목으로 참가합니다. 점수에 따라 축제 보상이 정해져요.'
      : ctx.context === 'event' ? '이번 달 사건으로 이어진 도전입니다.'
      : ctx.rival ? JW(rivalById(ctx.rival).n, '과') + '의 대결입니다. 잘하면 사이가 가까워져요.'
      : avail ? '이번 달 보상을 받을 수 있습니다.' : '이번 달 보상은 이미 받았어요. 연습으로 기록을 노려 보세요.';
    var layer = miniLayer();
    $('miniInner').innerHTML =
      '<div class="mini-hero"><img src="' + A(d.bg) + '" alt=""></div>' +
      '<div class="mini-head"><span class="mh-ico">' + d.ico + '</span><div><h2>' + d.n + '</h2>' +
      '<div class="mh-sub">' + esc(S.name) + ' · ' + S.age + '세 ' + S.month + '월 · ' + LABEL[d.stat] + ' ' + Math.round(statView()[d.stat] || 0) + '</div></div>' +
      '<button class="mini-close" id="miniClose" aria-label="닫기">✕</button></div>' +
      '<div class="mini-body"><p class="mini-note">' + d.how + '<br><b>' + ctxNote + '</b></p>' +
      '<div id="miniStage"></div></div>';
    layer.hidden = false;
    $('miniClose').addEventListener('click', function () { closeMini(false); });
    renderMiniIntro();
  }
  function renderMiniIntro() {
    var d = MINI_DEFS[MG.id];
    $('miniStage').innerHTML =
      '<button class="mini-big" id="miniStart">' + d.ico + ' 시작하기</button>' +
      '<button class="mini-sub-btn" id="miniQuit">그만두기</button>';
    $('miniStart').addEventListener('click', function () {
      sfx.click();
      MG.started = true;
      ({ archery: startArchery, haggle: startHaggle, rune: startRune, sword: startSword, cooking: startCooking })[MG.id]();
    });
    $('miniQuit').addEventListener('click', function () { closeMini(false); });
  }
  function closeMini(finished) {
    if (!finished) bjForfeitIfNeeded();
    mgClearTimers();
    var ctx = MG ? MG.ctx : {};
    MG = null;
    var el = $('miniLayer');
    if (el) el.hidden = true;
    if (!finished && ctx.context === 'event') {
      say('오늘은 여기까지 하기로 했다. 다음 기회에 다시 도전하면 된다.');
    }
    save(); renderAll(); pumpFunSoon();
  }
  function finishMini(score, detail) {
    if (!MG || MG.done) return;
    MG.done = true;
    mgClearTimers();
    score = clamp(Math.round(score), 0, 100);
    var d = MINI_DEFS[MG.id], f = fun(), ctx = MG.ctx;
    var grade = miniGrade(score);
    f.mini.plays[MG.id] = (f.mini.plays[MG.id] || 0) + 1;
    if (f.mini.best[MG.id] == null || score > f.mini.best[MG.id]) f.mini.best[MG.id] = score;
    f.mini.lastGrade[MG.id] = grade;
    var rewardText = '';
    var fx = {};
    if (ctx.context === 'festival' && ctx.onDone) {
      rewardText = ctx.onDone(score, grade) || '';
    } else if (miniRewardAvail(MG.id)) {
      f.mini.rewardMonth[MG.id] = curMonthKey();
      var mul = grade === 'S' ? 1.6 : (grade === 'A' ? 1.25 : (grade === 'B' ? 1 : (grade === 'C' ? 0.6 : 0.3)));
      Object.keys(d.reward).forEach(function (k) { fx[k] = Math.max(1, Math.round(d.reward[k] * mul)); });
      fx.gold = MG.id === 'haggle' ? 0 : Math.round((30 + score * 1.1) * (1 + (S.age - 10) * 0.12));
      if (!fx.gold) delete fx.gold;
      fx.stress = 2;
      if (grade === 'S' || grade === 'A') fx.fame = grade === 'S' ? 1 : 0;
      if (!fx.fame) delete fx.fame;
      if (MG.id === 'haggle') {
        f.haggleRate = MG.haggleRate || 0;
        f.haggleMonth = curMonthKey();
        if (S.village) S.village.bargainMonth = 'y' + S.age + 'm' + S.month;
        rewardText = MG.haggleRate > 0 ? '이번 달 상점 가격 -' + Math.round(MG.haggleRate * 100) + '% 할인!'
          : '이번 달 상점은 정가입니다 · 남은 돈 ' + fmt(S.gold) + 'G';
      }
      if (MG.id === 'cooking' && S.village) {
        S.village.fame = (S.village.fame || 0) + (grade === 'S' ? 6 : (grade === 'A' ? 4 : 2));
        rewardText = '마을 명성 +' + (grade === 'S' ? 6 : (grade === 'A' ? 4 : 2));
      }
      applyFx(fx);
      if (ctx.rival) {
        var bondGain = grade === 'S' || grade === 'A' ? 9 : (grade === 'B' ? 6 : 3);
        bondAdd(ctx.rival, bondGain);
        rewardText = (rewardText ? rewardText + ' · ' : '') + JW(rivalById(ctx.rival).n, '와') + ' 사이 +' + bondGain;
      }
      if (!rewardText) rewardText = fxSummary(fx);
      else if (fxSummary(fx)) rewardText += ' · ' + fxSummary(fx);
    } else {
      rewardText = '연습 기록으로 남겼습니다. 보상은 다음 달에 다시 받을 수 있어요.';
    }
    funLog('미니게임', d.n + ' ' + score + '점 (' + grade + '등급)' + (detail ? ' · ' + detail : ''));
    checkGoal(); checkAchv();
    if (ctx.onDone && ctx.context !== 'festival') { try { ctx.onDone(score, grade); } catch (e) {} }
    if (grade === 'S' || grade === 'A') { sfx.fanfare(); voice('win'); }
    else if (grade === 'D') sfx.hurt(); else sfx.ok();
    var title = grade === 'S' ? '완벽한 솜씨!' : (grade === 'A' ? '훌륭합니다!' : (grade === 'B' ? '잘했습니다' : (grade === 'C' ? '아쉬운 결과' : '다음엔 더 잘할 수 있어요')));
    $('miniStage').innerHTML =
      '<div class="mini-result"><div class="mini-grade">' + grade + '</div>' +
      '<div class="mr-t">' + d.ico + ' ' + d.n + ' · ' + score + '점 — ' + title + '</div>' +
      '<p class="mr-s">' + esc(detail || '') + '<br><b>' + esc(rewardText) + '</b>' +
      '<br>최고 기록 ' + f.mini.best[MG.id] + '점 · 누적 ' + f.mini.plays[MG.id] + '회</p></div>' +
      '<button class="mini-big" id="miniRetry">한 번 더 (연습)</button>' +
      '<button class="mini-sub-btn" id="miniDone">마치기</button>';
    var id = MG.id, ctx2 = ctx;
    $('miniRetry').addEventListener('click', function () { openMini(id, { context: 'practice', rival: ctx2.rival || null }); });
    $('miniDone').addEventListener('click', function () {
      closeMini(true);
      if (ctx2.returnTo === 'hub') sheetMiniHub();
      else if (ctx2.returnTo === 'shop' && window.RG_SHOP) RG_SHOP.open();
      else if (ctx2.returnTo === 'village' && window.RG && RG.village) RG.village.open();
      else if (ctx2.returnTo === 'festival' && window.RG && RG.village && RG.village.openFestival) RG.village.openFestival();
    });
    save(); renderAll();
  }
  function miniHud(items) {
    return '<div class="mini-hud">' + items.map(function (x) { return '<span>' + x + '</span>'; }).join('') + '</div>';
  }

  /* ---- 활쏘기: 움직이는 과녁 + 바람 ---- */
  function startArchery() {
    var hp = statView().hp || 0;
    var speedBase = (0.55 + (S.age - 10) * 0.045) * clamp(1.15 - hp / 900, 0.72, 1.15);
    MG.ar = { arrow: 0, total: 5, scores: [], wind: 0, phase: 0, dir: 1, pos: 0.5, speed: speedBase, flying: null, last: 0 };
    $('miniStage').innerHTML =
      '<div id="arHud"></div>' +
      '<canvas class="mini-canvas" id="arCanvas" width="640" height="360" aria-label="활쏘기 과녁"></canvas>' +
      '<div class="mini-msg" id="arMsg">바람을 읽고, 과녁이 가운데 올 때 쏘세요</div>' +
      '<button class="mini-big" id="arShoot">🏹 쏘기</button>';
    newArrow();
    $('arShoot').addEventListener('click', shootArrow);
    $('arCanvas').addEventListener('pointerdown', shootArrow);
    MG.ar.last = performance.now();
    var loop = function (now) {
      if (!MG || MG.id !== 'archery' || MG.done) return;
      var dt = Math.min(0.05, (now - MG.ar.last) / 1000 || 0.016);
      MG.ar.last = now;
      var a = MG.ar;
      if (!a.flying) {
        a.phase += dt * a.speed * Math.PI * 2 * 0.42;
        a.pos = 0.5 + Math.sin(a.phase) * 0.36;
      } else {
        a.flying.t += dt * 2.6;
        if (a.flying.t >= 1) landArrow();
      }
      drawArchery();
      if (MG && !MG.done) MG.raf = requestAnimationFrame(loop);
    };
    MG.raf = requestAnimationFrame(loop);
  }
  function newArrow() {
    var a = MG.ar;
    a.wind = rnd(-3, 3);
    a.speed = a.speed * (0.92 + Math.random() * 0.2);
    a.phase = Math.random() * Math.PI * 2;
    updateArcheryHud();
  }
  function updateArcheryHud() {
    var a = MG.ar;
    var windTxt = a.wind === 0 ? '바람 없음' : (a.wind > 0 ? '바람 → ' + a.wind : '바람 ← ' + Math.abs(a.wind));
    $('arHud').innerHTML = miniHud([
      '화살 <b>' + Math.min(a.arrow + 1, a.total) + ' / ' + a.total + '</b>',
      windTxt,
      '점수 <b>' + a.scores.reduce(function (x, y) { return x + y; }, 0) + '</b>',
      a.scores.length ? '기록 ' + a.scores.join(' · ') : '첫 발을 노려 보세요'
    ]);
  }
  function drawArchery() {
    var cv = $('arCanvas');
    if (!cv) return;
    var ctx = cv.getContext('2d'), W = cv.width, H = cv.height, a = MG.ar;
    var sky = ctx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, '#7fb2d9'); sky.addColorStop(0.62, '#cfe3ee'); sky.addColorStop(0.63, '#6f9a55'); sky.addColorStop(1, '#4d7340');
    ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = 'rgba(255,255,255,.75)';
    [90, 300, 520].forEach(function (x, i) {
      ctx.beginPath(); ctx.ellipse(x + Math.sin(a.phase * 0.4 + i) * 8, 44 + i * 16, 44, 13, 0, 0, 7); ctx.fill();
    });
    /* 과녁 받침 */
    var tx = a.pos * W, ty = H * 0.46, R = 74;
    ctx.strokeStyle = '#5a4028'; ctx.lineWidth = 9;
    ctx.beginPath(); ctx.moveTo(tx - 34, ty + R + 62); ctx.lineTo(tx, ty + 18); ctx.lineTo(tx + 34, ty + R + 62); ctx.stroke();
    var rings = [['#f5efe0', 1], ['#2b2b33', 0.8], ['#4d80b8', 0.62], ['#c0392b', 0.44], ['#e8c95a', 0.26], ['#c0392b', 0.1]];
    rings.forEach(function (r) {
      ctx.fillStyle = r[0];
      ctx.beginPath(); ctx.arc(tx, ty, R * r[1], 0, 7); ctx.fill();
      ctx.strokeStyle = 'rgba(60,40,20,.35)'; ctx.lineWidth = 1.5; ctx.stroke();
    });
    /* 조준선 */
    ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 2; ctx.setLineDash([6, 7]);
    ctx.beginPath(); ctx.moveTo(W / 2, 18); ctx.lineTo(W / 2, H - 26); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(30,20,10,.75)';
    ctx.font = '700 17px "Hahmlet",serif'; ctx.textAlign = 'center';
    ctx.fillText('조준', W / 2, H - 8);
    /* 날아가는 화살 / 꽂힌 화살 */
    if (a.flying) {
      var t = a.flying.t;
      var ax = W / 2 + (a.flying.hitX - W / 2) * t;
      var ay = H - 18 + (ty + a.flying.hitY - (H - 18)) * t - Math.sin(t * Math.PI) * 46;
      ctx.strokeStyle = '#6b4a2a'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(ax - 26, ay + 14); ctx.lineTo(ax, ay); ctx.stroke();
      ctx.fillStyle = '#c0392b';
      ctx.beginPath(); ctx.moveTo(ax - 26, ay + 14); ctx.lineTo(ax - 38, ay + 6); ctx.lineTo(ax - 34, ay + 20); ctx.fill();
    }
    if (a.stuck) {
      ctx.strokeStyle = '#6b4a2a'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(a.stuck.x - 30, a.stuck.y + 16); ctx.lineTo(a.stuck.x, a.stuck.y); ctx.stroke();
      ctx.fillStyle = '#c0392b';
      ctx.beginPath(); ctx.moveTo(a.stuck.x - 30, a.stuck.y + 16); ctx.lineTo(a.stuck.x - 43, a.stuck.y + 8); ctx.lineTo(a.stuck.x - 39, a.stuck.y + 23); ctx.fill();
    }
  }
  function shootArrow() {
    if (!MG || MG.id !== 'archery' || MG.done) return;
    var a = MG.ar;
    if (a.flying || a.arrow >= a.total) return;
    var cv = $('arCanvas'), W = cv.width, H = cv.height;
    var targetX = a.pos * W;
    var hitX = W / 2 + a.wind * 13 + rnd(-7, 7);
    a.flying = { t: 0, hitX: hitX, hitY: rnd(-16, 16), targetX: targetX, targetY: H * 0.46 };
    sfx.click();
    $('arShoot').disabled = true;
  }
  function landArrow() {
    var a = MG.ar, f = a.flying;
    a.flying = null;
    var dx = f.hitX - f.targetX, dy = f.hitY;
    var dist = Math.sqrt(dx * dx + dy * dy);
    var pts = dist <= 9 ? 20 : (dist <= 22 ? 16 : (dist <= 36 ? 12 : (dist <= 52 ? 8 : (dist <= 74 ? 4 : 0))));
    a.scores.push(pts);
    a.arrow++;
    a.stuck = { x: f.hitX, y: f.targetY + f.hitY };
    var msg = pts === 20 ? '🎯 정중앙! 완벽한 한 발!' : (pts >= 16 ? '훌륭합니다! 중심 가까이 꽂혔어요' :
      (pts >= 12 ? '좋은 한 발입니다' : (pts >= 8 ? '과녁에 맞혔어요' : (pts > 0 ? '겨우 맞혔어요' : '빗나갔습니다… 바람을 보세요'))));
    $('arMsg').textContent = msg + ' (+' + pts + '점)';
    if (pts >= 16) sfx.ok(); else if (pts === 0) sfx.hurt(); else sfx.click();
    updateArcheryHud();
    if (a.arrow >= a.total) {
      var total = a.scores.reduce(function (x, y) { return x + y; }, 0);
      mgTimer(950, function () {
        finishMini(total, '화살 기록 ' + a.scores.join(' · ') + ' — 바람을 읽는 눈이 늘었습니다.');
      });
    } else {
      mgTimer(780, function () {
        if (!MG || MG.done) return;
        a.stuck = null;
        newArrow();
        $('arShoot').disabled = false;
        $('arMsg').textContent = '다음 화살입니다. 바람이 바뀌었어요';
      });
    }
  }

  /* ---- 시장 흥정: 상인과 룬 카드 블랙잭 ----
     중세 시장의 흥정은 카드 한 판으로 정한다. 검·잔·동전·지팡이 문양의
     룬 카드로 21에 가깝게 만들면 물건값이 깎이고 베팅금을 회수한다.
     지면 베팅금을 잃고 정가, 비기면 베팅금만 돌려받는다.
     상인은 17 이상에서 멈추고, 에이스는 1 또는 11, 그림 카드는 10이다. */
  var BJ_SUITS = [
    { id: 'sword', ico: '⚔️', n: '검', red: false },
    { id: 'cup', ico: '🍷', n: '잔', red: true },
    { id: 'coin', ico: '🪙', n: '동전', red: true },
    { id: 'wand', ico: '🪄', n: '지팡이', red: false }
  ];
  var BJ_RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
  var BJ_RUNES = ['ᚠ', 'ᚢ', 'ᚦ', 'ᚨ', 'ᚱ', 'ᚲ', 'ᚷ', 'ᚹ', 'ᚺ', 'ᚾ', 'ᛁ', 'ᛃ', 'ᛇ'];
  var BJ_MAX_BET = 400;
  function bjDeck() {
    var deck = [];
    BJ_SUITS.forEach(function (s) {
      BJ_RANKS.forEach(function (r, i) {
        deck.push({ suit: s, rank: r, rune: BJ_RUNES[i],
          val: r === 'A' ? 11 : (i >= 10 ? 10 : i + 1), ace: r === 'A', face: i >= 10 });
      });
    });
    for (var i = deck.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var tmp = deck[i]; deck[i] = deck[j]; deck[j] = tmp;
    }
    return deck;
  }
  function bjTotal(hand) {
    var sum = 0, aces = 0;
    hand.forEach(function (c) { sum += c.val; if (c.ace) aces++; });
    while (sum > 21 && aces > 0) { sum -= 10; aces--; }
    return { total: sum, soft: aces > 0 && sum <= 21, bust: sum > 21, bj: hand.length === 2 && sum === 21 };
  }
  function bjCardHTML(c, hidden) {
    if (hidden) return '<div class="bj-card back"><span class="bc-suit">ᛟ</span></div>';
    var rankName = c.rank === 'J' ? '시종' : (c.rank === 'Q' ? '기사' : (c.rank === 'K' ? '왕' : (c.rank === 'A' ? '에이스' : '')));
    return '<div class="bj-card' + (c.suit.red ? ' red' : '') + (c.face ? ' face' : '') + '">' +
      '<span class="bc-rank">' + c.rank + '</span><span class="bc-suit-sm">' + c.suit.ico + '</span>' +
      '<span class="bc-suit">' + (c.face ? c.rune : c.suit.ico) + '</span>' +
      '<span class="bc-name">' + c.suit.n + (rankName ? ' ' + rankName : '') + '</span>' +
      '<span class="bc-rune">' + c.rune + '</span></div>';
  }
  function bjDiscountFor(bet, blackjack) {
    var rate = bet >= 320 ? 0.2 : (bet >= 200 ? 0.16 : (bet >= 100 ? 0.12 : (bet >= 50 ? 0.08 : 0.05)));
    if (blackjack) rate = rate * 1.5;
    if (S.origin === 'merchant') rate += 0.03; /* 상인 아빠 흥정 보너스 */
    return Math.min(0.3, Math.round(rate * 100) / 100);
  }
  function bjPractice() {
    return MG.ctx.context === 'practice' || !miniRewardAvail('haggle');
  }
  function startHaggle() {
    MG.haggleRate = 0;
    MG.bj = { bet: 0, deck: [], player: [], dealer: [], phase: 'bet', doubled: false, settled: false };
    renderBjBet();
  }
  function renderBjBet() {
    var g = MG.bj, practice = bjPractice();
    var sense = statView().sense || 0;
    var maxBet = practice ? BJ_MAX_BET : Math.min(BJ_MAX_BET, S.gold);
    var coins = g.bet ? '🪙'.repeat(clamp(Math.ceil(g.bet / 100), 1, 5)) : '·';
    $('miniStage').innerHTML =
      '<div class="bj-table"><div class="bj-merchant"><img src="' + A('npc_merchant.webp') + '" alt="상인">' +
      '<div><b>시장 상인과의 흥정</b><span>“아가씨, 값은 룬 카드로 정합시다. 21에 가깝게 만들면 싸게 드리고 베팅금도 돌려드리지요. 지면 베팅금은 제 몫, 값은 정가입니다.”</span></div></div>' +
      '<div class="bj-line" style="margin:2px 0 0">에이스는 1 또는 11 · 그림 카드는 10 · 상인은 17 이상에서 멈춥니다<br>' +
      '처음 두 장이 21이면 <b>블랙잭</b> — 할인이 1.5배가 됩니다</div></div>' +
      '<div class="bj-betbar"><span>' + (practice ? '연습 동전' : '베팅금') + ' <b>' + fmt(g.bet) + 'G</b></span>' +
      '<span>이기면 할인 <b>-' + Math.round(bjDiscountFor(Math.max(g.bet, 1), false) * 100) + '%</b>' +
      (S.origin === 'merchant' ? ' (상인 아빠 +3%)' : '') + '</span>' +
      '<span class="coins">' + coins + '</span></div>' +
      '<p class="mini-note">' + (practice
        ? '이번 달 보상은 이미 받았어요. 연습 판이라 돈과 할인은 변하지 않습니다.'
        : '소지금 <b>' + fmt(S.gold) + 'G</b> · 베팅은 최대 ' + BJ_MAX_BET + 'G까지. 이기면 베팅금 회수 + 같은 금액을 벌고, 비기면 베팅금만 돌려받습니다.') +
      (sense >= 150 ? '<br><b>감수성의 힌트</b> — 남은 카드 중 높은 카드 비율을 알려 드립니다.' : '') + '</p>' +
      '<div class="bj-chips">' + [10, 50, 100, 200].map(function (v) {
        return '<button class="bj-chip-' + v + '" data-chip="' + v + '"' +
          (g.bet + v > maxBet ? ' disabled' : '') + '>+' + v + 'G</button>';
      }).join('') + '</div>' +
      '<button class="mini-big" id="bjDeal"' + (g.bet > 0 ? '' : ' disabled') + '>🃏 ' + fmt(g.bet) + 'G 걸고 카드 받기</button>' +
      '<button class="mini-sub-btn" id="bjClear">베팅 초기화</button>';
    Array.prototype.forEach.call(document.querySelectorAll('[data-chip]'), function (btn) {
      btn.addEventListener('click', function () {
        g.bet += +btn.getAttribute('data-chip');
        sfx.coin();
        renderBjBet();
      });
    });
    $('bjClear').addEventListener('click', function () { g.bet = 0; renderBjBet(); });
    if (g.bet > 0) $('bjDeal').addEventListener('click', bjDeal);
  }
  function bjDeal() {
    var g = MG.bj;
    if (g.bet <= 0) return;
    if (!bjPractice()) {
      if (S.gold < g.bet) { toast('소지금이 부족합니다'); return; }
      S.gold -= g.bet;
      save(); renderAll();
    }
    g.deck = bjDeck();
    g.player = [g.deck.pop(), g.deck.pop()];
    g.dealer = [g.deck.pop(), g.deck.pop()];
    g.phase = 'player';
    sfx.click();
    var p = bjTotal(g.player), d = bjTotal(g.dealer);
    if (p.bj || d.bj) {
      renderBj(p.bj && d.bj ? '둘 다 블랙잭…!' : (p.bj ? '블랙잭! 처음 두 장이 21입니다!' : '상인의 블랙잭…!'), true);
      mgTimer(1250, function () { bjSettle(); });
      return;
    }
    renderBj('상인의 첫 카드는 ' + g.dealer[0].suit.n + ' ' + g.dealer[0].rank + '입니다. 히트할까요, 스탠드할까요?');
  }
  function bjHint() {
    if ((statView().sense || 0) < 150) return '';
    var g = MG.bj;
    var high = g.deck.filter(function (c) { return c.val >= 10; }).length;
    return '남은 10짜리 카드 약 ' + Math.round(high / Math.max(1, g.deck.length) * 100) + '%';
  }
  function renderBj(line, reveal) {
    var g = MG.bj;
    var p = bjTotal(g.player);
    var dAll = bjTotal(g.dealer);
    var pCls = p.bust ? ' bust' : (p.bj ? ' bj' : '');
    var dCls = reveal && dAll.bust ? ' bust' : (reveal && dAll.bj ? ' bj' : '');
    var pTxt = p.bj ? '블랙잭 21' : (p.bust ? p.total + ' 버스트' : (p.soft ? p.total + ' (소프트)' : String(p.total)));
    var dTxt = reveal ? (dAll.bj ? '블랙잭 21' : (dAll.bust ? dAll.total + ' 버스트' : String(dAll.total)))
      : bjTotal([g.dealer[0]]).total + ' + ?';
    var canAct = g.phase === 'player';
    var canDouble = canAct && g.player.length === 2 && !g.doubled &&
      (bjPractice() || S.gold >= g.bet);
    var canSurrender = canAct && g.player.length === 2;
    $('miniStage').innerHTML =
      miniHud(['베팅금 <b>' + fmt(g.bet) + 'G</b>' + (g.doubled ? ' (두 배)' : ''),
        '이기면 할인 <b>-' + Math.round(bjDiscountFor(g.bet, false) * 100) + '%</b>',
        bjPractice() ? '연습 판' : '소지금 <b>' + fmt(S.gold) + 'G</b>',
        bjHint() || '21 넘으면 버스트 패배']) +
      '<div class="bj-table">' +
      '<div class="bj-side"><div class="bj-who">🧔 <b>상인 (딜러)</b><span class="bj-total' + dCls + '">' + dTxt + '</span></div>' +
      '<div class="bj-hand">' + g.dealer.map(function (c, i) { return bjCardHTML(c, !reveal && i === 1); }).join('') + '</div></div>' +
      '<div class="bj-side"><div class="bj-who">👧 <b>' + esc(S.name) + '</b><span class="bj-total' + pCls + '">' + pTxt + '</span></div>' +
      '<div class="bj-hand">' + g.player.map(function (c) { return bjCardHTML(c, false); }).join('') + '</div></div>' +
      '<div class="bj-line">' + esc(line || '') + '</div></div>' +
      (canAct
        ? '<div class="bj-acts">' +
          '<button id="bjHit">🂡 히트 (카드 받기)</button>' +
          '<button id="bjStand" class="alt">✋ 스탠드 (멈추기)</button>' +
          '<button id="bjDouble" class="alt"' + (canDouble ? '' : ' disabled') + '>⚖️ 더블 다운<small style="display:block;font-size:10px;font-weight:400">베팅 2배 · 한 장만 받기</small></button>' +
          '<button id="bjSurrender" class="alt"' + (canSurrender ? '' : ' disabled') + '>🏳️ 항복<small style="display:block;font-size:10px;font-weight:400">베팅금 절반 돌려받기</small></button></div>'
        : '');
    if (canAct) {
      $('bjHit').addEventListener('click', bjHit);
      $('bjStand').addEventListener('click', bjStand);
      if (canDouble) $('bjDouble').addEventListener('click', bjDouble);
      if (canSurrender) $('bjSurrender').addEventListener('click', bjSurrender);
    }
  }
  function bjHit() {
    var g = MG.bj;
    if (g.phase !== 'player') return;
    g.player.push(g.deck.pop());
    sfx.click();
    var p = bjTotal(g.player);
    if (p.bust) {
      g.phase = 'done';
      renderBj('21을 넘었습니다. 버스트 패배…', true);
      mgTimer(1250, function () { bjSettle('bust'); });
    } else if (p.total === 21) {
      renderBj('21! 상인의 차례입니다.');
      mgTimer(850, bjDealerTurn);
    } else {
      renderBj(p.total + '입니다. 히트할까요, 스탠드할까요?');
    }
  }
  function bjStand() {
    if (MG.bj.phase !== 'player') return;
    sfx.click();
    bjDealerTurn();
  }
  function bjDouble() {
    var g = MG.bj;
    if (g.phase !== 'player' || g.player.length !== 2) return;
    if (!bjPractice()) {
      if (S.gold < g.bet) { toast('더블 다운할 소지금이 부족합니다'); return; }
      S.gold -= g.bet;
      save(); renderAll();
    }
    g.bet *= 2;
    g.doubled = true;
    g.player.push(g.deck.pop());
    sfx.coin();
    var p = bjTotal(g.player);
    if (p.bust) {
      g.phase = 'done';
      renderBj('더블 다운 후 21을 넘었습니다…!', true);
      mgTimer(1250, function () { bjSettle('bust'); });
    } else {
      renderBj('더블 다운! 베팅금 ' + fmt(g.bet) + 'G, ' + p.total + '에서 상인의 차례입니다.');
      mgTimer(900, bjDealerTurn);
    }
  }
  function bjSurrender() {
    var g = MG.bj;
    if (g.phase !== 'player' || g.player.length !== 2) return;
    g.phase = 'done';
    renderBj('상인이 어깨를 으쓱했다. "현명한 물러섬입니다."', true);
    mgTimer(1100, function () { bjSettle('surrender'); });
  }
  function bjDealerTurn() {
    var g = MG.bj;
    if (g.phase === 'done' || g.phase === 'settled') return;
    g.phase = 'dealer';
    renderBj('상인이 뒤집힌 카드를 공개했다. 17 이상이면 멈춥니다.', true);
    var step = function () {
      if (!MG || MG.done) return;
      var d = bjTotal(g.dealer);
      if (d.total < 17) {
        g.dealer.push(g.deck.pop());
        sfx.click();
        renderBj('상인이 ' + d.total + '에서 카드를 한 장 더 받았다.', true);
        mgTimer(800, step);
      } else {
        renderBj('상인이 ' + d.total + '에서 멈췄습니다.', true);
        mgTimer(750, function () { bjSettle(); });
      }
    };
    mgTimer(850, step);
  }
  function bjSettle(force) {
    var g = MG.bj;
    if (!g || g.settled) return;
    g.settled = true;
    g.phase = 'settled';
    var p = bjTotal(g.player), d = bjTotal(g.dealer);
    var practice = bjPractice();
    var outcome, title, score, payout, rate = 0, detail;
    if (force === 'surrender') {
      outcome = 'surrender'; title = '항복';
      payout = Math.floor(g.bet / 2);
      score = 38;
      detail = '항복해 베팅금 절반을 돌려받았습니다. 값은 정가입니다.';
    } else if (p.bj && d.bj) {
      outcome = 'push'; title = '무승부';
      payout = g.bet; score = 62;
      detail = '둘 다 블랙잭이라 비겼습니다. 베팅금만 돌려받습니다.';
    } else if (p.bj) {
      outcome = 'blackjack'; title = '블랙잭 승리!';
      payout = g.bet + Math.round(g.bet * 1.5);
      rate = bjDiscountFor(g.bet, true);
      score = 96;
      detail = '처음 두 장이 21, 블랙잭입니다! 상인이 혀를 내둘렀다.';
    } else if (d.bj) {
      outcome = 'lose'; title = '패배';
      payout = 0; score = 24;
      detail = '상인의 블랙잭에 졌습니다. 베팅금을 잃고 값은 정가입니다.';
    } else if (p.bust) {
      outcome = 'bust'; title = '버스트 패배';
      payout = 0; score = 18;
      detail = '21을 넘어 버스트로 졌습니다. 베팅금을 잃고 값은 정가입니다.';
    } else if (d.bust) {
      outcome = 'win'; title = '승리!';
      payout = g.bet * 2;
      rate = bjDiscountFor(g.bet, false);
      score = 84;
      detail = '상인이 21을 넘었습니다. 흥정 승리!';
    } else if (p.total > d.total) {
      outcome = 'win'; title = '승리!';
      payout = g.bet * 2;
      rate = bjDiscountFor(g.bet, false);
      score = clamp(78 + (p.total - d.total) * 2, 0, 94);
      detail = p.total + ' 대 ' + d.total + '으로 이겼습니다. 흥정 승리!';
    } else if (p.total < d.total) {
      outcome = 'lose'; title = '패배';
      payout = 0; score = 30;
      detail = p.total + ' 대 ' + d.total + '으로 졌습니다. 베팅금을 잃고 값은 정가입니다.';
    } else {
      outcome = 'push'; title = '무승부';
      payout = g.bet; score = 56;
      detail = p.total + ' 대 ' + d.total + '으로 비겼습니다. 베팅금만 돌려받고 값은 정가입니다.';
    }
    var net = payout - g.bet;
    if (!practice) {
      S.gold += payout;
      MG.haggleRate = rate;
      save(); renderAll();
    } else {
      MG.haggleRate = 0;
    }
    MG.haggleOutcome = outcome;
    var rateTxt = practice ? '연습 판 (할인 변동 없음)'
      : (rate > 0 ? '-' + Math.round(rate * 100) + '% 할인' : '정가 (할인 없음)');
    var resultHTML =
      '<div class="bj-result"><div class="br-t">' + (outcome === 'win' || outcome === 'blackjack' ? '🏆 ' : '') + title + '</div>' +
      '<div class="br-row"><span>내 패 / 상인 패</span><b>' + p.total + (p.bj ? ' (블랙잭)' : '') + ' / ' + d.total + (d.bj ? ' (블랙잭)' : '') + '</b></div>' +
      '<div class="br-row"><span>베팅금</span><b>' + fmt(g.bet) + 'G</b></div>' +
      '<div class="br-row"><span>돌려받은 돈</span><b>' + fmt(payout) + 'G</b></div>' +
      '<div class="br-row"><span>순이익 / 손실</span><b class="' + (net > 0 ? 'pos' : (net < 0 ? 'neg' : '')) + '">' +
      (net > 0 ? '+' : '') + fmt(net) + 'G</b></div>' +
      '<div class="br-row"><span>이번 달 상점 할인율</span><b>' + rateTxt + '</b></div>' +
      (S.origin === 'merchant' && rate > 0 ? '<div class="br-row"><span>상인 아빠 흥정 보너스</span><b>+3% 포함</b></div>' : '') +
      '<div class="br-row"><span>남은 돈</span><b>' + fmt(S.gold) + 'G</b></div></div>' +
      '<button class="mini-big" id="bjResultOk" style="margin-top:11px">결과 확인</button>';
    renderBj(detail, true);
    var stage = $('miniStage');
    stage.innerHTML += resultHTML;
    if (outcome === 'win' || outcome === 'blackjack') sfx.coin();
    else if (outcome === 'lose' || outcome === 'bust') sfx.hurt();
    else sfx.ok();
    $('bjResultOk').addEventListener('click', function () {
      finishMini(score, '룬 카드 블랙잭 ' + title + ' · ' + detail +
        ' 베팅 ' + fmt(g.bet) + 'G, 회수 ' + fmt(payout) + 'G, 할인율 ' + rateTxt + ', 남은 돈 ' + fmt(S.gold) + 'G.');
    });
  }
  /* 판 도중 닫으면 항복으로 처리해 베팅금 절반을 돌려준다 (카드 보고 도망 방지) */
  function bjForfeitIfNeeded() {
    if (!MG || MG.id !== 'haggle' || !MG.bj) return;
    var g = MG.bj;
    if (g.settled || g.phase === 'bet' || !g.bet) return;
    if (!bjPractice()) {
      var back = Math.floor(g.bet / 2);
      S.gold += back;
      fun().mini.rewardMonth.haggle = curMonthKey();
      funLog('미니게임', '시장 흥정 블랙잭을 도중에 그만둬 항복 처리됐다. 베팅금 절반 ' + fmt(back) + 'G 회수.');
      toast('항복 처리 · 베팅금 절반 ' + fmt(back) + 'G를 돌려받았습니다');
      save();
    }
    g.settled = true;
  }

  /* ---- 룬 외우기: 순서 기억 ---- */
  var RUNES = [
    { s: 'ᚠ', n: '불' }, { s: 'ᚢ', n: '물' }, { s: 'ᚦ', n: '바람' },
    { s: 'ᚨ', n: '별' }, { s: 'ᚱ', n: '달' }, { s: 'ᚲ', n: '꽃' }
  ];
  function startRune() {
    MG.rn = { round: 0, rounds: 3, score: 0, seq: [], idx: 0, showing: false };
    renderRune();
    mgTimer(650, runeRound);
  }
  function renderRune(msg) {
    var g = MG.rn;
    $('miniStage').innerHTML =
      miniHud(['라운드 <b>' + Math.min(g.round + 1, g.rounds) + ' / ' + g.rounds + '</b>',
        '점수 <b>' + g.score + '</b>', g.showing ? '잘 보세요…' : '순서대로 누르세요']) +
      '<div class="rune-grid">' + RUNES.map(function (r, i) {
        return '<button class="rune-btn" data-rune="' + i + '">' + r.s + '<small>' + r.n + '</small></button>';
      }).join('') + '</div>' +
      '<div class="mini-msg" id="rnMsg">' + esc(msg || '룬이 빛나는 순서를 외우세요') + '</div>';
    Array.prototype.forEach.call(document.querySelectorAll('[data-rune]'), function (btn) {
      btn.addEventListener('click', function () { runeTap(+btn.getAttribute('data-rune'), btn); });
    });
  }
  function runeBtn(i) { return document.querySelector('[data-rune="' + i + '"]'); }
  function runeRound() {
    if (!MG || MG.done) return;
    var g = MG.rn;
    var len = 3 + g.round + (S.age >= 16 ? 2 : (S.age >= 13 ? 1 : 0));
    g.seq = [];
    for (var i = 0; i < len; i++) {
      var n = rnd(0, 5);
      if (i > 0 && n === g.seq[i - 1]) n = (n + rnd(1, 5)) % 6;
      g.seq.push(n);
    }
    g.idx = 0;
    g.showing = true;
    renderRune('라운드 ' + (g.round + 1) + ' · 룬 ' + len + '개를 외우세요');
    var gap = clamp(720 - (statView().int || 0) * 0.55, 430, 720);
    g.seq.forEach(function (n, i) {
      mgTimer(420 + i * gap, function () {
        var b = runeBtn(n);
        if (b) { b.classList.add('lit'); sfx.click(); }
        mgTimer(gap * 0.62, function () { if (b) b.classList.remove('lit'); });
      });
    });
    mgTimer(420 + len * gap + 160, function () {
      if (!MG || MG.done) return;
      g.showing = false;
      renderRune('이제 같은 순서로 눌러 보세요 (' + len + '개)');
    });
  }
  function runeTap(n, btn) {
    var g = MG.rn;
    if (g.showing || MG.done) return;
    if (n === g.seq[g.idx]) {
      btn.classList.add('good');
      sfx.ok();
      g.idx++;
      g.score += 6;
      mgTimer(240, function () { btn.classList.remove('good'); });
      if (g.idx >= g.seq.length) {
        g.score += 12;
        g.round++;
        if (g.round >= g.rounds) {
          mgTimer(650, function () {
            finishMini(clamp(g.score, 0, 100), '세 라운드를 모두 외워 냈습니다. 주문의 흐름이 손에 익었어요.');
          });
          $('rnMsg').textContent = '전부 맞혔습니다!';
        } else {
          $('rnMsg').textContent = '맞혔습니다! 다음 라운드는 더 길어져요';
          mgTimer(950, runeRound);
        }
      } else {
        $('rnMsg').textContent = g.idx + ' / ' + g.seq.length + ' …좋아요, 계속하세요';
      }
    } else {
      btn.classList.add('bad');
      sfx.hurt();
      g.round++;
      $('rnMsg').textContent = '틀렸습니다… 이 라운드는 여기까지예요';
      if (g.round >= g.rounds) {
        mgTimer(900, function () {
          finishMini(clamp(g.score, 0, 100), '룬의 순서를 끝까지 외우지는 못했지만, 감각은 늘었습니다.');
        });
      } else {
        mgTimer(1100, runeRound);
      }
    }
  }

  /* ---- 검술 대련: 방향 막기 + 반격 타이밍 ---- */
  function startSword() {
    var str = statView().str || 0;
    MG.sw = {
      turn: 0, turns: 8, score: 0, hearts: 3, combo: 0, state: 'wait',
      windowMs: clamp(1500 - (S.age - 10) * 55 + str * 0.9, 780, 1750), dir: null, t0: 0
    };
    renderSword('상대가 자세를 잡습니다…');
    mgTimer(900, swordAttack);
  }
  function swordFoe() {
    if (MG.ctx.rival === 'kailyn') return { ico: '🗡️', n: '카일린' };
    if (MG.ctx.rival === 'lea') return { ico: '🌹', n: '레아' };
    if (MG.ctx.rival === 'luna') return { ico: '🔮', n: '루나' };
    return { ico: '🥋', n: '병영 교관' };
  }
  function renderSword(msg) {
    var g = MG.sw, foe = swordFoe();
    $('miniStage').innerHTML =
      miniHud(['공방 <b>' + Math.min(g.turn + 1, g.turns) + ' / ' + g.turns + '</b>',
        '점수 <b>' + g.score + '</b>', '콤보 <b>' + g.combo + '</b>']) +
      '<div class="duel-stage"><div class="duel-hearts">' + '❤️'.repeat(Math.max(0, g.hearts)) + '🤍'.repeat(Math.max(0, 3 - g.hearts)) + '</div>' +
      '<div class="duel-foe" id="swFoe">' + foe.ico + '</div>' +
      '<div class="duel-tell" id="swTell">' + esc(msg || '') + '</div>' +
      '<div style="font-size:11px;color:#cdbb9c">' + foe.n + '의 공격을 읽으세요</div></div>' +
      '<div class="duel-btns">' +
      '<button data-block="l">◀ 왼쪽 막기</button>' +
      '<button data-block="u">▲ 위 막기</button>' +
      '<button data-block="r">오른쪽 막기 ▶</button></div>' +
      '<button class="mini-big" id="swCounter" style="margin-top:9px" disabled>⚔️ 반격!</button>';
    Array.prototype.forEach.call(document.querySelectorAll('[data-block]'), function (btn) {
      btn.addEventListener('click', function () { swordBlock(btn.getAttribute('data-block')); });
    });
    $('swCounter').addEventListener('click', swordCounter);
  }
  function swordAttack() {
    if (!MG || MG.done) return;
    var g = MG.sw;
    if (g.turn >= g.turns || g.hearts <= 0) { swordEnd(); return; }
    g.state = 'windup';
    g.dir = pick(['l', 'u', 'r']);
    var foe = $('swFoe'), tell = $('swTell');
    var names = { l: '왼쪽으로 몸을 기울입니다!', u: '검을 높이 듭니다!', r: '오른쪽으로 파고듭니다!' };
    if (foe) foe.className = 'duel-foe wind-' + g.dir;
    if (tell) tell.textContent = names[g.dir];
    g.t0 = Date.now();
    g.deadline = setTimeout(function () {
      if (!MG || MG.done || g.state !== 'windup') return;
      swordHit('늦었습니다! 공격을 맞았어요');
    }, g.windowMs);
    MG.timers.push(g.deadline);
  }
  function swordBlock(dir) {
    var g = MG.sw;
    if (!MG || MG.done || g.state !== 'windup') return;
    clearTimeout(g.deadline);
    if (dir === g.dir) {
      var react = Date.now() - g.t0;
      g.state = 'counter';
      g.combo++;
      var pts = react < g.windowMs * 0.4 ? 9 : (react < g.windowMs * 0.7 ? 7 : 5);
      g.score += pts;
      var foe = $('swFoe'), tell = $('swTell');
      if (foe) foe.className = 'duel-foe';
      if (tell) tell.textContent = '막았습니다! 지금 반격하세요!';
      var btn = $('swCounter');
      if (btn) btn.disabled = false;
      sfx.ok();
      g.counterT0 = Date.now();
      g.deadline = setTimeout(function () {
        if (!MG || MG.done || g.state !== 'counter') return;
        swordNext('반격 기회를 놓쳤습니다');
      }, 950);
      MG.timers.push(g.deadline);
    } else {
      swordHit('방향이 틀렸습니다!');
    }
  }
  function swordCounter() {
    var g = MG.sw;
    if (!MG || MG.done || g.state !== 'counter') return;
    clearTimeout(g.deadline);
    var dt = Date.now() - g.counterT0;
    var pts = dt < 320 ? 6 : (dt < 620 ? 4 : 2);
    g.score += pts + Math.min(3, g.combo - 1);
    var foe = $('swFoe');
    if (foe) foe.className = 'duel-foe hurt';
    sfx.fanfare();
    swordNext('반격 성공! +' + pts + '점');
  }
  function swordHit(msg) {
    var g = MG.sw;
    g.hearts--;
    g.combo = 0;
    var foe = $('swFoe');
    if (foe) foe.className = 'duel-foe hit';
    sfx.hurt();
    swordNext(msg + ' (남은 체력 ' + Math.max(0, g.hearts) + ')');
  }
  function swordNext(msg) {
    var g = MG.sw;
    g.state = 'wait';
    g.turn++;
    var tell = $('swTell');
    if (tell) tell.textContent = msg;
    var btn = $('swCounter');
    if (btn) btn.disabled = true;
    /* HUD 갱신 */
    mgTimer(820, function () {
      if (!MG || MG.done) return;
      renderSword(g.turn >= g.turns || g.hearts <= 0 ? '대련이 끝났습니다' : '다음 공격이 옵니다…');
      mgTimer(620, swordAttack);
    });
  }
  function swordEnd() {
    var g = MG.sw;
    var bonus = g.hearts * 6;
    var total = clamp(g.score + bonus, 0, 100);
    finishMini(total, g.hearts > 0
      ? '여덟 번의 공방을 버텨 냈습니다. 남은 체력 보너스 +' + bonus + '점.'
      : '쓰러졌지만 끝까지 검을 놓지 않았습니다.');
  }

  /* ---- 요리 대결: 순서 기억 + 불 조절 ---- */
  var INGREDIENTS = [
    { id: 'egg', ico: '🥚', n: '달걀' }, { id: 'milk', ico: '🥛', n: '우유' },
    { id: 'flour', ico: '🌾', n: '밀가루' }, { id: 'berry', ico: '🍓', n: '딸기' },
    { id: 'honey', ico: '🍯', n: '꿀' }, { id: 'butter', ico: '🧈', n: '버터' },
    { id: 'herb', ico: '🌿', n: '허브' }, { id: 'cheese', ico: '🧀', n: '치즈' }
  ];
  var RECIPES = [
    { n: '딸기 케이크', seq: ['flour', 'egg', 'milk', 'butter', 'berry'] },
    { n: '꿀 허브 빵', seq: ['flour', 'milk', 'honey', 'herb', 'butter'] },
    { n: '치즈 오믈렛', seq: ['egg', 'milk', 'cheese', 'herb', 'butter'] },
    { n: '베리 푸딩', seq: ['milk', 'egg', 'honey', 'berry', 'flour'] }
  ];
  function ingOf(id) { return INGREDIENTS.filter(function (x) { return x.id === id; })[0]; }
  function startCooking() {
    var recipe = pick(RECIPES);
    var sense = statView().sense || 0;
    MG.ck = { recipe: recipe, idx: 0, mistakes: 0, score: 0, phase: 'show',
      showMs: clamp(3400 + sense * 6, 3400, 5600), heatPos: 0, heatDir: 1, heatZone: [0.42, 0.62] };
    renderCooking(true);
    mgTimer(MG.ck.showMs, function () {
      if (!MG || MG.done) return;
      MG.ck.phase = 'pick';
      renderCooking(false);
    });
  }
  function renderCooking(showRecipe) {
    var g = MG.ck;
    var shuffled = INGREDIENTS.slice();
    for (var i = shuffled.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var tmp = shuffled[i]; shuffled[i] = shuffled[j]; shuffled[j] = tmp;
    }
    if (!showRecipe && g.shuffled) shuffled = g.shuffled;
    if (showRecipe) g.shuffled = shuffled;
    $('miniStage').innerHTML =
      miniHud(['요리 <b>' + g.recipe.n + '</b>', '넣은 재료 <b>' + g.idx + ' / ' + g.recipe.seq.length + '</b>',
        '실수 <b>' + g.mistakes + '</b>']) +
      '<div class="cook-recipe">' + g.recipe.seq.map(function (id, i) {
        var ing = ingOf(id);
        var cls = i < g.idx ? 'done' : (showRecipe ? 'on' : '');
        return '<div class="cook-step ' + cls + '">' + (showRecipe || i < g.idx ? ing.ico : '？') +
          '<small>' + (showRecipe || i < g.idx ? ing.n : (i + 1) + '번째') + '</small></div>';
      }).join('') + '</div>' +
      '<div class="mini-msg" id="ckMsg">' + (showRecipe ? '레시피 순서를 외우세요!' : '재료를 순서대로 눌러 넣으세요') + '</div>' +
      '<div class="cook-grid">' + shuffled.map(function (ing) {
        return '<button class="cook-btn" data-ing="' + ing.id + '"' + (showRecipe ? ' disabled' : '') + '>' +
          ing.ico + '<small>' + ing.n + '</small></button>';
      }).join('') + '</div>' +
      '<div id="ckHeat"></div>';
    Array.prototype.forEach.call(document.querySelectorAll('[data-ing]'), function (btn) {
      btn.addEventListener('click', function () { cookPick(btn.getAttribute('data-ing'), btn); });
    });
  }
  function cookPick(id, btn) {
    var g = MG.ck;
    if (g.phase !== 'pick' || MG.done) return;
    if (id === g.recipe.seq[g.idx]) {
      btn.classList.add('good');
      sfx.ok();
      g.idx++;
      g.score += 13;
      renderCooking(false);
      if (g.idx >= g.recipe.seq.length) {
        g.phase = 'heat';
        cookHeat();
      } else {
        $('ckMsg').textContent = '좋아요! 다음 재료는 무엇이었죠?';
      }
    } else {
      btn.classList.add('bad');
      sfx.hurt();
      g.mistakes++;
      g.score = Math.max(0, g.score - 5);
      $('ckMsg').textContent = '앗, 순서가 틀렸어요. 다시 떠올려 보세요 (실수 ' + g.mistakes + ')';
      mgTimer(450, function () { btn.classList.remove('bad'); });
    }
  }
  function cookHeat() {
    var g = MG.ck;
    var zoneW = clamp(0.24 - (S.age - 10) * 0.008, 0.15, 0.24);
    var zoneStart = 0.34 + Math.random() * 0.3;
    g.heatZone = [zoneStart, zoneStart + zoneW];
    g.heatPos = 0;
    g.heatDir = 1;
    g.heatSpeed = 0.55 + (S.age - 10) * 0.035;
    $('ckMsg').textContent = '마지막 불 조절! 초록 구간에서 멈추세요';
    $('ckHeat').innerHTML =
      '<div class="heat-wrap"><div class="heat-bar">' +
      '<div class="heat-zone" style="left:' + (g.heatZone[0] * 100) + '%;width:' + (zoneW * 100) + '%"></div>' +
      '<div class="heat-needle" id="ckNeedle" style="left:0%"></div></div></div>' +
      '<button class="mini-big" id="ckStop" style="margin-top:10px">🔥 지금 불을 줄이기</button>';
    var last = performance.now();
    var loop = function (now) {
      if (!MG || MG.done || g.phase !== 'heat') return;
      var dt = Math.min(0.05, (now - last) / 1000 || 0.016);
      last = now;
      g.heatPos += g.heatDir * g.heatSpeed * dt;
      if (g.heatPos >= 1) { g.heatPos = 1; g.heatDir = -1; }
      if (g.heatPos <= 0) { g.heatPos = 0; g.heatDir = 1; }
      var nd = $('ckNeedle');
      if (nd) nd.style.left = (g.heatPos * 100) + '%';
      MG.raf = requestAnimationFrame(loop);
    };
    MG.raf = requestAnimationFrame(loop);
    $('ckStop').addEventListener('click', function () {
      if (g.phase !== 'heat') return;
      g.phase = 'done';
      if (MG.raf) cancelAnimationFrame(MG.raf);
      var center = (g.heatZone[0] + g.heatZone[1]) / 2;
      var dist = Math.abs(g.heatPos - center);
      var pts = dist <= zoneW * 0.22 ? 35 : (g.heatPos >= g.heatZone[0] && g.heatPos <= g.heatZone[1] ? 26 :
        (dist <= zoneW ? 14 : 5));
      g.score += pts;
      var msg = pts === 35 ? '완벽한 불 조절! 황금빛으로 익었습니다' :
        (pts === 26 ? '좋은 불 조절입니다' : (pts === 14 ? '조금 아쉬운 불 조절' : '타거나 설익었습니다…'));
      $('ckMsg').textContent = msg + ' (+' + pts + '점)';
      if (pts >= 26) sfx.fanfare(); else sfx.hurt();
      mgTimer(1000, function () {
        finishMini(clamp(g.score, 0, 100),
          g.recipe.n + ' 완성 · 재료 실수 ' + g.mistakes + '회. 심사위원들이 접시를 비웠습니다.');
      });
    });
  }

  /* ---------------- 사건 큐 · 진행 연결 ---------------- */
  var funPumpTimer = 0;
  function funBlocked() {
    if (!S || S.ended) return true;
    if (batch) return true;
    /* 1분 오프닝이 서 있는 동안, 그리고 오프닝 직후 갈림길을 고르는 동안에는
       초반 카드(목표 선택 등)를 띄우지 않는다 — 오프닝이 걷히는 순간 잠깐 비쳐 보이던 원인 */
    var eo = $('ehOpen');
    if (eo && !eo.hidden) return true;
    try { if (window.EARLY && EARLY.blockCards && EARLY.blockCards()) return true; } catch (e3) {}
    var ids = ['sheetWrap', 'sceneLayer', 'mapLayer', 'townLayer', 'outLayer', 'battleLayer',
      'titleLayer', 'introLayer', 'endingLayer', 'chatLayer', 'miniLayer', 'campLayer', 'inLayer', 'ehOpen'];
    for (var i = 0; i < ids.length; i++) {
      var el = $(ids[i]);
      if (el && !el.hidden) return true;
    }
    var dlg = $('dialog');
    if (dlg && !dlg.hidden) return true;
    if (festivalDue()) return true;
    return false;
  }
  function pumpFun() {
    if (funBlocked()) return;
    var f = fun();
    if (!f.pending.length) return;
    /* 2026-12-16 (사용자 확정) — 이번 달 사건은 화면을 덮는 자동 팝업을 하지 않는다.
       메인 화면의 작은 알림 칩(🎲 이번 달 사건 · 열기)을 눌렀을 때만 열리므로,
       여기서는 사건을 건너뛰고 뒤에 줄 서 있는 필수 소식(생일·라이벌·목표)을 먼저 처리한다. */
    var item = null;
    for (var i = 0; i < f.pending.length; i++) {
      if (f.pending[i] && f.pending[i].type === 'event') continue;
      item = f.pending[i];
      break;
    }
    if (!item) return;
    var drop = function () {
      f.pending = f.pending.filter(function (x) { return x !== item; });
    };
    if (item.type === 'goalPick') {
      /* 2026-12-16 — 나이대가 바뀌어도 목표 시트를 화면에 자동으로 띄우지 않는다(사용자 지시).
         메인 화면의 1줄 목표 칩(🎯 목표 정하기)을 눌렀을 때만 연다. */
      drop();
      return;
    }
    if (item.type === 'goalDone') {
      drop();
      openGoalDone();
      return;
    }
    if (item.type === 'rival') {
      drop();
      rivalEncounter();
      return;
    }
    if (item.type === 'birthday') {
      drop();
      openBirthday();
      return;
    }
    drop();
  }
  function pumpFunSoon() {
    if (funPumpTimer) clearTimeout(funPumpTimer);
    funPumpTimer = setTimeout(function () { funPumpTimer = 0; pumpFun(); }, 650);
  }
  /* ---------------- 이번 달 사건: 계절마다 한 번 · 그 달만 ----------------
     2026-12-16 (사용자 확정)
     - 매달이 아니라 계절마다 한 번(3·6·9·12월)만 찾아온다.
     - 화면을 덮던 자동 팝업을 없애고, 메인 화면의 작은 알림 칩으로만 연다.
     - 그 달에 열지 않고 넘어가면 다음 달로 끌고 가지 않는다(숙제처럼 쌓이지 않게). */
  var EVENT_MONTHS = [3, 6, 9, 12];
  function isEventMonth() { return !!S && EVENT_MONTHS.indexOf(S.month) >= 0; }
  function expireFunEvents() {
    var f = fun();
    var keep = 'm' + curMonthKey();
    var before = f.pending.length;
    f.pending = f.pending.filter(function (p) {
      return !(p && p.type === 'event' && p.key !== keep);
    });
    return before !== f.pending.length;
  }
  function funBootstrap(isNew) {
    if (!S || S.ended) return;
    var f = fun();
    var ch = chapterOf(S.age);
    if (!f.goal && f.goalPickChapter !== ch) {
      queueFun({ type: 'goalPick', key: 'ch' + ch });
    }
    expireFunEvents();   /* 지난 계절 사건은 이번 달로 끌고 오지 않는다 */
    if (isNew) {
      f.lastEventKey = curMonthKey();
    } else if (!f.lastEventKey && S.slot === 0 && S.turns > 0 && isEventMonth()) {
      /* 기존 세이브로 돌아온 경우, 사건이 있는 달이면 이번 달 사건 칩이 뜬다 */
      f.lastEventKey = curMonthKey();
      queueFun({ type: 'event', key: 'm' + curMonthKey() });
    }
    save();
    pumpFunSoon();
  }
  /* advance() 끝에서 호출: 달이 바뀌면 사건을 예약하고 목표를 점검한다 */
  function funOnAdvance(prevAge, prevMonth) {
    if (!S || S.ended) return;
    var f = fun();
    checkGoal();
    var monthChanged = (S.age !== prevAge || S.month !== prevMonth);
    if (!monthChanged) return;
    expireFunEvents();   /* 지난 계절 사건은 이번 달로 끌고 오지 않는다 */
    if (S.age !== prevAge && (S.age === 13 || S.age === 16)) {
      finalizeGoal(S.age === 13 ? 0 : 1);
      queueFun({ type: 'goalPick', key: 'ch' + chapterOf(S.age) });
    }
    if (isEventMonth() && f.lastEventKey !== curMonthKey()) {
      f.lastEventKey = curMonthKey();
      queueFun({ type: 'event', key: 'm' + curMonthKey() });
    }
    save();
    pumpFunSoon();
  }
  function funPendingNote() {
    var f = fun();
    if (!f.pending.length) return '';
    var kinds = [];
    f.pending.forEach(function (p) {
      if (p.type === 'goalPick') return;   /* 2026-12-16 — 목표 선택은 메인 1줄 칩이 맡는다 */
      var k = p.type === 'event' ? '이번 달 사건' :
        (p.type === 'rival' ? '라이벌 조우' : (p.type === 'birthday' ? '생일' : '목표 달성 소식'));
      if (kinds.indexOf(k) < 0) kinds.push(k);
    });
    return kinds.join(' · ');
  }

  /* ---------------- 빠른 진행: 편성 프리셋 ---------------- */
  function bestJobSpec() {
    var best = null;
    JOBS.forEach(function (j) {
      if (j.night || reqProblem('job', j)) return;
      if (!best || j.pay[1] > best.pay[1]) best = j;
    });
    return best ? specOf('job', best.id) : specOf('rest', 'rest');
  }
  function goalClassSpec() {
    var p = goalProgress();
    if (p) {
      for (var i = 0; i < p.t.classes.length; i++) {
        var c = actDef('class', p.t.classes[i]);
        if (c && !reqProblem('class', c)) return specOf('class', c.id);
      }
    }
    var v = statView();
    var order = [['grace', 'etiquette'], ['int', 'magic'], ['str', 'sword'], ['art', 'art'], ['charm', 'dance']];
    order.sort(function (a, b) { return (v[b[0]] || 0) - (v[a[0]] || 0); });
    return specOf('class', order[0][1]);
  }
  function applyPreset(kind) {
    var rem = planRemain();
    if (!rem.length) { toast('남은 칸이 없습니다'); return; }
    var cls = goalClassSpec(), job = bestJobSpec(), rest = specOf('rest', 'rest');
    var plan = [];
    if (kind === 'balance') plan = [cls, job, rest];
    else if (kind === 'focus') plan = [cls, cls, rest];
    else if (kind === 'money') plan = [job, job, rest];
    else if (kind === 'recover') plan = [rest, rest, rest];
    else plan = [cls, job, rest];
    /* 피로가 높으면 마지막 칸은 무조건 휴식, 골드가 부족하면 수업 대신 알바 */
    if (S.st.stress >= 62) plan[2] = rest;
    if (S.gold < 60 && plan[0].k === 'class') plan[0] = job;
    rem.forEach(function (slot, i) {
      var sp = plan[Math.min(i + (3 - rem.length), 2)] || rest;
      planSet(slot, sp.k, sp.id);
    });
    var names = { balance: '균형 편성', focus: '목표 집중 편성', money: '돈벌이 편성', recover: '회복 편성' };
    toast('📜 ' + JW(names[kind], '을') + ' 채웠습니다. 확인 후 한 달 실행을 누르세요');
    save();
    sheetSchedule();
  }
  function presetRowHTML() {
    var p = goalProgress();
    var clsName = (planItem(goalClassSpec()) || {}).n || '수업';
    var jobName = (planItem(bestJobSpec()) || {}).n || '아르바이트';
    return '<p class="sheet-note" style="margin-bottom:6px"><b>빠른 편성</b> · 한 번 눌러 세 칸을 채웁니다' +
      (p ? ' (목표 ' + p.t.n + ' 기준)' : '') + '</p>' +
      '<div class="preset-row">' +
      '<button data-act="fun" data-id="preset:balance"><b>⚖️ 균형</b>' + esc(clsName) + '·알바·휴식</button>' +
      '<button data-act="fun" data-id="preset:focus"><b>🎯 집중</b>' + esc(clsName) + '×2·휴식</button>' +
      '<button data-act="fun" data-id="preset:money"><b>🪙 돈벌이</b>' + esc(jobName) + '×2·휴식</button>' +
      '<button data-act="fun" data-id="preset:recover"><b>🌙 회복</b>휴식×3</button></div>';
  }
  /* 지난달 편성을 그대로 불러와 실행 (여러 달 연속 실행의 기본 단위) */
  function applyLastPlan() {
    if (!Array.isArray(S.lastPlan)) return 0;
    var ok = 0;
    planRemain().forEach(function (i) {
      var e = S.lastPlan[i];
      if (!e || !e.k || e.k === 'other') return;
      var it = actDef(e.k, e.id);
      if (!it) return;
      if (e.k !== 'rest' && reqProblem(e.k, it)) return;
      planSet(i, e.k, e.id);
      ok++;
    });
    return ok;
  }

  /* ---------------- fun 액션 라우터 ---------------- */
  function onFunAct(id) {
    var p = String(id).split(':');
    if (p[0] === 'hub') { sheetMiniHub(); return; }
    if (p[0] === 'miniShop') {
      closeSheet();
      after(60, function () { openMini(p[1], { returnTo: 'shop' }); });
      return;
    }
    if (p[0] === 'mini') {
      var locked = sheetLock;
      if (!locked) closeSheet();
      after(60, function () { openMini(p[1], { returnTo: locked ? null : 'hub' }); });
      return;
    }
    if (p[0] === 'goalPick') { openGoalPick(); return; }
    if (p[0] === 'goalSet') {
      pickGoal(p[1]);
      var t = GOAL_TRACKS[p[1]];
      closeSheet();
      say('🎯 ' + CHAPTERS[chapterOf(S.age)].n + '의 목표는 「' + t.n + '」입니다.\n\n' +
        JW(LABEL[t.stat], '을') + ' 세 고비까지 끌어올리면 보상과 라이벌 ' + rivalById(t.rival).n + '과의 장면이 이어집니다. 스케줄에서 진행도를 볼 수 있어요.');
      renderAll(); pumpFunSoon();
      return;
    }
    if (p[0] === 'goalLater') {
      /* '나중에 정하기'를 고르면 이 나이대에는 다시 묻지 않는다 (다음 달에 또 뜨던 문제) */
      fun().pending = fun().pending.filter(function (x) { return x.type !== 'goalPick'; });
      fun().goalPickChapter = chapterOf(S.age);
      save(); closeSheet(); pumpFunSoon(); return;
    }
    if (p[0] === 'goalDoneOk') { closeSheet(); renderAll(); pumpFunSoon(); return; }
    if (p[0] === 'goalClose') { closeSheet(); renderAll(); return; }
    if (p[0] === 'evChoice') { resolveMonthEvent(+p[1]); return; }
    if (p[0] === 'evSkip') { resolveMonthEvent(-1); return; }
    if (p[0] === 'preset') { applyPreset(p[1]); return; }
    if (p[0] === 'runMonths') { runMonths(+p[1] || 1); return; }
    if (p[0] === 'repeatRun') {
      if (!applyLastPlan()) { toast('지난달 편성이 없습니다'); return; }
      closeSheet();
      runMonth();
      return;
    }
    if (p[0] === 'pending') {
      closeSheet();
      /* 2026-12-16 — 사건은 자동으로 열리지 않으므로, 「기다리는 일」에서 누르면 칩과 같은 사건 시트를 연다 */
      after(80, function () { if (pendingEventItem()) openMonthEvent(); else pumpFun(); });
      return;
    }
  }
  var FUN_API = {
    openMini: openMini, hub: sheetMiniHub, goalCardHTML: goalCardHTML,
    goalSheet: openGoalSheet, goalPick: openGoalPick,
    presetRowHTML: presetRowHTML, pendingNote: funPendingNote,
    pump: pumpFun, pumpSoon: pumpFunSoon, bootstrap: funBootstrap,
    miniDefs: MINI_DEFS, goalProgress: goalProgress, onAct: onFunAct,
    haggleRate: function () {
      var f = fun();
      return f.haggleMonth === curMonthKey() ? (f.haggleRate || 0) : 0;
    }
  };


  /* module registry */
  var RG_CMDS = {}, RG_ACTS = {};

  function packImages() {
    /* Title artwork loads first (see the boot script). Every other
       placeholder image is deferred until the browser is idle, and
       screens that need a picture sooner set its src themselves. */
    var imgs = document.querySelectorAll('img[data-a]');
    var deferred = [];
    for (var i = 0; i < imgs.length; i++) {
      var p = imgs[i].getAttribute('data-a');
      if (!p) continue;
      var url = A(p);
      var node = imgs[i], inOpening = false;
      while (node) { if (node.id === 'openingBg') { inOpening = true; break; } node = node.parentNode; }
      if (inOpening) {
        if (imgs[i].getAttribute('src') !== url) imgs[i].src = url;
      } else {
        try { imgs[i].loading = 'lazy'; imgs[i].decoding = 'async'; } catch (e) {}
        deferred.push([imgs[i], url]);
      }
    }
    var loadDeferred = function () {
      deferred.forEach(function (pair) {
        var cur = pair[0].getAttribute('src') || '';
        if (cur.indexOf('data:') === 0) pair[0].src = pair[1];
      });
    };
    if (window.requestIdleCallback) window.requestIdleCallback(loadDeferred, { timeout: 2500 });
    else after(1200, loadDeferred);
  }

  function mapAssetTables() {
    ENDINGS.forEach(function (e) { if (e.img) e.img = A(e.img); });
    Object.keys(FOES || {}).forEach(function (k) { (FOES[k] || []).forEach(function (f) { if (f.img) f.img = A(f.img); }); });
    Object.keys(BOSSES || {}).forEach(function (k) { if (BOSSES[k] && BOSSES[k].img) BOSSES[k].img = A(BOSSES[k].img); });
    Object.keys(RIVALS || {}).forEach(function (k) { if (RIVALS[k] && RIVALS[k].img) RIVALS[k].img = A(RIVALS[k].img); });
  }

  function init() {
    try { demoInit(); } catch (eD0) {}
    mapAssetTables();
    packImages();
    if (!document._assetHook) {
      document._assetHook = true;
      document.addEventListener('error', function (e) {
        var el = e.target;
        if (!el || !el.getAttribute) return;
        var p = el.getAttribute('src');
        if (p && window.A && A(p) !== p && !el._assetFixed) {
          el._assetFixed = true;
          el.src = A(p);
        }
      }, true);
    }
    initBgm();
    initSceneBgm();
    initVoice();
    if (MOTION) MOTION.bind();
    armBgmOnce();
    var sbv = $('sheetBody');
    if (sbv) sbv.addEventListener('input', function (e) {
      if (e.target && e.target.id === 'voiceVolRange') {
        settings.voiceVol = Math.max(0, Math.min(1, (+e.target.value || 0) / 100));
        store.set(K_SET, settings);
        var num = $('voiceVolNum');
        if (num) num.textContent = Math.round(settings.voiceVol * 100) + '%';
      }
    });
    if (sbv) sbv.addEventListener('change', function (e) {
      if (e.target && e.target.id === 'voiceVolRange' && settings.voice !== false) voicePreview(voiceBandOf());
    });
    /* 화면을 벗어나면 배경음악과 목소리를 멈춘다 (계속 재생되던 문제 수정) */
    var bgmWasPlaying = false, sceneWasPlaying = false;
    function hushAll() {
      try { bgmWasPlaying = !!(bgmEl && !bgmEl.paused); if (bgmEl && bgmEl.pause) bgmEl.pause(); } catch (e) {}
      try { sceneWasPlaying = !!(sceneEl && !sceneEl.paused); if (sceneEl && sceneEl.pause) sceneEl.pause(); } catch (e) {}
      stopVoice();
    }
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) { hushAll(); return; }
      if (settings.muted) return;
      try {
        if (sceneWasPlaying && sceneEl) { var p1 = sceneEl.play(); if (p1 && p1.catch) p1.catch(function () {}); }
        else if (bgmWasPlaying) playBgm();
      } catch (e) {}
      bgmWasPlaying = false; sceneWasPlaying = false;
    });
    window.addEventListener('pagehide', hushAll);
    var cm = $('cmdbar');
    if (cm) cm.addEventListener('click', onCmdClick);
    var sb = $('sheetBody');
    if (sb) sb.addEventListener('click', onSheetClick);
    if ($('sheetClose')) $('sheetClose').addEventListener('click', function () { if (!sheetLock) { sfx.click(); closeSheet(); } });
    if ($('sheetScrim')) $('sheetScrim').addEventListener('click', function () { if (!sheetLock) { sfx.click(); closeSheet(); } });
    if ($('stage')) $('stage').addEventListener('click', onStageTap);
    bindDialogTap();
    if ($('uiChip')) $('uiChip').addEventListener('click', function (e) { if (e && e.stopPropagation) e.stopPropagation(); setFocus(false); });
    if ($('btnFullView')) $('btnFullView').addEventListener('click', function (e) { if (e && e.stopPropagation) e.stopPropagation(); hideIntro(); setFocus(true); });
    if ($('btnSkipGuide')) $('btnSkipGuide').addEventListener('click', function (e) { if (e && e.stopPropagation) e.stopPropagation(); hideIntro(); });
    if ($('btnSkipIntro')) $('btnSkipIntro').addEventListener('click', function () { sfx.ok(); startGame(($('nameInput') && $('nameInput').value) || '세라', { skipTutorial: true }); });
    if ($('btnMenu')) $('btnMenu').addEventListener('click', function () { if (S) { sfx.click(); sheetMenu('record'); } });
    if ($('btActs')) $('btActs').addEventListener('click', function (e) {
      var el = closestData(e.target, 'act');
      if (el) battleAction(el.dataset.act);
    });
    if ($('btSpells')) $('btSpells').addEventListener('click', function (e) {
      var el = closestData(e.target, 'spell');
      if (el) battleAction('spell:' + el.dataset.spell);
    });
    if ($('btnEndNew')) $('btnEndNew').addEventListener('click', function () {
      $('endingLayer').hidden = true;
      try {
        document.body.classList.remove('ending-on');
        var _cb2 = $('cmdbar'); if (_cb2) _cb2.style.visibility = '';
        var _st2 = $('stats'); if (_st2) _st2.style.visibility = '';
        var _fl2 = $('floaters'); if (_fl2) _fl2.style.display = '';
      } catch (eHid2) {}
      S = null; shownStage = null; shownOutfit = null;
      showTitle();
    });
    if ($('btnTitleNew')) $('btnTitleNew').addEventListener('click', function () { sfx.ok(); showSetup(); });
    if ($('btnBackTitle')) $('btnBackTitle').addEventListener('click', function () { sfx.click(); showTitle(); });
    if ($('btnTitleDex')) $('btnTitleDex').addEventListener('click', function () { sfx.click(); S = S || freshState('세라'); sheetDex(); });
    if ($('btnTitleSaves')) $('btnTitleSaves').addEventListener('click', function () { sfx.click(); S = S || savedGame() || freshState('세라'); sheetSaves(); });
    if ($('btnTitleTutorial')) $('btnTitleTutorial').addEventListener('click', function () { sfx.click(); S = S || savedGame() || freshState('세라'); sheetTutorial(0); });
    if ($('btnTitleGallery')) $('btnTitleGallery').addEventListener('click', function () { sfx.click(); S = S || savedGame() || freshState('세라'); sheetGallery(); });
    if ($('btnTitleResume')) $('btnTitleResume').addEventListener('click', function () {
      var s = savedGame();
      if (!s || s.ended) { toast('이어갈 기록이 없습니다'); return; }
      S = s; shownStage = null; shownOutfit = null; statsOpen = false;
      $('titleLayer').hidden = true;
      openingBg(false);
      renderAll();
      playBgm();
      say(s.name + '의 기록을 불러왔습니다. ' + s.age + '세 ' + s.month + '월 ' + SLOTS[s.slot || 0] + '부터 이어갑니다.');
      funBootstrap(false);
      sfx.ok();
    });
    if ($('btnEndDex')) $('btnEndDex').addEventListener('click', function () { S = S || freshState('세라'); sheetDex(); });
    if ($('btnIntroDex')) $('btnIntroDex').addEventListener('click', function () { sfx.click(); S = S || freshState('세라'); sheetDex(); });
    if ($('nameInput')) $('nameInput').addEventListener('keydown', function (e) { if (e.key === 'Enter') { sfx.ok(); startGame($('nameInput').value); } });
    var dbox = $('introDiff');
    if (dbox) dbox.addEventListener('click', function (e) {
      var el = closestData(e.target, 'diff');
      if (!el) return;
      pickedDiff = el.dataset.diff; syncDiff(); syncOrigin(); sfx.click();
    });
    var obox = $('introOrigin');
    if (obox) obox.addEventListener('click', function (e) {
      var el = closestData(e.target, 'origin');
      if (!el) return;
      pickedOrigin = el.dataset.origin; syncOrigin(); sfx.click();
    });
    /* 2026-12-23 — 스크롤 직후 탭처럼 click 이벤트가 안 오는 경우를 대비한 pointerup 보완 선택 */
    if (obox) {
      var _ogDown = null;
      obox.addEventListener('pointerdown', function (e) { _ogDown = { x: e.clientX, y: e.clientY, t: e.target }; });
      obox.addEventListener('pointerup', function (e) {
        if (!_ogDown) return;
        var dx = Math.abs(e.clientX - _ogDown.x), dy = Math.abs(e.clientY - _ogDown.y), tgt = _ogDown.t; _ogDown = null;
        if (dx + dy > 14) return;
        var el = closestData(tgt, 'origin');
        if (el && el.dataset.origin && el.dataset.origin !== pickedOrigin) { pickedOrigin = el.dataset.origin; syncOrigin(); sfx.click(); }
      });
      obox.addEventListener('pointercancel', function () { _ogDown = null; });
    }
    if ($('btnButler')) $('btnButler').addEventListener('click', function () { if (S) { sfx.click(); sheetButler(); } });
    var bb = $('introBlood');
    if (bb) bb.addEventListener('click', function (e) {
      var el = closestData(e.target, 'blood');
      if (!el) return;
      pickedBlood = el.dataset.blood;
      syncBlood();
      sfx.click();
    });

    var saved = migrate(store.get(K_SAVE, null));
    if (saved && saved.st && saved.name) { S = saved; shownStage = null; shownOutfit = null; }
    showTitle();
    if (S) { renderTop(); renderStats(); renderGirl(); }
    var sp = $('introSparks');
    if (sp && !document.documentElement.getAttribute('data-quiet')) {
      for (var k = 0; k < 26; k++) {
        var el = document.createElement('i');
        el.className = 'ispark' + (k % 5 === 0 ? ' petal' : '');
        el.style.left = (Math.random() * 100) + '%';
        el.style.animationDuration = (7 + Math.random() * 8).toFixed(1) + 's';
        el.style.animationDelay = (-Math.random() * 14).toFixed(1) + 's';
        el.style.setProperty('--dx', Math.round(Math.random() * 90 - 45) + 'px');
        el.style.setProperty('--rot', Math.round(Math.random() * 360) + 'deg');
        var sz2 = 4 + Math.random() * 5;
        el.style.width = sz2.toFixed(1) + 'px';
        el.style.height = sz2.toFixed(1) + 'px';
        sp.appendChild(el);
      }
    }
    var pet = $('petals');
    if (pet && !document.documentElement.getAttribute('data-quiet')) {
      for (var i = 0; i < 9; i++) {
        var s = document.createElement('i');
        var sz = 4 + Math.random() * 5;
        s.style.left = (Math.random() * 100) + '%';
        s.style.width = sz + 'px';
        s.style.height = sz + 'px';
        s.style.animationDuration = (11 + Math.random() * 10) + 's';
        s.style.animationDelay = (-Math.random() * 18) + 's';
        s.style.opacity = '0';
        pet.appendChild(s);
      }
    }
  }

  /* ---------------- public API ---------------- */

  /* ================= 무료 1년 데모 (itch.io 데모 빌드 전용) =================
     window.QUEEN_DEMO 가 true 일 때만 동작한다. 정식판(GitHub Pages·피클 미니앱·itch 정식 ZIP)은
     이 값이 없어서 아래 어느 것도 실행되지 않는다.
     - 타이틀·상단 DEMO 배지
     - 별력 1년(10세 1~12월)을 마치면 다음 해로 넘어가지 않고 DEMO CLEAR! 안내 모달
     - 별빛 숲(첫 번째 던전)만 출발 가능, 2~8번째 던전은 🔒 Full Version */
  function demoOn() { try { return window.QUEEN_DEMO === true || window.QUEEN_DEMO === '1'; } catch (e) { return false; } }
  function demoIsEn() { try { return window.LANG === 'en'; } catch (e) { return false; } }
  function demoLockText() { return demoIsEn() ? '🔒 Full Version — available in the full game' : '🔒 Full Version — 정식판에서 열립니다'; }
  function demoCss() {
    if (document.getElementById('queenDemoCss')) return;
    var st = document.createElement('style'); st.id = 'queenDemoCss';
    st.textContent =
      '.demo-badge{position:absolute;z-index:40;display:inline-flex;align-items:center;justify-content:center;' +
      'padding:4px 11px;border-radius:999px;font:900 12px/1 "Pretendard",system-ui,sans-serif;letter-spacing:1.5px;' +
      'color:#1b1026;background:linear-gradient(180deg,#ffe7a8,#f0b84a);border:1.5px solid #fff2c8;' +
      'box-shadow:0 3px 14px rgba(0,0,0,.45),inset 0 1px 0 rgba(255,255,255,.65)}' +
      '.demo-badge.title-demo{top:14px;left:14px}' +
      '.demo-badge.tb-demo{position:static;margin-left:6px;padding:2px 8px;font-size:10px;letter-spacing:1.2px;flex:none}' +
      '.demo-clear{position:fixed;inset:0;z-index:99999;display:flex;align-items:center;justify-content:center;padding:18px;' +
      'background:radial-gradient(120% 120% at 50% 0%,rgba(60,40,90,.84),rgba(10,7,18,.95));backdrop-filter:blur(3px)}' +
      '.demo-clear[hidden]{display:none}' +
      '.dc-card{width:100%;max-width:360px;max-height:92vh;overflow:auto;border-radius:20px;padding:22px 18px 16px;' +
      'background:linear-gradient(180deg,#2c2040,#1a1226);border:1.5px solid rgba(255,220,150,.55);' +
      'box-shadow:0 18px 60px rgba(0,0,0,.6);color:#f5ead6;text-align:center}' +
      '.dc-k{font:800 11px/1 "Pretendard",sans-serif;letter-spacing:2px;color:#f0c56b;margin:0 0 8px}' +
      '.dc-t{margin:0;font:900 34px/1.05 "Hahmlet","Pretendard",serif;color:#fff2c8;text-shadow:0 2px 0 rgba(0,0,0,.35)}' +
      '.dc-sub{margin:8px 0 14px;font:700 13px/1.5 "Pretendard",sans-serif;color:#e3cfa8}' +
      '.dc-list{margin:0 0 14px;padding:0;list-style:none;text-align:left}' +
      '.dc-list li{display:flex;gap:8px;align-items:flex-start;margin:0 0 8px;padding:8px 10px;border-radius:10px;' +
      'background:rgba(255,224,160,.08);border:1px solid rgba(255,224,160,.18);font:600 12.5px/1.45 "Pretendard",sans-serif;color:#f1e4cc}' +
      '.dc-list li b{color:#ffe1a0}' +
      '.dc-bts{display:flex;flex-direction:column;gap:8px;margin-top:4px}' +
      '.dc-bts button{width:100%;padding:12px 10px;border-radius:12px;font:800 14px/1.2 "Pretendard",sans-serif;cursor:pointer;border:none}' +
      '.dc-buy{background:linear-gradient(180deg,#ffe7a8,#e8ae3e);color:#21142a;box-shadow:0 4px 0 rgba(0,0,0,.28)}' +
      '.dc-keep{background:rgba(255,255,255,.08);color:#d3c3e0;border:1px solid rgba(255,255,255,.14) !important}' +
      '.dc-note{margin:10px 0 0;font:500 10.5px/1.45 "Pretendard",sans-serif;color:#a999c0}';
    document.head.appendChild(st);
  }
  function demoAddBadges() {
    try {
      if (!document.querySelector('.demo-badge.title-demo')) {
        var tl = $('titleLayer');
        if (tl) { var d = document.createElement('div'); d.className = 'demo-badge title-demo'; d.textContent = 'DEMO'; tl.appendChild(d); }
      }
      if (!document.querySelector('.demo-badge.tb-demo')) {
        var mid = document.querySelector('.topbar .tb-mid');
        if (mid) { var b = document.createElement('span'); b.className = 'demo-badge tb-demo'; b.textContent = 'DEMO'; mid.appendChild(b); }
      }
    } catch (e) {}
  }
  var demoClearOpen = false;
  function demoInit() {
    if (!demoOn()) return;
    try {
      demoCss(); demoAddBadges();
      window.addEventListener('rg-lang', function () { try { if (demoClearOpen) { demoClearOpen = false; showDemoClear(); } } catch (e) {} });
    } catch (e) {}
  }
  function showDemoClear() {
    if (!demoOn()) return;
    if (demoClearOpen) { var e0 = $('demoClearLayer'); if (e0) e0.hidden = false; return; }
    demoCss();
    var en = demoIsEn();
    var layer = $('demoClearLayer');
    if (!layer) { layer = document.createElement('div'); layer.id = 'demoClearLayer'; layer.className = 'demo-clear'; document.body.appendChild(layer); }
    var items = en ? [
      '<b>8 more years</b> — raise her from age 11 to 18 (108 months in all)',
      '<b>5 great towns</b> — the port, hot springs, desert, sky isle and the capital',
      '<b>8 large dungeons</b> — with real-time boss parries and counters',
      '<b>32 endings</b> and the Ending Collection',
      '<b>New Game+ royal legacy</b> — legacy funds and the Queen\'s Keepsake carry into the next life'
    ] : [
      '<b>나머지 8년 육성</b> — 11세부터 18세까지, 총 108개월',
      '<b>5대 마을</b> — 항구·온천·사막·하늘 섬·왕도',
      '<b>8대 던전</b> — 실시간 보스 패링·반격까지',
      '<b>32종 엔딩</b>과 엔딩 도감',
      '<b>2회차 왕실 계승</b> — 계승 자금과 여왕의 유품이 다음 삶으로 이어집니다'
    ];
    layer.innerHTML = '<div class="dc-card" role="dialog" aria-modal="true" aria-label="Demo Clear">' +
      '<p class="dc-k">FREE 1-YEAR DEMO · YEAR 1 COMPLETE</p>' +
      '<h2 class="dc-t">DEMO CLEAR!</h2>' +
      '<p class="dc-sub">' + (en ? 'You have finished Year 1 — 12 months, the first Harvest Festival and the Starlight Forest.' : '별력 1년 — 12개월, 첫 수확제와 별빛 숲을 모두 해냈습니다.') + '</p>' +
      '<ul class="dc-list">' + items.map(function (x) { return '<li>👑 <span>' + x + '</span></li>'; }).join('') + '</ul>' +
      '<div class="dc-bts">' +
      '<button type="button" class="dc-buy" id="demoBuyBtn">' + (en ? 'Get the Full Version' : '정식판 만나보기') + '</button>' +
      '<button type="button" class="dc-keep" id="demoKeepBtn">' + (en ? 'Stay a little longer' : '조금 더 둘러보기') + '</button>' +
      '</div>' +
      '<p class="dc-note">' + (en ? 'Full version on itch.io — https://wins1983.itch.io/time-to-be-queen' : '정식판 안내 — https://wins1983.itch.io/time-to-be-queen') + '</p>';
    layer.hidden = false;
    demoClearOpen = true;
    var buy = $('demoBuyBtn');
    if (buy) buy.onclick = function () { try { window.open('https://wins1983.itch.io/time-to-be-queen', '_blank', 'noopener'); } catch (e) { try { location.href = 'https://wins1983.itch.io/time-to-be-queen'; } catch (e2) {} } };
    var keep = $('demoKeepBtn');
    if (keep) keep.onclick = function () { layer.hidden = true; demoClearOpen = false; };
  }

  var RG = {
    get S() { return S; },
    set S(v) { S = v; },
    get settings() { return settings; },
    store: store, K: { SAVE: K_SAVE, ARCH: K_ARCH, SET: K_SET },
    rnd: rnd, pick: pick, clamp: clamp, fmt: fmt, esc: esc, after: after, round1: round1, A: A,
    roll: roll, applyFx: applyFx, fxSummary: fxSummary, floatList: floatList, floaters: floaters,
    toast: toast, say: say, sfx: sfx, haptic: haptic, setExpr: setExpr, currentExpr: currentExpr, exprForState: exprForState, paintExpr: paintExpr, EXPR_LABEL: EXPR_LABEL,
    save: save, renderAll: renderAll, advance: advance, settleTrip: settleTrip,
    statView: statView, equipBonus: equipBonus, bodyBonus: bodyBonus, totalBonus: totalBonus,
    openSheet: openSheet, closeSheet: closeSheet, rowAct: rowAct,
    classLvOf: classLvOf, classCntOf: classCntOf, classCostOf: classCostOf, classNextOf: classNextOf,
    jobRepOf: jobRepOf, jobPayMul: jobPayMul,
    stageOf: stageOf, girlSrc: girlSrc, outfitOf: outfitOf, OUTFIT_NAMES: OUTFIT_NAMES,
    zodiacOf: zodiacOf, bloodOf: bloodOf, shapeOf: shapeOf, idealWeight: idealWeight, heightAt: heightAt,
    openBattle: openBattle, battleAction: battleAction, endBattle: endBattle,
    playBgm: playBgm, syncBgm: syncBgm, bgmScene: rgBgmScene, bgmOut: rgBgmOut, addGold: addGold,
    rivalName: rivalName, rivalScore: rivalScore, rivalTier: rivalTier, rivalEncounter: rivalEncounter,
    openChat: function () { if (window.RG_CHAT) window.RG_CHAT.open(); },
    FEST_SEASON: FEST_SEASON,
    fresh: freshState, migrate: migrate, finishGame: finishGame, showEnding: showEnding,
    startGame: startGame, openFestival: openFestival, doFestival: doFestival, festivalDue: festivalDue,
    sheetSchedule: sheetSchedule, sheetMenu: sheetMenu, sheetSettings: sheetSettings, sheetSaves: sheetSaves, manualSlots: manualSlots, saveToSlot: saveToSlot, audienceProblems: audienceProblems, sheetHospital: sheetHospital, sheetDiet: sheetDiet, sheetTalk: sheetTalk, sheetDex: sheetDex, sheetGuide: sheetGuide, sheetDiary: sheetDiary,
    sheetCourt: sheetCourt, sheetAchv: sheetAchv, sheetGallery: sheetGallery, sheetTutorial: sheetTutorial, titleState: titleState, galleryItems: galleryItems, TITLES: TITLES, doAudience: doAudience, doActivity: doActivity, startTrip: startTrip, sheetBonds: sheetBonds,
    sheetButler: sheetButler, butlerAdvice: butlerAdvice,
    commitActivity: commitActivity, rollActivity: rollActivity, finishActivity: finishActivity,
    LABEL: LABEL, SLOTS: SLOTS, AREAS: AREAS, FOES: FOES, BOSSES: BOSSES, FEST: FEST, DIETS: DIETS,
    WEAPONS: WEAPONS, SPELLS: SPELLS, RIVALS: RIVALS, DRAMAS: DRAMAS, voice: voice, voiceLine: speakLine, voicePreview: voicePreview, voiceBandOf: voiceBandOf, stopVoice: stopVoice, voiceDiag: voiceDiag, currentWeapon: currentWeapon,
    weaponOf: weaponOf, bondOf: bondOf, bondAdd: bondAdd, bondLabel: bondLabel, rivalById: rivalById,
    nightCount: nightCount, clearCount: clearCount, roomBgOf: roomBgOf, doRival: doRival, doDrama: doDrama, dramaTick: dramaTick,
    openDrama: openDrama, sheetDexView: sheetDexView, heroCut: heroCut, showSpells: showSpells, spellOf: spellOf,
    planGet: planGet, planSet: planSet, planRemain: planRemain, planTotals: planTotals, planItem: planItem,
    specEst: specEst, specCost: specCost, reqProblem: reqProblem, runMonth: runMonth, sheetMonthSummary: openMonthSummary,
    sayIntro: sayIntro, hideIntro: hideIntro, noteAct: noteAct, batchState: function () { return batch; }, batchBeat: batchBeat,
    TALKS: TALKS, CLASSES: CLASSES, JOBS: JOBS, RESTS: RESTS, VACATIONS: VACATIONS, AUDIENCE: AUDIENCE,
    CLASS_LV: CLASS_LV, ENDINGS: ENDINGS, ZODIAC: ZODIAC, BLOOD: BLOOD, TIER: TIER, EVENTS: EVENTS,
    season: season, cmds: RG_CMDS, acts: RG_ACTS,
    areaUnlocked: areaUnlocked, areaCleared: areaCleared, areaById: areaById, nextAreaOf: nextAreaOf,
    checkAchv: checkAchv, achvList: achvList, ACHV: ACHV, openCareer: openCareer, careerDue: careerDue, bondStage: bondStage,
    fun: FUN_API, sheetPastRuns: sheetPastRuns, pastRuns: pastRuns, legacyInfo: legacyInfo,
    queenRelicId: QUEEN_RELIC_ID, hasQueenRelic: hasQueenRelic, legacyWelcomeShow: legacyWelcomeShow,
    dialogOpen: dialogOpen, afterDialog: afterDialog, afterIdle: afterIdle, flushIdle: flushIdle,
    measure: function () { return { busy: busyLayer(), sl: sheetLock }; }
  };
  window.RG = RG;
  window.__RG = RG;
  /* 언어 전환(rg-lang) 때 2회차 왕실 계승 특전 칩도 지금 언어로 다시 그린다 */
  try {
    document.addEventListener('rg-lang', function () {
      try { paintLegacy(); } catch (e) {}
      try { paintDexBtn(); } catch (e2) {}
    });
  } catch (e) {}

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
