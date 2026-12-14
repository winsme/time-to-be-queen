/* ================= 여왕이 되는 시간 — sea.js =================
   푸른 항구 바다 — 배를 직접 몰고 다니는 항해.
   · D-pad 로 키를 잡고, 배는 관성으로 미끄러진다 (급정지·급선회 없음)
   · 암초에 부딪히면 선체가 상하고 뒤로 튕긴다
   · 소용돌이는 배를 빨아들이고, 해류는 흐르는 방향으로 밀어낸다
   · 표류 상자·낚시터·비밀 산호섬을 직접 찾아간다
   ================================================================ */
(function () {
  'use strict';
  function S() { try { return RG.S; } catch (e) { return null; } }
  function toast(t) { try { RG.toast(t); } catch (e) {} }
  function sfx(k) { try { window.RG_AUDIO ? RG_AUDIO.sfx(k) : null; } catch (e) {} }

  var ROCKS = [[3, 5, 1.1], [7, 12, 0.9], [21, 8, 1.0], [18, 4, 0.8], [5, 16, 0.9],
    [23, 15, 1.0], [12, 2, 0.8], [16, 11, 0.9]];
  var WHIRLS = [[9, 8, 1.0], [19, 17, 1.15], [14, 6, 0.85]];
  var CRATES = [[4, 9], [11, 14], [22, 11], [17, 2], [2, 13]];
  var SPOTS = [[8, 15], [21, 12], [13, 5]];

  var B = { x: 13, y: 16, vx: 0, vy: 0, hull: 100, cargo: 0, crew: 0, drift: 0, tack: 0, wake: [] };

  function ensure() {
    var s = S(); if (!s) return B;
    if (!s.village) s.village = {};
    var v = s.village;
    if (!v.sea || typeof v.sea !== 'object') v.sea = { opened: {}, hull: 100, cargo: 0 };
    if (!v.sea.opened) v.sea.opened = {};
    return v.sea;
  }
  function reset(town) {
    if (!town) return;
    B.x = town.px; B.y = town.py; B.vx = 0; B.vy = 0; B.wake.length = 0;
    var v = ensure(); B.hull = (v.hull || 100); B.cargo = v.cargo || 0;
  }
  function nearWhirl(x, y) {
    for (var i = 0; i < WHIRLS.length; i++) {
      var w = WHIRLS[i], dx = x - w[0], dy = y - w[1], d = Math.hypot(dx, dy);
      if (d < 2.6 * w[2]) return { w: w, d: d, dx: dx, dy: dy };
    }
    return null;
  }
  /* 배의 흔들림 — 배·세라·낚싯대가 같은 함수를 써서 따로 놀지 않게 한다 */
  function bob(now) {
    var t = now || Date.now();
    return Math.sin(t / 620) * 1.6 + Math.sin(t / 370 + 1.1) * 0.7;
  }
  /* 낚시 중인가 — 낚시하는 동안에는 배가 표류하지 않고 그 자리에 머문다 */
  function fishingNow() {
    try { return !!(window.RG_LIFE && RG_LIFE.mode && RG_LIFE.mode() === 'fish'); } catch (e) { return false; }
  }
  /* 매 프레임 배 물리 */
  function step(town, dt) {
    if (!town) return;
    ensure();
    if (fishingNow()) {
      /* 낚싯대를 드리운 채 해류에 밀려가면 배와 낚싯대가 따로 놀기 때문에
         낚시 중에는 닻을 내린 것으로 본다 (물리만 멈추고 흔들림은 연출로 준다) */
      B.vx = 0; B.vy = 0; B.drift = 0;
      for (var w0 = 0; w0 < B.wake.length; w0++) B.wake[w0].t += dt;
      return;
    }
    var held = town.held;
    var ax = 0, ay = 0;
    var ACC = 9.5;
    if (held === 'up') ay -= ACC; else if (held === 'down') ay += ACC;
    if (held === 'left') ax -= ACC; else if (held === 'right') ax += ACC;
    /* 노 젓기: 입력이 없으면 관성으로 미끄러지며 서서히 멈춘다 */
    B.vx += ax * dt; B.vy += ay * dt;
    /* 해류 — 시간에 따라 흐르는 방향이 바뀐다 */
    var tsec = Date.now() / 1000;
    var cx = Math.sin(tsec * 0.11) * 1.7, cy = Math.cos(tsec * 0.08) * 1.3;
    /* 소용돌이: 중심으로 빨려 들어가며 회전 */
    var wh = nearWhirl(town.px, town.py);
    if (wh) {
      var pull = (2.6 * wh.w[2] - wh.d) / (2.6 * wh.w[2]);
      B.vx += (-wh.dy / (wh.d || 1)) * pull * 6.4 * dt + (-wh.dx / (wh.d || 1)) * pull * 2.4 * dt;
      B.vy += (wh.dx / (wh.d || 1)) * pull * 6.4 * dt + (-wh.dy / (wh.d || 1)) * pull * 2.4 * dt;
      if (wh.d < 0.8) { town.px += wh.dx * 0.06; town.py += wh.dy * 0.06; }
    }
    var drag = Math.pow(0.22, dt);
    B.vx = (B.vx + cx * dt * 0.8) * drag;
    B.vy = (B.vy + cy * dt * 0.8) * drag;
    var sp = Math.hypot(B.vx, B.vy);
    var MAX = 4.6;
    if (sp > MAX) { B.vx = B.vx / sp * MAX; B.vy = B.vy / sp * MAX; sp = MAX; }
    B.tack += sp * dt * 0.5;
    B.drift = sp;
    /* 이동 + 암초 충돌 */
    var nx = town.px + B.vx * dt, ny = town.py + B.vy * dt;
    var hit = null;
    for (var i = 0; i < ROCKS.length; i++) {
      var r = ROCKS[i];
      if (Math.hypot(nx - r[0], ny - r[1]) < 0.55 + r[2] * 0.35) { hit = r; break; }
    }
    if (hit) {
      var hx = nx - hit[0], hy = ny - hit[1], hd = Math.hypot(hx, hy) || 1;
      nx = hit[0] + hx / hd * (0.55 + hit[2] * 0.35 + 0.05);
      ny = hit[1] + hy / hd * (0.55 + hit[2] * 0.35 + 0.05);
      B.vx = -B.vx * 0.45; B.vy = -B.vy * 0.45;
      if (!B._bumpCd || Date.now() > B._bumpCd) {
        B._bumpCd = Date.now() + 1300;
        var v0 = ensure();
        v0.hull = Math.max(0, (v0.hull || 100) - 6);
        B.hull = v0.hull;
        sfx('click');
        toast('⛵ 암초에 부딪혔다 · 선체 ' + v0.hull + '%');
        try { RG.applyFx && RG.applyFx({ stress: 2 }); } catch (e) {}
      }
    }
    /* 섬·바깥 경계 */
    if (nx < 1.5) { nx = 1.5; B.vx = Math.abs(B.vx) * 0.4; }
    if (nx > 24.5) { nx = 24.5; B.vx = -Math.abs(B.vx) * 0.4; }
    if (ny < 1.5) { ny = 1.5; B.vy = Math.abs(B.vy) * 0.4; }
    if (ny > 18.5) { ny = 18.5; B.vy = -Math.abs(B.vy) * 0.4; }
    town.px = nx; town.py = ny;
    if (sp > 0.25) {
      B.wake.push({ x: town.px, y: town.py, t: 0, s: sp });
      if (B.wake.length > 26) B.wake.shift();
    }
    for (var w2 = 0; w2 < B.wake.length; w2++) B.wake[w2].t += dt;
    /* 표류 상자 */
    var v = ensure();
    for (var c = 0; c < CRATES.length; c++) {
      var key = 'crate' + c;
      if (v.opened[key]) continue;
      if (Math.hypot(town.px - CRATES[c][0], town.py - CRATES[c][1]) < 0.75) {
        v.opened[key] = 1;
        v.cargo = (v.cargo || 0) + 1;
        B.cargo = v.cargo;
        var gold = 40 + Math.floor(Math.random() * 60);
        try { RG.addGold(gold); } catch (e) { try { RG.S.gold += gold; } catch (e2) {} }
        sfx('coin');
        toast('📦 표류 상자를 건졌다 · +' + gold + 'G · 화물 ' + v.cargo);
      }
    }
    try { RG.save && RG.save(); } catch (e) {}
  }
  function speedKnots() { return (B.drift * 3.1); }
  /* 배 그림자·물보라·상자·낚시터·소용돌이 표시 */
  function draw(ctx, X, Y, ts, now, town) {
    var i, t = now || Date.now();
    var v = ensure();
    /* 소용돌이 */
    for (i = 0; i < WHIRLS.length; i++) {
      var w = WHIRLS[i], cx = X(w[0] + 0.5), cy = Y(w[1] + 0.5);
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(t / 1400 + i);
      for (var k = 0; k < 3; k++) {
        ctx.strokeStyle = 'rgba(210,245,255,' + (0.16 - k * 0.04).toFixed(2) + ')';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, ts * (0.35 + k * 0.28), k * 1.6, k * 1.6 + 2.4);
        ctx.stroke();
      }
      ctx.restore();
      ctx.fillStyle = 'rgba(10,40,60,0.25)';
      ctx.beginPath(); ctx.arc(cx, cy, ts * 0.22, 0, 7); ctx.fill();
    }
    /* 표류 상자 */
    for (i = 0; i < CRATES.length; i++) {
      if (v.opened['crate' + i]) continue;
      var bx = X(CRATES[i][0] + 0.5), by = Y(CRATES[i][1] + 0.7) + Math.sin(t / 620 + i) * 2;
      ctx.fillStyle = 'rgba(6,26,40,0.35)';
      ctx.beginPath(); ctx.ellipse(bx, by + 6, 10, 3.4, 0, 0, 7); ctx.fill();
      ctx.fillStyle = '#8a6236'; ctx.fillRect(bx - 9, by - 4, 18, 13);
      ctx.fillStyle = '#a97c46'; ctx.fillRect(bx - 9, by - 4, 18, 3);
      ctx.fillStyle = '#5f4426'; ctx.fillRect(bx - 1, by - 4, 2, 13); ctx.fillRect(bx - 9, by + 3, 18, 1.6);
      ctx.fillStyle = 'rgba(255,240,190,' + (0.35 + 0.25 * Math.sin(t / 380 + i)).toFixed(2) + ')';
      ctx.beginPath(); ctx.arc(bx + 9, by - 6, 1.8, 0, 7); ctx.fill();
    }
    /* 낚시터 물보라 */
    for (i = 0; i < SPOTS.length; i++) {
      var sx = X(SPOTS[i][0] + 0.5), sy = Y(SPOTS[i][1] + 0.5);
      for (var r = 0; r < 2; r++) {
        var ph = ((t / 900 + i * 0.3 + r * 0.5) % 1);
        ctx.strokeStyle = 'rgba(220,250,255,' + (0.30 * (1 - ph)).toFixed(2) + ')';
        ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.ellipse(sx, sy, ts * (0.16 + ph * 0.42), ts * (0.05 + ph * 0.14), 0, 0, 7); ctx.stroke();
      }
    }
    /* 항적(물결) */
    for (i = 0; i < B.wake.length; i++) {
      var wk = B.wake[i], a = Math.max(0, 1 - wk.t / 1.5);
      if (a <= 0) continue;
      ctx.strokeStyle = 'rgba(226,250,255,' + (a * 0.32).toFixed(2) + ')';
      ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.ellipse(X(wk.x + 0.5), Y(wk.y + 0.8), ts * (0.18 + wk.t * 0.34), ts * (0.06 + wk.t * 0.10), 0, 0, 7); ctx.stroke();
    }
    /* 계기판 */
    if (town) drawHud(ctx, ts, t);
  }
  function drawHud(ctx, ts, t) {
    var v = ensure();
    var W = 152, H = 40, x = 8, y = 8;
    ctx.save();
    ctx.fillStyle = 'rgba(10,20,32,0.58)';
    ctx.beginPath();
    ctx.moveTo(x + 8, y); ctx.lineTo(x + W - 8, y); ctx.quadraticCurveTo(x + W, y, x + W, y + 8);
    ctx.lineTo(x + W, y + H - 8); ctx.quadraticCurveTo(x + W, y + H, x + W - 8, y + H);
    ctx.lineTo(x + 8, y + H); ctx.quadraticCurveTo(x, y + H, x, y + H - 8);
    ctx.lineTo(x, y + 8); ctx.quadraticCurveTo(x, y, x + 8, y); ctx.fill();
    ctx.strokeStyle = 'rgba(150,210,240,0.35)'; ctx.lineWidth = 1; ctx.stroke();
    ctx.font = '600 10px "Pretendard",system-ui,sans-serif';
    ctx.fillStyle = '#bfe4f6'; ctx.textAlign = 'left';
    ctx.fillText('⛵ ' + speedKnots().toFixed(1) + ' 노트', x + 8, y + 14);
    ctx.fillText('📦 화물 ' + (v.cargo || 0), x + 8, y + 28);
    /* 선체 게이지 */
    ctx.fillStyle = 'rgba(30,50,64,0.9)'; ctx.fillRect(x + 78, y + 22, 64, 8);
    var hp = Math.max(0, Math.min(100, v.hull || 100));
    ctx.fillStyle = hp > 60 ? '#7fd4a0' : (hp > 30 ? '#ffd166' : '#ff8a6a');
    ctx.fillRect(x + 78, y + 22, 64 * hp / 100, 8);
    ctx.fillStyle = '#9fc8dc'; ctx.fillText('선체', x + 78, y + 18);
    /* 나침반 */
    var ccx = x + 126, ccy = y + 12;
    ctx.strokeStyle = 'rgba(180,220,240,0.5)';
    ctx.beginPath(); ctx.arc(ccx, ccy, 7, 0, 7); ctx.stroke();
    ctx.fillStyle = '#ff9a7a';
    ctx.beginPath(); ctx.moveTo(ccx, ccy - 6); ctx.lineTo(ccx + 2.4, ccy); ctx.lineTo(ccx - 2.4, ccy); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  window.RG_SEA = { step: step, draw: draw, reset: reset, rocks: ROCKS, spots: SPOTS, crates: CRATES, hull: function () { return ensure().hull; }, bob: bob, fishing: fishingNow };
})();
