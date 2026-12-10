/* ================= 여왕이 되는 시간 — explore.js =================
   무사수행: 40 x 30 타일의 광활한 필드를 캔버스로 그린다.
   - 지형·나무·시냇물·석주·용암을 직접 그린 타일 (이모지 없음)
   - 주인공을 따라 부드럽게 흐르는 카메라, 오른쪽 위 미니맵
   - 보물·야영지·비석·배회 몬스터·지역 보스·귀환 포탈
   - 전투는 기존 턴제 전투(RG.openBattle)를 그대로 쓴다.
   ================================================================ */
(function () {
  'use strict';
  var RG = window.RG;
  if (!RG) return;

  var W = 56, H = 42;          // field size in tiles (넓은 스크롤 탐험)
  var TS = 44;                 // tile size in world pixels
  var WORLD_W = W * TS, WORLD_H = H * TS;
  var STEP_MS = 118;

  var M = null;
  var ctx = null, cv = null, mini = null, mctx = null, bg = null;
  var raf = null, lastT = 0;
  var charImg = null, charReady = false;
  var bound = false;

  function $(id) { return document.getElementById(id); }
  function inb(x, y) { return x >= 0 && y >= 0 && x < W && y < H; }
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }

  function mulberry32(a) {
    return function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      var t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  function hash(x, y) {
    var n = (x * 374761393 + y * 668265263) ^ 0x5bf03635;
    n = (n ^ (n >> 13)) * 1274126177;
    return ((n ^ (n >> 16)) >>> 0) / 4294967296;
  }

  /* ================= theme ================= */
  var THEME = {
    forest: {
      ground: ['#3d6b39', '#446f3c', '#376234', '#4a7540'],
      path: ['#8a6d47', '#95774e', '#7f6441'],
      water: '#2c6a86', waterHi: '#5fa3bd',
      wall: '#2b4a2a', accent: '#7bbf63',
      fog: 'rgba(10,22,14,0.42)'
    },
    temple: {
      ground: ['#a9a294', '#b3ac9d', '#9d9689', '#bdb5a4'],
      path: ['#c8b889', '#d3c496', '#bda97b'],
      water: '#4a6d78', waterHi: '#8fc0c8',
      wall: '#6d675c', accent: '#e0cf9a',
      fog: 'rgba(24,22,26,0.4)'
    },
    dark: {
      ground: ['#2a2331', '#322a3a', '#241e2b', '#382f42'],
      path: ['#463a4c', '#50425a', '#3d3243'],
      water: '#a63b1c', waterHi: '#ffb066',
      wall: '#1a141f', accent: '#ff7a45',
      fog: 'rgba(28,8,10,0.5)'
    },
    snow: {
      ground: ['#e6eff6', '#eef6fb', '#d8e6f0', '#f5fbfe'],
      path: ['#c3d6e4', '#d2e3ee', '#b3c8d8'],
      water: '#8fc4dd', waterHi: '#dcf4ff',
      wall: '#8fa6b8', accent: '#ffffff',
      fog: 'rgba(220,240,255,0.30)'
    },
    volcano: {
      ground: ['#3b2620', '#472b23', '#2f1e19', '#4d3026'],
      path: ['#6d3b2b', '#7d4433', '#5c3225'],
      water: '#f4701f', waterHi: '#ffc266',
      wall: '#261612', accent: '#ff9a4a',
      fog: 'rgba(90,24,10,0.36)'
    },
    sky: {
      ground: ['#dfeaf7', '#eaf3fb', '#cfdff0', '#f6faff'],
      path: ['#f3f7fc', '#ffffff', '#e3edf8'],
      water: '#a9c6e6', waterHi: '#ffffff',
      wall: '#9fb4cc', accent: '#fff7d8',
      fog: 'rgba(200,220,255,0.34)'
    }
  };

  /* ================= build ================= */
  function build(area) {
    var rng = mulberry32(area.seed || 1234);
    var T = THEME[area.id] || THEME.forest;

    var tiles = [];
    for (var y = 0; y < H; y++) {
      var row = [];
      for (var x = 0; x < W; x++) {
        row.push({ t: 'ground', block: false, path: false, water: false, bridge: false, feat: null, used: 0, v: Math.floor(rng() * 4), deco: 0 });
      }
      tiles.push(row);
    }

    /* --- winding main path: entrance (bottom-left) to the boss gate --- */
    var cx = 2, cy = H - 3;
    var guard = 0;
    var pathPts = [];
    while ((cx < W - 4 || cy > 2) && guard++ < 3000) {
      for (var dy = 0; dy < 2; dy++) for (var dx = 0; dx < 2; dx++) {
        if (inb(cx + dx, cy + dy)) { tiles[cy + dy][cx + dx].path = true; }
      }
      pathPts.push([cx, cy]);
      var r = rng();
      if (cy > 2 && (r < 0.5 || cx >= W - 4)) cy -= 1;
      else if (cx < W - 4) cx += 1;
      else cy -= 1;
      /* sometimes widen for a plaza */
      if (rng() < 0.12 && inb(cx, cy)) { tiles[cy][cx].path = true; if (inb(cx + 1, cy + 1)) tiles[cy + 1][cx + 1].path = true; }
    }
    for (var dyy = -1; dyy <= 1; dyy++) for (var dxx = -1; dxx <= 1; dxx++) {
      if (inb(W - 4 + dxx, 2 + dyy)) tiles[2 + dyy][W - 4 + dxx].path = true;
    }

    /* --- a river crossing the field, with a bridge where the path meets it --- */
    var riverX = 20 + Math.floor(rng() * 4);
    for (var ry = 0; ry < H; ry++) {
      var wobble = Math.round(Math.sin(ry * 0.45) * 1.4);
      for (var rw = 0; rw < 2; rw++) {
        var rx = riverX + wobble + rw;
        if (inb(rx, ry)) {
          tiles[ry][rx].water = true;
          if (tiles[ry][rx].path) tiles[ry][rx].bridge = true;
        }
      }
    }
    /* also a small pond in the forest corners */
    if (area.id === 'forest') {
      var px0 = 6 + Math.floor(rng() * 5), py0 = 19 + Math.floor(rng() * 5);
      for (var py = 0; py < 3; py++) for (var px = 0; px < 4; px++) {
        if (inb(px0 + px, py0 + py) && !tiles[py0 + py][px0 + px].path) {
          tiles[py0 + py][px0 + px].water = true;
        }
      }
    }
    /* 얼음 갈라진 길 · 설산 */
    if (area.id === 'snow') {
      var icy0 = 10 + Math.floor(rng() * 5);
      for (var iy = 4; iy < H - 4; iy++) {
        var ix = icy0 + Math.round(Math.sin(iy * 0.6) * 2);
        if (inb(ix, iy) && !tiles[iy][ix].path) { tiles[iy][ix].water = true; if (inb(ix + 1, iy)) tiles[iy][ix + 1].water = true; }
      }
    }
    /* 구름 바다 · 하늘 성채 */
    if (area.id === 'sky') {
      var cy0 = 12 + Math.floor(rng() * 4);
      for (var yy2 = cy0; yy2 < H; yy2++) {
        for (var xx2 = 0; xx2 < W; xx2++) {
          if (tiles[yy2][xx2].path) { tiles[yy2][xx2].bridge = true; continue; }
          if (hash(xx2, yy2) < 0.55) tiles[yy2][xx2].water = true;
        }
      }
    }
    /* lava channel in the demon realm */
    if (area.id === 'dark' || area.id === 'volcano') {
      var ly0 = 8 + Math.floor(rng() * 4);
      for (var lx = 0; lx < W; lx++) {
        var lwob = Math.round(Math.sin(lx * 0.5) * 1.2);
        var ly = ly0 + lwob;
        if (inb(lx, ly)) {
          tiles[ly][lx].water = true;
          if (tiles[ly][lx].path) tiles[ly][lx].bridge = true;
        }
      }
    }

    /* --- obstacles off the path --- */
    var shrineBias = area.id === 'temple' ? 0.16 : 0.2;
    for (var oy = 0; oy < H; oy++) {
      for (var ox = 0; ox < W; ox++) {
        var tl = tiles[oy][ox];
        if (tl.path || tl.water) continue;
        if (ox < 3 && oy > H - 6) continue;           /* entrance plaza stays open */
        if (Math.abs(ox - (W - 4)) + Math.abs(oy - 2) < 4) continue;
        var h = hash(ox, oy);
        if (h < shrineBias) { tl.block = true; tl.deco = 1 + Math.floor(hash(ox + 7, oy + 13) * 3); }
        else if (h > 0.93) { tl.deco = 4; }           /* grass tufts / rubble, walkable */
      }
    }

    /* --- entrance + boss gate --- */
    tiles[H - 3][2].block = false; tiles[H - 3][2].water = false; tiles[H - 3][2].feat = 'exit'; tiles[H - 3][2].path = true;
    tiles[2][W - 4].block = false; tiles[2][W - 4].water = false; tiles[2][W - 4].feat = 'boss'; tiles[2][W - 4].path = true;

    /* --- free reachable tiles for the features --- */
    var reach = flood(tiles, 2, H - 3);
    var free = [];
    for (var fy = 0; fy < H; fy++) for (var fx = 0; fx < W; fx++) {
      var t2 = tiles[fy][fx];
      if (!reach[fy * W + fx] || t2.feat || t2.block || t2.water) continue;
      if (Math.abs(fx - 2) + Math.abs(fy - (H - 3)) < 3) continue;
      free.push([fx, fy]);
    }
    function take(minDist) {
      for (var attempt = 0; attempt < 60 && free.length; attempt++) {
        var i = Math.floor(rng() * free.length);
        var p = free[i];
        if (minDist && M && false) { }
        free.splice(i, 1);
        return p;
      }
      return free.length ? free.pop() : null;
    }
    var chests = 9, camps = 5, monos = 4, foesN = 13, springs = 3, hots = 2, elites = 2;
    for (var c = 0; c < chests; c++) { var pc = take(); if (pc) { tiles[pc[1]][pc[0]].feat = 'chest'; } }
    for (var k = 0; k < camps; k++) { var pk = take(); if (pk) { tiles[pk[1]][pk[0]].feat = 'camp'; } }
    for (var mo = 0; mo < monos; mo++) { var pm = take(); if (pm) { tiles[pm[1]][pm[0]].feat = 'monument'; } }
    for (var sp = 0; sp < springs; sp++) { var ps = take(); if (ps) { tiles[ps[1]][ps[0]].feat = 'spring'; } }
    for (var hp2 = 0; hp2 < hots; hp2++) { var ph = take(); if (ph) { tiles[ph[1]][ph[0]].feat = 'hotspring'; } }
    for (var el = 0; el < elites; el++) { var pe = take(); if (pe) { tiles[pe[1]][pe[0]].feat = 'elite'; } }

    /* --- wandering monsters --- */
    var foes = [];
    var pool = RG.FOES[area.id] || RG.FOES.forest;
    var kAge = 1 + (RG.S.age - 10) * 0.2;
    for (var f = 0; f < foesN; f++) {
      var pf = take();
      if (!pf) continue;
      var base = pool[Math.floor(rng() * pool.length)];
      foes.push({
        x: pf[0], y: pf[1], alive: true, cool: 0,
        hp: Math.round(base.hp * kAge), atk: Math.round(base.atk * (1 + (RG.S.age - 10) * 0.13)),
        n: base.n, ico: base.ico, img: base.img
      });
    }

    var stamMax = 45 + Math.round(RG.statView().hp * 0.12);
    return {
      area: area, tiles: tiles, W: W, H: H,
      px: 2, py: H - 3, wx: 2, wy: H - 3, dir: 1,
      fromX: 2, fromY: H - 3, moveT: 0, moving: false,
      camX: 0, camY: 0, camInit: false,
      stam: stamMax, stamMax: stamMax,
      gold: 0, chests: 0, kills: 0, steps: 0,
      foes: foes, bossDead: false, over: false,
      log: '보물과 보스를 찾아 나서자', pending: [], stepTimer: null,
      seen: {}, tilt: 0, tFire: 0
    };
  }

  function flood(tiles, sx, sy) {
    var seen = {};
    var q = [[sx, sy]];
    seen[sy * W + sx] = 1;
    while (q.length) {
      var c = q.shift();
      var dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
      for (var i = 0; i < 4; i++) {
        var nx = c[0] + dirs[i][0], ny = c[1] + dirs[i][1];
        if (!inb(nx, ny)) continue;
        var t = tiles[ny][nx];
        if (t.block || (t.water && !t.bridge)) continue;
        var key = ny * W + nx;
        if (seen[key]) continue;
        seen[key] = 1;
        q.push([nx, ny]);
      }
    }
    return seen;
  }

  /* ================= painting the world once ================= */
  function paintWorld() {
    if (!M || typeof document === 'undefined' || !document.createElement) return;
    try {
      bg = document.createElement('canvas');
      bg.width = WORLD_W; bg.height = WORLD_H;
    } catch (e) { bg = null; return; }
    if (!bg || !bg.getContext) { bg = null; return; }
    var g = bg.getContext('2d');
    if (!g) { bg = null; return; }
    var T = THEME[M.area.id] || THEME.forest;
    var id = M.area.id;

    /* the ground is painted on its own layer and blurred, so tile edges never
       show up as a chessboard under the sharply drawn trees and props */
    var groundCv = document.createElement('canvas');
    groundCv.width = WORLD_W; groundCv.height = WORLD_H;
    var t = groundCv.getContext ? groundCv.getContext('2d') : null;
    if (!t) return;

    /* ground */
    for (var y = 0; y < H; y++) {
      for (var x = 0; x < W; x++) {
        var tl = M.tiles[y][x];
        var px = x * TS, py = y * TS;
        var base = tl.path ? T.path[tl.v % T.path.length] : T.ground[tl.v % T.ground.length];
        t.fillStyle = base;
        t.fillRect(px, py, TS, TS);

        /* subtle grain */
        if (hash(x, y) > 0.55) {
          t.fillStyle = 'rgba(255,255,255,0.030)';
          t.fillRect(px + (hash(x, y) * TS) % TS, py + (hash(y, x) * TS) % TS, 6, 4);
        }
        /* grass blades / rubble flecks so no tile looks empty */
        if (!tl.path && !tl.water) {
          var blades = 2 + Math.floor(hash(x + 5, y + 9) * 3);
          for (var bi = 0; bi < blades; bi++) {
            var bx0 = px + 5 + hash(x * 3 + bi, y + 2) * (TS - 10);
            var by0 = py + 6 + hash(x + bi, y * 3 + 5) * (TS - 12);
            t.strokeStyle = id === 'forest' ? 'rgba(126,186,102,0.45)'
              : (id === 'temple' ? 'rgba(255,255,255,0.20)'
                : (id === 'snow' ? 'rgba(255,255,255,0.55)'
                  : (id === 'sky' ? 'rgba(255,252,225,0.5)'
                    : (id === 'volcano' ? 'rgba(255,150,90,0.22)' : 'rgba(150,110,170,0.25)'))));
            t.lineWidth = 1.2;
            t.beginPath();
            t.moveTo(bx0, by0 + 4);
            t.quadraticCurveTo(bx0 - 2, by0 - 1, bx0 + 1, by0 - 4);
            t.stroke();
          }
        }

        if (id === 'temple') {
          /* marble tile joints */
          t.strokeStyle = 'rgba(60,52,44,0.16)';
          t.lineWidth = 1;
          t.strokeRect(px + 0.5, py + 0.5, TS - 1, TS - 1);
        }
        if (id === 'dark') {
          /* cracks */
          if (hash(x + 3, y + 11) > 0.8) {
            t.strokeStyle = 'rgba(255,120,60,0.16)';
            t.lineWidth = 1.4;
            t.beginPath();
            t.moveTo(px + 6, py + 8);
            t.lineTo(px + TS * 0.6, py + TS * 0.4);
            t.lineTo(px + TS - 8, py + TS * 0.8);
            t.stroke();
          }
        }
        /* edge of the path */
        if (tl.path) {
          t.fillStyle = 'rgba(0,0,0,0.07)';
          if (inb(x, y - 1) && !M.tiles[y - 1][x].path) t.fillRect(px, py, TS, 3);
          if (inb(x, y + 1) && !M.tiles[y + 1][x].path) t.fillRect(px, py + TS - 3, TS, 3);
        }
      }
    }

    /* broad organic shading so the field never reads as a chessboard */
    for (var bi2 = 0; bi2 < 150; bi2++) {
      var cxp0 = hash(bi2, 17) * WORLD_W, cyp0 = hash(17, bi2) * WORLD_H;
      var rad = 40 + hash(bi2, 91) * 120;
      var dark = hash(bi2, 53) > 0.5;
      var pg2 = t.createRadialGradient(cxp0, cyp0, 1, cxp0, cyp0, rad);
      pg2.addColorStop(0, dark ? 'rgba(0,0,0,0.075)' : 'rgba(255,255,220,0.05)');
      pg2.addColorStop(1, 'rgba(0,0,0,0)');
      t.fillStyle = pg2;
      t.beginPath(); t.arc(cxp0, cyp0, rad, 0, Math.PI * 2); t.fill();
    }

    /* water */
    for (var wy = 0; wy < H; wy++) {
      for (var wx = 0; wx < W; wx++) {
        var wtl = M.tiles[wy][wx];
        if (!wtl.water || wtl.bridge) continue;
        var wpx = wx * TS, wpy = wy * TS;
        t.fillStyle = T.water;
        t.fillRect(wpx, wpy, TS, TS);
        t.fillStyle = 'rgba(255,255,255,0.10)';
        for (var s = 0; s < 3; s++) {
          var sy2 = wpy + hash(wx + s, wy) * TS;
          t.fillRect(wpx + 4, sy2, TS - 8, 1.6);
        }
      }
    }


    /* smooth the ground layer, then lay the sharp details on top of it */
    g.save();
    try { g.filter = 'blur(3.5px)'; } catch (e) {}
    g.drawImage(groundCv, 0, 0);
    try { g.filter = 'none'; } catch (e) {}
    g.restore();

    /* fine grain over the ground keeps the blurred field from looking flat */
    for (var gi = 0; gi < 2600; gi++) {
      var gx2 = hash(gi, 71) * WORLD_W, gy2 = hash(71, gi) * WORLD_H;
      var dark2 = hash(gi, 11) > 0.5;
      g.fillStyle = dark2 ? 'rgba(0,0,0,0.05)' : 'rgba(255,255,235,0.045)';
      g.fillRect(gx2, gy2, 2.4, 2.4);
    }

    /* bridges */
    for (var by = 0; by < H; by++) {
      for (var bx = 0; bx < W; bx++) {
        if (!M.tiles[by][bx].bridge) continue;
        var bpx = bx * TS, bpy = by * TS;
        g.fillStyle = id === 'dark' ? '#4a4048' : '#7a5c39';
        g.fillRect(bpx, bpy, TS, TS);
        g.strokeStyle = id === 'dark' ? '#2e2730' : '#5e452a';
        g.lineWidth = 2;
        for (var p = 0; p < 4; p++) {
          g.beginPath();
          g.moveTo(bpx, bpy + p * (TS / 4) + 3);
          g.lineTo(bpx + TS, bpy + p * (TS / 4) + 3);
          g.stroke();
        }
        g.strokeStyle = id === 'dark' ? '#6b5f6b' : '#8f7048';
        g.strokeRect(bpx + 1, bpy + 1, TS - 2, TS - 2);
      }
    }

    /* decorations: trees, columns, spires */
    for (var dy = 0; dy < H; dy++) {
      for (var dx = 0; dx < W; dx++) {
        var d = M.tiles[dy][dx];
        if (!d.block) continue;
        var cxp = dx * TS + TS / 2, cyp = dy * TS + TS / 2;
        /* shadow first */
        g.fillStyle = 'rgba(0,0,0,0.28)';
        g.beginPath();
        g.ellipse(cxp + 4, cyp + TS * 0.32, TS * 0.42, TS * 0.18, 0, 0, Math.PI * 2);
        g.fill();

        var hA = hash(dx + 13, dy + 7), hB = hash(dx + 41, dy + 29);
        if (id === 'forest') {
          var PAL = [['#6aa856', '#3f7434', '#2b5326'], ['#7cb35f', '#487f36', '#2e5a26'], ['#5c9a4c', '#366a2c', '#24471f'], ['#79ad5a', '#4a7a38', '#2f5527']];
          var pal = PAL[Math.floor(hA * PAL.length) % PAL.length];
          var scale = 0.78 + hB * 0.45;
          if (hB < 0.2) {
            /* low bush */
            for (var bl2 = 0; bl2 < 3; bl2++) {
              var bxr = (bl2 - 1) * TS * 0.14, byr = -bl2 * 3;
              var bg2 = g.createRadialGradient(cxp + bxr - 2, cyp + byr - 3, 1, cxp + bxr, cyp + byr, TS * 0.2 * scale);
              bg2.addColorStop(0, pal[0]); bg2.addColorStop(0.65, pal[1]); bg2.addColorStop(1, pal[2]);
              g.fillStyle = bg2;
              g.beginPath(); g.arc(cxp + bxr, cyp + byr, TS * 0.2 * scale, 0, Math.PI * 2); g.fill();
            }
            g.fillStyle = 'rgba(240,220,120,0.55)';
            g.beginPath(); g.arc(cxp + 4, cyp - 4, 1.8, 0, Math.PI * 2); g.fill();
          } else {
            /* trunk */
            g.fillStyle = '#4b3524';
            g.fillRect(cxp - 3, cyp - 2, 6, TS * 0.5);
            g.fillStyle = 'rgba(0,0,0,0.18)';
            g.fillRect(cxp + 1, cyp - 2, 2, TS * 0.5);
            /* canopy: overlapping lobes */
            var lobes = [[0, -TS * 0.2, TS * 0.4 * scale], [-TS * 0.24 * scale, -TS * 0.02, TS * 0.3 * scale], [TS * 0.23 * scale, -TS * 0.04, TS * 0.32 * scale], [TS * 0.02, -TS * 0.34 * scale, TS * 0.26 * scale]];
            for (var l = 0; l < lobes.length; l++) {
              var lg = g.createRadialGradient(cxp + lobes[l][0] - 5, cyp + lobes[l][1] - 7, 2, cxp + lobes[l][0], cyp + lobes[l][1], lobes[l][2]);
              lg.addColorStop(0, pal[0]);
              lg.addColorStop(0.58, pal[1]);
              lg.addColorStop(1, pal[2]);
              g.fillStyle = lg;
              g.beginPath();
              g.arc(cxp + lobes[l][0], cyp + lobes[l][1], lobes[l][2], 0, Math.PI * 2);
              g.fill();
            }
          }
        } else if (id === 'temple') {
          if (hB < 0.24) {
            /* fallen column */
            g.fillStyle = '#cfc7b6';
            g.save();
            g.translate(cxp, cyp + 6);
            g.rotate((hA - 0.5) * 0.5);
            g.fillRect(-TS * 0.34, -7, TS * 0.68, 14);
            g.fillStyle = 'rgba(0,0,0,0.14)';
            g.fillRect(-TS * 0.34, 2, TS * 0.68, 5);
            g.restore();
          } else {
            /* broken column */
            var cw = (hA > 0.5 ? 16 : 22) * (0.85 + hB * 0.3);
            var chh = TS * (0.45 + hA * 0.5);
            g.fillStyle = '#cfc7b6';
            g.fillRect(cxp - cw / 2, cyp - chh / 2, cw, chh);
            g.fillStyle = 'rgba(0,0,0,0.15)';
            g.fillRect(cxp + cw / 2 - 5, cyp - chh / 2, 5, chh);
            g.fillStyle = '#e5ddcb';
            g.fillRect(cxp - cw / 2 - 3, cyp + chh / 2 - 5, cw + 6, 6);
            g.fillRect(cxp - cw / 2 - 3, cyp - chh / 2 - 6, cw + 6, 6);
            g.fillStyle = 'rgba(96,132,74,0.55)';
            g.beginPath();
            g.arc(cxp - 4, cyp + chh / 2 - 3, 6, 0, Math.PI * 2);
            g.fill();
            /* carved groove */
            g.strokeStyle = 'rgba(120,112,96,0.4)';
            g.lineWidth = 1;
            g.beginPath();
            g.moveTo(cxp - cw / 2 + 3, cyp - chh / 2 + 6);
            g.lineTo(cxp - cw / 2 + 3, cyp + chh / 2 - 8);
            g.stroke();
          }
        } else if (id === 'snow') {
          /* 얼음 결정 기둥 — 옅은 청백색 프리즘 */
          var iw = TS * (0.16 + hA * 0.14), ih = TS * (0.55 + hB * 0.5);
          var igd = g.createLinearGradient(cxp - iw, cyp - ih, cxp + iw, cyp);
          igd.addColorStop(0, 'rgba(255,255,255,0.98)');
          igd.addColorStop(0.42, 'rgba(198,232,248,0.95)');
          igd.addColorStop(1, 'rgba(120,178,214,0.92)');
          g.fillStyle = igd;
          g.beginPath();
          g.moveTo(cxp - iw, cyp + TS * 0.28);
          g.lineTo(cxp - iw * 0.62, cyp - ih * 0.55);
          g.lineTo(cxp, cyp - ih);
          g.lineTo(cxp + iw * 0.58, cyp - ih * 0.5);
          g.lineTo(cxp + iw, cyp + TS * 0.28);
          g.closePath();
          g.fill();
          g.strokeStyle = 'rgba(255,255,255,0.85)';
          g.lineWidth = 1.2;
          g.beginPath();
          g.moveTo(cxp - iw * 0.2, cyp + TS * 0.22);
          g.lineTo(cxp - iw * 0.05, cyp - ih * 0.86);
          g.stroke();
          g.fillStyle = 'rgba(255,255,255,0.9)';
          g.beginPath(); g.ellipse(cxp, cyp - ih * 0.94, iw * 0.85, ih * 0.10, 0, 0, Math.PI * 2); g.fill();
        } else if (id === 'sky') {
          /* 하늘의 대리석 기둥 */
          var kw = TS * (0.24 + hA * 0.1), kh = TS * (0.6 + hB * 0.42);
          var kgd = g.createLinearGradient(cxp - kw, 0, cxp + kw, 0);
          kgd.addColorStop(0, '#fdfdff');
          kgd.addColorStop(0.5, '#e6eef9');
          kgd.addColorStop(1, '#c3d3e8');
          g.fillStyle = kgd;
          g.fillRect(cxp - kw / 2, cyp - kh / 2, kw, kh);
          g.fillStyle = 'rgba(255,249,214,0.95)';
          g.fillRect(cxp - kw / 2 - 4, cyp - kh / 2 - 6, kw + 8, 7);
          g.fillRect(cxp - kw / 2 - 4, cyp + kh / 2 - 2, kw + 8, 6);
          g.strokeStyle = 'rgba(150,175,205,0.5)';
          g.lineWidth = 1;
          g.beginPath(); g.moveTo(cxp - kw * 0.2, cyp - kh / 2 + 6); g.lineTo(cxp - kw * 0.2, cyp + kh / 2 - 4); g.stroke();
        } else if (id === 'volcano') {
          /* 검붉은 현무암 기둥 */
          var vw = TS * (0.2 + hA * 0.16), vh = TS * (0.5 + hB * 0.42);
          var vgd = g.createLinearGradient(cxp - vw, 0, cxp + vw, 0);
          vgd.addColorStop(0, '#5a3128');
          vgd.addColorStop(0.5, '#3a1f19');
          vgd.addColorStop(1, '#241310');
          g.fillStyle = vgd;
          g.beginPath();
          g.moveTo(cxp - vw, cyp + TS * 0.3);
          g.lineTo(cxp - vw * 0.7, cyp - vh * 0.6);
          g.lineTo(cxp - vw * 0.2, cyp - vh);
          g.lineTo(cxp + vw * 0.6, cyp - vh * 0.5);
          g.lineTo(cxp + vw, cyp + TS * 0.3);
          g.closePath();
          g.fill();
          g.strokeStyle = 'rgba(255,140,60,' + (0.45 + hA * 0.35) + ')';
          g.lineWidth = 1.4;
          g.beginPath();
          g.moveTo(cxp - vw * 0.2, cyp - vh * 0.8);
          g.lineTo(cxp + vw * 0.1, cyp - vh * 0.3);
          g.lineTo(cxp - vw * 0.15, cyp + TS * 0.2);
          g.stroke();
        } else {
          /* jagged obsidian spire */
          var sw = TS * (0.2 + hA * 0.18), sh = TS * (0.5 + hB * 0.45);
          var spg = g.createLinearGradient(cxp - sw, 0, cxp + sw, 0);
          spg.addColorStop(0, '#2a2136');
          spg.addColorStop(0.45, '#181122');
          spg.addColorStop(1, '#0f0a16');
          g.fillStyle = spg;
          g.beginPath();
          g.moveTo(cxp - sw * 0.2, cyp + TS * 0.34);
          g.lineTo(cxp - sw * 0.75, cyp + TS * 0.06);
          g.lineTo(cxp - sw * 0.35, cyp - sh * 0.42);
          g.lineTo(cxp + sw * 0.12, cyp - sh);
          g.lineTo(cxp + sw * 0.55, cyp - sh * 0.35);
          g.lineTo(cxp + sw * 0.95, cyp + TS * 0.1);
          g.lineTo(cxp + sw * 0.3, cyp + TS * 0.34);
          g.closePath();
          g.fill();
          /* ember cracks */
          g.strokeStyle = 'rgba(255,120,60,' + (0.3 + hA * 0.4) + ')';
          g.lineWidth = 1.2;
          g.beginPath();
          g.moveTo(cxp + sw * 0.1, cyp - sh * 0.85);
          g.lineTo(cxp + sw * 0.25, cyp - sh * 0.2);
          g.lineTo(cxp + sw * 0.05, cyp + TS * 0.18);
          g.stroke();
          if (hA > 0.55) {
            g.fillStyle = 'rgba(255,150,80,0.55)';
            g.beginPath(); g.arc(cxp + sw * 0.3, cyp - sh * 0.5, 2.2, 0, Math.PI * 2); g.fill();
          }
        }
      }
    }

    /* small ground deco */
    for (var gy = 0; gy < H; gy++) {
      for (var gx = 0; gx < W; gx++) {
        if (M.tiles[gy][gx].deco !== 4) continue;
        var gpx = gx * TS + TS / 2, gpy = gy * TS + TS / 2;
        if (id === 'forest') {
          g.strokeStyle = 'rgba(120,190,96,0.7)';
          g.lineWidth = 1.6;
          for (var bl = 0; bl < 3; bl++) {
            g.beginPath();
            g.moveTo(gpx - 5 + bl * 5, gpy + 6);
            g.quadraticCurveTo(gpx - 7 + bl * 5, gpy - 2, gpx - 3 + bl * 5, gpy - 6);
            g.stroke();
          }
        } else if (id === 'temple') {
          g.fillStyle = 'rgba(180,172,158,0.8)';
          g.fillRect(gpx - 6, gpy + 2, 5, 3);
          g.fillRect(gpx + 2, gpy - 3, 4, 3);
        } else if (id === 'snow') {
          g.fillStyle = 'rgba(255,255,255,0.85)';
          g.beginPath(); g.ellipse(gpx, gpy + 3, 7, 3, 0, 0, Math.PI * 2); g.fill();
          g.fillStyle = 'rgba(190,225,245,0.6)';
          g.beginPath(); g.ellipse(gpx + 2, gpy + 4, 4, 1.6, 0, 0, Math.PI * 2); g.fill();
        } else if (id === 'sky') {
          g.fillStyle = 'rgba(255,255,255,0.7)';
          g.beginPath(); g.ellipse(gpx, gpy + 2, 9, 4, 0, 0, Math.PI * 2); g.fill();
        } else {
          g.fillStyle = 'rgba(255,120,60,0.35)';
          g.fillRect(gpx - 4, gpy + 3, 3, 2);
        }
      }
    }

    /* shrine monuments */
    for (var my = 0; my < H; my++) {
      for (var mx = 0; mx < W; mx++) {
        if (M.tiles[my][mx].feat !== 'monument') continue;
        var mpx = mx * TS + TS / 2, mpy = my * TS + TS / 2;
        g.fillStyle = 'rgba(0,0,0,0.3)';
        g.beginPath(); g.ellipse(mpx, mpy + 14, 15, 6, 0, 0, Math.PI * 2); g.fill();
        var slab = g.createLinearGradient(mpx - 12, 0, mpx + 12, 0);
        slab.addColorStop(0, id === 'dark' ? '#4a4058' : '#a8a294');
        slab.addColorStop(0.5, id === 'dark' ? '#332b40' : '#8c8878');
        slab.addColorStop(1, id === 'dark' ? '#241d2e' : '#6f6a5e');
        g.fillStyle = slab;
        g.beginPath();
        g.moveTo(mpx - 12, mpy + 12);
        g.lineTo(mpx - 12, mpy - 14);
        g.quadraticCurveTo(mpx, mpy - 26, mpx + 12, mpy - 14);
        g.lineTo(mpx + 12, mpy + 12);
        g.closePath();
        g.fill();
        g.strokeStyle = 'rgba(255,255,255,0.16)';
        g.lineWidth = 1;
        g.stroke();
        /* glowing rune */
        g.strokeStyle = 'rgba(190,225,255,0.85)';
        g.lineWidth = 1.4;
        g.beginPath(); g.arc(mpx, mpy - 3, 5.5, 0, Math.PI * 2); g.stroke();
        g.beginPath(); g.arc(mpx, mpy - 3, 2.2, 0, Math.PI * 2); g.stroke();
      }
    }

    /* exit portal + boss gate */
    for (var ey = 0; ey < H; ey++) {
      for (var ex = 0; ex < W; ex++) {
        var feat = M.tiles[ey][ex].feat;
        if (feat !== 'exit' && feat !== 'boss') continue;
        var epx = ex * TS + TS / 2, epy = ey * TS + TS / 2;
        if (feat === 'exit') {
          var pg = g.createRadialGradient(epx, epy, 2, epx, epy, TS * 0.62);
          pg.addColorStop(0, 'rgba(180,230,255,0.95)');
          pg.addColorStop(0.5, 'rgba(90,150,220,0.55)');
          pg.addColorStop(1, 'rgba(60,90,160,0)');
          g.fillStyle = pg;
          g.beginPath(); g.arc(epx, epy, TS * 0.62, 0, Math.PI * 2); g.fill();
          g.strokeStyle = 'rgba(220,240,255,0.9)';
          g.lineWidth = 2;
          g.beginPath(); g.ellipse(epx, epy, TS * 0.3, TS * 0.42, 0, 0, Math.PI * 2); g.stroke();
        } else {
          /* gate arch */
          g.fillStyle = id === 'dark' ? '#120d18' : '#3b2a1d';
          g.fillRect(epx - 26, epy - 30, 62, 56);
          g.fillStyle = id === 'dark' ? '#2a1a2c' : '#58402c';
          g.fillRect(epx - 20, epy - 24, 50, 44);
          var kg = g.createRadialGradient(epx + 5, epy + 4, 3, epx + 5, epy + 4, 26);
          kg.addColorStop(0, 'rgba(255,90,80,0.85)');
          kg.addColorStop(1, 'rgba(255,60,50,0)');
          g.fillStyle = kg;
          g.beginPath(); g.arc(epx + 5, epy + 4, 26, 0, Math.PI * 2); g.fill();
        }
      }
    }
  }

  /* ================= per-frame drawing ================= */
  function resizeCanvas() {
    if (!cv) return;
    var wrap = $('fieldWrap');
    var w = wrap && wrap.clientWidth ? wrap.clientWidth : 360;
    var h = wrap && wrap.clientHeight ? wrap.clientHeight : 320;
    var dpr = (window.devicePixelRatio || 1);
    if (dpr > 2) dpr = 2;
    cv.width = Math.round(w * dpr);
    cv.height = Math.round(h * dpr);
    cv.style.width = w + 'px';
    cv.style.height = h + 'px';
    if (ctx && ctx.setTransform) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (M) { M.vw = w; M.vh = h; }
  }

  function viewSize() {
    return { w: (M && M.vw) || 360, h: (M && M.vh) || 320 };
  }

  function draw(now) {
    if (!M) return;
    raf = null;
    if (!ctx) return;
    var t = now || (typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now());
    var dt = lastT ? Math.min(120, t - lastT) : 16;
    lastT = t;
    M.tFire = t;

    /* movement interpolation */
    if (M.moving) {
      var p = clamp((t - M.moveT) / STEP_MS, 0, 1);
      var ease = p * p * (3 - 2 * p);
      M.wx = M.fromX + (M.px - M.fromX) * ease;
      M.wy = M.fromY + (M.py - M.fromY) * ease;
      if (p >= 1) { M.moving = false; M.wx = M.px; M.wy = M.py; }
    } else { M.wx = M.px; M.wy = M.py; }

    var vs = viewSize();
    /* camera follows, clamped to the world */
    var tx = M.wx * TS + TS / 2 - vs.w / 2;
    var ty = M.wy * TS + TS / 2 - vs.h / 2;
    tx = clamp(tx, 0, Math.max(0, WORLD_W - vs.w));
    ty = clamp(ty, 0, Math.max(0, WORLD_H - vs.h));
    if (!M.camInit) { M.camX = tx; M.camY = ty; M.camInit = true; }
    M.camX += (tx - M.camX) * Math.min(1, dt / 110);
    M.camY += (ty - M.camY) * Math.min(1, dt / 110);

    ctx.clearRect(0, 0, vs.w, vs.h);
    if (bg) ctx.drawImage(bg, Math.round(M.camX), Math.round(M.camY), vs.w, vs.h, 0, 0, vs.w, vs.h);
    else { ctx.fillStyle = '#2b3a2b'; ctx.fillRect(0, 0, vs.w, vs.h); }

    /* water shimmer + torch/lava glow */
    var id = M.area.id;
    for (var wy = 0; wy < H; wy++) {
      for (var wx = 0; wx < W; wx++) {
        var tl = M.tiles[wy][wx];
        if (!tl.water || tl.bridge) continue;
        var sx = wx * TS - M.camX, sy = wy * TS - M.camY;
        if (sx < -TS || sy < -TS || sx > vs.w || sy > vs.h) continue;
        var phase = (t / 900 + wx * 0.7 + wy * 0.4) % 1;
        ctx.fillStyle = 'rgba(255,255,255,' + (0.05 + 0.05 * Math.sin(phase * 6.28)) + ')';
        ctx.fillRect(sx + 3, sy + TS * phase, TS - 6, 2);
      }
    }

    /* entities */
    var pxp = M.px, pyp = M.py;
    for (var i = 0; i < M.foes.length; i++) {
      var f = M.foes[i];
      if (!f.alive) continue;
      var fx2 = f.x * TS - M.camX + TS / 2, fy2 = f.y * TS - M.camY + TS / 2;
      if (fx2 < -40 || fy2 < -40 || fx2 > vs.w + 40 || fy2 > vs.h + 40) continue;
      var bob = Math.sin(t / 320 + i) * 2.5;
      ctx.fillStyle = 'rgba(0,0,0,0.32)';
      ctx.beginPath(); ctx.ellipse(fx2, fy2 + 11, 12, 5, 0, 0, Math.PI * 2); ctx.fill();
      ctx.font = '22px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(f.ico || '👹', fx2, fy2 + bob - 4);
    }

    /* feature glyphs */
    for (var cy = 0; cy < H; cy++) {
      for (var cxx = 0; cxx < W; cxx++) {
        var ftl = M.tiles[cy][cxx];
        if (!ftl.feat) continue;
        var gx2 = cxx * TS - M.camX + TS / 2, gy2 = cy * TS - M.camY + TS / 2;
        if (gx2 < -30 || gy2 < -30 || gx2 > vs.w + 30 || gy2 > vs.h + 30) continue;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        if (ftl.feat === 'chest') {
          var opened = ftl.used > 0;
          ctx.fillStyle = 'rgba(0,0,0,0.3)';
          ctx.beginPath(); ctx.ellipse(gx2, gy2 + 10, 13, 5, 0, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = opened ? '#6b5334' : '#a9762f';
          ctx.fillRect(gx2 - 12, gy2 - 6, 24, 16);
          ctx.fillStyle = opened ? '#4d3a22' : '#c9a253';
          ctx.fillRect(gx2 - 12, gy2 - 12, 24, 7);
          ctx.fillStyle = '#f6e2a8';
          ctx.fillRect(gx2 - 2, gy2 - 2, 4, 6);
          if (!opened) {
            var gl = 0.35 + 0.3 * Math.sin(t / 420 + cxx);
            ctx.fillStyle = 'rgba(255,220,140,' + gl + ')';
            ctx.beginPath(); ctx.arc(gx2, gy2 - 16, 4, 0, Math.PI * 2); ctx.fill();
          }
        } else if (ftl.feat === 'camp') {
          ctx.fillStyle = 'rgba(0,0,0,0.28)';
          ctx.beginPath(); ctx.ellipse(gx2, gy2 + 11, 14, 5, 0, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = ftl.used >= 2 ? '#4a4438' : '#6d5a3f';
          ctx.beginPath();
          ctx.moveTo(gx2, gy2 - 16);
          ctx.lineTo(gx2 + 14, gy2 + 10);
          ctx.lineTo(gx2 - 14, gy2 + 10);
          ctx.closePath(); ctx.fill();
          if (ftl.used < 2) {
            var fg = ctx.createRadialGradient(gx2, gy2 + 4, 1, gx2, gy2 + 4, 12);
            fg.addColorStop(0, 'rgba(255,200,120,0.95)');
            fg.addColorStop(1, 'rgba(255,120,40,0)');
            ctx.fillStyle = fg;
            ctx.beginPath(); ctx.arc(gx2, gy2 + 4, 12, 0, Math.PI * 2); ctx.fill();
          }
        } else if (ftl.feat === 'spring') {
          var sg = ctx.createRadialGradient(gx2, gy2, 1, gx2, gy2, 18);
          sg.addColorStop(0, 'rgba(190,240,255,0.95)');
          sg.addColorStop(1, 'rgba(120,200,255,0)');
          ctx.fillStyle = sg;
          ctx.beginPath(); ctx.arc(gx2, gy2, 18, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = 'rgba(220,250,255,.9)';
          ctx.beginPath(); ctx.ellipse(gx2, gy2, 11, 6, 0, 0, Math.PI * 2); ctx.fill();
          ctx.font = '12px sans-serif'; ctx.fillStyle = '#eaf9ff';
          ctx.fillText('✦', gx2, gy2 - 12);
        } else if (ftl.feat === 'hotspring') {
          var hg = ctx.createRadialGradient(gx2, gy2, 2, gx2, gy2, 22);
          hg.addColorStop(0, 'rgba(255,220,180,0.9)');
          hg.addColorStop(1, 'rgba(255,150,90,0)');
          ctx.fillStyle = hg;
          ctx.beginPath(); ctx.arc(gx2, gy2, 22, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = 'rgba(255,235,215,' + (0.35 + 0.25 * Math.sin(t / 460 + cxx)) + ')';
          ctx.lineWidth = 2;
          for (var st2 = 0; st2 < 3; st2++) {
            ctx.beginPath();
            ctx.arc(gx2 - 8 + st2 * 8, gy2 - 6 - (t / 60 + st2 * 9) % 14, 3.4, 0, Math.PI * 2);
            ctx.stroke();
          }
        } else if (ftl.feat === 'elite') {
          var eg2 = ctx.createRadialGradient(gx2, gy2, 2, gx2, gy2, 20);
          eg2.addColorStop(0, 'rgba(255,120,120,0.75)');
          eg2.addColorStop(1, 'rgba(180,40,40,0)');
          ctx.fillStyle = eg2;
          ctx.beginPath(); ctx.arc(gx2, gy2, 20, 0, Math.PI * 2); ctx.fill();
          ctx.font = '13px sans-serif'; ctx.fillStyle = '#ffd9d0';
          ctx.fillText('☠', gx2, gy2);
        } else if (ftl.feat === 'monument') {
          var monoGl = 0.3 + 0.25 * Math.sin(t / 520 + cy);
          ctx.fillStyle = 'rgba(180,220,255,' + monoGl + ')';
          ctx.beginPath(); ctx.arc(gx2, gy2 - 8, 8, 0, Math.PI * 2); ctx.fill();
        } else if (ftl.feat === 'exit') {
          var eg = ctx.createRadialGradient(gx2, gy2, 2, gx2, gy2, 22);
          eg.addColorStop(0, 'rgba(200,240,255,0.85)');
          eg.addColorStop(1, 'rgba(120,180,255,0)');
          ctx.fillStyle = eg;
          ctx.beginPath(); ctx.arc(gx2, gy2, 22, 0, Math.PI * 2); ctx.fill();
        } else if (ftl.feat === 'boss') {
          if (!M.bossDead) {
            var bg2 = ctx.createRadialGradient(gx2 + 4, gy2, 2, gx2 + 4, gy2, 30);
            bg2.addColorStop(0, 'rgba(255,110,90,0.75)');
            bg2.addColorStop(1, 'rgba(255,60,40,0)');
            ctx.fillStyle = bg2;
            ctx.beginPath(); ctx.arc(gx2 + 4, gy2, 30, 0, Math.PI * 2); ctx.fill();
          }
        }
      }
    }

    /* the girl */
    var pxx = M.wx * TS - M.camX + TS / 2;
    var pyy = M.wy * TS - M.camY + TS / 2;
    var walking = M.moving;
    var bobY = walking ? Math.sin(t / 90) * 3 : Math.sin(t / 700) * 1.2;
    var tilt = walking ? Math.sin(t / 90) * 0.05 : Math.sin(t / 900) * 0.012;
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath(); ctx.ellipse(pxx, pyy + 15, 13, 5.5, 0, 0, Math.PI * 2); ctx.fill();

    /* 모험가 액션 컷 두 장을 걸음에 맞춰 번갈아 그린다 */
    var spr = charFrames[(walking ? Math.floor(t / 150) % 2 : 0)] || charFrames[0];
    if (charState.ready && spr) {
      var chH = TS * 1.9, chW = chH * ((spr.width || 1) / (spr.height || 1));
      ctx.save();
      ctx.translate(pxx, pyy + 11 + bobY);
      ctx.rotate(tilt * M.dir);
      if (M.dir < 0) ctx.scale(-1, 1);
      ctx.drawImage(spr, -chW / 2, -chH, chW, chH);
      ctx.restore();
    }

    /* dust while walking */
    if (walking && Math.random() < 0.5) {
      ctx.fillStyle = 'rgba(220,210,180,0.5)';
      ctx.beginPath();
      ctx.arc(pxx - M.dir * 8, pyy + 12, 2 + Math.random() * 2, 0, Math.PI * 2);
      ctx.fill();
    }

    /* ambient life */
    for (var ai = 0; ai < 14; ai++) {
      var spd = 0.012 + (ai % 5) * 0.004;
      var ax = ((hash(ai, 3) * vs.w + t * spd * 40) % (vs.w + 40)) - 20;
      var ay = (hash(3, ai) * vs.h + Math.sin(t / 1400 + ai) * 14) % vs.h;
      var al2 = 0.25 + 0.35 * Math.sin(t / 700 + ai * 1.7);
      ctx.fillStyle = id === 'forest' ? 'rgba(190,255,160,' + al2 + ')'
        : (id === 'temple' ? 'rgba(220,235,255,' + al2 + ')'
          : (id === 'snow' ? 'rgba(235,250,255,' + al2 + ')'
            : (id === 'sky' ? 'rgba(255,250,220,' + al2 + ')'
              : (id === 'volcano' ? 'rgba(255,150,90,' + al2 + ')' : 'rgba(255,150,90,' + al2 + ')'))));
      ctx.beginPath(); ctx.arc(ax, ay, (id === 'dark' || id === 'volcano') ? 1.8 : 1.5, 0, Math.PI * 2); ctx.fill();
    }

    /* vignette + region tint */
    var vg = ctx.createRadialGradient(vs.w / 2, vs.h / 2, Math.min(vs.w, vs.h) * 0.35, vs.w / 2, vs.h / 2, Math.max(vs.w, vs.h) * 0.78);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, 'rgba(0,0,0,0.55)');
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, vs.w, vs.h);

    drawMini();
    loop();
  }

  function drawMini() {
    if (!mctx || !M) return;
    var mw = mini.width, mh = mini.height;
    var sx = mw / W, sy = mh / H;
    mctx.clearRect(0, 0, mw, mh);
    mctx.fillStyle = 'rgba(10,8,16,0.82)';
    mctx.fillRect(0, 0, mw, mh);

    for (var y = 0; y < H; y++) {
      for (var x = 0; x < W; x++) {
        var seen = M.seen[y * W + x];
        var tl = M.tiles[y][x];
        if (!seen && !tl.path) continue;
        var col = tl.water ? 'rgba(70,120,150,0.9)' : (tl.path ? 'rgba(190,175,130,0.85)' : 'rgba(86,116,86,0.75)');
        if (!seen) col = 'rgba(60,70,60,0.35)';
        mctx.fillStyle = col;
        mctx.fillRect(x * sx, y * sy, Math.ceil(sx), Math.ceil(sy));
      }
    }
    /* boss & exit markers */
    for (var yy = 0; yy < H; yy++) for (var xx = 0; xx < W; xx++) {
      if (!M.seen[yy * W + xx]) continue;
      var f = M.tiles[yy][xx].feat;
      if (f === 'boss' && !M.bossDead) {
        mctx.fillStyle = '#ff6a55';
        mctx.beginPath(); mctx.arc((xx + 0.5) * sx, (yy + 0.5) * sy, 2.6, 0, Math.PI * 2); mctx.fill();
      } else if (f === 'exit') {
        mctx.fillStyle = '#8ecbff';
        mctx.beginPath(); mctx.arc((xx + 0.5) * sx, (yy + 0.5) * sy, 2.2, 0, Math.PI * 2); mctx.fill();
      } else if (f === 'spring') {
        mctx.fillStyle = '#9fe4ff';
        mctx.beginPath(); mctx.arc((xx + 0.5) * sx, (yy + 0.5) * sy, 2, 0, Math.PI * 2); mctx.fill();
      } else if (f === 'hotspring') {
        mctx.fillStyle = '#ffb98a';
        mctx.beginPath(); mctx.arc((xx + 0.5) * sx, (yy + 0.5) * sy, 2.2, 0, Math.PI * 2); mctx.fill();
      } else if (f === 'elite') {
        mctx.fillStyle = '#ff8070';
        mctx.fillRect((xx + 0.5) * sx - 1.6, (yy + 0.5) * sy - 1.6, 3.2, 3.2);
      } else if (f === 'chest' && !M.tiles[yy][xx].used) {
        mctx.fillStyle = 'rgba(240,205,120,0.9)';
        mctx.fillRect((xx + 0.5) * sx - 1.2, (yy + 0.5) * sy - 1.2, 2.4, 2.4);
      }
    }
    /* player */
    var ppx = (M.wx + 0.5) * sx, ppy = (M.wy + 0.5) * sy;
    mctx.fillStyle = '#fff6d8';
    mctx.beginPath(); mctx.arc(ppx, ppy, 3, 0, Math.PI * 2); mctx.fill();
    mctx.strokeStyle = 'rgba(255,246,216,0.7)';
    mctx.lineWidth = 1;
    mctx.beginPath();
    mctx.moveTo(ppx - 4, ppy); mctx.lineTo(ppx + 4, ppy);
    mctx.moveTo(ppx, ppy - 4); mctx.lineTo(ppx, ppy + 4);
    mctx.stroke();
  }

  function loop() {
    if (!M || !ctx) return;
    if (raf) return;
    if (typeof requestAnimationFrame === 'function') {
      raf = requestAnimationFrame(function (t) { raf = null; draw(t); });
    }
  }

  /* ================= state helpers ================= */
  function reveal(x, y, r) {
    if (!M) return;
    r = r || 4;
    for (var dy = -r; dy <= r; dy++) for (var dx = -r; dx <= r; dx++) {
      var nx = x + dx, ny = y + dy;
      if (!inb(nx, ny)) continue;
      if (dx * dx + dy * dy > r * r + 1) continue;
      M.seen[ny * W + nx] = 1;
    }
  }

  function render() {
    if (!M) return;
    var t = $('mapTitle'); if (t) t.textContent = M.area.n;
    var st = $('mapStep'); if (st) st.textContent = M.bossDead ? '보스 처치 완료' : '탐험 중';
    var bar = $('mapStamBar');
    if (bar) bar.style.width = Math.max(0, Math.round(M.stam / M.stamMax * 100)) + '%';
    var num = $('mapStamNum'); if (num) num.textContent = Math.max(0, M.stam) + '/' + M.stamMax;
    var meta = $('mapMeta');
    if (meta) meta.textContent = '은화 ' + RG.fmt(M.gold) + 'G · 보물 ' + M.chests + ' · 걸음 ' + M.steps;
    var items = $('mapItems');
    if (items) items.textContent = '🧪 ×' + ((RG.S.items && RG.S.items.potion) || 0);
    var log = $('mapLog'); if (log) log.textContent = M.log;
    var lbl = $('miniLabel'); if (lbl) lbl.textContent = M.area.n + ' · ' + Math.round(M.wx) + ',' + Math.round(M.wy);
    if (!raf) loop();
  }

  /* ================= movement ================= */
  function canWalk(x, y) {
    if (!inb(x, y)) return false;
    var t = M.tiles[y][x];
    if (t.block) return false;
    if (t.water && !t.bridge) return false;
    return true;
  }

  function move(dx, dy) {
    if (!M || M.over) return false;
    if (M.moving) return false;
    return stepTo(M.px + dx, M.py + dy);
  }

  function stepTo(x, y) {
    if (!M || M.over) return false;
    if (!canWalk(x, y)) { M.log = '그쪽으로는 지나갈 수 없다'; render(); return false; }
    if (x !== M.px) M.dir = x > M.px ? 1 : -1;
    M.fromX = M.wx; M.fromY = M.wy;
    M.px = x; M.py = y;
    M.moveT = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
    M.moving = true;
    M.steps++;
    M.stam--;
    reveal(x, y, 5);

    var foe = foeAt(x, y);
    if (foe) { render(); startFight(foe); return true; }
    var tl = M.tiles[y][x];
    if (tl.feat === 'chest' && !tl.used) return openChest(tl, x, y);
    if (tl.feat === 'camp') return useCamp(tl);
    if (tl.feat === 'monument' && !tl.used) return useMonument(tl);
    if (tl.feat === 'spring') return useSpring(tl);
    if (tl.feat === 'hotspring' && !tl.used) return useHotSpring(tl);
    if (tl.feat === 'elite') { render(); startElite(x, y); return true; }
    if (tl.feat === 'boss' && !M.bossDead) { render(); startBoss(); return true; }
    if (tl.feat === 'exit' && (M.steps > 1)) { render(); finish('clear'); return true; }
    if (M.stam <= 0) { render(); finish('flee'); return true; }
    wander();
    render();
    return true;
  }

  function foeAt(x, y) {
    for (var i = 0; i < M.foes.length; i++) {
      var f = M.foes[i];
      if (f.alive && f.x === x && f.y === y) return f;
    }
    return null;
  }

  /* 요정의 샘: 기력 회복 + 감수성 */
  function useSpring(tl) {
    var before = M.stam;
    M.stam = Math.min(M.stamMax, M.stam + 10);
    if ((tl.used || 0) < 3) {
      tl.used = (tl.used || 0) + 1;
      RG.S.st.sense = Math.min(999, Math.round((RG.S.st.sense || 0) + 1));
      M.log = '요정의 샘에서 손을 씻었다 — 기력 +' + (M.stam - before) + ' · 감수성 +1';
    } else {
      M.log = '샘물이 조용히 반짝인다 — 기력 +' + (M.stam - before);
    }
    RG.sfx.ok();
    wander(); render();
    return true;
  }
  /* 비밀 온천: 피로 완전 해소 */
  function useHotSpring(tl) {
    tl.used = 1;
    M.stam = M.stamMax;
    var before = Math.round(RG.S.st.stress);
    RG.applyFx({ stress: -Math.max(12, Math.round(RG.S.st.stress * 0.55)) });
    M.log = '김이 오르는 온천에 몸을 담갔다 — 기력 회복 · 피로 ' + before + ' → ' + Math.round(RG.S.st.stress);
    RG.sfx.ok();
    if (RG.voice) RG.voice('tired');
    wander(); render();
    return true;
  }
  /* 엘리트 조우: 지역 일반 몬스터의 강화판 */
  function startElite(x, y) {
    if (!M || inFight) return;
    var pool = RG.FOES[M.area.id] || RG.FOES.forest;
    var base = pool[0];
    M.bossDead = M.bossDead;
    inFight = true;
    M.log = '수배범 · ' + base.n + '의 우두머리가 길을 막았다!';
    render();
    RG.openBattle({
      foe: { n: '수배범 · ' + base.n + ' 우두머리', hp: Math.round(base.hp * 2.1), atk: Math.round(base.atk * 1.5),
             ico: base.ico, img: base.img, sk: base.sk, elite: true },
      place: M.area.n, tag: '엘리트 조우', area: M.area.id,
      onEnd: function (info) {
        inFight = false;
        if (!M) return;
        if (info.result === 'win') {
          var g = Math.round(RG.rnd(M.area.gold[0], M.area.gold[1]) * 1.4);
          M.gold += g; M.kills++;
          RG.S.fame = Math.min(20, (RG.S.fame || 0) + 1);
          M.log = '수배범을 잡았다! 은화 ' + RG.fmt(g) + 'G · 명성 +1';
          RG.sfx.fanfare();
          // 엘리트 타일 소모
          var tl = M.tiles[y] && M.tiles[y][x];
          if (tl) tl.feat = null;
          render();
        } else if (info.result === 'lose') { finish('lose'); return; }
        else render();
      }
    });
    return true;
  }

  function openChest(tl, x, y) {
    tl.used = 1;
    var r = Math.random();
    if (r < 0.26) {
      RG.S.items.potion = (RG.S.items.potion || 0) + 1;
      M.log = '궤짝에서 회복 물약을 찾았다 (🧪 +1)';
      RG.sfx.coin();
    } else {
      var g = Math.round(RG.rnd(M.area.gold[0], M.area.gold[1]) * (0.5 + Math.random() * 0.5));
      M.gold += g; M.chests++;
      M.log = '궤짝에서 은화 ' + RG.fmt(g) + 'G를 찾았다';
      RG.sfx.coin();
    }
    if (M.stam <= 0) { render(); finish('flee'); return true; }
    wander(); render();
    return true;
  }

  function useCamp(tl) {
    if (tl.used < 2) {
      tl.used++;
      M.stam = Math.min(M.stamMax, M.stam + 14);
      M.log = '야영지에서 불을 피우고 잠시 쉬었다 (기력 +14)';
      RG.sfx.ok();
    } else {
      M.log = '불씨가 꺼진 야영지다';
    }
    wander(); render();
    return true;
  }

  function useMonument(tl) {
    tl.used = 1;
    var r = Math.random();
    if (r < 0.3) {
      var g = Math.round(RG.rnd(M.area.gold[0], M.area.gold[1]) * 0.8);
      M.gold += g;
      M.log = '낡은 비석 아래에서 은화 ' + RG.fmt(g) + 'G가 나왔다';
    } else if (r < 0.55) {
      RG.S.items.potion = (RG.S.items.potion || 0) + 1;
      M.log = '비석 옆에 누군가 두고 간 물약이 있었다 (🧪 +1)';
    } else {
      var key = ['str', 'int', 'sense', 'grace'][Math.floor(Math.random() * 4)];
      RG.S.st[key] = Math.min(999, Math.round((RG.S.st[key] || 0) + 1));
      M.log = '비석의 글을 읽었다 — ' + (RG.LABEL[key] || key) + ' +1';
    }
    RG.sfx.ok();
    wander(); render();
    return true;
  }

  function wander() {
    for (var i = 0; i < M.foes.length; i++) {
      var f = M.foes[i];
      if (!f.alive) continue;
      if (f.cool > 0) { f.cool--; continue; }
      var dx = M.px - f.x, dy = M.py - f.y;
      var dist = Math.max(Math.abs(dx), Math.abs(dy));
      var tx = f.x, ty = f.y;
      if (dist <= 5) {
        if (Math.abs(dx) > Math.abs(dy)) tx += dx > 0 ? 1 : -1;
        else if (dy !== 0) ty += dy > 0 ? 1 : -1;
        else if (dx !== 0) tx += dx > 0 ? 1 : -1;
      } else if (Math.random() < 0.5) {
        var d = [[1, 0], [-1, 0], [0, 1], [0, -1]][Math.floor(Math.random() * 4)];
        tx += d[0]; ty += d[1];
      }
      if (canWalk(tx, ty) && !(tx === M.px && ty === M.py) && !otherFoe(i, tx, ty)) { f.x = tx; f.y = ty; }
      if (f.x === M.px && f.y === M.py) { startFight(f); return; }
      if (dist <= 5) f.cool = 1;
    }
  }
  function otherFoe(idx, x, y) {
    for (var i = 0; i < M.foes.length; i++) {
      if (i === idx) continue;
      var f = M.foes[i];
      if (f.alive && f.x === x && f.y === y) return true;
    }
    return false;
  }

  /* ================= battles ================= */
  var inFight = false;
  function startFight(foe) {
    if (!M || inFight) return;
    inFight = true;
    M.log = foe.n + '과(와) 마주쳤다!';
    render();
    RG.openBattle({
      foe: { n: foe.n, hp: foe.hp, atk: foe.atk, ico: foe.ico, img: foe.img },
      place: M.area.n, tag: '탐험 조우', area: M.area.id,
      onEnd: function (info) {
        inFight = false;
        if (!M) return;
        if (info.result === 'win') {
          foe.alive = false;
          M.kills++;
          var g = Math.round(RG.rnd(M.area.gold[0], M.area.gold[1]) * 0.5);
          M.gold += g;
          M.stam = Math.max(0, M.stam - 1);
          M.log = foe.n + '을(를) 쓰러뜨리고 ' + RG.fmt(g) + 'G를 얻었다';
          if (M.stam <= 0) { finish('flee'); return; }
        } else if (info.result === 'flee') {
          M.stam = Math.max(1, M.stam - 2);
          M.log = '후퇴했다. 기력이 줄었다';
        } else {
          finish('lose'); return;
        }
        render();
      }
    });
  }

  function startBoss() {
    if (!M || inFight) return;
    var b = RG.BOSSES[M.area.id];
    inFight = true;
    M.log = b.n + '이(가) 길을 막아섰다!';
    render();
    RG.openBattle({
      foe: { n: b.n, hp: b.hp, atk: b.atk, ico: b.ico, img: b.img },
      place: M.area.n, boss: true, tag: '지역 보스', area: M.area.id,
      onEnd: function (info) {
        inFight = false;
        if (!M) return;
        if (info.result === 'win') {
          M.bossDead = true;
          var g = RG.rnd(b.gold[0], b.gold[1]);
          M.gold += g;
          M.kills++;
          RG.S.items.potion = (RG.S.items.potion || 0) + 1;
          M.log = '👑 ' + b.n + '을(를) 쓰러뜨렸다! 은화 ' + RG.fmt(g) + 'G · 물약 +1';
          RG.sfx.fanfare();
          render();
          RG.after(500, function () { if (M && !M.over) finish('clear'); });
          return;
        }
        if (info.result === 'lose') { finish('lose'); return; }
        render();
      }
    });
  }

  /* ================= tap to walk ================= */
  function walkTo(tx, ty) {
    if (!M || M.over) return;
    if (!inb(tx, ty) || !canWalk(tx, ty)) { M.log = '그 칸으로는 갈 수 없다'; render(); return; }
    var path = bfs(M.px, M.py, tx, ty);
    if (!path || !path.length) { M.log = '길이 막혀 있다'; render(); return; }
    M.pending = path;
    tickPath();
  }
  function tickPath() {
    if (!M || M.over || !M.pending.length) return;
    var p = M.pending.shift();
    var ok = stepTo(p[0], p[1]);
    if (!ok || M.over || inFight) { M.pending = []; return; }
    if (M.pending.length) {
      if (typeof setTimeout === 'function') M.stepTimer = setTimeout(tickPath, STEP_MS + 20);
      else tickPath();
    }
  }
  function bfs(sx, sy, tx, ty) {
    var prev = {}, q = [[sx, sy]];
    prev[sy * W + sx] = null;
    var found = false;
    while (q.length) {
      var c = q.shift();
      if (c[0] === tx && c[1] === ty) { found = true; break; }
      var dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
      for (var i = 0; i < 4; i++) {
        var nx = c[0] + dirs[i][0], ny = c[1] + dirs[i][1];
        if (!inb(nx, ny)) continue;
        var t = M.tiles[ny][nx];
        if (t.block || (t.water && !t.bridge)) continue;
        if (foeAt(nx, ny)) continue;
        var key = ny * W + nx;
        if (prev[key] !== undefined) continue;
        prev[key] = c;
        q.push([nx, ny]);
      }
    }
    if (!found || prev[ty * W + tx] === undefined) return null;
    var out = [], cur = [tx, ty];
    while (cur && !(cur[0] === sx && cur[1] === sy)) {
      out.unshift(cur);
      cur = prev[cur[1] * W + cur[0]];
    }
    return out;
  }

  /* ================= open / finish ================= */
  var charSprite = null;
  function fadeSprite(img) {
    try {
      var c = document.createElement('canvas');
      var w = img.width || img.naturalWidth, h = img.height || img.naturalHeight;
      if (!w || !h) return null;
      c.width = w; c.height = h;
      var g = c.getContext('2d');
      if (!g) return null;
      g.drawImage(img, 0, 0, w, h);
      g.globalCompositeOperation = 'destination-in';
      var grd = g.createLinearGradient(0, h * 0.62, 0, h);
      grd.addColorStop(0, 'rgba(0,0,0,1)');
      grd.addColorStop(0.72, 'rgba(0,0,0,0.72)');
      grd.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = grd;
      g.fillRect(0, 0, w, h);
      return c;
    } catch (e) { return null; }
  }
  var charFrames = [null, null], charState = { ready: false, band: '' };
  function loadChar() {
    if (typeof Image === 'undefined') return;
    var S = RG.S;
    var band = (S.age >= 14) ? 'grown' : 'young';
    charState = { ready: false, band: band };
    charFrames = [null, null];
    try {
      ['a', 'b'].forEach(function (fr, i) {
        var im = new Image();
        im.onload = function () {
          charFrames[i] = im;
          if (charFrames[0]) { charState.ready = true; if (M && ctx) draw(0); }
        };
        im.onerror = function () { };
        im.src = (window.__ASSETS && __ASSETS['assets/act_explorer_' + band + '_' + fr + '.webp']) || ('assets/act_explorer_' + band + '_' + fr + '.webp');
      });
    } catch (e) { }
  }
  function avatarSrc() {
    var S = RG.S;
    return RG.girlSrc(RG.stageOf(S.age), RG.outfitOf());
  }

  function open(area) {
    M = build(area);
    inFight = false;
    lastT = 0; raf = null;
    var layer = $('mapLayer');
    if (layer) layer.hidden = false;
    cv = $('fieldCanvas');
    mini = $('miniCanvas');
    ctx = (cv && cv.getContext) ? cv.getContext('2d') : null;
    mctx = (mini && mini.getContext) ? mini.getContext('2d') : null;
    reveal(M.px, M.py, 6);
    if (ctx) {
      resizeCanvas();
      paintWorld();
      loadChar();
      draw(0);
    }
    render();
    refreshTentBtn();
    RG.sfx.click();
    var tip = $('fieldTip');
    if (tip) {
      tip.hidden = false;
      RG.after(4200, function () { if (tip) tip.hidden = true; });
    }
    return M;
  }

  function finish(result) {
    if (!M || M.over) return;
    M.over = true;
    var info = {
      area: M.area, gold: M.gold, kills: M.kills, steps: M.steps,
      chests: M.chests, boss: M.bossDead
    };
    M.pending = [];
    camping = false;
    var cl = $('campLayer'); if (cl) cl.hidden = true;
    if (window.RG_ACTOR) RG_ACTOR.stopAt($('campCanvas'));
    if (M.stepTimer && typeof clearTimeout === 'function') clearTimeout(M.stepTimer);
    var layer = $('mapLayer');
    if (layer) layer.hidden = true;
    bg = null; charImg = null; charReady = false;
    M = null;
    if (RG.bgmScene) RG.bgmScene('');
    RG.settleTrip(result === 'lose' ? 'lose' : (info.boss ? 'clear' : (result === 'clear' ? 'clear' : 'flee')), info);
  }

  /* ================= 텐트 야영 (2차 확장) ================= */
  var camping = false;
  function campEl(id) { return document.getElementById(id); }
  function campLine(t) {
    var el = campEl('campLine');
    if (el) el.textContent = t;
  }
  function tentCount() {
    var S = RG.S;
    return (S && S.arms && S.arms.tent) || 0;
  }
  function refreshTentBtn() {
    var b = campEl('mapTent');
    if (!b) return;
    var n = tentCount();
    b.textContent = n > 0 ? '⛺ 텐트 치고 쉬기 (' + n + ')' : '⛺ 텐트 없음 · 상점에서 구입';
    if (n > 0) b.classList.remove('off'); else b.classList.add('off');
  }
  function openCamp() {
    if (!M || M.over) return;
    if (tentCount() <= 0) {
      M.log = '텐트가 없다. 상점 > 모험에서 휴대용 텐트를 사자';
      RG.toast('텐트가 없습니다 · 상점 > 모험');
      render(); return;
    }
    camping = true;
    var layer = campEl('campLayer');
    if (layer) layer.hidden = false;
    var t = campEl('campTitle');
    if (t) t.textContent = '텐트를 폈다 · ' + M.area.n;
    campLine('모닥불이 타오른다. 기력 ' + Math.round(M.stam) + '/' + M.stamMax + ' · 피로 ' + Math.round(RG.S.st.stress) + ' · 텐트 ' + tentCount() + '벌');
    if (window.RG_ACTOR) {
      try {
        RG_ACTOR.setLook(RG.stageOf(RG.S.age), RG.outfitOf());
        RG_ACTOR.playAt(campEl('campCanvas'), 'camp');
      } catch (e) {}
    }
    var bg = campEl('campGlow');
    RG.sfx.ok();
  }
  function campClose() {
    camping = false;
    var layer = campEl('campLayer');
    if (layer) layer.hidden = true;
    if (window.RG_ACTOR) RG_ACTOR.stopAt(campEl('campCanvas'));
    refreshTentBtn();
    if (M) { wander(); render(); }
  }
  function campRest() {
    if (!M || !camping) return;
    if (tentCount() <= 0) { campLine('텐트가 없습니다.'); return; }
    RG.S.arms.tent--;
    var gain = Math.round(M.stamMax * 0.65);
    M.stam = Math.min(M.stamMax, M.stam + gain);
    RG.S.st.stress = Math.max(0, RG.S.st.stress - 8);
    RG.S.st.hp = Math.min(999, RG.S.st.hp + 2);
    M.log = '모닥불 곁에서 쉬었다 (기력 +' + gain + ' · 피로 -8)';
    campLine('불을 등지고 앉아 손을 녹였다. 기력 ' + Math.round(M.stam) + '/' + M.stamMax + ' · 피로 ' + Math.round(RG.S.st.stress));
    RG.sfx.coin();
    RG.save();
    refreshTentBtn();
  }
  function campSleep() {
    if (!M || !camping) return;
    if (tentCount() <= 0) { campLine('텐트가 없습니다.'); return; }
    RG.S.arms.tent--;
    M.stam = M.stamMax;
    RG.S.st.stress = Math.max(0, RG.S.st.stress - 16);
    RG.S.st.hp = Math.min(999, RG.S.st.hp + 6);
    M.log = '텐트에서 아침까지 잤다 (기력 회복 · 피로 -16)';
    RG.save();
    refreshTentBtn();
    if (Math.random() < 0.22 && !M.bossDead) {
      campLine('한밤중, 텐트 밖에서 발소리가 났다…');
      RG.sfx.hurt();
      RG.after(900, function () {
        campClose();
        if (!M) return;
        var pool = RG.FOES[M.area.id] || RG.FOES.forest;
        var base = pool[Math.floor(Math.random() * pool.length)];
        var kAge = 1 + (RG.S.age - 10) * 0.2;
        startFight({ x: M.px, y: M.py, alive: true, hp: Math.round(base.hp * kAge), atk: Math.round(base.atk * (1 + (RG.S.age - 10) * 0.13)), n: base.n, ico: base.ico, img: base.img });
      });
      return;
    }
    campLine('아침 햇빛이 텐트 천을 통과했다. 기력이 가득 찼다.');
    RG.sfx.fanfare();
  }

  /* ================= input ================= */
  function bind() {
    if (bound) return;
    bound = true;
    var dp = $('dpad');
    if (dp && dp.addEventListener) dp.addEventListener('click', function (e) {
      var el = e.target;
      while (el && el !== dp && !(el.dataset && el.dataset.mv)) el = el.parentNode;
      if (!el || !el.dataset || !el.dataset.mv) return;
      var mv = el.dataset.mv;
      if (mv === 'up') move(0, -1);
      else if (mv === 'down') move(0, 1);
      else if (mv === 'left') move(-1, 0);
      else if (mv === 'right') move(1, 0);
      RG.sfx.click();
    });

    if (cv && cv.addEventListener) cv.addEventListener('click', function (e) {
      if (!M || !cv.getBoundingClientRect) return;
      var r = cv.getBoundingClientRect();
      var vx = (e.clientX - r.left) + M.camX;
      var vy = (e.clientY - r.top) + M.camY;
      walkTo(Math.floor(vx / TS), Math.floor(vy / TS));
    });

    var tb = $('mapTent');
    if (tb && tb.addEventListener) tb.addEventListener('click', function () { RG.sfx.click(); openCamp(); });
    var cr = $('campRest');
    if (cr && cr.addEventListener) cr.addEventListener('click', function () { campRest(); });
    var cs = $('campSleep');
    if (cs && cs.addEventListener) cs.addEventListener('click', function () { campSleep(); });
    var co = $('campOut');
    if (co && co.addEventListener) co.addEventListener('click', function () { RG.sfx.click(); campClose(); });

    var ex = $('mapExit');
    if (ex && ex.addEventListener) ex.addEventListener('click', function () {
      if (!M) return;
      RG.sfx.click();
      finish('flee');
    });

    var layer = $('mapLayer');
    if (layer && layer.addEventListener) {
      layer.addEventListener('touchstart', function (e) {
        if (!M || !e.touches || e.touches.length !== 1) return;
        layer._t = { x: e.touches[0].clientX, y: e.touches[0].clientY };
      }, { passive: true });
      layer.addEventListener('touchend', function (e) {
        if (!M || !layer._t || !e.changedTouches || !e.changedTouches.length) return;
        var dx = e.changedTouches[0].clientX - layer._t.x;
        var dy = e.changedTouches[0].clientY - layer._t.y;
        layer._t = null;
        if (Math.abs(dx) < 30 && Math.abs(dy) < 30) return;
        if (Math.abs(dx) > Math.abs(dy)) move(dx > 0 ? 1 : -1, 0);
        else move(0, dy > 0 ? 1 : -1);
      }, { passive: true });
    }

    if (typeof document !== 'undefined' && document.addEventListener) {
      document.addEventListener('keydown', function (e) {
        var l = $('mapLayer');
        if (!M || !l || l.hidden) return;
        var k = e.key;
        if (k === 'ArrowUp' || k === 'w' || k === 'W') { e.preventDefault && e.preventDefault(); move(0, -1); }
        else if (k === 'ArrowDown' || k === 's' || k === 'S') { e.preventDefault && e.preventDefault(); move(0, 1); }
        else if (k === 'ArrowLeft' || k === 'a' || k === 'A') { e.preventDefault && e.preventDefault(); move(-1, 0); }
        else if (k === 'ArrowRight' || k === 'd' || k === 'D') { e.preventDefault && e.preventDefault(); move(1, 0); }
        else if (k === 'Escape') finish('flee');
      });
      if (window.addEventListener) window.addEventListener('resize', function () {
        if (!M || !ctx) return;
        resizeCanvas();
        paintWorld();
        draw(0);
      });
    }
  }

  window.RG_EXPLORE = {
    open: open, move: move, walkTo: walkTo, finish: finish,
    openCamp: openCamp, campRest: campRest, campSleep: campSleep, campClose: campClose,
    build: build, render: render, bind: bind, draw: draw,
    TILE: TS, SIZE: { w: TS, h: TS }, W: W, H: H,
    state: function () { return M; }
  };

  bind();
})();
