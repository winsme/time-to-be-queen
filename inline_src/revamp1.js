/* ================= 여왕이 되는 시간 — revamp1.js =================
   2026-12-20 전면 대개편 1단계 (100% 오리지널)
   - 5대 마을 + 인트로(알 발견 광장) + 비밀 산호섬: 16비트 3/4 통이미지 맵(RG_RV_MAPS)과
     보행 마스크·문 앞 ▲ 입장·움직이는 4방향 NPC 렌더
   - 주인공 딸(소녀기/사춘기/성숙기)·라이벌·집사·마을 NPC 4방향 걷기 시트(RG_PIXIMG2 대신 rv_spr_*.webp)
   - 실내 통이미지(room_*.webp) 적용 + 카운터 뒤 NPC 살아 있는 모션
   - 스마트 절전(대화/모달/정지 시 15~20fps, 플레이 중 60fps) + 배경 오프스크린 캐싱
   ================================================================ */
(function () {
  'use strict';
  var MAPS = window.RG_RV_MAPS || {};
  var GW = 40, GH = 30, T = 32;
  var imgKey = { byeolbit: 'rv_town_byeolbit', port: 'rv_town_port', onsen: 'rv_town_onsen', desert: 'rv_town_desert', sky: 'rv_town_sky', intro: 'rv_intro_egg', island: 'rv_island_coral' };
  function $(id) { return document.getElementById(id); }
  function A(k) { if (k && k.indexOf('.') < 0) k = k + '.webp'; try { return window.A ? window.A(k) : k; } catch (e) { return k; } }
  function log() { try { if (window.console && console.warn) console.warn.apply(console, arguments); } catch (e) {} }

  /* ---------------- 이미지 ---------- */
  var IMG = {};
  function imgOf(key) {
    var r = IMG[key];
    if (!r) { r = IMG[key] = { img: new Image(), ok: false, err: false }; r.img.onload = function () { r.ok = true; }; r.img.onerror = function () { r.err = true; }; r.img.src = A(key); }
    return r.img;
  }
  function ready(key) { var r = IMG[key]; if (!r) { imgOf(key); return false; } return r.ok && r.img.naturalWidth > 0; }

  /* ---------------- 스프라이트 시트 (4열×4행: ↓↑→←, 셀 56×80) ---------------- */
  var CELL_W = 56, CELL_H = 80;
  var NPC_SHEET = {
    /* 별빛 왕도 */
    prince: 'byeolbit_noble', steward: 'butler_sebastian', bard: 'byeolbit_bard', merchant: 'byeolbit_merchant', smith: 'byeolbit_smith',
    priest: 'byeolbit_priest', nun: 'byeolbit_nun', mage: 'byeolbit_mage', librarian: 'byeolbit_mage', instructor: 'byeolbit_guard',
    barkeep: 'byeolbit_merchant', informant: 'byeolbit_merchant', guard: 'byeolbit_guard', noble: 'byeolbit_noble', tailor: 'byeolbit_noble',
    lea: 'rival_lea', kailyn: 'rival_kailyn', luna: 'byeolbit_mage', edel: 'rival_edel',
    /* 푸른 항구 */
    captain: 'port_sailor', keeper: 'port_keeper', trader: 'port_merchant', fishmonger: 'port_fishmonger', marina: 'port_marina',
    sailor: 'port_sailor', gull_kid: 'port_marina', fisherman: 'port_sailor', gambler_port: 'port_merchant',
    /* 안개 온천 */
    innkeeper: 'onsen_innkeeper', bathkeeper: 'onsen_bathkeeper', herbalist: 'onsen_herbalist', tealady: 'onsen_innkeeper', yuna: 'onsen_yuna',
    traveler2: 'onsen_innkeeper', kid2: 'onsen_yuna', gambler_onsen: 'onsen_herbalist',
    /* 황금 사막 */
    zahira: 'desert_zahira', desert_merchant: 'desert_merchant', desert_keeper: 'desert_keeper', desert_kid: 'desert_merchant',
    desert_traveler: 'desert_keeper', gambler_desert: 'desert_merchant',
    /* 하늘 마을 */
    sky_keeper: 'sky_keeper', sky_stargazer: 'sky_stargazer', gambler_sky: 'sky_noble', sky_kid: 'sky_stargazer',
    /* 집사 */
    butler: 'butler_sebastian', butler_sebastian: 'butler_sebastian'
  };
  var NPC_NAME = {
    prince: '왕자', steward: '집사 세바스찬', butler2: '', tailor: '마담', gambler_port: '도박꾼', gambler_onsen: '도박꾼', bard: '음유시인 리아', merchant: '수상한 상인', smith: '대장장이 브람', priest: '사제', nun: '수녀', mage: '마법사 선생',
    librarian: '사서', instructor: '기사단 교관', barkeep: '바텐더', informant: '정보상', lea: '레아', kailyn: '카일린', luna: '루나', edel: '에델',
    captain: '선장', keeper: '등대지기', trader: '무역상', fishmonger: '생선장수', marina: '마리나', sailor: '항해사', gull_kid: '항구 아이', fisherman: '어부',
    innkeeper: '여관 주인', bathkeeper: '온천지기', herbalist: '산속 약초상', tealady: '찻집 주인', yuna: '유나', traveler2: '온천 여행자', kid2: '산골 아이',
    zahira: '자히라', desert_merchant: '향신료 상인', desert_keeper: '유적지기', desert_kid: '사막 아이', desert_traveler: '카라반 여행자', gambler_desert: '도박꾼 라시드',
    sky_keeper: '정거장지기', sky_stargazer: '별지기', gambler_sky: '도박꾼 세베르', sky_kid: '구름 아이', butler: '집사 알프레드'
  };
  var NPC_NAME_EN = {
    prince: 'Prince', steward: 'Sebastian', tailor: 'Madame', gambler_port: 'Gambler', gambler_onsen: 'Gambler', bard: 'Ria the Bard', merchant: 'Merchant', smith: 'Bram the Smith', priest: 'Priest', nun: 'Sister', mage: 'Court Mage',
    librarian: 'Librarian', instructor: 'Knight Instructor', barkeep: 'Barkeep', informant: 'Informant', lea: 'Lea', kailyn: 'Kailyn', luna: 'Luna', edel: 'Edel',
    captain: 'Captain', keeper: 'Lighthouse Keeper', trader: 'Trader', fishmonger: 'Fishmonger', marina: 'Marina', sailor: 'Sailor', gull_kid: 'Harbor Kid', fisherman: 'Fisherman',
    innkeeper: 'Innkeeper', bathkeeper: 'Bathkeeper', herbalist: 'Herbalist', tealady: 'Tea Mistress', yuna: 'Yuna', traveler2: 'Traveler', kid2: 'Village Kid',
    zahira: 'Zahira', desert_merchant: 'Spice Merchant', desert_keeper: 'Ruin Keeper', desert_kid: 'Desert Kid', desert_traveler: 'Caravan Traveler', gambler_desert: 'Rashid the Gambler',
    sky_keeper: 'Dock Master', sky_stargazer: 'Stargazer', gambler_sky: 'Sever the Gambler', sky_kid: 'Cloud Kid', butler: 'Alfred the Butler'
  };
  function sheetNameFor(kind) { return NPC_SHEET[kind] || null; }
  function girlSheet(stage) { return stage === 'child' ? 'hero_girl' : (stage === 'teen' ? 'hero_youth' : 'hero_teen'); }
  function drawSheet(ctx, sname, dirIdx, fr, cx, footY, hpx, alpha) {
    var key = 'rv_spr_' + sname;
    if (!ready(key)) return false;
    var img = imgOf(key);
    var w = hpx * CELL_W / CELL_H;
    var sx = (fr & 3) * CELL_W, sy = (dirIdx & 3) * CELL_H;
    if (alpha != null) ctx.globalAlpha = alpha;
    ctx.drawImage(img, sx, sy, CELL_W, CELL_H, Math.round(cx - w / 2), Math.round(footY - hpx), Math.round(w), Math.round(hpx));
    if (alpha != null) ctx.globalAlpha = 1;
    return true;
  }
  function dirIdxOf(dir, face) { return dir === 'side' ? (face < 0 ? 3 : 2) : (dir === 'up' ? 1 : 0); }
  function walkFrame(t, moving) { return moving ? (Math.floor(t / 125) % 4) : 0; }
  function shadow(ctx, cx, footY, wpx, a) {
    ctx.fillStyle = 'rgba(0,0,0,' + (a || 0.3) + ')';
    ctx.beginPath(); ctx.ellipse(cx, footY - 2, wpx * 0.34, wpx * 0.13, 0, 0, 7); ctx.fill();
  }
  function pillText(ctx, x, y, text, size, bg, fg, maxW) {
    /* 캔버스는 DPR 배율로 그려지므로 한계 폭은 반드시 CSS 픽셀 기준이어야 한다.
       maxW 가 없거나 기기 픽셀(canvas.width)이 와도 CSS 폭 안으로 꺾는다. */
    var cssW = ctx.canvas.clientWidth || 0;
    var cw = (maxW && cssW) ? Math.min(maxW, cssW) : (maxW || cssW || ctx.canvas.width || 0);
    var M = 6;                      /* 좌우 가장자리 여백 — 이름표가 1px도 잘리지 않게 */
    var px = Math.max(9, Math.round(size));
    ctx.font = '700 ' + px + 'px "Pretendard",system-ui,sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    var tw = ctx.measureText(text).width + px * 0.7;
    /* 아주 긴 이름은 한계 폭에 맞춰 글자 크기를 줄여 전체가 안에 들어오게 한다 */
    if (cw && tw > cw - M * 2) {
      px = Math.max(8, Math.floor(px * (cw - M * 2) / Math.max(1, tw)));
      ctx.font = '700 ' + px + 'px "Pretendard",system-ui,sans-serif';
      tw = ctx.measureText(text).width + px * 0.7;
    }
    if (cw) tw = Math.min(tw, cw - M * 2);
    var bx = cw ? Math.max(tw / 2 + M, Math.min(cw - tw / 2 - M, x)) : x;
    ctx.fillStyle = bg || 'rgba(14,8,20,.78)';
    if (ctx.roundRect) { ctx.beginPath(); ctx.roundRect(bx - tw / 2, y - px * 0.62, tw, px * 1.24, px * 0.5); ctx.fill(); }
    else ctx.fillRect(bx - tw / 2, y - px * 0.62, tw, px * 1.24);
    ctx.fillStyle = fg || '#ffe9bc';
    ctx.fillText(text, bx, y + 1);
    ctx.textBaseline = 'alphabetic';
  }

  /* ---------------- 보행 마스크 ---------------- */
  function inShape(sh, x, y) {
    if (!sh) return false;
    if (Array.isArray(sh)) {
      if (sh.length === 4 && typeof sh[0] === 'number') return x >= sh[0] && x <= sh[0] + sh[2] && y >= sh[1] && y <= sh[1] + sh[3];
      var ins = false, n = sh.length, j = n - 1;
      for (var i = 0; i < n; i++) {
        var xi = sh[i][0], yi = sh[i][1], xj = sh[j][0], yj = sh[j][1];
        if (((yi > y) !== (yj > y)) && (x < (xj - xi) * (y - yi) / (yj - yi + 1e-12) + xi)) ins = !ins;
        j = i;
      }
      return ins;
    }
    if (typeof sh === 'object') {
      if (sh.t === 'ell') { var dx = (x - sh.c[0]) / sh.r[0], dy = (y - sh.c[1]) / sh.r[1]; return dx * dx + dy * dy <= 1; }
      if (sh.p) {
        var r2 = (sh.r || 1) * (sh.r || 1), pts = sh.p;
        if (pts.length === 1) return ((x - pts[0][0]) * (x - pts[0][0]) + (y - pts[0][1]) * (y - pts[0][1])) <= r2;
        for (var k = 0; k < pts.length - 1; k++) {
          var ax = pts[k][0], ay = pts[k][1], bx = pts[k + 1][0], by = pts[k + 1][1];
          var vx = bx - ax, vy = by - ay, L = vx * vx + vy * vy;
          var tt = L ? Math.max(0, Math.min(1, ((x - ax) * vx + (y - ay) * vy) / L)) : 0;
          var px = ax + vx * tt, py = ay + vy * tt;
          if ((x - px) * (x - px) + (y - py) * (y - py) <= r2) return true;
        }
        return false;
      }
    }
    return false;
  }
  function walkablePoint(id, x, y) {
    var m = MAPS[id]; if (!m) return false;
    if (x < 0 || y < 0 || x > GW || y > GH) return false;
    var ok = false;
    for (var i = 0; i < m.walk.length; i++) if (inShape(m.walk[i], x, y)) { ok = true; break; }
    if (!ok) return false;
    for (var j = 0; j < (m.block || []).length; j++) if (inShape(m.block[j], x, y)) return false;
    return true;
  }
  function walkCell(id, tx, ty) {
    if (tx < 0 || ty < 0 || tx >= GW || ty >= GH) return false;
    return walkablePoint(id, tx + 0.5, ty + 0.5);
  }
  function blockedForTown(id, cx, cy) {
    var m = MAPS[id]; if (!m) return null;
    return !walkCell(id, cx, cy);
  }

  /* ---------------- 현재 마을 상태 ---------------- */
  function curId() { try { return (window.RG_TOWN && RG_TOWN.id) ? RG_TOWN.id() : 'byeolbit'; } catch (e) { return 'byeolbit'; } }
  function townState() { try { return window.RG_VILLAGE && RG_VILLAGE.state ? RG_VILLAGE.state() : null; } catch (e) { return null; } }
  function S() { try { return window.RG && RG.S; } catch (e) { return null; } }
  function isEn() { try { return window.LANG === 'en'; } catch (e) { return false; } }
  function month() { var s = S(); return (s && s.month) || 4; }

  /* ---------------- NPC 목록 (좌표는 RG_RV_MAPS 기준) ---------------- */
  function npcDefs(id) {
    var m = MAPS[id]; if (!m) return [];
    return m.npcs || [];
  }
  /* 원본 데이터(TOWNS/TOWN_NPCS)의 좌표를 새 맵 좌표로 맞춘다 — 다른 시스템(퀘스트·인연 등)이 같은 좌표를 보게 */
  function syncNpcCoords(id) {
    var m = MAPS[id]; if (!m) return;
    var defs = {}; (m.npcs || []).forEach(function (n) { defs[n.id] = n; });
    if (id === 'byeolbit') {
      try {
        (RG_VILLAGE.townNpcs || []).forEach(function (n) {
          var k = n.npc || n.rival; var d = defs[k]; if (d) { n.x = d.x; n.y = d.y; }
        });
      } catch (e) {}
    } else {
      var T = window.RG_TOWN && RG_TOWN.TOWNS ? RG_TOWN.TOWNS[id] : null;
      if (T && T.npcs) T.npcs.forEach(function (n) { var d = defs[n.id]; if (d) { n.x = d.x; n.y = d.y; } });
    }
  }
  function buildingsOf(id) {
    if (id === 'byeolbit') { try { return RG_VILLAGE.buildings || []; } catch (e) { return []; } }
    try { return (RG_TOWN.TOWNS[id] || {}).buildings || []; } catch (e) { return []; }
  }
  function npcListOf(id) {
    if (id === 'byeolbit') { try { return RG_VILLAGE.townNpcs || []; } catch (e) { return []; } }
    try { return (RG_TOWN.TOWNS[id] || {}).npcs || []; } catch (e) { return []; }
  }
  function syncAll() {
    ['byeolbit', 'port', 'onsen', 'desert', 'sky'].forEach(function (id) {
      var m = MAPS[id]; if (!m) return;
      try {
        var T = window.RG_TOWN && RG_TOWN.TOWNS ? RG_TOWN.TOWNS[id] : null;
        if (T) { T.gw = GW; T.gh = GH; T.spawn = { x: m.spawn[0], y: m.spawn[1] }; if (T.travel) { var tr = spotsOf(id, 'travel'); if (tr.length) T.travel = { x: tr[0].x, y: tr[0].y }; } }
        var doors = {}; (m.doors || []).forEach(function (d) { doors[d.id] = d; });
        buildingsOf(id).forEach(function (b) { var d = doors[b.id]; if (d) { b.door = { x: d.x, y: d.y }; if (id !== 'byeolbit') { b.x = d.x - Math.floor((b.w || 3) / 2); b.y = d.y - (b.h || 3); } } });
        syncNpcCoords(id);
      } catch (e) { log('sync', id, e); }
    });
    /* 비밀섬 */
    try {
      var TI = RG_TOWN.TOWNS.island; var mi = MAPS.island;
      if (TI && mi) { TI.gw = GW; TI.gh = GH; TI.spawn = { x: mi.spawn[0], y: mi.spawn[1] }; var dv = (mi.doors || [])[0]; if (dv) TI.doors = [{ id: 'island_villa', door: { x: dv.x, y: dv.y }, label: '비밀섬 별장', ico: '🏝️' }]; }
      var I = RG_TOWN.ISLAND || {};
      var sp = {}; (mi.spots || []).forEach(function (s) { sp[s.id] = s; });
      if (I.chests) { if (sp.chest1) { I.chests[0].x = sp.chest1.x; I.chests[0].y = sp.chest1.y; } if (sp.chest2) { I.chests[1].x = sp.chest2.x; I.chests[1].y = sp.chest2.y; } if (sp.chest3) { I.chests[2].x = sp.chest3.x; I.chests[2].y = sp.chest3.y; } }
      if (I.mons) { if (sp.mons1) { I.mons[0].x = sp.mons1.x; I.mons[0].y = sp.mons1.y; } if (sp.mons2) { I.mons[1].x = sp.mons2.x; I.mons[1].y = sp.mons2.y; } }
      if (I.pet && sp.pet) { I.pet.x = sp.pet.x; I.pet.y = sp.pet.y; }
      if (I.shrine && sp.shrine) { I.shrine.x = sp.shrine.x; I.shrine.y = sp.shrine.y; }
    } catch (e2) { log('sync island', e2); }
  }
  function spotsOf(id, kind) { var m = MAPS[id]; if (!m) return []; return (m.spots || []).filter(function (s) { return s.id === kind; }); }

  /* ---------------- 마을 NPC 런타임 (전원 이동) ---------------- */
  var rt = {};   /* id -> { npcId: {x,y,hx,hy,dir,tx,ty,moving,wait,t0,frOff} } */
  function rtOf(id) {
    if (rt[id]) return rt[id];
    var r = rt[id] = {};
    var defs = npcDefs(id);
    defs.forEach(function (n, i) {
      r[n.id] = { x: n.x + 0.5, y: n.y + 1, hx: n.x, hy: n.y, dir: (i % 4), tx: null, ty: null, moving: false, wait: 0.6 + (i % 5) * 0.5, t: 0, sp: 1.05 + ((i * 7) % 5) * 0.12 };
    });
    return r;
  }
  function cellFree(id, tx, ty, selfId) {
    if (!walkCell(id, tx, ty)) return false;
    var m = MAPS[id];
    for (var i = 0; i < (m.doors || []).length; i++) { var d = m.doors[i]; if (d.x === tx && d.y === ty) return false; }
    for (var j = 0; j < (m.spots || []).length; j++) { var s = m.spots[j]; if (s.x === tx && s.y === ty) return false; }
    var R = rtOf(id);
    for (var k in R) { if (k === selfId) continue; if (Math.round(R[k].x - 0.5) === tx && Math.round(R[k].y - 1) === ty) return false; }
    return true;
  }
  function npcTick(id, dt) {
    if (!MAPS[id] || id === 'intro') return;
    var R = rtOf(id);
    for (var k in R) {
      var n = R[k];
      if (n.moving && n.tx != null) {
        var dx = (n.tx + 0.5) - n.x, dy = (n.ty + 1) - n.y, d = Math.sqrt(dx * dx + dy * dy), mv = speedNpc(n) * dt;
        if (d <= mv) { n.x = n.tx + 0.5; n.y = n.ty + 1; n.moving = false; n.wait = 1.0 + Math.random() * 2.6; n.tx = null; }
        else {
          n.x += dx / d * mv; n.y += dy / d * mv;
          if (Math.abs(dx) > Math.abs(dy)) n.dir = dx > 0 ? 2 : 3; else n.dir = dy > 0 ? 0 : 1;
        }
      } else {
        n.wait -= dt;
        if (n.wait <= 0) {
          /* 집 근처 반경 2칸 이내 무작위 빈 칸 (실패 시 더 가까이) */
          var cand = null;
          for (var tr = 0; tr < 6 && !cand; tr++) {
            var rad = tr < 2 ? 2 : 1;
            var ox = Math.floor(Math.random() * (rad * 2 + 1)) - rad, oy = Math.floor(Math.random() * (rad * 2 + 1)) - rad;
            var tx = n.hx + ox, ty = n.hy + oy;
            if (tx === Math.round(n.x - 0.5) && ty === Math.round(n.y - 1)) continue;
            if (cellFree(id, tx, ty, k)) cand = [tx, ty];
          }
          if (cand) { n.tx = cand[0]; n.ty = cand[1]; n.moving = true; }
          else n.wait = 0.8;
        }
      }
    }
  }
  function speedNpc(n) { return n.sp || 1.1; }

  /* ---------------- 상호작용 대상 ---------------- */
  var SPOT_KIND = { travel: 'travel', dock: 'dock', boat: 'boat', beach: 'beach', broker: 'broker', trade: 'trade', localgarden: 'localgarden', bath: 'bath', oasisfish: 'oasisfish', dig: 'dig', skyair: 'skyair', starwatch: 'starwatch', skybless: 'skybless', desertpet: 'desertpet', skypet: 'skypet', backport: 'backport', islandfish: 'islandfish', pet: 'islandpet', shrine: 'shrine', egg: null, bard: null, plaza: 'plaza', booth: 'booth', gate: 'gate', den: 'den', garden: 'garden', hill: 'hill', ranch: 'ranch' };
  function targets() {
    var id = curId(), m = MAPS[id], t = townState();
    if (!m || !t) return [];
    var tx = Math.round(t.px), ty = Math.round(t.py), out = [];
    function near(x, y, d) { return Math.abs(tx - x) + Math.abs(ty - y) <= (d === undefined ? 1 : d); }
    buildingsOf(id).forEach(function (b) { if (b && b.door && near(b.door.x, b.door.y)) out.push({ kind: 'building', b: b }); });
    /* NPC — 살아 움직이는 위치 기준 */
    var R = rtOf(id), L = npcListOf(id);
    L.forEach(function (n) {
      var key = n.npc || n.rival || n.id; var r = R[key];
      var nx = r ? Math.round(r.x - 0.5) : n.x, ny = r ? Math.round(r.y - 1) : n.y;
      if (near(nx, ny)) out.push({ kind: 'npc', n: n, _prio: n.rival ? 3 : 1 });
    });
    /* 지점 */
    (m.spots || []).forEach(function (s) {
      var kind = SPOT_KIND[s.id];
      if (!kind) return;
      if (id === 'byeolbit') {
        if (kind === 'booth') { if (RG_VILLAGE && RG_VILLAGE.festivalNow && RG_VILLAGE.festivalNow() && near(s.x, s.y)) out.push({ kind: 'booth' }); return; }
        if (near(s.x, s.y)) out.push({ kind: kind });
        return;
      }
      if (id === 'island') {
        if (s.id === 'backport') { if (near(s.x, s.y)) out.push({ kind: 'backport' }); return; }
        if (s.id === 'islandfish') { if (near(s.x, s.y)) out.push({ kind: 'islandfish' }); return; }
        return; /* chest/mons/pet/shrine 은 ISLAND 객체 좌표로 따로 검사 */
      }
      if (near(s.x, s.y)) out.push({ kind: kind });
    });
    /* 2026-12-22 — 상호작용 우선순위: 상인·시설 NPC > 지점 > 동행(라이벌) NPC.
       상점가에서 함께 다니는 라이벌 NPC가 시장·상인 버튼을 가로채지 않도록 뒤로 보낸다. */
    out.sort(function (a, b) {
      var pa = a.kind === 'building' ? 0 : (a.kind === 'npc' ? (a._prio || 1) : (a.kind === 'plaza' || a.kind === 'travel' || a.kind === 'trade' ? 2 : 2));
      var pb = b.kind === 'building' ? 0 : (b.kind === 'npc' ? (b._prio || 1) : (b.kind === 'plaza' || b.kind === 'travel' || b.kind === 'trade' ? 2 : 2));
      return pa - pb;
    });
    /* 별빛 왕도 광장 — 분수대 둘레 넓은 영역 */
    if (id === 'byeolbit') {
      if (tx >= 16 && tx <= 28 && ty >= 18 && ty <= 21) { if (!out.some(function (o) { return o.kind === 'plaza'; })) out.push({ kind: 'plaza' }); }
    }
    if (id === 'island') {
      var I = (RG_TOWN && RG_TOWN.ISLAND) || {};
      (I.chests || []).forEach(function (c) { if (!c.got && near(c.x, c.y)) out.push({ kind: 'chest', c: c }); });
      (I.mons || []).forEach(function (mo) { if (mo.hp > 0 && near(mo.x, mo.y)) out.push({ kind: 'mons', m: mo }); });
      if (I.pet && !I.pet.got && near(I.pet.x, I.pet.y)) out.push({ kind: 'islandpet' });
      if (I.shrine && near(I.shrine.x, I.shrine.y, 2)) out.push({ kind: 'shrine' });
    }
    return out;
  }
  /* RG_TOWN.html — 비밀섬·4개 마을용 버튼 HTML (데이터 속성 data-t2) */
  function html(targets) {
    var id = curId(), h = '';
    (targets || []).forEach(function (t) {
      if (t.kind === 'building') h += '<button class="town-act" data-t2="enter:' + t.b.id + '">' + (t.b.ico || '🏠') + ' ' + t.b.label + (isEn() ? '' : ' 들어가기') + '</button>';
      else if (t.kind === 'npc') h += '<button class="town-act" data-t2="talk:' + t.n.id + '">💬 ' + t.n.n + (isEn() ? ' — Talk' : '와 이야기한다') + '</button>';
      else if (t.kind === 'dock') { h += '<button class="town-act" data-t2="seafish">🎣 바다 낚시</button><button class="town-act alt" data-t2="pantry">🎒 어획물 보기·팔기</button>'; }
      else if (t.kind === 'boat') { h += '<button class="town-act" data-t2="sail">⛵ 배를 타고 바다로 나간다</button><button class="town-act alt" data-t2="sailisland">🏝️ 비밀 산호섬으로 바로 출항</button>'; }
      else if (t.kind === 'beach') h += '<button class="town-act" data-t2="beachcomb">🐚 해변을 산책하며 소라·진주 줍기</button>';
      else if (t.kind === 'travel') h += '<button class="town-act" data-t2="travel">🐎 다른 마을로 이동 (마차·비행선)</button>';
      else if (t.kind === 'trade') h += '<button class="town-act" data-t2="trade">⚖️ 교역 시세판 (특산품 매입·판매)</button>';
      else if (t.kind === 'broker') h += '<button class="town-act" data-t2="broker">📜 중개인에게 땅·별채를 묻는다</button>';
      else if (t.kind === 'oasisfish') h += '<button class="town-act" data-t2="oasisfish">🎣 오아시스에서 낚시한다</button>';
      else if (t.kind === 'dig') h += '<button class="town-act" data-t2="dig">🏺 모래 아래 유물을 캐낸다</button>';
      else if (t.kind === 'skyair') h += '<button class="town-act" data-t2="skyair">🛩️ 비행선 정거장을 살핀다</button>';
      else if (t.kind === 'starwatch') h += '<button class="town-act" data-t2="starwatch">🔭 별을 관측한다</button>';
      else if (t.kind === 'desertpet') h += '<button class="town-act" data-t2="desertpet">🦊 사막여우에게 다가간다</button>';
      else if (t.kind === 'skypet') h += '<button class="town-act" data-t2="skypet">☁️ 구름고양이에게 손을 내민다</button>';
      else if (t.kind === 'skybless') h += '<button class="town-act" data-t2="skybless">✨ 별빛 신전에 기도한다</button>';
      else if (t.kind === 'bath') h += '<button class="town-act" data-t2="bath">♨️ 온천에 몸을 담근다</button>';
      else if (t.kind === 'localgarden') {
        var own = false; try { own = !!((RG_TOWN.homes()[id] || {}).estate); } catch (eOwn) {}
        h += '<button class="town-act" data-t2="localgarden">' + (own ? '🌱 우리 별채의 텃밭' : '🌱 마을 텃밭 가꾸기') + '</button>';
      }
      else if (t.kind === 'backport') h += '<button class="town-act" data-t2="backport">⚓ 부두로 돌아간다</button>';
      else if (t.kind === 'chest') h += '<button class="town-act" data-t2="chest">🎁 ' + t.c.n + ' 열기</button>';
      else if (t.kind === 'mons') h += '<button class="town-act" data-t2="mons">⚔️ ' + t.m.n + '와 싸운다</button>';
      else if (t.kind === 'islandpet') h += '<button class="town-act" data-t2="islandpet">🐾 산호 해달에게 다가간다</button>';
      else if (t.kind === 'shrine') h += '<button class="town-act" data-t2="shrine">🔮 산호 신단을 살핀다</button>';
      else if (t.kind === 'islandfish') h += '<button class="town-act alt" data-t2="islandfish">🎣 백사장 끝에서 낚시한다</button>';
    });
    if (!h && id !== 'island') h = '<button class="town-act alt" data-t2="travel">🐎 다른 마을로 이동 (마차·비행선)</button>';
    return h;
  }

  /* ---------------- 렌더: 마을 ---------------- */
  var cache = { key: '', cv: null, ox: 0, oy: 0, W: 0, H: 0 };
  var perf = { frames: 0, draws: 0, last: 0, saved: 0, mode: 'play', dtAvg: 16.7, lastDraw: 0, acc: 0, n: 0 };
  function saveMode() {
    /* 대화·모달·시트가 떠 있거나 일정 시간 입력이 없으면 절전(15~20fps) */
    try {
      var sw = $('sheetWrap'); if (sw && !sw.hidden) return true;
      var ids = ['sceneLayer', 'outLayer', 'talkLayer', 'mapLayer', 'battleLayer', 'chatLayer'];
      for (var i = 0; i < ids.length; i++) { var el = $(ids[i]); if (el && !el.hidden) return true; }
      var dl = document.querySelector('.dlg, .talk, #dlg'); if (dl && dl.offsetParent !== null) return true;
      if (document.body.classList.contains('sheet-open')) return true;
    } catch (e) {}
    var t = townState();
    if (t && !t.moving && t.held == null && !(t.path && t.path.length)) {
      var lu = perf.lastInput || 0;
      if (performance.now() - lu > 9000) return true;
    }
    return false;
  }
  function mapBgCache(id) {
    /* 배경 오프스크린 캐싱 — 같은 화면(카메라·크기·계절·밤)이면 한 번 그린 배경을 그대로 다시 쓴다 */
    return cache;
  }
  function seasonTint(month) {
    return month === 12 || month <= 2 ? 'rgba(225,238,255,.10)' : (month >= 9 && month <= 11 ? 'rgba(214,120,40,.07)' : (month >= 6 && month <= 8 ? 'rgba(255,196,80,.045)' : 'rgba(255,170,200,.045)'));
  }
  function drawTown() {
    var t = townState(); if (!t) return;
    var id = curId(), m = MAPS[id];
    if (!m) return origDrawTown();
    var cv = $('townCanvas'); if (!cv) return;
    var wrap = $('townWrap'); var W = wrap ? wrap.clientWidth : 0, H = wrap ? wrap.clientHeight : 0;
    if (!W || !H) return;
    var now = performance.now();
    var dt = now - (perf.last || now - 16); perf.last = now;
    /* 스마트 절전: 대화/모달/정지 시 18fps, 플레이 중 60fps */
    var save = saveMode();
    perf.mode = save ? 'save' : 'play';
    if (save && now - perf.lastDraw < 52) { return; }
    perf.lastDraw = now; perf.draws++;
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
    var ctx = cv.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.imageSmoothingEnabled = true;
    var ts = T;
    var mapW = GW * ts, mapH = GH * ts;
    var ox = mapW <= W ? (W - mapW) / 2 : Math.max(W - mapW, Math.min(0, W / 2 - (t.px + 0.5) * ts));
    var oy = mapH <= H ? (H - mapH) / 2 : Math.max(H - mapH, Math.min(0, H / 2 - (t.py + 0.5) * ts));
    t.ts = ts; t.ox = ox; t.oy = oy;
    var X = function (x) { return ox + x * ts; }, Y = function (y) { return oy + y * ts; };
    var sea = (id === 'sea');
    /* --- 배경: 오프스크린 캐시 or 원본 크롭 --- */
    var bgK = imgKey[id];
    var ck = [id, Math.round(ox * 2), Math.round(oy * 2), W, H, month(), (window.RG_TA && RG_TA.nightOn && RG_TA.nightOn()) ? 1 : 0].join('|');
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = id === 'island' ? '#123049' : (id === 'sky' ? '#8fc3ee' : (id === 'intro' ? '#0b1030' : '#1a2618'));
    ctx.fillRect(0, 0, W, H);
    var drawnBg = false;
    if (ready(bgK)) {
      var bg = imgOf(bgK);
      if (cache.cv && cache.key === ck) {
        ctx.drawImage(cache.cv, cache.ox, cache.oy, W, H, 0, 0, W, H);
      } else {
        /* 원본 2304×1728 → 월드 40×30(1280×960 css) 로 보이는 영역만 크롭해 그린다 (선명) */
        var iw = bg.naturalWidth, ih = bg.naturalHeight;
        var kx = iw / mapW, ky = ih / mapH;
        var sx = Math.max(0, (0 - ox) * kx), sy = Math.max(0, (0 - oy) * ky);
        var sw = Math.min(iw - sx, W * kx), sh = Math.min(ih - sy, H * ky);
        if (sw > 0 && sh > 0) {
          ctx.drawImage(bg, sx, sy, sw, sh, ox + sx / kx, oy + sy / ky, sw / kx, sh / ky);
          drawnBg = true;
        }
        /* 시즌·밤 색조를 캐시에 함께 굽는다 */
        try {
          if (!cache.cv) cache.cv = document.createElement('canvas');
          cache.cv.width = W; cache.cv.height = H;
          var c2 = cache.cv.getContext('2d');
          c2.setTransform(1, 0, 0, 1, 0, 0);
          c2.clearRect(0, 0, W, H);
          c2.fillStyle = id === 'island' ? '#123049' : (id === 'sky' ? '#8fc3ee' : (id === 'intro' ? '#0b1030' : '#1a2618'));
          c2.fillRect(0, 0, W, H);
          c2.drawImage(bg, sx, sy, sw, sh, ox + sx / kx, oy + sy / ky, sw / kx, sh / ky);
          c2.fillStyle = seasonTint(month()); c2.fillRect(0, 0, W, H);
          if (id === 'intro') { c2.fillStyle = 'rgba(14,18,52,.16)'; c2.fillRect(0, 0, W, H); }
          cache.key = ck; cache.ox = 0; cache.oy = 0;
        } catch (eCache) { cache.key = ck; }
      }
    } else { ctx.fillStyle = 'rgba(20,16,34,.9)'; ctx.fillRect(0, 0, W, H); }
    if (drawnBg) { ctx.fillStyle = seasonTint(month()); ctx.fillRect(0, 0, W, H); if (id === 'intro') { ctx.fillStyle = 'rgba(14,18,52,.16)'; ctx.fillRect(0, 0, W, H); } }
    if (window.RG_TA && RG_TA.nightOn && RG_TA.nightOn()) {
      ctx.fillStyle = 'rgba(10,12,40,0.52)'; ctx.fillRect(0, 0, W, H);
    }
    /* --- 정적 오버레이: 문 이름표·지점 아이콘·문 앞 ▲ --- */
    var langEn = isEn();
    var px = t.px, py = t.py;
    var list = buildingsOf(id);
    var extraDoors = [];
    if (id === 'island') { try { extraDoors = RG_TOWN.doors ? RG_TOWN.doors('island') : []; } catch (eD) {} }
    var allDoors = list.concat(extraDoors);
    allDoors.forEach(function (b) {
      if (!b || !b.door) return;
      var dx = b.door.x + 0.5, dy = b.door.y + 0.5;
      var dist = Math.abs(px - b.door.x) + Math.abs(py - b.door.y);
      var sx2 = X(dx), sy2 = Y(dy);
      if (sx2 < -20 || sx2 > W + 20 || sy2 < -20 || sy2 > H + 20) return;
      var pulse = 0.55 + Math.sin(now / 380) * 0.3;
      /* 문 위치 반짝임 */
      ctx.fillStyle = 'rgba(255,214,120,' + pulse.toFixed(2) + ')';
      ctx.beginPath(); ctx.arc(sx2, sy2, 3.5, 0, 7); ctx.fill();
      if (dist <= 3.5) {
        var nm = b.label || '';
        if (langEn && b.id) nm = (b.en || nm);
        pillText(ctx, sx2, sy2 - ts * 0.95, nm, Math.min(13, ts * 0.34), 'rgba(14,10,26,.82)', '#ffe9bc');
      }
      if (dist <= 2) {
        /* 문 앞 ▲ 안내 (위로 걸으면 입장) */
        var ay = sy2 - ts * 1.45 + Math.sin(now / 260) * 3;
        ctx.font = '800 ' + Math.round(ts * 0.5) + 'px "Pretendard",system-ui,sans-serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillStyle = 'rgba(20,12,6,.72)';
        ctx.beginPath(); ctx.arc(sx2, ay, ts * 0.36, 0, 7); ctx.fill();
        ctx.fillStyle = '#ffd76a'; ctx.fillText('▲', sx2, ay + 1);
        ctx.textBaseline = 'alphabetic';
      }
    });
    /* 지점 (마차·낚시·정거장 등) — 가까울 때만 이름 */
    var SPOT_ICO = { travel: '🐎', dock: '🎣', boat: '⛵', beach: '🐚', broker: '📜', trade: '⚖️', localgarden: '🌱', bath: '♨️', oasisfish: '🎣', dig: '🏺', skyair: '🛩️', starwatch: '🔭', skybless: '✨', desertpet: '🦊', skypet: '☁️', backport: '⚓', islandfish: '🎣', pet: '🦦', shrine: '🔮', chest1: '🎁', chest2: '🎁', chest3: '🎁', mons1: '⚔️', mons2: '⚔️', garden: '🌱', hill: '⛰️', ranch: '🐾', den: '🎴', gate: '🌙', booth: '🎪' };
    var SPOT_TXT = { travel: langEn ? 'Coach Stop' : '마차 정류장', dock: langEn ? 'Fishing' : '낚시터', boat: langEn ? 'Boat' : '배 선착장', beach: langEn ? 'Beachcomb' : '해변 산책', broker: langEn ? 'Broker' : '중개인', trade: langEn ? 'Trade Board' : '교역 시세판', localgarden: langEn ? 'Village Garden' : '마을 텃밭', bath: langEn ? 'Hot Spring' : '온천', oasisfish: langEn ? 'Oasis Fishing' : '오아시스 낚시', dig: langEn ? 'Relic Dig' : '유물 발굴', skyair: langEn ? 'Airship Dock' : '비행선 정거장', starwatch: langEn ? 'Stargazing' : '별 관측', skybless: langEn ? 'Blessing' : '별빛 기도', desertpet: '🦊', skypet: '☁️', backport: langEn ? 'To Harbour' : '항구로 돌아가기', islandfish: langEn ? 'Fishing' : '낚시', shrine: langEn ? 'Coral Altar' : '산호 신단' };
    (m.spots || []).forEach(function (s) {
      if (s.id === 'egg' || s.id === 'bard') return;
      var spx = X(s.x + 0.5), spy = Y(s.y + 0.5);
      var d = Math.abs(px - s.x) + Math.abs(py - s.y);
      if (d > 4.5) return;
      if (spx < -30 || spx > W + 30 || spy < -30 || spy > H + 30) return;
      var ico = SPOT_ICO[s.id] || '•';
      var a = d <= 2 ? 0.95 : 0.6;
      ctx.globalAlpha = a;
      ctx.font = Math.round(ts * 0.48) + 'px "Pretendard",system-ui,sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(14,10,26,.55)'; ctx.beginPath(); ctx.arc(spx, spy, ts * 0.42, 0, 7); ctx.fill();
      ctx.fillText(ico, spx, spy + 1);
      ctx.globalAlpha = 1; ctx.textBaseline = 'alphabetic';
      if (d <= 2 && SPOT_TXT[s.id]) pillText(ctx, spx, spy - ts * 0.85, SPOT_TXT[s.id], Math.min(12, ts * 0.32), 'rgba(14,10,26,.8)', '#ffe9bc');
    });
    if (id === 'island') {
      try {
        var I = RG_TOWN.ISLAND || {};
        (I.chests || []).forEach(function (c) { if (!c.got) { var cx = X(c.x + 0.5), cy = Y(c.y + 0.5); ctx.font = Math.round(ts * 0.5) + 'px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('🎁', cx, cy); ctx.textBaseline = 'alphabetic'; } });
        (I.mons || []).forEach(function (mo) { if (mo.hp > 0) { var mx = X(mo.x + 0.5), my = Y(mo.y + 0.5); ctx.font = Math.round(ts * 0.55) + 'px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(mo.kind === 'golem' ? '🗿' : '👾', mx, my); ctx.textBaseline = 'alphabetic'; } });
      } catch (eI) {}
    }

    /* --- NPC 전원 (y 정렬) --- */
    npcTick(id, save ? 0.05 : Math.min(0.05, dt / 1000 || 0.016));
    var drawList = [];
    var R = rtOf(id);
    npcListOf(id).forEach(function (n) {
      var key = n.npc || n.rival || n.id; var r = R[key]; if (!r) return;
      drawList.push({ y: r.y, kind: 'npc', n: n, r: r, key: key });
    });
    drawList.push({ y: py + 1, kind: 'girl' });
    if (window.RG_PET && RG_PET.hasPet && RG_PET.hasPet() && t.pet) drawList.push({ y: t.pet.y + 1, kind: 'pet' });
    drawList.sort(function (a, b) { return a.y - b.y; });
    var stage = (window.RG && RG.stageOf) ? RG.stageOf((S() || {}).age || 10) : 'child';
    drawList.forEach(function (it) {
      if (it.kind === 'npc') {
        var r = it.r, sname = sheetNameFor(it.key) || (it.n.rival ? 'rival_' + it.n.rival : 'byeolbit_noble');
        var cx = X(r.x), fy = Y(r.y);
        if (cx < -ts || cx > W + ts || fy < -ts || fy > H + ts) return;
        shadow(ctx, cx, fy, ts * 0.9, 0.28);
        var hpx = ts * 1.62;
        var bob = r.moving ? 0 : Math.sin(now / 900 + (it.r.sp || 1) * 9) * 1.2;
        var fr = r.moving ? walkFrame(now + (it.r.sp || 1) * 400, true) : 0;
        var dir = r.moving ? r.dir : (Math.abs(r.x - (px + 0.5)) + Math.abs(r.y - py) < 2.2 ? dirIdxOf('side', px + 0.5 < r.x ? -1 : 1) : r.dir);
        if (!drawSheet(ctx, sname, dir, fr, cx, fy + bob, hpx)) { ctx.fillStyle = '#d9b38c'; ctx.beginPath(); ctx.arc(cx, fy - hpx * 0.5, hpx * 0.18, 0, 7); ctx.fill(); }
        /* 이름표: 가까우면 항상, 멀면 생략 */
        var dN = Math.abs(r.x - (px + 0.5)) + Math.abs(r.y - py);
        if (dN < 5 && !save || dN < 2.2) {
          var nm = langEn ? (NPC_NAME_EN[it.key] || NPC_NAME[it.key] || it.n.n) : (NPC_NAME[it.key] || it.n.n);
          pillText(ctx, cx, fy - hpx - ts * 0.28, nm, Math.min(12, ts * 0.32), 'rgba(14,8,20,.74)', '#ffe9bc');
        }
      } else if (it.kind === 'girl') {
        var gx = X(px + 0.5), gy = Y(py + 1);
        shadow(ctx, gx, gy, ts * 0.82, 0.32);
        var gname = girlSheet(stage);
        var gdir = dirIdxOf(t.dir || 'down', t.face || 1);
        var gfr = walkFrame(now, !!t.moving);
        var gh = ts * (stage === 'child' ? 1.42 : (stage === 'teen' ? 1.52 : 1.62));
        if (!drawSheet(ctx, gname, gdir, gfr, gx, gy, gh)) { ctx.fillStyle = '#ffe08a'; ctx.beginPath(); ctx.arc(gx, gy - gh * 0.5, gh * 0.2, 0, 7); ctx.fill(); }
      } else if (it.kind === 'pet') {
        try { if (RG_PET.drawFollow) RG_PET.drawFollow(ctx, X(t.pet.x + 0.5), Y(t.pet.y + 1), now, !!t.moving, (t.face || 1) < 0); } catch (eP) {}
      }
    });
    /* 계절 공기·생활 모드 연출 */
    if (window.RG_LIFE && RG_LIFE.drawMap) { try { RG_LIFE.drawMap(ctx, X, Y, ts, now, 'over'); } catch (eL) {} }
    /* 아래쪽 비네트 */
    var vg = ctx.createLinearGradient(0, H * 0.78, 0, H);
    vg.addColorStop(0, 'rgba(6,5,14,0)'); vg.addColorStop(1, 'rgba(6,5,14,.42)');
    ctx.fillStyle = vg; ctx.fillRect(0, H * 0.78, W, H * 0.22);
  }

  /* ---------------- 인트로(알 발견) 렌더 ---------------- */
  function drawBg(ctx, id, ox, oy, ts, mapW, mapH, now) {
    var key = imgKey[id]; if (!ready(key)) return false;
    var bg = imgOf(key), iw = bg.naturalWidth, ih = bg.naturalHeight;
    var kx = iw / mapW, ky = ih / mapH;
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(bg, 0, 0, iw, ih, Math.round(ox), Math.round(oy), Math.round(mapW), Math.round(mapH));
    return true;
  }
  function opBlocked(x, y) {
    var tx = Math.round(x), ty = Math.round(y);
    if (!walkCell('intro', tx, ty)) return true;
    var b = spotsOf('intro', 'bard')[0];
    if (b && tx === b.x && ty === b.y) return true;
    return false;
  }

  /* ---------------- 실내 통이미지 ---------------- */
  var ROOM_IMG = {
    castle: 'rv_room_byeolbit_palace', temple: 'rv_room_byeolbit_temple', academy: 'rv_room_byeolbit_academy', tower: 'rv_room_byeolbit_library',
    mart: 'rv_room_byeolbit_shop', smith: 'rv_room_byeolbit_smith', inn: 'rv_room_byeolbit_inn', barracks: 'rv_room_byeolbit_barracks',
    tailor: 'rv_room_byeolbit_tailor', lea_house: 'rv_room_byeolbit_salon', kailyn_house: 'rv_room_byeolbit_barracks', luna_house: 'rv_room_byeolbit_library',
    lighthouse: 'rv_room_port_lighthouse', tradehall: 'rv_room_port_tradehall', harbortavern: 'rv_room_port_tavern', fishmarket: 'rv_room_port_fishmarket', marina_house: 'rv_room_port_cottage',
    bathhouse: 'rv_room_onsen_bathhouse', ryokan: 'rv_room_onsen_inn', herbworkshop: 'rv_room_onsen_herbworkshop', teahouse: 'rv_room_onsen_teahouse', yuna_house: 'rv_room_onsen_inn',
    zahira_tent: 'rv_room_desert_tent', bazaar: 'rv_room_desert_market', desert_inn: 'rv_room_desert_inn', desert_oasis: 'rv_room_desert_oasis', desert_temple: 'rv_room_desert_temple', desert_stable: 'rv_room_desert_tent',
    sky_temple: 'rv_room_sky_temple', sky_exchange: 'rv_room_sky_exchange', sky_inn: 'rv_room_sky_inn', sky_observatory: 'rv_room_sky_observatory', edel_manor: 'rv_room_sky_manor',
    island_villa: 'rv_island_villa'
  };
  /* 방별 NPC 자리(칸): 카운터·제단·옥좌 뒤(위쪽) — 없으면 기본값 사용 */
  var ROOM_NPC_POS = {
    castle: [[5, 3], [10, 3]], temple: [[5, 3], [9, 3]], academy: [[6, 3], [9, 3]], tower: [[6, 3], [10, 3]], mart: [[5, 3], [9, 3]],
    tailor: [[6, 3]], smith: [[6, 3]], inn: [[4, 3], [10, 3]], barracks: [[5, 3], [9, 3]], lea_house: [[6, 3]], kailyn_house: [[6, 3]], luna_house: [[6, 3]],
    lighthouse: [[6, 3]], tradehall: [[5, 3], [9, 3]], harbortavern: [[5, 3], [10, 3]], fishmarket: [[7, 3]], marina_house: [[6, 3]],
    bathhouse: [[7, 3], [11, 3]], ryokan: [[11, 4], [5, 4]], herbworkshop: [[6, 3]], teahouse: [[10, 4]], yuna_house: [[6, 3]],
    zahira_tent: [[6, 3]], bazaar: [[7, 3], [11, 3]], desert_inn: [[11, 4], [5, 3]], desert_oasis: [[7, 3]], desert_temple: [[7, 3]], desert_stable: [[7, 3]],
    sky_temple: [[7, 3]], sky_exchange: [[7, 3]], sky_inn: [[11, 4]], sky_observatory: [[7, 3]], edel_manor: [[7, 3], [11, 3]], island_villa: []
  };
  function prepRoom(rid, r) {
    if (!r || r.rv || !ROOM_IMG[rid]) return;
    r.rv = 1;
    r.exitX = Math.floor((r.w || 14) / 2);   /* 그림의 아래 중앙 출구와 정확히 맞춘다 */
    r.bgImg = ROOM_IMG[rid].indexOf('.') < 0 ? (ROOM_IMG[rid] + '.webp') : ROOM_IMG[rid];
    r.floorTint = null; r.planks = false;
    /* 모든 소품은 그림 속 가구 — 투명 상호작용(ghost)으로만 두고 그리지 않는다 */
    (r.objs || []).forEach(function (o) { o.ghost = 1; if (o.hide == null) o.hide = 1; });
    /* NPC: 그림의 카운터·제단 뒤 자리로 */
    var pos = ROOM_NPC_POS[rid] || [];
    (r.npcs || []).forEach(function (n, i) {
      var p = pos[i] || [Math.round(r.w * (i === 0 ? 0.34 : 0.62)), 3];
      n.x = Math.max(1, Math.min(r.w - 2, p[0]));
      n.y = Math.max(3, Math.min(r.h - 4, p[1]));
    });
  }
  /* 2026-12-23 — rv(통이미지) 방 충돌: 그림 속 가구·카운터·벽 앞 소품(objs)과 NPC가 있는 칸은
     건너갈 수 없다. 예전에는 이 함수가 objs 를 전혀 막지 않아 침대·화덕·찻상·옷장 위를 걸어 다녔다. */
  function roomBlocked(ST, x, y) {
    var r = ST.room; if (!r) return true;
    if (x < 1 || x > r.w - 2 || y < 3 || y > r.h - 2) return true;
    var objs = r.objs || [];
    for (var i = 0; i < objs.length; i++) {
      var o = objs[i];
      if (o.x === x && o.y === y) { if (o.ghostPass) continue; return true; }
    }
    var npcs = r.npcs || [];
    for (var k = 0; k < npcs.length; k++) { if (npcs[k].x === x && npcs[k].y === y) return true; }
    return false;
  }
  function drawRoomNpc(ctx, n, ox, oy, ts2, t, sc, W, H) {
    var kind = n.k || 'noble';
    var sname = sheetNameFor(kind) || (kind === 'edel' ? 'rival_edel' : 'byeolbit_noble');
    var x = ox + (n.x + 0.5) * ts2, y = oy + (n.y + 1) * ts2;
    /* 살아 있는 대기 모션: 숨쉬기 + 주기적 고개 끄덕임/손짓(프레임 1·2 교차) */
    var ph = (n.x * 1.7 + n.y * 0.9);
    var cyc = (t / 1000 + ph) % 6.5;
    var bob = Math.sin(t / 760 + ph) * ts2 * 0.022;
    var gesture = (cyc > 4.4 && cyc < 5.3) ? 1 : ((cyc > 5.3 && cyc < 6.0) ? 2 : 0);
    var dir = 0;
    /* 플레이어가 옆에 오면 NPC가 플레이어 쪽을 바라본다 */
    try {
      var ST = window.RG_IN && RG_IN.state ? RG_IN.state() : null;
      if (ST) {
        var ddx = ST.px - n.x, ddy = ST.py - n.y;
        if (Math.abs(ddx) + Math.abs(ddy) < 4.2) dir = Math.abs(ddx) > Math.abs(ddy) ? (ddx < 0 ? 3 : 2) : (ddy < 0 ? 1 : 0);
      }
    } catch (e) {}
    var hpx = ts2 * 1.78 * ((window.RG_IN && RG_IN.state && RG_IN.state() && RG_IN.state().room && RG_IN.state().room.rvScale) || 1);
    shadow(ctx, x, y, hpx * 0.34, 0.3);
    if (!drawSheet(ctx, sname, dir, gesture, x, y + bob, hpx)) { ctx.fillStyle = '#d9b38c'; ctx.beginPath(); ctx.arc(x, y - hpx * 0.5, hpx * 0.16, 0, 7); ctx.fill(); }
    if (!(window.RG_IN && RG_IN.state && RG_IN.state().cook)) {
      var nm = isEn() ? (NPC_NAME_EN[kind] || NPC_NAME[kind] || kind) : (NPC_NAME[kind] || kind);
      pillText(ctx, x, y - hpx - ts2 * 0.22, nm, Math.min(12, ts2 * 0.32), 'rgba(14,8,20,.74)', '#ffe9bc', W);
    }
    return true;
  }
  function drawRoomGirl(ctx, px, py, ST, ts2, t, sc) {
    var stage = (window.RG && RG.stageOf) ? RG.stageOf((S() || {}).age || 10) : 'child';
    var gname = girlSheet(stage);
    var dir = dirIdxOf(ST.dir || 'down', ST.face || 1);
    var fr = walkFrame(t, !!ST.moving);
    var gh = ts2 * (stage === 'child' ? 1.5 : (stage === 'teen' ? 1.62 : 1.72)) * ((ST && ST.room && ST.room.rvScale) || 1);
    var bob = ST.moving ? 0 : Math.sin(t / 800) * 1.1;
    if (!drawSheet(ctx, gname, dir, fr, px, py + bob, gh)) return false;
    return true;
  }
  var origInOpen = null;
  function hookInterior() {
    if (!window.RG_IN || origInOpen) return;
    ['temple', 'tailor', 'academy', 'tower', 'mart', 'barracks', 'smith', 'inn', 'castle', 'lea_house', 'kailyn_house', 'luna_house', 'marina_house', 'yuna_house', 'lighthouse', 'tradehall', 'harbortavern', 'fishmarket', 'bathhouse', 'ryokan', 'herbworkshop', 'teahouse', 'bazaar', 'desert_inn', 'desert_oasis', 'desert_temple', 'desert_stable', 'zahira_tent', 'sky_temple', 'sky_exchange', 'sky_inn', 'sky_observatory', 'edel_manor', 'island_villa'].forEach(function (rid) { prepRoom(rid, RG_IN.rooms[rid]); });
    origInOpen = RG_IN.open;
    RG_IN.open = function (bid) {
      var rid = (RG_IN.map && RG_IN.map[bid]) || bid;
      if (RG_IN.rooms && RG_IN.rooms[rid]) prepRoom(rid, RG_IN.rooms[rid]);
      return origInOpen.apply(RG_IN, arguments);
    };
  }

  /* ---------------- RG_TOWN / village 훅 ---------------- */
  var origDrawTown = function () {}, origBlocked = null, origTargets = null, origHtml = null;
  function install() {
    if (!window.RG_TOWN) { setTimeout(install, 120); return; }
    syncAll();
    origDrawTown = RG_TOWN.drawTown || origDrawTown;
    origBlocked = RG_TOWN.blocked || null;
    origTargets = RG_TOWN.targets || null;
    origHtml = RG_TOWN.html || null;
    RG_TOWN.blocked = function (id, x, y) {
      var b = blockedForTown(id, x, y);
      if (b === null) { try { return origBlocked ? origBlocked(id, x, y) : false; } catch (e) { return false; } }
      return b;
    };
    RG_TOWN.drawTown = function () { drawTown(); };
    RG_TOWN.targets = function () {
      if (!MAPS[curId()]) { try { return origTargets ? origTargets() : []; } catch (e) { return []; } }
      var t = targets();
      if (window.RG_VILLAGE && window.RG_TOWN && RG_TOWN.active && RG_TOWN.active()) return t;
      return t;
    };
    RG_TOWN.html = function (t) {
      if (!MAPS[curId()]) { try { return origHtml ? origHtml(t) : ''; } catch (e) { return ''; } }
      return html(t);
    };
    hookInterior();
    try { window.addEventListener('pointerdown', markInput, true); window.addEventListener('keydown', markInput, true); window.addEventListener('touchstart', markInput, true); } catch (e) {}
  }
  function markInput() { perf.lastInput = performance.now(); }

  /* ---------------- 공개 API ---------------- */
  window.RG_RV = {
    MAPS: MAPS, usesMap: function (id) { return !!MAPS[id || curId()]; },
    blocked: function (id, x, y) { var b = blockedForTown(id, x, y); return b === null ? false : b; },
    walkable: walkablePoint, walkCell: walkCell, dims: function () { return MAPS[curId()] ? { w: GW, h: GH } : null; },
    spawnFor: function (id) { var m = MAPS[id]; return m ? { x: m.spawn[0], y: m.spawn[1] } : null; },
    targets: targets, html: html, drawTown: drawTown,
    drawBg: drawBg, opBlocked: opBlocked,
    drawSheet: drawSheet, sheetNameFor: sheetNameFor, girlSheet: girlSheet, dirIdxOf: dirIdxOf, walkFrame: walkFrame, pillText: pillText, shadow: shadow,
    drawNpcSheet: function (ctx, sname, cx, footY, hpx, t, dirName, moving, face) {
      shadow(ctx, cx, footY, hpx * 0.55, 0.28);
      return drawSheet(ctx, sname, dirIdxOf(dirName || 'down', face || 1), walkFrame(t, !!moving), cx, footY, hpx);
    },
    drawGirlSheet: function (ctx, cx, footY, st, ts, stage) {
      shadow(ctx, cx, footY, ts * 0.82, 0.32);
      var gh = ts * (stage === 'child' ? 1.42 : (stage === 'teen' ? 1.52 : 1.62));
      return drawSheet(ctx, girlSheet(stage), dirIdxOf(st.dir || 'down', st.face || 1), walkFrame(ts, !!st.moving), cx, footY, gh);
    },
    drawRoomNpc: drawRoomNpc, drawRoomGirl: drawRoomGirl, roomBlocked: roomBlocked, prepRoom: prepRoom,
    perf: perf, saveMode: saveMode, syncAll: syncAll, _rt: rtOf
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', install); else install();
  setTimeout(install, 60);
})();
