/* ================= 여왕이 되는 시간 — shop.js =================
   양장점 & 장신구점: 의상/장신구 구매·장착, 캐릭터에 실제 반영.
   All designs original. Accessories are drawn as inline SVG that
   sits on the same 660x1000 canvas as the character art.
   ================================================================ */
(function () {
  'use strict';
  var RG = window.RG;
  if (!RG) return;

  /* ---------------- catalogue ---------------- */
  var OUTFITS = [
    { id: 'basic', n: '별무리 데일리 원피스', ico: '👚', price: 0, fx: {}, desc: '저택에서 입는 소박하지만 단정한 원피스. 언제나 입을 수 있다.' },
    { id: 'knight', n: '성광의 발키리 갑주', ico: '🛡️', price: 340, fx: { str: 12, hp: 8 }, desc: '날개 장식 견갑과 금장 흉갑, 층층이 흐르는 갑주 스커트. 검을 쥔 손이 가벼워진다.' },
    { id: 'dress', n: '금빛 꽃잎 드레스', ico: '🌸', price: 430, fx: { grace: 14, charm: 10 }, desc: '꽃잎이 흩날리듯 겹겹이 쌓인 실크 드레스. 서 있는 것만으로 품위가 생긴다.' },
    { id: 'cloak', n: '별빛 로열 케이프', ico: '🧭', price: 300, fx: { sense: 9, str: 4, hp: 6 }, desc: '별자리를 수놓은 남색 케이프와 슬림한 원피스. 먼 길에도 기품이 흐른다.' },
    { id: 'resort', n: '리조트 세일러 원피스', ico: '🏖️', price: 260, fx: { charm: 8, sense: 6 }, desc: '세일러 칼라와 리본, 하늘거리는 플리츠 스커트의 여름 원피스. 볼레로를 걸쳤다.' },
    { id: 'suit', n: '별빛 마공학 슈트', ico: '🛰️', price: 560, fx: { str: 10, int: 8, grace: 4 }, desc: '흰색과 남색 판금 위로 금빛 선이 흐르는 전신 마공학 슈트. 높은 깃과 긴 소매, 노출 없는 단단한 한 벌. 별의 동력로가 가슴에서 은은히 빛난다.' },
    { id: 'academy', n: '왕립 아카데미 제복', ico: '🎓', price: 380, fx: { int: 10, grace: 6 }, desc: '남색 재킷에 금빛 브레이드, 체크 플리츠 스커트의 왕립 아카데미 제복. 단정한 리본 타이까지 갖췄다.' },
    { id: 'dancer', n: '석양빛 무희 드레스', ico: '🌅', price: 480, fx: { charm: 14, art: 8 }, desc: '오렌지와 코랄이 겹겹이 물든 실크 드레스. 치맛자락마다 금장 실이 흐르고, 돌 때마다 노을이 따라온다.' }
  ];

  var ACCS = [
    { id: 'wreath', n: '별꽃 화관', ico: '🌼', price: 90, fx: { charm: 6, sense: 3 }, slot: 'head', desc: '들꽃과 작은 별빛 구슬로 엮은 화관. 머리 위에 살짝 얹힌다.' },
    { id: 'tiara', n: '월광 티아라', ico: '👑', price: 520, fx: { grace: 10, charm: 5 }, slot: 'head', desc: '달빛을 닮은 가느다란 띠와 작은 보석. 궁정에서도 부끄럽지 않다.' },
    { id: 'ribbon', n: '성운 리본', ico: '🎀', price: 140, fx: { charm: 5, art: 3 }, slot: 'side', desc: '별 실로 짠 리본. 머리카락 한 갈래를 묶는다.' },
    { id: 'glasses', n: '지혜의 안경', ico: '👓', price: 210, fx: { int: 8, sense: 2 }, slot: 'eyes', desc: '얇은 은테 안경. 글씨가 또렷해진다.' },
    { id: 'pearl', n: '진주 목걸이', ico: '📿', price: 260, fx: { grace: 6, art: 4 }, slot: 'neck', desc: '작은 진주를 꿴 목걸이. 목선이 단정해진다.' },
    { id: 'ruby', n: '별빛 루비 귀걸이', ico: '💎', price: 300, fx: { charm: 7, grace: 4 }, slot: 'ear', desc: '귀에서 가느다란 사슬로 떨어지는 루비. 빛이 닿으면 안쪽에서 별이 하나 돈다.' },
    { id: 'brooch', n: '왕실 황금 브로치', ico: '🏵️', price: 340, fx: { grace: 8, moral: 4 }, slot: 'chest', desc: '왕실 문장을 새긴 금빛 브로치. 깃에 달면 어깨가 절로 펴진다.' },
    { id: 'beret', n: '벨벳 베레모', ico: '🎨', price: 260, fx: { art: 8, sense: 5 }, slot: 'head', desc: '짙은 자주빛 벨벳 베레모. 살짝 기울여 쓰면 손끝이 근질거린다.' },
    { id: 'butterfly', n: '나비 머리핀', ico: '🦋', price: 190, fx: { charm: 6, art: 4 }, slot: 'side', desc: '금장 나비가 앉은 머리핀. 움직일 때마다 날개가 떨린다.' }
  ];

  function outfitOf(id) {
    for (var i = 0; i < OUTFITS.length; i++) if (OUTFITS[i].id === id) return OUTFITS[i];
    return OUTFITS[0];
  }
  function accOf(id) {
    for (var i = 0; i < ACCS.length; i++) if (ACCS[i].id === id) return ACCS[i];
    return null;
  }
  function ward() {
    var S = RG.S;
    if (!S) return { own: ['basic'], outfit: 'basic', ownA: [], acc: [] };
    if (!S.wardrobe) S.wardrobe = { own: ['basic'], outfit: 'basic', ownA: [], acc: [] };
    return S.wardrobe;
  }
  function owns(id) { return ward().own.indexOf(id) >= 0; }
  function ownsA(id) { return ward().ownA.indexOf(id) >= 0; }
  function wearingAcc(id) { return ward().acc.indexOf(id) >= 0; }

  function bonus() {
    var w = ward(), out = {}, i, k;
    var o = outfitOf(w.outfit);
    for (k in o.fx) out[k] = (out[k] || 0) + o.fx[k];
    for (i = 0; i < w.acc.length; i++) {
      var a = accOf(w.acc[i]);
      if (!a) continue;
      for (k in a.fx) out[k] = (out[k] || 0) + a.fx[k];
    }
    return out;
  }
  function equippedName() {
    var w = ward();
    var o = outfitOf(w.outfit);
    if (!w.acc.length) return o.id === 'basic' ? '' : o.n;
    return (o.id === 'basic' ? '' : o.n + ' ') + '+장신구 ' + w.acc.length;
  }

  /* ---------------- accessory art (660 x 1000 canvas) ---------------- */
  function flower(x, y, r, petal, core) {
    var s = '';
    for (var i = 0; i < 5; i++) {
      var a = (Math.PI * 2 / 5) * i - Math.PI / 2;
      s += '<ellipse cx="' + (x + Math.cos(a) * r * 0.62).toFixed(1) + '" cy="' + (y + Math.sin(a) * r * 0.62).toFixed(1) +
        '" rx="' + (r * 0.55).toFixed(1) + '" ry="' + (r * 0.42).toFixed(1) +
        '" transform="rotate(' + (a * 180 / Math.PI + 90).toFixed(0) + ' ' + (x + Math.cos(a) * r * 0.62).toFixed(1) + ' ' + (y + Math.sin(a) * r * 0.62).toFixed(1) + ')" fill="' + petal + '"/>';
    }
    s += '<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="' + (r * 0.34).toFixed(1) + '" fill="' + core + '"/>';
    return s;
  }
  function bez(p0, c, p1, t) {
    var u = 1 - t;
    return {
      x: u * u * p0[0] + 2 * u * t * c[0] + t * t * p1[0],
      y: u * u * p0[1] + 2 * u * t * c[1] + t * t * p1[1]
    };
  }

  /* --- 공용 재질(defs): 금속·보석 그라디언트와 광택 필터 --- */
  function svgDefs() {
    return '<defs>' +
      '<linearGradient id="axGold" x1="0" y1="0" x2="0" y2="1">' +
      '<stop offset="0" stop-color="#fff8dd"/><stop offset=".32" stop-color="#f0cf85"/>' +
      '<stop offset=".62" stop-color="#c79a44"/><stop offset="1" stop-color="#8a5f24"/></linearGradient>' +
      '<linearGradient id="axSilver" x1="0" y1="0" x2="0" y2="1">' +
      '<stop offset="0" stop-color="#ffffff"/><stop offset=".35" stop-color="#dfe9f5"/>' +
      '<stop offset=".7" stop-color="#a9b8cc"/><stop offset="1" stop-color="#6d7d94"/></linearGradient>' +
      '<linearGradient id="axCloth" x1="0" y1="0" x2="1" y2="1">' +
      '<stop offset="0" stop-color="#fbe7f7"/><stop offset=".5" stop-color="#e8c4ee"/>' +
      '<stop offset="1" stop-color="#c79bd6"/></linearGradient>' +
      '<radialGradient id="axGemBlue" cx=".34" cy=".28" r=".78">' +
      '<stop offset="0" stop-color="#ffffff"/><stop offset=".22" stop-color="#c9f3ff"/>' +
      '<stop offset=".58" stop-color="#63b9e8"/><stop offset="1" stop-color="#245b8f"/></radialGradient>' +
      '<radialGradient id="axGemRed" cx=".34" cy=".28" r=".78">' +
      '<stop offset="0" stop-color="#fff3f6"/><stop offset=".22" stop-color="#ffc0ce"/>' +
      '<stop offset=".6" stop-color="#e2446b"/><stop offset="1" stop-color="#8e1636"/></radialGradient>' +
      '<radialGradient id="axGemWhite" cx=".36" cy=".28" r=".8">' +
      '<stop offset="0" stop-color="#ffffff"/><stop offset=".45" stop-color="#fbf3e2"/>' +
      '<stop offset=".8" stop-color="#e3d3b4"/><stop offset="1" stop-color="#bda780"/></radialGradient>' +
      '<filter id="axGlow" x="-60%" y="-60%" width="220%" height="220%">' +
      '<feGaussianBlur stdDeviation="4.5" result="b"/><feMerge>' +
      '<feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>' +
      '<filter id="axShadow" x="-40%" y="-40%" width="180%" height="180%">' +
      '<feDropShadow dx="0" dy="3" stdDeviation="3" flood-color="#2a1608" flood-opacity=".45"/></filter>' +
      '</defs>';
  }
  function sparkle(x, y, r, c) {
    return '<g opacity=".92"><path d="M' + x + ',' + (y - r) + ' L' + (x + r * .28) + ',' + (y - r * .28) +
      ' L' + (x + r) + ',' + y + ' L' + (x + r * .28) + ',' + (y + r * .28) + ' L' + x + ',' + (y + r) +
      ' L' + (x - r * .28) + ',' + (y + r * .28) + ' L' + (x - r) + ',' + y + ' L' + (x - r * .28) + ',' + (y - r * .28) + ' Z\" fill="' + (c || '#fffbe8') + '">' +
      '<animate attributeName="opacity" values=".25;1;.25" dur="3.4s" repeatCount="indefinite"/></path></g>';
  }
  function gem(cx, cy, r, grad) {
    var s = '<g filter="url(#axGlow)">';
    s += '<circle cx="' + cx + '" cy="' + cy + '" r="' + (r * 1.5) + '" fill="' + (grad === 'axGemRed' ? '#ff9fb4' : '#b7ecff') + '" opacity=".18"/>';
    s += '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="url(#' + grad + ')" stroke="#fff8e0" stroke-width="' + (r * .16).toFixed(2) + '"/>';
    s += '<path d="M' + (cx - r * .55) + ',' + (cy - r * .2) + ' L' + cx + ',' + (cy - r * .62) + ' L' + (cx + r * .55) + ',' + (cy - r * .2) +
      ' L' + cx + ',' + (cy + r * .55) + ' Z" fill="#ffffff" opacity=".38"/>';
    s += '<circle cx="' + (cx - r * .3) + '" cy="' + (cy - r * .34) + '" r="' + (r * .22).toFixed(2) + '" fill="#ffffff" opacity=".85"/>';
    s += '</g>';
    return s;
  }

  function svgWreath() {
    var s = '<g filter="url(#axShadow)">';
    var p0 = [214, 200], c = [330, 108], p1 = [446, 200];
    s += '<path d="M214,200 Q330,108 446,200" fill="none" stroke="#4e6b3a" stroke-width="7" stroke-linecap="round" opacity=".9"/>';
    for (var i = 0; i <= 10; i++) {
      var t = i / 10, p = bez(p0, c, p1, t);
      var ang = -32 + t * 64;
      s += '<ellipse cx="' + (p.x - 4).toFixed(1) + '" cy="' + (p.y + 2).toFixed(1) + '" rx="11" ry="5.4" fill="#5d7f42" opacity=".92" transform="rotate(' + (ang + 24).toFixed(0) + ' ' + p.x.toFixed(1) + ' ' + p.y.toFixed(1) + ')"/>';
      s += '<ellipse cx="' + (p.x + 6).toFixed(1) + '" cy="' + (p.y - 2).toFixed(1) + '" rx="10" ry="5" fill="#7fa45c" opacity=".92" transform="rotate(' + (ang - 18).toFixed(0) + ' ' + p.x.toFixed(1) + ' ' + p.y.toFixed(1) + ')"/>';
    }
    var cols = [['#fdd7e4', '#f7a8c0'], ['#fdeab0', '#f0c46a'], ['#efe0fb', '#c8a6e6'], ['#ffe1cf', '#f2b28f']];
    for (var j = 0; j <= 7; j++) {
      var tt = j / 7, pp = bez(p0, c, p1, tt);
      var cc = cols[j % cols.length];
      s += flower(pp.x, pp.y - 4, 13 + (j % 3) * 1.6, cc[0], cc[1]);
      s += '<circle cx="' + pp.x.toFixed(1) + '" cy="' + (pp.y - 4).toFixed(1) + '" r="1.6" fill="#fffbe8" opacity=".9"/>';
    }
    s += sparkle(300, 146, 7) + sparkle(372, 132, 5.5);
    s += '</g>';
    return s;
  }

  function svgTiara() {
    var s = '<g filter="url(#axShadow)">';
    s += '<path d="M258,186 Q330,140 402,186" fill="none" stroke="url(#axSilver)" stroke-width="9" stroke-linecap="round"/>';
    s += '<path d="M258,186 Q330,140 402,186" fill="none" stroke="#ffffff" stroke-width="2.6" stroke-linecap="round" opacity=".8"/>';
    /* 다섯 개의 봉우리 */
    var peaks = [[282, 170, 16], [306, 158, 20], [330, 148, 27], [354, 158, 20], [378, 170, 16]];
    peaks.forEach(function (pk) {
      var x = pk[0], y = pk[1], h = pk[2];
      s += '<path d="M' + x + ',' + (y + 6) + ' L' + x + ',' + (y - h) + ' L' + (x + 7) + ',' + (y - h * .42) + ' L' + x + ',' + (y + 6) + ' Z" fill="url(#axSilver)" stroke="#eaf4ff" stroke-width=".8"/>';
      s += '<circle cx="' + x + '" cy="' + (y - h - 2) + '" r="4.2" fill="url(#axGemBlue)" stroke="#ffffff" stroke-width=".7"/>';
    });
    s += gem(330, 150, 11, 'axGemBlue');
    s += gem(306, 163, 6.2, 'axGemWhite');
    s += gem(354, 163, 6.2, 'axGemWhite');
    s += gem(268, 183, 5.2, 'axGemWhite');
    s += gem(392, 183, 5.2, 'axGemWhite');
    s += sparkle(330, 132, 8, '#eaf9ff') + sparkle(288, 160, 5, '#eaf9ff');
    s += '</g>';
    return s;
  }

  function svgRibbon() {
    var s = '<g transform="translate(222,268) rotate(-14)" filter="url(#axShadow)">';
    s += '<path d="M0,0 C-36,-30 -66,-8 -54,12 C-44,27 -14,16 0,0 Z" fill="url(#axCloth)" stroke="#b183c4" stroke-width="1.6"/>';
    s += '<path d="M0,0 C36,-30 66,-8 54,12 C44,27 14,16 0,0 Z" fill="url(#axCloth)" stroke="#b183c4" stroke-width="1.6"/>';
    s += '<path d="M-46,-4 C-30,-16 -12,-10 -4,-2" fill="none" stroke="#ffffff" stroke-width="2.4" opacity=".7" stroke-linecap="round"/>';
    s += '<path d="M46,-4 C30,-16 12,-10 4,-2" fill="none" stroke="#ffffff" stroke-width="2.4" opacity=".7" stroke-linecap="round"/>';
    s += '<path d="M-4,4 C-20,28 -30,48 -24,60 L-8,52 C-12,36 -2,20 2,8 Z" fill="#e6c6f2" stroke="#b183c4" stroke-width="1.1" opacity=".96"/>';
    s += '<path d="M4,4 C20,28 30,48 24,60 L8,52 C12,36 2,20 -2,8 Z" fill="#e6c6f2" stroke="#b183c4" stroke-width="1.1" opacity=".96"/>';
    s += '<ellipse cx="0" cy="2" rx="8.4" ry="6.8" fill="url(#axGemWhite)" stroke="#c9a8dd" stroke-width="1.1"/>';
    s += '<path d="M0,-4 l2.6,5.4 l5.8,.6 l-4.3,4 l1.2,5.7 l-5.3,-2.9 l-5.3,2.9 l1.2,-5.7 l-4.3,-4 l5.8,-.6 z" fill="url(#axGold)" opacity=".96"/>';
    s += sparkle(-30, -14, 5.5, '#fffbe8') + sparkle(34, -8, 4.5, '#fffbe8');
    s += '</g>';
    return s;
  }

  function svgGlasses() {
    /* 눈동자 위치(288,317)·(369,298)에 맞춰 살짝 기울인 은테 안경 */
    var s = '<g transform="rotate(-13 328,308)" filter="url(#axShadow)">';
    s += '<circle cx="288" cy="308" r="34" fill="rgba(200,236,250,.14)" stroke="url(#axSilver)" stroke-width="3.6"/>';
    s += '<circle cx="369" cy="308" r="34" fill="rgba(200,236,250,.14)" stroke="url(#axSilver)" stroke-width="3.6"/>';
    s += '<path d="M322,306 q11,-6 13,0" fill="none" stroke="url(#axSilver)" stroke-width="3"/>';
    s += '<path d="M254,306 q-11,-1 -17,-8" fill="none" stroke="url(#axSilver)" stroke-width="3" stroke-linecap="round"/>';
    s += '<path d="M403,306 q11,-1 17,-8" fill="none" stroke="url(#axSilver)" stroke-width="3" stroke-linecap="round"/>';
    s += '<path d="M262,290 q16,-15 38,-7" fill="none" stroke="#ffffff" stroke-width="3.8" opacity=".6" stroke-linecap="round"/>';
    s += '<path d="M345,290 q16,-15 38,-7" fill="none" stroke="#ffffff" stroke-width="3.8" opacity=".6" stroke-linecap="round"/>';
    s += '<circle cx="272" cy="296" r="2.6" fill="#ffffff" opacity=".85"/><circle cx="355" cy="296" r="2.6" fill="#ffffff" opacity=".85"/>';
    s += '</g>';
    return s;
  }

  function svgPearl() {
    var s = '<g filter="url(#axShadow)">';
    var p0 = [292, 432], c = [330, 492], p1 = [368, 432];
    s += '<path d="M292,432 Q330,492 368,432" fill="none" stroke="#e7d6b8" stroke-width="1.4" opacity=".85"/>';
    for (var i = 0; i <= 11; i++) {
      var p = bez(p0, c, p1, i / 11);
      var r = 5.2 + (i % 2 ? -1.1 : .9);
      s += '<circle cx="' + p.x.toFixed(1) + '" cy="' + p.y.toFixed(1) + '" r="' + r.toFixed(1) + '" fill="url(#axGemWhite)" stroke="#d9c4a0" stroke-width=".85"/>';
      s += '<circle cx="' + (p.x - r * .32).toFixed(1) + '" cy="' + (p.y - r * .38).toFixed(1) + '" r="' + (r * .32).toFixed(2) + '" fill="#ffffff" opacity=".95"/>';
    }
    s += gem(330, 478, 9.5, 'axGemBlue');
    s += sparkle(330, 462, 5.5, '#eaf9ff');
    s += '</g>';
    return s;
  }

  function svgRuby() {
    var s = '<g filter="url(#axShadow)">';
    [[214, 316, -1], [446, 316, 1]].forEach(function (e) {
      var x = e[0], y = e[1], dir = e[2];
      s += '<circle cx="' + x + '" cy="' + (y - 6) + '" r="3.4" fill="url(#axGold)" stroke="#f6e2b0" stroke-width=".7"/>';
      s += '<path d="M' + (x - 1.6) + ',' + (y - 3) + ' l3.2,0 l0,9 l-3.2,0 z" fill="url(#axSilver)" opacity=".9"/>';
      s += gem(x, y + 16, 7.4, 'axGemRed');
      s += '<path d="M' + (x - 5) + ',' + (y + 22) + ' L' + (x + 5) + ',' + (y + 22) + ' L' + (x + 2.4) + ',' + (y + 44) + ' L' + (x + 0.6) + ',' + (y + 58) + ' L' + (x - 1.4) + ',' + (y + 44) + ' Z" fill="url(#axGemRed)" opacity=".92"/>';
      s += '<path d="M' + (x - 1.6) + ',' + (y + 24) + ' L' + (x + 0.4) + ',' + (y + 24) + ' L' + (x - 0.6) + ',' + (y + 46) + ' Z" fill="#ffd3dd" opacity=".8"/>';
      s += sparkle(x + dir * 10, y + 12, 4.6, '#ffe8ee');
    });
    s += '</g>';
    return s;
  }

  function svgBrooch() {
    var s = '<g transform="translate(330,468)" filter="url(#axShadow)">';
    /* 바깥 금테 + 여덟 잎 장식 */
    for (var i = 0; i < 8; i++) {
      var a = (Math.PI * 2 / 8) * i - Math.PI / 2;
      var cx = (Math.cos(a) * 15).toFixed(1), cy = (Math.sin(a) * 11).toFixed(1);
      s += '<ellipse cx="' + cx + '" cy="' + cy + '" rx="9.4" ry="5.2" transform="rotate(' + (a * 180 / Math.PI).toFixed(0) + ' ' + cx + ' ' + cy + ')" fill="url(#axGold)" stroke="#f8e6bb" stroke-width=".8"/>';
    }
    s += '<circle r="11" fill="url(#axGold)" stroke="#fff3cf" stroke-width="1.2"/>';
    s += gem(0, 0, 8.4, 'axGemBlue');
    s += '<path d="M-11,-2 q11,-8 22,0" fill="none" stroke="#ffffff" stroke-width="1.5" opacity=".55"/>';
    s += sparkle(-13, -9, 4.6, '#fffbe8') + sparkle(13, -7, 3.6, '#fffbe8');
    s += '</g>';
    return s;
  }

  function svgBeret() {
    var s = '<g transform="translate(330,150) rotate(-8)" filter="url(#axShadow)">';
    s += '<path d="M-126,18 C-118,-46 -60,-72 4,-70 C72,-68 122,-36 124,16 C96,42 40,52 -6,50 C-58,48 -104,40 -126,18 Z" fill="#6d3b66" stroke="#411f3d" stroke-width="2"/>';
    s += '<path d="M-116,22 C-70,46 -10,52 42,44 C86,37 112,26 122,14 C120,34 82,52 30,56 C-24,60 -84,48 -116,22 Z" fill="#4b2745" opacity=".92"/>';
    s += '<path d="M-92,-14 C-52,-46 4,-50 56,-34" fill="none" stroke="#a06f96" stroke-width="10" opacity=".45" stroke-linecap="round"/>';
    s += '<path d="M-70,-40 C-24,-66 34,-62 78,-38" fill="none" stroke="#8a5781" stroke-width="5" opacity=".35" stroke-linecap="round"/>';
    s += '<ellipse cx="-18" cy="-46" rx="58" ry="15" fill="#c79cbb" opacity=".3"/>';
    s += '<path d="M12,-66 q6,-12 16,-15" fill="none" stroke="#3f1f3c" stroke-width="4.6" stroke-linecap="round"/>';
    s += '<circle cx="30" cy="-83" r="5" fill="url(#axGold)" stroke="#fff2cc" stroke-width=".8"/>';
    s += '<path d="M-104,20 q46,20 104,16" fill="none" stroke="#3a1c36" stroke-width="6" opacity=".55"/>';
    s += '</g>';
    return s;
  }

  function svgButterfly() {
    var s = '<g transform="translate(236,246) rotate(-12)" filter="url(#axShadow)">';
    s += '<path d="M0,0 C-30,-32 -58,-20 -52,4 C-48,22 -18,18 0,0 Z" fill="url(#axGemBlue)" stroke="#4f76a8" stroke-width="1.4" opacity=".96"/>';
    s += '<path d="M0,0 C30,-32 58,-20 52,4 C48,22 18,18 0,0 Z" fill="url(#axGemBlue)" stroke="#4f76a8" stroke-width="1.4" opacity=".96"/>';
    s += '<path d="M0,0 C-20,22 -38,32 -28,42 C-16,52 -2,26 0,10 Z" fill="#cfe6fb" stroke="#5f86b8" stroke-width="1.1"/>';
    s += '<path d="M0,0 C20,22 38,32 28,42 C16,52 2,26 0,10 Z" fill="#cfe6fb" stroke="#5f86b8" stroke-width="1.1"/>';
    s += '<path d="M0,-10 v30" stroke="#3f2a4a" stroke-width="2.6" stroke-linecap="round"/>';
    s += '<path d="M0,-10 l-7,-8 M0,-10 l7,-8" stroke="#3f2a4a" stroke-width="1.5" stroke-linecap="round"/>';
    s += '<circle cx="-24" cy="-6" r="3" fill="url(#axGold)"/>';
    s += '<circle cx="22" cy="-4" r="2.4" fill="url(#axGold)"/>';
    s += sparkle(-34, -18, 4.6, '#eaf6ff') + sparkle(34, -12, 3.6, '#eaf6ff');
    s += '</g>';
    return s;
  }
  var ACC_SVG = { wreath: svgWreath, tiara: svgTiara, ribbon: svgRibbon, glasses: svgGlasses, pearl: svgPearl, ruby: svgRuby, brooch: svgBrooch, beret: svgBeret, butterfly: svgButterfly };

  function svgFor(ids) {
    var s = '', n = 0;
    (ids || []).forEach(function (id) {
      if (ACC_SVG[id]) { s += ACC_SVG[id](); n++; }
    });
    return n ? svgDefs() + s : '';
  }

  /* ---------------- purchase & equip ---------------- */
  function buy(type, id) {
    var S = RG.S;
    if (!S) return;
    var item = type === 'outfit' ? outfitOf(id) : accOf(id);
    if (!item) return;
    if (type === 'outfit' ? owns(id) : ownsA(id)) { RG.toast('이미 가지고 있습니다'); return; }
    if (S.gold < item.price) { RG.toast('소지금이 부족합니다 (필요 ' + RG.fmt(item.price) + 'G)'); return; }
    S.gold -= item.price;
    if (type === 'outfit') {
      ward().own.push(id);
      ward().outfit = id;
    } else {
      ward().ownA.push(id);
      /* one accessory per slot: a new head piece replaces the old one */
      ward().acc = ward().acc.filter(function (a) {
        var o = accOf(a);
        return o && o.slot !== item.slot;
      });
      ward().acc.push(id);
    }
    RG.sfx.coin();
    RG.toast(item.n + '을(를) 샀습니다 · ' + RG.fmt(item.price) + 'G');
    RG.save();
    RG.renderAll();
    render();
  }

  function wear(id) {
    var S = RG.S;
    if (!S || !owns(id)) return;
    ward().outfit = id;
    RG.sfx.ok();
    RG.toast(outfitOf(id).n + '으로 갈아입었습니다');
    RG.save();
    RG.renderAll();
    render();
  }
  function accToggle(id) {
    var S = RG.S;
    if (!S || !ownsA(id)) return;
    var w = ward(), a = accOf(id);
    var at = w.acc.indexOf(id);
    if (at >= 0) { w.acc.splice(at, 1); RG.toast(a.n + '을(를) 벗었습니다'); }
    else {
      w.acc = w.acc.filter(function (x) {
        var o = accOf(x);
        return o && o.slot !== a.slot;
      });
      w.acc.push(id);
      RG.toast(a.n + '을(를) 착용했습니다');
    }
    RG.sfx.ok();
    RG.save();
    RG.renderAll();
    render();
  }

  /* ---------------- screen ---------------- */
  var tab = 'outfit';
  function render() {
    var S = RG.S;
    if (!S) return;
    var w = ward();
    var o = outfitOf(w.outfit);
    var h = '';
    h += '<div class="shop-hero">' +
      '<div class="shop-fig"><img src="' + RG.girlSrc(RG.stageOf(S.age), w.outfit) + '" alt="">' +
      '<svg viewBox="0 0 660 1000" preserveAspectRatio="none">' + svgFor(w.acc) + '</svg></div>' +
      '<div class="shop-info">' +
      '<div class="sh-t">' + o.n + '</div>' +
      '<div class="sh-s">' + (w.acc.length ? w.acc.map(function (a) { return accOf(a).n; }).join(' · ') : '장신구 없음') + '</div>' +
      '<div class="sh-fx">' + fxChips(bonus()) + '</div>' +
      '<div class="shop-purse">소지금 ' + RG.fmt(S.gold) + 'G</div>' +
      '</div></div>';

    h += '<div class="tabs tabs-3">' +
      '<button class="tab' + (tab === 'outfit' ? ' on' : '') + '" data-act="shop" data-id="tab:outfit">의상</button>' +
      '<button class="tab' + (tab === 'acc' ? ' on' : '') + '" data-act="shop" data-id="tab:acc">장신구</button>' +
      '<button class="tab' + (tab === 'adventure' ? ' on' : '') + '" data-act="shop" data-id="tab:adventure">모험</button>' +
      '</div>';

    if (tab === 'outfit') {
      h += '<p class="sheet-note">옷을 갈아입으면 방 안의 모습이 실제로 바뀌고, 능력치가 조금 보정됩니다.</p>';
      OUTFITS.forEach(function (it) {
        var own = owns(it.id), on = w.outfit === it.id;
        var tag = on ? '<span class="tag on">입는 중</span>' : (own ? '<span class="tag own">보유</span>' : '<span class="tag">' + RG.fmt(it.price) + 'G</span>');
        var btn = on ? '' :
          (own ? '<button class="go alt" data-act="shop" data-id="wear:' + it.id + '">입기</button>'
            : '<button class="go" data-act="shop" data-id="buyo:' + it.id + '">구매</button>');
        if (!own && S.gold < it.price) btn = '<button class="go off" data-act="shop" data-id="no">골드 부족</button>';
        h += '<div class="row">' +
          '<div class="ico">' + it.ico + '</div>' +
          '<div class="txt"><div class="nm">' + it.n + ' ' + tag + '</div>' +
          '<div class="sub">' + it.desc + '<div class="sh-fx">' + fxChips(it.fx) + '</div></div></div>' +
          btn + '</div>';
      });
    } else if (tab === 'adventure') {
      h += '<p class="sheet-note">무기를 바꾸면 전투의 검격과 주문이 함께 강해집니다. 텐트는 무사수행 중 모닥불을 피울 때 한 번씩 씁니다.</p>';
      var arms = S.arms || (S.arms = { weapon: 'none', tent: 0, elixir: 0 });
      (RG.WEAPONS || []).forEach(function (w) {
        var own = (arms.weapon === w.id) || (w.id === 'none');
        var on = (arms.weapon || 'none') === w.id;
        var tag = on ? '<span class="tag on">장비 중</span>' : (w.price ? '<span class="tag">' + RG.fmt(w.price) + 'G</span>' : '<span class="tag own">기본</span>');
        var btn = on ? '' : '<button class="go' + (S.gold < w.price ? ' off' : '') + '" data-act="shop" data-id="w:' + w.id + '">' +
          (S.gold < w.price ? '골드 부족' : '장비') + '</button>';
        h += '<div class="row"><div class="ico">' + w.ico + '</div>' +
          '<div class="txt"><div class="nm">' + w.n + ' ' + tag + '</div>' +
          '<div class="sub">' + w.desc + '<div class="sh-fx"><i>공격 +' + w.atk + '</i><i>주문 +' + w.mag + '</i></div></div></div>' + btn + '</div>';
      });
      h += '<p class="sheet-note" style="margin-top:10px">모험용품</p>';
      h += '<div class="row"><div class="ico">🧪</div><div class="txt"><div class="nm">회복 물약 <span class="tag">보유 ' + ((S.items && S.items.potion) || 0) + '</span></div>' +
        '<div class="sub">전투 중 체력을 45% 회복합니다.<div class="sh-fx"><i>30G</i></div></div></div>' +
        '<button class="go" data-act="shop" data-id="s:potion">구매</button></div>';
      h += '<div class="row"><div class="ico">⛺</div><div class="txt"><div class="nm">휴대용 텐트 <span class="tag">보유 ' + (arms.tent || 0) + '</span></div>' +
        '<div class="sub">무사수행 중 모닥불을 피워 기력과 체력을 크게 회복합니다. 한 번 쓰면 사라집니다.<div class="sh-fx"><i>120G</i></div></div></div>' +
        '<button class="go" data-act="shop" data-id="s:tent">구매</button></div>';
      h += '<div class="row"><div class="ico">🍶</div><div class="txt"><div class="nm">고급 영약 <span class="tag">보유 ' + (arms.elixir || 0) + '</span></div>' +
        '<div class="sub">전투 중 기력을 가득 채우고 체력을 절반 회복합니다.<div class="sh-fx"><i>180G</i></div></div></div>' +
        '<button class="go" data-act="shop" data-id="s:elixir">구매</button></div>';
    } else {
      h += '<p class="sheet-note">장신구는 머리·얼굴·목에 얹힙니다. 같은 자리에는 하나만 착용할 수 있습니다.</p>';
      ACCS.forEach(function (it) {
        var own = ownsA(it.id), on = wearingAcc(it.id);
        var tag = on ? '<span class="tag on">착용 중</span>' : (own ? '<span class="tag own">보유</span>' : '<span class="tag">' + RG.fmt(it.price) + 'G</span>');
        var btn = own
          ? '<button class="go ' + (on ? 'worn' : 'alt') + '" data-act="shop" data-id="acc:' + it.id + '">' + (on ? '벗기' : '착용') + '</button>'
          : '<button class="go" data-act="shop" data-id="buya:' + it.id + '">구매</button>';
        if (!own && S.gold < it.price) btn = '<button class="go off" data-act="shop" data-id="no">골드 부족</button>';
        h += '<div class="row">' +
          '<div class="ico">' + it.ico + '</div>' +
          '<div class="txt"><div class="nm">' + it.n + ' ' + tag + '</div>' +
          '<div class="sub">' + it.desc + '<div class="sh-fx">' + fxChips(it.fx) + '</div></div></div>' +
          btn + '</div>';
      });
    }
    h += '<p class="sheet-note" style="margin-top:8px">의상과 장신구는 결말 판정과 수확제 점수에도 그대로 더해집니다.</p>';
    RG.openSheet('상점 · 양장점과 장신구점', h);
  }

  function fxChips(fx) {
    var s = '';
    for (var k in fx) {
      if (!fx[k]) continue;
      s += '<i>' + (RG.LABEL[k] || k) + ' +' + fx[k] + '</i>';
    }
    return s;
  }

  function onShopAct(id) {
    if (id === 'tab:outfit') { tab = 'outfit'; render(); return; }
    if (id === 'tab:acc') { tab = 'acc'; render(); return; }
    if (id === 'tab:adventure') { tab = 'adventure'; render(); return; }
    if (id.indexOf('w:') === 0) { buyWeapon(id.slice(2)); return; }
    if (id.indexOf('s:') === 0) { buySupply(id.slice(2)); return; }
    if (id === 'no') { RG.toast('골드가 부족합니다'); return; }
    var p = id.split(':'), cmd = p[0], key = p[1];
    if (cmd === 'buyo') { buy('outfit', key); return; }
    if (cmd === 'buya') { buy('acc', key); return; }
    if (cmd === 'wear') { wear(key); return; }
    if (cmd === 'acc') { accToggle(key); return; }
  }

  /* ---------------- 무기 · 모험용품 ---------------- */
  function buyWeapon(wid) {
    var S = RG.S;
    if (!S) return;
    var w = null;
    (RG.WEAPONS || []).forEach(function (x) { if (x.id === wid) w = x; });
    if (!w) return;
    if ((S.arms.weapon || 'none') === w.id) { RG.toast('이미 장비하고 있습니다'); return; }
    if (S.gold < w.price) { RG.toast('골드가 부족합니다 (필요 ' + RG.fmt(w.price) + 'G)'); return; }
    S.gold -= w.price;
    S.arms.weapon = w.id;
    RG.sfx.coin();
    RG.toast(w.n + '을(를) 장비했습니다 · 공격 +' + w.atk + ' · 주문 +' + w.mag);
    RG.save(); RG.renderAll(); render();
  }
  function buySupply(kind) {
    var S = RG.S;
    if (!S) return;
    var price = kind === 'potion' ? 30 : (kind === 'tent' ? 120 : 180);
    if (S.gold < price) { RG.toast('골드가 부족합니다 (필요 ' + price + 'G)'); return; }
    S.gold -= price;
    if (kind === 'potion') S.items.potion = (S.items.potion || 0) + 1;
    else if (kind === 'tent') S.arms.tent = (S.arms.tent || 0) + 1;
    else S.arms.elixir = (S.arms.elixir || 0) + 1;
    RG.sfx.coin();
    RG.toast((kind === 'potion' ? '회복 물약' : kind === 'tent' ? '휴대용 텐트' : '고급 영약') + '을(를) 샀습니다');
    RG.save(); RG.renderAll(); render();
  }

  /* ---------------- registry ---------------- */
  RG.cmds.shop = function () {
    if (!RG.S) return;
    tab = 'outfit';
    render();
  };
  RG.acts.shop = onShopAct;

  window.RG_SHOP = {
    OUTFITS: OUTFITS, ACCS: ACCS, bonus: bonus, svgFor: svgFor, equippedName: equippedName,
    outfitOf: outfitOf, accOf: accOf, owns: owns, ownsA: ownsA, wearingAcc: wearingAcc,
    buy: buy, wear: wear, accToggle: accToggle, open: function () { RG.cmds.shop(); },
    tab: function (t) { tab = t; render(); }
  };
})();
