/* ================= 여왕이 되는 시간 — street.js =================
   길거리 연출 두 가지 (100% 오리지널)
   1) 계절 공기 — 봄 꽃잎 · 여름 반딧불 · 가을 낙엽 · 겨울 눈송이 (26개 이내)
   2) 길거리 잠깐 이벤트 — 걷다 보면 고양이·시식·바람에 날린 쪽지 같은
      짧은 장면이 뜬다. 이동을 막지 않고, 마을마다 한 달에 두 번까지.
   ================================================================ */
(function () {
  'use strict';
  function S() { try { return RG && RG.S; } catch (e) { return null; } }
  function $(x) { return document.getElementById(x); }
  function sfx(k) { try { if (window.RG_AUDIO) RG_AUDIO.sfx(k); } catch (e) {} }
  function monthKey() { var s = S(); return s ? (s.age + '-' + s.month) : '0-0'; }
  function seasonOf() {
    var s = S(), m = (s && s.month) || 4;
    return (m === 12 || m <= 2) ? '겨울' : (m <= 5 ? '봄' : (m <= 8 ? '여름' : '가을'));
  }
  function townId() { try { return (window.RG_TOWN && RG_TOWN.id) ? RG_TOWN.id() : 'byeolbit'; } catch (e) { return 'byeolbit'; } }
  function busy() {
    try {
      if (window.RG_IN && RG_IN.isOpen && RG_IN.isOpen()) return true;
      if (window.RG_SCENE && RG_SCENE.isOpen && RG_SCENE.isOpen()) return true;
      var w = $('sheetWrap');
      if (w && !w.hidden && w.getClientRects().length) return true;
      if (window.RG_LIFE && RG_LIFE.mode && RG_LIFE.mode()) return true;
      var tl = $('townLayer');
      if (!tl || tl.hidden) return true;
    } catch (e) { return true; }
    return false;
  }

  /* ---------------- 1. 계절 공기 ---------------- */
  var AIR = [], AIRKEY = '';
  function seedAir(W, H) {
    AIR = [];
    var n = 24;
    for (var i = 0; i < n; i++) {
      AIR.push({ x: Math.random() * W, y: Math.random() * H, r: 1 + Math.random() * 2.5,
        vx: -6 + Math.random() * 14, vy: 6 + Math.random() * 16, p: Math.random() * 6.28, s: 0.5 + Math.random() });
    }
  }
  function drawAir(ctx, W, H, ts) {
    var season = seasonOf();
    if (!AIR.length || AIRKEY !== season || AIR.length !== 24) { seedAir(W, H); AIRKEY = season; }
    var dt = 0.016;
    ctx.save();
    if (season === '봄') {
      for (var i = 0; i < AIR.length; i++) {
        var p = AIR[i];
        p.x += (p.vx * 0.7 + Math.sin(ts / 1400 + p.p) * 8) * dt;
        p.y += (p.vy * 0.55) * dt;
        if (p.y > H + 6) { p.y = -6; p.x = Math.random() * W; }
        if (p.x < -8) p.x = W + 8; if (p.x > W + 8) p.x = -8;
        ctx.globalAlpha = 0.55;
        ctx.fillStyle = i % 3 ? 'rgba(255,196,214,.9)' : 'rgba(255,236,244,.9)';
        ctx.beginPath();
        ctx.ellipse(p.x, p.y, p.r * 1.4, p.r * 0.8, Math.sin(ts / 900 + p.p), 0, 7);
        ctx.fill();
      }
    } else if (season === '여름') {
      for (var j = 0; j < AIR.length; j++) {
        var q = AIR[j];
        q.x += Math.sin(ts / 1800 + q.p) * 10 * dt + q.vx * 0.25 * dt;
        q.y += Math.cos(ts / 1600 + q.p) * 9 * dt + q.vy * 0.18 * dt;
        if (q.x < 0) q.x = W; if (q.x > W) q.x = 0;
        if (q.y < 0) q.y = H; if (q.y > H) q.y = 0;
        var tw = 0.45 + 0.55 * Math.abs(Math.sin(ts / 700 + q.p * 3));
        ctx.globalAlpha = tw * 0.75;
        ctx.fillStyle = 'rgba(214,255,170,.95)';
        ctx.fillRect(Math.round(q.x), Math.round(q.y), 2, 2);
        ctx.globalAlpha = tw * 0.18;
        ctx.beginPath(); ctx.arc(q.x, q.y, q.r * 4.5, 0, 7); ctx.fill();
      }
    } else if (season === '가을') {
      for (var k = 0; k < AIR.length; k++) {
        var r = AIR[k];
        r.x += (r.vx + Math.sin(ts / 900 + r.p) * 18) * dt;
        r.y += (r.vy * 0.75) * dt;
        if (r.y > H + 8) { r.y = -8; r.x = Math.random() * W; }
        if (r.x < -10) r.x = W + 10; if (r.x > W + 10) r.x = -10;
        ctx.globalAlpha = 0.62;
        ctx.fillStyle = ['rgba(232,146,66,.9)', 'rgba(214,102,52,.9)', 'rgba(246,196,96,.9)'][k % 3];
        ctx.beginPath();
        ctx.ellipse(r.x, r.y, r.r * 1.6, r.r * 0.9, ts / 700 + r.p, 0, 7);
        ctx.fill();
      }
    } else {
      for (var m = 0; m < AIR.length; m++) {
        var s2 = AIR[m];
        s2.x += (s2.vx * 0.5 + Math.sin(ts / 2000 + s2.p) * 6) * dt;
        s2.y += (s2.vy * 0.55) * dt;
        if (s2.y > H + 6) { s2.y = -6; s2.x = Math.random() * W; }
        if (s2.x < -8) s2.x = W + 8; if (s2.x > W + 8) s2.x = -8;
        ctx.globalAlpha = 0.62;
        ctx.fillStyle = 'rgba(245,250,255,.95)';
        ctx.beginPath(); ctx.arc(s2.x, s2.y, s2.r * 0.9, 0, 7); ctx.fill();
      }
    }
    ctx.restore();
    ctx.globalAlpha = 1;
  }

  /* ---------------- 2. 길거리 이벤트 ---------------- */
  var EVENTS = {
    byeolbit: [
      { id: 'cat', emoji: '🐈', n: '길고양이', x: '골목에서 고양이가 나와 발치에 앉았다. 꼬리를 한 번 감고, 나를 올려다본다.',
        btn: '🤲 쓰다듬는다', line: '고양이가 눈을 감았다. 손끝에 가르랑 소리가 아주 작게 남았다.', fx: { sense: 1, stress: -2 }, dx: 1.3, dy: 0.4 },
      { id: 'taste', emoji: '🥧', n: '행상인의 시식', x: '번화가 상인이 갓 구운 파이 한 조각을 내밀며 “오늘 첫 손님이야”라고 웃었다.',
        btn: '🍴 한 입 받아 먹는다', line: '따뜻했다. 값은 안 받겠다고 해서 대신 웃어 주었다.', fx: { stress: -3 }, dx: -1.3, dy: 0.4 },
      { id: 'note', emoji: '📜', n: '바람에 날린 쪽지', x: '쪽지 하나가 광장을 굴러와 발등에 붙었다. 누군가의 장보기 목록인 듯하다.',
        btn: '👀 주워 읽는다', line: '“양초 두 개, 은화 여덟 닢…” 끝에 작게 “딸에게 줄 리본”이 적혀 있었다.', fx: { int: 1 }, dx: 0.9, dy: -0.2 },
      { id: 'busker', emoji: '🎻', n: '모퉁이 악사', x: '모퉁이에서 음유시인이 한 소절을 풀어 놓았다. 지나던 사람 둘이 조금 느려졌다.',
        btn: '👏 박수를 보낸다', line: '“아, 박수는 처음이야. 오늘은 이걸로 값 받은 걸로 하지.”', fx: { art: 1 }, dx: -1.1, dy: -0.1 }
    ],
    port: [
      { id: 'gull', emoji: '🕊️', n: '갈매기', x: '부두 난간에 앉은 갈매기가 머리를 갸웃하며 손을 훑어본다. 뭔가를 기다리는 눈이다.',
        btn: '🍞 빵 부스러기를 나눈다', line: '갈매기가 한 번 울고 날아올랐다. 부두 전체가 잠깐 밝아진 것 같았다.', fx: { sense: 1 }, dx: 1.2, dy: 0.2 },
      { id: 'taste', emoji: '🐟', n: '생선 굽는 냄새', x: '노점에서 생선이 구워지고 있다. 주인이 부채를 들고 “한 점 먹어 볼래?” 한다.',
        btn: '🔥 한 점 받아 먹는다', line: '뜨겁고 짰다. 그런데 정확히 배고플 때 필요한 맛이었다.', fx: { stress: -3, hp: 1 }, dx: -1.2, dy: 0.4 },
      { id: 'note', emoji: '📜', n: '물에 젖은 쪽지', x: '파도가 밀어 온 쪽지가 난간 발치에 붙어 있다. 글씨가 반쯤 번졌다.',
        btn: '👀 펴서 읽는다', line: '“다음 항해는…” 뒤는 읽을 수 없었다. 끝에 별이 하나 그려져 있었다.', fx: { int: 1 }, dx: 0.8, dy: 0.2 },
      { id: 'cat', emoji: '🐈', n: '항구 고양이', x: '그물 위에서 자던 고양이가 기지개를 켜고 내 발 옆에 몸을 비볐다.',
        btn: '🤲 털을 털어 준다', line: '고양이 털이 손에 붙었다. 하루가 조금 느려진 기분이었다.', fx: { sense: 1, stress: -2 }, dx: 1.3, dy: 0.5 }
    ],
    onsen: [
      { id: 'egg', emoji: '🥚', n: '온천 달걀', x: '탕가 옆 바구니에 방금 건져 낸 달걀이 놓여 있다. 주인이 손짓해 하나 집어 준다.',
        btn: '🍳 껍질을 깐다', line: '반숙이었다. 손끝이 데었지만 기분은 좋았다.', fx: { stress: -3, hp: 1 }, dx: -1.2, dy: 0.2 },
      { id: 'cat', emoji: '🐈', n: '증기 고양이', x: '김이 자욱한 돌담 위에서 고양이가 눈을 가늘게 뜨고 앉아 있다. 몸이 따뜻해 보인다.',
        btn: '🤲 옆에 앉는다', line: '돌담이 미지근했다. 고양이가 코를 내 쪽으로 조금 돌렸다.', fx: { stress: -4 }, dx: 1.2, dy: 0.2 },
      { id: 'tea', emoji: '🍵', n: '찻집 향', x: '찻집 문이 열리며 향이 길까지 흘러나왔다. 안쪽에서 “잠깐 들렀다 가요” 하는 소리.',
        btn: '☕ 한 잔 받아 든다', line: '향이 먼저 목을 데웠다. 오늘은 천천히 걸어도 될 것 같았다.', fx: { stress: -2, sense: 1 }, dx: -1.1, dy: 0.1 },
      { id: 'note', emoji: '📜', n: '발치의 쪽지', x: '돌계단에 쪽지가 접혀 있다. 누군가 흘린 듯 젖어 있다.',
        btn: '👀 펴서 읽는다', line: '“온천은 혼자 와야 제맛”이라는 글씨와, 그 아래 번진 웃음 표시.', fx: { int: 1 }, dx: 0.9, dy: 0.1 }
    ],
    desert: [
      { id: 'fennec', emoji: '🦊', n: '사막여우', x: '모래 언덕에서 사막여우가 고개를 내밀었다. 귀가 바람 소리를 다 듣고 있다.',
        btn: '🤲 손을 내민다', line: '여우가 코끝으로 손을 톡 건드리고 사라졌다. 모래 위에 발자국만 남았다.', fx: { sense: 1, stress: -2 }, dx: 1.2, dy: 0.3 },
      { id: 'spice', emoji: '🌶️', n: '향신료 시식', x: '천막 앞 상인이 손바닥에 향신료를 한 꼬집 얹어 내밀며 웃었다.',
        btn: '👅 맛본다', line: '혀끝이 얼얼했다. 상인이 크게 웃으며 물을 건넸다.', fx: { hp: 1, stress: -2 }, dx: -1.2, dy: 0.2 },
      { id: 'note', emoji: '📜', n: '모래에 꽂힌 쪽지', x: '모래에 나무 막대가 꽂혀 있고, 끝에 쪽지가 묶여 있다. 대상들이 남긴 길 표식이다.',
        btn: '👀 풀어서 읽는다', line: '“북쪽, 별 셋이 모이는 곳에서 오른쪽.” 손때 묻은 지도 조각이 같이 들어 있었다.', fx: { int: 1 }, dx: 0.8, dy: 0.3 },
      { id: 'cat', emoji: '🐈', n: '마을 고양이', x: '그늘에서 고양이가 꼬리를 세우고 걸어 나왔다. 발이 모래에 푹푹 빠진다.',
        btn: '🤲 물을 조금 나눈다', line: '고양이가 물을 핥고는 그늘로 돌아갔다. 꼬리 끝이 한 번 흔들렸다.', fx: { stress: -2, moral: 1 }, dx: 1.2, dy: 0.4 }
    ],
    sky: [
      { id: 'cloudcat', emoji: '☁️', n: '구름고양이', x: '구름 조각이 굴러와 발치에서 고양이 모양으로 흩어졌다. 아주 잠깐, 눈이 마주쳤다.',
        btn: '🤲 손을 뻗는다', line: '손끝에 물기가 남았다. 구름은 만지면 물이 된다더니, 정말이었다.', fx: { sense: 2 }, dx: 1.2, dy: 0.2 },
      { id: 'wind', emoji: '📜', n: '바람에 날린 쪽지', x: '하늘 마을에서는 쪽지가 아래에서 위로 날아온다. 하나가 손에 딱 붙었다.',
        btn: '👀 펴서 읽는다', line: '“구름 위에서는 소리가 없어서, 편지로 말합니다.” 아래에 이름 대신 별이 그려져 있었다.', fx: { int: 1 }, dx: -1.1, dy: -0.2 },
      { id: 'taste', emoji: '🫖', n: '하늘 찻집 시식', x: '정거장 옆 노점에서 김이 오르는 잔을 권한다. “구름 위에서 익힌 차예요.”',
        btn: '☕ 한 모금 마신다', line: '향이 가볍고 오래 남았다. 발밑이 조금 가벼워진 기분이었다.', fx: { stress: -3, sense: 1 }, dx: -1.2, dy: 0.2 },
      { id: 'isles', emoji: '✨', n: '떠 있는 별조각', x: '난간 아래에서 별조각 하나가 천천히 떠올라 눈높이에 멈췄다.',
        btn: '✨ 손을 얹는다', line: '미지근했다. 조각은 잠깐 반짝이고는 다시 아래로 내려갔다.', fx: { sense: 1, faith: 1 }, dx: 0.9, dy: -0.1 }
    ]
  };
  var st = { steps: 0, ev: null, until: 0, t0: 0, cd: 0, el: null, timer: 0 };

  function css() {
    if ($('stCss')) return;
    var s = document.createElement('style');
    s.id = 'stCss';
    s.textContent =
      '.st-wrap{position:fixed;left:10px;right:10px;top:calc(120px + env(safe-area-inset-top));z-index:67;pointer-events:none;display:flex;justify-content:center;animation:stIn .28s cubic-bezier(.2,.9,.3,1.2)}' +
      '@keyframes stIn{from{opacity:0;transform:translateY(-8px)}to{opacity:1;transform:none}}' +
      '.st-card{pointer-events:auto;display:flex;align-items:center;gap:10px;max-width:360px;padding:9px 11px;border-radius:14px;background:linear-gradient(180deg,rgba(30,22,40,.96),rgba(16,11,22,.97));border:1px solid rgba(255,222,164,.34);box-shadow:0 10px 26px rgba(0,0,0,.45)}' +
      '.st-art{flex:0 0 auto;width:42px;height:42px;display:grid;place-items:center;border-radius:12px;background:radial-gradient(circle at 50% 40%,rgba(255,226,170,.28),rgba(255,226,170,.04));font-size:24px}' +
      '.st-tx{min-width:0;flex:1}' +
      '.st-tx b{display:block;font:700 12px/1.25 "Pretendard",system-ui,sans-serif;color:#ffe6b4}' +
      '.st-tx p{margin:2px 0 0;font:500 11px/1.5 "Pretendard",system-ui,sans-serif;color:#ddd2c0}' +
      '.st-btn{flex:0 0 auto;padding:8px 10px;border-radius:10px;border:1px solid rgba(255,222,164,.34);background:rgba(255,240,208,.14);color:#ffeec8;font:700 11px/1.3 "Pretendard",system-ui,sans-serif}' +
      '.talk-season{margin:0 0 2px;padding:6px 9px;border-radius:9px;background:rgba(255,246,222,.55);border:1px dashed rgba(160,124,70,.35);font-size:11px;line-height:1.5;color:#6b5636}';
    document.head.appendChild(s);
  }

  function hide() {
    if (st.timer) { clearTimeout(st.timer); st.timer = 0; }
    var el = $('stWrap');
    if (el && el.parentNode) el.parentNode.removeChild(el);
    st.el = null;
    st.ev = null;
  }
  function show(ev) {
    css();
    hide();
    var wrap = document.createElement('div');
    wrap.id = 'stWrap'; wrap.className = 'st-wrap';
    wrap.innerHTML = '<div class="st-card"><div class="st-art">' + ev.emoji + '</div>' +
      '<div class="st-tx"><b>' + ev.n + '</b><p>' + ev.x + '</p></div>' +
      '<button class="st-btn" id="stBtn">' + ev.btn + '</button></div>';
    document.body.appendChild(wrap);
    st.el = wrap; st.ev = ev; st.t0 = performance.now(); st.until = st.t0 + 6500;
    st.timer = setTimeout(function () { hide(); }, 6800);
    var b = $('stBtn');
    if (b) b.onclick = function () {
      sfx('ok');
      try { if (ev.fx) RG.applyFx(ev.fx); } catch (e) {}
      try { RG.toast(ev.line); } catch (e) {}
      try { RG.save && RG.save(); } catch (e) {}
      st.until = performance.now() + 2200;
      hide();
    };
  }

  function tick(dt, moving) {
    if (!moving || !S()) return;
    if (busy()) return;
    if (st.ev && performance.now() < st.until) return;
    if (performance.now() < st.cd) return;
    var step = Math.min(3, (dt || 0.016) * 4.6);
    st.steps += step;
    if (st.steps < 13) return;
    st.steps = 0;
    st.cd = performance.now() + 9000;
    var s = S();
    if (!s.village) s.village = {};
    if (!s.village.streetMonth) s.village.streetMonth = {};
    var t = townId();
    var used = s.village.streetMonth[t];
    if (used === monthKey()) return;
    if (Math.random() > 0.55) return;
    s.village.streetMonth[t] = monthKey();
    var pool = EVENTS[t] || EVENTS.byeolbit;
    show(pool[Math.floor(Math.random() * pool.length)]);
  }

  /* 캔버스 위 — 이벤트 그림자와 다가온 친구 */
  function drawOn() {
    var cv = $('townCanvas');
    if (!cv) return;
    var t = null;
    try { t = (window.RG_VILLAGE && RG_VILLAGE.state) ? RG_VILLAGE.state() : null; } catch (e) {}
    var g = cv.getContext('2d');
    if (!g || !t) return;
    var W = cv.width / (Math.min(2, window.devicePixelRatio || 1));
    var H = cv.height / (Math.min(2, window.devicePixelRatio || 1));
    drawAir(g, W, H, performance.now());
    if (!st.ev || performance.now() > st.until) return;
    var ts = t.ts || 32, ox = t.ox || 0, oy = t.oy || 0;
    var ev = st.ev;
    var ph = (performance.now() - st.t0) / 1000;
    var ex = ox + (t.px + 0.5 + (ev.dx || 1.1)) * ts;
    var ey = oy + (t.py + 1 + (ev.dy || 0.3)) * ts;
    g.save();
    g.globalAlpha = 0.95;
    g.font = Math.round(ts * 0.85) + 'px "Pretendard",Apple Color Emoji,system-ui,sans-serif';
    g.textAlign = 'center';
    var bob = Math.abs(Math.sin(ph * 2.2)) * ts * 0.22;
    g.fillText(ev.emoji, ex, ey - bob);
    g.restore();
  }

  /* 계절 인사 — 대화창 위에 한 줄 (마을 공기와 같은 색) */
  var SEASON_LINE = {
    byeolbit: { '봄': '🍃 광장에 꽃등이 올라왔습니다. 바람에 꽃잎이 섞여 있네요.', '여름': '☀️ 돌바닥이 데워져 있습니다. 그늘로 붙으세요.', '가을': '🍂 수확제 준비로 거리가 분주합니다.', '겨울': '❄️ 눈이 내립니다. 성문 쪽에서 종소리가 납니다.' },
    port: { '봄': '🍃 바다 바람에 꽃잎이 섞여 옵니다.', '여름': '☀️ 부두가 뜨겁습니다. 물을 챙기세요.', '가을': '🍂 그물에 낙엽이 걸립니다. 철이 갔네요.', '겨울': '❄️ 겨울 바다는 빛이 짧습니다.' },
    onsen: { '봄': '🍃 산에 꽃이 피어 김이 더 짙어 보입니다.', '여름': '☀️ 물이 조금 뜨겁습니다. 발부터 넣으세요.', '가을': '🍂 낙엽이 탕가에 떠 있습니다.', '겨울': '❄️ 눈 내리는 노천탕이 제일 조용합니다.' },
    desert: { '봄': '🍃 모래에 꽃씨 냄새가 돕니다. 드문 일이죠.', '여름': '☀️ 한낮 모래는 밟지 마세요. 신발이 녹습니다.', '가을': '🍂 밤에 식는 속도가 빨라졌습니다.', '겨울': '❄️ 사막의 겨울은 서늘해서 걷기 좋습니다.' },
    sky: { '봄': '🍃 구름 사이로 꽃잎이 올라옵니다.', '여름': '☀️ 구름 위 여름은 볕이 가깝습니다.', '가을': '🍂 바람이 바뀌었습니다. 비행선이 이른 출발을 하네요.', '겨울': '❄️ 겨울 하늘은 별이 가깝습니다.' }
  };
  function seasonLine() {
    var t = townId();
    var m = (S() && S().month) || 4;
    var sn = (m === 12 || m <= 2) ? '겨울' : (m <= 5 ? '봄' : (m <= 8 ? '여름' : '가을'));
    var row = SEASON_LINE[t] || SEASON_LINE.byeolbit;
    return row[sn] || '';
  }

  window.RG_STREET = {
    tick: tick, drawOn: drawOn, seasonLine: seasonLine, season: seasonOf,
    events: EVENTS,
    state: function () { return { ev: st.ev ? st.ev.id : '', until: Math.round(st.until), steps: +st.steps.toFixed(1) }; },
    force: function (id) {
      var pool = EVENTS[townId()] || EVENTS.byeolbit;
      var ev = pool.filter(function (e) { return e.id === id; })[0] || pool[0];
      show(ev); return true;
    },
    hide: hide
  };
})();
