/* ================= 여왕이 되는 시간 — pet.js =================
   파트너 펫 시스템 (100% 오리지널)
   - 신비한 알 → 부화 → 쓰다듬기·간식 → 3단계 진화(새끼/성장/각성)
   - 무사수행·마을에서 딸의 뒤를 따라 걷고, 전투에서 고유 스킬로 돕는다
   - 유대 최대치에서 특별 칭호 · 히든 엔딩 문장
   ================================================================ */
(function () {
  'use strict';
  var PETS = {
    flame: {
      id: 'flame', n: '홍염 아기용', ico: '🔥', role: '무예 · 화력', hue: '#e2703a',
      desc: '불꽃을 뿜어 적의 단단한 방어를 녹인다. 무예가 뛰어난 아이의 기질을 닮았다.',
      skill: '화염 브레스', cd: 2,
      bonus: [{ str: 3, hp: 5 }, { str: 5, hp: 8 }, { str: 8, hp: 12 }]
    },
    fox: {
      id: 'fox', n: '별빛 여우', ico: '✨', role: '마법 · 매력', hue: '#e8c46f',
      desc: '별빛 꼬리로 마력을 모아 준다. 매력과 마법이 빛나는 아이의 기질을 닮았다.',
      skill: '별빛 노래', cd: 3,
      bonus: [{ charm: 3, int: 2 }, { charm: 5, int: 4 }, { charm: 8, int: 6 }]
    },
    wolf: {
      id: 'wolf', n: '백은 아기 늑대', ico: '🐺', role: '탐험 · 민첩', hue: '#b9c6d8',
      desc: '숨은 보물과 함정 냄새를 맡는다. 민첩함과 탐험 감각이 좋은 아이의 기질을 닮았다.',
      skill: '달빛 추적', cd: 3,
      bonus: [{ sense: 3, hp: 3 }, { sense: 5, hp: 5 }, { sense: 8, hp: 8 }]
    },
    owl: {
      id: 'owl', n: '달빛 올빼미', ico: '🌙', role: '지성 · 회복', hue: '#b9a6e0',
      desc: '밤에도 눈을 뜨고 지식을 지켜 준다. 지력이 높은 아이의 기질을 닮았다.',
      skill: '달빛 치유', cd: 3,
      bonus: [{ int: 3, moral: 2 }, { int: 5, moral: 3 }, { int: 8, moral: 5 }]
    },
    otter: {
      id: 'otter', n: '산호 해달', ico: '🦦', role: '바다 · 행운', hue: '#4fc6c0',
      desc: '파도 냄새를 맡고 보물을 찾아온다. 바다 마을에서만 인연을 맺을 수 있다.',
      skill: '산호 파도', cd: 3,
      bonus: [{ sense: 3, charm: 2 }, { sense: 5, charm: 3 }, { sense: 8, charm: 5 }]
    },
    raccoon: {
      id: 'raccoon', n: '안개 너구리', ico: '🦝', role: '산 · 회복', hue: '#c9a2d8',
      desc: '온천 김이 피어오를 때 나타난다. 몸을 따뜻하게 감싸 피로를 덜어 준다.',
      skill: '안개 온욕', cd: 3,
      bonus: [{ hp: 3, stress: -2 }, { hp: 5, moral: 2 }, { hp: 8, moral: 4 }]
    },
    fennec: {
      id: 'fennec', n: '사막여우', ico: '🦊', role: '사막 · 감수성', hue: '#e8a860',
      desc: '오아시스 모래 위에서 큰 귀로 바람을 듣는다. 사막 마을에서만 인연을 맺을 수 있다.',
      skill: '모래걸음', cd: 3,
      bonus: [{ sense: 3, charm: 1 }, { sense: 5, charm: 3 }, { sense: 8, charm: 4 }]
    },
    cloudcat: {
      id: 'cloudcat', n: '구름고양이', ico: '☁️', role: '하늘 · 지혜', hue: '#bcd8ff',
      desc: '구름 사이를 걷는 작은 고양이. 별 관측소 근처에서만 모습을 보인다.',
      skill: '구름발걸음', cd: 3,
      bonus: [{ int: 3, sense: 2 }, { int: 5, sense: 3 }, { int: 8, sense: 5 }]
    },
    unicorn: {
      id: 'unicorn', n: '별빛 유니콘', ico: '💎', role: '특수 · 히든', hue: '#a9d8ff',
      desc: '숨은 동굴의 별빛 알에서만 깨어난다. 오로라로 모두를 감싸는 환수.',
      skill: '오로라 축복', cd: 4, hidden: true,
      bonus: [{ str: 2, int: 2, charm: 2, sense: 2 }, { str: 3, int: 3, charm: 3, sense: 3 }, { str: 5, int: 5, charm: 5, sense: 5 }]
    }
  };
  var STAGE = ['새끼', '성장', '각성'];
  var BOND_MAX = 100;

  function S() { try { return window.RG && RG.S; } catch (e) { return null; } }
  function sfx(k) { try { window.RG_AUDIO ? RG_AUDIO.sfx(k) : (RG && RG.sfx && RG.sfx[k] && RG.sfx[k]()); } catch (e) {} }
  function toast(t) { try { RG.toast(t); } catch (e) {} }
  function save() { try { RG.save(); } catch (e) {} }
  function esc(s) { try { return RG.esc(s); } catch (e) { return String(s); } }
  /* 아이가 지어 준 이름이 있으면 그것을, 없으면 환수의 본래 이름을 쓴다 */
  function dispName(p, d) {
    p = p || ensure(); d = d || pet();
    return (p && p.petName) ? p.petName : (d ? d.n : '펫');
  }
  /* 이름 입력 상태 — window.prompt() 는 피클 미니앱(WebView)에서 먹통이 되므로 시트 안에서 직접 받는다 */
  var renaming = false;

  function ensure() {
    var s = S();
    if (!s) return null;
    if (!s.pet || typeof s.pet !== 'object') {
      s.pet = { egg: 1, eggs: 0, star: 0, id: '', bond: 0, wins: 0, patDay: '', pat: 0, feedDay: '', seen: {} };
    }
    var p = s.pet;
    if (typeof p.egg !== 'number') p.egg = p.id ? 0 : 1;
    if (typeof p.eggs !== 'number') p.eggs = 0;
    if (typeof p.star !== 'number') p.star = 0;
    if (typeof p.bond !== 'number') p.bond = 0;
    if (typeof p.wins !== 'number') p.wins = 0;
    if (!p.patDay) p.patDay = '';
    if (typeof p.pat !== 'number') p.pat = 0;
    if (!p.feedDay) p.feedDay = '';
    if (!p.seen || typeof p.seen !== 'object') p.seen = {};
    if (p.id && !PETS[p.id]) p.id = '';
    if (typeof p.petName !== 'string') p.petName = '';
    return p;
  }
  function pet() { var p = ensure(); return p && p.id ? PETS[p.id] : null; }
  function stageOf(b) {
    b = (typeof b === 'number') ? b : (ensure() || {}).bond || 0;
    return b >= 66 ? 2 : (b >= 28 ? 1 : 0);
  }
  function stageName(b) { return STAGE[stageOf(b)]; }
  function dayKey() {
    var s = S(); if (!s) return '';
    return s.age + '-' + s.month + '-' + (s.slot || 0);
  }
  function imgUri(id, stage) {
    try {
      if (window.RG_PIXIMG && RG_PIXIMG.pet[id] && RG_PIXIMG.pet[id][stage]) return RG_PIXIMG.pet[id][stage];
      if (window.RG_PIXIMG2 && RG_PIXIMG2.pet && RG_PIXIMG2.pet[id] && RG_PIXIMG2.pet[id][stage]) return RG_PIXIMG2.pet[id][stage];
      return null;
    } catch (e) { return null; }
  }
  function canvasFor(id, stage, size) {
    var im = window.RG_IMG && RG_IMG['pet.' + id + '.' + stage];
    if ((!im || !im.naturalWidth) && window.RG_IMG2) im = RG_IMG2['pet.' + id + '.' + stage];
    if ((!im || !im.naturalWidth) && window.RG_A2) { try { im = RG_A2.get('pet.' + id + '.' + stage); } catch (e) {} }
    if (!im || !im.naturalWidth) return null;
    var c = document.createElement('canvas');
    c.width = size; c.height = size;
    var g = c.getContext('2d');
    g.imageSmoothingEnabled = false;
    g.drawImage(im, 0, 0, size, size);
    return c;
  }

  /* ---------------- 보너스 ---------------- */
  function bonus() {
    var p = ensure(), d = pet();
    if (!p || !d) return {};
    var arr = d.bonus[stageOf(p.bond)] || d.bonus[0];
    var out = {};
    for (var k in arr) out[k] = arr[k];
    return out;
  }

  /* ---------------- 유대 · 진화 ---------------- */
  function addBond(n, why) {
    var p = ensure();
    if (!p || !p.id) return 0;
    var before = p.bond, st0 = stageOf(before);
    p.bond = Math.max(0, Math.min(BOND_MAX, Math.round(p.bond + n)));
    var st1 = stageOf(p.bond);
    save();
    if (st1 > st0) {
      sfx('petEvolve');
      var d = PETS[p.id];
      try {
        RG.say(d.n + iga(d.n) + ' ' + STAGE[st1] + ' 모습으로 자랐다! ' + (st1 === 2 ? '날개와 빛이 자라난다.' : '몸집이 한 뼘 커졌다.'));
      } catch (e) {}
      toast(d.ico + ' ' + d.n + ' · ' + STAGE[st1] + ' 진화!');
      try { if (window.RG_ALBUM) RG_ALBUM.add('💎', d.n + '의 ' + STAGE[st1], '오늘 ' + JW(d.n, '이') + ' ' + STAGE[st1] + ' 모습이 되었다. 어제보다 따뜻한 무게였고, 나는 그게 조금 자랑스러웠다.'); } catch (e0) {}
    } else if (why) {
      toast(d_name() + ' 유대 +' + n + ' (' + p.bond + '/100)');
    }
    checkTitle();
    refresh();
    return p.bond;
  }
  function d_name() { var d = pet(); return d ? d.ico + ' ' + esc(dispName(null, d)) : '펫'; }
  /* 받침에 따라 '이/가'를 고른다 — '올빼미이(가)' 같은 어색한 표기 방지 */
  function iga(nm) {
    if (!nm) return '가';
    var c = nm.charCodeAt(nm.length - 1);
    if (c < 0xAC00 || c > 0xD7A3) return '가';
    return ((c - 0xAC00) % 28) ? '이' : '가';
  }

  function checkTitle() {
    /* 업적·칭호는 game.js 의 정식 경로(checkAchv)로 넘긴다 — 보상과 토스트까지 함께 */
    try { if (window.RG && RG.checkAchv) RG.checkAchv(); } catch (e) {}
  }

  /* ---------------- 부화 ---------------- */
  function hatchChoose() {
    var s = S();
    if (!s) return null;
    var st = s.st || {};
    var map = [
      ['flame', (st.str || 0) + (st.hp || 0) * 0.5],
      ['fox', (st.charm || 0) + (st.grace || 0) * 0.7],
      ['wolf', (st.sense || 0) + (st.art || 0) * 0.3],
      ['owl', (st.int || 0) + (st.faith || 0) * 0.4]
    ];
    map.sort(function (a, b) { return b[1] - a[1]; });
    return map[0][0];
  }
  function hatch(forceId) {
    var p = ensure();
    if (!p) return;
    var s = S();
    if (forceId === 'unicorn') {
      if (p.star <= 0) { toast('별빛 알이 없다'); return; }
      p.star--;
    } else if (p.egg > 0) {
      p.egg--;
    } else if (p.eggs > 0) {
      p.eggs--;
    } else { toast('부화시킬 알이 없다'); return; }
    var id = forceId || hatchChoose();
    p.id = id; p.bond = Math.max(p.bond, 12); p.seen[id] = 1;
    sfx('petHatch');
    var d = PETS[id];
    try {
      RG.say('알이 갈라지고, ' + d.n + iga(d.n) + ' 태어났다! ' + d.desc);
    } catch (e) {}
    toast(d.ico + ' ' + d.n + ' 탄생!');
    try { if (window.RG_ALBUM) RG_ALBUM.add('🥚', '첫 환수와 만난 날', '알이 갈라지는 소리를 들었다. 작은 것이 내 손을 핥았고, 나는 그날 처음으로 혼자가 아니라고 느꼈다.'); } catch (e0) {}
    checkTitle(); save(); refresh(); openSheet();
  }

  /* ---------------- 교감 ---------------- */
  function canPat() { var p = ensure(); if (!p) return 0; var k = dayKey(); if (p.patDay !== k) { p.patDay = k; p.pat = 0; } return 3 - p.pat; }
  function pat() {
    var p = ensure();
    if (!p || !p.id) return;
    var left = canPat();
    if (left <= 0) { toast('오늘은 충분히 쓰다듬었다. 내일 또 하자'); return; }
    p.pat++;
    sfx('petPat');
    addBond(3, 'pat');
    var d = PETS[p.id];
    try { RG.setExpr('smile'); } catch (e) {}
    toast(d.ico + ' ' + d.n + iga(d.n) + ' 기뻐한다 · 유대 ' + p.bond + '/100');
    openSheet();
  }
  function canFeed() { var p = ensure(); return !!p && p.feedDay !== dayKey(); }
  function feed() {
    var p = ensure();
    if (!p || !p.id) return;
    if (!canFeed()) { toast('오늘 간식은 이미 줬다'); return; }
    if ((S().gold || 0) < 20) { toast('간식 값을 낼 은화가 부족하다 (20G)'); return; }
    try { RG.addGold(-20); } catch (e) { S().gold -= 20; }
    p.feedDay = dayKey();
    sfx('petFeed');
    addBond(6, 'feed');
    var d = PETS[p.id];
    toast(d.ico + ' 맛있는 간식! 유대 ' + p.bond + '/100');
    openSheet();
  }

  /* ---------------- 알 획득 (탐험) ---------------- */
  function gainEgg(kind) {
    var p = ensure();
    if (!p) return;
    if (kind === 'star') { p.star++; sfx('petHatch'); toast('💎 별빛 알을 얻었다! 저택에서 부화시킬 수 있다'); }
    else { p.eggs++; sfx('chest'); toast('🥚 신비한 알을 얻었다! 저택에서 부화시킬 수 있다'); }
    save(); refresh();
  }

  /* ---------------- 추종 (지도 · 마을) ---------------- */
  function followSprite(t) {
    var p = ensure();
    if (!p || !p.id) return null;
    var st = stageOf(p.bond);
    var size = [18, 25, 30][st];
    return { c: canvasFor(p.id, st, size), size: size };
  }
  /* ---------------- 4단계 고해상도 16비트 펫 (내 방·월간 스케줄·수확제) ----------------
     걷기용 56×80 4방향 시트는 마을/던전용으로 그대로 쓰고, 크게 그려지는 곳에서는
     원본 288×288 시트에서 뽑은 고해상도 스탠딩(rv_pet_<id>.webp)으로 선명하게 그린다. */
  var HI = {};
  function hiUri(id) { try { return window.A ? window.A('rv_pet_' + id + '.webp') : ('rv_pet_' + id + '.webp'); } catch (e) { return 'rv_pet_' + id + '.webp'; } }
  function hiImg(id) {
    var r = HI[id];
    if (!r) { r = HI[id] = { img: new Image(), ok: false, err: false }; r.img.onload = function () { r.ok = r.img.naturalWidth > 0; }; r.img.onerror = function () { r.err = true; }; r.img.src = hiUri(id); }
    return r;
  }
  window.RG_PET_HI = hiImg;
  /* 높이 heightPx 로 종횡비를 지켜 그린다. 이미지가 아직 없으면 false(호출자가 저해상도로 폴백) */
  function drawBig(ctx, x, yFeet, t, heightPx, moving, flip) {
    var p = ensure(); if (!p || !p.id) return false;
    var r = hiImg(p.id);
    if (!r.ok) return false;
    var im = r.img;
    var h = Math.max(10, heightPx || 48);
    var w = h * (im.naturalWidth / im.naturalHeight);
    var bob = moving ? Math.round(Math.sin(t / 130) * h * 0.045) : Math.round(Math.sin(t / 620) * h * 0.025);
    var prev = ctx.imageSmoothingEnabled;
    try {
      ctx.imageSmoothingEnabled = true;
      ctx.fillStyle = 'rgba(0,0,0,0.30)';
      ctx.beginPath(); ctx.ellipse(x, yFeet - h * 0.03, w * 0.42, h * 0.085, 0, 0, 7); ctx.fill();
      if (flip) {
        ctx.save(); ctx.translate(Math.round(x), 0); ctx.scale(-1, 1);
        ctx.drawImage(im, Math.round(-w / 2), Math.round(yFeet - h + bob), Math.round(w), Math.round(h));
        ctx.restore();
      } else {
        ctx.drawImage(im, Math.round(x - w / 2), Math.round(yFeet - h + bob), Math.round(w), Math.round(h));
      }
      ctx.imageSmoothingEnabled = prev;
      return true;
    } catch (e) { try { ctx.imageSmoothingEnabled = prev; } catch (e2) {} return false; }
  }
  /* 지도/마을 캔버스 위에 펫을 그린다 — 살짝 떠서 걷는다 */
  function drawFollow(ctx, x, yFeet, t, moving, flip) {
    var p = ensure();
    if (!p || !p.id) return;
    var st = stageOf(p.bond);
    var size = [18, 25, 30][st];
    var spr = canvasFor(p.id, st, size);
    if (!spr) return;
    var bob = moving ? Math.round(Math.sin(t / 130) * 1.5) : Math.round(Math.sin(t / 520) * 0.8);
    try {
      ctx.fillStyle = 'rgba(0,0,0,0.26)';
      ctx.beginPath(); ctx.ellipse(x, yFeet - 2, size * 0.3, 4, 0, 0, 7); ctx.fill();
    } catch (e) { try { RG_PIX.ell(ctx, x, yFeet - 2, size * 0.3, 3, 'rgba(0,0,0,0.26)'); } catch (e2) {} }
    if (flip) {
      ctx.save(); ctx.translate(Math.round(x), 0); ctx.scale(-1, 1);
      ctx.drawImage(spr, Math.round(-size / 2), Math.round(yFeet - size - 4 + bob), size, size);
      ctx.restore();
    } else {
      ctx.drawImage(spr, Math.round(x - size / 2), Math.round(yFeet - size - 4 + bob), size, size);
    }
  }

  /* ---------------- 전투 지원 ---------------- */
  function critBonus() {
    var p = ensure(), d = pet();
    if (!d) return 0;
    if (p.id === 'wolf') return 0.05 + stageOf(p.bond) * 0.03;
    return 0;
  }
  /* b: 전투 상태, api: {log, float, sfx} — 쿨다운마다 한 번 발동 */
  function battleTurn(b, api) {
    var p = ensure(), d = pet();
    if (!p || !d || !b) return null;
    if (b.petCd == null) b.petCd = d.cd;
    b.petCd--;
    if (b.petCd > 0) return null;
    b.petCd = d.cd;
    var st = stageOf(p.bond);
    var me = b.me, foe = b.foe;
    var out = { kind: p.id, text: '', dmg: 0, heal: 0, fx: 'star' };
    var pw = 0.8 + st * 0.55;
    if (p.id === 'flame') {
      out.dmg = Math.max(3, Math.round((me.atk || 10) * 0.42 * pw + 3));
      foe.hp -= out.dmg;
      out.fx = 'fire';
      out.text = d.n + '의 화염 브레스! 방어를 녹이며 ' + out.dmg + '의 피해';
    } else if (p.id === 'fox') {
      me.mp = Math.min(me.maxMp || 20, (me.mp || 0) + 3 + st);
      foe.atk = Math.max(1, Math.round(foe.atk * 0.88));
      out.text = d.n + '의 별빛 노래 — 마력 +' + (3 + st) + ', 적의 기세가 꺾였다';
      out.fx = 'star';
    } else if (p.id === 'wolf') {
      b.aimed = (b.aimed || 0) + 2;
      out.dmg = Math.max(2, Math.round((me.atk || 10) * 0.2 * pw));
      foe.hp -= out.dmg;
      out.text = d.n + '의 달빛 추적 — 약점을 짚었다 (+' + out.dmg + ', 다음 공격이 정확해진다)';
      out.fx = 'moon';
    } else if (p.id === 'owl') {
      out.heal = Math.max(4, Math.round((me.maxHp || 50) * (0.10 + st * 0.04)));
      me.hp = Math.min(me.maxHp || 50, me.hp + out.heal);
      me.mp = Math.min(me.maxMp || 20, (me.mp || 0) + 1);
      out.text = d.n + '의 달빛 치유 — 체력 +' + out.heal + ', 상처가 아문다';
      out.fx = 'heal';
    } else if (p.id === 'unicorn') {
      out.heal = Math.max(5, Math.round((me.maxHp || 50) * 0.14));
      me.hp = Math.min(me.maxHp || 50, me.hp + out.heal);
      me.mp = Math.min(me.maxMp || 20, (me.mp || 0) + 3);
      out.dmg = Math.max(3, Math.round((me.mag || 10) * 0.5));
      foe.hp -= out.dmg;
      b.guard = true;
      out.text = d.n + '의 오로라 축복 — 체력 +' + out.heal + ', 별빛이 적을 꿰뚫었다 (-' + out.dmg + ')';
      out.fx = 'aurora';
    }
    if (api) {
      try { api.float && api.float(out.dmg ? '-' + out.dmg : '+' + out.heal, out.kind === 'flame' ? '#ff9a6a' : '#bfe8ff'); } catch (e2) {}
    }
    sfx('petSkill');
    return out;
  }

  /* ---------------- UI ---------------- */
  function css() {
    if (document.getElementById('petCss')) return;
    var st = document.createElement('style');
    st.id = 'petCss';
    st.textContent =
      /* 펫 배지 — 왼쪽 기둥(표정 칩 아래)에 세로로 서서 딸·대사창·감정표현 말풍선과 겹치지 않는다 */
      '.pet-chip{position:absolute;left:8px;top:130px;z-index:9;display:flex;flex-direction:column;align-items:center;gap:3px;padding:5px 7px 6px;border-radius:14px;border:1px solid rgba(255,225,170,.42);background:linear-gradient(160deg,rgba(38,30,58,.86),rgba(24,18,38,.92));color:#f7ecd6;box-shadow:0 6px 18px rgba(0,0,0,.36);font:600 12px/1.2 "Pretendard",system-ui,sans-serif;cursor:pointer}' +
      '#app.focus-ui .pet-chip{display:none!important}' +
      '.pet-chip img{width:30px;height:30px;image-rendering:pixelated;filter:drop-shadow(0 2px 3px rgba(0,0,0,.5))}' +
      '.pet-chip .pc-t{display:flex;flex-direction:column;align-items:center;gap:2px;text-align:center}' +
      '.pet-chip .pc-n{font-size:9.6px;line-height:1.18;color:#ffe9bc;max-width:56px;white-space:normal;word-break:break-all;overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}' +
      '.pet-chip .pc-s{font-size:8.4px;line-height:1.1;color:#cbb9e6;letter-spacing:.02em}' +
      '.pet-chip .pc-b{width:46px;height:4px;border-radius:3px;background:rgba(255,255,255,.16);overflow:hidden}' +
      '.pet-chip .pc-b b{display:block;height:100%;background:linear-gradient(90deg,#ffce7a,#ff8aa8)}' +
      '.pet-chip .pc-egg{font-size:17px;line-height:1}' +
      '.pet-rename{display:flex;flex-direction:column;gap:8px;padding:12px;border-radius:14px;background:linear-gradient(160deg,rgba(255,252,244,.95),rgba(246,236,214,.95));border:1px solid rgba(186,140,60,.5);box-shadow:inset 0 1px 0 rgba(255,255,255,.7)}' +
      '.pr-hero{display:flex;gap:10px;align-items:center;padding:8px 10px;border-radius:14px;background:rgba(255,255,255,.55);border:1px solid rgba(140,104,58,.2)}' +
      '.pr-hero img{width:46px;height:46px;image-rendering:pixelated;filter:drop-shadow(0 3px 5px rgba(0,0,0,.35))}' +
      '.pr-hero .pr-hn{font:700 15px/1.2 "Pretendard",system-ui,sans-serif;color:#4a3320}' +
      '.pr-hero .pr-hs{font-size:11.5px;line-height:1.3;color:#7a6650;margin-top:2px}' +
      '.pet-rename .pr-l{font:700 13px/1.3 "Pretendard",system-ui,sans-serif;color:#4a3320}' +
      '.pet-rename .pr-l span{font:500 11px/1.3 "Pretendard",system-ui,sans-serif;color:#8a7458;margin-left:6px}' +
      '.pet-rename .pr-in{width:100%;box-sizing:border-box;min-height:46px;padding:10px 12px;border-radius:11px;border:1.5px solid rgba(150,110,60,.45);background:#fffdf6;color:#3d2a16;font:700 16px/1.2 "Pretendard",system-ui,sans-serif;-webkit-appearance:none;appearance:none}' +
      '.pet-rename .pr-in:focus{outline:none;border-color:#c08a34;box-shadow:0 0 0 3px rgba(201,162,83,.28)}' +
      '.pet-rename .pr-err{font-size:11.5px;line-height:1.3;color:#a4402c;font-weight:700}' +
      '.pet-rename .pr-btns{display:grid;grid-template-columns:1fr 1fr;gap:8px}' +
      '.pet-rename .pr-btns button{min-height:44px;padding:10px 8px;border-radius:12px;border:1px solid rgba(150,110,60,.4);background:linear-gradient(180deg,#ffe6b4,#f0d193);color:#4a3320;font:700 13px/1.2 "Pretendard",system-ui,sans-serif;cursor:pointer;box-shadow:0 2px 0 rgba(150,110,60,.22)}' +
      '.pet-rename .pr-btns button[data-pet="renameCancel"]{background:rgba(255,255,255,.72);color:#6d5a44;box-shadow:none}' +
      '.pet-sheet{display:flex;flex-direction:column;gap:10px}' +
      '.pet-hero{display:flex;gap:12px;align-items:center;padding:12px;border-radius:16px;background:linear-gradient(160deg,rgba(255,252,244,.86),rgba(246,236,214,.9));border:1px solid rgba(140,104,58,.28);box-shadow:inset 0 1px 0 rgba(255,255,255,.6)}' +
      '.pet-hero img{width:88px;height:88px;image-rendering:pixelated;filter:drop-shadow(0 6px 10px rgba(0,0,0,.5))}' +
      '.pet-hero .ph-n{font:700 16px/1.2 "Pretendard",system-ui,sans-serif;color:#4a3320}' +
      '.pet-hero .ph-s{font-size:12px;color:#7a6650;margin-top:3px}' +
      '.pet-bar{height:9px;border-radius:5px;background:rgba(120,96,60,.20);overflow:hidden;margin-top:7px}' +
      '.pet-bar b{display:block;height:100%;background:linear-gradient(90deg,#ffd27a,#ff8aa8,#b98aff)}' +
      '.pet-stages{display:flex;gap:8px;justify-content:space-between}' +
      '.pet-stages figure{flex:1;margin:0;padding:8px 4px;border-radius:12px;background:rgba(255,255,255,.55);text-align:center;border:1px solid rgba(140,104,58,.18)}' +
      '.pet-stages figure.on{background:rgba(255,226,160,.55);border-color:rgba(186,140,60,.6);box-shadow:0 2px 8px rgba(160,120,50,.25)}' +
      '.pet-stages img{width:52px;height:52px;image-rendering:pixelated;opacity:.55}' +
      '.pet-stages figure.on img{opacity:1}' +
      '.pet-stages figcaption{font-size:11px;color:#6d5a44;margin-top:2px}' +
      '.pet-acts{display:grid;grid-template-columns:1fr 1fr;gap:8px}' +
      '.pet-acts button{padding:11px 8px;border-radius:12px;border:1px solid rgba(150,110,60,.35);background:linear-gradient(180deg,rgba(255,250,238,.95),rgba(246,232,206,.95));color:#4a3320;font:600 13px/1.2 "Pretendard",system-ui,sans-serif;cursor:pointer;box-shadow:0 2px 0 rgba(150,110,60,.22)}' +
      '.pet-acts button:disabled{opacity:.42;cursor:default}' +
      '.pet-note{font-size:11.5px;color:#6d5a44;line-height:1.55}' +
      '.pet-list{display:flex;flex-direction:column;gap:6px}' +
      '.pet-list .row{display:flex;align-items:center;gap:9px;padding:8px;border-radius:12px;background:rgba(255,255,255,.6);border:1px solid rgba(140,104,58,.16)}' +
      '.pet-list .row img{width:34px;height:34px;image-rendering:pixelated}' +
      '.pet-list .row .nm{flex:1;font-size:12.5px;color:#4a3320}' +
      '.pet-list .row button{padding:6px 10px;border-radius:9px;border:1px solid rgba(150,110,60,.35);background:rgba(255,232,180,.9);color:#4a3320;font:600 12px "Pretendard",system-ui,sans-serif;cursor:pointer}' +
      '.endTimeline .pet-end img{width:64px;height:64px;image-rendering:pixelated}';
    document.head.appendChild(st);
  }

  /* 왼쪽 기둥 정렬 — 표정 카드(미소) 바로 아래에 파트너 카드를 8px 띄워 붙인다.
     글자 크기·언어·그림 로딩으로 표정 카드 높이가 달라져도 두 카드가 겹치지 않는다. */
  function stackLeft() {
    try {
      var ex = document.getElementById('exprChip');
      var pc = document.getElementById('petChip');
      if (!ex || !pc) return;
      if (pc.offsetParent === null) return;            /* 숨은 화면(집중 UI 등)에서는 그대로 둔다 */
      var eb = ex.getBoundingClientRect();
      if (eb.height < 8) return;
      var pb = pc.getBoundingClientRect();
      if (pb.height < 8) return;
      var curTop = parseFloat(getComputedStyle(pc).top);
      if (!isFinite(curTop)) curTop = 0;
      var want = eb.bottom + 8;                        /* 표정 카드 아래 8px */
      var top = Math.round(curTop + (want - pb.top));
      if (top < 0) top = 0;
      if (Math.abs(top - curTop) > 0.5 || !pc.style.top) pc.style.top = top + 'px';
    } catch (e) {}
  }
  window.RG_STACK_LEFT = stackLeft;
  var stackBound = false;
  function bindStack() {
    if (stackBound) return;
    stackBound = true;
    window.addEventListener('resize', function () { setTimeout(stackLeft, 60); });
    window.addEventListener('orientationchange', function () { setTimeout(stackLeft, 200); });
  }

  function chipEl() {
    var host = document.querySelector('.stage');
    if (!host) return null;
    var el = document.getElementById('petChip');
    if (!el) {
      el = document.createElement('button');
      el.id = 'petChip'; el.className = 'pet-chip'; el.type = 'button';
      host.appendChild(el);
      el.addEventListener('click', function (e) { e.preventDefault(); sfx('click'); renaming = false; openSheet(); });
    }
    bindStack();
    return el;
  }
  function refresh() {
    css();
    var el = chipEl();
    if (!el) return;
    var p = ensure();
    if (!p) { el.style.display = 'none'; return; }
    el.style.display = '';
    if (!p.id) {
      el.innerHTML = '<img class="pc-egg-img" src="' + (window.A ? window.A('ico_egg.webp') : '') + '" alt="">' +
        '<span class="pc-t"><span class="pc-n egg-n">신비한 알</span><span class="pc-b"><b style="width:12%"></b></span></span>';
      el.setAttribute('aria-label', '파트너 펫 · 신비한 알 — 눌러서 관리');
      stackLeft();
      return;
    }
    var d = PETS[p.id], st = stageOf(p.bond), nm = dispName(p, d);
    var uri = imgUri(p.id, st);
    el.innerHTML = (uri ? '<img src="' + uri + '" alt="">' : '<span class="pc-egg">' + d.ico + '</span>') +
      '<span class="pc-t"><span class="pc-n">' + esc(nm) + '</span>' +
      '<span class="pc-s">' + STAGE[st] + '</span>' +
      '<span class="pc-b"><b style="width:' + Math.max(4, p.bond) + '%"></b></span></span>';
    el.setAttribute('aria-label', '파트너 펫 ' + nm + ' · 유대 ' + p.bond + ' / 100 — 눌러서 관리');
    stackLeft();
  }

  function openSheet() {
    css();
    var p = ensure();
    if (!p || !window.RG || !RG.openSheet) return;
    var h = '<div class="pet-sheet">';
    if (!p.id) {
      var eggUri = (window.RG_PIXIMG && RG_PIXIMG.misc && RG_PIXIMG.misc.egg) || '';
      h += '<div class="pet-hero">' + (eggUri ? '<img src="' + eggUri + '" alt="">' : '<span style="font-size:64px">🥚</span>') +
        '<div><div class="ph-n">신비한 알</div><div class="ph-s">알이 희미하게 빛난다. 아이의 기질을 닮은 환수가 깨어난다고 한다.</div></div></div>';
      h += '<div class="pet-acts"><button data-pet="hatch">🥚 알 부화시키기</button>' +
        '<button data-pet="close">닫기</button></div>';
      if (p.eggs > 0) h += '<p class="pet-note">🥚 신비한 알 × ' + p.eggs + ' — 부화시키면 이미 기르는 펫과 교대할 수 있다.</p>';
      if (p.star > 0) h += '<p class="pet-note">💎 별빛 알 × ' + p.star + ' — 숨은 동굴에서 얻은 특별한 알. 히든 환수가 깨어난다.</p>';
      h += '<p class="pet-note">부화한 펫은 무사수행과 마을에서 딸의 뒤를 따라다니고, 전투에서 고유 스킬로 돕습니다.</p></div>';
      RG.openSheet('🥚 신비한 알', h);
      return;
    }
    var d = PETS[p.id], st = stageOf(p.bond), uri = imgUri(p.id, st), nm = dispName(p, d);
    if (renaming) {
      /* 인게임 이름 입력 — prompt() 대신 시트 안에서 직접 받는다. 키보드에 가리지 않게 위쪽에 짧게 */
      h += '<div class="pr-hero">' + (uri ? '<img src="' + uri + '" alt="">' : '') +
        '<div style="flex:1"><div class="pr-hn">' + d.ico + ' ' + esc(nm) + '</div>' +
        '<div class="pr-hs">' + (p.petName ? d.n + ' · ' : '') + STAGE[st] + ' · 유대 ' + p.bond + ' / 100</div></div></div>';
      h += '<div class="pet-rename">' +
        '<div class="pr-l">✏️ 새 이름 <span>지금 ' + esc(nm) + ' · 최대 10자</span></div>' +
        '<input class="pr-in" id="petNameInput" type="text" maxlength="10" value="' + esc(p.petName || '') + '" placeholder="' + esc(d.n) + '" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="done" aria-label="펫의 새 이름">' +
        '<div class="pr-err" id="petNameErr"></div>' +
        '<div class="pr-btns"><button type="button" data-pet="renameSave">저장</button><button type="button" data-pet="renameCancel">취소</button></div>' +
        '</div>';
      h += '<p class="pet-note">이름은 한글·영문·숫자로 10자까지. 비워 두면 저장되지 않습니다.</p>';
      h += '</div>';
      RG.openSheet('✏️ 파트너 펫 · 이름 짓기', h);
      focusNameInput();
      return;
    }
    h += '<div class="pet-hero">' + (uri ? '<img src="' + uri + '" alt="">' : '') +
      '<div style="flex:1"><div class="ph-n">' + d.ico + ' ' + esc(nm) +
      ' <span style="font-size:11px;color:#a8802f">' + (p.petName ? d.n + ' · ' : '') + STAGE[st] + '</span></div>' +
      '<div class="ph-s">' + d.role + ' · ' + d.skill + '</div>' +
      '<div class="pet-bar"><b style="width:' + p.bond + '%"></b></div>' +
      '<div class="ph-s">유대 ' + p.bond + ' / 100 · 승리 지원 ' + (p.wins || 0) + '회</div></div></div>';
    h += '<p class="pet-note">' + d.desc + '</p>';
    /* 3단계 */
    h += '<div class="pet-stages">';
    for (var i = 0; i < 3; i++) {
      var u = imgUri(p.id, i);
      h += '<figure class="' + (i === st ? 'on' : '') + '">' + (u ? '<img src="' + u + '" alt="">' : '') +
        '<figcaption>' + STAGE[i] + (i === st ? ' · 지금' : '') + '</figcaption></figure>';
    }
    h += '</div>';
    var patLeft = canPat(), feedOk = canFeed();
    h += '<div class="pet-acts">';
    h += '<button data-pet="pat"' + (patLeft <= 0 ? ' disabled' : '') + '>🤲 쓰다듬기 (' + Math.max(0, patLeft) + '/3)</button>';
    h += '<button data-pet="feed"' + (feedOk ? '' : ' disabled') + '>🍖 간식 주기 (20G)</button>';
    h += '<button data-pet="rename">✏️ 이름 짓기</button>';
    h += '<button data-pet="close">닫기</button>';
    h += '</div>';
    /* 보관 중인 알 */
    if (p.eggs > 0 || p.star > 0) {
      h += '<div class="pet-acts">';
      if (p.eggs > 0) h += '<button data-pet="hatchMore">🥚 다른 알 부화 (' + p.eggs + ')</button>';
      if (p.star > 0) h += '<button data-pet="hatchStar">💎 별빛 알 부화 (' + p.star + ')</button>';
      h += '</div>';
    }
    /* 다른 펫으로 교대 */
    var seen = Object.keys(p.seen || {}).filter(function (k) { return PETS[k] && k !== p.id; });
    if (seen.length) {
      h += '<div class="pet-list"><div class="pet-note">함께 자란 친구들</div>';
      seen.forEach(function (k) {
        var dd = PETS[k];
        h += '<div class="row">' + (imgUri(k, 0) ? '<img src="' + imgUri(k, 0) + '" alt="">' : '') +
          '<span class="nm">' + dd.ico + ' ' + dd.n + '</span><button data-pet="swap:' + k + '">교대</button></div>';
      });
      h += '</div>';
    }
    h += '<p class="pet-note">💡 유대 28에서 <b>성장</b>, 66에서 <b>각성</b>으로 진화합니다. 유대 100을 채우면 특별한 칭호와 결말 문장이 열립니다.</p>';
    h += '</div>';
    RG.openSheet('🐾 파트너 펫', h);
  }

  function focusNameInput() {
    try {
      var inp = document.getElementById('petNameInput');
      if (!inp) return;
      hookViewport();
      inp.focus();
      var n = inp.value.length;
      inp.setSelectionRange(n, n);
      /* 모바일 키보드가 올라온 뒤에도 입력칸이 가려지지 않게 한 번 더 중앙으로 */
      setTimeout(function () {
        try { if (document.getElementById('petNameInput')) inp.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (e) {}
      }, 260);
    } catch (e) {}
  }
  function nameError(msg) {
    var el = document.getElementById('petNameErr');
    if (el) el.textContent = msg || '';
  }
  function saveName() {
    var p = ensure();
    if (!p) return;
    var inp = document.getElementById('petNameInput');
    var raw = inp ? String(inp.value || '') : '';
    /* 이름표에 그대로 들어가므로 태그·따옴표·역슬래시는 지우고, 공백은 하나로 */
    var nm = raw.replace(/[<>&"'\\/]/g, '').replace(/\s+/g, ' ').trim().slice(0, 10);
    if (!nm) { nameError('이름을 한 글자 이상 적어 주세요'); focusNameInput(); return; }
    p.petName = nm;
    save();
    renaming = false;
    sfx('ok');
    toast('이름을 지었다 · ' + nm);
    refresh();
    openSheet();
  }
  /* 입력 중 Enter = 저장, Esc = 취소 (다른 키 안내에 먹히지 않게 여기서 끝낸다) */
  document.addEventListener('keydown', function (e) {
    if (!renaming) return;
    if (!e.target || e.target.id !== 'petNameInput') return;
    if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); saveName(); }
    else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); renaming = false; openSheet(); }
  }, true);
  document.addEventListener('input', function (e) {
    if (e.target && e.target.id === 'petNameInput') nameError('');
  }, true);
  /* 시트 우상단 X 로 닫혀도 다음 열람은 평소 화면으로 */
  document.addEventListener('click', function (e) {
    if (e.target && e.target.closest && e.target.closest('#sheetClose')) renaming = false;
  }, true);
  /* 모바일 키보드가 올라와 화면이 줄면 입력칸을 다시 가운데로 */
  var vvHooked = false;
  function hookViewport() {
    if (vvHooked || !window.visualViewport) return;
    vvHooked = true;
    try {
      window.visualViewport.addEventListener('resize', function () {
        if (!renaming) return;
        var inp = document.getElementById('petNameInput');
        if (inp && document.activeElement === inp) { try { inp.scrollIntoView({ block: 'center' }); } catch (e) {} }
      });
    } catch (e) {}
  }

  document.addEventListener('click', function (e) {
    var el = e.target.closest ? e.target.closest('[data-pet]') : null;
    if (!el) return;
    e.preventDefault();
    var a = el.getAttribute('data-pet');
    if (a === 'close') { renaming = false; try { RG.closeSheet(); } catch (er) {} return; }
    if (a === 'hatch') { hatch(null); return; }
    if (a === 'hatchMore') { hatch(pickAnother()); return; }
    if (a === 'hatchStar') { hatch('unicorn'); return; }
    if (a === 'pat') { pat(); return; }
    if (a === 'feed') { feed(); return; }
    if (a === 'rename') { renaming = true; openSheet(); return; }
    if (a === 'renameCancel') { renaming = false; openSheet(); return; }
    if (a === 'renameSave') { saveName(); return; }
    if (a.indexOf('swap:') === 0) {
      var p2 = ensure(), id = a.slice(5);
      if (PETS[id]) { p2.id = id; save(); sfx('ok'); refresh(); openSheet(); }
    }
  });

  function pickAnother() {
    var p = ensure();
    var cand = Object.keys(PETS).filter(function (k) { return !PETS[k].hidden && k !== p.id; });
    cand.sort(function (a, b) { return (p.seen[a] ? 1 : 0) - (p.seen[b] ? 1 : 0); });
    return cand[0] || 'fox';
  }

  /* ---------------- 결말 · 칭호 ---------------- */
  function endingLine() {
    var p = ensure(), d = pet();
    if (!p || !d) return '';
    if (p.bond >= 66) return '\n\n그녀의 곁에는 끝까지 ' + d.n + iga(d.n) + ' 있었다. ' + (p.bond >= 100 ? '별빛이 가장 밝은 밤, 두 그림자는 같은 속도로 걸었다.' : '작은 발소리가 왕관 소리보다 오래 남았다.');
    if (p.bond >= 28) return '\n\n' + d.n + iga(d.n) + ' 마지막 날에도 문가에서 그녀를 기다렸다.';
    return '';
  }
  function festivalBonus() {
    var p = ensure(), d = pet();
    if (!p || !d) return 0;
    return Math.round(2 + stageOf(p.bond) * 2 + p.bond * 0.04);
  }

  /* ---------------- 공개 API ---------------- */
  window.RG_PET = {
    PETS: PETS, STAGE: STAGE, BOND_MAX: BOND_MAX,
    ensure: ensure, pet: pet, stageOf: stageOf, stageName: stageName, bonus: bonus,
    addBond: addBond, pat: pat, feed: feed, hatch: hatch, canPat: canPat, canFeed: canFeed,
    gainEgg: gainEgg, refresh: refresh, openSheet: openSheet,
    imgUri: imgUri, canvasFor: canvasFor, drawFollow: drawFollow, drawBig: drawBig, followSprite: followSprite, hiUri: hiUri,
    critBonus: critBonus, battleTurn: battleTurn, endingLine: endingLine, festivalBonus: festivalBonus,
    hasPet: function () { var p = ensure(); return !!(p && p.id); },
    name: function () { var p = ensure(), d = pet(); return p && p.petName ? p.petName : (d ? d.n : ''); },
    petId: function () { var p = ensure(); return p ? p.id : ''; }
  };
})();
