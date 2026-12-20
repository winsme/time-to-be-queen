/* ================= 여왕이 되는 시간 — revamp2.js =================
   2026-12-20 전면 대개편 2단계 (100% 오리지널)
   - 무사수행 8대 던전 16맵(바깥 out + 내부 in, 2304×1728 16비트 3/4 통이미지, RG_RV2_MAPS)
     · 지연 로딩(window.A → ASSET_BASE), 도형 마스크(rect/poly/ellipse/capsule) 보행
     · 보물상자·함정·야영지·제단·동굴 입구·보스 제단·귀환 지점
   - 24종(+빙하 골렘) 16비트 4방향 몬스터/보스(rv_mon_*.webp, 640×640 = 4열×4행 ↓↑→←, 셀 160×160)
     · 필드 배회 심볼 인카운트(4방향 걷기) · 보스 제단 대형 배치(일반의 ~2.5~3배)
     · 전투 화면 4프레임 애니메이션(딸 쪽을 향하는 오른쪽 옆모습)
   - 주인공 딸은 1단계 16비트 4방향 걷기 시트(3단계 성장)로 던전을 걷는다
   - 스마트 절전(대화·시트·정지 시 ~18fps) · 카메라 추적 · 미니맵
   ================================================================ */
(function () {
  'use strict';
  var MAPS = window.RG_RV2_MAPS || {};
  var META = window.RG_RV2_META || {};
  var GW = 40, GH = 30, T = 32;

  function $(id) { return document.getElementById(id); }
  function A(k) { if (k && k.indexOf('.') < 0) k = k + '.webp'; try { return window.A ? window.A(k) : k; } catch (e) { return k; } }
  function isEn() { try { return window.LANG === 'en'; } catch (e) { return false; } }
  function now() { return (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now(); }
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }

  /* ---------------- 이미지 캐시(지연 로딩) ---------------- */
  var IMG = {};
  function imgOf(key) {
    var r = IMG[key];
    if (!r) {
      r = IMG[key] = { img: new Image(), ok: false, err: false };
      r.img.onload = function () { r.ok = r.img.naturalWidth > 0; };
      r.img.onerror = function () { r.err = true; };
      r.img.decoding = 'async';
      r.img.src = A(key);
    }
    return r.img;
  }
  function ready(key) { var r = IMG[key]; if (!r) { imgOf(key); return false; } return r.ok && r.img.naturalWidth > 0; }

  /* ---------------- 보행 마스크 도형 판정 (revamp1.js 와 동일 규칙) ---------------- */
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

  /* ---------------- 세션 맵 생성 (explore.js 타일 엔진과 호환되는 40×30 그리드) ---------------- */
  function has(areaId) { return !!(MAPS[areaId] && MAPS[areaId].out && MAPS[areaId].in); }

  function buildMap(area, isCave, R, ctx) {
    var data = MAPS[area.id][isCave ? 'in' : 'out'];
    var W = GW, H = GH;
    var walkShapes = data.walk || [], blockShapes = data.block || [];
    function wp(x, y) {
      if (x < 0 || y < 0 || x > GW || y > GH) return false;
      var ok = false;
      for (var i = 0; i < walkShapes.length; i++) if (inShape(walkShapes[i], x, y)) { ok = true; break; }
      if (!ok) return false;
      for (var j = 0; j < blockShapes.length; j++) if (inShape(blockShapes[j], x, y)) return false;
      return true;
    }
    var tiles = [], seen = new Uint8Array(W * H);
    for (var y = 0; y < H; y++) {
      var row = [];
      for (var x = 0; x < W; x++) {
        var ok = wp(x + 0.5, y + 0.5);
        row.push({ k: ok ? (isCave ? 'cave' : 'path') : (isCave ? 'cavewall' : 'wall'), block: ok ? 0 : 1, feat: null, used: 0 });
      }
      tiles.push(row);
    }
    var m = {
      rv2: true, layer: isCave ? 'in' : 'out', img: 'rv_dun_' + area.id + '_' + (isCave ? 'in' : 'out'),
      W: W, H: H, tiles: tiles, seen: seen, foes: [], npcs: [], feats: [], torches: [], rooms: [], runes: null,
      start: { x: data.spawn[0], y: data.spawn[1] }, caveAt: null, bossAt: null
    };
    var spotSet = {};
    (data.spots || []).forEach(function (s) {
      var t = tiles[s.y] && tiles[s.y][s.x];
      spotSet[s.x + ',' + s.y] = 1;
      if (!t) return;
      if (s.k === 'trap') { t.trap = 1; t.trapDone = 0; return; }
      t.feat = s.k; t.used = 0;
      m.feats.push({ x: s.x, y: s.y, k: s.k });
      if (s.k === 'cave') m.caveAt = { x: s.x, y: s.y };
      if (s.k === 'boss') m.bossAt = { x: s.x, y: s.y };
    });
    /* 배회 몬스터: 스폰·동굴 입구·보스 제단·지점에서 떨어진 빈 칸에 결정적 배치 */
    var sp = data.spawn, cand = [];
    for (var cy = 0; cy < H; cy++) for (var cx = 0; cx < W; cx++) {
      if (!wp(cx + 0.5, cy + 0.5)) continue;
      if (spotSet[cx + ',' + cy]) continue;
      var d0 = Math.abs(cx - sp[0]) + Math.abs(cy - sp[1]);
      if (d0 < (isCave ? 5 : 6)) continue;
      if (isCave && m.bossAt && Math.abs(cx - m.bossAt.x) + Math.abs(cy - m.bossAt.y) < 4) continue;
      if (!isCave && m.caveAt && Math.abs(cx - m.caveAt.x) + Math.abs(cy - m.caveAt.y) < 3) continue;
      cand.push([cx, cy]);
    }
    var seed = 0, ss = area.id + (isCave ? 'in' : 'out');
    for (var i0 = 0; i0 < ss.length; i0++) seed = (seed * 131 + ss.charCodeAt(i0)) & 0x7fffffff;
    function rndn() { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; }
    for (var k0 = cand.length - 1; k0 > 0; k0--) { var j0 = Math.floor(rndn() * (k0 + 1)); var tp0 = cand[k0]; cand[k0] = cand[j0]; cand[j0] = tp0; }
    var kAge = 1 + (((window.RG && RG.S && RG.S.age) || 10) - 10) * 0.14;
    var tier = (ctx && ctx.tier) || 1;
    var nFoe = isCave ? 6 : 10;
    for (var f = 0; f < nFoe && f < cand.length; f++) {
      var p = cand[f];
      var ent = ctx.foeEntry(area.id);
      var hpMax = Math.round(ent.hp * kAge * tier * 1.7);
      m.foes.push({
        x: p[0], y: p[1], alive: true, cool: 0, kind: ent.kind, n: ent.n,
        hp: hpMax, atk: Math.round(ent.atk * kAge * tier * 1.1), sk: ent.sk || 'double',
        trait: ctx.trait(ent.kind), hpMax: hpMax, frame: 0, bob: rndn() * 6,
        dir: Math.floor(rndn() * 4), pdir: Math.floor(rndn() * 4), patrol: 1, alert: 0, wake: 0
      });
    }
    return m;
  }

  /* ---------------- 미리 불러오기(지연: 던전 입장·전투 시작 시) ---------------- */
  function preload(areaId) {
    var M = META[areaId] || {};
    imgOf('rv_dun_' + areaId + '_out'); imgOf('rv_dun_' + areaId + '_in');
    (M.mons || []).forEach(function (k) { imgOf('rv_mon_' + k); });
    if (M.boss) imgOf('rv_mon_' + M.boss);
    imgOf('f16_prop_chest');
  }
  function preloadFoe(f) { if (f && f.kind) imgOf('rv_mon_' + f.kind); }
  function sheetFor(f) {
    if (!f || !f.kind) return null;
    var key = 'rv_mon_' + f.kind;
    if (!ready(key)) return null;
    return imgOf(key);
  }

  /* ---------------- 스마트 절전 ---------------- */
  var perf = { last: 0, lastInput: 0, draws: 0 };
  function markInput() { perf.lastInput = now(); }
  try {
    window.addEventListener('pointerdown', markInput, true);
    window.addEventListener('keydown', markInput, true);
    window.addEventListener('touchstart', markInput, true);
  } catch (e) {}
  function saveMode(M) {
    try {
      var sw = $('sheetWrap'); if (sw && !sw.hidden) return true;
      if (document.body.classList.contains('sheet-open')) return true;
      var ids = ['campLayer', 'pxBattle', 'pxDialog', 'pxGear', 'pxShop'];
      for (var i = 0; i < ids.length; i++) { var el = $(ids[i]); if (el && !el.hidden) return true; }
      if (M && !M.moving && !(M.pending && M.pending.length)) {
        var lu = perf.lastInput || 0;
        if (now() - lu > 9000) return true;
      }
    } catch (e) {}
    return false;
  }

  /* ---------------- 그리기 도우미 ---------------- */
  var SPR_CELL = 160;
  function rowOfDir(d) { return d === 0 ? 1 : (d === 2 ? 0 : (d === 1 ? 2 : 3)); }   /* explore DIRV: 0상 1우 2하 3좌 → 시트 행: 0↓ 1↑ 2→ 3← */
  function rowOfDirIdx(di) { return di & 3; }
  function drawCell(g, img, row, fr, cx, footY, cellPx, alpha) {
    if (alpha != null) g.globalAlpha = alpha;
    g.drawImage(img, (fr & 3) * SPR_CELL, (row & 3) * SPR_CELL, SPR_CELL, SPR_CELL,
      Math.round(cx - cellPx / 2), Math.round(footY - cellPx), Math.round(cellPx), Math.round(cellPx));
    if (alpha != null) g.globalAlpha = 1;
  }
  function shadow(g, cx, footY, wpx, a) {
    g.fillStyle = 'rgba(0,0,0,' + (a || 0.3) + ')';
    g.beginPath(); g.ellipse(cx, footY - 2, wpx * 0.34, wpx * 0.13, 0, 0, 7); g.fill();
  }
  var RVOK = null;
  function rv() { if (RVOK === null) RVOK = (window.RG_RV && RG_RV.drawSheet) ? RG_RV : null; return RVOK; }
  function pill(g, x, y, text, size, W) {
    try { if (rv()) { rv().pillText(g, x, y, text, size, 'rgba(14,8,20,.78)', '#ffe9bc', W || g.canvas.width); return; } } catch (e) {}
    g.font = '700 ' + Math.round(size) + 'px "Pretendard",system-ui,sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = 'rgba(14,8,20,.78)'; g.fillText(text, x, y);
    g.textBaseline = 'alphabetic';
  }
  function fateLabel(k) {
    var en = isEn();
    if (k === 'cave') return en ? 'Cave Entrance' : '동굴 입구';
    if (k === 'exit') return en ? 'Return Gate' : '귀환 지점';
    if (k === 'boss') return en ? 'Boss Altar' : '보스 제단';
    if (k === 'chest') return en ? 'Treasure' : '보물상자';
    if (k === 'camp') return en ? 'Camp' : '야영지';
    if (k === 'altar') return en ? 'Altar' : '고대 제단';
    return '';
  }

  function paintGround(M, m) {
    if (m && m.img) imgOf(m.img);
  }

  /* ---------------- 필드 렌더 (explore.js draw() 에서 위임) ---------------- */
  function draw(M, m, t, dt, refs) {
    var bctx = refs.bctx, buf = refs.buf, ctx = refs.ctx, mini = refs.mini, mctx = refs.mctx;
    if (!bctx || !M) return;
    var W = M.bw, H = M.bh;
    var save = saveMode(M);
    var tn = now();
    if (save && tn - perf.last < 52) return;   /* 절전: 대화·시트·정지 시 ~18fps */
    perf.last = tn; perf.draws++;

    /* 카메라 */
    var mapW = GW * T, mapH = GH * T;
    var tx = M.wx * T + T / 2 - W / 2, ty = M.wy * T + T / 2 - H / 2;
    tx = (mapW <= W) ? (mapW - W) / 2 : clamp(tx, 0, mapW - W);
    ty = (mapH <= H) ? (mapH - H) / 2 : clamp(ty, 0, mapH - H);
    if (!M.camInit) { M.camX = tx; M.camY = ty; M.camInit = true; }
    M.camX += (tx - M.camX) * Math.min(1, dt / 90);
    M.camY += (ty - M.camY) * Math.min(1, dt / 90);
    var camX = Math.round(M.camX), camY = Math.round(M.camY);
    var X = function (x) { return x * T - camX; }, Y = function (y) { return y * T - camY; };

    bctx.imageSmoothingEnabled = true;
    try { bctx.imageSmoothingQuality = 'high'; } catch (e) {}
    bctx.globalAlpha = 1;
    bctx.clearRect(0, 0, W, H);
    bctx.fillStyle = '#0a0812'; bctx.fillRect(0, 0, W, H);

    /* 배경 — 2304×1728 원본에서 보이는 영역만 크롭해 선명하게 */
    if (ready(m.img)) {
      var bg = imgOf(m.img), iw = bg.naturalWidth, ih = bg.naturalHeight;
      var kx = iw / mapW, ky = ih / mapH;
      var sx = Math.max(0, camX * kx), sy = Math.max(0, camY * ky);
      var sw = Math.min(iw - sx, W * kx), sh = Math.min(ih - sy, H * ky);
      if (sw > 0 && sh > 0) bctx.drawImage(bg, sx, sy, sw, sh, (sx / kx) - camX, (sy / ky) - camY, sw / kx, sh / ky);
    } else {
      bctx.fillStyle = 'rgba(20,16,34,.92)'; bctx.fillRect(0, 0, W, H);
      bctx.fillStyle = '#ffe9bc'; bctx.font = '600 13px "Pretendard",system-ui,sans-serif'; bctx.textAlign = 'center';
      bctx.fillText('지도로 들어가는 중…', W / 2, H / 2);
      bctx.textAlign = 'left';
    }

    /* --- 지점(제단·야영지·보물·동굴 입구·귀환) --- */
    var ppx = M.wx * T - camX + T / 2, ppy = M.wy * T - camY + T;
    (m.feats || []).forEach(function (f) {
      var t2 = m.tiles[f.y] && m.tiles[f.y][f.x]; if (!t2) return;
      var cx = X(f.x + 0.5), fy = Y(f.y + 1);
      if (cx < -60 || cx > W + 60 || fy < -80 || fy > H + 80) return;
      var dist = Math.abs(M.wx - f.x) + Math.abs(M.wy - f.y);
      var pulse = 0.6 + Math.sin(t / 380 + f.x * 0.7) * 0.3;
      if (f.k === 'chest') {
        if (t2.used) return;
        if (ready('f16_prop_chest')) {
          var cim = imgOf('f16_prop_chest'), cw = T * 1.05, chh = cw * cim.naturalHeight / cim.naturalWidth;
          bctx.fillStyle = 'rgba(255,230,140,' + (0.10 + 0.08 * Math.sin(t / 420 + f.x)).toFixed(2) + ')';
          bctx.beginPath(); bctx.ellipse(cx, fy - T * 0.28, T * 0.62, T * 0.46, 0, 0, 7); bctx.fill();
          shadow(bctx, cx, fy, T * 0.9, 0.3);
          bctx.drawImage(cim, Math.round(cx - cw / 2), Math.round(fy - chh + 2), Math.round(cw), Math.round(chh));
        } else {
          bctx.font = Math.round(T * 0.6) + 'px "Pretendard",system-ui,sans-serif'; bctx.textAlign = 'center'; bctx.textBaseline = 'middle';
          bctx.fillText('🎁', cx, fy - T * 0.35); bctx.textBaseline = 'alphabetic'; bctx.textAlign = 'left';
        }
        if (dist <= 2) pill(bctx, cx, fy - T * 2.05, fateLabel('chest'), Math.min(11, T * 0.33), W);
      } else if (f.k === 'camp') {
        var lit = (t2.used || 0) < 2;
        bctx.fillStyle = lit ? 'rgba(255,170,80,' + (0.16 + 0.1 * Math.sin(t / 220 + f.x)).toFixed(2) + ')' : 'rgba(120,110,100,0.10)';
        bctx.beginPath(); bctx.ellipse(cx, fy - T * 0.22, T * 0.72, T * 0.5, 0, 0, 7); bctx.fill();
        bctx.font = Math.round(T * 0.62) + 'px "Pretendard",system-ui,sans-serif'; bctx.textAlign = 'center'; bctx.textBaseline = 'middle';
        bctx.fillText(lit ? '⛺' : '🪵', cx, fy - T * 0.34); bctx.textBaseline = 'alphabetic'; bctx.textAlign = 'left';
        if (lit) { bctx.font = Math.round(T * 0.42) + 'px "Pretendard",system-ui,sans-serif'; bctx.textAlign = 'center'; bctx.textBaseline = 'middle'; bctx.fillText('🔥', cx + T * 0.28, fy - T * 0.18); bctx.textBaseline = 'alphabetic'; bctx.textAlign = 'left'; }
        if (dist <= 2) pill(bctx, cx, fy - T * 2.05, fateLabel('camp'), Math.min(11, T * 0.33), W);
      } else if (f.k === 'altar') {
        bctx.strokeStyle = 'rgba(140,230,255,' + pulse.toFixed(2) + ')'; bctx.lineWidth = 2;
        bctx.beginPath(); bctx.ellipse(cx, fy - T * 0.28, T * 0.5, T * 0.24, 0, 0, 7); bctx.stroke();
        bctx.font = Math.round(T * 0.52) + 'px "Pretendard",system-ui,sans-serif'; bctx.textAlign = 'center'; bctx.textBaseline = 'middle';
        bctx.fillText('🔮', cx, fy - T * 0.36); bctx.textBaseline = 'alphabetic'; bctx.textAlign = 'left';
        if (dist <= 2) pill(bctx, cx, fy - T * 2.05, fateLabel('altar'), Math.min(11, T * 0.33), W);
      } else if (f.k === 'cave') {
        /* 동굴 입구: 보랏빛 소용돌이 문 + ▲ 안내 */
        var rg = bctx.createRadialGradient(cx, fy - T * 0.5, 2, cx, fy - T * 0.5, T * 1.05);
        rg.addColorStop(0, 'rgba(190,140,255,' + (0.34 * pulse + 0.18).toFixed(2) + ')');
        rg.addColorStop(1, 'rgba(140,90,255,0)');
        bctx.fillStyle = rg; bctx.beginPath(); bctx.ellipse(cx, fy - T * 0.45, T * 1.05, T * 0.85, 0, 0, 7); bctx.fill();
        bctx.strokeStyle = 'rgba(210,180,255,' + pulse.toFixed(2) + ')'; bctx.lineWidth = 2.5;
        bctx.beginPath(); bctx.ellipse(cx, fy - T * 0.5, T * 0.55, T * 0.72, 0, 0, 7); bctx.stroke();
        bctx.font = '800 ' + Math.round(T * 0.5) + 'px "Pretendard",system-ui,sans-serif'; bctx.textAlign = 'center'; bctx.textBaseline = 'middle';
        bctx.fillStyle = '#e8d8ff'; bctx.fillText('⬆', cx, fy - T * 0.62 + Math.sin(t / 260) * 2.5); bctx.textBaseline = 'alphabetic'; bctx.textAlign = 'left';
        if (dist <= 4.5) pill(bctx, cx, fy - T * 1.72, fateLabel('cave'), Math.min(12, T * 0.36), W);
      } else if (f.k === 'exit') {
        if (m.layer === 'in') {
          bctx.strokeStyle = 'rgba(140,200,255,' + pulse.toFixed(2) + ')'; bctx.lineWidth = 2.2;
          bctx.beginPath(); bctx.ellipse(cx, fy - T * 0.3, T * 0.5, T * 0.3, 0, 0, 7); bctx.stroke();
          bctx.font = '800 ' + Math.round(T * 0.42) + 'px "Pretendard",system-ui,sans-serif'; bctx.textAlign = 'center'; bctx.textBaseline = 'middle';
          bctx.fillStyle = '#bfe0ff'; bctx.fillText('⬇', cx, fy - T * 0.34); bctx.textBaseline = 'alphabetic'; bctx.textAlign = 'left';
          if (dist <= 3) pill(bctx, cx, fy - T * 2.05, isEn() ? 'Way Out' : '동굴 밖으로', Math.min(11, T * 0.33), W);
        } else {
          bctx.strokeStyle = 'rgba(120,210,255,' + pulse.toFixed(2) + ')'; bctx.lineWidth = 2.4;
          bctx.beginPath(); bctx.ellipse(cx, fy - T * 0.3, T * 0.55, T * 0.32, 0, 0, 7); bctx.stroke();
          bctx.font = Math.round(T * 0.46) + 'px "Pretendard",system-ui,sans-serif'; bctx.textAlign = 'center'; bctx.textBaseline = 'middle';
          bctx.fillText('🌀', cx, fy - T * 0.34); bctx.textBaseline = 'alphabetic'; bctx.textAlign = 'left';
          if (dist <= 3 && M.steps > 3) pill(bctx, cx, fy - T * 2.05, isEn() ? 'Return Portal' : '귀환 포탈', Math.min(11, T * 0.33), W);
        }
      }
    });

    /* --- 그릴 것 목록(y 정렬): 몬스터·보스·펫·딸 --- */
    var list = [];
    for (var i = 0; i < m.foes.length; i++) {
      var f = m.foes[i];
      if (!f.alive) continue;
      var fx = X(f.x + 0.5), fy = Y(f.y + 1);
      if (fx < -80 || fy < -90 || fx > W + 80 || fy > H + 90) continue;
      list.push({ y: fy, kind: 'foe', f: f, fx: fx, fy: fy });
    }
    if (m.bossAt && !M.bossDead) {
      var bx = X(m.bossAt.x + 0.5), by = Y(m.bossAt.y + 1);
      if (bx > -110 && bx < W + 110 && by > -160 && by < H + 120) list.push({ y: by, kind: 'boss', bx: bx, by: by });
    }
    if (window.RG_PET && RG_PET.hasPet && RG_PET.hasPet() && M.trail && M.trail.length) {
      var tr = M.trail[Math.min(1, M.trail.length - 1)];
      list.push({ y: Y(tr.y + 1) - 1, kind: 'pet', ptx: X(tr.x + 0.5), pty: Y(tr.y + 1) });
    }
    list.push({ y: ppy + 1, kind: 'girl' });
    list.sort(function (a, b) { return a.y - b.y; });

    for (var q = 0; q < list.length; q++) {
      var it = list[q];
      if (it.kind === 'foe') {
        var ff = it.f;
        var key = 'rv_mon_' + ff.kind;
        if (ready(key)) {
          if (ff._lx !== ff.x || ff._ly !== ff.y) { ff._lx = ff.x; ff._ly = ff.y; ff._mt = t; }
          var moving = (t - (ff._mt || -9999)) < 280;
          var fr = moving ? (Math.floor((t - (ff._mt || 0)) / 68) % 4) : 0;
          var cell = T * 2.05;
          var bob = moving ? 0 : Math.sin(t / 760 + (ff.bob || 0)) * 1.4;
          shadow(bctx, it.fx, it.fy, cell * 0.72, 0.3);
          drawCell(bctx, imgOf(key), rowOfDir(ff.dir || 2), fr, it.fx, it.fy + bob, cell);
          if (ff.hp < ff.hpMax) {
            var bw = 26, bx0 = it.fx - bw / 2, by0 = it.fy - cell * 0.9;
            bctx.fillStyle = 'rgba(0,0,0,0.6)'; bctx.fillRect(bx0, by0, bw, 3);
            bctx.fillStyle = '#e05545'; bctx.fillRect(bx0, by0, Math.max(2, bw * ff.hp / ff.hpMax), 3);
          }
          if (ff.alert && Math.sin(t / 180) > 0.2) {
            bctx.font = '800 ' + Math.round(T * 0.44) + 'px "Pretendard",system-ui,sans-serif';
            bctx.fillStyle = '#ffd766'; bctx.textAlign = 'center'; bctx.textBaseline = 'middle';
            bctx.fillText('!', it.fx + cell * 0.26, it.fy - cell * 0.86); bctx.textBaseline = 'alphabetic'; bctx.textAlign = 'left';
          }
        } else {
          shadow(bctx, it.fx, it.fy, T * 0.9, 0.3);
          bctx.fillStyle = '#c86'; bctx.beginPath(); bctx.arc(it.fx, it.fy - T * 0.6, T * 0.32, 0, 7); bctx.fill();
        }
      } else if (it.kind === 'boss') {
        var bkey = 'rv_mon_' + ((META[M.area.id] && META[M.area.id].boss) || 'forest_treant');
        var cellB = T * 4.55;
        var dirB = 0; /* 기본: 아래(플레이어가 오는 방향) */
        var ddx = M.wx - m.bossAt.x, ddy = M.wy - m.bossAt.y;
        if (Math.abs(ddx) + Math.abs(ddy) < 6) {
          dirB = Math.abs(ddx) > Math.abs(ddy) ? (ddx > 0 ? 1 : 3) : (ddy > 0 ? 2 : 0);
        }
        var brow = rowOfDir(dirB);
        if (ready(bkey)) {
          var bg2 = bctx.createRadialGradient(it.bx, it.by - cellB * 0.36, 4, it.bx, it.by - cellB * 0.36, cellB * 0.62);
          var ba = 0.14 + 0.06 * Math.sin(t / 420);
          bg2.addColorStop(0, 'rgba(255,90,70,' + ba.toFixed(2) + ')');
          bg2.addColorStop(1, 'rgba(255,90,70,0)');
          bctx.fillStyle = bg2; bctx.beginPath(); bctx.arc(it.bx, it.by - cellB * 0.36, cellB * 0.62, 0, 7); bctx.fill();
          shadow(bctx, it.bx, it.by, cellB * 0.7, 0.38);
          var bbob = Math.sin(t / 1000) * 2.4;
          drawCell(bctx, imgOf(bkey), brow, 0, it.bx, it.by + bbob, cellB);
          var bd = Math.abs(M.wx - m.bossAt.x) + Math.abs(M.wy - m.bossAt.y);
          if (bd < 7) {
            var bn = isEn() ? ((META[M.area.id] || {}).bossNameEn || 'Boss') : ((META[M.area.id] || {}).bossName || '보스');
            var btxt = '☠ ' + bn, bsize = Math.min(12, T * 0.36);
            bctx.font = '700 ' + Math.round(bsize) + 'px "Pretendard",system-ui,sans-serif';
            var btw = Math.min(W - 186, bctx.measureText(btxt).width + bsize * 0.9);
            var bcx = Math.max(btw / 2 + 6, Math.min(it.bx, W - 180 - btw / 2));
            var bcy = it.by - cellB * 1.14;
            bctx.fillStyle = 'rgba(14,8,20,.8)';
            if (bctx.roundRect) { bctx.beginPath(); bctx.roundRect(bcx - btw / 2, bcy - bsize * 0.66, btw, bsize * 1.32, bsize * 0.55); bctx.fill(); }
            else bctx.fillRect(bcx - btw / 2, bcy - bsize * 0.66, btw, bsize * 1.32);
            bctx.fillStyle = '#ffe9bc'; bctx.textAlign = 'center'; bctx.textBaseline = 'middle';
            bctx.fillText(btxt, bcx, bcy + 1, btw - 6);
            bctx.textBaseline = 'alphabetic'; bctx.textAlign = 'left';
          }
        }
      } else if (it.kind === 'pet') {
        try { if (RG_PET.drawFollow) RG_PET.drawFollow(bctx, it.ptx, it.pty - 6, t, M.moving, M.dir === 'side' && !M.faceLeft); } catch (eP) {}
      } else if (it.kind === 'girl') {
        var stage = (window.RG && RG.stageOf) ? RG.stageOf((RG.S && RG.S.age) || 10) : 'child';
        var hpx = T * (stage === 'child' ? 1.62 : (stage === 'teen' ? 1.74 : 1.84));
        shadow(bctx, ppx, ppy, T * 0.86, 0.34);
        var drawn = false;
        try {
          if (rv()) {
            var dirName = M.dir || 'down';
            var di = dirName === 'side' ? ((M.faceLeft || M.dirFlip) ? 3 : 2) : (dirName === 'up' ? 1 : 0);
            if (dirName === 'side' && M.faceLeft) di = 3;
            var gfr = rv().walkFrame(t, !!M.moving);
            var gbob = M.moving ? 0 : Math.sin(t / 800) * 1.0;
            drawn = rv().drawSheet(bctx, rv().girlSheet(stage), di, gfr, ppx, ppy + gbob, hpx);
          }
        } catch (eG) { drawn = false; }
        if (!drawn) { bctx.fillStyle = '#ffe08a'; bctx.beginPath(); bctx.arc(ppx, ppy - hpx * 0.5, hpx * 0.2, 0, 7); bctx.fill(); }
      }
    }

    /* --- 분위기: 비네트 + 내부 던전 은은한 빛 --- */
    var vg = bctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.44, W / 2, H / 2, Math.max(W, H) * 0.82);
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, m.layer === 'in' ? 'rgba(4,3,10,0.46)' : 'rgba(4,3,10,0.30)');
    bctx.fillStyle = vg; bctx.fillRect(0, 0, W, H);
    if (m.layer === 'in') {
      var lg = bctx.createRadialGradient(ppx, ppy - T * 0.6, 6, ppx, ppy - T * 0.6, T * 4.2);
      lg.addColorStop(0, 'rgba(255,232,170,0.10)'); lg.addColorStop(1, 'rgba(255,232,170,0)');
      bctx.fillStyle = lg; bctx.beginPath(); bctx.arc(ppx, ppy - T * 0.6, T * 4.2, 0, 7); bctx.fill();
    }

    /* --- 화면으로 복사 --- */
    ctx.clearRect(0, 0, M.vw, M.vh);
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(buf, 0, 0, M.bw, M.bh, 0, 0, M.vw, M.vh);
    drawMini(M, m, mctx, mini);
  }

  function drawMini(M, m, mctx, mini) {
    if (!mctx || !mini) return;
    var mw = mini.width, mh = mini.height;
    var sx = mw / m.W, sy = mh / m.H;
    mctx.clearRect(0, 0, mw, mh);
    mctx.fillStyle = 'rgba(8,6,14,0.9)'; mctx.fillRect(0, 0, mw, mh);
    for (var y = 0; y < m.H; y++) for (var x = 0; x < m.W; x++) {
      if (!m.seen[y * m.W + x]) continue;
      var tl = m.tiles[y][x];
      mctx.fillStyle = tl.block ? '#2c2438' : (m.layer === 'in' ? '#7c6a58' : '#b9a886');
      mctx.fillRect(Math.floor(x * sx), Math.floor(y * sy), Math.ceil(sx), Math.ceil(sy));
    }
    for (var yy = 0; yy < m.H; yy++) for (var xx = 0; xx < m.W; xx++) {
      if (!m.seen[yy * m.W + xx]) continue;
      var tl2 = m.tiles[yy][xx], f = tl2.feat;
      var px2 = (xx + 0.5) * sx, py2 = (yy + 0.5) * sy;
      if (f === 'boss' && !M.bossDead) { mctx.fillStyle = '#ff5a45'; mctx.fillRect(px2 - 2.5, py2 - 2.5, 5, 5); }
      else if (f === 'cave') { mctx.fillStyle = '#b18aff'; mctx.fillRect(px2 - 2, py2 - 1.5, 4, 3); }
      else if (f === 'exit') { mctx.fillStyle = '#8ecbff'; mctx.beginPath(); mctx.arc(px2, py2, 2, 0, 6.28); mctx.fill(); }
      else if (f === 'chest' && !tl2.used) { mctx.fillStyle = '#ffd166'; mctx.fillRect(px2 - 1, py2 - 1, 2, 2); }
      else if (f === 'camp') { mctx.fillStyle = '#ff9a5a'; mctx.fillRect(px2 - 1, py2 - 1, 2, 2); }
      else if (f === 'altar') { mctx.fillStyle = '#8fe8ff'; mctx.fillRect(px2 - 1, py2 - 1, 2, 2); }
    }
    for (var fi = 0; fi < m.foes.length; fi++) {
      var ff = m.foes[fi]; if (!ff.alive) continue;
      if (!m.seen[ff.y * m.W + ff.x]) continue;
      mctx.fillStyle = '#e05545'; mctx.fillRect((ff.x + 0.5) * sx - 1, (ff.y + 0.5) * sy - 1, 2, 2);
    }
    var ppx = (M.wx + 0.5) * sx, ppy = (M.wy + 0.5) * sy;
    mctx.fillStyle = '#fff6d8'; mctx.fillRect(ppx - 1.5, ppy - 1.5, 3, 3);
    mctx.fillRect(ppx - 3, ppy - 0.5, 6, 1);
  }

  /* ---------------- 전투 화면: 4프레임 걷기 애니메이션 (오른쪽 옆모습 →) ---------------- */
  function drawBattleFoe(g, f, img, fx, fy, fw, fh, t, dieFade) {
    var spd = f.boss ? 260 : 200;
    var fr = Math.floor(t / spd + (f.bob || 0)) % 4;
    g.drawImage(img, fr * SPR_CELL, 2 * SPR_CELL, SPR_CELL, SPR_CELL,
      fx, fy + Math.round(dieFade * 18), Math.round(fw), Math.round(fh * (1 - dieFade * 0.15)));
  }

  window.RG_RV2 = {
    has: has, buildMap: buildMap, preload: preload, preloadFoe: preloadFoe, sheetFor: sheetFor,
    drawBattleFoe: drawBattleFoe, draw: draw, paintGround: paintGround, META: META, MAPS: MAPS, perf: perf,
    inShape: inShape, saveMode: saveMode
  };
})();
