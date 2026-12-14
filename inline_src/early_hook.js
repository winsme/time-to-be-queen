/* ================= 여왕이 되는 시간 — early_hook.js =================
   초반 4종 개편 (기존 코어는 그대로 둔다)
   1. 새 게임 직후 '직접 걷는 1분 오프닝' — 별빛 왕도 광장에서 알과 음유시인을 만난다
   2. 10세 첫 분기 '운명의 진로 갈림길' + 초반 자유 해금 안내
   3. 매달 달라지는 '이달의 변수' — 그 달만 열리는 기회
   4. 작은 성과에 즉시 반응하는 세상 — 신문 1면 · 내 방 첫 장식 · 표정/이름

   연결점은 game.js 의 [새 게임 시작 / 월말 / 월초] 훅과 스케줄 카드 한 줄뿐이며,
   전투·교역·승부장·세이브 코드는 건드리지 않는다.
   ================================================================ */
(function () {
  'use strict';
  var RG = window.RG;
  if (!RG) return;

  /* ---------------- 도우미 ---------------- */
  function $(id) { return document.getElementById(id); }
  function esc(s) { return RG.esc ? RG.esc(s) : String(s); }
  function fmt(n) { return RG.fmt ? RG.fmt(n) : String(n); }
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function rnd(a, b) { return a + Math.floor(Math.random() * (b - a + 1)); }
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
  function after(ms, fn) { return setTimeout(fn, ms); }
  function toast(t) { try { RG.toast(t); } catch (e) {} }
  function sfx(k) { try { if (RG.sfx && RG.sfx[k]) RG.sfx[k](); } catch (e) {} }
  function say(t) { try { RG.say(t); } catch (e) {} }
  function S() { return RG.S; }
  function E() {
    var s = S();
    if (!s) return null;
    if (!s.early || typeof s.early !== 'object' || Array.isArray(s.early)) s.early = {};
    var e = s.early;
    if (!e.ms || typeof e.ms !== 'object') e.ms = {};
    if (!Array.isArray(e.news)) e.news = [];
    if (typeof e.open !== 'number') e.open = 0;
    if (typeof e.fork !== 'string') e.fork = '';
    if (!e.mv || typeof e.mv !== 'object') e.mv = { k: '', id: '', used: 0 };
    return e;
  }
  function monthKey(s) { s = s || S(); return s ? ('y' + s.age + 'm' + s.month) : ''; }
  function stamp() { var s = S(); return { age: s.age, month: s.month, at: Date.now() }; }
  function floatFx(fx) { try { RG.floaters(RG.floatList(fx)); } catch (e) {} }
  function give(fx) { try { RG.applyFx(fx); } catch (e) {} floatFx(fx); return RG.fxSummary(fx); }
  /* 받침에 맞는 조사 (이/가 · 은/는 · 을/를 · 과/와) */
  function hasJong(n) {
    var t = String(n || '').trim();
    if (!t) return false;
    var c = t.charCodeAt(t.length - 1);
    if (c < 0xAC00 || c > 0xD7A3) return false;
    return ((c - 0xAC00) % 28) !== 0;
  }
  function iga(n) { return hasJong(n) ? '이' : '가'; }
  function eun(n) { return hasJong(n) ? '은' : '는'; }
  function eul(n) { return hasJong(n) ? '을' : '를'; }
  function gwa(n) { return hasJong(n) ? '과' : '와'; }

  /* ---------------- 스타일 (한 번만 주입) ---------------- */
  function css() {
    if ($('ehCss')) return;
    var st = document.createElement('style');
    st.id = 'ehCss';
    st.textContent = [
      /* ---- 1분 오프닝 ---- */
      '.eh-open{position:fixed;inset:0;z-index:76;background:#0a0712;overflow:hidden;touch-action:none;',
      '  opacity:1;transition:opacity .42s ease}',
      '.eh-open.eh-fade{opacity:0}',
      '.eh-open[hidden]{display:none}',
      '.eh-open canvas{position:absolute;inset:0;width:100%;height:100%;display:block}',
      '.eh-top{position:absolute;left:0;right:0;top:0;padding:calc(12px + env(safe-area-inset-top)) 12px 46px;',
      '  display:flex;align-items:flex-start;justify-content:space-between;gap:10px;pointer-events:none;',
      '  background:linear-gradient(180deg,rgba(6,4,11,.86) 0%,rgba(6,4,11,.52) 58%,rgba(6,4,11,0) 100%)}',
      '.eh-tt{max-width:62%;min-width:0}',
      '.eh-tt b{display:block;font-family:var(--font-title,serif);font-size:18px;letter-spacing:.02em;color:#fff4d8;',
      '  text-shadow:0 2px 12px rgba(0,0,0,.95),0 1px 2px rgba(0,0,0,.9)}',
      '.eh-tt span{display:inline-block;margin-top:5px;padding:2px 8px;border-radius:8px;',
      '  background:rgba(10,7,16,.62);border:1px solid rgba(201,162,83,.28);',
      '  font-size:12.5px;letter-spacing:.02em;color:#f0e0bc;text-shadow:0 1px 3px rgba(0,0,0,.8)}',
      '.eh-skip{pointer-events:auto;border:1px solid rgba(201,162,83,.5);background:rgba(20,13,28,.78);',
      '  color:#f0e2c6;border-radius:999px;padding:7px 13px;font-size:12.5px;font-family:inherit;cursor:pointer}',
      '.eh-skip:active{transform:translateY(1px)}',
      '.eh-guide{position:absolute;left:50%;transform:translateX(-50%);width:min(560px, calc(100% - 20px));',
      '  bottom:calc(142px + env(safe-area-inset-bottom));',
      '  padding:11px 14px;border-radius:13px;background:linear-gradient(180deg,rgba(32,22,42,.90),rgba(14,9,22,.94));',
      '  border:1px solid rgba(201,162,83,.45);color:#f6ecd8;font-size:14.5px;line-height:1.5;letter-spacing:-.01em;',
      '  box-shadow:0 8px 22px rgba(0,0,0,.5);pointer-events:none;transition:opacity .3s ease}',
      '.eh-guide b{color:#ffe3a4}',
      '.eh-guide{word-break:keep-all}',
      '.eh-guide.hide{opacity:0}',
      '.eh-cta{position:absolute;left:0;right:0;bottom:calc(70px + env(safe-area-inset-bottom));display:flex;justify-content:center}',
      '.eh-cta[hidden]{display:none}',
      '.eh-cta button{pointer-events:auto;border:none;border-radius:999px;padding:12px 22px;font-family:inherit;',
      '  font-size:14.5px;font-weight:700;color:#2c1d10;cursor:pointer;animation:ehPop .3s ease;',
      '  background:linear-gradient(180deg,#f4e2b4,#d6ad60 60%,#bd9243);',
      '  box-shadow:0 8px 22px rgba(201,162,83,.4), inset 0 1px 0 rgba(255,255,255,.65)}',
      '.eh-cta button:active{transform:translateY(1px)}',
      '@keyframes ehPop{from{transform:scale(.86);opacity:0}to{transform:scale(1);opacity:1}}',
      '.eh-pad{position:absolute;left:10px;bottom:calc(12px + env(safe-area-inset-bottom));width:118px;height:118px;',
      '  display:grid;grid-template-columns:repeat(3,1fr);grid-template-rows:repeat(3,1fr);gap:3px;opacity:.9}',
      '.eh-pad button{border:1px solid rgba(201,162,83,.34);background:rgba(22,15,30,.78);color:#f0e0bd;',
      '  border-radius:9px;font-size:15px;font-family:inherit;cursor:pointer;touch-action:none;',
      '  -webkit-user-select:none;user-select:none;-webkit-touch-callout:none}',
      '.eh-pad button:active{background:rgba(52,38,66,.92);transform:translateY(1px)}',
      '.eh-pad button[data-op="up"]{grid-area:1/2}', '.eh-pad button[data-op="left"]{grid-area:2/1}',
      '.eh-pad button[data-op="right"]{grid-area:2/3}', '.eh-pad button[data-op="down"]{grid-area:3/2}',
      '.eh-pad span{grid-area:2/2;display:grid;place-items:center;color:rgba(201,162,83,.55);font-size:17px;',
      '  border-radius:9px;background:rgba(14,9,22,.6)}',
      '.eh-dlg{position:absolute;left:8px;right:8px;bottom:calc(10px + env(safe-area-inset-bottom));display:flex;gap:9px;',
      '  align-items:flex-start;padding:12px 13px 13px;border-radius:15px;cursor:pointer;',
      '  background:linear-gradient(180deg,#f8ecd4 0%,#efdcb8 58%,#e3c99a 100%);border:1.5px solid #b98f45;',
      '  box-shadow:0 14px 34px rgba(0,0,0,.55), inset 0 0 0 1px rgba(255,252,238,.8);animation:ehUp .22s ease}',
      '.eh-dlg[hidden]{display:none}',
      '@keyframes ehUp{from{transform:translateY(14px);opacity:.3}to{transform:translateY(0);opacity:1}}',
      '.eh-dlg img{width:56px;height:68px;object-fit:cover;object-position:50% 20%;border-radius:10px;',
      '  border:1px solid rgba(120,90,50,.45);background:#efe3c8;flex:0 0 auto}',
      '.eh-dlg-in{flex:1;min-width:0}',
      '.eh-dlg-in b{display:block;font-family:var(--font-title,serif);font-size:12.5px;letter-spacing:.05em;color:#8a6428}',
      '.eh-dlg-in p{margin:4px 0 0;font-size:15px;line-height:1.5;color:#33240f;white-space:pre-wrap;letter-spacing:-.01em}',
      '.eh-dlg-btns{display:flex;flex-wrap:wrap;gap:6px;margin-top:10px}',
      '.eh-dlg-btns button{border:none;border-radius:9px;padding:10px 13px;font-family:inherit;font-size:14px;font-weight:700;',
      '  color:#33220f;cursor:pointer;background:linear-gradient(180deg,#efd9a4,#c9a253);',
      '  box-shadow:0 3px 8px rgba(140,105,45,.25), inset 0 1px 0 rgba(255,255,255,.6);flex:1 1 100%;text-align:left}',
      '.eh-dlg-btns button:active{transform:translateY(1px)}',
      '.eh-dlg-btns button.eh-next{flex:0 0 auto;margin-left:auto;background:linear-gradient(180deg,#f6eeda,#d9caad)}',
      /* ---- 진로 갈림길 ---- */
      '.eh-fork{display:grid;gap:7px;margin:2px 0 6px}',
      '.eh-fk{display:flex;gap:9px;align-items:flex-start;text-align:left;border:1px solid rgba(120,90,50,.28);',
      '  border-radius:12px;padding:9px 11px;background:rgba(255,255,255,.6);cursor:pointer;font-family:inherit;',
      '  box-shadow:0 1px 0 rgba(255,255,255,.7) inset;transition:transform .1s ease, box-shadow .2s ease}',
      '.eh-fk:active{transform:translateY(1px)}',
      '.eh-fk .ico{font-size:21px;line-height:1;flex:0 0 auto;margin-top:1px}',
      '.eh-fk b{display:block;font-family:var(--font-title,serif);font-size:13.5px;color:#3d2b18}',
      '.eh-fk span{display:block;margin-top:2px;font-size:11px;line-height:1.45;color:#7b6547}',
      '.eh-fk i{display:block;margin-top:3px;font-style:normal;font-size:10.2px;color:#96794f}',
      /* ---- 이달의 변수 ---- */
      '.eh-mv-top{display:flex;gap:10px;align-items:center;margin-bottom:8px}',
      '.eh-mv-ico{width:46px;height:46px;border-radius:13px;display:grid;place-items:center;font-size:24px;',
      '  background:radial-gradient(circle at 50% 40%,rgba(255,232,170,.9),rgba(230,196,120,.55));',
      '  border:1px solid rgba(160,120,50,.4);box-shadow:0 4px 12px rgba(150,110,40,.25)}',
      '.eh-mv-top b{display:block;font-family:var(--font-title,serif);font-size:14.5px;color:#3d2b18}',
      '.eh-mv-top div span{display:block;margin-top:2px;font-size:10.5px;color:#8a7048}',
      '.eh-mv-body{font-size:12px;line-height:1.65;color:#52401f}',
      '.eh-mv-tag{display:inline-block;margin:0 0 8px;font-size:10.5px;font-weight:700;color:#6b563a;',
      '  background:rgba(200,170,110,.28);border-radius:8px;padding:3px 8px}',
      /* 스케줄 상단 칩 */
      '.eh-chip{display:flex;gap:9px;align-items:center;padding:9px 10px;margin:0 0 9px;border-radius:12px;',
      '  background:linear-gradient(180deg,rgba(255,250,236,.95),rgba(246,232,200,.92));',
      '  border:1px solid rgba(180,140,70,.42);box-shadow:0 2px 8px rgba(150,110,50,.12)}',
      '.eh-chip .ic{font-size:20px;flex:0 0 auto}',
      '.eh-chip .tx{flex:1;min-width:0}',
      '.eh-chip .tx b{display:block;font-family:var(--font-title,serif);font-size:11.8px;color:#4a3320}',
      '.eh-chip .tx i{display:block;font-style:normal;font-size:10px;color:#8a7048;margin-top:1px}',
      '.eh-chip button{border:none;border-radius:8px;padding:6px 9px;font-family:inherit;font-size:10.5px;',
      '  font-weight:700;color:#33220f;background:linear-gradient(180deg,#efd9a4,#c9a253);cursor:pointer;flex:0 0 auto}',
      '.eh-chip button:active{transform:translateY(1px)}',
      '.eh-chip.done{opacity:.72}',
      /* 세상의 반응 카드 */
      '.eh-react{position:fixed;left:10px;right:10px;top:calc(94px + env(safe-area-inset-top));z-index:59;',
      '  display:flex;gap:9px;align-items:center;padding:10px 11px;border-radius:13px;',
      '  background:linear-gradient(180deg,rgba(28,20,38,.96),rgba(15,10,22,.97));',
      '  border:1px solid rgba(201,162,83,.6);box-shadow:0 12px 30px rgba(0,0,0,.55);',
      '  animation:ehSlide .32s cubic-bezier(.2,.9,.3,1);transition:opacity .3s ease, transform .3s ease}',
      '.eh-react[hidden]{display:none}',
      '.eh-react.out{opacity:0;transform:translateY(-10px)}',
      '@keyframes ehSlide{from{opacity:0;transform:translateY(-14px)}to{opacity:1;transform:translateY(0)}}',
      '.eh-react .ic{font-size:22px;flex:0 0 auto}',
      '.eh-react .tx{flex:1;min-width:0}',
      '.eh-react .tx b{display:block;font-size:9.5px;letter-spacing:.1em;color:#d9b978;text-transform:uppercase}',
      '.eh-react .tx p{margin:2px 0 0;font-size:12px;line-height:1.45;color:#f5e9d2}',
      '.eh-react .tx p b{color:#ffe6a8}',
      '.eh-react .eh-name-tag{display:block;margin-top:4px;font-size:10px;letter-spacing:.02em;color:#d9b978}',
      '.eh-react button{border:1px solid rgba(201,162,83,.5);background:rgba(255,255,255,.06);color:#f0dfba;',
      '  border-radius:8px;padding:6px 8px;font-family:inherit;font-size:10px;cursor:pointer;flex:0 0 auto}',
      /* 신문(기존 .news-* 재사용 + 첫 지면 배지) */
      '.eh-news-lead{display:flex;gap:10px;align-items:flex-start;padding:10px;border-radius:12px;margin-bottom:8px;',
      '  background:rgba(255,255,255,.62);border:1px solid rgba(120,90,50,.24)}',
      '.eh-news-lead img{width:64px;height:64px;object-fit:cover;border-radius:9px;flex:0 0 auto}',
      '.eh-news-lead .h{font-family:var(--font-title,serif);font-size:14px;color:#3d2b18;line-height:1.35}',
      '.eh-news-lead p{margin:4px 0 0;font-size:11.5px;line-height:1.55;color:#5a462a}',
      '.eh-news-lead i{display:block;margin-top:4px;font-style:normal;font-size:10px;color:#96794f}',
      '.eh-name{font-size:10.5px;color:#7f6a4a;margin:0 2px 8px}',
      '@media (max-height:700px){.eh-guide{bottom:calc(126px + env(safe-area-inset-bottom));font-size:13.5px}',
      '  .eh-pad{width:104px;height:104px}.eh-dlg img{width:46px;height:56px}.eh-dlg-in p{font-size:14px}}'
    ].join('\n');
    document.head.appendChild(st);
  }

  /* ---------------- 이미지 캐시 (알 등) ---------------- */
  var IMGS = {};
  function img(src) {
    if (!src) return null;
    var k = String(src).slice(0, 40) + src.length;
    if (!IMGS[k]) {
      var im = new Image();
      im.decoding = 'async';
      im.src = src;
      IMGS[k] = im;
    }
    return IMGS[k];
  }
  function faceOf(kind) {
    try {
      if (kind === 'hero' && window.RG_A2) return RG_A2.uri('face.hero.smile') || '';
      if (window.RG_PIXIMG && RG_PIXIMG.misc) {
        var m = RG_PIXIMG.misc['npc_' + kind];
        if (m) return m;
      }
      if (window.RG_A2) return RG_A2.uri('face.hero.smile') || '';
    } catch (e) {}
    return '';
  }

  /* ================================================================
     1. 직접 걷는 1분 오프닝
     ================================================================ */
  var WALK = { x0: 13, x1: 25, y0: 6, y1: 16 };
  var SPOT = { egg: { x: 16.6, y: 8.6 }, bard: { x: 23.6, y: 9.6 } };
  var OP = { on: false, px: 19, py: 16.4, dir: 'up', face: 1, moving: false, bob: 0,
    path: [], held: null, raf: 0, last: 0, dlg: false, ending: false,
    doneEgg: false, doneTalk: false, stepT: 0, spark: [], t0: 0, skipNext: false };

  function opBlocked(x, y) {
    var tx = Math.round(x), ty = Math.round(y);
    if (tx < WALK.x0 || tx > WALK.x1 || ty < WALK.y0 || ty > WALK.y1) return true;
    if (tx >= 18 && tx <= 21 && ty >= 11 && ty <= 13) return true;      /* 분수대 */
    if (tx === Math.round(SPOT.bard.x) && ty === Math.round(SPOT.bard.y)) return true;
    return false;
  }
  function opPath(sx, sy, tx, ty) {
    sx = Math.round(sx); sy = Math.round(sy); tx = Math.round(tx); ty = Math.round(ty);
    if (opBlocked(tx, ty)) {
      var cand = [[tx, ty + 1], [tx, ty - 1], [tx + 1, ty], [tx - 1, ty], [tx + 1, ty + 1], [tx - 1, ty - 1]]
        .filter(function (c) { return !opBlocked(c[0], c[1]); });
      if (!cand.length) return [];
      cand.sort(function (a, b) {
        return (Math.abs(a[0] - sx) + Math.abs(a[1] - sy)) - (Math.abs(b[0] - sx) + Math.abs(b[1] - sy));
      });
      tx = cand[0][0]; ty = cand[0][1];
    }
    var key = function (x, y) { return x + ',' + y; };
    var prev = {}, seen = {}, q = [[sx, sy]];
    seen[key(sx, sy)] = 1;
    while (q.length) {
      var cur = q.shift();
      if (cur[0] === tx && cur[1] === ty) break;
      [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) {
        var nx = cur[0] + d[0], ny = cur[1] + d[1];
        if (opBlocked(nx, ny) || seen[key(nx, ny)]) return;
        seen[key(nx, ny)] = 1; prev[key(nx, ny)] = cur; q.push([nx, ny]);
      });
    }
    if (!seen[key(tx, ty)]) return [];
    var out = [], node = [tx, ty];
    while (!(node[0] === sx && node[1] === sy)) {
      out.unshift({ x: node[0], y: node[1] });
      node = prev[key(node[0], node[1])];
      if (!node) return [];
    }
    return out;
  }

  function opBuild() {
    if ($('ehOpen')) return;
    var d = document.createElement('div');
    d.id = 'ehOpen'; d.className = 'eh-open'; d.hidden = true;
    d.innerHTML =
      '<canvas id="ehCv" aria-label="별빛 왕도 광장"></canvas>' +
      '<div class="eh-top"><div class="eh-tt"><b>열 살, 별빛 왕도</b>' +
      '<span id="ehSub">첫 발을 내딛는 아침</span></div>' +
      '<button class="eh-skip" id="ehSkip" type="button">건너뛰기 ✕</button></div>' +
      '<div class="eh-guide" id="ehGuide"></div>' +
      '<div class="eh-cta" id="ehCta" hidden><button type="button" id="ehCtaBtn">🏠 저택으로 돌아간다</button></div>' +
      '<div class="eh-pad" id="ehPad">' +
      '<button type="button" data-op="up" aria-label="위">▲</button>' +
      '<button type="button" data-op="left" aria-label="왼쪽">◀</button>' +
      '<button type="button" data-op="right" aria-label="오른쪽">▶</button>' +
      '<button type="button" data-op="down" aria-label="아래">▼</button>' +
      '<span>✥</span></div>' +
      '<div class="eh-dlg" id="ehDlg" hidden><img id="ehFace" alt="">' +
      '<div class="eh-dlg-in"><b id="ehWho"></b><p id="ehLine"></p>' +
      '<div class="eh-dlg-btns" id="ehBtns"></div></div></div>';
    document.body.appendChild(d);

    var cv = $('ehCv');
    var drag = null;
    cv.addEventListener('pointerdown', function (e) {
      if (OP.dlg || !OP.on) return;
      drag = { x: e.clientX, y: e.clientY, held: null };
      try { cv.setPointerCapture(e.pointerId); } catch (err) {}
    });
    cv.addEventListener('pointermove', function (e) {
      if (!drag) return;
      var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (Math.abs(dx) < 16 && Math.abs(dy) < 16) return;
      OP.held = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
      OP.path = [];
      drag.moved = true;
    });
    var up = function (e) {
      if (!drag) return;
      var moved = drag.moved;
      OP.held = null;
      if (!moved && !OP.dlg) {
        var r = cv.getBoundingClientRect();
        var cx = e.clientX - r.left, cy = e.clientY - r.top;
        var tx = (cx - (OP.ox || 0)) / (OP.ts || 32) - 0.5;
        var ty = (cy - (OP.oy || 0)) / (OP.ts || 32) - 0.5;
        OP.path = opPath(OP.px, OP.py, tx, ty);
        sfx('click');
      }
      drag = null;
    };
    cv.addEventListener('pointerup', up);
    cv.addEventListener('pointercancel', function () { OP.held = null; drag = null; });
    /* 키보드 방향키 — 안내 문구("방향키를 누르고 있거나")대로 실제로 걷히게 */
    var OPKEY = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right',
      w: 'up', s: 'down', a: 'left', d: 'right' };
    document.addEventListener('keydown', function (e) {
      if (!OP.on || OP.dlg || !OPKEY[e.key]) return;
      OP.held = OPKEY[e.key]; OP.path = [];
      if (e.preventDefault) e.preventDefault();
    });
    document.addEventListener('keyup', function (e) {
      if (!OPKEY[e.key]) return;
      if (OP.held === OPKEY[e.key]) OP.held = null;
    });

    var pad = $('ehPad');
    if (pad) pad.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    if (pad) Array.prototype.forEach.call(pad.querySelectorAll('[data-op]'), function (b) {
      var dir = b.getAttribute('data-op');
      /* 누르고 있는 동안 계속 걷는다 — 손을 떼거나 취소되면 멈춘다 */
      var tapFrom = null;
      var start = function (e) {
        if (e && e.preventDefault) e.preventDefault();
        if (OP.dlg) return;
        /* 손가락이 버튼을 살짝 벗어나도 계속 걷도록 포인터를 붙잡아 둔다 (pointerleave 로 끊기지 않게) */
        if (e && e.pointerId != null && b.setPointerCapture) { try { b.setPointerCapture(e.pointerId); } catch (er) {} }
        OP.held = dir; OP.path = [];
        tapFrom = { x: OP.px, y: OP.py, t: Date.now() };
      };
      var end = function () {
        if (OP.held === dir) OP.held = null;
        /* 아주 짧게 짚었는데 한 걸음도 못 갔으면 한 칸 보정 — 터치가 끊겨도 걷힌다 */
        if (tapFrom) {
          var moved = Math.abs(OP.px - tapFrom.x) + Math.abs(OP.py - tapFrom.y);
          if (moved < 0.45 && Date.now() - tapFrom.t < 600) {
            var dd = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[dir];
            if (dd && !OP.dlg) OP.path = opPath(OP.px, OP.py, OP.px + dd[0], OP.py + dd[1]);
          }
          tapFrom = null;
        }
      };
      b.addEventListener('pointerdown', start);
      b.addEventListener('pointerup', end);
      b.addEventListener('pointercancel', end);
      b.addEventListener('lostpointercapture', end);
      window.addEventListener('pointerup', function () { if (OP.held === dir) OP.held = null; });
      b.addEventListener('touchstart', function (e) { e.preventDefault(); start(e); }, { passive: false });
      b.addEventListener('touchend', function (e) { e.preventDefault(); end(); }, { passive: false });
      b.addEventListener('touchcancel', end);
      b.addEventListener('lostpointercapture', end);
    });
    /* 대사 카드는 어디를 눌러도 다음 대사로 넘어간다.
       선택지가 있는 대사에서는 버튼이 우선이므로 버튼 클릭은 그대로 둔다. */
    var dlgBox = $('ehDlg');
    if (dlgBox) dlgBox.addEventListener('click', function (e) {
      if (!OP.dlg) return;
      var btns = $('ehBtns');
      if (!btns) return;
      if (e.target && e.target.closest && e.target.closest('.eh-dlg-btns')) return;
      var nx = btns.querySelector('button.eh-next');
      if (nx) { e.preventDefault(); sfx('click'); nx.click(); }
    });
    if ($('ehSkip')) $('ehSkip').addEventListener('click', function () {
      sfx('click');
      OP.skipNext = true;
      opSay([{ who: '안내', t: '오프닝을 건너뜁니다. 신비한 알은 그대로 챙겨 집으로 돌아갑니다.' }], function () { opEnd(true); });
    });
    if ($('ehCtaBtn')) $('ehCtaBtn').addEventListener('click', function () { sfx('ok'); opEnd(false); });
  }

  function setGuide(html) {
    var g = $('ehGuide');
    if (!g) return;
    g.classList.remove('hide');
    g.innerHTML = html;
  }
  function showCta(show) {
    var c = $('ehCta');
    if (c) c.hidden = !show;
    var g = $('ehGuide');
    if (g && show) g.classList.add('hide');
  }

  function opSay(lines, done) {
    var d = $('ehDlg');
    if (!d) { if (done) done(); return; }
    OP.dlg = true; OP.held = null; OP.path = [];
    d.hidden = false;
    showCta(false);
    var gd = $('ehGuide');
    if (gd) gd.classList.add('hide');
    var i = 0;
    function close() {
      OP.dlg = false;
      d.hidden = true;
      var g2 = $('ehGuide');
      if (g2) g2.classList.remove('hide');
      if (done) done();
    }
    function step() {
      var L = lines[i] || {};
      $('ehWho').textContent = L.who || '';
      var f = $('ehFace');
      if (L.face) { f.src = L.face; f.style.display = ''; } else { f.removeAttribute('src'); f.style.display = 'none'; }
      $('ehLine').textContent = L.t || '';
      var box = $('ehBtns');
      box.innerHTML = '';
      if (L.choices && L.choices.length) {
        L.choices.forEach(function (c) {
          var b = document.createElement('button');
          b.type = 'button';
          b.textContent = c.t;
          b.onclick = function () {
            sfx('ok');
            try { if (c.fn) c.fn(); } catch (e) {}
            close();
          };
          box.appendChild(b);
        });
      } else {
        var b2 = document.createElement('button');
        b2.type = 'button'; b2.className = 'eh-next';
        b2.textContent = (i < lines.length - 1) ? '계속 ▼' : '닫기 ✕';
        b2.onclick = function () {
          sfx('click');
          i++;
          if (i < lines.length) step(); else close();
        };
        box.appendChild(b2);
      }
    }
    step();
  }

  function opSparks(n) {
    for (var i = 0; i < (n || 16); i++) {
      OP.spark.push({ x: SPOT.egg.x + (Math.random() - 0.5) * 1.2, y: SPOT.egg.y + (Math.random() - 0.5) * 1.2,
        vx: (Math.random() - 0.5) * 1.6, vy: -0.8 - Math.random() * 1.6, life: 1 });
    }
  }

  function opDraw() {
    var layer = $('ehOpen'), cv = $('ehCv');
    if (!layer || !cv || !window.RG_TA) return;
    var W = layer.clientWidth || 390, H = layer.clientHeight || 844;
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) {
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    }
    var ctx = cv.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var baseTs = (RG_TA.T || 32);
    /* 넓은 화면에서는 타일을 키워 16×11칸 정도만 보이게 — 지도 전체가 한눈에 보이면 걷는 느낌이 죽는다 */
    var zoom = Math.min(2.15, Math.max(1, Math.min(W / (16 * baseTs), H / (11 * baseTs))));
    var ts = baseTs * zoom;
    var scl = ts / baseTs;
    var dim = RG_TA.dims ? RG_TA.dims('byeolbit') : { w: 40, h: 28 };
    var mapW = dim.w * ts, mapH = dim.h * ts;
    var ox = mapW <= W ? (W - mapW) / 2 : clamp(W / 2 - (OP.px + 0.5) * ts, W - mapW, 0);
    var oy = mapH <= H ? (H - mapH) / 2 : clamp(H / 2 - (OP.py + 1) * ts, H - mapH, 0);
    OP.ts = ts; OP.ox = ox; OP.oy = oy;
    var X = function (x) { return ox + x * ts; }, Y = function (y) { return oy + y * ts; };
    var now = Date.now();

    ctx.fillStyle = '#141024'; ctx.fillRect(0, 0, W, H);
    try {
      var bgc = RG_TA.bg('byeolbit');
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(bgc, 0, 0, bgc.width, bgc.height, Math.round(ox), Math.round(oy), Math.round(mapW), Math.round(mapH));
      ctx.imageSmoothingEnabled = true;
    } catch (e) {}
    /* 겨울 아침 색조 */
    ctx.fillStyle = 'rgba(226,238,255,.10)'; ctx.fillRect(0, 0, W, H);
    try { RG_TA.under(ctx, 'byeolbit', ox, oy, ts, now); } catch (e2) {}

    /* 반짝이는 알 */
    if (!OP.doneEgg) {
      var ex = X(SPOT.egg.x), ey = Y(SPOT.egg.y);
      var pulse = 0.55 + Math.sin(now / 520) * 0.35;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      var gl = ctx.createRadialGradient(ex, ey - 12, 1, ex, ey - 12, ts * 1.5);
      gl.addColorStop(0, 'rgba(255,236,168,' + (0.52 * pulse).toFixed(2) + ')');
      gl.addColorStop(0.55, 'rgba(255,214,120,' + (0.16 * pulse).toFixed(2) + ')');
      gl.addColorStop(1, 'rgba(255,210,120,0)');
      ctx.fillStyle = gl;
      ctx.beginPath(); ctx.arc(ex, ey - 12, ts * 1.5, 0, 7); ctx.fill();
      ctx.restore();
      var e0 = img(window.RG_PIXIMG && RG_PIXIMG.misc ? RG_PIXIMG.misc.egg : '');
      ctx.save();
      ctx.globalAlpha = 0.55;
      ctx.fillStyle = '#1c1230';
      ctx.beginPath(); ctx.ellipse(ex, ey, ts * 0.34, ts * 0.13, 0, 0, 7); ctx.fill();
      ctx.restore();
      if (e0 && e0.complete && e0.naturalWidth) {
        var eh = ts * 1.28, ew = eh * (e0.naturalWidth / e0.naturalHeight);
        ctx.drawImage(e0, Math.round(ex - ew / 2), Math.round(ey - eh + 4), Math.round(ew), Math.round(eh));
      } else {
        ctx.fillStyle = '#f6eccf';
        ctx.beginPath(); ctx.ellipse(ex, ey - ts * 0.55, ts * 0.26, ts * 0.36, 0, 0, 7); ctx.fill();
      }
      /* 알 위 작은 별가루 */
      for (var s = 0; s < 5; s++) {
        var a0 = now / 700 + s * 1.25;
        ctx.fillStyle = 'rgba(255,246,200,' + (0.35 + 0.35 * Math.sin(a0 * 2)).toFixed(2) + ')';
        ctx.fillRect(ex + Math.cos(a0) * ts * 0.45, ey - ts * 0.7 + Math.sin(a0) * ts * 0.3, 2, 2);
      }
    }

    /* 음유시인 */
    var B = window.RG_PIX;
    if (B && B.npc) {
      var bx = X(SPOT.bard.x), by = Y(SPOT.bard.y) + ts * 0.9;
      var fr2 = Math.floor(now / 520) % 3;
      var spr = B.npc('bard', fr2);
      if (spr && B.drawSpr) {
        var bsc = (B.fitH ? B.fitH(spr, B.npcPx('bard')) : 0.82) * scl;
        B.ell(ctx, bx, by, ts * 0.3, ts * 0.1, 'rgba(0,0,0,0.32)');
        B.drawSpr(ctx, spr, bx, by, bsc, false);
      }
      if (!OP.doneTalk) {
        var bob = Math.sin(now / 420) * 3;
        ctx.font = '700 ' + Math.round(ts * 0.4) + 'px "Pretendard",system-ui,sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = 'rgba(18,12,8,.82)';
        var lb = '음유시인 리아';
        var lw = ctx.measureText(lb).width + ts * 0.3;
        /* 이름표가 상단 제목·건너뛰기 버튼 밑으로 들어가면 캐릭터 발밑에 붙여 그린다 */
        var labY = by - (spr ? spr.height * bsc : 60) - ts * 0.42 + bob;
        var topSafe = 108;
        if (labY < topSafe) labY = by + ts * 0.16;
        var lbx2 = clamp(bx, lw / 2 + 8, W - lw / 2 - 8);
        ctx.beginPath();
        if (ctx.roundRect) { ctx.roundRect(lbx2 - lw / 2, labY, lw, ts * 0.46, ts * 0.12); ctx.fill(); }
        else ctx.rect(lbx2 - lw / 2, labY, lw, ts * 0.46);
        ctx.fillStyle = '#f6e8c8';
        ctx.fillText(lb, lbx2, labY + ts * 0.33);
      }
    }
    /* 딸 */
    if (B && B.girl && B.drawSpr) {
      var gx = X(OP.px + 0.5), gy = Y(OP.py + 1);
      var fr = OP.moving ? (1 + Math.floor(OP.bob / 1.8) % 3) : 0;
      var girl = B.girl(RG.stageOf(RG.S ? RG.S.age : 10), RG.outfitOf(), OP.dir, fr);
      B.ell(ctx, gx, gy - 2, ts * 0.3, ts * 0.12, 'rgba(0,0,0,0.34)');
      B.drawSpr(ctx, girl, gx, gy, (B.girlScale ? B.girlScale(RG.stageOf(RG.S ? RG.S.age : 10)) : 0.6) * scl, OP.dir === 'side' && OP.face < 0);
      /* 목표 링 */
      if (!OP.doneEgg || !OP.doneTalk) {
        var tgt = !OP.doneEgg ? SPOT.egg : SPOT.bard;
        var d2 = Math.abs(OP.px - tgt.x) + Math.abs(OP.py - tgt.y);
        if (d2 > 2.4) {
          var tX = X(tgt.x), tY = Y(tgt.y);
          ctx.strokeStyle = 'rgba(255,224,150,' + (0.35 + Math.sin(now / 380) * 0.2).toFixed(2) + ')';
          ctx.lineWidth = 1.5;
          ctx.beginPath(); ctx.ellipse(tX, tY, ts * 0.42, ts * 0.18, 0, 0, 7); ctx.stroke();
        }
      }
    }
    /* 화면 밖 목표 방향 화살표 */
    (function () {
      var tgt2 = !OP.doneEgg ? SPOT.egg : (!OP.doneTalk ? SPOT.bard : null);
      if (!tgt2) return;
      var sx2 = X(tgt2.x), sy2 = Y(tgt2.y);
      var m = 34;
      if (!(sx2 < m || sx2 > W - m || sy2 < 120 || sy2 > H - 210)) return;
      var cx2 = clamp(sx2, m, W - m), cy2 = clamp(sy2, 130, H - 230);
      var ang = Math.atan2(sy2 - cy2, sx2 - cx2);
      var pulse2 = 0.55 + Math.sin(now / 360) * 0.3;
      ctx.save();
      ctx.translate(cx2, cy2); ctx.rotate(ang);
      ctx.fillStyle = 'rgba(255,226,150,' + pulse2.toFixed(2) + ')';
      ctx.beginPath(); ctx.moveTo(13, 0); ctx.lineTo(-7, -9); ctx.lineTo(-3, 0); ctx.lineTo(-7, 9); ctx.closePath(); ctx.fill();
      ctx.restore();
      ctx.font = '600 ' + Math.round(ts * 0.34) + 'px "Pretendard",system-ui,sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(255,240,204,' + pulse2.toFixed(2) + ')';
      ctx.fillText(tgt2 === SPOT.egg ? '빛' : '리아', cx2 - Math.cos(ang) * 20, cy2 - Math.sin(ang) * 20 + 4);
    })();
    /* 알 파편 */
    if (OP.spark.length) {
      for (var i = OP.spark.length - 1; i >= 0; i--) {
        var p = OP.spark[i];
        p.x += p.vx * 0.016; p.y += p.vy * 0.016; p.vy += 0.9 * 0.016; p.life -= 0.014;
        if (p.life <= 0) { OP.spark.splice(i, 1); continue; }
        ctx.fillStyle = 'rgba(255,240,190,' + Math.max(0, p.life).toFixed(2) + ')';
        ctx.fillRect(X(p.x), Y(p.y), 3, 3);
      }
    }
    try { RG_TA.over(ctx, 'byeolbit', ox, oy, ts, now); } catch (e3) {}
    try { RG_TA.ambient(ctx, W, H, now, 'byeolbit'); } catch (e4) {}
    /* 아래·위 비네트 */
    var vg = ctx.createLinearGradient(0, H * 0.55, 0, H);
    vg.addColorStop(0, 'rgba(8,5,14,0)'); vg.addColorStop(1, 'rgba(8,5,14,.62)');
    ctx.fillStyle = vg; ctx.fillRect(0, H * 0.55, W, H * 0.45);
    var vt = ctx.createLinearGradient(0, 0, 0, 110);
    vt.addColorStop(0, 'rgba(8,5,14,.7)'); vt.addColorStop(1, 'rgba(8,5,14,0)');
    ctx.fillStyle = vt; ctx.fillRect(0, 0, W, 110);
  }

  function opStep(now) {
    if (!OP.on) return;
    var dt = Math.min(0.05, (now - OP.last) / 1000 || 0.016);
    OP.last = now;
    var speed = 3.5;
    var dx = 0, dy = 0;
    if (!OP.dlg) {
      if (OP.held) {
        OP.path = [];
        var d = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[OP.held];
        var nx = OP.px + d[0] * speed * dt, ny = OP.py + d[1] * speed * dt;
        if (!opBlocked(nx, OP.py)) OP.px = nx;
        if (!opBlocked(OP.px, ny)) OP.py = ny;
        if (d[0]) { OP.face = d[0] > 0 ? 1 : -1; OP.dir = 'side'; }
        else if (d[1]) OP.dir = d[1] < 0 ? 'up' : 'down';
        dx = d[0]; dy = d[1];
      } else if (OP.path.length) {
        var t = OP.path[0];
        var vx = t.x - OP.px, vy = t.y - OP.py;
        var dist = Math.hypot(vx, vy);
        var mv = speed * dt;
        if (dist <= mv) { OP.px = t.x; OP.py = t.y; OP.path.shift(); }
        else { OP.px += vx / dist * mv; OP.py += vy / dist * mv; }
        if (Math.abs(vx) > 0.05) OP.face = vx > 0 ? 1 : -1;
        if (Math.abs(vx) > Math.abs(vy)) OP.dir = 'side'; else if (Math.abs(vy) > 0.05) OP.dir = vy < 0 ? 'up' : 'down';
        dx = vx; dy = vy;
      }
    }
    OP.moving = !!(dx || dy);
    if (OP.moving) {
      OP.bob += dt * 11;
      OP.stepT += dt;
      if (OP.stepT > 0.34) { OP.stepT = 0; try { if (RG_AUDIO && RG_AUDIO.sfx) RG_AUDIO.sfx('stepGrass'); } catch (e) {} }
    }
    /* 목표 도달 */
    if (!OP.dlg) {
      if (!OP.doneEgg && Math.abs(OP.px - SPOT.egg.x) + Math.abs(OP.py - SPOT.egg.y) <= 1.35) opEgg();
      else if (!OP.doneTalk && OP.doneEgg && Math.abs(OP.px - SPOT.bard.x) + Math.abs(OP.py - SPOT.bard.y) <= 1.5) opBard();
    }
    opDraw();
    OP.raf = requestAnimationFrame(opStep);
  }

  function opEgg() {
    if (OP.doneEgg) return;
    OP.doneEgg = true;
    OP.path = []; OP.held = null;
    try { RG_AUDIO && RG_AUDIO.sfx && RG_AUDIO.sfx('altar'); } catch (e) {}
    opSparks(22);
    var nm = (S() && S().name) || '세라';
    opSay([
      { who: nm, face: faceOf('hero'), t: '돌바닥에서 무언가 반짝였다.\n내 발소리에 맞춰 빛이 한 번, 두 번 숨을 쉬었다.' },
      { who: '신비한 알', face: '', t: '손바닥만 한 알이었다. 껍질 안에서 아주 작은 심장이 뛰는 소리가 났다.\n"너도 아직 혼자인 거야?"' },
      { who: nm, face: faceOf('hero'), t: '알을 품에 넣었다. 따뜻했다.\n오늘부터 이건 내 몫이다.' }
    ], function () {
      var e = E(); if (e && !e.ms.egg) e.ms.egg = stamp();
      var fxs = give({ sense: 2, stress: -4 });
      toast('🥚 신비한 알을 얻었습니다 · 저택에서 부화시킬 수 있어요');
      addNews('🥚', nm + ', 광장에서 알을 품다',
        nm + iga(nm) + ' 별빛 광장에서 빛나는 알을 주웠습니다. 신전의 사제는 "빛을 품은 아이는 밤에 길을 잃지 않는다"고 말했습니다. ' + (fxs || ''));
      setGuide('저편, <b>음유시인</b>이 손을 흔들고 있다. 걸어가 말을 걸어 보자.');
      try { RG.save(); } catch (e2) {}
      opBardSoon();
    });
  }
  function opBardSoon() {
    /* 알을 주운 자리에서 시인이 가까우면 곧바로 이어지도록 카메라만 안내한다 */
    after(120, function () {
      if (!OP.on || OP.doneTalk) return;
      if (Math.abs(OP.px - SPOT.bard.x) + Math.abs(OP.py - SPOT.bard.y) <= 1.6) opBard();
    });
  }
  function opBard() {
    if (OP.doneTalk) return;
    OP.doneTalk = true;
    OP.path = []; OP.held = null;
    var nm = (S() && S().name) || '세라';
    sfx('ok');
    opSay([
      { who: '음유시인 리아', face: faceOf('bard'), t: '"어이, 별빛 저택의 아가씨. 오늘 아침 광장이 유난히 밝더니 — 네가 나왔구나."' },
      { who: '음유시인 리아', face: faceOf('bard'), t: '"열 살이면 처음으로 스스로 묻는 나이야. 나는 뭐가 될까. 어디로 갈까. 누구와 갈까.\n한 가지만 골라 봐. 오늘의 대답이 네 첫 소절이 될 테니."', choices: [
        { t: '⚔️ "나는 강해지고 싶어요."', fn: function () { opFirstWish('str', '"그 눈이면 검보다 먼저 성문이 너를 알아보겠구나. 연병장에 가 봐. 카일린이 기다릴 거야."'); } },
        { t: '🎨 "나는 아름다운 걸 만들고 싶어요."', fn: function () { opFirstWish('art', '"아름다움을 고르는 아이는 오래 기억되지. 레아의 무대를 한 번 보렴. 그다음엔 네 차례야."'); } },
        { t: '🧭 "나는 세상을 보고 싶어요."', fn: function () { opFirstWish('sense', '"세상을 보겠다면 신발부터. 항구의 소금 냄새, 사막의 모래, 하늘의 바람 — 다섯 마을이 너를 기다려."'); } }
      ] }
    ], function () {
      if (!E() || !E().ms.firstTalk) { var e = E(); if (e) e.ms.firstTalk = stamp(); }
      try { RG.save(); } catch (e2) {}
      setGuide('첫 산책은 여기까지. <b>저택으로 돌아가</b> 이번 달을 편성해 보자.');
      showCta(true);
    });
  }
  function opFirstWish(stat, line) {
    var fx = {};
    fx[stat] = 2;
    fx.charm = (stat === 'art' ? 1 : 0);
    if (stat === 'str') fx.hp = 2;
    if (stat === 'sense') fx.stress = -3;
    var sum = give(fx);
    sfx('lvl');
    toast('리아의 첫 소절 — ' + RG.fxSummary(fx));
    addNews('🎵', '광장의 첫 소절', '"' + ((S() && S().name) || '세라') + '"의 이름이 시인의 노래에 한 줄 올랐습니다. ' + sum);
    after(360, function () {
      opSay([{ who: '음유시인 리아', face: faceOf('bard'), t: line }], function () { showCta(true); });
    });
  }

  function opStart() {
    css(); opBuild();
    var e = E();
    if (!e) return false;
    var layer = $('ehOpen');
    if (!layer) return false;
    OP.on = true; OP.ending = false; OP.dlg = false;
    OP.px = 19.2; OP.py = 16.4; OP.dir = 'up'; OP.face = 1;
    OP.path = []; OP.held = null; OP.moving = false; OP.bob = 0;
    OP.doneEgg = false; OP.doneTalk = false; OP.spark = [];
    OP.last = (window.performance && performance.now) ? performance.now() : Date.now();
    layer.hidden = false; layer.classList.remove('eh-fade');
    showCta(false);
    var nm = (S() && S().name) || '세라';
    if ($('ehCv')) $('ehCv').style.opacity = '1';
    if ($('ehSub')) $('ehSub').textContent = nm + ' · 10세 1월 · 첫 산책';
    setGuide('아직 아무것도 정해지지 않은 아침. <b>방향키를 누르고 있거나 가고 싶은 곳을 눌러</b> 광장을 걸어 보자.');
    after(2600, function () {
      if (!OP.on || OP.dlg) return;
      if (!OP.doneEgg) setGuide('저 앞, 돌바닥에 <b>작은 빛</b>이 떨어져 있다. 가까이 걸어가 보자.');
    });
    cancelAnimationFrame(OP.raf);
    OP.raf = requestAnimationFrame(opStep);
    try { if (RG.bgmScene) RG.bgmScene('village'); } catch (er) {}
    return true;
  }

  function opEnd(skipped) {
    if (OP.ending) return;
    OP.ending = true; OP.on = false;
    cancelAnimationFrame(OP.raf);
    var e = E();
    if (e) {
      if (skipped && !e.ms.egg) { e.ms.egg = stamp(); give({ sense: 1 }); }
      e.open = 1;
      try { ensureMonthVar(false); } catch (er0) {}
    }
    var l = $('ehOpen');
    if (l) {
      l.classList.add('eh-fade');
      after(440, function () { l.hidden = true; l.style.display = 'none'; });
    }
    try { RG.save(); } catch (er) {}
    after(520, postOpening);
  }

  /* 오프닝이 끝나면 갈림길이 곧바로 열린다. 그동안 튜토리얼·이달의 변수·목표 카드는
     갈림길을 고른 뒤로 미룬다 (HOLD). 미뤄 둔 카드는 한 장씩, 앞장이 닫힌 다음에 연다. */
  function postOpening() {
    if (forkDue()) {
      HOLD = true;
      openFork();
      /* 혹시 시트가 열리지 못했다면(다른 레이어에 가려짐 등) 안내를 그대로 이어 간다 */
      after(160, function () {
        if (!HOLD) return;
        if (sheetOpen()) return;
        afterForkPick();
      });
      return;
    }
    afterForkPick();
  }
  function afterForkPick() {
    if (DEFER) return;
    HOLD = false;
    var st = RG.settings || {};
    var nm = (S() && S().name) || '세라';
    var first = !st.tutorialSeen;
    setGuide('이번 달 세 칸을 짜고 <b>한 달 보내기</b>를 누르면 달이 흐릅니다.');
    var list = [];
    /* 이달의 변수 → (첫 플레이) 튜토리얼 → 인사말. 튜토리얼의 마지막 장은
       game.js가 인사말을 넣으므로 첫 플레이에서는 여기서 또 말하지 않는다. */
    list.push(function () {
      try { ensureMonthVar(false); openMonthVar(); } catch (e) {}
    });
    if (first) {
      list.push(function () {
        st.tutorialSeen = true;
        try { RG.store.set(RG.K.SET, st); } catch (e) {}
        try { RG.sheetTutorial(0); } catch (e2) {}
      });
    } else {
      list.push(function () {
        say(nm + '의 열 살이 시작됐다. 광장에서 주운 알이 품 안에서 아직 따뜻하다. 스케줄에서 이번 달 세 칸을 짜 보자.');
      });
    }
    DEFER = { list: list, i: 0, timer: 0 };
    deferStep(340);
  }
  /* 미뤄 둔 카드를 한 장씩 — 앞장이 닫히고 큐가 비었을 때만 다음 장을 연다 */
  function deferStep(ms) {
    if (!DEFER || DEFER.timer) return;
    DEFER.timer = after(ms || 360, function () {
      if (!DEFER) return;
      DEFER.timer = 0;
      if (!S() || S().ended || OP.on) { DEFER = null; return; }
      if (inRoom()) return deferStep(600);
      if (sheetOpen()) return deferStep(420);
      if (Q.length) return deferStep(420);
      try { if (RG.batchState && RG.batchState()) return deferStep(500); } catch (e) {}
      if (busy()) return deferStep(500);
      var fn = DEFER.list[DEFER.i];
      DEFER.i++;
      var more = DEFER.i < DEFER.list.length;
      if (!more) DEFER = null;
      if (fn) { try { fn(); } catch (e2) {} }
      if (more) deferStep(560);
    });
  }

  /* ================================================================
     공용 큐 — 시트가 닫혀 있을 때만 연다
     ================================================================ */
  var Q = [], pumpT = 0, QUIET = false;
  var HOLD = false;          /* 갈림길을 고를 때까지 다른 카드를 미룬다 */
  var DEFER = null;          /* 갈림길 뒤에 한 장씩 이어질 카드 목록 */
  function sheetOpen() { var w = $('sheetWrap'); return !!(w && !w.hidden); }
  /* 실내(내 방·여관·신전 등 RG_IN 방 안)에 들어와 있는가?
     2026-12-14 — 갈림길에서 「내 방」을 고르면 방 화면이 뜨자마자 이달의 변수가 방을 덮었다.
     방 안에 있는 동안에는 미뤄 둔 카드(이달의 변수·튜토리얼·인사말)와 대기 큐를 열지 않고,
     나가기로 마을/저택 화면에 돌아온 뒤에 이어서 연다. */
  function inRoom() { try { return !!(window.RG_IN && RG_IN.isOpen && RG_IN.isOpen()); } catch (e) { return false; } }
  function forkDue() {
    var e = E(), s = S();
    return !!(e && s && !e.fork && s.age === 10 && s.month <= 2);
  }
  function busy() {
    try { var m = RG.measure && RG.measure(); return !!(m && m.busy); } catch (e) { return false; }
    }
  function queue(type, payload) {
    if (QUIET) return;
    /* 같은 종류가 이미 줄에 있으면 최신 것으로 바꾼다 (연속 진행 중 여러 달이 밀릴 때) */
    for (var i = Q.length - 1; i >= 0; i--) if (Q[i].type === type) Q.splice(i, 1);
    Q.push({ type: type, p: payload || {} });
    pumpSoon(500);
  }
  function pumpSoon(ms) {
    if (pumpT) clearTimeout(pumpT);
    pumpT = setTimeout(pump, ms || 650);
  }
  function pump() {
    pumpT = 0;
    if (!Q.length) return;
    if (QUIET) { Q.length = 0; return; }
    if (!S() || S().ended || OP.on) return;
    if (HOLD) return pumpSoon(700);
    if (inRoom()) return pumpSoon(900);
    try { if (RG.batchState && RG.batchState()) return pumpSoon(1400); } catch (e) {}
    if (busy() || sheetOpen()) return pumpSoon(900);
    var it = Q[0];
    if (it.type === 'fork') {
      if (E().fork) { Q.shift(); return; }
      Q.shift(); openFork(); return;
    }
    if (it.type === 'mv') {
      Q.shift(); openMonthVar(); return;
    }
  }

  /* ================================================================
     2. 운명의 진로 갈림길
     ================================================================ */
  var FORKS = {
    knight: {
      ico: '⚔️', n: '검술 기사', tag: '검과 성문 · 근력·체력',
      d: '연병장의 먼지 냄새, 방패의 무게, 성문 앞에서 한 걸음도 물러서지 않는 법.',
      gift: '훈련용 단검', rival: '카일린 로웬',
      line: '"…검을 들었어? 그럼 내일 연병장에서 봐. 초보라고 봐주진 않아."',
      fx: { str: 3, hp: 4 }, msn: '첫 검을 쥐다'
    },
    art: {
      ico: '🎨', n: '예술 · 사교', tag: '무대와 응접실 · 예술성·기품',
      d: '한 곡의 떨림, 사람들 사이에서 반짝이는 말, 밤의 살롱을 밝히는 촛불.',
      gift: '작은 하프', rival: '레아 아르덴',
      line: '"무대는 한 번 서면 다들 친구가 돼. 하지만 나는 아직 한 번도 진 적이 없어. 너는 어때?"',
      fx: { grace: 3, art: 3 }, msn: '첫 무대의 예감'
    },
    road: {
      ico: '🧭', n: '모험 · 상인', tag: '길과 시장 · 감수성·소지금',
      d: '닫힌 것을 여는 열쇠, 소금과 향신료 냄새, 지도에 없는 길을 걷는 법.',
      gift: '길을 떠날 주머니 (260G)', rival: '마리나',
      line: '"항구로 나와. 내 배가 읽는 바람과 네가 읽는 지도, 어느 쪽이 정확한지 겨뤄 보자."',
      fx: { sense: 3, stress: -4 }, gold: 260, msn: '길을 골랐다'
    }
  };
  function openFork() {
    css();
    var e = E();
    if (!e || e.fork || !S()) return;
    if (S().age > 10 || S().month > 2) { e.fork = 'auto'; return; }
    var nm = S().name;
    var h = '<p class="sheet-note">열 살의 첫 봄. ' + esc(nm) + '이(가) 처음으로 물었습니다.<br><b>"나는 어떤 여왕이 될까요?"</b><br>' +
      '고른 갈래에 맞춰 첫 선물과 라이벌의 첫 반응이 열립니다. 되돌릴 수는 없지만, 언제든 다른 길도 배울 수 있습니다.</p>' +
      '<div class="eh-fork">';
    ['knight', 'art', 'road'].forEach(function (k) {
      var f = FORKS[k];
      h += '<button class="eh-fk" type="button" data-fk="' + k + '"><span class="ico">' + f.ico + '</span>' +
        '<span><b>' + esc(f.n) + '</b><span>' + esc(f.d) + '</span><i>' + esc(f.tag) + ' · 선물 ' + esc(f.gift) + '</i></span></button>';
    });
    h += '</div><p class="sheet-note" style="margin-top:2px">지금 고르지 않으면 이달 말에 ' + esc(nm) + '이(가) 스스로 정합니다.</p>';
    /* 진로 갈림길은 화면을 크게 쓰는 선택이다 — 상태바에 눌리던 event 모드 대신
       시트 전체(최대 92dvh)를 쓰고, 넘칠 때만 내부가 스크롤된다. */
    RG.openSheet('🛤️ 운명의 진로 갈림길', h, true);
    var body = $('sheetBody');
    if (!body) return;
    Array.prototype.forEach.call(body.querySelectorAll('[data-fk]'), function (b) {
      b.onclick = function () {
        sfx('ok');
        pickFork(b.getAttribute('data-fk'));
      };
    });
  }
  function pickFork(k) {
    var f = FORKS[k], e = E();
    if (!f || !e || e.fork) return;
    e.fork = k;
    e.ms.fork = stamp();
    var s = S(), nm = s.name;
    var sum = give(f.fx);
    if (f.gold) { try { RG.applyFx({ gold: f.gold }); } catch (er) { s.gold += f.gold; } }
    /* 선물 */
    if (k === 'knight') {
      try { if (!s.arms) s.arms = { weapon: 'none', weaponLv: 0, tent: 0, elixir: 0 }; } catch (er2) {}
      if (s.arms && (!s.arms.weapon || s.arms.weapon === 'none')) s.arms.weapon = 'shortsword';
    } else if (k === 'art') {
      try {
        var h = (window.RG_STAGE2 && RG_STAGE2.homeState) ? RG_STAGE2.homeState() : (s.home = s.home || { wall: 'warm', floor: 'wood', light: 'lamp', items: [] });
        if (!h.items) h.items = [];
        if (!h.items.some(function (x) { return x.id === 'harp'; }) && h.items.length < 8) h.items.push({ id: 'harp' });
        if (window.RG_STAGE2 && RG_STAGE2.refreshMyRoom) RG_STAGE2.refreshMyRoom();
      } catch (er3) {}
    } else {
      try { if (!s.arms) s.arms = { weapon: 'none', weaponLv: 0, tent: 0, elixir: 0 }; s.arms.tent = (s.arms.tent || 0) + 1; } catch (er4) {}
    }
    addNews(f.ico, nm + ', 첫 갈림길에 서다',
      '열 살의 ' + nm + iga(nm) + ' 『' + f.n + '』의 길을 골랐습니다. ' + f.msn + '. ' + sum + '.');
    sfx('fanfare');
    try { RG.setExpr('laugh', 5200); } catch (er5) {}
    var giftLine = k === 'knight' ? '아버지가 검을 건네며 말없이 어깨를 두드렸다. 낡았지만 균형이 좋은 단검이었다.'
      : (k === 'art' ? '하프가 방 한쪽에 놓였다. 손끝으로 줄을 훑자 방이 조금 넓어진 것 같았다.'
        : '가는 길에 쓸 주머니를 받았다. 무게가 있었고, 그 무게가 이상하게 든든했다.');
    var h2 = '<div class="eh-mv-top"><span class="eh-mv-ico">' + f.ico + '</span><div><b>' + esc(f.n) + '의 길</b>' +
      '<span>' + esc(f.tag) + '</span></div></div>' +
      '<p class="eh-mv-body">' + esc(giftLine) + '<br><b>' + esc(f.gift) + '</b> · ' + esc(sum) + '</p>' +
      '<p class="sheet-note" style="margin-top:8px"><b>' + esc(f.rival) + '</b>의 첫 반응<br>' + esc(f.line) + '</p>' +
      '<p class="sheet-note">이제 초반부터 열려 있습니다 — <b>다섯 마을 구경</b>, <b>기초 무사수행</b>, <b>내 방 꾸미기</b>.</p>' +
      '<div class="sheet-btns">' +
      '<button class="go" type="button" data-fk-go="out">🏘️ 마을 구경</button>' +
      '<button class="go" type="button" data-fk-go="adv">⚔️ 기초 무사수행</button>' +
      '<button class="go alt" type="button" data-fk-go="home">🏠 내 방</button>' +
      '<button class="go alt" type="button" data-fk-go="news">📰 신문 1면</button>' +
      '</div>' +
      '<button class="go wide" type="button" data-fk-go="close" style="margin-top:6px">스케줄로 돌아가기</button>';
    RG.openSheet('🛤️ ' + f.n + '의 길', h2, false);
    var body = $('sheetBody');
    if (!body) return;
    Array.prototype.forEach.call(body.querySelectorAll('[data-fk-go]'), function (b) {
      b.onclick = function () {
        var go = b.getAttribute('data-fk-go');
        sfx('click');
        try { RG.closeSheet(); } catch (e) {}
        after(180, function () {
          if (go === 'out') { var el = document.querySelector('[data-cmd="out"]'); if (el) el.click(); }
          else if (go === 'adv') { var el2 = document.querySelector('[data-cmd="adventure"]'); if (el2) el2.click(); }
          else if (go === 'home') { try { RG_IN.open('home'); } catch (e2) {} }
          else if (go === 'news') { openNews(); }
        });
      };
    });
    try { RG.save(); } catch (er6) {}
    /* 이 시트를 닫은 뒤에 이달의 변수·튜토리얼 안내가 한 장씩 이어진다 */
    after(320, afterForkPick);
  }

  /* ================================================================
     3. 이달의 변수
     ================================================================ */
  function goodsOf(townId) {
    try {
      var G = RG_STAGE2.GOODS || {};
      var out = [];
      for (var k in G) if (G[k] && G[k].town === townId) out.push({ id: k, n: G[k].n, p: G[k].base });
      return out;
    } catch (e) { return []; }
  }
  function addCargo(gid, n, costTotal) {
    try {
      var tr = RG_STAGE2.tradeState();
      var cnt = 0;
      for (var k in tr.cargo) cnt += tr.cargo[k];
      var cap = 6;
      try { cap = RG_STAGE2.cargoMax ? RG_STAGE2.cargoMax() : 6; } catch (e0) {}
      if (cnt + n > cap) { toast('짐칸이 가득 찼습니다 (' + cnt + '/' + cap + ')'); return false; }
      tr.cargo[gid] = (tr.cargo[gid] || 0) + n;
      /* 값 치른 물건은 그 값을 매입 원가로 남긴다 — 되팔 때 순이익이 부푸는 일을 막는다 */
      if (costTotal) { if (!tr.cost) tr.cost = {}; tr.cost[gid] = (tr.cost[gid] || 0) + costTotal; }
      return true;
    } catch (e) { return false; }
  }
  function statV(k) { try { return RG.statView()[k] || 0; } catch (e) { return 0; } }

  var MVS = [
    { id: 'slime', ico: '🟡', n: '황금 슬라임 출몰',
      d: '별빛 숲의 풀숲이 유난히 반짝인다. 마을 아이들이 "노란 것이 굴러다녔다"고 수군거린다. 한 번뿐인 기회다.',
      btn: '🟡 슬라임을 쫓는다',
      run: function () {
        var p = clamp(0.42 + statV('sense') / 420 + statV('str') / 560, 0.3, 0.9);
        if (Math.random() < p) {
          var g = rnd(90, 170) + (S().age - 10) * 6;
          var fx = { gold: g, sense: 1, stress: 4 };
          give(fx);
          var got = '';
          try { if (Math.random() < 0.16 && RG_PET && RG_PET.gainEgg) { RG_PET.gainEgg('normal'); got = '\n덤으로 작은 알 하나를 주웠습니다.'; } } catch (e) {}
          addNews('🟡', '황금 슬라임, 잡혔다', S().name + iga(S().name) + ' 별빛 숲에서 황금 슬라임을 쫓아냈습니다. 상인들이 몸값을 부른다고 합니다.');
          return { t: '슬라임을 붙잡았다!', b: '끈적한 금가루가 손에 묻었다. ' + RG.fxSummary(fx) + '.' + got };
        }
        give({ stress: 7 });
        return { t: '놓쳤다', b: '풀숲이 흔들리더니 노란 그림자가 숲 깊이 사라졌다. 피로 +7.' };
      } },
    { id: 'sale', ico: '🐟', n: '항구 특산물 반값 세일',
      d: '항구의 아침 시장에서 오늘만 절반 값이라며 상자째 들고 나왔다. 별빛 왕도에 가져가면 값을 받을 수 있을 것 같다.',
      btn: '🐟 상자를 산다 (70G)',
      run: function () {
        var s = S();
        if ((s.gold || 0) < 70) return { t: '지갑이 얇다', b: '상인은 어깨를 으쓱했다. 은화 70G가 필요합니다.' };
        var goods = goodsOf('port').filter(function (x) { return (x.p || 999) <= 110; });
        if (!goods.length) return { t: '상인은 오늘 쉬는 날', b: '오늘은 상자가 다 나갔다고 합니다.' };
        var g = pick(goods);
        try { RG.addGold(-70); } catch (e) { s.gold -= 70; }
        if (!addCargo(g.id, 2, 70)) { try { RG.addGold(70); } catch (e2) { s.gold += 70; } return { t: '짐칸이 가득', b: '짐을 내려놓을 자리가 없습니다.' }; }
        addNews('🐟', '항구 반값 상자, 별빛으로', '항구 시장의 반값 상자가 별빛 왕도로 넘어왔습니다. 다른 마을에 가져가면 차익이 남습니다.');
        return { t: g.n + ' 두 상자', b: '짐칸에 ' + g.n + ' ×2를 실었습니다. 다른 마을에서 팔면 차익이 남습니다. (-70G)' };
      } },
    { id: 'lea', ico: '💌', n: '레아의 깜짝 도전장',
      d: '"이번 달 살롱 초대는 나만 받았어. 재능이 있다면 증명해 봐." 레아의 편지에 향수 냄새가 진하게 배어 있다.',
      btn: '💌 도전을 받는다',
      run: function () {
        var score = statV('grace') + statV('charm') * 0.8 + statV('art') * 0.5;
        var need = 26 + (S().age - 10) * 5;
        try { RG.bondAdd('lea', score >= need ? 6 : 3); } catch (e) {}
        if (score >= need) {
          var fx = { gold: 140, charm: 1, fame: 1 };
          give(fx);
          addNews('💌', '살롱의 새 얼굴', '레아의 살롱에 초대된 ' + S().name + iga(S().name) + ' 예법과 대화로 이름을 남겼습니다.');
          return { t: '레아가 웃었다', b: '레아가 손끝으로 박수를 쳤다. "…재능이 있네. 다음엔 초대할게." ' + RG.fxSummary(fx) + ' · 인연 +6' };
        }
        give({ stress: 3 });
        return { t: '아쉽게 비겼다', b: '레아는 고개만 끄덕였다. "노력은 봤어." 인연 +3 · 피로 +3' };
      } },
    { id: 'harvest', ico: '🌾', n: '시장 풍년 할인',
      d: '들판이 넘치자 상인들이 값을 내렸다. 오늘은 바구니 하나를 채워도 몇 닢이면 된다.',
      btn: '🌾 장바구니를 든다 (40G)',
      run: function () {
        var s = S();
        if ((s.gold || 0) < 40) return { t: '값을 치를 수 없다', b: '40G가 필요합니다.' };
        try { RG.addGold(-40); } catch (e) { s.gold -= 40; }
        var fx = { stress: -10, hp: 3 };
        var gs = goodsOf('byeolbit');
        var got = '';
        if (gs.length && addCargo(pick(gs).id, 1)) got = ' · 짐칸에 특산물 1개';
        give(fx);
        return { t: '바구니가 가득', b: RG.fxSummary(fx) + got + '. 오늘 저녁은 푸짐합니다.' };
      } },
    { id: 'bard', ico: '🎵', n: '광장의 음유시인 경연',
      d: '리아가 광장에 무대를 세웠다. 관객은 많이 모였고, 노래가 끝나면 먹을 것도 나눠 준다.',
      btn: '🎵 한 곡 들으러 간다 (30G)',
      run: function () {
        var s = S();
        if ((s.gold || 0) < 30) return { t: '값이 없다', b: '30G가 필요합니다.' };
        try { RG.addGold(-30); } catch (e) { s.gold -= 30; }
        var fx = { charm: 2, art: 2, stress: -6 };
        give(fx);
        try { RG.setExpr('laugh', 4800); } catch (e2) {}
        return { t: '박수가 길었다', b: '리아가 노래 중간에 네 이름을 넣어 불렀다. ' + RG.fxSummary(fx) };
      } },
    { id: 'bounty', ico: '📜', n: '들개 떼 소탕 의뢰',
      d: '마을 의뢰판에 종이가 붙었다. "성벽 밖 들개 떼, 장정 한 명이면 충분" — 사례금이 적혀 있다.',
      btn: '📜 의뢰를 받는다',
      run: function () {
        var p = clamp(0.35 + statV('str') / 260 + statV('hp') / 400, 0.3, 0.92);
        if (Math.random() < p) {
          var fx = { gold: rnd(110, 190), str: 1, fame: 1, stress: 6 };
          give(fx);
          addNews('📜', '의뢰판의 이름', S().name + iga(S().name) + ' 마을 의뢰를 처음으로 해결했습니다. 의뢰판 한쪽에 이름이 적혔습니다.');
          return { t: '의뢰 완료', b: '들개 떼가 성벽 밖으로 물러났다. 사례금을 받았다. ' + RG.fxSummary(fx) };
        }
        give({ hp: -2, stress: 9 });
        return { t: '쫓겨 돌아왔다', b: '숫자가 너무 많았다. 팔꿈치를 긁고 돌아왔다. 체력 -2 · 피로 +9' };
      } },
    { id: 'meteor', ico: '🌠', n: '유성우 예보',
      d: '사제가 말했다. "오늘 밤 하늘이 열립니다." 마을 사람들이 지붕 위로 올라가 별을 세고 있다.',
      btn: '🌠 밤에 소원을 빈다',
      run: function () {
        var fx = { sense: 2, faith: 1, stress: -5 };
        give(fx);
        try { if (window.RG_ALBUM) RG_ALBUM.add('🌠', '유성우', '별이 떨어지는 동안 소원을 빌었다. 열 살의 소원은 아직 말하지 않기로 했다.'); } catch (e) {}
        return { t: '별이 쏟아졌다', b: '소원을 빌자 마을이 조용해졌다. ' + RG.fxSummary(fx) };
      } },
    { id: 'caravan', ico: '🐫', n: '카라반 도착',
      d: '사막에서 온 대상단이 성문 밖에 천막을 폈다. 값을 부르면 뭐든 조금씩 깎아 준다고 한다.',
      btn: '🐫 흥정해 본다',
      run: function () {
        var p = clamp(0.4 + statV('charm') / 320 + statV('grace') / 500, 0.3, 0.92);
        if (Math.random() < p) {
          var g = rnd(70, 150);
          give({ gold: g, charm: 1 });
          return { t: '흥정 성공', b: '카라반 상인이 웃으며 값을 깎아 주고 덤까지 얹었다. +' + g + 'G · 매력 +1' };
        }
        give({ stress: 2 });
        return { t: '값이 오히려 올랐다', b: '상인은 고개를 저었다. "이 값이면 남는 게 없어." 피로 +2' };
      } }
  ];

  function mvFor(age, month) {
    var idx = (age * 12 + month) % MVS.length;
    return MVS[idx];
  }
  function ensureMonthVar(showIt) {
    var e = E(), s = S();
    if (!e || !s) return;
    var k = monthKey(s);
    if (e.mv.k === k) {
      if (showIt && !e.mv.used) queue('mv');
      return;
    }
    var m = mvFor(s.age, s.month);
    e.mv = { k: k, id: m.id, used: 0 };
    /* 이전 달 변수는 저절로 사라진다 */
    if (showIt !== false) queue('mv');
    try { RG.save(); } catch (er) {}
  }
  function mvById(id) {
    for (var i = 0; i < MVS.length; i++) if (MVS[i].id === id) return MVS[i];
    return MVS[0];
  }
  function openMonthVar() {
    css();
    var e = E(), s = S();
    if (!e || !s) return;
    var m = mvById(e.mv.id);
    if (!m) return;
    var used = !!e.mv.used;
    var h = '<div class="eh-mv-top"><span class="eh-mv-ico">' + m.ico + '</span><div>' +
      '<b>이달의 변수 · ' + esc(m.n) + '</b><span>' + s.age + '세 ' + s.month + '월에만 열리는 기회</span></div></div>' +
      '<div class="eh-mv-tag">' + (used ? '이번 달 기회는 이미 썼습니다' : '이번 달 한 번') + '</div>' +
      '<p class="eh-mv-body">' + esc(m.d) + '</p>' +
      '<div class="sheet-btns" style="margin-top:10px">' +
      (used ? '' : '<button class="go wide" type="button" data-mv="act">' + esc(m.btn) + '</button>') +
      '<button class="go alt wide" type="button" data-mv="close">' + (used ? '닫기' : '이번 달은 넘긴다') + '</button>' +
      '</div>' +
      '<p class="sheet-note" style="margin-top:8px">이달의 변수는 매달 바뀝니다. 스케줄 위 카드에서 언제든 다시 볼 수 있습니다.</p>';
    RG.openSheet('🎲 이달의 변수', h, false, 'event');
    var body = $('sheetBody');
    if (!body) return;
    var done = false;
    Array.prototype.forEach.call(body.querySelectorAll('[data-mv]'), function (b) {
      b.onclick = function () {
        var act = b.getAttribute('data-mv');
        if (done) return;
        if (act === 'close') { sfx('click'); try { RG.closeSheet(); } catch (e2) {} return; }
        done = true; e.mv.used = 1; sfx('ok');
        var res = { t: '', b: '' };
        try { res = m.run() || res; } catch (er) { res = { t: '아무 일도 없었다', b: '이번 달의 기회는 조용히 지나갔다.' }; }
        try { RG.save(); } catch (er2) {}
        var h2 = '<div class="eh-mv-top"><span class="eh-mv-ico">' + m.ico + '</span><div><b>' + esc(res.t) + '</b>' +
          '<span>이달의 변수 · ' + esc(m.n) + '</span></div></div>' +
          '<p class="eh-mv-body">' + esc(res.b) + '</p>' +
          '<div class="sheet-btns" style="margin-top:10px"><button class="go wide" type="button" data-mv="close">닫기</button></div>';
        RG.openSheet('🎲 이달의 변수', h2, false, 'event');
        var b2 = $('sheetBody');
        if (b2) {
          Array.prototype.forEach.call(b2.querySelectorAll('[data-mv]'), function (bb) {
            bb.onclick = function () { sfx('click'); try { RG.closeSheet(); } catch (e3) {} };
          });
        }
      };
    });
  }
  /* 스케줄 상단 카드 */
  function planChipHTML() {
    var e = E(), s = S();
    if (!e || !s) return '';
    var h = '';
    if (!e.fork && s.age === 10 && s.month <= 2) {
      h += '<div class="eh-chip"><span class="ic">🛤️</span><div class="tx"><b>운명의 진로 갈림길</b>' +
        '<i>어떤 여왕을 키울지 아직 정하지 않았습니다</i></div>' +
        '<button type="button" data-act="early" data-id="fork">고르기</button></div>';
    }
    if (e.mv && e.mv.k === monthKey(s)) {
      var m = mvById(e.mv.id);
      if (m) {
        h += '<div class="eh-chip' + (e.mv.used ? ' done' : '') + '"><span class="ic">' + m.ico + '</span>' +
          '<div class="tx"><b>이달의 변수 · ' + esc(m.n) + '</b><i>' +
          (e.mv.used ? '이번 달 기회를 썼습니다' : '이번 달 한 번, 기회를 잡을 수 있습니다') +
          '</i></div><button type="button" data-act="early" data-id="mv">' + (e.mv.used ? '보기' : '열기') + '</button></div>';
      }
    }
    var pend = pendingMS();
    if (pend.length) {
      h += '<div class="eh-chip"><span class="ic">📰</span><div class="tx"><b>마을이 먼저 알아봤습니다</b>' +
        '<i>' + esc(pend.map(function (x) { return x.n; }).join(' · ')) + '</i></div>' +
        '<button type="button" data-act="early" data-id="news">신문</button></div>';
    }
    return h ? '<div class="eh-chips">' + h + '</div>' : '';
  }

  /* ================================================================
     4. 세상의 반응 — 신문 1면 · 내 방 · 표정 · 이름
     ================================================================ */
  var MS = [
    { id: 'egg', n: '광장의 알', ico: '🥚' },
    { id: 'firstTalk', n: '광장의 첫 소절', ico: '🎵' },
    { id: 'fork', n: '첫 갈림길', ico: '🛤️' },
    { id: 'firstClass', n: '첫 수업', ico: '📚', test: function (s) { return Object.keys(s.classCnt || {}).length > 0; } },
    { id: 'firstJob', n: '첫 아르바이트', ico: '🪙', test: function (s) { return Object.keys(s.jobCnt || {}).length > 0; } },
    { id: 'firstBattle', n: '첫 승리', ico: '⚔️', test: function () { return ((S() || {}).rivalWins || 0) > 0 || (RG.clearCount ? RG.clearCount() > 0 : false); } },
    { id: 'firstTrade', n: '첫 교역', ico: '⚖️', test: function (s) { return !!(s.trade && s.trade.trips > 0); } }
  ];
  function pendingMS() {
    var e = E(), s = S();
    if (!e || !s) return [];
    return MS.filter(function (m) {
      if (m.id === 'egg' || m.id === 'firstTalk' || m.id === 'fork') return false;
      if (e.ms[m.id]) return false;
      try { return !!(m.test && m.test(s)); } catch (er) { return false; }
    });
  }
  function addNews(ico, title, body) {
    var e = E();
    if (!e) return;
    e.news.unshift({ ico: ico, t: title, b: body, age: S().age, month: S().month, at: Date.now() });
    if (e.news.length > 24) e.news.length = 24;
    try { RG.save(); } catch (er) {}
  }
  function homeGift() {
    try {
      var h = (window.RG_STAGE2 && RG_STAGE2.homeState) ? RG_STAGE2.homeState() : null;
      if (!h) return false;
      if (!h.items) h.items = [];
      if (h.items.some(function (x) { return x.id === 'flowpot'; })) return false;
      if (h.items.length >= 8) return false;
      h.items.push({ id: 'flowpot' });
      if (window.RG_STAGE2.refreshMyRoom) RG_STAGE2.refreshMyRoom();
      return true;
    } catch (e) { return false; }
  }
  var REACT = { hold: 0 };
  function react(ms) {
    var e = E(), s = S();
    if (!e || !s || e.ms[ms.id]) return;
    e.ms[ms.id] = stamp();
    var ico = ms.ico || '📰';
    var title = '', body = '';
    var nm = s.name;
    if (ms.id === 'firstClass') {
      title = nm + ', 첫 수업을 듣다';
      body = '학당의 문이 처음 열렸습니다. 선생은 "' + nm + '"의 이름을 두 번 불렀다고 합니다.';
    } else if (ms.id === 'firstJob') {
      title = nm + ', 처음으로 품을 팔다';
      body = '마을 사람들이 "저택 아가씨가 값을 받고 일했다"며 웃었습니다. 나쁜 웃음은 아니었습니다.';
    } else if (ms.id === 'firstBattle') {
      title = nm + ', 처음으로 이겼다';
      body = '성문 밖에서의 첫 승리. 기사단 연병장에 그 이야기가 하루 만에 퍼졌습니다.';
    } else if (ms.id === 'firstTrade') {
      title = nm + ', 장부를 펼치다';
      body = '짐을 싣고 마을을 옮겨 다닌 첫 장부. 상인들은 "장부를 아는 아이는 속이지 못한다"고 했습니다.';
    }
    var gift = '';
    if (!e.firstGift) { if (homeGift()) { e.firstGift = 1; gift = ' 🏠 내 방에 첫 장식이 놓였습니다.'; } }
    addNews(ico, title, body + gift);
    try { RG.setExpr('laugh', 4600); } catch (er) {}
    try { RG.save(); } catch (er2) {}
    reactCard(ico, title, gift);
  }
  var REACT = { hold: 0, pending: null, obs: null };
  /* 활동 장면(활동 화면)이 열려 있는가? */
  function sceneOpen() {
    var l = $('sceneLayer');
    return !!(l && !l.hidden);
  }
  /* 2026-12-12 — 장면이 열려 있으면 신문 카드를 그 위에 띄우지 않는다.
     카드가 상순/중순/하순 탭과 오른쪽 딸 초상화를 덮어 화면을 가렸다.
     장면이 닫히면 그때 이어서 띄운다. */
  function watchScene() {
    if (REACT.obs) return;
    var l = $('sceneLayer');
    if (!l || !window.MutationObserver) return;
    try {
      REACT.obs = new MutationObserver(function () {
        if (sceneOpen()) { hideReact(true); return; }
        var p = REACT.pending;
        if (p) { REACT.pending = null; after(420, function () { showReact(p.ico, p.title, p.extra); }); }
      });
      REACT.obs.observe(l, { attributes: true, attributeFilter: ['hidden'] });
    } catch (e) { REACT.obs = null; }
  }
  function reactCard(ico, title, extra) {
    watchScene();
    if (sceneOpen()) {
      REACT.pending = { ico: ico, title: title, extra: extra };
      return;
    }
    showReact(ico, title, extra);
  }
  function showReact(ico, title, extra) {
    css();
    var d = $('ehReact');
    if (!d) {
      d = document.createElement('div');
      d.id = 'ehReact'; d.className = 'eh-react'; d.hidden = true;
      d.innerHTML = '<span class="ic"></span><div class="tx"><b>별빛 왕도 신문 · 1면</b><p></p></div>' +
        '<button type="button" id="ehReactOpen">1면 보기</button>' +
        '<button type="button" id="ehReactX" aria-label="닫기">✕</button>';
      document.body.appendChild(d);
      $('ehReactOpen').addEventListener('click', function () { hideReact(); openNews(); });
      $('ehReactX').addEventListener('click', function () { hideReact(); });
    }
    d.querySelector('.ic').textContent = ico;
    var ttl = earlyTitle();
    d.querySelector('.tx p').innerHTML = '<b>' + esc(title) + '</b>' + (extra ? esc(extra) : '') +
      '<span class="eh-name-tag">마을이 부르는 이름 · ' + esc(ttl) + '</span>';
    if (sceneOpen()) { REACT.pending = { ico: ico, title: title, extra: extra }; return; }
    d.hidden = false;
    d.classList.remove('out');
    if (REACT.hold) clearTimeout(REACT.hold);
    REACT.hold = setTimeout(hideReact, 7200);
  }
  function hideReact(now) {
    var d = $('ehReact');
    if (!d || d.hidden) return;
    if (now) { d.hidden = true; d.classList.remove('out'); if (REACT.hold) { clearTimeout(REACT.hold); REACT.hold = 0; } return; }
    d.classList.add('out');
    after(280, function () { d.hidden = true; });
    if (REACT.hold) { clearTimeout(REACT.hold); REACT.hold = 0; }
  }
  function earlyTitle() {
    var e = E();
    if (!e) return '';
    var n = Object.keys(e.ms).length;
    if (n >= 6) return '별빛 왕도의 새 별';
    if (n >= 4) return '광장에서 이름이 불리는 아이';
    if (n >= 2) return '광장의 아이';
    return '이제 막 걸음을 뗀 아이';
  }
  function newsThumb(ico) {
    try {
      var keys = { '\uD83E\uDD5A': 'pet.otter.0', '\uD83E\uDD5B': 'bld.inn2', '\uD83D\uDEE4': 'bld.castle2',
        '\uD83D\uDCDA': 'bld.academy2', '\uD83E\uDE99': 'bld.mart2', '\u2694\uFE0F': 'bld.barracks2',
        '\u2696\uFE0F': 'bld.mart2', '\uD83D\uDFE1': 'bld.temple2', '\uD83D\uDC1F': 'bld.lighthouse',
        '\uD83C\uDFA8': 'bld.lea2', '\uD83E\uDDFA': 'bld.guild2', '\uD83D\uDCDC': 'bld.castle2',
        '\uD83C\uDFB5': 'bld.inn2', '\uD83C\uDF3E': 'bld.mart2', '\uD83D\uDC10': 'bld.castle2' };
      var k = keys[ico] || 'bld.castle2';
      if (window.RG_A2) return RG_A2.uri(k) || '';
    } catch (e) {}
    return '';
  }
  function openNews() {
    css();
    var e = E(), s = S();
    if (!e || !s) return;
    var h = '<p class="eh-name">' + esc(s.name) + ' · ' + s.age + '세 ' + s.month + '월 · 마을이 부르는 이름 <b>' +
      esc(earlyTitle()) + '</b></p>';
    if (!e.news.length) {
      h += '<p class="sheet-note">아직 첫 지면이 비어 있습니다. 작은 일 하나만 해도 기자가 달려옵니다.</p>';
    }
    e.news.slice(0, 6).forEach(function (n, i) {
      var th = newsThumb(n.ico);
      h += '<div class="eh-news-lead">' + (th ? '<img src="' + th + '" alt="">' : '') +
        '<div><div class="h">' + (i === 0 ? '〈1면〉 ' : '') + esc(n.t) + '</div>' +
        '<p>' + esc(n.b) + '</p><i>' + n.age + '세 ' + n.month + '월 · 별빛 왕도 신문</i></div></div>';
    });
    /* 기존 신문의 다른 기사도 아래에 붙인다 */
    try {
      var base = window.RG_NEWS && RG_NEWS.build ? RG_NEWS.build() : null;
      if (base && base.items && base.items.length) {
        h += '<p class="sheet-note" style="margin-top:10px"><b>그 밖의 지면</b></p><div class="news-sheet">';
        base.items.slice(0, 4).forEach(function (a) {
          var th2 = '';
          try { if (a.img && window.RG_A2) th2 = RG_A2.uri(a.img) || ''; } catch (e5) {}
          h += '<div class="eh-news-lead">' + (th2 ? '<img src="' + th2 + '" alt="">' : '') +
            '<div><div class="h">' + esc(a.ico || '·') + ' ' + esc(a.t) + '</div>' +
            '<p>' + esc(a.b) + '</p><i>별빛 왕도 신문</i></div></div>';
        });
        h += '</div>';
      }
    } catch (e6) {}
    RG.openSheet('📰 별빛 왕도 신문', h, false);
  }

  /* ================================================================
     액션 라우터 (스케줄 카드 버튼)
     ================================================================ */
  function bindAct() {
    try {
      RG.acts = RG.acts || {};
      RG.acts.early = function (id) {
        sfx('click');
        if (id === 'fork') {
          if (E().fork) { toast('이미 진로를 정했습니다'); return; }
          openFork(); return;
        }
        if (id === 'mv') { openMonthVar(); return; }
        if (id === 'news') { openNews(); return; }
      };
    } catch (e) {}
  }

  /* ================================================================
     반응 감시 (1초 간격 · 코어 훅 없이 상태만 본다)
     ================================================================ */
  var tickT = 0;
  function tick() {
    if (document.hidden) return;
    var s = S();
    if (!s || s.ended) return;
    if (OP.on) {
      /* 오프닝 레이어가 어떤 이유로 닫혔으면 감시를 다시 켠다 */
      var ol = $('ehOpen');
      if (ol && !ol.hidden) return;
      OP.on = false;
      try { cancelAnimationFrame(OP.raf); } catch (e0) {}
    }
    var e = E();
    if (!e) return;
    /* 갈림길 시트가 어떤 이유로 닫혔는데 아직 고르지 않았다면 안내를 막고 있던 잠금을 푼다 */
    if (HOLD && !sheetOpen() && DEFER === null) after(0, afterForkPick);
    var pend = pendingMS();
    if (pend.length) react(pend[0]);
    /* 10세 1~2월인데 갈림길을 아직 안 골랐으면 카드로 다시 안내 */
    if (!e.fork && s.age === 10 && s.month > 2) e.fork = 'auto';
  }

  /* ================================================================
     game.js 훅 API
     ================================================================ */
  window.EARLY = {
    /* 새 게임: 오프닝을 열면 true (game.js는 튜토리얼 인사말을 미룬다) */
    onNewGame: function () {
      var e = E();
      if (!e) return false;
      e.open = 0;
      e.mv = { k: '', id: '', used: 0 };
      after(620, function () {
        try { opStart(); } catch (er) { if (window.console) console.warn('opening', er); opEnd(true); }
      });
      return true;
    },
    onMonthEnd: function () {
      /* 월말: 이번 달 반응을 한 번 더 확인하고 저장 */
      try { tick(); } catch (e) {}
    },
    onMonthStart: function () {
      try { ensureMonthVar(); } catch (e) {}
      try { tick(); } catch (e2) {}
    },
    onLoad: function () {
      var e = E();
      if (!e) return;
      if (!e.open) e.open = 1;         /* 예전 세이브는 오프닝을 건너뛴 것으로 본다 */
      try { ensureMonthVar(); } catch (er) {}
      after(900, function () {
        if (!savedFork()) { if (S() && S().age === 10 && S().month <= 2) queue('fork'); }
        else { var q = Q[Q.length - 1]; if (q && q.type === 'fork') Q.pop(); }
      });
    },
    planChipHTML: planChipHTML,
    /* 자동 검수·밸런스 시뮬레이션에서 초반 팝업을 띄우지 않는다 */
    quiet: function (v) { QUIET = !!v; if (QUIET) Q.length = 0; },
    news: openNews,
    fork: openFork,
    mv: openMonthVar,
    state: function () { return E(); },
    opening: function () { return OP.on; },
    /* 갈림길을 고르는 동안에는 코어의 초반 카드(목표 선택 등)도 띄우지 않는다 */
    blockCards: function () { return HOLD; },
    /* 검수용 읽기 전용 좌표 (자동 테스트가 실제 탭 위치를 계산할 때만 쓴다) */
    _op: function () {
      return { on: OP.on, px: OP.px, py: OP.py, ox: OP.ox, oy: OP.oy, ts: OP.ts,
        egg: SPOT.egg, bard: SPOT.bard, doneEgg: OP.doneEgg, doneTalk: OP.doneTalk, dlg: OP.dlg };
    }
  };
  function savedFork() { var e = E(); return e && !!e.fork; }

  /* ================================================================
     수치 변화 연출 — 골드·능력치가 바뀌면 살짝 튄다 (코어 훅 없이 DOM 변화만 본다)
     ================================================================ */
  function pulseNode(el, cls) {
    if (!el) return;
    el.classList.remove(cls);
    void el.offsetWidth;
    el.classList.add(cls);
    setTimeout(function () { try { el.classList.remove(cls); } catch (e) {} }, 620);
  }
  function watchNumbers() {
    var gold = $('tbGold');
    if (gold && !gold.dataset.ehWatch) {
      gold.dataset.ehWatch = '1';
      var lastG = gold.textContent;
      try {
        new MutationObserver(function () {
          var now = gold.textContent;
          if (now === lastG) return;
          lastG = now;
          var box = gold.parentNode;
          if (box && box.classList) pulseNode(box, 'pulse');
        }).observe(gold, { childList: true, characterData: true, subtree: true });
      } catch (e) {}
    }
    var stats = $('stats');
    if (stats && !stats.dataset.ehWatch) {
      stats.dataset.ehWatch = '1';
      var snap = [];
      var read = function () {
        var out = [];
        Array.prototype.forEach.call(stats.querySelectorAll('.st-n'), function (n) {
          out.push(String(n.textContent || '').replace(/[^\d.-]/g, ''));
        });
        return out;
      };
      snap = read();
      var queue = 0;
      try {
        new MutationObserver(function () {
          if (queue) return;
          queue = setTimeout(function () {
            queue = 0;
            if (!S() || S().ended) return;
            var nowS = read();
            var nodes = stats.querySelectorAll('.st-n');
            for (var i = 0; i < nowS.length && i < nodes.length; i++) {
              if (nowS[i] === snap[i]) continue;
              var a = parseFloat(snap[i]), b = parseFloat(nowS[i]);
              snap[i] = nowS[i];
              if (!isFinite(a) || !isFinite(b) || a === b) continue;
              pulseNode(nodes[i], b > a ? 'stat-up' : 'stat-down');
            }
            snap = nowS;
          }, 80);
        }).observe(stats, { childList: true, characterData: true, subtree: true });
      } catch (e2) {}
    }
  }

  /* 시트가 닫히면 밀려 있던 큐·안내를 이어 간다 */
  function hookSheetClose() {
    try {
      if (!RG.closeSheet || RG.closeSheet.__ehHook) return;
      var orig = RG.closeSheet;
      var wrapped = function () {
        var r = orig.apply(this, arguments);
        try {
          after(180, function () {
            if (DEFER) deferStep(300);
            pumpSoon(320);
          });
        } catch (e) {}
        return r;
      };
      wrapped.__ehHook = 1;
      RG.closeSheet = wrapped;
    } catch (e2) {}
  }

  /* ---------------- 초기화 ---------------- */
  function init() {
    css();
    bindAct();
    hookSheetClose();
    watchNumbers();
    if (tickT) clearInterval(tickT);
    tickT = setInterval(tick, 1100);
    /* 화면 복귀 시 표정·카드 정리 */
    document.addEventListener('visibilitychange', function () {
      if (!document.hidden) { try { tick(); } catch (e) {} }
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
