/* ================= 여왕이 되는 시간 — town16.js =================
   다섯 마을(별빛 왕도·푸른 항구·황금 사막·안개 온천·하늘 마을)의 16비트 바닥/배경.
   - 생성 픽셀아트 텍스처(t16_tex_*)를 32px 타일마다 무작위 창으로 잘라 이어붙여 반복 티를 지운다.
   - 표면(surface) 격자를 먼저 만들고(pass 1), 표면이 바뀌는 경계에 흙·풀포기·물가 거품·
     부두 그늘을 그린다(pass 2 = 오토타일). 직선 격자 대신 유기적인 가장자리가 나온다.
   - 건물·소품은 생성 픽셀아트 스프라이트(t16_bld_*, t16_prop_*)를 1:1 픽셀로 얹고,
     접지 그림자·창문 불빛·가로등 글로우를 코드로 더한다(용량 0).
   - 좌표·충돌·문 위치는 기존 마을과 동일하게 유지한다.
   ================================================================ */
(function () {
  'use strict';
  var T = 32;

  function P() { return window.RG_PIX; }
  function S() { try { return RG.S; } catch (e) { return null; } }
  function nightOn() { try { return !!(window.RG_NIGHT && RG_NIGHT.on()); } catch (e) { return false; } }
  function h(a, b) { try { return P().hash(a, b); } catch (e) { return 0.5; } }

  /* ---------- 텍스처 ---------- */
  var TEX = {}, TEXQ = 0, TEXALL = false;
  function tex(k) {
    var t = TEX[k];
    if (t) return t.ok ? t.img : null;
    t = { img: new Image(), ok: false };
    TEX[k] = t;
    TEXQ++;
    t.img.onload = function () {
      t.ok = t.img.naturalWidth > 0;
      TEXQ = Math.max(0, TEXQ - 1);
      if (TEXQ === 0) { TEXALL = true; try { RG_TA.invalidate(); } catch (e) {} }
    };
    t.img.onerror = function () { t.ok = false; TEXQ = Math.max(0, TEXQ - 1); };
    t.img.src = (typeof window.A === 'function') ? window.A(k) : k;
    return null;
  }
  var NEED = ['grass', 'plaza', 'cobble', 'gravel', 'sand', 'onsen', 'sky', 'wood', 'water', 'cliff', 'slab'];
  function preload() { for (var i = 0; i < NEED.length; i++) tex('t16_tex_' + NEED[i] + '.webp'); }

  var SPR = {}, SPRN = 0;
  function spr(k) {
    var t = SPR[k];
    if (t) return t.ok ? t.img : null;
    t = { img: new Image(), ok: false };
    SPR[k] = t;
    SPRN++;
    t.img.onload = function () { t.ok = t.img.naturalWidth > 0; SPRN = Math.max(0, SPRN - 1); if (!SPRN) { try { RG_TA.invalidate(); } catch (e) {} } };
    t.img.onerror = function () { t.ok = false; SPRN = Math.max(0, SPRN - 1); };
    t.img.src = (typeof window.A === 'function') ? window.A(k) : k;
    return null;
  }
  var SPRKEYS = ['bld_castle', 'bld_temple', 'bld_shop', 'bld_inn', 'bld_smithy', 'bld_tower', 'bld_lighthouse', 'bld_villa',
    'bld_ship', 'bld_house_a', 'bld_house_b', 'bld_port_house', 'bld_onsen', 'bld_bazaar', 'bld_sky_temple',
    'prop_fountain', 'prop_stall', 'prop_lantern', 'prop_tree', 'prop_pine', 'prop_palm', 'prop_flowerbed',
    'prop_barrels', 'prop_bench', 'prop_bridge', 'prop_well', 'prop_fence', 'prop_statue', 'prop_cactus',
    'prop_rock', 'prop_fishnet', 'prop_stall_spice', 'prop_cart', 'prop_pot', 'prop_torii'];
  function preloadSpr() { for (var i = 0; i < SPRKEYS.length; i++) spr('t16_' + SPRKEYS[i] + '.webp'); }

  /* ---------- 표면 격자 ---------- */
  var CODE = { g: 'grass', p: 'plaza', r: 'cobble', v: 'gravel', s: 'sand', o: 'onsen', k: 'sky', w: 'wood', W: 'water', c: 'cliff', d: 'dirt' };
  var TEXOF = { grass: 'grass', plaza: 'plaza', cobble: 'cobble', gravel: 'gravel', sand: 'sand', onsen: 'slab', sky: 'plaza', wood: 'wood', water: 'water', cliff: 'cliff', dirt: 'gravel' };

  function Grid(gw, gh, base) {
    var g = new Array(gh);
    for (var y = 0; y < gh; y++) { g[y] = new Array(gw); for (var x = 0; x < gw; x++) g[y][x] = base; }
    return g;
  }
  function inb(g, x, y) { return y >= 0 && y < g.length && x >= 0 && x < g[0].length; }
  function set(g, x, y, c) { if (inb(g, x, y)) g[y][x] = c; }
  function rect(g, x0, y0, w, hh, c) {
    for (var y = y0; y < y0 + hh; y++) for (var x = x0; x < x0 + w; x++) set(g, x, y, c);
  }
  function ell(g, cx, cy, rx, ry, c, p) {
    p = p === undefined ? 2 : p;
    var x0 = Math.floor(cx - rx - 1), x1 = Math.ceil(cx + rx + 1), y0 = Math.floor(cy - ry - 1), y1 = Math.ceil(cy + ry + 1);
    for (var y = y0; y <= y1; y++) for (var x = x0; x <= x1; x++) {
      var dx = Math.abs((x - cx) / rx), dy = Math.abs((y - cy) / ry);
      var d = Math.pow(dx, p) + Math.pow(dy, p);
      if (d <= 1) set(g, x, y, c);
    }
  }
  function roundRect(g, x0, y0, w, hh, r, c) {
    for (var y = y0; y < y0 + hh; y++) for (var x = x0; x < x0 + w; x++) {
      var dx = Math.max(x0 + r - 0.5 - x, 0, x - (x0 + w - r - 0.5));
      var dy = Math.max(y0 + r - 0.5 - y, 0, y - (y0 + hh - r - 0.5));
      if (Math.sqrt(dx * dx + dy * dy) <= r - 0.2) set(g, x, y, c);
    }
  }
  /* 표면 가장자리를 픽셀 단위로 거칠게 — 직선을 끊는다 */
  function roughen(g, c, p, seed, to) {
    to = to || 'grass';
    var gh = g.length, gw = g[0].length, cp = [];
    for (var y = 0; y < gh; y++) for (var x = 0; x < gw; x++) if (g[y][x] === c) {
      var edge = false;
      if (x === 0 || y === 0 || x === gw - 1 || y === gh - 1) edge = true;
      else if (g[y][x - 1] !== c || g[y][x + 1] !== c || g[y - 1][x] !== c || g[y + 1][x] !== c) edge = true;
      if (edge && h(x * 7 + seed, y * 13 + seed) < p) cp.push([x, y]);
    }
    for (var i = 0; i < cp.length; i++) g[cp[i][1]][cp[i][0]] = to;
    /* 반대로 품 안쪽에 한 칸씩 튀어나온 조각도 */
    var add = [];
    for (var y2 = 1; y2 < gh - 1; y2++) for (var x2 = 1; x2 < gw - 1; x2++) {
      if (g[y2][x2] !== to) continue;
      var n = (g[y2][x2 - 1] === c) + (g[y2][x2 + 1] === c) + (g[y2 - 1][x2] === c) + (g[y2 + 1][x2] === c);
      if (n >= 3 && h(x2 * 3 + seed, y2 * 5 + seed) < p * 0.5) add.push([x2, y2]);
    }
    for (var j = 0; j < add.length; j++) g[add[j][1]][add[j][0]] = c;
    /* 매끈하게 — 홀로 튀어나온 칸은 지우고, 홀로 파인 칸은 메운다 */
    for (var pass = 0; pass < 2; pass++) {
      var ch = [];
      for (var y3 = 1; y3 < gh - 1; y3++) for (var x3 = 1; x3 < gw - 1; x3++) {
        var v = g[y3][x3], n1 = g[y3][x3 - 1], n2 = g[y3][x3 + 1], n3 = g[y3 - 1][x3], n4 = g[y3 + 1][x3];
        var same = (n1 === v) + (n2 === v) + (n3 === v) + (n4 === v);
        var nc = (n1 === c) + (n2 === c) + (n3 === c) + (n4 === c);
        if (v === c && same <= 1) ch.push([x3, y3, to]);
        else if (v === to && nc === 4) ch.push([x3, y3, c]);
      }
      for (var q = 0; q < ch.length; q++) g[ch[q][1]][ch[q][0]] = ch[q][2];
    }
  }

  /* ---------- 그리기 기본 ---------- */
  /* 텍스처마다 '한 타일이 몇 픽셀짜리 무늬를 보여 줄지'를 정한다.
     큰 무늬(조약돌·판석·물결)는 미리 줄여 두어 32px 타일에서 자연스러운 크기가 되게 한다. */
  var PATCHSC = { plaza: 0.34, cobble: 0.24, onsen: 0.26, slab: 0.30, cliff: 0.34, wood: 0.55, water: 0.50, sky: 0.44, gravel: 0.70, sand: 0.75, grass: 0.78 };
  var PATCH = {};
  function patch(key) {
    if (PATCH[key]) return PATCH[key];
    var im = tex('t16_tex_' + key + '.webp');
    if (!im) return null;
    var sc = PATCHSC[key] === undefined ? 1 : PATCHSC[key];
    if (sc >= 0.999) { PATCH[key] = im; return im; }
    var w = Math.max(32, Math.round(im.naturalWidth * sc / 32) * 32);
    var hh = Math.max(32, Math.round(im.naturalHeight * sc / 32) * 32);
    /* 창(32px)을 충분히 많이 뽑을 수 있게 256px 이상으로 이어 붙인다 */
    var W = Math.max(256, w), H = Math.max(256, hh);
    var c = P().make(W, H), g2 = c.getContext('2d');
    g2.imageSmoothingEnabled = true; g2.imageSmoothingQuality = 'high';
    for (var ty = 0; ty < H; ty += hh) for (var tx = 0; tx < W; tx += w) g2.drawImage(im, tx, ty, w, hh);
    PATCH[key] = c;
    return c;
  }
  function drawCell(g, key, x, y, opts) {
    var im = patch(key);
    opts = opts || {};
    if (!im) {
      var fb = { grass: '#4c6b34', plaza: '#e2d6b8', cobble: '#9a9284', gravel: '#8a6a44', sand: '#e0c184',
        onsen: '#8c8f8c', sky: '#dfe9f6', wood: '#8a6238', water: '#2a6f96', cliff: '#5c5f66', dirt: '#8a6a44' };
      g.fillStyle = fb[key] || '#5a5a5a';
      g.fillRect(x * T, y * T, T, T);
      return;
    }
    var iw = im.width || im.naturalWidth, ih = im.height || im.naturalHeight;
    var nx = Math.max(1, Math.floor(iw / T)), ny = Math.max(1, Math.floor(ih / T));
    var r1 = h(x * 31 + (opts.seed || 0), y * 17 + 3), r2 = h(x * 13 + 7, y * 29 + (opts.seed || 0));
    var sx = Math.floor(r1 * nx) * T, sy = Math.floor(r2 * ny) * T;
    var flip = h(x * 7 + 3, y * 11 + 5) > 0.5;
    if (flip) {
      g.save(); g.translate(x * T + T, y * T); g.scale(-1, 1);
      g.drawImage(im, sx, sy, T, T, 0, 0, T, T);
      g.restore();
    } else {
      g.drawImage(im, sx, sy, T, T, x * T, y * T, T, T);
    }
    /* 타일마다 아주 옅은 명암 변화 — 반복 티를 한 번 더 지운다 */
    var v = h(x * 41 + 11, y * 53 + 5);
    if (v < 0.42) { g.fillStyle = 'rgba(20,26,14,' + (0.03 + v * 0.05).toFixed(3) + ')'; g.fillRect(x * T, y * T, T, T); }
    else if (v > 0.7) { g.fillStyle = 'rgba(255,248,220,' + (0.02 + (v - 0.7) * 0.08).toFixed(3) + ')'; g.fillRect(x * T, y * T, T, T); }
  }

  /* 잔디 디테일 — 풀포기·작은 꽃·자갈을 타일 격자와 무관하게 흩뿌린다 */
  function grassDetail(g, m, gw, gh) {
    for (var y = 0; y < gh; y++) for (var x = 0; x < gw; x++) {
      if (m[y][x] !== 'grass' && m[y][x] !== 'g') continue;
      var x0 = x * T, y0 = y * T;
      var n = 2 + Math.floor(h(x * 3, y * 5) * 4);
      for (var i = 0; i < n; i++) {
        var hx = h(x * 13 + i, y * 7 + 2), hy = h(x * 5 + i * 3, y * 11 + 7);
        var px = x0 + Math.floor(hx * (T - 6)), py = y0 + Math.floor(hy * (T - 6));
        var kind = h(x * 17 + i, y * 19 + 3);
        if (kind > 0.86) {
          /* 꽃 한 줌 */
          var col = ['#f2f0dc', '#f4e07a', '#e9a8c0', '#c9b4f0'][Math.floor(kind * 40) % 4];
          g.fillStyle = 'rgba(56,86,40,0.85)'; g.fillRect(px, py + 2, 1, 2);
          g.fillStyle = col; g.fillRect(px, py, 2, 2);
          g.fillStyle = 'rgba(255,255,255,0.75)'; g.fillRect(px, py, 1, 1);
        } else if (kind > 0.66) {
          g.fillStyle = 'rgba(52,80,38,0.75)'; g.fillRect(px, py, 1, 3);
          g.fillStyle = 'rgba(96,132,58,0.8)'; g.fillRect(px + 1, py + 1, 1, 2);
        } else if (kind > 0.5) {
          g.fillStyle = 'rgba(150,148,132,0.55)'; g.fillRect(px, py, 2, 1);
        } else {
          g.fillStyle = 'rgba(30,52,26,0.35)'; g.fillRect(px, py, 3, 1);
        }
      }
    }
  }

  /* 표면 격자 전체를 텍스처로 칠한다 */
  function paintMap(g, m, gw, gh, id) {
    for (var y = 0; y < gh; y++) for (var x = 0; x < gw; x++) {
      var c = m[y][x];
      if (c === 'dirt') {
        drawCell(g, 'sand', x, y, { seed: 5 });
        g.fillStyle = 'rgba(158,116,64,0.20)'; g.fillRect(x * T, y * T, T, T);
      }
      else drawCell(g, TEXOF[c] || 'grass', x, y);
    }
    /* 물 — 전체 톤을 하나로 묶고 수심 그라데이션을 준다 */
    for (var wy = 0; wy < gh; wy++) for (var wx = 0; wx < gw; wx++) {
      if (m[wy][wx] !== 'water') continue;
      g.fillStyle = 'rgba(18,74,104,0.20)'; g.fillRect(wx * T, wy * T, T, T);
      g.fillStyle = 'rgba(120,200,224,0.05)'; g.fillRect(wx * T, wy * T + 6, T, 6);
    }
    /* 돌바닥 얼룩 — 이끼·물때·마모 (반복 티를 지우고 세월을 준다) */
    for (var sy2 = 0; sy2 < gh; sy2++) for (var sx2 = 0; sx2 < gw; sx2++) {
      var sc2 = m[sy2][sx2];
      if (sc2 !== 'onsen' && sc2 !== 'plaza' && sc2 !== 'cobble') continue;
      var hn = h(sx2 * 19 + 3, sy2 * 23 + 7);
      if (hn > 0.86) {
        g.fillStyle = 'rgba(86,116,66,0.16)';
        g.beginPath(); g.ellipse(sx2 * T + 16, sy2 * T + 16, 12, 8, hn, 0, 7); g.fill();
        g.fillStyle = 'rgba(70,98,54,0.20)';
        g.fillRect(sx2 * T + 6, sy2 * T + 14, 8, 3);
      } else if (hn < 0.16) {
        g.fillStyle = 'rgba(48,54,60,0.12)';
        g.beginPath(); g.ellipse(sx2 * T + 18, sy2 * T + 18, 14, 7, 0, 0, 7); g.fill();
      }
    }
    /* 잔디 디테일 */
    grassDetail(g, m, gw, gh);
    /* 부두 아래 그늘 (물 위 그림자) */
    for (var y2 = 0; y2 < gh; y2++) for (var x2 = 0; x2 < gw; x2++) {
      if (m[y2][x2] === 'water' && y2 > 0 && m[y2 - 1][x2] === 'wood') {
        g.fillStyle = 'rgba(4,20,34,0.28)'; g.fillRect(x2 * T, y2 * T, T, 5);
      }
    }
  }

  /* 표면 경계 오토타일 — 흙번짐·풀포기·연석 */
  function edgePass(g, map, gw, gh) {
    var p = P();
    for (var y = 0; y < gh; y++) for (var x = 0; x < gw; x++) {
      var c = map[y][x];
      var L = x > 0 ? map[y][x - 1] : c, R = x < gw - 1 ? map[y][x + 1] : c;
      var U = y > 0 ? map[y - 1][x] : c, D = y < gh - 1 ? map[y + 1][x] : c;
      var x0 = x * T, y0 = y * T;
      var paved = (c === 'plaza' || c === 'cobble' || c === 'onsen' || c === 'sky');
      if (paved) {
        /* 바깥이 풀이면: 길가에 흙이 번지고(바깥 3~4px) 안쪽에 풀포기가 파고든다 */
        var gs = 0;
        if (L === 'grass') gs |= 1; if (R === 'grass') gs |= 2; if (U === 'grass') gs |= 4; if (D === 'grass') gs |= 8;
        for (var k = 0; k < 10; k++) {
          var hh = h(x * 9 + k, y * 7 + 3);
          if (gs & 1) { g.fillStyle = 'rgba(96,104,58,' + (0.22 - k * 0.015).toFixed(3) + ')'; g.fillRect(x0, y0 + Math.floor(hh * 30), 1 + (k % 2), 2); }
          if (gs & 2) { g.fillStyle = 'rgba(96,104,58,' + (0.22 - k * 0.015).toFixed(3) + ')'; g.fillRect(x0 + 31 - (k % 2), y0 + Math.floor(hh * 30), 1 + (k % 2), 2); }
          if (gs & 4) { g.fillStyle = 'rgba(96,104,58,' + (0.22 - k * 0.015).toFixed(3) + ')'; g.fillRect(x0 + Math.floor(hh * 30), y0, 2, 1 + (k % 2)); }
          if (gs & 8) { g.fillStyle = 'rgba(96,104,58,' + (0.22 - k * 0.015).toFixed(3) + ')'; g.fillRect(x0 + Math.floor(hh * 30), y0 + 31 - (k % 2), 2, 1 + (k % 2)); }
        }
        if (gs) {
          /* 경계를 넘나드는 풀포기 — 직선을 확실히 끊는다 */
          for (var q3 = 0; q3 < 16; q3++) {
            var qh3 = h(x * 29 + q3, y * 31 + 11);
            var cl = qh3 > 0.6 ? 'rgba(44,66,32,0.9)' : (qh3 > 0.3 ? 'rgba(78,108,48,0.9)' : 'rgba(104,140,64,0.85)');
            g.fillStyle = cl;
            var off3 = Math.floor(qh3 * 28);
            if (gs & 1) { g.fillRect(x0 - 1 - (q3 % 3), y0 + off3, 2 + (q3 % 3), 2); }
            if (gs & 2) { g.fillRect(x0 + 30 + (q3 % 3), y0 + off3, 2 + (q3 % 3), 2); }
            if (gs & 4) { g.fillRect(x0 + off3, y0 - 1 - (q3 % 3), 2, 2 + (q3 % 3)); }
            if (gs & 8) { g.fillRect(x0 + off3, y0 + 30 + (q3 % 3), 2, 2 + (q3 % 3)); }
          }
          for (var q = 0; q < 7; q++) {
            var qh = h(x * 23 + q, y * 19 + q);
            var dark = qh > 0.5 ? 'rgba(52,74,36,0.85)' : 'rgba(88,116,54,0.8)';
            g.fillStyle = dark;
            if (gs & 1) { g.fillRect(x0 + 1 + Math.floor(qh * 3), y0 + Math.floor(h(h(x, q), y) * 28), 2, 3); }
            if (gs & 2) { g.fillRect(x0 + 29 - Math.floor(qh * 3), y0 + Math.floor(h(h(x, q + 5), y) * 28), 2, 3); }
            if (gs & 4) { g.fillRect(x0 + Math.floor(h(h(x, q + 9), y) * 28), y0 + 1 + Math.floor(qh * 3), 3, 2); }
            if (gs & 8) { g.fillRect(x0 + Math.floor(h(h(x, q + 13), y) * 28), y0 + 29 - Math.floor(qh * 3), 3, 2); }
          }
        }
      } else if (c === 'grass') {
        /* 풀이 길에 닿는 쪽은 살짝 어둡게 (길 그림자) */
        var edgeN = (L !== 'grass') || (R !== 'grass') || (U !== 'grass') || (D !== 'grass');
        if (edgeN) {
          for (var m = 0; m < 12; m++) {
            var mh = h(x * 37 + m, y * 43 + 2);
            g.fillStyle = 'rgba(28,42,20,' + (0.10 + mh * 0.10).toFixed(3) + ')';
            var side = Math.floor(mh * 4);
            var al = Math.floor(h(x * 3 + m, y * 5) * 30);
            if (side === 0 && L !== 'grass') g.fillRect(x0 + 1, y0 + al, 2, 2);
            else if (side === 1 && R !== 'grass') g.fillRect(x0 + 29, y0 + al, 2, 2);
            else if (side === 2 && U !== 'grass') g.fillRect(x0 + al, y0 + 1, 2, 2);
            else if (D !== 'grass') g.fillRect(x0 + al, y0 + 29, 2, 2);
          }
        }
      }
      /* 물가: 젖은 띠 + 거품 + 깊이 그라데이션 */
      if (c === 'water') {
        var nW = (L !== 'water') || (R !== 'water') || (U !== 'water') || (D !== 'water');
        if (nW) {
          for (var b2 = 0; b2 < 4; b2++) {
            g.fillStyle = 'rgba(8,54,84,' + (0.20 - b2 * 0.05).toFixed(2) + ')';
            if (L !== 'water') g.fillRect(x0 + b2, y0, 1, T);
            if (R !== 'water') g.fillRect(x0 + 31 - b2, y0, 1, T);
            if (U !== 'water') g.fillRect(x0, y0 + b2, T, 1);
            if (D !== 'water') g.fillRect(x0, y0 + 31 - b2, T, 1);
          }
          /* 모래·돌 기슭 */
          for (var f = 0; f < 16; f++) {
            var fh = h(x * 61 + f, y * 67 + 1);
            g.fillStyle = fh > 0.6 ? 'rgba(232,248,255,0.55)' : 'rgba(200,232,246,0.32)';
            var pos = Math.floor(fh * 30);
            if (U !== 'water' && f < 8) g.fillRect(x0 + pos, y0 + 1, 3 + (f % 3), 1);
            else if (D !== 'water') g.fillRect(x0 + pos, y0 + 30, 3 + (f % 3), 1);
            else if (L !== 'water') g.fillRect(x0 + 1, y0 + pos, 1, 3 + (f % 3));
            else if (R !== 'water') g.fillRect(x0 + 30, y0 + pos, 1, 3 + (f % 3));
          }
        }
        /* 안쪽 모서리 둥글리기 — 물의 직각 귀퉁이를 돌·모래로 덮는다 */
        var wc = [];
        if (L !== 'water' && U !== 'water') wc.push([0, 0, 0, Math.PI / 2]);
        if (R !== 'water' && U !== 'water') wc.push([T, 0, Math.PI / 2, Math.PI]);
        if (L !== 'water' && D !== 'water') wc.push([0, T, -Math.PI / 2, 0]);
        if (R !== 'water' && D !== 'water') wc.push([T, T, Math.PI, Math.PI * 1.5]);
        for (var wq = 0; wq < wc.length; wq++) {
          var ww = wc[wq];
          var wcol = (L === 'sand' || R === 'sand' || U === 'sand' || D === 'sand') ? 'rgba(214,192,148,0.95)' : 'rgba(122,120,110,0.95)';
          g.fillStyle = wcol;
          g.beginPath(); g.arc(x0 + ww[0], y0 + ww[1], 11, ww[2], ww[3]); g.closePath(); g.fill();
          g.fillStyle = 'rgba(226,236,240,0.5)';
          g.beginPath(); g.arc(x0 + ww[0], y0 + ww[1], 13, ww[2], ww[3]); g.closePath(); g.fill();
        }
        /* 잔물결 */
        for (var r2 = 0; r2 < 3; r2++) {
          var rh = h(x * 71 + r2, y * 73 + 9);
          g.fillStyle = 'rgba(190,236,255,' + (0.06 + rh * 0.08).toFixed(3) + ')';
          g.fillRect(x0 + Math.floor(rh * 24), y0 + 6 + r2 * 9 + Math.floor(rh * 3), 6 + Math.floor(rh * 8), 1);
        }
      }
      /* 부두(나무) 가장자리 — 그늘과 기둥 */
      if (c === 'wood') {
        if (D !== 'wood') {
          g.fillStyle = 'rgba(0,0,0,0.30)'; g.fillRect(x0, y0 + 30, T, 2);
          g.fillStyle = 'rgba(20,12,6,0.55)'; g.fillRect(x0 + 3, y0 + 32, 4, 5); g.fillRect(x0 + 24, y0 + 32, 4, 5);
        }
        if (U !== 'wood') { g.fillStyle = 'rgba(255,226,170,0.13)'; g.fillRect(x0, y0, T, 2); }
      }
      /* 모래·자갈 가장자리 부드럽게 */
      if (c === 'sand' || c === 'gravel') {
        if (L !== c && L !== 'water') for (var s1 = 0; s1 < 4; s1++) { g.fillStyle = 'rgba(226,200,150,0.16)'; g.fillRect(x0 + 1, y0 + s1 * 8 + Math.floor(h(x, y + s1) * 5), 2, 3); }
        if (U !== c && U !== 'water') for (var s2 = 0; s2 < 4; s2++) { g.fillStyle = 'rgba(226,200,150,0.16)'; g.fillRect(x0 + s2 * 8 + Math.floor(h(x + s2, y) * 5), y0 + 1, 3, 2); }
      }
      /* 모서리 둥글리기 — 직각으로 잘린 네 귀퉁이를 이웃 표면으로 깎는다 */
      if (c !== 'water') {
        var r = 9 + Math.floor(h(x * 3, y * 5) * 5);
        var rounds = [];
        if (L === U && L !== c && L !== 'water') rounds.push([0, 0, 0, Math.PI / 2]);
        if (R === U && R !== c && R !== 'water') rounds.push([T, 0, Math.PI / 2, Math.PI]);
        if (L === D && L !== c && L !== 'water') rounds.push([0, T, -Math.PI / 2, 0]);
        if (R === D && R !== c && R !== 'water') rounds.push([T, T, Math.PI, Math.PI * 1.5]);
        for (var q2 = 0; q2 < rounds.length; q2++) {
          var rd = rounds[q2];
          var dgc = (rd[0] === 0 ? (rd[1] === 0 ? (y > 0 && x > 0 ? map[y - 1][x - 1] : L) : (y < gh - 1 && x > 0 ? map[y + 1][x - 1] : L))
            : (rd[1] === 0 ? (y > 0 && x < gw - 1 ? map[y - 1][x + 1] : R) : (y < gh - 1 && x < gw - 1 ? map[y + 1][x + 1] : R)));
          if (!dgc || dgc === c || dgc === 'water') dgc = (rd[0] === 0 ? L : R);
          g.save();
          g.beginPath(); g.arc(x0 + rd[0], y0 + rd[1], r, rd[2], rd[3]); g.closePath(); g.clip();
          drawCell(g, TEXOF[dgc] || 'grass', x, y, { seed: 9 });
          g.restore();
        }
      }
    }
  }

  /* 큰 얼룩(계절·습기) — 타일 격자 위에 부드러운 명암 */
  function macroShade(g, gw, gh, kind) {
    var p = P(), W = gw * T, H = gh * T;
    g.save();
    for (var i = 0; i < 26; i++) {
      var x = h(i, 3) * W, y = h(i, 7) * H, r = 40 + h(i, 11) * 110;
      var gr = g.createRadialGradient(x, y, 2, x, y, r);
      var dark = h(i, 13) > 0.5;
      gr.addColorStop(0, dark ? 'rgba(32,44,22,0.16)' : 'rgba(255,248,214,0.10)');
      gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
    }
    g.restore();
  }

  /* ---------- 스프라이트 ---------- */
  function shadow(g, cx, by, rx, ry, a) {
    g.save();
    var gr = g.createRadialGradient(cx, by - ry * 0.3, 1, cx, by - ry * 0.3, rx);
    gr.addColorStop(0, 'rgba(14,10,6,' + (a || 0.34) + ')');
    gr.addColorStop(0.6, 'rgba(14,10,6,' + ((a || 0.34) * 0.5).toFixed(2) + ')');
    gr.addColorStop(1, 'rgba(14,10,6,0)');
    g.fillStyle = gr;
    g.beginPath(); g.ellipse(cx, by - ry * 0.15, rx, ry, 0, 0, 7); g.fill();
    g.restore();
  }
  function sprite(g, key, cx, by, sc, opt) {
    var im = spr('t16_' + key + '.webp');
    if (!im || !im.naturalWidth) return null;
    sc = sc || 1;
    var w = Math.round(im.width * sc), hh = Math.round(im.height * sc);
    var x = Math.round(cx - w / 2), y = Math.round(by - hh);
    /* 접지 그림자 (아래로 살짝 흐른 그림자) */
    shadow(g, cx, by - 1, w * 0.36, Math.max(3, w * 0.09), (opt && opt.shadow) || 0.24);
    g.drawImage(im, x, y, w, hh);
    return { x: x, y: y, w: w, h: hh };
  }
  /* ---------- 별빛 왕도 ---------- */
  /* 40x28 · 왕성(위) → 중앙 광장·분수 → 상점가 → 운하 → 주거 구역(아래) */
  function capMap(gw, gh) {
    var m = Grid(gw, gh, 'grass');
    /* 동서 큰길 (광장에서 뻗어 나간다) */
    rect(m, 1, 12, 39, 2, 'cobble');
    /* 중앙 광장 — 둥근 큰 원 + 왕성 진입로 (길 위에 겹쳐 그린다) */
    ell(m, 19.5, 12.2, 5.6, 4.9, 'plaza', 2.0);
    rect(m, 18, 5, 4, 7, 'plaza');
    rect(m, 17, 8, 1, 3, 'plaza'); rect(m, 23, 8, 1, 3, 'plaza');
    /* 신전·학당 앞마당과 연결 길 */
    rect(m, 7, 5, 6, 3, 'cobble');
    rect(m, 9, 8, 2, 5, 'cobble');
    rect(m, 27, 5, 7, 3, 'cobble');
    rect(m, 30, 8, 2, 5, 'cobble');
    /* 상점가 골목 */
    rect(m, 4, 14, 2, 6, 'cobble');
    rect(m, 10, 14, 2, 6, 'cobble');
    rect(m, 16, 14, 2, 6, 'cobble');
    rect(m, 27, 14, 2, 6, 'cobble');
    rect(m, 35, 14, 2, 6, 'cobble');
    /* 운하 북쪽 둔치 — 다리로 이어지는 돌길 조각들 (긴 띠 대신) */
    rect(m, 5, 19, 6, 1, 'cobble');
    rect(m, 15, 19, 4, 1, 'cobble');
    rect(m, 27, 19, 5, 1, 'cobble');
    /* 주거 구역 오솔길 */
    rect(m, 4, 24, 32, 2, 'gravel');
    /* 집 문 앞 디딤돌 */
    rect(m, 10, 23, 3, 1, 'gravel'); rect(m, 17, 23, 3, 1, 'gravel');
    rect(m, 22, 23, 3, 1, 'gravel'); rect(m, 28, 23, 3, 1, 'gravel');
    /* 연못 + 나무 부두 (북동) */
    ell(m, 34.8, 3.4, 3.2, 2.4, 'water', 2.1);
    rect(m, 33, 3, 2, 5, 'wood');
    /* 운하 */
    rect(m, 6, 20, 26, 2, 'water');
    /* 텃밭 흙 */
    rect(m, 2, 22, 6, 3, 'dirt');
    roughen(m, 'cobble', 0.22, 3, 'grass');
    roughen(m, 'plaza', 0.32, 7, 'grass');
    roughen(m, 'gravel', 0.26, 11, 'grass');
    return m;
  }

  /* 물가 기슭 — 표면 격자의 물 경계를 따라 돌·모래·거품을 그린다 */
  function shorePass(g, m, gw, gh, kind) {
    var p = P();
    for (var y = 0; y < gh; y++) for (var x = 0; x < gw; x++) {
      if (m[y][x] !== 'water') continue;
      var U = y > 0 ? m[y - 1][x] : 'water', D = y < gh - 1 ? m[y + 1][x] : 'water';
      var L = x > 0 ? m[y][x - 1] : 'water', R = x < gw - 1 ? m[y][x + 1] : 'water';
      var x0 = x * T, y0 = y * T;
      var isEdge = U !== 'water' || D !== 'water' || L !== 'water' || R !== 'water';
      if (!isEdge) continue;
      /* 물속 깊이 그늘 */
      for (var b = 0; b < 3; b++) {
        g.fillStyle = 'rgba(6,40,62,' + (0.16 - b * 0.045).toFixed(3) + ')';
        if (U !== 'water') g.fillRect(x0, y0 + b, T, 1);
        if (D !== 'water') g.fillRect(x0, y0 + T - 1 - b, T, 1);
        if (L !== 'water') g.fillRect(x0 + b, y0, 1, T);
        if (R !== 'water') g.fillRect(x0 + T - 1 - b, y0, 1, T);
      }
      /* 기슭 돌 (모래·자갈 톤) */
      for (var i = 0; i < 9; i++) {
        var hh = h(x * 17 + i, y * 23 + 5), h2 = h(x * 29 + i, y * 31 + 7);
        var rx = Math.floor(hh * (T - 4)), ry = Math.floor(h2 * (T - 4));
        if (U !== 'water' && i < 5) { g.fillStyle = 'rgba(126,120,104,0.75)'; g.fillRect(x0 + rx, y0 + 1 + (i % 2), 3 + (i % 3), 2); }
        else if (D !== 'water' && i < 5) { g.fillStyle = 'rgba(126,120,104,0.75)'; g.fillRect(x0 + rx, y0 + T - 3 - (i % 2), 3 + (i % 3), 2); }
        else if (L !== 'water') { g.fillStyle = 'rgba(126,120,104,0.7)'; g.fillRect(x0 + 1 + (i % 2), y0 + ry, 2, 3 + (i % 3)); }
        else if (R !== 'water') { g.fillStyle = 'rgba(126,120,104,0.7)'; g.fillRect(x0 + T - 3 - (i % 2), y0 + ry, 2, 3 + (i % 3)); }
      }
      /* 거품·젖은 띠 */
      for (var f = 0; f < 14; f++) {
        var fh = h(x * 61 + f, y * 67 + 1);
        g.fillStyle = fh > 0.55 ? 'rgba(238,252,255,0.62)' : 'rgba(196,232,246,0.34)';
        var pos = Math.floor(fh * (T - 6));
        var w = 3 + (f % 4);
        if (U !== 'water') g.fillRect(x0 + pos, y0 + 1, w, 1 + (f % 2));
        else if (D !== 'water') g.fillRect(x0 + pos, y0 + T - 2, w, 1 + (f % 2));
        else if (L !== 'water') g.fillRect(x0 + 1, y0 + pos, 1 + (f % 2), w);
        else if (R !== 'water') g.fillRect(x0 + T - 2, y0 + pos, 1 + (f % 2), w);
      }
    }
  }

  function paintCapital(g, gw, gh) {
    var m = capMap(gw, gh);
    paintMap(g, m, gw, gh, 'byeolbit');
    macroShade(g, gw, gh);
    shorePass(g, m, gw, gh);
    /* 광장 모자이크 */
    mosaic(g, 19.7 * T, 12.6 * T, T * 4.6);
    /* 운하 석축 */
    bank(g, m, gw, gh, 6, 20, 26, 2);
    /* 왕성 진입로 레드 카펫 */
    for (var cy = 6; cy <= 10; cy++) {
      g.fillStyle = cy % 2 ? 'rgba(136,28,46,0.9)' : 'rgba(158,36,56,0.9)';
      g.fillRect(19 * T + 3, cy * T, T - 6, T);
      g.fillStyle = 'rgba(236,202,118,0.5)';
      g.fillRect(19 * T + 3, cy * T, 2, T); g.fillRect(20 * T - 5, cy * T, 2, T);
    }
    edgePass(g, m, gw, gh);
    propsCapital(g, m, gw, gh);
  }

  /* 운하 석축 — 위·아래 벽돌 띠 */
  function bank(g, m, gw, gh, x0, y0, w, hh) {
    var yTop = y0 * T, yBot = (y0 + hh) * T;
    for (var x = x0; x < x0 + w; x++) {
      if (m[y0] && (m[y0][x] === 'water')) {
        g.fillStyle = 'rgba(116,108,92,0.95)'; g.fillRect(x * T, yTop - 5, T, 5);
        g.fillStyle = 'rgba(172,162,142,0.9)'; g.fillRect(x * T, yTop - 5, T, 2);
        g.fillStyle = 'rgba(64,58,48,0.45)';
        for (var i2 = 0; i2 < 3; i2++) g.fillRect(x * T + i2 * 11 + 2, yTop - 5, 1, 5);
      }
      if (m[y0 + hh - 1] && m[y0 + hh - 1][x] === 'water') {
        g.fillStyle = 'rgba(116,108,92,0.95)'; g.fillRect(x * T, yBot, T, 6);
        g.fillStyle = 'rgba(88,82,70,0.9)'; g.fillRect(x * T, yBot + 4, T, 2);
        g.fillStyle = 'rgba(172,162,142,0.6)'; g.fillRect(x * T, yBot, T, 1);
        for (var i3 = 0; i3 < 3; i3++) g.fillRect(x * T + i3 * 11 + 4, yBot, 1, 6);
      }
    }
    g.fillStyle = 'rgba(180,228,248,0.09)';
    g.fillRect(x0 * T, yTop + 2, w * T, 3);
    /* 석축 위 잡석 — 직선을 끊는다 */
    for (var sx = x0; sx < x0 + w; sx++) {
      for (var q = 0; q < 4; q++) {
        var qh = h(sx * 13 + q, 71);
        if (qh < 0.45) continue;
        g.fillStyle = qh > 0.75 ? 'rgba(158,150,132,0.9)' : 'rgba(126,120,106,0.85)';
        g.fillRect(sx * T + qh * 22, yTop - 8 - qh * 3, 4 + qh * 3, 3);
      }
      for (var q2 = 0; q2 < 3; q2++) {
        var qh2 = h(sx * 7 + q2, 91);
        if (qh2 < 0.55) continue;
        g.fillStyle = 'rgba(120,150,92,0.55)';
        g.fillRect(sx * T + qh2 * 20, yTop - 5, 3, 2);
      }
    }
  }

  function mosaic(g, cx, cy, R) {
    /* 광장 중앙 — 두 줄 테두리 고리 + 8방 별빛 */
    for (var band = 0; band < 2; band++) {
      var rr = R * (0.80 + band * 0.16);
      var cnt = Math.round(rr * 2.2);
      for (var i = 0; i < cnt; i++) {
        var a = i / cnt * Math.PI * 2;
        g.fillStyle = (i % 3 === 0) ? 'rgba(108,168,208,0.95)' : 'rgba(248,226,150,0.95)';
        g.fillRect(cx + Math.cos(a) * rr - 2, cy + Math.sin(a) * rr * 0.86 - 2, 5, 5);
        g.fillStyle = 'rgba(255,255,240,0.35)';
        g.fillRect(cx + Math.cos(a) * rr - 2, cy + Math.sin(a) * rr * 0.86 - 2, 2, 2);
      }
    }
    /* 8방 별빛 — 고리 안쪽으로 짧게 */
    for (var k = 0; k < 8; k++) {
      var ang = k / 8 * Math.PI * 2 + Math.PI / 8;
      for (var d = 0; d < 7; d++) {
        var rr2 = R * (0.34 + d / 7 * 0.40);
        g.fillStyle = d % 2 ? 'rgba(244,226,164,0.9)' : 'rgba(132,186,220,0.9)';
        g.fillRect(cx + Math.cos(ang) * rr2 - 1, cy + Math.sin(ang) * rr2 * 0.86 - 1, 3, 3);
      }
    }
    /* 가운데 작은 별 */
    for (var s = 0; s < 8; s++) {
      var aa = s / 8 * Math.PI * 2;
      g.fillStyle = 'rgba(250,244,214,0.85)';
      g.fillRect(cx + Math.cos(aa) * R * 0.10, cy + Math.sin(aa) * R * 0.09, 2, 2);
    }
  }

  /* ---------- 항구 ---------- */
  function portMap(gw, gh) {
    var m = Grid(gw, gh, 'plaza');
    /* 바다 */
    rect(m, 0, 19, gw, gh - 19, 'water');
    rect(m, 36, 0, gw - 36, gh, 'water');
    /* 모래사장 */
    rect(m, 0, 16, 36, 3, 'sand');
    /* 부두 판자 + 뻗어 나간 잔교 */
    rect(m, 24, 19, 8, 4, 'wood');
    rect(m, 27, 23, 3, 3, 'wood');
    /* 등대 바위 */
    ell(m, 34.2, 3.4, 2.0, 3.0, 'cliff', 2.4);
    /* 광장 자리 — 바닥은 같은 석재, 무늬로만 표시한다 */
    /* 건물 앞 화단 */
    rect(m, 3, 7, 2, 1, 'grass'); rect(m, 16, 7, 2, 1, 'grass'); rect(m, 30, 7, 2, 1, 'grass');
    roughen(m, 'sand', 0.28, 23, 'plaza');
    return m;
  }

  function paintPort(g, gw, gh) {
    var m = portMap(gw, gh);
    paintMap(g, m, gw, gh, 'port');
    macroShade(g, gw, gh);
    shorePass(g, m, gw, gh);
    /* 광장 상감 무늬 — 나침반 별 (바닥 재질은 그대로) */
    (function () {
      var cx = 19.5 * T, cy = 14.6 * T;
      for (var ring = 0; ring < 2; ring++) {
        var rr = T * (2.1 + ring * 0.35);
        var cnt = Math.round(rr * 2.6);
        for (var i = 0; i < cnt; i++) {
          var a = i / cnt * Math.PI * 2;
          g.fillStyle = (i % 4 === 0) ? 'rgba(120,176,212,0.85)' : 'rgba(238,228,196,0.7)';
          g.fillRect(cx + Math.cos(a) * rr - 1, cy + Math.sin(a) * rr * 0.72 - 1, 3, 3);
        }
      }
      for (var k = 0; k < 8; k++) {
        var ang = k / 8 * Math.PI * 2;
        for (var d = 1; d < 8; d++) {
          var rr2 = T * (0.25 + d * 0.22);
          g.fillStyle = d % 2 ? 'rgba(240,230,198,0.75)' : 'rgba(126,182,214,0.7)';
          g.fillRect(cx + Math.cos(ang) * rr2, cy + Math.sin(ang) * rr2 * 0.72, 2, 2);
        }
      }
    })();
    /* 모래 — 조개·자갈·발자국, 젖은 띠 */
    for (var x = 0; x < gw; x++) {
      if (m[18][x] !== 'sand') continue;
      g.fillStyle = 'rgba(206,188,144,0.5)'; g.fillRect(x * T, 18 * T, T, T);
    }
    for (var sx = 0; sx < gw; sx++) for (var sy = 16; sy <= 18; sy++) {
      if (m[sy][sx] !== 'sand') continue;
      for (var i2 = 0; i2 < 7; i2++) {
        var hh2 = h(sx * 7 + i2, sy * 11 + 3);
        var pxx = sx * T + hh2 * (T - 4), pyy = sy * T + h(sx * 3 + i2, sy * 5) * (T - 4);
        if (hh2 > 0.8) { g.fillStyle = 'rgba(246,242,230,0.85)'; g.fillRect(pxx, pyy, 2, 2); }
        else if (hh2 > 0.6) { g.fillStyle = 'rgba(176,158,124,0.6)'; g.fillRect(pxx, pyy, 3, 1); }
        else { g.fillStyle = 'rgba(198,180,142,0.45)'; g.fillRect(pxx, pyy, 4, 1); }
      }
    }
    /* 모래와 돌바닥 경계를 물결처럼 — 모래가 바닥 위로 밀려온 자국 */
    for (var bx = 0; bx < gw * T; bx += 1) {
      var wob = Math.sin(bx / 41) * 7 + Math.sin(bx / 13) * 3 + Math.sin(bx / 6) * 1.2;
      var edgeY = 16 * T + wob;
      for (var d2 = 0; d2 < 10; d2++) {
        var al = 0.55 * (1 - d2 / 10);
        g.fillStyle = 'rgba(224,202,156,' + al.toFixed(2) + ')';
        g.fillRect(bx, edgeY - d2, 1, 1);
      }
      g.fillStyle = 'rgba(214,192,146,0.55)'; g.fillRect(bx, edgeY + 1, 1, 4);
      g.fillStyle = 'rgba(244,238,216,0.30)'; g.fillRect(bx, edgeY, 1, 1);
    }
    /* 조약돌·드리프트우드 조각이 모래에 흩어진다 */
    for (var sc3 = 0; sc3 < 60; sc3++) {
      var sxp = h(sc3, 11) * gw * T, syp = (16.2 + h(sc3, 13) * 2.6) * T;
      var sc4 = h(sc3, 17);
      g.fillStyle = sc4 > 0.7 ? 'rgba(150,140,120,0.7)' : 'rgba(236,228,208,0.6)';
      g.fillRect(sxp, syp, 2 + sc4 * 3, 1 + sc4 * 2);
    }
    /* 바다 — 해안에서 멀어질수록 깊은 색 */
    for (var wy = 19; wy < gh; wy++) {
      var depth = Math.min(1, (wy - 19) / 6);
      g.fillStyle = 'rgba(8,52,86,' + (0.04 + depth * 0.34).toFixed(2) + ')';
      g.fillRect(0, wy * T, gw * T, T);
    }
    /* 해안 거품 물결 (완만한 곡선) */
    for (var fx2 = 0; fx2 < gw * T; fx2 += 3) {
      var wy2 = 19 * T + Math.sin(fx2 / 26) * 2.2 + Math.sin(fx2 / 9) * 0.9;
      var aa = 0.35 + 0.25 * Math.sin(fx2 / 17);
      g.fillStyle = 'rgba(238,252,255,' + aa.toFixed(2) + ')';
      g.fillRect(fx2, wy2, 2, 2);
    }
    /* 잔물결 줄 */
    for (var wl = 0; wl < 26; wl++) {
      var wlx = h(wl, 3) * gw * T, wly = (19.6 + h(wl, 5) * 6) * T;
      g.fillStyle = 'rgba(196,236,250,0.10)';
      g.fillRect(wlx, wly, 14 + h(wl, 7) * 22, 1);
    }
    edgePass(g, m, gw, gh);
    propsPort(g, m, gw, gh);
  }

  /* ---------- 온천 ---------- */
  function onsenMap(gw, gh) {
    var m = Grid(gw, gh, 'grass');
    /* 온천 마을 큰 돌길 */
    rect(m, 1, 13, 38, 2, 'onsen');
    /* 온천장·료칸 앞 돌마당 */
    rect(m, 12, 6, 11, 7, 'onsen');
    rect(m, 25, 7, 10, 6, 'onsen');
    /* 약초 공방·찻집 길 */
    rect(m, 5, 6, 3, 8, 'onsen');
    rect(m, 34, 6, 3, 8, 'onsen');
    /* 연못 둘레 산책로 */
    ell(m, 6.8, 19.6, 5.2, 4.2, 'onsen', 2.2);
    /* 마차 정류장 */
    ell(m, 19, 22.4, 3.6, 2.2, 'gravel', 2.0);
    /* 유나 집 앞 */
    rect(m, 3, 14, 3, 3, 'gravel');
    roughen(m, 'onsen', 0.28, 31, 'grass');
    roughen(m, 'gravel', 0.26, 33, 'grass');
    return m;
  }
  function paintOnsen(g, gw, gh) {
    var m = onsenMap(gw, gh);
    paintMap(g, m, gw, gh, 'onsen');
    macroShade(g, gw, gh);
    /* 연못 물 — 돌마당 안의 둥근 못 */
    var pond = Grid(gw, gh, 'x');
    ell(pond, 6.8, 19.6, 3.9, 3.0, 'water', 2.1);
    roughen(pond, 'water', 0.28, 77, 'x');
    for (var y = 0; y < gh; y++) for (var x = 0; x < gw; x++) {
      if (pond[y][x] === 'water') { drawCell(g, 'water', x, y); m[y][x] = 'water'; }
    }
    shorePass(g, pond, gw, gh);
    /* 못 둘레 증기 돌 */
    for (var i = 0; i < 140; i++) {
      var a = i / 140 * Math.PI * 2;
      var x2 = (6.8 + Math.cos(a) * 4.02) * T, y2 = (19.6 + Math.sin(a) * 3.12) * T;
      var n = h(i, 41);
      if (n > 0.35) {
        g.fillStyle = n > 0.7 ? 'rgba(138,142,134,0.9)' : 'rgba(108,114,108,0.85)';
        g.beginPath(); g.ellipse(x2, y2, 4 + n * 2, 2 + n * 2, a, 0, 7); g.fill();
      }
    }
    edgePass(g, m, gw, gh);
    /* 돌담 이끼 */
    for (var k = 0; k < 240; k++) {
      var mx = h(k, 3) * gw * T, my = h(k, 5) * gh * T;
      if (m[Math.floor(my / T)][Math.floor(mx / T)] !== 'onsen') continue;
      g.fillStyle = 'rgba(86,112,62,' + (0.10 + h(k, 7) * 0.14).toFixed(2) + ')';
      g.fillRect(mx, my, 2 + h(k, 9) * 4, 1 + h(k, 11) * 2);
    }
    propsOnsen(g, m, gw, gh);
  }

  /* ---------- 사막 ---------- */
  function desertMap(gw, gh) {
    var m = Grid(gw, gh, 'sand');
    /* 대상로 — 모래를 밟아 다진 길 */
    rect(m, 1, 6, 38, 2, 'dirt');
    rect(m, 18, 8, 3, 14, 'dirt');
    /* 시장 광장 */
    ell(m, 14.5, 9.5, 5.4, 3.0, 'dirt', 2.2);
    /* 신전 앞 마당 */
    rect(m, 29, 12, 8, 2, 'dirt');
    /* 마구간 앞 */
    rect(m, 17, 19, 5, 2, 'dirt');
    /* 오아시스 둘레 */
    ell(m, 9, 20, 5.4, 3.8, 'dirt', 2.2);
    /* 바위 언덕 (북서) */
    ell(m, 3.4, 2.6, 3.6, 2.8, 'cliff', 2.6);
    roughen(m, 'dirt', 0.26, 43, 'sand');
    return m;
  }
  function paintDesert(g, gw, gh) {
    var m = desertMap(gw, gh);
    paintMap(g, m, gw, gh, 'desert');
    macroShade(g, gw, gh);
    /* 모래 능선 */
    for (var i = 0; i < 22; i++) {
      var y = h(i, 3) * gh * T;
      g.strokeStyle = 'rgba(198,162,98,0.16)'; g.lineWidth = 3;
      g.beginPath();
      for (var x = 0; x <= gw * T; x += 18) g.lineTo(x, y + Math.sin(x / 110 + i) * 9);
      g.stroke();
      g.strokeStyle = 'rgba(255,246,212,0.14)'; g.lineWidth = 1;
      g.beginPath();
      for (var x2 = 0; x2 <= gw * T; x2 += 18) g.lineTo(x2, y - 3 + Math.sin(x2 / 110 + i) * 9);
      g.stroke();
    }
    /* 오아시스 */
    var pond = Grid(gw, gh, 'x');
    ell(pond, 9, 20, 4.0, 3.0, 'water', 2.1);
    roughen(pond, 'water', 0.30, 73, 'x');
    for (var y2 = 0; y2 < gh; y2++) for (var x3 = 0; x3 < gw; x3++) if (pond[y2][x3] === 'water') { drawCell(g, 'water', x3, y2); m[y2][x3] = 'water'; }
    shorePass(g, pond, gw, gh);
    /* 물가 흙 */
    for (var k = 0; k < 200; k++) {
      var a = h(k, 3) * Math.PI * 2, rr = 4.15 + h(k, 5) * 0.5;
      var px = (9 + Math.cos(a) * rr) * T, py = (20 + Math.sin(a) * rr * 0.78) * T;
      g.fillStyle = 'rgba(168,126,74,' + (0.10 + h(k, 7) * 0.12).toFixed(2) + ')';
      g.fillRect(px, py, 3, 2);
    }
    edgePass(g, m, gw, gh);
    propsDesert(g, m, gw, gh);
  }

  /* ---------- 하늘 ---------- */
  function skyMap(gw, gh) {
    var m = Grid(gw, gh, 'c');
    var isles = [[20, 16, 7.6, 6.2], [20, 3.6, 5.2, 3.0], [5, 16, 3.6, 4.2], [35, 16, 3.6, 4.2], [26, 25, 5.2, 2.7]];
    isles.forEach(function (s) { ell(m, s[0], s[1], s[2], s[3], 'sky', 2.2); });
    [[19, 7, 21, 9], [9, 15, 12, 16], [28, 15, 31, 16], [25, 22, 26, 23]].forEach(function (b) {
      rect(m, Math.min(b[0], b[2]), Math.min(b[1], b[3]), Math.abs(b[2] - b[0]) + 1, Math.abs(b[3] - b[1]) + 1, 'sky');
    });
    roughen(m, 'sky', 0.12, 51, 'c');
    /* 십자·홈 모양 구멍 메우기 — 하늘 구멍이 뚫린 타일 방지 */
    for (var pass = 0; pass < 3; pass++) {
      var fill = [];
      for (var yy2 = 1; yy2 < gh - 1; yy2++) for (var xx2 = 1; xx2 < gw - 1; xx2++) {
        if (m[yy2][xx2] !== 'c') continue;
        var n = (m[yy2][xx2 - 1] === 'sky') + (m[yy2][xx2 + 1] === 'sky') + (m[yy2 - 1][xx2] === 'sky') + (m[yy2 + 1][xx2] === 'sky');
        var d = (m[yy2 - 1][xx2 - 1] === 'sky') + (m[yy2 - 1][xx2 + 1] === 'sky') + (m[yy2 + 1][xx2 - 1] === 'sky') + (m[yy2 + 1][xx2 + 1] === 'sky');
        if (n + d >= 5) fill.push([xx2, yy2]);
      }
      if (!fill.length) break;
      for (var q3 = 0; q3 < fill.length; q3++) m[fill[q3][1]][fill[q3][0]] = 'sky';
    }
    /* 지도 가장자리에는 섬을 두지 않는다 (잘린 타일 방지) */
    for (var yy = 0; yy < gh; yy++) { m[yy][0] = 'c'; m[yy][gw - 1] = 'c'; }
    for (var xx = 0; xx < gw; xx++) { m[0][xx] = 'c'; m[gh - 1][xx] = 'c'; }
    return m;
  }
  function paintSky(g, gw, gh) {
    var m = skyMap(gw, gh);
    cloudSea(g, gw, gh);
    for (var y = 0; y < gh; y++) for (var x = 0; x < gw; x++) {
      if (m[y][x] !== 'sky') continue;
      drawCell(g, 'plaza', x, y);
      g.fillStyle = 'rgba(150,184,228,0.44)'; g.fillRect(x * T, y * T, T, T);
      g.fillStyle = 'rgba(255,255,255,0.10)'; g.fillRect(x * T, y * T, T, T);
    }
    /* 섬 아래 — 구름에 뜬 바위 밑동 (이어진 한 덩어리로 매끄럽게) */
    islandRock(g, m, gw, gh);
    for (var y2 = 0; y2 < gh; y2++) for (var x2 = 0; x2 < gw; x2++) {
      if (m[y2][x2] !== 'sky') continue;
      var ex = x2 * T, ey = y2 * T;
      if (x2 < gw - 1 && m[y2][x2 + 1] !== 'sky') { g.fillStyle = 'rgba(226,236,248,0.65)'; g.fillRect(ex + T - 2, ey, 2, T); }
      if (x2 > 0 && m[y2][x2 - 1] !== 'sky') { g.fillStyle = 'rgba(255,255,255,0.5)'; g.fillRect(ex, ey, 2, T); }
      if (y2 > 0 && m[y2 - 1][x2] !== 'sky') { g.fillStyle = 'rgba(255,255,255,0.4)'; g.fillRect(ex, ey, T, 2); }
    }
    edgePass(g, m, gw, gh);
    propsSky(g, m, gw, gh);
  }
  /* 섬 가장자리 — 사방에 구름 덩이를 겹쳐 계단(직각)을 덮는다 */
  function islandRock(g, m, gw, gh) {
    var isSky = function (x, y) { return x >= 0 && y >= 0 && x < gw && y < gh && m[y][x] === 'sky'; };
    function puff(cx, cy, rx, ry, a) {
      var wg = g.createRadialGradient(cx, cy, 3, cx, cy, rx);
      wg.addColorStop(0, 'rgba(255,255,255,' + a + ')');
      wg.addColorStop(0.62, 'rgba(251,253,255,' + (a * 0.6).toFixed(2) + ')');
      wg.addColorStop(1, 'rgba(248,252,255,0)');
      g.fillStyle = wg;
      g.beginPath(); g.ellipse(cx, cy, rx, ry, 0, 0, 7); g.fill();
    }
    /* 1) 표면 아래 얇은 바위 띠 */
    for (var y = 0; y < gh; y++) for (var x = 0; x < gw; x++) {
      if (m[y][x] !== 'sky') continue;
      if (isSky(x, y + 1)) continue;
      g.fillStyle = 'rgba(150,160,184,0.95)'; g.fillRect(x * T, (y + 1) * T - 3, T, 6);
      g.fillStyle = 'rgba(116,126,150,0.9)'; g.fillRect(x * T, (y + 1) * T + 2, T, 3);
    }
    /* 2) 사방 가장자리마다 구름 덩이 (모서리는 크게) */
    for (var y2 = 0; y2 < gh; y2++) for (var x2 = 0; x2 < gw; x2++) {
      if (m[y2][x2] !== 'sky') continue;
      var cx = x2 * T + 16, cy = y2 * T + 16;
      var down = !isSky(x2, y2 + 1), up = !isSky(x2, y2 - 1);
      var left = !isSky(x2 - 1, y2), right = !isSky(x2 + 1, y2);
      var hn = h(x2, 41);
      if (down) {
        puff(cx, cy + T / 2 + 4, 28, 13, 0.9);
        puff(cx - 10 + hn * 8, cy + T / 2 + 12, 24, 10, 0.55);
      }
      if (right) {
        puff(cx + T / 2 - 2, cy + 2, 15, 20, 0.85);
        puff(cx + 10, cy + 10 + hn * 8, 14, 16, 0.5);
      }
      if (left) {
        puff(cx - T / 2 + 2, cy + 2, 15, 20, 0.85);
        puff(cx - 10, cy + 10 + hn * 8, 14, 16, 0.5);
      }
      if (up) puff(cx, cy - T / 2 + 6, 22, 10, 0.5);
      /* 모서리 — 두 방향이 모두 열려 있으면 크게 덮는다 */
      if ((down && right) || (down && left)) puff(cx + (right ? 8 : -8), cy + T / 2 + 2, 26, 16, 0.95);
    }
  }

  function cloudSea(g, gw, gh) {
    var W = gw * T, H = gh * T;
    var gr = g.createLinearGradient(0, 0, 0, H);
    gr.addColorStop(0, '#5d84b6'); gr.addColorStop(0.3, '#8dadcf'); gr.addColorStop(1, '#d6e0ec');
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
    for (var i = 0; i < 70; i++) {
      var cx = h(i, 5) * W, cy = h(i, 9) * H, r = 30 + h(i, 13) * 80;
      var gg = g.createRadialGradient(cx, cy, r * 0.2, cx, cy, r);
      gg.addColorStop(0, 'rgba(255,255,255,0.45)');
      gg.addColorStop(0.55, 'rgba(246,250,255,0.2)');
      gg.addColorStop(1, 'rgba(240,248,255,0)');
      g.fillStyle = gg; g.beginPath(); g.ellipse(cx, cy, r, r * 0.5, 0, 0, 7); g.fill();
    }
  }

  /* ---------- 소품 ---------- */
  var SC = { prop_tree: 0.52, prop_pine: 0.56, prop_palm: 0.60, prop_lantern: 0.66, prop_stall: 0.78,
    prop_bench: 0.50, prop_barrels: 0.62, prop_flowerbed: 0.58, prop_fountain: 0.78, prop_well: 0.66,
    prop_fence: 0.55, prop_bridge: 0.86, prop_rock: 0.62, prop_cactus: 0.70, prop_fishnet: 0.72, prop_statue: 0.72,
    prop_stall_spice: 0.78, prop_cart: 0.72, prop_pot: 0.62, prop_torii: 0.80 };
  function prop(g, key, tx, ty, extra) {
    var im = spr('t16_' + key + '.webp');
    if (!im) return;
    var sc = (SC[key] || 1) * (extra || 1);
    sprite(g, key, tx * T + T / 2, ty * T + T * 0.96, sc);
  }
  function tree(g, key, tx, ty, extra) {
    var im = spr('t16_' + key + '.webp');
    if (!im) return;
    var sc = (SC[key] || 1) * (extra || 1);
    sprite(g, key, tx * T + T * 0.5, ty * T + T * 1.02, sc, { shadow: 0.30 });
  }

  function propsCapital(g, m, gw, gh) {
    /* 가로등 — 광장 둘레·큰길·주거 구역 */
    [[15, 7], [23, 7], [14, 15], [24, 15], [7, 12], [32, 12], [5, 19], [34, 19], [9, 24], [30, 24]].forEach(function (l) {
      prop(g, 'prop_lantern', l[0], l[1]);
    });
    /* 나무 — 마을 테두리와 건물 뒤쪽 (길·건물을 가리지 않게) */
    var trees = [[1, 3], [5, 2], [13, 2], [25, 2], [33, 2], [38, 4], [1, 8], [38, 8], [1, 11], [38, 11],
      [1, 17], [38, 17], [12, 18], [26, 18], [7, 26], [34, 26], [1, 26], [38, 24], [33, 9], [6, 9]];
    trees.forEach(function (t, i) { tree(g, i % 3 === 0 ? 'prop_pine' : 'prop_tree', t[0], t[1], 0.95 + (i % 4) * 0.03); });
    /* 화단 — 광장 가장자리·길목 */
    [[13, 8], [26, 8], [13, 14], [26, 14], [2, 13], [37, 20], [8, 18], [31, 18]].forEach(function (b) { prop(g, 'prop_flowerbed', b[0], b[1]); });
    /* 벤치 */
    [[16, 15], [22, 15], [11, 13], [28, 13]].forEach(function (b) { prop(g, 'prop_bench', b[0], b[1]); });
    /* 노점 — 상점가 */
    [[12, 15], [24, 15]].forEach(function (s) { prop(g, 'prop_stall', s[0], s[1]); });
    /* 나무통·상자 */
    [[2, 14], [11, 18], [3, 18], [36, 18]].forEach(function (b) { prop(g, 'prop_barrels', b[0], b[1]); });
    /* 광장 둘레 화분·동상 */
    [[16, 9], [23, 9], [16, 15], [23, 15]].forEach(function (a2) { prop(g, 'prop_pot', a2[0], a2[1], 1.0); });
    sprite(g, 'prop_statue', 22.6 * T, 10.2 * T, 0.62, { shadow: 0.24 });
    /* 광장 분수 */
    sprite(g, 'prop_fountain', 19.7 * T, 13.7 * T, SC.prop_fountain, { shadow: 0.28 });
    /* 우물 · 텃밭 울타리 */
    prop(g, 'prop_well', 13, 25);
    for (var fx = 2; fx <= 7; fx++) prop(g, 'prop_fence', fx, 21, 1.0);
    /* 운하 위 작은 아치 — 집 사이로 보이는 틈에만 */
    [[7.6, 20], [26.2, 20]].forEach(function (b) {
      var im = spr('t16_prop_bridge.webp');
      if (im) sprite(g, 'prop_bridge', b[0] * T, b[1] * T + 22, 0.62, { shadow: 0.16 });
    });
    /* 갈대·수련잎 — 기존 소품 */
    [[8, 21], [15, 21], [27, 21], [32, 2], [37, 4]].forEach(function (r) {
      try { var im = window.RG_A2 && RG_A2.get('prop.reeds'); if (im && im.naturalWidth) g.drawImage(im, r[0] * T, r[1] * T + 6, 20, 24); } catch (e) {}
    });
    [[33, 2], [36, 5], [9, 20]].forEach(function (r) {
      try { var im = window.RG_A2 && RG_A2.get('prop.lily'); if (im && im.naturalWidth) g.drawImage(im, r[0] * T, r[1] * T + 8, 22, 16); } catch (e) {}
    });
  }

  function propsPort(g, m, gw, gh) {
    /* 배 — 부두 옆 바다에 비율에 맞게 작게 정박 */
    sprite(g, 'bld_ship', 31.5 * T, 22.6 * T, 0.58, { shadow: 0.16 });
    /* 등대 */
    sprite(g, 'bld_lighthouse', 34.2 * T, 5.1 * T + 10, 0.94, { shadow: 0.24 });
    /* 노점 */
    [[11, 15], [27, 16]].forEach(function (s) { prop(g, 'prop_stall', s[0], s[1]); });
    /* 어망 */
    [[10, 18], [11, 18], [12, 18]].forEach(function (n, i) { prop(g, 'prop_fishnet', n[0], n[1], 0.9 + i * 0.03); });
    /* 통·상자 */
    [[5, 15], [17, 18], [24, 17], [32, 17]].forEach(function (b) { prop(g, 'prop_barrels', b[0], b[1]); });
    /* 벤치 */
    [[14, 2], [29, 2], [3, 12]].forEach(function (b) { prop(g, 'prop_bench', b[0], b[1]); });
    /* 가로등 */
    [[12, 9], [26, 9], [8, 15], [25, 15], [33, 9]].forEach(function (l) { prop(g, 'prop_lantern', l[0], l[1]); });
    /* 화분 */
    [[22, 18], [29, 18]].forEach(function (b) { prop(g, 'prop_flowerbed', b[0], b[1], 0.9); });
    /* 작은 배 두 척 */
    sprite(g, 'bld_port_house', 6 * T, 6 * T + 8, 0.0);
  }

  function propsOnsen(g, m, gw, gh) {
    [[7, 11], [12, 11], [23, 11], [32, 11], [16, 15], [25, 15], [10, 22], [26, 22]].forEach(function (l) {
      prop(g, 'prop_lantern', l[0], l[1]);
    });
    [[1, 10], [12, 12], [33, 12], [1, 16], [38, 16], [13, 26], [30, 26], [35, 20], [2, 24]].forEach(function (t, i) {
      tree(g, i % 2 ? 'prop_pine' : 'prop_tree', t[0], t[1], 0.94 + (i % 3) * 0.03);
    });
    [[4, 15], [21, 15], [12, 22], [28, 18]].forEach(function (b) { prop(g, 'prop_flowerbed', b[0], b[1]); });
    [[17, 12], [22, 12]].forEach(function (b) { prop(g, 'prop_bench', b[0], b[1]); });
    [[10, 17], [12, 17], [3, 21]].forEach(function (r) { prop(g, 'prop_rock', r[0], r[1], 0.9); });
    [[3, 22], [13, 16]].forEach(function (b) { prop(g, 'prop_barrels', b[0], b[1], 0.9); });
    prop(g, 'prop_torii', 2, 19, 0.95);
    [[18, 17], [30, 18]].forEach(function (s) { prop(g, 'prop_pot', s[0], s[1], 0.9); });
    prop(g, 'prop_cart', 24, 21, 0.85);
  }

  function propsDesert(g, m, gw, gh) {
    [[15, 7], [27, 7], [33, 14], [20, 19], [7, 16]].forEach(function (l) { prop(g, 'prop_lantern', l[0], l[1]); });
    var palms = [[2, 8], [13, 14], [10, 23], [34, 4], [36, 22], [22, 8], [5, 22], [30, 25], [3, 17], [38, 18]];
    palms.forEach(function (t, i) { tree(g, 'prop_palm', t[0], t[1], 0.92 + (i % 3) * 0.04); });
    [[16, 20], [26, 22], [7, 9], [30, 6], [35, 17], [12, 25], [2, 4]].forEach(function (r) { prop(g, 'prop_rock', r[0], r[1], 0.9); });
    [[15, 6], [24, 7], [7, 13], [32, 19]].forEach(function (b) { prop(g, 'prop_barrels', b[0], b[1], 0.9); });
    [[12, 12], [28, 19], [21, 22]].forEach(function (c) { prop(g, 'prop_cactus', c[0], c[1], 0.9); });
    [[16, 10], [23, 7]].forEach(function (s) { prop(g, 'prop_stall_spice', s[0], s[1], 0.95); });
    [[17, 14], [7, 12]].forEach(function (s) { prop(g, 'prop_cart', s[0], s[1], 0.9); });
    [[13, 7], [24, 10], [31, 13]].forEach(function (s) { prop(g, 'prop_pot', s[0], s[1], 0.9); });
    for (var i = 0; i < 9; i++) {
      var a = i / 9 * Math.PI * 2;
      try {
        var im = window.RG_A2 && RG_A2.get('prop.reeds');
        if (im && im.naturalWidth) g.drawImage(im, (9 + Math.cos(a) * 4.5) * T, (20 + Math.sin(a) * 3.3) * T, 20, 24);
      } catch (e) {}
    }
  }

  function propsSky(g, m, gw, gh) {
    var dec = skyDecor();
    dec.crystals.forEach(function (c, i) {
      var cx = c[0] * T + 16, by = c[1] * T + 20;
      shadow(g, cx, by, 11, 4, 0.22);
      g.fillStyle = '#bfe6ff'; g.beginPath();
      g.moveTo(cx, by - 24); g.lineTo(cx + 7, by - 6); g.lineTo(cx, by); g.lineTo(cx - 7, by - 6); g.closePath(); g.fill();
      g.fillStyle = '#8fd0f4'; g.beginPath(); g.moveTo(cx, by - 24); g.lineTo(cx + 7, by - 6); g.lineTo(cx, by); g.closePath(); g.fill();
      g.fillStyle = '#f4fcff'; g.fillRect(cx - 2, by - 20, 2, 11);
      g.fillStyle = 'rgba(180,230,255,0.45)'; g.fillRect(cx - 10, by - 3, 20, 2);
    });
    [[15, 20], [26, 11], [9, 17], [33, 20]].forEach(function (l) { prop(g, 'prop_lantern', l[0], l[1]); });
    [[2, 13], [8, 20], [31, 20], [37, 13], [20, 22]].forEach(function (t) { tree(g, 'prop_tree', t[0], t[1], 0.92); });
    [[18, 7], [31, 9]].forEach(function (s) { prop(g, 'prop_statue', s[0], s[1], 0.9); });
  }
  function skyDecor() {
    return { crystals: [[15, 20], [26, 11], [18, 7], [31, 9], [9, 18], [33, 20], [22, 22], [12, 16]] };
  }
  /* ---------- 실시간 연출 ---------- */
  var LAMPS = {
    byeolbit: [[15, 7], [23, 7], [15, 16], [23, 16], [9, 12], [31, 12], [4, 20], [36, 14], [10, 24], [29, 24]],
    port: [[13, 9], [24, 9], [8, 15], [26, 15], [33, 10]],
    onsen: [[7, 11], [12, 11], [23, 11], [32, 11], [16, 15], [25, 15], [9, 22], [26, 22]],
    desert: [[15, 7], [27, 7], [33, 14], [22, 19], [6, 16]],
    sky: [[15, 20], [26, 11], [9, 18], [33, 20]]
  };
  function lampGlow(ctx, x, y, r, t, a) {
    var flick = a * (0.84 + 0.16 * Math.sin(t / 380) + 0.05 * Math.sin(t / 97));
    var gr = ctx.createRadialGradient(x, y, 1, x, y, r);
    gr.addColorStop(0, 'rgba(255,226,150,' + flick.toFixed(3) + ')');
    gr.addColorStop(0.42, 'rgba(255,198,108,' + (flick * 0.44).toFixed(3) + ')');
    gr.addColorStop(1, 'rgba(255,190,90,0)');
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); ctx.restore();
  }

  function waterAt(id) {
    return {
      byeolbit: [{ cx: 19, cy: 20.5, rx: 13, ry: 1.4 }, { cx: 34.6, cy: 3.6, rx: 3.2, ry: 2.4 }],
      port: [{ cx: 18, cy: 24, rx: 20, ry: 6 }],
      onsen: [{ cx: 6.5, cy: 19, rx: 3.6, ry: 2.9 }],
      desert: [{ cx: 9, cy: 20, rx: 4.3, ry: 3.0 }]
    }[id] || [];
  }

  function under(ctx, id, ox, oy, ts, t) {
    var X = function (x) { return ox + x * ts; }, Y = function (y) { return oy + y * ts; };
    var night = nightOn();
    /* 수면 반짝임 */
    waterAt(id).forEach(function (w, wi) {
      var n = Math.max(8, Math.round(w.rx * 3));
      for (var i = 0; i < n; i++) {
        var ph = ((t / (2600 + i * 90) + i * 0.37 + wi * 0.2) % 1);
        var ang = h(i + wi * 13, 7) * Math.PI * 2;
        var rr = Math.sqrt(h(i, 3 + wi)) * 0.92;
        var wx = X(w.cx) + Math.cos(ang) * rr * w.rx * ts * 0.9 + (ph - 0.5) * ts * 0.5;
        var wy = Y(w.cy) + Math.sin(ang) * rr * w.ry * ts;
        var a = 0.16 + 0.22 * Math.abs(Math.sin(t / 900 + i));
        ctx.fillStyle = 'rgba(214,244,255,' + a.toFixed(2) + ')';
        ctx.fillRect(wx, wy, Math.max(2, ts * 0.16), 1.5);
      }
      /* 잔물결 고리 */
      for (var k = 0; k < 3; k++) {
        var ph2 = ((t / 4600 + k / 3 + wi * 0.13) % 1);
        ctx.strokeStyle = 'rgba(226,248,255,' + (0.20 * (1 - ph2)).toFixed(2) + ')';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.ellipse(X(w.cx) + Math.cos(k * 2.1) * w.rx * ts * 0.4,
          Y(w.cy) + Math.sin(k * 2.1) * w.ry * ts * 0.5,
          ts * (0.3 + ph2 * 1.1) * Math.max(0.6, w.rx / 4), ts * (0.16 + ph2 * 0.5) * Math.max(0.6, w.ry / 3), 0, 0, 7);
        ctx.stroke();
      }
    });
    /* 섬 아래 구름 흐름 */
    if (id === 'sky') {
      for (var c = 0; c < 7; c++) {
        var cxp = ((t * (0.006 + c * 0.0015) + c * 320) % 2400) - 300;
        var cyp = 120 + c * 130 + Math.sin(t / 2400 + c) * 14;
        var g2 = ctx.createRadialGradient(cxp, cyp, 8, cxp, cyp, 170);
        g2.addColorStop(0, 'rgba(255,255,255,0.16)');
        g2.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = g2; ctx.beginPath(); ctx.ellipse(cxp, cyp, 170, 34, 0, 0, 7); ctx.fill();
      }
    }
    /* 가로등 불빛 (밤에는 크게, 낮에는 은은하게) */
    (LAMPS[id] || []).forEach(function (l, i) {
      var r = ts * (night ? 1.15 : 0.62);
      lampGlow(ctx, X(l[0] + 0.5), Y(l[1]) + ts * 0.05, r, t + i * 260, night ? 0.42 : 0.13);
    });
    /* 창문 불빛 — 건물 문 좌표 기준 (따뜻한 빛 웅덩이) */
    var doors = doorList(id);
    doors.forEach(function (d, i) {
      var dist = 0.10 + (night ? 0.24 : 0.0);
      if (!night) return;
      var gr = ctx.createRadialGradient(X(d.x + 0.5), Y(d.y + 0.6), 2, X(d.x + 0.5), Y(d.y + 0.6), ts * 1.5);
      gr.addColorStop(0, 'rgba(255,196,110,' + dist.toFixed(2) + ')');
      gr.addColorStop(1, 'rgba(255,180,90,0)');
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(X(d.x + 0.5), Y(d.y + 0.6), ts * 1.5, 0, 7); ctx.fill(); ctx.restore();
    });
  }

  function doorList(id) {
    try {
      if (id === 'byeolbit') return (RG_VILLAGE.buildings || []).map(function (b) { return b.door; });
      var t = (window.RG_TOWN && RG_TOWN.TOWNS) ? RG_TOWN.TOWNS[id] : null;
      return ((t && t.buildings) || []).map(function (b) { return b.door; });
    } catch (e) { return []; }
  }

  function over(ctx, id, ox, oy, ts, t) {
    var X = function (x) { return ox + x * ts; }, Y = function (y) { return oy + y * ts; };
    if (id === 'byeolbit') {
      /* 성문 — 캐릭터 앞 레이어 (문 앞 땅에 서고, 기둥 뒤로 걸어 들어간다) */
      try {
        var gimg = window.RG_A2 && RG_A2.get('prop.gate');
        if (gimg && gimg.naturalWidth) {
          /* 지도 아래 끝에 맞춰 조금 작게 — 문 위로 캐릭터가 떠 보이지 않게 */
          var gsc = 0.72;
          var gw2 = Math.round(gimg.width * gsc), gh2 = Math.round(gimg.height * gsc);
          var gx2 = X(19) + ts * 0.5, gy2 = Y(27) + ts * 0.9;
          ctx.drawImage(gimg, Math.round(gx2 - gw2 / 2), Math.round(gy2 - gh2), gw2, gh2);
        }
      } catch (eG) {}
      /* 분수 물줄기 */
      var fx = X(19.7), fy = Y(13.1) - ts * 0.15;
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      for (var i = 0; i < 18; i++) {
        var ph = ((t / 1100 + i / 18) % 1);
        var ang = i / 18 * Math.PI * 2;
        var rr = 4 + ph * ts * 0.62;
        var hj = ts * 0.30 * (1 - ph) + 3;
        ctx.fillStyle = 'rgba(208,242,255,' + (0.5 * (1 - ph)).toFixed(2) + ')';
        ctx.fillRect(fx + Math.cos(ang) * rr, fy - hj - 6, 2, 2);
      }
      ctx.fillStyle = 'rgba(232,250,255,0.5)';
      ctx.fillRect(fx - 1, fy - ts * 0.55, 2, ts * 0.42);
      ctx.restore();
      /* 운하 등불배 */
      var boatX = 7 + ((t / 11000) % 1) * 24;
      var bx = X(boatX), by = Y(20.55) + ts * 0.35;
      ctx.fillStyle = '#5c4028'; ctx.fillRect(bx - 11, by - 5, 24, 6);
      ctx.fillStyle = '#8a6440'; ctx.fillRect(bx - 11, by - 5, 24, 2);
      ctx.fillStyle = '#3d2c1c'; ctx.fillRect(bx - 5, by - 2, 11, 3);
      ctx.fillStyle = '#f2d79a'; ctx.fillRect(bx + 7, by - 14, 4, 5);
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      var lg = ctx.createRadialGradient(bx + 9, by - 11, 1, bx + 9, by - 11, 17);
      lg.addColorStop(0, 'rgba(255,224,150,0.65)'); lg.addColorStop(1, 'rgba(255,210,120,0)');
      ctx.fillStyle = lg; ctx.beginPath(); ctx.arc(bx + 9, by - 11, 17, 0, 7); ctx.fill(); ctx.restore();
      /* 깃발 · 반딧불 */
      if (nightOn()) {
        for (var f = 0; f < 16; f++) {
          var fxp = X(2 + h(f, 3) * 35), fyp = Y(4 + h(f, 5) * 22) + Math.sin(t / 900 + f) * 8;
          ctx.fillStyle = 'rgba(224,255,150,' + (0.35 + 0.4 * Math.abs(Math.sin(t / 700 + f))).toFixed(2) + ')';
          ctx.fillRect(fxp, fyp, 2, 2);
        }
      }
    }
    if (id === 'port') {
      /* 갈매기 */
      for (var g2 = 0; g2 < 5; g2++) {
        var gx = X(2 + ((t / 16000 + g2 * 0.19) % 1) * 34);
        var gy = Y(6 + h(g2, 9) * 8) + Math.sin(t / 900 + g2 * 2) * 6;
        ctx.strokeStyle = 'rgba(250,252,255,0.8)'; ctx.lineWidth = 1.6;
        var flap = Math.sin(t / 220 + g2) * 3;
        ctx.beginPath(); ctx.moveTo(gx - 5, gy + flap); ctx.lineTo(gx, gy); ctx.lineTo(gx + 5, gy + flap); ctx.stroke();
      }
      /* 배 흔들림 — 배 스프라이트는 배경 캐시라 여기서는 물보라만 */
      for (var s = 0; s < 10; s++) {
        var sx = X(26 + h(s, 3) * 9), sy = Y(22 + h(s, 5) * 1.6);
        ctx.fillStyle = 'rgba(220,248,255,' + (0.12 + 0.16 * Math.abs(Math.sin(t / 800 + s))).toFixed(2) + ')';
        ctx.fillRect(sx, sy, 6, 1.5);
      }
    }
    if (id === 'onsen') {
      /* 증기 — 연못·찻집에서 피어오름 */
      for (var i2 = 0; i2 < 16; i2++) {
        var ph2 = ((t / 5200 + i2 / 16) % 1);
        var cx = X(6.5) + (h(i2, 3) - 0.5) * ts * 6;
        var cy = Y(19) - ph2 * ts * 3.2 + Math.sin(t / 900 + i2) * 5;
        var a2 = 0.16 * (1 - ph2);
        ctx.fillStyle = 'rgba(245,252,255,' + a2.toFixed(2) + ')';
        ctx.beginPath(); ctx.ellipse(cx, cy, 10 + ph2 * 16, 6 + ph2 * 9, 0, 0, 7); ctx.fill();
      }
      for (var i3 = 0; i3 < 6; i3++) {
        var ph3 = ((t / 6000 + i3 / 6) % 1);
        ctx.fillStyle = 'rgba(240,250,255,' + (0.10 * (1 - ph3)).toFixed(2) + ')';
        ctx.beginPath(); ctx.ellipse(X(17.5) + Math.sin(t / 900 + i3) * 6, Y(2.2) - ph3 * ts * 2.4, 12 + ph3 * 14, 7 + ph3 * 8, 0, 0, 7); ctx.fill();
      }
    }
    if (id === 'desert') {
      /* 모래 먼지 — 바람에 흐르는 결 */
      for (var d = 0; d < 26; d++) {
        var dx = (X(0) + ((t * 0.05 * (0.5 + h(d, 3)) + h(d, 5) * 40 * ts) % (40 * ts)));
        var dy = Y(2 + h(d, 7) * 24) + Math.sin(t / 700 + d) * 3;
        ctx.fillStyle = 'rgba(255,238,196,' + (0.10 + h(d, 9) * 0.12).toFixed(2) + ')';
        ctx.fillRect(dx, dy, 6 + h(d, 11) * 10, 1.5);
      }
    }
    if (id === 'sky') {
      /* 부유 수정 반짝임 */
      skyDecor().crystals.forEach(function (c, i) {
        var bob = Math.sin(t / 1200 + i) * 3;
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        var gr = ctx.createRadialGradient(X(c[0] + 0.5), Y(c[1]) + bob, 1, X(c[0] + 0.5), Y(c[1]) + bob, 24);
        gr.addColorStop(0, 'rgba(170,230,255,' + (0.18 + 0.10 * Math.sin(t / 800 + i)).toFixed(2) + ')');
        gr.addColorStop(1, 'rgba(150,215,255,0)');
        ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(X(c[0] + 0.5), Y(c[1]) + bob, 24, 0, 7); ctx.fill(); ctx.restore();
      });
    }
  }

  /* ---------- 건물 ---------- */
  /* 마을별 건물 스프라이트 매핑 — 기존 build 키를 새 그림으로 */
  var BLD = {
    byeolbit: { castle2: 'bld_castle', temple2: 'bld_temple', academy2: 'bld_shop2', tower2: 'bld_tower',
      barracks2: 'bld_house_b', mart2: 'bld_shop', tailor2: 'bld_shop2', guild2: 'bld_inn', smith2: 'bld_smithy',
      inn2: 'bld_inn', lea2: 'bld_manor', kailyn2: 'bld_house_a', luna2: 'bld_house_b', home: '__home' },
    port: { lighthouse: 'bld_lighthouse', tradehall: 'bld_house_b', harbortavern: 'bld_inn', fishmarket: 'bld_shop', marina: 'bld_port_house' },
    onsen: { bathhouse: 'bld_onsen', ryokan: 'bld_onsen', herbworkshop: 'bld_house_a', teahouse: 'bld_house_b', yuna: 'bld_house_a' },
    desert: { desert_bazaar: 'bld_bazaar', desert_inn: 'bld_bazaar', desert_oasis: 'bld_house_a', desert_temple: 'bld_temple', desert_stable: 'bld_bazaar' },
    sky: { sky_temple: 'bld_sky_temple', sky_exchange: 'bld_house_b', sky_inn: 'bld_house_a', sky_observatory: 'bld_tower', sky_manor: 'bld_sky_temple' }
  };
  function bldImg(id, build) {
    var map = BLD[id] || {};
    var k = map[build];
    if (k === '__home') return homeSprite();   /* 우리 저택 — 코드로 그린 직업별 외관 */
    if (k) { var im = spr('t16_' + k + '.webp'); if (im) return im; }
    try { return (window.RG_A2 && RG_A2.get('bld.' + build)) || null; } catch (e) { return null; }
  }

  /* 건물 바닥 그림자 — towns_extra 의 건물 그리기 직전에 부른다 */
  function bldShadow(ctx, cx, bottom, w) {
    shadow(ctx, cx, bottom - 2, w * 0.52, Math.max(5, w * 0.13), 0.34);
    /* 오른쪽으로 살짝 누운 그림자 */
    ctx.save(); ctx.globalAlpha = 0.16; ctx.fillStyle = '#100c06';
    ctx.beginPath(); ctx.ellipse(cx + w * 0.16, bottom - w * 0.02, w * 0.44, w * 0.11, 0.05, 0, 7); ctx.fill();
    ctx.restore();
  }

  /* ---------- 우리 저택(내 방 건물) — 아빠 직업별 외관 ----------
     레아의 저택(bld_manor)과 겹치지 않도록, 이 저택만 코드로 그린다(용량 0).
     탑·차양·굴뚝·현판을 직업마다 다르게 붙여 다섯 집이 서로 다르게 보인다. */
  var HOME_STYLE = {
    noble:    { wall: '#f6ead2', wall2: '#d9c49c', wall3: '#b89a70', roof: '#a8443a', roof2: '#6b2723', ridge: '#d8a45a', trim: '#b98f52', flag: '#f0cf72', tower: false, chimney: false, awning: false, sign: false },
    knight:   { wall: '#dfe3e8', wall2: '#b3bac2', wall3: '#858d96', roof: '#42546b', roof2: '#26313f', ridge: '#7f92a6', trim: '#7f8891', flag: '#a8c8ea', tower: true, chimney: false, awning: false, sign: false },
    mage:     { wall: '#e6e0f4', wall2: '#bdb2d6', wall3: '#8d80ac', roof: '#4f3880', roof2: '#2c1f52', ridge: '#9b82d8', trim: '#8d76c4', flag: '#c0a6ff', tower: true, chimney: false, awning: false, sign: false },
    merchant: { wall: '#f7e3b4', wall2: '#d6b982', wall3: '#a98a54', roof: '#77863f', roof2: '#47522a', ridge: '#c4a24a', trim: '#b8902f', flag: '#f0d072', tower: false, chimney: true, awning: true, sign: true },
    drifter:  { wall: '#d8b585', wall2: '#ab855a', wall3: '#7d5b3a', roof: '#7d5432', roof2: '#4a2f1a', ridge: '#a87840', trim: '#8a6134', flag: '#c88a4a', tower: false, chimney: true, awning: false, sign: false }
  };
  var HOME_CV = {};
  function homeSprite() {
    var job = 'noble';
    try { var o0 = (window.RG && RG.S) ? (RG.S.origin || 'noble') : 'noble'; if (HOME_STYLE[o0]) job = o0; } catch (e) {}
    if (HOME_CV[job]) return HOME_CV[job];
    var S2 = HOME_STYLE[job] || HOME_STYLE.noble;
    var W = 132, H = 140;
    var c = document.createElement('canvas'); c.width = W; c.height = H;
    var g = c.getContext('2d');
    g.imageSmoothingEnabled = false;
    function R(x, y, w2, h2, col) { g.fillStyle = col; g.fillRect(x, y, w2, h2); }
    var by = 132;                                  /* 지면 */
    g.fillStyle = 'rgba(20,14,8,0.26)';
    g.beginPath(); g.ellipse(66, by - 3, 56, 8, 0, 0, 7); g.fill();
    /* ---- 2층(뒤) ---- */
    R(46, 32, 56, 44, S2.wall2);
    R(46, 32, 56, 2, S2.wall);
    for (var y2 = 40; y2 < 74; y2 += 8) R(46, y2, 56, 1, 'rgba(60,40,26,0.12)');
    for (var r2 = 0; r2 < 26; r2++) {
      var half2 = 32 - r2;
      if (half2 < 2) break;
      var yy2 = 32 - r2;
      R(74 - half2, yy2, half2 * 2, 1, r2 % 5 === 3 ? S2.roof2 : S2.roof);
      if (r2 % 3 === 1) for (var sx2 = 74 - half2 + 2; sx2 < 74 + half2; sx2 += 7) R(sx2, yy2, 1, 1, S2.roof2);
      if (r2 === 0) R(74 - half2, yy2, half2 * 2, 1, S2.ridge);
    }
    R(69, 5, 10, 3, S2.roof2); R(70, 4, 8, 1, S2.ridge);
    /* 2층 창 — 아치 + 셔터 */
    [52, 84].forEach(function (wx) {
      R(wx - 3, 40, 18, 20, S2.wall3);
      R(wx - 2, 42, 16, 16, '#3a2a1c');
      R(wx, 43, 12, 14, '#ffcf72'); R(wx, 43, 12, 4, '#ffe6a8');
      R(wx + 5, 42, 2, 16, '#4a3222');
      R(wx - 5, 40, 2, 18, S2.trim); R(wx + 16, 40, 2, 18, S2.trim);
    });
    /* ---- 1층 몸체 ---- */
    R(20, 66, 92, 62, S2.wall);
    R(20, 66, 92, 5, S2.wall2);
    R(20, 118, 92, 10, S2.wall3);
    R(20, 66, 92, 1, 'rgba(255,255,255,0.28)');
    /* 반목재 골조 */
    for (var t3 = 0; t3 < 6; t3++) {
      var px3 = 22 + t3 * 18;
      R(px3, 68, 3, 50, S2.trim);
      R(px3, 68, 1, 50, 'rgba(255,255,255,0.20)');
    }
    R(20, 94, 92, 3, S2.trim);
    R(20, 94, 92, 1, 'rgba(255,255,255,0.18)');
    /* 1층 지붕 — 넓은 처마 · 기와 줄 · 용마루 */
    for (var r3 = 0; r3 < 24; r3++) {
      var half3 = 56 - r3 * 2.0;
      if (half3 < 4) break;
      var yy3 = 66 - r3;
      R(66 - half3, yy3, half3 * 2, 1, r3 % 5 === 4 ? S2.roof2 : S2.roof);
      if (r3 % 3 === 1) for (var sx3 = 66 - half3 + 2 + (r3 % 2 ? 3 : 0); sx3 < 66 + half3; sx3 += 7) R(sx3, yy3, 1, 1, S2.roof2);
      if (r3 === 0) R(66 - half3, yy3, half3 * 2, 1, S2.ridge);
      if (r3 === 2) R(66 - half3, yy3, half3 * 2, 1, 'rgba(255,255,255,0.10)');
    }
    R(10, 62, 112, 4, S2.roof2); R(10, 62, 112, 1, S2.roof);
    R(14, 66, 104, 2, 'rgba(0,0,0,0.26)');
    /* 1층 창 — 아치 · 셔터 · 창대 */
    [[30, 78], [86, 78]].forEach(function (wp) {
      var wx = wp[0], wy = wp[1];
      R(wx - 3, wy - 3, 22, 22, S2.wall3);
      R(wx - 1, wy - 1, 18, 18, '#33241a');
      R(wx + 1, wy + 1, 14, 14, '#ffd27c');
      R(wx + 1, wy + 1, 14, 5, '#ffeab8');
      R(wx + 7, wy - 1, 2, 18, '#4a3222');
      R(wx - 6, wy - 2, 3, 20, S2.trim); R(wx + 19, wy - 2, 3, 20, S2.trim);
      R(wx - 4, wy + 18, 24, 2, S2.wall2);
    });
    /* 문 — 아치 · 등불 · 계단 */
    R(56, 92, 20, 34, S2.wall3);
    R(58, 94, 16, 32, '#3a2718');
    R(60, 96, 12, 30, '#e8b45f');
    R(61, 97, 10, 4, '#ffdc9a');
    R(61, 104, 10, 2, '#c9922f');
    R(63, 110, 3, 3, '#7a5a2a');
    R(57, 90, 18, 3, S2.trim);
    R(50, 96, 2, 7, '#5a4028'); R(49, 98, 4, 5, '#ffd27c');   /* 문 옆 등불 */
    R(54, 124, 24, 4, S2.wall2); R(52, 128, 28, 3, S2.wall3);
    /* 기단 */
    R(18, 126, 96, 6, '#b0a48c'); R(18, 126, 96, 1, '#cdc2aa');
    for (var sb = 0; sb < 7; sb++) R(21 + sb * 13, 128, 11, 2, 'rgba(90,80,64,0.20)');
    /* ---- 직업별 표식 ---- */
    if (S2.tower) {
      var tx = job === 'mage' ? 102 : 10;
      R(tx, 44, 22, 84, S2.wall2);
      R(tx, 44, 4, 84, S2.wall);
      R(tx + 18, 44, 4, 84, S2.wall3);
      for (var ry = 50; ry < 126; ry += 9) R(tx, ry, 22, 1, 'rgba(40,26,16,0.16)');
      for (var r4 = 0; r4 < 18; r4++) {
        var half4 = 14 - r4 * 0.75;
        if (half4 < 1) break;
        R(tx + 11 - half4, 44 - r4, half4 * 2, 1, r4 % 4 === 3 ? S2.roof2 : S2.roof);
      }
      R(tx + 10, 12, 2, 14, '#5a4028');
      R(tx + 12, 13, 10, 5, S2.flag); R(tx + 12, 18, 8, 3, S2.flag);
      if (job === 'mage') { R(tx + 6, 33, 10, 9, '#7c68c8'); R(tx + 8, 35, 6, 5, '#e4dbff'); }
      R(tx + 7, 58, 8, 13, '#33241a'); R(tx + 8, 60, 6, 10, '#ffd27c');
      R(tx + 7, 100, 8, 13, '#33241a'); R(tx + 8, 102, 6, 10, '#ffd27c');
    }
    if (S2.chimney) {
      R(88, 10, 14, 28, S2.wall3);
      R(88, 10, 5, 28, S2.wall2);
      R(86, 7, 18, 5, S2.roof2); R(87, 6, 16, 1, S2.ridge);
      for (var sm = 0; sm < 3; sm++) {
        g.fillStyle = 'rgba(232,232,226,' + (0.26 - sm * 0.06).toFixed(2) + ')';
        g.beginPath(); g.arc(95 + sm * 4 - 4, 3 - sm * 5, 4 + sm * 2, 0, 7); g.fill();
      }
    }
    if (S2.awning) {
      R(48, 88, 36, 3, S2.ridge);
      for (var aw = 0; aw < 7; aw++) R(48 + aw * 5, 91, 6, 4, aw % 2 ? '#8e3a34' : '#f0e2bc');
    }
    if (S2.sign) {
      R(108, 74, 3, 18, '#5a4028');
      R(98, 88, 22, 11, '#5a4028'); R(99, 89, 20, 9, '#e8c46a');
      R(101, 92, 16, 2, '#6b4a22'); R(103, 95, 12, 1, '#6b4a22');
    }
    if (job === 'noble') {
      R(24, 68, 8, 24, S2.flag); R(24, 92, 8, 3, '#a8842e');
      R(100, 68, 8, 24, S2.flag); R(100, 92, 8, 3, '#a8842e');
      R(26, 71, 4, 4, '#a8443a'); R(102, 71, 4, 4, '#a8443a');
      R(25, 68, 1, 24, 'rgba(255,255,255,0.35)'); R(101, 68, 1, 24, 'rgba(255,255,255,0.35)');
    }
    if (job === 'drifter') {
      for (var pl = 0; pl < 7; pl++) R(22, 70 + pl * 8, 88, 1, 'rgba(60,38,20,0.20)');
      R(50, 86, 32, 3, S2.roof2);
      R(46, 90, 3, 36, S2.trim); R(83, 90, 3, 36, S2.trim);
    }
    HOME_CV[job] = c;
    return c;
  }

  /* ---------- 공개 ---------- */
  function sunlight(g, gw, gh, id) {
    var W = gw * T, H = gh * T;
    var gr = g.createLinearGradient(0, 0, W * 0.9, H);
    if (id === 'desert') { gr.addColorStop(0, 'rgba(255,228,160,0.16)'); gr.addColorStop(0.5, 'rgba(255,210,140,0.04)'); gr.addColorStop(1, 'rgba(120,70,20,0.10)'); }
    else if (id === 'sky') { gr.addColorStop(0, 'rgba(210,235,255,0.14)'); gr.addColorStop(0.6, 'rgba(190,220,255,0.03)'); gr.addColorStop(1, 'rgba(90,120,160,0.10)'); }
    else if (id === 'onsen') { gr.addColorStop(0, 'rgba(220,232,210,0.10)'); gr.addColorStop(0.6, 'rgba(200,215,220,0.02)'); gr.addColorStop(1, 'rgba(60,80,90,0.12)'); }
    else { gr.addColorStop(0, 'rgba(255,236,180,0.12)'); gr.addColorStop(0.5, 'rgba(255,226,170,0.03)'); gr.addColorStop(1, 'rgba(70,60,40,0.10)'); }
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
    /* 모서리 비네트 */
    var vg = g.createRadialGradient(W * 0.5, H * 0.45, Math.min(W, H) * 0.25, W * 0.5, H * 0.5, Math.max(W, H) * 0.75);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, 'rgba(10,8,4,0.16)');
    g.fillStyle = vg; g.fillRect(0, 0, W, H);
  }
  function paint(id, g, gw, gh) {
    if (id === 'byeolbit') paintCapital(g, gw, gh);
    else if (id === 'port') paintPort(g, gw, gh);
    else if (id === 'onsen') paintOnsen(g, gw, gh);
    else if (id === 'desert') paintDesert(g, gw, gh);
    else if (id === 'sky') paintSky(g, gw, gh);
    else if (id === 'island') paintIsland(g, gw, gh);
    else if (id === 'sea') paintSea(g, gw, gh);
    else return false;
    sunlight(g, gw, gh, id);
    return true;
  }

  /* ---------- 푸른 바다 · 비밀 산호섬 ---------- */
  /* 충돌(towns_extra.islandWater)과 같은 식 — 그림과 막힌 칸이 어긋나지 않게 */
  function islandWaterAt(x, y) {
    if (x < 3 || y < 2 || x > 40 || y > 33) return true;
    var d = Math.pow((x - 22) / 20.5, 2) + Math.pow((y - 18) / 14.5, 2);
    return d > 1.02;
  }
  var SEA_ROCKS_T16 = [[3, 5], [7, 12], [21, 8], [18, 4], [5, 16], [23, 15], [12, 2], [16, 11]];
  function seaMap(gw, gh) {
    var m = Grid(gw, gh, 'water');
    SEA_ROCKS_T16.forEach(function (r) { if (inb(m, r[0], r[1])) m[r[1]][r[0]] = 'cliff'; });
    /* 지나온 물길 — 배가 다닌 자리(옅은 거품 띠)를 표면이 아닌 그림으로 그린다 */
    return m;
  }
  function paintSea(g, gw, gh) {
    var m = seaMap(gw, gh);
    paintMap(g, m, gw, gh, 'sea');
    macroShade(g, gw, gh);
    shorePass(g, m, gw, gh);
    /* 먼 바다 물결 — 긴 띠와 작은 반짝임 */
    for (var i = 0; i < 220; i++) {
      var wx = h(i * 7, 3) * gw * T, wy = h(i * 11, 5) * gh * T;
      g.fillStyle = h(i, 9) > 0.5 ? 'rgba(190,238,255,0.20)' : 'rgba(120,190,220,0.16)';
      g.fillRect(wx, wy, 8 + h(i, 13) * 22, 2);
    }
    /* 암초 — 물 위로 솟은 검은 바위와 하얀 물보라 */
    SEA_ROCKS_T16.forEach(function (r, k) {
      var cx = r[0] * T + T / 2, cy = r[1] * T + T / 2;
      g.fillStyle = 'rgba(4,26,42,0.35)'; g.beginPath(); g.ellipse(cx, cy + 8, 18, 7, 0, 0, 7); g.fill();
      g.fillStyle = '#5b6470';
      g.beginPath(); g.moveTo(cx - 13, cy + 4); g.lineTo(cx - 5, cy - 11); g.lineTo(cx + 3, cy - 5);
      g.lineTo(cx + 9, cy - 14); g.lineTo(cx + 14, cy + 4); g.closePath(); g.fill();
      g.fillStyle = '#7d8794';
      g.beginPath(); g.moveTo(cx - 5, cy - 11); g.lineTo(cx + 3, cy - 5); g.lineTo(cx + 1, cy + 3); g.closePath(); g.fill();
      g.fillStyle = 'rgba(240,252,255,0.55)';
      for (var f = 0; f < 5; f++) g.fillRect(cx - 16 + f * 8, cy + 5 + (f % 2), 5, 2);
    });
  }
  function islandMap(gw, gh) {
    var m = Grid(gw, gh, 'water');
    for (var y = 0; y < gh; y++) for (var x = 0; x < gw; x++) {
      if (islandWaterAt(x, y)) continue;
      /* 표면을 타일마다 미세하게 흔들어 계단진 경계를 지운다 */
      var wob = (h(x * 13 + 5, y * 19 + 7) - 0.5) * 0.16 + (h(x * 3 + 1, y * 5 + 2) - 0.5) * 0.06;
      var inner = Math.pow((x - 22) / 17.5, 2) + Math.pow((y - 18) / 11.5, 2) + wob;
      m[y][x] = inner > 0.62 ? 'sand' : 'grass';
    }
    /* 섬 안쪽 열대 숲 — 경계를 흔들어 유기적으로 */
    for (var jy = 0; jy < gh; jy++) for (var jx = 0; jx < gw; jx++) {
      if (m[jy][jx] === 'water') continue;
      var ju = Math.pow((jx - 19) / 8.6, 2) + Math.pow((jy - 13) / 5.6, 2) + (h(jx * 7, jy * 11) - 0.5) * 0.30;
      if (ju < 1) m[jy][jx] = 'grass';
    }
    /* 고대 유적 마당 (동쪽) — 잔디 위에 돌바닥 */
    for (var ry = 0; ry < gh; ry++) for (var rx = 0; rx < gw; rx++) {
      if (m[ry][rx] === 'water') continue;
      var ru = Math.pow((rx - 29.5) / 3.4, 2) + Math.pow((ry - 13) / 2.8, 2);
      if (ru < 1) m[ry][rx] = ru < 0.45 ? 'slab' : 'cobble';
    }
    /* 남쪽 잔교 — 백사장 끝에서 바다로 */
    for (var jx2 = 20; jx2 <= 22; jx2++) for (var jy2 = 30; jy2 <= 33; jy2++) {
      if (jy2 >= gh) continue;
      if (m[jy2][jx2] === 'water' || jy2 >= 32) m[jy2][jx2] = 'wood';
    }
    /* 섬 안 작은 석호 — 가운데가 알게 트인 물웅덩이 */
    for (var ly = 0; ly < gh; ly++) for (var lx = 0; lx < gw; lx++) {
      var lu = Math.pow((lx - 11) / 3.2, 2) + Math.pow((ly - 25) / 1.9, 2) + (h(lx * 5, ly * 7) - 0.5) * 0.22;
      if (lu < 1) m[ly][lx] = 'water';
    }
    return m;
  }
  /* 별장 마당 — 그림에 박힌 모래 바닥이 섬 잔디와 어색하게 만나지 않도록
     그 아래에 모래·풀을 섞은 둥근 마당을 1px 디더링으로 깐다 (용량 0) */
  function villaGround(g) {
    var cx = 24.9 * T, cy = 25.0 * T, rx = 3.0 * T, ry = 0.95 * T;
    for (var yy = -ry; yy <= ry; yy++) for (var xx = -rx; xx <= rx; xx++) {
      var dd = (xx * xx) / (rx * rx) + (yy * yy) / (ry * ry);
      if (dd > 1) continue;
      var px0 = Math.round(cx + xx), py0 = Math.round(cy + yy);
      var nn = h(px0 * 7 + 3, py0 * 11 + 5);
      if (dd > 0.74 && nn < (dd - 0.74) * 3.4) continue;
      g.fillStyle = nn > 0.46 ? (nn > 0.78 ? 'rgba(210,186,138,0.42)' : 'rgba(192,170,124,0.32)')
                              : 'rgba(120,146,68,0.26)';
      g.fillRect(px0, py0, 1, 1);
    }
  }
  function paintIsland(g, gw, gh) {
    var m = islandMap(gw, gh);
    paintMap(g, m, gw, gh, 'island');
    macroShade(g, gw, gh);
    shorePass(g, m, gw, gh);
    /* 비밀섬 별장 — 주황 기와지붕 · 나무 베란다 테라스 · 야자수 트로피컬 별장 */
    villaGround(g);
    sprite(g, 'bld_villa', 24.9 * T, 25.6 * T, 1.0, { shadow: 0.24 });
    /* 별장 오솔길 */
    for (var vx = 22; vx <= 26; vx++) {
      if (!(m[26] && m[26][vx] !== 'water')) continue;
      for (var vi = 0; vi < 10; vi++) {
        g.fillStyle = vi % 2 ? 'rgba(214,192,150,0.30)' : 'rgba(196,172,130,0.24)';
        g.fillRect(vx * T + (vi * 7) % 26, 26 * T + (vi * 11) % 26, 4, 3);
      }
    }
    /* 모래↔풀 경계를 부드럽게 — 계단진 사각 경계를 풀포기·모래알로 덮는다 */
    for (var by = 0; by < gh; by++) for (var bx = 0; bx < gw; bx++) {
      var cur = m[by][bx];
      if (cur !== 'sand' && cur !== 'grass') continue;
      var nb = [[1, 0], [-1, 0], [0, 1], [0, -1]];
      for (var ni = 0; ni < 4; ni++) {
        var nx = bx + nb[ni][0], ny = by + nb[ni][1];
        if (!inb(m, nx, ny)) continue;
        var other = m[ny][nx];
        if (cur === 'grass' && other !== 'sand') continue;
        if (cur === 'sand' && other !== 'grass') continue;
        var x0 = bx * T, y0 = by * T;
        /* 경계를 가로지르는 둥근 조각(모래 혀·풀포기 뭉치)로 계단을 지운다 */
        for (var k3 = 0; k3 < 6; k3++) {
          var tt = h(bx * 31 + k3, by * 17 + ni);
          var along = 4 + tt * (T - 8);
          var depth = 5 + h(bx + k3, by * 3 + ni) * 9;
          var cx3, cy3;
          if (ni === 0) { cx3 = x0 + T - depth * 0.45; cy3 = y0 + along; }
          else if (ni === 1) { cx3 = x0 + depth * 0.45; cy3 = y0 + along; }
          else if (ni === 2) { cx3 = x0 + along; cy3 = y0 + T - depth * 0.45; }
          else { cx3 = x0 + along; cy3 = y0 + depth * 0.45; }
          var rx3 = 6 + tt * 9, ry3 = 5 + h(k3, ni) * 7;
          g.beginPath();
          if (cur === 'grass') {
            g.fillStyle = tt > 0.5 ? 'rgba(214,190,142,0.85)' : 'rgba(200,176,130,0.75)';
            g.ellipse(cx3, cy3, rx3, ry3, 0, 0, 7);
          } else {
            g.fillStyle = tt > 0.5 ? 'rgba(96,132,58,0.82)' : 'rgba(78,114,50,0.72)';
            g.ellipse(cx3, cy3, rx3 * 0.9, ry3 * 0.9, 0, 0, 7);
          }
          g.fill();
        }
      }
    }
    /* 산호초 — 물가에 분홍·주황 덩이 */
    for (var y = 0; y < gh; y++) for (var x = 0; x < gw; x++) {
      if (m[y][x] !== 'water') continue;
      var near2 = (inb(m, x + 1, y) && m[y][x + 1] !== 'water') || (inb(m, x - 1, y) && m[y][x - 1] !== 'water') ||
        (inb(m, x, y + 1) && m[y + 1][x] !== 'water') || (inb(m, x, y - 1) && m[y - 1][x] !== 'water');
      if (!near2) continue;
      for (var c2 = 0; c2 < 4; c2++) {
        var ch2 = h(x * 13 + c2, y * 19 + 3);
        if (ch2 < 0.55) continue;
        var ccx = x * T + 4 + ch2 * (T - 10), ccy = y * T + 6 + h(x + c2, y) * (T - 12);
        g.fillStyle = c2 % 2 ? 'rgba(240,150,150,0.55)' : 'rgba(248,190,120,0.50)';
        g.fillRect(ccx, ccy, 3, 2);
        g.fillStyle = 'rgba(255,236,220,0.35)'; g.fillRect(ccx, ccy, 1, 1);
      }
    }
    /* 백사장 결 — 조개·자갈·발자국 */
    for (var sy = 0; sy < gh; sy++) for (var sx = 0; sx < gw; sx++) {
      if (m[sy][sx] !== 'sand') continue;
      for (var i2 = 0; i2 < 5; i2++) {
        var hh2 = h(sx * 7 + i2, sy * 11 + 3);
        var px = sx * T + hh2 * (T - 4), py = sy * T + h(sx * 3 + i2, sy * 5) * (T - 4);
        if (hh2 > 0.86) { g.fillStyle = 'rgba(255,252,244,0.9)'; g.fillRect(px, py, 2, 2); }
        else if (hh2 > 0.72) { g.fillStyle = 'rgba(176,158,124,0.5)'; g.fillRect(px, py, 3, 1); }
      }
    }
    /* 열대 야자수 — 백사장 안쪽 고리에 고르게 */
    var palms = [[7, 12], [10, 8], [16, 5], [24, 5], [31, 8], [35, 13], [36, 19], [33, 25], [27, 28],
      [18, 28], [13, 30], [8, 24], [6, 18], [14, 15], [26, 21], [30, 16]];
    palms.forEach(function (t3, i3) {
      var key = (i3 % 3 === 0) ? 'prop_palm' : (i3 % 3 === 1 ? 'prop_tree' : 'prop_pine');
      /* 별장 터(마당 포함) 안에는 나무를 심지 않는다 — 별장 그림을 가린다 */
      if (t3[0] >= 21 && t3[0] <= 28 && t3[1] >= 20 && t3[1] <= 26) return;
      if (m[t3[1]] && m[t3[1]][t3[0]] && m[t3[1]][t3[0]] !== 'water') prop(g, key, t3[0], t3[1], 1.06);
    });
    /* 유적 기둥·돌 — 동쪽 마당 */
    [[28, 12], [31, 12], [28, 15], [31, 15], [29, 13]].forEach(function (r2, k2) {
      var cx = r2[0] * T + 16, cy = r2[1] * T + 26;
      if (k2 === 4) {
        g.fillStyle = '#8f8878'; g.fillRect(cx - 10, cy - 26, 20, 6); g.fillRect(cx - 7, cy - 20, 14, 20);
        g.fillStyle = 'rgba(255,246,220,0.20)'; g.fillRect(cx - 10, cy - 26, 20, 2);
        g.fillStyle = 'rgba(60,54,44,0.35)'; g.fillRect(cx - 7, cy - 6, 14, 3);
      } else {
        g.fillStyle = 'rgba(20,26,20,0.28)'; g.beginPath(); g.ellipse(cx, cy + 2, 12, 4, 0, 0, 7); g.fill();
        g.fillStyle = '#9a917e'; g.fillRect(cx - 6, cy - 30, 12, 30);
        g.fillStyle = '#b6ad98'; g.fillRect(cx - 6, cy - 30, 12, 3);
        g.fillStyle = 'rgba(70,64,52,0.30)'; g.fillRect(cx + 2, cy - 30, 3, 30);
      }
    });
    /* 잔교 판자와 그늘 */
    for (var jx = 20; jx <= 22; jx++) for (var jy = 31; jy <= 33; jy++) {
      if (!(m[jy] && m[jy][jx] === 'wood')) continue;
      g.fillStyle = 'rgba(60,40,20,0.30)'; g.fillRect(jx * T, jy * T + T - 3, T, 3);
    }
    /* 바위·산호 돌 */
    [[9, 10], [34, 11], [17, 24], [17, 27], [30, 22], [12, 28], [5, 20]].forEach(function (r3) {
      if (m[r3[1]] && m[r3[1]][r3[0]] !== 'water') prop(g, 'prop_rock', r3[0], r3[1], 0.92);
    });
  }
  function ready() { return TEXALL; }
  function failed() { return TEXQ === 0 && !TEXALL; }

  window.RG_T16 = {
    preload: function () { preload(); preloadSpr(); },
    paint: paint, under: under, over: over, ready: ready, failed: failed,
    bldImg: bldImg, bldShadow: bldShadow,
    lamps: function (id) { return LAMPS[id] || []; },
    maps: function (id) {
      var gw = 40, gh = id === 'port' ? 27 : 28, m;
      if (id === 'byeolbit') m = capMap(gw, gh);
      else if (id === 'port') m = portMap(gw, gh);
      else if (id === 'onsen') m = onsenMap(gw, gh);
      else if (id === 'desert') m = desertMap(gw, gh);
      else if (id === 'sky') m = skyMap(gw, gh);
      if (!m) return null;
      var codes = { grass: 'g', plaza: 'p', cobble: 'r', gravel: 'v', sand: 's', water: 'W', wood: 'w', onsen: 'o', sky: 'k', cliff: 'c', dirt: 'd', x: '.' };
      var uniq = {};
      m.forEach(function (row) { row.forEach(function (c) { uniq[String(c)] = (uniq[String(c)] || 0) + 1; }); });
      window.__t16uniq = uniq;
      return m.map(function (row) { return row.map(function (c) { return codes[c] || '?'; }).join(''); });
    },
    sprite: function (k) { return spr('t16_' + k + '.webp'); }
  };
  preload(); preloadSpr();
})();
