/* ================= 여왕이 되는 시간 — life.js =================
   마을 생활 콘텐츠: 낚시 · 텃밭/꽃밭 · 뒷산 산책 · 해변 · 온천
   - 화면을 덮는 모달 대신, 맵 위에서 딸이 직접 하는 모습 + 하단 컴팩트 바
   - 물고기·작물은 마을마다 다르고, 타지에서 팔면 시세 차익(교역)
   ================================================================ */
(function () {
  'use strict';
  function S() { try { return window.RG && RG.S; } catch (e) { return null; } }
  function $(x) { return document.getElementById(x); }
  function toast(t) { try { RG.toast(t); } catch (e) {} }
  function sfx(k) { try { window.RG_AUDIO ? RG_AUDIO.sfx(k) : (RG.sfx && RG.sfx[k] && RG.sfx[k]()); } catch (e) {} }
  function town() { try { return RG_TOWN.id(); } catch (e) { return 'byeolbit'; } }
  function tstate() { try { return RG_VILLAGE.state(); } catch (e) { return null; } }

  function ensure(place) {
    var s = S(); if (!s) return null;
    if (!s.village) s.village = {};
    var v = s.village;
    if (!v.life || typeof v.life !== 'object') v.life = {};
    var L = v.life;
    if (!L.fish || typeof L.fish !== 'object') L.fish = {};
    if (!L.produce || typeof L.produce !== 'object') L.produce = {};
    if (!Array.isArray(L.plots)) L.plots = [null, null, null, null, null, null];
    if (typeof L.hikes !== 'number') L.hikes = 0;
    if (typeof L.hikeMonth !== 'string') L.hikeMonth = '';
    if (!L.plotsBy) L.plotsBy = {};
    if (!L.plotsBy[town()]) L.plotsBy[town()] = [null, null, null, null, null, null];
    return place === 'local' ? L.plotsBy[town()] : null || L;
  }
  function plots(place) {
    var L = ensure(), s = S(); if (!L || !s) return [];
    if (place === 'local') {
      var t = town();
      if (!L.plotsBy) L.plotsBy = {};
      if (!L.plotsBy[t]) L.plotsBy[t] = [null, null, null, null, null, null];
      return L.plotsBy[t];
    }
    return L.plots;
  }

  /* ---------------- 물고기 · 작물 ---------------- */
  var FISH = {
    byeolbit: [
      { id: 'trout', n: '무지개 송어', ico: '🐟', price: 34, w: 30, size: '작다', town: 'byeolbit' },
      { id: 'carp', n: '은빛 잉어', ico: '🐠', price: 58, w: 22, size: '제법 크다', town: 'byeolbit' },
      { id: 'eel', n: '별빛 장어', ico: '🐍', price: 88, w: 12, size: '미끌미끌하다', town: 'byeolbit' },
      { id: 'gold', n: '황금잉어', ico: '✨', price: 260, w: 3, size: '빛난다', town: 'byeolbit' }
    ],
    port: [
      { id: 'bream', n: '은빛 참돔', ico: '🐟', price: 62, w: 28, size: '손맛이 좋다', town: 'port' },
      { id: 'squid', n: '별빛 오징어', ico: '🦑', price: 48, w: 24, size: '미끄럽다', town: 'port' },
      { id: 'tuna', n: '푸른 참치', ico: '🐟', price: 168, w: 9, size: '무겁다', town: 'port' },
      { id: 'pearl', n: '진주조개', ico: '🦪', price: 240, w: 4, size: '단단히 닫혀 있다', town: 'port' }
    ],
    sea: [
      { id: 'tuna', n: '푸른 참치', ico: '🐟', price: 168, w: 22, size: '무겁다', town: 'port' },
      { id: 'sword', n: '돛새치', ico: '🐟', price: 300, w: 10, size: '날렵하다', town: 'port' },
      { id: 'deep', n: '심해 등불어', ico: '🪔', price: 380, w: 6, size: '빛을 낸다', town: 'port' },
      { id: 'goldpearl', n: '황금 진주', ico: '🟡', price: 480, w: 3, size: '눈이 부시다', town: 'port' }
    ],
    onsen: [
      { id: 'masu', n: '산천어', ico: '🐟', price: 58, w: 26, size: '차갑다', town: 'onsen' },
      { id: 'ayu', n: '은어', ico: '🐠', price: 76, w: 20, size: '향긋하다', town: 'onsen' },
      { id: 'salamander', n: '황금도롱뇽', ico: '🦎', price: 300, w: 5, size: '따뜻하다', town: 'onsen' },
      { id: 'koi', n: '안개 잉어', ico: '✨', price: 180, w: 8, size: '흐릿하다', town: 'onsen' }
    ],
    desert: [
      { id: 'lungfish', n: '모래 폐어', ico: '🐟', price: 84, w: 24, size: '진흙 냄새가 난다', town: 'desert' },
      { id: 'cichlid', n: '오아시스 시클리드', ico: '🐠', price: 112, w: 18, size: '비늘이 금빛이다', town: 'desert' },
      { id: 'sunglass', n: '유리눈 물고기', ico: '🐡', price: 260, w: 7, size: '투명하다', town: 'desert' },
      { id: 'sunscale', n: '태양비늘 잉어', ico: '🌟', price: 340, w: 4, size: '손을 데일 듯하다', town: 'desert' }
    ],
    sky: [
      { id: 'cloudkoi', n: '구름 잉어', ico: '🐟', price: 120, w: 22, size: '물보다 구름을 헤엄친다', town: 'sky' },
      { id: 'starfry', n: '별빛 치어', ico: '🐠', price: 168, w: 15, size: '반짝인다', town: 'sky' },
      { id: 'mistlamp', n: '안개 등불어', ico: '🪔', price: 300, w: 6, size: '은은히 빛난다', town: 'sky' },
      { id: 'aurora', n: '오로라 치어', ico: '🌈', price: 430, w: 3, size: '눈이 부시다', town: 'sky' }
    ]
  };
  var CROPS = {
    radish: { n: '무', ico: '🥕', kind: 'veg', seed: 18, price: 42, days: 1, town: 'byeolbit' },
    pumpkin: { n: '호박', ico: '🎃', kind: 'veg', seed: 30, price: 76, days: 2, town: 'byeolbit' },
    tomato: { n: '토마토', ico: '🍅', kind: 'veg', seed: 24, price: 58, days: 1, town: 'byeolbit' },
    tulip: { n: '별빛 튤립', ico: '🌷', kind: 'flower', seed: 26, price: 64, days: 1, town: 'byeolbit' },
    rose: { n: '장미', ico: '🌹', kind: 'flower', seed: 34, price: 82, days: 2, town: 'byeolbit' },
    lavender: { n: '라벤더', ico: '💜', kind: 'flower', seed: 30, price: 72, days: 1, town: 'byeolbit' },
    lily: { n: '은방울꽃', ico: '🌸', kind: 'flower', seed: 40, price: 98, days: 2, town: 'byeolbit' },
    citrus: { n: '바다 감귤', ico: '🍊', kind: 'veg', seed: 34, price: 88, days: 2, town: 'port' },
    searose: { n: '산호 장미', ico: '🌺', kind: 'flower', seed: 38, price: 96, days: 2, town: 'port' },
    coral: { n: '산호초', ico: '🪸', kind: 'flower', seed: 44, price: 120, days: 2, town: 'port' },
    camellia: { n: '동백', ico: '🌺', kind: 'flower', seed: 36, price: 92, days: 2, town: 'onsen' },
    ginseng: { n: '산삼', ico: '🌿', kind: 'veg', seed: 60, price: 180, days: 3, town: 'onsen' },
    yuja: { n: '유자', ico: '🍋', kind: 'veg', seed: 32, price: 84, days: 2, town: 'onsen' },
    bamboo: { n: '죽순', ico: '🎍', kind: 'veg', seed: 28, price: 70, days: 1, town: 'onsen' },
    dates: { n: '대추야자', ico: '🌴', kind: 'veg', seed: 30, price: 78, days: 2, town: 'desert' },
    cactusfig: { n: '선인장 열매', ico: '🌵', kind: 'veg', seed: 34, price: 92, days: 2, town: 'desert' },
    desertrose: { n: '사막 장미', ico: '🌺', kind: 'flower', seed: 42, price: 116, days: 2, town: 'desert' },
    sunflower: { n: '태양꽃', ico: '🌻', kind: 'flower', seed: 40, price: 104, days: 2, town: 'desert' },
    cloudberry: { n: '구름 열매', ico: '🫐', kind: 'veg', seed: 38, price: 104, days: 2, town: 'sky' },
    starwheat: { n: '별밀', ico: '🌾', kind: 'veg', seed: 44, price: 128, days: 3, town: 'sky' },
    moonflower: { n: '달빛꽃', ico: '🌸', kind: 'flower', seed: 46, price: 132, days: 2, town: 'sky' },
    skyorchid: { n: '하늘 난초', ico: '🪻', kind: 'flower', seed: 52, price: 150, days: 3, town: 'sky' }
  };
  function fishTable(place) {
    var t = town();
    if (place === 'sea' || (t === 'sea')) return FISH.sea;
    if (place === 'oasis') return FISH.desert;
    if (place === 'sky') return FISH.sky;
    return FISH[t] || FISH.byeolbit;
  }
  function cropList(place) {
    var t = town();
    return Object.keys(CROPS).filter(function (k) { return CROPS[k].town === t; });
  }
  function sellOf(id, base) {
    try { return RG_TOWN.sellPrice(id, base); } catch (e) { return base; }
  }

  /* ---------------- 생활 바 (하단 컴팩트) ---------------- */
  var BAR = null;
  function css() {
    if ($('life2css')) return;
    var st = document.createElement('style');
    st.id = 'life2css';
    st.textContent =
      '.life2{position:relative;z-index:5;display:flex;flex-direction:column;gap:5px;padding:6px 8px 8px;border-radius:12px;background:linear-gradient(180deg,rgba(22,16,30,.94),rgba(12,9,18,.97));border:1px solid rgba(255,220,160,.26);box-shadow:0 -6px 18px rgba(0,0,0,.4);backdrop-filter:blur(3px)}' +
      '.life2 .l2-top{display:flex;align-items:center;gap:7px;font:700 12.5px "Pretendard",system-ui,sans-serif;color:#ffe9bc}' +
      '.life2 .l2-top .l2-x{margin-left:auto;border:none;background:rgba(255,220,160,.12);color:#ffe9bc;border-radius:8px;padding:4px 8px;font:600 11px "Pretendard",sans-serif}' +
      '.life2 .l2-note{font:500 11px "Pretendard",system-ui,sans-serif;color:#c9bcd4;line-height:1.45;margin:0}' +
      '.life2 .l2-bar{position:relative;height:14px;border-radius:7px;background:rgba(120,96,60,.35);overflow:hidden;border:1px solid rgba(180,140,80,.4)}' +
      '.life2 .l2-zone{position:absolute;top:0;bottom:0;background:linear-gradient(180deg,#b6f08a,#4fae45);opacity:.9}' +
      '.life2 .l2-mark{position:absolute;top:-3px;bottom:-3px;width:4px;border-radius:2px;background:#fff2c8;box-shadow:0 0 7px rgba(255,240,180,.9);left:0}' +
      '.life2 .l2-btns{display:flex;gap:6px}' +
      '.life2 button.l2b{flex:1;padding:8px 6px;border-radius:9px;border:1px solid rgba(255,220,160,.3);background:rgba(255,214,140,.12);color:#ffe9bc;font:600 11.5px "Pretendard",system-ui,sans-serif;cursor:pointer;white-space:nowrap}' +
      '.life2 button.l2b.main{background:linear-gradient(180deg,#ffe2a8,#e8b45f);color:#3a2410;border-color:#b98a42}' +
      '.life2 .l2-tries{display:flex;gap:5px;margin-left:auto}' +
      '.life2 .l2-tries i{width:7px;height:7px;border-radius:50%;background:#5b4b6a;display:inline-block}' +
      '.life2 .l2-tries i.on{background:#ffd98a;box-shadow:0 0 6px rgba(255,220,140,.8)}' +
      '.life2 .l2-seeds{display:flex;gap:5px;overflow-x:auto;padding-bottom:2px}' +
      '.life2 .l2-seeds button{flex:0 0 auto;padding:6px 9px;border-radius:8px;border:1px solid rgba(255,220,160,.26);background:rgba(255,255,255,.08);color:#ffe9bc;font:600 11px "Pretendard",sans-serif}' +
      '.town-layer.life-on .town-log,.town-layer.life-on .town-interact,.town-layer.life-on .town-foot{display:none}' +
      '.town-layer.life-on .town-wrap{flex:1 1 auto;min-height:0}' +
      /* 낚시 */
      '.life2 .l2-water{position:relative;height:46px;border-radius:10px;overflow:hidden;background:linear-gradient(180deg,#123a52,#0b2434);border:1px solid rgba(120,190,220,.3)}' +
      '.life2 .l2-water::after{content:"";position:absolute;left:0;right:0;top:14px;height:2px;background:rgba(150,220,240,.25)}' +
      '.life2 .l2-bob{position:absolute;left:50%;top:16px;transform:translateX(-50%);font-size:18px;filter:drop-shadow(0 2px 2px rgba(0,0,0,.5))}' +
      '.life2 .l2-hint{color:#ffe9a8}' +
      '.life2 .l2-alert{color:#ffb0a0;font-weight:800;animation:l2pulse .5s ease-in-out infinite alternate}' +
      '@keyframes l2pulse{from{opacity:.65}to{opacity:1}}' +
      '.life2 .l2-timeout{height:9px;border-radius:5px;background:rgba(120,60,50,.5);overflow:hidden;border:1px solid rgba(255,150,120,.5)}' +
      '.life2 .l2-timeout b{display:block;height:100%;background:linear-gradient(90deg,#ffb36a,#ff6a4a)}' +
      '.life2 .l2-tensionbar{position:relative;height:18px;border-radius:9px;background:linear-gradient(90deg,#3a2a18,#4a3520);border:1px solid rgba(180,140,80,.45);overflow:hidden}' +
      '.life2 .l2-tensionbar .l2-good{position:absolute;left:34%;width:34%;top:0;bottom:0;background:rgba(120,220,120,.30);border-left:1px solid rgba(150,240,150,.7);border-right:1px solid rgba(150,240,150,.7)}' +
      '.life2 .l2-tensionbar i{position:absolute;top:-2px;bottom:-2px;width:6px;margin-left:-3px;border-radius:3px;background:#fff2c8;box-shadow:0 0 8px rgba(255,240,180,.9)}' +
      '.life2 .l2-progress{height:9px;border-radius:5px;background:rgba(60,80,60,.55);overflow:hidden;border:1px solid rgba(120,180,120,.4)}' +
      '.life2 .l2-progress b{display:block;height:100%;width:0;background:linear-gradient(90deg,#8fe07a,#4cae42)}' +
      '.life2 button.l2b.big{padding:11px 8px;font-size:12.5px}' +
      '.life2 button.l2b.on{background:linear-gradient(180deg,#fff0c0,#e8b45f);color:#3a2410}' +
      /* 텃밭 */
      '.life2 .l2-plots{display:flex;gap:5px}' +
      '.life2 .l2-plots .pl{flex:1;height:30px;border-radius:8px;display:flex;align-items:center;justify-content:center;position:relative;font-size:15px;background:rgba(70,50,32,.6);border:1px solid rgba(150,110,70,.5)}' +
      '.life2 .l2-plots .pl.empty{color:#6d5a44}' +
      '.life2 .l2-plots .pl.good{border-color:#9ad07a;box-shadow:inset 0 0 8px rgba(120,210,110,.35)}' +
      '.life2 .l2-plots .pl.gold{border-color:#ffd166;box-shadow:inset 0 0 10px rgba(255,210,110,.55)}' +
      '.life2 .l2-plots .pl.dirt{background:rgba(58,44,30,.85)}' +
      '.life2 .l2-plots .pl i{position:absolute;font-size:9px;font-style:normal}' +
      '.life2 .l2-plots .pl i.w{left:1px;top:0}' +
      '.life2 .l2-plots .pl i.b{right:1px;bottom:0}';
    document.head.appendChild(st);
  }
  function bar() {
    css();
    var layer = $('townLayer');
    /* 방(실내) 안에서 생활을 열면(수산시장 그물 정리·온천장 목욕 등) 마을 지도로 나와서 진행한다.
       숨은 마을 레이어 안에 바가 생겨 '아무 일도 안 일어나고' 모드만 잡히는 것을 막는다. */
    if (!layer || layer.hidden) {
      try { if (window.RG_IN && RG_IN.isOpen && RG_IN.isOpen()) RG_IN.close(); } catch (e0) {}
      layer = $('townLayer');
    }
    if (!layer || layer.hidden) {
      /* 마을 지도가 없으면 생활 무대도 없다 — 모드를 남기지 않고 안내만 한다 */
      LIFE.mode = ''; LIFE.phase = '';
      toast('마을에 나가서 이용할 수 있습니다');
      return null;
    }
    if (!BAR) {
      BAR = document.createElement('div');
      BAR.id = 'lifeBar'; BAR.className = 'life2';
      if (layer) layer.appendChild(BAR);
    }
    if (layer) layer.classList.add('life-on');
    BAR.hidden = false;
    return BAR;
  }
  function hideBar() {
    var layer = $('townLayer');
    if (layer) layer.classList.remove('life-on');
    if (BAR) { BAR.hidden = true; BAR.innerHTML = ''; }
  }
  function setBar(html, binds) {
    var b = bar();
    if (!b) return;
    b.innerHTML = html;
    b.querySelectorAll('[data-l2]').forEach(function (el) {
      el.onclick = function () {
        var a = el.getAttribute('data-l2');
        sfx('click');
        if (binds && binds[a]) binds[a]();
      };
    });
  }
  /* 이 파일 안에서만 쓰는 달 표기 (마을별 1회 제한 기록용) */
  function monthKey() { var s = S(); return s ? ('y' + s.age + 'm' + s.month) : ''; }

  /* 예약된 setTimeout은 닫을 때 한 번에 정리한다 */
  var timers = [];
  function later(fn, ms) {
    var id = setTimeout(function () {
      var i = timers.indexOf(id); if (i >= 0) timers.splice(i, 1);
      fn();
    }, ms);
    timers.push(id);
    return id;
  }
  function clearTimers() {
    for (var i = 0; i < timers.length; i++) clearTimeout(timers[i]);
    timers = [];
  }

  /* 낚시 릴 버튼에 붙인 리스너(창 pointerup 포함)를 다음 그리기·닫기 때 걷어낸다 */
  var reelOff = null;
  function close() {
    /* 어떤 단계에서 닫아도 반드시 .town-layer.life-on 을 풀고 방향키를 돌려준다.
       (예전 코드는 없는 stopTick() 을 불러 close 가 그 자리에서 멈췄다) */
    try { stopBite(); } catch (e0) {}
    try { stopFight(); } catch (e1) {}
    try { clearTimers(); } catch (e2) {}
    try { if (reelOff) { reelOff(); reelOff = null; } } catch (e3) {}
    LIFE.mode = ''; LIFE.phase = '';
    LIFE.hold = false; LIFE.fish = null; LIFE.zone = null;
    try { hideBar(); } catch (e4) {}
    try { RG.save && RG.save(); } catch (e) {}
  }
  window.addEventListener('RG_LIFE_CLOSED', function () { close(); });

  /* ---------------- 생활 상태 ---------------- */
  var LIFE = { mode: '', phase: '', t0: 0, spot: null, tries: 0, got: [], bob: 0, pullT: 0, fish: null, water: 0, seed: '' };

  /* 스팟: 마을별 낚시·밭·산길 좌표 */
  var SPOT = {
    byeolbit: { fish: { x: 34.5, y: 5.3, dir: 'down', bob: { x: 34.7, y: 3.3 } }, plots: { x: 2, y: 23, w: 6 }, stand: { x: 4.5, y: 25.2 },
      hike: [[4, 12], [4, 11], [3, 10], [3, 9], [2, 8], [2, 7], [3, 6], [3, 5], [3, 4]] },
    port: { fish: { x: 28, y: 24.2, dir: 'down', bob: { x: 28, y: 26.6 } }, plots: { x: 2, y: 13, w: 6 }, stand: { x: 4.5, y: 15.0 },
      beach: { x: 12, y: 17 } },
    onsen: { fish: { x: 10.4, y: 18.4, dir: 'down', bob: { x: 8.6, y: 20.2 } }, plots: { x: 32, y: 11, w: 6 }, stand: { x: 34.5, y: 13.0 },
      bath: { x: 10.2, y: 19.6 } },
    desert: { fish: { x: 8.6, y: 21.4, dir: 'down', bob: { x: 9.2, y: 22.4 } }, plots: { x: 2, y: 20, w: 6 }, stand: { x: 4.4, y: 21.8 } },
    sky: { fish: { x: 17.4, y: 18.0, dir: 'down', bob: { x: 18.0, y: 19.2 } }, plots: { x: 14, y: 19, w: 6 }, stand: { x: 16.4, y: 20.6 } },
    island: { fish: { x: 21, y: 32.4, dir: 'down', bob: { x: 21, y: 34.6 } }, plots: { x: 2, y: 20, w: 6 }, stand: { x: 4.4, y: 21.8 } },
    sea: { fish: { x: 13, y: 16, dir: 'down', bob: { x: 13, y: 17 } }, plots: { x: 2, y: 10, w: 6 }, stand: { x: 4.4, y: 11.8 } }
  };
  function spotOf() { return SPOT[town()] || SPOT.byeolbit; }

  /* 생활 무대 보장 — 실내(방)에 있으면 마을로 나온 뒤 물가·밭 좌표에 세운다 */
  function stage() {
    var layer = $('townLayer');
    if (layer && !layer.hidden) return true;
    try { if (window.RG_IN && RG_IN.isOpen && RG_IN.isOpen()) RG_IN.close(); } catch (e0) {}
    layer = $('townLayer');
    if (layer && !layer.hidden) return true;
    toast('마을에 나가서 이용할 수 있습니다');
    return false;
  }

  /* ---------------- 낚시 ---------------- */
  function fish(place) {
    var L = ensure(), s = S(); if (!L || !s) return;
    if (!stage()) return;
    LIFE.mode = 'fish'; LIFE.phase = 'cast'; LIFE.t0 = performance.now(); LIFE.tries = 3; LIFE.got = []; LIFE.place = place || town();
    LIFE.fish = null; LIFE.tension = 0.42; LIFE.prog = 0; LIFE.hold = false; LIFE.lowT = 0;
    var sp = spotOf().fish, t = tstate();
    if (t) { t.held = null; t.path = []; t.px = sp.x; t.py = sp.y; t.dir = sp.dir; t.face = 1; }
    sfx('ok');
    drawFishBar('cast');
    later(function () { if (LIFE.mode === 'fish' && LIFE.phase === 'cast') startBite(); }, 720);
    try { if (RG.bgmScene) RG.bgmScene('village'); } catch (e) {}
  }
  /* ---------------- 낚시: 입질 → 챌질 → 릴 장력 싸움 ---------------- */
  function pickFish() {
    var tbl = fishTable(LIFE.place), pool = [], total = 0;
    tbl.forEach(function (f) { total += f.w; for (var i = 0; i < f.w; i++) pool.push(f); });
    return pool[Math.floor(Math.random() * pool.length)];
  }
  function startBite() {
    LIFE.phase = 'bite';
    LIFE.biteAt = performance.now() + 900 + Math.random() * 2300;
    LIFE.windowMs = 760;
    drawFishBar('bite');
    tickBite();
  }
  var biteRaf = 0;
  function tickBite() {
    if (biteRaf) return;
    function step(now) {
      if (LIFE.mode !== 'fish' || LIFE.phase !== 'bite') { biteRaf = 0; return; }
      var bt = $('l2bite');
      if (bt) {
        var wob = Math.sin(now / 140) * 2;
        bt.style.transform = 'translateY(' + wob.toFixed(1) + 'px)';
      }
      if (now >= LIFE.biteAt) {
        LIFE.phase = 'hooked';
        LIFE.hookUntil = now + LIFE.windowMs;
        drawFishBar('hook');
        biteRaf = requestAnimationFrame(function loop2(n2) {
          if (LIFE.mode !== 'fish' || LIFE.phase !== 'hooked') { biteRaf = 0; return; }
          var el = $('l2hookbar');
          if (el) el.style.width = Math.max(0, 100 * (LIFE.hookUntil - n2) / LIFE.windowMs).toFixed(1) + '%';
          if (n2 > LIFE.hookUntil) {
            biteRaf = 0;
            freezeFish();
            toast('입질을 놓쳤다… 찌만 둥실 떠 있다');
            LIFE.tries--;
            endTryOrNext();
            return;
          }
          biteRaf = requestAnimationFrame(loop2);
        });
        return;
      }
      biteRaf = requestAnimationFrame(step);
    }
    biteRaf = requestAnimationFrame(step);
  }
  function stopBite() { if (biteRaf) { cancelAnimationFrame(biteRaf); biteRaf = 0; } }
  function freezeFish() { LIFE.phase = 'waitagain'; }
  function endTryOrNext() {
    try { RG.save && RG.save(); } catch (e) {}
    if (LIFE.tries <= 0) { later(function () { if (LIFE.mode === 'fish') { LIFE.phase = 'done'; drawFishBar('done'); } }, 420); }
    else later(function () {
      if (LIFE.mode !== 'fish') return;
      LIFE.phase = 'cast'; drawFishBar('cast');
      later(function () { if (LIFE.mode === 'fish' && LIFE.phase === 'cast') startBite(); }, 620);
    }, 460);
  }
  function hook() {
    if (LIFE.phase !== 'hooked') return;
    stopBite();
    var f = pickFish();
    LIFE.fish = f;
    LIFE.res = Math.max(0.45, Math.min(1.3, (f.price || 40) / 190 + 0.35));
    LIFE.phase = 'fight';
    LIFE.tension = 0.45; LIFE.prog = 0; LIFE.lowT = 0; LIFE.hold = false;
    sfx('ok');
    drawFishBar('fight');
    startFight();
  }
  var fightRaf = 0, fightLast = 0;
  function startFight() {
    if (fightRaf) return;
    fightLast = performance.now();
    function step(now) {
      if (LIFE.mode !== 'fish' || LIFE.phase !== 'fight') { fightRaf = 0; return; }
      var dt = Math.min(0.05, (now - fightLast) / 1000 || 0.016); fightLast = now;
      var tsec = (now - LIFE.t0) / 1000;
      /* 물고기 저항: 기본 저항 + 주기적 파동 + 이따금 튀는 힘 */
      var wave = Math.sin(tsec * (2.2 + LIFE.res * 1.7)) * 0.5 + Math.sin(tsec * 5.3) * 0.2;
      var kick = (Math.sin(tsec * 0.9 + 1.3) > 0.93) ? 0.55 : 0;
      var pull = 0.30 * LIFE.res + wave * 0.16 * LIFE.res + kick * LIFE.res;
      if (LIFE.hold) { LIFE.tension += (0.62 - pull) * dt; LIFE.prog += (0.20 + 0.22 * (1 - Math.abs(LIFE.tension - 0.55))) * dt; }
      else { LIFE.tension -= (0.34 + pull * 0.5) * dt; LIFE.prog -= 0.028 * dt; }
      LIFE.tension = Math.max(0, Math.min(1.2, LIFE.tension));
      LIFE.prog = Math.max(0, Math.min(1, LIFE.prog));
      if (LIFE.tension < 0.12) LIFE.lowT += dt; else LIFE.lowT = 0;
      var el = $('l2tension'), bar = $('l2prog');
      if (bar) bar.style.width = (LIFE.prog * 100).toFixed(1) + '%';
      if (el) {
        el.style.left = Math.min(100, LIFE.tension * 100) + '%';
        el.style.background = LIFE.tension > 0.9 ? '#ff8a6a' : (LIFE.tension < 0.16 ? '#7fb8ff' : '#fff2c8');
      }
      if (LIFE.tension >= 1.05) { fightRaf = 0; return failFish('줄이 팽팽하다… 결국 끊어졌다'); }
      if (LIFE.lowT > 1.25) { fightRaf = 0; return failFish('줄이 늘어졌다… 물고기가 빠져나갔다'); }
      if (LIFE.prog >= 1) { fightRaf = 0; return landFish(); }
      fightRaf = requestAnimationFrame(step);
    }
    fightRaf = requestAnimationFrame(step);
  }
  function stopFight() { if (fightRaf) { cancelAnimationFrame(fightRaf); fightRaf = 0; } }
  function failFish(msg) {
    stopFight();
    sfx('click');
    toast('🎣 ' + msg);
    LIFE.tries--;
    LIFE.phase = 'waitagain';
    endTryOrNext();
  }
  function landFish() {
    stopFight();
    var f2 = LIFE.fish;
    LIFE.got.push(f2);
    ensure().fish[f2.id] = (ensure().fish[f2.id] || 0) + 1;
    sfx(f2.price >= 120 ? 'fanfare' : 'coin');
    toast(f2.ico + ' ' + f2.n + '을(를) 낚았다! (' + f2.size + ')');
    try { if (RG_ALBUM && f2.price >= 150) RG_ALBUM.add('🐟', '큰 물고기', '물 위로 튀어 오른 것은 생각보다 무거웠다. 손아귀에 남은 비늘을 오래 들여다보았다.'); } catch (e) {}
    LIFE.phase = 'waitagain';
    endTryOrNext();
  }
  function drawFishBar(phase) {
    var tries = LIFE.tries;
    var dots = '';
    for (var i = 0; i < 3; i++) dots += '<i class="' + (i < tries ? 'on' : '') + '"></i>';
    var title = (LIFE.place === 'sea' ? '뱃전 낚시' :
      (LIFE.place === 'island' || town() === 'island' ? '산호섬 백사장 낚시' :
      (town() === 'port' ? '부두 낚시' : (town() === 'onsen' ? '계곡 낚시' : '연못 낚시'))));
    var html = '<div class="l2-top">🎣 ' + title + '<span class="l2-tries">' + dots + '</span><button class="l2-x" data-l2="stop">그만</button></div>';
    if (phase === 'cast') {
      html += '<p class="l2-note">낚싯대를 휘둘러 물 위로 던집니다… 찌가 떨리다 멈추면 입질입니다.</p>' +
        '<div class="l2-water"><b class="l2-bob" id="l2bite">🎣</b></div>' +
        '<div class="l2-btns"><button class="l2b main" disabled>던지는 중…</button></div>';
    } else if (phase === 'bite') {
      html += '<p class="l2-note">찌가 둥실 떠 있습니다. <b class="l2-hint">입질이 오면 화면이 붉어지고 챌질 버튼이 열립니다.</b></p>' +
        '<div class="l2-water"><b class="l2-bob" id="l2bite">🎣</b></div>' +
        '<div class="l2-btns"><button class="l2b main" disabled>기다리는 중…</button><button class="l2b" data-l2="stop">그만두기</button></div>';
    } else if (phase === 'hook') {
      html += '<p class="l2-note l2-alert">입질! 지금 챌질하세요!</p>' +
        '<div class="l2-timeout"><b id="l2hookbar" style="width:100%"></b></div>' +
        '<div class="l2-btns"><button class="l2b main big" data-l2="hook">🎣 챌질!</button></div>';
    } else if (phase === 'fight') {
      var fn = LIFE.fish || {};
      html += '<p class="l2-note"><b class="l2-hint">' + (fn.ico || '🐟') + ' ' + (fn.n || '물고기') + '</b> · 릴을 감아 장력을 초록 구간에 유지하세요. 너무 세게 감으면 줄이 끊어집니다.</p>' +
        '<div class="l2-tensionbar"><b class="l2-good"></b><i id="l2tension"></i></div>' +
        '<div class="l2-progress"><b id="l2prog"></b></div>' +
        '<div class="l2-btns"><button class="l2b main big" id="l2reel">🌀 릴 감기 (누르고 있기)</button></div>';
    } else if (phase === 'waitagain') {
      html += '<p class="l2-note">다음 입질을 기다립니다…</p><div class="l2-btns"><button class="l2b" disabled>잠시 후…</button></div>';
    } else if (phase === 'done') {
      html += '<p class="l2-note">' + (LIFE.got.length ? '낚시를 마쳤습니다. 잡은 물고기는 팬트리에서 팔거나 선물할 수 있어요.' : '오늘은 입질이 없었습니다. 다음에 다시 와 보세요.') + '</p>';
      if (LIFE.got.length) {
        html += '<div class="l2-seeds">' + LIFE.got.map(function (g) { return '<button disabled>' + g.ico + ' ' + g.n + ' · ' + sellOf(g.id, g.price) + 'G</button>'; }).join('') + '</div>';
      }
      html += '<div class="l2-btns"><button class="l2b" data-l2="pantry">🎒 수확물 보기</button><button class="l2b main" data-l2="exit">닫기</button></div>';
    }
    setBar(html, {
      hook: function () { hook(); },
      pull: function () { hook(); },
      stop: function () {
        /* 이미 끝난 화면에서 한 번 더 누르면 그대로 닫는다 */
        if (LIFE.phase === 'done' || LIFE.phase === 'waitagain') { close(); return; }
        stopBite(); stopFight(); clearTimers(); LIFE.phase = 'done'; drawFishBar('done');
      },
      pantry: function () { close(); pantry(); },
      exit: function () { close(); }
    });
    var reel = $('l2reel');
    if (reel) {
      if (reelOff) { try { reelOff(); } catch (eR0) {} reelOff = null; }
      var down = function (e) { if (e && e.preventDefault) e.preventDefault(); LIFE.hold = true; reel.classList.add('on'); };
      var up = function (e) { if (e && e.preventDefault) e.preventDefault(); LIFE.hold = false; reel.classList.remove('on'); };
      reel.addEventListener('pointerdown', down);
      reel.addEventListener('pointerup', up);
      reel.addEventListener('pointercancel', up);
      reel.addEventListener('pointerleave', up);
      window.addEventListener('pointerup', up);
      reelOff = function () {
        reel.removeEventListener('pointerdown', down);
        reel.removeEventListener('pointerup', up);
        reel.removeEventListener('pointercancel', up);
        reel.removeEventListener('pointerleave', up);
        window.removeEventListener('pointerup', up);
      };
    }
    if (phase === 'hook') sfx('notify');
  }

  /* ---------------- 텃밭 (관리형: 물·김매기·벌레·비료 → 등급) ---------------- */
  var GRADE_NAME = { 1: '일반', 2: '상급', 3: '특급' };
  var GRADE_MULT = { 1: 1, 2: 1.55, 3: 2.4 };
  function cropOf(k) {
    var g = 1, base = String(k), i = base.indexOf('#');
    if (i > 0) { g = parseInt(base.slice(i + 1), 10) || 1; base = base.slice(0, i); }
    return { c: CROPS[base], g: g, base: base };
  }
  function monthIndex() { var s = S(); return s ? (s.age * 12 + s.month) : 0; }
  function plantedMonth(p) {
    var m = String(p.m || '').match(/y(\d+)m(\d+)/);
    return m ? (parseInt(m[1], 10) * 12 + parseInt(m[2], 10)) : monthIndex();
  }
  function growth(p) {
    var s = S(); if (!s || !p) return 0;
    var c = CROPS[p.id]; if (!c) return 0;
    var months = monthIndex() - plantedMonth(p);
    return months + (p.watered ? 1 : 0);
  }
  /* 밭 상태 갱신 — 달이 바뀔 때마다 잡초·해충이 자란다(지연 계산) */
  function tend(p) {
    if (!p) return p;
    if (!p.care) p.care = { water: 0, weed: 0, pest: 0, fert: 0 };
    var now = monthIndex(), pm = plantedMonth(p);
    if (p._lm === undefined) p._lm = pm;
    var steps = Math.max(0, now - p._lm);
    for (var k = 0; k < steps; k++) {
      p.weeds = (p.weeds || 0) + 1;
      var seed = ((pm + p._lm + k) * 7919 + (p.id || '').length * 31) % 100;
      if (seed < 42) p.pests = (p.pests || 0) + 1;
      p._lm++;
    }
    return p;
  }
  function careScore(p) {
    var months = Math.max(1, growth(p));
    var c = p.care || {};
    var good = (c.water || 0) * 1.0 + (c.weed || 0) * 1.4 + (c.pest || 0) * 1.8 + (c.fert || 0) * 2.2;
    var bad = (p.weeds || 0) * 1.5 + (p.pests || 0) * 2.0;
    var max = months * 2.2 + 4;
    return Math.max(0, Math.min(1, (good - bad) / max));
  }
  function gradeOf(p) {
    var r = careScore(p);
    return r >= 0.72 ? 3 : (r >= 0.42 ? 2 : 1);
  }
  function garden(place) {
    var L = ensure(), s = S(); if (!L || !s) return;
    if (!stage()) return;
    var pl = plots(place);
    LIFE.mode = 'garden'; LIFE.phase = 'idle'; LIFE.t0 = performance.now(); LIFE.place = place || 'home';
    if (place === 'local' && !(RG_TOWN.homes()[town()] || {}).estate) {
      toast('먼저 이 마을의 별채와 땅을 사야 합니다 (중개인)');
      LIFE.mode = ''; return;
    }
    pl.forEach(function (p) { tend(p); });
    var sp = spotOf(), t = tstate();
    if (t) { t.held = null; t.path = []; t.px = sp.stand.x; t.py = sp.stand.y; t.dir = 'up'; }
    sfx('ok');
    drawGardenBar();
  }
  function drawGardenBar() {
    var pl = plots(LIFE.place === 'local' ? 'local' : null), s = S();
    var h = '<div class="l2-top">🌱 ' + (LIFE.place === 'local' ? RG_TOWN.here().n + ' 텃밭' : '텃밭과 꽃밭') +
      '<span class="l2-tries">' + pl.filter(Boolean).length + '/6</span><button class="l2-x" data-l2="exit">나가기</button></div>';
    var ready = 0, weeds = 0, pests = 0;
    pl.forEach(function (p) {
      if (!p) return;
      tend(p);
      if (growth(p) >= (CROPS[p.id] || {}).days) ready++;
      weeds += (p.weeds || 0); pests += (p.pests || 0);
    });
    var msg;
    if (ready) msg = ready + '칸이 다 자랐습니다. 수확하면 그동안의 관리에 따라 등급이 갈립니다.';
    else if (weeds || pests) msg = '잡초 ' + weeds + ' · 해충 ' + pests + ' — 방치하면 수확 등급이 떨어집니다.';
    else msg = '밭 앞에서 씨앗을 심고, 달마다 물·김매기·벌레를 챙기면 특급 작물이 나옵니다.';
    h += '<p class="l2-note">' + msg + '</p>';
    /* 밭 상태 6칸 */
    h += '<div class="l2-plots">';
    for (var i = 0; i < pl.length; i++) {
      var p = pl[i];
      if (!p) { h += '<span class="pl empty">·</span>'; continue; }
      var c = CROPS[p.id] || { ico: '🌱' };
      var gd = gradeOf(p);
      var cls = 'pl' + (gd === 3 ? ' gold' : (gd === 2 ? ' good' : '')) + ((p.weeds || p.pests) ? ' dirt' : '');
      h += '<span class="' + cls + '">' + c.ico + (p.weeds ? '<i class="w">🌿</i>' : '') + (p.pests ? '<i class="b">🐛</i>' : '') + '</span>';
    }
    h += '</div>';
    h += '<div class="l2-btns">' +
      '<button class="l2b main" data-l2="seed">🌱 심기</button>' +
      '<button class="l2b" data-l2="water">💧 물</button>' +
      '<button class="l2b" data-l2="weed">🌿 김매기</button>' +
      '<button class="l2b" data-l2="pest">🐛 벌레</button></div>' +
      '<div class="l2-btns"><button class="l2b" data-l2="fert">💩 비료(칸당 12G)</button>' +
      '<button class="l2b main" data-l2="harvest">🧺 수확</button>' +
      '<button class="l2b" data-l2="pantry">🎒 팔기</button></div>';
    setBar(h, {
      seed: seedBar, water: waterAll, weed: weedAll, pest: pestAll, fert: fertAll,
      harvest: harvest, pantry: function () { close(); pantry(); }, exit: close
    });
  }
  function seedBar() {
    var list = cropList();
    var h = '<div class="l2-top">🌱 씨앗 고르기<button class="l2-x" data-l2="back">뒤로</button></div>';
    h += '<div class="l2-seeds">' + list.map(function (k) {
      var c = CROPS[k];
      return '<button data-l2="plant:' + k + '">' + c.ico + ' ' + c.n + ' · ' + c.seed + 'G</button>';
    }).join('') + '</div>';
    h += '<p class="l2-note">이 마을에서 자라는 씨앗만 심을 수 있습니다. 다 자란 뒤 관리 점수가 높으면 특급(황금) 작물이 됩니다.</p>';
    var binds = { back: drawGardenBar };
    list.forEach(function (k) { binds['plant:' + k] = function () { plant(k); }; });
    setBar(h, binds);
  }
  function plant(id) {
    var L = ensure(), s = S(), pl = plots(LIFE.place === 'local' ? 'local' : null);
    if (!L || !s) return;
    var c = CROPS[id]; if (!c) return;
    var idx = -1;
    for (var i = 0; i < pl.length; i++) if (!pl[i]) { idx = i; break; }
    if (idx < 0) { toast('빈 밭이 없습니다. 먼저 수확하세요'); return; }
    if ((s.gold || 0) < c.seed) { toast('씨앗값이 부족합니다 (' + c.seed + 'G)'); return; }
    try { RG.addGold(-c.seed); } catch (e) { s.gold -= c.seed; }
    pl[idx] = { id: id, m: 'y' + s.age + 'm' + s.month, watered: false, bob: 0,
      care: { water: 0, weed: 0, pest: 0, fert: 0 }, weeds: 0, pests: 0, _lm: monthIndex() };
    sfx('coin');
    toast(c.ico + ' ' + c.n + ' 씨앗을 심었습니다 (밭 ' + (idx + 1) + ')');
    LIFE.plantT = performance.now(); LIFE.plantIdx = idx;
    try { RG.save && RG.save(); } catch (e) {}
    drawGardenBar();
  }
  function waterAll() {
    var pl = plots(LIFE.place === 'local' ? 'local' : null), n = 0;
    pl.forEach(function (p) {
      if (!p) return; tend(p);
      if (growth(p) < (CROPS[p.id] || {}).days) { p.care.water++; p.watered = true; n++; }
    });
    if (!n) { toast('물을 줄 밭이 없습니다'); return; }
    try { RG.applyFx({ stress: -2 }); } catch (e) {}
    sfx('potion');
    toast('💧 ' + n + '칸에 물을 주었습니다 · 피로 -2');
    try { RG.save && RG.save(); } catch (e) {}
    drawGardenBar();
  }
  function weedAll() {
    var pl = plots(LIFE.place === 'local' ? 'local' : null), n = 0;
    pl.forEach(function (p) { if (p && p.weeds) { p.care.weed += p.weeds; p.weeds = 0; n++; } });
    if (!n) { toast('뽑을 잡초가 없습니다'); return; }
    sfx('click'); try { RG.applyFx({ stress: -1 }); } catch (e) {}
    toast('🌿 ' + n + '칸의 잡초를 뽑았습니다');
    try { RG.save && RG.save(); } catch (e) {}
    drawGardenBar();
  }
  function pestAll() {
    var pl = plots(LIFE.place === 'local' ? 'local' : null), n = 0;
    pl.forEach(function (p) { if (p && p.pests) { p.care.pest += p.pests; p.pests = 0; n++; } });
    if (!n) { toast('잡을 벌레가 없습니다'); return; }
    sfx('click');
    toast('🐛 ' + n + '칸의 벌레를 잡았습니다');
    try { RG.save && RG.save(); } catch (e) {}
    drawGardenBar();
  }
  function fertAll() {
    var pl = plots(LIFE.place === 'local' ? 'local' : null), s = S(), n = 0;
    pl.forEach(function (p) {
      if (!p) return;
      if ((s.gold || 0) < 12) return;
      try { RG.addGold(-12); } catch (e) { s.gold -= 12; }
      p.care.fert++; n++;
    });
    if (!n) { toast('비료를 줄 밭이 없거나 골드가 부족합니다 (칸당 12G)'); return; }
    sfx('coin');
    toast('💩 ' + n + '칸에 비료를 주었습니다 (-' + (n * 12) + 'G)');
    try { RG.save && RG.save(); } catch (e) {}
    drawGardenBar();
  }
  function harvest() {
    var pl = plots(LIFE.place === 'local' ? 'local' : null), n = 0, val = 0, gold = 0;
    pl.forEach(function (p, i) {
      if (!p) return;
      var c = CROPS[p.id]; if (!c) { pl[i] = null; return; }
      tend(p);
      if (growth(p) >= c.days) {
        var gd = gradeOf(p);
        var key = p.id + (gd > 1 ? '#' + gd : '');
        ensure().produce[key] = (ensure().produce[key] || 0) + 1;
        pl[i] = null; n++; val += Math.round(c.price * GRADE_MULT[gd]);
        if (gd === 3) gold++;
      }
    });
    if (!n) { toast('아직 다 자란 작물이 없습니다'); return; }
    sfx(gold ? 'fanfare' : 'coin');
    toast('🧺 ' + n + '개 수확' + (gold ? ' · 특급 황금 작물 ' + gold + '개!' : '') + ' (+' + val + 'G 상당)');
    try { if (window.RG_ALBUM && gold) RG_ALBUM.add('🌾', '황금 작물', '흙을 만지던 손끝이 노랗게 물들었다. 특급 작물은 크기도 빛깔도 달랐다.'); } catch (e0) {}
    try { RG.save && RG.save(); } catch (e) {}
    drawGardenBar();
  }

  /* ---------------- 팬트리 ---------------- */
  function pantryValue() {
    var L = ensure(), g = 0;
    if (!L) return 0;
    for (var k in L.fish) g += sellOf(k, fishBase(k)) * L.fish[k];
    for (var p in L.produce) {
      var co = cropOf(p);
      var pr = (co.c ? co.c.price : 30) * (GRADE_MULT[co.g] || 1);
      g += sellOf(co.base, Math.round(pr)) * L.produce[p];
    }
    return g;
  }
  function fishBase(id) {
    for (var t in FISH) for (var i = 0; i < FISH[t].length; i++) if (FISH[t][i].id === id) return FISH[t][i].price;
    return 30;
  }
  function fishName(id) {
    for (var t in FISH) for (var i = 0; i < FISH[t].length; i++) if (FISH[t][i].id === id) return FISH[t][i];
    return { n: id, ico: '🐟', price: 30 };
  }
  function pantry() {
    var L = ensure(); if (!L) return;
    var rows = '', total = 0;
    for (var k in L.fish) {
      var f = fishName(k), price = sellOf(k, f.price), sum = price * L.fish[k];
      total += sum;
      rows += '<div class="sheet-row"><div class="sheet-ico">' + f.ico + '</div><div class="sheet-tx"><b>' + f.n + '</b><i>' + price + 'G × ' + L.fish[k] + (ORIGNOTE(k, f)) + '</i></div><span class="sheet-tag">' + sum + 'G</span></div>';
    }
    for (var p in L.produce) {
      var co2 = cropOf(p), c = co2.c; if (!c) continue;
      var price2 = sellOf(co2.base, Math.round(c.price * (GRADE_MULT[co2.g] || 1))), sum2 = price2 * L.produce[p];
      total += sum2;
      var gtag = co2.g > 1 ? ' · ' + GRADE_NAME[co2.g] : '';
      rows += '<div class="sheet-row"><div class="sheet-ico">' + c.ico + '</div><div class="sheet-tx"><b>' + c.n + gtag + '</b><i>' + price2 + 'G × ' + L.produce[p] + (ORIGNOTE(co2.base, c)) + '</i></div><span class="sheet-tag">' + sum2 + 'G</span></div>';
    }
    var h = '<p class="sheet-note">산지에서 싸고, 먼 마을에서 비쌉니다. 지금 이 마을 시세로 계산했습니다.</p>' +
      (rows || '<p class="sheet-note">아직 모은 것이 없습니다. 낚시터와 텃밭을 들러 보세요.</p>') +
      '<div class="sheet-btns"><button class="go wide" data-l2p="sell">💰 모두 팔기 (+' + total + 'G)</button>' +
      '<button class="go alt" data-l2p="gift">🎁 선물하기</button><button class="go alt" data-l2p="close">닫기</button></div>';
    RG.openSheet('🎒 수확물 · 어획물', h);
    var box = $('sheetBody');
    if (box) box.querySelectorAll('[data-l2p]').forEach(function (b) {
      b.onclick = function () {
        var a = b.getAttribute('data-l2p');
        if (a === 'close') { try { RG.closeSheet(); } catch (e) {} return; }
        if (a === 'sell') return sellAll();
        if (a === 'gift') return giftSheet();
      };
    });
  }
  function ORIGNOTE(id, obj) {
    try {
      var org = RG_TOWN.ORIGIN[id] || (obj && obj.town) || town();
      if (org === town()) return ' · 산지';
      return ' · 타지 +' + Math.round((RG_TOWN.sellPrice(id, obj.price) / obj.price - 1) * 100) + '%';
    } catch (e) { return ''; }
  }
  function sellAll() {
    var L = ensure(), s = S(); if (!L || !s) return;
    var g = pantryValue();
    if (!g) { toast('팔 것이 없습니다'); return; }
    try { RG.addGold(g); } catch (e) { s.gold += g; }
    L.fish = {}; L.produce = {};
    sfx('coin');
    toast('💰 ' + g + 'G에 모두 팔았습니다');
    try { RG.save && RG.save(); } catch (e) {}
    pantry();
  }
  function giftSheet() {
    var L = ensure(); if (!L) return;
    var h = '<p class="sheet-note">누구에게 선물할까요? 선물은 유대와 친밀도를 올립니다.</p><div class="sheet-btns">';
    if (window.RG_PET && RG_PET.hasPet && RG_PET.hasPet()) h += '<button class="go" data-l2p="givepet">🐾 ' + RG_PET.name() + '에게</button>';
    ['lea', 'kailyn', 'luna', 'marina', 'yuna'].forEach(function (id) {
      var nm = { lea: '레아', kailyn: '카일린', luna: '루나', marina: '마리나', yuna: '유나' }[id];
      h += '<button class="go alt" data-l2p="give:' + id + '">💝 ' + nm + '에게</button>';
    });
    h += '</div><div class="sheet-btns"><button class="go alt" data-l2p="pantry">돌아가기</button></div>';
    RG.openSheet('🎁 선물하기', h);
    var box = $('sheetBody');
    if (box) box.querySelectorAll('[data-l2p]').forEach(function (b) {
      b.onclick = function () {
        var a = b.getAttribute('data-l2p');
        if (a === 'pantry') return pantry();
        if (a === 'givepet') return givePet();
        if (a.indexOf('give:') === 0) return giveNpc(a.slice(5));
      };
    });
  }
  function takeOne() {
    var L = ensure(); if (!L) return;
    for (var k in L.fish) { if (L.fish[k] > 0) { L.fish[k]--; if (!L.fish[k]) delete L.fish[k]; return; } }
    for (var p in L.produce) { if (L.produce[p] > 0) { L.produce[p]--; if (!L.produce[p]) delete L.produce[p]; return; } }
  }
  function givePet() {
    if (!window.RG_PET || !RG_PET.hasPet || !RG_PET.hasPet()) { toast('함께하는 펫이 없습니다'); return; }
    if (!pantryValue()) { toast('선물할 것이 없습니다'); return; }
    takeOne(); RG_PET.addBond(5, 'gift'); sfx('petFeed');
    toast('🎁 ' + RG_PET.name() + '이(가) 맛있게 먹었다 · 유대 +5');
    try { RG.save && RG.save(); } catch (e) {}
    pantry();
  }
  function giveNpc(id) {
    if (!pantryValue()) { toast('선물할 것이 없습니다'); return; }
    takeOne();
    try { RG_TOWN && RG_TOWN.homes; } catch (e) {}
    var s = S();
    if (!s.village.npc) s.village.npc = {};
    var b = s.village.npc[id] || 0;
    s.village.npc[id] = Math.min(100, b + 6);
    sfx('ok');
    toast('💝 선물을 건넸습니다 · 친밀도 ' + b + '→' + s.village.npc[id]);
    try { RG.save && RG.save(); } catch (e) {}
    pantry();
  }

  /* ---------------- 뒷산 산책 ---------------- */
  function hike() {
    var L = ensure(), s = S(); if (!L || !s) return;
    if (!stage()) return;
    LIFE.mode = 'hike'; LIFE.t0 = performance.now(); LIFE.phase = 'walk';
    var t = tstate(), sp = spotOf().hike;
    if (!t || !sp) { toast('지금은 산길을 오를 수 없습니다'); LIFE.mode = ''; return; }
    t.held = null;
    t.path = sp.map(function (p) { return { x: p[0], y: p[1] }; });
    t.px = sp[0][0]; t.py = sp[0][1];
    t.dir = 'up';
    sfx('ok');
    var h = '<div class="l2-top">⛰️ 뒷산 산책로<button class="l2-x" data-l2="hikeout">내려가기</button></div>' +
      '<p class="l2-note">돌계단을 따라 전망대까지 올라가는 중입니다. 펫이 뒤따라옵니다.</p>';
    setBar(h, { hikeout: function () { close(); } });
  }
  function hikeTop() {
    var L = ensure(), s = S(); if (!L || !s) return;
    var key = 'y' + s.age + 'm' + s.month;
    var first = L.hikeMonth !== key;
    var h = '<div class="l2-top">⛰️ 전망대<button class="l2-x" data-l2="hikeout">내려가기</button></div>';
    if (first) {
      L.hikeMonth = key; L.hikes++;
      try { RG.applyFx({ stress: -14, hp: 2, sense: 2 }); } catch (e) {}
      L.produce.herb = (L.produce.herb || 0) + 1;
      h += '<p class="l2-note">마을이 한눈에 내려다보입니다. 바람결에 풀 냄새가 섞여 있고, 약초를 한 줌 채집했습니다.</p>' +
        '<div class="l2-seeds"><button disabled>🌿 야생 약초 · 채집</button><button disabled>🌬 피로 -14 · 감수성 +2</button></div>';
      sfx('questDone');
      try { RG.save && RG.save(); } catch (e) {}
    } else {
      try { RG.applyFx({ stress: -4 }); } catch (e) {}
      h += '<p class="l2-note">이번 달에는 이미 올라왔습니다. 구름만 천천히 지나갑니다. (피로 -4)</p>';
    }
    setBar(h, { hikeout: function () { close(); } });
  }

  /* ---------------- 해변 · 온천 ---------------- */
  function beach() {
    var L = ensure(), s = S(); if (!L || !s) return;
    if (!stage()) return;
    var key = 'beach';
    if (!L[key]) L[key] = '';
    LIFE.mode = 'beach'; LIFE.t0 = performance.now();
    var t = tstate(), sp = spotOf().beach;
    if (t && sp) { t.held = null; t.path = []; t.px = sp.x; t.py = sp.y; }
    var first = L[key] !== monthKey();
    var h = '<div class="l2-top">🐚 해변 산책<button class="l2-x" data-l2="exit">돌아가기</button></div>';
    if (first) {
      L[key] = monthKey();
      var find = Math.random();
      var item = find < 0.42 ? { id: 'pearl', ico: '🦪', n: '작은 진주', g: 60 } :
        (find < 0.74 ? { id: 'searose', ico: '🌺', n: '산호 조각', g: 45 } : { id: 'goldpearl', ico: '🟡', n: '황금 진주 조개', g: 140 });
      L.produce[item.id] = (L.produce[item.id] || 0) + 1;
      try { RG.applyFx({ stress: -6, sense: 1 }); } catch (e) {}
      h += '<p class="l2-note">물이 발목을 스치고, 모래에서 ' + item.ico + ' ' + item.n + '을(를) 주웠습니다. (피로 -6 · 감수성 +1)</p>' +
        '<div class="l2-seeds"><button disabled>' + item.ico + ' ' + item.n + ' · ' + item.g + 'G</button></div>';
      sfx('coin');
      try { RG.save && RG.save(); } catch (e) {}
    } else {
      try { RG.applyFx({ stress: -2 }); } catch (e) {}
      h += '<p class="l2-note">이번 달에는 이미 해변을 걸었습니다. 파도 소리만 듣습니다.</p>';
    }
    setBar(h, { exit: close });
  }
  function bath() {
    var L = ensure(), s = S(); if (!L || !s) return;
    if (!stage()) return;
    LIFE.mode = 'bath'; LIFE.t0 = performance.now();
    var t = tstate(), sp = spotOf().bath;
    if (t && sp) { t.held = null; t.path = []; t.px = sp.x; t.py = sp.y; t.dir = 'up'; }
    var cost = 30;
    var h = '<div class="l2-top">♨️ 노천 온천<button class="l2-x" data-l2="exit">나가기</button></div>';
    h += '<p class="l2-note">수증기가 얼굴을 감쌉니다. 입욕하면 피로가 크게 줄고 매력·체력이 오릅니다. (30G)</p>';
    h += '<div class="l2-btns"><button class="l2b main" data-l2="soak">♨️ 몸을 담근다 (30G)</button><button class="l2b" data-l2="exit">그만두기</button></div>';
    setBar(h, {
      soak: function () {
        if ((s.gold || 0) < cost) { toast('은화가 부족합니다 (30G)'); return; }
        try { RG.addGold(-cost); } catch (e) { s.gold -= cost; }
        try { RG.applyFx({ stress: -26, hp: 3, charm: 1 }); } catch (e) {}
        sfx('potion'); LIFE.bathT = performance.now();
        toast('♨️ 온천에 몸을 담갔습니다 · 피로 -26 · 체력 +3 · 매력 +1');
        try { RG_ALBUM && RG_ALBUM.add('♨️', '안개 온천', '물이 몸을 감싸자 소리가 멀어졌다. 세상에서 제일 조용한 곳에 온 것 같았다.'); } catch (e) {}
        /* 첫 입욕: 안개 너구리가 인연을 맺는다 */
        var racc = '';
        try {
          var pp = window.RG_PET && RG_PET.ensure();
          if (pp && !(pp.seen && pp.seen.raccoon)) {
            pp.seen = pp.seen || {}; pp.seen.raccoon = 1;
            racc = '<div class="l2-seeds"><button disabled>🦝 안개 너구리가 물가에 앉아 있습니다 · 펫 목장에서 만날 수 있어요</button></div>';
            try { RG_ALBUM && RG_ALBUM.add('🐾', '안개 너구리', '수증기 사이로 작은 너구리가 얼굴을 내밀었다. 물이 뜨거운지 발끝만 살짝 담갔다.'); } catch (e0) {}
          }
        } catch (eR) {}
        try { RG.save && RG.save(); } catch (e) {}
        var h2 = '<div class="l2-top">♨️ 온천<button class="l2-x" data-l2="exit">나가기</button></div>' + racc +
          '<p class="l2-note">수증기가 피어오릅니다. 피로가 스며들 듯 풀렸습니다.</p>' +
          '<div class="l2-seeds"><button disabled>🌬 피로 -26</button><button disabled>❤️ 체력 +3</button><button disabled>✨ 매력 +1</button></div>';
        setBar(h2, { exit: close });
      },
      exit: close
    });
  }

  /* ---------------- 맵 위 연출 (RG_TOWN.drawTown 이 호출) ---------------- */
  function drawMap(ctx, X, Y, ts, now, layer) {
    var id = town();
    var sp = spotOf();
    /* 텃밭 작물은 생활 모드와 무관하게 항상 보인다 */
    if (layer === 'under') {
      var plAll = [];
      try { var L = ensure(); if (L.plotsBy) { for (var k in L.plotsBy) plAll.push([k, L.plotsBy[k]]); } plAll.push(['byeolbit', L.plots]); } catch (e) {}
      plAll.forEach(function (pair) {
        var tn = pair[0], pl = pair[1];
        if (tn !== id) return;
        var rect = (SPOT[tn] || {}).plots; if (!rect) return;
        for (var i = 0; i < rect.w; i++) {
          var p = pl[i]; if (!p) continue;
          var cx = X(rect.x + i + 0.5), by = Y(rect.y + 0.86);
          var g = growth(p), c = CROPS[p.id] || { n: '?', ico: '🌱' };
          var need = (CROPS[p.id] || {}).days || 1;
          var stage = g >= need ? 3 : (g >= Math.max(1, need - 1) ? 2 : (g >= 1 ? 1 : 0));
          drawCrop(ctx, cx, by, ts, p.id, stage, now, p.watered);
        }
      });
    }
    /* 낚시 */
    if (LIFE.mode === 'fish') {
      var f = sp.fish;
      var bx = X(f.bob.x), byy = Y(f.bob.y);
      if (layer === 'under') {
        /* 찌 아래 물결 */
        for (var r = 0; r < 3; r++) {
          var ph = ((now / 900 + r / 3) % 1);
          ctx.strokeStyle = 'rgba(220,248,255,' + (0.32 * (1 - ph)).toFixed(2) + ')';
          ctx.lineWidth = 1.2;
          ctx.beginPath(); ctx.ellipse(bx, byy, 6 + ph * 26, 2 + ph * 9, 0, 0, 7); ctx.stroke();
        }
      } else {
        /* 낚싯대 + 줄 + 찌 — 낚싯대 손잡이는 지금 서 있는(배 위) 세라의 손에 붙는다 */
        var T2 = tstate();
        var pgx = T2 ? X(T2.px + 0.5) : X(f.x);
        var pgy = T2 ? Y(T2.py + 1) : Y(f.y) + 2;
        var onBoat = id === 'sea';
        var hullBob = (onBoat && window.RG_SEA && RG_SEA.bob) ? RG_SEA.bob(now) : 0;
        var footY = pgy - (onBoat ? 6 : 0) + hullBob;
        var face = (T2 && T2.face < 0) ? -1 : 1;
        var handX = pgx + face * 7, handY = footY - (onBoat ? 21 : 25);
        var castP = LIFE.phase === 'cast' ? Math.min(1, (now - LIFE.t0) / 620) : 1;
        var tipX = handX + face * 14 * castP, tipY = handY - 27 - 5 * castP;
        ctx.strokeStyle = '#7a5a38'; ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.moveTo(handX, handY); ctx.lineTo(tipX, tipY); ctx.stroke();
        /* 손잡이·릴 */
        ctx.fillStyle = '#4a3220'; ctx.fillRect(handX - 1.5, handY - 2, 3, 5);
        ctx.fillStyle = '#c9a24a'; ctx.fillRect(handX + face * 2 - 1, handY - 1, 3, 2);
        ctx.strokeStyle = 'rgba(245,245,255,0.72)'; ctx.lineWidth = 1;
        var bobY = byy + Math.sin(now / 420) * (LIFE.phase === 'wait' ? 1.6 : 0.8);
        var bobX = bx + Math.sin(now / 700) * 1.4;
        ctx.beginPath(); ctx.moveTo(tipX, tipY); ctx.quadraticCurveTo((tipX + bobX) / 2, Math.min(tipY, bobY) - 14, bobX, bobY); ctx.stroke();
        ctx.fillStyle = '#e05545'; ctx.fillRect(bobX - 1.5, bobY - 5, 3, 6);
        ctx.fillStyle = '#ffe08a'; ctx.fillRect(bobX - 1.5, bobY - 9, 3, 3);
        ctx.fillStyle = 'rgba(255,255,255,0.8)'; ctx.fillRect(bobX - 0.5, bobY - 5, 1, 3);
        /* 입질 흔들림 */
        if (LIFE.phase === 'wait' && LIFE.zone) {
          var near = Math.abs(LIFE.pos - (LIFE.zone.x + LIFE.zone.w / 2)) < 6;
          if (near) {
            ctx.strokeStyle = 'rgba(255,244,200,' + (0.4 + 0.4 * Math.sin(now / 90)).toFixed(2) + ')';
            ctx.beginPath(); ctx.arc(bobX, bobY, 5, 0, 7); ctx.stroke();
          }
        }
        /* 물고기 점프 */
        if (LIFE.fish) {
          var ft = (now - (LIFE.fish.t || now)) / 1000;
          if (!LIFE.fish.t) LIFE.fish.t = now - 40;
          ft = Math.max(0, ft);
          if (ft < 1.05) {
            var fxp = bx + (LIFE.fish.vx || 0.02) * ts * ft * 60 * 0.16 + ft * 14;
            var fyp = bobY - Math.sin(Math.min(1, ft / 0.8) * Math.PI) * 34 - ft * 4;
            ctx.save(); ctx.translate(fxp, fyp); ctx.rotate(Math.sin(ft * 9) * 0.5);
            ctx.fillStyle = '#cfe8f6'; ctx.beginPath(); ctx.ellipse(0, 0, 9, 4, 0, 0, 7); ctx.fill();
            ctx.fillStyle = '#8fc4e0'; ctx.beginPath(); ctx.moveTo(-8, 0); ctx.lineTo(-14, -5); ctx.lineTo(-14, 5); ctx.closePath(); ctx.fill();
            ctx.fillStyle = '#3d5566'; ctx.fillRect(3, -2, 2, 2);
            ctx.restore();
            /* 물보라 */
            for (var s2 = 0; s2 < 8; s2++) {
              var ang = s2 / 8 * Math.PI;
              ctx.fillStyle = 'rgba(235,252,255,' + (0.7 * (1 - ft)).toFixed(2) + ')';
              ctx.fillRect(bx + Math.cos(ang) * (6 + ft * 22), bobY - Math.sin(ang) * (4 + ft * 16), 2, 2);
            }
          }
        }
      }
    }
    /* 물주기 물방울 */
    if (LIFE.mode === 'garden' && LIFE.waterT) {
      var wt = (now - LIFE.waterT) / 1000;
      if (wt < 2.2) {
        var rect2 = sp.plots;
        for (var d = 0; d < 26; d++) {
          var t0 = Math.max(0, wt - d * 0.03);
          var px2 = X(rect2.x + ((d * 37) % rect2.w) + 0.5 + Math.sin(d) * 0.2);
          var py2 = Y(rect2.y + 0.1) + t0 * 44 + (d % 5) * 3;
          if (t0 > 0 && t0 < 0.9) {
            ctx.fillStyle = 'rgba(150,220,255,' + (0.8 * (1 - t0)).toFixed(2) + ')';
            ctx.fillRect(px2, py2, 2, 3);
          }
        }
      }
    }
    /* 심기 · 수확 반짝임 */
    if (LIFE.mode === 'garden' && LIFE.plantT && (now - LIFE.plantT) < 1400) {
      var pt = (now - LIFE.plantT) / 1400, rect3 = sp.plots, idx = LIFE.plantIdx || 0;
      var sx = X(rect3.x + idx + 0.5), sy = Y(rect3.y + 0.7);
      ctx.strokeStyle = 'rgba(255,240,180,' + (0.8 * (1 - pt)).toFixed(2) + ')';
      ctx.beginPath(); ctx.arc(sx, sy, 8 + pt * 16, 0, 7); ctx.stroke();
    }
    if (LIFE.mode === 'garden' && LIFE.harvestT && (now - LIFE.harvestT) < 1500) {
      var ht = (now - LIFE.harvestT) / 1500, rect4 = sp.plots;
      for (var h2 = 0; h2 < 18; h2++) {
        var hx = X(rect4.x + (h2 % rect4.w) + 0.5), hy = Y(rect4.y + 0.5) - ht * 30 - (h2 % 4) * 6;
        ctx.fillStyle = 'rgba(255,246,190,' + (0.9 * (1 - ht)).toFixed(2) + ')';
        ctx.fillRect(hx + Math.sin(h2 * 2 + ht * 6) * 8, hy, 2, 2);
      }
    }
    /* 온천 입욕 증기 */
    if (LIFE.mode === 'bath' && LIFE.bathT) {
      var bt = (now - LIFE.bathT) / 1000;
      if (bt < 3) {
        for (var b2 = 0; b2 < 12; b2++) {
          var ph2 = ((bt * 0.4 + b2 / 12) % 1);
          ctx.fillStyle = 'rgba(240,250,252,' + (0.26 * (1 - ph2)).toFixed(3) + ')';
          ctx.beginPath(); ctx.arc(X(sp.bath.x) + Math.sin(b2) * 16, Y(sp.bath.y) - ph2 * 60, 6 + ph2 * 10, 0, 7); ctx.fill();
        }
      }
    }
  }
  function drawCrop(ctx, cx, by, ts, id, stage, now, watered) {
    var sway = Math.sin(now / 700 + cx * 0.05) * 1.2;
    if (stage === 0) {
      /* 흙더미와 씨앗 */
      ctx.fillStyle = '#5a3d22'; ctx.fillRect(cx - 7, by - 4, 14, 4);
      ctx.fillStyle = '#7a5836'; ctx.fillRect(cx - 7, by - 5, 14, 2);
      ctx.fillStyle = '#d8c07a'; ctx.fillRect(cx - 1, by - 6, 2, 2);
    } else if (stage === 1) {
      ctx.fillStyle = '#4f8a3c';
      ctx.fillRect(cx - 1, by - 9, 2, 7);
      ctx.fillRect(cx - 5, by - 8, 4, 2); ctx.fillRect(cx + 1, by - 7, 4, 2);
    } else if (stage === 2) {
      ctx.fillStyle = '#4f8a3c';
      ctx.fillRect(cx - 1, by - 15, 2, 13);
      for (var i = 0; i < 3; i++) {
        ctx.fillRect(cx - 7 + i * 2, by - 14 + i * 3, 5, 3);
        ctx.fillRect(cx + 2 + i * 2, by - 12 + i * 3, 5, 3);
      }
    } else {
      var c = CROPS[id] || {};
      if (c.kind === 'flower') {
        ctx.fillStyle = '#4f8a3c'; ctx.fillRect(cx - 1, by - 17, 2, 15);
        ctx.fillStyle = c.ico === '🌺' ? '#e8748a' : (c.ico === '💜' ? '#a98ae0' : (c.ico === '🌹' ? '#d24a5a' : (c.ico === '🌷' ? '#e88ab0' : '#f2f0e0')));
        var petal = [[0, -2], [3, 0], [0, 2], [-3, 0], [0, 0]];
        petal.forEach(function (p) { ctx.fillRect(cx + p[0] - 1 + sway, by - 19 + p[1], 3, 3); });
        ctx.fillStyle = '#f2d06a'; ctx.fillRect(cx + sway - 1, by - 19, 2, 2);
      } else {
        ctx.fillStyle = '#3f7a34'; ctx.fillRect(cx - 1, by - 14, 2, 12);
        ctx.fillStyle = c.ico === '🍊' || c.ico === '🍋' ? '#e8a63a' : (c.ico === '🎃' ? '#d88a3a' : '#d8564a');
        ctx.beginPath(); ctx.arc(cx + sway, by - 10, 6, 0, 7); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.25)'; ctx.fillRect(cx - 4 + sway, by - 13, 3, 2);
      }
    }
    if (watered) {
      ctx.fillStyle = 'rgba(120,200,255,0.85)';
      ctx.fillRect(cx + (Math.sin(now / 600 + cx) > 0 ? 6 : -7), by - 2, 2, 2);
    }
  }

  /* ---------------- 공개 ---------------- */
  window.RG_LIFE = {
    fish: fish, garden: garden, hike: hike, pantry: pantry, bath: bath, beach: beach,
    pantryValue: pantryValue, ensure: ensure, FISH: FISH, CROPS: CROPS, plots: plots,
    givePet: givePet, giveNpc: giveNpc, close: close, mode: function () { return LIFE.mode; },
    busy: function () { return !!LIFE.mode; }, drawMap: drawMap,
    hikeTop: hikeTop, isBusy: function () { return !!LIFE.mode; },
    state: function () { return LIFE; }
  };
})();
