/* ================= 여왕이 되는 시간 — town_art.js =================
   세 마을(별빛·푸른파도 항구·안개 온천)의 지형·조경·랜드마크 렌더러.
   - 바닥은 16비트 픽셀아트 타일 이미지(assets2) + 코드 디테일
   - 별빛 모자이크 광장, 운하·아치교·물레방아, 룬 마법진, 등불배
   - 구름 그림자·계절 입자·물보라·글로우 같은 실시간 연출(용량 0)
   ================================================================ */
(function () {
  'use strict';
  var T = 32;
  function P() { return window.RG_PIX; }
  function A2() { return window.RG_A2; }
  function S() { try { return RG.S; } catch (e) { return null; } }
  function rnd(a, b) { return a + Math.random() * (b - a); }

  /* ---------- 타일 ---------- */
  var tileCache = {};
  var TINT2 = { cobble: 'rgba(214,196,166,0.30)', shrine: 'rgba(230,214,182,0.18)', marble: 'rgba(255,246,220,0.05)',
    water: 'rgba(40,120,170,0.28)' };
  function tileImg(kind, tint) {
    tint = tint || TINT2[kind];
    var key = kind + '|' + (tint || '');
    if (tileCache[key]) return tileCache[key];
    var im = null;
    try { var a = A2(); if (a) im = a.get('tile.' + kind); } catch (e) {}
    if (im && im.naturalWidth > 0) {
      var c = P().make(32, 32), g = P().fit(c.getContext('2d'), false);
      g.drawImage(im, 0, 0, 32, 32);
      if (tint) {
        g.globalCompositeOperation = 'source-atop';
        g.fillStyle = tint; g.fillRect(0, 0, 32, 32);
        g.globalCompositeOperation = 'source-over';
      }
      tileCache[key] = c;
      return c;
    }
    return null;
  }
  function tileOld(g, kind, x, y, v) {
    var p = P(), map = { marble: ['temple', 'stone'], cobble: ['forest', 'path'], gravel: ['forest', 'path'],
      meadow: ['forest', 'grass'], sand: ['forest', 'path'], shrine: ['temple', 'stone'], water: ['forest', 'water'] };
    var m = map[kind] || ['forest', 'grass'];
    p.tile(g, m[0], m[1], x, y, (v || 0) % 3);
  }
  var patchCache = {};
  function cobblePatch() {
    var c = P().make(256, 256), g = P().fit(c.getContext('2d'), false);
    g.fillStyle = '#8d8474'; g.fillRect(0, 0, 256, 256);
    var rows = 8, cols = 8;
    for (var ry = 0; ry < rows; ry++) {
      for (var rx = 0; rx < cols; rx++) {
        var r = P().hash(rx * 7 + 1, ry * 13 + 3);
        var cx = rx * 32 + 16 + (ry % 2 ? 6 : 0) + (r - 0.5) * 3;
        var cy = ry * 32 + 16 + (P().hash(rx, ry) - 0.5) * 3;
        var w = 13 + r * 3, h = 9 + r * 2;
        g.fillStyle = 'rgba(70,62,52,0.55)';
        g.beginPath(); g.ellipse(cx, cy + 2, w, h, 0, 0, 7); g.fill();
        var base = ['#c9c0ac', '#bdb39e', '#d2c9b6', '#b4a993'][Math.floor(r * 4)];
        g.fillStyle = base;
        g.beginPath(); g.ellipse(cx, cy, w, h, 0, 0, 7); g.fill();
        g.fillStyle = 'rgba(255,252,240,0.42)';
        g.beginPath(); g.ellipse(cx - 2, cy - 2, w * 0.62, h * 0.5, 0, 0, 7); g.fill();
        g.fillStyle = 'rgba(90,80,66,0.18)';
        g.beginPath(); g.ellipse(cx + 2, cy + 3, w * 0.6, h * 0.4, 0, 0, 7); g.fill();
        if (r > 0.86) { g.fillStyle = 'rgba(110,150,90,0.45)'; g.fillRect(cx + w * 0.4, cy + h * 0.4, 3, 2); }
      }
    }
    return c;
  }
  /* 대리석 — 판마다 색이 조금씩 다르고, 이음새는 거의 보이지 않게.
     결(베인 무늬)은 판을 가로지르는 불규칙한 곡선으로 그린다. */
  function marblePatch() {
    var c = P().make(256, 256), g = P().fit(c.getContext('2d'), false);
    g.fillStyle = '#e8e0cc'; g.fillRect(0, 0, 256, 256);
    for (var y = 0; y < 8; y++) for (var x = 0; x < 8; x++) {
      var r = P().hash(x * 3 + 2, y * 5 + 7);
      var col = ['#efe9d8', '#e9e1cd', '#f3eedf', '#e5dbc2', '#ece4d2'][Math.floor(r * 5)];
      g.fillStyle = col; g.fillRect(x * 32, y * 32, 32, 32);
      /* 판 내부 그라데이션 — 위는 밝고 아래는 살짝 가라앉게 */
      var vg = g.createLinearGradient(x * 32, y * 32, x * 32, y * 32 + 32);
      vg.addColorStop(0, 'rgba(255,255,255,0.16)');
      vg.addColorStop(1, 'rgba(120,100,70,0.06)');
      g.fillStyle = vg; g.fillRect(x * 32, y * 32, 32, 32);
      /* 결 — 판마다 방향과 굵기가 다른 곡선 1~2줄 */
      var veinN = 1 + (r > 0.62 ? 1 : 0);
      for (var v = 0; v < veinN; v++) {
        var sx = x * 32 + 3 + P().hash(x + v * 7, y) * 8;
        var sy = y * 32 + 2 + P().hash(x, y + v * 5) * 5;
        g.strokeStyle = 'rgba(150,132,104,' + (0.10 + r * 0.08).toFixed(3) + ')';
        g.lineWidth = 1;
        g.beginPath();
        g.moveTo(sx, sy);
        g.bezierCurveTo(sx + 8, sy + 7 + r * 6, sx + 4, sy + 18, sx + 12, sy + 26);
        g.stroke();
        g.strokeStyle = 'rgba(255,255,255,0.20)';
        g.beginPath();
        g.moveTo(sx + 1, sy + 1);
        g.bezierCurveTo(sx + 9, sy + 8 + r * 6, sx + 5, sy + 19, sx + 13, sy + 27);
        g.stroke();
      }
      /* 이음새 — 아주 옅게, 일부 판만 */
      if (P().hash(x * 11, y * 13) > 0.55) {
        g.fillStyle = 'rgba(150,126,86,0.10)';
        g.fillRect(x * 32, y * 32, 1, 32);
        g.fillRect(x * 32, y * 32, 32, 1);
      }
      if (r > 0.93) { g.fillStyle = 'rgba(150,196,224,0.35)'; g.fillRect(x * 32 + 12, y * 32 + 12, 3, 3); g.fillRect(x * 32 + 19, y * 32 + 12, 2, 2); }
    }
    /* 전체 위에 아주 옅은 얼룩 — 큰 판 느낌 */
    for (var k = 0; k < 26; k++) {
      var kx = P().hash(k, 3) * 256, ky = P().hash(k, 9) * 256;
      g.fillStyle = 'rgba(255,255,255,0.06)';
      g.beginPath(); g.ellipse(kx, ky, 12 + (k % 5) * 6, 5 + (k % 3) * 3, k * 0.4, 0, 7); g.fill();
    }
    return c;
  }
  /* 진주빛 대리석 — 이음새 없이 은은한 빛만 */
  function pearlPatch() {
    var c = P().make(256, 256), g = P().fit(c.getContext('2d'), false);
    g.fillStyle = '#e9eef8'; g.fillRect(0, 0, 256, 256);
    for (var y = 0; y < 8; y++) for (var x = 0; x < 8; x++) {
      var r = P().hash(x * 5 + 1, y * 7 + 3);
      g.fillStyle = ['#eef2fb', '#e6ecf7', '#f3f7ff', '#e2e9f5'][Math.floor(r * 4)];
      g.fillRect(x * 32, y * 32, 32, 32);
      var vg = g.createLinearGradient(x * 32, y * 32, x * 32, y * 32 + 32);
      vg.addColorStop(0, 'rgba(255,255,255,0.22)');
      vg.addColorStop(1, 'rgba(120,150,200,0.07)');
      g.fillStyle = vg; g.fillRect(x * 32, y * 32, 32, 32);
      if (r > 0.5) {
        var sx = x * 32 + 4 + P().hash(x, y) * 10, sy = y * 32 + 3;
        g.strokeStyle = 'rgba(180,200,232,0.14)'; g.lineWidth = 1;
        g.beginPath(); g.moveTo(sx, sy); g.bezierCurveTo(sx + 9, sy + 9, sx - 3, sy + 19, sx + 7, sy + 27); g.stroke();
      }
      /* 판 이음새는 은은한 빛 한 줄로만 */
      if (P().hash(x * 9, y * 3) > 0.6) {
        g.fillStyle = 'rgba(255,255,255,0.16)';
        g.fillRect(x * 32, y * 32, 32, 1);
      }
    }
    for (var k = 0; k < 30; k++) {
      var kx = P().hash(k, 5) * 256, ky = P().hash(k, 11) * 256;
      g.fillStyle = 'rgba(255,255,255,0.10)';
      g.beginPath(); g.ellipse(kx, ky, 10 + (k % 4) * 7, 4 + (k % 3) * 3, k * 0.5, 0, 7); g.fill();
    }
    return c;
  }
  function a2Tile(kind) {
    try {
      var a = A2(); if (!a) return null;
      var im = a.get('tile.' + kind);
      if (im && im.naturalWidth) return im;
      if (im && !im._s2hook) {
        im._s2hook = 1;
        im.addEventListener('load', function () { patchCache = {}; tileCache = {}; CACHE = {}; try { RG_TA.invalidate(); } catch (e) {} });
      }
    } catch (e) {}
    return null;
  }
  function groundPatch(kind) {
    if (patchCache[kind]) return patchCache[kind];
    var im = a2Tile(kind);
    if (!im) {
      if (kind === 'cobble') return cobblePatch();
      if (kind === 'marble') return marblePatch();
      if (kind === 'pearl') return pearlPatch();
      var im0 = tileImg(kind);
      return im0 ? null : null;
    }
    var N = 8, c = P().make(N * 32, N * 32), g = P().fit(c.getContext('2d'), false);
    for (var y = 0; y < N; y++) for (var x = 0; x < N; x++) {
      var r = P().hash(x, y);
      g.save();
      g.translate(x * 32 + 16, y * 32 + 16);
      var rot = (Math.floor(r * 4) % 4) * Math.PI / 2, flip = r > 0.6;
      g.rotate(rot); if (flip) g.scale(-1, 1);
      g.globalAlpha = 0.94 + (r - 0.5) * 0.10;
      g.drawImage(im, -16, -16);
      g.restore();
    }
    patchCache[kind] = c;
    return c;
  }
  function tile(g, kind, x, y, v) {
    var pa = groundPatch(kind);
    if (pa) {
      var sx = ((x * 32) % 256 + 256) % 256, sy = ((y * 32) % 256 + 256) % 256;
      g.drawImage(pa, sx, sy, 32, 32, x * T, y * T, T, T);
    } else tileOld(g, kind, x, y, v);
  }
  function prop(key, v) {
    try { var a = A2(); if (a) { var im = a.get('prop.' + key); if (im && im.naturalWidth) return im; } } catch (e) {}
    return null;
  }
  function bld(key) {
    try { var a = A2(); if (a) { var im = a.get('bld.' + key); if (im && im.naturalWidth) return im; } } catch (e) {}
    var p = P();
    return p.building ? p.building(key) : null;
  }
  function drawProp(g, key, cx, by, scale) {
    var im = prop(key); if (!im) return false;
    var s = scale || 1;
    g.drawImage(im, Math.round(cx - im.width * s / 2), Math.round(by - im.height * s), Math.round(im.width * s), Math.round(im.height * s));
    return true;
  }

  /* ---------- 공통 배경 ---------- */
  var CACHE = {};
  function season() {
    var s = S(); var m = s ? s.month : 4;
    return (m >= 11 || m <= 2) ? 'w' : (m >= 9 ? 'a' : (m >= 6 ? 's' : 'p'));
  }
  function nightOn() { try { return !!(window.RG_NIGHT && RG_NIGHT.on()); } catch (e) { return false; } }

  function paintBase(g, gw, gh, kind) {
    for (var y = 0; y < gh; y++) for (var x = 0; x < gw; x++) {
      tile(g, kind, x, y, Math.floor(P().hash(x, y) * 3));
    }
  }
  function pave(g, x0, y0, w, h, kind) {
    for (var y = y0; y < y0 + h; y++) for (var x = x0; x < x0 + w; x++) tile(g, kind, x, y, Math.floor(P().hash(x, y) * 3));
  }
  /* 잔디↔길 경계를 부드럽게: 길 가장자리에 잔디 조각·작은 돌·꽃 */
  function softEdge(g, x0, y0, w, h, kind) {
    var p = P();
    for (var x = x0; x < x0 + w; x++) {
      for (var yy = 0; yy < 2; yy++) {
        var ry = yy ? y0 + h - 1 : y0, off = Math.floor(p.hash(x, yy + 40) * 10);
        for (var i = 0; i < 3; i++) {
          var px = x * T + (i * 11 + off) % 30, py = ry * T + (yy ? 26 : 2) + (i % 2) * 3;
          g.fillStyle = yy ? 'rgba(70,120,58,0.30)' : 'rgba(210,222,180,0.22)';
          g.fillRect(px, py, 4, 2);
        }
      }
    }
    for (var y = y0; y < y0 + h; y++) {
      for (var xx = 0; xx < 2; xx++) {
        var rx = xx ? x0 + w - 1 : x0, off2 = Math.floor(p.hash(y, xx + 70) * 10);
        for (var k = 0; k < 3; k++) {
          var px2 = rx * T + (xx ? 26 : 2) + (k % 2) * 3, py2 = y * T + (k * 10 + off2) % 30;
          g.fillStyle = xx ? 'rgba(70,120,58,0.30)' : 'rgba(210,222,180,0.22)';
          g.fillRect(px2, py2, 3, 4);
        }
      }
    }
  }
  /* 큰 광장의 경계를 타일 격자처럼 보이지 않게 다듬는다.
     - 길이 들쭉날쭉한 연석(곳곳이 끊어져 길이 이어진다)
     - 안쪽은 먼지·모래가 번지고, 바깥은 잔디·이끼·작은 돌이 흩어진다
     opts: { curb:false } 면 연석 없이 가장자리 블렌딩만, gaps: ['top:17-23', ...] */
  function plazaEdge(g, x0, y0, w, h, opts) {
    opts = opts || {};
    var p = P();
    var L = x0 * T, Tp = y0 * T, R = (x0 + w) * T, Bo = (y0 + h) * T;
    var gaps = opts.gaps || [];
    function inGap(side, t0, t1) {
      for (var i = 0; i < gaps.length; i++) {
        var gsp = String(gaps[i]).split(':');
        if (gsp[0] !== side) continue;
        var r = gsp[1].split('-');
        var a = Number(r[0]) * T, b = Number(r[1] + 1) * T;
        if (t1 > a && t0 < b) return true;
      }
      return false;
    }
    function run(side, ax, ay, len) {
      var i = 0;
      while (i < len) {
        var hs = p.hash(Math.round(ax + i * 0.37), Math.round(ay + i * 0.11));
        var seg = 6 + Math.floor(hs * 9);
        var segl = Math.min(seg, len - i);
        if (!inGap(side, (side === 'top' || side === 'bottom') ? ax + i : ay + i,
                        (side === 'top' || side === 'bottom') ? ax + i + segl : ay + i + segl)) {
          g.fillStyle = hs > 0.62 ? 'rgba(214,204,180,0.96)' : (hs > 0.3 ? 'rgba(192,182,158,0.96)' : 'rgba(170,160,138,0.96)');
          if (side === 'top') g.fillRect(ax + i, ay, segl, 3);
          else if (side === 'bottom') g.fillRect(ax + i, ay, segl, 3);
          else g.fillRect(ax, ay + i, 3, segl);
          g.fillStyle = 'rgba(72,58,38,0.30)';
          if (side === 'top' || side === 'bottom') g.fillRect(ax + i + segl - 1, ay, 1, 3);
          else g.fillRect(ax, ay + i + segl - 1, 3, 1);
        }
        i += seg + (hs > 0.82 ? 5 : 0);
      }
    }
    if (opts.curb !== false) {
      run('top', L + 6, Tp - 3, R - L - 12);
      run('bottom', L + 6, Bo, R - L - 12);
      run('left', L - 3, Tp + 6, Bo - Tp - 12);
      run('right', R, Tp + 6, Bo - Tp - 12);
    }
    /* 안쪽 가장자리로 번지는 먼지·모래 (5px, 위로 갈수록 옅게) */
    for (var b = 0; b < 5; b++) {
      g.fillStyle = 'rgba(208,192,154,' + (0.13 - b * 0.022).toFixed(3) + ')';
      g.fillRect(L, Tp + b, R - L, 1); g.fillRect(L, Bo - 1 - b, R - L, 1);
      g.fillRect(L + b, Tp, 1, Bo - Tp); g.fillRect(R - 1 - b, Tp, 1, Bo - Tp);
    }
    /* 경계를 넘나드는 풀포기 — 직선을 끊어 준다 (돌 틈으로 자란 잡초) */
    for (var t3 = 0; t3 < 54; t3++) {
      var hh = p.hash(t3, 131), vv = p.hash(t3, 173);
      var side3 = Math.floor(hh * 4);
      var along = Math.floor(vv * 10);
      var gx2, gy2;
      if (side3 === 0) { gx2 = L + along; gy2 = Tp - 1 - Math.floor(hh * 3); }
      else if (side3 === 1) { gx2 = L + along; gy2 = Bo + Math.floor(hh * 3) - 1; }
      else if (side3 === 2) { gx2 = L - 1 - Math.floor(hh * 3); gy2 = Tp + along; }
      else { gx2 = R + Math.floor(hh * 3) - 1; gy2 = Tp + along; }
      var gcol = hh > 0.5 ? 'rgba(78,124,58,0.9)' : 'rgba(104,150,74,0.85)';
      g.fillStyle = gcol;
      g.fillRect(gx2, gy2, 2, 1);
      g.fillRect(gx2 + (hh > 0.5 ? 0 : 1), gy2 - 1, 1, 1);
    }
    /* 네 모서리는 떨어져 나간 돌처럼 다듬어 직각 느낌을 줄인다 */
    [[L, Tp, 1, 1], [R, Tp, -1, 1], [L, Bo, 1, -1], [R, Bo, -1, -1]].forEach(function (c) {
      for (var q = 0; q < 9; q++) {
        var qh = p.hash(q + 7, Math.round(c[0] + c[1]));
        var qx = c[0] + c[2] * (1 + Math.floor(qh * 6));
        var qy = c[1] + c[3] * (1 + Math.floor(p.hash(q, 31) * 6));
        g.fillStyle = qh > 0.5 ? 'rgba(196,188,160,0.75)' : 'rgba(120,150,96,0.7)';
        g.fillRect(qx, qy, 1 + (q % 2), 1);
      }
    });
    /* 네 모서리는 풀이 파고든 것처럼 깎아 직각을 없앤다 (바깥 잔디 색을 그대로 샘플) */
    (function () {
      var r = 8;
      /* 잔디 색은 한 번만 읽어 네 모서리에 함께 쓴다 (캔버스 readback 경고 줄이기) */
      var grassCol = null;
      try {
        var dG = g.getImageData(Math.max(0, Math.min(g.canvas.width - 1, L - (r + 5))),
          Math.max(0, Math.min(g.canvas.height - 1, Bo + (r + 5))), 1, 1).data;
        grassCol = 'rgb(' + dG[0] + ',' + dG[1] + ',' + dG[2] + ')';
      } catch (eG) { grassCol = 'rgb(104,140,72)'; }
      [[L, Tp, 1, 1], [R, Tp, -1, 1], [L, Bo, 1, -1], [R, Bo, -1, -1]].forEach(function (c) {
        var col = grassCol;
        for (var yy2 = 0; yy2 < r; yy2++) {
          for (var xx2 = 0; xx2 < r; xx2++) {
            var ddx = r - xx2, ddy = r - yy2;
            if (Math.sqrt(ddx * ddx + ddy * ddy) <= r - 1) continue;
            if (p.hash(xx2 + Math.round(c[0]), yy2 + Math.round(c[1])) < 0.12) continue; /* 픽셀 단위로 거칠게 */
            g.fillStyle = col;
            g.fillRect(c[0] + c[2] * xx2, c[1] + c[3] * yy2, 1, 1);
          }
        }
        /* 깎인 퇴에 풀포기 몇 앞 */
        for (var q2 = 0; q2 < 6; q2++) {
          var qh2 = p.hash(q2 + 3, Math.round(c[0] + c[1]));
          g.fillStyle = qh2 > 0.5 ? 'rgba(78,124,58,0.9)' : 'rgba(110,156,78,0.85)';
          g.fillRect(c[0] + c[2] * (1 + Math.floor(qh2 * 5)), c[1] + c[3] * (1 + Math.floor(qh2 * 5)), 2, 1);
        }
      });
    })();
    /* 바깥으로 흩어지는 잔디·이끼·작은 돌 — 타일 경계와 무관하게 픽셀 단위 */
    for (var i2 = 0; i2 < 260; i2++) {
      var hx = p.hash(i2, 77), hy = p.hash(i2, 91);
      var side2 = Math.floor(hx * 4), off = 2 + Math.floor(hy * 8);
      var tx2, ty2;
      if (side2 === 0) { tx2 = L + Math.floor(hy * (R - L)); ty2 = Tp - off; }
      else if (side2 === 1) { tx2 = L + Math.floor(hy * (R - L)); ty2 = Bo + off - 1; }
      else if (side2 === 2) { tx2 = L - off; ty2 = Tp + Math.floor(hy * (Bo - Tp)); }
      else { tx2 = R + off - 1; ty2 = Tp + Math.floor(hy * (Bo - Tp)); }
      g.fillStyle = hy > 0.74 ? 'rgba(58,102,46,0.55)' : (hy > 0.42 ? 'rgba(88,132,66,0.42)' : 'rgba(198,190,162,0.48)');
      g.fillRect(tx2, ty2, 1 + (i2 % 2), 1 + (i2 % 3 === 0 ? 1 : 0));
    }
  }
  function flowers(g, tx, ty, r) {
    var p = P();
    for (var i = 0; i < r * 6; i++) {
      var x = tx * T + Math.floor(p.hash(tx + i, ty + 3) * 30);
      var y = ty * T + Math.floor(p.hash(tx + 7, ty + i) * 30);
      var col = ['#e88aa8', '#f7c6d6', '#f2d06a', '#b48ae0', '#fff2c0', '#8fd0ff'][Math.floor(p.hash(i, tx * 3) * 6)];
      p.px(g, x, y, col); p.px(g, x + 1, y, col); p.px(g, x, y + 1, 'rgba(60,120,50,0.85)');
    }
  }

  /* ---------- 별빛 왕도 ---------- */
  function byeolbitBg(g, gw, gh) {
    var p = P();
    paintBase(g, gw, gh, 'meadow');
    /* 잔디 변주 — 꽃은 드문드문 뭉쳐서 */
    for (var i = 0; i < 26; i++) {
      var x = Math.floor(p.hash(i, 11) * gw), y = Math.floor(p.hash(i, 23) * gh);
      if (x > 14 && x < 25 && y > 5 && y < 17) continue;
      flowers(g, x, y, 1);
    }
    /* --- 왕성·신전 지구: 대리석 모자이크 --- */
    pave(g, 15, 6, 10, 11, 'marble');           /* 광장 */
    pave(g, 6, 4, 6, 4, 'shrine');               /* 신전 앞마당 */
    pave(g, 26, 4, 7, 4, 'shrine');              /* 학당 앞 */
    pave(g, 17, 1, 6, 5, 'marble');              /* 왕성 진입로 */
    /* 광장 중앙 별빛 모자이크 — 분수를 감싸는 큰 별 문양 */
    (function () {
      var cx = 19.9 * T, cy = 12.2 * T;
      for (var band = 0; band < 2; band++) {
        var rrB = T * (4.05 + band * 0.34);
        for (var ring = 0; ring < 120; ring++) {
          var a = ring / 120 * Math.PI * 2;
          g.fillStyle = (ring + band) % 3 ? 'rgba(250,232,164,0.98)' : 'rgba(126,196,232,0.98)';
          g.fillRect(cx + Math.cos(a) * rrB - 3, cy + Math.sin(a) * rrB * 0.86 - 3, 7, 7);
        }
      }
      for (var ring2 = 0; ring2 < 90; ring2++) {
        var a2 = ring2 / 90 * Math.PI * 2;
        var rr2 = T * 3.35;
        g.fillStyle = 'rgba(120,90,50,0.55)';
        g.fillRect(cx + Math.cos(a2) * rr2 - 1, cy + Math.sin(a2) * rr2 * 0.86 - 1, 3, 3);
      }
      /* 8각 별 광선 */
      for (var k = 0; k < 8; k++) {
        var ang = k / 8 * Math.PI * 2 + Math.PI / 8;
        for (var d = 0; d < 10; d++) {
          var rr3 = T * (4.2 + d / 10 * 1.5);
          var px = cx + Math.cos(ang) * rr3, py = cy + Math.sin(ang) * rr3 * 0.86;
          g.fillStyle = d % 2 ? 'rgba(246,230,170,0.9)' : 'rgba(150,210,238,0.9)';
          g.fillRect(px - 2, py - 2, 4, 4);
        }
      }
      g.fillStyle = 'rgba(255,250,220,0.9)';
      g.beginPath(); g.arc(cx, cy - T * 0.1, 6, 0, 7); g.fill();
    })();
    /* 광장 가장자리 — 연석과 흙·풀 블렌딩으로 격자 티를 지운다
       (왕성 진입로·동서 대로가 닿는 곳은 연석을 끊어 길이 이어지게) */
    plazaEdge(g, 15, 6, 10, 11, { gaps: ['top:17-22', 'left:12-13', 'right:12-13'] });
    /* --- 상점·공방 지구: 코블스톤 --- */
    pave(g, 1, 13, 13, 7, 'cobble');
    pave(g, 25, 13, 13, 7, 'cobble');
    pave(g, 12, 12, 3, 2, 'cobble');             /* 동서 대로 (광장 양옆) */
    pave(g, 25, 12, 3, 2, 'cobble');
    pave(g, 18, 12, 3, 2, 'marble');
    /* --- 주거 지구: 정원 오솔길 --- */
    pave(g, 8, 20, 5, 5, 'gravel');
    pave(g, 15, 20, 6, 5, 'gravel');
    pave(g, 26, 20, 6, 5, 'gravel');
    pave(g, 5, 23, 30, 3, 'gravel');
    /* --- 운하 (y=20~21) : 다리 자리는 물을 남겨 두고 위에 아치 --- */
    for (var cy = 20; cy <= 21; cy++) for (var cx = 6; cx <= 31; cx++) {
      tile(g, 'water', cx, cy, Math.floor(p.hash(cx, cy) * 3));
      g.fillStyle = 'rgba(40,120,150,0.28)'; g.fillRect(cx * T, cy * T, T, T);
      g.fillStyle = 'rgba(190,235,245,0.10)'; g.fillRect(cx * T, cy * T + 4 + (cx % 3) * 4, T * 0.5, 2);
    }
    /* 운하 석축 */
    g.fillStyle = 'rgba(180,170,150,0.9)';
    g.fillRect(6 * T, 20 * T - 4, 26 * T, 5); g.fillRect(6 * T, 22 * T - 1, 26 * T, 5);
    for (var bx = 6; bx <= 31; bx++) {
      g.fillStyle = bx % 2 ? 'rgba(120,112,100,0.55)' : 'rgba(96,90,80,0.5)';
      g.fillRect(bx * T, 20 * T - 7, 30, 3);
      g.fillRect(bx * T, 22 * T - 2, 30, 3);
    }
    /* 수련잎 · 갈대 */
    for (var li = 0; li < 5; li++) {
      var lx = 7 + li * 5, ly = 20 + (li % 2);
      drawProp(g, 'lily', lx * T + 16, ly * T + 26, 0.85);
    }
    drawProp(g, 'reeds', 6 * T + 10, 21 * T + 30, 0.9);
    drawProp(g, 'reeds', 30 * T + 20, 21 * T + 30, 0.9);
    drawProp(g, 'reeds', 31 * T + 12, 20 * T + 30, 0.8);
    /* 운하 아치 돌다리 (길이 지나는 3곳) */
    [[10, 11], [16, 17], [28, 29]].forEach(function (bx) {
      drawProp(g, 'bridge', (bx[0] + 1) * T, 21 * T + 30, 1.0);
    });
    /* 물레방아 (운하 서쪽) */
    drawProp(g, 'mill', 5 * T + 4, 22 * T + 34, 1.0);
    /* 부두/연못 (북동) — 물빛 호수와 나무 부두 */
    for (var py = 1; py < 7; py++) for (var px2 = 31; px2 < 39; px2++) {
      var dd = Math.pow((px2 - 34.9) / 3.1, 2) + Math.pow((py - 3.6) / 2.3, 2);
      if (dd < 1) {
        tile(g, 'water', px2, py, Math.floor(p.hash(px2, py) * 3));
        g.fillStyle = 'rgba(150,220,240,0.10)'; g.fillRect(px2 * T, py * T, T, T);
        if (py % 2 === 0) { g.fillStyle = 'rgba(230,250,255,0.16)'; g.fillRect(px2 * T + 4, py * T + 10 + (px2 % 3) * 4, 18, 2); }
      } else if (dd < 1.55) {
        /* 물가 모래 · 자갈 */
        if (tileImg('sand')) tile(g, 'sand', px2, py, px2 % 3);
        else tile(g, 'gravel', px2, py, 1);
      }
    }
    /* 물가 돌 */
    for (var ri = 0; ri < 26; ri++) {
      var ra = ri / 26 * Math.PI * 2;
      var rx3 = 34.9 + Math.cos(ra) * 3.0, ry3 = 3.6 + Math.sin(ra) * 2.2;
      g.fillStyle = 'rgba(140,134,120,0.95)';
      g.beginPath(); g.ellipse(rx3 * T, ry3 * T + 10, 7, 4, 0, 0, 7); g.fill();
      g.fillStyle = 'rgba(200,196,182,0.9)';
      g.beginPath(); g.ellipse(rx3 * T - 1, ry3 * T + 8, 4, 2, 0, 0, 7); g.fill();
    }
    /* 나무 부두: x33~34, y3~7 */
    for (var dyy = 0; dyy < 5; dyy++) for (var dxx = 0; dxx < 2; dxx++) {
      var bx0 = (33 + dxx) * T, by0 = (3 + dyy) * T;
      g.fillStyle = dyy % 2 ? '#8a5f36' : '#96693c'; g.fillRect(bx0, by0, T, T);
      g.fillStyle = 'rgba(210,168,110,0.55)'; g.fillRect(bx0, by0, T, 3);
      g.fillStyle = 'rgba(74,48,26,0.55)'; g.fillRect(bx0, by0 + T - 3, T, 3);
      g.fillStyle = 'rgba(74,48,26,0.35)'; g.fillRect(bx0 + 15, by0, 2, T);
    }
    g.fillStyle = 'rgba(60,38,18,0.9)';
    [[33.1, 5.0], [35.0, 5.0], [33.1, 7.0], [35.0, 7.0]].forEach(function (pp) {
      g.fillRect(pp[0] * T, pp[1] * T, 5, 26);
    });
    /* 갈대 · 수련잎 */
    drawProp(g, 'lily', 32.6 * T, 2.6 * T + 26, 0.8);
    drawProp(g, 'lily', 36.6 * T, 4.6 * T + 26, 0.85);
    drawProp(g, 'reeds', 31.6 * T, 4.6 * T + 30, 0.9);
    drawProp(g, 'reeds', 37.8 * T, 2.8 * T + 30, 0.85);
    /* --- 뒷산 산책로 --- */
    var hill = [[4, 12], [4, 11], [3, 10], [3, 9], [2, 8], [2, 7], [3, 6], [3, 5], [3, 4]];
    hill.forEach(function (hpt, hi) {
      for (var hy = -1; hy <= 1; hy++) for (var hx = -1; hx <= 1; hx++) {
        if (Math.abs(hx) + Math.abs(hy) > 1) continue;
        var tx2 = hpt[0] + hx, ty2 = hpt[1] + hy;
        if (tx2 < 1 || ty2 < 1 || tx2 >= gw || ty2 >= gh) continue;
        tile(g, hi > 4 ? 'shrine' : 'gravel', tx2, ty2, hi % 3);
      }
    });
    /* --- 텃밭 6칸 --- */
    for (var gy = 22; gy <= 24; gy++) for (var gx = 2; gx <= 7; gx++) {
      tile(g, 'gravel', gx, gy, (gx + gy) % 3);
      g.fillStyle = 'rgba(64,42,24,0.55)';
      g.fillRect(gx * T + 2, gy * T + 3, 28, 26);
      g.fillStyle = 'rgba(92,62,34,0.7)';
      for (var f2 = 0; f2 < 3; f2++) g.fillRect(gx * T + 3, gy * T + 8 + f2 * 8, 26, 3);
      g.fillStyle = 'rgba(44,28,16,0.5)';
      for (var f3 = 0; f3 < 3; f3++) g.fillRect(gx * T + 4, gy * T + 11 + f3 * 8, 24, 2);
    }
    /* 텃밭 울타리 */
    g.fillStyle = 'rgba(120,88,52,0.9)';
    for (var fx = 1; fx <= 7; fx++) g.fillRect(fx * T + 4, 25 * T + 6, T - 8, 4);
    for (var fy = 21; fy <= 25; fy++) { g.fillRect(7 * T + 24, fy * T + 6, 4, 8); }
    /* --- 건물 뒤 나무 숲 --- */
    var trees = [[1, 3], [6, 2], [13, 2], [25, 2], [33, 1], [38, 4], [1, 8], [38, 8], [1, 12], [38, 12],
      [12, 19], [24, 19], [0, 18], [39, 18], [12, 26], [25, 26], [32, 26], [1, 26], [38, 24]];
    trees.forEach(function (t) {
      drawProp(g, 'tree', t[0] * T + 16, t[1] * T + 34, 0.92);
      drawProp(g, 'tree', t[0] * T + 16, t[1] * T + 40, 0.92);
    });
    /* 꽃덤불·작은 돌 */
    for (var b2 = 0; b2 < 18; b2++) {
      var fx4 = 1 + Math.floor(p.hash(b2, 5) * (gw - 2)), fy4 = 2 + Math.floor(p.hash(b2, 9) * (gh - 4));
      if (fx4 > 1 && fx4 < 9 && fy4 > 20 && fy4 < 26) continue;
      if (fx4 > 14 && fx4 < 25 && fy4 > 5 && fy4 < 17) continue;
      flowers(g, fx4, fy4, 2);
    }
    /* 성문 · 축제 부스 · 지하 문은 drawTown 에서 픽셀아트 소품으로 그린다 */
    /* --- 왕성 진입로 레드 카펫 + 깃발 기둥 --- */
    for (var cy2 = 6; cy2 <= 10; cy2++) {
      g.fillStyle = cy2 % 2 ? 'rgba(146,32,52,0.95)' : 'rgba(168,40,60,0.95)';
      g.fillRect(19 * T + 2, cy2 * T, T - 4, T);
      g.fillStyle = 'rgba(240,206,120,0.65)';
      g.fillRect(19 * T + 2, cy2 * T, 2, T); g.fillRect(20 * T - 4, cy2 * T, 2, T);
      g.fillStyle = 'rgba(255,226,150,0.22)';
      g.fillRect(19 * T + 5, cy2 * T + 6, T - 10, 2);
    }
    drawProp(g, 'flowerarch', 19.5 * T, 7 * T + 26, 0.9);
    [7, 9].forEach(function (yy2) {
      drawProp(g, 'banner', 17.2 * T, yy2 * T + 30, 0.85);
      drawProp(g, 'banner', 22.2 * T, yy2 * T + 30, 0.85);
    });
    [6, 10].forEach(function (yy3) {
      drawProp(g, 'lantern', 17.3 * T, yy3 * T + 30, 0.9);
      drawProp(g, 'lantern', 22.4 * T, yy3 * T + 30, 0.9);
    });
    /* 2단 분수 */
    drawProp(g, 'fountain2', 19.9 * T, 13.45 * T, 1.0);
    /* --- 상점가 노점·석등 --- */
    drawProp(g, 'stall', 12.5 * T, 14 * T + 30, 0.95);
    drawProp(g, 'stall', 24.5 * T, 14 * T + 30, 0.95);
    drawProp(g, 'crates', 1.6 * T, 14.4 * T + 26, 0.9);
    drawProp(g, 'crates', 12.4 * T, 18.6 * T + 26, 0.9);
    [[8, 13], [13, 13], [25, 13], [30, 13], [8, 19], [31, 19]].forEach(function (l2) {
      drawProp(g, 'lantern', l2[0] * T + 16, l2[1] * T + 30, 0.9);
    });
    /* --- 마탑 앞 룬 마법진 + 부유 수정 --- */
    drawProp(g, 'rune', 4.5 * T, 13.6 * T, 1.0);
    drawProp(g, 'crystal', 6.4 * T, 10.4 * T + 24, 0.8);
    drawProp(g, 'crystal', 1.6 * T, 9.4 * T + 24, 0.7);
    /* --- 주거 지구 우물·우체통·화단 --- */
    drawProp(g, 'well', 14.2 * T, 25.2 * T + 30, 0.95);
    drawProp(g, 'mailbox', 22.6 * T, 22.4 * T + 26, 1.0);
    drawProp(g, 'flowerarch', 30.5 * T, 23.2 * T + 26, 0.8);
    [[9, 20], [10, 20], [16, 20], [27, 20], [28, 20]].forEach(function (b3) { flowers(g, b3[0], b3[1], 2); });
  }

  /* ---------- 항구 마을 ---------- */
  var PORT_GW = 40, PORT_GH = 27, PORT_PORT_SOLID = [];
  function portBg(g, gw, gh) {
    var p = P();
    /* 바다: 남쪽 + 동쪽 — 나머지는 항구 석조 광장과 나무 판자 부두 */
    paintBase(g, gw, gh, 'cobble');
    for (var y = 0; y < gh; y++) for (var x = 0; x < gw; x++) {
      var sea = (y >= 19 && !(x >= 24 && x <= 31 && y >= 19 && y <= 22)) || (x >= 36);
      if (y >= 22) sea = true;
      if (y >= 19 && y <= 22 && x >= 24 && x <= 31) sea = false;
      if (sea) {
        tile(g, 'water', x, y, Math.floor(p.hash(x, y) * 3));
        g.fillStyle = 'rgba(8,46,74,0.20)'; g.fillRect(x * T, y * T, T, T);
      }
    }
    /* 모래사장 (y16~18) */
    for (var sx = 0; sx < gw; sx++) for (var sy = 16; sy <= 18; sy++) {
      if (tileImg('sand')) tile(g, 'sand', sx, sy, Math.floor(p.hash(sx, sy) * 3));
      else tile(g, 'gravel', sx, sy, 1);
    }
    /* 잔디 ↔ 모래 경계 물결 */
    for (var ex = 0; ex < gw; ex++) {
      g.fillStyle = 'rgba(226,206,150,0.5)';
      g.fillRect(ex * T, 16 * T, T, 3 + Math.floor(p.hash(ex, 3) * 5));
    }
    /* 젖은 모래 */
    for (var wx2 = 0; wx2 < gw; wx2++) {
      if (wx2 >= 24 && wx2 <= 31) continue;
      g.fillStyle = 'rgba(198,176,132,0.55)';
      g.fillRect(wx2 * T, 18 * T, T, T);
    }
    /* 해안선 거품 */
    for (var fx = 0; fx < gw; fx++) {
      if (fx >= 24 && fx <= 31) continue;
      g.fillStyle = 'rgba(226,244,255,0.55)';
      g.fillRect(fx * T, 19 * T - 2, T, 3);
      g.fillStyle = 'rgba(255,255,255,0.25)';
      g.fillRect(fx * T, 19 * T + 2, T, 2);
    }
    /* 마을 길: 자갈·코블스톤 거리 */
    pave(g, 1, 10, 34, 3, 'cobble');
    pave(g, 5, 6, 2, 5, 'cobble');
    pave(g, 12, 6, 2, 5, 'cobble');
    pave(g, 18, 6, 2, 4, 'cobble');
    pave(g, 25, 6, 2, 5, 'cobble');
    pave(g, 33, 6, 2, 5, 'cobble');
    pave(g, 17, 12, 8, 4, 'cobble');
    pave(g, 17, 14, 2, 3, 'cobble');
    pave(g, 23, 14, 2, 3, 'cobble');
    pave(g, 5, 9, 2, 2, 'cobble');
    pave(g, 25, 9, 2, 2, 'cobble');
    softEdge(g, 1, 10, 34, 3, 'cobble');
    /* 중앙 광장 — 길과 이어지는 곳이 많아 연석 없이 가장자리만 번지게 */
    plazaEdge(g, 17, 12, 8, 4, { curb: false });
    /* 부두 (y19~22, x24~31) — 나무 데크만 */
    for (var py = 19; py <= 22; py++) for (var px = 24; px <= 31; px++) {
      var woodCol = (px + py) % 2 ? '#a97a48' : '#9c6f3f';
      g.fillStyle = woodCol; g.fillRect(px * T, py * T, T, T);
      g.fillStyle = 'rgba(214,172,116,0.55)'; g.fillRect(px * T, py * T + 1, T, 3);
      g.fillStyle = 'rgba(86,56,28,0.55)'; g.fillRect(px * T, py * T + T - 3, T, 3);
      g.fillStyle = 'rgba(96,64,32,0.35)';
      g.fillRect(px * T + 8, py * T, 1, T); g.fillRect(px * T + 22, py * T, 1, T);
      g.fillStyle = 'rgba(70,46,24,0.5)';
      g.fillRect(px * T + 3, py * T + 9, 2, 2); g.fillRect(px * T + 26, py * T + 20, 2, 2);
    }
    /* 부두 기둥 */
    for (var px3 = 24; px3 <= 32; px3 += 2) {
      g.fillStyle = 'rgba(70,44,22,0.9)';
      g.fillRect(px3 * T, 21 * T + 20, 6, 24);
      g.fillStyle = 'rgba(30,18,8,0.5)';
      g.fillRect(px3 * T + 4, 21 * T + 20, 2, 24);
    }
    /* 갈매기 · 닻 · 밧줄 */
    drawProp(g, 'boat', 27.5 * T, 22.2 * T + 26, 1.1);
    drawProp(g, 'crates', 24.6 * T, 20.2 * T + 26, 0.95);
    drawProp(g, 'crates', 31.4 * T, 21.4 * T + 26, 0.9);
    drawProp(g, 'reeds', 22.6 * T, 18.4 * T + 28, 0.7);
    drawProp(g, 'reeds', 33.2 * T, 18.2 * T + 28, 0.8);
    /* 바다 위 작은 배들 */
    drawProp(g, 'boat', 35.2 * T, 12.4 * T + 26, 1.0);
    drawProp(g, 'boat', 37.6 * T, 20.4 * T + 26, 1.0);
    /* 등대 (동쪽 바위 위) */
    /* 건물 뒤 나무·야자수 대신 소나무 */
    var trees = [[1, 2], [4, 2], [34, 2], [38, 3], [1, 6], [38, 6], [1, 14], [37, 14], [0, 16], [39, 17], [2, 18], [34, 16]];
    trees.forEach(function (t) {
      if (t[0] > 0 && t[0] < gw - 1) drawProp(g, 'tree', t[0] * T + 16, t[1] * T + 36, 0.9);
    });
    /* 등불·통·그물 */
    [[13, 9], [24, 9], [8, 15], [26, 15], [33, 10]].forEach(function (l) {
      drawProp(g, 'lantern', l[0] * T + 16, l[1] * T + 30, 0.9);
    });
    drawProp(g, 'well', 13.2 * T, 15.4 * T + 28, 0.85);
    drawProp(g, 'stall', 8.5 * T, 12.2 * T + 28, 0.9);
    drawProp(g, 'stall', 31.5 * T, 12.2 * T + 28, 0.9);
    /* 조개·소라 */
    for (var i = 0; i < 26; i++) {
      var cx = Math.floor(p.hash(i, 4) * gw), cy = 16 + Math.floor(p.hash(i, 8) * 3);
      if (tileImg('sand')) {
        g.fillStyle = i % 3 ? 'rgba(255,240,230,0.85)' : 'rgba(244,196,190,0.9)';
        g.fillRect(cx * T + 8 + (i % 5) * 4, cy * T + 10 + (i % 4) * 5, 3, 2);
      }
    }
    /* 별채 텃밭 6칸 */
    var soil = function (x0, y0, n) {
      for (var i = 0; i < n; i++) {
        tile(g, 'gravel', x0 + i, y0, i % 3);
        g.fillStyle = 'rgba(64,42,24,0.55)'; g.fillRect((x0 + i) * T + 2, y0 * T + 3, 28, 26);
        g.fillStyle = 'rgba(92,62,34,0.7)';
        for (var f = 0; f < 3; f++) g.fillRect((x0 + i) * T + 3, y0 * T + 8 + f * 8, 26, 3);
        g.fillStyle = 'rgba(44,28,16,0.5)';
        for (var f3 = 0; f3 < 3; f3++) g.fillRect((x0 + i) * T + 4, y0 * T + 11 + f3 * 8, 24, 2);
      }
      g.fillStyle = 'rgba(120,88,52,0.85)';
      for (var i2 = 0; i2 < n; i2++) g.fillRect((x0 + i2) * T + 4, y0 * T + 30, T - 8, 3);
    };
    soil(2, 13, 6);
    /* 꽃 */
    for (var b2 = 0; b2 < 26; b2++) flowers(g, 1 + Math.floor(p.hash(b2, 6) * (gw - 2)), 1 + Math.floor(p.hash(b2, 12) * 14), 1);
  }

  /* ---------- 온천 마을 ---------- */
  function onsenBg(g, gw, gh) {
    var p = P();
    paintBase(g, gw, gh, 'shrine');
    /* 돌계단·마당 */
    pave(g, 3, 3, 8, 6, 'shrine');
    pave(g, 14, 2, 7, 5, 'shrine');
    pave(g, 26, 3, 9, 6, 'shrine');
    pave(g, 3, 11, 34, 3, 'shrine');
    pave(g, 18, 2, 3, 10, 'shrine');
    pave(g, 8, 8, 3, 5, 'gravel');
    pave(g, 28, 8, 3, 5, 'gravel');
    pave(g, 35, 8, 2, 5, 'gravel');
    pave(g, 12, 13, 16, 2, 'gravel');
    pave(g, 9, 14, 3, 4, 'shrine');
    pave(g, 26, 14, 3, 4, 'shrine');
    pave(g, 17, 13, 6, 2, 'shrine');
    softEdge(g, 3, 11, 34, 3, 'gravel');
    /* 노천 온천 연못 (남서) */
    for (var y = 16; y <= 22; y++) for (var x = 3; x <= 10; x++) {
      if (Math.pow((x - 6.5) / 4.0, 2) + Math.pow((y - 19) / 3.2, 2) < 1) {
        tile(g, 'water', x, y, Math.floor(p.hash(x, y) * 3));
        g.fillStyle = 'rgba(200,236,240,0.20)'; g.fillRect(x * T, y * T, T, T);
      }
    }
    /* 온천 바위 테두리 */
    for (var ry = 15; ry <= 23; ry++) for (var rx = 2; rx <= 11; rx++) {
      var out = Math.pow((rx - 6.5) / 4.0, 2) + Math.pow((ry - 19) / 3.2, 2);
      if (out < 1.36 && out >= 1) {
        var rr2 = p.hash(rx, ry);
        if (rr2 > 0.42) drawProp(g, 'rock', rx * T + 16, ry * T + 30, 0.9 + rr2 * 0.2);
        else {
          g.fillStyle = 'rgba(150,142,128,0.9)';
          g.beginPath(); g.ellipse(rx * T + 16, ry * T + 24, 7, 4, 0, 0, 7); g.fill();
        }
      }
    }
    /* 온천 물가 자갈 둔덕 */
    for (var pr2 = 0; pr2 < 40; pr2++) {
      var pa2 = pr2 / 40 * Math.PI * 2;
      var px4 = 6.5 + Math.cos(pa2) * 3.75, py4 = 19 + Math.sin(pa2) * 3.0;
      g.fillStyle = pr2 % 2 ? 'rgba(196,186,168,0.9)' : 'rgba(168,158,142,0.9)';
      g.beginPath(); g.ellipse(px4 * T, py4 * T + 8, 5, 3, 0, 0, 7); g.fill();
    }
    /* 붉은 나무 다리 */
    for (var bx = 11; bx <= 15; bx++) {
      tile(g, 'gravel', bx, 19, bx % 2);
      g.fillStyle = 'rgba(150,54,44,0.9)'; g.fillRect(bx * T, 19 * T + 6, T, 7);
      g.fillStyle = 'rgba(190,84,66,0.9)'; g.fillRect(bx * T, 19 * T + 6, T, 3);
      g.fillStyle = 'rgba(120,40,32,0.8)'; g.fillRect(bx * T, 19 * T + 13, T, 2);
    }
    for (var rx2 = 11; rx2 <= 15; rx2 += 2) {
      g.fillStyle = 'rgba(120,40,32,0.9)'; g.fillRect(rx2 * T + 2, 19 * T + 15, 5, 18);
      g.fillStyle = 'rgba(150,54,44,0.9)'; g.fillRect(rx2 * T + 3, 19 * T + 15, 3, 18);
    }
    /* 대나무 숲 (북서) */
    for (var i = 0; i < 26; i++) {
      var bx2 = 1 + Math.floor(p.hash(i, 7) * 14), by2 = 1 + Math.floor(p.hash(i, 13) * 9);
      if (bx2 > 2 && bx2 < 12 && by2 > 2 && by2 < 10) continue;
      var h = 60 + Math.floor(p.hash(i, 3) * 26);
      g.fillStyle = '#5f8a3c'; g.fillRect(bx2 * T + 12 + (i % 3) * 4, by2 * T + 30 - h, 4, h);
      g.fillStyle = '#7fac52'; g.fillRect(bx2 * T + 12 + (i % 3) * 4, by2 * T + 30 - h, 2, h);
      for (var l = 0; l < 3; l++) {
        g.fillStyle = '#6f9a44';
        g.fillRect(bx2 * T + 4 + (i % 3) * 4, by2 * T + 20 - h + l * 12, 14, 4);
      }
    }
    /* 단풍나무·소나무 */
    var trees = [[1, 13], [36, 3], [38, 8], [1, 24], [35, 21], [24, 24], [13, 24], [30, 25], [38, 14], [2, 2]];
    trees.forEach(function (t) {
      drawProp(g, 'tree', t[0] * T + 16, t[1] * T + 36, 0.95);
      g.fillStyle = 'rgba(196,96,52,0.20)'; g.fillRect(t[0] * T - 4, t[1] * T - 40, 72, 60);
    });
    /* 석등 */
    [[7, 11], [12, 11], [23, 11], [32, 11], [16, 15], [25, 15], [9, 22], [26, 22]].forEach(function (l) {
      drawProp(g, 'lantern', l[0] * T + 16, l[1] * T + 30, 0.85);
    });
    /* 증기 구멍 (연출은 decorateOver) */
    /* 온천 달걀 바구니·약초 건조대 */
    drawProp(g, 'crates', 2.4 * T, 16.2 * T + 26, 0.9);
    drawProp(g, 'crates', 10.2 * T, 16.4 * T + 26, 0.9);
    drawProp(g, 'well', 33.2 * T, 15.2 * T + 28, 0.85);
    drawProp(g, 'stall', 33.4 * T, 13.2 * T + 28, 0.85);
    /* 별채 약초밭 6칸 */
    (function () {
      var x0 = 32, y0 = 11;
      for (var i = 0; i < 6; i++) {
        tile(g, 'gravel', x0 + i, y0, i % 3);
        g.fillStyle = 'rgba(58,40,26,0.55)'; g.fillRect((x0 + i) * T + 2, y0 * T + 3, 28, 26);
        g.fillStyle = 'rgba(86,60,36,0.7)';
        for (var f = 0; f < 3; f++) g.fillRect((x0 + i) * T + 3, y0 * T + 8 + f * 8, 26, 3);
      }
      g.fillStyle = 'rgba(120,88,52,0.85)';
      for (var i2 = 0; i2 < 6; i2++) g.fillRect((x0 + i2) * T + 4, y0 * T + 30, T - 8, 3);
    })();
    /* 꽃·풀 */
    for (var b3 = 0; b3 < 44; b3++) flowers(g, 1 + Math.floor(p.hash(b3, 9) * (gw - 2)), 1 + Math.floor(p.hash(b3, 17) * (gh - 2)), 1);
  }

  var SEA_ROCKS = [[3, 5], [7, 12], [21, 8], [18, 4], [5, 16], [23, 15], [12, 2], [16, 11]];
  function islandWater(x, y) {
    if (x < 3 || y < 2 || x > 40 || y > 33) return true;
    var d = Math.pow((x - 22) / 20.5, 2) + Math.pow((y - 18) / 14.5, 2);
    return d > 1.02;
  }
  var ISLAND = {
    trees: [[6, 8], [9, 20], [17, 6], [24, 9], [37, 12], [39, 20], [8, 27], [14, 6], [28, 20], [33, 18], [40, 6], [4, 15]],
    ruins: [[29, 12], [31, 12], [29, 16], [31, 16]],
    rocks: [[11, 9], [21, 25], [36, 30], [16, 20], [25, 6], [7, 13], [35, 6], [18, 30]],
    shrine: { x: 30, y: 14 }
  };
  /* ---------- 바다 ---------- */
  function seaBg(g, gw, gh) {
    var p = P();
    /* 깊이 띠 — 위(먼 바다)는 짙고, 아래(항구 앞)는 옅다 */
    for (var y = 0; y < gh; y++) {
      var dep = y / gh;
      for (var x = 0; x < gw; x++) {
        tile(g, 'water', x, y, Math.floor(p.hash(x, y) * 3));
        var r = p.hash(x * 3 + 1, y * 7 + 2);
        g.fillStyle = 'rgba(14,72,116,' + (0.34 - dep * 0.18 + r * 0.10).toFixed(3) + ')';
        g.fillRect(x * T, y * T, T, T);
        if (r > 0.86) {
          g.fillStyle = 'rgba(140,220,240,0.14)';
          g.fillRect(x * T + 4, y * T + 8, 12, 3);
          g.fillRect(x * T + 18, y * T + 20, 9, 2);
        }
      }
    }
    /* 16비트 파도 마루 — 물결 한 줄기씩 또렷하게 */
    for (var wy = 0; wy < gh; wy++) {
      for (var wx = 0; wx < gw; wx++) {
        var hh = p.hash(wx * 5 + 3, wy * 11 + 7);
        if (hh < 0.42) continue;
        var bx = wx * T + Math.floor(p.hash(wx, wy) * 10), by = wy * T + 8 + Math.floor(p.hash(wy, wx) * 16);
        var len = 8 + Math.floor(hh * 14);
        g.fillStyle = 'rgba(198,238,252,' + (0.16 + hh * 0.16).toFixed(2) + ')';
        g.fillRect(bx, by, len, 2);
        g.fillStyle = 'rgba(120,190,225,' + (0.10 + hh * 0.08).toFixed(2) + ')';
        g.fillRect(bx + 2, by + 3, Math.max(3, len - 5), 1);
        if (hh > 0.88) {
          g.fillStyle = 'rgba(255,255,255,0.30)';
          g.fillRect(bx + len - 3, by - 1, 2, 2);
        }
      }
    }
    /* 물빛 얼룩(카우스틱) */
    for (var c = 0; c < 40; c++) {
      var cxx = (c * 137) % (gw * T), cyy = (c * 89) % (gh * T);
      g.fillStyle = 'rgba(170,235,255,0.045)';
      g.beginPath(); g.ellipse(cxx, cyy, 18 + (c % 5) * 6, 5 + (c % 3) * 2, 0.4, 0, 7); g.fill();
    }
    /* 해초 · 산호 조각 */
    for (var k = 0; k < 22; k++) {
      var kx = (k * 197 + 40) % (gw * T), ky = (k * 131 + 70) % (gh * T);
      var kind = p.hash(k, 3);
      if (kind < 0.45) {
        g.strokeStyle = 'rgba(46,120,92,0.55)'; g.lineWidth = 2;
        for (var s2 = 0; s2 < 3; s2++) {
          g.beginPath(); g.moveTo(kx + s2 * 4, ky + 8);
          g.quadraticCurveTo(kx + s2 * 4 - 3, ky + 2, kx + s2 * 4 + 2, ky - 4); g.stroke();
        }
      } else if (kind < 0.72) {
        g.fillStyle = 'rgba(214,132,140,0.42)';
        g.beginPath(); g.arc(kx, ky, 4, 0, 7); g.fill();
        g.fillStyle = 'rgba(240,170,170,0.32)';
        g.beginPath(); g.arc(kx + 4, ky + 2, 2.6, 0, 7); g.fill();
      } else {
        g.fillStyle = 'rgba(120,160,180,0.30)';
        g.fillRect(kx - 5, ky, 11, 3);
      }
    }
    /* 암초 — 물 위로 솟은 바위와 거품 */
    SEA_ROCKS.forEach(function (r, i2) {
      var rx = r[0] * T + 16, ry = r[1] * T + 20;
      g.fillStyle = 'rgba(8,44,70,0.55)';
      g.beginPath(); g.ellipse(rx, ry + 10, 24, 10, 0, 0, 7); g.fill();
      g.fillStyle = '#59636b';
      g.beginPath(); g.ellipse(rx, ry, 18, 12, 0, 0, 7); g.fill();
      g.fillStyle = '#77828a';
      g.beginPath(); g.ellipse(rx - 3, ry - 4, 11, 7, 0, 0, 7); g.fill();
      g.fillStyle = '#9aa4aa';
      g.beginPath(); g.ellipse(rx - 5, ry - 7, 6, 4, 0, 0, 7); g.fill();
      /* 이끼 · 조개 */
      g.fillStyle = 'rgba(90,150,110,0.55)';
      g.fillRect(rx - 12, ry + 2, 7, 3); g.fillRect(rx + 6, ry + 4, 5, 2);
      /* 거품 */
      g.fillStyle = 'rgba(226,248,255,0.55)';
      for (var f = 0; f < 5; f++) {
        g.beginPath(); g.arc(rx - 16 + f * 8, ry + 12 + (f % 2) * 3, 2.2 - (f % 2) * 0.6, 0, 7); g.fill();
      }
    });
    /* 먼 섬 실루엣 (북쪽) + 야자수 */
    for (var m = 0; m < 4; m++) {
      var mx = 3 + m * 6.4, my = 1.2;
      g.fillStyle = 'rgba(30,70,80,0.42)';
      g.beginPath(); g.ellipse(mx * T, my * T, T * 2.4, T * 0.66, 0, 0, 7); g.fill();
      g.fillStyle = 'rgba(38,92,74,0.75)';
      g.beginPath(); g.ellipse(mx * T, my * T - 3, T * 1.8, T * 0.46, 0, 0, 7); g.fill();
      g.fillStyle = 'rgba(24,58,48,0.8)';
      for (var pl = 0; pl < 3; pl++) {
        var px2 = mx * T - 18 + pl * 16;
        g.fillRect(px2, my * T - 22, 2, 14);
        g.beginPath(); g.moveTo(px2 + 1, my * T - 22); g.quadraticCurveTo(px2 - 7, my * T - 28, px2 - 9, my * T - 22);
        g.quadraticCurveTo(px2 - 3, my * T - 24, px2 + 1, my * T - 22); g.fill();
      }
    }
    /* 항구 쪽 물가 — 부두 그늘과 얕은 물 거품 */
    for (var xx = 0; xx < gw; xx++) {
      var gy = (gh - 1) * T;
      g.fillStyle = 'rgba(120,200,220,0.13)';
      g.fillRect(xx * T, gy - T * 0.6, T, T * 0.6);
      g.fillStyle = 'rgba(226,250,255,0.20)';
      g.fillRect(xx * T + (xx % 3) * 6, gy - T * 0.6 + 3, 12, 2);
    }
  }
  /* ---------- 비밀 산호섬 ---------- */
  function islandBg(g, gw, gh) {
    var p = P();
    for (var y = 0; y < gh; y++) for (var x = 0; x < gw; x++) {
      if (islandWater(x, y)) {
        tile(g, 'water', x, y, Math.floor(p.hash(x, y) * 3));
        g.fillStyle = 'rgba(30,120,160,0.16)'; g.fillRect(x * T, y * T, T, T);
        continue;
      }
      /* 섬 내부: 해변 → 풀숲 */
      var inner = Math.pow((x - 22) / 17.5, 2) + Math.pow((y - 18) / 11.5, 2);
      if (inner > 0.98) {
        if (tileImg('sand')) tile(g, 'sand', x, y, x % 3);
        else tile(g, 'gravel', x, y, 1);
      } else if (inner > 0.55) {
        if (tileImg('sand')) tile(g, 'sand', x, y, (x + y) % 3);
        else tile(g, 'meadow', x, y, y % 3);
      } else {
        tile(g, 'meadow', x, y, Math.floor(p.hash(x, y) * 3));
      }
    }
    /* 모래·풀 경계 완화: 경계 타일에 모래 알갱이와 마른 풀섬 */
    for (var by = 1; by < gh - 1; by++) for (var bx = 1; bx < gw - 1; bx++) {
      if (islandWater(bx, by)) continue;
      var inner2 = Math.pow((bx - 22) / 17.5, 2) + Math.pow((by - 18) / 11.5, 2);
      var innerR = Math.pow((bx + 1 - 22) / 17.5, 2) + Math.pow((by - 18) / 11.5, 2);
      var innerU = Math.pow((bx - 22) / 17.5, 2) + Math.pow((by + 1 - 18) / 11.5, 2);
      var edge = false;
      if (inner2 <= 0.55 && (innerR > 0.55 || innerU > 0.55)) edge = true;
      if (edge) {
        for (var e2 = 0; e2 < 8; e2++) {
          var gx2 = bx * T + (e2 * 17 + Math.floor(p.hash(bx, e2) * 12)) % 32;
          var gy2 = by * T + T - 2 - (e2 % 3) * 3;
          g.fillStyle = 'rgba(232,206,150,0.75)';
          g.fillRect(gx2, gy2, 3, 2);
          if (e2 % 2) { g.fillStyle = 'rgba(96,150,80,0.7)'; g.fillRect(gx2 + 1, gy2 - 3, 1, 3); }
        }
      }
    }
    /* 파도 거품 */
    for (var y2 = 0; y2 < gh; y2++) for (var x2 = 0; x2 < gw; x2++) {
      if (!islandWater(x2, y2)) continue;
      var n = (x2 > 0 && !islandWater(x2 - 1, y2)) || (x2 < gw - 1 && !islandWater(x2 + 1, y2)) ||
        (y2 > 0 && !islandWater(x2, y2 - 1)) || (y2 < gh - 1 && !islandWater(x2, y2 + 1));
      if (n) {
        g.fillStyle = 'rgba(240,252,255,0.55)';
        g.fillRect(x2 * T + 2, y2 * T + 4, T - 4, 3);
      }
    }
    /* 야자수 · 바위 · 산호 유적 · 신단 — 16비트 픽셀 소품 */
    ISLAND.trees.forEach(function (t, i8) {
      drawProp(g, 'palm', t[0] * T + 16, t[1] * T + 30, 0.94 + (i8 % 3) * 0.05);
      g.fillStyle = 'rgba(30,40,30,0.22)';
      g.beginPath(); g.ellipse(t[0] * T + 18, t[1] * T + 30, 20, 6, 0, 0, 7); g.fill();
    });
    ISLAND.rocks.forEach(function (r) {
      drawProp(g, 'rock', r[0] * T + 16, r[1] * T + 28, 0.95);
    });
    ISLAND.ruins.forEach(function (r) {
      drawProp(g, 'coral', r[0] * T + 16, r[1] * T + 32, 0.95);
      g.fillStyle = 'rgba(190,235,240,0.20)';
      g.fillRect(r[0] * T + 6, r[1] * T + 26, 22, 3);
    });
    /* 신단 */
    var shx = ISLAND.shrine.x * T + 16, shy = ISLAND.shrine.y * T + 30;
    g.fillStyle = 'rgba(70,110,130,0.28)';
    g.beginPath(); g.ellipse(shx, shy + 6, 44, 14, 0, 0, 7); g.fill();
    drawProp(g, 'starlamp', shx, shy + 4, 1.05);
    drawProp(g, 'crystal', shx - 22, shy + 8, 0.7);
    drawProp(g, 'crystal', shx + 22, shy + 8, 0.7);
    drawProp(g, 'flowpot', shx - 34, shy + 10, 0.9);
    drawProp(g, 'flowpot', shx + 34, shy + 10, 0.9);
    /* 동굴 입구 */
    g.fillStyle = 'rgba(30,24,26,0.95)';
    g.beginPath(); g.ellipse(10 * T, 26 * T + 10, 22, 26, 0, Math.PI, 0); g.fill();
    g.fillRect(10 * T - 22, 26 * T + 10, 44, 14);
    g.fillStyle = 'rgba(120,110,96,0.95)';
    g.fillRect(10 * T - 26, 26 * T + 6, 8, 20); g.fillRect(10 * T + 18, 26 * T + 6, 8, 20);
    /* 조개 · 산호 조각 */
    for (var i2 = 0; i2 < 40; i2++) {
      var cx = Math.floor(p.hash(i2, 5) * gw), cy = Math.floor(p.hash(i2, 9) * gh);
      if (islandWater(cx, cy)) continue;
      g.fillStyle = i2 % 3 ? 'rgba(255,244,236,0.9)' : 'rgba(246,180,190,0.9)';
      g.fillRect(cx * T + 6 + (i2 % 5) * 4, cy * T + 8 + (i2 % 4) * 5, 3, 2);
    }
  }
  /* ---------- 황금 사막 ---------- */
  var D2 = null;
  function decor() {
    if (!D2) {
      try { D2 = RG_TOWN.DECOR; } catch (e) { D2 = null; }
      if (!D2) D2 = { trees: [[2, 8], [14, 14], [10, 24], [34, 4], [36, 23], [22, 8], [6, 22], [29, 25]],
        rocks: [[16, 20], [26, 22], [8, 9], [30, 6], [35, 17], [12, 25]],
        jars: [[15, 6], [24, 7], [7, 13], [32, 19]],
        isles: [[20, 16, 7.6, 6.2], [20, 3.6, 5.2, 3.0], [5, 16, 3.6, 4.2], [35, 16, 3.6, 4.2], [26, 25, 5.2, 2.7]],
        bridges: [[19, 7, 21, 9], [9, 15, 12, 16], [28, 15, 31, 16], [25, 22, 26, 23]],
        crystals: [[15, 20], [26, 11], [18, 7], [31, 9], [9, 18], [33, 20], [22, 22], [12, 16]] };
    }
    return D2;
  }
  function desertBg(g, gw, gh) {
    var p = P();
    for (var y = 0; y < gh; y++) for (var x = 0; x < gw; x++) {
      tile(g, 'sand', x, y, Math.floor(p.hash(x, y) * 3));
      g.fillStyle = 'rgba(255,222,150,' + (0.03 + p.hash(x, y) * 0.04).toFixed(3) + ')';
      g.fillRect(x * T, y * T, T, T);
    }
    /* 굽이치는 모래 능선 */
    for (var i = 0; i < 90; i++) {
      var hx = p.hash(i, 3) * gw, hy = p.hash(i, 7) * gh;
      var len = 3 + p.hash(i, 11) * 7;
      g.fillStyle = 'rgba(226,190,128,0.30)';
      g.fillRect(hx * T, hy * T + (i % 5) * 3, len * T * 0.5, 2);
      g.fillStyle = 'rgba(255,238,190,0.24)';
      g.fillRect(hx * T + 3, hy * T + (i % 5) * 3 - 2, len * T * 0.4, 1.6);
    }
    /* 대상로 · 광장 포장 (다져진 흙길 + 작은 자갈 광장) */
    pave(g, 12, 6, 12, 2, 'gravel');
    pave(g, 17, 8, 4, 9, 'gravel');
    pave(g, 6, 6, 7, 2, 'gravel');
    pave(g, 20, 17, 4, 3, 'gravel');
    pave(g, 27, 6, 3, 5, 'gravel');
    pave(g, 32, 12, 3, 2, 'gravel');
    pave(g, 13, 6, 8, 1, 'cobble');
    softenDesert(g, 12, 6, 12, 2);
    softenDesert(g, 17, 8, 4, 9);
    softenDesert(g, 6, 6, 7, 2);
    softenDesert(g, 27, 6, 3, 5);
    desertEdge(g, 12, 6, 12, 2);
    desertEdge(g, 17, 8, 4, 9);
    desertEdge(g, 6, 6, 7, 2);
    desertEdge(g, 20, 17, 4, 3);
    desertEdge(g, 27, 6, 3, 5);
    desertEdge(g, 32, 12, 3, 2);
    /* 사막의 작은 흔적 — 대상로 바퀴 자국과 마른 풀 */
    for (var tr = 0; tr < 26; tr++) {
      var ty2 = 8 + (tr % 9), tx2 = 17.4 + (tr % 2) * 0.9;
      g.fillStyle = 'rgba(96,66,38,0.35)';
      g.fillRect(Math.round(tx2 * T), ty2 * T + 8, 2, 10);
    }
    [[7, 10], [12, 11], [22, 12], [26, 14], [30, 22], [15, 22], [5, 10], [34, 8]].forEach(function (r, i4) {
      drawProp(g, 'reeds', r[0] * T + 16, r[1] * T + 26, 0.55);
    });
    /* 오아시스 연못 */
    for (var y2 = 15; y2 < 26; y2++) for (var x2 = 2; x2 < 18; x2++) {
      var d = Math.pow((x2 - 9) / 4.6, 2) + Math.pow((y2 - 20) / 3.3, 2);
      if (d < 1) {
        tile(g, 'water', x2, y2, Math.floor(p.hash(x2, y2) * 3));
        g.fillStyle = 'rgba(30,140,170,' + (0.18 + (1 - d) * 0.12).toFixed(2) + ')';
        g.fillRect(x2 * T, y2 * T, T, T);
        if (p.hash(x2, y2) > 0.6) {
          g.fillStyle = 'rgba(230,252,255,0.22)';
          g.fillRect(x2 * T + 6, y2 * T + 10 + (x2 % 3) * 4, 18, 2);
        }
      } else if (d < 1.18) {
        g.fillStyle = 'rgba(206,186,140,0.55)';
        g.fillRect(x2 * T, y2 * T, T, T);
        g.fillStyle = 'rgba(240,228,190,0.4)';
        g.fillRect(x2 * T + 2, y2 * T + 2, T - 4, 2);
      }
    }
    /* 연못 가장자리 — 젖은 모래와 물거품 (계단 완화) */
    function isPond(x, y) { return Math.pow((x - 9) / 4.6, 2) + Math.pow((y - 20) / 3.3, 2) < 1; }
    for (var wy2 = 14; wy2 < 27; wy2++) for (var wx2 = 1; wx2 < 19; wx2++) {
      if (!isPond(wx2, wy2)) continue;
      var px3 = wx2 * T, py3 = wy2 * T;
      if (!isPond(wx2, wy2 - 1)) {
        g.fillStyle = 'rgba(210,176,116,0.85)'; g.fillRect(px3, py3 - 5, T, 5);
        g.fillStyle = 'rgba(242,252,255,0.55)'; g.fillRect(px3, py3, T, 2);
        for (var f1 = 0; f1 < 5; f1++) { g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(px3 + 3 + f1 * 6, py3 - 2 - (f1 % 2), 4, 1); }
      }
      if (!isPond(wx2, wy2 + 1)) {
        g.fillStyle = 'rgba(210,176,116,0.85)'; g.fillRect(px3, py3 + T, T, 5);
        g.fillStyle = 'rgba(242,252,255,0.55)'; g.fillRect(px3, py3 + T - 2, T, 2);
      }
      if (!isPond(wx2 - 1, wy2)) {
        g.fillStyle = 'rgba(210,176,116,0.85)'; g.fillRect(px3 - 5, py3, 5, T);
        g.fillStyle = 'rgba(242,252,255,0.5)'; g.fillRect(px3, py3, 2, T);
      }
      if (!isPond(wx2 + 1, wy2)) {
        g.fillStyle = 'rgba(210,176,116,0.85)'; g.fillRect(px3 + T, py3, 5, T);
        g.fillStyle = 'rgba(242,252,255,0.5)'; g.fillRect(px3 + T - 2, py3, 2, T);
      }
    }
    /* 연못가 갈대 · 수련 */
    [[4, 18], [5, 23], [13, 17], [14, 22], [10, 24], [3, 21]].forEach(function (r, i2) {
      drawProp(g, 'reeds', r[0] * T + 16, r[1] * T + 30, 0.9);
    });
    [[7, 21], [11, 19], [12, 22]].forEach(function (r) {
      drawProp(g, 'lily', r[0] * T + 16, r[1] * T + 24, 0.9);
    });
    /* 야자수 · 바위 · 항아리 */
    var dc = decor();
    dc.trees.forEach(function (t, i3) {
      drawProp(g, 'palm', t[0] * T + 16, t[1] * T + 30, 0.92 + (i3 % 3) * 0.04);
    });
    dc.rocks.forEach(function (r, i4) { drawProp(g, 'rock', r[0] * T + 16, r[1] * T + 28, 0.9); });
    dc.jars.forEach(function (r) { drawProp(g, 'pottery', r[0] * T + 16, r[1] * T + 28, 0.9); });
    /* 천막 시장 노점 */
    [[15, 4], [24, 4], [9, 11]].forEach(function (r) { drawProp(g, 'stall', r[0] * T + 16, r[1] * T + 30, 0.8); });
    /* 신전 앞 화로 */
    drawProp(g, 'lantern', 30 * T + 16, 12 * T + 26, 0.9);
    drawProp(g, 'starlamp', 14 * T + 16, 8 * T + 26, 0.9);
    drawProp(g, 'starlamp', 27 * T + 16, 8 * T + 26, 0.9);
  }
  function desertEdge(g, x0, y0, w, h) {
    var p = P();
    for (var x = x0; x < x0 + w; x++) {
      for (var i = 0; i < 3; i++) {
        var px = x * T + (i * 11 + Math.floor(p.hash(x, i + 5) * 13)) % 30;
        g.fillStyle = 'rgba(104,72,42,0.5)';
        g.fillRect(px, y0 * T + (y0 % 2), 5, 2);
        g.fillStyle = 'rgba(252,232,190,0.5)';
        g.fillRect(px + 1, y0 * T - 1, 3, 1);
        g.fillStyle = 'rgba(104,72,42,0.5)';
        g.fillRect(px, (y0 + h) * T - 2, 5, 2);
        g.fillStyle = 'rgba(252,232,190,0.42)';
        g.fillRect(px + 1, (y0 + h) * T, 3, 1);
      }
    }
    for (var y = y0; y < y0 + h; y++) {
      g.fillStyle = 'rgba(104,72,42,0.45)';
      g.fillRect(x0 * T, y * T, 2, T);
      g.fillRect((x0 + w) * T - 2, y * T, 2, T);
    }
  }
  function softenDesert(g, x0, y0, w, h) {
    var p = P();
    for (var x = x0; x < x0 + w; x++) {
      for (var i = 0; i < 3; i++) {
        var px = x * T + (i * 11 + Math.floor(p.hash(x, i) * 9)) % 30;
        g.fillStyle = 'rgba(232,206,156,0.45)';
        g.fillRect(px, y0 * T + 1, 4, 2);
        g.fillRect(px, (y0 + h - 1) * T + 28, 5, 2);
      }
    }
  }

  /* ---------- 하늘 마을 ---------- */
  function skyBg(g, gw, gh) {
    var p = P(), dc = decor();
    /* 구름 바다 · 노을 하늘 */
    var sky = g.createLinearGradient(0, 0, 0, gh * T);
    sky.addColorStop(0, '#151a40');
    sky.addColorStop(0.3, '#2c3568');
    sky.addColorStop(0.62, '#5568a4');
    sky.addColorStop(0.85, '#93a8d4');
    sky.addColorStop(1, '#c8d6ec');
    g.fillStyle = sky; g.fillRect(0, 0, gw * T, gh * T);
    /* 별 */
    for (var i = 0; i < 120; i++) {
      var sx = p.hash(i, 2) * gw * T, sy = p.hash(i, 5) * gh * T * 0.5;
      var a = 0.25 + p.hash(i, 9) * 0.55;
      g.fillStyle = 'rgba(255,255,235,' + a.toFixed(2) + ')';
      g.fillRect(sx, sy, 2, 2);
      if (i % 9 === 0) { g.fillRect(sx - 2, sy, 6, 1); g.fillRect(sx, sy - 2, 1, 6); }
    }
    /* 아래쪽 구름 바다 */
    for (var c = 0; c < 46; c++) {
      var cx = p.hash(c, 13) * gw * T, cy = gh * T * 0.62 + p.hash(c, 17) * gh * T * 0.4;
      var rw = 60 + p.hash(c, 21) * 130, rh = 14 + p.hash(c, 27) * 20;
      var cg = g.createRadialGradient(cx, cy, 2, cx, cy, rw);
      cg.addColorStop(0, 'rgba(255,255,255,0.34)');
      cg.addColorStop(0.6, 'rgba(226,238,255,0.20)');
      cg.addColorStop(1, 'rgba(210,226,250,0)');
      g.fillStyle = cg;
      g.beginPath(); g.ellipse(cx, cy, rw, rh, 0, 0, 7); g.fill();
    }
    /* 섬 — 유기적인 픽셀 가장자리 · 아래로 흐르는 절벽 */
    dc.isles.forEach(function (s2, idx) {
      var cx2 = s2[0] * T, cy2 = s2[1] * T, rx = s2[2] * T, ry = s2[3] * T;
      var left = Math.floor(cx2 - rx), right = Math.ceil(cx2 + rx);
      /* 절벽: 1px 기둥마다 타원 경계에서 아래로 늘어뜨린다 */
      for (var px = left; px <= right; px++) {
        var dxn = (px + 0.5 - cx2) / rx;
        if (Math.abs(dxn) >= 1) continue;
        var yb = cy2 + ry * Math.sqrt(1 - dxn * dxn);
        var jag = (Math.sin(px * 0.35) + Math.sin(px * 0.11 + idx)) * 5;
        var depth = (26 + (1 - Math.abs(dxn)) * 74 + jag) * (idx === 0 ? 1.15 : 0.92);
        for (var yy = 0; yy < depth; yy++) {
          var gy = Math.round(yb + yy);
          var t2 = yy / depth;
          var baseR = Math.round(126 - t2 * 78 + (P().hash(px, yy) - 0.5) * 10);
          var baseG = Math.round(124 - t2 * 66 + (P().hash(px, yy) - 0.5) * 10);
          var baseB = Math.round(158 - t2 * 40 + (P().hash(px, yy) - 0.5) * 12);
          g.fillStyle = 'rgb(' + Math.max(28, baseR) + ',' + Math.max(30, baseG) + ',' + Math.max(48, baseB) + ')';
          g.fillRect(px, gy, 1, 1);
          if (P().hash(px * 3, yy * 7) > 0.92 && yy > 4) {
            g.fillStyle = 'rgba(180,225,255,0.22)';
            g.fillRect(px, gy, 1, 2);
          }
        }
        /* 절벽 위 은빛 테두리 */
        if (Math.abs(dxn) < 0.985) {
          g.fillStyle = 'rgba(236,244,255,0.6)';
          g.fillRect(px, Math.round(yb) - 1, 1, 2);
          g.fillStyle = 'rgba(150,180,230,0.45)';
          g.fillRect(px, Math.round(yb) + 1, 1, 2);
        }
      }
      /* 윗면 포장 (타일) */
      for (var y = Math.floor(s2[1] - s2[3]); y <= Math.ceil(s2[1] + s2[3]); y++) {
        for (var x2 = Math.floor(s2[0] - s2[2]); x2 <= Math.ceil(s2[0] + s2[2]); x2++) {
          var dd = Math.pow((x2 + 0.5 - s2[0]) / s2[2], 2) + Math.pow((y + 0.5 - s2[1]) / s2[3], 2);
          if (dd > 0.93) continue;
          var surf = (idx === 0) ? 'pearl' : 'marble';
          tile(g, surf, x2, y, Math.floor(P().hash(x2, y) * 3));
          if (dd > 0.80) {
            g.fillStyle = 'rgba(206,232,255,0.26)';
            g.fillRect(x2 * T, y * T, T, T);
          }
        }
      }
      /* 윗면 가장자리 픽셀 라인 (계단 완화) */
      for (var an = 0; an < Math.PI * 2; an += 0.0035) {
        var ex2 = cx2 + Math.cos(an) * rx, ey2 = cy2 + Math.sin(an) * ry;
        g.fillStyle = idx === 0 ? 'rgba(226,236,252,0.9)' : 'rgba(196,222,255,0.85)';
        g.fillRect(Math.round(ex2), Math.round(ey2), 2, 2);
        if (idx === 0 && (Math.floor(an * 100) % 9 === 0)) {
          g.fillStyle = 'rgba(255,240,190,0.75)';
          g.fillRect(Math.round(ex2), Math.round(ey2) - 2, 1, 2);
        }
      }
      /* 가장자리 부드러운 빛 띠 */
      for (var ab = 0; ab < Math.PI * 2; ab += 0.02) {
        var ax = cx2 + Math.cos(ab) * rx * 1.015, ay = cy2 + Math.sin(ab) * ry * 1.02;
        g.fillStyle = 'rgba(240,248,255,0.42)';
        g.beginPath(); g.arc(ax, ay, 2.4, 0, 7); g.fill();
        g.fillStyle = 'rgba(186,206,240,0.22)';
        g.beginPath(); g.arc(ax, ay + 2.4, 3.4, 0, 7); g.fill();
      }
      /* 가장자리 구름 테두리 (작은 픽셀 덩어리) */
      for (var e = 0; e < 64; e++) {
        var ang2 = e / 64 * Math.PI * 2;
        var ex = cx2 + Math.cos(ang2) * rx, ey = cy2 + Math.sin(ang2) * ry;
        var er = 6 + (e % 4) * 3;
        g.fillStyle = 'rgba(244,250,255,0.42)';
        g.beginPath(); g.ellipse(ex, ey, er, er * 0.55, ang2, 0, 7); g.fill();
        g.fillStyle = 'rgba(255,255,255,0.55)';
        g.fillRect(Math.round(ex) - 2, Math.round(ey) - 2, 3, 2);
      }
    });
    /* 수정 다리 */
    dc.bridges.forEach(function (b) {
      for (var y = b[1]; y <= b[3]; y++) for (var x = b[0]; x <= b[2]; x++) {
        tile(g, 'cloud', x, y, Math.floor(p.hash(x, y) * 3));
        g.fillStyle = 'rgba(150,220,255,0.30)'; g.fillRect(x * T, y * T + 22, T, 3);
        g.fillStyle = 'rgba(240,250,255,0.5)'; g.fillRect(x * T + 1, y * T, 1, 26);
        g.fillStyle = 'rgba(240,250,255,0.5)'; g.fillRect(x * T + T - 2, y * T, 1, 26);
      }
    });
    /* 큰 광장 · 신전 앞 · 다리로 이어지는 수정 포장 */
    pave(g, 17, 4, 6, 2, 'pearl');
    pave(g, 18, 19, 5, 2, 'pearl');
    pave(g, 19, 9, 3, 8, 'pearl');
    pave(g, 12, 15, 8, 2, 'pearl');
    pave(g, 22, 15, 7, 2, 'pearl');
    pave(g, 25, 22, 2, 3, 'pearl');
    pave(g, 18, 7, 5, 3, 'pearl');
    /* 연못 · 샘 */
    drawProp(g, 'fountain2', 20 * T + 16, 19 * T + 34, 0.9);
    /* 수정 · 등불 · 화분 */
    dc.crystals.forEach(function (r, i2) {
      if (i2 % 2) drawProp(g, 'starlamp', r[0] * T + 16, r[1] * T + 28, 0.9);
      else drawProp(g, 'crystal', r[0] * T + 16, r[1] * T + 28, 0.85);
    });
    [[16, 15], [24, 15], [18, 22], [27, 20]].forEach(function (r, i3) {
      drawProp(g, 'crystal', r[0] * T + 16, r[1] * T + 26, 0.8);
    });
    /* 정거장 비행선 */
    drawProp(g, 'airship', 7.4 * T, 12.4 * T + 20, 0.86);
    /* 별 관측소 앞 별지도 깔개 */
    drawProp(g, 'rug', 11.6 * T, 6.6 * T + 24, 0.8);
  }


  /* ---------- 마을별 거리 풍경 (건물·충돌과 무관한 장식 레이어) ---------- */
  function bamboo(g, x, y, h, s) {
    s = (s || 1) * 1.9;
    for (var b = 0; b < 4; b++) {
      var bx = x + (b - 1.5) * 7 * s * 0.62, hh = h * (0.80 + (b % 3) * 0.10) * 1.18;
      var w = 7.4 * s;                       /* 굵은 대나무 줄기 */
      /* 그늘 */
      g.fillStyle = 'rgba(24,36,18,0.26)';
      g.fillRect(bx + w * 0.62, y - hh + 4, w * 0.55, hh);
      /* 줄기 — 3단 명암 */
      g.fillStyle = '#4a662c'; g.fillRect(bx, y - hh, w, hh);
      g.fillStyle = '#6f8c42'; g.fillRect(bx + w * 0.18, y - hh, w * 0.62, hh);
      g.fillStyle = '#9bbb62'; g.fillRect(bx + w * 0.22, y - hh, w * 0.16, hh);
      g.fillStyle = '#c0d68a'; g.fillRect(bx + w * 0.26, y - hh, 1.2, hh * 0.92);
      /* 마디 — 굵고 또렷하게 */
      var nodes = 7;
      for (var k = 1; k < nodes; k++) {
        var ny = y - hh * k / nodes;
        g.fillStyle = 'rgba(38,52,22,0.85)'; g.fillRect(bx - 0.6, ny, w + 1.2, 2.2 * s * 0.5 + 1);
        g.fillStyle = 'rgba(198,220,146,0.55)'; g.fillRect(bx, ny + 2.2 * s * 0.5 + 1, w, 1);
      }
      /* 잎 — 마디마다 좌우로 뻗는 잎가지 */
      for (var l = 0; l < 4; l++) {
        var ly = y - hh * (0.52 + l * 0.15);
        var dir = l % 2 ? 1 : -1;
        for (var f = 0; f < 3; f++) {
          g.fillStyle = f % 2 ? 'rgba(104,146,58,0.96)' : 'rgba(132,176,74,0.92)';
          var lx = bx + (dir > 0 ? w * 0.8 : -1) + dir * (4 + f * 6) * s * 0.5;
          g.beginPath();
          g.ellipse(lx, ly + f * 2.4, (10 - f * 1.6) * s * 0.55, (2.6 - f * 0.3) * s * 0.55, dir * (0.38 + f * 0.12), 0, 7);
          g.fill();
        }
      }
      /* 꼭대기 잎 뭉치 */
      for (var t2 = 0; t2 < 4; t2++) {
        g.fillStyle = t2 % 2 ? 'rgba(120,164,66,0.9)' : 'rgba(150,192,84,0.85)';
        g.beginPath(); g.ellipse(bx + w / 2 + (t2 - 1.5) * 5 * s * 0.5, y - hh - t2 * 2, 8 * s * 0.5, 3 * s * 0.5, t2 * 0.5, 0, 7); g.fill();
      }
    }
  }
  function maple(g, x, y, s) {
    s = (s || 1) * 1.7;
    g.fillStyle = '#4a3324'; g.fillRect(x - 2 * s, y - 16 * s, 4 * s, 16 * s);
    var cols = ['#c04a2a', '#d9642f', '#e08a3c', '#b03a2e'];
    for (var i = 0; i < 4; i++) {
      g.fillStyle = cols[i];
      g.beginPath(); g.ellipse(x + (i - 1.5) * 6 * s, y - (20 + (i % 2) * 5) * s, 9 * s, 6 * s, 0, 0, 7); g.fill();
    }
    g.fillStyle = 'rgba(255,190,120,0.35)';
    g.beginPath(); g.ellipse(x - 3 * s, y - 24 * s, 6 * s, 3.4 * s, 0, 0, 7); g.fill();
  }
  function stoneLantern(g, x, y, s) {
    s = (s || 1) * 1.8;
    g.fillStyle = 'rgba(20,26,20,0.28)';
    g.beginPath(); g.ellipse(x, y, 8 * s, 3 * s, 0, 0, 7); g.fill();
    g.fillStyle = '#7b7f78'; g.fillRect(x - 2.4 * s, y - 12 * s, 4.8 * s, 12 * s);
    g.fillStyle = '#8d918a'; g.fillRect(x - 6 * s, y - 18 * s, 12 * s, 6 * s);
    g.fillStyle = '#6b6f68'; g.fillRect(x - 7 * s, y - 20 * s, 14 * s, 2.6 * s);
    g.fillStyle = 'rgba(255,214,140,0.85)'; g.fillRect(x - 3.4 * s, y - 16.6 * s, 6.8 * s, 4 * s);
    g.fillStyle = '#8d918a';
    g.beginPath(); g.moveTo(x - 9 * s, y - 20 * s); g.lineTo(x, y - 26 * s); g.lineTo(x + 9 * s, y - 20 * s);
    g.closePath(); g.fill();
  }
  function steam(g, x, y, t) {
    for (var s2 = 0; s2 < 3; s2++) {
      var ph = ((t * 0.00013 + s2 * 0.33) % 1);
      g.fillStyle = 'rgba(232,246,255,' + (0.16 * (1 - ph)).toFixed(3) + ')';
      g.beginPath(); g.ellipse(x + Math.sin(ph * 6 + s2) * 6, y - ph * 22, 7 + ph * 8, 3 + ph * 3, 0, 0, 7); g.fill();
    }
  }
  function plankWalk(g, x0, y0, w, h, dir) {
    for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) {
      var px = (x0 + x) * T, py = (y0 + y) * T;
      var hsh = P().hash(x0 + x, y0 + y);
      g.fillStyle = hsh > 0.5 ? '#8d6b42' : '#94714a';
      g.fillRect(px, py, T, T);
      /* 판 결 — 나뭇결 3줄 */
      for (var gr = 1; gr < 4; gr++) {
        g.fillStyle = 'rgba(72,48,26,' + (0.10 + gr * 0.03).toFixed(2) + ')';
        g.fillRect(px, py + gr * 8 + (hsh > 0.5 ? 1 : 0), T, 1);
      }
      g.fillStyle = 'rgba(60,40,22,0.35)';
      if (dir === 'h') g.fillRect(px, py, T, 1);
      else g.fillRect(px, py, 1, T);
      g.fillStyle = 'rgba(255,232,190,0.10)';
      g.fillRect(px, py + T - 2, T, 2);
      g.fillStyle = 'rgba(40,26,14,0.5)';
      g.fillRect(px + (x % 2 ? T / 2 : 0), py, 1.4, T);
      /* 못 머리 */
      g.fillStyle = 'rgba(198,198,204,0.5)';
      g.fillRect(px + 4, py + 5, 1.4, 1.4);
      g.fillRect(px + T - 6, py + T - 7, 1.4, 1.4);
    }
    g.fillStyle = 'rgba(20,12,6,0.28)';
    if (dir === 'h') { g.fillRect(x0 * T, y0 * T, w * T, 2); g.fillRect(x0 * T, (y0 + h) * T - 2, w * T, 2); }
    else { g.fillRect(x0 * T, y0 * T, 2, h * T); g.fillRect((x0 + w) * T - 2, y0 * T, 2, h * T); }
  }

  function dressPort(g, gw, gh) {
    var p = P();
    /* 부두(나무 판자) — 남쪽 물가와 동쪽 부두 */
    plankWalk(g, 24, 19, 8, 4, 'h');
    plankWalk(g, 0, 19, 24, 1, 'h');
    plankWalk(g, 37, 8, 3, 12, 'v');
    /* 부두 기둥 · 밧줄 */
    for (var i = 0; i < 9; i++) {
      var px = 24 * T + i * T + 10, py = 22 * T + 8;
      g.fillStyle = '#4a3018'; g.fillRect(px, py - 12, 5, 16);
      g.fillStyle = 'rgba(60,44,26,0.9)'; g.fillRect(px, py - 12, 5, 3);
      if (i < 8) {
        g.strokeStyle = 'rgba(214,196,150,0.55)'; g.lineWidth = 1.4;
        g.beginPath(); g.moveTo(px + 5, py - 8); g.quadraticCurveTo(px + T / 2, py - 2, px + T + 2, py - 8); g.stroke();
      }
    }
    /* 물고기 상자 · 통 · 그물 · 닻 */
    [[25.4, 18.2], [28.6, 18.4], [31.2, 18.1]].forEach(function (a, i) {
      drawProp(g, 'crates', a[0] * T, a[1] * T + 26, 0.9);
      g.fillStyle = 'rgba(220,240,255,0.5)';
      g.fillRect(a[0] * T - 6, a[1] * T + 24, 4, 2);
    });
    [[34.6, 14], [35.6, 17], [33.8, 19.4]].forEach(function (a) { drawProp(g, 'barrel', a[0] * T, a[1] * T + 24, 0.9); });
    /* 어망 — 물가(18행)에 낮게 놓아 17행을 걷는 캐릭터의 발밑을 가리지 않게 한다.
       (그물 윗변이 걷는 줄의 발끝보다 아래로 내려오도록 base+scale 을 맞춤) */
    [[10, 18], [13, 18]].forEach(function (a) { drawProp(g, 'net', (a[0] + 0.5) * T, (a[1] + 1) * T + 20, 0.78); });
    /* 작은 어선 두 척 (물가) */
    drawProp(g, 'boat', 8.5 * T, 19.6 * T, 1.0);
    drawProp(g, 'boat', 16.5 * T, 19.8 * T, 0.85);
    /* 등불 기둥 */
    [[2.2, 17.2], [20.2, 17.4], [33.2, 8.4]].forEach(function (a) { drawProp(g, 'lamp', a[0] * T, a[1] * T + 26, 0.95); });
    /* 갈매기 그림자 */
    for (var b = 0; b < 14; b++) {
      var bx = p.hash(b, 9) * gw * T, by = 19 * T + p.hash(b, 3) * 4 * T;
      g.fillStyle = 'rgba(30,50,66,0.18)';
      g.fillRect(bx, by, 3, 2); g.fillRect(bx + 4, by, 3, 2);
    }
    /* 젖은 자갈 · 조개 */
    for (var c = 0; c < 60; c++) {
      var cx = p.hash(c, 5) * gw * T, cy = (18 + p.hash(c, 7) * 2) * T;
      g.fillStyle = 'rgba(210,226,236,0.5)';
      g.fillRect(cx, cy, 2, 1.4);
    }
  }

  function deck(g, x0, y0, w, h, rails) {
    var T2 = T;
    /* 바닥 판자 */
    for (var y = 0; y < h; y++) {
      for (var x = 0; x < w; x++) {
        var px = (x0 + x) * T2, py = (y0 + y) * T2;
        var hs = P().hash(x0 + x, y0 + y);
        g.fillStyle = hs > 0.5 ? '#8a6a44' : '#93724a';
        g.fillRect(px, py, T2, T2);
        g.fillStyle = 'rgba(58,38,20,0.28)';
        g.fillRect(px, py, T2, 1.4);
        g.fillStyle = 'rgba(255,232,190,0.12)';
        g.fillRect(px, py + T2 - 2, T2, 2);
        /* 판자 이음 */
        g.fillStyle = 'rgba(46,30,16,0.45)';
        g.fillRect(px + (x % 2 ? T2 * 0.55 : 0), py, 1.4, T2);
        /* 나뭇결 */
        g.fillStyle = 'rgba(255,236,200,0.06)';
        g.fillRect(px + 3, py + 6 + (x % 3) * 5, T2 - 8, 1);
      }
    }
    /* 가장자리 난간 */
    if (rails === false) return;
    for (var rx2 = 0; rx2 < w; rx2++) {
      var bx = (x0 + rx2) * T2 + T2 * 0.5;
      var by = (y0 + h) * T2 - 2;
      g.fillStyle = 'rgba(30,20,12,0.35)';
      g.fillRect(bx - 2, by - 12, 5, 14);
      g.fillStyle = '#6b4a2a'; g.fillRect(bx - 2, by - 13, 4, 13);
      g.fillStyle = '#8a6440'; g.fillRect(bx - 1, by - 13, 2, 13);
      if (rx2 < w - 1) {
        g.fillStyle = '#5c3f24'; g.fillRect(bx + 2, by - 11, T2 - 4, 2.4);
        g.fillStyle = '#7a5636'; g.fillRect(bx + 2, by - 9, T2 - 4, 1.4);
      }
    }
    /* 모서리 기둥 */
    [[0, 0], [w, 0], [0, h], [w, h]].forEach(function (c) {
      var px3 = (x0 + c[0]) * T2, py3 = (y0 + c[1]) * T2;
      g.fillStyle = '#4e3220'; g.fillRect(px3 - 3, py3 - 6, 6, T2 + 8);
      g.fillStyle = '#6e4a2c'; g.fillRect(px3 - 2, py3 - 6, 3, T2 + 8);
    });
  }

  function dressOnsen(g, gw, gh) {
    window.__dOn = (window.__dOn || 0) + 1;
    var p = P();
    /* 여관·찻집 마당은 나무 마루로 — 판자 결과 난간 */
    deck(g, 3, 3, 8, 4, true);
    deck(g, 26, 3, 9, 3, true);
    deck(g, 14, 1, 7, 2, false);
    /* 대나무 숲 — 마을 외곽 */
    [[1.5, 9], [2.4, 16], [3.6, 12.4], [0.9, 20], [37.5, 10], [38.2, 18], [36.4, 14.2], [39.0, 22],
     [6.5, 9.5], [33.5, 20], [12.4, 22], [9.4, 6.2], [28.6, 6.4], [21.4, 22.6], [15.4, 7.0]].forEach(function (a, i) {
      bamboo(g, a[0] * T, a[1] * T + 26, 34 + (i % 3) * 9, 1 + (i % 2) * 0.16);
    });
    /* 이끼 · 자갈 · 마른풀 — 흙마당 결을 채운다 */
    for (var mi = 0; mi < 90; mi++) {
      var mx2 = p.hash(mi, 51) * gw * T, my2 = p.hash(mi, 53) * gh * T;
      if (mx2 > 8 * T && mx2 < 22 * T && my2 > 16 * T && my2 < 21 * T) continue;
      var mk = p.hash(mi, 55);
      if (mk < 0.5) {
        g.fillStyle = 'rgba(96,138,84,' + (0.16 + mk * 0.22).toFixed(2) + ')';
        g.beginPath(); g.ellipse(mx2, my2, 4 + mk * 6, 2 + mk * 2, mk * 3, 0, 7); g.fill();
      } else if (mk < 0.8) {
        g.fillStyle = 'rgba(122,116,104,0.42)';
        g.fillRect(mx2, my2, 2, 1); g.fillRect(mx2 + 2, my2 + 1, 1, 1);
      } else {
        g.fillStyle = 'rgba(196,180,132,0.28)';
        g.fillRect(mx2, my2, 1, 3); g.fillRect(mx2 + 2, my2 - 1, 1, 4);
      }
    }
    /* 수로에서 새어 나온 김 */
    [[8.4, 15.2], [14.6, 13.4], [24.4, 16.6], [29.2, 12.2]].forEach(function (a, i) {
      for (var k = 0; k < 4; k++) {
        g.fillStyle = 'rgba(238,248,255,' + (0.07 - k * 0.012).toFixed(3) + ')';
        g.beginPath(); g.ellipse(a[0] * T + (k - 1.5) * 7, a[1] * T - k * 5, 12 - k, 4, 0, 0, 7); g.fill();
      }
    });
    /* 단풍나무 */
    [[4.5, 20.5], [31.5, 9.2], [22.6, 7.4], [9.6, 7.2]].forEach(function (a) { maple(g, a[0] * T, a[1] * T + 22, 1.05); });
    /* 이끼 정원석 · 석등롱 */
    [[3.2, 13.4], [6.4, 17.6], [21.4, 10.4], [27.6, 16.4], [34.4, 14.4]].forEach(function (a, i) {
      drawProp(g, 'rock', a[0] * T, a[1] * T + 24, 0.85 + (i % 2) * 0.12);
      g.fillStyle = 'rgba(96,150,88,0.35)';
      g.beginPath(); g.ellipse(a[0] * T, a[1] * T + 20, 12, 4, 0, 0, 7); g.fill();
    });
    [[8.4, 12.2], [17.4, 17.6], [25.4, 12.6], [32.4, 17.2]].forEach(function (a) { stoneLantern(g, a[0] * T, a[1] * T + 24, 1.0); });
    /* 김이 오르는 온천 수로 */
    for (var x = 12; x < 28; x++) {
      var yy = 19;
      g.fillStyle = 'rgba(150,214,220,0.55)'; g.fillRect(x * T, yy * T + 6, T, T * 0.7);
      g.fillStyle = 'rgba(232,250,255,0.35)'; g.fillRect(x * T + 4, yy * T + 10, T - 8, 3);
      g.fillStyle = 'rgba(90,140,120,0.5)'; g.fillRect(x * T, yy * T + 4, T, 3);
    }
    /* 목조 다리 */
    plankWalk(g, 17, 18, 6, 2, 'h');
    g.fillStyle = '#5c3f24'; g.fillRect(17 * T, 18 * T - 3, 6 * T, 3);
    steams = [];
    /* 수로에서 피어오르는 김 (정적 이미지) */
    [[13.4, 19.2], [18.6, 19.2], [23.4, 19.2], [26.6, 19.2]].forEach(function (a) {
      for (var k = 0; k < 3; k++) {
        g.fillStyle = 'rgba(236,248,255,' + (0.10 - k * 0.025).toFixed(3) + ')';
        g.beginPath(); g.ellipse(a[0] * T + (k - 1) * 5, a[1] * T - 6 - k * 6, 9 - k, 3.4, 0, 0, 7); g.fill();
      }
    });
    /* 온천 김이 고이는 웅덩이 */
    [[6.5, 19], [30.5, 21]].forEach(function (a, i) {
      g.fillStyle = 'rgba(120,196,206,0.55)';
      g.beginPath(); g.ellipse(a[0] * T, a[1] * T, 26, 12, 0, 0, 7); g.fill();
      g.fillStyle = 'rgba(226,250,255,0.30)';
      g.beginPath(); g.ellipse(a[0] * T - 6, a[1] * T - 2, 12, 4, 0, 0, 7); g.fill();
    });
    /* 돌 디딤길 */
    for (var s2 = 0; s2 < 26; s2++) {
      var sx = p.hash(s2, 13) * gw * T, sy = 8 * T + p.hash(s2, 17) * 12 * T;
      g.fillStyle = 'rgba(176,180,168,0.55)';
      g.beginPath(); g.ellipse(sx, sy, 7, 3.4, 0, 0, 7); g.fill();
    }
  }
  function dressSky(g, gw, gh) {
    var p = P();
    /* 은빛 대리석 난간 · 부유 화단 · 수정 등불 */
    [[6, 8], [10, 8], [14, 8], [26, 8], [30, 8], [34, 8]].forEach(function (a) {
      g.fillStyle = 'rgba(222,232,250,0.85)'; g.fillRect(a[0] * T - 10, a[1] * T, 20, 5);
      g.fillStyle = 'rgba(160,180,220,0.7)'; g.fillRect(a[0] * T - 12, a[1] * T + 5, 24, 3);
      g.fillStyle = 'rgba(255,255,255,0.55)'; g.fillRect(a[0] * T - 10, a[1] * T, 20, 1.5);
    });
    [[3, 9], [37, 9], [12, 19], [28, 19], [20, 22]].forEach(function (a, i) {
      g.fillStyle = 'rgba(240,246,255,0.9)';
      g.beginPath(); g.ellipse(a[0] * T, a[1] * T + 10, 16, 7, 0, 0, 7); g.fill();
      g.fillStyle = 'rgba(180,206,244,0.8)';
      g.beginPath(); g.ellipse(a[0] * T, a[1] * T + 14, 16, 5, 0, 0, 7); g.fill();
      drawProp(g, 'floatrock', a[0] * T, a[1] * T + 4, 0.7);
      for (var f = 0; f < 3; f++) {
        g.fillStyle = f % 2 ? 'rgba(255,236,170,0.9)' : 'rgba(190,225,255,0.9)';
        g.fillRect(a[0] * T - 10 + f * 9, a[1] * T - 2 - (f % 2) * 4, 3, 3);
      }
    });
    /* 별빛 꽃 — 잔디 대신 */
    for (var i = 0; i < 120; i++) {
      var fx = p.hash(i, 3) * gw * T, fy = p.hash(i, 11) * gh * T;
      var tw = 0.35 + 0.5 * Math.abs(Math.sin(i * 1.7));
      g.fillStyle = i % 3 ? 'rgba(255,244,200,' + tw.toFixed(2) + ')' : 'rgba(190,224,255,' + tw.toFixed(2) + ')';
      g.fillRect(fx, fy, 2, 2);
    }
    /* 수정 기둥 */
    [[9, 12], [31, 12], [16, 20], [24, 20]].forEach(function (a) {
      g.fillStyle = 'rgba(180,220,255,0.35)';
      g.beginPath(); g.moveTo(a[0] * T, a[1] * T - 30); g.lineTo(a[0] * T + 6, a[1] * T - 8);
      g.lineTo(a[0] * T, a[1] * T + 4); g.lineTo(a[0] * T - 6, a[1] * T - 8); g.closePath(); g.fill();
      g.fillStyle = 'rgba(255,255,255,0.55)';
      g.fillRect(a[0] * T - 1, a[1] * T - 26, 2, 22);
    });
    /* 구름 조각 */
    for (var c = 0; c < 26; c++) {
      var cx = p.hash(c, 7) * gw * T, cy = p.hash(c, 13) * gh * T;
      g.fillStyle = 'rgba(255,255,255,0.16)';
      g.beginPath(); g.ellipse(cx, cy, 16, 5, 0, 0, 7); g.fill();
    }
  }
  function dressDesert(g, gw, gh) {
    var p = P();
    /* 대상로 흙길 · 천막 그늘 */
    for (var i = 0; i < 30; i++) {
      var sx = p.hash(i, 21) * gw * T, sy = 6 * T + p.hash(i, 23) * 18 * T;
      g.fillStyle = 'rgba(196,152,96,0.35)';
      g.fillRect(sx, sy, 10, 4);
    }
    [[3.4, 18.2], [16.4, 21.4], [28.4, 21.2], [35.4, 18.4]].forEach(function (a) { drawProp(g, 'palm', a[0] * T, a[1] * T + 26, 0.95); });
    [[6.2, 20.4], [22.4, 18.4]].forEach(function (a) { drawProp(g, 'tent', a[0] * T, a[1] * T + 24, 0.85); });
    [[12.4, 12.2], [18.4, 14.4], [26.4, 12.4], [32.4, 20.2]].forEach(function (a) { drawProp(g, 'pottery', a[0] * T, a[1] * T + 22, 0.9); });
    drawProp(g, 'cart', 24.4 * T, 22.4 * T + 10, 0.9);
    drawProp(g, 'rock', 8.4 * T, 12.4 * T, 0.7);
    /* 모래 능선 하이라이트 */
    for (var k = 0; k < 70; k++) {
      var hx = p.hash(k, 3) * gw * T, hy = p.hash(k, 7) * gh * T;
      g.fillStyle = 'rgba(255,238,190,0.18)';
      g.fillRect(hx, hy, 14 + (k % 4) * 6, 2);
    }
  }
  function dressByeolbit(g, gw, gh) {
    var p = P();
    /* 왕도 정원 — 꽃화단 · 생울타리 · 깃발 */
    for (var i = 0; i < 40; i++) {
      var fx = p.hash(i, 31) * gw * T, fy = 4 * T + p.hash(i, 37) * 20 * T;
      if (fx > 480 && fx < 800 && fy > 160 && fy < 560) continue;
      g.fillStyle = i % 2 ? 'rgba(232,120,140,0.75)' : 'rgba(246,214,128,0.75)';
      g.fillRect(fx, fy, 3, 2); g.fillRect(fx + 3, fy + 1, 2, 2);
      g.fillStyle = 'rgba(90,150,70,0.7)'; g.fillRect(fx + 1, fy + 3, 2, 3);
    }
    [[3.4, 8.4], [36.4, 8.4], [3.4, 20.4], [36.4, 20.4]].forEach(function (a) { drawProp(g, 'flowpot', a[0] * T, a[1] * T + 24, 1.0); });
    [[13.4, 21.4], [25.4, 21.4]].forEach(function (a) { drawProp(g, 'banner', a[0] * T, a[1] * T + 26, 0.95); });
    [[7.4, 16.4], [31.4, 16.4], [17.4, 3.4], [22.4, 3.4]].forEach(function (a) { drawProp(g, 'lantern', a[0] * T, a[1] * T + 24, 0.95); });
    /* 잔디 결 */
    for (var k = 0; k < 90; k++) {
      var gx = p.hash(k, 41) * gw * T, gy = p.hash(k, 43) * gh * T;
      g.fillStyle = 'rgba(210,236,160,0.10)';
      g.fillRect(gx, gy, 12, 3);
    }
  }

  /* 마을 거리 잔디·빈터를 채우는 잔소품 산개 (충돌 없음) */
  var SCATTER = {
    port: ['barrel', 'crates', 'net', 'pottery', 'wheel', 'well'],
    onsen: ['rock', 'cushion', 'teatable', 'lantern', 'tree', 'reeds'],
    desert: ['pottery', 'crates', 'cushion', 'tent', 'rock', 'palm'],
    sky: ['starlamp', 'crystal', 'statue', 'floatrock'],
    byeolbit: ['flowpot', 'lantern', 'crates', 'banner', 'lily', 'tree']
  };
  function scatterDeco(g, id, gw, gh) {
    var list = SCATTER[id]; if (!list) return;
    var p = P();
    for (var y = 3; y < gh - 2; y++) {
      for (var x = 1; x < gw - 1; x++) {
        var h1 = p.hash(x * 13 + 7, y * 17 + 3);
        if (h1 < 0.68) continue;
        var k = list[Math.floor(p.hash(x * 5, y * 11) * list.length) % list.length];
        var sс = 0.52 + p.hash(x, y) * 0.3;
        drawProp(g, k, x * T + T / 2, y * T + T * 1.05, sс);
        if (h1 > 0.94) {
          g.fillStyle = 'rgba(0,0,0,0.16)';
          g.beginPath(); g.ellipse(x * T + T / 2, y * T + T * 1.02, 9, 3, 0, 0, 7); g.fill();
        }
      }
    }
  }

  var steams = [];
  var DRESS_KEYS = {
    port: ['boat', 'crates', 'barrel', 'net', 'lamp', 'pottery', 'wheel'],
    onsen: ['rock', 'cushion', 'teatable', 'yukata', 'lantern', 'palm'],
    desert: ['palm', 'tent', 'pottery', 'crates', 'cushion', 'rock', 'cart'],
    sky: ['starlamp', 'crystal', 'statue', 'floatrock'],
    byeolbit: ['flowpot', 'lantern', 'crates', 'banner', 'lily']
  };
  function propsReady(id) {
    var keys = DRESS_KEYS[id] || [], all = true;
    for (var i = 0; i < keys.length; i++) {
      var im = null;
      try { im = window.RG_A2 && RG_A2.get('prop.' + keys[i]); } catch (e) {}
      if (!im) { all = false; continue; }
      if (!im.naturalWidth) {
        all = false;
        if (!im.__rgw) {
          im.__rgw = 1;
          im.addEventListener('load', function () { try { RG_TA.invalidate(); } catch (e) {} });
        }
      }
    }
    return all;
  }
  function dress(id, g, gw, gh) {
    window.__dressTries = (window.__dressTries || 0) + 1;
    if (!propsReady(id)) { window.__dressMiss = (window.__dressMiss || 0) + 1; return; }
    window.__dressHit = (window.__dressHit || 0) + 1;
    if (id === 'port') dressPort(g, gw, gh);
    else if (id === 'onsen') dressOnsen(g, gw, gh);
    else if (id === 'desert') dressDesert(g, gw, gh);
    else if (id === 'sky') dressSky(g, gw, gh);
    else if (id === 'byeolbit') dressByeolbit(g, gw, gh);
    try { scatterDeco(id, g, gw, gh); } catch (e) {}
  }

  /* ---------- 캐시 ---------- */
  function bgspec(id) {
    var s = S();
    var key = id + '|' + season() + '|' + (nightOn() ? 1 : 0) + '|' + ((s && s.month) || 4);
    return key;
  }
  var SPEC = {
    byeolbit: { gw: 40, gh: 28, paint: byeolbitBg },
    port: { gw: PORT_GW, gh: PORT_GH, paint: portBg },
    onsen: { gw: 40, gh: 28, paint: onsenBg },
    sea: { gw: 26, gh: 20, paint: seaBg },
    island: { gw: 44, gh: 36, paint: islandBg },
    desert: { gw: 40, gh: 28, paint: desertBg },
    sky: { gw: 40, gh: 28, paint: skyBg }
  };
  function bg(id) {
    if (!SPEC[id]) id = 'byeolbit';
    var key = bgspec(id), sp = SPEC[id];
    if (CACHE[key]) return CACHE[key];
    var p = P();
    var c = p.make(sp.gw * T, sp.gh * T), g = p.fit(c.getContext('2d'), false);
    /* 16비트 새 배경(town16) — 텍스처가 준비되면 그쪽이 그린다 */
    var done = false, broke = false;
    try { if (window.RG_T16 && RG_T16.ready()) done = RG_T16.paint(id, g, sp.gw, sp.gh) === true; } catch (e) { done = false; broke = true; }
    if (!done) {
      try { sp.paint(g, sp.gw, sp.gh); } catch (e2) { broke = true; }
    }
    if (!done) { try { dress(id, g, sp.gw, sp.gh); } catch (e) { broke = true; } }
    /* 어떤 이유로든 바닥이 단색으로 비면 다시 깔아 둔다 — 깡통 마을 방지 */
    if (broke) {
      try {
        var gr0 = g.createLinearGradient(0, 0, 0, sp.gh * T);
        gr0.addColorStop(0, '#6f9a55'); gr0.addColorStop(1, '#4c6b34');
        g.fillStyle = gr0; g.fillRect(0, 0, sp.gw * T, sp.gh * T);
        for (var q = 0; q < 900; q++) {
          var qx = (q * 137) % (sp.gw * T), qy = (q * 79) % (sp.gh * T);
          g.fillStyle = q % 3 ? 'rgba(120,160,90,0.35)' : 'rgba(70,110,60,0.30)';
          g.fillRect(qx, qy, 3, 2);
        }
      } catch (e3) {}
    }
    /* 밤·계절 색조 */
    if (nightOn()) {
      g.fillStyle = 'rgba(16,18,58,0.34)'; g.fillRect(0, 0, sp.gw * T, sp.gh * T);
    }
    /* 텍스처가 아직 안 왔으면 캐시하지 않는다 (도착하면 다시 그린다) */
    if (done || (window.RG_T16 && RG_T16.failed())) CACHE[key] = c;
    return c;
  }
  function dims(id) { var sp = SPEC[id] || SPEC.byeolbit; return { w: sp.gw, h: sp.gh }; }

  /* ---------- 실시간 연출 ---------- */
  var clouds = [];
  for (var ci = 0; ci < 5; ci++) clouds.push({ x: rnd(-200, 1800), y: rnd(-200, 900), r: rnd(120, 260), s: rnd(4, 9) });
  function ambient(ctx, W, H, t, id) {
    /* 구름 그림자 */
    var B = P();
    ctx.save();
    ctx.globalCompositeOperation = 'multiply';
    for (var i = 0; i < clouds.length; i++) {
      var c = clouds[i], x = ((c.x + t * 0.006 * c.s) % (W + 900)) - 450;
      var y = c.y % (H + 400);
      var gr = ctx.createRadialGradient(x, y, c.r * 0.2, x, y, c.r);
      gr.addColorStop(0, 'rgba(58,62,86,0.22)');
      gr.addColorStop(0.6, 'rgba(64,68,90,0.10)');
      gr.addColorStop(1, 'rgba(64,68,90,0)');
      ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(x, y, c.r, 0, 7); ctx.fill();
    }
    ctx.restore();
    /* 계절 입자 */
    var se = season();
    var col = se === 'p' ? ['#ffd3e2', '#ffe9f2', '#ffbcd4'] : se === 's' ? ['#fff2a8', '#d9ffcf', '#fff8c8'] :
      se === 'a' ? ['#e8a44c', '#d97b3a', '#f2c464'] : ['#ffffff', '#e8f4ff', '#d8ecff'];
    var n = se === 'w' ? 42 : 26;
    for (var k = 0; k < n; k++) {
      var sp = 12 + (k % 5) * 7;
      var px = (k * 137 + t * 0.02 * sp) % (W + 60) - 30;
      var py = (k * 79 + t * 0.012 * (16 + (k % 4) * 9)) % (H + 60) - 30;
      var sway = Math.sin(t / 900 + k) * (se === 'p' ? 12 : 5);
      ctx.fillStyle = col[k % 3];
      ctx.globalAlpha = 0.55 + (k % 4) * 0.12;
      if (se === 'a') ctx.fillRect(px + sway, py, 3, 2);
      else if (se === 'w') ctx.fillRect(px + sway, py, 2, 2);
      else { ctx.beginPath(); ctx.ellipse(px + sway, py, 2.4, 1.6, Math.sin(t / 700 + k) * 0.6, 0, 7); ctx.fill(); }
    }
    ctx.globalAlpha = 1;
    if (id === 'desert') {
      /* 열기 아지랑이 · 모래 먼지 */
      for (var dm = 0; dm < 22; dm++) {
        var dx3 = (dm * 173 + t * 0.03 * (10 + dm % 5)) % (W + 80) - 40;
        var dy3 = (dm * 97 + t * 0.008 * (14 + dm % 6)) % (H + 40) - 20;
        ctx.fillStyle = 'rgba(255,238,190,' + (0.10 + (dm % 4) * 0.03).toFixed(2) + ')';
        ctx.fillRect(dx3, dy3, 2, 2);
      }
      ctx.save(); ctx.globalCompositeOperation = 'screen';
      for (var hm = 0; hm < 5; hm++) {
        var hy2 = (H * 0.3) + hm * 47 + Math.sin(t / 700 + hm) * 5;
        var hgd = ctx.createLinearGradient(0, hy2, 0, hy2 + 14);
        hgd.addColorStop(0, 'rgba(255,230,170,0)');
        hgd.addColorStop(0.5, 'rgba(255,236,190,0.055)');
        hgd.addColorStop(1, 'rgba(255,230,170,0)');
        ctx.fillStyle = hgd; ctx.fillRect(0, hy2, W, 14);
      }
      ctx.restore();
    } else if (id === 'sky') {
      /* 별 반짝임 · 흐르는 구름 */
      for (var sk = 0; sk < 26; sk++) {
        var sx2 = (sk * 191 + t * 0.004) % (W + 40);
        var sy2 = (sk * 113) % (H * 0.6);
        var tw = 0.3 + 0.7 * Math.abs(Math.sin(t / 900 + sk));
        ctx.fillStyle = 'rgba(255,255,240,' + (tw * 0.5).toFixed(2) + ')';
        ctx.fillRect(sx2, sy2, 2, 2);
      }
      for (var cl = 0; cl < 5; cl++) {
        var cx3 = ((t * (0.008 + cl * 0.002) + cl * 260) % (W + 400)) - 200;
        var cy3 = H * (0.18 + cl * 0.12);
        var cgd = ctx.createRadialGradient(cx3, cy3, 6, cx3, cy3, 130);
        cgd.addColorStop(0, 'rgba(255,255,255,0.16)');
        cgd.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = cgd;
        ctx.beginPath(); ctx.ellipse(cx3, cy3, 130, 26, 0, 0, 7); ctx.fill();
      }
    }
  }

  /* 물·분수·룬·등불의 빛 (배경 위, 캐릭터 아래) */
  function under(ctx, id, ox, oy, ts, t) {
    var X = function (x) { return ox + x * ts; }, Y = function (y) { return oy + y * ts; };
    var B = P();
    if (window.RG_T16 && RG_T16.ready()) {
      try { RG_T16.under(ctx, id, ox, oy, ts, t); return; } catch (eU) {}
    }
    if (id === 'byeolbit') {
      /* 운하 물결 */
      for (var x = 6; x <= 31; x++) {
        for (var k = 0; k < 2; k++) {
          var wy = 20 + k, ph = (t / 700 + x * 0.5 + k) % 1;
          var wx = X(x) + ph * ts;
          ctx.fillStyle = 'rgba(200,240,255,' + (0.16 + 0.12 * Math.sin(t / 500 + x)).toFixed(2) + ')';
          ctx.fillRect(wx, Y(wy) + 12 + k * 4, ts * 0.32, 1.6);
        }
      }
      /* 연못 물결 */
      for (var i = 0; i < 6; i++) {
        var a = t / 1400 + i;
        var rr = 8 + (i % 3) * 6;
        ctx.strokeStyle = 'rgba(214,246,255,' + (0.18 + 0.1 * Math.sin(a * 2)).toFixed(2) + ')';
        ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.ellipse(X(34.8) + Math.cos(a) * 26, Y(3.5) + Math.sin(a) * 14, rr, rr * 0.42, 0, 0, 7); ctx.stroke();
      }
      /* 룬 마법진 빛 */
      var rg = 0.20 + 0.10 * Math.sin(t / 620);
      var gr = ctx.createRadialGradient(X(4.5), Y(13.6), 2, X(4.5), Y(13.6), ts * 1.5);
      gr.addColorStop(0, 'rgba(130,210,255,' + rg.toFixed(2) + ')');
      gr.addColorStop(1, 'rgba(120,190,255,0)');
      ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(X(4.5), Y(13.6), ts * 1.5, 0, 7); ctx.fill();
      /* 분수 아래 빛 */
      fountainGlow(ctx, X(19.9), Y(12.2) + ts * 0.4, ts, t, 0.16);
      /* 가로등 빛 */
      [[8, 13], [13, 13], [25, 13], [30, 13], [8, 19], [31, 19], [17, 7], [22, 7]].forEach(function (l, i2) {
        lampGlow(ctx, X(l[0] + 0.5), Y(l[1]) + ts * 0.3, ts * 0.55, t + i2 * 300, nightOn() ? 0.34 : 0.12);
      });
      lampGlow(ctx, X(4.5), Y(13.6) - ts * 0.2, ts * 0.8, t, 0.16);
    } else if (id === 'port') {
      for (var px = 0; px < 40; px++) {
        for (var k2 = 0; k2 < 2; k2++) {
          var yy = 19 + k2 * 2, ph2 = (t / 900 + px * 0.4) % 1;
          ctx.fillStyle = 'rgba(220,250,255,' + (0.14 + 0.1 * Math.sin(t / 600 + px)).toFixed(2) + ')';
          ctx.fillRect(X(px) + ph2 * ts, Y(yy) + 8, ts * 0.4, 1.6);
        }
      }
      for (var i3 = 0; i3 < 5; i3++) {
        var a3 = t / 1600 + i3 * 1.3;
        ctx.strokeStyle = 'rgba(220,250,255,0.16)'; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.ellipse(X(28) + Math.cos(a3) * 40, Y(21) + Math.sin(a3) * 22, 14, 6, 0, 0, 7); ctx.stroke();
      }
      [[13, 9], [24, 9], [8, 15], [26, 15], [33, 10]].forEach(function (l2, i4) {
        lampGlow(ctx, X(l2[0] + 0.5), Y(l2[1]) + ts * 0.3, ts * 0.6, t + i4 * 260, nightOn() ? 0.36 : 0.13);
      });
      /* 등대 회전광 */
      var la = (t / 2600) * Math.PI * 2;
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      var lg = ctx.createRadialGradient(X(34), Y(5), 4, X(34), Y(5), ts * 5);
      lg.addColorStop(0, 'rgba(255,240,180,' + (nightOn() ? 0.5 : 0.24) + ')');
      lg.addColorStop(0.4, 'rgba(255,230,150,0.10)');
      lg.addColorStop(1, 'rgba(255,230,150,0)');
      ctx.fillStyle = lg; ctx.beginPath(); ctx.arc(X(34), Y(5), ts * 5, 0, 7); ctx.fill();
      ctx.fillStyle = 'rgba(255,248,210,' + (nightOn() ? 0.18 : 0.10) + ')';
      for (var b2 = 0; b2 < 60; b2++) {
        var ang = la + b2 * 0.012;
        ctx.fillRect(X(34) + Math.cos(ang) * (20 + b2 * 3), Y(5) + Math.sin(ang) * (14 + b2 * 2), 3, 2);
      }
      ctx.restore();
    } else if (id === 'onsen') {
      /* 온천 수면 반짝임 */
      for (var i5 = 0; i5 < 10; i5++) {
        var a5 = t / 1800 + i5;
        ctx.strokeStyle = 'rgba(230,250,250,0.16)'; ctx.lineWidth = 1.1;
        ctx.beginPath(); ctx.ellipse(X(6.5) + Math.cos(a5) * 34, Y(19) + Math.sin(a5) * 20, 12, 5, 0, 0, 7); ctx.stroke();
      }
      [[7, 11], [12, 11], [23, 11], [32, 11], [16, 15], [25, 15], [9, 22], [26, 22]].forEach(function (l3, i6) {
        lampGlow(ctx, X(l3[0] + 0.5), Y(l3[1]) + ts * 0.25, ts * 0.55, t + i6 * 210, nightOn() ? 0.36 : 0.14);
      });
    } else if (id === 'desert') {
      /* 오아시스 수면 반짝임 */
      for (var i7 = 0; i7 < 12; i7++) {
        var a7 = t / 1500 + i7;
        ctx.strokeStyle = 'rgba(210,248,255,' + (0.13 + 0.08 * Math.sin(a7 * 2)).toFixed(2) + ')';
        ctx.lineWidth = 1.1;
        ctx.beginPath(); ctx.ellipse(X(9) + Math.cos(a7) * 46, Y(20) + Math.sin(a7) * 34, 16, 5, 0, 0, 7); ctx.stroke();
      }
      [[15, 7], [27, 7], [33, 14], [22, 19], [6, 16]].forEach(function (l4, i9) {
        lampGlow(ctx, X(l4[0] + 0.5), Y(l4[1]) + ts * 0.3, ts * 0.6, t + i9 * 240, nightOn() ? 0.42 : 0.15);
      });
      /* 신전 태양빛 */
      var sunA = nightOn() ? 0.20 : 0.34 + 0.06 * Math.sin(t / 900);
      var sg2 = ctx.createRadialGradient(X(33.5), Y(11), 4, X(33.5), Y(11), ts * 2.6);
      sg2.addColorStop(0, 'rgba(255,226,150,' + sunA.toFixed(2) + ')');
      sg2.addColorStop(1, 'rgba(255,200,110,0)');
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = sg2; ctx.beginPath(); ctx.arc(X(33.5), Y(11), ts * 2.6, 0, 7); ctx.fill(); ctx.restore();
    } else if (id === 'sky') {
      /* 수정 빛 */
      var dc2 = decor();
      dc2.crystals.forEach(function (r, i10) {
        lampGlow(ctx, X(r[0] + 0.5), Y(r[1] - 0.4), ts * (i10 % 2 ? 0.7 : 0.9), t + i10 * 200,
          nightOn() ? 0.40 : 0.20);
      });
      /* 별빛 신전 광휘 */
      var hg = ctx.createRadialGradient(X(19.5), Y(3), 4, X(19.5), Y(3), ts * 3.2);
      hg.addColorStop(0, 'rgba(190,225,255,' + (0.18 + 0.08 * Math.sin(t / 700)).toFixed(2) + ')');
      hg.addColorStop(1, 'rgba(170,210,255,0)');
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = hg; ctx.beginPath(); ctx.arc(X(19.5), Y(3), ts * 3.2, 0, 7); ctx.fill(); ctx.restore();
      /* 다리 위 흐르는 빛 */
      for (var b3 = 0; b3 < 4; b3++) {
        var br = dc2.bridges[b3];
        var ph3 = (t / 1800 + b3 * 0.25) % 1;
        var lx = X(br[0] + (br[2] - br[0]) * ph3), ly = Y(br[1] + (br[3] - br[1]) * 0.5) + ts * 0.4;
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = 'rgba(200,240,255,0.5)';
        ctx.beginPath(); ctx.ellipse(lx, ly, 7, 3, 0, 0, 7); ctx.fill(); ctx.restore();
      }
    }
  }
  function lampGlow(ctx, x, y, r, t, a) {
    var flick = a * (0.82 + 0.18 * Math.sin(t / 380) + 0.06 * Math.sin(t / 97));
    var gr = ctx.createRadialGradient(x, y, 1, x, y, r);
    gr.addColorStop(0, 'rgba(255,226,150,' + flick.toFixed(3) + ')');
    gr.addColorStop(0.45, 'rgba(255,200,110,' + (flick * 0.42).toFixed(3) + ')');
    gr.addColorStop(1, 'rgba(255,190,90,0)');
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); ctx.restore();
  }
  function fountainGlow(ctx, x, y, ts, t, a) {
    var gr = ctx.createRadialGradient(x, y, 2, x, y, ts * 2.2);
    gr.addColorStop(0, 'rgba(200,240,255,' + (a + 0.05 * Math.sin(t / 500)).toFixed(2) + ')');
    gr.addColorStop(1, 'rgba(160,220,255,0)');
    ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(x, y, ts * 2.2, 0, 7); ctx.fill();
  }

  /* 캐릭터 위: 분수 물줄기·증기·깃발·부유 수정·등불배 */
  function over(ctx, id, ox, oy, ts, t) {
    var X = function (x) { return ox + x * ts; }, Y = function (y) { return oy + y * ts; };
    if (window.RG_T16 && RG_T16.ready()) {
      try { RG_T16.over(ctx, id, ox, oy, ts, t); return; } catch (eO) {}
    }
    if (id === 'byeolbit') {
      /* 2단 분수 물줄기 */
      var fx = X(19.9), fy = Y(12.2) + ts * 0.30;
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      for (var i = 0; i < 16; i++) {
        var ph = ((t / 900 + i / 16) % 1);
        var ang = i / 16 * Math.PI * 2;
        var rr = 10 + ph * ts * 0.75;
        var hj = ts * 0.55 * (1 - ph) + 4;
        ctx.fillStyle = 'rgba(210,244,255,' + (0.5 * (1 - ph)).toFixed(2) + ')';
        ctx.fillRect(fx + Math.cos(ang) * rr, fy - hj, 2, 2);
      }
      ctx.fillStyle = 'rgba(230,250,255,0.55)';
      ctx.fillRect(fx - 1, fy - ts * 0.62, 2, ts * 0.5);
      ctx.restore();
      /* 깃발 펄럭임 */
      [7, 9].forEach(function (yy, k) {
        [17.2, 22.2].forEach(function (xx) {
          var bx = X(xx), by = Y(yy) + ts * 0.9 - 74;
          ctx.fillStyle = 'rgba(120,64,150,0.95)';
          ctx.beginPath();
          ctx.moveTo(bx, by);
          for (var s = 0; s <= 8; s++) {
            var w = s / 8;
            ctx.lineTo(bx + w * 22 + Math.sin(t / 240 + s * 0.7 + k) * 2 * w, by + 2 + Math.sin(t / 300 + s + k) * 1.4);
          }
          for (var s2 = 8; s2 >= 0; s2--) {
            var w2 = s2 / 8;
            ctx.lineTo(bx + w2 * 22 + Math.sin(t / 240 + s2 * 0.7 + k) * 2 * w2, by + 16);
          }
          ctx.closePath(); ctx.fill();
          ctx.fillStyle = 'rgba(250,220,140,0.95)';
          ctx.fillRect(bx + 8, by + 6, 3, 3);
        });
      });
      /* 부유 수정 */
      [[6.4, 10.4], [1.6, 9.4]].forEach(function (c, i2) {
        var bob = Math.sin(t / 700 + i2 * 1.7) * 5;
        var cx2 = X(c[0]), cy2 = Y(c[1]) + ts * 0.4 + bob;
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        var gr = ctx.createRadialGradient(cx2, cy2, 1, cx2, cy2, 22);
        gr.addColorStop(0, 'rgba(150,220,255,0.45)'); gr.addColorStop(1, 'rgba(120,200,255,0)');
        ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(cx2, cy2, 22, 0, 7); ctx.fill(); ctx.restore();
        ctx.fillStyle = '#8fd8ff'; ctx.fillRect(cx2 - 4, cy2 - 8, 8, 14);
        ctx.fillStyle = '#d8f4ff'; ctx.fillRect(cx2 - 4, cy2 - 8, 3, 14);
        ctx.fillStyle = '#4a8ab0'; ctx.fillRect(cx2 + 2, cy2 - 6, 2, 10);
      });
      /* 등불배 (운하를 천천히 오간다) */
      var boatX = 6 + ((t / 9000) % 1) * 25;
      var bx2 = X(boatX), by2 = Y(20.6) + ts * 0.55;
      ctx.fillStyle = '#6b4a2c'; ctx.fillRect(bx2 - 12, by2 - 6, 26, 7);
      ctx.fillStyle = '#8a6440'; ctx.fillRect(bx2 - 12, by2 - 6, 26, 2);
      ctx.fillStyle = '#3d2c1c'; ctx.fillRect(bx2 - 6, by2 - 3, 12, 3);
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      var lg2 = ctx.createRadialGradient(bx2 + 9, by2 - 12, 1, bx2 + 9, by2 - 12, 18);
      lg2.addColorStop(0, 'rgba(255,224,150,0.7)'); lg2.addColorStop(1, 'rgba(255,210,120,0)');
      ctx.fillStyle = lg2; ctx.beginPath(); ctx.arc(bx2 + 9, by2 - 12, 18, 0, 7); ctx.fill(); ctx.restore();
      ctx.fillStyle = '#f2d79a'; ctx.fillRect(bx2 + 7, by2 - 16, 5, 6);
      /* 반딧불 (밤) */
      if (nightOn()) {
        for (var f = 0; f < 18; f++) {
          var fxp = (f * 211 + t * 0.02) % 1200, fyp = (f * 97 + Math.sin(t / 900 + f) * 40) % 700;
          ctx.fillStyle = 'rgba(220,255,150,' + (0.4 + 0.4 * Math.abs(Math.sin(t / 700 + f))).toFixed(2) + ')';
          ctx.fillRect(fxp, fyp, 2, 2);
        }
      }
    } else if (id === 'port') {
      /* 파도 거품 */
      for (var i2 = 0; i2 < 26; i2++) {
        var px2 = (i2 * 53 + t * 0.02) % 1280;
        var py2 = Y(22.4) + Math.sin(t / 500 + i2) * 3 + (i2 % 3) * 10;
        if (py2 > Y(19) - 6 && py2 < Y(27)) {
          ctx.fillStyle = 'rgba(240,252,255,' + (0.18 + 0.14 * Math.sin(t / 400 + i2)).toFixed(2) + ')';
          ctx.fillRect(px2, py2, 10, 2);
        }
      }
      /* 갈매기 */
      for (var g2 = 0; g2 < 4; g2++) {
        var gx = ((t * 0.03 + g2 * 320) % 1400) - 100, gy = Y(3 + g2 * 2) + Math.sin(t / 700 + g2) * 8;
        ctx.strokeStyle = 'rgba(250,250,255,0.8)'; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(gx - 5, gy); ctx.lineTo(gx, gy - 3); ctx.lineTo(gx + 5, gy); ctx.stroke();
      }
      /* 부두 등불·뱃머리 물보라 */
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      for (var s3 = 0; s3 < 10; s3++) {
        var q = (t / 600 + s3 / 10) % 1;
        ctx.fillStyle = 'rgba(230,250,255,' + (0.5 * (1 - q)).toFixed(2) + ')';
        ctx.fillRect(X(27.5) - 14 + s3 * 3, Y(22.0) - q * 16 - 4, 2, 2);
      }
      ctx.restore();
      /* 온천 아님: 등불배 대신 먼 바다 배들 물결 */
    } else if (id === 'onsen') {
      /* 수증기 */
      for (var i3 = 0; i3 < 22; i3++) {
        var ph = ((t / 2600 + i3 / 22) % 1);
        var sx = X(6.5) + Math.sin(i3 * 2.1) * 28 + Math.sin(t / 900 + i3) * 10;
        var sy = Y(19) - ph * ts * 2.6;
        var al = 0.22 * (1 - ph);
        ctx.fillStyle = 'rgba(236,248,250,' + al.toFixed(3) + ')';
        ctx.beginPath(); ctx.arc(sx, sy, 8 + ph * 12, 0, 7); ctx.fill();
      }
      /* 붉은 단풍 잎 (계절 무관 은은하게) */
      for (var m2 = 0; m2 < 10; m2++) {
        var mx = ((t * 0.01 + m2 * 137) % 1300), my = Y(1) + ((t * 0.02 + m2 * 91) % 700);
        ctx.fillStyle = 'rgba(214,104,58,0.55)';
        ctx.fillRect(mx + Math.sin(t / 600 + m2) * 6, my, 3, 2);
      }
    }
  }


  /* ---------- 건물 간판(그림 기호) ----------
     이름표 대신, 문 위에 걸린 작은 나무 간판에 상점·여관·대장간 같은 그림 기호를 새긴다.
     멀리서도 건물만 보고 무엇인지 알 수 있게 하는 것이 목적. */
  var SIGN_OF = {
    castle: 'crown', temple: 'star', academy: 'book', tower: 'orb', barracks: 'sword',
    mart: 'basket', tailor: 'needle', guild: 'scroll', smith: 'hammer', inn: 'bed',
    lea_house: 'home', kailyn_house: 'home', luna_house: 'scroll',
    lighthouse: 'beacon', tradehall: 'scale', harbortavern: 'mug', fishmarket: 'fish', marina_house: 'home',
    bathhouse: 'steam', ryokan: 'bed', herbworkshop: 'leaf', teahouse: 'cup', yuna_house: 'home',
    zahira_tent: 'tent', bazaar: 'basket', desert_inn: 'bed', desert_oasis: 'palm', desert_temple: 'sun',
    desert_stable: 'horseshoe', sky_temple: 'star', sky_exchange: 'wing', sky_inn: 'bed',
    sky_observatory: 'telescope', edel_manor: 'gem', home: 'home', night: 'moon', den: 'cards'
  };
  function glyph(g, key) {
    /* 12x12 상자(0~12) 안에 한 가지 색으로 그린다. 좌상단이 (0,0). */
    function R(x, y, w, h) { g.fillRect(x, y, w, h); }
    switch (key) {
      case 'crown': R(1, 8, 10, 2); g.beginPath(); g.moveTo(1, 8); g.lineTo(1, 3); g.lineTo(3.6, 5.2);
        g.lineTo(6, 2); g.lineTo(8.4, 5.2); g.lineTo(11, 3); g.lineTo(11, 8); g.closePath(); g.fill(); break;
      case 'star': g.beginPath(); g.moveTo(6, 1); g.lineTo(7.6, 4.6); g.lineTo(11, 6); g.lineTo(7.6, 7.4);
        g.lineTo(6, 11); g.lineTo(4.4, 7.4); g.lineTo(1, 6); g.lineTo(4.4, 4.6); g.closePath(); g.fill(); break;
      case 'book': R(1.5, 2, 9, 8);
        g.save(); g.globalCompositeOperation = 'destination-out'; R(2.6, 3, 7, 1); g.restore();
        R(5.6, 2, 0.9, 8); break;
      case 'orb': g.beginPath(); g.arc(6, 6.6, 4.2, 0, 7); g.fill();
        g.save(); g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.arc(4.6, 5.4, 1.4, 0, 7); g.fill(); g.restore();
        R(5.4, 0.6, 1.2, 1.6); break;
      case 'sword': R(5.4, 1, 1.2, 7); R(3, 8, 6, 1.2); R(5.4, 9.2, 1.2, 2); break;
      case 'basket': g.beginPath(); g.moveTo(2, 5); g.lineTo(10, 5); g.lineTo(9, 10.5); g.lineTo(3, 10.5); g.closePath(); g.fill();
        g.save(); g.globalCompositeOperation = 'destination-out'; R(2.2, 7, 7.6, 1); g.restore();
        g.beginPath(); g.arc(6, 5, 3.4, 3.34, 6.08); g.lineWidth = 1; g.stroke(); break;
      case 'needle': R(3, 9.6, 5.6, 1.1); R(8.4, 3.2, 1.1, 6.6);
        g.beginPath(); g.arc(4.2, 8.6, 1.7, 0, 7); g.fill(); break;
      case 'scroll': R(2, 3, 8, 6.4); R(1.2, 2.2, 1.6, 8); R(9.2, 2.2, 1.6, 8);
        g.save(); g.globalCompositeOperation = 'destination-out'; R(3.4, 5, 5.2, 0.9); g.restore(); break;
      case 'hammer': R(4.8, 4, 1.2, 7); R(2, 2, 7.4, 2.4); R(7.6, 1.4, 1.8, 3.6); break;
      case 'bed': R(1, 3, 2.4, 7); R(1, 7, 10, 2.6); R(3, 5.4, 3.2, 1.8); R(9, 5.4, 2, 1.8); break;
      case 'home': g.beginPath(); g.moveTo(6, 1.6); g.lineTo(11, 6.2); g.lineTo(9.6, 6.2); g.lineTo(9.6, 10.4);
        g.lineTo(2.4, 10.4); g.lineTo(2.4, 6.2); g.lineTo(1, 6.2); g.closePath(); g.fill();
        g.save(); g.globalCompositeOperation = 'destination-out'; R(5, 7.6, 2, 2.8); g.restore(); break;
      case 'beacon': g.beginPath(); g.moveTo(4.4, 10.6); g.lineTo(5.4, 3.4); g.lineTo(6.6, 3.4); g.lineTo(7.6, 10.6);
        g.closePath(); g.fill(); R(4.2, 2, 3.6, 1.4);
        for (var b = 0; b < 3; b++) { R(2.2 - b * 0.2, 4 - b * 1.6, 1.4, 0.9); R(8.4 + b * 0.2, 4 - b * 1.6, 1.4, 0.9); } break;
      case 'scale': R(5.4, 1.6, 1.2, 8.4); R(2, 3, 8, 1); R(1, 9.8, 10, 1.2);
        g.beginPath(); g.moveTo(2.6, 4); g.lineTo(0.8, 8.2); g.lineTo(4.4, 8.2); g.closePath(); g.fill();
        g.beginPath(); g.moveTo(9.4, 4); g.lineTo(7.6, 8.2); g.lineTo(11.2, 8.2); g.closePath(); g.fill(); break;
      case 'mug': R(2, 3.6, 6.4, 6.6); R(8.6, 5, 2.2, 1); R(10.2, 5.6, 1.1, 2.6); R(8.6, 8.2, 2.2, 1); R(2, 2, 6.4, 1.2); break;
      case 'fish': g.beginPath(); g.ellipse(5.6, 6.2, 4, 2.6, 0, 0, 7); g.fill();
        g.beginPath(); g.moveTo(9.2, 6.2); g.lineTo(11.6, 3.4); g.lineTo(11.6, 9); g.closePath(); g.fill(); break;
      case 'steam': for (var s2 = 0; s2 < 3; s2++) {
          g.beginPath(); g.moveTo(2.4 + s2 * 3.2, 10.6); g.quadraticCurveTo(1 + s2 * 3.2, 7, 2.8 + s2 * 3.2, 4.2);
          g.lineWidth = 1.4; g.stroke(); }
        R(1.4, 10.6, 9.2, 1.2); break;
      case 'leaf': g.beginPath(); g.moveTo(2.4, 9.8); g.quadraticCurveTo(3.2, 2.2, 10.4, 2);
        g.quadraticCurveTo(10, 9.4, 2.4, 9.8); g.fill(); R(2.4, 9.4, 5.4, 1); break;
      case 'cup': g.beginPath(); g.moveTo(2.2, 4.4); g.lineTo(9.4, 4.4); g.lineTo(8.6, 9.2); g.lineTo(3, 9.2); g.closePath(); g.fill();
        R(1.4, 10.2, 9.6, 1.2); g.beginPath(); g.moveTo(9.4, 5.2); g.quadraticCurveTo(11.8, 6.2, 9.6, 7.6); g.lineWidth = 1; g.stroke();
        g.beginPath(); g.moveTo(4.4, 3.4); g.quadraticCurveTo(5.6, 2, 4.6, 0.8); g.lineWidth = 0.9; g.stroke(); break;
      case 'tent': g.beginPath(); g.moveTo(6, 1.6); g.lineTo(11.2, 10.6); g.lineTo(0.8, 10.6); g.closePath(); g.fill();
        g.save(); g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.moveTo(6, 5);
        g.lineTo(8.4, 10.6); g.lineTo(3.6, 10.6); g.closePath(); g.fill(); g.restore(); break;
      case 'palm': R(4.8, 5, 1.4, 6);
        for (var f2 = 0; f2 < 4; f2++) { g.beginPath(); g.moveTo(5.4, 5); g.quadraticCurveTo(2 + f2 * 2.6, 1.4, 6, 2.4);
          g.lineWidth = 1.2; g.stroke(); } break;
      case 'sun': g.beginPath(); g.arc(6, 6, 3.2, 0, 7); g.fill();
        for (var r2 = 0; r2 < 6; r2++) { var ang = r2 * Math.PI / 3; R(6 + Math.cos(ang) * 4.4 - 0.6, 6 + Math.sin(ang) * 4.4 - 0.6, 1.2, 1.2); } break;
      case 'gem': g.beginPath(); g.moveTo(6, 1); g.lineTo(11, 5); g.lineTo(6, 11); g.lineTo(1, 5); g.closePath(); g.fill();
        g.save(); g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.moveTo(6, 2.4);
        g.lineTo(9.4, 5); g.lineTo(6, 9.4); g.lineTo(2.6, 5); g.closePath(); g.fill(); g.restore(); break;
      case 'telescope': g.save(); g.translate(6, 6.4); g.rotate(-0.6); R(-5, -1.4, 9, 2.8); R(4, -2, 1.8, 4);
        g.restore(); R(2.6, 8.8, 1.2, 2.4); R(8.2, 8.8, 1.2, 2.4); R(1.4, 10.6, 9.2, 1); break;
      case 'wing': for (var w2 = 0; w2 < 3; w2++) { g.beginPath(); g.moveTo(1.4, 9.4 - w2 * 2.4);
          g.quadraticCurveTo(5.4, 4.6 - w2 * 2.2, 10.6, 3.4 - w2 * 1.6); g.lineWidth = 1.4; g.stroke(); } break;
      case 'horseshoe': g.beginPath(); g.arc(6, 7.4, 4.2, Math.PI, 0); g.lineTo(10.2, 10.8); g.lineTo(8.6, 10.8);
        g.lineTo(8.6, 7.4); g.arc(6, 7.4, 2.6, 0, Math.PI, true); g.lineTo(3.4, 10.8); g.lineTo(1.8, 10.8); g.closePath(); g.fill(); break;
      case 'moon': g.beginPath(); g.arc(6, 6, 4.4, 0, 7); g.fill();
        g.save(); g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.arc(7.8, 4.8, 4, 0, 7); g.fill(); g.restore(); break;
      case 'cards': R(2.2, 3, 5.4, 7.4); R(5.4, 1.8, 5.4, 7.4);
        g.save(); g.globalCompositeOperation = 'destination-out'; R(6.4, 3.2, 3.4, 4.8); g.restore(); break;
      default: g.beginPath(); g.arc(6, 6, 3.6, 0, 7); g.fill();
    }
  }
  var glyphCache = {};
  function glyphCanvas(key, px) {
    var ck = key + '|' + px;
    if (glyphCache[ck]) return glyphCache[ck];
    var c = document.createElement('canvas');
    c.width = c.height = Math.max(8, Math.round(px));
    var g = c.getContext('2d');
    g.setTransform(c.width / 12, 0, 0, c.height / 12, 0, 0);
    g.fillStyle = '#f1dcae'; g.strokeStyle = '#f1dcae';
    glyph(g, key || 'home');
    glyphCache[ck] = c;
    return c;
  }
  /* 문 위에 걸린 간판 한 장. x = 문 중심, yTop = 건물 위쪽 기준선, s = 크기(칸) */
  function sign(ctx, key, x, yTop, s) {
    s = Math.max(0.72, Math.min(1.35, s || 1));
    var w = 17 * s, h = 13 * s, bx = x - w / 2, by = yTop;
    ctx.save();
    /* 거는 줄 */
    ctx.strokeStyle = 'rgba(38,26,18,0.85)';
    ctx.lineWidth = Math.max(1, 1.1 * s);
    ctx.beginPath(); ctx.moveTo(bx + w * 0.16, by - 5 * s); ctx.lineTo(bx + w * 0.26, by);
    ctx.moveTo(bx + w * 0.84, by - 5 * s); ctx.lineTo(bx + w * 0.74, by); ctx.stroke();
    /* 판 */
    ctx.fillStyle = 'rgba(20,13,9,0.42)';
    ctx.beginPath(); ctx.ellipse(bx + w / 2, by + h + 1.5 * s, w * 0.46, 2.2 * s, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#3b2617';
    ctx.beginPath(); ctx.moveTo(bx + 1.6 * s, by); ctx.lineTo(bx + w - 1.6 * s, by);
    ctx.lineTo(bx + w, by + 1.8 * s); ctx.lineTo(bx + w, by + h - 1.8 * s);
    ctx.lineTo(bx + w - 1.6 * s, by + h); ctx.lineTo(bx + 1.6 * s, by + h);
    ctx.lineTo(bx, by + h - 1.8 * s); ctx.lineTo(bx, by + 1.8 * s); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(214,176,106,0.9)'; ctx.lineWidth = Math.max(1, 1.1 * s); ctx.stroke();
    ctx.fillStyle = 'rgba(244,226,186,0.10)';
    ctx.fillRect(bx + 1.6 * s, by + 1.4 * s, w - 3.2 * s, h - 2.8 * s);
    /* 그림 기호 — 오프스크린에 그려 얹는다(합성 모드가 배경을 파내지 않게) */
    var gs = Math.max(9, Math.round(11 * s));
    var gi = glyphCanvas(key || 'home', gs);
    ctx.drawImage(gi, Math.round(bx + (w - gs) / 2), Math.round(by + (h - gs) / 2), gs, gs);
    ctx.restore();
  }

  window.RG_TA = {
    T: T, tile: tile, tileImg: tileImg, drawProp: drawProp, bld: bld, prop: prop,
    bg: bg, dims: dims, under: under, over: over, ambient: ambient, season: season, nightOn: nightOn,
    sign: sign, signOf: function (k) { return SIGN_OF[k] || 'home'; },
    flowers: flowers, pave: pave, softEdge: softEdge, lampGlow: lampGlow, fountainGlow: fountainGlow,
    invalidate: function () { CACHE = {}; tileCache = {}; }
  };
})();
