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
  function safeName(v) {
    var t = String(v || '').replace(/[<>&"'\\\/]/g, '').trim().slice(0, 8);
    return t || '세라';
  }
  function waGwa(name) {
    var c = String(name).charCodeAt(String(name).length - 1);
    if (c >= 0xAC00 && c <= 0xD7A3) return ((c - 0xAC00) % 28) ? '과' : '와';
    return '와';
  }
  function round1(v) { return Math.round(v * 10) / 10; }

  /* ---------------- storage ---------------- */
  var K_SAVE = 'save_v1', K_ARCH = 'archive_v1', K_SET = 'settings_v1';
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
    { k: 'hp', n: '체력', c: '#cf5b4a' },
    { k: 'str', n: '근력', c: '#b1773c' },
    { k: 'int', n: '지력', c: '#4d80b8' },
    { k: 'grace', n: '기품', c: '#c9a253' },
    { k: 'charm', n: '매력', c: '#d1718f' },
    { k: 'moral', n: '도덕성', c: '#5e8a63' },
    { k: 'faith', n: '신앙심', c: '#8a7bb8' },
    { k: 'art', n: '예술성', c: '#cf7a4a' },
    { k: 'sense', n: '감수성', c: '#69a08e' },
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
    for (var k in fx) p.push(LABEL[k] + ' +' + fx[k]);
    return p.join(' · ');
  }

  /* ---- body growth ---- */
  var HEIGHT = { 10: 138, 11: 144.5, 12: 151, 13: 156.5, 14: 159.5, 15: 161, 16: 162, 17: 162.5, 18: 163, 19: 163.4, 20: 163.7 };
  function heightAt(age, month, slot) {
    var h0 = HEIGHT[clamp(age, 10, 20)], h1 = HEIGHT[clamp(age + 1, 10, 20)];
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
    { id: 'bartender', n: '야간 바텐더', ico: '🍸', pay: [380, 520], night: true, scene: 'scene_night', req: { age: 17, charm: 160 },
      fx: { charm: [4, 7], sense: [2, 4], int: [1, 3], moral: [-4, -2], grace: [-3, -1], stress: [12, 16] },
      lines: ['자정이 지나자 손님들의 말이 길어졌다. 잔을 닦으며 대부분을 흘려 들었다.', '이름을 묻지 않기로 한 규칙을 지켰다. 그래서 모두가 이곳에 왔다.', '취한 사내가 값을 두 배로 내밀었지만, 잔은 한 잔만 채웠다.'],
      grade: ['잔을 깨뜨렸다. 값은 급여에서 빠지고 기품도 조금 상했다.', '손님의 사연을 받아 넘기며 웃었다. 팁이 두둑했다.', '주인이 말했다. “이 아이는 값이 아니라 때를 아는군.”'] },
    { id: 'dealer', n: '비밀 카드장 딜러', ico: '🃏', pay: [460, 640], night: true, scene: 'scene_night', req: { age: 17, int: 180, charm: 150 },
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

  /* ================= 난이도 · 아버지의 내력 ================= */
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
      gold: 500, fx: { grace: 8, moral: 4 },
      perk: '기품 +8 · 도덕성 +4 · 왕실 알현 호감', payMul: 1, eff: {}, royal: true,
      line: '한때 왕실의 초대를 받던 가문. 지금은 작은 저택이지만 이름은 아직 남아 있다.'
    },
    knight: {
      id: 'knight', room: 'knight', n: '전직 왕국 기사단장', short: '기사단장', ico: '⚔️',
      gold: 200, fx: { str: 8, hp: 6 },
      perk: '근력 +8 · 체력 +6 · 검술·격투 수업 효율 +20%', payMul: 1, eff: { sword: 1.2, martial: 1.2 },
      line: '왕국의 성문을 지키던 검. 은퇴한 뒤에도 새벽마다 마당에서 검을 휘두른다.'
    },
    mage: {
      id: 'mage', room: 'mage', n: '은거한 대마법사', short: '대마법사', ico: '🔮',
      gold: 320, fx: { int: 8, sense: 4 },
      perk: '지력 +8 · 감수성 +4 · 마법 수업 효율 +20%', payMul: 1, eff: { magic: 1.2, theology: 1.15 },
      line: '탑에서 내려온 마법사. 벽에는 아직도 지워지지 않은 별자리 주문이 남아 있다.'
    },
    merchant: {
      id: 'merchant', room: 'merchant', n: '대륙의 대상인', short: '대상인', ico: '🪙',
      gold: 750, fx: { sense: 4, int: 3 },
      perk: '알바 급여 +18% · 상업 수업 효율 +15%', payMul: 1.18, eff: { commerce: 1.15 },
      line: '대륙을 여덟 번 건넌 상단의 주인. 지금은 창고에 옛 장부만 쌓여 있다.'
    },
    drifter: {
      id: 'drifter', room: 'mercenary', n: '가난한 떠돌이 용병', short: '떠돌이 용병', ico: '🪵',
      gold: 100, fx: { hp: 10, moral: 4 },
      perk: '체력 +10 · 도덕성 +4 · 초반부터 알바와 피로 관리가 필수', payMul: 0.95, eff: {},
      line: '전장을 떠돌던 용병. 남은 것은 낡은 외투와, 끝까지 지킨 몇 개의 약속뿐이다.'
    }
  };
  var DIFF_ORDER = ['easy', 'normal', 'hard'];
  var ORIGIN_ORDER = ['noble', 'knight', 'mage', 'merchant', 'drifter'];
  var pickedDiff = 'normal', pickedOrigin = 'noble';

  function diffDef() { return DIFFS[(S && S.diff) || pickedDiff] || DIFFS.normal; }
  function originDef() { return ORIGINS[(S && S.origin) || pickedOrigin] || ORIGINS.noble; }
  function dnum(k) { var d = diffDef(); return typeof d[k] === 'number' ? d[k] : 1; }
  function originPay() { var o = originDef(); return o.payMul || 1; }
  function classEff(id) { var o = originDef(); return (o.eff && o.eff[id]) ? o.eff[id] : 1; }
  function roomBgOf(oid) {
    var o = ORIGINS[(S && S.origin) || oid || pickedOrigin] || ORIGINS.noble;
    return A('assets/bg_room_' + (o.room || 'noble') + '.webp');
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
      desc: '저택 뒤편의 숲. 들짐승과 떠돌이 도적이 있지만 아이도 걸어 들어갈 수 있다.' },
    { id: 'temple', n: '고대 신전', ico: '🏛️', lv: 2, minAge: 12, gold: [160, 280], stress: [11, 15], seed: 5147,
      desc: '이끼에 덮인 신전. 아직 숨 쉬는 석상과 봉인된 문이 남아 있다.' },
    { id: 'dark', n: '마왕령', ico: '🌑', lv: 3, minAge: 15, gold: [320, 560], stress: [14, 19], seed: 9901,
      desc: '국경 너머 검은 땅. 겁이 많은 사람은 돌아오지 못한다.' },
    /* --- 2차 확장: 세 곳의 새 지역 --- */
    { id: 'snow', n: '얼음 설산 동굴', ico: '❄️', lv: 4, minAge: 16, gold: [340, 560], stress: [15, 20], seed: 4471,
      desc: '해마다 눈이 더 깊어지는 산. 얼어붙은 폭포 아래 동굴에 서리로 덮인 것들이 잠들어 있다.' },
    { id: 'volcano', n: '화산 용암 유적', ico: '🌋', lv: 5, minAge: 17, gold: [420, 700], stress: [17, 23], seed: 6121,
      desc: '용암이 흐르는 옛 신전의 터. 반쯤 녹아내린 석상들이 아직도 무릎을 굽히고 있다.' },
    { id: 'sky', n: '하늘 부유 성채', ico: '☁️', lv: 6, minAge: 18, gold: [520, 860], stress: [19, 26], seed: 8837,
      desc: '구름 위에 떠 있는 백색 성채. 계단 끝에서 하늘의 수호자가 길을 묻는다.' }
  ];

  var AREA_SKILL = { forest: 'poison', temple: 'curse', dark: 'drain', snow: 'freeze', volcano: 'burn', sky: 'shield' };
  var FOES = {
    forest: [
      { n: '이끼 늑대', hp: 30, atk: 5, ico: '🐺', img: 'assets/foe_moss_wolf.webp', sk: 'poison' },
      { n: '숲의 떠돌이 도적', hp: 34, atk: 6, ico: '🗡️', img: 'assets/foe_forest_bandit.webp', sk: 'double' },
      { n: '덩굴 골렘', hp: 44, atk: 5, ico: '🌿', img: 'assets/foe_vine_golem.webp', sk: 'shield' }
    ],
    temple: [
      { n: '석상 수호자', hp: 52, atk: 9, ico: '🗿', img: 'assets/foe_statue_guardian.webp', sk: 'shield' },
      { n: '망령 기사', hp: 58, atk: 10, ico: '👻', img: 'assets/foe_wraith_knight.webp', sk: 'curse' },
      { n: '봉인된 골렘', hp: 70, atk: 9, ico: '🪨', img: 'assets/foe_sealed_golem.webp', sk: 'shield' }
    ],
    dark: [
      { n: '그림자 사냥꾼', hp: 78, atk: 14, ico: '🌑', img: 'assets/foe_shadow_hunter.webp', sk: 'double' },
      { n: '타락한 성기사', hp: 90, atk: 15, ico: '⚔️', img: 'assets/foe_fallen_paladin.webp', sk: 'drain' },
      { n: '흑염의 마수', hp: 105, atk: 16, ico: '🔥', img: 'assets/foe_black_flame.webp', sk: 'burn' }
    ],
    snow: [
      { n: '서리 늑대', hp: 96, atk: 16, ico: '🐺', img: 'assets/foe_ice_wolf.webp', sk: 'freeze' },
      { n: '얼어붙은 망령', hp: 112, atk: 18, ico: '🧊', img: 'assets/foe_frost_revenant.webp', sk: 'freeze' },
      { n: '서릿발 골렘', hp: 128, atk: 17, ico: '🪨', img: 'assets/foe_sealed_golem.webp' }
    ],
    volcano: [
      { n: '용암 사냥개', hp: 118, atk: 20, ico: '🐕', img: 'assets/foe_magma_hound.webp', sk: 'burn' },
      { n: '불탄 주술사', hp: 132, atk: 22, ico: '🔮', img: 'assets/foe_lava_shaman.webp', sk: 'curse' },
      { n: '재의 성기사', hp: 148, atk: 21, ico: '⚔️', img: 'assets/foe_fallen_paladin.webp' }
    ],
    sky: [
      { n: '하늘의 하피', hp: 140, atk: 23, ico: '🕊️', img: 'assets/foe_sky_harpy.webp', sk: 'double' },
      { n: '구름 수호병', hp: 158, atk: 24, ico: '☁️', img: 'assets/foe_cloud_sentinel.webp', sk: 'shield' },
      { n: '천공의 기사', hp: 172, atk: 26, ico: '🛡️', img: 'assets/foe_wraith_knight.webp' }
    ]
  };
  var BOSSES = {
    forest: { n: '숲의 큰뿔 사슴', hp: 66, atk: 7, ico: '🦌', img: 'assets/boss_forest_stag.webp', gold: [140, 200] },
    temple: { n: '봉인의 대리석 왕', hp: 118, atk: 12, ico: '🗿', img: 'assets/boss_temple_king.webp', gold: [260, 360] },
    dark: { n: '검은 성의 군주', hp: 190, atk: 18, ico: '👹', img: 'assets/boss_dark_lord.webp', gold: [520, 720] },
    snow: { n: '설산의 서릿룡', hp: 260, atk: 22, ico: '🐲', img: 'assets/boss_frost_wyrm.webp', gold: [700, 960] },
    volcano: { n: '용암의 거신', hp: 340, atk: 26, ico: '🌋', img: 'assets/boss_lava_titan.webp', gold: [900, 1240] },
    sky: { n: '하늘의 육익 수호자', hp: 430, atk: 30, ico: '👼', img: 'assets/boss_sky_seraph.webp', gold: [1200, 1650] }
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
      text: '탑 꼭대기에서 그녀는 별의 궤도를 손끝으로 다시 그렸다. 스승들이 평생 풀지 못한 주문이 스무 살도 되기 전에 그녀의 이름을 얻었다. 밤하늘에는 그녀가 붙인 이름의 별이 몇 개 더 늘었다.' },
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
    { id: 'invalid', title: '긴 병상', rank: 'C', gate: function (s) { return s.stress >= 95 || s.hp <= 45; },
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
      text: '편지가 마흔 통쫌 쌓인 뒤에야 답이 왔다. 결혼식은 왕관이 아니라 달빛 아래에서 조용히 열렸다. 그녀는 왕실의 문턱을 넘으면서도 자기 발로 걸었다. 그것이 둘이 지킨 유일한 약속이었다.' },
    { id: 'alchemist', title: '대연금술사', rank: 'SS',
      gate: function (s) { return s.int >= 720 && classCntOf('alchemy') >= 6 && s.sense >= 300; },
      text: '탈은 것을 돌려놓는 배합을 찾아낸 밤, 그녀는 아무에게도 말하지 않았다. 다음 달에 탑의 동료들이 모두 사라졌고, 그녀는 혼자 남아 기록을 마쳤다. 지금도 그 배합은 세상에 세 벌뿯만 존재하며, 그중 하나가 이 노트에 가려 남아 있다.' },
    { id: 'legend', title: '전설의 모험가', rank: 'SS',
      gate: function (s) { return s.clears >= 4 && s.str >= 560 && s.sense >= 420; },
      text: '설산의 용, 화산의 거인, 하늘의 수호자. 여섯 곳을 돌아온 자에게는 이름 대신 노래가 붙었다. 지도의 빈 곳을 채운다는 것은 결국, 누군가 다시 돌아올 자리를 남기는 일이었다. 그녀는 그 자리를 모두 남기고 돌아왔다.' },
    { id: 'nightowner', title: '밤의 사교계 오너', rank: 'S',
      gate: function (s) { return s.night >= 7 && s.charm >= 460 && s.grace >= 340 && s.gold >= 3500; },
      text: '샹들리에 밑에서 누가 무슨 말을 하는지, 그녀는 잔을 놓는 순서로 알아냈다. 사람들은 그녀의 살롱을 “별이 쉬는 방”이라 불렀다. 그 방의 문을 열고 닫는 이는 하나뿐이었고, 그녀는 그를 두 번 다시 잊지 않았다.' }
  ];
  var END_ORDER = ['dark', 'chancellor', 'consort', 'alchemist', 'legend', 'nightowner',
    'queen', 'general', 'archmage', 'saint', 'painter', 'musician', 'royal', 'steward', 'merchant',
    'adventurer', 'wanderer', 'teacher', 'knight', 'scribe', 'bride', 'invalid', 'plain'];
  (function () {
    var byId = {};
    ENDINGS.forEach(function (e) { byId[e.id] = e; });
    NEW_ENDINGS.forEach(function (e) { byId[e.id] = e; });
    var all = [];
    END_ORDER.forEach(function (id) { if (byId[id]) all.push(byId[id]); });
    ENDINGS.length = 0;
    all.forEach(function (e) {
      if (!e.img) e.img = 'assets/end_' + e.id + '.webp';
      ENDINGS.push(e);
    });
  })();

  /* ---------------- state ---------------- */
  var S = null;
  var settings = store.get(K_SET, { muted: false, bgm: 0.45 });
  if (!settings.bgm) settings.bgm = 0.45;
  if (settings.voice == null) settings.voice = true;
  var sheetLock = false;
  var currentTab = 'class';
  var B = null;          // battle state
  var sayTimer = null, sayText = '', sayFull = '';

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
      wardrobe: { own: ['basic'], outfit: 'basic', ownA: [], acc: [] },
      classCnt: {}, jobCnt: {}, audience: 0, audienceLv: 0, monthLog: [], items: { potion: 0 },
      vac: null, bdayYear: 0, rivalWins: 0, rivalLosses: 0, chat: [],
      plan: {}, planUsed: {}, lastPlan: null, recent: [],
      /* --- 2차 확장 --- */
      arms: { weapon: 'none', weaponLv: 0, tent: 0, elixir: 0 }, prince: 0, princeLetters: 0,
      bond: { lea: 0, kailyn: 0, luna: 0 }, cleared: {}, rumor: 0, nightShifts: 0,
      dramaSeen: {}, flags: {}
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
    /* --- 2차 확장: 20세 · 밤일 · 라이벌 · 모험 --- */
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
    if (s.age > 20) s.age = 20;
    if (s.v == null) s.v = 1;
    return s;
  }

  function save() {
    if (!S) return;
    var copy = {};
    for (var k in S) copy[k] = S[k];
    store.set(K_SAVE, copy);
  }
  function hardSave() { save(); toast('기록을 저장했습니다'); }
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
  var sfx = {
    click: function () { tone(520, 0.05, 'triangle', 0.035); },
    ok: function () { tone(660, 0.07, 'triangle', 0.045); tone(880, 0.08, 'triangle', 0.035, 0.06); },
    coin: function () { tone(880, 0.06, 'square', 0.03); tone(1320, 0.09, 'square', 0.026, 0.05); },
    hurt: function () { tone(180, 0.16, 'sawtooth', 0.045); },
    fanfare: function () { [523, 659, 784, 1047].forEach(function (f, i) { tone(f, 0.16, 'triangle', 0.05, i * 0.1); }); },
    lvl: function () { tone(784, 0.1, 'sine', 0.05); tone(1047, 0.16, 'sine', 0.04, 0.09); }
  };

  /* ---- 딸의 목소리 (나이대별 3톤 · mp3) ---- */
  var voiceEl = null, voiceAt = 0;
  function initVoice() { voiceEl = $('voiceAudio'); }
  function voiceBandOf() {
    var a = (S && S.age) || 10;
    return a >= 16 ? 'adult' : (a >= 13 ? 'teen' : 'young');
  }
  /* 목소리는 하나의 오디오 스프라이트에서 구간만 잘라 재생한다 (파일 수 제한) */
  var VOICE_SEG = {"greet_adult":[0.000,2.572],"greet_teen":[2.752,5.297],"greet_young":[5.477,7.656],"praise_adult":[7.836,9.863],"praise_teen":[10.043,12.406],"praise_young":[12.586,16.026],"great_adult":[16.206,20.739],"great_teen":[20.919,23.997],"great_young":[24.177,27.113],"win_adult":[27.293,31.164],"win_teen":[31.344,34.920],"win_young":[35.100,37.594],"scold_adult":[37.774,42.057],"scold_teen":[42.237,46.265],"scold_young":[46.445,49.216],"tired_adult":[49.396,51.985],"tired_teen":[52.165,54.939],"tired_young":[55.119,57.226],"birthday_adult":[57.406,60.471],"birthday_teen":[60.651,63.422],"birthday_young":[63.602,66.050],"night_adult":[66.230,70.724],"night_teen":[70.904,74.803],"night_young":[74.983,77.041],"shy_adult":[77.221,79.941],"shy_teen":[80.121,83.430],"shy_young":[83.610,86.311]};
  var voiceStopAt = 0;
  function voice(key) {
    if (!S || settings.muted || settings.voice === false) return;
    if (!voiceEl) initVoice();
    if (!voiceEl) return;
    var t = Date.now ? Date.now() : new Date().getTime();
    if (t - voiceAt < 900) return;
    voiceAt = t;
    var seg = VOICE_SEG[key + '_' + voiceBandOf()];
    if (!seg) return;
    try {
      if (!voiceEl.src || voiceEl.src.indexOf('voice_sprite') < 0) voiceEl.src = A('assets/voice_sprite.mp3');
      voiceEl.volume = 0.9;
      var go = function () {
        try {
          voiceEl.currentTime = seg[0];
          voiceStopAt = seg[1];
          var pr = voiceEl.play();
          if (pr && pr.catch) pr.catch(function () {});
          clearTimeout(voiceEl._stop);
          voiceEl._stop = after(Math.max(200, (seg[1] - seg[0]) * 1000 + 80), function () {
            try { if (voiceEl && voiceEl.currentTime >= voiceStopAt - 0.06) voiceEl.pause(); } catch (e) {}
          });
        } catch (e) {}
      };
      if (voiceEl.readyState >= 1) go();
      else {
        voiceEl.addEventListener('loadedmetadata', function once() {
          voiceEl.removeEventListener('loadedmetadata', once);
          go();
        });
      }
    } catch (e) {}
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
    try {
      var p = bgmEl.play();
      if (p && p.catch) p.catch(function () {});
    } catch (e) {}
  }
  function syncBgm() {
    if (!bgmReady || !bgmEl) return;
    try {
      bgmEl.volume = settings.muted ? 0 : settings.bgm;
      if (sceneEl) sceneEl.volume = settings.muted ? 0 : settings.bgm;
      if (settings.muted) {
        if (bgmEl.pause) bgmEl.pause();
        if (sceneEl && sceneEl.pause) sceneEl.pause();
      } else {
        if (sceneEl && sceneKey) {
          var sp = sceneEl.play();
          if (sp && sp.catch) sp.catch(function () {});
        } else { playBgm(); }
      }
    } catch (e) {}
  }
  function armBgmOnce() {
    var go = function () {
      if (sceneEl && sceneKey && !settings.muted) {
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
    study: 'assets/bgm_study.mp3', work: 'assets/bgm_work.mp3', battle: 'assets/bgm_battle.mp3',
    onsen: 'assets/bgm_trip_onsen.mp3', mountain: 'assets/bgm_trip_mountain.mp3',
    ski: 'assets/bgm_trip_ski.mp3', beach: 'assets/bgm_trip_beach.mp3'
  };
  function initSceneBgm() {
    sceneEl = $('bgmSceneAudio');
    if (!sceneEl) return;
    try { sceneEl.loop = true; sceneEl.volume = settings.bgm; } catch (e) {}
  }
  function rgBgmScene(key) {
    if (!sceneEl) return;
    try {
      if (!key) {
        sceneKey = '';
        if (sceneEl.pause && !sceneEl.paused) sceneEl.pause();
        if (!settings.muted) playBgm();
        return;
      }
      if (!SCENE_TRACK[key]) return;
      if (sceneKey !== key) {
        sceneKey = key;
        sceneEl.src = SCENE_TRACK[key];
        try { sceneEl.load(); } catch (e) {}
      }
      sceneEl.volume = settings.muted ? 0 : settings.bgm;
      if (settings.muted) { if (sceneEl.pause) sceneEl.pause(); return; }
      if (bgmEl && bgmEl.pause && !bgmEl.paused) bgmEl.pause();
      var p = sceneEl.play();
      if (p && p.catch) p.catch(function () {});
    } catch (e) {}
  }

  /* ---------------- micel ---------------- */
  function toast(msg) {
    var t = $('toast');
    if (!t) return;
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
  function say(text, who) {
    var t = $('dlgText');
    if (!t) return;
    var dlg = $('dialog');
    if (dlg) {
      dlg.hidden = false;
      if (dlg.classList) { dlg.classList.remove('intro'); dlg.classList.remove('gone'); }
      stageTipOn = false;
    }
    if (focusUI) setFocus(false);
    if (sayTimer) { clearInterval(sayTimer); sayTimer = null; }
    sayFull = String(text);
    sayText = '';
    if ($('dlgName')) $('dlgName').textContent = who || S.name;
    t.textContent = '';
    var i = 0;
    var step = function () {
      i += 2;
      t.textContent = sayFull.slice(0, i);
      if (i >= sayFull.length) { if (sayTimer) { clearInterval(sayTimer); sayTimer = null; } if ($('dlgNext')) $('dlgNext').hidden = false; }
    };
    if ($('dlgNext')) $('dlgNext').hidden = true;
    step();
    if (i < sayFull.length) sayTimer = setInterval(step, 22);
  }
  function skipSay() {
    if (sayTimer) { clearInterval(sayTimer); sayTimer = null; }
    if (sayFull) { $('dlgText').textContent = sayFull; sayFull = ''; }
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
    var t = $('dlgText');
    if (t) t.innerHTML = body + (tip ? '<span class="dlg-tip">' + tip + '</span>' : '');
    if ($('dlgNext')) $('dlgNext').hidden = true;
    stageTipOn = true;
    bindGuideTap();
  }
  /* the guide bar really leaves the screen: it is hidden, not just restyled */
  function hideIntro() {
    var dlg = $('dialog');
    if (!dlg || !stageTipOn) return false;
    if (dlg.classList) { dlg.classList.remove('intro'); dlg.classList.add('gone'); }
    dlg.hidden = true;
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
    if (focusUI) { setFocus(false); return; }
    if (isOnDialog(e.target)) { skipSay(); return; }
    if (isOnGirl(e)) { setFocus(true); return; }
    skipSay();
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
    for (var k in fx) {
      var v = fx[k];
      if (!v) { changed.push({ k: k, v: 0 }); continue; }
      if (k === 'gold') {
        var before0 = S.gold;
        S.gold = Math.max(0, S.gold + v);
        changed.push({ k: 'gold', v: S.gold - before0 });
      } else if (k === 'fame') {
        S.fame = Math.max(0, Math.min(20, S.fame + v));
        changed.push({ k: 'fame', v: v });
      } else if (k === 'stress') {
        var before = S.st.stress;
        S.st.stress = clamp(S.st.stress + v, 0, 100);
        changed.push({ k: 'stress', v: round1(S.st.stress - before) });
      } else if (LABEL[k]) {
        var old = S.st[k] || 0;
        S.st[k] = clamp(old + v, 0, 999);
        changed.push({ k: k, v: round1(S.st[k] - old) });
      }
    }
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
    if (window.RG_SHOP && RG_SHOP.bonus) { try { return RG_SHOP.bonus(); } catch (e) {} }
    return {};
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
    v.gold = S.gold;
    v.fame = S.fame;
    v.aff = S.aff;
    v.audienceLv = S.audienceLv || 0;
    v.prince = S.prince || 0;
    v.night = nightCount();
    v.clears = clearCount();
    v.rumor = S.rumor || 0;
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
    if (r.age && S.age < r.age) return S.age + '세가 되면 할 수 있습니다';
    var map = { grace: '기품', int: '지력', charm: '매력', str: '근력', hp: '체력', moral: '도덕성', art: '예술성', sense: '감수성', faith: '신앙심' };
    for (var k in map) {
      if (r[k] && (S.st[k] || 0) < r[k]) return map[k] + ' ' + r[k] + ' 필요';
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

  function commitActivity(res) {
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

    if (window.RG_SCENE && RG_SCENE.play) {
      RG_SCENE.play(res, function () { finishActivity(res); });
    } else {
      finishActivity(res);
    }
  }

  function finishActivity(res) {
    commitActivity(res);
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

    say(pick(t.lines) + '\n\n' + (affGain > 0 ? '친밀도 +' + affGain : '조금 멀어진 것 같다') +
      (fxSummary(fx) ? ' · ' + fxSummary(fx) : ''));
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
  function audienceAvail(a) {
    if (S.audienceLv >= a.lv && a.lv < 3) return false;
    if (S.age < 12 && a.lv >= 2) return false;
    if (a.req.grace && statView().grace < a.req.grace) return false;
    if (a.req.fame && S.fame < a.req.fame) return false;
    if (a.req.etiquette && classLvOf('etiquette') < a.req.etiquette) return false;
    return true;
  }
  function doAudience(id) {
    if (S.ended) return;
    var a = null;
    AUDIENCE.forEach(function (x) { if (x.id === id) a = x; });
    if (!a) return;
    if (blockedByIllness()) return;
    if (!audienceAvail(a)) { toast('아직 그 자리에 나아갈 수 없습니다'); return; }
    closeSheet();
    var fx = roll(a.fx);
    var res = {
      kind: 'audience', item: { id: a.id, n: a.n, ico: a.ico, scene: 'scene_court', lines: a.lines },
      tier: 'good', tierName: '성공', tierCls: 'good', fx: fx, pay: 0,
      level: 1, levelName: '', line: pick(a.lines), gradeLine: null,
      reactLine: '홀의 공기가 그녀의 인사를 따라 움직였다.'
    };
    if (window.RG_SCENE && RG_SCENE.play) {
      RG_SCENE.play(res, function () { finishAudience(a, fx); });
    } else finishAudience(a, fx);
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
    markSlotDone();
    var d = DIETS[S.diet];
    if (d && d.cost) {
      if (S.gold >= d.cost) { S.gold -= d.cost; applyFx(roll(d.fx)); }
      else { S.diet = 'normal'; toast('식비가 모자라 일반 식사로 바뀌었습니다'); }
    } else if (d) { applyFx(roll(d.fx)); }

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
    if (Math.random() < 0.055 && !S.ended && S.age >= 12) rivalEncounter();
    else if (!S.ended) dramaTick();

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
        S.month = 1;
        S.age++;
        closeYear(S.age - 1);
        if (S.age > 20) { finishGame(); return; }
      }
    }

    if (S.ill === 0 && S.st.stress >= 82 && Math.random() < (S.st.stress - 76) / 34 * dnum('ill')) {
      S.ill = rnd(1, 2);
      sfx.hurt();
      toast('앓아누웠습니다! 병원에 데려가세요');
    }

    checkBirthday();
    if (careerDue()) after(900, function () { if (careerDue()) { toast('💬 ' + S.name + '이(가) 진로 이야기를 꺼내고 싶어 합니다'); } });
    save();
  }

  /* ================= 2차 확장: 라이벌 3인 ================= */
  var RIVALS = {
    lea: { id: 'lea', n: '레아 아르덴', img: 'assets/rival.webp', field: '사교', stat: 'grace',
      tier: ['공작가의 외동딸, 또래 중 으뜸', '해마다 무대의 가장 높은 곳에 서는 영애', '왕국이 인정하는 라이벌, 늘 반 걸음 앞에서 기다린다'] },
    kailyn: { id: 'kailyn', n: '카일린 로웬', img: 'assets/rival_martial.webp', field: '무술', stat: 'str',
      tier: ['변경 백작가의 둘째, 훈련장에서 자란 아이', '왕국 검술제를 휩쓴 붉은 머리', '성문 앞에서 그녀와 겨루어 본 자만 안다'] },
    luna: { id: 'luna', n: '루나 베스', img: 'assets/rival_magic.webp', field: '마법', stat: 'int',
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
            toast('🎁 ' + g.n + ' — ' + (rivalById(id) || {}).n + '과(와) ' + STAGE_NAME[after2]);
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
    h += rowAct('🤝', '함께 훈련한다', '같이 땀을 흘립니다. 사이가 가까워지고 능력치가 오릅니다.<div style="margin-top:3px">우정 루트 · 절친이 되면 협력 이벤트가 열립니다</div>', 'rival', r.id + ':train', { btn: '훈련' });
    h += rowAct('👋', '웃으며 지나간다', '가볍게 인사하고 헤어집니다. 사이는 그대로입니다.', 'rival', r.id + ':pass', { btn: '지나가기' });
    openSheet(head, h);
    save();
  }

  function doRival(idstr) {
    var p = String(idstr).split(':'), r = rivalById(p[0]), how = p[1];
    closeSheet();
    if (how === 'pass') {
      bondAdd(r.id, 1);
      say(r.n + '과 눈인사만 나누고 헤어졌다.\n\n' + r.field + ' 라이벌 · 사이 ' + bondLabel(bondOf(r.id)));
      renderAll(); save(); return;
    }
    if (how === 'train') {
      var st = r.stat;
      var gain = roll(st === 'grace' ? { grace: [3, 5], charm: [1, 2] } : (st === 'str' ? { str: [3, 5], hp: [1, 3] } : { int: [3, 5], sense: [1, 3] }));
      var fx = applyFx(gain);
      var nb = bondAdd(r.id, 12);
      S.aff = clamp(S.aff + 2, 0, 100);
      floaters(floatList(fx));
      voice(nb >= 60 ? 'praise' : 'greet');
      say(r.n + '과 마주 서서 오래 훈련했다. 말없이 검이 부딪히는 소리만 났다.\n\n' +
        (fxSummary(fx) || '') + '\n' + r.field + ' 라이벌 · 사이 ' + bondLabel(nb) + ' (' + nb + ')' +
        (nb >= 60 ? '\n\n이제는 라이벌이라기보다, 같은 자리에 서는 친구다.' : ''));
      if (nb >= 60 && !S.flags['bond_' + r.id]) {
        S.flags['bond_' + r.id] = true;
        after(400, function () { toast('🤝 ' + r.n + '과 절친이 되었습니다'); });
      }
      renderAll(); save(); return;
    }
    /* 대결 */
    var v = statView();
    var mine = Math.round((v[r.stat] || 0) * 1.05 + (v.sense || 0) * 0.15 + rnd(0, 60));
    var their = Math.round((132 + 128 * (S.age - 10)) * dnum('rival') * (0.92 + Math.random() * 0.22));
    var win = mine >= their;
    var gold = win ? 120 + 30 * (S.age - 9) : 0;
    var fx2 = roll(win ? { fame: 1, gold: gold, stress: [4, 7] } : { stress: [7, 11], sense: [1, 2] });
    applyFx(fx2);
    if (win) { S.rivalWins = (S.rivalWins || 0) + 1; bondAdd(r.id, -8); }
    else { S.rivalLosses = (S.rivalLosses || 0) + 1; bondAdd(r.id, -4); }
    floaters(floatList(fx2));
    if (win) sfx.fanfare(); else sfx.hurt();
    say((win ? '⚔ ' + r.n + '을(를) 이겼다!' : '⚔ ' + r.n + '에게 졌다.') +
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
    var ev = pick(pool);
    S.dramaSeen[ev.id] = (S.dramaSeen[ev.id] || 0) + 1;
    after(220, function () { if (S && !S.ended) openDrama(ev); });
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
  function V3(age, c, t, a) { return age <= 12 ? c : (age <= 15 ? t : a); }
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
      after(400, function () { openBirthday(); });
    }
  }
  function openBirthday() {
    var z = zodiacOf(S.bday.m, S.bday.d);
    var h = '<div class="bday-head"><span class="bd-cake">🎂</span><div><b>' + esc(S.name) + '의 ' + S.age + '세 생일</b>' +
      '<span>' + S.bday.m + '월 ' + S.bday.d + '일 · ' + z.ico + ' ' + z.n + ' · 친밀도 ' + Math.round(S.aff) + '</span></div></div>';
    h += '<p class="sheet-note">딸의 생일입니다. 어떤 선물을 건네시겠습니까? 선물마다 마음이 움직이는 방향이 다릅니다.</p>';
    h += '<div class="gift-grid">';
    BDAY_GIFTS.forEach(function (g) {
      var own = g.outfit && S.wardrobe && S.wardrobe.own.indexOf(g.outfit) >= 0;
      var ownA = g.acc && S.wardrobe && S.wardrobe.ownA.indexOf(g.acc) >= 0;
      var afford = S.gold >= g.cost;
      h += '<button class="gift-card' + (afford ? '' : ' off') + '" data-act="bday" data-id="' + g.id + '"' + (afford ? '' : ' disabled') + '>' +
        '<span class="gc-ico">' + g.ico + '</span>' +
        '<b>' + g.n + (own ? ' <i>보유</i>' : (ownA ? ' <i>보유</i>' : '')) + '</b>' +
        '<span class="gc-desc">' + g.desc + '</span>' +
        '<span class="gc-cost">' + g.cost + 'G · 친밀도 +' + g.aff + (Object.keys(g.fx).length ? ' · ' + fxSummary(g.fx) : '') + '</span>' +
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
    var extra = esc(S.name) + '이(가) 선물을 받아 들고 한참을 들여다보았다.';
    var h = '<div class="bday-say">' + esc(line) + '</div>' +
      '<p class="sheet-note">' + esc(extra) + '</p>' +
      '<p class="sheet-note">친밀도 +' + g.aff + (Object.keys(g.fx).length ? ' · ' + fxSummary(g.fx) : '') + ' · -' + g.cost + 'G</p>' +
      '<button class="btn btn-main wide" data-act="bdayClose">고맙다, 딸아</button>';
    openSheet('생일 · 선물', h, true);
    setFaceSafe(S.age >= 16 ? 'shy' : 'smile');
    voice('birthday');
    save(); renderAll();
  }
  function setFaceSafe(expr) {
    if (window.RG_CHAT && RG_CHAT.setFace) { try { RG_CHAT.setFace(expr); } catch (e) {} }
    var im = $('girl');
    if (im && window.RG_ACTOR && RG_ACTOR.face) {
      try {
        var src = RG_ACTOR.face(stageOf(S.age), expr);
        im.src = src;
        after(2400, function () { if (im.src === src) im.src = girlSrc(stageOf(S.age), outfitOf()); });
      } catch (e) {}
    }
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
    arr.unshift({
      id: e.id, title: e.title, rank: e.rank, name: S.name, at: Date.now(),
      st: { hp: S.st.hp, str: S.st.str, int: S.st.int, grace: S.st.grace, charm: S.st.charm, moral: S.st.moral, faith: S.st.faith, art: S.st.art, sense: S.st.sense },
      gold: S.gold, fame: S.fame, aff: S.aff
    });
    store.set(K_ARCH, arr.slice(0, 40));
  }

  /* ---------------- battle (turn based, shared by the map) ---------------- */
  function battleBgOf(area) {
    var id = area || 'forest';
    if (!BOSSES[id]) id = 'forest';
    return A('assets/bg_battle_' + id + '.webp');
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
    bLog((B.boss ? '👑 ' : '') + '<b>' + esc(f.n) + '</b>' + (B.boss ? '이(가) 앞을 가로막았다!' : '이(가) 덤벼들었다.'), 'sys');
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
      bLog('✔ ' + esc(foe.n) + '을(를) 쓰러뜨렸다.', 'gold');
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
      bLog('🛡 ' + esc(foe.n) + '이(가) ' + FOE_SKILL_NAME.shield + '을 두르며 다음 타격을 막아 세운다', 'sys');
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
    if (blockedByIllness()) return;
    if (!areaUnlocked(a.id)) { toast(areaLockNote(a) + ' (' + a.n + ')'); return; }
    if (S.age < a.minAge) { toast(a.n + '은(는) ' + a.minAge + '세부터 걸어 들어갈 수 있습니다'); return; }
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
      text = a.n + '을(를) 끝까지 돌파해 돌아왔다.';
      sfx.fanfare();
    } else if (result === 'flee') {
      text = '숨을 몰아쉬며 저택으로 돌아왔다.';
    } else {
      text = '정신을 차려 보니 저택의 침대 위였다. 누군가 데려다준 모양이다.';
      sfx.hurt();
    }
    if (bits.length) text += '\n' + bits.join(' · ');
    if (fxSummary(r)) text += '\n\n' + fxSummary(r);
    say(text);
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
      '<b class="cc-title">' + esc(a.n) + '의 ' + esc((BOSSES[a.id] || {}).n || '보스') + '을(를) 쓰러뜨렸습니다</b>' +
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
      h += '<p class="sheet-note">여섯 지역을 모두 돌파했습니다. 이제 남은 것은 왕국의 마지막 무대뿐입니다.</p>';
      h += '<button class="btn btn-main wide" data-act="chapterClose">돌아가기</button>';
    }
    openSheet('지역 돌파', h, true);
  }

  /* ---------------- festival ---------------- */
  function festKey() { return yearKey() + (S.month === 4 ? 's' : ''); }
  function festivalDue() {
    if (S.ended || S.slot !== 1) return false;
    if (S.month !== 4 && S.month !== 10) return false;
    return !S.fest[festKey()];
  }

  function rivalName() { return '레아'; }
  function rivalScore(age) {
    var base = 132 + 128 * (age - 10);
    var w = (S.rivalWins || 0) - (S.rivalLosses || 0);
    return Math.round((base * (0.93 + Math.random() * 0.2) + w * 5) * dnum('rival'));
  }
  function rivalTier() {
    if (S.age <= 12) return '레아 아르덴 · 공작가의 외동딸, 또래 중 으뜸이라 불린다';
    if (S.age <= 15) return '레아 아르덴 · 공작가의 영애, 해마다 무대의 가장 높은 곳에 섰다';
    return '레아 아르덴 · 이제는 왕국이 인정하는 라이벌, 늘 반 걸음 앞에서 기다린다';
  }

  function openFestival() {
    var season = FEST_SEASON[S.month] || FEST_SEASON[10];
    var need = Math.round((132 + 116 * (S.age - 10)) * dnum('contest'));
    var html = '<div style="border-radius:12px;overflow:hidden;border:1px solid rgba(120,90,50,.25);margin-bottom:10px">' +
      '<img src="' + A('assets/' + season.bg + '.webp') + '" alt="' + season.n + '" style="display:block;width:100%;height:auto"></div>';
    html += '<p class="sheet-note">' + season.note +
      ' 해마다 <b>4월과 10월</b>, 두 번의 무대가 열립니다. 이번 무대의 기준 점수는 <b>' + fmt(need) + '점</b>입니다.</p>';
    var fr = festRival(S.month === 4 ? 'ball' : 'fight');
    var frTier = fr.tier[S.age <= 12 ? 0 : (S.age <= 15 ? 1 : 2)];
    html += '<div class="rival-note"><img src="' + fr.img + '" alt="라이벌 ' + esc(fr.n) + '"><div><b>라이벌 · ' + esc(fr.n) + ' (' + fr.field + ')</b>' +
      '<span>' + frTier + '</span><span class="rv-sub">이번 무대에도 출전합니다. 점수가 겹치면 그녀가 이깁니다.</span></div></div>';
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
    openSheet(season.n, html, true);
  }

  function doFestival(kind) {
    var f = FEST[kind];
    if (!f) return;
    var season = FEST_SEASON[S.month] || FEST_SEASON[10];
    var need = Math.round((132 + 116 * (S.age - 10)) * dnum('contest'));
    var score = Math.round(f.s(statView()) * (0.9 + Math.random() * 0.22));
    var rv = rivalScore(S.age);
    var fr3 = festRival(kind), frBond = bondOf(fr3.id);
    if (frBond >= 60) rv = Math.round(rv * 0.94);        /* 절친은 반 걸음 양보한다 */
    else if (frBond <= -40) rv = Math.round(rv * 1.06);   /* 앙숙은 이를 갈고 나온다 */
    var bar = Math.max(need, rv);
    var rank = score >= bar ? 1 : (score >= bar * 0.62 ? 2 : 3);
    var gold = rank === 1 ? 300 + 90 * (S.age - 9) : (rank === 2 ? 140 + 45 * (S.age - 9) : 0);
    var fame = rank === 1 ? 3 : (rank === 2 ? 1 : 0);
    var aff = rank === 1 ? 8 : (rank === 2 ? 4 : 1);
    if (rank === 1) { S.rivalWins = (S.rivalWins || 0) + 1; fame += 1; }
    else { S.rivalLosses = (S.rivalLosses || 0) + 1; }

    S.fest[festKey()] = { kind: kind, rank: rank, score: score, rival: rv, at: Date.now() };
    var fx = roll({ gold: gold, fame: fame, stress: [rank === 1 ? 4 : 2, rank === 1 ? 7 : 4] });
    var r = applyFx(fx);
    S.aff = clamp(S.aff + aff, 0, 100);
    save();

    checkAchv();
    var fr2 = festRival(kind);
    var rivalLine = rank === 1
      ? fr2.n + '이(가) 잠시 숨을 삼키더니, 이내 고개를 숙였다. "…다음엔 이대로 두지 않아. 축하해, ' + S.name + '."'
      : (rank === 2
        ? fr2.n + '이(가) 다가와 말했다. "아깝네요. 반 걸음 차이예요. 다음 무대에서 봐요."'
        : fr2.n + '은(는) 무대 위에서 한 번도 이쪽을 보지 않았다. 그게 가장 아팠다.');
    var head = rank === 1 ? '🏆 ' + f.n + ' 우승!' : (rank === 2 ? '🥈 ' + f.n + ' 준우승' : '🎗 ' + f.n + ' 참가');
    var body = rank === 1
      ? '관중석이 일어났다. 왕국 전체가 그녀의 이름을 외쳤다.'
      : (rank === 2 ? '아쉽지만 값진 자리였다. 사람들이 그녀를 기억했다.' : '이번에는 빛나지 못했다. 무대 아래에서 다음을 기약했다.');

    var res = {
      kind: 'event', item: { id: kind, n: f.n, ico: f.ico, scene: f.bg, lines: [] },
      tier: rank === 1 ? 'great' : (rank === 2 ? 'good' : 'plain'),
      tierName: rank === 1 ? '우승' : (rank === 2 ? '준우승' : '참가'),
      tierCls: rank === 1 ? 'great' : (rank === 2 ? 'good' : 'plain'),
      fx: fx, pay: 0, act: f.act, rank: rank, score: score, need: need, auto: batch ? 2600 : 0,
      rival: { n: fr3.n, img: fr3.img, score: rv },
      line: season.n + '의 ' + f.n + '이 시작됐다. ' + (rank === 1 ? '무대의 불빛이 그녀에게로 모였다.' : '무대 위의 공기가 차갑게 가라앉았다.'),
      gradeLine: '심사 점수 ' + fmt(score) + ' · 기준 ' + fmt(need) + ' · 라이벌 레아 ' + fmt(rv),
      reactLine: rivalLine
    };
    closeSheet();
    var done = function () {
      floaters(floatList(r));
      say(head + '\n' + body + '\n\n' + rivalLine + '\n\n점수 ' + fmt(score) + ' (기준 ' + fmt(need) + ' · 레아 ' + fmt(rv) + ')' +
        (fxSummary(r) ? '\n' + fxSummary(r) : ''));
      if (rank === 1) { sfx.fanfare(); voice('win'); } else sfx.ok();
      after(60, function () {
        advance();
        renderAll();
        if (batch) { batch.paused = false; after(520, batchStep); }
      });
    };
    if (window.RG_SCENE && RG_SCENE.play) RG_SCENE.play(res, done);
    else done();
  }

  /* ---------------- rendering ---------------- */
  function renderTop() {
    var bgEl = $('stageBg');
    if (bgEl) {
      var want = roomBgOf();
      if (bgEl.getAttribute('src') !== want) { bgEl.src = want; if (bgEl.classList) { bgEl.classList.remove('bgswap'); void bgEl.offsetWidth; bgEl.classList.add('bgswap'); } }
    }
    $('tbAge').textContent = S.age;
    $('tbDate').textContent = season().label + ' · 별력 ' + (S.age - 9) + '년 · ' + S.month + '월 ' + SLOTS[S.slot];
    if ($('tbSeason')) $('tbSeason').textContent = season().label;
    $('tbGold').textContent = fmt(S.gold);
    $('chipStage').textContent = S.age <= 12 ? '어린 시절' : (S.age <= 15 ? '소녀 시절' : '숙녀 시절');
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

  function renderStats() {
    var h = '';
    for (var i = 0; i < STAT_META.length; i++) {
      var m = STAT_META[i];
      var v = Math.round(S.st[m.k] || 0);
      var pct = m.k === 'stress' ? v : Math.min(100, v / 999 * 100);
      var danger = m.k === 'stress' && v >= 80;
      var b = totalBonus(m.k);
      h += '<div class="st' + (danger ? ' danger' : '') + '">' +
        '<span class="st-l">' + m.n + '</span>' +
        '<span class="st-bar"><b style="width:' + pct + '%;background:linear-gradient(90deg,' + m.c + 'aa,' + m.c + ')"></b></span>' +
        '<span class="st-n">' + v + '</span></div>';
    }
    var sh = shapeOf(S.body);
    var eq = window.RG_SHOP ? RG_SHOP.equippedName() : '';
    h += '<div class="st-body">' +
      '<span>신체</span>' +
      '<span class="sb-i">' + round1(S.body.h) + 'cm · ' + round1(S.body.w) + 'kg</span>' +
      '<span class="sb-shape">' + sh.n + '</span>' +
      (eq ? '<span class="sb-bonus">' + esc(eq) + '</span>' : '') +
      '</div>';
    $('stats').innerHTML = h;
  }

  function stageOf(age) { return age <= 12 ? 'child' : (age <= 15 ? 'teen' : 'adult'); }
  function outfitOf() {
    var o = S && S.wardrobe ? S.wardrobe.outfit : 'basic';
    return o || 'basic';
  }
  function girlSrc(stage, outfit) {
    var o = outfit || 'basic';
    if (o === 'basic') return A('assets/girl_' + stage + '.webp');
    return A('assets/girl_' + stage + '_' + o + '.webp');
  }
  var shownStage = null, shownOutfit = null;
  function renderGirl() {
    var st = stageOf(S.age), of = outfitOf();
    var img = $('girl'), wrap = $('girlWrap');
    if (!img) return;
    var src = girlSrc(st, of);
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
    var g = $('accG');
    if (!g) return;
    if (window.RG_SHOP && RG_SHOP.svgFor) {
      try { g.innerHTML = RG_SHOP.svgFor((S && S.wardrobe && S.wardrobe.acc) || []); return; } catch (e) {}
    }
    g.innerHTML = '';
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

  function renderAll() {
    after(0, refreshButlerDot);
    if (!S) return;
    renderTop();
    renderStats();
    renderGirl();
    renderCmd();
    var introOpen = $('introLayer') && !$('introLayer').hidden;
    var sheetClosed = $('sheetWrap') && $('sheetWrap').hidden;
    if (!S.ended && !batch && !introOpen && sheetClosed && !sheetLock && !busyLayer() && festivalDue()) {
      after(420, function () {
        if (S && festivalDue() && !sheetLock && $('sheetWrap').hidden && !busyLayer()) openFestival();
      });
    }
  }

  /* ---------------- sheets ---------------- */
  function openSheet(title, html, locked) {
    sheetLock = !!locked;
    $('sheetTitle').textContent = title;
    $('sheetBody').innerHTML = html;
    $('sheetWrap').hidden = false;
    $('sheetClose').hidden = !!locked;
    $('sheetBody').scrollTop = 0;
  }
  function closeSheet() {
    $('sheetWrap').hidden = true;
    $('sheetBody').innerHTML = '';
    sheetLock = false;
  }

  function rowAct(ico, name, sub, act, id, opts) {
    opts = opts || {};
    return '<div class="row' + (opts.disabled ? ' bad' : '') + '">' +
      '<div class="ico">' + ico + '</div>' +
      '<div class="txt"><div class="nm">' + name + (opts.tag ? ' <span class="tag">' + opts.tag + '</span>' : '') + '</div>' +
      '<div class="sub">' + sub + '</div></div>' +
      (opts.disabled ? '' : '<button class="go' + (opts.alt ? ' alt' : '') + '" data-act="' + act + '" data-id="' + id + '">' + (opts.btn || '실행') + '</button>') +
      '</div>';
  }

  function sheetTalk() {
    var h = '<p class="sheet-note">' + esc(S.name) + waGwa(S.name) + ' 이야기를 나눕니다. 대화는 시간을 쓰지 않지만, 한 순간에 세 번까지만 마음이 움직입니다.</p>';
    h += '<div class="lines"><span class="pill">친밀도 ' + S.aff + ' / 100</span><span class="pill">이번 순 대화 ' + S.talkSlot + ' / 3</span></div>';
    TALKS.forEach(function (t) {
      var sub = t.desc;
      var dis = (t.gold && S.gold + t.gold < 0) || S.talkSlot >= 3;
      h += rowAct(t.ico, t.n, sub, 'talk', t.id, { disabled: dis });
    });
    if (S.bday) {
      var z = zodiacOf(S.bday.m, S.bday.d);
      h += '<p class="sheet-note" style="margin-top:8px">생일 ' + S.bday.m + '월 ' + S.bday.d + '일 · ' + z.ico + ' ' + z.n + ' · ' + bloodOf(S.blood).n + '</p>';
    }
    openSheet('대화', h);
  }

  function sheetDiet() {
    var h = '<p class="sheet-note">한 순(10일)마다 자동으로 지출되는 식사입니다. 지금은 <b>' + DIETS[S.diet].n + '</b>. ' +
      '식단은 키와 체중, 체형에도 천천히 영향을 줍니다.</p>';
    Object.keys(DIETS).forEach(function (k) {
      var d = DIETS[k];
      var fxTxt = fxSummary(roll(d.fx)) || '체중 유지';
      var sub = d.desc + '<div style="margin-top:3px">' + (d.cost ? '비용 ' + d.cost + 'G / 순 · ' : '') + fxTxt + '</div>';
      var on = S.diet === k;
      h += '<div class="row">' +
        '<div class="ico">' + d.ico + '</div>' +
        '<div class="txt"><div class="nm">' + d.n + (on ? ' <span class="tag on">현재</span>' : '') + '</div><div class="sub">' + sub + '</div></div>' +
        (on ? '' : '<button class="go" data-act="diet" data-id="' + k + '">선택</button>') + '</div>';
    });
    var sh = shapeOf(S.body);
    h += '<p class="sheet-note" style="margin-top:8px">지금 몸무게 <b>' + round1(S.body.w) + 'kg</b> · ' + round1(S.body.h) + 'cm · <b>' + sh.n + '</b>' +
      ' (표준 ' + idealWeight(S.body.h) + 'kg)</p>';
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
        f.push((k === 'stress' ? '피로' : (LABEL[k] || k)) + ' ' + (k === 'stress' ? '+' : (e.fx[k] > 0 ? '+' : '')) + e.fx[k]);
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

  function planOverviewHTML() {
    var rem = planRemain();
    var tot = planTotals();
    var h = '<p class="sheet-note">' + season().label + ' <b>' + S.month + '월</b> · 한 달을 <b>상순·중순·하순</b> 세 칸으로 한 번에 편성합니다. ' +
      '칸을 눌러 활동을 고르고, 아래 <b>한 달 실행</b>을 누르면 세 장면이 이어서 펼쳐집니다.</p>';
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
      chips += '<i>' + (LABEL[k] || k) + ' +' + tot.fx[k] + '</i>';
    }
    if (chips) h += '<div class="plan-fx">' + chips + '</div>';

    if (tot.cost > S.gold) {
      h += '<p class="plan-warn">골드가 <b>' + fmt(tot.cost - S.gold) + 'G</b> 부족합니다. 수강료가 낮은 활동으로 바꾸거나 지금은 실행할 수 없습니다.</p>';
    }
    if (S.st.stress + (tot.fx.stress || 0) >= 86) {
      h += '<p class="plan-warn">피로가 86을 넘으면 달을 마치기 전에 앓아누울 수 있습니다.</p>';
    }
    if (tot.filled < tot.n) {
      h += '<p class="sheet-note">비어 있는 칸은 실행할 때 <b>자유 휴식</b>으로 채워집니다.</p>';
    }
    var runFrom = SLOTS[S.slot] + (rem.length > 1 ? ' → ' + SLOTS[2] : '');
    h += '<button class="btn btn-main wide plan-run" data-act="planRun"' + (tot.cost > S.gold ? ' disabled' : '') + '>' +
      '한 달 실행 · ' + runFrom + '</button>';
    h += '<p class="sheet-note" style="margin-top:8px">무사수행·왕실 알현을 다녀오면 그 순을 쓰고, 남은 순은 편성한 대로 이어집니다.</p>';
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
        f.push((k === 'stress' ? '피로' : (LABEL[k] || k)) + ' ' + (k === 'stress' ? '+' : (e.fx[k] > 0 ? '+' : '')) + e.fx[k]);
      }
      if (f.length) sub += ' · ' + f.join(' · ');
      if (r.k === 'class') sub += '<div style="margin-top:3px">' + CLASS_LV[classLvOf(it.id) - 1].n + (classNextOf(it.id) ? ' · 다음 단계까지 ' + classNextOf(it.id).need + '회' : ' · 최고 단계') + '</div>';
      if (r.k === 'job') sub += '<div style="margin-top:3px">일솜씨 ' + '★'.repeat(jobRepOf(it.id)) + '☆'.repeat(5 - jobRepOf(it.id)) + ' (' + ((S.jobCnt && S.jobCnt[it.id]) || 0) + '회)</div>';
      if (prob) sub += '<div style="margin-top:3px;color:#a44c3a">' + prob + '</div>';
      var on = (function () { var p = planGet(slot); return p && p.k === r.k && p.id === r.id; })();
      h += '<div class="row' + (dis ? ' bad' : '') + '">' +
        '<div class="ico">' + it.ico + '</div>' +
        '<div class="txt"><div class="nm">' + esc(it.n) + (on ? ' <span class="tag on">배정됨</span>' : '') + '</div>' +
        '<div class="sub">' + sub + '</div></div>' +
        (dis ? '' : '<div class="go2">' +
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

  function runMonth() {
    if (!S || S.ended) return;
    if (batch) return;
    if (S.ill > 0) { toast('몸져누워 있습니다. 회복한 뒤에 편성해 주세요'); return; }
    var rem = planRemain();
    var auto = 0;
    rem.forEach(function (i) { if (!planGet(i)) { planSet(i, 'rest', 'rest'); auto++; } });
    var tot = planTotals();
    if (tot.cost > S.gold) {
      toast('골드가 ' + fmt(tot.cost - S.gold) + 'G 부족합니다. 편성을 조금 줄여 주세요');
      sheetSchedule();
      return;
    }
    batch = { log: [], gold0: S.gold, stress0: S.st.stress, month0: S.month, age0: S.age, auto: auto };
    planEditSlot = null;
    closeSheet();
    if (auto) toast('비어 있던 ' + auto + '칸은 자유 휴식으로 채웠습니다');
    save();
    after(180, batchStep);
  }

  function batchStep() {
    if (!batch) return;
    if (!S || S.ended) { batch = null; renderAll(); return; }
    if (S.age !== batch.age0 || S.month !== batch.month0) { finishMonth(); return; }
    if (S.ill > 0) {
      batch = null;
      toast('몸져누워 이번 달을 다 마치지 못했습니다');
      say('이불 속에서 눈을 떴다. 창밖은 이미 다음 순이 지나 있었다…');
      save(); renderAll();
      return;
    }
    if (festivalDue()) { batch.paused = true; openFestival(); return; }
    var sp = planGet(S.slot) || specOf('rest', 'rest');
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
      toast('골드가 모자라 ' + SLOTS[S.slot] + '은(는) 휴식으로');
      sp = specOf('rest', 'rest'); kind = 'rest'; item = planItem(sp); cost = 0;
    }
    if (cost) S.gold -= cost;
    planMark(S.slot, sp);
    planDel(S.slot);
    var res = rollActivity(kind, item);
    res.cost = cost;
    res.slotIdx = S.slot;
    res.nextLabel = batchNextLabel();
    res.auto = 1700;          /* month run: the results close by themselves */
    if (window.RG_SCENE && RG_SCENE.play) RG_SCENE.play(res, function () { batchCommit(res); });
    else batchCommit(res);
  }

  function batchCommit(res) {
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
    if (batch) after(460, batchStep);
  }

  function finishMonth() {
    var b = batch;
    batch = null;
    if (!b) return;
    save();
    renderAll();
    if (S.ended) return;
    openMonthSummary(b);
  }

  function openMonthSummary(b) {
    var dGold = S.gold - b.gold0;
    var dStress = Math.round(S.st.stress - b.stress0);
    var h = '<p class="sheet-note"><b>' + b.month0 + '월</b>을 마쳤습니다. ' + esc(S.name) + '은(는) ' + S.age + '세 ' + S.month + '월 상순으로 넘어갑니다.</p>';
    var adv = butlerAdvice().slice(0, 2);
    if (adv.length) {
      h += '<div class="butler-card"><img src="' + A('assets/butler.webp') + '" alt="집사 알프레드">' +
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
    h += '<button class="btn btn-main wide" data-act="planOpen">' + S.month + '월 편성하기</button>';
    h += '<button class="btn btn-ghost wide" data-act="sumClose" style="margin-top:8px">닫기</button>';
    openSheet(b.month0 + '월 정산', h);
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
    { id: 'grace80', n: '궁정의 예법', t: '기품 80에 이르렀다', gold: 200, fame: 2, ico: '⚜️' }
  ];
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
    h += '<div class="career-say">' + V3(S.age, '"아빠, ' + c.worry + '"', '"아빠, ' + c.worry + '"', '"아버지, ' + c.worry + '"') + '</div>';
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
    return S.age >= AREAS[i].minAge;                  /* 그 전에도 나이가 되면 열린다 */
  }
  function nextAreaOf(id) {
    var i = areaIndex(id);
    return (i >= 0 && i + 1 < AREAS.length) ? AREAS[i + 1] : null;
  }
  function areaLockNote(a) {
    if (areaUnlocked(a.id)) return '';
    var prev = AREAS[areaIndex(a.id) - 1];
    return '앞 장 「' + prev.n + '」의 보스를 처치하면 열립니다';
  }

  function sheetAdventure() {
    var h = '<p class="sheet-note">한 순(10일)을 씁니다. 탐험 맵에서 직접 걸어 다니며 보물과 보스를 찾습니다. <b>피로 ' + Math.round(S.st.stress) + '</b></p>';
    AREAS.forEach(function (a) {
      var locked = !areaUnlocked(a.id);
      var young = S.age < a.minAge;
      var tired = S.st.stress >= 92;
      var dis = locked || young || tired;
      var cleared = areaCleared(a.id);
      var note = [];
      if (cleared) note.push('<span class="tag on">돌파</span>');
      if (locked) note.push('<span class="tag warn">잠김</span>');
      else if (!young && !cleared) note.push('<span class="tag">해금</span>');
      var sub = a.desc + '<div style="margin-top:3px">보수 ' + fmt(a.gold[0]) + '~' + fmt(a.gold[1]) + 'G · 피로 +' + a.stress[0] + '~' + a.stress[1] +
        ' · 보스 ' + BOSSES[a.id].n + '</div>' +
        (locked ? '<div style="margin-top:3px;color:#a44c3a">' + areaLockNote(a) + '</div>' : '') +
        (young && !locked ? '<div style="margin-top:3px;color:#a44c3a">' + a.minAge + '세부터 걸어 들어갈 수 있습니다 (지금 ' + S.age + '세)</div>' : '') +
        (tired && !locked ? '<div style="margin-top:3px;color:#a44c3a">피로가 92를 넘어 출발할 수 없습니다. 먼저 쉬어 주세요</div>' : '');
      h += '<div class="row' + (dis ? ' bad' : '') + '" style="align-items:flex-start">' +
        '<div class="ico">' + a.ico + '</div>' +
        '<div class="txt"><div class="nm">' + a.n + ' ' + note.join(' ') + '</div><div class="sub">' + sub + '</div></div>' +
        (dis ? '' : '<button class="go" data-act="trip" data-id="' + a.id + '">출발</button>') +
        '</div>';
    });
    h += '<div style="margin:10px 0 0;border-radius:12px;overflow:hidden;border:1px solid rgba(120,90,50,.25)">' +
      '<img src="' + A('assets/event_adventure.webp') + '" alt="무사수행" style="display:block;width:100%;height:auto"></div>';
    openSheet('무사수행', h);
  }

  function sheetCourt() {
    var st = statView();
    var h = '<div style="border-radius:12px;overflow:hidden;border:1px solid rgba(120,90,50,.25);margin-bottom:10px">' +
      '<img src="' + A('assets/scene_court.webp') + '" alt="왕성" style="display:block;width:100%;height:auto"></div>';
    h += '<p class="sheet-note">왕성의 문은 기품과 이름을 봅니다. 알현은 한 순을 씁니다. ' +
      '지금 기품 <b>' + Math.round(st.grace) + '</b> · 명성 <b>' + S.fame + '</b> · 알현 단계 <b>' + (S.audienceLv || 0) + '</b></p>';
    AUDIENCE.forEach(function (a) {
      var ok = audienceAvail(a);
      var done = (S.audienceLv >= a.lv && a.lv < 3);
      var req = [];
      if (a.req.grace) req.push('기품 ' + a.req.grace);
      if (a.req.fame) req.push('명성 ' + a.req.fame);
      if (a.req.etiquette) req.push('예법 ' + CLASS_LV[a.req.etiquette - 1].n);
      if (a.lv >= 2) req.push('12세부터');
      var sub = a.desc + '<div style="margin-top:3px">필요 ' + (req.join(' · ') || '없음') +
        '</div><div style="margin-top:2px">보상 ' + (fxSummary(roll(a.fx)) || '인맥') + ' · 친밀도 +' + a.aff + '</div>';
      h += rowAct(a.ico, a.n, sub, 'audience', a.id, { disabled: !ok, tag: done ? '이미 만남' : (ok ? '' : '조건 미달'), btn: '알현' });
    });
    h += '<p class="sheet-note" style="margin-top:8px">알현으로 인맥을 쌓으면 특별한 결말의 문이 열립니다.</p>';
    openSheet('왕실 알현', h);
  }

  function sheetHospital() {
    var h = '<p class="sheet-note">' + (S.ill > 0 ? '지금 <b>' + esc(S.name) + '이(가) 앓아누워 있습니다.</b>' : '지금은 건강합니다. 그래도 진찰은 언제든 받을 수 있습니다.') +
      '<br>현재 피로도 <b>' + Math.round(S.st.stress) + '</b> / 100</p>';
    h += rowAct('🩺', '진찰과 치료', '병을 즉시 낫게 하고 피로를 40 내립니다.<div style="margin-top:3px">비용 200G</div>', 'heal', 'cure', { disabled: S.gold < 200, btn: '치료' });
    h += rowAct('🌿', '온천 요양', '이틀을 쉬며 피로를 70 내립니다.<div style="margin-top:3px">비용 450G · 2순 소모</div>', 'heal', 'spa', { disabled: S.gold < 450, btn: '요양' });
    openSheet('병원', h);
  }

  function sheetMenu() {
    var h = '';
    var z = zodiacOf(S.bday.m, S.bday.d);
    h += '<div class="lines"><span class="pill">' + esc(S.name) + ' · ' + S.age + '세</span><span class="pill">친밀도 ' + S.aff + '</span>' +
      '<span class="pill">명성 ' + S.fame + '</span><span class="pill">' + S.turns + '순 진행</span>' +
      '<span class="pill">' + z.ico + ' ' + z.n + '</span><span class="pill">' + bloodOf(S.blood).n + '</span>' +
      '<span class="pill">' + round1(S.body.h) + 'cm · ' + round1(S.body.w) + 'kg</span></div>';
    h += rowAct('🎩', '집사에게 조언 듣기', '알프레드가 피로·질병·축제·생일·진로를 짚어 드립니다.', 'menu', 'butler', { btn: '듣기' });
    h += rowAct(S.diff === 'hard' ? '🔥' : (S.diff === 'easy' ? '🌿' : '⚖️'), '난이도 · 아버지의 내력',
      '지금 난이도는 ' + diffDef().n + '(' + diffDef().tag + '), 내력은 ' + originDef().n + '입니다.', 'menu', 'difficulty', { btn: '변경' });
    h += rowAct('💾', '저장하기', '지금 상태를 기록합니다. 진행 중에는 자동으로도 저장됩니다.', 'menu', 'save', { btn: '저장' });
    h += rowAct('📖', '기록', '해마다의 기록과 두 축제의 성적, 몸의 성장을 봅니다.', 'menu', 'diary', { btn: '열기' });
    h += rowAct('❓', '게임 안내', '진행 방식과 능력치·수업 숙련도·알현·결말을 짧게 설명합니다.', 'menu', 'guide', { btn: '보기' });
    h += rowAct('🏆', '엔딩 도감', '지금까지 만난 결말을 모아 봅니다.', 'menu', 'dex', { btn: '열기' });
    var achvGot = achvList().filter(function (x) { return x.at; }).length;
    if (careerDue() || S.careerYear) {
      var cRoute = '';
      CAREER.forEach(function (x) { if (x.k === topStatKey()) cRoute = x.route; });
      h += rowAct('💬', '딸의 고민 · 진로', careerDue() ? '지금 이야기하고 싶어 합니다 (' + S.age + '세)' : ('최근 상담 ' + S.careerYear + '세 · ' + cRoute + ' 쪽'), 'menu', 'career', { btn: careerDue() ? '듣기' : '다시' });
    }
    h += rowAct('🏅', '업적과 칭호', '이룬 업적 <b>' + achvGot + '</b> / ' + ACHV.length + ' · 보상 골드와 명성', 'menu', 'achv', { btn: '보기' });
    h += rowAct(settings.muted ? '🔇' : '🔔', '배경음과 효과음', settings.muted ? '지금은 꺼져 있습니다.' : '지금은 켜져 있습니다. (BGM·효과음 함께)', 'menu', 'mute', { btn: settings.muted ? '켜기' : '끄기' });
    h += rowAct(settings.voice === false ? '🔕' : '🗣️', '딸의 목소리', settings.voice === false ? '지금은 꺼져 있습니다.' : ('나이대에 맞는 목소리가 상황마다 들립니다 (' + (S.age >= 16 ? '16~20세 톤' : (S.age >= 13 ? '13~15세 톤' : '10~12세 톤')) + ')'), 'menu', 'voice', { btn: settings.voice === false ? '켜기' : '끄기' });
    var bondTxt = ['lea', 'kailyn', 'luna'].map(function (id) {
      var r = rivalById(id);
      return esc(r.n) + ' ' + bondLabel(bondOf(id));
    }).join(' · ');
    h += rowAct('⚔️', '라이벌 3인', bondTxt + (S.prince ? '<div style="margin-top:3px">왕자 호감 ' + S.prince + ' / 100</div>' : ''), 'menu', 'bonds', { btn: '보기' });
    var wcur = currentWeapon();
    h += rowAct('🗡️', '장비와 모험', (wcur.id === 'none' ? '맨손' : wcur.n) + ' · 텐트 ' + ((S.arms && S.arms.tent) || 0) + '벌 · 물약 ' + ((S.items && S.items.potion) || 0), 'menu', 'gear', { btn: '상점' });
    h += rowAct('🕯️', '새로 시작', '지금 기록을 지우고 처음부터 시작합니다. (엔딩 도감은 남습니다)', 'menu', 'restart', { btn: '새 게임' });
    h += '<p class="sheet-note" style="margin-top:8px">이야기와 그림, 음악은 모두 이 게임을 위해 새로 만든 것입니다.</p>';
    openSheet('기록', h);
  }

  function sheetGuide() {
    var rows = [
      ['🕰️', '진행', '한 달을 상순·중순·하순 세 칸으로 나눠 보냅니다. 10세 1월부터 20세 12월까지, 모두 132개월입니다.'],
      ['📜', '스케줄', '스케줄을 열면 이번 달 세 칸이 보입니다. 칸을 눌러 수업·아르바이트·휴식을 배정하고 <b>한 달 실행</b>을 누르면 상순→중순→하순 장면이 이어서 펼쳐집니다. 예상 수강료·급여·피로를 실행 전에 확인할 수 있습니다.'],
      ['📜', '수업', '초급·중급·상급으로 숙련도가 오릅니다. 같은 수업을 6회·15회 들으면 단계가 오르고, 수강료와 상승폭이 함께 커집니다.'],
      ['🌾', '아르바이트', '같은 일을 세 번 하면 일솜씨 평가(★)가 오릅니다. 평가가 높으면 급여가 오르고 이름도 알려집니다.'],
      ['👗', '상점', '의상과 장신구를 사서 입을 수 있습니다. 능력치가 조금 오르고, 방 안의 모습이 실제로 바뀝니다.'],
      ['👑', '알현', '기품과 명성이 오르면 왕성의 수문장·신하·왕족을 만날 수 있습니다. 인맥은 특별한 결말의 조건이 됩니다.'],
      ['🍲', '식단·몸', '식단과 활동에 따라 체중이 변하고, 나이에 따라 키가 자랍니다. 체형은 매력과 체력에 조금씩 영향을 줍니다.'],
      ['🌫️', '피로도', '80을 넘으면 몸이 상하고, 88을 넘은 채로 진행하면 앓아눕습니다. 병원이나 휴식이 필요합니다.'],
      ['⚔️', '무사수행', '십자키·방향키·칸 터치로 탐험 맵을 걸어 다닙니다. 보물·야영지·몬스터·지역 보스가 있습니다.'],
      ['🎪', '수확제', '매년 10월 중순에 열립니다. 무투·예술·미인 중 하나에 출전해 능력치로 등수를 정합니다.'],
      ['⚔️', '전투', '주문을 누르면 화염구·빙결창·번개 연쇄·치유의 빛·보호 결계·별의 참격 여섯 가지 속성 마법을 고를 수 있습니다. 상점에서 무기를 사면 검격과 주문이 함께 강해집니다.'],
      ['⛺', '텐트', '상점에서 텐트를 사면 무사수행 중 모닥불을 피우고 기력을 크게 회복할 수 있습니다. 밤에는 몬스터가 몰려올 수도 있습니다.'],
      ['🌙', '밤일', '17세부터 밤 아르바이트가 열립니다. 보수는 매우 높지만 도덕성과 기품이 깎이고, 단속·소문 같은 위험이 따릅니다.'],
      ['🏆', '결말', '20세 12월 마지막 날, 능력치와 인맥으로 ' + ENDINGS.length + '가지 결말 중 하나에 닿습니다. 결말은 전용 일러스트와 함께 도감에 남습니다.']
    ];
    var h = '<p class="sheet-note">처음이시면 이것만 읽어도 충분합니다.</p>';
    rows.forEach(function (r) {
      h += '<div class="row" style="align-items:flex-start">' +
        '<div class="ico">' + r[0] + '</div>' +
        '<div class="txt"><div class="nm">' + r[1] + '</div><div class="sub">' + r[2] + '</div></div></div>';
    });
    h += '<a class="btn btn-main wide" style="margin-top:6px" href="prompt:여왕이 되는 시간 어떻게 키우면 좋을지 조언해 줘">동자에게 키우는 법 묻기</a>';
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
    var list = achvList();
    var got = list.filter(function (x) { return x.at; }).length;
    var h = '<p class="sheet-note">업적 <b>' + got + '</b> / ' + list.length + ' · 업적을 이루면 골드와 명성이 함께 옵니다.</p>';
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

  function sheetDex() {
    var arr = store.get(K_ARCH, []);
    if (!Array.isArray(arr)) arr = [];
    var got = {};
    arr.forEach(function (a) { got[a.id] = a; });
    var h = '<p class="sheet-note">발견한 결말 <b>' + Object.keys(got).length + '</b> / ' + ENDINGS.length + '</p>';
    h += '<div class="dex-grid">';
    ENDINGS.forEach(function (e) {
      var g = got[e.id];
      h += '<button class="dex-card' + (g ? '' : ' locked') + '" data-act="dexview" data-id="' + e.id + '">' +
        '<span class="dex-art"><img src="' + e.img + '" alt="' + esc(g ? e.title : '미발견 결말') + '" loading="lazy"></span>' +
        '<span class="dex-rank">' + e.rank + '</span>' +
        '<b class="dex-name">' + (g ? esc(e.title) : '???') + '</b>' +
        (g ? '<span class="dex-sub">' + esc(g.name) + ' · ' + (g.st ? ('기품 ' + g.st.grace + ' · 매력 ' + g.st.charm) : '') + '</span>' : '<span class="dex-sub">아직 만나지 못한 결말</span>') +
        '</button>';
    });
    h += '</div>';
    h += '<p class="sheet-note" style="margin-top:8px">결말 카드를 누르면 일러스트와 전문을 봅니다.</p>';
    openSheet('엔딩 도감 · ' + ENDINGS.length + '종', h);
  }

  function sheetDexView(id) {
    var e = null;
    ENDINGS.forEach(function (x) { if (x.id === id) e = x; });
    if (!e) return;
    var arr = store.get(K_ARCH, []);
    var g = null;
    (Array.isArray(arr) ? arr : []).forEach(function (a) { if (a.id === id && !g) g = a; });
    var h = '<div class="dex-hero"><img src="' + e.img + '" alt="' + esc(e.title) + '"></div>';
    h += '<div class="lines" style="margin-top:8px"><span class="pill">' + e.rank + '</span><span class="pill">' + (g ? '달성' : '미발견') + '</span>' +
      (g ? '<span class="pill">' + esc(g.name) + ' · 친밀도 ' + (g.aff || 0) + '</span>' : '') + '</div>';
    h += '<p class="sheet-note" style="margin-top:8px">' + (g ? esc(e.text) : '아직 이 결말을 만나지 못했습니다. 조건이 다른 육성으로 다시 도전해 보세요.') + '</p>';
    h += '<button class="pq wide back" data-act="dexback">← 도감으로 돌아가기</button>';
    openSheet(e.title, h);
  }

  /* ---------------- ending ---------------- */
  function showEnding(e) {
    $('endingLayer').hidden = false;
    $('endKicker').textContent = '20세 12월 · 마지막 날';
    $('endTitle').textContent = e.title;
    $('endRank').textContent = 'RANK ' + e.rank;
    var art = $('endArt');
    if (art) { art.src = A(e.img || ('assets/end_' + e.id + '.webp')); art.alt = e.title; }
    var famTail = S.origin === 'noble'
      ? '\n\n몰락한 가문의 이름은 그날 다시 불렸다. 아버지는 오래된 문장이 새겨진 은식기를 닦아 두었다.'
      : '\n\n아버지가 물려준 것은 이름이 아니라 저택과 규율이었다. 그것으로 충분했다.';
    $('endText').textContent = e.text + famTail;
    $('endTimeline').innerHTML =
      '<figure><img src="' + girlSrc('child', outfitOf()) + '" alt="10세"><figcaption>10세</figcaption></figure>' +
      '<figure><img src="' + girlSrc('teen', outfitOf()) + '" alt="13세"><figcaption>13세</figcaption></figure>' +
      '<figure><img src="' + girlSrc('adult', outfitOf()) + '" alt="16세"><figcaption>16세</figcaption></figure>' +
      '<figure><img src="' + girlSrc('adult', outfitOf()) + '" alt="20세"><figcaption>20세</figcaption></figure>';
    var st = S.st;
    var order = ['hp', 'str', 'int', 'grace', 'charm', 'moral', 'faith', 'art', 'sense'];
    var h = '';
    order.forEach(function (k) {
      h += '<div class="es"><span>' + LABEL[k] + '</span><b>' + Math.round(st[k]) + '</b></div>';
    });
    h += '<div class="es"><span>소지금</span><b>' + fmt(S.gold) + ' G</b></div>';
    h += '<div class="es"><span>친밀도 · 명성</span><b>' + S.aff + ' · ' + S.fame + '</b></div>';
    h += '<div class="es"><span>신체</span><b>' + round1(S.body.h) + 'cm · ' + round1(S.body.w) + 'kg</b></div>';
    h += '<div class="es"><span>알현</span><b>' + (S.audienceLv || 0) + '단계</b></div>';
    $('endStats').innerHTML = h;
    sfx.fanfare();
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

  /* ---- title: 난이도 / 아버지의 내력 ---- */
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
      if (!box.children.length) {
        var h = '';
        for (var i = 0; i < ORIGIN_ORDER.length; i++) {
          var o = ORIGINS[ORIGIN_ORDER[i]];
          h += '<button class="og" data-origin="' + o.id + '"><i>' + o.ico + '</i>' +
            '<span><b>' + esc(o.n) + '</b><span>' + esc(o.perk) + '</span></span></button>';
        }
        box.innerHTML = h;
      }
      for (var j = 0; j < box.children.length; j++) {
        var c = box.children[j];
        if (c.dataset && c.dataset.origin === pickedOrigin) c.classList.add('on');
        else c.classList.remove('on');
      }
    }
    var og = ORIGINS[pickedOrigin] || ORIGINS.noble;
    var el2 = $('introOriginNote');
    if (el2) {
      var roomName = { noble: '샹들리에가 남은 귀족 저택의 방', merchant: '융단과 금화가 있는 상인의 방', mage: '마도서와 수정구슬의 서재', knight: '장검과 문장이 걸린 기사 가문의 방', mercenary: '벽난로가 따뜻한 용병의 오두막' }[og.room] || '귀족 저택의 방';
      el2.innerHTML = '시작 소지금 <b>' + fmt(startGoldOf(og.id)) + 'G</b> · ' + esc(og.perk) +
        '<br>집 · <b>' + roomName + '</b><br>' + esc(og.line);
    }
  }

  function startGame(name) {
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
    save();
    $('introLayer').hidden = true;
    if ($('titleLayer')) $('titleLayer').hidden = true;
    openingBg(false);
    $('endingLayer').hidden = true;
    renderAll();
    playBgm();
    sayIntro('시작', '한때 왕실의 초대를 받던 가문이었습니다. 지금은 작은 저택, 남은 것은 이름과 규율뿐입니다. 오늘부터 ' + esc(S.name) + waGwa(S.name) + ' 함께 삽니다. ' +
      '스케줄에서 <b>상순·중순·하순</b> 세 칸을 한 번에 짜고, 대화로 마음을 쌓아 주세요. 20세의 마지막 날, 그녀는 어떤 어른이 되어 있을까요.',
      z.ico + ' ' + z.n + ' · ' + b.n + ' · 화면 아무 곳이나 누르면 이 안내가 사라집니다');
    after(700, function () { voice('greet'); });
    tone(523, 0.14, 'sine', 0.05);
    after(140, function () { tone(784, 0.22, 'sine', 0.045); });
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
      rb.textContent = can ? '이어하기 · ' + saved.name + ' ' + saved.age + '세 ' + saved.month + '월' : '이어하기';
    }
    var nb = $('btnTitleNew');
    if (nb) nb.textContent = '새로 시작하기';
  }

  function showSetup() {
    if ($('titleLayer')) $('titleLayer').hidden = true;
    if ($('introLayer')) $('introLayer').hidden = false;
    openingBg(true);
    fillBirthdayInputs();
    syncSign();
    syncBlood();
    syncDiff();
    syncOrigin();
    var saved = savedGame();
    var lede = $('introLede');
    if (lede) {
      lede.textContent = saved && saved.ended
        ? saved.name + '의 이야기는 끝났습니다. 새 이야기를 시작해 보세요.'
        : '한때 왕실의 초대를 받던 가문. 몰락한 뒤 남은 것은 이 저택과 이름뿐입니다. 열 살 소녀와 당신의 열 해가 여기서 시작됩니다.';
    }
    if ($('nameInput')) $('nameInput').value = '세라';
    var box = $('introBtns');
    if (box) {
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
    if (act === 'planClear') { S.plan = {}; toast('편성을 비웠습니다'); sheetSchedule(); return; }
    if (act === 'planRun') { runMonth(); return; }
    if (act === 'planOpen') { planEditSlot = null; sheetSchedule(); return; }
    if (act === 'sumClose') { closeSheet(); return; }
    if (act === 'talk') { doTalk(id); return; }
    if (act === 'rival') { doRival(id); return; }
    if (act === 'drama') { doDrama(id); return; }
    if (act === 'dexview') { sheetDexView(id); return; }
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
    if (act === 'heal') { doHeal(id); return; }
    if (act === 'audience') { doAudience(id); return; }
    if (RG_ACTS[act]) { RG_ACTS[act](id); return; }
    if (act === 'menu') {
      if (id === 'save') { hardSave(); return; }
      if (id === 'diary') { sheetDiary(); return; }
      if (id === 'guide') { sheetGuide(); return; }
      if (id === 'butler') { sheetButler(); return; }
      if (id === 'difficulty') { sheetDiff(); return; }
      if (id.indexOf('diff:') === 0) { setDiff(id.slice(5)); return; }
      if (id === 'dex') { sheetDex(); return; }
      if (id === 'achv') { sheetAchv(); return; }
      if (id === 'career') { openCareer(); return; }
      if (id === 'voice') {
        settings.voice = settings.voice === false;
        store.set(K_SET, settings);
        toast(settings.voice ? '딸의 목소리를 켰습니다' : '딸의 목소리를 껐습니다');
        if (settings.voice) voice('greet');
        sheetMenu();
        return;
      }
      if (id === 'bonds') { sheetBonds(); return; }
      if (id === 'gear') { closeSheet(); if (RG_SHOP) { RG_SHOP.tab('adventure'); RG.cmds.shop(); } return; }
      if (id === 'mute') {
        settings.muted = !settings.muted;
        store.set(K_SET, settings);
        syncBgm();
        toast(settings.muted ? '소리를 껐습니다' : '소리를 켰습니다');
        sheetMenu();
        return;
      }
      if (id === 'restart') {
        var h = '<p class="sheet-note">정말 새로 시작할까요? 지금 ' + esc(S.name) + '의 기록은 사라집니다. (엔딩 도감은 남습니다)</p>' +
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
    sfx.click();
    if (RG_CMDS[c]) { RG_CMDS[c](); return; }
    if (c === 'talk') { if (window.RG_CHAT) RG_CHAT.open(); else sheetTalk(); }
    else if (c === 'diet') sheetDiet();
    else if (c === 'schedule') sheetSchedule();
    else if (c === 'adventure') sheetAdventure();
    else if (c === 'court') sheetCourt();
    else if (c === 'hospital') sheetHospital();
    else if (c === 'menu') sheetMenu();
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
    if (S.ill > 0) out.push({ ico: '🩺', warn: true, k: '건강', t: '아가씨가 앓아누우셨습니다. 오늘은 편성을 비우시고 병원에 모셔 가십시오. 무리하시면 한 달을 잃으십니다.' });
    if (S.st.stress >= 70) out.push({ ico: '🌙', warn: true, k: '피로', t: '피로가 ' + Math.round(S.st.stress) + '입니다. 이대로 몰아붙이면 다음 순에 앓아누우실 수 있습니다. 하순 한 칸은 휴식이나 여행으로 비워 두시지요.' });
    else if (S.st.stress >= 55) out.push({ ico: '🍵', k: '피로', t: '피로가 ' + Math.round(S.st.stress) + '까지 올랐습니다. 저녁 대화나 가벼운 휴식으로 조금 덜어 두시면 다음 달이 편합니다.' });
    if (S.month === 3 || S.month === 9) out.push({ ico: '🎪', k: '축제', t: (S.month === 3 ? '4월 봄 왕국 축전' : '10월 왕국 수확제') + '이 다음 달입니다. 출전하실 종목을 정하고, 그 능력치에 이번 달 마지막 순을 쓰시면 좋겠습니다.' });
    if (S.bday && ((S.month % 12) + 1 === S.bday.m)) out.push({ ico: '🎂', k: '생일', t: '다음 달은 아가씨의 생일입니다. 작은 선물 한 가지와 따뜻한 한 마디면 마음이 크게 움직입니다.' });
    if (S.talkSlot === 0) out.push({ ico: '💬', k: '대화', t: '이번 달 아직 대화를 나누지 않으셨습니다. 대화 세 번은 어떤 수업보다 값집니다.' });
    if (S.gold < 60 && S.month > 1) out.push({ ico: '🪙', warn: true, k: '살림', t: '금고가 ' + fmt(S.gold) + 'G입니다. 다음 달 수강료를 감당하시려면 이번 순은 알바로 채우시는 편이 안전합니다.' });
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
    var h = '<div class="butler-card"><img src="' + A('assets/butler.webp') + '" alt="집사 알프레드">' +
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
    sheetMenu();
  }

  function refreshButlerDot() {
    var dot = $('tbButlerDot');
    if (!dot) return;
    dot.hidden = !butlerAlert();
  }

  /* module registry */
  var RG_CMDS = {}, RG_ACTS = {};

  function packImages() {
    if (!window.__ASSETS) return;
    var imgs = document.querySelectorAll('img[data-a],img[src^="assets/"]');
    for (var i = 0; i < imgs.length; i++) {
      var p = imgs[i].getAttribute('data-a') || imgs[i].getAttribute('src');
      if (p && __ASSETS[p]) imgs[i].src = __ASSETS[p];
    }
  }

  function mapAssetTables() {
    ENDINGS.forEach(function (e) { if (e.img) e.img = A(e.img); });
    Object.keys(FOES || {}).forEach(function (k) { (FOES[k] || []).forEach(function (f) { if (f.img) f.img = A(f.img); }); });
    Object.keys(BOSSES || {}).forEach(function (k) { if (BOSSES[k] && BOSSES[k].img) BOSSES[k].img = A(BOSSES[k].img); });
    Object.keys(RIVALS || {}).forEach(function (k) { if (RIVALS[k] && RIVALS[k].img) RIVALS[k].img = A(RIVALS[k].img); });
  }

  function init() {
    mapAssetTables();
    packImages();
    if (!document._assetHook) {
      document._assetHook = true;
      document.addEventListener('error', function (e) {
        var el = e.target;
        if (!el || !el.getAttribute) return;
        var p = el.getAttribute('src');
        if (p && window.__ASSETS && __ASSETS[p] && !el._assetFixed) {
          el._assetFixed = true;
          el.src = __ASSETS[p];
        }
      }, true);
    }
    initBgm();
    initSceneBgm();
    initVoice();
    armBgmOnce();
    var cm = $('cmdbar');
    if (cm) cm.addEventListener('click', onCmdClick);
    var sb = $('sheetBody');
    if (sb) sb.addEventListener('click', onSheetClick);
    if ($('sheetClose')) $('sheetClose').addEventListener('click', function () { if (!sheetLock) { sfx.click(); closeSheet(); } });
    if ($('sheetScrim')) $('sheetScrim').addEventListener('click', function () { if (!sheetLock) { sfx.click(); closeSheet(); } });
    if ($('stage')) $('stage').addEventListener('click', onStageTap);
    if ($('uiChip')) $('uiChip').addEventListener('click', function (e) { if (e && e.stopPropagation) e.stopPropagation(); setFocus(false); });
    if ($('btnMenu')) $('btnMenu').addEventListener('click', function () { if (S) { sfx.click(); sheetMenu(); } });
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
      S = null; shownStage = null; shownOutfit = null;
      showTitle();
    });
    if ($('btnTitleNew')) $('btnTitleNew').addEventListener('click', function () { sfx.ok(); showSetup(); });
    if ($('btnBackTitle')) $('btnBackTitle').addEventListener('click', function () { sfx.click(); showTitle(); });
    if ($('btnTitleDex')) $('btnTitleDex').addEventListener('click', function () { sfx.click(); S = S || freshState('세라'); sheetDex(); });
    if ($('btnTitleResume')) $('btnTitleResume').addEventListener('click', function () {
      var s = savedGame();
      if (!s || s.ended) { toast('이어갈 기록이 없습니다'); return; }
      S = s; shownStage = null; shownOutfit = null;
      $('titleLayer').hidden = true;
      openingBg(false);
      renderAll();
      playBgm();
      say(s.name + '의 기록을 불러왔습니다. ' + s.age + '세 ' + s.month + '월 ' + SLOTS[s.slot || 0] + '부터 이어갑니다.');
      sfx.ok();
    });
    if ($('btnEndDex')) $('btnEndDex').addEventListener('click', function () { S = S || freshState('세라'); sheetDex(); });
    if ($('btnIntroDex')) $('btnIntroDex').addEventListener('click', function () { sfx.click(); S = S || freshState('세라'); sheetDex(); });
    if ($('nameInput')) $('nameInput').addEventListener('keydown', function (e) { if (e.key === 'Enter') { sfx.ok(); startGame($('nameInput').value); } });
    var dbox = $('introDiff');
    if (dbox) dbox.addEventListener('click', function (e) {
      var el = closestData(e.target, 'diff');
      if (!el) return;
      pickedDiff = el.dataset.diff; syncDiff(); sfx.click();
    });
    var obox = $('introOrigin');
    if (obox) obox.addEventListener('click', function (e) {
      var el = closestData(e.target, 'origin');
      if (!el) return;
      pickedOrigin = el.dataset.origin; syncOrigin(); sfx.click();
    });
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
  var RG = {
    get S() { return S; },
    set S(v) { S = v; },
    get settings() { return settings; },
    store: store, K: { SAVE: K_SAVE, ARCH: K_ARCH, SET: K_SET },
    rnd: rnd, pick: pick, clamp: clamp, fmt: fmt, esc: esc, after: after, round1: round1, A: A,
    roll: roll, applyFx: applyFx, fxSummary: fxSummary, floatList: floatList, floaters: floaters,
    toast: toast, say: say, sfx: sfx,
    save: save, renderAll: renderAll, advance: advance, settleTrip: settleTrip,
    statView: statView, equipBonus: equipBonus, bodyBonus: bodyBonus, totalBonus: totalBonus,
    openSheet: openSheet, closeSheet: closeSheet, rowAct: rowAct,
    classLvOf: classLvOf, classCntOf: classCntOf, classCostOf: classCostOf, classNextOf: classNextOf,
    jobRepOf: jobRepOf, jobPayMul: jobPayMul,
    stageOf: stageOf, girlSrc: girlSrc, outfitOf: outfitOf,
    zodiacOf: zodiacOf, bloodOf: bloodOf, shapeOf: shapeOf, idealWeight: idealWeight, heightAt: heightAt,
    openBattle: openBattle, battleAction: battleAction, endBattle: endBattle,
    playBgm: playBgm, syncBgm: syncBgm, bgmScene: rgBgmScene, addGold: addGold,
    rivalName: rivalName, rivalScore: rivalScore, rivalTier: rivalTier, rivalEncounter: rivalEncounter,
    openChat: function () { if (window.RG_CHAT) window.RG_CHAT.open(); },
    FEST_SEASON: FEST_SEASON,
    fresh: freshState, migrate: migrate, finishGame: finishGame, showEnding: showEnding,
    startGame: startGame, openFestival: openFestival, doFestival: doFestival, festivalDue: festivalDue,
    sheetSchedule: sheetSchedule, sheetMenu: sheetMenu, sheetDiet: sheetDiet, sheetTalk: sheetTalk, sheetDex: sheetDex, sheetGuide: sheetGuide, sheetDiary: sheetDiary,
    sheetCourt: sheetCourt, sheetAchv: sheetAchv, doAudience: doAudience, doActivity: doActivity, startTrip: startTrip, sheetBonds: sheetBonds,
    commitActivity: commitActivity, rollActivity: rollActivity, finishActivity: finishActivity,
    LABEL: LABEL, SLOTS: SLOTS, AREAS: AREAS, FOES: FOES, BOSSES: BOSSES, FEST: FEST, DIETS: DIETS,
    WEAPONS: WEAPONS, SPELLS: SPELLS, RIVALS: RIVALS, DRAMAS: DRAMAS, voice: voice, currentWeapon: currentWeapon,
    weaponOf: weaponOf, bondOf: bondOf, bondAdd: bondAdd, bondLabel: bondLabel, rivalById: rivalById,
    nightCount: nightCount, clearCount: clearCount, roomBgOf: roomBgOf, doRival: doRival, doDrama: doDrama, dramaTick: dramaTick,
    openDrama: openDrama, sheetDexView: sheetDexView, heroCut: heroCut, showSpells: showSpells, spellOf: spellOf,
    planGet: planGet, planSet: planSet, planRemain: planRemain, planTotals: planTotals, planItem: planItem,
    specEst: specEst, specCost: specCost, reqProblem: reqProblem, runMonth: runMonth, sheetMonthSummary: openMonthSummary,
    sayIntro: sayIntro, hideIntro: hideIntro, noteAct: noteAct, batchState: function () { return batch; },
    TALKS: TALKS, CLASSES: CLASSES, JOBS: JOBS, RESTS: RESTS, VACATIONS: VACATIONS, AUDIENCE: AUDIENCE,
    CLASS_LV: CLASS_LV, ENDINGS: ENDINGS, ZODIAC: ZODIAC, BLOOD: BLOOD, TIER: TIER, EVENTS: EVENTS,
    season: season, cmds: RG_CMDS, acts: RG_ACTS,
    areaUnlocked: areaUnlocked, areaCleared: areaCleared, areaById: areaById, nextAreaOf: nextAreaOf,
    checkAchv: checkAchv, achvList: achvList, ACHV: ACHV, openCareer: openCareer, careerDue: careerDue, bondStage: bondStage,
    measure: function () { return { busy: busyLayer(), sl: sheetLock }; }
  };
  window.RG = RG;
  window.__RG = RG;

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
