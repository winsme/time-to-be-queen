/* ================= 여왕이 되는 시간 — towns_extra.js =================
   푸른 항구 · 안개 온천 · 바다 항해 · 비밀 산호섬
   - 세 마을을 같은 이동/카메라 엔진으로 그린다 (별빛 왕도은 village.js 데이터 재사용)
   - 마을 간 마차 이동, 현지 딸들(마리나·유나), 집·땅 구입, 교역, 온천, 바다낚시
   ================================================================ */
(function () {
  'use strict';
  var T = 32;
  function P() { return window.RG_PIX; }
  function Bx() { return window.RG_PIX; }
  function A2() { return window.RG_A2; }
  function S() { try { return RG.S; } catch (e) { return null; } }
  function $(x) { return document.getElementById(x); }
  function toast(t) { try { RG.toast(t); } catch (e) {} }
  function sfx(k) { try { window.RG_AUDIO ? RG_AUDIO.sfx(k) : (RG.sfx && RG.sfx[k] && RG.sfx[k]()); } catch (e) {} }
  function aff(id) { try { var v = S().village || {}; return (v.npc && v.npc[id]) || 0; } catch (e) { return 0; } }
  function addAff(id, n) {
    var s = S(); if (!s) return 0;
    if (!s.village) s.village = {}; if (!s.village.npc) s.village.npc = {};
    s.village.npc[id] = Math.max(0, Math.min(100, (s.village.npc[id] || 0) + n));
    return s.village.npc[id];
  }
  function monthKey() { var s = S(); return s ? (s.age + '-' + s.month) : '0-0'; }

  /* ---------------- 마을 데이터 ---------------- */
  var TOWNS = {
    port: {
      n: '푸른 항구', gw: 40, gh: 27, spawn: { x: 19, y: 16 }, kind: 'port', travel: { x: 21, y: 16 },
      buildings: [
        { id: 'lighthouse', x: 33, y: 1, w: 4, h: 4, door: { x: 34, y: 5 }, label: '별빛 등대', build: 'lighthouse', ico: '🗼' },
        { id: 'tradehall', x: 4, y: 2, w: 5, h: 4, door: { x: 6, y: 6 }, label: '파도 무역 상회', build: 'tradehall', ico: '⚖️' },
        { id: 'harbortavern', x: 11, y: 2, w: 5, h: 4, door: { x: 13, y: 6 }, label: '소금물 선술집', build: 'harbortavern', ico: '🍺' },
        { id: 'fishmarket', x: 24, y: 2, w: 5, h: 4, door: { x: 26, y: 6 }, label: '아침 수산시장', build: 'fishmarket', ico: '🐟' },
        { id: 'marina_house', x: 19, y: 10, w: 4, h: 3, door: { x: 20, y: 13 }, label: '마리나의 오두막', build: 'marina', ico: '🏠' }
      ],
      npcs: [
        { id: 'captain', x: 25, y: 20, n: '선장', face: 'captain' },
        { id: 'keeper', x: 34, y: 6, n: '등대지기', face: 'keeper' },
        { id: 'trader', x: 6, y: 7, n: '무역상', face: 'trader' },
        { id: 'fishmonger', x: 26, y: 7, n: '생선장수', face: 'fishmonger' },
        { id: 'marina', x: 22, y: 13, n: '마리나', rival: 'marina', face: 'marina' },
        { id: 'sailor', x: 15, y: 16, n: '항해사', face: 'trader' },
        { id: 'gull_kid', x: 10, y: 16, n: '항구 아이', face: '' },
        { id: 'fisherman', x: 30, y: 18, n: '어부', face: '' }
      ]
    },
    onsen: {
      n: '안개 온천', gw: 40, gh: 28, spawn: { x: 19, y: 13 }, kind: 'onsen', travel: { x: 19, y: 23 },
      buildings: [
        { id: 'bathhouse', x: 14, y: 1, w: 7, h: 5, door: { x: 17, y: 6 }, label: '노천 온천장', build: 'bathhouse', ico: '♨️' },
        { id: 'ryokan', x: 26, y: 2, w: 7, h: 5, door: { x: 29, y: 7 }, label: '달빛 료칸', build: 'ryokan', ico: '🏮' },
        { id: 'herbworkshop', x: 4, y: 2, w: 6, h: 4, door: { x: 6, y: 6 }, label: '산약초 공방', build: 'herbworkshop', ico: '🌿' },
        { id: 'teahouse', x: 33, y: 2, w: 5, h: 4, door: { x: 35, y: 6 }, label: '김이 서린 찻집', build: 'teahouse', ico: '🍵' },
        { id: 'yuna_house', x: 3, y: 11, w: 4, h: 3, door: { x: 5, y: 14 }, label: '유나의 집', build: 'yuna', ico: '🏠' }
      ],
      npcs: [
        { id: 'innkeeper', x: 30, y: 8, n: '여관 주인', face: 'innkeeper' },
        { id: 'bathkeeper', x: 9, y: 14, n: '온천지기', face: 'bathkeeper' },
        { id: 'herbalist', x: 7, y: 7, n: '산속 약초상', face: 'herbalist' },
        { id: 'tealady', x: 35, y: 7, n: '찻집 주인', face: 'tealady' },
        { id: 'yuna', x: 7, y: 13, n: '유나', rival: 'yuna', face: 'yuna' },
        { id: 'traveler2', x: 20, y: 12, n: '온천 여행자', face: '' },
        { id: 'kid2', x: 23, y: 15, n: '산골 아이', face: '' }
      ]
    },
    sea: { n: '푸른 바다', gw: 26, gh: 20, spawn: { x: 13, y: 16 }, kind: 'sea', buildings: [], npcs: [] },
    island: {
      n: '비밀 산호섬', gw: 44, gh: 36, spawn: { x: 22, y: 30 }, kind: 'island', buildings: [], npcs: [],
      /* 섬의 별장은 칸 목록(buildings)에 넣지 않는다 — 그림은 이미 섬 지형에 그려져 있고,
         목록에 넣으면 건물 그리기 패스가 별장을 한 번 더 그린다.
         대신 '문'만 알려 주어 위 방향키(▲) 자동 입장이 다른 집과 같은 규칙으로 동작하게 한다. */
      doors: [
        { id: 'island_villa', door: { x: 25, y: 26 }, label: '비밀섬 별장', ico: '🏝️' }
      ]
    },
    byeolbit: { n: '별빛 왕도', gw: 40, gh: 28, spawn: { x: 19, y: 24 }, kind: 'byeolbit', buildings: [], npcs: [] },
    desert: {
      n: '황금 사막', gw: 40, gh: 28, spawn: { x: 19, y: 12 }, kind: 'desert',
      travel: { x: 21, y: 20 },
      buildings: [
        { id: 'zahira_tent', x: 2, y: 2, w: 4, h: 3, door: { x: 4, y: 5 }, label: '자히라의 천막', art: 'prop.tent', ico: '⛺' },
        { id: 'bazaar', x: 11, y: 1, w: 6, h: 4, door: { x: 13, y: 5 }, label: '황금 천막 시장', build: 'desert_bazaar', ico: '🧺' },
        { id: 'desert_inn', x: 25, y: 1, w: 5, h: 4, door: { x: 27, y: 5 }, label: '카라반 여관', build: 'desert_inn', ico: '🏕️' },
        { id: 'desert_oasis', x: 3, y: 10, w: 4, h: 3, door: { x: 4, y: 13 }, label: '오아시스 물가', build: 'desert_oasis', ico: '💧' },
        { id: 'desert_temple', x: 31, y: 9, w: 5, h: 4, door: { x: 33, y: 13 }, label: '모래의 신전', build: 'desert_temple', ico: '🌞' },
        { id: 'desert_stable', x: 19, y: 16, w: 5, h: 3, door: { x: 21, y: 19 }, label: '낙타 마구간 · 대상로', build: 'desert_stable', ico: '🐪' }
      ],
      npcs: [
        { id: 'zahira', x: 7, y: 6, n: '자히라', rival: 'zahira', face: 'zahira' },
        { id: 'desert_merchant', x: 13, y: 7, n: '향신료 상인', face: 'desert_merchant' },
        { id: 'desert_keeper', x: 33, y: 14, n: '유적지기', face: 'desert_keeper' },
        { id: 'desert_kid', x: 17, y: 10, n: '사막 아이', face: '' },
        { id: 'desert_traveler', x: 24, y: 11, n: '카라반 여행자', face: '' },
        { id: 'gambler_desert', x: 30, y: 20, n: '도박꾼 라시드', face: 'gambler_desert' }
      ]
    },
    sky: {
      n: '하늘 마을', gw: 40, gh: 28, spawn: { x: 16, y: 20 }, kind: 'sky',
      travel: { x: 5, y: 18 },
      buildings: [
        { id: 'sky_temple', x: 17, y: 1, w: 5, h: 3, door: { x: 19, y: 4 }, label: '별빛 신전', build: 'sky_temple', ico: '✨' },
        { id: 'sky_exchange', x: 3, y: 13, w: 4, h: 3, door: { x: 4, y: 16 }, label: '구름 교역소 · 비행선 정거장', build: 'sky_exchange', ico: '🛩️' },
        { id: 'sky_inn', x: 33, y: 12, w: 4, h: 3, door: { x: 34, y: 15 }, label: '구름 여관', build: 'sky_inn', ico: '☁️' },
        { id: 'sky_observatory', x: 16, y: 10, w: 4, h: 3, door: { x: 17, y: 13 }, label: '별 관측소', build: 'sky_observatory', ico: '🔭' },
        { id: 'edel_manor', x: 24, y: 24, w: 5, h: 3, door: { x: 26, y: 27 }, label: '에델의 수정 살롱', build: 'sky_manor', ico: '💎' }
      ],
      npcs: [
        { id: 'edel', x: 23, y: 18, n: '에델', rival: 'edel', face: 'edel' },
        { id: 'sky_keeper', x: 6, y: 18, n: '정거장지기', face: 'sky_keeper' },
        { id: 'sky_stargazer', x: 13, y: 14, n: '별지기', face: 'sky_stargazer' },
        { id: 'gambler_sky', x: 28, y: 19, n: '도박꾼 세베르', face: 'gambler_sky' },
        { id: 'sky_kid', x: 17, y: 17, n: '구름 아이', face: '' }
      ]
    }
  };

  /* ---------------- 항해 · 섬 지형 ---------------- */
  var SEA_ROCKS = [[3, 5], [7, 12], [21, 8], [18, 4], [5, 16], [23, 15], [12, 2], [16, 11]];
  var ISLAND = {
    chests: [{ x: 12, y: 12, got: false, n: '산호 상자' }, { x: 32, y: 8, got: false, n: '모래 속 상자' },
      { x: 34, y: 26, got: false, n: '유적의 상자' }],
    mons: [{ x: 20, y: 18, kind: 'golem', n: '산호 골렘', hp: 70, atk: 16, gold: 120 },
      { x: 29, y: 26, kind: 'slime', n: '파도 슬라임', hp: 44, atk: 10, gold: 70 }],
    pet: { x: 15, y: 25, got: false },
    shrine: { x: 30, y: 14 },
    trees: [[6, 8], [9, 20], [17, 6], [24, 9], [37, 12], [39, 20], [8, 27], [14, 6], [30, 19], [33, 18], [40, 6], [4, 15]],
    ruins: [[29, 12], [31, 12], [29, 16], [31, 16]],
    rocks: [[11, 9], [15, 29], [36, 30], [16, 20], [25, 6], [7, 13], [35, 6], [18, 30]]
  };
  function islandWater(x, y) {
    if (x < 3 || y < 2 || x > 40 || y > 33) return true;
    var d = Math.pow((x - 22) / 20.5, 2) + Math.pow((y - 18) / 14.5, 2);
    return d > 1.02;
  }

  /* ---------------- 사막·하늘 마을 조경 데이터 ---------------- */
  var DESERT_TREES = [[2, 8], [14, 14], [10, 24], [34, 4], [36, 23], [22, 8], [6, 22], [29, 25]];
  var DESERT_ROCKS = [[16, 20], [26, 22], [8, 9], [30, 6], [35, 17], [12, 25]];
  var DESERT_JARS = [[15, 6], [24, 7], [7, 13], [32, 19]];
  var SKY_ISLES = [[20, 16, 7.6, 6.2], [20, 3.6, 5.2, 3.0], [5, 16, 3.6, 4.2], [35, 16, 3.6, 4.2], [26, 25, 5.2, 2.7]];
  var SKY_BRIDGES = [[19, 7, 21, 9], [9, 15, 12, 16], [28, 15, 31, 16], [25, 22, 26, 23]];
  var SKY_CRYSTALS = [[15, 20], [26, 11], [18, 7], [31, 9], [9, 18], [33, 20], [22, 22], [12, 16]];

  /* ---------------- 상태 ---------------- */
  function st() { try { return RG_VILLAGE.state(); } catch (e) { return null; } }
  function townId() {
    var s = S(); if (!s) return 'byeolbit';
    if (!s.village) s.village = {};
    if (!s.village.town || !TOWNS[s.village.town]) s.village.town = 'byeolbit';
    return s.village.town;
  }
  function here() { return TOWNS[townId()] || TOWNS.byeolbit; }
  function active() { return townId() !== 'byeolbit'; }

  function buildings() {
    if (townId() === 'byeolbit') { try { return RG_VILLAGE.buildings || []; } catch (e) { return []; } }
    return here().buildings || [];
  }
  function npcs() {
    if (townId() === 'byeolbit') { try { return RG_VILLAGE.townNpcs || []; } catch (e) { return []; } }
    return here().npcs || [];
  }

  /* ---------------- 충돌 ---------------- */
  function skyWalk(x, y) {
    var i;
    for (i = 0; i < SKY_BRIDGES.length; i++) {
      var b = SKY_BRIDGES[i];
      if (x >= b[0] && x <= b[2] && y >= b[1] && y <= b[3]) return true;
    }
    for (i = 0; i < SKY_ISLES.length; i++) {
      var s2 = SKY_ISLES[i];
      if (Math.pow((x - s2[0]) / s2[2], 2) + Math.pow((y - s2[1]) / s2[3], 2) <= 1) return true;
    }
    return false;
  }
  function desertPond(x, y) {
    return Math.pow((x - 9) / 4.6, 2) + Math.pow((y - 20) / 3.3, 2) < 0.92;
  }
  function extraBlocked(id, x, y) {
    if (id === 'byeolbit') {
      /* 운하 (다리 3곳은 통행) */
      if (y >= 20 && y <= 21 && x >= 6 && x <= 31) {
        if ((x >= 10 && x <= 11) || (x >= 16 && x <= 17) || (x >= 28 && x <= 29)) return false;
        return true;
      }
      return false;
    }
    var t = TOWNS[id]; if (!t) return false;
    if (x < 1 || y < 0 || x >= t.gw - 1 || y >= t.gh) return true;
    if (id === 'port') {
      var onDock = (x >= 24 && x <= 31 && y >= 19 && y <= 22) || (x >= 27 && x <= 29 && y >= 23 && y <= 25);
      var sea = (y >= 19) || (x >= 36);
      if (sea && !onDock) return true;
      if (x >= 33 && y <= 5) return true; /* 등대 바위 */
      /* 어망 자리(물가 18행 9~14칸) — 소품 속에 캐릭터가 서지 않게 막는다 */
      if (y === 18 && x >= 9 && x <= 14) return true;
    }
    if (id === 'onsen') {
      var inPond = Math.pow((x - 6.5) / 4.0, 2) + Math.pow((y - 19) / 3.2, 2) < 1.05;
      if (inPond) return true;
    }
    if (id === 'sea') {
      for (var i = 0; i < SEA_ROCKS.length; i++) if (SEA_ROCKS[i][0] === x && SEA_ROCKS[i][1] === y) return true;
      return false;
    }
    if (id === 'desert') {
      if (Math.pow((x - 9) / 4.6, 2) + Math.pow((y - 20) / 3.3, 2) < 1) return true;
      for (var dt = 0; dt < DESERT_TREES.length; dt++) if (DESERT_TREES[dt][0] === x && DESERT_TREES[dt][1] === y) return true;
      for (var dr = 0; dr < DESERT_ROCKS.length; dr++) if (DESERT_ROCKS[dr][0] === x && DESERT_ROCKS[dr][1] === y) return true;
      for (var dj = 0; dj < DESERT_JARS.length; dj++) if (DESERT_JARS[dj][0] === x && DESERT_JARS[dj][1] === y) return true;
    }
    if (id === 'sky') {
      if (!skyWalk(x, y)) return true;
    }
    if (id === 'island') {
      if (islandWater(x, y)) return true;
      /* 비밀섬 별장 — 지형 그림에 박힌 건물이라 buildings 목록에는 없지만,
         다른 마을 건물처럼 몸으로 통과할 수는 없어야 문 앞(▲)이 성립한다. */
      if (x >= 23 && x <= 27 && y >= 22 && y <= 25) return true;
      var j;
      for (j = 0; j < ISLAND.trees.length; j++) if (ISLAND.trees[j][0] === x && ISLAND.trees[j][1] === y) return true;
      for (j = 0; j < ISLAND.rocks.length; j++) if (ISLAND.rocks[j][0] === x && ISLAND.rocks[j][1] === y) return true;
      for (j = 0; j < ISLAND.ruins.length; j++) if (ISLAND.ruins[j][0] === x && ISLAND.ruins[j][1] === y) return true;
      for (j = 0; j < ISLAND.chests.length; j++) if (!ISLAND.chests[j].got && ISLAND.chests[j].x === x && ISLAND.chests[j].y === y) return true;
      return false;
    }
    var B = t.buildings || [];
    for (var k = 0; k < B.length; k++) {
      var b = B[k];
      if (x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h) return true;
    }
    var N = t.npcs || [];
    for (var m = 0; m < N.length; m++) if (N[m].x === x && N[m].y === y) return true;
    /* 마차 · 비행선 정류장 (그려지는 자리와 같은 칸을 막는다) */
    if (id !== 'byeolbit' && t.travel && t.travel.x === x && t.travel.y === y) return true;
    return false;
  }
  function blocked(x, y) { return extraBlocked(townId(), x, y); }

  /* ---------------- 상호작용 대상 ---------------- */
  function nearTargets() {
    var id = townId(), t = st(); if (!t) return [];
    var tx = Math.round(t.px), ty = Math.round(t.py), out = [];
    function near(x, y, d) { return Math.abs(tx - x) + Math.abs(ty - y) <= (d === undefined ? 1 : d); }
    if (id === 'byeolbit') return []; /* village.js 가 처리 */
    var B = buildings();
    for (var i = 0; i < B.length; i++) {
      var b = B[i];
      if (near(b.door.x, b.door.y)) out.push({ kind: 'building', b: b });
    }
    var N = npcs();
    for (var j = 0; j < N.length; j++) if (near(N[j].x, N[j].y)) out.push({ kind: 'npc', n: N[j] });
    if (id === 'port') {
      if (tx >= 24 && tx <= 31 && ty >= 19 && ty <= 22) out.push({ kind: 'dock' });
      if (near(27, 22, 1) || near(28, 24, 1)) out.push({ kind: 'boat' });
      if (ty >= 16 && ty <= 18) out.push({ kind: 'beach' });
      if (near(21, 16, 1)) out.push({ kind: 'travel' });
      if (near(36, 22, 1)) out.push({ kind: 'broker' });
      /* 파도 무역 상회 — 무역상 곁과 상회 문 앞 */
      if (near(6, 7, 1) || near(6, 6, 1)) out.push({ kind: 'trade' });
      /* 마을 텃밭 (감귤·해풍 바질) */
      if (tx >= 2 && tx <= 8 && ty >= 12 && ty <= 15) out.push({ kind: 'localgarden' });
    } else if (id === 'onsen') {
      if (Math.pow((tx - 6.5) / 4.0, 2) + Math.pow((ty - 19) / 3.2, 2) < 1.9) out.push({ kind: 'bath' });
      if (near(19, 23, 1)) out.push({ kind: 'travel' });
      if (near(35, 22, 1)) out.push({ kind: 'broker' });
      if (tx >= 3 && tx <= 7 && ty >= 15 && ty <= 18) out.push({ kind: 'localgarden' });
      /* 산약초 공방 — 약초상 곁과 공방 문 앞 */
      if (near(7, 7, 1) || near(6, 6, 1)) out.push({ kind: 'trade' });
    } else if (id === 'desert') {
      if (Math.pow((tx - 9) / 4.6, 2) + Math.pow((ty - 20) / 3.3, 2) < 2.1) out.push({ kind: 'oasisfish' });
      if (near(33, 14, 1)) out.push({ kind: 'dig' });
      /* 마을 텃밭 (모래 멜론·사막 고추) */
      if (tx >= 2 && tx <= 8 && ty >= 19 && ty <= 22) out.push({ kind: 'localgarden' });
      if (near(21, 20, 1)) out.push({ kind: 'travel' });
      if (tx >= 8 && tx <= 12 && ty >= 17 && ty <= 23) out.push({ kind: 'pantry' });
      if (near(5, 17, 1) && !desertPetSeen()) out.push({ kind: 'desertpet' });
      /* 황금 천막 시장 — 향신료 상인 곁과 시장 문 앞 */
      if (near(13, 7, 1) || near(13, 6, 1)) out.push({ kind: 'trade' });
    } else if (id === 'sky') {
      if (near(5, 18, 1)) out.push({ kind: 'travel' });
      if (near(5, 16, 1)) out.push({ kind: 'skyair' });
      if (near(13, 14, 1)) out.push({ kind: 'starwatch' });
      if (near(19, 5, 1)) out.push({ kind: 'skybless' });
      if (near(15, 11, 1) && !skyPetSeen()) out.push({ kind: 'skypet' });
      /* 구름 교역소 — 정거장지기 곁과 교역소 문 앞 */
      if (near(6, 18, 1) || near(4, 16, 1)) out.push({ kind: 'trade' });
      /* 마을 텃밭 (구름 배추·별빛 허브) */
      if (tx >= 13 && tx <= 20 && ty >= 18 && ty <= 21) out.push({ kind: 'localgarden' });
    } else if (id === 'sea') {
      if (near(13, 3, 2)) out.push({ kind: 'island' });
      if (near(13, 17, 2)) out.push({ kind: 'backport' });
      out.push({ kind: 'seafish' });
    } else if (id === 'island') {
      for (var c = 0; c < ISLAND.chests.length; c++) {
        var ch = ISLAND.chests[c];
        if (!ch.got && near(ch.x, ch.y)) out.push({ kind: 'chest', c: ch });
      }
      for (var m = 0; m < ISLAND.mons.length; m++) {
        var mo = ISLAND.mons[m];
        if (mo.hp > 0 && near(mo.x, mo.y)) out.push({ kind: 'mons', m: mo });
      }
      if (!ISLAND.pet.got && near(ISLAND.pet.x, ISLAND.pet.y)) out.push({ kind: 'islandpet' });
      if (near(ISLAND.shrine.x, ISLAND.shrine.y, 2)) out.push({ kind: 'shrine' });
      if (near(22, 33, 1) || near(21, 32, 1)) out.push({ kind: 'sail' });
      if (near(21, 32, 1)) out.push({ kind: 'islandfish' });
      if (near(25, 26, 2) || near(25, 27, 1)) out.push({ kind: 'villa' });
      /* 섬 텃밭 (산호 파인애플·열대 고추) */
      if (tx >= 2 && tx <= 8 && ty >= 19 && ty <= 22) out.push({ kind: 'localgarden' });
    }
    return out;
  }

  /* ---------------- 상호작용 HTML ---------------- */
  function interactHtml(targets) {
    var id = townId(), h = '';
    (targets || []).forEach(function (t) {
      if (t.kind === 'building') {
        var b = t.b;
        h += '<button class="town-act" data-t2="enter:' + b.id + '">' + (b.ico || '🏠') + ' ' + b.label + ' 들어가기</button>';
      } else if (t.kind === 'npc') {
        h += '<button class="town-act" data-t2="talk:' + t.n.id + '">💬 ' + t.n.n + '와 이야기한다</button>';
      } else if (t.kind === 'dock') {
        h += '<button class="town-act" data-t2="seafish">🎣 바다 낚시</button>';
        h += '<button class="town-act alt" data-t2="pantry">🎒 어획물 보기·팔기</button>';
      } else if (t.kind === 'boat') {
        h += '<button class="town-act" data-t2="sail">⛵ 배를 타고 바다로 나간다</button>';
        h += '<button class="town-act alt" data-t2="sailisland">🏝️ 비밀 산호섬으로 바로 출항</button>';
      } else if (t.kind === 'beach') {
        h += '<button class="town-act" data-t2="beachcomb">🐚 해변을 산책하며 소라·진주 줍기</button>';
      } else if (t.kind === 'travel') {
        h += '<button class="town-act" data-t2="travel">🐎 다른 마을로 이동 (마차·비행선)</button>';
      } else if (t.kind === 'trade') {
        h += '<button class="town-act" data-t2="trade">⚖️ 교역 시세판 (특산품 매입·판매)</button>';
      } else if (t.kind === 'broker') {
        h += '<button class="town-act" data-t2="broker">📜 중개인에게 땅·별채를 묻는다</button>';
      } else if (t.kind === 'oasisfish') {
        h += '<button class="town-act" data-t2="oasisfish">🎣 오아시스에서 낚시한다</button>';
      } else if (t.kind === 'dig') {
        h += '<button class="town-act" data-t2="dig">🏺 모래 아래 유물을 캐낸다</button>';
      } else if (t.kind === 'skyair') {
        h += '<button class="town-act" data-t2="skyair">🛩️ 비행선 정거장을 살핀다</button>';
      } else if (t.kind === 'starwatch') {
        h += '<button class="town-act" data-t2="starwatch">🔭 별을 관측한다</button>';
      } else if (t.kind === 'desertpet') {
        h += '<button class="town-act" data-t2="desertpet">🦊 사막여우에게 다가간다</button>';
      } else if (t.kind === 'skypet') {
        h += '<button class="town-act" data-t2="skypet">☁️ 구름고양이에게 손을 내민다</button>';
      } else if (t.kind === 'skybless') {
        h += '<button class="town-act" data-t2="skybless">✨ 별빛 신전에 기도한다</button>';
      } else if (t.kind === 'bath') {
        h += '<button class="town-act" data-t2="bath">♨️ 온천에 몸을 담근다</button>';
      } else if (t.kind === 'localgarden') {
        var _own = false;
        try { _own = !!(RG_TOWN.homes()[id] || {}).estate; } catch (eOwn) {}
        h += '<button class="town-act" data-t2="localgarden">' + (_own ? '🌱 우리 별채의 텃밭' : '🌱 마을 텃밭 가꾸기') + '</button>';
      } else if (t.kind === 'seafish') {
        h += '<button class="town-act" data-t2="seafish">🎣 뱃전 낚시</button>';
      } else if (t.kind === 'island') {
        h += '<button class="town-act" data-t2="land">🏝️ 섬에 내린다</button>';
      } else if (t.kind === 'backport') {
        h += '<button class="town-act" data-t2="backport">⚓ 부두로 돌아간다</button>';
      } else if (t.kind === 'chest') {
        h += '<button class="town-act" data-t2="chest">🎁 ' + t.c.n + ' 열기</button>';
      } else if (t.kind === 'mons') {
        h += '<button class="town-act" data-t2="mons">⚔️ ' + t.m.n + '와 싸운다</button>';
      } else if (t.kind === 'islandpet') {
        h += '<button class="town-act" data-t2="islandpet">🐾 산호 해달에게 다가간다</button>';
      } else if (t.kind === 'shrine') {
        h += '<button class="town-act" data-t2="shrine">🔮 산호 신단을 살핀다</button>';
      } else if (t.kind === 'sail') {
        h += '<button class="town-act" data-t2="backport">⛵ 배를 타고 항구로 돌아간다</button>';
      } else if (t.kind === 'islandfish') {
        h += '<button class="town-act alt" data-t2="islandfish">🎣 백사장 끝에서 낚시한다</button>';
      } else if (t.kind === 'villa') {
        h += '<button class="town-act" data-t2="villa">🏝️ 비밀섬 별장 들어가기</button>';
      }
    });
    if (!h) h = '<button class="town-act alt" data-t2="travel">🐎 다른 마을로 이동 (마차·비행선)</button>';
    return h;
  }

  /* ---------------- 액션 ---------------- */
  function action(a) {
    if (!a) return;
    var parts = a.split(':'), k = parts[0];
    if (k === 'enter') return enterBuilding(parts[1]);
    if (k === 'talk') return talk(parts[1]);
    if (k === 'travel') return travel();
    if (k === 'trade') return openTrade();
    if (k === 'seafish') return RG_LIFE.fish(here().kind === 'sea' ? 'sea' : 'port');
    if (k === 'islandfish') return RG_LIFE.fish('island');
    if (k === 'villa') { try { if (RG_IN.open('island_villa')) return; } catch (e) {} toast('문이 잠겨 있습니다'); return; }
    if (k === 'pantry') return RG_LIFE.pantry();
    if (k === 'sail') return sellSail();
    if (k === 'sailisland') return sailIsland();
    if (k === 'land') return landIsland();
    if (k === 'backport') return backPort();
    if (k === 'beachcomb') return RG_LIFE.beach();
    if (k === 'broker') return broker();
    if (k === 'bath') return RG_LIFE.bath();
    if (k === 'oasisfish') return RG_LIFE.fish('oasis');
    if (k === 'dig') return digRelic();
    if (k === 'skyair') return skyAir();
    if (k === 'starwatch') return starWatch();
    if (k === 'skybless') return skyBless();
    if (k === 'desertpet') return grantPet('fennec');
    if (k === 'skypet') return grantPet('cloudcat');
    if (k === 'localgarden') return RG_LIFE.garden('local');
    if (k === 'chest') return openChest();
    if (k === 'mons') return fightMons();
    if (k === 'islandpet') return islandPet();
    if (k === 'shrine') return shrine();
  }

  /* ---------------- 교역 시세판 ---------------- */
  function openTrade() {
    try { if (window.RG_STAGE2 && RG_STAGE2.trade) return RG_STAGE2.trade(); } catch (e) {}
    toast('교역 장부를 펼칠 수 없습니다');
  }

  function enterBuilding(bid) {
    var map = { marina_house: 'marina_house', yuna_house: 'yuna_house', lighthouse: 'lighthouse', tradehall: 'tradehall',
      harbortavern: 'harbortavern', fishmarket: 'fishmarket', bathhouse: 'bathhouse', ryokan: 'ryokan',
      herbworkshop: 'herbworkshop', teahouse: 'teahouse',
      zahira_tent: 'zahira_tent', bazaar: 'bazaar', desert_inn: 'desert_inn', desert_oasis: 'desert_oasis',
      desert_temple: 'desert_temple', desert_stable: 'desert_stable',
      sky_temple: 'sky_temple', sky_exchange: 'sky_exchange', sky_inn: 'sky_inn',
      sky_observatory: 'sky_observatory', edel_manor: 'edel_manor',
      island_villa: 'island_villa' };
    if (map[bid] && window.RG_IN) {
      var ok = RG_IN.open(map[bid]);
      if (ok) return;
    }
    toast('문이 잠겨 있습니다');
  }
  function talk(id) {
    if (window.RG_TALK)
      RG_TALK.openTown(id);
    else toast('지금은 이야기할 수 없습니다');
  }

  /* ---------------- 이동 ---------------- */
  function setTown(id, pos) {
    if (id === 'sea' && window.RG_SEA) { try { RG_SEA.reset({ px: (pos && pos.x) || 13, py: (pos && pos.y) || 16 }); } catch (e) {} }
    var s = S(); if (!s) return;
    if (!s.village) s.village = {};
    s.village.town = id;
    if (!s.village.seenTown) s.village.seenTown = {};
    s.village.seenTown[id] = 1;
    var t = st(); if (t) {
      var sp = pos || (TOWNS[id] || TOWNS.byeolbit).spawn;
      /* 스폰 칸이 건물·마차 정류장에 걸려 있으면 가장 가까운 빈 칸에서 시작한다 */
      var fsp = sp;
      try { if (RG_VILLAGE.freeNear) fsp = RG_VILLAGE.freeNear(Math.round(sp.x), Math.round(sp.y)); } catch (e) {}
      t.px = fsp.x; t.py = fsp.y; t.path = []; t.held = null; t.nearKey = '';
      t.pet = { x: fsp.x + 1.15, y: fsp.y + 0.34 };
    }
    try { RG_TA.invalidate(); } catch (e) {}
    /* 마을을 옮기면 로그도 새 마을 기준으로 — 이전 실내 이름이 남아 있지 않게 */
    try {
      var tlog = document.getElementById('townLog');
      if (tlog) tlog.textContent = (TOWNS[id] || TOWNS.byeolbit).n + '에 도착했습니다. 마차 정류장에서 다른 마을로 갈 수 있어요.';
    } catch (e2) {}
    try { RG_VILLAGE.showTown(); } catch (e) {}
    /* 4단계: 마을을 옮기면 그 마을의 16비트 테마 BGM 으로 바꾼다 (rgBgmScene 이 현재 마을 id 로 고른다) */
    try { if (window.RG && RG.bgmScene) RG.bgmScene((id === 'night') ? 'night' : 'village'); } catch (eBgm) {}
    try { RG.save && RG.save(); } catch (e) {}
  }
  var TOWN_ICO = { byeolbit: '👑 ', port: '⛵ ', onsen: '♨️ ', desert: '🐪 ', sky: '🛩️ ' };
  function cartCost(to) { return (to === 'desert' || to === 'sky') ? 20 : 12; }
  function travel() {
    var id = townId();
    var s = S();
    css();
    var h = '<p class="sheet-note">마차와 비행선이 다섯 마을을 잇습니다. 이동에는 외출 횟수를 쓰지 않고, 한 달에 한 번까지 값을 받습니다.</p>';
    ['byeolbit', 'port', 'onsen', 'desert', 'sky'].forEach(function (k) {
      if (k === id) return;
      var t = TOWNS[k];
      var cost = travelCost(k);
      h += '<button class="go wide" data-t2s="go:' + k + '">' + (TOWN_ICO[k] || '') + t.n + (cost ? ' · ' + (k === 'sky' ? '비행선 삯 ' : '마차값 ') + cost + 'G' : ' · 오늘 값 지불됨') + '</button>';
    });
    h += '<div class="sheet-btns"><button class="go alt" data-t2s="close">그만두기</button></div>';
    RG.openSheet('🐎 다른 마을로 이동', h);
    bindSheet();
  }
  /* 지금 이 마을에서 다른 마을로 갈 때 드는 삯 (한 달 한 번은 무료) */
  function travelCost(to) {
    var s = S();
    if (!s || !to || to === townId()) return 0;
    return (s.village && s.village.cartDay === monthKey()) ? 0 : cartCost(to);
  }
  /* 다른 마을로 실제 이동 — 시트·버튼 어디서 불러도 같은 규칙을 쓴다 */
  function goTown(to) {
    try { if (window.RG_LIFE && RG_LIFE.close) RG_LIFE.close(); } catch (e0) {}
    var s = S();
    if (!s || !TOWNS[to] || to === townId()) return false;
    var cost = travelCost(to);
    if (cost && (s.gold || 0) < cost) { toast('마차값이 부족합니다 (' + cost + 'G)'); return false; }
    if (cost) { try { RG.addGold(-cost); } catch (e) { s.gold -= cost; } }
    if (!s.village) s.village = {};
    s.village.cartDay = monthKey();
    try { RG.closeSheet(); } catch (e) {}
    setTown(to);
    toast('🐎 ' + TOWNS[to].n + '에 도착했습니다');
    return true;
  }

  /* ---------------- 현지 집·땅 ---------------- */
  function homes() { var s = S(); if (!s.village.towns) s.village.towns = {}; return s.village.towns; }
  function broker() {
    css();
    var id = townId(), s = S(), hs = homes();
    if (!hs[id]) hs[id] = { estate: false, plots: [null, null, null, null, null, null] };
    var e = hs[id];
    var h = '<p class="sheet-note">' + (id === 'port' ? '항구 동쪽 언덕의 별채와 작은 밭' : '온천 마을 외곽의 별채와 약초밭') + '을 소개합니다. 한 번 사 두면 이 마을에서도 텃밭을 가꾸고 쉴 수 있습니다.</p>';
    if (e.estate) {
      h += '<p class="sheet-note">이미 이 마을의 별채와 땅을 가지고 있습니다. 텃밭 6칸을 바로 가꿀 수 있어요.</p>';
      h += '<div class="sheet-btns"><button class="go" data-t2s="garden">🌱 현지 텃밭 가꾸기</button>' +
        '<button class="go alt" data-t2s="rest">🛏️ 별채에서 쉰다 (피로 -12)</button>' +
        '<button class="go alt" data-t2s="close">닫기</button></div>';
    } else {
      h += '<p class="sheet-note"><b>별채 + 텃밭 6칸 · 1,500G</b><br>구입하면 이 마을에서 텃밭·꽃밭을 가꾸고, 별채에서 쉬어 피로를 회복할 수 있습니다.</p>';
      h += '<div class="sheet-btns"><button class="go wide" data-t2s="buy">📜 1,500G에 사들인다 (보유 ' + (s.gold || 0) + 'G)</button>' +
        '<button class="go alt" data-t2s="close">나중에</button></div>';
    }
    RG.openSheet('📜 중개인', h);
    bindSheet();
  }
  function bindSheet() {
    var box = $('sheetBody'); if (!box) return;
    box.querySelectorAll('[data-t2s]').forEach(function (b) {
      b.onclick = function () {
        var a = b.getAttribute('data-t2s');
        sfx('click');
        if (a === 'close') { try { RG.closeSheet(); } catch (e) {} return; }
        if (a === 'buy') {
          var s = S(), id = townId(), e = homes()[id];
          if ((s.gold || 0) < 1500) { toast('은화가 부족합니다 (1,500G 필요)'); return; }
          try { RG.addGold(-1500); } catch (x) { s.gold -= 1500; }
          e.estate = true; sfx('fanfare');
          toast('📜 별채와 땅을 사들였습니다 · 이 마을에서 텃밭을 가꿀 수 있어요');
          try { RG_ALBUM && RG_ALBUM.add('🏡', (TOWNS[id].n) + '의 별채', '이 마을에도 내 방이 생겼다. 창문을 열면 ' + (id === 'port' ? '파도 소리가' : '온천 김이') + ' 들어온다.'); } catch (e0) {}
          try { RG.save && RG.save(); } catch (e1) {}
          broker(); return;
        }
        if (a === 'garden') { try { RG.closeSheet(); } catch (e) {} return RG_LIFE.garden('local'); }
        if (a === 'rest') {
          try { RG.applyFx({ stress: -12, hp: 2 }); } catch (e) {}
          toast('🛏️ 별채에서 쉬었습니다 · 피로 -12 · 체력 +2');
          try { RG.closeSheet(); } catch (e) {}
          return;
        }
        if (a.indexOf('go:') === 0) {
          goTown(a.slice(3));
          return;
        }
      };
    });
    box.querySelectorAll('[data-t2x]').forEach(function (b) {
      b.onclick = function () {
        var a = b.getAttribute('data-t2x');
        try { RG.closeSheet(); } catch (e) {}
        if (a === 'fishing') RG_LIFE.fish('sea');
      };
    });
  }

  /* ---------------- 바다 · 섬 ---------------- */
  function sellSail() {
    var s = S();
    if (!s) return;
    if ((s.st && s.st.stress || 0) >= 92) { toast('너무 지쳐 배를 띄울 수 없습니다'); return; }
    setTown('sea', { x: 13, y: 16 });
    sfx('warp');
    toast('⛵ 돛을 올렸습니다 · 바다로 나갑니다');
    try { RG_ALBUM && RG_ALBUM.add('⛵', '푸른 바다로', '부두를 떠나자 물소리가 달라졌다. 뱃머리에서 부서지는 파도가 손끝에 닿았다.'); } catch (e) {}
  }
  function landIsland() {
    setTown('island', { x: 22, y: 31 });
    sfx('questDone');
    toast('🏝️ 비밀 산호섬에 상륙했습니다 — 백사장에 배를 대었습니다');
    try { RG_APPLY_ISLAND(); } catch (e) {}
  }
  /* 항구 부두에서 바로 섬으로 출항 (길을 모르는 사람도 한 번에) */
  function sailIsland() {
    var s = S();
    if (!s) return;
    if ((s.st && s.st.stress || 0) >= 92) { toast('너무 지쳐 배를 띄울 수 없습니다'); return; }
    sfx('warp');
    toast('⛵ 돛을 올렸습니다 · 비밀 산호섬으로 출항');
    setTown('island', { x: 22, y: 31 });
    try { RG_APPLY_ISLAND(); } catch (e) {}
    try { RG_ALBUM && RG_ALBUM.add('🏝️', '지도에 없는 섬', '부두에서 배를 띄워 곧장 섬에 닿았다. 물빛이 항구보다 두 배는 맑았다.'); } catch (e2) {}
  }
  function backPort() {
    /* 잔교 끝에 배를 대고, 부두 목재 데크 위로 걸어 올라온다 */
    setTown('port', { x: 28, y: 24 });
    sfx('ok');
    toast('⚓ 푸른 항구 부두에 닻을 내렸습니다');
  }
  function RG_APPLY_ISLAND() {
    var s = S(); if (!s) return;
    if (!s.village.island) s.village.island = {};
    if (!s.village.island.seen) {
      s.village.island.seen = 1;
      try { RG_ALBUM && RG_ALBUM.add('🏝️', '지도에 없는 섬', '모래 위에 내려 발자국을 남겼다. 아무도 모르는 섬에 내가 먼저 닿았다는 사실이 오래 남을 것 같았다.'); } catch (e) {}
    }
  }
  function openChest() {
    var t = st(); if (!t) return;
    for (var i = 0; i < ISLAND.chests.length; i++) {
      var c = ISLAND.chests[i];
      if (c.got) continue;
      if (Math.abs(Math.round(t.px) - c.x) + Math.abs(Math.round(t.py) - c.y) <= 1) {
        c.got = true;
        var g = 120 + Math.floor(Math.random() * 180);
        try { RG.addGold(g); } catch (e) { S().gold += g; }
        sfx('coin');
        toast('🎁 ' + c.n + '에서 ' + g + 'G와 산호 조각을 얻었습니다');
        try { RG_LIFE.ensure().produce.coral = (RG_LIFE.ensure().produce.coral || 0) + 1; } catch (e2) {}
        try { RG.save && RG.save(); } catch (e3) {}
        try { RG_TA.invalidate(); RG_VILLAGE.showTown(); } catch (e4) {}
        return;
      }
    }
    toast('열 상자가 없습니다');
  }
  function fightMons() {
    var t = st(); if (!t) return;
    var target = null;
    for (var i = 0; i < ISLAND.mons.length; i++) {
      var m = ISLAND.mons[i];
      if (m.hp > 0 && Math.abs(Math.round(t.px) - m.x) + Math.abs(Math.round(t.py) - m.y) <= 1) { target = m; break; }
    }
    if (!target) { toast('상대가 없습니다'); return; }
    if (!RG.openBattle) { toast('지금은 싸울 수 없습니다'); return; }
    var mm = target;
    RG.openBattle({
      place: '비밀 산호섬', area: 'sky', tag: '섬의 수호자',
      foe: { n: mm.n, hp: mm.hp, atk: mm.atk, ico: mm.kind === 'slime' ? '🌊' : '🪨', sk: 'double' },
      onEnd: function (info) {
        if (info && info.result === 'win') {
          mm.hp = 0;
          try { RG.addGold(mm.gold); } catch (e) { S().gold += mm.gold; }
          toast('⚔️ ' + JW(mm.n, '을') + ' 물리쳤습니다 · ' + mm.gold + 'G');
          try { RG_CG.show('boss', '동굴 너머의 승리'); } catch (e) {}
          try { RG.save && RG.save(); } catch (e) {}
          try { RG_VILLAGE.showTown(); } catch (e) {}
        } else {
          toast('섬의 수호자에게 밀려났습니다… 부두로 돌아갑니다');
          backPort();
        }
      }
    });
  }
  function islandPet() {
    var s = S(); if (!s) return;
    if (!window.RG_PET) return;
    var p = RG_PET.ensure();
    if (ISLAND.pet.got) { toast('이미 이 섬의 친구와 인연을 맺었습니다'); return; }
    if (p.id && p.seen && p.seen.otter) { ISLAND.pet.got = true; toast('산호 해달이 손을 흔들었습니다'); return; }
    ISLAND.pet.got = true;
    p.seen.otter = 1;
    sfx('petHatch');
    toast('🐾 산호 해달이 우리를 따르기로 했습니다 · 펫 목장에서 만날 수 있어요');
    try { RG_ALBUM && RG_ALBUM.add('🐾', '산호 해달과 인연', '모래 위에서 작은 해달이 조개를 건네왔다. 나는 그것을 받고, 이름을 불러 주었다.'); } catch (e) {}
    try { RG.save && RG.save(); } catch (e) {}
  }
  function shrine() {
    var s = S(); if (!s) return;
    if (window.RG_SCENE && RG_SCENE.playPrayer) {
      try { RG.closeSheet(); } catch (e) {}
      RG_SCENE.playPrayer({ shrine: 'island', place: '산호 신단' });
      return;
    }
    var key = 'islandShrine';
    if (!s.village[key]) s.village[key] = '';
    if (s.village[key] === monthKey()) { toast('이번 달에는 이미 신단의 빛을 받았습니다'); return; }
    s.village[key] = monthKey();
    try { RG.applyFx({ sense: 2, charm: 1, stress: -8 }); } catch (e) {}
    sfx('altar');
    toast('🔮 산호 신단이 빛났습니다 · 감수성 +2 · 매력 +1 · 피로 -8');
    try { RG_ALBUM && RG_ALBUM.add('🔮', '산호 신단', '바닷물이 유적 사이로 흐르고, 신단은 오래된 노래를 흥얼거리는 것 같았다.'); } catch (e) {}
    try { RG.save && RG.save(); } catch (e) {}
  }

  /* ---------------- 사막 · 하늘 현장 행동 ---------------- */
  function digRelic() {
    var s = S(); if (!s) return;
    if (!s.village) s.village = {};
    if (s.village.desertDig === monthKey()) { toast('이번 달에는 이미 모래를 걷어 냈습니다'); return; }
    s.village.desertDig = monthKey();
    var roll = Math.random(), gold = 80 + Math.floor(Math.random() * 140);
    if (roll < 0.16) {
      try { RG_LIFE.ensure().produce.amber = (RG_LIFE.ensure().produce.amber || 0) + 1; } catch (e) {}
      try { RG.addGold(gold + 120); } catch (e) { s.gold += gold + 120; }
      sfx('questDone');
      toast('🏺 모래 아래에서 호박 원석이 나왔습니다 · +' + (gold + 120) + 'G');
      try { RG_ALBUM && RG_ALBUM.add('🏺', '모래의 호박', '신전 기둥 아래에서 오래된 호박 원석을 캐냈다. 안에 작은 벌레가 잠들어 있었다.'); } catch (e) {}
    } else if (roll < 0.55) {
      try { RG.addGold(gold); } catch (e) { s.gold += gold; }
      sfx('coin');
      toast('🏺 깨진 토기 조각과 은화를 캐냈습니다 · +' + gold + 'G');
    } else {
      try { RG.applyFx({ sense: 2, stress: 2 }); } catch (e) {}
      toast('🏺 모래 아래에서 옛 글자가 새겨진 벽돌을 찾았습니다 · 감수성 +2');
    }
    try { RG.save && RG.save(); } catch (e2) {}
  }
  function skyAir() {
    css();
    var h = '<p class="sheet-note">구름 위 정거장에는 하루 두 번 비행선이 닿습니다. 삯을 치르면 어느 마을이든 갈 수 있고, 오늘 값을 한 번 치렀다면 다음 탑승은 무료입니다.</p>' +
      '<p class="sheet-note">“바람이 좋은 날은 아래가 전부 구름이라, 발밑이 없는 길을 걷는 기분이지요.” — 정거장지기</p>' +
      '<div class="sheet-btns"><button class="go wide" data-t2s="close">정거장을 둘러본다</button></div>';
    RG.openSheet('🛩️ 비행선 정거장', h);
    bindSheet();
  }
  function starWatch() {
    var s = S(); if (!s) return;
    if (!s.village) s.village = {};
    if (s.village.starWatch === monthKey()) { toast('이번 달에는 이미 별을 관측했습니다'); return; }
    s.village.starWatch = monthKey();
    try { RG.applyFx({ sense: 3, int: 1, stress: -8 }); } catch (e) {}
    sfx('altar');
    toast('🔭 밤하늘을 관측했습니다 · 감수성 +3 · 지력 +1 · 피로 -8');
    if (Math.random() < 0.2) {
      try { RG.addGold(160); } catch (e) { s.gold += 160; }
      toast('✨ 별똥별이 떨어져 마당에서 별조각을 주웠습니다 · +160G');
    }
    try { RG.save && RG.save(); } catch (e2) {}
  }
  function skyBless() {
    var s = S(); if (!s) return;
    var rid = '';
    try { rid = (window.RG_IN && RG_IN.isOpen && RG_IN.isOpen()) ? (RG_IN.state() || {}).id : ''; } catch (e) {}
    /* 성소마다 다른 기도 연출 — 별빛 신전 · 별빛 사원 · 모래의 신전 */
    if (window.RG_SCENE && RG_SCENE.playPrayer) {
      try { RG.closeSheet(); } catch (e) {}
      var key = rid === 'desert_temple' ? 'desert' : (rid === 'temple' ? 'temple' : 'sky');
      var place = key === 'desert' ? '모래의 신전' : (key === 'temple' ? '별빛 사원' : '별빛 신전');
      RG_SCENE.playPrayer({ shrine: key, place: place });
      return;
    }
    if (!s.village) s.village = {};
    if (s.village.skyBless === monthKey()) { toast('이번 달에는 이미 별빛을 받았습니다'); return; }
    s.village.skyBless = monthKey();
    try { RG.applyFx({ faith: 2, charm: 1, stress: -12 }); } catch (e) {}
    sfx('altar');
    toast('✨ 별빛 신전에서 빌었습니다 · 신앙 +2 · 매력 +1 · 피로 -12');
    try { RG.save && RG.save(); } catch (e) {}
  }
  function petSeen(id) {
    try { var p = RG_PET.ensure(); return !!(p && p.seen && p.seen[id]); } catch (e) { return false; }
  }
  function desertPetSeen() { return petSeen('fennec'); }
  function skyPetSeen() { return petSeen('cloudcat'); }
  function grantPet(id) {
    if (!window.RG_PET) return;
    var p = RG_PET.ensure();
    if (!p) return;
    if (p.seen && p.seen[id]) { toast('이미 인연을 맺은 친구입니다'); return; }
    if (!p.seen) p.seen = {};
    p.seen[id] = 1;
    if (!p.id) { p.id = id; p.bond = Math.max(1, p.bond || 0); }
    sfx('petHatch');
    var nm = { fennec: '사막여우', cloudcat: '구름고양이' }[id] || '친구';
    toast('🐾 ' + nm + '와 인연을 맺었습니다 · 펫 목장에서 만날 수 있어요');
    try { RG_ALBUM && RG_ALBUM.add(id === 'fennec' ? '🦊' : '☁️', nm + '와 인연',
      id === 'fennec' ? '오아시스 모래 위에서 사막여우가 손을 내밀었다. 귀가 아주 커서, 바람 소리를 다 듣는 것 같았다.'
        : '구름 사이에서 작은 고양이가 내려왔다. 발끝에 구름이 묻어 있었다.'); } catch (e) {}
    try { RG.save && RG.save(); } catch (e) {}
  }

  /* ---------------- 렌더링 ---------------- */
  var TOWN_LABEL = { byeolbit: '별빛 왕도', port: '푸른 항구', onsen: '안개 온천', sea: '푸른 바다', island: '비밀 산호섬',
    desert: '황금 사막', sky: '하늘 마을' };
  function drawTown() {
    var t = st(); if (!t) return;
    var cv = $('townCanvas'); if (!cv) return;
    var wrap = $('townWrap'); var W = wrap ? wrap.clientWidth : 0, H = wrap ? wrap.clientHeight : 0;
    if (!W || !H) return;
    var id = townId(), spec = TOWNS[id] || TOWNS.byeolbit;
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
    var ctx = cv.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var B = P(); B.fit(ctx, false);
    var ts = T;
    var ox = spec.gw * ts <= W ? (W - ts * spec.gw) / 2 : Math.max(W - ts * spec.gw, Math.min(0, W / 2 - (t.px + 0.5) * ts));
    var oy = spec.gh * ts <= H ? (H - ts * spec.gh) / 2 : Math.max(H - ts * spec.gh, Math.min(0, H / 2 - (t.py + 0.5) * ts));
    t.ts = ts; t.ox = ox; t.oy = oy;
    var X = function (x) { return ox + x * ts; }, Y = function (y) { return oy + y * ts; };
    var now = Date.now();

    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = id === 'sea' || id === 'island' ? '#123049' : '#1a2618';
    ctx.fillRect(0, 0, W, H);
    var bg = RG_TA.bg(id);
    ctx.drawImage(bg, Math.round(ox), Math.round(oy));
    /* 계절 색조 */
    var m = (S() || {}).month || 4;
    ctx.fillStyle = m === 12 || m <= 2 ? 'rgba(225,238,255,.10)' : (m >= 9 && m <= 11 ? 'rgba(214,120,40,.07)' :
      (m >= 6 && m <= 8 ? 'rgba(255,196,80,.045)' : 'rgba(255,170,200,.045)'));
    ctx.fillRect(0, 0, W, H);
    if (RG_TA.nightOn()) {
      ctx.fillStyle = 'rgba(10,12,40,0.52)'; ctx.fillRect(0, 0, W, H);
      var gr = ctx.createRadialGradient(X(t.px + 0.5), Y(t.py), 10, X(t.px + 0.5), Y(t.py), Math.max(W, H) * 0.72);
      gr.addColorStop(0, 'rgba(180,200,255,0.10)'); gr.addColorStop(1, 'rgba(120,140,220,0)');
      ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H);
    }
    RG_TA.under(ctx, id, ox, oy, ts, now);
    if (id === 'sea' && window.RG_SEA) { try { RG_SEA.draw(ctx, X, Y, ts, now, t); } catch (eS) {} }
    try { if (RG_LIFE && RG_LIFE.drawMap) RG_LIFE.drawMap(ctx, X, Y, ts, now, 'under'); } catch (e) {}

    var mono = '600 ' + Math.max(10, Math.round(ts * 0.34)) + 'px "Pretendard",system-ui,sans-serif';
    var monoB = '700 ' + Math.max(10, Math.round(ts * 0.34)) + 'px "Pretendard",system-ui,sans-serif';

    var labelBoxes = [];
    function drawBldPass(front) {
    buildings().forEach(function (b) {
      var base = b.y + b.h;
      var isFront = base > t.py + 0.55;
      if (!!front !== isFront) return;
      var bx = X(b.x + 0.5), by = Y(b.y), bw = ts * (b.w - 1), bh = ts * b.h;
      B.ell(ctx, bx + bw / 2, by + bh - ts * 0.12, bw * 0.46, ts * 0.15, 'rgba(0,0,0,0.32)');
      var akey = b.art || ('bld.' + (b.build || 'inn'));
      var img = null, nat16 = false;
      if (!b.art) { try { if (window.RG_T16 && RG_T16.ready()) img = RG_T16.bldImg(id, b.build || 'inn'); } catch (eB) {} }
      if (img) nat16 = true; else img = (window.RG_A2 && RG_A2.get(akey)) || B.building(b.build || 'inn');
      if (img && (img.naturalWidth || img.width)) {
        if (nat16) {
          /* 16비트 건물: 1:1 픽셀(넘칠 때만 정수에 가깝게 축소) · 발밑을 발자국 아래에 맞춘다 */
          var maxw = (b.w + 0.7) * ts;
          var maxh = (b.h + 0.85) * ts;
          var sc16 = Math.min(1, maxw / img.width, maxh / img.height);
          var dw = Math.round(img.width * sc16), dh = Math.round(img.height * sc16);
          try { RG_T16.bldShadow(ctx, bx + bw / 2, by + bh - 2, dw); } catch (eS2) {}
          ctx.drawImage(img, Math.round(bx + bw / 2 - dw / 2), Math.round(by + bh - dh + ts * 0.06), dw, dh);
        } else {
          var bsc = Math.min(bw / img.width, bh / img.height);
          var bdw = Math.round(img.width * bsc), bdh = Math.round(img.height * bsc);
          ctx.drawImage(img, Math.round(bx + (bw - bdw) / 2), Math.round(by + bh - bdh), bdw, bdh);
        }
      } else {
        var im2 = B.building(b.build || 'inn');
        if (im2) ctx.drawImage(im2, Math.round(bx), Math.round(by + bh - bh), Math.round(bw), Math.round(bh));
      }
      /* 이름표 대신 그림 간판 — 건물만 봐도 상점·여관·대장간임을 알 수 있게 */
      if (window.RG_TA && RG_TA.sign) {
        var sk = (RG_TA.signOf ? RG_TA.signOf(b.id) : 'home');
        if (b.sign) sk = b.sign;
        var ss = Math.max(1.0, Math.min(1.5, ts / 28));
        RG_TA.sign(ctx, sk, X(b.door.x + 0.5), Y(b.door.y) - 20 * ss, ss);
      }
      var pulse = 0.45 + Math.sin(now / 380) * 0.3;
      ctx.fillStyle = 'rgba(255,214,120,' + pulse.toFixed(2) + ')';
      ctx.beginPath(); ctx.arc(X(b.door.x + 0.5), Y(b.door.y + 0.5), Math.max(3, ts * 0.14), 0, 7); ctx.fill();
    });
    }
    drawBldPass(false);

    /* 문 바로 코앞에 섰을 때만, 문 위에 작게 건물 이름 (평소엔 간판 그림만) */
    var gpx = t.px, gpy = t.py;
    buildings().forEach(function (b) {
      if (!b.label) return;
      if (Math.abs(gpx - b.door.x) > 0.62) return;
      if (Math.abs(gpy - (b.door.y + 1)) > 0.78) return;
      ctx.font = '600 ' + Math.max(9, Math.round(ts * 0.30)) + 'px "Pretendard",system-ui,sans-serif';
      ctx.textAlign = 'center';
      var nmw = ctx.measureText(b.label).width + ts * 0.30;
      var nmx = Math.max(nmw / 2 + 2, Math.min(W - nmw / 2 - 2, X(b.door.x + 0.5)));
      var nmy = Y(b.door.y) - ts * 0.28;
      ctx.fillStyle = 'rgba(14,9,18,0.62)';
      roundRect(ctx, nmx - nmw / 2, nmy - ts * 0.30, nmw, ts * 0.34, ts * 0.10); ctx.fill();
      ctx.fillStyle = 'rgba(246,232,200,0.92)';
      ctx.fillText(b.label, nmx, nmy - ts * 0.055);
    });

    /* 마차 · 비행선 정류장 */
    if (id === 'port' || id === 'onsen' || id === 'desert' || id === 'sky') {
      var tspec = TOWNS[id];
      var cxy = tspec.travel || { x: 19, y: 23 };
      var cx = X(cxy.x + 0.5), cyy = Y(cxy.y) + ts * 0.6;
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ctx.beginPath(); ctx.ellipse(cx, cyy + 1, 40, 7, 0, 0, 7); ctx.fill();
      var cartImg = window.RG_A2 && RG_A2.get(id === 'sky' ? 'prop.airship' : 'prop.cart');
      if (cartImg && cartImg.naturalWidth) {
        ctx.drawImage(cartImg, Math.round(cx - cartImg.width / 2), Math.round(cyy - cartImg.height + 2));
      }
      if (window.RG_TA && RG_TA.sign) {
        RG_TA.sign(ctx, id === 'sky' ? 'wing' : 'horseshoe', cx, cyy - 46 - 13, Math.max(0.8, Math.min(1.2, ts / 36)));
      }
    }

    /* 섬 오브젝트 */
    if (id === 'island') {
      ISLAND.chests.forEach(function (c) {
        if (c.got) return;
        var cx2 = X(c.x + 0.5), cy2 = Y(c.y + 1);
        var chest = B.prop('chest', 0);
        if (chest) ctx.drawImage(chest, cx2 - chest.width / 2, cy2 - chest.height);
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        var gg = ctx.createRadialGradient(cx2, cy2 - 10, 1, cx2, cy2 - 10, 26);
        gg.addColorStop(0, 'rgba(255,230,150,' + (0.22 + 0.12 * Math.sin(now / 500)).toFixed(2) + ')');
        gg.addColorStop(1, 'rgba(255,220,120,0)');
        ctx.fillStyle = gg; ctx.beginPath(); ctx.arc(cx2, cy2 - 10, 26, 0, 7); ctx.fill(); ctx.restore();
      });
      ISLAND.mons.forEach(function (mo) {
        if (mo.hp <= 0) return;
        var mx = X(mo.x + 0.5), my = Y(mo.y + 1);
        var spr = B.monster(mo.kind, Math.floor(now / 300) % 2, 1);
        if (spr) {
          var sc = (P().monSize ? P().monSize(mo.kind || mo.k, !!mo.boss) : 0.9);
          B.ell(ctx, mx, my - 2, 14, 4, 'rgba(0,0,0,0.3)');
          ctx.drawImage(spr, Math.round(mx - spr.width * sc / 2), Math.round(my - spr.height * sc), Math.round(spr.width * sc), Math.round(spr.height * sc));
        }
      });
      if (!ISLAND.pet.got) {
        var px2 = X(ISLAND.pet.x + 0.5), py2 = Y(ISLAND.pet.y + 1);
        var ot = RG_A2 && RG_A2.get('pet.otter.0');
        if (ot && ot.naturalWidth) {
          ctx.drawImage(ot, Math.round(px2 - ot.width * 0.6 / 2), Math.round(py2 - ot.height * 0.6), Math.round(ot.width * 0.6), Math.round(ot.height * 0.6));
        }
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        for (var s4 = 0; s4 < 6; s4++) {
          var a4 = now / 400 + s4;
          ctx.fillStyle = 'rgba(180,240,255,' + (0.3 + 0.3 * Math.sin(a4 * 2)).toFixed(2) + ')';
          ctx.fillRect(px2 + Math.cos(a4) * 18, py2 - 12 + Math.sin(a4) * 10, 2, 2);
        }
        ctx.restore();
      }
      /* 신단 */
      var shx = X(ISLAND.shrine.x + 0.5), shy = Y(ISLAND.shrine.y + 1);
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      var sg = ctx.createRadialGradient(shx, shy - 20, 2, shx, shy - 20, 50);
      sg.addColorStop(0, 'rgba(150,235,255,' + (0.25 + 0.12 * Math.sin(now / 700)).toFixed(2) + ')');
      sg.addColorStop(1, 'rgba(130,220,255,0)');
      ctx.fillStyle = sg; ctx.beginPath(); ctx.arc(shx, shy - 20, 50, 0, 7); ctx.fill(); ctx.restore();
    }

    /* 성문 · 축제 부스 · 지하 문 — 픽셀아트 소품 */
    if (id === 'byeolbit') {
      /* 성문은 캐릭터 앞(over)에 그린다 — 문을 지날 때 기둥 뒤로 들어가 보이게 */
      try {
        var dimg = RG_A2 && RG_A2.get('prop.dendoor');
        if (dimg && dimg.naturalWidth) ctx.drawImage(dimg, Math.round(X(36) + 4), Math.round(Y(24) + ts - dimg.height + 4));
      } catch (e2) {}
      var fst = null;
      try { fst = RG_VILLAGE.festivalNow && RG_VILLAGE.festivalNow(); } catch (e3) {}
      if (fst) {
        var bimg = RG_A2 && RG_A2.get('prop.booth');
        if (bimg && bimg.naturalWidth) ctx.drawImage(bimg, Math.round(X(22) + 2), Math.round(Y(15) + ts - bimg.height + 4));
      }
    }
    /* 인연 펫 (아직 만나지 않았을 때만 보인다) */
    if (id === 'desert' && !desertPetSeen()) {
      var fpm = RG_A2 && RG_A2.get('pet.fennec.0');
      if (fpm && fpm.naturalWidth) {
        var fx2 = X(5.5), fy2 = Y(18);
        B.ell(ctx, fx2, fy2 - 2, 8, 3, 'rgba(0,0,0,0.28)');
        ctx.drawImage(fpm, Math.round(fx2 - 14), Math.round(fy2 - 26), 28, 28);
      }
    }
    if (id === 'sky' && !skyPetSeen()) {
      var cpm = RG_A2 && RG_A2.get('pet.cloudcat.0');
      if (cpm && cpm.naturalWidth) {
        var cx5 = X(15.5), cy5 = Y(12);
        B.ell(ctx, cx5, cy5 - 2, 8, 3, 'rgba(0,0,0,0.24)');
        ctx.drawImage(cpm, Math.round(cx5 - 14), Math.round(cy5 - 26), 28, 28);
      }
    }
    /* NPC */
    var spriteFor = { prince: 'prince', bard: 'bard', merchant: 'merchant', smith: 'smith', priest: 'priest', nun: 'nun',
      mage: 'mage', librarian: 'librarian', instructor: 'instructor', barkeep: 'barkeep', informant: 'informant', steward: 'steward' };
    var npcLook = { captain: 'captain', keeper: 'keeper', trader: 'merchant', fishmonger: 'fishmonger', sailor: 'sailor',
      gull_kid: 'kid', innkeeper: 'innkeeper', bathkeeper: 'bathkeeper', herbalist: 'herbalist', tealady: 'tealady',
      traveler2: 'traveler', kid2: 'kid', fisherman: 'fisherman',
      desert_merchant: 'desert_merchant', desert_keeper: 'desert_keeper', desert_kid: 'kid', desert_traveler: 'traveler',
      gambler_desert: 'gambler_desert', sky_keeper: 'sky_keeper', sky_stargazer: 'sky_stargazer', sky_kid: 'kid',
      gambler_sky: 'gambler_sky', gambler_port: 'gambler_port', gambler_onsen: 'gambler_onsen' };
    var rivalCol = {
      lea: { hair: '#e2c07a', hairD: '#b08d4a', dress: '#b0708a', dressD: '#7f4a60', cape: '#6a3a52' },
      kailyn: { hair: '#c9a26a', hairD: '#8a6a3a', dress: '#6b7a90', dressD: '#46536a', cape: '#3d4a60' },
      luna: { hair: '#8a6ac9', hairD: '#5a408a', dress: '#4a5a9a', dressD: '#33406f', cape: '#2a3358' }
    };
    var band = RG.stageOf(RG.S.age);   /* 세라의 나이 — 또래 라이벌 키의 기준 */
    var NAMES = { prince: '왕자', bard: '음유시인', merchant: '수상한 상인', smith: '대장장이 브람', priest: '사제',
      nun: '수녀', mage: '마법사 선생', librarian: '사서', instructor: '병영 교관', barkeep: '야간 바텐더',
      informant: '정보꾼', steward: '시종', tailor: '재단사 마담',
      desert_merchant: '향신료 상인', desert_keeper: '유적지기', desert_kid: '사막 아이', desert_traveler: '카라반 여행자',
      gambler_desert: '도박꾼 라시드', sky_keeper: '정거장지기', sky_stargazer: '별지기', sky_kid: '구름 아이',
      gambler_sky: '도박꾼 세베르' };
    npcs().forEach(function (n, i) {
      var cx = X(n.x + 0.5), cy = Y(n.y + 1);
      var spr, kind = spriteFor[n.npc] || npcLook[n.id] || n.look || 'traveler';
      if (n.rival && (n.rival === 'marina' || n.rival === 'yuna' || n.rival === 'zahira' || n.rival === 'edel')) {
        spr = rivalSprite(n.rival, 'down', Math.floor(now / 520 + i) % 3);
      } else if (n.rival) {
        spr = B.rival(n.rival, rivalCol[n.rival] || rivalCol.lea, 'down', Math.floor(now / 520 + i) % 3);
      } else {
        spr = B.npc(kind, Math.floor(now / 520 + i) % 3);
      }
      /* 키 기준 — 또래 라이벌은 세라와 어깨를 나란히, 일반 NPC는 머리 하나만 크게.
         스프라이트 캔버스 높이가 72·54·48px 로 달라도 화면 키는 같게 맞춘다. */
      var wPx = n.rival ? B.peerPx(band) : B.npcPx(kind);
      var sc = B.fitH(spr, wPx);
      B.ell(ctx, cx, cy, ts * 0.24, ts * 0.08, 'rgba(0,0,0,0.32)');
      if (spr) B.drawSpr(ctx, spr, cx, cy, sc, false);
      var nm = n.n || NAMES[n.npc] || n.id || ((window.NPCS || {})[n.npc] || {}).n || '마을 사람';
      /* 화면 밖으로 완전히 벗어난 사람은 이름표를 그리지 않는다 —
         예전에는 화면 위로 올라간 NPC의 이름표가 지도 맨 위에 줄줄이 붙었다. */
      var drawnH = spr ? spr.height * sc : 40, drawnW = spr ? spr.width * sc : 30;
      if (cy - drawnH > H + 4 || cy < -4 || cx + drawnW / 2 < -4 || cx - drawnW / 2 > W + 4) return;
      var af = n.id ? aff(n.id) : (n.npc ? aff(n.npc) : 0);
      var lab2 = nm + (af >= 60 ? ' 💛' : (af >= 30 ? ' ✨' : ''));
      ctx.font = mono;
      var nw = Math.min(ctx.measureText(lab2).width + ts * 0.28, W - 4);
      var nx2 = Math.max(2, Math.min(cx - nw / 2, W - nw - 2));
      var boxY = Math.max(2, cy - drawnH - ts * 0.42);
      var tries = 0;
      function hits(lb) { return !(nx2 + nw < lb.x - 2 || nx2 > lb.x + lb.w + 2 || boxY + ts * 0.38 < lb.y - 1 || boxY > lb.y + lb.h + 1); }
      while (tries < 4 && labelBoxes.some(hits) && boxY - ts * 0.46 > 2) { boxY -= ts * 0.46; tries++; }
      if (!labelBoxes.some(hits)) {
        ctx.fillStyle = 'rgba(18,12,8,.8)';
        roundRect(ctx, nx2, boxY, nw, ts * 0.38, ts * 0.1); ctx.fill();
        ctx.fillStyle = '#f6e8c8'; ctx.textAlign = 'center';
        ctx.fillText(lab2, nx2 + nw / 2, boxY + ts * 0.27);
        /* 이 이름표도 자리를 차지한다 — 다음 이름표가 겹치지 않게 */
        labelBoxes.push({ x: nx2, y: boxY, w: nw, h: ts * 0.38 });
      }
    });

    /* 딸 · 펫 · 배 */
    var px = X(t.px + 0.5), py = Y(t.py + 1);
    var fr = t.moving ? (1 + Math.floor(t.bob / 1.8) % 3) : 0;
    var girlBand = RG.stageOf(RG.S.age);
    var girl = B.girl(girlBand, RG.outfitOf(), t.dir || 'down', fr);
    var gsc = (B.girlScale ? B.girlScale(girlBand) : 0.6);
    var onBoat = id === 'sea';
    if (onBoat) {
      /* 배·세라·낚싯대가 같은 흔들림(bob)을 쓴다 */
      var bb0 = (window.RG_SEA && RG_SEA.bob) ? RG_SEA.bob(now) : 0;
      var bt = RG_A2 && RG_A2.get('prop.boat');
      if (bt && bt.naturalWidth) {
        var bw0 = bt.width * 0.9, bh0 = bt.height * 0.9;
        ctx.drawImage(bt, Math.round(px - bw0 / 2), Math.round(py - bh0 + 8 + bb0), Math.round(bw0), Math.round(bh0));
      }
      /* 뱃머리 물보라 — 배의 흔들림을 따라간다 */
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      for (var w2 = 0; w2 < 8; w2++) {
        var q = ((now / 500 + w2 / 8) % 1);
        ctx.fillStyle = 'rgba(230,250,255,' + (0.45 * (1 - q)).toFixed(2) + ')';
        ctx.fillRect(px + 12 - q * 26, py - 4 + bb0 + Math.sin(w2) * 3, 3, 2);
      }
      ctx.restore();
      B.drawSpr(ctx, girl, px, py - 6 + bb0, gsc * 0.78, t.dir === 'side' && t.face < 0);
    } else {
      if (B.footShadow) B.footShadow(ctx, px, py - 1, ts, 0.34);
      else B.ell(ctx, px, py - 2, ts * 0.26, ts * 0.09, 'rgba(0,0,0,0.34)');
      /* 생활 동작(밭일) 중에는 허리를 숙이거나 몸을 기울인 자세로 그린다 */
      var _pose = null;
      try { _pose = RG_LIFE.girlPose ? RG_LIFE.girlPose() : null; } catch (ePose) {}
      if (_pose) {
        ctx.save();
        ctx.translate(px, py);
        ctx.scale(_pose.sx || 1, _pose.sy || 1);
        ctx.translate(-px, -py);
        B.drawSpr(ctx, girl, px, py + (_pose.dy || 0), gsc, t.dir === 'side' && t.face < 0);
        ctx.restore();
      } else {
        B.drawSpr(ctx, girl, px, py, gsc, t.dir === 'side' && t.face < 0);
      }
    }
    if (window.RG_PET && RG_PET.hasPet && RG_PET.hasPet() && t.pet && !onBoat) {
      RG_PET.drawFollow(ctx, X(t.pet.x + 0.5), Y(t.pet.y + 1), now, t.moving, t.dir === 'side' && t.face > 0);
    }
    /* 앞쪽(남쪽) 건물은 캐릭터 뒤에 그려 깊이를 맞춘다 */
    try { drawBldPass(true); } catch (eF) {}
    /* 상호작용 링 */
    var tg2 = nearTargets();
    if (tg2.length) {
      ctx.strokeStyle = 'rgba(255,226,150,' + (0.22 + Math.sin(now / 420) * 0.14).toFixed(2) + ')';
      ctx.lineWidth = Math.max(1, ts * 0.035);
      ctx.beginPath(); ctx.ellipse(px, py - 1, ts * 0.26, ts * 0.09, 0, 0, 7); ctx.stroke();
    }
    try { if (RG_LIFE && RG_LIFE.drawMap) RG_LIFE.drawMap(ctx, X, Y, ts, now, 'over'); } catch (e) {}
    RG_TA.over(ctx, id, ox, oy, ts, now);
    RG_TA.ambient(ctx, W, H, now, id);
  }
  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath(); ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }
  var RIVC = {};
  function rivalSprite(id, dir, frame) {
    var im = RG_A2 && RG_A2.get('rival.' + id + '.' + (dir || 'down'));
    if (!im || !im.naturalWidth) return null;
    /* <img> 는 width/height 가 0 이라 stride 캔버스가 빈 그림이 된다.
       한 번 캔버스로 옮겨 두고 걸음 프레임을 만든다. */
    var k = id + '|' + (dir || 'down');
    var c = RIVC[k];
    if (!c || c.__iw !== im.naturalWidth) {
      c = P().make(im.naturalWidth, im.naturalHeight);
      P().fit(c.getContext('2d'), false).drawImage(im, 0, 0);
      c.__iw = im.naturalWidth;
      RIVC[k] = c;
    }
    return stride(c, frame || 0);
  }
  function stride(src, frame) {
    /* 걷기 프레임은 공용 RG_PIX.stride 를 쓴다 — 허리를 잘라 다리를 따로 옮기던
       예전 방식은 몸과 다리가 어긋나 보였다. */
    if (!frame) return src;
    if (window.RG_PIX && RG_PIX.stride) return RG_PIX.stride(src, frame);
    return src;
  }

  /* ---------------- 실내 (현지 건물) ---------------- */
  function registerRooms() {
    if (!window.RG_IN) return;
    var R = RG_IN.rooms;
    var THEME_OF_TOWN = { port: 'port', onsen: 'onsen', desert: 'desert', sky: 'sky', byeolbit: 'byeolbit' };
    function room(id, n, opts) {
      R[id] = {
        n: n, theme: opts.theme || THEME_OF_TOWN[townId()] || 'byeolbit',
        floor: opts.floor || 'wood', wallTint: opts.tint || 'rgba(150,120,80,0.26)',
        w: 13, h: 10,
        objs: opts.objs || [{ x: 6, y: 2, k: 'desk', label: opts.deskLabel || '이야기를 나눈다', act: 'talk:' + opts.talk }],
        npcs: opts.npcs || [{ k: opts.npcKind || 'merchant', x: 6, y: 4, talk: opts.talk }]
      };
      RG_IN.map[id] = id;
    }
    room('marina_house', '마리나의 오두막', { theme: 'port', floor: 'wood', tint: 'rgba(90,150,190,0.24)', talk: 'marina',
      npcKind: 'marina', objs: [{ x: 5, y: 2, k: 'shelf', label: '조개껍질 수집품을 본다', act: 'talk:marina' },
        { x: 8, y: 2, k: 'desk', label: '항해 일지를 펼친다', act: 'talk:marina' }] });
    room('yuna_house', '유나의 집', { theme: 'onsen', floor: 'wood', tint: 'rgba(190,120,90,0.24)', talk: 'yuna',
      npcKind: 'yuna', objs: [{ x: 5, y: 2, k: 'shelf', label: '약초 단지를 살핀다', act: 'talk:yuna' },
        { x: 8, y: 2, k: 'desk', label: '온천 달걀 바구니를 본다', act: 'talk:yuna' }] });
    room('lighthouse', '별빛 등대', { theme: 'port', floor: 'stone', tint: 'rgba(120,160,200,0.3)', talk: 'keeper',
      npcKind: 'keeper', objs: [{ x: 6, y: 2, k: 'crystal', label: '등대 렌즈를 본다', act: 'talk:keeper' }] });
    room('tradehall', '파도 무역 상회', { theme: 'port', floor: 'wood', tint: 'rgba(190,150,80,0.28)', talk: 'trader',
      npcKind: 'trader', objs: [{ x: 4, y: 2, k: 'chest', label: '교역 장부를 본다 (시세 안내)', act: 'talk:trader' },
        { x: 9, y: 2, k: 'desk', label: '무역 계약서를 살핀다', act: 'talk:trader' }] });
    room('harbortavern', '소금물 선술집', { theme: 'port', floor: 'wood', tint: 'rgba(160,100,70,0.3)', talk: 'captain',
      npcKind: 'sailor', objs: [{ x: 4, y: 2, k: 'desk', label: '바에 앉는다', act: 'talk:captain' },
        { x: 9, y: 2, k: 'lamp', label: '벽난로를 본다', act: 'talk:sailor' }] });
    room('fishmarket', '아침 수산시장', { theme: 'port', floor: 'stone', tint: 'rgba(100,150,190,0.3)', talk: 'fishmonger',
      npcKind: 'fishmonger', objs: [{ x: 6, y: 2, k: 'chest', label: '어획물을 판다', act: 'talk:fishmonger' }] });
    room('bathhouse', '노천 온천장', { theme: 'onsen', floor: 'stone', tint: 'rgba(160,180,190,0.3)', talk: 'bathkeeper',
      npcKind: 'bathkeeper', objs: [{ x: 6, y: 2, k: 'altar', label: '온천에 몸을 담근다', act: 'talk:bathkeeper' }] });
    room('ryokan', '달빛 료칸', { theme: 'onsen', floor: 'wood', tint: 'rgba(190,120,100,0.28)', talk: 'innkeeper',
      npcKind: 'innkeeper', objs: [{ x: 6, y: 2, k: 'desk', label: '객실을 묻는다', act: 'talk:innkeeper' }] });
    room('herbworkshop', '산약초 공방', { theme: 'onsen', floor: 'wood', tint: 'rgba(120,160,110,0.28)', talk: 'herbalist',
      npcKind: 'herbalist', objs: [{ x: 6, y: 2, k: 'shelf', label: '약초를 고른다', act: 'talk:herbalist' }] });
    room('teahouse', '김이 서린 찻집', { theme: 'onsen', floor: 'wood', tint: 'rgba(170,140,90,0.28)', talk: 'tealady',
      npcKind: 'tealady', objs: [{ x: 6, y: 2, k: 'desk', label: '차를 청한다', act: 'talk:tealady' }] });
  }

  /* ---------------- 대화 등록 ---------------- */
  function registerTalk() {
    if (!window.RG_TALK || !RG_TALK.TOWN) return;
    var TOWN = RG_TALK.TOWN;
    var defs = {
      captain: { n: '선장', ico: '⚓', face: 'captain', lines: [
        { when: function (c) { return c.aff >= 60; }, t: '“바다는 네가 생각하는 것보다 넓고, 조용하다. 조용한 쪽이 더 무섭지.”' },
        { when: function (c) { return c.pet; }, t: '“그 동물, 뱃머리에 세워 두면 길을 잘 찾을 거다. 선원들이 그러거든.”' },
        { t: '“배를 띄우고 싶으면 소금 냄새부터 익혀. 항구가 네 냄새를 기억해야 해.”' }],
        choices: [
          { k: 'sea', label: '바다 이야기를 듣는다', rep: '“폭풍이 오면 돛이 아니라 사람을 먼저 매달아야 한다. 그게 오래된 규칙이지.”', fx: { sense: 1 }, aff: 2 },
          { k: 'island', label: '비밀 섬 이야기를 캐낸다', rep: '“…그 섬 이름은 말하지 않는다. 다만 장어 냄새가 나면 가까운 거다.”', hint: '바다 끝, 등대 불빛이 꺼지는 쪽을 보세요', aff: 1 },
          { k: 'hire', label: '항해를 도와달라고 한다', rep: '“좋아, 배는 내가 본다. 대신 돌아왔을 때 그 얼굴이면 되.”', fx: { hp: 1 }, aff: 1 }] },
      keeper: { n: '등대지기', ico: '🗼', face: 'keeper', lines: [
        { when: function (c) { return c.season === '겨울'; }, t: '“겨울 바다는 빛이 짧아. 그래서 등대가 길어야 하지.”' },
        { t: '“매일 같은 불을 올린다. 그게 내가 세상을 지키는 방식이다.”' }],
        choices: [
          { k: 'lamp', label: '등대 불을 살핀다', rep: '“렌즈에 손자국이 앉으면 빛이 흐려진다. 사람이 지나간 자국이지.”', fx: { int: 1 }, aff: 2 },
          { k: 'rt', label: '바다의 밤을 묻는다', rep: '“별보다 등대가 먼저 보인다. 돌아올 사람이 있다는 뜻이니까.”', fx: { sense: 1 }, aff: 1 }] },
      trader: { n: '무역상', ico: '⚖️', img: 'npc_merchant', lines: [
        { when: function (c) { return c.gold >= 600; }, t: '“장사는 값이 아니라 거리에서 난다. 산지에서 사서 먼 곳에서 팔면 그게 이문이지.”' },
        { t: '“물건은 냄새를 다녀. 그래서 먼 데서 온 것이 비싼 거다.”' }],
        choices: [
          { k: 'price', label: '다른 마을 시세를 묻는다', rep: '“별빛 왕도에서 꽃값이 오르면 여기선 두 배다. 반대로 바다 것을 들고 가면 궁정이 먼저 찾아.”', hint: '산지에서 사서 다른 마을에서 파세요', aff: 2 },
          { k: 'contract', label: '교역 계약을 제안한다', rep: '“계약은 작게 시작해. 한 배에 믿음 하나 실으면 그게 곧 항로지.”', fx: { grace: 1 }, aff: 1 }] },
      fishmonger: { n: '생선장수', ico: '🐟', face: 'fishmonger', lines: [
        { when: function (c) { return c.aff >= 40; }, t: '“오늘 참치가 크게 나왔어. 등 푸른 놈은 회로, 살은 소금에.”' },
        { t: '“어획물은 아침에 팔아야 값이 산다. 해가 올라가면 냄새가 먼저 돈을 깎아.”' }],
        choices: [
          { k: 'gut', label: '손질을 배운다', rep: '“칼은 미는 거야. 누르는 게 아니라. …자, 이제 네 차례다.”', fx: { str: 1 }, aff: 2 },
          { k: 'sell', label: '어획물을 판다', rep: '“좋아, 값은 정직하게 줄게. 대신 다음엔 더 큰 놈으로.”', aff: 1 }] },
      innkeeper: { n: '여관 주인', ico: '🏮', face: 'innkeeper', lines: [
        { when: function (c) { return c.stress >= 40; }, t: '“얼굴에 김이 서 있군. 료칸 방은 늘 비워 두어. 그게 순서야.”' },
        { t: '“온천은 씻는 데가 아니라 기다리는 곳이지.”' }],
        choices: [
          { k: 'rest', label: '객실에서 식사를 한다', rep: '“뿌리재가 들어간 국이야. 먹으면 내일의 걱정이 조금 늦게 온다.”', fx: { stress: -8, hp: 2 }, aff: 2 },
          { k: 'soak', label: '노천탕을 추천해 달라 한다', rep: '“해 질 때가 좋아. 붉은 노을이 물 위에 먼저 와 앉아.”', aff: 1 }] },
      bathkeeper: { n: '온천지기', ico: '♨️', face: 'bathkeeper', lines: [
        { when: function (c) { return c.aff >= 50; }, t: '“오늘은 물이 조금 뜨겁다. 십 초에 한 번, 심호흡을 해.”' },
        { t: '“온천은 땅이 준 차. 몸이 아니라 마음을 먼저 데워.”' }],
        choices: [
          { k: 'bath', label: '물에 몸을 담근다', rep: '“수증기가 눈을 감기게 하지. 그게 가장 정직한 휴식이지.”', fx: { stress: -16, hp: 1 }, aff: 2 },
          { k: 'egg', label: '온천 달걀을 나눈다', rep: '“반숙이 진리야. 까먹는 사이에 피로도 까진다.”', fx: { stress: -4 }, aff: 1 }] },
      herbalist: { n: '산속 약초상', ico: '🌿', face: 'herbalist', lines: [
        { when: function (c) { return c.season === '가을'; }, t: '“가을엔 뿌리를 캐야 해. 잎은 겨울에 다 도망가거든.”' },
        { t: '“산삼은 찾는 사람보다, 찾지 않는 사람에게 먼저 보인다네.”' }],
        choices: [
          { k: 'buy', label: '약초를 고른다', rep: '“이건 피로에, 저건 얼굴에. 둘 다 거기 두고 하나만 가져가.”', fx: { stress: -6 }, aff: 1 },
          { k: 'learn', label: '약초 감별을 배운다', rep: '“잎을 봐. 잎이 화를 내면 뿌리는 웃고 있는 거야.”', fx: { int: 1 }, aff: 2 }] },
      tealady: { n: '찻집 주인', ico: '🍵', face: 'tealady', lines: [
        { when: function (c) { return c.aff >= 50; }, t: '“이 집 테이블은 붉은 나무야. 차가 식어도 손이 아프지 않아.”' },
        { t: '“차는 서두르면 씁니다. 그래서 사람도 천천히 대해야 늘.”' }],
        choices: [
          { k: 'tea', label: '따뜻한 차를 나눈다', rep: '“첫 잔은 향, 둘째 잔은 온도, 셋째 잔은 사람이야.”', fx: { stress: -6 }, aff: 2 },
          { k: 'view', label: '산 풍경을 묻는다', rep: '“안개가 걷힐 때, 마을이 산에 들이쉬는 게 보여.”', fx: { sense: 1 }, aff: 1 }] },
      marina: { n: '마리나', ico: '⛵', face: 'marina', rival: 'marina', lines: [
        { when: function (c) { return c.aff >= 60; }, t: '“너, 배 타 봤어? …말은 안 해도 돼. 그 눈이면 알겠어.”' },
        { when: function (c) { return c.band === 'child'; }, t: '“광장에서 내가 제일 빠른 애가 될 거야! 너도 같이 뛰어 볼래?”' },
        { t: '“항구를 오래 서 있으면, 언제 가볼 수 있을지 모를 섬만 생각나.”' }],
        choices: [
          { k: 'boat', label: '같이 배를 타 보자', rep: '“좋아! 내 오두막에 낡은 배가 하나 있어. 이름은 아직 안 정했어.”', fx: { sense: 1 }, aff: 3 },
          { k: 'shell', label: '모은 소라를 보여준다', rep: '“이 무늬… 너, 꽤 잘 찾았네? 이건 나랑 똑같은 거야. 반쪽씩 나눌래?”', aff: 2 },
          { k: 'rival', label: '수확제 이야기를 꺼낸다', rep: '“무대에서 보면 내가 이길지도 몰라. 하지만 바다에선 내가 이겨.”', aff: 1 }] },
      yuna: { n: '유나', ico: '♨️', face: 'yuna', rival: 'yuna', lines: [
        { when: function (c) { return c.aff >= 60; }, t: '“네 손, 아직 따뜻해. 온천보다 오래 가네.”' },
        { when: function (c) { return c.season === '겨울'; }, t: '“눈이 오는 날의 노천탕은, 소리가 다 사라져. 난 그게 좋아.”' },
        { t: '“이 마을에 없는 게 하나 있다면, 웃는 사람이 늘 같다는 거야. …너는 달라서 좋아.”' }],
        choices: [
          { k: 'bath', label: '온천의 비밀을 묻는다', rep: '“물이 제일 깊은 곳은 소리도 깊어. 거기서 무슨 소리를 들었는지, 아무한테도 말하지 마.”', fx: { stress: -10 }, aff: 3 },
          { k: 'egg', label: '온천 달걀을 나눠 준다', rep: '“내가 삶은 것보다 네 것이 더 따뜻해. 이상하지.”', aff: 2 },
          { k: 'rival', label: '수확제에 같이 나가자', rep: '“무대에서 만나면 내가 지지 않을게. 대신 끝나고 차는 네가 사.”', aff: 1 }] }
    };
    for (var k in defs) {
      var d = defs[k];
      if (!d.img) d.img = 'npc_' + (d.face || 'traveler');
      TOWN[k] = d;
    }
    /* 현지 NPC 기본 대사(아이들 등) */
    ['sailor', 'gull_kid', 'traveler2', 'kid2'].forEach(function (id2) {
      TOWN[id2] = {
        n: id2 === 'gull_kid' || id2 === 'kid2' ? '아이' : (id2 === 'sailor' ? '항해사' : '여행자'), ico: '💬', img: 'npc_traveler',
        lines: [{ t: id2 === 'sailor' ? '“이 항구에서 제일 큰 배를 봤어? 그건 저녁에만 들어온다네.”' : '“이 근처에는 재밌는 게 정말 많아요!”' }],
        choices: [{ k: 'hi', label: '이야기를 나눈다', rep: '“우리 마을은 서는 곳마다 바람이 달라요. 그게 재밌어요.”', aff: 1 }]
      };
    });
  }

  /* ---------------- 시세·교역 ---------------- */
  var ORIGIN = { trout: 'byeolbit', carp: 'byeolbit', eel: 'byeolbit', gold: 'byeolbit',
    bream: 'port', tuna: 'port', pearl: 'port', squid: 'port',
    masu: 'onsen', ayu: 'onsen', salamander: 'onsen',
    radish: 'byeolbit', pumpkin: 'byeolbit', tomato: 'byeolbit', tulip: 'byeolbit', rose: 'byeolbit',
    lavender: 'byeolbit', lily: 'byeolbit', citrus: 'port', searose: 'port', coral: 'port',
    camellia: 'onsen', ginseng: 'onsen', yuja: 'onsen', bamboo: 'onsen',
    lungfish: 'desert', cichlid: 'desert', sunglass: 'desert', sunscale: 'desert',
    dates: 'desert', cactusfig: 'desert', desertrose: 'desert', sunflower: 'desert', amber: 'desert',
    cloudkoi: 'sky', starfry: 'sky', mistlamp: 'sky', aurora: 'sky',
    cloudberry: 'sky', starwheat: 'sky', moonflower: 'sky', skyorchid: 'sky' };
  function sellPrice(id, base, from) {
    var to = townId();
    var org = from || ORIGIN[id] || to;
    if (org === to) return base;
    var far = (org === 'byeolbit' && to !== 'byeolbit') || (to === 'byeolbit' && org !== 'byeolbit') ||
      ((org === 'desert' && to === 'sky') || (org === 'sky' && to === 'desert')) ||
      ((org === 'port' && to === 'onsen') || (org === 'onsen' && to === 'port'));
    return Math.round(base * (far ? 1.55 : 1.3));
  }
  function priceNote(id, base) {
    var to = townId(), org = ORIGIN[id] || to;
    if (org === to) return '';
    var p = sellPrice(id, base);
    return ' · 타지 시세 +' + Math.round((p / base - 1) * 100) + '%';
  }

  /* ---------------- CG ---------------- */
  var CG = {
    hatch: { t: '첫 부화', s: '알이 갈라지고, 작은 것이 내 손을 핥았다.' },
    harvest: { t: '수확제 우승', s: '관중의 함성이 내 이름을 부르고, 월계관이 조금 무거웠다.' },
    boss: { t: '보스 격파', s: '어둠이 걷히고, 남은 것은 나와 친구의 숨소리뿐이었다.' },
    star: { t: '별의 밤', s: '별이 쏟아지는 밤이었다.' },
    duel: { t: '결투 승리', s: '검을 내려놓은 라이벌이 숨을 고르며 말했다. "…이번엔 네가 강했어."',
            sEn: 'Her rival lowered the blade and caught her breath. "…You were stronger this time."' }
  };
  function cgFamily() {
    var o = ((S() || {}).wardrobe || {}).outfit || 'basic';
    if (o === 'knight' || o === 'start_knight') return 'knight';
    if (o === 'party' || o === 'dancer') return 'party';
    if (o === 'mage' || o === 'start_mage') return 'mage';
    if (o === 'resort' || o === 'onsen') return 'onsen';
    if (o === 'festival' || o === 'winter') return 'fest';
    return 'dress';
  }
  function showCG(id, title, famOverride) {
    var uri = '', fam = famOverride || cgFamily();
    var artId = (id === 'duel') ? 'boss' : id;   /* 결투 승리 전용 그림은 없어 보스 격파 아트를 빌려 쓴다 */
    try { uri = RG_A2.uri('cg.' + fam + '.' + artId); } catch (e) {}
    if (!uri) { try { uri = RG_A2.uri('cg.dress.' + artId); } catch (e) {} }
    if (!uri) return;
    css();
    var d = CG[id] || { t: title || '기억', s: '' };
    if (d.sEn && window.LANG === 'en') d = { t: 'Duel Victory', s: d.sEn };
    var el = document.createElement('div');
    el.className = 'cg-layer';
    el.innerHTML = '<div class="cg-card"><div class="cg-art"><img src="' + uri + '" alt=""></div>' +
      '<div class="cg-txt"><b>' + (title || d.t) + '</b><p>' + d.s + '</p><span>터치하면 닫힙니다</span></div></div>';
    document.body.appendChild(el);
    try { if (RG_AUDIO) RG_AUDIO.sfx('fanfare'); } catch (e) {}
    var close = function () { el.classList.add('out'); setTimeout(function () { try { el.remove(); } catch (e) {} }, 260); };
    el.addEventListener('click', close);
    setTimeout(function () { if (el.parentNode) close(); }, 12000);
    try { RG.save && RG.save(); } catch (e2) {}
    try { if (window.RG_ALBUM) RG_ALBUM.add(id === 'hatch' ? '🥚' : (id === 'harvest' ? '🏆' : '⚔️'), (title || d.t), d.s); } catch (e3) {}
  }

  /* ---------------- CSS ---------------- */
  function css() {
    if (document.getElementById('t2css')) return;
    var st = document.createElement('style');
    st.id = 't2css';
    st.textContent =
      '.cg-layer{position:fixed;inset:0;z-index:180;display:flex;align-items:center;justify-content:center;background:rgba(6,4,12,.86);opacity:1;transition:opacity .25s;padding:14px}' +
      '.cg-layer.out{opacity:0}' +
      '.cg-card{width:100%;max-width:520px;border-radius:16px;overflow:hidden;border:1px solid rgba(255,222,160,.35);box-shadow:0 18px 60px rgba(0,0,0,.6);background:#120c18;animation:cgIn .4s cubic-bezier(.2,.9,.3,1.2)}' +
      '@keyframes cgIn{from{transform:scale(.92);opacity:0}to{transform:scale(1);opacity:1}}' +
      '.cg-art img{display:block;width:100%;height:auto}' +
      '.cg-txt{padding:12px 14px 14px;background:linear-gradient(180deg,rgba(28,18,40,.95),rgba(14,9,22,.98))}' +
      '.cg-txt b{display:block;font:700 16px "Pretendard",system-ui,sans-serif;color:#ffe9bc;letter-spacing:.01em}' +
      '.cg-txt p{margin:5px 0 8px;font-size:12.5px;line-height:1.55;color:#d8cbb8}' +
      '.cg-txt span{font-size:10.5px;color:#9a8ea8}' +
      '.cright{margin-top:8px;font-size:10px;line-height:1.5;color:#8f84a2;text-align:center;letter-spacing:.01em}';
    document.head.appendChild(st);
  }

  /* ---------------- 저작권 표기 ---------------- */
  function copyright() {
    var txt = '© 2026 흑풍동자(wins1983). All rights reserved. 무단 복제 및 상업적 재배포 금지';
    var t = document.getElementById('titleLayer');
    /* 4단계 — 타이틀 저작권은 화면 아래 1줄 고정: 넘치면 들어갈 때까지 글자만 줄인다(언어 전환 때도 다시) */
    var fitCopy = function () {
      var d = document.getElementById('titleCopyright');
      if (!d) return;
      try {
        var inner = t.querySelector('.title-inner') || t;
        var avail = Math.max(200, (d.clientWidth || ((inner.clientWidth || window.innerWidth || 393) - 40)) - 2);
        var fs = 8.8, lo = 5.2;
        d.style.fontSize = fs.toFixed(2) + 'px';
        for (var it = 0; it < 48 && d.scrollWidth > avail && fs > lo; it++) { fs -= 0.15; d.style.fontSize = fs.toFixed(2) + 'px'; }
      } catch (eFit) {}
    };
    if (t && !document.getElementById('titleCopyright')) {
      var d = document.createElement('p');
      d.id = 'titleCopyright'; d.className = 'cright'; d.textContent = txt;
      var inner = t.querySelector('.title-inner') || t;
      inner.appendChild(d);
      fitCopy();
      try {
        var mo2 = new MutationObserver(function () { fitCopy(); });
        mo2.observe(d, { childList: true, characterData: true, subtree: true });
        window.addEventListener('resize', fitCopy);
        window.__fitTitleCopy = fitCopy;
      } catch (eMo) {}
    }
    /* 게임 하단(기록/메뉴 시트 하단)에도 표기 */
    var hook = function () {
      var body = document.getElementById('sheetBody');
      if (!body) return;
      if (body.querySelector('.cright')) return;
      var title = (document.getElementById('sheetTitle') || {}).textContent || '';
      if (/기록|메뉴|설정|정보/.test(title)) {
        var p = document.createElement('p'); p.className = 'cright'; p.textContent = txt; body.appendChild(p);
      }
    };
    var mo = new MutationObserver(hook);
    mo.observe(document.body, { childList: true, subtree: true });
  }

  /* ---------------- 공개 API ---------------- */
  window.RG_TOWN = {
    TOWNS: TOWNS, id: townId, active: active, set: setTown, drawTown: drawTown, blocked: extraBlocked,
    doors: function (id) { return ((TOWNS[id] || {}).doors) || []; },
    targets: nearTargets, html: interactHtml, action: action, bindSheet: bindSheet, travel: travel, goTown: goTown, travelCost: travelCost,
    sellPrice: sellPrice, priceNote: priceNote, ORIGIN: ORIGIN, homes: homes, here: here,
    landIsland: landIsland, backPort: backPort, ISLAND: ISLAND,
    DECOR: { trees: DESERT_TREES, rocks: DESERT_ROCKS, jars: DESERT_JARS, isles: SKY_ISLES, bridges: SKY_BRIDGES, crystals: SKY_CRYSTALS },
    skyWalk: skyWalk, travel: travel, TOWN_ICO: TOWN_ICO, grantPet: grantPet
  };
  window.RG_CG = { show: showCG, showFam: function (fam, id, title) { showCG(id, title, fam); }, list: CG };

  /* 초기화 */
  function init() {
    css(); registerRooms(); registerTalk(); copyright();
    /* 이벤트 CG: 부화 */
    if (window.RG_PET && RG_PET.hatch) {
      var origHatch = RG_PET.hatch;
      /* hatch 는 이미 내부에서 열리므로, 앨범 기록 후 CG를 띄우기 위해 훅 */
      var wrap = function (id) {
        var before = '';
        try { before = (RG_PET.ensure() || {}).id || ''; } catch (e) {}
        origHatch(id);
        setTimeout(function () { try { showCG('hatch'); RG_ALBUM && RG_ALBUM.add('🥚', '첫 부화의 순간', '알이 갈라지고 작은 것이 내 손을 핥았다. 그날 나는 혼자가 아니라는 걸 알았다.'); } catch (e) {} }, 700);
      };
      try { RG_PET.hatch = wrap; } catch (e) {}
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
