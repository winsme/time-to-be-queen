/* ================= 여왕이 되는 시간 — pixel.js =================
   공용 도트(픽셀아트) 그래픽 엔진 — 16비트 고밀도판 (100% 오리지널)
   - 한 타일 32×32 아트 픽셀 · 캐릭터 32×48 · 4방향 × 3프레임
   - 지형은 다중 음영·디더·입체 베벨로 촘촘하게: 벽돌길, 모래길, 풀숲, 물결, 암반
   - 스프라이트는 1px 외곽선 + 3단 음영 (16비트 후기 리파인 톤)
   - 지역별 타일셋 6종(숲/신전/마왕령/설원/화산/하늘) + 동굴 암반
   ================================================================ */
(function () {
  'use strict';
  var P = {};
  const ART = 32;          /* 한 타일의 아트 픽셀 수 */

  /* ---------------- basics ---------------- */
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function hash(x, y) {
    /* 32비트 정확 곱(Math.imul)으로 섞는다 — 큰 인자에서도 고른 분포 */
    var n = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263)) | 0;
    n = n ^ 0x5bf03635;
    n = n ^ (n >>> 13);
    n = Math.imul(n, 1274126177);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
  }
  function make(w, h) {
    var c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(w));
    c.height = Math.max(1, Math.round(h));
    return c;
  }
  function fit(ctx, on) {
    if (!ctx) return ctx;
    ctx.imageSmoothingEnabled = !!on;
    if ('mozImageSmoothingEnabled' in ctx) ctx.mozImageSmoothingEnabled = !!on;
    if ('webkitImageSmoothingEnabled' in ctx) ctx.webkitImageSmoothingEnabled = !!on;
    return ctx;
  }
  function rect(ctx, x, y, w, h, col) {
    ctx.fillStyle = col;
    ctx.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h)));
  }
  function px(ctx, x, y, col) { ctx.fillStyle = col; ctx.fillRect(Math.round(x), Math.round(y), 1, 1); }
  function ell(ctx, cx, cy, rx, ry, col) {
    ctx.fillStyle = col;
    cx = Math.round(cx); cy = Math.round(cy); rx = Math.max(1, Math.round(rx)); ry = Math.max(1, Math.round(ry));
    for (var y = -ry; y <= ry; y++) {
      var w = Math.round(rx * Math.sqrt(Math.max(0, 1 - (y * y) / (ry * ry))));
      if (w >= 0) ctx.fillRect(cx - w, cy + y, w * 2 + 1, 1);
    }
  }
  function ringPx(ctx, cx, cy, rx, ry, col) {
    ctx.fillStyle = col;
    for (var a = 0; a < 96; a++) {
      var t = a / 96 * Math.PI * 2;
      ctx.fillRect(Math.round(cx + Math.cos(t) * rx), Math.round(cy + Math.sin(t) * ry), 1, 1);
    }
  }
  function linePx(ctx, x0, y0, x1, y1, col) {
    ctx.fillStyle = col;
    x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
    var dx = Math.abs(x1 - x0), dy = Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1, err = dx - dy;
    for (var i = 0; i < 400; i++) {
      ctx.fillRect(x0, y0, 1, 1);
      if (x0 === x1 && y0 === y1) break;
      var e2 = 2 * err;
      if (e2 > -dy) { err -= dy; x0 += sx; }
      if (e2 < dx) { err += dx; y0 += sy; }
    }
  }
  /* 색 유틸 — 팔레트를 코드에서 파생시켜 음영 단계를 만든다 */
  function hex2rgb(h) {
    h = String(h).trim();
    /* rgba()/rgb() 문자열도 받아 준다 — 그라데이션에 섞여도 검게 죽지 않게 */
    var m2 = h.match(/rgba?\(([^)]+)\)/i);
    if (m2) {
      var parts = m2[1].split(',').map(function (v) { return parseFloat(v); });
      return [parts[0] || 0, parts[1] || 0, parts[2] || 0];
    }
    h = h.replace('#', '');
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    var n = parseInt(h, 16);
    if (isNaN(n)) return [0, 0, 0];
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  function rgb2hex(r, g, b) {
    function c(v) { v = clamp(Math.round(v), 0, 255); return (v < 16 ? '0' : '') + v.toString(16); }
    return '#' + c(r) + c(g) + c(b);
  }
  function shade(col, amt) {
    var c = hex2rgb(col);
    if (amt >= 0) return rgb2hex(c[0] + (255 - c[0]) * amt, c[1] + (255 - c[1]) * amt, c[2] + (255 - c[2]) * amt);
    return rgb2hex(c[0] * (1 + amt), c[1] * (1 + amt), c[2] * (1 + amt));
  }
  function mix(a, b, t) {
    var x = hex2rgb(a), y = hex2rgb(b);
    return rgb2hex(x[0] + (y[0] - x[0]) * t, x[1] + (y[1] - x[1]) * t, x[2] + (y[2] - x[2]) * t);
  }
  /* 세로 그라데이션 채우기 — 16비트 특유의 부드러운 면을 만든다 */
  function vgrad(ctx, x, y, w, h, c1, c2) {
    x = Math.round(x); y = Math.round(y); w = Math.round(w); h = Math.round(h);
    if (h <= 0 || w <= 0) return;
    var a = hex2rgb(c1), b = hex2rgb(c2);
    for (var i = 0; i < h; i++) {
      var t = h > 1 ? i / (h - 1) : 0;
      ctx.fillStyle = rgb2hex(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t);
      ctx.fillRect(x, y + i, w, 1);
    }
  }
  /* 타원형 그라데이션 — 나무 수관·구체에 입체감을 준다 */
  function ballGrad(ctx, cx, cy, rx, ry, cTop, cBot) {
    cx = Math.round(cx); cy = Math.round(cy); rx = Math.max(1, Math.round(rx)); ry = Math.max(1, Math.round(ry));
    var a = hex2rgb(cTop), b = hex2rgb(cBot);
    for (var y = -ry; y <= ry; y++) {
      var t = (y + ry) / (2 * ry);
      var w = Math.round(rx * Math.sqrt(Math.max(0, 1 - (y * y) / (ry * ry))));
      ctx.fillStyle = rgb2hex(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t);
      ctx.fillRect(cx - w, cy + y, w * 2 + 1, 1);
    }
  }
  /* 1px 디더 알갱이 — 흙·모래·암석 표면 */
  function grain(ctx, x, y, w, h, col, n, seed) {
    ctx.fillStyle = col;
    for (var i = 0; i < n; i++) {
      var gx = x + Math.floor(hash(seed + i * 13, seed * 3 + i) * w);
      var gy = y + Math.floor(hash(seed * 7 + i, seed + i * 5) * h);
      ctx.fillRect(gx, gy, 1, 1);
    }
  }
  /* 알파 마스크로 실루엣 외곽선(1px) — 픽셀아트 캐릭터의 생명선 */
  function outline(cvs, col, thin) {
    var w = cvs.width, h = cvs.height;
    var src = cvs.getContext('2d').getImageData(0, 0, w, h).data;
    var out = make(w, h), og = out.getContext('2d');
    og.fillStyle = col;
    function solid(x, y) { return x >= 0 && y >= 0 && x < w && y < h && src[(y * w + x) * 4 + 3] > 26; }
    for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) {
      if (solid(x, y)) continue;
      var near = solid(x - 1, y) || solid(x + 1, y) || solid(x, y - 1) || solid(x, y + 1);
      if (!near && !thin) near = solid(x - 1, y - 1) || solid(x + 1, y - 1) || solid(x - 1, y + 1) || solid(x + 1, y + 1);
      if (near) og.fillRect(x, y, 1, 1);
    }
    og.drawImage(cvs, 0, 0);
    return out;
  }

  /* ---------------- sprite sheets (문자 도트) ---------------- */
  function sheet(rows2, pal) {
    var w = 0;
    for (var i = 0; i < rows2.length; i++) w = Math.max(w, rows2[i].length);
    return { rows: rows2, pal: pal || {}, w: w, h: rows2.length };
  }
  function bake(s, palOverride) {
    var pal = {};
    for (var k0 in (s.pal || {})) pal[k0] = s.pal[k0];
    for (var k2 in (palOverride || {})) pal[k2] = palOverride[k2];
    var c = make(s.w, s.h), g = c.getContext('2d');
    for (var y = 0; y < s.h; y++) {
      var row = s.rows[y] || '';
      for (var x = 0; x < row.length; x++) {
        var ch = row.charAt(x);
        if (ch === '.' || ch === ' ') continue;
        var col = pal[ch];
        if (!col) continue;
        g.fillStyle = col;
        g.fillRect(x, y, 1, 1);
      }
    }
    return c;
  }
  function drawC(ctx, cvs, x, y, flip, scale) {
    if (!cvs) return;
    scale = scale || 1;
    ctx.save();
    if (flip) {
      ctx.translate(Math.round(x + cvs.width * scale), Math.round(y));
      ctx.scale(-1, 1);
      ctx.drawImage(cvs, 0, 0, cvs.width * scale, cvs.height * scale);
    } else {
      ctx.drawImage(cvs, Math.round(x), Math.round(y), cvs.width * scale, cvs.height * scale);
    }
    ctx.restore();
  }

  /* ---------------- 지역 팔레트 ---------------- */
  /* 키 이름은 기존 코드와의 호환을 위해 유지하고, 음영 단계를 파생시킨다 */
  var TH = {
    forest: {
      name: '별빛 숲', g1: '#4b7a42', g2: '#436e3c', g3: '#5d8c4e', grass: '#7cb85f', path1: '#b19268', path2: '#9c7f59',
      stone: '#8f8a7c', water: '#2c6a8c', water2: '#68b0cd', wall: '#5a4630', leaf: '#3f7a3a', leaf2: '#6aa855', fog: 'rgba(12,26,18,0.26)',
      caveFloor: '#5b4835', caveFloor2: '#4a3a2b', caveWall: '#5f4d3c', caveWall2: '#40342a', torch: '#ffb45a', sky: '#16241a'
    },
    temple: {
      name: '고대 신전', g1: '#a9a294', g2: '#9d9689', g3: '#b7b0a0', grass: '#83996a', path1: '#d8c8a0', path2: '#c2b189',
      stone: '#c9c1b0', water: '#4a6d78', water2: '#9fd0d8', wall: '#8a8172', leaf: '#6f8f56', leaf2: '#93b273', fog: 'rgba(30,26,34,0.24)',
      caveFloor: '#6a6152', caveFloor2: '#544c3f', caveWall: '#74695c', caveWall2: '#4a453b', torch: '#ffd07a', sky: '#1e1c26'
    },
    dark: {
      name: '마왕령', g1: '#41334a', g2: '#372a3f', g3: '#4d3d57', grass: '#63506e', path1: '#5f4a63', path2: '#4d3b52',
      stone: '#564a5f', water: '#a63b1c', water2: '#ffb066', wall: '#2a2032', leaf: '#3d3048', leaf2: '#6a4a78', fog: 'rgba(20,6,14,0.42)',
      caveFloor: '#4b3a4a', caveFloor2: '#3c2d3b', caveWall: '#523a58', caveWall2: '#33243a', torch: '#ff8a4a', sky: '#120a16'
    },
    snow: {
      name: '얼음 설산', g1: '#e6eff6', g2: '#dbe8f2', g3: '#f7fcff', grass: '#bcd8c2', path1: '#cbdbe8', path2: '#b3c8d8',
      stone: '#c2ced9', water: '#8fc4dd', water2: '#e6f8ff', wall: '#8fa6b8', leaf: '#7fa88a', leaf2: '#aed6b8', fog: 'rgba(200,226,244,0.22)',
      caveFloor: '#a3b6c9', caveFloor2: '#8ba0b4', caveWall: '#b3c4d2', caveWall2: '#7f95a8', torch: '#ffd39a', sky: '#cfe4f4'
    },
    volcano: {
      name: '화산 용암 유적', g1: '#503029', g2: '#442821', g3: '#5e3a2f', grass: '#6b4a34', path1: '#76432f', path2: '#633528',
      stone: '#744c3c', water: '#f4701f', water2: '#ffc266', wall: '#3a2019', leaf: '#4a3020', leaf2: '#7a5433', fog: 'rgba(80,20,8,0.28)',
      caveFloor: '#5b372c', caveFloor2: '#4a2b22', caveWall: '#61362a', caveWall2: '#3f241c', torch: '#ff9a3a', sky: '#1a0c08'
    },
    sky: {
      name: '하늘 부유 성채', g1: '#dfeaf7', g2: '#eaf3fb', g3: '#cfdff0', grass: '#bcd9ea', path1: '#f8fbff', path2: '#e2edf8',
      stone: '#d3dded', water: '#a9c6e6', water2: '#ffffff', wall: '#9fb4cc', leaf: '#a8c8b0', leaf2: '#dcf0dc', fog: 'rgba(190,214,240,0.24)',
      caveFloor: '#c4d1e3', caveFloor2: '#b0bed4', caveWall: '#d3ddec', caveWall2: '#aebdd4', torch: '#ffe1a0', sky: '#e8f2ff'
    }
  };

  /* ================= 지형 타일 (32×32) ================= */
  /* kind: grass/path/stone/water/bridge/lava/wall/floor/cave/cavewall/void */

  /* 부드러운 값 노이즈 — 타일 경계 없이 이어지는 유기적 색 얼룩 */
  function vn(wx, wy, scale, seed) {
    var fx = wx / scale, fy = wy / scale;
    var x0 = Math.floor(fx), y0 = Math.floor(fy);
    var tx = fx - x0, ty = fy - y0;
    tx = tx * tx * (3 - 2 * tx); ty = ty * ty * (3 - 2 * ty);
    function h(a, b) { return hash(a * 37 + seed, b * 17 + seed * 5); }
    var a00 = h(x0, y0), a10 = h(x0 + 1, y0), a01 = h(x0, y0 + 1), a11 = h(x0 + 1, y0 + 1);
    return (a00 * (1 - tx) + a10 * tx) * (1 - ty) + (a01 * (1 - tx) + a11 * tx) * ty;
  }
  function fbm(wx, wy, scale, seed) {
    return vn(wx, wy, scale, seed) * 0.62 + vn(wx, wy, scale * 0.42, seed + 11) * 0.38;
  }
  /* 노이즈로 3~4색을 섞어 칠한다 (디더링 포함) — 16비트 지형의 결 */
  function noiseBase(ctx, x, y, wx0, wy0, cols, scale, seed, warp) {
    var img = ctx.createImageData(32, 32);
    var d = img.data;
    var rgb = cols.map(hex2rgb);
    var maxc = rgb.length - 1;
    for (var py = 0; py < 32; py++) for (var px2 = 0; px2 < 32; px2++) {
      var wx = wx0 + px2, wy = wy0 + py;
      var n = fbm(wx, wy, scale, seed);
      if (warp) n = n * 0.72 + vn(wx, wy, scale * 2.6, seed + 31) * 0.28;
      n = clamp(n * 0.94 + 0.03, 0, 0.9999);
      var k = n * maxc;
      var i0 = Math.floor(k), t = k - i0;
      var a = rgb[i0], b = rgb[Math.min(maxc, i0 + 1)];
      var o = ((py * 32) + px2) * 4;
      /* 두 색 사이를 그대로 섞는다 — 16비트 특유의 매끈한 면 */
      d[o] = a[0] + (b[0] - a[0]) * t;
      d[o + 1] = a[1] + (b[1] - a[1]) * t;
      d[o + 2] = a[2] + (b[2] - a[2]) * t;
      d[o + 3] = 255;
    }
    ctx.putImageData(img, Math.round(x), Math.round(y));
  }

  function grassTile(ctx, x, y, T, tx, ty, v, tid) {
    var base = T.g1;
    var cols = [shade(T.g2, -0.10), shade(T.g2, 0.02), shade(T.g1, 0.06), shade(T.g3, 0.10)];
    if (tid === 'snow') cols = ['#d3e2ee', '#e2eef7', '#f0f8fd', '#ffffff'];
    if (tid === 'dark') cols = [shade(T.g2, -0.16), T.g2, shade(T.g1, 0.05), shade(T.g3, 0.12)];
    if (tid === 'volcano') cols = [shade(T.g2, -0.12), T.g2, shade(T.g1, 0.06), shade(T.g3, 0.08)];
    noiseBase(ctx, x, y, tx * ART, ty * ART, cols, 15, 3 + (v || 0), true);
    /* 풀결 — 낮은 대비의 점묘. 규칙적인 무늬가 보이지 않게 세계 좌표로 흩는다 */
    var dark = shade(T.g1, -0.22), mid2 = shade(T.g1, 0.02), lite = shade(T.grass, 0.04), hi = shade(T.grass, 0.20);
    var cnt = 20 + Math.floor(vn(tx * ART, ty * ART, 26, 61) * 24);
    for (var i = 0; i < cnt; i++) {
      var wx = tx * ART + hash(tx * 977 + i * 131, ty * 613 + i * 79) * 32;
      var wy = ty * ART + hash(tx * 211 + i * 47, ty * 887 + i * 23) * 32;
      var gx = x + (wx - tx * ART) | 0, gy = y + (wy - ty * ART) | 0;
      var tone = hash(wx | 0, wy | 0);
      ctx.fillStyle = tone > 0.86 ? hi : (tone > 0.52 ? lite : (tone > 0.22 ? mid2 : dark));
      ctx.fillRect(gx, gy, 1, 1);
      if (tone > 0.93) ctx.fillRect(gx, gy - 1, 1, 2);
    }
    /* 드문 풀포기 */
    if (hash(tx * 7 + 3, ty * 11 + 5) > 0.72) {
      var tx0 = x + 6 + Math.floor(hash(tx + 4, ty + 9) * 18), ty0 = y + 8 + Math.floor(hash(tx + 11, ty) * 16);
      rect(ctx, tx0, ty0 - 3, 1, 3, shade(T.g1, -0.3));
      rect(ctx, tx0 + 2, ty0 - 4, 1, 4, shade(T.g1, -0.24));
      rect(ctx, tx0 - 2, ty0 - 2, 1, 2, shade(T.g1, -0.32));
      px(ctx, tx0 + 1, ty0 - 5, hi); px(ctx, tx0 - 1, ty0 - 4, lite);
    }
    if (tid === 'snow') grain(ctx, x, y, 32, 32, '#ffffff', 60, tx * 3 + ty * 7);
  }

  function pathTile(ctx, x, y, T, tx, ty, v, tid) {
    var cols = [shade(T.path2, -0.08), T.path2, T.path1, shade(T.path1, 0.10)];
    if (tid === 'snow') cols = ['#b9cbd9', '#cbdbE7', '#dbe9f2', '#eef7fc'];
    noiseBase(ctx, x, y, tx * ART, ty * ART, cols, 13, 21 + (v || 0), true);
    /* 흙 알갱이 — 낮은 대비로 촘촘히 */
    grain(ctx, x, y, 32, 32, 'rgba(84,58,34,0.06)', 170, tx * 11 + ty * 5);
    grain(ctx, x, y, 32, 32, 'rgba(255,248,230,0.05)', 140, tx * 3 + ty * 13 + 7);
    /* 작은 자갈 — 위는 빛, 아래는 그림자 */
    var stones = 3 + Math.floor(hash(tx, ty) * 3);
    for (var s = 0; s < stones; s++) {
      var sx = x + 3 + Math.floor(hash(tx * 5 + s, ty * 3) * 26);
      var sy = y + 3 + Math.floor(hash(tx * 2, ty * 7 + s) * 26);
      var w = 1 + Math.floor(hash(tx + s, ty + s) * 2);
      px(ctx, sx, sy + 1, 'rgba(70,46,26,0.22)');
      px(ctx, sx, sy, 'rgba(240,228,200,0.55)');
      if (w > 1) px(ctx, sx + 1, sy, 'rgba(200,180,150,0.4)');
    }
    /* 수레바퀴 자국 같은 옅은 결 */
    if (hash(tx + 6, ty) > 0.82) {
      var ry0 = y + 6 + Math.floor(hash(tx, ty + 2) * 20);
      for (var rx0 = 0; rx0 < 32; rx0++) px(ctx, x + rx0, ry0 + Math.round(Math.sin(rx0 * 0.2) * 1.2), 'rgba(120,88,52,0.16)');
    }
    if (tid === 'snow') grain(ctx, x, y, 32, 32, 'rgba(255,255,255,0.6)', 70, tx + ty * 3);
  }

  /* 벽돌·판석 길 */
  function stoneTile(ctx, x, y, T, tx, ty, v, tid) {
    var warm = tid === 'snow' ? T.stone : mix(T.stone, T.path1, 0.34);
    var mortar = shade(warm, -0.50);
    rect(ctx, x, y, 32, 32, mortar);
    var bw = 8, bh = 8, gap = 1;
    for (var ry = 0; ry < 4; ry++) {
      var off = (ry % 2) ? -4 : 0;
      for (var rx = 0; rx < 5; rx++) {
        var bx = x + off + rx * (bw + gap);
        var by = y + ry * (bh + gap);
        var cx0 = Math.max(x, bx), cw = Math.min(x + 32, bx + bw) - cx0;
        if (cw <= 0) continue;
        var seed = hash(tx * 17 + rx * 3 + ry * 5, ty * 23 + ry * 7 + rx);
        var tone = shade(warm, (seed - 0.5) * 0.16);
        vgrad(ctx, cx0, by, cw, bh, shade(tone, 0.12), shade(tone, -0.10));
        /* 둥근 모서리 */
        if (bx >= x) { px(ctx, bx, by, mortar); px(ctx, bx, by + bh - 1, mortar); }
        if (bx + bw <= x + 32) { px(ctx, bx + bw - 1, by, mortar); px(ctx, bx + bw - 1, by + bh - 1, mortar); }
        /* 위·왼쪽 빛, 아래·오른쪽 그늘 */
        rect(ctx, cx0 + 1, by + 1, Math.max(0, cw - 2), 1, shade(tone, 0.34));
        rect(ctx, cx0 + 1, by + bh - 2, Math.max(0, cw - 2), 1, shade(tone, -0.32));
        if (bx >= x) rect(ctx, bx + 1, by + 1, 1, bh - 2, shade(tone, 0.20));
        if (bx + bw <= x + 32) rect(ctx, bx + bw - 2, by + 1, 1, bh - 2, shade(tone, -0.22));
        /* 표면 결 */
        if (seed > 0.72) { px(ctx, cx0 + 3, by + 3, shade(tone, 0.26)); px(ctx, cx0 + 4, by + 3, shade(tone, 0.1)); }
        if (seed < 0.24) { px(ctx, cx0 + 2, by + 5, shade(tone, -0.26)); px(ctx, cx0 + 3, by + 4, shade(tone, -0.16)); }
      }
    }
    /* 이끼·풀 — 틈에서 자란 결 */
    if (hash(tx * 3 + 7, ty * 5 + 11) > 0.7) {
      var mx = x + 4 + Math.floor(hash(tx, ty + 3) * 24), my = y + 4 + Math.floor(hash(tx + 3, ty) * 24);
      px(ctx, mx, my, shade(T.g1, -0.05)); px(ctx, mx + 1, my, shade(T.g1, 0.12)); px(ctx, mx, my + 1, shade(T.g1, -0.2));
    }
  }

  function waterTile(ctx, x, y, T, tx, ty, v, tid) {
    var deep = shade(T.water, -0.30), mid = T.water, lite = T.water2;
    var cols = [deep, mid, mix(mid, lite, 0.35), mix(lite, '#ffffff', 0.12)];
    noiseBase(ctx, x, y, tx * ART, ty * ART, cols, 18, 5, true);
    /* 물결 — 연속 좌표로 위상을 잡아 타일 이음매를 지운다 */
    var wx0 = tx * ART;
    for (var i = 0; i < 4; i++) {
      var wy = y + 4 + i * 8;
      for (var wx = 0; wx < 32; wx++) {
        var ph = Math.sin((wx0 + wx) * 0.22 + i * 1.9 + ty * 3.1);
        if (ph > 0.45) {
          px(ctx, x + wx, wy + (ph > 0.8 ? -1 : 0), 'rgba(255,255,255,' + (0.10 + ph * 0.16).toFixed(2) + ')');
          px(ctx, x + wx, wy + 1 + (ph > 0.8 ? -1 : 0), 'rgba(20,60,80,0.16)');
        }
      }
    }
    /* 반짝임 */
    for (var s = 0; s < 3; s++) {
      var sx = x + Math.floor(hash(tx + s, ty + 3) * 30), sy = y + Math.floor(hash(tx * 3, ty + s) * 30);
      rect(ctx, sx, sy, 2, 1, 'rgba(255,255,255,0.5)');
    }
  }

  function lavaTile(ctx, x, y, T, tx, ty, v) {
    var cols = ['#8a2408', '#c8400f', '#f4701f', '#ffb050'];
    noiseBase(ctx, x, y, tx * ART, ty * ART, cols, 14, 9, true);
    for (var i = 0; i < 3; i++) {
      var ly = y + 4 + i * 10;
      for (var lx = 0; lx < 32; lx++) {
        var ph = Math.sin((tx * ART + lx) * 0.19 + i * 2.3);
        if (ph > 0.55) px(ctx, x + lx, ly, '#ffe09a');
      }
    }
    grain(ctx, x, y, 32, 32, 'rgba(50,12,4,0.4)', 18, tx + ty * 5);
  }

  function bridgeTile(ctx, x, y, T, tx, ty, v) {
    var base = '#8a6a42';
    for (var p = 0; p < 4; p++) {
      var px0 = x + p * 8;
      vgrad(ctx, px0, y, 8, 32, shade(base, 0.14), shade(base, -0.16));
      rect(ctx, px0, y, 1, 32, '#523a22');
      rect(ctx, px0 + 7, y, 1, 32, '#3f2c1a');
      rect(ctx, px0 + 1, y, 1, 32, 'rgba(255,230,190,0.10)');
      for (var gl = 0; gl < 4; gl++) {
        var gy = y + 3 + Math.floor(hash(tx + p, ty + gl) * 26);
        rect(ctx, px0 + 2, gy, 4, 1, 'rgba(70,48,26,0.28)');
      }
      px(ctx, px0 + 3, y + 5, '#c9a06a'); px(ctx, px0 + 3, y + 27, '#c9a06a');
    }
    rect(ctx, x, y + 15, 32, 1, 'rgba(60,40,20,0.45)');
  }

  /* 절벽·암벽 — 남쪽이 땅이면 단면(수직 줄무늬), 아니면 꼭대기 */
  function wallTile(ctx, x, y, T, tx, ty, v, tid, nb) {
    var base = T.wall;
    var face = !nb || !nb.s || (nb.s !== 'wall' && nb.s !== 'cavewall');
    var capTop = !nb || !nb.n || (nb.n !== 'wall' && nb.n !== 'cavewall');
    /* 이미지 암벽 — 질감은 이미지, 이음새·입체는 코드로 */
    var cim = imgTile('cliff', tid);
    if (cim) {
      if (face) {
        ctx.drawImage(cim, x, y);
        ctx.fillStyle = 'rgba(0,0,0,0.34)'; ctx.fillRect(x, y, 32, 3);
        ctx.fillStyle = 'rgba(0,0,0,0.16)'; ctx.fillRect(x, y + 3, 32, 2);
        ctx.fillStyle = 'rgba(0,0,0,0.20)'; ctx.fillRect(x, y + 28, 32, 4);
        /* 세로 균열 몇 줄 */
        for (var ci2 = 0; ci2 < 3; ci2++) {
          var cxx = x + Math.floor(hash(tx * 13 + ci2, ty * 7) * 30);
          var clen = 8 + Math.floor(hash(tx + ci2, ty * 3) * 16);
          ctx.fillStyle = 'rgba(20,14,10,0.26)';
          ctx.fillRect(cxx, y + 5, 1, clen);
          ctx.fillStyle = 'rgba(255,246,226,0.10)';
          ctx.fillRect(cxx + 1, y + 6, 1, Math.max(2, clen - 4));
        }
        if (hash(tx + 3, ty + 7) > 0.6) {
          var mv2 = x + 6 + Math.floor(hash(tx, ty + 1) * 20), mvy2 = y + 8 + Math.floor(hash(tx + 2, ty) * 16);
          ctx.fillStyle = shade(T.g1, -0.10); ctx.fillRect(mv2, mvy2, 2, 1);
          ctx.fillStyle = shade(T.g1, 0.14); ctx.fillRect(mv2, mvy2 + 1, 1, 1);
        }
      } else {
        ctx.drawImage(cim, x, y);
        ctx.fillStyle = 'rgba(255,250,235,0.10)'; ctx.fillRect(x, y, 32, 32);
        if (!nb || !nb.w || (nb.w !== 'wall' && nb.w !== 'cavewall')) { ctx.fillStyle = 'rgba(255,250,235,0.16)'; ctx.fillRect(x, y, 1, 32); }
        if (!nb || !nb.e || (nb.e !== 'wall' && nb.e !== 'cavewall')) { ctx.fillStyle = 'rgba(0,0,0,0.22)'; ctx.fillRect(x + 31, y, 1, 32); }
        if (!nb || !nb.s || (nb.s !== 'wall' && nb.s !== 'cavewall')) { ctx.fillStyle = 'rgba(0,0,0,0.24)'; ctx.fillRect(x, y + 30, 32, 2); }
      }
      if (capTop && nb && nb.n === 'grass') {
        for (var gI = 0; gI < 10; gI++) {
          var gx2 = x + Math.floor(hash(tx + gI, ty * 3) * 30);
          var gh = 1 + Math.floor(hash(tx * 5 + gI, ty) * 3);
          ctx.fillStyle = gI % 2 ? shade(T.grass, 0.05) : shade(T.g1, -0.05);
          ctx.fillRect(gx2, y - gh + 1, 1, gh);
        }
      }
      return;
    }
    if (face) {
      /* --- 절벽 단면: 세로로 쪼개진 암맥 --- */
      var rockA = shade(base, 0.42), rockB = shade(base, 0.16), rockC = shade(base, -0.10), rockD = shade(base, -0.34);
      vgrad(ctx, x, y, 32, 32, shade(base, -0.10), shade(base, -0.42));
      var px0 = 0;
      var ci = 0;
      while (px0 < 32) {
        var w = 2 + Math.floor(hash(tx * 31 + ci, ty * 17 + ci * 3) * 4);
        var r = hash(tx * 13 + ci * 7, ty * 29 + ci);
        var col = r > 0.72 ? rockA : (r > 0.44 ? rockB : (r > 0.18 ? rockC : rockD));
        var segTop = Math.floor(hash(tx + ci, ty + ci * 5) * 3);
        ctx.fillStyle = col;
        ctx.fillRect(x + px0, y + segTop, w, 32 - segTop);
        /* 기둥 좌우의 어두운 골 */
        ctx.fillStyle = shade(base, -0.52);
        ctx.fillRect(x + px0, y + segTop, 1, 32 - segTop);
        /* 기둥 안의 밝은 면 */
        if (w > 3) { ctx.fillStyle = shade(col, 0.18); ctx.fillRect(x + px0 + 2, y + segTop + 2, 1, 28 - segTop); }
        /* 위쪽 밝은 테두리 */
        ctx.fillStyle = shade(col, 0.24); ctx.fillRect(x + px0 + (w > 2 ? 1 : 0), y + segTop, Math.max(1, w - 1), 1);
        px0 += w;
        ci++;
      }
      /* 가로로 지나는 층리(지층) */
      for (var ly = 0; ly < 3; ly++) {
        var yy = y + 9 + ly * 8 + Math.floor(hash(tx + ly, ty + ly * 3) * 4);
        for (var lx = 0; lx < 32; lx++) {
          if (hash(tx * 7 + lx, ty + ly * 11) > 0.55) ctx.fillRect(x + lx, yy + (hash(lx, ly) > 0.6 ? 0 : 1), 1, 1);
        }
        ctx.fillStyle = 'rgba(0,0,0,0.16)';
        ctx.fillRect(x, yy + 2, 32, 1);
      }
      /* 그늘·이끼 */
      grain(ctx, x, y, 32, 32, 'rgba(0,0,0,0.22)', 26, tx * 5 + ty);
      if (hash(tx + 3, ty + 7) > 0.55) {
        var mv = x + 4 + Math.floor(hash(tx, ty + 1) * 24), mvy = y + 6 + Math.floor(hash(tx + 2, ty) * 20);
        px(ctx, mv, mvy, shade(T.g1, -0.10)); px(ctx, mv + 1, mvy, shade(T.g1, 0.14)); px(ctx, mv, mvy + 1, shade(T.g1, -0.24));
      }
      /* 절벽 위 그늘 — 위 타일(풀)이 만드는 그늘 */
      ctx.fillStyle = 'rgba(0,0,0,0.34)'; ctx.fillRect(x, y, 32, 3);
      ctx.fillStyle = 'rgba(0,0,0,0.16)'; ctx.fillRect(x, y + 3, 32, 2);
    } else {
      /* --- 절벽 꼭대기: 거친 암반 --- */
      noiseBase(ctx, x, y, tx * ART, ty * ART,
        [shade(base, -0.44), shade(base, -0.16), shade(base, 0.06), shade(base, 0.20)], 10, 17, true);
      /* 바위 알갱이와 금 */
      for (var i2 = 0; i2 < 5; i2++) {
        var rx2 = x + 2 + Math.floor(hash(tx * 3 + i2, ty + 5) * 28);
        var ry2 = y + 2 + Math.floor(hash(tx + 7, ty * 5 + i2) * 28);
        ell(ctx, rx2, ry2, 2 + (i2 % 2), 1, shade(base, -0.26));
        px(ctx, rx2, ry2 - 1, shade(base, 0.24));
      }
      linePx(ctx, x + 6, y + 8, x + 14, y + 14, 'rgba(0,0,0,0.26)');
      linePx(ctx, x + 14, y + 14, x + 12, y + 24, 'rgba(0,0,0,0.20)');
      grain(ctx, x, y, 32, 32, 'rgba(0,0,0,0.18)', 18, tx * 9 + ty * 3);
      grain(ctx, x, y, 32, 32, 'rgba(255,240,210,0.07)', 14, tx + ty * 7);
    }
    /* 풀숲이 위를 덮으면 가장자리에 풀잎이 삐져나온다 */
    if (capTop && nb && nb.n === 'grass') {
      for (var gI = 0; gI < 10; gI++) {
        var gx2 = x + Math.floor(hash(tx + gI, ty * 3) * 30);
        var gh = 1 + Math.floor(hash(tx * 5 + gI, ty) * 3);
        ctx.fillStyle = gI % 2 ? shade(T.grass, 0.05) : shade(T.g1, -0.05);
        ctx.fillRect(gx2, y - gh + 1, 1, gh);
      }
      ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.fillRect(x, y + 1, 32, 2);
    }
  }

  function caveWallTile(ctx, x, y, T, tx, ty, v, tid, nb) {
    var base = T.caveWall;
    var face = !nb || !nb.s || (nb.s !== 'cavewall' && nb.s !== 'wall');
    var cim2 = imgTile('cavewall', 'cave');
    if (cim2) {
      ctx.drawImage(cim2, x, y);
      if (face) {
        ctx.fillStyle = 'rgba(0,0,0,0.42)'; ctx.fillRect(x, y, 32, 3);
        ctx.fillStyle = 'rgba(0,0,0,0.24)'; ctx.fillRect(x, y + 3, 32, 2);
      } else {
        ctx.fillStyle = 'rgba(255,240,255,0.06)'; ctx.fillRect(x, y, 32, 32);
      }
      if (!nb || !nb.w || (nb.w !== 'cavewall' && nb.w !== 'wall')) { ctx.fillStyle = 'rgba(255,245,255,0.08)'; ctx.fillRect(x, y, 1, 32); }
      if (!nb || !nb.e || (nb.e !== 'cavewall' && nb.e !== 'wall')) { ctx.fillStyle = 'rgba(0,0,0,0.30)'; ctx.fillRect(x + 31, y, 1, 32); }
      if (!nb || !nb.s || (nb.s !== 'cavewall' && nb.s !== 'wall')) { ctx.fillStyle = 'rgba(0,0,0,0.28)'; ctx.fillRect(x, y + 29, 32, 3); }
      return;
    }
    if (face) {
      /* 아래로 떨어지는 암벽 — 세로 균열과 층리 */
      vgrad(ctx, x, y, 32, 32, shade(base, -0.06), shade(base, -0.46));
      var px0 = 0, ci = 0;
      while (px0 < 32) {
        var w = 2 + Math.floor(hash(tx * 41 + ci, ty * 23 + ci * 5) * 4);
        var r = hash(tx * 11 + ci * 3, ty * 31 + ci);
        var col = r > 0.7 ? shade(base, 0.26) : (r > 0.4 ? shade(base, 0.06) : shade(base, -0.18));
        var segTop = Math.floor(hash(tx + ci * 2, ty + ci) * 4);
        ctx.fillStyle = col; ctx.fillRect(x + px0, y + segTop, w, 32 - segTop);
        ctx.fillStyle = shade(base, -0.56); ctx.fillRect(x + px0, y + segTop, 1, 32 - segTop);
        if (w > 3) { ctx.fillStyle = shade(col, 0.20); ctx.fillRect(x + px0 + 2, y + segTop + 2, 1, 27 - segTop); }
        px0 += w; ci++;
      }
      for (var ly2 = 0; ly2 < 3; ly2++) {
        var yy2 = y + 10 + ly2 * 8 + Math.floor(hash(tx + ly2 * 3, ty + ly2) * 4);
        ctx.fillStyle = 'rgba(0,0,0,0.20)'; ctx.fillRect(x, yy2, 32, 1);
        for (var lx2 = 0; lx2 < 32; lx2++) if (hash(tx * 3 + lx2, ty + ly2 * 5) > 0.6) px(ctx, x + lx2, yy2 - 1, shade(base, 0.16));
      }
      ctx.fillStyle = 'rgba(0,0,0,0.40)'; ctx.fillRect(x, y, 32, 3);
      grain(ctx, x, y, 32, 32, 'rgba(0,0,0,0.24)', 22, tx * 7 + ty);
      if (hash(tx + 8, ty + 8) > 0.82) {
        px(ctx, x + 14, y + 18, '#9fe4ff'); px(ctx, x + 15, y + 18, '#d8f6ff'); px(ctx, x + 14, y + 19, '#6ab7d8');
      }
    } else {
      noiseBase(ctx, x, y, tx * ART, ty * ART, [shade(base, -0.48), shade(base, -0.20), shade(base, 0.04), shade(base, 0.18)], 11, 13, false);
      /* 지층 띠 — 가로로 흐르는 결 */
      for (var i = 0; i < 3; i++) {
        var by2 = y + 5 + i * 9 + Math.floor(hash(tx + i, ty * 3) * 3);
        var wob = Math.floor(hash(tx * 5 + i, ty) * 2);
        ctx.fillStyle = 'rgba(0,0,0,0.18)';
        ctx.fillRect(x, by2, 32, 1);
        ctx.fillStyle = 'rgba(255,240,210,0.10)';
        ctx.fillRect(x + wob, by2 + 1, 32 - wob, 1);
        for (var q2 = 0; q2 < 10; q2++) {
          if (hash(tx * 7 + q2 + i * 3, ty + i) > 0.6) px(ctx, x + Math.floor(hash(tx + q2, ty + i * 5) * 32), by2 + 3, 'rgba(0,0,0,0.16)');
        }
      }
      /* 자갈 알갱이 */
      for (var gb = 0; gb < 4; gb++) {
        var gx3 = x + 3 + Math.floor(hash(tx * 3 + gb, ty + 9) * 26);
        var gy3 = y + 3 + Math.floor(hash(tx + 11, ty * 3 + gb) * 26);
        ell(ctx, gx3, gy3, 1 + (gb % 2), 1, 'rgba(0,0,0,0.22)');
        px(ctx, gx3, gy3 - 1, 'rgba(255,240,210,0.14)');
      }
      var cx2 = x + 8 + Math.floor(hash(tx + 4, ty + 4) * 16);
      linePx(ctx, cx2, y + 3, cx2 + 3, y + 13, 'rgba(0,0,0,0.38)');
      linePx(ctx, cx2 + 3, y + 13, cx2 + 1, y + 22, 'rgba(0,0,0,0.28)');
      grain(ctx, x, y, 32, 32, 'rgba(255,240,210,0.09)', 18, tx * 5 + ty);
    }
  }

  function caveFloorTile(ctx, x, y, T, tx, ty, v, tid) {
    var a = T.caveFloor, b = T.caveFloor2;
    noiseBase(ctx, x, y, tx * ART, ty * ART, [shade(b, -0.16), b, a, shade(a, 0.12)], 12, 27, true);
    grain(ctx, x, y, 32, 32, 'rgba(0,0,0,0.24)', 60, tx * 7 + ty * 3);
    grain(ctx, x, y, 32, 32, 'rgba(255,230,190,0.06)', 20, tx * 3 + ty * 11);
    for (var s = 0; s < 4; s++) {
      var sx = x + 3 + Math.floor(hash(tx * 5 + s, ty + 2) * 26);
      var sy = y + 3 + Math.floor(hash(tx + 3, ty * 3 + s) * 26);
      px(ctx, sx, sy + 1, 'rgba(0,0,0,0.28)');
      px(ctx, sx, sy, shade(a, 0.24));
      if (s % 2) px(ctx, sx + 1, sy, shade(a, 0.1));
    }
    if (hash(tx + 2, ty + 9) > 0.88) { rect(ctx, x + 8, y + 18, 4, 1, '#cfc6b0'); px(ctx, x + 7, y + 17, '#cfc6b0'); }
  }

  function voidTile(ctx, x, y, T, tx, ty, v, tid) {
    var bg = tid === 'sky' ? '#dfeaf8' : (tid === 'snow' ? '#cfe4f4' : '#0d1a14');
    rect(ctx, x, y, 32, 32, bg);
    if (tid === 'sky' || tid === 'snow') {
      ell(ctx, x + 10, y + 8 + (tx % 3) * 2, 7, 4, 'rgba(255,255,255,0.75)');
      ell(ctx, x + 21, y + 15, 9, 5, 'rgba(255,255,255,0.6)');
      ell(ctx, x + 8, y + 23, 6, 4, 'rgba(255,255,255,0.5)');
    } else {
      for (var i = 0; i < 6; i++) px(ctx, x + Math.floor(hash(tx + i, ty + 1) * 30), y + Math.floor(hash(tx + 2, ty + i) * 30), 'rgba(210,230,255,0.55)');
    }
  }

  /* ================= 이미지 에셋 (piximg.js · 16비트 픽셀아트) =================
     생성 이미지를 누끼·리사이즈해 인라인 데이터 URI로 담아 두고, 준비되면
     도트 엔진 대신 그 이미지를 그린다. 아직 안 실렸으면 기존 절차 그래픽으로
     자연스럽게 넘어간다(로딩 중 화면이 비지 않게). */
  function imgOf(path) {
    var IMG = window.RG_IMG;
    if (!IMG) return null;
    var im = IMG[path];
    return (im && im.naturalWidth > 0) ? im : null;
  }
  var TINT = {
    forest: null,
    snow: 'rgba(226,242,255,0.58)',
    volcano: 'rgba(190,92,48,0.42)',
    dark: 'rgba(110,64,150,0.44)',
    sky: 'rgba(214,240,255,0.44)',
    temple: 'rgba(255,242,214,0.20)',
    cave: 'rgba(64,44,88,0.16)'
  };
  var imgTileCache = {};
  function imgTile(kind, tid) {
    var im = imgOf('tile.' + kind);
    if (!im) return null;
    var key = kind + '|' + tid;
    if (imgTileCache[key]) return imgTileCache[key];
    var c = make(32, 32), g = fit(c.getContext('2d'), false);
    g.drawImage(im, 0, 0, 32, 32);
    var t = TINT[tid];
    if (t) {
      g.globalCompositeOperation = 'source-atop';
      g.fillStyle = t; g.fillRect(0, 0, 32, 32);
      g.globalCompositeOperation = 'source-over';
    }
    imgTileCache[key] = c;
    return c;
  }
  /* 테마 색조를 입힌 스프라이트 사본 */
  var tintCache2 = {};
  function tintImg(im, tint, key) {
    if (!tint) return im;
    if (tintCache2[key]) return tintCache2[key];
    var c = make(im.naturalWidth, im.naturalHeight), g = fit(c.getContext('2d'), false);
    g.drawImage(im, 0, 0);
    g.globalCompositeOperation = 'source-atop';
    g.fillStyle = tint; g.fillRect(0, 0, c.width, c.height);
    g.globalCompositeOperation = 'source-over';
    tintCache2[key] = c;
    return c;
  }

  var tileCache = {};
  function tile(ctx, tid, kind, tx, ty, v, nb) {
    var T = TH[tid] || TH.forest;
    var x = tx * ART, y = ty * ART;
    v = v || 0;
    /* 벽·절벽은 이웃에 따라 모양이 달라져 매번 그린다 */
    if (kind !== 'wall' && kind !== 'cavewall') {
      var vk = (v % 4 + 4) % 4;
      var key = tid + '|' + kind + '|' + vk;
      var cc = tileCache[key];
      if (!cc) {
        cc = make(ART, ART);
        var cg = fit(cc.getContext('2d'), false);
        drawTileAt(cg, tid, kind, 0, 0, vk * 11 + 5, vk * 7 + 3, vk, null);
        tileCache[key] = cc;
      }
      ctx.drawImage(cc, x, y);
      return;
    }
    drawTileAt(ctx, tid, kind, x, y, tx, ty, v, nb);
  }
  function drawTileAt(ctx, tid, kind, x, y, tx, ty, v, nb) {
    var T = TH[tid] || TH.forest;
    /* 이미지 바닥 타일 — 테마 색조 + 4가지 변형(좌우 반전·명암)으로 반복감을 지운다 */
    var ik = kind === 'floor' ? 'stone' : (kind === 'lava' ? 'water' : kind);
    if (ik === 'grass' || ik === 'path' || ik === 'stone' || ik === 'water' || ik === 'cave') {
      var it = imgTile(ik, tid);
      if (it) {
        var vk = ((v | 0) % 4 + 4) % 4;
        if (vk === 1 || vk === 3) {
          ctx.save(); ctx.translate(x + 32, y); ctx.scale(-1, 1);
          ctx.drawImage(it, 0, 0); ctx.restore();
        } else ctx.drawImage(it, x, y);
        if (vk === 2) { ctx.fillStyle = 'rgba(0,0,0,0.06)'; ctx.fillRect(x, y, 32, 32); }
        if (vk === 3) { ctx.fillStyle = 'rgba(255,255,255,0.05)'; ctx.fillRect(x, y, 32, 32); }
        /* 물·용암은 흐르는 하이라이트 한 줄 */
        if (kind === 'water' || kind === 'lava') {
          var wc = kind === 'lava' ? 'rgba(255,214,120,0.30)' : 'rgba(220,246,255,0.26)';
          for (var wi = 0; wi < 2; wi++) {
            var wy = y + 8 + wi * 14 + Math.round(Math.sin(tx * 0.6 + ty * 0.9 + wi) * 2);
            ctx.fillStyle = wc;
            ctx.fillRect(x + 4 + ((tx * 7 + wi * 11) % 18), wy, 8, 1);
          }
        }
        return;
      }
    }
    if (kind === 'grass') grassTile(ctx, x, y, T, tx, ty, v, tid);
    else if (kind === 'path') pathTile(ctx, x, y, T, tx, ty, v, tid);
    else if (kind === 'stone' || kind === 'floor') stoneTile(ctx, x, y, T, tx, ty, v, tid);
    else if (kind === 'water') waterTile(ctx, x, y, T, tx, ty, v, tid);
    else if (kind === 'lava') lavaTile(ctx, x, y, T, tx, ty, v);
    else if (kind === 'bridge') bridgeTile(ctx, x, y, T, tx, ty, v);
    else if (kind === 'wall') wallTile(ctx, x, y, T, tx, ty, v, tid, nb);
    else if (kind === 'cave') caveFloorTile(ctx, x, y, T, tx, ty, v, tid);
    else if (kind === 'cavewall') caveWallTile(ctx, x, y, T, tx, ty, v, tid, nb);
    else if (kind === 'void') voidTile(ctx, x, y, T, tx, ty, v, tid);
    else grassTile(ctx, x, y, T, tx, ty, v, tid);
  }

  /* ================= 소품 (2배 밀도) ================= */
  var propCache = {};

  /* 잎 덩어리 — 위는 빛, 아래는 그늘, 가장자리에 잎사귀 1px */
  function leafCluster(g, cx, cy, rx, ry, leaf, leafL, leafD, seed) {
    /* 어두운 바탕 → 잎 뭉치 → 하이라이트 3단 */
    ballGrad(g, cx, cy, rx, ry, leaf, shade(leafD, -0.10));
    var dark = shade(leaf, -0.34), mid = leaf, lit = shade(leaf, 0.22), hot = shade(leaf, 0.42);
    /* 잎 뭉치 — 타일 격자처럼 가지런히 놓아 잎사귀 결을 만든다 */
    var stepY = 2.2, stepX = 2.6;
    var rows = Math.ceil(ry * 2 / stepY);
    for (var r = 0; r < rows; r++) {
      var yy = cy - ry + 1 + r * stepY;
      var half = Math.sqrt(Math.max(0, 1 - Math.pow((yy - cy) / ry, 2))) * rx;
      var off = (r % 2) ? stepX * 0.5 : 0;
      for (var xx = cx - half + 1 + off; xx < cx + half - 1; xx += stepX) {
        var hx = Math.round(xx + (hash(seed + r * 7, seed + xx) - 0.5) * 1.4);
        var hy = Math.round(yy);
        var shadeT = (hx - cx) / rx * 0.45 + (hy - cy) / ry * 0.75 + (hash(hx, hy) - 0.5) * 0.5;
        g.fillStyle = shadeT < -0.25 ? dark : (shadeT < 0.18 ? mid : (shadeT < 0.55 ? lit : hot));
        g.fillRect(hx, hy, 2, 1);
        g.fillRect(hx + (hash(hx, hy) > 0.5 ? 1 : 0), hy + 1, 1, 1);
        if (shadeT > 0.55) g.fillRect(hx, hy - 1, 1, 1);
      }
    }
    /* 잎 사이 틈 — 어둡게 */
    for (var k = 0; k < rx * 0.8; k++) {
      var kx = Math.round(cx - rx * 0.8 + hash(seed + k * 5, seed + 3) * rx * 1.6);
      var ky = Math.round(cy - ry * 0.5 + hash(seed + 3, seed + k * 7) * ry * 1.3);
      if (Math.pow((kx - cx) / rx, 2) + Math.pow((ky - cy) / ry, 2) < 0.85) px(g, kx, ky, shade(leafD, -0.2));
    }
    /* 가장자리 잎 — 실루엣을 울퉁불퉁하게 */
    for (var e = 0; e < Math.round(rx * 2.2); e++) {
      var ea = hash(seed + e * 13, seed * 3 + e) * Math.PI * 2;
      var ex = Math.round(cx + Math.cos(ea) * rx);
      var ey = Math.round(cy + Math.sin(ea) * ry);
      g.fillStyle = Math.cos(ea) + Math.sin(ea) < 0 ? lit : dark;
      g.fillRect(ex, ey, 2, 1);
      g.fillRect(ex, ey + 1, 1, 1);
    }
  }

  function treeProp(g, cx, by, T, tid, v) {
    var leaf = T.leaf, leafL = shade(T.leaf, 0.26), leafD = shade(T.leaf, -0.42);
    /* 땅 그림자 */
    ell(g, cx, by - 2, 26, 6, 'rgba(0,0,0,0.26)');
    /* 줄기 — 밑동이 넓고 껍질 결이 보이게 */
    vgrad(g, cx - 6, by - 44, 13, 44, '#7d5836', '#33210f');
    rect(g, cx - 6, by - 44, 2, 44, '#9a7048');
    rect(g, cx + 5, by - 44, 1, 44, '#26170a');
    for (var b = 0; b < 9; b++) {
      var gy0 = by - 42 + b * 5;
      rect(g, cx - 4 + (b % 3), gy0, 4 + (b % 2), 1, 'rgba(40,26,14,0.32)');
      if (b % 3 === 0) rect(g, cx - 3 + (b % 2), gy0 + 2, 3, 1, 'rgba(190,150,100,0.18)');
    }
    /* 뿌리 */
    rect(g, cx - 10, by - 5, 5, 4, '#4a3320'); rect(g, cx + 6, by - 4, 5, 4, '#4a3320');
    px(g, cx - 11, by - 2, '#33210f'); px(g, cx + 10, by - 2, '#33210f');
    /* 가지 */
    linePx(g, cx - 2, by - 36, cx - 18, by - 48, '#5a3f24');
    linePx(g, cx + 2, by - 40, cx + 18, by - 50, '#5a3f24');
    /* 수관 — 여러 덩어리를 겹쳐 울창하게 */
    leafCluster(g, cx - 24, by - 56, 18, 15, leaf, leafL, leafD, v * 7 + 1);
    leafCluster(g, cx + 24, by - 58, 18, 15, leaf, leafL, leafD, v * 7 + 2);
    leafCluster(g, cx, by - 70, 23, 19, leaf, leafL, leafD, v * 7 + 3);
    leafCluster(g, cx - 14, by - 84, 15, 13, shade(leaf, 0.06), leafL, leafD, v * 7 + 4);
    leafCluster(g, cx + 16, by - 82, 14, 12, shade(leaf, -0.05), leafL, leafD, v * 7 + 5);
    leafCluster(g, cx, by - 52, 22, 12, shade(leaf, -0.14), leafL, leafD, v * 7 + 6);
    /* 잎 끝 하이라이트 — 빛이 위에서 내리쬔다 */
    for (var h = 0; h < 26; h++) {
      var hx = cx - 32 + hash(v * 3 + h, h * 7) * 66;
      var hy = by - 96 + hash(h * 5, v * 3 + h) * 40;
      if (Math.abs(hx - cx) > 34) continue;
      px(g, hx, hy, h < 12 ? 'rgba(255,255,210,0.30)' : 'rgba(200,240,160,0.22)');
    }
    if (tid === 'snow') {
      ell(g, cx, by - 92, 20, 6, '#f7fcff'); ell(g, cx - 18, by - 74, 9, 4, 'rgba(255,255,255,0.9)');
      ell(g, cx + 20, by - 70, 8, 3, 'rgba(255,255,255,0.85)');
    }
    if (tid === 'dark') { px(g, cx - 6, by - 64, '#c78aff'); px(g, cx + 12, by - 78, '#8a5ad1'); px(g, cx - 16, by - 46, '#a86ad8'); }
    if (tid === 'volcano') { px(g, cx + 10, by - 70, '#ff8a4a'); px(g, cx - 14, by - 56, '#ffb066'); }
  }

  function hedgeProp(g, cx, by, T, tid, v) {
    var leaf = T.leaf, leafL = shade(T.leaf, 0.30), leafD = shade(T.leaf, -0.50);
    var w = 30;
    /* 헤지 벽 — 위는 둥글고 아래는 각진 덩어리 */
    vgrad(g, cx - w, by - 34, w * 2, 34, shade(leaf, 0.02), leafD);
    for (var i = 0; i < 7; i++) {
      leafCluster(g, cx - w + 8 + i * 8, by - 26 - (i % 3) * 3, 9, 8, leaf, leafL, leafD, v * 5 + i);
    }
    for (var j = 0; j < 6; j++) {
      leafCluster(g, cx - w + 5 + j * 10, by - 34 + (j % 2) * 2, 8, 6, shade(leaf, 0.05), leafL, leafD, v * 5 + 20 + j);
    }
    /* 아래 그늘 띠 — 참조 이미지의 헤지 밑 어두운 선 */
    rect(g, cx - w, by - 7, w * 2, 7, 'rgba(8,24,10,0.42)');
    for (var d = 0; d < 14; d++) px(g, cx - w + 1 + d * 4.3, by - 8, shade(leafD, -0.18));
    ell(g, cx, by - 1, w + 2, 4, 'rgba(0,0,0,0.22)');
  }

  function rockProp(g, cx, by, T, tid) {
    var base = shade(T.stone, -0.08);
    ell(g, cx, by - 1, 13, 4, 'rgba(0,0,0,0.22)');
    ballGrad(g, cx, by - 10, 12, 9, shade(base, 0.26), shade(base, -0.36));
    ballGrad(g, cx - 5, by - 13, 6, 4, shade(base, 0.34), shade(base, 0.02));
    ell(g, cx + 5, by - 6, 5, 3, shade(base, -0.28));
    /* 금 */
    linePx(g, cx - 3, by - 14, cx + 2, by - 8, 'rgba(0,0,0,0.35)');
    linePx(g, cx + 2, by - 8, cx + 6, by - 10, 'rgba(0,0,0,0.28)');
    px(g, cx - 8, by - 12, shade(base, 0.5));
    if (tid === 'forest') { px(g, cx - 10, by - 4, T.leaf); px(g, cx - 9, by - 5, shade(T.leaf, 0.2)); }
  }

  function crystalProp(g, cx, by, T, tid) {
    var col = tid === 'volcano' ? '#ff8a4a' : (tid === 'snow' ? '#cfefff' : (tid === 'dark' ? '#c78aff' : '#8fd8ff'));
    ell(g, cx, by - 1, 11, 4, 'rgba(0,0,0,0.22)');
    function shard(x0, h, w) {
      for (var i = 0; i < h; i++) {
        var t = i / h;
        var ww = Math.round(w * (1 - t * 0.85));
        var yy = by - i;
        rect(g, x0 - ww, yy, ww * 2 + 1, 1, mix(shade(col, -0.35), shade(col, 0.3), 1 - t));
        px(g, x0 - ww, yy, 'rgba(255,255,255,0.55)');
      }
      rect(g, x0 - 1, by - h, 2, 2, '#ffffff');
    }
    shard(cx - 6, 20, 4); shard(cx + 2, 14, 3); shard(cx + 7, 9, 2);
    px(g, cx - 2, by - 8, 'rgba(255,255,255,0.8)');
  }

  function pillarProp(g, cx, by, T, tid) {
    var base = T.stone;
    ell(g, cx, by - 1, 15, 4, 'rgba(0,0,0,0.24)');
    vgrad(g, cx - 10, by - 54, 20, 52, shade(base, 0.20), shade(base, -0.32));
    for (var i = 0; i < 4; i++) rect(g, cx - 10 + i * 5, by - 54, 1, 52, 'rgba(0,0,0,0.16)');
    rect(g, cx - 12, by - 60, 24, 7, shade(base, 0.10));
    rect(g, cx - 12, by - 60, 24, 1, shade(base, 0.36));
    rect(g, cx - 14, by - 5, 28, 5, shade(base, -0.04));
    rect(g, cx - 14, by - 5, 28, 1, shade(base, 0.28));
    /* 금 간 자국 */
    linePx(g, cx - 4, by - 40, cx - 1, by - 26, 'rgba(0,0,0,0.25)');
    if (tid === 'temple') { px(g, cx - 2, by - 34, '#6aa856'); px(g, cx + 2, by - 30, '#6aa856'); }
  }

  function chestProp(g, cx, by) {
    ell(g, cx, by - 1, 14, 4, 'rgba(0,0,0,0.28)');
    /* 몸통 */
    vgrad(g, cx - 13, by - 20, 26, 19, '#a9712f', '#6d4419');
    rect(g, cx - 13, by - 20, 26, 7, '#b8802f');
    /* 뚜껑 곡면 */
    for (var i = 0; i < 7; i++) {
      var w = 26 - Math.abs(i - 3) * 2;
      rect(g, cx - w / 2, by - 26 + i, w, 1, mix('#d8a24a', '#a06a26', i / 7));
    }
    rect(g, cx - 13, by - 19, 26, 1, '#5c3a16');
    /* 띠 */
    rect(g, cx - 13, by - 12, 26, 2, '#c9a253');
    rect(g, cx - 13, by - 12, 26, 1, '#e8cf8a');
    rect(g, cx - 3, by - 14, 6, 9, '#cfa84f');
    rect(g, cx - 1, by - 11, 2, 4, '#4a3010');
    rect(g, cx - 1, by - 11, 1, 4, '#f0dda0');
    /* 나뭇결 */
    for (var j = 0; j < 3; j++) rect(g, cx - 11 + j * 8, by - 10, 1, 8, 'rgba(70,44,18,0.35)');
    px(g, cx - 10, by - 24, 'rgba(255,245,210,0.6)');
  }

  function campProp(g, cx, by) {
    ell(g, cx, by - 1, 22, 5, 'rgba(0,0,0,0.28)');
    /* 천막 — 어두운 캔버스에 세로 줄무늬 */
    for (var i = 0; i < 26; i++) {
      var w = 23 - i;
      var tone = (i % 4 < 2) ? mix('#8a6a42', '#5a3f24', i / 26) : mix('#6f5230', '#3f2a16', i / 26);
      rect(g, cx - w, by - 34 + i, w * 2, 1, tone);
    }
    /* 천막 천 결 */
    for (var st = 0; st < 6; st++) {
      for (var j = 0; j < 22; j++) {
        var xx = cx - 22 + st * 8 + Math.round(j * 0.35);
        px(g, xx, by - 12 - j, j % 3 ? 'rgba(0,0,0,0.10)' : 'rgba(255,240,200,0.10)');
      }
    }
    /* 기둥·밧줄 */
    rect(g, cx - 1, by - 36, 2, 8, '#5a4028');
    px(g, cx, by - 38, '#8a6a42');
    linePx(g, cx - 22, by - 6, cx - 26, by - 1, '#6b4a2e');
    linePx(g, cx + 22, by - 6, cx + 26, by - 1, '#6b4a2e');
    /* 입구 */
    rect(g, cx - 6, by - 14, 13, 13, '#1c130c');
    rect(g, cx - 5, by - 13, 11, 12, '#2b1e14');
    for (var k = 0; k < 3; k++) rect(g, cx - 4 + k * 4, by - 12, 2, 11, 'rgba(0,0,0,0.25)');
  }

  function monumentProp(g, cx, by, T) {
    var base = T.stone;
    ell(g, cx, by - 1, 14, 4, 'rgba(0,0,0,0.26)');
    vgrad(g, cx - 9, by - 46, 18, 44, shade(base, 0.16), shade(base, -0.30));
    rect(g, cx - 9, by - 46, 1, 44, shade(base, 0.34));
    rect(g, cx - 12, by - 50, 24, 6, shade(base, 0.06));
    rect(g, cx - 12, by - 50, 24, 1, shade(base, 0.40));
    rect(g, cx - 14, by - 5, 28, 5, shade(base, -0.06));
    /* 룬 각인 */
    var rune = ['#bfe4ff', '#8fd0ff'];
    px(g, cx - 2, by - 38, rune[0]); px(g, cx - 1, by - 38, rune[0]); px(g, cx, by - 38, rune[0]);
    px(g, cx - 2, by - 36, rune[1]); px(g, cx, by - 36, rune[1]);
    px(g, cx - 1, by - 34, rune[0]); px(g, cx - 3, by - 32, rune[1]); px(g, cx + 1, by - 32, rune[1]);
  }

  function exitProp(g, cx, by) {
    ell(g, cx, by - 1, 15, 4, 'rgba(0,0,0,0.20)');
    for (var i = 0; i < 24; i++) {
      var t = i / 24;
      var w = 16 * Math.sqrt(1 - Math.pow((t - 0.5) * 2, 2) * 0.55);
      rect(g, cx - w, by - 46 + i, w * 2, 1, 'rgba(150,210,255,' + (0.30 + 0.25 * Math.sin(t * 6)).toFixed(2) + ')');
    }
    ringPx(g, cx, by - 24, 15, 22, 'rgba(216,242,255,0.9)');
    ringPx(g, cx, by - 24, 10, 16, 'rgba(140,203,255,0.75)');
    ell(g, cx, by - 24, 7, 13, 'rgba(190,235,255,0.35)');
    px(g, cx, by - 46, '#ffffff'); px(g, cx - 8, by - 12, '#ffffff');
  }

  function bossProp(g, cx, by, T) {
    ell(g, cx, by - 1, 18, 5, 'rgba(0,0,0,0.32)');
    /* 검은 제단 */
    vgrad(g, cx - 17, by - 34, 34, 33, '#3a2a34', '#1c1218');
    rect(g, cx - 17, by - 34, 34, 3, '#5a4048');
    rect(g, cx - 14, by - 30, 28, 26, '#251a20');
    ell(g, cx, by - 18, 8, 8, 'rgba(255,80,60,0.30)');
    ell(g, cx, by - 18, 4, 4, 'rgba(255,120,80,0.55)');
    px(g, cx - 3, by - 20, '#ff8a6a'); px(g, cx + 3, by - 20, '#ff8a6a');
    /* 뼈 장식 */
    for (var i = 0; i < 3; i++) { rect(g, cx - 15, by - 8 - i * 7, 5, 2, '#cfc6b0'); rect(g, cx + 10, by - 8 - i * 7, 5, 2, '#cfc6b0'); }
    rect(g, cx - 20, by - 37, 40, 4, '#4a3a3a');
    px(g, cx - 18, by - 39, '#8a3ad1'); px(g, cx + 18, by - 39, '#8a3ad1');
  }

  function caveholeProp(g, cx, by, T) {
    /* 바위 입구 + 어두운 아가리 */
    ballGrad(g, cx, by - 16, 22, 16, shade(T.caveWall, 0.14), shade(T.caveWall, -0.34));
    ell(g, cx, by - 12, 15, 12, '#0d0a12');
    ell(g, cx, by - 13, 12, 9, '#070509');
    ell(g, cx, by - 22, 6, 3, 'rgba(120,110,140,0.12)');
    /* 이빨 같은 돌 */
    for (var i = 0; i < 5; i++) {
      var dx = cx - 12 + i * 6;
      rect(g, dx, by - 25 + (i % 2), 3, 5, shade(T.caveWall, 0.05));
      px(g, dx, by - 25 + (i % 2), shade(T.caveWall, 0.3));
    }
    px(g, cx - 14, by - 30, shade(T.caveWall, 0.4));
  }

  function springProp(g, cx, by) {
    ell(g, cx, by - 3, 16, 6, 'rgba(0,0,0,0.18)');
    ell(g, cx, by - 5, 15, 6, shade('#8fa8b8', 0.1));
    ell(g, cx, by - 6, 12, 4, '#4f97b5');
    ell(g, cx, by - 7, 9, 3, '#7fd6ff');
    ell(g, cx, by - 8, 5, 2, '#d8f6ff');
    px(g, cx - 5, by - 16, '#cfeeff'); px(g, cx + 3, by - 19, '#cfeeff'); px(g, cx - 1, by - 12, '#eafaff');
  }

  function torchProp(g, cx, by) {
    rect(g, cx - 2, by - 20, 5, 18, '#3a2b1e');
    rect(g, cx - 2, by - 20, 1, 18, '#5a4430');
    rect(g, cx - 4, by - 22, 9, 3, '#6b4a2e');
    rect(g, cx - 4, by - 22, 9, 1, '#8a6a45');
    rect(g, cx - 1, by - 28, 3, 7, '#8a6a3a');
    ell(g, cx, by - 32, 4, 5, 'rgba(255,150,60,0.9)');
    ell(g, cx, by - 31, 2.5, 3.5, '#ffc46a');
    ell(g, cx, by - 30, 1.4, 2, '#fff2c0');
    px(g, cx, by - 37, 'rgba(255,200,120,0.8)');
    px(g, cx + 2, by - 35, 'rgba(255,170,90,0.6)');
  }

  function fountainProp(g, cx, by) {
    ell(g, cx, by - 2, 22, 6, 'rgba(0,0,0,0.22)');
    ell(g, cx, by - 6, 21, 8, '#b9ac93');
    ell(g, cx, by - 8, 18, 6, '#8f8a7c');
    ell(g, cx, by - 8, 15, 5, '#4f97b5');
    ell(g, cx, by - 9, 12, 4, '#7fd6ff');
    /* 기둥·물줄기 */
    rect(g, cx - 2, by - 28, 4, 20, '#cfc6b0');
    rect(g, cx - 2, by - 28, 1, 20, '#eae4d6');
    ell(g, cx, by - 30, 6, 3, '#eae4d6');
    px(g, cx - 5, by - 22, '#d8f6ff'); px(g, cx + 5, by - 20, '#d8f6ff'); px(g, cx - 7, by - 16, '#ffffff');
    rect(g, cx - 1, by - 30, 2, 6, 'rgba(220,250,255,0.8)');
  }

  function lampProp(g, cx, by) {
    rect(g, cx - 1, by - 30, 3, 29, '#2b2538');
    rect(g, cx - 1, by - 30, 1, 29, '#4a4260');
    rect(g, cx - 5, by - 38, 11, 9, '#241f30');
    rect(g, cx - 4, by - 37, 9, 7, 'rgba(255,220,140,0.92)');
    rect(g, cx - 3, by - 36, 7, 5, 'rgba(255,245,200,0.95)');
    rect(g, cx - 6, by - 39, 13, 2, '#3a3350');
    px(g, cx, by - 42, '#ffe9a8');
    ell(g, cx, by - 3, 5, 2, 'rgba(0,0,0,0.2)');
  }

  function benchProp(g, cx, by) {
    ell(g, cx, by - 1, 15, 3, 'rgba(0,0,0,0.2)');
    rect(g, cx - 14, by - 14, 28, 4, '#8a5a34');
    rect(g, cx - 14, by - 14, 28, 1, '#a5713f');
    rect(g, cx - 14, by - 8, 28, 4, '#7a4e2c');
    rect(g, cx - 14, by - 8, 28, 1, '#96633a');
    rect(g, cx - 12, by - 4, 3, 4, '#57351c'); rect(g, cx + 9, by - 4, 3, 4, '#57351c');
    for (var i = 0; i < 3; i++) rect(g, cx - 10 + i * 9, by - 13, 1, 9, 'rgba(60,36,18,0.35)');
  }

  function signProp(g, cx, by, T) {
    ell(g, cx, by - 1, 10, 3, 'rgba(0,0,0,0.24)');
    rect(g, cx - 2, by - 26, 4, 26, '#6b4a2e');
    rect(g, cx - 2, by - 26, 1, 26, '#8a6440');
    vgrad(g, cx - 13, by - 40, 26, 14, '#a97c46', '#7a5430');
    rect(g, cx - 13, by - 40, 26, 1, '#c49a5e');
    rect(g, cx - 13, by - 27, 26, 1, '#5a3c20');
    for (var i = 0; i < 3; i++) rect(g, cx - 10, by - 36 + i * 3, 20, 1, 'rgba(60,38,18,0.5)');
    px(g, cx - 1, by - 26, '#3a2814');
  }

  function fenceProp(g, cx, by) {
    for (var i = 0; i < 3; i++) {
      var x0 = cx - 14 + i * 12;
      rect(g, x0, by - 16, 3, 16, '#6b4a2e');
      rect(g, x0, by - 16, 1, 16, '#8a6440');
      px(g, x0, by - 17, '#a97c46'); px(g, x0 + 1, by - 17, '#a97c46');
    }
    rect(g, cx - 15, by - 12, 32, 2, '#7a5430');
    rect(g, cx - 15, by - 12, 32, 1, '#96663a');
    rect(g, cx - 15, by - 6, 32, 2, '#6b4a2e');
  }

  /* ---- 탐험 기믹 소품 ---- */
  function altarProp(g, cx, by, T) {
    var base = T.stone;
    ell(g, cx, by - 1, 15, 4, 'rgba(0,0,0,0.26)');
    /* 받침 */
    rect(g, cx - 12, by - 8, 25, 7, shade(base, -0.18));
    rect(g, cx - 12, by - 8, 25, 1, shade(base, 0.22));
    /* 기둥 */
    vgrad(g, cx - 8, by - 30, 17, 23, shade(base, 0.16), shade(base, -0.30));
    rect(g, cx - 8, by - 30, 1, 23, shade(base, 0.34));
    rect(g, cx + 8, by - 30, 1, 23, shade(base, -0.36));
    /* 상판 */
    rect(g, cx - 12, by - 34, 25, 5, shade(base, 0.06));
    rect(g, cx - 12, by - 34, 25, 1, shade(base, 0.40));
    /* 룬 */
    var rune = '#9fe4ff';
    px(g, cx - 3, by - 24, rune); px(g, cx - 2, by - 24, rune);
    px(g, cx - 2, by - 22, rune); px(g, cx, by - 21, rune);
    px(g, cx + 1, by - 23, rune); px(g, cx + 2, by - 25, rune);
    /* 떠 있는 빛 */
    ballGrad(g, cx, by - 42, 5, 5, 'rgba(190,240,255,0.95)', 'rgba(90,160,255,0.6)');
    px(g, cx - 3, by - 44, '#ffffff');
    ringPx(g, cx, by - 42, 7, 7, 'rgba(160,220,255,0.35)');
  }

  function leverProp(g, cx, by, T, used) {
    ell(g, cx, by - 1, 10, 3, 'rgba(0,0,0,0.24)');
    rect(g, cx - 2, by - 22, 5, 22, '#6b4a2e');
    rect(g, cx - 2, by - 22, 1, 22, '#8a6440');
    rect(g, cx - 5, by - 4, 11, 4, '#4a3320');
    /* 손잡이 */
    var ang = used ? 1 : -1;
    for (var i = 0; i < 10; i++) px(g, cx + Math.round(i * 0.9 * ang), by - 20 - i, '#b9b2a2');
    ell(g, cx + 9 * ang, by - 30, 3, 3, '#c4453f');
    px(g, cx + 9 * ang, by - 31, '#e86a60');
    if (used) { px(g, cx - 1, by - 24, '#8fe08a'); }
  }

  function gateProp(g, cx, by) {
    /* 철문 — 굳게 닫힌 창살 */
    ell(g, cx, by - 1, 15, 3, 'rgba(0,0,0,0.26)');
    rect(g, cx - 14, by - 38, 29, 37, '#2b2530');
    rect(g, cx - 14, by - 38, 29, 2, '#4a4250');
    for (var i = 0; i < 6; i++) {
      var bx = cx - 12 + i * 5;
      vgrad(g, bx, by - 36, 3, 34, '#8a8f99', '#4a4f59');
      px(g, bx, by - 36, '#c6ccd6');
      px(g, bx + 1, by - 6, '#2b2530');
    }
    rect(g, cx - 14, by - 26, 29, 2, '#6a6f79');
    rect(g, cx - 14, by - 12, 29, 2, '#6a6f79');
    /* 자물쇠 */
    rect(g, cx - 3, by - 22, 7, 6, '#c9a253');
    px(g, cx - 1, by - 20, '#4a3010');
  }

  function teleportProp(g, cx, by) {
    /* 바닥 마법진 */
    for (var r = 26; r > 4; r -= 5) ringPx(g, cx, by - 12, r, r * 0.45, 'rgba(150,210,255,' + (0.10 + (26 - r) * 0.02).toFixed(2) + ')');
    ringPx(g, cx, by - 12, 24, 11, 'rgba(180,230,255,0.85)');
    ringPx(g, cx, by - 12, 17, 8, 'rgba(140,200,255,0.7)');
    for (var i = 0; i < 8; i++) {
      var ang = i / 8 * Math.PI * 2;
      px(g, cx + Math.cos(ang) * 20, by - 12 + Math.sin(ang) * 9, '#e6f8ff');
    }
    ballGrad(g, cx, by - 16, 5, 7, 'rgba(210,245,255,0.5)', 'rgba(120,180,255,0.1)');
  }

  function trapProp(g, cx, by) {
    /* 바닥 함정 — 수상한 판 */
    rect(g, cx - 11, by - 14, 23, 13, 'rgba(40,30,26,0.55)');
    rect(g, cx - 10, by - 13, 21, 11, 'rgba(120,96,70,0.5)');
    for (var i = 0; i < 4; i++) {
      for (var j = 0; j < 3; j++) px(g, cx - 7 + i * 5, by - 10 + j * 3, 'rgba(30,22,18,0.6)');
    }
    px(g, cx - 8, by - 12, 'rgba(220,200,170,0.35)');
  }

  function steleProp(g, cx, by, T) {
    var base = T.stone;
    ell(g, cx, by - 1, 12, 3, 'rgba(0,0,0,0.24)');
    rect(g, cx - 9, by - 30, 19, 29, shade(base, -0.10));
    rect(g, cx - 9, by - 30, 19, 2, shade(base, 0.24));
    rect(g, cx - 9, by - 30, 1, 29, shade(base, 0.10));
    /* 새겨진 글 */
    for (var i = 0; i < 5; i++) rect(g, cx - 6, by - 25 + i * 4, 5 + (i % 3) * 4, 1, 'rgba(40,36,30,0.55)');
    for (var j = 0; j < 4; j++) px(g, cx + 4, by - 12 + j * 2, 'rgba(200,220,255,0.30)');
    /* 이끼 */
    px(g, cx - 8, by - 6, shade(T.g1, 0.1)); px(g, cx + 8, by - 22, shade(T.g1, 0.0));
  }

  function statueProp(g, cx, by, T) {
    var base = T.stone;
    ell(g, cx, by - 1, 14, 4, 'rgba(0,0,0,0.26)');
    rect(g, cx - 12, by - 8, 25, 7, shade(base, -0.16));
    /* 인물상 */
    vgrad(g, cx - 7, by - 40, 15, 33, shade(base, 0.14), shade(base, -0.26));
    ballGrad(g, cx, by - 44, 7, 7, shade(base, 0.22), shade(base, -0.14));
    rect(g, cx - 5, by - 46, 3, 2, shade(base, -0.34));
    rect(g, cx + 2, by - 46, 3, 2, shade(base, -0.34));
    /* 검 */
    rect(g, cx + 9, by - 44, 2, 32, shade(base, 0.06));
    rect(g, cx + 7, by - 16, 7, 2, shade(base, 0.16));
    /* 이끼·빛 */
    px(g, cx - 5, by - 34, shade(T.g1, 0.05)); px(g, cx + 3, by - 24, shade(T.g1, -0.1));
    px(g, cx - 2, by - 48, 'rgba(220,240,255,0.4)');
  }

  function fallenProp(g, cx, by) {
    ell(g, cx, by - 3, 16, 5, 'rgba(0,0,0,0.24)');
    /* 쓰러진 모험가 */
    rect(g, cx - 12, by - 12, 22, 9, '#5f6b4a');
    rect(g, cx - 12, by - 12, 22, 2, '#7a8a5e');
    ballGrad(g, cx + 11, by - 12, 5, 5, '#eec39c', '#c99a74');
    rect(g, cx + 9, by - 14, 4, 2, '#5c4630');
    /* 떨어진 검·방패 */
    rect(g, cx - 15, by - 6, 12, 2, '#cfd6e2');
    rect(g, cx - 16, by - 8, 4, 6, '#8a6a42');
    px(g, cx - 13, by - 10, '#c4453f');
  }

  /* ---------- 실내 전용 소품 (대장간·여관·상점·신전) ---------- */
  function anvilProp(g, cx, by) {
    /* 나무 그루 + 모루 */
    ell(g, cx, by - 1, 15, 4, 'rgba(0,0,0,0.30)');
    rect(g, cx - 9, by - 12, 19, 12, '#5a3d24');
    rect(g, cx - 9, by - 12, 19, 2, '#75512f');
    for (var i = 0; i < 3; i++) rect(g, cx - 7 + i * 5, by - 10, 1, 9, 'rgba(40,26,14,0.55)');
    /* 모루 몸체 */
    rect(g, cx - 11, by - 19, 23, 4, '#5c6470');
    rect(g, cx - 11, by - 19, 23, 1, '#8b95a3');
    rect(g, cx - 5, by - 15, 11, 5, '#4c535d');
    rect(g, cx - 7, by - 14, 15, 2, '#6d7684');
    rect(g, cx - 14, by - 21, 9, 3, '#4c535d');
    rect(g, cx - 14, by - 21, 9, 1, '#8b95a3');
    /* 망치 */
    rect(g, cx + 9, by - 26, 2, 12, '#7a5636');
    rect(g, cx + 5, by - 30, 11, 5, '#6a7078');
    rect(g, cx + 5, by - 30, 11, 1, '#a2acb8');
    /* 불티 */
    px(g, cx - 2, by - 23, 'rgba(255,190,110,0.85)'); px(g, cx + 7, by - 22, 'rgba(255,150,70,0.6)');
  }

  function forgeProp(g, cx, by) {
    ell(g, cx, by - 1, 24, 6, 'rgba(0,0,0,0.32)');
    /* 석재 화덕 */
    rect(g, cx - 21, by - 26, 43, 26, '#6b5f52');
    for (var y = 0; y < 5; y++) for (var x = 0; x < 6; x++) {
      var bx = cx - 21 + x * 7 + (y % 2) * 3, byy = by - 26 + y * 5;
      rect(g, bx, byy, 7, 5, shade('#6b5f52', (x + y) % 2 ? 0.08 : -0.08));
      px(g, bx, byy, 'rgba(255,240,210,0.10)');
    }
    /* 불구멍 */
    rect(g, cx - 12, by - 19, 25, 14, '#2a1a14');
    var fg = g.createRadialGradient(cx, by - 11, 2, cx, by - 11, 16);
    fg.addColorStop(0, 'rgba(255,240,190,0.95)');
    fg.addColorStop(0.45, 'rgba(255,150,60,0.85)');
    fg.addColorStop(1, 'rgba(180,50,16,0.15)');
    g.fillStyle = fg; g.beginPath(); g.ellipse(cx, by - 11, 12, 7, 0, 0, 7); g.fill();
    /* 숯불 */
    for (var c2 = 0; c2 < 7; c2++) px(g, cx - 9 + c2 * 3, by - 8 + (c2 % 2), c2 % 2 ? '#ffb45a' : '#ffd88a');
    /* 굴뚝 후드 */
    g.fillStyle = '#7d7164';
    g.beginPath(); g.moveTo(cx - 18, by - 26); g.lineTo(cx - 10, by - 42); g.lineTo(cx + 10, by - 42); g.lineTo(cx + 18, by - 26); g.closePath(); g.fill();
    rect(g, cx - 10, by - 46, 20, 5, '#6b5f52');
    rect(g, cx - 10, by - 46, 20, 1, '#9a8d7c');
    /* 불티 */
    px(g, cx - 4, by - 34, 'rgba(255,200,120,0.8)'); px(g, cx + 5, by - 30, 'rgba(255,160,80,0.7)');
    px(g, cx + 1, by - 38, 'rgba(255,220,150,0.6)');
  }

  function rackProp(g, cx, by) {
    ell(g, cx, by - 1, 14, 4, 'rgba(0,0,0,0.28)');
    /* 나무 거치대 */
    rect(g, cx - 13, by - 34, 3, 34, '#5a3d24');
    rect(g, cx + 10, by - 34, 3, 34, '#5a3d24');
    rect(g, cx - 13, by - 34, 26, 3, '#75512f');
    rect(g, cx - 13, by - 20, 26, 2, '#6b4728');
    rect(g, cx - 13, by - 34, 26, 1, 'rgba(255,230,190,0.20)');
    /* 검 */
    rect(g, cx - 7, by - 30, 2, 22, '#cfd6e2');
    rect(g, cx - 8, by - 30, 4, 2, '#9aa2ae');
    rect(g, cx - 9, by - 9, 6, 2, '#8a6a42');
    /* 창 */
    rect(g, cx + 5, by - 32, 2, 26, '#8a6a42');
    g.fillStyle = '#cfd6e2';
    g.beginPath(); g.moveTo(cx + 4, by - 32); g.lineTo(cx + 6, by - 42); g.lineTo(cx + 8, by - 32); g.closePath(); g.fill();
    /* 방패 */
    ell(g, cx - 20, by - 20, 6, 7, '#8a6a42');
    ell(g, cx - 20, by - 20, 4, 5, '#a8875c');
    px(g, cx - 20, by - 20, '#e2c778');
  }

  function grindProp(g, cx, by) {
    ell(g, cx, by - 1, 16, 4, 'rgba(0,0,0,0.28)');
    /* 물통 */
    rect(g, cx - 17, by - 8, 34, 8, '#4a3a2e');
    rect(g, cx - 17, by - 8, 34, 2, '#6b5442');
    rect(g, cx - 15, by - 7, 30, 3, 'rgba(110,180,200,0.45)');
    /* 받침 */
    rect(g, cx - 8, by - 16, 16, 9, '#5a3d24');
    /* 숫돌 */
    g.fillStyle = '#9a938a';
    g.beginPath(); g.arc(cx, by - 22, 11, 0, 7); g.fill();
    g.fillStyle = '#b3aca1';
    g.beginPath(); g.arc(cx, by - 22, 9, 0, 7); g.fill();
    g.fillStyle = '#7c766d';
    g.beginPath(); g.arc(cx, by - 22, 3, 0, 7); g.fill();
    /* 손잡이 */
    rect(g, cx + 10, by - 24, 9, 2, '#6b4728');
    px(g, cx + 11, by - 23, 'rgba(255,240,210,0.25)');
    /* 물방울 */
    px(g, cx - 4, by - 10, 'rgba(180,230,245,0.7)'); px(g, cx + 3, by - 9, 'rgba(180,230,245,0.55)');
  }

  function oreProp(g, cx, by) {
    ell(g, cx, by - 1, 17, 4, 'rgba(0,0,0,0.28)');
    var cols = ['#4e4a48', '#5c5652', '#454140', '#615a55'];
    for (var i = 0; i < 7; i++) {
      var ox = cx - 13 + i * 4 + (i % 2) * 2, oy = by - 4 - (i % 3) * 4;
      g.fillStyle = cols[i % cols.length];
      g.beginPath();
      g.moveTo(ox - 5, oy); g.lineTo(ox - 2, oy - 6); g.lineTo(ox + 4, oy - 5); g.lineTo(ox + 5, oy + 1); g.closePath(); g.fill();
      px(g, ox - 1, oy - 4, 'rgba(255,235,190,0.18)');
    }
    /* 금속 광택 */
    px(g, cx - 6, by - 8, 'rgba(255,220,150,0.75)'); px(g, cx + 6, by - 11, 'rgba(200,225,255,0.6)');
    /* 곡괭이 */
    rect(g, cx + 9, by - 20, 2, 18, '#7a5636');
    rect(g, cx + 2, by - 22, 16, 2, '#6a7078');
  }

  function fireplaceProp(g, cx, by) {
    ell(g, cx, by - 1, 26, 5, 'rgba(0,0,0,0.30)');
    /* 벽돌 아궁이 */
    rect(g, cx - 22, by - 34, 45, 34, '#7a4a3c');
    for (var y = 0; y < 7; y++) for (var x = 0; x < 7; x++) {
      rect(g, cx - 22 + x * 6 + (y % 2) * 2, by - 34 + y * 5, 6, 4, (x + y) % 2 ? 'rgba(255,225,205,0.10)' : 'rgba(30,12,10,0.12)');
    }
    /* 아궁이 */
    rect(g, cx - 14, by - 24, 29, 20, '#22120e');
    g.fillStyle = '#4a2a1c';
    rect(g, cx - 12, by - 10, 25, 4);
    var fg = g.createRadialGradient(cx, by - 12, 2, cx, by - 12, 15);
    fg.addColorStop(0, 'rgba(255,238,180,0.92)');
    fg.addColorStop(0.5, 'rgba(255,140,50,0.8)');
    fg.addColorStop(1, 'rgba(160,40,10,0.12)');
    g.fillStyle = fg; g.beginPath(); g.ellipse(cx, by - 13, 11, 7, 0, 0, 7); g.fill();
    /* 장작 */
    rect(g, cx - 8, by - 8, 16, 3, '#5a3d24');
    rect(g, cx - 5, by - 11, 12, 3, '#6b4728');
    /* 화로 선반 */
    rect(g, cx - 25, by - 36, 51, 3, '#5a3d24');
    rect(g, cx - 25, by - 36, 51, 1, 'rgba(255,232,190,0.22)');
    ballGrad(g, cx - 14, by - 40, 3, 3, '#c8b088', '#8a6a42');
    rect(g, cx + 8, by - 42, 4, 6, '#c8b088');
  }

  /* 부엌 화덕 — 아궁이 위에 평평한 무쇠 상판을 얹어 프라이팬·냄비를 바로 올린다.
     상판 높이는 스프라이트 기준 아래에서 27px (실내 요리 연출이 이 높이에 팬을 얹는다:
     방 소품 정의의 plate 값과 같아야 한다). 벽 쪽에는 타일 벽판과 양념 단지를 둔다. */
  function hearthProp(g, cx, by) {
    ell(g, cx, by - 1, 21, 5, 'rgba(0,0,0,0.32)');
    /* 벽판(타일) · 선반 위 단지 */
    rect(g, cx - 20, by - 39, 41, 12, '#5d6a6e');
    for (var ry = 0; ry < 3; ry++) for (var rx = 0; rx < 6; rx++) {
      rect(g, cx - 20 + rx * 7, by - 39 + ry * 4, 7, 4, (rx + ry) % 2 ? '#66757a' : '#566166');
    }
    rect(g, cx - 20, by - 39, 41, 1, 'rgba(235,245,250,0.22)');
    rect(g, cx - 20, by - 28, 41, 2, '#4a5257');
    ballGrad(g, cx - 12, by - 36, 3, 4, '#e0cfa8', '#a38a5e');
    ballGrad(g, cx - 5, by - 36, 3, 3, '#c8d8b0', '#8a9a70');
    ballGrad(g, cx + 9, by - 36, 3, 4, '#e8c6b0', '#b08468');
    /* 돌 아궁이 몸통 */
    rect(g, cx - 19, by - 25, 39, 25, '#6a5a4c');
    for (var y = 0; y < 5; y++) for (var x = 0; x < 6; x++) {
      var bx = cx - 19 + x * 7 + (y % 2) * 3, byy = by - 25 + y * 5;
      rect(g, bx, byy, 7, 5, shade('#6a5a4c', (x + y) % 2 ? 0.09 : -0.09));
      px(g, bx, byy, 'rgba(255,240,210,0.10)');
    }
    /* 아궁이 입 · 장작 · 불 */
    rect(g, cx - 11, by - 20, 23, 16, '#211310');
    rect(g, cx - 9, by - 9, 19, 3, '#5a3d24');
    rect(g, cx - 7, by - 12, 15, 3, '#6b4728');
    var fg = g.createRadialGradient(cx, by - 14, 2, cx, by - 14, 15);
    fg.addColorStop(0, 'rgba(255,240,190,0.95)');
    fg.addColorStop(0.45, 'rgba(255,150,60,0.85)');
    fg.addColorStop(1, 'rgba(180,50,16,0.12)');
    g.fillStyle = fg; g.beginPath(); g.ellipse(cx, by - 13, 12, 7, 0, 0, 7); g.fill();
    for (var c2 = 0; c2 < 6; c2++) px(g, cx - 7 + c2 * 3, by - 10 + (c2 % 2), c2 % 2 ? '#ffb45a' : '#ffd88a');
    /* 무쇠 상판 (윗면 by-27) */
    rect(g, cx - 21, by - 27, 43, 3, '#4b4f55');
    rect(g, cx - 21, by - 27, 43, 1, '#8b929a');
    rect(g, cx - 21, by - 24, 43, 1, '#33373c');
    px(g, cx - 18, by - 26, '#b8c0c8'); px(g, cx + 17, by - 26, '#b8c0c8');
    /* 불티 */
    px(g, cx - 5, by - 30, 'rgba(255,200,120,0.75)'); px(g, cx + 6, by - 31, 'rgba(255,170,90,0.6)');
  }

  /* 조리대 — 상판 가운데는 비워 두고, 양끝에 단지와 바구니를 놓아 완성 접시가 올라간다.
     상판 높이는 스프라이트 기준 아래에서 20px (실내 요리 연출이 이 높이에 접시를 놓는다:
     방 소품 정의의 plate 값과 같아야 한다). */
  function prepProp(g, cx, by) {
    ell(g, cx, by - 1, 20, 4, 'rgba(0,0,0,0.30)');
    /* 상판 (진한 원목 — 방 조명에 씻기지 않게) */
    rect(g, cx - 21, by - 20, 43, 5, '#6b4426');
    rect(g, cx - 21, by - 20, 43, 1, '#946032');
    rect(g, cx - 21, by - 16, 43, 1, '#40280f');
    /* 다리 · 앞치마 판 */
    rect(g, cx - 18, by - 15, 5, 14, '#4e3218');
    rect(g, cx + 14, by - 15, 5, 14, '#4e3218');
    rect(g, cx - 14, by - 12, 29, 8, 'rgba(46,28,12,0.75)');
    /* 왼쪽 끝 — 향단지 */
    ballGrad(g, cx - 16, by - 25, 3, 5, '#d8b478', '#a07845');
    px(g, cx - 17, by - 27, 'rgba(255,240,200,0.55)');
    /* 오른쪽 끝 — 채소 바구니 */
    rect(g, cx + 11, by - 25, 9, 5, '#8a6a3e');
    rect(g, cx + 11, by - 26, 9, 2, '#a07f4c');
    px(g, cx + 13, by - 22, '#e8c060'); px(g, cx + 17, by - 22, '#d8564a');
  }

  /* 식기 선반 — 벽에 거는 접시 · 잔 · 구리 팬 */
  function dishshelfProp(g, cx, by) {
    /* 선반 판 두 단 */
    rect(g, cx - 20, by - 9, 41, 3, '#7a5636');
    rect(g, cx - 20, by - 9, 41, 1, '#a07f4c');
    rect(g, cx - 16, by - 22, 33, 3, '#7a5636');
    rect(g, cx - 16, by - 22, 33, 1, '#a07f4c');
    /* 아래 단 — 접시 세 장 */
    ell(g, cx - 13, by - 12, 6, 6, '#e8e2d4');
    ell(g, cx - 13, by - 12, 4, 4, '#cfc7b4');
    ell(g, cx - 3, by - 12, 6, 6, '#dfe8ee');
    ell(g, cx - 3, by - 12, 4, 4, '#c2ccd4');
    ell(g, cx + 8, by - 12, 5, 5, '#e8e2d4');
    ell(g, cx + 8, by - 12, 3, 3, '#cfc7b4');
    /* 위 단 — 잔 두 개 · 항아리 */
    rect(g, cx - 12, by - 28, 5, 6, '#c8d8e0');
    rect(g, cx - 12, by - 28, 5, 1, '#eef6fa');
    rect(g, cx - 5, by - 27, 4, 5, '#c8d8e0');
    ballGrad(g, cx + 7, by - 26, 4, 5, '#d8b478', '#a07845');
    /* 구리 팬 걸이 */
    rect(g, cx + 13, by - 20, 2, 10, 'rgba(60,40,22,0.6)');
    ell(g, cx + 14, by - 12, 4, 3, '#c98a4a');
    px(g, cx + 13, by - 13, '#e8b070');
  }

  function counterProp(g, cx, by) {
    ell(g, cx, by - 1, 22, 5, 'rgba(0,0,0,0.26)');
    /* 카운터 상판 */
    rect(g, cx - 20, by - 20, 41, 5, '#8a5a34');
    rect(g, cx - 20, by - 20, 41, 2, '#a5713f');
    rect(g, cx - 18, by - 15, 37, 15, '#6b4728');
    for (var x = 0; x < 7; x++) rect(g, cx - 17 + x * 5, by - 14, 1, 13, 'rgba(40,26,14,0.45)');
    /* 저울 · 장부 · 병 */
    rect(g, cx - 14, by - 25, 9, 5, '#c8b088');
    rect(g, cx - 12, by - 26, 5, 1, '#e2c778');
    rect(g, cx - 3, by - 26, 8, 6, '#e8e0cc');
    rect(g, cx - 3, by - 26, 8, 1, '#b0a68e');
    ballGrad(g, cx + 9, by - 26, 3, 4, '#9fe4ff', '#4a7ab0');
    rect(g, cx + 8, by - 23, 3, 3, '#4a7ab0');
  }

  /* 실내 벽걸이·바닥 소품: 촛대 · 기도 방석 · 문장 벽패 · 연장판 */
  function candleProp(g, cx, by, unlit) {
    ell(g, cx, by - 1, 9, 3, 'rgba(0,0,0,0.26)');
    rect(g, cx - 7, by - 3, 15, 3, '#8a6a42');
    rect(g, cx - 1, by - 20, 3, 18, '#a8875c');
    rect(g, cx - 6, by - 9, 13, 2, '#8a6a42');
    rect(g, cx - 3, by - 30, 7, 11, '#f2ead8');
    rect(g, cx - 3, by - 30, 2, 11, '#ffffff');
    rect(g, cx - 4, by - 31, 9, 2, '#d8cdb4');
    if (unlit) {
      /* 꺼진 촛불 — 심지만 남기고 불꽃·빛을 그리지 않는다 (불꽃은 실시간 연출로 따로 그린다) */
      px(g, cx, by - 32, '#4a3a2a');
      return;
    }
    var fg = g.createRadialGradient(cx, by - 34, 1, cx, by - 34, 7);
    fg.addColorStop(0, 'rgba(255,244,200,0.95)');
    fg.addColorStop(0.5, 'rgba(255,196,110,0.7)');
    fg.addColorStop(1, 'rgba(255,160,60,0)');
    g.fillStyle = fg; g.beginPath(); g.arc(cx, by - 34, 7, 0, 7); g.fill();
    px(g, cx, by - 36, '#fff6d8');
    px(g, cx + 4, by - 29, 'rgba(255,255,255,0.5)');
    px(g, cx - 4, by - 26, 'rgba(255,255,255,0.35)');
  }

  function prayerProp(g, cx, by) {
    /* 기도 방석 — 납작한 판이 아니라 두툼한 둥근 쿠션으로 */
    ell(g, cx, by - 1, 16, 4.5, 'rgba(0,0,0,0.24)');
    /* 아래판(두께) */
    ell(g, cx, by - 5, 15, 6, '#3a2f5c');
    /* 몸통 */
    ell(g, cx, by - 8, 15, 7, '#4a3d70');
    /* 윗면 — 가운데가 살짝 불룩 */
    ell(g, cx, by - 10, 12, 4.6, '#5d4f88');
    ell(g, cx, by - 11, 8, 3, '#6b5c9c');
    /* 금실 테두리와 단추 */
    g.strokeStyle = 'rgba(216,180,106,0.85)'; g.lineWidth = 1;
    g.beginPath(); g.ellipse(cx, by - 9, 13, 5.4, 0, 0, 7); g.stroke();
    px(g, cx - 1, by - 10, '#e2c778'); px(g, cx, by - 10, '#e2c778');
    /* 네 귀 술 */
    for (var i = 0; i < 3; i++) px(g, cx - 12 + i * 12, by - 3, '#d8b46a');
  }

  function plaqueProp(g, cx, by) {
    rect(g, cx - 11, by - 22, 23, 21, '#5a3d24');
    rect(g, cx - 10, by - 21, 21, 19, '#7a5636');
    rect(g, cx - 8, by - 19, 17, 15, '#8a6a42');
    rect(g, cx - 8, by - 19, 17, 1, '#d8b46a');
    rect(g, cx - 8, by - 5, 17, 1, '#d8b46a');
    g.fillStyle = '#e2c778';
    g.beginPath(); g.moveTo(cx, by - 17); g.lineTo(cx + 5, by - 12); g.lineTo(cx, by - 7); g.lineTo(cx - 5, by - 12); g.closePath(); g.fill();
    px(g, cx, by - 12, '#6a4a24');
    px(g, cx - 9, by - 20, '#c8b088'); px(g, cx + 9, by - 20, '#c8b088');
  }

  function toolwallProp(g, cx, by) {
    rect(g, cx - 14, by - 28, 29, 26, '#4a3020');
    rect(g, cx - 13, by - 27, 27, 24, '#6b4728');
    for (var i = 0; i < 3; i++) rect(g, cx - 12, by - 25 + i * 5, 25, 1, 'rgba(255,226,180,0.18)');
    rect(g, cx - 9, by - 24, 2, 13, '#8a6a42');
    rect(g, cx - 12, by - 26, 8, 4, '#6a7078');
    rect(g, cx - 2, by - 25, 2, 16, '#5c6470');
    rect(g, cx + 2, by - 25, 2, 16, '#5c6470');
    rect(g, cx + 7, by - 23, 3, 12, '#9aa2ae');
    rect(g, cx + 6, by - 12, 5, 2, '#8a6a42');
    rect(g, cx - 6, by - 9, 12, 5, '#7a5636');
    px(g, cx - 3, by - 8, 'rgba(220,230,240,0.8)'); px(g, cx + 1, by - 8, 'rgba(220,230,240,0.7)');
  }

  function censerProp(g, cx, by) {
    ell(g, cx, by - 1, 12, 4, 'rgba(0,0,0,0.26)');
    /* 청동 향로 */
    rect(g, cx - 8, by - 12, 17, 3, '#8a6a42');
    g.fillStyle = '#a8875c';
    g.beginPath(); g.ellipse(cx, by - 14, 8, 6, 0, 0, 7); g.fill();
    g.fillStyle = '#c8a86e';
    g.beginPath(); g.ellipse(cx - 2, by - 16, 4, 3, 0, 0, 7); g.fill();
    rect(g, cx - 10, by - 22, 21, 2, '#8a6a42');
    /* 향 연기 */
    for (var i = 0; i < 3; i++) {
      g.fillStyle = 'rgba(226,232,240,' + (0.20 - i * 0.05) + ')';
      g.beginPath(); g.ellipse(cx + (i - 1) * 4, by - 28 - i * 6, 5 - i, 3, 0, 0, 7); g.fill();
    }
  }

  function vaseProp(g, cx, by) {
    ell(g, cx, by - 1, 10, 3, 'rgba(0,0,0,0.24)');
    /* 도자기 화병 */
    g.fillStyle = '#c9c0b0';
    g.beginPath(); g.moveTo(cx - 6, by - 2); g.quadraticCurveTo(cx - 11, by - 12, cx - 4, by - 18);
    g.lineTo(cx + 4, by - 18); g.quadraticCurveTo(cx + 11, by - 12, cx + 6, by - 2); g.closePath(); g.fill();
    g.fillStyle = '#e2dacb';
    g.beginPath(); g.ellipse(cx - 2, by - 9, 3, 5, -0.2, 0, 7); g.fill();
    rect(g, cx - 5, by - 20, 11, 3, '#b9b0a0');
    rect(g, cx - 4, by - 21, 9, 1, '#d9d0c0');
    /* 꽃 */
    var fc = ['#e88aa8', '#f2d06a', '#b48ae0', '#f6f2e6'];
    for (var i = 0; i < 4; i++) {
      var fx = cx - 5 + i * 3.4, fy = by - 26 - (i % 2) * 3;
      rect(g, fx, fy + 2, 1, 5, '#5c8a4a');
      g.fillStyle = fc[i % fc.length];
      g.beginPath(); g.arc(fx, fy, 2.2, 0, 7); g.fill();
      px(g, fx, fy, '#fff6cc');
    }
  }

  function stallProp(g, cx, by) {
    ell(g, cx, by - 1, 20, 5, 'rgba(0,0,0,0.24)');
    /* 좌판 */
    rect(g, cx - 18, by - 18, 37, 5, '#8a5a34');
    rect(g, cx - 18, by - 18, 37, 1, '#a5713f');
    rect(g, cx - 16, by - 13, 3, 12, '#5a3a20');
    rect(g, cx + 14, by - 13, 3, 12, '#5a3a20');
    /* 차양 */
    for (var i = 0; i < 6; i++) {
      rect(g, cx - 18 + i * 6, by - 34, 6, 12, i % 2 ? '#c4453f' : '#f2e6c8');
    }
    rect(g, cx - 19, by - 35, 39, 2, '#8a3a34');
    /* 진열 */
    ballGrad(g, cx - 10, by - 21, 3, 3, '#9fe4ff', '#4a7ab0');
    ballGrad(g, cx - 2, by - 21, 3, 3, '#ffd166', '#b08a30');
    ballGrad(g, cx + 6, by - 21, 3, 3, '#c78aff', '#6a3aa0');
  }

  var PROP_IMG = { tree: 'tree', rock: 'rock', chest: 'chest', cavehole: 'cave', altar: 'altar', statue: 'statue', fountain: 'fountain', crystal: 'crystal', lamp: 'lamp' };
  var PROP_TINT = { snow: 'rgba(220,240,255,0.30)', volcano: 'rgba(226,110,60,0.24)', dark: 'rgba(120,70,160,0.28)', sky: 'rgba(210,240,255,0.20)' };
  function propCanvas(kind, tid, v) {
    var key = 'p|' + kind + '|' + tid + '|' + (v || 0);
    if (propCache[key]) return propCache[key];
    if (kind === 'petEgg' || kind === 'starEgg') {
      var eim = imgOf('misc.egg');
      if (eim) {
        var ec = make(eim.naturalWidth, eim.naturalHeight), eg2 = fit(ec.getContext('2d'), false);
        eg2.drawImage(eim, 0, 0);
        if (kind === 'starEgg') {
          eg2.globalCompositeOperation = 'source-atop';
          eg2.fillStyle = 'rgba(150,215,255,0.45)'; eg2.fillRect(0, 0, ec.width, ec.height);
          eg2.globalCompositeOperation = 'source-over';
        }
        propCache[key] = ec;
        return ec;
      }
    }
    var imgKey = PROP_IMG[kind];
    var pim = imgKey ? imgOf('prop.' + imgKey) : null;
    if (pim) {
      var tint = PROP_TINT[tid];
      var src2 = tintImg(pim, tint, 'p' + imgKey + tid);
      var cc = make(pim.naturalWidth, pim.naturalHeight), gg = fit(cc.getContext('2d'), false);
      var flip = kind === 'tree' && ((v || 0) % 2 === 1);
      if (flip) { gg.translate(cc.width, 0); gg.scale(-1, 1); }
      gg.drawImage(src2, 0, 0);
      propCache[key] = cc;
      return cc;
    }
    var T = TH[tid] || TH.forest;
    var dim = { tree: [88, 108], hedge: [64, 44], pillar: [44, 76], monument: [44, 70], boss: [64, 56],
      camp: [64, 48], cavehole: [56, 44], exit: [48, 56], fountain: [56, 44], lamp: [28, 52],
      crystal: [40, 40], rock: [40, 32], chest: [36, 34], torch: [24, 44], bench: [40, 26],
      sign: [36, 46], fence: [44, 28], spring: [38, 26],
      altar: [44, 52], lever: [28, 34], gate: [36, 44], teleport: [56, 32],
      anvil: [42, 32], forge: [58, 62], rack: [46, 60], grind: [42, 36], ore: [44, 32],
      fireplace: [56, 54], hearth: [44, 44], prep: [46, 32], dishshelf: [44, 32], counter: [52, 34], censer: [30, 34],
      candle: [22, 44], prayer: [32, 16], plaque: [28, 28], toolwall: [34, 34], vase: [26, 32],
      trap: [32, 26], stele: [30, 40], statue: [40, 56], fallen: [40, 26], stall: [46, 44] }[kind] || [48, 56];
    var W = dim[0], H = dim[1];
    var c = make(W, H), g = c.getContext('2d');
    var cx = W / 2, by = H - 4;
    if (kind === 'tree') treeProp(g, cx, by, T, tid, v || 0);
    else if (kind === 'hedge') hedgeProp(g, cx, by, T, tid, v || 0);
    else if (kind === 'rock') rockProp(g, cx, by, T, tid);
    else if (kind === 'crystal') crystalProp(g, cx, by, T, tid);
    else if (kind === 'pillar') pillarProp(g, cx, by, T, tid);
    else if (kind === 'chest') chestProp(g, cx, by);
    else if (kind === 'camp') campProp(g, cx, by);
    else if (kind === 'monument') monumentProp(g, cx, by, T);
    else if (kind === 'exit') exitProp(g, cx, by);
    else if (kind === 'boss') bossProp(g, cx, by, T);
    else if (kind === 'cavehole') caveholeProp(g, cx, by, T);
    else if (kind === 'spring') springProp(g, cx, by);
    else if (kind === 'torch') torchProp(g, cx, by);
    else if (kind === 'fountain') fountainProp(g, cx, by);
    else if (kind === 'lamp') lampProp(g, cx, by);
    else if (kind === 'bench') benchProp(g, cx, by);
    else if (kind === 'sign') signProp(g, cx, by, T);
    else if (kind === 'fence') fenceProp(g, cx, by);
    else if (kind === 'altar') altarProp(g, cx, by, T);
    else if (kind === 'lever') leverProp(g, cx, by, T, (v || 0) > 0);
    else if (kind === 'gate') gateProp(g, cx, by);
    else if (kind === 'teleport') teleportProp(g, cx, by);
    else if (kind === 'trap') trapProp(g, cx, by);
    else if (kind === 'stele') steleProp(g, cx, by, T);
    else if (kind === 'statue') statueProp(g, cx, by, T);
    else if (kind === 'fallen') fallenProp(g, cx, by);
    else if (kind === 'anvil') anvilProp(g, cx, by);
    else if (kind === 'forge') forgeProp(g, cx, by);
    else if (kind === 'rack') rackProp(g, cx, by);
    else if (kind === 'grind') grindProp(g, cx, by);
    else if (kind === 'ore') oreProp(g, cx, by);
    else if (kind === 'fireplace') fireplaceProp(g, cx, by);
    else if (kind === 'hearth') hearthProp(g, cx, by);
    else if (kind === 'prep') prepProp(g, cx, by);
    else if (kind === 'dishshelf') dishshelfProp(g, cx, by);
    else if (kind === 'counter') counterProp(g, cx, by);
    else if (kind === 'censer') censerProp(g, cx, by);
    else if (kind === 'candle') candleProp(g, cx, by, (v || 0) === 1);
    else if (kind === 'prayer') prayerProp(g, cx, by);
    else if (kind === 'plaque') plaqueProp(g, cx, by);
    else if (kind === 'toolwall') toolwallProp(g, cx, by);
    else if (kind === 'vase') vaseProp(g, cx, by);
    else if (kind === 'stall') stallProp(g, cx, by);
    propCache[key] = trim(c);
    return propCache[key];
  }
  /* 투명 여백을 잘라 스프라이트 크기를 실제 내용에 맞춘다 */
  function trim(c) {
    var w = c.width, h = c.height;
    var d = c.getContext('2d').getImageData(0, 0, w, h).data;
    var x0 = w, y0 = h, x1 = -1, y1 = -1;
    for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) {
      if (d[(y * w + x) * 4 + 3] > 6) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    }
    if (x1 < 0) return c;
    var o = make(x1 - x0 + 1, y1 - y0 + 1);
    o.getContext('2d').drawImage(c, -x0, -y0);
    return o;
  }

  /* ---------------- 작은 장식 ---------------- */
  var decoCache2 = {};
  function decoCanvas(kind, tid, v) {
    var key = 'd|' + kind + '|' + tid + '|' + (v || 0);
    if (decoCache2[key]) return decoCache2[key];
    var T = TH[tid] || TH.forest;
    var c = make(32, 32), g = c.getContext('2d');
    var r = hash((v || 0) + 3, 7);
    if (kind === 'tuft') {
      var col = tid === 'snow' ? '#ffffff' : (tid === 'volcano' ? '#8a5a30' : (tid === 'dark' ? '#7a5a8a' : T.grass));
      for (var i = 0; i < 7; i++) {
        var x0 = 10 + (i % 4) * 3, h = 5 + (i % 3) * 3;
        rect(g, x0, 24 - h, 1, h, i % 2 ? shade(col, 0.1) : col);
        px(g, x0, 24, shade(col, -0.4));
      }
    } else if (kind === 'flower') {
      var fc = ['#e88aa8', '#f2d06a', '#b48ae0', '#8fd0ff'][Math.floor(r * 4)];
      rect(g, 15, 16, 1, 9, shade(T.g1, -0.2));
      px(g, 13, 21, shade(T.g1, 0)); px(g, 17, 19, shade(T.g1, 0));
      ell(g, 15, 13, 3, 3, fc);
      px(g, 15, 13, '#fff6cc'); px(g, 14, 12, shade(fc, 0.3)); px(g, 16, 14, shade(fc, -0.2));
    } else if (kind === 'pebble') {
      var pc = tid === 'snow' ? '#cfdde8' : (tid === 'volcano' ? '#6b4a3a' : '#8a8375');
      ell(g, 11, 20, 4, 2, shade(pc, -0.34));
      ell(g, 11, 19, 3, 2, pc);
      px(g, 10, 18, shade(pc, 0.30)); px(g, 9, 19, shade(pc, 0.14));
      ell(g, 19, 23, 3, 1, shade(pc, -0.30));
      px(g, 19, 22, shade(pc, 0.06));
    } else if (kind === 'mushroom') {
      rect(g, 15, 18, 2, 6, '#e8dcc0');
      ell(g, 16, 16, 5, 3, '#c45a4a');
      px(g, 14, 15, '#f0a89a'); px(g, 18, 17, '#f0c0b0'); px(g, 16, 14, '#e88a7a');
      px(g, 16, 24, 'rgba(0,0,0,0.35)');
    } else if (kind === 'stump') {
      rect(g, 10, 14, 12, 8, '#6b4a2e');
      rect(g, 10, 14, 12, 2, '#8a6a45');
      ell(g, 16, 15, 6, 2, '#a98455');
      ell(g, 16, 15, 3, 1, '#8a6a45');
      px(g, 13, 18, '#4a3320'); px(g, 19, 20, '#4a3320');
    } else if (kind === 'bone') {
      rect(g, 10, 20, 6, 1, '#d8d2c0'); px(g, 9, 19, '#d8d2c0'); px(g, 9, 21, '#d8d2c0');
      rect(g, 17, 18, 5, 1, '#d8d2c0'); px(g, 22, 17, '#d8d2c0');
      px(g, 11, 21, 'rgba(0,0,0,0.25)');
    } else if (kind === 'ember') {
      px(g, 12, 18, '#ff9a4a'); px(g, 13, 17, '#ffd166'); px(g, 18, 21, '#ff7a3a'); px(g, 20, 16, '#ffb066');
    } else if (kind === 'cloud') {
      if (tid === 'sky') { ell(g, 11, 18, 6, 3, '#ffffff'); ell(g, 17, 16, 7, 4, '#f4f9ff'); ell(g, 22, 19, 4, 2, '#e6f0fa'); }
      else { ell(g, 12, 20, 4, 2, '#9a9484'); px(g, 11, 19, 'rgba(255,255,255,0.4)'); ell(g, 20, 22, 3, 2, '#b3ac9a'); }
    } else {
      rect(g, 14, 18, 3, 3, T.grass);
    }
    decoCache2[key] = c;
    return c;
  }

  /* ================= 사람 스프라이트 (32×48, 4방향 × 3프레임) ================= */
  var BAND = {
    child: { hair: '#e9e2f3', hairL: '#ffffff', hairD: '#b9aed6', dress: '#8d7cc8', dressD: '#6a58a4', trim: '#f6f1e4', cape: '#5d508f', boot: '#4a3d63', gold: '#ecd27b' },
    teen: { hair: '#e4dcf2', hairL: '#ffffff', hairD: '#b0a5c9', dress: '#7563b4', dressD: '#51418c', trim: '#f8f3e8', cape: '#463a78', boot: '#3f3357', gold: '#efd483' },
    adult: { hair: '#e0d8ec', hairL: '#fdfbff', hairD: '#a99fbc', dress: '#4e4f92', dressD: '#33346b', trim: '#f3ecd9', cape: '#2b2a55', boot: '#332b45', gold: '#f2d78a' }
  };
  var OUTFIT_COL = {
    knight: { dress: '#b9c3d2', dressD: '#7d8798', trim: '#e9d38a', cape: '#4b5570', boot: '#3a4152' },
    dress: { dress: '#e8b7c4', dressD: '#bd8395', trim: '#fbe9c8', cape: '#a06a7f', boot: '#6e4a58' },
    cloak: { dress: '#39466f', dressD: '#26304e', trim: '#dfe3ef', cape: '#232c4c', boot: '#2a2339' },
    resort: { dress: '#9ecbe0', dressD: '#6d9fba', trim: '#fbf7ea', cape: '#5c8fae', boot: '#3e5c70' },
    suit: { dress: '#e7ecf3', dressD: '#a9b5c8', trim: '#e6c46f', cape: '#2f3f68', boot: '#2c3448' },
    academy: { dress: '#3c4a76', dressD: '#273053', trim: '#e4cd85', cape: '#1f2743', boot: '#242a3d' },
    dancer: { dress: '#e0905f', dressD: '#b56a41', trim: '#f7e2b4', cape: '#8d4a32', boot: '#5f3a2a' }
  };
  function girlPal(band, outfit) {
    var b = BAND[band] || BAND.child;
    var o = OUTFIT_COL[outfit] || {};
    return {
      o: '#2b2136', h: b.hair, H: b.hairL, d: b.hairD,
      s: '#f6d3b2', S: '#dda882', e: '#3a2b4a', p: '#c0707a', W: '#ffffff',
      c: o.dress || b.dress, C: o.dressD || b.dressD, w: b.trim, l: o.trim || b.trim,
      b: b.boot, m: o.cape || b.cape, g: b.gold
    };
  }

  /* 한 사람을 그린다 — 팔레트만 바꾸면 주인공·NPC·라이벌 모두 된다 */
  function drawPerson(o) {
    var pal = o.pal, dir = o.dir, frame = o.frame % 3;
    var hat = o.hat || 'none';
    var c = make(32, 48), g = c.getContext('2d');
    var hair = pal.h, hairL = pal.H, hairD = pal.d;
    var skin = pal.s, skinD = pal.S;
    var cloth = pal.c, clothD = pal.C, trim = pal.w, cape = pal.m, boot = pal.b, gold = pal.g;
    var bob = (frame === 0) ? 0 : 0;
    var legA = 0, legB = 0, armA = 0, armB = 0;
    if (frame === 1) { legA = -1; legB = 1; armA = 1; armB = -1; }
    if (frame === 2) { legA = 1; legB = -1; armA = -1; armB = 1; }

    /* ---- 그림자 (스프라이트 안에 넣어 바닥에 붙인다) ---- */
    ell(g, 16, 45, 8, 2, 'rgba(0,0,0,0.22)');

    /* ---- 뒤로 흐르는 망토 ---- */
    if (cape) {
      for (var i = 0; i < 17; i++) {
        var w = 6 + Math.round(i * 0.26);
        rect(g, 16 - w, 22 + i, w * 2, 1, mix(shade(cape, 0.12), shade(cape, -0.34), i / 17));
      }
      rect(g, 15, 22, 2, 16, shade(cape, 0.22));
    }

    /* ---- 다리·부츠 ---- */
    if (dir === 'side') {
      var lxA = 16 - 4 + (frame === 1 ? 2 : (frame === 2 ? -2 : 0));
      var lxB = 16 + 1 + (frame === 1 ? -1 : (frame === 2 ? 2 : 0));
      rect(g, lxA, 37, 3, 5, shade(skin, 0.04));
      rect(g, lxB, 37, 3, 5, skinD);
      rect(g, lxA - 1, 41, 5, 5, shade(boot, 0.10));
      rect(g, lxB - 1, 41, 5, 5, boot);
      rect(g, lxA - 1, 45, 6, 2, shade(boot, -0.18));
      rect(g, lxB - 1, 45, 6, 2, shade(boot, -0.28));
      px(g, lxA - 1, 42, shade(boot, 0.38)); px(g, lxB - 1, 42, shade(boot, 0.24));
    } else {
      rect(g, 12 + legA, 37, 3, 5, shade(skin, 0.04));
      rect(g, 17 + legB, 37, 3, 5, skinD);
      rect(g, 11 + legA, 41, 5, 5, shade(boot, 0.10));
      rect(g, 16 + legB, 41, 5, 5, boot);
      rect(g, 10 + legA, 45, 7, 2, shade(boot, -0.18));
      rect(g, 15 + legB, 45, 7, 2, shade(boot, -0.28));
      px(g, 11 + legA, 42, shade(boot, 0.36)); px(g, 16 + legB, 42, shade(boot, 0.22));
    }

    /* ---- 치마 (밑단 → 허리 순으로 겹쳐 그려 입체감) ---- */
    var sw = dir === 'side' ? 8 : 10;
    for (var sy = 0; sy < 12; sy++) {
      var t = sy / 12;
      var w2 = sw + Math.round(t * 2.2) - Math.round((1 - t) * 1.2);
      var yy = 29 + sy;
      var tone = mix(shade(cloth, 0.12), shade(clothD, -0.10), t);
      rect(g, 16 - w2, yy, w2 * 2, 1, tone);
    }
    /* 주름 */
    for (var f = 0; f < 3; f++) {
      var fx = 16 - 5 + f * 5;
      for (var fy = 31; fy < 40; fy++) px(g, fx + (fy - 31) * (f - 1) * 0.18, fy, 'rgba(0,0,0,0.13)');
    }
    /* 밑단 장식 */
    rect(g, 16 - sw - 2, 39, (sw + 2) * 2, 1, trim);
    for (var e = 0; e < 4; e++) px(g, 16 - 6 + e * 4, 38, shade(trim, 0.1));

    /* ---- 몸통 ---- */
    if (dir === 'side') {
      vgrad(g, 12, 20, 9, 11, shade(cloth, 0.16), shade(clothD, -0.06));
      rect(g, 12, 20, 1, 11, shade(cloth, 0.30));
      rect(g, 20, 20, 1, 11, shade(clothD, -0.24));
      rect(g, 13, 27, 8, 2, trim);
    } else {
      vgrad(g, 10, 20, 12, 11, shade(cloth, 0.18), shade(clothD, -0.10));
      rect(g, 10, 20, 1, 11, shade(cloth, 0.32));
      rect(g, 21, 20, 1, 11, shade(clothD, -0.30));
      rect(g, 14, 21, 3, 7, shade(cloth, 0.10));
      /* 허리띠 */
      rect(g, 11, 27, 11, 2, trim);
      px(g, 16, 27, gold);
      /* 깃 */
      if (dir === 'down') {
        rect(g, 13, 20, 7, 1, trim);
        px(g, 16, 21, gold); px(g, 16, 22, shade(gold, -0.2));
      }
    }

    /* ---- 어깨 (몸통보다 살짝 밖으로) ---- */
    if (dir !== 'side') {
      ballGrad(g, 9, 20, 3, 2, shade(cloth, 0.22), shade(cloth, -0.10));
      ballGrad(g, 23, 20, 3, 2, shade(cloth, 0.06), shade(clothD, -0.22));
    }
    /* ---- 팔 ---- */
    var sleeve = shade(cloth, -0.06), sleeveD = shade(clothD, -0.18);
    if (dir === 'side') {
      var ax = 16 + armA;
      rect(g, ax, 21, 3, 7, sleeve);
      rect(g, ax, 21, 1, 7, shade(cloth, 0.22));
      rect(g, ax, 28, 3, 3, skin);
      px(g, ax, 31, skinD); px(g, ax + 2, 28, shade(skin, 0.1));
    } else {
      rect(g, 6 + armA, 21, 3, 8, sleeve);
      rect(g, 6 + armA, 21, 1, 8, shade(cloth, 0.26));
      rect(g, 23 + armB, 21, 3, 8, sleeveD);
      rect(g, 23 + armB, 21, 1, 8, shade(cloth, -0.02));
      rect(g, 6 + armA, 29, 3, 3, skin);
      rect(g, 23 + armB, 29, 3, 3, skinD);
      px(g, 7 + armA, 31, shade(skinD, 0.1)); px(g, 24 + armB, 31, shade(skinD, -0.2));
      px(g, 6 + armA, 22, shade(cloth, 0.38)); px(g, 23 + armB, 22, shade(cloth, 0.22));
    }

    /* ---- 목 ---- */
    if (dir !== 'up') {
      rect(g, 14, 18, 4, 3, skinD);
      rect(g, 14, 18, 4, 1, skin);
    }

    /* ---- 머리 ---- */
    var hy = 11;
    if (dir === 'side') {
      /* 뒤통수·긴 머리 (왼쪽 뒤로 흐름) */
      ballGrad(g, 14, hy, 8, 8.5, shade(hair, 0.04), shade(hairD, 0.02));
      for (var sb = 0; sb < 10; sb++) {
        var bw2 = 6 - Math.round(sb * 0.45);
        rect(g, 6, hy + 1 + sb, bw2, 1, sb % 2 ? hairD : shade(hair, -0.04));
      }
      rect(g, 4, hy + 5, 4, 11, hairD);
      rect(g, 5, hy + 2, 2, 4, shade(hair, 0.12));
      /* 얼굴 — 옆모습 윤곽 */
      ballGrad(g, 18, hy + 3, 5, 6, shade(skin, 0.12), skinD);
      rect(g, 18, hy - 1, 4, 3, shade(skin, 0.06));
      /* 턱 */
      rect(g, 17, hy + 8, 4, 1, shade(skinD, -0.02));
      /* 코·입 */
      px(g, 23, hy + 4, shade(skin, 0.1)); px(g, 24, hy + 4, skinD);
      px(g, 21, hy + 7, '#c07a80');
      px(g, 19, hy + 7, 'rgba(205,110,120,0.45)');
      /* 앞머리 */
      for (var hf = 0; hf < 13; hf++) {
        var dep2 = 5 + (hf > 7 ? 1 : 0) - (hf % 4 === 0 ? 1 : 0);
        rect(g, 10 + hf, hy - 7, 1, dep2, hf % 3 === 0 ? shade(hair, 0.18) : hair);
        px(g, 10 + hf, hy - 7 + dep2, shade(hairD, 0.10));
      }
      rect(g, 20, hy - 4, 3, 3, hair);
      px(g, 13, hy - 6, hairL); px(g, 14, hy - 7, hairL);
      /* 귀 */
      px(g, 17, hy + 3, skinD);
      /* 눈 — 옆모습: 작은 흰자 + 홍채 */
      rect(g, 19, hy + 2, 3, 3, '#ffffff');
      rect(g, 20, hy + 2, 2, 2, pal.e);
      px(g, 20, hy + 2, 'rgba(255,255,255,0.95)');
      px(g, 21, hy + 4, shade(pal.e, 0.45));
      rect(g, 19, hy + 1, 4, 1, shade(hairD, -0.10));
      px(g, 18, hy + 1, shade(hairD, 0.0));
    } else if (dir === 'up') {
      /* 뒤에서 본 머리 — 결이 보이게 */
      ballGrad(g, 16, hy, 9, 9, shade(hair, 0.06), shade(hairD, 0.04));
      for (var hs = 0; hs < 9; hs++) {
        var sx2 = 8.5 + hs * 1.9;
        for (var sy2 = hy - 8; sy2 < hy + 9; sy2++) {
          if (hs % 2) px(g, sx2 + Math.round(Math.sin(sy2 * 0.5) * 1.1), sy2, shade(hair, -0.12));
        }
      }
      ell(g, 12, hy - 4, 4, 3, shade(hair, 0.18));
      px(g, 11, hy - 6, hairL); px(g, 12, hy - 7, hairL);
      /* 뒤로 묶은 머리 */
      rect(g, 14, hy + 6, 5, 4, hairD);
      rect(g, 13, hy + 8, 7, 2, shade(hairD, -0.08));
      px(g, 16, hy + 7, gold);
      /* 목덜미 */
      rect(g, 14, hy + 9, 4, 2, skinD);
    } else {
      /* 뒤 덩어리 */
      ballGrad(g, 16, hy, 9, 9, shade(hair, 0.08), shade(hairD, 0.06));
      ell(g, 13, hy - 4, 5, 4, shade(hair, 0.16));
      rect(g, 14, hy + 7, 5, 2, hairD);
      /* 얼굴 */
      ballGrad(g, 16, hy + 3, 6.5, 6.5, shade(skin, 0.14), skinD);
      /* 앞머리 — 이마를 덮는 컬 */
      for (var hx = 8; hx < 24; hx++) {
        var dep = 5 + Math.round(Math.sin((hx - 8) / 15 * Math.PI) * 2.2);
        if (hx % 6 === 0) dep -= 2;
        if (hx % 6 === 3) dep += 1;
        rect(g, hx, hy - 8, 1, dep, hx < 12 ? shade(hair, 0.16) : hair);
        px(g, hx, hy - 8 + dep, shade(hairD, 0.10));
      }
      /* 옆 머리 */
      rect(g, 7, hy - 4, 2, 13, hair);
      rect(g, 23, hy - 4, 2, 13, shade(hair, -0.08));
      rect(g, 7, hy + 7, 2, 5, hairD);
      rect(g, 23, hy + 7, 2, 5, shade(hairD, -0.10));
      px(g, 7, hy - 3, shade(hair, 0.30)); px(g, 8, hy - 5, hairL); px(g, 9, hy - 6, hairL);
      /* 눈썹 */
      rect(g, 10, hy + 2, 4, 1, shade(hairD, -0.10));
      rect(g, 18, hy + 2, 4, 1, shade(hairD, -0.10));
      /* 눈 — 흰자·홍채·광택 */
      rect(g, 11, hy + 4, 3, 3, '#ffffff');
      rect(g, 18, hy + 4, 3, 3, '#ffffff');
      rect(g, 12, hy + 4, 2, 2, pal.e);
      rect(g, 19, hy + 4, 2, 2, pal.e);
      px(g, 12, hy + 4, 'rgba(255,255,255,0.95)'); px(g, 19, hy + 4, 'rgba(255,255,255,0.95)');
      rect(g, 11, hy + 3, 3, 1, shade(hairD, -0.05)); rect(g, 18, hy + 3, 3, 1, shade(hairD, -0.05));
      /* 코·볼·입 */
      px(g, 16, hy + 6, skinD);
      rect(g, 9, hy + 7, 2, 1, 'rgba(205,110,120,0.55)');
      rect(g, 21, hy + 7, 2, 1, 'rgba(205,110,120,0.55)');
      rect(g, 15, hy + 8, 3, 1, '#b0656e');
    }

    /* ---- 모자 ---- */
    if (hat === 'hood') {
      for (var hh = 0; hh < 10; hh++) {
        var hw = 9 - Math.round(hh * 0.5);
        rect(g, 16 - hw, 2 + hh, hw * 2, 1, mix(cape, shade(cape, -0.3), hh / 10));
      }
      rect(g, 7, 8, 2, 10, cape);
      rect(g, 23, 8, 2, 10, shade(cape, -0.2));
    } else if (hat === 'cap') {
      rect(g, 8, 4, 16, 3, shade(clothD, -0.05));
      rect(g, 8, 4, 16, 1, shade(clothD, 0.2));
      rect(g, 6, 7, 20, 2, shade(clothD, -0.25));
    } else if (hat === 'wizard') {
      for (var w2 = 0; w2 < 12; w2++) {
        var ww = 8 - w2 * 0.45;
        rect(g, 16 - ww, 3 + w2 * 0.6, ww * 2, 1, w2 % 4 === 0 ? shade(cape, 0.16) : cape);
      }
      rect(g, 6, 9, 20, 2, cape);
      px(g, 16, 4, gold);
    } else if (hat === 'helm') {
      ballGrad(g, 16, 9, 8, 7, '#c6d0dd', '#7c8797');
      rect(g, 8, 9, 16, 3, '#8f97a8');
      rect(g, 15, 6, 2, 8, '#5c6674');
      rect(g, 9, 10, 14, 1, 'rgba(255,255,255,0.4)');
      px(g, 12, 5, '#eef4ff');
    } else if (hat === 'circlet') {
      rect(g, 10, 5, 12, 1, gold);
      px(g, 16, 4, '#fff2c0'); px(g, 15, 4, gold);
    } else if (hat === 'band') {
      rect(g, 8, 5, 16, 2, '#c4453f');
      px(g, 16, 4, '#e06a60');
    } else if (hat === 'plume') {
      rect(g, 8, 3, 16, 3, '#3a2b4a');
      for (var pl = 0; pl < 6; pl++) px(g, 20 + pl, 6 - pl, gold);
      px(g, 16, 2, '#efe1a8');
    }

    return outline(c, pal.o, true);
  }

  var girlCache = {};
  var GIRL_FAMILY = {
    basic: 'basic', dress: 'party', party: 'party', knight: 'knight', cloak: 'cloak', resort: 'resort',
    suit: 'suit', academy: 'academy', dancer: 'dancer', start_noble: 'noble', start_knight: 'knight',
    start_mage: 'mage', start_merchant: 'merchant', start_drifter: 'drifter'
  };
  function girlFamily(outfit) { return GIRL_FAMILY[outfit] || 'basic'; }
  /* 걷기 4프레임 — 실루엣을 좌우로 가르지 않고, 몸 전체가 1px 오르내리며
     허리 아래(드레스 자락·발)만 1px씩 함께 들어 올린다.
     예전에는 허리에서 상·하체를 잘라 좌우로 따로 옮겨서, 드레스와 다리가
     어긋나고 허리에서 몸이 끊겨 보였다. */
  function strideCanvas(src, frame) {
    frame = (frame || 0) % 4;
    if (!frame) return src;
    var w = src.width, h = src.height;
    var hip = Math.round(h * 0.70);           /* 드레스 안쪽, 허리 아래 */
    var legBand = h - hip;
    var c = make(w, h + 1), g = fit(c.getContext('2d'), false);
    var up = (frame === 1 || frame === 3) ? 1 : 0;   /* 발을 떼는 프레임: 몸이 1px 뜬다 */
    var base = 1 - up;                               /* 캔버스가 1px 높아 발끝은 늘 땅에 붙는다 */
    /* 1) 몸 전체를 한 덩어리로 그린다 (허리에서 자르지 않는다) */
    g.drawImage(src, 0, base, w, h);
    /* 2) 지나가는 자세에서만 자락·발을 1px 들어 올린다 — 위쪽은 겹쳐서 이음매가 보이지 않는다 */
    if (frame === 2) {
      g.drawImage(src, 0, hip, w, legBand, 0, base + hip - 1, w, legBand);
    }
    return c;
  }
  /* 옆모습 원본이 왼쪽을 보고 그려진 복장 — 기사·떠돌이 용병 두 벌뿐이다.
     그림을 그대로 쓰면 '오른쪽으로 걸으면 왼쪽을 보고, 왼쪽으로 걸으면
     오른쪽을 보는' 반전이 생긴다(2026-12-13 지적). 그래서 이 두 벌은
     불러올 때 한 번 뒤집어 캐시에 넣어, 모든 장면의 그리기 규칙
     ('옆모습 기본은 오른쪽, face<0 이면 뒤집기')이 그대로 맞게 한다. */
  var SIDE_FACE_LEFT = { knight: 1, drifter: 1 };
  function mirrorCanvas(src) {
    var c = make(src.width, src.height), g = fit(c.getContext('2d'), false);
    g.translate(src.width, 0); g.scale(-1, 1);
    g.drawImage(src, 0, 0);
    return c;
  }
  function girlCanvas(band, outfit, dir, frame) {
    dir = dir === 'up' ? 'up' : (dir === 'side' ? 'side' : 'down');
    frame = (frame || 0) % 4;
    var key = band + '|' + outfit + '|' + dir + '|' + frame;
    if (girlCache[key]) return girlCache[key];
    var fam = girlFamily(outfit);
    var im = imgOf('girl.' + fam + '.' + dir);
    if (im) {
      var base = make(im.naturalWidth, im.naturalHeight), bg = fit(base.getContext('2d'), false);
      bg.drawImage(im, 0, 0);
      if (dir === 'side' && SIDE_FACE_LEFT[fam]) base = mirrorCanvas(base);
      girlCache[key] = strideCanvas(base, frame);
      return girlCache[key];
    }
    var c = drawPerson({ dir: dir, frame: frame, pal: girlPal(band, outfit) });
    girlCache[key] = c;
    return c;
  }
  /* 맵 위 주인공 크기 — 성인 NPC(54px)보다 살짝 작게, 어릴수록 더 작게.
     스프라이트 원본 높이가 72px 이므로 0.60 → 약 43px(1.35칸) */
  function girlScale(band) { return band === 'child' ? 0.46 : (band === 'teen' ? 0.51 : 0.56); }
  /* ---- 맵 위 사람 키의 기준 ----------------------------------------
     사람 스프라이트의 캔버스 높이가 48·54·72px 로 제각각이라, 예전처럼 모두
     같은 배율(0.8·1.0배)로 그리면 캔버스가 큰 라이벌만 거인처럼 튀었다.
     역할별 '화면 키(px)'를 먼저 정하고, 스프라이트 높이로 나눠 배율을 낸다.
       세라        child 33 · teen 37 · adult 40  (girlScale 0.46·0.51·0.56 × 72)
       또래 라이벌  세라 + 2px  (어깨를 나란히 하는 같은 또래)
       성인 NPC    45px (또래보다 머리 하나 크게 — 그 이상은 거인)
       아이 NPC    32px (세라 10세와 비슷) */
  var BAND_PX = { child: 33, teen: 37, adult: 40 };
  function bandPx(band) { return BAND_PX[band] || BAND_PX.adult; }
  function peerPx(band) { return bandPx(band) + 2; }
  function npcPx(kind) { return kind === 'kid' ? BAND_PX.child - 1 : BAND_PX.teen + 8; }
  /* 스프라이트를 목표 키(px)에 맞추는 배율 — 캔버스 높이가 달라도 같은 키로 보인다 */
  function fitH(spr, px) { return (spr && spr.height) ? (px / spr.height) : 0.8; }
  /* 발밑 접지 그림자 — 캐릭터·몬스터가 땅에 붙어 보이게 하는 부드러운 타원 */
  function footShadow(g, x, y, ts, a) {
    a = a === undefined ? 0.34 : a;
    g.save();
    g.fillStyle = 'rgba(0,0,0,' + (a * 0.55).toFixed(2) + ')';
    g.beginPath(); g.ellipse(x, y, ts * 0.32, ts * 0.115, 0, 0, 7); g.fill();
    g.fillStyle = 'rgba(0,0,0,' + a.toFixed(2) + ')';
    g.beginPath(); g.ellipse(x, y - ts * 0.005, ts * 0.21, ts * 0.075, 0, 0, 7); g.fill();
    g.restore();
  }

  var RIVAL_IMG = { lea: 1, kailyn: 1, luna: 1, marina: 1, yuna: 1, zahira: 1, edel: 1 };
  var RIVAL_FALLBACK = { berna: 'kailyn', lowen: 'kailyn', ethan: 'lea', mirel: 'lea' };
  var rivalCache = {};
  function rivalCanvas(key, colors, dir, frame) {
    colors = colors || {};
    dir = dir === 'up' ? 'up' : (dir === 'side' ? 'side' : 'down');
    frame = (frame || 0) % 3;
    var ck = 'r|' + key + '|' + dir + '|' + frame;
    if (rivalCache[ck]) return rivalCache[ck];
    var rid = RIVAL_IMG[key] ? key : (RIVAL_FALLBACK[key] || 'lea');
    var rim = imgOf('rival.' + rid + '.' + dir);
    var pending = false;
    if (!rim && RIVAL_IMG[key] && window.RG_A2) {
      /* 마리나·유나·자히라·에델은 지연 로딩 팩에 있다 — 준비 전에는 절차 생성으로만 그리고 캐시하지 않는다 */
      try { var rim2 = RG_A2.get('rival.' + rid + '.' + dir); if (rim2 && rim2.naturalWidth) rim = rim2; else pending = true; } catch (e) {}
    }
    if (rim) {
      var rc = make(rim.naturalWidth, rim.naturalHeight), rg = fit(rc.getContext('2d'), false);
      rg.drawImage(rim, 0, 0);
      var rcs = strideCanvas(rc, frame);
      rcs.__src = 'rival';
      rivalCache[ck] = rcs;
      return rcs;
    }
    var pal = {
      o: '#2b2136', h: colors.hair || '#8a5a3a', H: shade(colors.hair || '#8a5a3a', 0.32), d: colors.hairD || '#5c3a24',
      s: colors.skin || '#f2cba8', S: '#d69c7a', e: '#3a2b4a', p: '#b8666b', W: '#ffffff',
      c: colors.dress || '#7a5a9a', C: colors.dressD || '#58406f', w: colors.trim || '#f2e6cc', l: colors.trim || '#f2e6cc',
      b: colors.boot || '#3d3242', m: colors.cape || '#4a3a60', g: colors.gold || '#e8cf8a'
    };
    var c = drawPerson({ dir: dir, frame: frame, pal: pal });
    c.__src = pending ? 'pending' : 'proc';
    if (!pending) rivalCache[ck] = c;
    return c;
  }

  /* ---------------- NPC ---------------- */
  var NPC_LOOK = {
    merchant: { hair: '#6b4a2f', hairD: '#4a3020', dress: '#8a5b34', dressD: '#6a4225', trim: '#e6c98a', cape: '#5c3b22', hat: 'hood', prop: 'cart', skin: '#eec39c' },
    traveler: { hair: '#5c4630', hairD: '#3d2c1e', dress: '#5f6b4a', dressD: '#454f35', trim: '#cbb98f', cape: '#3e4632', hat: 'cap', prop: 'stick' },
    sage: { hair: '#ded8ea', hairD: '#a9a2b8', dress: '#3f4a7a', dressD: '#2c3557', trim: '#e8d69c', cape: '#29305a', hat: 'wizard', prop: 'staff' },
    knight: { hair: '#cbb78c', hairD: '#9d8a62', dress: '#9aa6b6', dressD: '#6e7889', trim: '#e3c273', cape: '#4a5a75', hat: 'helm', prop: 'sword' },
    priest: { hair: '#e9dfc9', hairD: '#b8ab90', dress: '#efe9dc', dressD: '#cbc0ab', trim: '#e2c778', cape: '#d8cdb4', hat: 'circlet', prop: 'none' },
    guard: { hair: '#4a3a2a', hairD: '#302620', dress: '#4f5f74', dressD: '#37434f', trim: '#b9a06a', cape: '#2e3947', hat: 'helm', prop: 'spear' },
    kid: { hair: '#7a4f33', hairD: '#54361f', dress: '#c98a5e', dressD: '#a26941', trim: '#f2e3c4', cape: '#8a5a3c', hat: 'none', prop: 'ball', skin: '#f6cfae' },
    smith: { hair: '#3a2a20', hairD: '#241a14', dress: '#6d4a3a', dressD: '#4f3428', trim: '#c9a06a', cape: '#3c2a20', hat: 'band', prop: 'hammer' },
    noble: { hair: '#8d6a3f', hairD: '#624a2c', dress: '#7a4570', dressD: '#573050', trim: '#efd794', cape: '#4f2c4a', hat: 'plume', prop: 'none' },
    judge: { hair: '#d7cbb4', hairD: '#a79a80', dress: '#5a4670', dressD: '#3d304e', trim: '#ecd58f', cape: '#332843', hat: 'plume', prop: 'none' },
    dad: { hair: '#5b4632', hairD: '#3b2c1e', dress: '#4a6b5c', dressD: '#33503f', trim: '#e8d8a8', cape: '#3e4e5c', hat: 'none', prop: 'none', skin: '#eec39c' }
  };
  var NPC_IMG = {
    merchant: 'npc_merchant', sage: 'npc_sage', knight: 'npc_instructor', guard: 'npc_guard',
    traveler: 'npc_traveler', priest: 'npc_priest', nun: 'npc_nun', prince: 'npc_prince',
    bard: 'npc_bard', smith: 'npc_smith', mage: 'npc_mage', librarian: 'npc_librarian',
    instructor: 'npc_instructor', barkeep: 'npc_barkeep', informant: 'npc_informant',
    kid: 'npc_kid', judge: 'npc_judge', noble: 'npc_noble', steward: 'npc_steward',
    tailor: 'npc_noble', trader: 'npc_merchant', desert_traveler: 'npc_traveler', merchant2: 'npc_merchant',
    captain: 'npc_captain', sailor: 'npc_sailor', keeper: 'npc_keeper', bathkeeper: 'npc_bathkeeper',
    innkeeper: 'npc_innkeeper', herbalist: 'npc_herbalist', tealady: 'npc_tealady',
    fishmonger: 'npc_fishmonger', fisherman: 'npc_fisherman',
    gambler_port: 'npc_gambler_port', gambler_onsen: 'npc_gambler_onsen',
    gambler_desert: 'npc_gambler_desert', gambler_sky: 'npc_gambler_sky',
    desert_merchant: 'npc_desert_merchant', desert_keeper: 'npc_desert_keeper',
    sky_keeper: 'npc_sky_keeper', sky_stargazer: 'npc_sky_stargazer',
    dad: 'npc_dad'
  };
  var npcCache = {};
  /* 라이벌은 전용 16비트 스프라이트(rival.*)로 그린다 — 실내·마을 어디서든 같은 모습 */
  function npcCanvas(kind, frame, dir) {
    dir = dir === 'up' ? 'up' : (dir === 'side' ? 'side' : 'down');
    var key = kind + '|' + (frame || 0) + '|' + dir;
    if (npcCache[key]) return npcCache[key];
    if (RIVAL_IMG[kind] || RIVAL_FALLBACK[kind]) {
      var rspr = rivalCanvas(kind, {}, dir, frame);
      if (rspr) rspr.__src = (rspr.__src === 'pending' ? 'pending' : 'rival');
      if (!rspr || rspr.__src !== 'pending') npcCache[key] = rspr;
      return rspr;
    }
    var nim = NPC_IMG[kind] ? imgOf('misc.' + NPC_IMG[kind]) : null;
    var lazyPending = false;
    if (!nim && NPC_IMG[kind] && window.RG_A2) {
      try { var im2 = RG_A2.get('misc.' + NPC_IMG[kind]); if (im2 && im2.naturalWidth) nim = im2; else lazyPending = true; } catch (e) {}
    }
    if (nim) {
      var nc = make(nim.naturalWidth, nim.naturalHeight), ng = fit(nc.getContext('2d'), false);
      ng.drawImage(nim, 0, (frame || 0) % 2 ? 1 : 0);
      nc.__src = 'img';
      npcCache[key] = nc;
      return nc;
    }
    var L = NPC_LOOK[kind] || NPC_LOOK.traveler;
    var pal = {
      o: '#2a2030', h: L.hair, H: shade(L.hair, 0.30), d: L.hairD,
      s: L.skin || '#f2cba8', S: '#d69c7a', e: '#2f2338', p: '#a46060', W: '#ffffff',
      c: L.dress, C: L.dressD, w: L.trim, l: L.trim, b: '#3d3242', m: L.cape, g: '#e5c46f'
    };
    var c = drawPerson({ dir: 'down', frame: (frame || 0) % 3, pal: pal, hat: L.hat });
    c.__src = 'proc';
    if (!lazyPending) npcCache[key] = c;
    return c;
  }
  function npcProp(ctx, kind, x, y, flip, sc) {
    sc = (sc && isFinite(sc) && sc > 0) ? sc : 1;
    if (sc !== 1) {
      /* 들고 있는 소품(지팡이·창·망치 등)은 발끝 기준으로 그려지므로,
         인물을 줄인 만큼 소품도 같은 배율로 줄여야 손에 맞게 붙는다. */
      ctx.save(); ctx.translate(x, y); ctx.scale(sc, sc);
      npcPropAt(ctx, kind, 0, 0, flip);
      ctx.restore();
      return;
    }
    npcPropAt(ctx, kind, x, y, flip);
  }
  function npcPropAt(ctx, kind, x, y, flip) {
    var L = NPC_LOOK[kind] || {};
    var p = L.prop;
    var s = flip ? -1 : 1;
    if (p === 'staff') {
      rect(ctx, x + s * 16, y - 30, 3, 30, '#6b4a2e');
      rect(ctx, x + s * 16, y - 30, 1, 30, '#8a6440');
      ell(ctx, x + s * 17, y - 34, 3, 3, '#9fe4ff');
      px(ctx, x + s * 16, y - 35, '#e6f8ff');
    } else if (p === 'sword') {
      rect(ctx, x + s * -18, y - 26, 2, 20, '#cfd6e2');
      rect(ctx, x + s * -18, y - 26, 1, 20, '#eef4ff');
      rect(ctx, x + s * -21, y - 10, 8, 2, '#e6c46f');
      px(ctx, x + s * -18, y - 28, '#ffffff');
    } else if (p === 'spear') {
      rect(ctx, x + s * 19, y - 44, 2, 44, '#7a5a38');
      for (var i = 0; i < 6; i++) rect(ctx, x + s * (18 + (i > 2 ? 1 : 0)), y - 50 + i, 4 - (i > 3 ? 1 : 0), 1, '#cfd6e2');
    } else if (p === 'hammer') {
      rect(ctx, x + s * -19, y - 28, 3, 26, '#7a5a38');
      rect(ctx, x + s * -25, y - 33, 14, 7, '#8a8f99');
      rect(ctx, x + s * -25, y - 33, 14, 2, '#b3b8c2');
    } else if (p === 'stick') {
      rect(ctx, x + s * 17, y - 26, 3, 26, '#6b4a2e');
      px(ctx, x + s * 17, y - 27, '#8a6440');
    } else if (p === 'ball') {
      ell(ctx, x + s * 18, y - 6, 5, 5, '#d16a5a');
      ballGrad(ctx, x + s * 17, y - 7, 3, 3, '#f0a08f', '#b84a3a');
    } else if (p === 'cart') {
      rect(ctx, x + 18, y - 18, 26, 13, '#7a5a38');
      rect(ctx, x + 18, y - 18, 26, 2, '#8d6a43');
      for (var k = 0; k < 4; k++) rect(ctx, x + 20 + k * 6, y - 16, 1, 11, 'rgba(0,0,0,0.25)');
      ell(ctx, x + 24, y - 3, 4, 4, '#3d2e20'); ell(ctx, x + 38, y - 3, 4, 4, '#3d2e20');
      ell(ctx, x + 24, y - 3, 1.6, 1.6, '#6b5236'); ell(ctx, x + 38, y - 3, 1.6, 1.6, '#6b5236');
      ballGrad(ctx, x + 25, y - 22, 4, 4, '#e6c46f', '#c08a30');
      ballGrad(ctx, x + 34, y - 24, 4, 4, '#d16a5a', '#a04030');
    }
  }

  /* ================= 몬스터 (고밀도) ================= */
  var MON_KIND = {
    wolf: { draw: 'quad', body: '#7d8a76', dark: '#55604f', foot: '#38412f', horn: '#b8c2ad', eye: '#ffd166', accent: '#c5d0bd' },
    hound: { draw: 'quad', body: '#8a4a33', dark: '#5e2a1c', foot: '#3a1a10', horn: '#e08a4a', eye: '#ffe066', accent: '#ff9a4a' },
    bandit: { draw: 'human', body: '#c9a07a', dark: '#6b4f38', cloth: '#4f5a42', foot: '#33281f', horn: '#9aa39a', eye: '#ffd166', accent: '#c44' },
    knight: { draw: 'human', body: '#aab4c4', dark: '#6f7a8c', cloth: '#48546b', foot: '#2f3542', horn: '#d8dde8', eye: '#8ee6ff', accent: '#e6c46f' },
    golem: { draw: 'rock', body: '#8a8578', dark: '#5d5950', foot: '#3c3932', eye: '#ffcc66', horn: '#a9a495', accent: '#7bbf63' },
    ghost: { draw: 'float', body: '#d8e6f0', dark: '#7f92a8', cloth: '#aebfd2', foot: '#7f92a8', eye: '#62c9ff', horn: '#fff', accent: '#c7e9ff' },
    bat: { draw: 'bat', body: '#5a3f66', dark: '#382640', cloth: '#7a5586', foot: '#382640', eye: '#ff7a7a', horn: '#d8b4e2', accent: '#d16aff' },
    shaman: { draw: 'human', body: '#c98a6a', dark: '#8a4a33', cloth: '#7a2f2f', foot: '#3a1f1a', horn: '#ff9a4a', eye: '#ffd166', accent: '#ff6a3a' },
    harpy: { draw: 'bat', body: '#dcae7a', dark: '#a97f52', cloth: '#e7e2d0', foot: '#6b5334', eye: '#6ab7ff', horn: '#f2ead4', accent: '#a8d8ff' },
    stag: { draw: 'quad', body: '#8a6a45', dark: '#5a4028', foot: '#33240f', horn: '#e8d7a8', eye: '#ffd166', accent: '#c9a253' },
    darklord: { draw: 'human', body: '#7a5a7a', dark: '#3d2b46', cloth: '#2b1b38', foot: '#1a1024', horn: '#8a3ad1', eye: '#ff4a6a', accent: '#c78aff' },
    wyrm: { draw: 'quad', body: '#bfe3f2', dark: '#74a6bf', foot: '#41708a', horn: '#ffffff', eye: '#3ad1ff', accent: '#d8f6ff' },
    titan: { draw: 'rock', body: '#5a3a2a', dark: '#38231a', foot: '#20130d', eye: '#ffb04a', horn: '#ff7a3a', accent: '#ff5a2a' },
    seraph: { draw: 'float', body: '#f2f4ff', dark: '#b9c6e8', cloth: '#e6ecff', foot: '#b9c6e8', eye: '#ffd166', horn: '#fff2b0', accent: '#ffe9a8' },
    marbleking: { draw: 'rock', body: '#cfc7b6', dark: '#9d9689', foot: '#6d675c', eye: '#8ee6ff', horn: '#e8e0cf', accent: '#ffd166' },
    slime: { draw: 'slime', body: '#7fc86a', dark: '#3f7a3a', cloth: '#a8e090', foot: '#2f5a2a', eye: '#1d2a14', horn: '#c8f0a8', accent: '#e0ffc8' },
    goblin: { draw: 'goblin', body: '#8aa05a', dark: '#5a6c38', cloth: '#7a4a3a', foot: '#3a2a1a', eye: '#ffd166', horn: '#c8d0a0', accent: '#c4453f' },
    skeleton: { draw: 'skeleton', body: '#e6e0cc', dark: '#a89f86', cloth: '#5a5468', foot: '#3a3548', eye: '#8ee6ff', horn: '#cfc6b0', accent: '#7a4ab0' },
    mage: { draw: 'mage', body: '#c9a07a', dark: '#6b4f38', cloth: '#4a3a7a', foot: '#2a2040', eye: '#ffd27a', horn: '#e6c46f', accent: '#9fd8ff' },
    imp: { draw: 'imp', body: '#b64a3a', dark: '#5e2018', cloth: '#7a2f2f', foot: '#3a1410', eye: '#ffe066', horn: '#ffcf6a', accent: '#ff7a3a' },
    spirit: { draw: 'spirit', body: '#cfeaff', dark: '#8ab4d8', cloth: '#bcd8f0', foot: '#8ab4d8', eye: '#ffd166', horn: '#ffffff', accent: '#ffe9a8' }
  };
  var monsterCache = {};

  function quadMonster(g, cx, by, pal, frame, big) {
    var bob = frame ? 1 : 0;
    var body = pal.body, dark = pal.dark, lite = shade(pal.body, 0.24);
    var top = by - 30 - bob;       /* 몸통 위 */
    /* 그림자 */
    ell(g, cx, by - 2, 26, 5, 'rgba(0,0,0,0.22)');
    /* 꼬리 */
    for (var i = 0; i < 8; i++) {
      var t = i / 8;
      rect(g, cx - 24 - i * 2, top + 2 - Math.round(Math.sin(t * 2.2) * 5), 3, 3, mix(dark, body, t));
    }
    /* 다리 — 짧고 굵게 */
    var legs = frame === 1 ? [[-18, 1], [-10, -1], [8, -1], [15, 1]] : (frame === 2 ? [[-18, -1], [-10, 1], [8, 1], [15, -1]] : [[-18, 0], [-10, 0], [8, 0], [15, 0]]);
    for (var l = 0; l < 4; l++) {
      var lx = cx + legs[l][0], lift = legs[l][1];
      vgrad(g, lx, top + 18, 8, 14 - lift, shade(body, -0.12), pal.foot);
      rect(g, lx - 1, by - 3 - lift, 10, 3, pal.foot);
      px(g, lx + 1, top + 20, shade(lite, 0.15));
    }
    /* 몸통 — 둥근 통 */
    ballGrad(g, cx - 2, top + 12, 21, 11, lite, shade(body, -0.20));
    /* 털 결 */
    for (var f = 0; f < 40; f++) {
      var fx2 = cx - 20 + hash(f, 3) * 34, fy2 = top + 3 + hash(5, f) * 18;
      px(g, fx2, fy2, hash(f, f * 2) > 0.5 ? shade(lite, 0.1) : shade(body, -0.28));
    }
    /* 갈비뼈·배 그늘 */
    for (var r = 0; r < 3; r++) rect(g, cx - 14 + r, top + 15 - r * 3, 22 - r * 2, 1, 'rgba(0,0,0,0.16)');
    ell(g, cx - 4, top + 19, 14, 4, 'rgba(0,0,0,0.14)');
    /* 목 */
    ballGrad(g, cx + 14, top + 4, 9, 10, lite, shade(body, -0.1));
    /* 머리 */
    ballGrad(g, cx + 22, top - 4, 11, 9, shade(lite, 0.06), shade(body, -0.12));
    /* 주둥이 */
    rect(g, cx + 28, top - 1, 10, 7, shade(body, 0.02));
    rect(g, cx + 33, top + 3, 6, 3, pal.foot);
    px(g, cx + 38, top + 2, dark);
    /* 귀 */
    ballGrad(g, cx + 16, top - 12, 4, 6, body, dark);
    ballGrad(g, cx + 25, top - 13, 4, 6, body, dark);
    /* 눈·코 */
    rect(g, cx + 22, top - 5, 5, 4, pal.eye);
    px(g, cx + 22, top - 5, '#ffffff');
    rect(g, cx + 21, top - 6, 7, 1, dark);
    /* 뿔 */
    if (big) {
      rect(g, cx + 26, top - 8, 2, 6, pal.horn);
      for (var h = 0; h < 5; h++) rect(g, cx + 26 + h, top - 12 - h, 2, 3, h % 2 ? pal.accent : pal.horn);
    }
  }

  function humanMonster(g, cx, by, pal, frame, big) {
    var bob = frame ? 1 : 0;
    var top = by - 52 - bob;
    ell(g, cx, by - 2, 16, 4, 'rgba(0,0,0,0.24)');
    /* 다리 */
    vgrad(g, cx - 9, by - 20, 7, 20, pal.cloth, pal.foot);
    vgrad(g, cx + 3, by - 20, 7, 20, pal.cloth, pal.foot);
    /* 로브·몸통 */
    for (var i = 0; i < 28; i++) {
      var w = 10 + Math.round(i * 0.5);
      rect(g, cx - w, by - 46 + i, w * 2, 1, mix(shade(pal.cloth, 0.12), shade(pal.cloth, -0.34), i / 28));
    }
    rect(g, cx - 2, by - 44, 4, 24, 'rgba(255,255,255,0.06)');
    /* 어깨 망토 */
    for (var s = 0; s < 8; s++) rect(g, cx - 13 + s * 0.2, by - 48 + s, 26 - s * 0.6, 1, mix(pal.dark, pal.cloth, s / 8));
    /* 팔 */
    vgrad(g, cx - 16, by - 42, 5, 22, shade(pal.body, 0.12), pal.body);
    vgrad(g, cx + 11, by - 42, 5, 22, shade(pal.body, 0.02), shade(pal.body, -0.2));
    /* 후드·머리 */
    ballGrad(g, cx, top + 10, 10, 11, shade(pal.body, 0.18), pal.dark);
    rect(g, cx - 8, top + 12, 16, 6, pal.dark);
    rect(g, cx - 6, top + 14, 12, 4, '#100c14');
    rect(g, cx - 4, top + 15, 3, 2, pal.eye);
    rect(g, cx + 2, top + 15, 3, 2, pal.eye);
    /* 마법 지팡이/무기 */
    if (big) {
      rect(g, cx + 18, top - 6, 3, 46, pal.horn);
      ell(g, cx + 19, top - 9, 5, 5, pal.accent);
      px(g, cx + 19, top - 12, '#ffffff');
    }
  }

  function floatMonster(g, cx, by, pal, frame, big) {
    var fy = by - 32 + Math.sin(frame * 2.4) * 3;
    ell(g, cx, by - 3, 12, 3, 'rgba(0,0,0,0.16)');
    for (var i = 0; i < 3; i++) ballGrad(g, cx, fy + i * 2, 16 - i * 4, 16 - i * 2, shade(pal.cloth, 0.2 - i * 0.08), pal.dark);
    /* 너울 */
    for (var j = 0; j < 5; j++) {
      var tx = cx - 14 + j * 7;
      for (var k = 0; k < 12; k++) {
        var w = Math.round(3 * Math.sin(k / 12 * Math.PI));
        rect(g, tx - w + Math.sin(frame + k * 0.5 + j) * 2, fy + 12 + k, w * 2, 1, mix(pal.cloth, pal.dark, k / 12));
      }
    }
    /* 눈·입 */
    rect(g, cx - 6, fy - 2, 4, 4, '#0e1018');
    rect(g, cx + 3, fy - 2, 4, 4, '#0e1018');
    rect(g, cx - 5, fy - 1, 2, 2, pal.eye);
    rect(g, cx + 4, fy - 1, 2, 2, pal.eye);
    rect(g, cx - 3, fy + 7, 6, 2, 'rgba(20,20,30,0.6)');
    if (big) {
      for (var wg = 0; wg < 6; wg++) {
        rect(g, cx - 22 - wg * 2, fy - 10 + wg, 3, 8, 'rgba(255,250,220,0.55)');
        rect(g, cx + 20 + wg * 2, fy - 10 + wg, 3, 8, 'rgba(255,250,220,0.55)');
      }
    }
  }

  function rockMonster(g, cx, by, pal, frame, big) {
    var bob = frame ? 1 : 0;
    ell(g, cx, by - 2, 20, 4, 'rgba(0,0,0,0.26)');
    ballGrad(g, cx, by - 22 - bob, 20, 20, shade(pal.body, 0.18), shade(pal.dark, -0.1));
    ballGrad(g, cx - 6, by - 30 - bob, 9, 8, shade(pal.body, 0.3), shade(pal.body, -0.05));
    ell(g, cx + 8, by - 14 - bob, 8, 6, shade(pal.body, -0.16));
    /* 금·이끼 */
    for (var i = 0; i < 5; i++) linePx(g, cx - 14 + i * 6, by - 34 + i * 4, cx - 10 + i * 6, by - 26 + i * 5, 'rgba(0,0,0,0.3)');
    for (var m = 0; m < 6; m++) px(g, cx - 16 + m * 6, by - 8 + (m % 3), pal.accent);
    /* 팔 */
    ballGrad(g, cx - 20, by - 20 - bob, 7, 9, shade(pal.body, 0.1), pal.dark);
    ballGrad(g, cx + 20, by - 20 - bob, 7, 9, shade(pal.body, 0.02), shade(pal.dark, -0.08));
    /* 얼굴 */
    rect(g, cx - 8, by - 26 - bob, 5, 3, pal.eye);
    rect(g, cx + 3, by - 26 - bob, 5, 3, pal.eye);
    px(g, cx - 7, by - 26 - bob, '#ffffff'); px(g, cx + 4, by - 26 - bob, '#ffffff');
    rect(g, cx - 5, by - 16 - bob, 10, 2, 'rgba(0,0,0,0.45)');
    if (big) {
      rect(g, cx - 2, by - 46 - bob, 4, 10, pal.horn);
      px(g, cx - 2, by - 48 - bob, pal.accent); px(g, cx + 1, by - 48 - bob, pal.accent);
    }
  }

  function batMonster(g, cx, by, pal, frame, big) {
    var f = frame ? 6 : 0;
    var cy = by - 30 + Math.sin(frame * 1.9) * 3;
    ell(g, cx, by - 3, 10, 3, 'rgba(0,0,0,0.16)');
    /* 날개 */
    for (var w = 0; w < 2; w++) {
      var dir2 = w ? 1 : -1;
      for (var i = 1; i < 9; i++) {
        var ww = 4 + i * 3;
        var wy = cy - 6 + Math.round(i * 0.9) - f;
        rect(g, cx + dir2 * ww, wy, 4, 3 + Math.round(i * 0.6), i % 2 ? pal.cloth : shade(pal.cloth, -0.16));
      }
    }
    /* 몸통 */
    ballGrad(g, cx, cy, 7, 9, shade(pal.body, 0.18), pal.dark);
    /* 귀·눈·송곳니 */
    ballGrad(g, cx - 4, cy - 9, 2, 4, pal.body, pal.dark);
    ballGrad(g, cx + 4, cy - 9, 2, 4, pal.body, pal.dark);
    rect(g, cx - 4, cy - 2, 3, 3, pal.eye);
    rect(g, cx + 2, cy - 2, 3, 3, pal.eye);
    px(g, cx - 4, cy - 2, '#ffffff'); px(g, cx + 2, cy - 2, '#ffffff');
    px(g, cx - 2, cy + 5, '#ffffff'); px(g, cx + 2, cy + 5, '#ffffff');
    if (big) {
      rect(g, cx - 1, cy - 20, 2, 8, pal.horn);
      px(g, cx - 2, cy - 21, pal.accent); px(g, cx + 2, cy - 21, pal.accent);
    }
  }

  function goblinMonster(g, cx, by, pal, frame, big) {
    var bob = frame ? 1 : 0;
    ell(g, cx, by - 2, 12, 3, 'rgba(0,0,0,0.24)');
    /* 구부정한 몸 */
    for (var i = 0; i < 22; i++) {
      var w = 8 + Math.round(i * 0.32);
      rect(g, cx - w, by - 34 + i, w * 2, 1, mix(shade(pal.cloth, 0.14), shade(pal.cloth, -0.36), i / 22));
    }
    /* 허리 천 */
    rect(g, cx - 9, by - 20, 19, 3, shade(pal.cloth, -0.42));
    px(g, cx, by - 19, pal.accent);
    /* 다리 */
    rect(g, cx - 7, by - 9, 5, 9, shade(pal.body, -0.2));
    rect(g, cx + 2, by - 9, 5, 9, shade(pal.body, -0.3));
    rect(g, cx - 8, by - 2, 7, 2, pal.foot); rect(g, cx + 1, by - 2, 7, 2, pal.foot);
    /* 팔 */
    rect(g, cx - 13, by - 30, 4, 16, shade(pal.body, 0.1));
    rect(g, cx + 9, by - 30, 4, 16, shade(pal.body, -0.06));
    /* 단검 */
    rect(g, cx + 12, by - 32, 2, 12, '#cfd6e2'); px(g, cx + 12, by - 33, '#ffffff');
    rect(g, cx + 11, by - 22, 4, 1, '#c9a253');
    /* 머리 — 큰 귀와 코 */
    ballGrad(g, cx, by - 40 - bob, 9, 8, shade(pal.body, 0.22), shade(pal.body, -0.16));
    ballGrad(g, cx - 10, by - 42 - bob, 4, 3, shade(pal.body, 0.1), shade(pal.body, -0.2));
    ballGrad(g, cx + 10, by - 42 - bob, 4, 3, shade(pal.body, 0.06), shade(pal.body, -0.24));
    rect(g, cx - 1, by - 38 - bob, 3, 4, shade(pal.body, -0.12));
    rect(g, cx - 5, by - 42 - bob, 3, 3, pal.eye);
    rect(g, cx + 2, by - 42 - bob, 3, 3, pal.eye);
    px(g, cx - 5, by - 42 - bob, '#ffffff'); px(g, cx + 2, by - 42 - bob, '#ffffff');
    rect(g, cx - 3, by - 36 - bob, 6, 1, '#3a2a1a');
    px(g, cx - 2, by - 35 - bob, '#ffffff'); px(g, cx + 2, by - 35 - bob, '#ffffff');
  }

  function skeletonMonster(g, cx, by, pal, frame, big) {
    var bob = frame ? 1 : 0;
    var bone = '#e6e0cc', boneD = '#a89f86', boneS = '#6f6a58';
    ell(g, cx, by - 2, 11, 3, 'rgba(0,0,0,0.26)');
    /* 다리뼈 */
    rect(g, cx - 6, by - 14, 3, 13, bone); rect(g, cx + 3, by - 14, 3, 13, bone);
    rect(g, cx - 7, by - 3, 5, 3, boneD); rect(g, cx + 2, by - 3, 5, 3, boneD);
    /* 척추·갈비 */
    rect(g, cx - 1, by - 32, 3, 19, boneD);
    for (var r = 0; r < 4; r++) rect(g, cx - 7 + r, by - 30 + r * 4, 15 - r * 2, 1, bone);
    /* 골반 */
    rect(g, cx - 6, by - 16, 13, 3, boneD);
    /* 팔뼈 */
    rect(g, cx - 11, by - 31, 3, 15, bone);
    rect(g, cx + 9, by - 31, 3, 15, bone);
    px(g, cx - 11, by - 16, boneS); px(g, cx + 10, by - 16, boneS);
    /* 녹슨 검 */
    rect(g, cx + 13, by - 36, 2, 16, '#b9ae94'); px(g, cx + 13, by - 37, '#e8e0cc');
    rect(g, cx + 11, by - 24, 6, 1, '#8a6a3a');
    /* 해골 */
    ballGrad(g, cx, by - 40 - bob, 8, 8, bone, boneD);
    rect(g, cx - 5, by - 43 - bob, 4, 4, '#12100e');
    rect(g, cx + 2, by - 43 - bob, 4, 4, '#12100e');
    px(g, cx - 5, by - 43 - bob, pal.eye); px(g, cx + 2, by - 43 - bob, pal.eye);
    px(g, cx - 4, by - 42 - bob, '#ffffff'); px(g, cx + 3, by - 42 - bob, '#ffffff');
    rect(g, cx - 1, by - 38 - bob, 2, 2, boneS);
    for (var t = 0; t < 4; t++) px(g, cx - 4 + t * 2, by - 35 - bob, bone);
    if (big) { rect(g, cx - 2, by - 50 - bob, 4, 4, pal.accent); }
  }

  function mageMonster(g, cx, by, pal, frame, big) {
    var bob = frame ? 1 : 0;
    ell(g, cx, by - 2, 13, 3, 'rgba(0,0,0,0.26)');
    /* 로브 */
    for (var i = 0; i < 30; i++) {
      var w = 9 + Math.round(i * 0.36);
      rect(g, cx - w, by - 44 + i, w * 2, 1, mix(shade(pal.cloth, 0.18), shade(pal.cloth, -0.42), i / 30));
    }
    /* 로브 장식 */
    rect(g, cx - 2, by - 42, 4, 26, shade(pal.cloth, 0.10));
    rect(g, cx - 10, by - 26, 20, 2, pal.accent);
    px(g, cx, by - 24, pal.horn);
    /* 팔 */
    rect(g, cx - 14, by - 38, 5, 16, shade(pal.cloth, 0.06));
    rect(g, cx + 10, by - 38, 5, 16, shade(pal.cloth, -0.10));
    /* 지팡이 */
    rect(g, cx + 15, by - 52, 2, 50, '#6b4a2e');
    ballGrad(g, cx + 16, by - 54, 5, 5, shade(pal.accent, 0.4), shade(pal.accent, -0.2));
    px(g, cx + 16, by - 56, '#ffffff');
    /* 얼굴·후드 */
    ballGrad(g, cx, by - 44 - bob, 8, 8, shade(pal.cloth, 0.26), shade(pal.cloth, -0.1));
    rect(g, cx - 6, by - 44 - bob, 13, 8, '#140f18');
    rect(g, cx - 4, by - 43 - bob, 3, 2, pal.eye);
    rect(g, cx + 2, by - 43 - bob, 3, 2, pal.eye);
    if (big) { rect(g, cx - 9, by - 56 - bob, 19, 3, shade(pal.cloth, -0.2)); }
  }

  function impMonster(g, cx, by, pal, frame, big) {
    var f = frame ? 2 : 0;
    var cy = by - 24 + Math.sin(frame * 2.1) * 2;
    ell(g, cx, by - 2, 8, 2, 'rgba(0,0,0,0.20)');
    /* 날개 */
    for (var w = 0; w < 2; w++) {
      var d2 = w ? 1 : -1;
      for (var i = 1; i < 5; i++) {
        rect(g, cx + d2 * (5 + i * 3), cy - 4 + i - f, 3, 3 + i, i % 2 ? shade(pal.cloth, 0.1) : shade(pal.cloth, -0.2));
      }
    }
    /* 몸통 */
    ballGrad(g, cx, cy + 2, 6, 7, shade(pal.body, 0.24), shade(pal.body, -0.2));
    /* 다리·발굽 */
    rect(g, cx - 4, cy + 8, 3, 6, pal.foot); rect(g, cx + 2, cy + 8, 3, 6, pal.foot);
    /* 꼬리 */
    for (var t = 0; t < 6; t++) px(g, cx + 6 + t, cy + 6 - Math.round(Math.sin(t * 0.7) * 3), shade(pal.body, -0.1));
    /* 쇠스랑 */
    rect(g, cx - 11, cy - 12, 2, 26, '#5a4028');
    rect(g, cx - 14, cy - 16, 8, 2, '#b9b2a2'); px(g, cx - 14, cy - 18, '#d8d2c0'); px(g, cx - 8, cy - 18, '#d8d2c0');
    /* 머리·뿔·눈 */
    ballGrad(g, cx, cy - 6, 6, 6, shade(pal.body, 0.3), shade(pal.body, -0.1));
    rect(g, cx - 4, cy - 8, 3, 2, pal.eye); rect(g, cx + 2, cy - 8, 3, 2, pal.eye);
    px(g, cx - 4, cy - 8, '#ffffff'); px(g, cx + 2, cy - 8, '#ffffff');
    px(g, cx - 3, cy - 14, pal.horn); px(g, cx + 3, cy - 14, pal.horn);
    px(g, cx - 4, cy - 13, shade(pal.horn, -0.2)); px(g, cx + 4, cy - 13, shade(pal.horn, -0.2));
  }

  function spiritMonster(g, cx, by, pal, frame, big) {
    var fy = by - 30 + Math.sin(frame * 2.2) * 3;
    ell(g, cx, by - 2, 10, 3, 'rgba(0,0,0,0.14)');
    /* 빛무리 */
    for (var i = 3; i >= 1; i--) ballGrad(g, cx, fy, 8 + i * 3, 9 + i * 3, 'rgba(255,255,255,0.05)', 'rgba(255,255,255,0)');
    ballGrad(g, cx, fy, 9, 11, shade(pal.cloth, 0.3), shade(pal.dark, 0.1));
    ell(g, cx - 3, fy - 2, 4, 5, 'rgba(255,255,255,0.35)');
    /* 눈 */
    rect(g, cx - 4, fy - 2, 3, 3, '#0e1018'); rect(g, cx + 2, fy - 2, 3, 3, '#0e1018');
    rect(g, cx - 4, fy - 2, 2, 2, pal.eye); rect(g, cx + 3, fy - 2, 2, 2, pal.eye);
    /* 흐르는 자락 */
    for (var j = 0; j < 4; j++) {
      var tx = cx - 9 + j * 6;
      for (var k = 0; k < 8; k++) {
        var w = Math.round(2 * Math.sin(k / 8 * Math.PI));
        rect(g, tx - w + Math.sin(frame + k * 0.6 + j) * 2, fy + 8 + k, w * 2, 1, 'rgba(255,255,255,' + (0.24 - k * 0.02).toFixed(2) + ')');
      }
    }
    if (big) {
      for (var s2 = 0; s2 < 4; s2++) px(g, cx - 14 + s2 * 9, fy - 14 + (s2 % 2) * 4, pal.accent);
    }
  }

  function slimeMonster(g, cx, by, pal, frame) {
    var sq = frame ? 2 : 0;
    ell(g, cx, by - 2, 15, 4, 'rgba(0,0,0,0.20)');
    /* 몸 — 젤리 덩어리, 위는 밝고 아래는 진하게 */
    ballGrad(g, cx, by - 12 + sq, 15, 11 + sq, shade(pal.body, 0.34), shade(pal.dark, 0.06));
    /* 반투명 안쪽 */
    ell(g, cx - 1, by - 12 + sq, 10, 7, 'rgba(255,255,255,0.12)');
    /* 광택 */
    ell(g, cx - 5, by - 17 + sq, 4, 3, 'rgba(255,255,255,0.55)');
    px(g, cx - 6, by - 18 + sq, '#ffffff');
    px(g, cx + 5, by - 7 + sq, 'rgba(255,255,255,0.35)');
    /* 기포 */
    px(g, cx + 2, by - 15 + sq, 'rgba(255,255,255,0.45)');
    px(g, cx - 2, by - 6 + sq, 'rgba(255,255,255,0.3)');
    /* 눈·입 */
    rect(g, cx - 6, by - 15 + sq, 3, 4, pal.eye);
    rect(g, cx + 3, by - 15 + sq, 3, 4, pal.eye);
    px(g, cx - 6, by - 15 + sq, '#ffffff'); px(g, cx + 3, by - 15 + sq, '#ffffff');
    rect(g, cx - 2, by - 8 + sq, 5, 1, shade(pal.dark, -0.2));
    /* 아래로 흐르는 방울 */
    ell(g, cx + 9, by - 3, 3, 2, shade(pal.body, 0.1));
    ell(g, cx - 11, by - 4, 2, 2, shade(pal.body, 0.05));
  }

  var MON_IMG = {
    wolf: 'wolf', hound: 'wolf', stag: 'stag', wyrm: 'wyrm', golem: 'golem', titan: 'golem', marbleking: 'golem',
    slime: 'slime', goblin: 'goblin', imp: 'goblin', skeleton: 'skeleton', bat: 'bat', harpy: 'bat',
    mage: 'mage', shaman: 'mage', darklord: 'darklord', knight: 'knight', bandit: 'knight',
    ghost: 'ghost', spirit: 'ghost', seraph: 'ghost'
  };
  var MON_TINT2 = {
    hound: 'rgba(220,96,56,0.34)', titan: 'rgba(226,74,42,0.42)', marbleking: 'rgba(246,244,236,0.42)',
    imp: 'rgba(232,64,48,0.40)', harpy: 'rgba(244,232,206,0.34)', shaman: 'rgba(224,74,50,0.30)',
    knight: 'rgba(120,150,224,0.28)', bandit: 'rgba(164,122,78,0.30)', wyrm: 'rgba(150,220,255,0.36)',
    spirit: 'rgba(196,238,255,0.40)', seraph: 'rgba(255,246,190,0.40)'
  };
  function monsterCanvas(kind, frame, scale) {
    var key = 'm|' + kind + '|' + frame + '|' + (scale || 1);
    if (monsterCache[key]) return monsterCache[key];
    var mim = MON_IMG[kind] ? imgOf('monster.' + MON_IMG[kind]) : null;
    if (mim) {
      var src3 = tintImg(mim, MON_TINT2[kind], 'm' + kind);
      var mc = make(mim.naturalWidth, mim.naturalHeight), mg = fit(mc.getContext('2d'), false);
      mg.drawImage(src3, 0, (frame ? 1 : 0));
      monsterCache[key] = mc;
      return mc;
    }
    var def = MON_KIND[kind] || MON_KIND.wolf;
    var c = make(88, 84), g = c.getContext('2d');
    var pal = { body: def.body, dark: def.dark, cloth: def.cloth || def.body, foot: def.foot, eye: def.eye, horn: def.horn, accent: def.accent };
    var cx = 40, by = 78;
    if (def.draw === 'quad') quadMonster(g, cx, by, pal, frame, kind === 'stag' || kind === 'wyrm');
    else if (def.draw === 'human') humanMonster(g, cx, by, pal, frame, kind === 'darklord' || kind === 'shaman');
    else if (def.draw === 'float') floatMonster(g, cx, by, pal, frame, kind === 'seraph');
    else if (def.draw === 'rock') rockMonster(g, cx, by, pal, frame, kind === 'titan' || kind === 'marbleking');
    else if (def.draw === 'bat') batMonster(g, cx, by, pal, frame, kind === 'harpy');
    else if (def.draw === 'goblin') goblinMonster(g, cx, by, pal, frame, false);
    else if (def.draw === 'skeleton') skeletonMonster(g, cx, by, pal, frame, false);
    else if (def.draw === 'mage') mageMonster(g, cx, by, pal, frame, false);
    else if (def.draw === 'imp') impMonster(g, cx, by, pal, frame, false);
    else if (def.draw === 'spirit') spiritMonster(g, cx, by, pal, frame, false);
    else slimeMonster(g, cx, by, pal, frame);
    /* 사슴 뿔 */
    if (kind === 'stag') {
      var ah = def.horn;
      function horn(x1, y1, x2, y2) {
        linePx(g, cx + x1, by + y1, cx + x2, by + y2, ah);
        linePx(g, cx + x1 + 1, by + y1, cx + x2 + 1, by + y2, shade(ah, -0.15));
      }
      horn(22, -52, 16, -68); horn(16, -68, 10, -78); horn(16, -68, 14, -82); horn(16, -68, 22, -80);
      horn(30, -52, 36, -70); horn(36, -70, 42, -78); horn(36, -70, 32, -84); horn(36, -70, 46, -74);
    }
    if (kind === 'darklord' || kind === 'marbleking') {
      rect(g, cx - 12, by - 68, 26, 4, '#3a2b4a');
      px(g, cx - 12, by - 70, '#e6c46f'); px(g, cx, by - 72, '#e6c46f'); px(g, cx + 12, by - 70, '#e6c46f');
    }
    if (kind === 'seraph') {
      for (var w = 0; w < 2; w++) {
        var d2 = w ? 1 : -1;
        for (var i = 0; i < 6; i++) rect(g, cx + d2 * (12 + i * 3), by - (46 - i * 2), 3, (8 + i * 2), i % 2 ? '#fff6d8' : '#ffedb8');
      }
    }
    var out = outline(c, shade(def.dark, -0.55), true);
    var res = trim(out);
    monsterCache[key] = res;
    return res;
  }

  /* ---------------- 건물 외관 (96×96) ---------------- */
  function building(kind) {
    var key = 'b|' + kind;
    if (propCache[key]) return propCache[key];
    var bim = imgOf('bld.' + kind);
    if (bim) {
      var bc = make(bim.naturalWidth, bim.naturalHeight), bg2 = fit(bc.getContext('2d'), false);
      bg2.drawImage(bim, 0, 0);
      propCache[key] = bc;
      return bc;
    }
    var c = make(96, 96), g = c.getContext('2d');
    var wall = '#e2d4b4', roof = '#8a4a42', roof2 = '#5e2c28', trim = '#7a5a38';
    if (kind === 'shop') { wall = '#e9dab8'; roof = '#3f6b5a'; roof2 = '#28493d'; }
    else if (kind === 'tailor') { wall = '#f3dfe4'; roof = '#9a4a6a'; roof2 = '#73304d'; }
    else if (kind === 'academy') { wall = '#ebe4ce'; roof = '#3f4f7a'; roof2 = '#293555'; }
    else if (kind === 'temple') { wall = '#f0ebe0'; roof = '#6f6a8a'; roof2 = '#474364'; }
    else if (kind === 'library') { wall = '#e3dac8'; roof = '#4a5f7a'; roof2 = '#304155'; }
    else if (kind === 'inn') { wall = '#efd9b8'; roof = '#8a5a34'; roof2 = '#5f3a1e'; }
    else if (kind === 'guild') { wall = '#ded5c6'; roof = '#5a4a6a'; roof2 = '#382e46'; }
    /* 바닥 그림자 */
    ell(g, 48, 92, 44, 6, 'rgba(0,0,0,0.28)');
    /* 벽체 */
    vgrad(g, 11, 44, 74, 46, shade(wall, 0.08), shade(wall, -0.18));
    /* 석조 기단 */
    rect(g, 9, 82, 78, 10, '#a89c86');
    rect(g, 9, 82, 78, 2, '#c2b6a0');
    for (var sb = 0; sb < 6; sb++) rect(g, 12 + sb * 13, 85, 11, 3, 'rgba(90,80,64,0.22)');
    /* 반목재 골조 */
    for (var i = 0; i < 5; i++) {
      var tx0 = 11 + i * 18;
      vgrad(g, tx0, 44, 4, 38, trim, shade(trim, -0.32));
      rect(g, tx0, 44, 1, 38, shade(trim, 0.22));
    }
    rect(g, 11, 44, 74, 4, shade(trim, 0.06));
    rect(g, 11, 44, 74, 1, shade(trim, 0.3));
    rect(g, 11, 62, 74, 3, trim);
    /* 지붕 — 기와 줄눈과 ridge */
    for (var r = 0; r < 24; r++) {
      var y0 = 42 - r;
      var half = 45 - r * 1.85;
      if (half < 3) break;
      var t = r / 24;
      rect(g, 48 - half, y0, half * 2, 1, mix(shade(roof, 0.18), shade(roof2, -0.12), t));
      if (r % 3 === 1) {
        for (var s = 0; s < half * 2; s += 6) px(g, 48 - half + s + (r % 2 ? 3 : 0), y0, shade(roof2, -0.28));
      }
      if (r % 3 === 2) {
        for (var s2 = 0; s2 < half * 2; s2 += 6) px(g, 48 - half + s2 + (r % 2 ? 0 : 3), y0, shade(roof, 0.34));
      }
    }
    /* 용마루 */
    rect(g, 42, 16, 12, 3, shade(roof2, 0.08));
    rect(g, 42, 16, 12, 1, shade(roof, 0.4));
    /* 처마 */
    rect(g, 3, 41, 90, 3, shade(roof2, -0.18));
    rect(g, 3, 41, 90, 1, shade(roof, 0.28));
    rect(g, 8, 44, 80, 3, 'rgba(0,0,0,0.26)');
    /* 창문 — 따뜻한 불빛과 창틀 */
    for (var wq = 0; wq < 2; wq++) {
      var wx = wq ? 58 : 19, wy = 50;
      rect(g, wx - 2, wy - 2, 22, 18, shade(trim, -0.2));
      rect(g, wx, wy, 18, 14, '#3a3040');
      vgrad(g, wx + 1, wy + 1, 16, 12, 'rgba(255,228,158,0.95)', 'rgba(238,170,80,0.80)');
      rect(g, wx + 8, wy + 1, 2, 12, shade(trim, -0.3));
      rect(g, wx + 1, wy + 6, 16, 2, shade(trim, -0.3));
      rect(g, wx, wy, 18, 1, shade(trim, 0.24));
      px(g, wx + 3, wy + 3, 'rgba(255,255,240,0.85)');
      px(g, wx + 4, wy + 3, 'rgba(255,255,240,0.5)');
    }
    /* 문 — 아치와 문틀 */
    rect(g, 36, 58, 24, 30, shade(trim, -0.28));
    rect(g, 37, 59, 22, 29, '#3d2415');
    vgrad(g, 38, 60, 20, 28, '#7d5535', '#472c19');
    for (var d = 0; d < 4; d++) rect(g, 40 + d * 5, 62, 1, 24, 'rgba(38,22,10,0.35)');
    rect(g, 37, 59, 22, 2, shade(trim, 0.3));
    px(g, 36, 58, shade(trim, 0.24)); px(g, 59, 58, shade(trim, 0.24));
    ballGrad(g, 55, 74, 2, 2, '#f2d98a', '#b07f2a');
    /* 문 앞 계단 */
    rect(g, 33, 86, 30, 4, '#b9ac93');
    rect(g, 33, 86, 30, 1, '#d8ccb2');
    /* 문 옆 등불 */
    rect(g, 63, 64, 2, 8, '#3a2b1e');
    ell(g, 64, 62, 3, 3, 'rgba(255,214,120,0.9)');
    px(g, 64, 64, '#fff2c0');
    /* 간판 */
    rect(g, 30, 55, 36, 3, shade(trim, 0.12));
    var sign = kind === 'shop' ? '#e6c46f' : kind === 'tailor' ? '#f4dce4' : kind === 'academy' ? '#dfe6f2'
      : kind === 'temple' ? '#ffe08a' : kind === 'library' ? '#dfe6f2' : kind === 'inn' ? '#e6c46f' : '#c78aff';
    ballGrad(g, 48, 49, 5, 5, shade(sign, 0.32), shade(sign, -0.16));
    px(g, 46, 47, '#ffffff');
    /* 굴뚝 — 지붕을 뚫고 올라온다 */
    rect(g, 66, 26, 10, 20, '#8d6d5c');
    rect(g, 66, 26, 2, 20, '#a98a76');
    rect(g, 74, 26, 2, 20, '#6d5346');
    rect(g, 65, 25, 12, 3, '#6d5346');
    rect(g, 65, 25, 12, 1, '#9a7d6a');
    ell(g, 71, 20, 4, 3, 'rgba(238,238,238,0.34)');
    ell(g, 76, 15, 3, 2, 'rgba(238,238,238,0.20)');
    /* 담쟁이 */
    for (var v = 0; v < 10; v++) px(g, 12 + (v % 4), 70 + v, v % 2 ? '#5d8c4e' : '#3f6b3c');
    propCache[key] = c;
    return c;
  }

  /* ---------------- pixel CSS ---------------- */
  var CSS = ''
    + '.pxl{image-rendering:pixelated;image-rendering:crisp-edges}'
    + '.rg-modal{position:fixed;inset:0;z-index:80;display:flex;align-items:flex-end;justify-content:center;padding:10px;background:rgba(4,3,8,.38)}'
    + '.rg-modal[hidden]{display:none!important}'
    + '.rg-panel{width:100%;max-width:420px;background:linear-gradient(180deg,#1b1426,#120d1c 72%);border:2px solid #b58b4a;'
    + 'border-radius:12px;box-shadow:0 12px 32px rgba(0,0,0,.7),inset 0 0 0 2px rgba(0,0,0,.5);padding:11px 12px 12px;color:#efe2c6;'
    + 'font-family:var(--font-body,system-ui,sans-serif);max-height:88%;overflow:auto}'
    + '.rg-panel h4{margin:0 0 8px;font-family:var(--font-title,serif);font-size:17.5px;line-height:1.35;color:#ffedbf;letter-spacing:.02em}'
    + '.rg-panel .rg-note{font-size:15px;line-height:1.6;color:#f2e7d0;margin:0 0 10px}'
    + '.rg-row{display:flex;align-items:center;gap:8px;padding:7px 8px;border:1px solid rgba(201,162,83,.28);border-radius:9px;'
    + 'background:rgba(255,255,255,.03);margin-bottom:6px}'
    + '.rg-row .rg-ico{width:26px;height:26px;display:grid;place-items:center;font-size:16px;background:rgba(0,0,0,.3);border-radius:6px;flex:0 0 auto}'
    + '.rg-row .rg-tx{flex:1;min-width:0;font-size:14px;line-height:1.5}'
    + '.rg-row .rg-tx b{display:block;font-size:15px;color:#ffeab8}'
    + '.rg-row .rg-tx i{font-style:normal;color:#d6c8ab;font-size:13px;line-height:1.45}'
    + '.rg-btn{border:1px solid #c9a253;background:linear-gradient(180deg,#4a3560,#2c1f3d);color:#ffe9b8;'
    + 'font-family:var(--font-num,monospace);font-size:15px;padding:10px 13px;border-radius:9px;flex:0 0 auto;cursor:pointer}'
    + '.rg-btn:active{transform:translateY(1px)}'
    + '.rg-btn.ghost{background:rgba(255,255,255,.04);border-color:rgba(201,162,83,.4);color:#d8c7a4}'
    + '.rg-btn.main{background:linear-gradient(180deg,#e8cf8a,#c9a253);color:#2e2010;font-weight:700;border-color:#f0dca0}'
    + '.rg-btns{display:flex;gap:6px;flex-wrap:wrap;margin-top:8px}'
    + '.rg-dialog{position:relative;display:flex;gap:9px;align-items:flex-start}'
    + '.rg-face{width:44px;height:44px;flex:0 0 auto;border:2px solid #b58b4a;border-radius:8px;background:#0f0a18;overflow:hidden;'
    + 'display:grid;place-items:center}'
    + '.rg-face canvas{width:100%;height:100%;image-rendering:pixelated}'
    + '.rg-dlg-name{font-family:var(--font-title,serif);font-size:12.5px;color:#ffd98a;margin-bottom:2px}'
    + '.rg-dlg-line{font-size:12px;line-height:1.62;color:#f0e6d2;white-space:pre-wrap}'
    + '.rg-rarity-0{color:#cfc6b6}.rg-rarity-1{color:#8fe08a}.rg-rarity-2{color:#7fc8ff}.rg-rarity-3{color:#d8a4ff}.rg-rarity-4{color:#ffd166}'
    + '.rg-tag{display:inline-block;font-family:var(--font-num,monospace);font-size:9px;padding:1px 6px;border-radius:999px;'
    + 'border:1px solid rgba(201,162,83,.4);color:#d8c7a4;margin-right:4px}'
    + '.rg-hp{height:8px;border-radius:5px;background:rgba(0,0,0,.55);overflow:hidden;border:1px solid rgba(255,255,255,.12)}'
    + '.rg-hp b{display:block;height:100%;background:linear-gradient(90deg,#e05545,#ff9a6a);transition:width .25s}'
    + '.rg-hp.mana b{background:linear-gradient(90deg,#4a7fd0,#8ed0ff)}'
    + '.rg-hp.xp b{background:linear-gradient(90deg,#c9a253,#f0dca0)}'
    + '.rg-stage{position:relative;border:2px solid #7a5a9a;border-radius:12px;overflow:hidden;background:#0b0812;margin:6px 0 8px}'
    + '.rg-stage canvas{display:block;width:100%;height:auto;image-rendering:pixelated}'
    + '.rg-turn{font-family:var(--font-num,monospace);font-size:10.5px;line-height:1.55;color:#d8c9ae;min-height:30px;'
    + 'background:rgba(0,0,0,.32);border-radius:8px;padding:6px 8px}'
    + '.rg-dmg{position:absolute;font-family:var(--font-num,monospace);font-weight:700;font-size:18px;color:#ffd166;'
    + 'text-shadow:2px 2px 0 #3a1a10;pointer-events:none;animation:rgDmg .85s ease-out forwards}'
    + '@keyframes rgDmg{0%{opacity:0;transform:translate(-50%,6px) scale(.7)}25%{opacity:1;transform:translate(-50%,-6px) scale(1.15)}100%{opacity:0;transform:translate(-50%,-28px) scale(1)}}'
    + '.rg-shake{animation:rgShake .28s linear}'
    + '.rg-shake.crit{animation:rgShake .34s linear, rgFlash .34s ease-out}'
    + '@keyframes rgFlash{0%{box-shadow:inset 0 0 0 0 rgba(255,240,180,0)}20%{box-shadow:inset 0 0 40px 6px rgba(255,240,180,.55)}100%{box-shadow:inset 0 0 0 0 rgba(255,240,180,0)}}'
    + '@keyframes rgShake{0%,100%{transform:translate(0,0)}25%{transform:translate(-3px,2px)}50%{transform:translate(3px,-2px)}75%{transform:translate(-2px,-1px)}}';

  P.css = function (id, text) {
    if (document.getElementById(id)) return;
    var s = document.createElement('style');
    s.id = id; s.textContent = text;
    (document.head || document.documentElement).appendChild(s);
  };
  P.style = CSS;
  P.T = 16;      /* 논리 타일 단위 */
  P.ART = ART;   /* 한 타일의 아트 픽셀 */
  P.hash = hash; P.clamp = clamp;
  P.make = make; P.fit = fit; P.rect = rect; P.px = px; P.ell = ell; P.ring = ringPx; P.line = linePx;
  P.sheet = sheet; P.bake = bake; P.drawC = drawC; P.CSS = CSS;
  P.shade = shade; P.mix = mix; P.vgrad = vgrad; P.ball = ballGrad; P.grain = grain; P.trim = trim; P.outline = outline;
  P.TH = TH; P.tile = tile; P.prop = propCanvas; P.building = building;
  P.girl = girlCanvas; P.girlScale = girlScale; P.footShadow = footShadow; P.girlPal = girlPal; P.rival = rivalCanvas; P.stride = strideCanvas;
  P.bandPx = bandPx; P.peerPx = peerPx; P.npcPx = npcPx; P.fitH = fitH;
  P.npc = npcCanvas; P.npcProp = npcProp; P.NPC_LOOK = NPC_LOOK;
  P.monster = monsterCanvas; P.MON_KIND = MON_KIND; P.deco = decoCanvas;
  /* 몬스터 체급별 크기 — 소형 < 주인공 < 대형/보스 */
  var MON_SMALL = { slime: 1, bat: 1, imp: 1, mushroom: 1, fox: 1, rat: 1, bee: 1, fairy: 1 };
  var MON_LARGE = { golem: 1, titan: 1, wyrm: 1, darklord: 1, seraph: 1, knight: 1, marbleking: 1,
    ogre: 1, dragon: 1, guardian: 1, coral_golem: 1, treant: 1 };
  P.monSize = function (kind, boss, elite) {
    if (boss) return 1.05;
    if (MON_SMALL[kind]) return 0.36;
    if (MON_LARGE[kind]) return 0.62;
    return 0.48;
  };
  P.monBattleScale = function (kind, boss, elite) {
    if (boss) return 2.05;
    if (MON_LARGE[kind]) return 1.85;
    if (MON_SMALL[kind]) return 1.22;
    return 1.55;
  };
  P.BAND = BAND; P.drawPerson = drawPerson;
  /* 스프라이트를 발끝 기준으로 그린다 — 이미지 크기가 바뀌어도 발이 땅에 붙는다 */
  P.drawSpr = function (g, spr, x, yFeet, sc, flip) {
    if (!spr) return;
    sc = sc || 1;
    var w = spr.width * sc, h = spr.height * sc;
    if (flip) {
      g.save(); g.translate(Math.round(x), 0); g.scale(-1, 1);
      g.drawImage(spr, Math.round(-w / 2), Math.round(yFeet - h), Math.round(w), Math.round(h));
      g.restore();
    } else {
      g.drawImage(spr, Math.round(x - w / 2), Math.round(yFeet - h), Math.round(w), Math.round(h));
    }
  };
  window.RG_PIX = P;
})();
