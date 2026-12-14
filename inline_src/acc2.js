/* ================= 여왕이 되는 시간 — acc2.js =================
   장신구 13종을 고화질 WebP 오리지널 일러스트로 캐릭터 위에 얹는다.
   - 좌표계: 캐릭터 이미지와 같은 660x1000 캔버스(비율 고정). 레이어의 실제 픽셀 상자는
     <img> 의 object-fit: contain 결과와 정확히 일치시킨다(런타임 계산).
   - 기준점(ANCH): 이미지별 눈 중심·눈 간격(E)·머리 윗선·턱·목·가슴을 실측한 값(360x545 좌표).
   - 모든 크기·오프셋은 E(눈 간격) 배수 → 나이대·의상별 머리 크기 차이를 그대로 따라간다.
   ================================================================ */
(function () {
  'use strict';
  var CW = 660, CH = 1000;           /* 기준 캔버스(폭 660 고정) */

  /* 원본 webp 픽셀 크기(비율 계산용) */
  var NAT = {"wreath": [320, 266], "tiara": [340, 255], "ribbon": [240, 252], "glasses": [340, 167], "pearl": [300, 294], "ruby": [140, 462], "brooch": [200, 222], "beret": [300, 200], "butterfly": [220, 297], "snowpin": [200, 369], "starear": [150, 375], "moonlace": [300, 200], "rose": [200, 288]};
  /* 안경은 '렌즈 중심 사이 거리'를 눈 간격에 맞춰 크기를 정한다(알파 구멍 실측값) */
  var LENS = {"glasses": 161.4};

  /* 이미지별 실측 기준점: [눈x, 눈y, 눈간격E, 머리윗선, 턱, 목, 가슴] (360x545) */
  var ANCH = {"girl_child.webp": [208.0, 182.0, 70.0, 91.0, 232.4, 240.8, 325.5, 435.0, -14.0, 1], "girl_child_academy.webp": [229.0, 170.0, 73.0, 75.1, 222.6, 231.4, 319.6, 435.0, -12.0, 1], "girl_child_cloak.webp": [226.0, 129.0, 74.0, 32.8, 182.3, 191.2, 280.7, 435.0, -16.0, 1], "girl_child_dancer.webp": [209.0, 191.0, 74.0, 94.8, 244.3, 253.2, 342.7, 435.0, -13.0, 1], "girl_child_dress.webp": [212.0, 151.0, 61.0, 71.7, 194.9, 202.2, 276.0, 435.0, -16.0, 1], "girl_child_knight.webp": [232.0, 169.0, 64.5, 85.1, 215.4, 223.1, 301.2, 435.0, -11.0, 1], "girl_child_resort.webp": [219.0, 181.0, 63.5, 98.5, 226.7, 234.3, 311.2, 435.0, -11.0, 1], "girl_child_suit.webp": [224.0, 186.0, 70.5, 94.3, 236.8, 245.3, 330.5, 435.0, -6.0, 1], "girl_teen.webp": [191.0, 189.0, 69.5, 98.6, 239.0, 247.3, 331.5, 435.0, -15.0, 1], "girl_teen_academy.webp": [197.0, 180.0, 49.5, 115.6, 215.6, 221.5, 281.5, 435.0, 16.0, 1], "girl_teen_cloak.webp": [223.0, 122.0, 58.0, 46.6, 163.8, 170.8, 240.9, 435.0, -13.0, 1], "girl_teen_dancer.webp": [194.0, 185.0, 70.0, 94.0, 235.4, 243.8, 328.5, 435.0, -12.0, 1], "girl_teen_dress.webp": [225.0, 151.0, 65.5, 65.8, 198.2, 206.1, 285.3, 435.0, -9.0, 1], "girl_teen_knight.webp": [230.0, 165.0, 66.5, 78.5, 212.9, 220.9, 301.3, 435.0, 10.0, 1], "girl_teen_resort.webp": [216.0, 175.0, 60.0, 97.0, 218.2, 225.4, 298.0, 435.0, -14.0, 1], "girl_teen_suit.webp": [202.0, 191.0, 62.0, 110.4, 235.6, 243.0, 318.1, 435.0, -14.0, 1], "girl_child_starcourt.webp": [176.9, 104.5, 43.8, 22.0, 147.0, 156.6, 197.4, 360.0, 0.0, 0], "girl_child_start_drifter.webp": [183.4, 85.3, 35.1, 14.0, 121.0, 128.7, 161.4, 360.0, 0.0, 0], "girl_child_start_knight.webp": [176.2, 95.7, 39.0, 14.0, 133.0, 141.6, 177.9, 360.0, 0.0, 0], "girl_child_start_mage.webp": [183.0, 98.8, 38.5, 14.0, 136.0, 144.5, 180.3, 360.0, 0.0, 0], "girl_child_start_merchant.webp": [176.3, 96.6, 39.6, 15.0, 134.0, 142.7, 179.6, 360.0, 0.0, 0], "girl_child_start_noble.webp": [186.8, 96.3, 39.5, 15.0, 134.0, 142.7, 179.5, 360.0, 0.0, 0], "girl_child_winter.webp": [176.8, 105.0, 44.1, 22.0, 148.0, 157.7, 198.7, 360.0, 0.0, 0], "girl_late.webp": [200.0, 69.0, 27.2, 15.0, 103.0, 109.0, 134.3, 360.0, 0.0, 0], "girl_late_academy.webp": [177.7, 123.4, 33.9, 59.0, 160.0, 167.5, 199.0, 360.0, 0.0, 0], "girl_late_cloak.webp": [177.6, 158.0, 30.2, 94.0, 190.0, 196.7, 224.8, 360.0, 0.0, 0], "girl_late_dancer.webp": [163.8, 197.0, 27.6, 144.0, 227.0, 233.1, 258.7, 360.0, 0.0, 0], "girl_late_dress.webp": [175.1, 247.9, 24.2, 199.0, 272.0, 277.3, 299.8, 360.0, 0.0, 0], "girl_late_knight.webp": [178.6, 123.5, 33.6, 54.0, 159.0, 166.4, 197.6, 360.0, 0.0, 0], "girl_late_resort.webp": [177.9, 115.7, 36.2, 46.0, 152.0, 160.0, 193.6, 360.0, 0.0, 0], "girl_late_starcourt.webp": [175.3, 66.7, 27.8, 13.0, 100.0, 106.1, 132.0, 360.0, 0.0, 0], "girl_late_suit.webp": [177.7, 120.8, 35.7, 56.0, 158.0, 165.8, 199.0, 360.0, 0.0, 0], "girl_late_winter.webp": [176.9, 64.7, 28.7, 13.0, 98.0, 104.3, 131.0, 360.0, 0.0, 0], "girl_teen_starcourt.webp": [175.1, 72.5, 28.5, 16.0, 107.0, 113.3, 139.7, 360.0, 0.0, 0], "girl_teen_winter.webp": [177.9, 72.5, 30.3, 16.0, 106.0, 112.7, 140.9, 360.0, 0.0, 0]};

  /* 배치 규칙
     a   : 기준(eyes=눈중심, head=눈중심 기준 위, side=옆머리, neck=목(위끝), ear=귀이(위끝), chest=가슴)
     wt  : 폭 (E 배수)
     dx  : 좌우 (E 배수, +면 오른쪽)
     dy  : 상하 (E 배수, +면 아래)
     rot : 회전(도) */
  /* 전신 일러스트 세트(360x545) */
  var PLACE_FULL = {
    wreath:    { a: 'eyes',  wt: 2.25, dx: 0.00, dy: -0.40, rot: -3, pv: [0.50, 0.94], tl: 0.7 },
    tiara:     { a: 'eyes',  wt: 2.25, dx: 0.00, dy: -0.46, rot: 0, pv: [0.50, 0.96], tl: 0.7 },
    beret:     { a: 'eyes',  wt: 1.98, dx: 0.03, dy: -0.52, rot: -14, pv: [0.50, 0.95], tl: 0.8 },
    ribbon:    { a: 'side',  wt: 0.74, dx: -0.80, dy: -0.62, rot: 12, mir: 1, pv: [0.5, 0.5], tl: 1 },
    butterfly: { a: 'side',  wt: 0.58, dx: -0.80, dy: -0.66, rot: -8, mir: 1, pv: [0.5, 0.5], tl: 1 },
    snowpin:   { a: 'side',  wt: 0.46, dx: -0.74, dy: -0.62, rot: 10, mir: 1, pv: [0.5, 0.5], tl: 1 },
    glasses:   { a: 'eyes',  pv: [0.498, 0.377], lensSep: 1.0, dx: 0.00, dy: 0.02, rot: 0, tl: 1 },
    pearl:     { a: 'neck',  wt: 1.30, dx: 0.00, dy: -0.06, rot: 0, pv: [0.5, 0.02], tl: 0.25 },
    moonlace:  { a: 'neck',  wt: 1.15, dx: 0.00, dy: -0.10, rot: 0, pv: [0.5, 0.02], tl: 0.25 },
    ruby:      { a: 'ear',   wt: 0.26, dx: 0.86, dy: 0.16, rot: 0, pv: [0.5, 0.02], pair: 1, tl: 0 },
    starear:   { a: 'ear',   wt: 0.44, dx: 0.84, dy: 0.10, rot: 0, pv: [0.5, 0.02], pair: 1, tl: 0 },
    brooch:    { a: 'chest', wt: 0.74, dx: -0.54, dy: -0.22, rot: 0, pv: [0.5, 0.5], tl: 0 },
    rose:      { a: 'chest', wt: 0.82, dx: -0.38, dy: -0.26, rot: -6, pv: [0.5, 0.5], tl: 0 }
  };

  /* HD 흉상 세트(435x660) — 머리·얼굴 비율이 달라 따로 잡는다 */
  /* HD 흉상 세트(435x660) — 단위는 '실제 눈 간격(E)'. pv=이미지 안에서 기준이 되는 점(0~1) */
  var PLACE_BUST = {
    wreath:    { a: 'eyes',  wt: 2.05, dx: 0.00, dy: -0.52, rot: -3, pv: [0.50, 0.94], tl: 0.7 },
    tiara:     { a: 'eyes',  wt: 1.90, dx: 0.00, dy: -0.60, rot: 0, pv: [0.50, 0.96], tl: 0.7 },
    beret:     { a: 'eyes',  wt: 1.95, dx: 0.04, dy: -0.50, rot: -14, pv: [0.50, 0.95], tl: 0.8 },
    ribbon:    { a: 'side',  wt: 0.55, dx: -0.80, dy: -0.42, rot: 12, mir: 1, pv: [0.5, 0.5], tl: 1 },
    butterfly: { a: 'side',  wt: 0.44, dx: -0.80, dy: -0.48, rot: -8, mir: 1, pv: [0.5, 0.5], tl: 1 },
    snowpin:   { a: 'side',  wt: 0.34, dx: -0.78, dy: -0.40, rot: 10, mir: 1, pv: [0.5, 0.5], tl: 1 },
    glasses:   { a: 'eyes',  pv: [0.498, 0.377], lensSep: 0.80, dx: 0.00, dy: 0.02, rot: 0, tl: 1 },
    pearl:     { a: 'neck',  wt: 1.12, dx: 0.00, dy: 0.05, rot: 0, pv: [0.5, 0.02], tl: 0.25 },
    moonlace:  { a: 'neck',  wt: 1.04, dx: 0.00, dy: 0.07, rot: 0, pv: [0.5, 0.02], tl: 0.25 },
    ruby:      { a: 'ear',   wt: 0.16, dx: 0.86, dy: 0.20, rot: 0, pv: [0.5, 0.02], pair: 1, tl: 0 },
    starear:   { a: 'ear',   wt: 0.19, dx: 0.84, dy: 0.18, rot: 0, pv: [0.5, 0.02], pair: 1, tl: 0 },
    brooch:    { a: 'chest', wt: 0.50, dx: -0.38, dy: -0.05, rot: 0, pv: [0.5, 0.5], tl: 0 },
    rose:      { a: 'chest', wt: 0.58, dx: -0.40, dy: -0.06, rot: -6, pv: [0.5, 0.5], tl: 0 }
  };


  var PLACE = PLACE_FULL;




  /* 이미지별 미세 보정: { 이미지키: { dw, dx, dy, e: {id:{dx,dy,dw,rot}} } } */
  var OVER = {};

  function has(k) { return !!ANCH[k]; }
  function baseKey(stage) { return 'girl_' + stage + '.webp'; }

  /* game.js girlSrc 와 같은 규칙으로 지금 화면의 캐릭터 이미지 키를 구한다 */
  function keyFor(stage, outfit) {
    var o = outfit || 'basic';
    if (o.indexOf('start_') === 0) {
      if (stage === 'child') {
        var ck = 'girl_child_' + o + '.webp';
        return has(ck) ? ck : baseKey(stage);
      }
      o = ({ start_noble: 'dress', start_knight: 'knight', start_mage: 'suit',
             start_merchant: 'basic', start_drifter: 'cloak' })[o] || 'basic';
    }
    var k = (o === 'basic') ? baseKey(stage) : ('girl_' + stage + '_' + o + '.webp');
    return has(k) ? k : baseKey(stage);
  }

  function A(p) { try { return window.A ? window.A(p) : p; } catch (e) { return p; } }

  /* 레이어 상자를 <img> 의 실제 표시 영역(object-fit: contain / object-position 50% 100%)에 맞춘다 */
  function fit(layer, img) {
    if (!img || !layer) return null;
    var ow = img.offsetWidth, oh = img.offsetHeight;
    if (!ow || !oh) return null;
    var nw = img.naturalWidth || 360, nh = img.naturalHeight || 545;
    var ar = nw / nh;
    var cw = Math.min(ow, oh * ar), ch = cw / ar;
    var left = (ow - cw) / 2, top = oh - ch;
    layer.style.left = left + 'px';
    layer.style.top = top + 'px';
    layer.style.width = cw + 'px';
    layer.style.height = ch + 'px';
    return { w: cw, h: ch, img: img };
  }

  function ensure(host) {
    var layer = host.querySelector(':scope > .acc2');
    if (!layer) {
      layer = document.createElement('div');
      layer.className = 'acc2';
      layer.setAttribute('aria-hidden', 'true');
      host.appendChild(layer);
    }
    return layer;
  }

  /* host: <img> 자신 | .acc-layer 상자 | <img> 를 품은 컨테이너 — 어느 쪽이든 받는다 */
  function resolve(host) {
    var img = null, layer = null;
    if (!host || !host.tagName) return null;
    if (host.tagName === 'IMG') { img = host; layer = ensure(host.parentNode); }
    else if (host.classList && host.classList.contains('acc-layer')) {
      layer = host;
      img = host.parentNode ? host.parentNode.querySelector('img') : null;
    } else { img = host.querySelector('img'); layer = ensure(host); }
    return (img && layer) ? { img: img, layer: layer } : null;
  }

  /* 장신구를 그린다 */
  function render(host, ids, stage, outfit, keyOverride) {
    var r = resolve(host);
    if (!r) return;
    var layer = r.layer, img = r.img;
    var a0 = ANCH[(keyOverride && ANCH[keyOverride]) ? keyOverride : keyFor(stage, outfit)] || ANCH[baseKey(stage)];
    var TABLE = (a0 && a0[9]) ? PLACE_BUST : PLACE_FULL;
    var list = (ids || []).filter(function (id) { return TABLE[id]; });
    if (!list.length) { layer.innerHTML = ''; layer.dataset.key = ''; return; }
    fit(layer, img);
    var key = (keyOverride && ANCH[keyOverride]) ? keyOverride : keyFor(stage, outfit);
    var a = ANCH[key] || ANCH[baseKey(stage)];
    if (!a) { layer.innerHTML = ''; return; }
    var ov = OVER[key] || {};
    var K = CW / (a[7] || 360);            /* 이 이미지의 px → 캔버스 px */
    var TILT = a[8] || 0;                  /* 눈선 기울기(도) */
    var E = a[2] * K * (1 + (ov.dw || 0));
    var cx = a[0] * K + (ov.dx || 0) * E;
    var ey = a[1] * K + (ov.dy || 0) * E;
    var neck = a[5] * K, chest = a[6] * K, hair = a[3] * K;
    var html = '';
    for (var i = 0; i < list.length; i++) {
      var id = list[i], p = TABLE[id], nat = NAT[id] || [1, 1];
      var eo = (ov.e && ov.e[id]) || {};
      var w = p.wt * E * (1 + (eo.dw || 0));
      if (p.lensSep) w = p.lensSep * E * nat[0] / (LENS[id] || nat[0]);   /* 렌즈 간격 = 눈 간격 */
      var h = w * nat[1] / nat[0];
      var dxs = (p.dx + (eo.dx || 0)) * E, dys = (p.dy + (eo.dy || 0)) * E;
      var rot = (p.rot || 0) + (eo.rot || 0) + TILT * (p.tl === undefined ? 0 : p.tl);
      var pvx = (p.pv ? p.pv[0] : 0.5), pvy = (p.pv ? p.pv[1] : 0.5);

      /* 기준점(anchor) 좌표 */
      var ax, ay;
      if (p.a === 'hair') { ax = cx + dxs; ay = hair + dys; }
      else if (p.a === 'chest') { ax = cx + dxs; ay = chest + dys; }
      else if (p.a === 'neck') { ax = cx + dxs; ay = neck + dys; }
      else if (p.a === 'ear') { ax = cx + dxs; ay = ey + dys; }
      else { ax = cx + dxs; ay = ey + dys; }        /* eyes / side */

      function put(id2, px, py, extra) {
        var l = (px - pvx * w) / CW * 100, t = (py - pvy * h) / CH * 100;
        var ww = w / CW * 100, hh = h / CH * 100;
        var tf = 'rotate(' + rot.toFixed(1) + 'deg)';
        if (extra) tf = extra + ' ' + tf;
        html += '<img class="acc2-i" src="' + A('acc_' + id + '.webp') + '" alt="" ' +
          'style="left:' + l.toFixed(3) + '%;top:' + t.toFixed(3) + '%;width:' + ww.toFixed(3) +
          '%;height:' + hh.toFixed(3) + '%;transform-origin:' + (pvx * 100).toFixed(1) + '% ' + (pvy * 100).toFixed(1) +
          '%;transform:' + tf + '">';
      }
      put(id, ax, ay, p.mir ? 'scaleX(-1)' : '');
      if (p.pair) put(id, cx - dxs, ay, 'scaleX(-1)');
    }
    if (layer.innerHTML !== html) layer.innerHTML = html;
    layer.dataset.key = key;
    /* 이미지 로드 후 한 번 더 맞춘다(자연 크기를 알아야 정확) */
    if (img && !img.__acc2Hook) {
      img.__acc2Hook = 1;
      img.addEventListener('load', function () { fit(layer, img); rerenderAll(); });
    }
    watch(img);
  }

  var LIVE = [];   /* [{host, args}] — 화면 크기가 바뀌면 다시 맞춘다 */
  /* 레이아웃이 바뀌면(전신 보기·대화창·회전·리사이즈) <img> 상자가 달라진다 → 다시 맞춘다.
     ResizeObserver 는 #girl 의 상자 변화만 감시하므로(레이어는 absolute) 되먹임이 없다. */
  var RO = (typeof ResizeObserver !== 'undefined') ? new ResizeObserver(function () { schedule(); }) : null;
  function schedule() {
    if (schedule.t) return;
    schedule.t = setTimeout(function () { schedule.t = 0; rerenderAll(); }, 30);
  }
  function watch(img) {
    if (RO && img && !img.__acc2RO) { img.__acc2RO = 1; RO.observe(img); }
  }
  function rerenderAll() {
    for (var i = LIVE.length - 1; i >= 0; i--) {
      var e = LIVE[i];
      if (!e.host || !e.host.isConnected) { LIVE.splice(i, 1); continue; }
      render(e.host, e.args[0], e.args[1], e.args[2], e.args[3]);
    }
  }

  var api = {
    render: function (host, ids, stage, outfit, keyOverride) {
      var args = [ids || [], stage || 'child', outfit || 'basic', keyOverride || null];
      if (host) {
        for (var i = 0; i < LIVE.length; i++) if (LIVE[i].host === host) { LIVE[i].args = args; return render(host, ids, stage, outfit, keyOverride); }
        LIVE.push({ host: host, args: args });
      }
      return render(host, ids, stage, outfit, keyOverride);
    },
    keyFor: keyFor, fit: fit, rerenderAll: rerenderAll, PLACE: PLACE_FULL, PLACE_BUST: PLACE_BUST, ANCH: ANCH, OVER: OVER
  };
  window.RG_ACC = api;
  window.addEventListener('resize', function () { setTimeout(rerenderAll, 60); });
  window.addEventListener('load', function () { setTimeout(rerenderAll, 120); });
  window.addEventListener('orientationchange', function () { setTimeout(rerenderAll, 220); });
})();
