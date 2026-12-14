/* ================= 여왕이 되는 시간 — room_fill.js =================
   건물 실내를 '건물 용도'에 맞는 소품으로 채운다.
   · 마을 테마가 아니라 방의 쓰임(대장간·신전·왕성·상점·여관·서재·주택)으로 고른다
   · 실내 전용 소품만 쓴다 (야외 바위·선인장·가로등·조타륜·천막·배·나무 금지)
   · 벽면(y=1)·구석·가장자리에만 두어 출구 동선을 막지 않는다
   · 건물마다 바닥 타일·벽 색·융단을 다르게 잡아 복제된 느낌을 없앤다
   ================================================================ */
(function () {
  'use strict';
  if (!window.RG_IN || !RG_IN.rooms) return;

  /* ---------- 방 id → 용도 ---------- */
  var PURPOSE = {
    castle: 'throne',
    temple: 'shrine', desert_temple: 'shrine', sky_temple: 'shrine',
    smith: 'forge',
    mart: 'shop', bazaar: 'shop', sky_exchange: 'shop', fishmarket: 'shop', tradehall: 'shop',
    inn: 'inn', ryokan: 'inn', desert_inn: 'inn', sky_inn: 'inn', harbortavern: 'inn', teahouse: 'inn',
    academy: 'study', tower: 'study', luna_house: 'study',
    tailor: 'clothier',
    barracks: 'barracks',
    lighthouse: 'keep',
    bathhouse: 'bath',
    herbworkshop: 'herbalist',
    desert_oasis: 'oasis',
    desert_stable: 'stable',
    sky_observatory: 'observatory',
    lea_house: 'home', kailyn_house: 'home', marina_house: 'home', yuna_house: 'home',
    zahira_tent: 'home', edel_manor: 'home',
    home: 'myroom',
    island_villa: 'myroom'      /* 별장은 직접 짠 16비트 타일 룸 — 절차 소품을 얹지 않는다 */
  };

  /* ---------- 용도별 소품 세트 (전부 실내용) ----------
     wall  : 벽에 거는 것 (y=0/1)
     floor : 바닥 가구 (구석·가장자리)
     mid   : 중앙 가장자리 보조 가구
  */
  var SET = {
    throne: {
      wall: [['banner', '왕가의 깃발을 본다'], ['plaque', '왕가 문장을 새긴 벽패를 본다'], ['starlamp', '수정 등잔을 본다']],
      back: [['crates', '의전 상자를 살핀다'], ['pottery', '향 단지를 본다']],
      floor: [['statue', '역대 왕의 석상을 본다'], ['censer', '향로의 향을 맡는다'], ['crystal', '별빛 등잔을 본다'], ['cushion', '하객 방석을 본다'], ['shelf', '의전 서가를 살핀다']],
      mid: [['censer', '향로를 살핀다'], ['rack', '의장대의 창을 본다']],
      pal: { floorTiles: ['marble'], floorPattern: 'plain', rug: true, rugCol: 'rgba(122,28,36,0.84)',
        wallCols: ['rgba(78,54,28,0.52)', 'rgba(198,164,104,0.26)'], wallTile: 'stone',
        lights: 'rgba(255,226,164,0.26)' }
    },
    shrine: {
      wall: [['plaque', '기도 문구를 새긴 벽패를 본다'], ['banner', '신전의 깃발을 본다'], ['candle', '향초를 밝힌다']],
      back: [['pottery', '향초 단지를 본다'], ['crates', '봉헌 상자를 살핀다']],
      floor: [['censer', '향로에 향을 피운다'], ['statue', '석상에게 인사한다'], ['prayer', '기도 방석에 앉는다'], ['shelf', '기도서 서가를 살핀다'], ['flowpot', '제단의 꽃을 본다']],
      mid: [['censer', '향로를 살핀다'], ['lantern', '촛대를 살핀다']],
      pal: { floorTiles: ['marble', 'stone'], floorPattern: 'checker', rug: true, rugCol: 'rgba(82,54,110,0.74)',
        wallCols: ['rgba(56,44,78,0.52)', 'rgba(146,132,182,0.26)'], wallTile: 'stone',
        lights: 'rgba(224,214,255,0.20)' }
    },
    forge: {
      wall: [['toolwall', '연장 걸이판을 본다'], ['plaque', '가문 문양이 찍힌 철판을 본다'], ['candle', '작업등을 밝힌다']],
      back: [['crates', '석탄 상자를 연다'], ['barrel', '담금통을 살핀다']],
      floor: [['forge', '화덕에 바람을 넣는다'], ['anvil', '모루를 살핀다'], ['grind', '숫돌을 돌린다'], ['ore', '광석 더미를 살핀다'], ['rack', '무기 거치대를 본다'], ['chest', '재료 상자를 연다'], ['barrel', '담금통을 살핀다']],
      mid: [['anvil', '모루를 살핀다'], ['crates', '석탄 상자를 연다']],
      pal: { floorTiles: ['stone'], floorPattern: 'plain', rug: false,
        wallCols: ['rgba(44,28,22,0.62)', 'rgba(122,82,58,0.30)'], wallTile: 'stone',
        lights: 'rgba(255,168,88,0.30)' }
    },
    shop: {
      wall: [['plaque', '값표 패를 본다'], ['banner', '가게 깃발을 본다'], ['candle', '가게 등불을 밝힌다']],
      back: [['crates', '판매 상자를 연다'], ['pottery', '단지를 살핀다']],
      floor: [['counter', '계산대를 살핀다'], ['shelf', '진열대를 살핀다'], ['crates', '판매 상자를 연다'], ['barrel', '물건 통을 살핀다'], ['pottery', '단지를 살핀다'], ['chest', '금고를 살핀다']],
      mid: [['counter', '계산대를 살핀다'], ['crates', '배송 상자를 살핀다']],
      pal: { floorTiles: ['wood', 'stone'], floorPattern: 'plain', rug: false,
        wallCols: ['rgba(58,38,22,0.56)', 'rgba(180,132,82,0.26)'], wallTile: 'wood' }
    },
    inn: {
      wall: [['candle', '벽 등불을 밝힌다'], ['banner', '여관 깃발을 본다'], ['harp', '하프를 살핀다']],
      back: [['barrel', '술통을 살핀다'], ['crates', '짐 상자를 살핀다']],
      floor: [['counter', '바 카운터를 본다'], ['fireplace', '벽난로에 장작을 넣는다'], ['teatable', '식탁을 살핀다'], ['bed', '침대를 살핀다'], ['barrel', '술통을 살핀다'], ['cushion', '방석을 살핀다']],
      mid: [['teatable', '구석 자리를 본다'], ['fireplace', '벽난로를 쬔다']],
      pal: { floorTiles: ['wood'], floorPattern: 'plain', rug: true, rugCol: 'rgba(96,52,32,0.72)',
        wallCols: ['rgba(52,34,24,0.56)', 'rgba(188,140,96,0.26)'], wallTile: 'wood',
        lights: 'rgba(255,196,132,0.24)' }
    },
    study: {
      wall: [['plaque', '별자리 벽패를 본다'], ['banner', '학당 깃발을 본다'], ['candle', '독서등을 밝힌다']],
      back: [['shelf', '책장을 살핀다'], ['crates', '책 상자를 살핀다']],
      floor: [['shelf', '책장을 뒤진다'], ['desk', '책상을 살핀다'], ['starglobe', '별지구의를 돌린다'], ['crystal', '수정을 살핀다'], ['cushion', '열람 방석에 앉는다']],
      mid: [['desk', '열람 책상을 살핀다'], ['shelf', '지도 서가를 살핀다']],
      pal: { floorTiles: ['wood', 'stone'], floorPattern: 'checker', rug: true, rugCol: 'rgba(52,46,88,0.66)',
        wallCols: ['rgba(44,38,66,0.56)', 'rgba(132,132,182,0.26)'], wallTile: 'wood',
        lights: 'rgba(220,232,255,0.22)' }
    },
    clothier: {
      wall: [['banner', '옷감 장식을 본다'], ['mirror', '벽 거울을 본다'], ['candle', '촛불을 밝힌다']],
      back: [['crates', '원단 상자를 연다'], ['shelf', '천 보관장을 연다']],
      floor: [['wardrobe', '옷장을 살펴본다'], ['mirror', '전신 거울 앞에 선다'], ['desk', '재단대를 본다'], ['shelf', '천 보관장을 연다'], ['crates', '원단 상자를 연다'], ['cushion', '손님 의자에 앉는다']],
      mid: [['desk', '재단대를 본다'], ['flowpot', '작업대의 꽃을 본다']],
      pal: { floorTiles: ['wood', 'marble'], floorPattern: 'checker', rug: true, rugCol: 'rgba(126,54,80,0.66)',
        wallCols: ['rgba(58,32,40,0.52)', 'rgba(206,140,160,0.26)'], wallTile: 'wood',
        lights: 'rgba(255,214,196,0.24)' }
    },
    barracks: {
      wall: [['banner', '기사단 깃발을 본다'], ['plaque', '기사단 문장을 본다'], ['candle', '연병장 등불을 밝힌다']],
      back: [['crates', '훈련용 짚단을 본다'], ['barrel', '물통을 살핀다']],
      floor: [['rack', '무기 거치대를 본다'], ['crates', '훈련용 짚단을 본다'], ['barrel', '물통을 살핀다'], ['statue', '초대 단장의 석상을 본다'], ['chest', '장비 상자를 연다']],
      mid: [['rack', '무기 거치대를 본다'], ['crates', '방패 상자를 본다']],
      pal: { floorTiles: ['stone'], floorPattern: 'plain', rug: false,
        wallCols: ['rgba(40,42,54,0.58)', 'rgba(120,126,150,0.26)'], wallTile: 'stone' }
    },
    keep: {
      wall: [['banner', '등대 깃발을 본다'], ['candle', '등잔에 기름을 채운다'], ['plaque', '해도 벽패를 본다']],
      back: [['barrel', '기름통을 살핀다'], ['crates', '비상 식량을 살핀다']],
      floor: [['starglobe', '등대 렌즈를 살핀다'], ['desk', '항해 일지를 펼친다'], ['chest', '항해 도구 상자를 연다'], ['barrel', '기름통을 살핀다'], ['shelf', '해도 서가를 본다']],
      mid: [['desk', '항해 일지를 살핀다'], ['barrel', '기름통을 살핀다']],
      pal: { floorTiles: ['stone', 'wood'], floorPattern: 'plain', rug: true, rugCol: 'rgba(38,58,82,0.68)',
        wallCols: ['rgba(28,40,58,0.58)', 'rgba(120,160,196,0.24)'], wallTile: 'wood',
        lights: 'rgba(255,232,168,0.26)' }
    },
    bath: {
      wall: [['yukata', '유카타를 본다'], ['candle', '등불을 밝힌다'], ['banner', '온천 베를 본다']],
      back: [['crates', '유카타 바구니를 본다'], ['barrel', '물통을 살핀다']],
      floor: [['teatable', '찻상을 본다'], ['cushion', '찜질 방석에 앉는다'], ['barrel', '물통을 살핀다'], ['crates', '유카타 바구니를 본다'], ['shelf', '수건 선반을 본다']],
      mid: [['cushion', '찜질 방석을 살핀다'], ['teatable', '찻상을 살핀다']],
      pal: { floorTiles: ['wood', 'stone'], floorPattern: 'plain', rug: false,
        wallCols: ['rgba(52,40,34,0.54)', 'rgba(186,148,112,0.26)'], wallTile: 'wood',
        lights: 'rgba(255,214,170,0.22)' }
    },
    herbalist: {
      wall: [['shelf', '약초 선반을 본다'], ['plaque', '약재 표를 본다'], ['candle', '약방 등불을 밝힌다']],
      back: [['pottery', '약재 단지를 연다'], ['crates', '약초 상자를 연다']],
      floor: [['pottery', '약재 단지를 연다'], ['censer', '약초 향을 피운다'], ['shelf', '건조 약초 선반을 본다'], ['desk', '조제대를 본다'], ['chest', '약재 상자를 연다'], ['flowpot', '화분의 약초를 본다']],
      mid: [['desk', '조제대를 살핀다'], ['pottery', '약재 단지를 살핀다']],
      pal: { floorTiles: ['wood', 'stone'], floorPattern: 'plain', rug: false,
        wallCols: ['rgba(34,44,34,0.56)', 'rgba(140,170,120,0.24)'], wallTile: 'wood',
        lights: 'rgba(214,240,200,0.18)' }
    },
    oasis: {
      wall: [['banner', '천 장식을 본다'], ['candle', '등불을 밝힌다'], ['plaque', '오아시스 표식을 본다']],
      back: [['pottery', '물항아리를 본다'], ['crates', '직물 상자를 연다']],
      floor: [['pottery', '물항아리를 본다'], ['cushion', '쿠션에 앉는다'], ['teatable', '낮은 상을 본다'], ['shelf', '직물 선반을 본다'], ['flowpot', '야자 화분을 본다']],
      mid: [['pottery', '물항아리를 살핀다'], ['cushion', '쿠션을 살핀다']],
      pal: { floorTiles: ['sand', 'stone'], floorPattern: 'plain', rug: true, rugCol: 'rgba(126,44,40,0.76)',
        wallCols: ['rgba(72,48,28,0.54)', 'rgba(212,164,96,0.26)'], wallTile: 'stone',
        lights: 'rgba(255,206,140,0.24)' }
    },
    stable: {
      wall: [['candle', '마구간 등불을 밝힌다'], ['banner', '마구간 깃발을 본다'], ['plaque', '마구간 표를 본다']],
      back: [['crates', '건초 단을 본다'], ['barrel', '물통을 살핀다']],
      floor: [['crates', '건초 단을 본다'], ['barrel', '물통을 살핀다'], ['shelf', '안장 선반을 본다'], ['chest', '말 먹이 상자를 연다'], ['rack', '마구 거치대를 본다']],
      mid: [['crates', '건초 단을 본다'], ['barrel', '물통을 살핀다']],
      pal: { floorTiles: ['wood', 'sand'], floorPattern: 'plain', rug: false,
        wallCols: ['rgba(56,42,26,0.56)', 'rgba(186,150,96,0.26)'], wallTile: 'wood' }
    },
    observatory: {
      wall: [['plaque', '별자리 벽패를 본다'], ['starlamp', '별등을 밝힌다'], ['banner', '천문대 깃발을 본다']],
      back: [['crates', '성도 상자를 살핀다'], ['shelf', '성도 서가를 본다']],
      floor: [['starglobe', '별지구의를 돌린다'], ['desk', '관측 일지를 펼친다'], ['crystal', '수정 렌즈를 본다'], ['cushion', '관측 방석에 앉는다'], ['shelf', '성도 서가를 본다']],
      mid: [['starglobe', '별지구의를 돌린다'], ['desk', '관측 일지를 살핀다']],
      pal: { floorTiles: ['marble', 'cloud'], floorPattern: 'plain', rug: true, rugCol: 'rgba(44,58,104,0.72)',
        wallCols: ['rgba(30,42,74,0.58)', 'rgba(150,190,240,0.26)'], wallTile: 'stone',
        lights: 'rgba(200,226,255,0.24)' }
    },
    home: {
      wall: [['candle', '촛불을 밝힌다'], ['banner', '걸개를 본다'], ['plaque', '가족 문패를 본다']],
      back: [['pottery', '단지를 본다'], ['crates', '짐 상자를 본다']],
      floor: [['bed', '침대를 살핀다'], ['desk', '책상을 살핀다'], ['teatable', '탁자를 본다'], ['flowpot', '화분을 본다'], ['shelf', '찬장을 연다'], ['cushion', '의자에 앉는다']],
      mid: [['teatable', '탁자를 살핀다'], ['flowpot', '화분을 본다']],
      pal: { floorTiles: ['wood'], floorPattern: 'plain', rug: true, rugCol: 'rgba(88,50,60,0.66)',
        wallCols: ['rgba(46,34,40,0.54)', 'rgba(190,150,124,0.24)'], wallTile: 'wood',
        lights: 'rgba(255,214,160,0.22)' }
    },
    myroom: {}
  };

  /* 마을별 미세 조정 — 같은 용도라도 마을 바닥재·벽색은 다르게 */
  var ROOM_PAL = {
    sky_inn: { floorTiles: ['pearl', 'cloud'], floorPattern: 'plain', rugCol: 'rgba(44,58,104,0.68)',
      wallCols: ['rgba(30,42,74,0.56)', 'rgba(150,190,240,0.26)'], wallTile: 'stone' },
    desert_inn: { floorTiles: ['sand', 'wood'], floorPattern: 'plain', rugCol: 'rgba(126,44,40,0.72)',
      wallCols: ['rgba(72,48,28,0.54)', 'rgba(212,164,96,0.26)'], wallTile: 'stone' },
    harbortavern: { floorTiles: ['wood', 'stone'], floorPattern: 'plain', rugCol: 'rgba(38,58,82,0.66)',
      wallCols: ['rgba(28,40,58,0.56)', 'rgba(120,160,196,0.24)'], wallTile: 'wood' },
    bazaar: { floorTiles: ['sand', 'stone'], floorPattern: 'plain',
      wallCols: ['rgba(72,48,28,0.54)', 'rgba(206,158,92,0.26)'], wallTile: 'stone' },
    sky_exchange: { floorTiles: ['pearl', 'cloud'], floorPattern: 'plain',
      wallCols: ['rgba(30,42,74,0.54)', 'rgba(150,190,240,0.24)'], wallTile: 'stone' },
    fishmarket: { floorTiles: ['wood', 'stone'], floorPattern: 'plain',
      wallCols: ['rgba(28,44,54,0.56)', 'rgba(120,170,190,0.24)'], wallTile: 'wood' },
    teahouse: { floorTiles: ['wood'], floorPattern: 'plain', rug: true, rugCol: 'rgba(64,48,32,0.7)',
      wallCols: ['rgba(50,38,26,0.54)', 'rgba(186,152,104,0.24)'], wallTile: 'wood' },
    herbworkshop: { floorTiles: ['wood', 'stone'], floorPattern: 'plain',
      wallCols: ['rgba(34,44,34,0.56)', 'rgba(140,170,120,0.24)'], wallTile: 'wood' }
  };
  function hash(a, b) { var x = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return x - Math.floor(x); }

  function applyPalette(r, pal) {
    if (!pal) return;
    if (pal.floorTiles) r.floorTiles = pal.floorTiles.slice();
    if (pal.floorPattern) r.floorPattern = pal.floorPattern;
    if (pal.rug !== undefined) r.rug = pal.rug;
    if (pal.rugCol) r.rugCol = pal.rugCol;
    if (pal.wallCols) r.wallCols = pal.wallCols.slice();
    if (pal.wallTile) r.wallTile = pal.wallTile;
  }

  var done = false;
  function fill() {
    if (done) return;
    var R = window.RG_IN && RG_IN.rooms;
    if (!R) return;
    var rooms = 0, added = 0;
    for (var id in R) {
      var r = R[id];
      if (!r || r._purposeFilled) continue;
      /* 그림 배경(bgImg) 방은 그림이 곧 인테리어다 — 절차 소품을 얹지 않는다 */
      if (r.bgImg) { r._purposeFilled = 1; continue; }
      var pur = PURPOSE[id] || (/_(house|manor|tent)$/.test(id) ? 'home' : 'shrine');
      var set = SET[pur];
      if (!set || !set.wall) { r._purposeFilled = 1; continue; }
      r._purposeFilled = 1;
      rooms++;
      applyPalette(r, set.pal);
      if (ROOM_PAL[id]) applyPalette(r, ROOM_PAL[id]);
      /* 신전 계열은 붉은 오토만 대신 기도 방석을 쓴다 */
      if (pur !== 'throne') r.objs.forEach(function (o) { if (o.k === 'cushion') o.k = 'prayer'; });
      if (pur !== 'throne') for (var si = 0; si < set.floor.length; si++) if (set.floor[si][0] === 'cushion') set.floor[si] = ['prayer', set.floor[si][1]];
      r.objs = r.objs || [];
      r.npcs = r.npcs || [];
      r.wallDecor = r.wallDecor || [];
      var occ = {};
      function mark(x, y) { occ[x + ',' + y] = 1; }
      r.objs.forEach(function (o) { mark(o.x, o.y); });
      r.npcs.forEach(function (o) { mark(o.x, o.y); });
      (r.wallDecor || []).forEach(function (o) { mark(o.x, o.y); });
      var doorX = r.exitX != null ? r.exitX : Math.floor(r.w / 2);
      function free(x, y) {
        if (x < 1 || y < 1 || x > r.w - 2 || y > r.h - 2) return false;
        if (occ[x + ',' + y]) return false;
        if (y >= r.h - 2 && Math.abs(x - doorX) <= 1) return false;   /* 출구 앞 동선 */
        return true;
      }
      var UNIQUE = { fireplace: 1, bed: 1, counter: 1, forge: 1, anvil: 1, grind: 1, censer: 1, rack: 1,
        toolwall: 1, starglobe: 1, harp: 1, mirror: 1, wardrobe: 1, throne: 1, altar: 1, statue: 1, well: 1, fence: 1, stall: 1 };
      function put(k, label, x, y, act) {
        if (!free(x, y)) return false;
        if (UNIQUE[k]) {
          for (var ui = 0; ui < r.objs.length; ui++) if (r.objs[ui].k === k) return false;
        }
        r.objs.push({ x: x, y: y, k: k, label: label, act: act || 'look', note: '손때가 밴 물건이다.' });
        mark(x, y); added++;
        return true;
      }
      /* --- 벽면(y=0) 걸이 장식 — 실내 벽걸이만 (창·기존 장식 사이 빈 칸) --- */
      var wi = 0;
      for (var wx = 1; wx < r.w - 1; wx += 2) {
        var taken2 = false;
        r.wallDecor.forEach(function (d) { if (Math.abs(d.x - wx) < 1) taken2 = true; });
        if (taken2) continue;
        r.wallDecor.push({ x: wx, y: 0, k: set.wall[wi++ % set.wall.length][0] });
        mark(wx, 0);
      }
      /* --- 벽 바로 앞(y=1) 작은 살림살이 — 시각용, 이동과 무관 --- */
      var backList = set.back || [];
      for (var bx = 2; bx < r.w - 2; bx += 3) {
        if (!backList.length) break;
        var bk = backList[(bx + id.length) % backList.length];
        put(bk[0], bk[1], bx, 1);
      }
      /* --- 구석·가장자리 가구 --- */
      var floorList = set.floor;
      var spots = [
        [1, 2], [r.w - 2, 2], [1, 3], [r.w - 2, 3],
        [1, r.h - 3], [r.w - 2, r.h - 3], [2, r.h - 3], [r.w - 3, r.h - 3]
      ];
      for (var i = 0; i < spots.length; i++) {
        var f = floorList[(i + id.length) % floorList.length];
        put(f[0], f[1], spots[i][0], spots[i][1]);
      }
      /* --- 중앙 가장자리 보조 가구 (폭 넉넉한 방만) --- */
      if (r.w >= 12 && set.mid) {
        var my = Math.max(4, Math.floor(r.h / 2));
        put(set.mid[0][0], set.mid[0][1], 2, my);
        if (set.mid[1]) put(set.mid[1][0], set.mid[1][1], r.w - 3, my + 1);
      }
    }
    window.__roomFillStat = { rooms: rooms, added: added };
  }
  /* 모듈 로드 순서에 따라 rooms가 나중에 등록되므로 몇 번 더 시도한다 */
  fill();
  setTimeout(fill, 900);
  setTimeout(fill, 2200);
  window.RG_ROOMFILL = { fill: fill };
})();
