/* ================= 여왕이 되는 시간 — explore.js =================
   무사수행: 도트(픽셀아트) RPG.
   - 16px 타일 · imageSmoothingEnabled=false · 지역별 타일셋 6종
   - 주인공 4방향 × 3프레임 걷기 (나이대·복장 반영)
   - 갈림길·보물방·동굴 입구가 있는 필드, 횃불·수정·용암이 있는 동굴 던전
   - 떠돌이 상인·현자·부상당한 기사·여행자 NPC (대화·상점·퀘스트·버프·힌트)
   - 희귀 장비·유물 파밍 → 감정/장착 UI → 실제 능력치 상승
   - 고유 도트 보스 + 턴제 보스전(체력바·스킬 이펙트·승리 보상/칭호)
   ================================================================ */
(function () {
  'use strict';
  var RG = window.RG, P = window.RG_PIX;
  if (!RG || !P) return;

  var T = 32, STEP_MS = 106;
  var F_W = 66, F_H = 48, C_W = 48, C_H = 36;

  function $(id) { return document.getElementById(id); }
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function rnd(a, b) { return a + Math.floor(Math.random() * (b - a + 1)); }
  function hash(x, y) { return P.hash(x, y); }
  function inb(m, x, y) { return x >= 0 && y >= 0 && x < m.W && y < m.H; }
  function esc(s) { return RG.esc ? RG.esc(s) : String(s); }
  function fmt(v) { return RG.fmt ? RG.fmt(v) : String(v); }
  function now() { return (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now(); }
  function sfx(k) { try { RG.sfx[k] && RG.sfx[k](); } catch (e) { } }
  /* 📳 햅틱 — 음소거 설정과 미지원 환경을 RG.haptic이 안전하게 처리한다 */
  function haptic(p) { try { if (RG.haptic) RG.haptic(p); } catch (e) { } }

  P.css('rg-pixel-style', P.CSS);

  /* ================= 지역 설정 =================
     무사수행의 여덟 지역. theme 은 타일·전투 배경의 그림 열쇠다. */
  var REGION = {
    forest: { theme: 'forest', style: 'grove', mon: ['moss_wolf', 'forest_bandit', 'vine_golem'], elite: 'vine_golem', boss: 'forest_treant',
      cave: { theme: 'forest', name: '별빛 동굴 제단' }, props: ['tree', 'rock'], accent: '#9fe08a' },
    temple: { theme: 'temple', style: 'hall', mon: ['statue_guardian', 'wraith_knight'], elite: 'wraith_knight', boss: 'temple_colossus',
      cave: { theme: 'temple', name: '봉인 회랑' }, props: ['pillar', 'rock'], accent: '#cfe4ff' },
    cave: { theme: 'cave', style: 'maze', mon: ['crystal_bat', 'cave_miner'], elite: 'cave_miner', boss: 'cave_queen',
      cave: { theme: 'cave', name: '지하 호수 동굴' }, props: ['rock', 'crystal'], accent: '#9fd8ff' },
    desert: { theme: 'desert', style: 'ruins', mon: ['sun_shaman', 'desert_scorpion'], elite: 'desert_scorpion', boss: 'desert_sphinx',
      cave: { theme: 'desert', name: '파라오 신전' }, props: ['pillar', 'rock'], accent: '#ffd08a' },
    dark: { theme: 'dark', style: 'maze', mon: ['shadow_hunter', 'dark_imp'], elite: 'dark_imp', boss: 'dark_commander',
      cave: { theme: 'dark', name: '마왕군 알현실' }, props: ['tree', 'crystal'], accent: '#c78aff' },
    snow: { theme: 'snow', style: 'switch', mon: ['snow_wolf', 'frost_golem'], elite: 'frost_golem', boss: 'frost_wyrm',
      cave: { theme: 'snow', name: '빙하 둥지' }, props: ['tree', 'crystal'], accent: '#d8f6ff' },
    volcano: { theme: 'volcano', style: 'crater', mon: ['magma_demon', 'volcano_salamander'], elite: 'volcano_salamander', boss: 'volcano_lord',
      cave: { theme: 'volcano', name: '용암 화로' }, props: ['rock', 'crystal'], accent: '#ffb066' },
    sky: { theme: 'sky', style: 'isle', mon: ['sky_guardian', 'sky_griffin'], elite: 'sky_griffin', boss: 'sky_valkyrie',
      cave: { theme: 'sky', name: '천공 성전' }, props: ['pillar', 'crystal'], accent: '#fff2b0' }
  };

  /* 지역별 몬스터 — 외형(kind)과 이름·스킬을 짝지어 등장시킨다 */
  /* 지역별 난이도 계수 — 뒤로 갈수록 확실히 무거워진다 */
  var AREA_TIER = { forest: 1.0, temple: 1.18, cave: 1.28, desert: 1.42, dark: 1.5, snow: 1.6, volcano: 1.74, sky: 1.9 };

  /* 새 두 테마의 색 — P.TH 에 덧붙여 타일·연출 코드가 같은 열쇠를 쓴다 */
  if (P.TH) {
    if (!P.TH.cave) P.TH.cave = { name: '수정 동굴', g1: '#3d3758', g2: '#332e4a', g3: '#4c456c', grass: '#4a4468',
      path1: '#6a638c', path2: '#565078', stone: '#726a96', water: '#255b8c', water2: '#8fe0ff', wall: '#241f34',
      leaf: '#3b3556', leaf2: '#6b60a0', fog: 'rgba(8,6,20,0.34)', caveFloor: '#4a4464', caveFloor2: '#38324e',
      caveWall: '#3a3452', caveWall2: '#221d33', torch: '#9fe0ff', sky: '#0a0812' };
    if (!P.TH.desert) P.TH.desert = { name: '사막 유적', g1: '#c9a465', g2: '#bb975a', g3: '#d8b673', grass: '#cdb27c',
      path1: '#e5c88c', path2: '#c8a86e', stone: '#d9c49a', water: '#3f8fa8', water2: '#bfe8f0', wall: '#a8875a',
      leaf: '#8f9a52', leaf2: '#c2c07a', fog: 'rgba(120,80,30,0.18)', caveFloor: '#8a7148', caveFloor2: '#745c39',
      caveWall: '#9a7f52', caveWall2: '#6a5434', torch: '#ffd08a', sky: '#f0d9a8' };
  }
  /* 적 특성 — 공략법이 다르다 */
  var KIND_TRAIT = {
    golem: 'armor', knight: 'armor', skeleton: 'armor', marbleking: 'armor', titan: 'armor',
    wolf: 'agile', goblin: 'agile', imp: 'agile', harpy: 'agile', bat: 'agile', bandit: 'agile',
    mage: 'caster', shaman: 'caster', ghost: 'caster', spirit: 'caster', darklord: 'caster',
    hound: 'brute', stag: 'brute', wyrm: 'brute', seraph: 'caster',
    moss_wolf: 'agile', vine_golem: 'armor', forest_bandit: 'agile',
    statue_guardian: 'armor', wraith_knight: 'caster',
    crystal_bat: 'agile', cave_miner: 'caster',
    sun_shaman: 'caster', desert_scorpion: 'brute',
    shadow_hunter: 'agile', dark_imp: 'caster',
    snow_wolf: 'agile', frost_golem: 'armor',
    volcano_salamander: 'agile', magma_demon: 'brute',
    sky_guardian: 'armor', sky_griffin: 'agile',
    forest_treant: 'armor', temple_colossus: 'armor', cave_queen: 'caster', desert_sphinx: 'brute',
    dark_commander: 'brute', frost_wyrm: 'brute', volcano_lord: 'brute', sky_valkyrie: 'caster'
  };
  var TRAIT_INFO = {
    armor: { n: '철벽', hint: '물리 공격을 반감한다 · 마법과 강타가 통한다' },
    agile: { n: '날렵', hint: '공격을 흘리고 반격한다 · 먼저 살피면 확실히 맞힌다' },
    caster: { n: '주술', hint: '독·화상·빙결과 MP 흡수를 건다 · 방어로 버티며 MP를 아껴라' },
    brute: { n: '완력', hint: '전조 뒤 강공격 · 그 턴에 방어하면 크게 줄고 반격한다' }
  };

  /* ================= 16비트 그림 =================
     새로 넣은 픽셀아트(전투 배경·몬스터·지형 텍스처)를 불러온다. 아직 안 왔으면
     예전 절차 그림으로 그려 화면이 비지 않게 하고, 도착하면 한 번 다시 칠한다. */
  var ART = {}, ART_Q = 0;
  function artImg(name) {
    var k = 'f16_' + name + '.webp';
    var a = ART[k];
    if (a) return (a.ok ? a.img : null);
    a = { img: new Image(), ok: false };
    ART[k] = a;
    a.img.onload = function () {
      a.ok = a.img.naturalWidth > 0;
      ART_Q--;
      if (ART_Q <= 0) { ART_Q = 0; try { if (M) { paintGround(); render(); } } catch (e) { } }
    };
    a.img.onerror = function () { a.ok = false; ART_Q--; };
    ART_Q++;
    a.img.src = (typeof window.A === 'function') ? window.A(k) : k;
    return null;
  }
  function preload(list) { for (var i = 0; i < list.length; i++) artImg(list[i]); }
  var ARTSET = {
    forest: ['bg_forest', 'tex_grass', 'tex_dirt', 'tex_stone', 'tex_rock'],
    temple: ['bg_temple', 'tex_stone', 'tex_grass', 'tex_rock'],
    cave: ['bg_cave', 'tex_rock', 'tex_stone'],
    desert: ['bg_desert', 'tex_sand', 'tex_stone', 'tex_rock'],
    dark: ['bg_dark', 'tex_rock', 'tex_stone'],
    snow: ['bg_snow', 'tex_snow', 'tex_stone', 'tex_rock'],
    volcano: ['bg_volcano', 'tex_rock', 'tex_stone'],
    sky: ['bg_sky', 'tex_stone', 'tex_grass']
  };
  function traitOf(kind) { return TRAIT_INFO[KIND_TRAIT[kind] || 'agile']; }

  var FOE_KINDS = {
    forest: ['moss_wolf', 'forest_bandit', 'vine_golem'],
    temple: ['statue_guardian', 'wraith_knight'],
    cave: ['crystal_bat', 'cave_miner'],
    desert: ['sun_shaman', 'desert_scorpion'],
    dark: ['shadow_hunter', 'dark_imp'],
    snow: ['snow_wolf', 'frost_golem'],
    volcano: ['magma_demon', 'volcano_salamander'],
    sky: ['sky_guardian', 'sky_griffin']
  };
  var FOE_NAMES = {
    forest: ['이끼 늑대', '숲의 떠돌이 도적', '덩굴 골렘'],
    temple: ['석상 수호자', '망령 기사'],
    cave: ['수정 박쥐', '수정 망령 광부'],
    desert: ['태양 주술사', '사막 거대 전갈'],
    dark: ['그림자 사냥꾼', '심연의 가고일'],
    snow: ['서리 백랑', '빙하 골렘'],
    volcano: ['용암 악마', '화염 샐러맨더'],
    sky: ['천공 가디언', '하늘 그리핀']
  };
  var FOE_SKILL = {
    forest: ['poison', 'double', 'shield'],
    temple: ['shield', 'curse'],
    cave: ['double', 'curse'],
    desert: ['burn', 'poison'],
    dark: ['double', 'burn'],
    snow: ['freeze', 'shield'],
    volcano: ['burn', 'burn'],
    sky: ['shield', 'double']
  };
  function foeEntry(areaId, i) {
    var id = REGION[areaId] ? areaId : 'forest';
    var kinds = FOE_KINDS[id] || FOE_KINDS.forest;
    var names = FOE_NAMES[id] || FOE_NAMES.forest;
    var sks = FOE_SKILL[id] || FOE_SKILL.forest;
    var k = (i === undefined) ? Math.floor(Math.random() * kinds.length) : (i % kinds.length);
    var base = (RG.FOES[id] || RG.FOES.forest);
    var stat = base[k] || base[k % base.length] || base[0] || { hp: 30, atk: 6 };
    /* 새로 추가된 4·5번은 기존 수치를 조금 조정해 쓴다 */
    var tweak = k >= base.length ? (1 + (k - base.length) * 0.12) : 1;
    return {
      kind: kinds[k], n: names[k] || stat.n, sk: sks[k] || stat.sk || 'double',
      hp: Math.round((stat.hp || 30) * tweak), atk: Math.round((stat.atk || 6) * tweak)
    };
  }

  /* ================= 장비·유물 ================= */
  var GEAR = [
    { id: 'sw_rust', n: '녹슨 사냥칼', slot: 'weapon', rar: 0, atk: 3, price: 90, desc: '오래된 사냥꾼의 칼. 날은 죽었지만 쓸 수는 있다.' },
    { id: 'sw_star', n: '별빛 강철 검', slot: 'weapon', rar: 1, atk: 7, str: 2, price: 260, desc: '별가루를 섞어 두드린 강철. 어두운 곳에서도 은은히 빛난다.' },
    { id: 'sw_frost', n: '서릿결 장검', slot: 'weapon', rar: 2, atk: 10, str: 3, mag: 2, price: 480, desc: '칼날에 서리가 내려앉는다. 베인 자리가 조금 늦게 얼어붙는다.' },
    { id: 'sw_king', n: '고대 왕의 대검', slot: 'weapon', rar: 3, atk: 15, str: 5, hp: 8, price: 900, desc: '봉인된 왕좌 옆에 세워져 있던 검. 무게만큼 신뢰가 간다.' },
    { id: 'sw_dawn', n: '새벽의 성검', slot: 'weapon', rar: 4, atk: 19, str: 7, mag: 4, price: 0, desc: '동트기 직전의 빛을 담았다는 전설의 검. 유물급.' },
    { id: 'ar_leather', n: '가죽 여행 조끼', slot: 'armor', rar: 0, def: 2, hp: 6, price: 110, desc: '바느질이 거친 가죽 조끼. 그래도 없느니 낫다.' },
    { id: 'ar_chain', n: '은빛 사슬 갑옷', slot: 'armor', rar: 1, def: 5, hp: 12, price: 300, desc: '가는 사슬을 촘촘히 엮었다. 움직임이 가볍다.' },
    { id: 'ar_scale', n: '수정 비늘 갑주', slot: 'armor', rar: 2, def: 8, hp: 18, int: 2, price: 560, desc: '수정 조각을 비늘처럼 붙인 갑주. 마법을 조금 흘려보낸다.' },
    { id: 'ar_royal', n: '성채의 판금', slot: 'armor', rar: 3, def: 12, hp: 26, grace: 3, price: 980, desc: '하늘 성채의 문장이 새겨진 판금. 서 있는 것만으로 품위가 생긴다.' },
    { id: 'ac_compass', n: '길잡이의 나침반', slot: 'acc', rar: 0, sense: 3, price: 100, desc: '바늘이 늘 북쪽을 가리킨다. 길을 잃지 않게 해 준다.' },
    { id: 'ac_pendant', n: '현자의 수정 목걸이', slot: 'acc', rar: 1, int: 4, mag: 2, price: 280, desc: '작은 수정구슬이 목에 닿을 때마다 생각이 맑아진다.' },
    { id: 'ac_bloom', n: '별꽃 귀걸이', slot: 'acc', rar: 2, charm: 5, grace: 3, price: 420, desc: '별꽃을 닮은 귀걸이. 고개를 돌릴 때마다 작은 빛이 흔들린다.' },
    { id: 'ac_ember', n: '용암 심장 펜던트', slot: 'acc', rar: 3, str: 4, atk: 3, hp: 6, price: 760, desc: '식지 않는 심장 조각. 심장이 조금 빨리 뛴다.' },
    { id: 'rl_horn', n: '숲의 뿔피리', slot: 'relic', rar: 2, hp: 10, charm: 2, price: 0, desc: '고대 수호수 엘더트의 가지로 만든 피리. 불면 숲이 조용해진다.' },
    { id: 'rl_crystal', n: '수정 여왕의 왕관', slot: 'relic', rar: 3, int: 5, mag: 3, sense: 3, price: 0, desc: '수정 여왕 크리스탈리아의 왕관에서 떨어져 나온 조각. 차가운 빛이 맥박처럼 깜빡인다.' },
    { id: 'rl_sun', n: '황금 스핑크스의 태양 부적', slot: 'relic', rar: 3, str: 4, grace: 3, hp: 10, price: 0, desc: '황금 스핑크스의 이마에서 떨어진 태양 원반. 쥐면 손바닥이 따뜻해진다.' },
    { id: 'rl_seal', n: '봉인의 성표', slot: 'relic', rar: 3, grace: 5, sense: 4, def: 2, price: 0, desc: '신전의 봉인을 지키던 성표. 손바닥에 얹으면 따뜻하다.' },
    { id: 'rl_shadow', n: '그림자 인장', slot: 'relic', rar: 3, atk: 4, def: 3, moral: -2, price: 0, desc: '그림자를 한 겹 더 두르는 인장. 대신 마음이 조금 어두워진다.' },
    { id: 'rl_frost', n: '서리 왕관 조각', slot: 'relic', rar: 3, int: 5, grace: 4, mag: 3, price: 0, desc: '설산의 왕관에서 떨어져 나온 조각. 차갑지만 맑다.' },
    { id: 'rl_grail', n: '불꽃 성배', slot: 'relic', rar: 4, str: 4, atk: 4, hp: 14, price: 0, desc: '용암의 거신이 지키던 성배. 안쪽에 불이 잔잔히 떠 있다.' },
    { id: 'rl_feather', n: '천공의 깃털', slot: 'relic', rar: 4, sense: 6, grace: 5, int: 2, price: 0, desc: '하늘의 수호자가 떨어뜨린 깃털. 들고 있으면 발이 가볍다.' }
  ];
  var GEAR_BY_ID = {};
  GEAR.forEach(function (g) { GEAR_BY_ID[g.id] = g; });
  var SLOT_KR = { weapon: '무기', armor: '방어구', acc: '장신구', relic: '유물' };
  var RARAS = ['일반', '고급', '희귀', '영웅', '전설'];
  var RARA_COL = ['#cfc6b6', '#8fe08a', '#7fc8ff', '#d8a4ff', '#ffd166'];
  var BOSS_RELIC = { forest: 'rl_horn', temple: 'rl_seal', cave: 'rl_crystal', desert: 'rl_sun', dark: 'rl_shadow', snow: 'rl_frost', volcano: 'rl_grail', sky: 'rl_feather' };
  var BOSS_TITLE = { forest: '숲의 사냥꾼', temple: '봉인을 푼 자', cave: '수정 여왕을 이긴 자', desert: '스핑크스의 수수께끼를 푼 자', dark: '그림자를 걷는 자', snow: '서리길의 정복자', volcano: '불꽃을 이긴 자', sky: '하늘을 걷는 자' };

  function expState() {
    var S = RG.S;
    if (!S.exp || typeof S.exp !== 'object') S.exp = { inv: [], eq: {}, n: 0 };
    if (!Array.isArray(S.exp.inv)) S.exp.inv = [];
    if (!S.exp.eq || typeof S.exp.eq !== 'object') S.exp.eq = {};
    return S.exp;
  }
  function gearBonus() {
    var ex = expState(), out = {};
    ['weapon', 'armor', 'acc', 'relic'].forEach(function (slot) {
      var g = GEAR_BY_ID[ex.eq[slot]];
      if (!g) return;
      ['str', 'hp', 'int', 'grace', 'charm', 'sense', 'art', 'faith', 'moral'].forEach(function (k) {
        if (g[k]) out[k] = (out[k] || 0) + g[k];
      });
    });
    return out;
  }
  function gearCombat() {
    var ex = expState(), atk = 0, def = 0, mag = 0;
    ['weapon', 'armor', 'acc', 'relic'].forEach(function (slot) {
      var g = GEAR_BY_ID[ex.eq[slot]];
      if (!g) return;
      atk += g.atk || 0; def += g.def || 0; mag += g.mag || 0;
    });
    return { atk: atk, def: def, mag: mag };
  }
  function hasGear(id) {
    var ex = expState();
    for (var i = 0; i < ex.inv.length; i++) if (ex.inv[i].id === id) return true;
    return false;
  }
  function addGear(id, unid) {
    var ex = expState();
    if (!GEAR_BY_ID[id]) return null;
    ex.inv.push({ id: id, u: unid ? 1 : 0 });
    ex.n = (ex.n || 0) + 1;
    return ex.inv[ex.inv.length - 1];
  }
  function gearName(it) {
    var g = GEAR_BY_ID[it && it.id];
    if (!g) return '???';
    if (it.u) return '감정하지 못한 ' + SLOT_KR[g.slot];
    return g.n;
  }
  function equipGear(idx) {
    var ex = expState(), it = ex.inv[idx];
    if (!it) return false;
    var g = GEAR_BY_ID[it.id];
    if (!g) return false;
    ex.eq[g.slot] = g.id;
    RG.save && RG.save();
    return true;
  }
  function unequip(slot) {
    var ex = expState();
    delete ex.eq[slot];
    RG.save && RG.save();
  }

  /* ================= 16비트 지형 타일 =================
     생성한 지형 텍스처(잔디·흙·돌·모래·눈·암반)에서 32px 조각을 여러 위치로 떠서
     지역 색으로 물들여 쓴다. 같은 바닥이 반복돼도 이음새·무늬가 눈에 덜 띈다. */
  var TEXMAP = {
    forest: { grass: ['grass', 1.0, null], path: ['dirt', 1.0, null], stone: ['stone', 0.96, null], floor: ['stone', 0.96, null], cave: ['dirt', 0.72, null] },
    temple: { grass: ['grass', 0.86, '#b8c090'], path: ['stone', 1.08, '#f0e6c8'], stone: ['stone', 1.02, '#f0e6c8'], floor: ['stone', 1.02, '#f0e6c8'], cave: ['stone', 0.72, null] },
    cave: { grass: ['stone', 0.92, '#9a92c8'], path: ['stone', 1.06, '#b0a6d8'], stone: ['stone', 1.02, '#a89ed6'], floor: ['stone', 1.02, '#a89ed6'], cave: ['stone', 0.98, '#b2a8dc'] },
    desert: { grass: ['sand', 1.04, null], path: ['dirt', 1.06, '#d8b878'], stone: ['stone', 1.1, '#e8d0a0'], floor: ['stone', 1.1, '#e8d0a0'], cave: ['dirt', 0.88, '#c8a86e'] },
    dark: { grass: ['rock', 1.0, '#8a6aa8'], path: ['stone', 0.92, '#8a6aa8'], stone: ['stone', 0.94, '#8a6aa8'], floor: ['stone', 0.94, '#8a6aa8'], cave: ['rock', 0.9, '#8a6aa8'] },
    snow: { grass: ['snow', 1.04, null], path: ['snow', 0.96, '#dcecf8'], stone: ['stone', 0.94, '#d8e6f4'], floor: ['stone', 0.94, '#d8e6f4'], cave: ['snow', 0.78, '#c8dcf0'] },
    volcano: { grass: ['rock', 1.08, '#b06040'], path: ['rock', 0.94, '#bf6a48'], stone: ['stone', 0.88, '#a05838'], floor: ['stone', 0.88, '#a05838'], cave: ['rock', 0.94, '#b06040'] },
    sky: { grass: ['grass', 0.96, '#e4f0fa'], path: ['stone', 1.16, '#ffffff'], stone: ['stone', 1.12, '#f6fbff'], floor: ['stone', 1.12, '#f6fbff'], cave: ['stone', 1.0, '#eef6ff'] }
  };
  var TILEV = 6;                    /* 조각 변형 수 */
  var TILEC = {};                   /* theme|kind|v -> canvas */
  function hexA(c, a) {
    var h = String(c || '#ffffff').replace('#', '');
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    var n = parseInt(h, 16);
    return 'rgba(' + ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')';
  }
  function tintHex(c, k) {           /* 색 밝기만 k배 (0.5~1.5) */
    var h = String(c || '#ffffff').replace('#', '');
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    var n = parseInt(h, 16), r = ((n >> 16) & 255) * k, g = ((n >> 8) & 255) * k, b = (n & 255) * k;
    r = Math.max(0, Math.min(255, Math.round(r))); g = Math.max(0, Math.min(255, Math.round(g))); b = Math.max(0, Math.min(255, Math.round(b)));
    return 'rgb(' + r + ',' + g + ',' + b + ')';
  }
  function tileCanvas(theme, kind, v) {
    var e = (TEXMAP[theme] || TEXMAP.forest)[kind];
    if (!e) return null;
    var key = theme + '|' + kind + '|' + (v % TILEV);
    var c0 = TILEC[key];
    if (c0 !== undefined) return c0;
    var src = artImg('tex_' + e[0]);
    if (!src) return null;                     /* 아직 안 옴 — 다음 프레임에 */
    var cv2 = P.make(T, T), g = P.fit(cv2.getContext('2d'), false);
    var vv = (v % TILEV + TILEV) % TILEV;
    var hx = hash(vv * 37 + 11, 7), hy = hash(3, vv * 53 + 19);
    var sx = Math.floor(hx * (src.width - T)) / 1, sy = Math.floor(hy * (src.height - T)) / 1;
    sx = Math.max(0, Math.min(src.width - T, Math.round(sx)));
    sy = Math.max(0, Math.min(src.height - T, Math.round(sy)));
    g.drawImage(src, sx, sy, T, T, 0, 0, T, T);
    if (e[2]) {                               /* 지역 색으로 물들이기 */
      g.globalCompositeOperation = 'multiply';
      g.fillStyle = e[2]; g.fillRect(0, 0, T, T);
      g.globalCompositeOperation = 'source-over';
    }
    if (e[1] !== 1) {                          /* 밝기 */
      g.globalAlpha = e[1] > 1 ? (e[1] - 1) : (1 - e[1]);
      g.fillStyle = e[1] > 1 ? '#ffffff' : '#000000';
      g.fillRect(0, 0, T, T); g.globalAlpha = 1;
    }
    /* 픽셀 노이즈 — 1px 점으로 질감을 살짝 흩는다 */
    for (var i = 0; i < 26; i++) {
      var nx = Math.floor(hash(vv * 71 + i * 7, 13) * T), ny = Math.floor(hash(17, vv * 91 + i * 11) * T);
      var d = hash(i * 3 + 1, vv * 5 + 2);
      g.fillStyle = d > 0.5 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.07)';
      g.fillRect(nx, ny, 1 + (d > 0.85 ? 1 : 0), 1);
    }
    TILEC[key] = cv2;
    return cv2;
  }
  /* 층을 이룬 바위 절벽 — 위에는 이끼 낀 윗면, 남쪽에는 쪼개진 단면 */
  function wallCanvas(theme, kind, v) {
    var key = 'W' + theme + '|' + kind + '|' + (v % TILEV);
    var c0 = TILEC[key];
    if (c0 !== undefined) return c0;
    var th = P.TH[theme] || P.TH.forest;
    var cv2 = P.make(T, T), g = P.fit(cv2.getContext('2d'), false);
    var top = kind === 'cavewall' ? th.caveWall2 : P.shade(th.wall, -0.14);
    var face = kind === 'cavewall' ? th.caveWall : th.wall;
    g.fillStyle = top; g.fillRect(0, 0, T, T);
    var rock = artImg('tex_rock');
    if (rock) {
      g.globalAlpha = 0.5; g.drawImage(rock, Math.round(hash(v, 3) * 400), Math.round(hash(v, 9) * 400), T, T, 0, 0, T, T);
      g.globalAlpha = 1;
    }
    g.fillStyle = hexA(P.shade(face, 0.06), 0.5); g.fillRect(0, 0, T, T);
    /* 층리 */
    for (var i = 0; i < 3; i++) {
      var yy = 6 + i * 9 + Math.floor(hash(v * 7 + i, 5) * 3);
      g.fillStyle = hexA('#000000', 0.18); g.fillRect(0, yy, T, 1);
      g.fillStyle = hexA(P.shade(face, 0.22), 0.30); g.fillRect(0, yy + 1, T, 1);
    }
    /* 균열 */
    var cx0 = Math.floor(hash(v * 13, 21) * (T - 6)) + 3;
    for (var k2 = 0; k2 < 5; k2++) {
      g.fillStyle = hexA('#000000', 0.22);
      g.fillRect(cx0 + (k2 % 2 ? 1 : 0), 4 + k2 * 5, 1, 4);
    }
    /* 윗면 밝은 테 */
    g.fillStyle = hexA(P.shade(face, 0.5), 0.30); g.fillRect(0, 0, T, 1);
    g.fillStyle = hexA(P.shade(face, 0.3), 0.18); g.fillRect(0, 1, T, 1);
    TILEC[key] = cv2;
    return cv2;
  }

  /* ================= map generation ================= */
  function blank(W, H, base) {
    var tiles = [];
    for (var y = 0; y < H; y++) {
      var row = [];
      for (var x = 0; x < W; x++) row.push({ k: base, block: false, feat: null, used: 0, npc: null, v: Math.floor(hash(x, y) * 3), room: -1, trail: 0 });
      tiles.push(row);
    }
    return { W: W, H: H, tiles: tiles, feats: [], npcs: [], foes: [], seen: {}, torches: [], rooms: [] };
  }
  function setT(m, x, y, k, block) {
    if (!inb(m, x, y)) return;
    var t = m.tiles[y][x];
    t.k = k;
    if (block !== undefined) t.block = block;
  }
  /* 방 — 네모 상자 대신 모서리가 깎이고 가장자리가 너훌너훌한 자연 지형으로 판다.
     organic: 0=각진 방(동굴 내부 일부), 1=자연스러운 공터 */
  function roomFloor(m, x0, y0, w, h, k, organic) {
    var cx = x0 + w / 2 - 0.5, cy = y0 + h / 2 - 0.5;
    var rx = w / 2 + 0.1, ry = h / 2 + 0.1;
    var s1 = hash(x0 * 7 + 3, y0 * 11 + 5) * 6.283;
    var s2 = hash(x0 * 3 + 9, y0 * 5 + 1) * 6.283;
    for (var y = y0 - 1; y <= y0 + h; y++) for (var x = x0 - 1; x <= x0 + w; x++) {
      if (!inb(m, x, y)) continue;
      if (organic) {
        var dx = (x - cx) / rx, dy = (y - cy) / ry;
        var th = Math.atan2(dy, dx);
        var amp = (organic === true || organic === 1) ? 1 : (organic || 0);
        var wob = 1 + amp * (0.15 * Math.sin(th * 3 + s1) + 0.10 * Math.sin(th * 5 + s2) + 0.05 * Math.sin(th * 7 + s1 * 2));
        if (Math.sqrt(dx * dx + dy * dy) > wob) continue;
      }
      setT(m, x, y, k, false);
      m.tiles[y][x].room = m.rooms.length;
    }
    m.rooms.push({ x: x0, y: y0, w: w, h: h, cx: x0 + (w >> 1), cy: y0 + (h >> 1) });
  }
  /* 길 — 한 칸씩 구불구불 흔들리며 폭도 들쭉날쭉한 자연스러운 오솔길 */
  function brush(m, x, y, rad, k, glade) {
    for (var dy = -rad; dy <= rad; dy++) for (var dx = -rad; dx <= rad; dx++) {
      if (rad > 0 && Math.abs(dx) === rad && Math.abs(dy) === rad && hash(x + dx * 3, y + dy * 7) < 0.55) continue;
      var nx = x + dx, ny = y + dy;
      if (!inb(m, nx, ny)) continue;
      setT(m, nx, ny, k, false);
      m.tiles[ny][nx].trail = 1;
    }
    if (glade) {
      for (var gy = -2; gy <= 2; gy++) for (var gx = -2; gx <= 2; gx++) {
        if (gx * gx + gy * gy > 6.2) continue;
        if (!inb(m, x + gx, y + gy)) continue;
        setT(m, x + gx, y + gy, k, false);
        m.tiles[y + gy][x + gx].trail = 1;
      }
    }
  }
  /* 길 한 칸 — 두 칸 폭이면 진행 방향 옆칸도 함께 포장한다 */
  function trailCell(m, x, y, k, dx, dy, wide2) {
    brush(m, x, y, 0, k, false);
    if (!wide2) return;
    var sx = dx ? 0 : 1, sy = dx ? 1 : 0;
    if (inb(m, x + sx, y + sy)) { setT(m, x + sx, y + sy, k, false); m.tiles[y + sy][x + sx].trail = 1; }
  }
  function corridor(m, a, b, wide, k) {
    var x = a[0], y = a[1];
    var wide2 = (wide || 2) >= 2;
    var guard = 0, step = 0, pdx = 0, pdy = 0;
    var seed = (a[0] * 13 + a[1] * 7) % 97;
    while ((x !== b[0] || y !== b[1]) && guard++ < 900) {
      trailCell(m, x, y, k, pdx, pdy, wide2);
      var dx = b[0] - x, dy = b[1] - y;
      var horiz;
      if (dx === 0) horiz = false;
      else if (dy === 0) horiz = true;
      else {
        /* 사인파로 흔들리며 가끔 멀리 도는 우회를 만든다 */
        var t = 0.5 + 0.36 * Math.sin(step * 0.31 + seed) + 0.12 * Math.sin(step * 0.13 + seed * 0.5);
        horiz = hash(x * 3 + step * 17, y * 5 + seed) < t;
      }
      pdx = 0; pdy = 0;
      if (horiz) { pdx = dx > 0 ? 1 : -1; x += pdx; }
      else if (dy !== 0) { pdy = dy > 0 ? 1 : -1; y += pdy; }
      else { pdx = dx > 0 ? 1 : -1; x += pdx; }
      step++;
      if (wide2 && hash(x * 5 + step, y * 11) > 0.965) brush(m, x, y, 1, k, true);
    }
    trailCell(m, b[0], b[1], k, pdx, pdy, wide2);
  }

  /* ================= 지역별 필드 배치 (66×48) =================
     지역마다 방의 배열과 연결 그래프가 다르다. 순환로·막다른 길·다리·숨은 방을 섞어
     한 줄로만 걷는 맵이 되지 않게 한다. rooms[0]=입구, rooms[3]=동굴 입구, 마지막=보스. */
  function buildPlan(style) {
    var rooms = [], links = [], secrets = [];
    var ponds = [];
    function R(x, y, w, h) { rooms.push([Math.round(x), Math.round(y), w || 8, h || 7]); return rooms.length - 1; }
    function L(a2, b2) { if (a2 != null && b2 != null && a2 !== b2) links.push([a2, b2]); }
    var i, j, grid = [];

    if (style === 'hall') {
      /* 신전: 5×4 회랑 격자 — 가로·세로가 모두 이어지고 안쪽 성소로 모인다 */
      for (var r2 = 0; r2 < 4; r2++) {
        grid[r2] = [];
        for (var c2 = 0; c2 < 5; c2++) grid[r2][c2] = R(4 + c2 * 12, 37 - r2 * 10, 9, 7);
      }
      for (var r3 = 0; r3 < 4; r3++) for (var c3 = 0; c3 < 5; c3++) {
        if (c3 < 4) L(grid[r3][c3], grid[r3][c3 + 1]);
        if (r3 < 3) L(grid[r3][c3], grid[r3 + 1][c3]);
      }
      /* 대각 우회로 */
      L(grid[0][0], grid[1][1]); L(grid[0][2], grid[1][3]); L(grid[2][1], grid[3][2]); L(grid[0][4], grid[1][3]);
      /* 중앙 성소는 큰 방 */
      var sanct = grid[1][2];
      rooms[sanct] = [rooms[sanct][0] - 2, rooms[sanct][1] - 1, 13, 10];
      secrets.push([rooms[sanct][0] + 14, rooms[sanct][1] + 2, 4, 4, sanct]);
      secrets.push([3, 22, 4, 4, grid[2][0]]);
    } else if (style === 'maze') {
      /* 마왕령: 6×4 칸의 작은 방을 1칸 폭 미로로 잇는다 — 막다른 길 다수 */
      for (var r4 = 0; r4 < 4; r4++) {
        grid[r4] = [];
        for (var c4 = 0; c4 < 6; c4++) grid[r4][c4] = R(4 + c4 * 10, 38 - r4 * 11, 5, 5);
      }
      for (var r5 = 0; r5 < 4; r5++) for (var c5 = 0; c5 < 6; c5++) {
        if (c5 < 5) L(grid[r5][c5], grid[r5][c5 + 1]);
        if (r5 < 3 && (c5 + r5) % 3 !== 0) L(grid[r5][c5], grid[r5 + 1][c5]);
      }
      L(grid[0][0], grid[1][1]); L(grid[1][2], grid[2][2]); L(grid[2][3], grid[3][3]); L(grid[3][5], grid[2][4]);
      L(grid[0][3], grid[1][4]); L(grid[1][0], grid[2][1]);
      secrets.push([62, 8, 4, 4, grid[3][5]]);
      secrets.push([2, 4, 4, 4, grid[3][0]]);
    } else if (style === 'crater') {
      /* 화산: 용암 호수를 도는 고리길 + 안쪽 지름길 + 두 개의 다리 */
      var cx0 = 33, cy0 = 24, rad = 20;
      var ringIdx = [];
      for (var k = 0; k < 12; k++) {
        var ang = k / 12 * Math.PI * 2;
        var rx2 = cx0 + Math.cos(ang) * rad * 1.25 - 4;
        var ry2 = cy0 + Math.sin(ang) * rad * 0.85 - 3;
        ringIdx.push(R(clamp(rx2, 3, F_W - 12), clamp(ry2, 3, F_H - 10), 8, 7));
      }
      for (var k2 = 0; k2 < 12; k2++) L(ringIdx[k2], ringIdx[(k2 + 1) % 12]);
      L(ringIdx[0], ringIdx[6]); L(ringIdx[2], ringIdx[8]);   /* 지름길 — 호수를 가로지르는 다리 */
      L(ringIdx[3], ringIdx[7]);
      /* 안쪽 섬 */
      var inner1 = R(30, 20, 8, 7), inner2 = R(22, 30, 7, 6);
      L(ringIdx[3], inner1); L(ringIdx[9], inner1); L(inner1, inner2); L(ringIdx[5], inner2);
      secrets.push([50, 40, 4, 4, ringIdx[1]]);
      secrets.push([8, 6, 4, 4, ringIdx[11]]);
    } else if (style === 'ruins') {
      /* 사막 유적: 큰 안뜰 12곳 — 긴 대로와 옆 부속실이 격자로 이어진다 */
      for (var rr = 0; rr < 3; rr++) {
        grid[rr] = [];
        for (var cc = 0; cc < 4; cc++) grid[rr][cc] = R(6 + cc * 15, 36 - rr * 12, 10, 8);
      }
      for (var rr2 = 0; rr2 < 3; rr2++) for (var cc2 = 0; cc2 < 4; cc2++) {
        if (cc2 < 3) L(grid[rr2][cc2], grid[rr2][cc2 + 1]);
        if (rr2 < 2) L(grid[rr2][cc2], grid[rr2 + 1][cc2]);
      }
      L(grid[0][0], grid[1][1]); L(grid[1][2], grid[2][3]); L(grid[0][3], grid[1][2]); L(grid[2][0], grid[1][1]);
      /* 안뜰은 조금 넓게 */
      [grid[0][1], grid[1][2], grid[2][1]].forEach(function (gi) {
        if (!rooms[gi]) return;
        rooms[gi] = [rooms[gi][0] - 1, rooms[gi][1] - 1, rooms[gi][2] + 2, rooms[gi][3] + 2];
      });
      secrets.push([2, 30, 4, 4, grid[2][0]]);
      secrets.push([60, 4, 4, 4, grid[0][3]]);
    } else if (style === 'isle') {
      /* 하늘: 떠 있는 섬들 — 좁은 다리로 여러 갈래 */
      var pts = [[5, 38], [18, 40], [30, 38], [44, 40], [58, 37], [10, 26], [24, 27], [38, 26], [52, 25], [16, 12], [32, 10], [48, 12], [59, 6], [6, 8]];
      for (var p2 = 0; p2 < pts.length; p2++) R(pts[p2][0], pts[p2][1], 8, 7);
      var chain = [0, 1, 2, 3, 4], mid2 = [5, 6, 7, 8], top2 = [9, 10, 11, 12];
      for (var q2 = 0; q2 < chain.length - 1; q2++) L(chain[q2], chain[q2 + 1]);
      for (var q3 = 0; q3 < mid2.length - 1; q3++) L(mid2[q3], mid2[q3 + 1]);
      for (var q4 = 0; q4 < top2.length - 1; q4++) L(top2[q4], top2[q4 + 1]);
      L(0, 5); L(2, 6); L(3, 7); L(4, 8);
      L(5, 9); L(6, 10); L(7, 11); L(8, 12); L(6, 9); L(7, 10);
      L(1, 6); L(2, 7); L(3, 8); L(10, 13); L(9, 13);
      secrets.push([60, 30, 4, 4, 4]);
      secrets.push([2, 2, 4, 4, 13]);
    } else if (style === 'switch') {
      /* 설산: 층층이 오르는 지그재그 능선 — 좌우로 갈아타며 산을 오른다 */
      var tiers = [[38, 4, 16, 28, 40, 52], [26, 10, 22, 34, 46, 58], [15, 4, 16, 28, 40, 52], [4, 10, 22, 34, 46]];
      var tierIdx = [];
      for (var t2 = 0; t2 < tiers.length; t2++) {
        var row = [];
        for (var u2 = 1; u2 < tiers[t2].length; u2++) row.push(R(tiers[t2][u2], tiers[t2][0], 8, 7));
        tierIdx.push(row);
      }
      /* 각 층 안에서 이어지고, 끝에서 다음 층으로 갈아탄다 */
      tierIdx.forEach(function (row2, ti) {
        for (var v2 = 0; v2 < row2.length - 1; v2++) L(row2[v2], row2[v2 + 1]);
        if (ti < tierIdx.length - 1) {
          var up = tierIdx[ti + 1];
          var from = (ti % 2 === 0) ? row2[row2.length - 1] : row2[0];
          var to = (ti % 2 === 0) ? up[up.length - 1] : up[0];
          L(from, to);
          L((ti % 2 === 0) ? row2[row2.length - 2] : row2[1], (ti % 2 === 0) ? up[up.length - 2] : up[1]);
        }
      });
      L(tierIdx[0][0], tierIdx[1][0]); L(tierIdx[1][3], tierIdx[2][3]); L(tierIdx[2][0], tierIdx[3][0]);
      secrets.push([2, 26, 4, 4, tierIdx[1][0]]);
      secrets.push([60, 14, 4, 4, tierIdx[2][4]]);
    } else {
      /* 숲: 꼬불꼬불한 큰길 + 갈라진 샛길 + 우회로 */
      var spine = [[5, 41], [15, 42], [25, 39], [16, 32], [27, 30], [37, 34], [46, 31], [38, 23], [48, 21], [57, 15], [57, 6]];
      for (var s1 = 0; s1 < spine.length; s1++) R(spine[s1][0], spine[s1][1], 8, 7);
      for (var s2 = 0; s2 < spine.length - 1; s2++) L(s2, s2 + 1);
      var side = [[8, 28], [18, 21], [29, 17], [41, 13], [52, 34], [61, 26], [34, 42]];
      for (var s3 = 0; s3 < side.length; s3++) R(side[s3][0], side[s3][1], 7, 6);
      var base = spine.length;
      L(1, base + 6); L(3, base + 0); L(3, base + 1); L(5, base + 2); L(6, base + 3);
      L(7, base + 4); L(8, base + 5); L(9, base + 4); L(4, base + 1); L(5, base + 6);
      L(2, base + 0); L(6, base + 4);
      secrets.push([61, 41, 4, 4, base + 4]);
      secrets.push([3, 13, 4, 4, base + 0]);
    }

    /* --- 시작·중간(동굴)·보스 방을 규약에 맞게 재배치 --- */
    var startIdx = 0;
    /* 시작: 왼쪽 아래 */
    var bd0 = 1e9;
    rooms.forEach(function (r6, idx) {
      var d = r6[0] + (F_H - r6[1]);
      if (d < bd0) { bd0 = d; startIdx = idx; }
    });
    /* 동굴 입구: 맵 중앙에 가까운 방 */
    var midIdx = 0, bdm = 1e9;
    rooms.forEach(function (r7, idx) {
      var d = Math.abs(r7[0] + r7[2] / 2 - F_W / 2) + Math.abs(r7[1] + r7[3] / 2 - F_H / 2);
      if (idx !== startIdx && d < bdm) { bdm = d; midIdx = idx; }
    });
    /* 보스: 시작에서 가장 먼 방 */
    var bossIdx = 0, bdb = -1;
    rooms.forEach(function (r8, idx) {
      if (idx === startIdx) return;
      var d = Math.abs(r8[0] - rooms[startIdx][0]) + Math.abs(r8[1] - rooms[startIdx][1]);
      if (d > bdb) { bdb = d; bossIdx = idx; }
    });
    /* 순열: 0→시작, 3→동굴, 마지막→보스, 나머지는 원래 순서 */
    var rest = [];
    rooms.forEach(function (r9, idx) { if (idx !== startIdx && idx !== midIdx && idx !== bossIdx) rest.push(idx); });
    var order = [startIdx];
    while (order.length < 3 && rest.length) order.push(rest.shift());
    order.push(midIdx);
    while (rest.length) order.push(rest.shift());
    order.push(bossIdx);
    var map = {};
    order.forEach(function (old2, new2) { map[old2] = new2; });
    var rooms2 = order.map(function (old3) { return rooms[old3]; });
    var links2 = links.map(function (ln) { return [map[ln[0]], map[ln[1]]]; })
      .filter(function (ln) { return ln[0] != null && ln[1] != null && ln[0] !== ln[1]; });
    var secrets2 = secrets.map(function (sc) { return [sc[0], sc[1], sc[2], sc[3], map[sc[4]]]; })
      .filter(function (sc) { return sc[4] != null; });
    if (style === 'hall') ponds = [[27, 24, 6, 5], [44, 12, 5, 4]];
    else if (style === 'maze') ponds = [[24, 26, 4, 3], [40, 32, 4, 3]];
    else if (style === 'crater') ponds = [[30, 20, 7, 6]];
    else if (style === 'ruins') ponds = [[24, 22, 6, 5], [46, 30, 5, 4]];
    else if (style === 'isle') ponds = [[20, 18, 5, 6], [40, 18, 5, 5]];
    else if (style === 'switch') ponds = [[24, 19, 6, 4], [42, 9, 5, 4]];
    else ponds = [[28, 15, 5, 4], [45, 25, 5, 3]];
    return { wide: style === 'hall' ? 3 : (style === 'maze' ? 1 : (style === 'ruins' ? 2 : 2)), rooms: rooms2, links: links2, secrets: secrets2, ponds: ponds };
  }

  function carveRoom(m, x, y, w, h, k, keepOut) {
    for (var yy = y; yy < y + h; yy++) for (var xx = x; xx < x + w; xx++) {
      if (!inb(m, xx, yy)) continue;
      if (keepOut && keepOut(xx, yy)) continue;
      setT(m, xx, yy, k, false);
      m.tiles[yy][xx].room = m.rooms.length;
    }
  }

  /* 비밀 통로 — 방과 방 사이를 잇는 1칸 폭 숨은 길, 끝에 작은 보물방 */
  function carveSecret(m, from, sx, sy, sw, sh, k, pathK) {
    var cx0 = from.cx, cy0 = from.cy;
    var tx0 = sx + (sw >> 1), ty0 = sy + (sh >> 1);
    /* 1칸 폭 통로 */
    var x = cx0, y = cy0, guard = 0;
    while ((x !== tx0 || y !== ty0) && guard++ < 300) {
      brush(m, x, y, 0, pathK || 'path', false);
      if (x !== tx0 && (y === ty0 || hash(x + 7, y + 3) > 0.5)) x += x < tx0 ? 1 : -1;
      else if (y !== ty0) y += y < ty0 ? 1 : -1;
      else if (x !== tx0) x += x < tx0 ? 1 : -1;
    }
    for (var yy = sy; yy < sy + sh; yy++) for (var xx = sx; xx < sx + sw; xx++) {
      if (!inb(m, xx, yy)) continue;
      setT(m, xx, yy, k, false);
      m.tiles[yy][xx].secret = true;
    }
    return { x: sx + (sw >> 1), y: sy + (sh >> 1), w: sw, h: sh };
  }

  /* 잠긴 보물 금고 — 지렛대를 당겨야 열리는 철문 뒤의 방 */
  function carveVault(m, floorK, pathK) {
    var W2 = 6, H2 = 5;
    var spot = null;
    for (var tries = 0; tries < 200 && !spot; tries++) {
      var vx = 3 + Math.floor(Math.random() * (F_W - W2 - 6));
      var vy = 3 + Math.floor(Math.random() * (F_H - H2 - 6));
      var ok = true;
      for (var yy = vy - 1; yy <= vy + H2 && ok; yy++) for (var xx = vx - 1; xx <= vx + W2; xx++) {
        var t2 = m.tiles[yy] && m.tiles[yy][xx];
        if (!t2) { ok = false; break; }
        if (t2.k === 'path' || t2.k === 'stone' || t2.secret || t2.feat || t2.npc) { ok = false; break; }
      }
      if (ok) spot = [vx, vy];
    }
    if (!spot) {
      /* 길이 촘촘한 지역(신전·미로) — 길을 덮어쓰되 시설은 피한다 */
      for (var tries2 = 0; tries2 < 300 && !spot; tries2++) {
        var vx2 = 3 + Math.floor(Math.random() * (F_W - W2 - 6));
        var vy2 = 3 + Math.floor(Math.random() * (F_H - H2 - 6));
        var ok2 = true;
        for (var yy2 = vy2 - 1; yy2 <= vy2 + H2 && ok2; yy2++) for (var xx2 = vx2 - 1; xx2 <= vx2 + W2; xx2++) {
          var t3 = m.tiles[yy2] && m.tiles[yy2][xx2];
          if (!t3) { ok2 = false; break; }
          if (t3.secret || t3.feat || t3.npc) { ok2 = false; break; }
        }
        if (ok2) spot = [vx2, vy2];
      }
    }
    if (!spot) return null;
    var vx0 = spot[0], vy0 = spot[1];
    for (var y2 = vy0; y2 < vy0 + H2; y2++) for (var x2 = vx0; x2 < vx0 + W2; x2++) {
      var tc = m.tiles[y2][x2];
      tc.k = floorK; tc.block = false; tc.p = null; tc.deco = null;
      tc.vault = true;
    }
    /* 가장 가까운 방과 1칸 통로로 잇는다 */
    var cx0 = vx0 + (W2 >> 1), cy0 = vy0 + (H2 >> 1);
    var near = null, nd = 1e9;
    m.rooms.forEach(function (r) {
      var d = Math.abs(r.cx - cx0) + Math.abs(r.cy - cy0);
      if (d < nd) { nd = d; near = r; }
    });
    if (!near) return null;
    corridor(m, [cx0, cy0], [near.cx, near.cy], 1, pathK);
    /* 통로에서 금고 바로 밖 첫 칸에 철문 */
    var gx = cx0, gy = cy0;
    var steps = 0;
    while (steps < 40) {
      var nx = gx, ny = gy;
      if (gx !== near.cx && (gy === near.cy || hash(gx + 7, gy + 3) > 0.5)) nx = gx + (gx < near.cx ? 1 : -1);
      else if (gy !== near.cy) ny = gy + (gy < near.cy ? 1 : -1);
      else if (gx !== near.cx) nx = gx + (gx < near.cx ? 1 : -1);
      else break;
      gx = nx; gy = ny; steps++;
      var inside = (gx >= vx0 && gx < vx0 + W2 && gy >= vy0 && gy < vy0 + H2);
      if (inside) continue;
      var gt = m.tiles[gy] && m.tiles[gy][gx];
      if (gt) { gt.feat = 'gate'; gt.block = true; gt.k = pathK; break; }
    }
    if (!m.gates) m.gates = [];
    m.gates.push({ x: gx, y: gy });
    addFeat(m, vx0 + 1, vy0 + 1, 'chest');
    addFeat(m, vx0 + W2 - 2, vy0 + 1, 'chest');
    addFeat(m, vx0 + (W2 >> 1), vy0 + H2 - 2, 'elite');
    m.vaultAt = { x: cx0, y: cy0 };
    return m.vaultAt;
  }

  function floodField(m, sx, sy) {
    var seen = {}, q = [[sx, sy]], n = 0;
    seen[sy * m.W + sx] = 1;
    while (q.length) {
      var c = q.shift(); n++;
      var dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
      for (var i = 0; i < 4; i++) {
        var nx = c[0] + dirs[i][0], ny = c[1] + dirs[i][1];
        if (!inb(m, nx, ny)) continue;
        var t = m.tiles[ny][nx];
        if (t.block) continue;
        var key = ny * m.W + nx;
        if (seen[key]) continue;
        seen[key] = 1; q.push([nx, ny]);
      }
    }
    return seen;
  }

  /* ================= 광장·제단 =================
     방 하나를 넓혀 돌바닥 광장으로 만들고, 가장자리에 기둥·화로·깨진 석상을 세운다.
     보스방은 가운데 단을 올리고 그 주위를 돌로 포장해 '제단'처럼 보이게 한다. */
  function plaza(m, room, floorK, kind, R) {
    if (!room) return null;
    var pad = kind === 'boss' ? 3 : 2;
    var x0 = clamp(room.x - pad, 2, m.W - room.w - pad - 2);
    var y0 = clamp(room.y - pad, 2, m.H - room.h - pad - 2);
    var w = Math.min(m.W - x0 - 2, room.w + pad * 2), h = Math.min(m.H - y0 - 2, room.h + pad * 2);
    var cx = x0 + (w >> 1), cy = y0 + (h >> 1);
    /* 둥근 돌바닥 */
    for (var y = y0; y < y0 + h; y++) for (var x = x0; x < x0 + w; x++) {
      if (!inb(m, x, y)) continue;
      var dx = (x - cx) / (w / 2 + 0.2), dy = (y - cy) / (h / 2 + 0.2);
      var wob = 1 + 0.06 * Math.sin(Math.atan2(dy, dx) * 5 + cx);
      if (dx * dx + dy * dy > wob) continue;
      var t = m.tiles[y][x];
      if (t.secret) continue;
      t.k = floorK; t.block = false; t.p = null; t.deco = null; t.plaza = kind;
    }
    /* 가장자리 기둥·화로·석상 */
    var ring = [];
    for (var a = 0; a < 12; a++) {
      var ang = a / 12 * Math.PI * 2;
      var px = Math.round(cx + Math.cos(ang) * (w / 2 - 0.8));
      var py = Math.round(cy + Math.sin(ang) * (h / 2 - 0.8));
      ring.push([px, py]);
    }
    for (var i2 = 0; i2 < ring.length; i2++) {
      var q = ring[i2];
      if (!inb(m, q[0], q[1])) continue;
      var qt = m.tiles[q[1]][q[0]];
      if (qt.secret || qt.feat || qt.npc) continue;
      if (i2 % 3 === 0) { qt.block = true; qt.p = (R && R.props && R.props[0]) || 'pillar'; qt.brazier = (i2 % 6 === 0) ? 1 : 0; }
      else if (i2 % 3 === 1) { qt.block = true; qt.p = 'rock'; }
    }
    if (kind === 'boss') {
      /* 가운데 단 — 세 칸 돌바닥 + 네 귀퉁이 화로 */
      for (var by = -1; by <= 1; by++) for (var bx = -1; bx <= 1; bx++) {
        var bt = m.tiles[cy + by] && m.tiles[cy + by][cx + bx];
        if (bt) { bt.k = 'stone'; bt.block = false; bt.p = null; bt.dais = 1; }
      }
      [[-2, -2], [2, -2], [-2, 2], [2, 2]].forEach(function (d) {
        var bt2 = m.tiles[cy + d[1]] && m.tiles[cy + d[1]][cx + d[0]];
        if (!bt2 || bt2.secret) return;
        bt2.block = true; bt2.p = 'monument'; bt2.brazier = 1;
      });
    }
    return { x: cx, y: cy, w: w, h: h };
  }

  /* ================= 절벽 단차와 고밀도 소품 =================
     길과 방을 둘러싼 야지(grass)를 암벽으로 세워 위/아래 높이를 만들고,
     절벽 위·맵 외곽은 나무로 빽빽하게, 길가엔 덤불·돌·등불을 놓는다. */
  function openNear(m, x, y, rad) {
    for (var dy = -rad; dy <= rad; dy++) for (var dx = -rad; dx <= rad; dx++) {
      var nx = x + dx, ny = y + dy;
      if (!inb(m, nx, ny)) continue;
      if (isOpenK(m.tiles[ny][nx].k)) return Math.abs(dx) + Math.abs(dy);
    }
    return -1;
  }
  function wallAt(m, x, y) { var t = m.tiles[y] && m.tiles[y][x]; return t && (t.k === 'wall' || t.k === 'cavewall'); }
  function carveCliffs(m, tid) {
    var W = m.W, H = m.H, x, y, t;
    function canWall(xx, yy) {
      if (!inb(m, xx, yy)) return false;
      var q = m.tiles[yy][xx];
      if (q.k !== 'grass' || q.block || q.secret || q.feat || q.npc || q.trail) return false;
      return true;
    }
    /* 1) 암벽 덩어리 — 야지에 씨앗을 심고 물결치는 반경으로 자라게 한다 */
    var seeds = 9 + Math.floor(Math.random() * 5);
    for (var si = 0; si < seeds; si++) {
      var sx = 3 + Math.floor(Math.random() * (W - 6));
      var sy = 3 + Math.floor(Math.random() * (H - 6));
      var rad = 2.2 + Math.random() * 3.4;
      var ph1 = Math.random() * 6.28, ph2 = Math.random() * 6.28;
      var r2 = Math.ceil(rad + 2);
      for (var dy = -r2; dy <= r2; dy++) for (var dx = -r2; dx <= r2; dx++) {
        var nx = sx + dx, ny = sy + dy;
        if (!canWall(nx, ny)) continue;
        var ang = Math.atan2(dy, dx);
        var wob = 1 + 0.22 * Math.sin(ang * 3 + ph1) + 0.14 * Math.sin(ang * 5 + ph2);
        var dd = Math.sqrt(dx * dx + dy * dy) / (rad * wob);
        if (dd > 1) continue;
        if (dd > 0.72 && hash(nx * 7 + 1, ny * 11 + 3) < 0.45) continue;
        var q1 = m.tiles[ny][nx];
        q1.k = 'wall'; q1.block = true; q1.p = null; q1.deco = null;
      }
    }
    /* 2) 길가 암벽 — 이미 선 암벽에 붙은 야지만 45% 확률로 잇는다 */
    for (y = 1; y < H - 1; y++) for (x = 1; x < W - 1; x++) {
      if (!canWall(x, y)) continue;
      if (openNear(m, x, y, 1) < 0) continue;
      var touch = wallAt(m, x - 1, y) || wallAt(m, x + 1, y) || wallAt(m, x, y - 1) || wallAt(m, x, y + 1) ||
        wallAt(m, x - 1, y - 1) || wallAt(m, x + 1, y + 1) || wallAt(m, x - 1, y + 1) || wallAt(m, x + 1, y - 1);
      if (!touch) continue;
      if (hash(x * 13 + 5, y * 7 + 9) > 0.55) { var q2 = m.tiles[y][x]; q2.k = 'wall'; q2.block = true; q2.p = null; q2.deco = null; }
    }
    /* 3) 한 칸짜리 외톨이 벽은 풀로 되돌린다 */
    for (y = 1; y < H - 1; y++) for (x = 1; x < W - 1; x++) {
      if (m.tiles[y][x].k !== 'wall') continue;
      var n2 = 0;
      if (wallAt(m, x - 1, y)) n2++;
      if (wallAt(m, x + 1, y)) n2++;
      if (wallAt(m, x, y - 1)) n2++;
      if (wallAt(m, x, y + 1)) n2++;
      if (n2 === 0) { var q3 = m.tiles[y][x]; q3.k = 'grass'; q3.block = false; }
    }
  }
  function decorateField(m, area, tid, R) {
    var W = m.W, H = m.H, x, y, t;
    var BIG = { tree: 1, pine: 1, rock: 1, pillar: 1, crystal: 1, arch: 1, obelisk: 1, sandstone: 1, palm: 1, cactus: 1, lavarock: 1 };
    function put(xx, yy, kind, sc) {
      if (!inb(m, xx, yy)) return;
      var q = m.tiles[yy][xx];
      if (q.feat || q.npc || q.secret) return;
      if (q.k === 'water' || q.k === 'lava' || q.k === 'void') return;
      q.p = kind; q.psc = sc || 1;
      if (BIG[kind]) q.block = true;
    }
    function treeOf(v) {
      if (tid === 'snow') return 'snowpine';
      if (tid === 'desert') return v > 0.45 ? 'palm' : 'cactus';
      if (tid === 'temple') return v > 0.35 ? 'pillar' : 'arch';
      if (tid === 'sky') return v > 0.45 ? 'pillar' : 'obelisk';
      if (tid === 'dark') return v > 0.55 ? 'crystal' : 'tree';
      if (tid === 'cave') return v > 0.4 ? 'crystal' : 'rock';
      if (tid === 'volcano') return 'lavarock';
      return v > 0.32 ? 'tree' : 'pine';
    }
    for (y = 1; y < H - 1; y++) for (x = 1; x < W - 1; x++) {
      t = m.tiles[y][x];
      if (t.feat || t.npc || t.secret) continue;
      var hv = hash(x * 3 + 7, y * 9 + 1);
      /* 1) 절벽 위 — 숲이 빽빽하게 */
      if (t.k === 'wall' || t.k === 'cavewall') {
        var cap = !wallAt(m, x, y - 1);
        if (!cap) continue;
        if (t.p) continue;
        if (hv < 0.66) put(x, y, treeOf(hv), 0.92 + hash(x, y) * 0.22);
        continue;
      }
      if (t.k !== 'grass' && t.k !== 'sand') continue;
      if (t.block) continue;
      var d = openNear(m, x, y, 2);
      /* 2) 길가 — 덤불·돌·등불 */
      if (d >= 0 && d <= 2) {
        if (hv < 0.13) {
          var nearK;
          if (tid === 'cave' || tid === 'dark') nearK = hv < 0.06 ? 'crystal' : 'rock';
          else if (tid === 'volcano') nearK = 'lavarock';
          else if (tid === 'snow') nearK = hv < 0.06 ? 'crystal' : 'rock';
          else if (tid === 'sky') nearK = hv < 0.06 ? 'obelisk' : 'rock';
          else if (tid === 'desert') nearK = hv < 0.06 ? 'cactus' : 'rock';
          else nearK = hv < 0.05 ? 'rock' : 'bush';
          put(x, y, nearK, 0.9 + hash(x, y + 5) * 0.25); continue;
        }
        if (hv > 0.975 && (x + y) % 7 < 2) { put(x, y, 'lamp', 1); continue; }
        if (hv > 0.955) { put(x, y, 'stump', 1); continue; }
        continue;
      }
      /* 3) 빈 야지 — 드문드문 나무 */
      if (hv < 0.12) { put(x, y, treeOf(hv * 3), 0.9 + hash(x + 2, y) * 0.25); continue; }
      if (hv > 0.93) {
        var farK = 'bush';
        if (tid === 'cave' || tid === 'dark' || tid === 'volcano') farK = 'rock';
        else if (tid === 'snow') farK = 'rock';
        else if (tid === 'sky') farK = 'obelisk';
        else if (tid === 'desert') farK = 'cactus';
        put(x, y, farK, 1); continue;
      }
    }
    /* 4) 지역별 유적 소품 */
    var ruinsN = tid === 'temple' ? 7 : (tid === 'desert' ? 9 : (tid === 'sky' ? 5 : 0));
    for (var ri = 0; ri < ruinsN; ri++) {
      var rx = 2 + Math.floor(Math.random() * (W - 4)), ry = 2 + Math.floor(Math.random() * (H - 4));
      var rt = m.tiles[ry][rx];
      if (rt.block || rt.feat || rt.npc || rt.secret) continue;
      if (rt.k === 'water' || rt.k === 'lava' || rt.k === 'void') continue;
      if (openNear(m, rx, ry, 1) < 0) continue;
      put(rx, ry, ri % 2 ? (tid === 'desert' ? 'sandstone' : 'arch') : 'obelisk', 1);
    }
    /* 5) 절벽 아래 계단 — 오를 수는 없지만 길이 이어지는 느낌을 준다 */
    for (y = 1; y < H - 2; y++) for (x = 1; x < W - 1; x++) {
      var st = m.tiles[y][x];
      if (isOpenK(st.k) && wallAt(m, x, y - 1) && hash(x * 5 + 1, y * 7 + 2) > 0.965 && !st.feat) {
        st.p = 'stairs'; st.psc = 0.86; st.block = false;
      }
    }
  }

  function tidyGrass(m, floorK) {
    /* 길 안에 홀로 남은 잔디 한 칸은 길로 메운다 — 격자 무늬의 원인 */
    for (var y = 1; y < m.H - 1; y++) for (var x = 1; x < m.W - 1; x++) {
      var t = m.tiles[y][x];
      if (t.k !== 'grass' || t.secret || t.feat || t.npc || t.p) continue;
      var n = 0;
      if (isOpenK(m.tiles[y - 1][x].k)) n++;
      if (isOpenK(m.tiles[y + 1][x].k)) n++;
      if (isOpenK(m.tiles[y][x - 1].k)) n++;
      if (isOpenK(m.tiles[y][x + 1].k)) n++;
      if (n >= 3) { t.k = floorK; t.deco = null; }
    }
  }
  function growField(area) {
    var DECOS = {
      forest: ['flower', 'tuft', 'pebble', 'mushroom', 'stump', 'flower'],
      temple: ['pebble', 'flower', 'tuft', 'bone'],
      cave: ['pebble', 'bone', 'ember', 'pebble'],
      desert: ['pebble', 'bone', 'tuft', 'pebble'],
      dark: ['bone', 'pebble', 'ember'],
      snow: ['tuft', 'pebble', 'bone', 'tuft'],
      volcano: ['ember', 'pebble', 'bone', 'ember'],
      sky: ['flower', 'tuft', 'pebble']
    };
    var R = REGION[area.id] || REGION.forest;
    var tid = R.theme, style = R.style;
    var m = blank(F_W, F_H, 'grass');
    var floorK = (tid === 'temple' || tid === 'sky' || tid === 'dark') ? 'stone' : 'path';
    var pathK = (tid === 'temple' || tid === 'sky') ? 'stone' : 'path';
    var L = buildPlan(style);
    var wide = L.wide || 2;

    /* --- 방 배치 --- */
    L.rooms.forEach(function (r) {
      roomFloor(m, clamp(r[0], 2, F_W - r[2] - 2), clamp(r[1], 2, F_H - r[3] - 2), r[2], r[3], floorK, 1);
    });
    /* --- 연결: 순환로를 포함한 그래프 --- */
    var done = {};
    L.links.forEach(function (ln) {
      var a = m.rooms[ln[0]], b = m.rooms[ln[1]];
      if (!a || !b) return;
      var key = ln[0] + '-' + ln[1];
      if (done[key] || done[ln[1] + '-' + ln[0]]) return;
      done[key] = 1;
      corridor(m, [a.cx, a.cy], [b.cx, b.cy], wide, pathK);
    });
    /* --- 숨은 보물방 + 1칸 비밀 통로 (지역마다 2곳) --- */
    m.secrets = [];
    (L.secrets || []).forEach(function (sc) {
      var fromRoom = m.rooms[sc[4]] || m.rooms[1];
      var sx0 = clamp(sc[0], 1, F_W - sc[2] - 1), sy0 = clamp(sc[1], 1, F_H - sc[3] - 1);
      var sec2 = carveSecret(m, fromRoom, sx0, sy0, sc[2], sc[3], floorK, pathK);
      m.secrets.push(sec2);
      if (!m.secretAt) m.secretAt = sec2;
    });
    var sec = m.secretAt;

    /* --- 광장과 보스 제단: 넓은 마당에서 길이 모이고, 마지막 방은 제단이 된다 --- */
    var lastRoom = m.rooms[m.rooms.length - 1];
    var midRoom = m.rooms[3] || m.rooms[m.rooms.length - 2];
    plaza(m, midRoom, (tid === 'forest' || tid === 'volcano' || tid === 'snow' || tid === 'desert') ? 'path' : 'stone', 'plaza', R);
    var yard = plaza(m, lastRoom, 'stone', 'boss', R);
    m.yardAt = yard;
    /* 지름길 — 이미 이어진 방끼리 말고, 먼 두 방을 하나 더 이어 순환로를 만든다 */
    if (m.rooms.length > 5) {
      var extra = 0;
      for (var sh = 0; sh < 6 && extra < 2; sh++) {
        var ia = 1 + Math.floor(Math.random() * (m.rooms.length - 2));
        var ib = 1 + Math.floor(Math.random() * (m.rooms.length - 2));
        if (ia === ib) continue;
        var ra = m.rooms[ia], rb = m.rooms[ib];
        var dd = Math.abs(ra.cx - rb.cx) + Math.abs(ra.cy - rb.cy);
        if (dd < 12 || dd > 34) continue;
        corridor(m, [ra.cx, ra.cy], [rb.cx, rb.cy], 1, pathK);
        extra++;
      }
    }

    /* --- 잠긴 보물 금고 + 철문 --- */
    carveVault(m, floorK, pathK);

    /* --- 초목 보정: 길과 공터만 남기고 풀숲으로 --- */
    if (style === 'grove' || style === 'crater' || style === 'switch' || style === 'isle') softenField(m, floorK);

    /* --- 테두리 바위 절벽 --- */
    for (var x = 0; x < F_W; x++) { setT(m, x, 0, 'wall', true); setT(m, x, F_H - 1, 'wall', true); }
    for (var y = 0; y < F_H; y++) { setT(m, 0, y, 'wall', true); setT(m, F_W - 1, y, 'wall', true); }

    /* --- 물/용암/구름 바다: 길과 만나는 곳은 모두 다리 --- */
    if (tid === 'forest' || tid === 'snow') {
      var rx = Math.round(F_W * 0.44) + Math.floor(hash(area.seed || 7, 3) * 3);
      for (var ry = 1; ry < F_H - 1; ry++) {
        var wob = Math.round(Math.sin(ry * 0.42) * 1.6);
        for (var rw = 0; rw < 2; rw++) {
          var xx = rx + wob + rw;
          if (!inb(m, xx, ry)) continue;
          var t = m.tiles[ry][xx];
          if (t.k === 'path' || t.k === 'stone') { t.k = 'bridge'; t.block = false; }
          else if (!t.secret) { t.k = 'water'; t.block = true; }
        }
      }
      /* 둥근 호수 — 주변 길은 다리로 잇는다 */
      (L.ponds || []).forEach(function (pd) {
        for (var py = pd[1]; py < pd[1] + pd[3]; py++) for (var px2 = pd[0]; px2 < pd[0] + pd[2]; px2++) {
          if (!inb(m, px2, py)) continue;
          var tt0 = m.tiles[py][px2];
          if (tt0.secret) continue;
          if (tt0.k === 'path' || tt0.k === 'stone') { tt0.k = 'bridge'; tt0.block = false; }
          else { tt0.k = 'water'; tt0.block = true; }
        }
      });
    } else if (tid === 'volcano' || tid === 'dark') {
      var ly = Math.round(F_H * 0.52) + Math.floor(hash(area.seed || 3, 9) * 3);
      for (var lx = 1; lx < F_W - 1; lx++) {
        var lw = Math.round(Math.sin(lx * 0.5) * 1.6);
        for (var lh = 0; lh < 2; lh++) {
          var yy2 = ly + lw + lh;
          if (!inb(m, lx, yy2)) continue;
          var t2 = m.tiles[yy2][lx];
          if (t2.k === 'path' || t2.k === 'stone') { t2.k = 'bridge'; t2.block = false; }
          else if (!t2.secret) { t2.k = 'lava'; t2.block = true; }
        }
      }
      (L.ponds || []).forEach(function (pd) {
        for (var py2 = pd[1]; py2 < pd[1] + pd[3]; py2++) for (var px3 = pd[0]; px3 < pd[0] + pd[2]; px3++) {
          if (!inb(m, px3, py2)) continue;
          var tt1 = m.tiles[py2][px3];
          if (tt1.secret) continue;
          if (tt1.k === 'path' || tt1.k === 'stone') { tt1.k = 'bridge'; tt1.block = false; }
          else { tt1.k = 'lava'; tt1.block = true; }
        }
      });
    } else if (tid === 'sky') {
      for (var sy2 = 1; sy2 < F_H - 1; sy2++) for (var sx2 = 1; sx2 < F_W - 1; sx2++) {
        var st = m.tiles[sy2][sx2];
        if (st.secret || st.k === 'path' || st.k === 'stone') continue;
        if (hash(sx2 * 3, sy2 * 5) < 0.40) { st.k = 'void'; st.block = true; }
      }
      (L.ponds || []).forEach(function (pd) {
        for (var py3 = pd[1]; py3 < pd[1] + pd[3]; py3++) for (var px4 = pd[0]; px4 < pd[0] + pd[2]; px4++) {
          if (!inb(m, px4, py3)) continue;
          var tt2 = m.tiles[py3][px4];
          if (tt2.secret || tt2.k === 'path' || tt2.k === 'stone') continue;
          tt2.k = 'void'; tt2.block = true;
        }
      });
    } else if (tid === 'temple') {
      for (var wy3 = 4; wy3 < F_H - 4; wy3++) for (var wx3 = 4; wx3 < F_W - 4; wx3++) {
        var wt = m.tiles[wy3][wx3];
        if (wt.secret || wt.k === 'path' || wt.k === 'stone') continue;
        if (hash(wx3, wy3) > 0.93) { wt.k = 'water'; wt.block = true; }
      }
    }

    /* --- 절벽 능선(설산·화산): 길이 아닌 곳에만 바위 벽을 세워 우회로를 만든다 --- */
    if (style === 'crater' || style === 'switch') {
      var ridges = [];
      for (var ri2 = 0; ri2 < 9; ri2++) {
        var rx4 = 4 + Math.floor(hash(ri2 * 7, area.seed || 5) * (F_W - 16));
        var ry4 = 4 + Math.floor(hash(ri2 * 3 + 1, (area.seed || 5) + 1) * (F_H - 16));
        var len2 = 5 + Math.floor(hash(ri2, 9) * 6);
        ridges.push(ri2 % 2 ? [rx4, ry4, len2, 1] : [rx4, ry4, 1, len2]);
      }
      ridges.forEach(function (rg) {
        for (var ry3 = rg[1]; ry3 < rg[1] + rg[3]; ry3++) for (var rx3 = rg[0]; rx3 < rg[0] + rg[2]; rx3++) {
          if (!inb(m, rx3, ry3)) continue;
          var rt = m.tiles[ry3][rx3];
          if (rt.k === 'path' || rt.k === 'stone' || rt.secret || rt.feat) continue;
          if (rt.k === 'water' || rt.k === 'lava' || rt.k === 'void') continue;
          rt.k = 'wall'; rt.block = true;
        }
      });
    }

    /* --- 사막 유적: 큰 마당 안에 무너진 돌무더기·바위를 흔어 길을 좁힌다 (동선은 막지 않게) --- */
    if (style === 'ruins') {
      var trailDist = [];
      for (var ry9 = 0; ry9 < m.H; ry9++) { trailDist[ry9] = []; for (var rx9 = 0; rx9 < m.W; rx9++) trailDist[ry9][rx9] = 9; }
      for (var ty9 = 1; ty9 < m.H - 1; ty9++) for (var tx9 = 1; tx9 < m.W - 1; tx9++) {
        if (!m.tiles[ty9][tx9].trail) continue;
        for (var oy9 = -3; oy9 <= 3; oy9++) for (var ox9 = -3; ox9 <= 3; ox9++) {
          var ny9 = ty9 + oy9, nx9 = tx9 + ox9;
          if (!inb(m, nx9, ny9)) continue;
          var d9 = Math.abs(ox9) + Math.abs(oy9);
          if (d9 < trailDist[ny9][nx9]) trailDist[ny9][nx9] = d9;
        }
      }
      for (var rc = 0; rc < 26; rc++) {
        var cxr = 2 + Math.floor(Math.random() * (m.W - 4));
        var cyr = 2 + Math.floor(Math.random() * (m.H - 4));
        if (trailDist[cyr][cxr] < 3) continue;
        var w9 = 1 + Math.floor(Math.random() * 3), h9 = 1 + Math.floor(Math.random() * 2);
        for (var by9 = 0; by9 < h9; by9++) for (var bx9 = 0; bx9 < w9; bx9++) {
          var bxx = cxr + bx9, byy = cyr + by9;
          if (!inb(m, bxx, byy)) continue;
          var bt9 = m.tiles[byy][bxx];
          if (bt9.secret || bt9.feat || bt9.npc || bt9.trail || trailDist[byy][bxx] < 2) continue;
          if (bt9.k === 'water' || bt9.k === 'lava' || bt9.k === 'void') continue;
          bt9.block = true; bt9.p = 'rock';
        }
      }
    }

    /* --- 절벽 단차: 길을 따라 암벽을 세워 높낮이를 만든다 --- */
    carveCliffs(m, tid);
    /* --- 고밀도 소품: 절벽 위·외곽은 숲, 길가엔 덤불·돌·등불 --- */
    decorateField(m, area, tid, R);
    /* 숨은 방 입구 양옆은 바위로 가려 '틈새'처럼 */
    (m.secrets || []).forEach(function (sec2) {
      [[sec2.x - 1, sec2.y], [sec2.x + sec2.w, sec2.y], [sec2.x - 1, sec2.y + sec2.h - 1], [sec2.x + sec2.w, sec2.y + sec2.h - 1]].forEach(function (q) {
        if (!inb(m, q[0], q[1])) return;
        var qt = m.tiles[q[1]][q[0]];
        if (qt.k === 'path' || qt.k === 'stone' || qt.secret) return;
        qt.block = true; qt.p = 'rock';
      });
      sec2.entry = true;
    });
    /* --- 길을 막지 않는 작은 장식 --- */
    for (var dy3 = 1; dy3 < F_H - 1; dy3++) for (var dx3 = 1; dx3 < F_W - 1; dx3++) {
      var t3 = m.tiles[dy3][dx3];
      if (t3.block || t3.k === 'path' || t3.k === 'stone' || t3.secret) continue;
      if (t3.k === 'water' || t3.k === 'lava' || t3.k === 'void') continue;
      var dh = hash(dx3 * 13, dy3 * 17);
      var decos = DECOS[tid] || DECOS.forest;
      if (dh > 0.66) t3.deco = decos[Math.floor(hash(dx3 * 5, dy3 * 9) * decos.length)];
    }
    tidyGrass(m, floorK);
    return m;
  }

  function growCave(area) {
    var R = REGION[area.id] || REGION.forest;
    var tid = R.cave.theme;
    var m = blank(C_W, C_H, 'cavewall');
    /* 방 배치 — 갈림길 허브를 중심으로 가지가 뻗고, 막다른 보물굴이 붙는다 */
    var plan = [
      [20, 28, 7, 5],   /* 0 시작 */
      [8, 27, 6, 5],    /* 1 */
      [34, 27, 6, 5],   /* 2 */
      [20, 19, 9, 5],   /* 3 갈림길 허브 */
      [5, 18, 6, 5],    /* 4 */
      [37, 18, 6, 5],   /* 5 */
      [9, 10, 6, 5],    /* 6 막다른 길 */
      [35, 10, 6, 5],   /* 7 막다른 길 */
      [20, 10, 9, 5],   /* 8 중앙 홀 */
      [26, 3, 6, 4],    /* 9 막다른 길 */
      [3, 4, 5, 4],     /* 10 막다른 길 */
      [20, 2, 9, 6]     /* 11 보스방 (마지막) */
    ];
    var links = [[0, 1], [0, 2], [1, 3], [2, 3], [3, 4], [3, 5], [4, 6], [5, 7], [3, 8], [8, 11],
      [6, 8], [7, 8], [4, 10], [5, 9], [2, 7], [1, 6], [3, 11], [9, 11], [0, 3]];
    plan.forEach(function (p) { roomFloor(m, p[0], p[1], p[2], p[3], 'cave', 0.5); });
    links.forEach(function (ln) {
      var a2 = m.rooms[ln[0]], b2 = m.rooms[ln[1]];
      if (!a2 || !b2) return;
      corridor(m, [a2.cx, a2.cy], [b2.cx, b2.cy], ln[0] === 3 || ln[1] === 3 ? 2 : 1, 'cave');
    });
    /* 숨은 벽감 — 허브에서 1칸 통로 */
    var hub = m.rooms[3];
    var alcX = 33, alcY = 21;
    var ax = hub.cx, ay = hub.cy, guard = 0;
    while ((ax !== alcX || ay !== alcY) && guard++ < 200) {
      setT(m, ax, ay, 'cave', false);
      if (ax !== alcX) ax += ax < alcX ? 1 : -1;
      else if (ay !== alcY) ay += ay < alcY ? 1 : -1;
    }
    for (var sy3 = alcY - 1; sy3 <= alcY + 1; sy3++) for (var sx3 = alcX; sx3 <= alcX + 2; sx3++) {
      if (!inb(m, sx3, sy3)) continue;
      setT(m, sx3, sy3, 'cave', false);
      m.tiles[sy3][sx3].secret = true;
    }
    m.secretAt = { x: alcX + 1, y: alcY };

    /* 동굴 벽: 바닥이 아닌 곳은 모두 벽 */
    for (var y = 0; y < C_H; y++) for (var x = 0; x < C_W; x++) {
      var t = m.tiles[y][x];
      if (t.k !== 'cave') { t.k = 'cavewall'; t.block = true; }
      else if (x === 0 || y === 0 || x === C_W - 1 || y === C_H - 1) { t.k = 'cavewall'; t.block = true; }
    }
    /* 물/용암 웅덩이 */
    m.rooms.forEach(function (r, i) {
      if (i === 0 || i === 3) return;
      if (hash(r.cx, r.cy) > 0.5) {
        var px0 = r.x + 1, py0 = r.y + r.h - 3;
        for (var dy = 0; dy < 2; dy++) for (var dx = 0; dx < 3; dx++) {
          var tt = m.tiles[py0 + dy] && m.tiles[py0 + dy][px0 + dx];
          if (tt && tt.k === 'cave' && (dx !== 1 || dy !== 0)) { tt.k = (tid === 'volcano' || tid === 'dark') ? 'lava' : 'water'; tt.block = true; }
        }
      }
    });
    /* 횃불 */
    m.rooms.forEach(function (r, i) {
      if (i === 0) return;
      var placed = 0;
      for (var ring = 1; ring <= 3 && placed < 3; ring++) {
        for (var xx = r.x - ring; xx <= r.x + r.w - 1 + ring && placed < 3; xx++) {
          [[r.y - ring, 0], [r.y + r.h - 1 + ring, 1]].forEach(function (v) {
            if (placed >= 3) return;
            var tx = xx, ty = v[0];
            if (!inb(m, tx, ty)) return;
            if (m.tiles[ty][tx].k !== 'cavewall') return;
            if (m.torches.some(function (t) { return Math.abs(t.x - tx) + Math.abs(t.y - ty) < 3; })) return;
            m.torches.push({ x: tx, y: ty }); placed++;
          });
        }
        if (placed < 2) {
          for (var yy = r.y - ring; yy <= r.y + r.h - 1 + ring && placed < 3; yy++) {
            [[r.x - ring, 0], [r.x + r.w - 1 + ring, 1]].forEach(function (v) {
              if (placed >= 3) return;
              var tx = v[0], ty = yy;
              if (!inb(m, tx, ty)) return;
              if (m.tiles[ty][tx].k !== 'cavewall') return;
              if (m.torches.some(function (t) { return Math.abs(t.x - tx) + Math.abs(t.y - ty) < 3; })) return;
              m.torches.push({ x: tx, y: ty }); placed++;
            });
          }
        }
      }
    });
    /* 방 가장자리 수정 군락 */
    m.rooms.forEach(function (r, i) {
      if (i === 0) return;
      var n = 0;
      var corners = [[r.x - 1, r.y - 1], [r.x + r.w, r.y - 1], [r.x - 1, r.y + r.h], [r.x + r.w, r.y + r.h],
        [r.x, r.y - 1], [r.x + r.w - 1, r.y + r.h]];
      for (var ci = 0; ci < corners.length && n < 2; ci++) {
        var cx5 = corners[ci][0], cy5 = corners[ci][1];
        var t5 = m.tiles[cy5] && m.tiles[cy5][cx5];
        if (!t5 || t5.k !== 'cave' || t5.block || t5.feat || t5.npc) continue;
        t5.block = true; t5.p = 'crystal'; n++;
      }
    });
    /* 장식 */
    for (var dy4 = 1; dy4 < C_H - 1; dy4++) for (var dx4 = 1; dx4 < C_W - 1; dx4++) {
      var t4 = m.tiles[dy4][dx4];
      if (t4.k !== 'cave' || t4.block) continue;
      var dh2 = hash(dx4 * 11, dy4 * 19);
      if (dh2 > 0.86) t4.deco = 'pebble';
      else if (dh2 > 0.76) t4.deco = tid === 'snow' ? 'tuft' : 'bone';
      else if (dh2 > 0.70) t4.deco = 'ember';
    }
    /* 수정 */
    for (var cy2 = 1; cy2 < C_H - 1; cy2++) for (var cx2 = 1; cx2 < C_W - 1; cx2++) {
      var ct = m.tiles[cy2][cx2];
      if (ct.k !== 'cave') continue;
      if (hash(cx2 * 5, cy2 * 7) <= 0.92) continue;
      /* 벽에 붙은 자리에만 — 통로 한가운데를 막지 않게 */
      var nearWall = false;
      [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) {
        var nt = m.tiles[cy2 + d[1]] && m.tiles[cy2 + d[1]][cx2 + d[0]];
        if (nt && nt.k === 'cavewall') nearWall = true;
      });
      if (!nearWall) continue;
      ct.block = true; ct.p = 'crystal';
    }
    return m;
  }

  /* features */
  function addFeat(m, x, y, kind) {
    if (!inb(m, x, y)) return null;
    var t = m.tiles[y][x];
    t.feat = kind; t.used = 0; t.block = false;
    m.feats.push({ x: x, y: y, k: kind });
    return t;
  }
  function freeTiles(m, fromX, fromY, pred) {
    var seen = {}, q = [[fromX, fromY]], out = [];
    seen[fromY * m.W + fromX] = 1;
    while (q.length) {
      var c = q.shift();
      out.push(c);
      var dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
      for (var i = 0; i < 4; i++) {
        var nx = c[0] + dirs[i][0], ny = c[1] + dirs[i][1];
        if (!inb(m, nx, ny)) continue;
        var t = m.tiles[ny][nx];
        if (t.block) continue;
        var key = ny * m.W + nx;
        if (seen[key]) continue;
        seen[key] = 1; q.push([nx, ny]);
      }
    }
    out = out.filter(function (p) {
      var t = m.tiles[p[1]][p[0]];
      if (t.feat || t.npc) return false;
      return pred ? pred(t, p[0], p[1]) : true;
    });
    return out;
  }
  function placeFeatures(area, m, isCave) {
    var R = REGION[area.id] || REGION.forest;
    var start = m.rooms[0];
    var free = freeTiles(m, start.cx, start.cy);
    function take(pred) {
      for (var i = 0; i < 40 && free.length; i++) {
        var j = Math.floor(Math.random() * free.length);
        var p = free[j];
        if (pred && !pred(m.tiles[p[1]][p[0]], p[0], p[1])) { free.splice(j, 1); continue; }
        free.splice(j, 1);
        return p;
      }
      return free.length ? free.pop() : null;
    }
    if (!isCave) {
      var exX = start.cx, exY = Math.min(m.H - 2, start.y + start.h - 1);
      if (m.tiles[exY][exX].block) { exY = start.cy; }
      addFeat(m, exX, exY, 'exit');
      m.start = { x: start.cx, y: Math.max(1, exY - 2) };
      /* 동굴 입구는 중간 갈림길 방에 */
      var mid = m.rooms[3] || m.rooms[m.rooms.length - 2];
      var caveTile = null;
      for (var yy = mid.y; yy < mid.y + mid.h && !caveTile; yy++) for (var xx = mid.x; xx < mid.x + mid.w; xx++) {
        if (!m.tiles[yy][xx].block && !m.tiles[yy][xx].feat && !caveTile) caveTile = [xx, yy];
      }
      if (caveTile) addFeat(m, caveTile[0], caveTile[1], 'cave');
      m.caveAt = caveTile;
      for (var i = 0; i < 10; i++) { var p1 = take(); if (p1) addFeat(m, p1[0], p1[1], 'chest'); }
      for (var j = 0; j < 5; j++) { var p2 = take(); if (p2) addFeat(m, p2[0], p2[1], 'camp'); }
      for (var k = 0; k < 4; k++) { var p3 = take(); if (p3) addFeat(m, p3[0], p3[1], 'spring'); }
      for (var l = 0; l < 5; l++) { var p4 = take(); if (p4) addFeat(m, p4[0], p4[1], 'monument'); }
      var pe = take(); if (pe) addFeat(m, pe[0], pe[1], 'elite');
      /* ---- 탐험 기믹: 제단·비석·석상·모험가·행상인·지렛대·마법진·함정 ---- */
      var putF = function (kind, n2) {
        for (var q3 = 0; q3 < (n2 || 1); q3++) { var pq = take(); if (pq) addFeat(m, pq[0], pq[1], kind); }
      };
      putF('altar', 2); putF('stele', 2); putF('statue', 2); putF('fallen', 2); putF('stall', 1);
      if (m.gates && m.gates.length) putF('lever', 1);
      if (area.id === 'temple' || area.id === 'sky' || Math.random() < 0.5) {
        var tpA = take(), tpB = take();
        if (tpA && tpB) {
          addFeat(m, tpA[0], tpA[1], 'teleport');
          addFeat(m, tpB[0], tpB[1], 'teleport');
          m.teleports = [{ x: tpA[0], y: tpA[1], to: [tpB[0], tpB[1]] }, { x: tpB[0], y: tpB[1], to: [tpA[0], tpA[1]] }];
        }
      }
      for (var tr2 = 0; tr2 < 10; tr2++) {
        var pt = take();
        if (!pt) break;
        var tt3 = m.tiles[pt[1]][pt[0]];
        if (!tt3.feat) tt3.trap = 1;
      }
      /* 숨은 보물방에는 반드시 보물 하나 + 가끔 신비한 알 */
      (m.secrets || []).forEach(function (sc2) {
        addFeat(m, sc2.x, sc2.y, 'chest');
        if (Math.random() < 0.45) {
          var ex2 = sc2.x + (Math.random() < 0.5 ? 1 : -1), ey2 = sc2.y;
          var et = m.tiles[ey2] && m.tiles[ey2][ex2];
          if (et && !et.feat && !et.block) { addFeat(m, ex2, ey2, 'petEgg'); et.p = 'petEgg'; }
        }
      });
      /* NPC 4명: 갈림길 방 주변 */
      var npcKinds = ['merchant', 'sage', 'knight', 'traveler'];
      npcKinds.forEach(function (kind, idx) {
        var pn = take();
        if (!pn) return;
        var t = m.tiles[pn[1]][pn[0]];
        t.npc = kind; t.block = true;
        m.npcs.push({ x: pn[0], y: pn[1], k: kind });
      });
      /* 마지막 방에는 보물방 + 수호자 — 광장 제단이 있으면 그 가운데 단에 */
      var last = m.rooms[m.rooms.length - 1];
      var yc = m.yardAt || { x: last.cx, y: last.cy };
      m.bossField = { x: yc.x, y: yc.y };
      addFeat(m, yc.x, Math.max(1, yc.y - 3), 'chest');
    } else {
      var startC = m.rooms[0];
      addFeat(m, startC.cx, startC.cy + 2, 'exit');
      m.start = { x: startC.cx, y: startC.cy };
      var lastC = m.rooms[m.rooms.length - 1];
      var yc2 = plaza(m, lastC, 'cave', 'boss', R) || { x: lastC.cx, y: lastC.cy };
      addFeat(m, yc2.x, yc2.y, 'boss');
      m.bossAt = { x: yc2.x, y: yc2.y };
      for (var c2 = 0; c2 < 7; c2++) { var pc = take(); if (pc) addFeat(m, pc[0], pc[1], 'chest'); }
      var pk = take(); if (pk) addFeat(m, pk[0], pk[1], 'camp');
      var ps = take(); if (ps) addFeat(m, ps[0], ps[1], 'monument');
      var pe2 = take(); if (pe2) addFeat(m, pe2[0], pe2[1], 'elite');
      if (m.secretAt) addFeat(m, m.secretAt.x, m.secretAt.y, 'chest');
      /* 동굴 — 신비한 알 / 별빛 알(히든) */
      var hasPet = window.RG_PET && RG_PET.hasPet && RG_PET.hasPet();
      if (Math.random() < 0.55) {
        var pe3 = take();
        if (pe3) { var pt3 = m.tiles[pe3[1]][pe3[0]]; addFeat(m, pe3[0], pe3[1], 'petEgg'); pt3.p = 'petEgg'; pt3.block = false; }
      }
      if (hasPet && Math.random() < 0.22 && !(RG.S.pet && RG.S.pet.starFound)) {
        var ps4 = take();
        if (ps4) {
          var pt4 = m.tiles[ps4[1]][ps4[0]];
          addFeat(m, ps4[0], ps4[1], 'starEgg'); pt4.p = 'starEgg'; pt4.block = false;
          if (RG.S.pet) RG.S.pet.starFound = 1;
        }
      }
      var pn2 = take();
      if (pn2) { m.tiles[pn2[1]][pn2[0]].npc = 'priest'; m.tiles[pn2[1]][pn2[0]].block = true; m.npcs.push({ x: pn2[0], y: pn2[1], k: 'priest' }); }
      /* 동굴 기믹 */
      var ca = take(); if (ca) addFeat(m, ca[0], ca[1], 'altar');
      var cs = take(); if (cs) addFeat(m, cs[0], cs[1], 'stele');
      var cst = take(); if (cst) addFeat(m, cst[0], cst[1], 'statue');
      var cf = take(); if (cf) addFeat(m, cf[0], cf[1], 'fallen');
      for (var ctr = 0; ctr < 8; ctr++) {
        var cpt = take();
        if (!cpt) break;
        var ctt = m.tiles[cpt[1]][cpt[0]];
        if (!ctt.feat) ctt.trap = 1;
      }
    }
    /* 배회 몬스터 */
    var kAge = 1 + (RG.S.age - 10) * 0.14;
    var nFoe = isCave ? 12 : 18;
    /* 도망치는 보물 몹 — 필드에 낮은 확률로 한 마리 */
    if (!isCave && Math.random() < 0.45) {
      var pt5 = take(function (t, x, y) { return true; });
      if (pt5) {
        m.foes.push({
          x: pt5[0], y: pt5[1], alive: true, cool: 0, kind: 'slime', n: '황금 슬라임',
          hp: 26, atk: 4, sk: 'double', trait: 'agile', hpMax: 26, frame: 0, bob: 0,
          dir: 0, pdir: 0, patrol: 1, treasure: 1, gold: Math.round((area.gold ? (area.gold[0] + area.gold[1]) * 0.6 : 120) * (1 + (RG.S.age - 10) * 0.08))
        });
      }
    }
    for (var f = 0; f < nFoe; f++) {
      var pf = take(function (t, x, y) { return true; });
      if (!pf) break;
      var ent = foeEntry(area.id);
      var tier = AREA_TIER[area.id] || 1;
      m.foes.push({
        x: pf[0], y: pf[1], alive: true, cool: 0, kind: ent.kind, n: ent.n,
        hp: Math.round(ent.hp * kAge * tier * 1.7), atk: Math.round(ent.atk * kAge * tier * 1.1),
        sk: ent.sk || 'double', trait: KIND_TRAIT[ent.kind] || 'agile',
        hpMax: Math.round(ent.hp * kAge * tier * 1.7), frame: 0, bob: Math.random() * 6,
        dir: Math.floor(Math.random() * 4), pdir: Math.floor(Math.random() * 4), patrol: 1,
        alert: 0, wake: 0
      });
    }
  }

  /* 초목 보정 — 길에서 떨어진 바닥은 풀숲으로 덮어 '네모 방' 느낌을 지운다.
     길은 구불구불 이어지고, 방 가운데는 작은 공터로 남는다. */
  function softenField(m, floorK) {
    var centers = m.rooms.map(function (r) { return r; });
    for (var y = 1; y < m.H - 1; y++) for (var x = 1; x < m.W - 1; x++) {
      var t = m.tiles[y][x];
      if (t.k !== floorK || t.trail || t.secret) continue;
      var near = false;
      for (var dy = -1; dy <= 1 && !near; dy++) for (var dx = -1; dx <= 1; dx++) {
        var q = m.tiles[y + dy] && m.tiles[y + dy][x + dx];
        if (q && q.trail) { near = true; break; }
      }
      if (near) continue;
      var clear = false;
      for (var ci = 0; ci < centers.length; ci++) {
        var c = centers[ci];
        if (Math.abs(x - c.cx) <= 2 && Math.abs(y - c.cy) <= 2) { clear = true; break; }
      }
      if (clear) continue;
      t.k = 'grass';
    }
    /* 풀숲 안에도 드문드문 난 작은 오솔길 — 큰 덩어리로 고립된 느낌을 줄인다 */
    for (var sy = 3; sy < m.H - 3; sy++) for (var sx = 3; sx < m.W - 3; sx++) {
      var st = m.tiles[sy][sx];
      if (st.k !== 'grass' || st.block || st.trail) continue;
      if (hash(sx * 5 + 1, sy * 7 + 3) > 0.975) {
        for (var k2 = 0; k2 < 3; k2++) {
          var nx = sx + (k2 % 2 ? 1 : 0), ny = sy + (k2 > 1 ? 1 : 0);
          var nt = m.tiles[ny] && m.tiles[ny][nx];
          if (nt && nt.k === 'grass' && !nt.block) nt.k = floorK;
        }
      }
    }
  }

  /* 길이 끊긴 곳을 되잇는 최소 보정 — 진행이 막히면 안 된다 */
  function reachSet(m, sx, sy) {
    var seen = {}, q = [[sx, sy]];
    seen[sy * m.W + sx] = 1;
    while (q.length) {
      var c = q.shift();
      for (var d = 0; d < 4; d++) {
        var nx = c[0] + (d === 0 ? 1 : d === 1 ? -1 : 0), ny = c[1] + (d === 2 ? 1 : d === 3 ? -1 : 0);
        if (!inb(m, nx, ny)) continue;
        var t = m.tiles[ny][nx];
        if (t.block) continue;
        var key = ny * m.W + nx;
        if (seen[key]) continue;
        seen[key] = 1; q.push([nx, ny]);
      }
    }
    return seen;
  }
  function carvePath(m, x0, y0, x1, y1, floorK) {
    var x = clamp(x0, 1, m.W - 2), y = clamp(y0, 1, m.H - 2), guard = 0;
    x1 = clamp(x1, 1, m.W - 2); y1 = clamp(y1, 1, m.H - 2);
    while ((x !== x1 || y !== y1) && guard++ < 600) {
      var t = m.tiles[y] && m.tiles[y][x];
      if (!t) break;
      if (t.k === 'cavewall' || t.k === 'wall') { t.k = floorK; }
      t.block = false; t.p = null;
      if (x !== x1 && (y === y1 || hash(x + 3, y + 5) > 0.5)) x += x < x1 ? 1 : -1;
      else if (y !== y1) y += y < y1 ? 1 : -1;
      else if (x !== x1) x += x < x1 ? 1 : -1;
    }
    var e = m.tiles[y1] && m.tiles[y1][x1];
    if (e) { if (e.k === 'cavewall' || e.k === 'wall') e.k = floorK; e.block = false; }
  }
  function ensureReach(m, floorK, points) {
    if (!m.start) return;
    var seen = reachSet(m, m.start.x, m.start.y);
    points.forEach(function (p) {
      if (!p) return;
      if (seen[p.y * m.W + p.x]) return;
      /* 가장 가까운 도달 지점에서 곧장 길을 낸다 */
      var bx = m.start.x, by = m.start.y, bd = 1e9;
      for (var y = 1; y < m.H - 1; y++) for (var x = 1; x < m.W - 1; x++) {
        if (!seen[y * m.W + x]) continue;
        var d = Math.abs(x - p.x) + Math.abs(y - p.y);
        if (d < bd) { bd = d; bx = x; by = y; }
      }
      carvePath(m, bx, by, p.x, p.y, floorK);
      seen = reachSet(m, m.start.x, m.start.y);
    });
  }

  function buildMap(area, isCave) {
    var m = isCave ? growCave(area) : growField(area);
    placeFeatures(area, m, isCave);
    /* 진행 동선 보정: 보스·동굴 입구·출구·보물은 반드시 닿아야 한다 */
    var floorK = isCave ? 'cave' : ((m.R && m.R.theme) ? 'path' : 'path');
    var pts = [];
    if (isCave) { pts.push(m.bossAt); }
    else { pts.push(m.caveAt); }
    m.feats.forEach(function (f) { if (f.k === 'chest' || f.k === 'exit' || f.k === 'boss' || f.k === 'cave') pts.push({ x: f.x, y: f.y }); });
    if (m.secretAt) pts.push({ x: m.secretAt.x, y: m.secretAt.y });
    ensureReach(m, isCave ? 'cave' : ((area && REGION[area.id] && (REGION[area.id].theme === 'temple' || REGION[area.id].theme === 'sky' || REGION[area.id].theme === 'dark')) ? 'stone' : 'path'), pts);
    m.bg = null;
    return m;
  }

  /* ================= state ================= */
  var M = null;              /* 전체 세션 */
  var BATTLE = null;
  var cv = null, ctx = null, mini = null, mctx = null, buf = null, bctx = null;
  var raf = null, lastT = 0, bound = false, busyDlg = false;

  function cur() { return M ? M.maps[M.layer] : null; }

  /* 금 간 바위(베기로 개방) · 룬 발판(순서 퍼즐) · 비밀 통로 표시 */
  function markGimmicks(m, area, isCave) {
    var cand = [];
    for (var y = 1; y < m.H - 1; y++) for (var x = 1; x < m.W - 1; x++) {
      var t = m.tiles[y][x];
      if (!t.block || !t.p) continue;
      if (t.p !== 'rock' && t.p !== 'tree') continue;
      var open = false;
      [[0, -1], [0, 1], [-1, 0], [1, 0]].forEach(function (d) {
        var q = m.tiles[y + d[1]] && m.tiles[y + d[1]][x + d[0]];
        if (q && !q.block) open = true;
      });
      if (open) cand.push([x, y]);
    }
    cand.sort(function () { return Math.random() - 0.5; });
    for (var i = 0; i < Math.min(4, cand.length); i++) {
      var tt = m.tiles[cand[i][1]][cand[i][0]];
      tt.crack = 1;
    }
    /* 룬 퍼즐 — 신전·유적 계열 필드에만 */
    if (!isCave && (area.id === 'temple' || area.id === 'dark' || area.id === 'volcano')) {
      var spots = [];
      for (var yy = 2; yy < m.H - 2; yy++) for (var xx = 2; xx < m.W - 2; xx++) {
        var q2 = m.tiles[yy][xx];
        if (q2.block || q2.feat || q2.npc) continue;
        spots.push([xx, yy]);
      }
      spots.sort(function () { return Math.random() - 0.5; });
      m.runes = [];
      for (var r = 0; r < 3 && r < spots.length; r++) {
        var sp2 = spots[r];
        var qt = m.tiles[sp2[1]][sp2[0]];
        qt.rune = r + 1;
        m.runes.push(sp2);
      }
      m.runeStep = 0;
    }
  }
  function openRuneGate(m) {
    var done = false;
    for (var y = 1; y < m.H - 1 && !done; y++) for (var x = 1; x < m.W - 1; x++) {
      var t = m.tiles[y][x];
      if (t.feat === 'gate' || (t.block && t.p === 'gate')) {
        t.block = false; t.feat = null; t.p = null; t.k = 'path';
        done = true; break;
      }
    }
    if (M) { M.log = done ? '고대 룬이 모두 빛나자 철문이 열렸다!' : '룬의 빛이 길을 밝혔다 — 숨겨진 길이 열린다'; sfx('fanfare'); render(); }
  }

  function newSession(area) {
    var R = REGION[area.id] || REGION.forest;
    var S = RG.S;
    var stamMax = 60 + Math.round((RG.statView().hp || 0) * 0.12) + Math.round((S.st.sense || 0) * 0.04);
    var rv2 = !!(window.RG_RV2 && RG_RV2.has && RG_RV2.has(area.id));
    var field, cave;
    if (rv2) {
      var rc = { foeEntry: foeEntry, tier: (AREA_TIER[area.id] || 1), trait: function (k) { return KIND_TRAIT[k] || 'agile'; } };
      field = RG_RV2.buildMap(area, false, R, rc);
      cave = RG_RV2.buildMap(area, true, R, rc);
    } else {
      field = buildMap(area, false); cave = buildMap(area, true);
      markGimmicks(field, area, false);
      markGimmicks(cave, area, true);
    }
    return {
      area: area, R: R, maps: { field: field, cave: cave }, layer: 'field',
      px: field.start.x, py: field.start.y, wx: field.start.x, wy: field.start.y, fx: field.start.x, fy: field.start.y,
      dir: 'down', frame: 0, moving: false, moveT: 0, steps: 0, trail: [],
      stam: stamMax, stamMax: stamMax, stamAcc: 0, gold: 0, chests: 0, kills: 0,
      bossDead: false, over: false, log: '동굴 깊은 곳의 보스를 찾아 나서자',
      camX: 0, camY: 0, camInit: false, t: 0, fade: 0,
      buff: null, quest: null, pending: [], stepTimer: null, lastSeenStep: 0,
      vw: 360, vh: 320, sc: 3, caveReturn: null, won: [],
      ignite: 0, skyShift: 0, foot: [], secretFound: 0, eliteKilled: 0, parts: null
    };
  }

  /* ================= drawing ================= */
  function resize() {
    if (!cv || !M) return;
    var wrap = $('fieldWrap');
    var w = Math.max(240, wrap && wrap.clientWidth ? wrap.clientWidth : 360);
    var h = Math.max(220, wrap && wrap.clientHeight ? wrap.clientHeight : 320);
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
    cv.style.width = w + 'px'; cv.style.height = h + 'px';
    ctx = cv.getContext('2d');
    P.fit(ctx, false);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    M.vw = w; M.vh = h;
    /* 아트 1px = 화면 1px — 32px 타일을 1:1로 그려 촘촘한 16비트 질감을 살린다 */
    M.sc = 1;
    var bw = Math.ceil(w) + 4, bh = Math.ceil(h) + 4;
    buf = P.make(bw, bh); bctx = P.fit(buf.getContext('2d'), false);
    M.bw = bw; M.bh = bh;
    M.camInit = false;
    paintGround();
  }
  /* ================= 16비트 필드 렌더 =================
     바닥을 한 번에 깔고(패스1), 그 위에 길·돌바닥을 둥근 모서리로 얹고(패스2),
     절벽·물가·다리·소품을 세운다(패스3). 사각 격자 느낌을 없애는 것이 목적이다. */
  var BASEK = { forest: 'grass', temple: 'stone', cave: 'stone', desert: 'grass', dark: 'grass', snow: 'grass', volcano: 'grass', sky: 'stone' };
  function groundK(theme) { return BASEK[theme] || 'grass'; }
  function isOpenK(k) { return k === 'path' || k === 'stone' || k === 'floor' || k === 'cave'; }
  function isLiquidK(k) { return k === 'water' || k === 'lava' || k === 'void'; }
  var SHAPEC = {}, CLIFFC = {};
  function nbOpen(m, x, y) {
    if (!inb(m, x, y)) return true;
    return isOpenK(m.tiles[y][x].k);
  }
  function shapeMask(m, x, y) {
    var n = nbOpen(m, x, y - 1), s = nbOpen(m, x, y + 1), w = nbOpen(m, x - 1, y), e = nbOpen(m, x + 1, y);
    return (n ? 1 : 0) | (s ? 2 : 0) | (w ? 4 : 0) | (e ? 8 : 0);
  }
  /* 지역 텍스처 한 장 — 색을 미리 입혀 두고, 맵 좌표로 이어 붙여 쓴다 */
  var TEXSRC = {};
  function texSource(theme, kind) {
    var key = theme + '|' + kind;
    if (TEXSRC[key] !== undefined) return TEXSRC[key];
    var ent = (TEXMAP[theme] || TEXMAP.forest)[kind];
    if (!ent) { TEXSRC[key] = null; return null; }
    var im = artImg('tex_' + ent[0]);
    if (!im) return null;
    var c = P.make(512, 512), g = P.fit(c.getContext('2d'), false);
    g.drawImage(im, 0, 0, 512, 512);
    if (ent[2]) { g.globalCompositeOperation = 'multiply'; g.fillStyle = ent[2]; g.fillRect(0, 0, 512, 512); g.globalCompositeOperation = 'source-over'; }
    if (ent[1] !== 1) {
      g.globalAlpha = ent[1] > 1 ? (ent[1] - 1) : (1 - ent[1]);
      g.fillStyle = ent[1] > 1 ? '#ffffff' : '#000000'; g.fillRect(0, 0, 512, 512); g.globalAlpha = 1;
    }
    TEXSRC[key] = c;
    return c;
  }
  function drawTexAt(g, theme, kind, tx, ty, dx, dy) {
    var s = texSource(theme, kind);
    if (!s) return false;
    var sx = ((tx * T) % 480 + 480) % 480, sy = ((ty * T) % 480 + 480) % 480;
    g.drawImage(s, sx, sy, T, T, dx, dy, T, T);
    return true;
  }
  /* 길가 테 — 안쪽 그늘·바깥 잔디 물결·자갈만 담은 오버레이 (가운데는 투명) */
  var EDGEC = {};
  function edgeCv(theme, kind, mask, v) {
    var key = 'E' + theme + '|' + kind + '|' + mask + '|' + (v % TILEV);
    if (EDGEC[key]) return EDGEC[key];
    var th = P.TH[theme] || P.TH.forest;
    var cv2 = P.make(T, T), g = P.fit(cv2.getContext('2d'), false);
    var nO = mask & 1, sO = mask & 2, wO = mask & 4, eO = mask & 8;
    var kseed = (v * 97 + mask * 13) % 1000;
    if (!nO) { var gn = g.createLinearGradient(0, 0, 0, 7); gn.addColorStop(0, 'rgba(18,12,6,0.34)'); gn.addColorStop(1, 'rgba(18,12,6,0)'); g.fillStyle = gn; g.fillRect(0, 0, T, 7); }
    if (!sO) { var gs = g.createLinearGradient(0, T, 0, T - 6); gs.addColorStop(0, 'rgba(18,12,6,0.28)'); gs.addColorStop(1, 'rgba(18,12,6,0)'); g.fillStyle = gs; g.fillRect(0, T - 6, T, 6); }
    if (!wO) { var gw = g.createLinearGradient(0, 0, 6, 0); gw.addColorStop(0, 'rgba(18,12,6,0.32)'); gw.addColorStop(1, 'rgba(18,12,6,0)'); g.fillStyle = gw; g.fillRect(0, 0, 6, T); }
    if (!eO) { var ge = g.createLinearGradient(T, 0, T - 6, 0); ge.addColorStop(0, 'rgba(18,12,6,0.28)'); ge.addColorStop(1, 'rgba(18,12,6,0)'); g.fillStyle = ge; g.fillRect(T - 6, 0, 6, T); }
    var c1 = th.g1, c2 = th.g2, c3 = th.g3;
    function fringe(side) {
      for (var i = 0; i < T; i++) {
        var wav = Math.sin((i + kseed) * 0.55) * 1.7 + Math.sin((i + kseed * 0.3) * 1.5) * 1.1;
        var dep = Math.round(2.0 + wav + hash(i + kseed, side * 31 + v) * 1.7);
        for (var dpt = 0; dpt < dep; dpt++) {
          var px2, py2;
          if (side === 0) { px2 = i; py2 = dpt; }
          else if (side === 1) { px2 = i; py2 = T - 1 - dpt; }
          else if (side === 2) { px2 = dpt; py2 = i; }
          else { px2 = T - 1 - dpt; py2 = i; }
          var hh = hash(px2 * 7 + side, py2 * 11 + v);
          g.fillStyle = hh > 0.88 ? c3 : (hh > 0.34 ? c1 : c2);
          g.fillRect(px2, py2, 1, 1);
        }
        if (hash(i, side * 7 + v) > 0.78) {
          var qx = side === 2 ? dep + 1 : (side === 3 ? T - dep - 2 : i);
          var qy = side === 0 ? dep + 1 : (side === 1 ? T - dep - 2 : i);
          g.fillStyle = 'rgba(120,96,64,0.42)'; g.fillRect(qx, qy, 1, 1);
          g.fillStyle = 'rgba(210,200,180,0.30)'; g.fillRect(qx, qy + 1, 1, 1);
        }
      }
    }
    if (!nO) fringe(0);
    if (!sO) fringe(1);
    if (!wO) fringe(2);
    if (!eO) fringe(3);
    var r = 11;
    var corners = [[0, 0, nO, wO], [T - 1, 0, nO, eO], [0, T - 1, sO, wO], [T - 1, T - 1, sO, eO]];
    for (var qi = 0; qi < 4; qi++) {
      var cq = corners[qi];
      if (cq[2] || cq[3]) continue;
      var sx2 = qi === 0 || qi === 2 ? 1 : -1;
      var sy2 = qi < 2 ? 1 : -1;
      for (var t2 = 0; t2 < 0; t2++) {
        var ang = (t2 / 12) * 1.57;
        var ax = Math.round(cq[0] + sx2 * (r - Math.cos(ang) * r));
        var ay = Math.round(cq[1] + sy2 * (r - Math.sin(ang) * r));
        g.fillStyle = t2 % 3 === 0 ? c3 : (t2 % 3 === 1 ? c1 : c2);
        g.fillRect(ax, ay, 1, 1);
        if (t2 % 2 === 0) g.fillRect(ax + sx2, ay + sy2, 1, 1);
        if (t2 % 4 === 0) g.fillRect(ax + sx2 * 2, ay, 1, 1);
      }
    }
    EDGEC[key] = cv2;
    return cv2;
  }
  function roundPath(g, px0, py0, mask) {
    var r = 11, T2 = T;
    var nO = mask & 1, sO = mask & 2, wO = mask & 4, eO = mask & 8;
    g.beginPath();
    g.moveTo(px0 + (wO ? 0 : r), py0 + (nO ? 0 : r));
    g.arcTo(px0 + T2, py0, px0 + T2, py0 + T2, (!nO && !eO) ? r : 0);
    g.arcTo(px0 + T2, py0 + T2, px0, py0 + T2, (!sO && !eO) ? r : 0);
    g.arcTo(px0, py0 + T2, px0, py0, (!sO && !wO) ? r : 0);
    g.arcTo(px0, py0, px0 + T2, py0, (!nO && !wO) ? r : 0);
    g.closePath();
  }
  /* 절벽 한 칸 — 위가 뚫려 있으면 흙·풀 윗면과 흘러내리는 풀, 아래가 뚫려 있으면 단면 */
  function cliffCv(theme, kind, cap, bottom, leftW, rightW, v) {
    var key = 'C' + theme + '|' + kind + '|' + (cap ? 1 : 0) + (bottom ? 1 : 0) + (leftW ? 1 : 0) + (rightW ? 1 : 0) + '|' + (v % TILEV);
    if (CLIFFC[key]) return CLIFFC[key];
    var th = P.TH[theme] || P.TH.forest;
    var cv2 = P.make(T, T), g = P.fit(cv2.getContext('2d'), false);
    var rockName = 'tex_rock';
    var rock = artImg(rockName);
    var face = kind === 'cavewall' ? th.caveWall : th.wall;
    var deep = kind === 'cavewall' ? th.caveWall2 : P.shade(th.wall, -0.34);
    /* 세로 그라디언트 — 위는 밝고 아래는 어둡게 (높이감) */
    var vg = g.createLinearGradient(0, 0, 0, T);
    vg.addColorStop(0, P.shade(face, 0.14));
    vg.addColorStop(0.55, face);
    vg.addColorStop(1, deep);
    g.fillStyle = vg; g.fillRect(0, 0, T, T);
    if (rock) {
      g.globalAlpha = 0.52;
      g.drawImage(rock, Math.round(hash(v * 3, 11) * 380), Math.round(hash(13, v * 7) * 380), T, T, 0, 0, T, T);
      g.globalAlpha = 0.30;
      g.globalCompositeOperation = 'multiply';
      g.fillStyle = P.shade(face, 1.15); g.fillRect(0, 0, T, T);
      g.globalCompositeOperation = 'source-over';
      g.globalAlpha = 0.20;
      g.fillStyle = P.shade(face, 1.6); g.fillRect(0, 0, T, T);
      /* 눈·하늘·사막의 암벽은 밝게 — 지역 분위기에 맞춘다 */
      var lift = theme === 'snow' ? 0.40 : (theme === 'sky' ? 0.44 : (theme === 'desert' ? 0.22 : (theme === 'temple' ? 0.16 : 0.06)));
      g.globalAlpha = lift; g.fillStyle = '#ffffff'; g.fillRect(0, 0, T, T);
      g.globalAlpha = 1;
      /* 돌 결 — 큰 덩어리와 틈을 덧그려 평면감을 없앤다 */
      for (var rk = 0; rk < 7; rk++) {
        var rx5 = Math.floor(hash(v * 29 + rk, rk * 7 + 3) * T);
        var ry5 = Math.floor(hash(rk * 11 + 5, v * 17 + 1) * T);
        var rr5 = 2 + Math.floor(hash(rk, v) * 5);
        g.fillStyle = 'rgba(255,235,200,' + (0.05 + hash(rk, v * 3) * 0.06).toFixed(3) + ')';
        g.beginPath(); g.ellipse(rx5, ry5, rr5, rr5 * 0.7, 0, 0, 6.283); g.fill();
        g.fillStyle = 'rgba(0,0,0,' + (0.10 + hash(rk + 1, v) * 0.10).toFixed(3) + ')';
        g.beginPath(); g.ellipse(rx5, ry5 + rr5 * 0.5, rr5 * 0.9, rr5 * 0.35, 0, 0, 6.283); g.fill();
      }
    }
    /* 층리 — 짧게 끊기는 암맥 (판자처럼 보이지 않게) */
    for (var b2 = 0; b2 < 3; b2++) {
      var yy2 = 7 + b2 * 9 + Math.floor(hash(v * 3 + b2, 9) * 3);
      var x0s = Math.floor(hash(b2 + 1, v * 5) * 14);
      var wls = 8 + Math.floor(hash(v + b2, 3) * 20);
      g.fillStyle = 'rgba(0,0,0,' + (0.10 + hash(b2, v) * 0.06).toFixed(2) + ')';
      g.fillRect(x0s, yy2, Math.min(T - x0s, wls), 1);
    }
    /* 세로 균열 */
    var cx0 = Math.floor(hash(v * 13, 21) * (T - 6)) + 3;
    for (var k2 = 0; k2 < 7; k2++) {
      g.fillStyle = k2 % 2 ? 'rgba(0,0,0,0.26)' : 'rgba(0,0,0,0.16)';
      g.fillRect(cx0 + (k2 % 3 === 0 ? 1 : 0), 5 + k2 * 3, 1, 3);
    }
    /* 이끼 얼룩 */
    if (hash(v, 31) > 0.45) {
      g.fillStyle = hexA(th.g2, 0.20);
      g.beginPath(); g.ellipse(Math.floor(hash(v, 7) * T), 12 + Math.floor(hash(9, v) * 14), 7, 4, 0, 0, 6.283); g.fill();
    }
    if (cap) {
      /* 풀 윗면 — 물결치는 경계로 흘러내린다 */
      var lip = 9;
      for (var lx = 0; lx < T; lx++) {
        var dep2 = lip + Math.round(Math.sin((lx + v * 7) * 0.5) * 1.6 + hash(lx, v) * 1.4);
        g.fillStyle = hexA(th.g1, 1);
        g.fillRect(lx, -2, 1, dep2 + 2);
        g.fillStyle = hexA(th.g2, 0.8);
        g.fillRect(lx, Math.max(0, dep2 - 2), 1, 2);
        if (hash(lx, v * 3) > 0.6) { g.fillStyle = hexA(th.g3, 0.85); g.fillRect(lx, Math.max(0, dep2 - 1), 1, 1); }
      }
      g.fillStyle = hexA(P.shade(th.g3, 0.3), 0.5); g.fillRect(0, 0, T, 1);
      /* 풀 아래 그늘 */
      g.fillStyle = 'rgba(0,0,0,0.26)'; g.fillRect(0, lip + 1, T, 1);
      /* 흘러내린 풀잎 */
      for (var i = 0; i < 10; i++) {
        var lxx = Math.floor(hash(v * 17 + i, i * 3 + 1) * T);
        var lh = 2 + Math.floor(hash(i + 2, v * 5) * 5);
        g.fillStyle = i % 3 ? th.g1 : th.g3;
        g.fillRect(lxx, lip + 1, 1, lh);
      }
    }
    /* 테두리 — 이웃이 벽이 아닌 쪽만 (벽끼리 이어진 곳은 선을 긋지 않는다) */
    if (!leftW) { g.fillStyle = hexA(P.shade(face, 0.5), 0.34); g.fillRect(0, 0, 1, T); }
    if (!rightW) { g.fillStyle = 'rgba(0,0,0,0.40)'; g.fillRect(T - 1, 0, 1, T); g.fillStyle = 'rgba(0,0,0,0.22)'; g.fillRect(T - 2, 0, 1, T); }
    if (!cap) { g.fillStyle = 'rgba(0,0,0,0.18)'; g.fillRect(0, 0, T, 1); }
    if (bottom) {
      var sg = g.createLinearGradient(0, T - 10, 0, T);
      sg.addColorStop(0, 'rgba(0,0,0,0)'); sg.addColorStop(1, 'rgba(0,0,0,0.55)');
      g.fillStyle = sg; g.fillRect(0, T - 10, T, 10);
      g.fillStyle = 'rgba(0,0,0,0.4)'; g.fillRect(0, T - 1, T, 1);
    }
    CLIFFC[key] = cv2;
    return cv2;
  }
  /* 소품 그림 열쇠 — 지역에 맞는 나무·돌·유적 */
  function propOf(kind, theme) {
    if (kind === 'tree') {
      if (theme === 'snow') return 'snowpine';
      if (theme === 'desert') return 'palm';
      if (theme === 'dark') return 'tree';
      if (theme === 'volcano') return null;
      return 'tree';
    }
    if (kind === 'pine') return theme === 'snow' ? 'snowpine' : 'pine';
    if (kind === 'rock') return theme === 'volcano' ? 'lavarock' : 'rock';
    if (kind === 'pillar') return theme === 'desert' ? 'sandstone' : 'obelisk';
    if (kind === 'crystal') return 'crystal';
    if (kind === 'bush') return 'bush';
    if (kind === 'palm') return 'palm';
    if (kind === 'cactus') return 'cactus';
    if (kind === 'stump') return 'stump';
    if (kind === 'lamp') return 'lamp';
    if (kind === 'arch') return 'arch';
    if (kind === 'stairs') return 'stairs';
    if (kind === 'chest') return 'chest';
    if (kind === 'sandstone') return 'sandstone';
    if (kind === 'obelisk') return 'obelisk';
    return null;
  }
  var PROPH = { tree: 96, pine: 104, snowpine: 100, palm: 100, bush: 40, rock: 36, lavarock: 40, crystal: 46,
    obelisk: 72, sandstone: 66, cactus: 52, stump: 26, lamp: 76, arch: 92, stairs: 44, chest: 30 };
  function drawPropSprite(g, kind, theme, x, y, v, scaleMul) {
    var name = propOf(kind, theme);
    if (!name) return false;
    var im = artImg('prop_' + name);
    if (!im) return false;
    var hh = (PROPH[name] || 60) * (scaleMul || 1);
    var ww = hh * (im.width / im.height);
    var px0 = Math.round(x * 1 + T / 2 - ww / 2), py0 = Math.round(y + T - hh + 2);
    /* 그림자 */
    g.fillStyle = 'rgba(0,0,0,0.26)';
    g.beginPath(); g.ellipse(x + T / 2 + 2, y + T - 2, Math.min(16, ww * 0.34), 4.5, 0, 0, 6.283); g.fill();
    g.fillStyle = 'rgba(0,0,0,0.14)';
    g.beginPath(); g.ellipse(x + T / 2 + 4, y + T - 1, Math.min(19, ww * 0.42), 3, 0, 0, 6.283); g.fill();
    g.drawImage(im, px0, py0, Math.round(ww), Math.round(hh));
    return true;
  }

  function paintGround() {
    var m = cur();
    if (!m || !M) return;
    if (m.rv2 && window.RG_RV2) { RG_RV2.paintGround(M, m); return; }
    var th = themeId();
    var baseK = groundK(th);
    var cv2 = P.make(m.W * T, m.H * T), g = P.fit(cv2.getContext('2d'), false);
    var x, y, t, k, v;
    /* ---- 패스 1: 바닥 전체 ---- */
    for (y = 0; y < m.H; y++) for (x = 0; x < m.W; x++) {
      t = m.tiles[y][x]; v = t.v;
      var bk = baseK;
      if (t.k === 'cave') bk = 'cave';
      else if (t.k === 'floor') bk = 'floor';
      if (!drawTexAt(g, th, bk, x, y, x * T, y * T)) {
        var tc = tileCanvas(th, bk, v);
        if (tc) g.drawImage(tc, x * T, y * T); else P.tile(g, th, bk, x, y, v);
      }
    }
    /* ---- 패스 2: 길·돌바닥 (둥근 오토타일) ---- */
    for (y = 0; y < m.H; y++) for (x = 0; x < m.W; x++) {
      t = m.tiles[y][x]; k = t.k;
      if (!isOpenK(k)) continue;
      if (k === baseK) continue;
      var mk = shapeMask(m, x, y);
      var vv2 = Math.floor(hash(x * 7 + 3, y * 11 + 5) * TILEV);
      g.save();
      roundPath(g, x * T, y * T, mk);
      g.clip();
      if (!drawTexAt(g, th, k, x, y, x * T, y * T)) P.tile(g, th, k, x, y, t.v);
      g.restore();
      var ec = edgeCv(th, k, mk, vv2);
      if (ec) g.drawImage(ec, x * T, y * T);
    }
    /* ---- 액체 깊이 지도: 물가일수록 밝고 깊을수록 어둡게 ---- */
    m.wdist = [];
    var qq = [], W2 = m.W, H2 = m.H;
    for (y = 0; y < H2; y++) { m.wdist[y] = []; for (x = 0; x < W2; x++) m.wdist[y][x] = isLiquidK(m.tiles[y][x].k) ? 99 : 0; }
    for (y = 0; y < H2; y++) for (x = 0; x < W2; x++) {
      if (m.wdist[y][x] !== 0) continue;
      if (y > 0 && m.wdist[y - 1][x] === 99) { m.wdist[y - 1][x] = 1; qq.push([x, y - 1]); }
      if (y + 1 < H2 && m.wdist[y + 1][x] === 99) { m.wdist[y + 1][x] = 1; qq.push([x, y + 1]); }
      if (x > 0 && m.wdist[y][x - 1] === 99) { m.wdist[y][x - 1] = 1; qq.push([x - 1, y]); }
      if (x + 1 < W2 && m.wdist[y][x + 1] === 99) { m.wdist[y][x + 1] = 1; qq.push([x + 1, y]); }
    }
    while (qq.length) {
      var qc = qq.shift(), qd = m.wdist[qc[1]][qc[0]] + 1;
      var nb4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
      for (var qi2 = 0; qi2 < 4; qi2++) {
        var qx2 = qc[0] + nb4[qi2][0], qy2 = qc[1] + nb4[qi2][1];
        if (!inb(m, qx2, qy2)) continue;
        if (m.wdist[qy2][qx2] === 99) { m.wdist[qy2][qx2] = qd; qq.push([qx2, qy2]); }
      }
    }
    /* ---- 패스 3: 물·용암·구름바다 + 기슭 ---- */
    for (y = 0; y < m.H; y++) for (x = 0; x < m.W; x++) {
      t = m.tiles[y][x]; k = t.k;
      if (!isLiquidK(k)) continue;
      var dm = (m.wdist && m.wdist[y] && m.wdist[y][x]) || 0;
      var THO = P.TH[th] || P.TH.forest;
      var DEEP = k === 'lava' ? '#8a2a0c' : (k === 'void' ? '#c8dcf0' : THO.water);
      var SHAL = k === 'lava' ? '#ffb15a' : (k === 'void' ? '#ffffff' : THO.water2);
      var f = Math.min(1, dm / 3);
      g.fillStyle = (P.mix ? P.mix(DEEP, SHAL, 0.42 - f * 0.30) : DEEP);
      g.fillRect(x * T, y * T, T, T);
      if (k === 'void') {
        g.fillStyle = 'rgba(255,255,255,' + (0.20 + 0.1 * Math.sin(x + y)).toFixed(2) + ')';
        g.fillRect(x * T, y * T, T, T);
      } else {
        for (var nz = 0; nz < 12; nz++) {
          var nx3 = Math.floor(hash(x * 13 + nz, y * 7 + 1) * T), ny3 = Math.floor(hash(y * 11 + nz, x * 5 + 3) * T);
          g.fillStyle = hash(nz, x + y) > 0.5 ? 'rgba(255,255,255,0.05)' : 'rgba(0,10,20,0.07)';
          g.fillRect(x * T + nx3, y * T + ny3, 1, 1);
        }
      }
      var land = [];
      if (y > 0 && !isLiquidK(m.tiles[y - 1][x].k)) land.push('n');
      if (y < m.H - 1 && !isLiquidK(m.tiles[y + 1][x].k)) land.push('s');
      if (x > 0 && !isLiquidK(m.tiles[y][x - 1].k)) land.push('w');
      if (x + 1 < m.W && !isLiquidK(m.tiles[y][x + 1].k)) land.push('e');
      for (var li = 0; li < land.length; li++) {
        var sd = land[li];
        if (sd === 'n' || sd === 's') {
          var yy0 = sd === 'n' ? y * T : y * T + T - 3;
          g.fillStyle = 'rgba(8,24,34,0.42)'; g.fillRect(x * T, yy0, T, 2);
          g.fillStyle = 'rgba(210,240,255,0.20)'; g.fillRect(x * T + 2, yy0 + (sd === 'n' ? 2 : -1), T - 4, 1);
        } else {
          var xx0 = sd === 'w' ? x * T : x * T + T - 3;
          g.fillStyle = 'rgba(8,24,34,0.42)'; g.fillRect(xx0, y * T, 2, T);
          g.fillStyle = 'rgba(210,240,255,0.20)'; g.fillRect(xx0 + (sd === 'w' ? 2 : -1), y * T + 2, 1, T - 4);
        }
        /* 땅에서 물로 흘러드는 풀 — 물가가 사각형으로 보이지 않게 */
        var THO2 = P.TH[th] || P.TH.forest;
        for (var fp = 0; fp < T; fp++) {
          var wv = Math.sin((fp + x * 7 + y * 13) * 0.5) * 1.5 + hash(fp, x + y) * 1.2;
          var dp = 1 + Math.max(0, Math.round(wv));
          for (var dd = 0; dd < dp; dd++) {
            var fx2, fy2;
            if (sd === 'n') { fx2 = x * T + fp; fy2 = y * T + dd; }
            else if (sd === 's') { fx2 = x * T + fp; fy2 = y * T + T - 1 - dd; }
            else if (sd === 'w') { fx2 = x * T + dd; fy2 = y * T + fp; }
            else { fx2 = x * T + T - 1 - dd; fy2 = y * T + fp; }
            g.fillStyle = hash(fp * 3, dd + x) > 0.5 ? THO2.g1 : THO2.g2;
            g.fillRect(fx2, fy2, 1, 1);
          }
        }
        for (var pb = 0; pb < 3; pb++) {
          var bx2 = x * T + Math.floor(hash(x * 7 + pb, y * 11 + li) * T);
          var by2 = y * T + Math.floor(hash(y * 5 + pb, x * 3 + li) * T);
          g.fillStyle = pb % 2 ? 'rgba(160,150,130,0.55)' : 'rgba(120,112,96,0.5)';
          g.fillRect(bx2, by2, 2, 1);
        }
      }
      /* 모서리 둥글게 — 액체가 땅 모서리를 파고들지 않게 */
      var wm = 0;
      if (y > 0 && isLiquidK(m.tiles[y - 1][x].k)) wm |= 1;
      if (y < m.H - 1 && isLiquidK(m.tiles[y + 1][x].k)) wm |= 2;
      if (x > 0 && isLiquidK(m.tiles[y][x - 1].k)) wm |= 4;
      if (x + 1 < m.W && isLiquidK(m.tiles[y][x + 1].k)) wm |= 8;
      var r = 8;
      var cut = [];
      if (!(wm & 1) && !(wm & 4)) cut.push('nw');
      if (!(wm & 1) && !(wm & 8)) cut.push('ne');
      if (!(wm & 2) && !(wm & 4)) cut.push('sw');
      if (!(wm & 2) && !(wm & 8)) cut.push('se');
      if (cut.length) {
        var gtc = tileCanvas(th, baseK, v);
        g.save();
        g.beginPath();
        for (var ci = 0; ci < cut.length; ci++) {
          var cq2 = cut[ci];
          if (cq2 === 'nw') { g.moveTo(x * T, y * T); g.lineTo(x * T + r, y * T); g.lineTo(x * T, y * T + r); }
          else if (cq2 === 'ne') { g.moveTo(x * T + T, y * T); g.lineTo(x * T + T - r, y * T); g.lineTo(x * T + T, y * T + r); }
          else if (cq2 === 'sw') { g.moveTo(x * T, y * T + T); g.lineTo(x * T + r, y * T + T); g.lineTo(x * T, y * T + T - r); }
          else { g.moveTo(x * T + T, y * T + T); g.lineTo(x * T + T - r, y * T + T); g.lineTo(x * T + T, y * T + T - r); }
          g.closePath();
        }
        g.clip();
        if (gtc) g.drawImage(gtc, x * T, y * T); else P.tile(g, th, baseK, x, y, v);
        g.restore();
        /* 깎아낸 모서리에 물빛 테 */
        g.fillStyle = 'rgba(8,24,34,0.34)';
        for (var cj = 0; cj < cut.length; cj++) {
          var cq3 = cut[cj];
          if (cq3 === 'nw') g.fillRect(x * T + r - 1, y * T, 2, 2);
          else if (cq3 === 'ne') g.fillRect(x * T + T - r - 1, y * T, 2, 2);
          else if (cq3 === 'sw') g.fillRect(x * T + r - 1, y * T + T - 2, 2, 2);
          else g.fillRect(x * T + T - r - 1, y * T + T - 2, 2, 2);
        }
      }
    }
    /* ---- 다리 정리: 물과 맞닿지 않은 다리는 길로 되돌린다 ---- */
    for (y = 1; y < m.H - 1; y++) for (x = 1; x < m.W - 1; x++) {
      if (m.tiles[y][x].k !== 'bridge') continue;
      var hasW = false;
      [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) {
        var q2 = m.tiles[y + d[1]] && m.tiles[y + d[1]][x + d[0]];
        if (q2 && (q2.k === 'water' || q2.k === 'lava')) hasW = true;
      });
      if (!hasW) m.tiles[y][x].k = 'path';
    }
    /* ---- 패스 3.5: 다리 ---- */
    for (y = 0; y < m.H; y++) for (x = 0; x < m.W; x++) {
      t = m.tiles[y][x];
      if (t.k !== 'bridge') continue;
      var px0 = x * T, py0 = y * T;
      var lk = x > 0 ? m.tiles[y][x - 1].k : null, rk = x + 1 < m.W ? m.tiles[y][x + 1].k : null;
      var uk = y > 0 ? m.tiles[y - 1][x].k : null, dk = y + 1 < m.H ? m.tiles[y + 1][x].k : null;
      var walkH = (lk === 'bridge' || lk === 'path' || lk === 'stone') || (rk === 'bridge' || rk === 'path' || rk === 'stone');
      /* 물 위 그늘 */
      g.fillStyle = 'rgba(0,0,0,0.34)'; g.fillRect(px0 + 1, py0 + 2, T - 2, T - 2);
      /* 판자 바닥 */
      g.fillStyle = '#6b4a2c'; g.fillRect(px0 + 1, py0 + 1, T - 2, T - 2);
      for (var pk = 0; pk < 6; pk++) {
        g.fillStyle = pk % 2 ? '#8a6238' : '#7a5530';
        if (walkH) g.fillRect(px0 + 2 + pk * 5, py0 + 1, 4, T - 2);
        else g.fillRect(px0 + 1, py0 + 2 + pk * 5, T - 2, 4);
      }
      /* 판자 이음 */
      g.fillStyle = 'rgba(40,26,14,0.45)';
      for (var pj = 0; pj < 6; pj++) {
        if (walkH) g.fillRect(px0 + 6 + pj * 5, py0 + 1, 1, T - 2);
        else g.fillRect(px0 + 1, py0 + 6 + pj * 5, T - 2, 1);
      }
      /* 난간 — 걷는 축의 양옆 */
      g.fillStyle = '#5a3d22';
      if (walkH) {
        g.fillRect(px0 + 1, py0, T - 2, 4);
        g.fillRect(px0 + 1, py0 + T - 4, T - 2, 4);
        g.fillStyle = '#3d2915';
        g.fillRect(px0 + 1, py0 + 3, T - 2, 1); g.fillRect(px0 + 1, py0 + T - 4, T - 2, 1);
      } else {
        g.fillRect(px0, py0 + 1, 4, T - 2);
        g.fillRect(px0 + T - 4, py0 + 1, 4, T - 2);
        g.fillStyle = '#3d2915';
        g.fillRect(px0 + 3, py0 + 1, 1, T - 2); g.fillRect(px0 + T - 4, py0 + 1, 1, T - 2);
      }
      /* 난간 기둥 */
      g.fillStyle = '#4a3320';
      if (walkH) { g.fillRect(px0 + 3, py0, 3, 4); g.fillRect(px0 + T - 6, py0, 3, 4); g.fillRect(px0 + 3, py0 + T - 4, 3, 4); g.fillRect(px0 + T - 6, py0 + T - 4, 3, 4); }
      else { g.fillRect(px0, py0 + 3, 4, 3); g.fillRect(px0, py0 + T - 6, 4, 3); g.fillRect(px0 + T - 4, py0 + 3, 4, 3); g.fillRect(px0 + T - 4, py0 + T - 6, 4, 3); }
    }
    /* ---- 패스 4: 절벽 ---- */
    for (y = 0; y < m.H; y++) for (x = 0; x < m.W; x++) {
      t = m.tiles[y][x]; k = t.k;
      if (k !== 'wall' && k !== 'cavewall') continue;
      var cap = !(y > 0 && (m.tiles[y - 1][x].k === 'wall' || m.tiles[y - 1][x].k === 'cavewall'));
      var bottom = !(y + 1 < m.H && (m.tiles[y + 1][x].k === 'wall' || m.tiles[y + 1][x].k === 'cavewall'));
      var lw = x > 0 && (m.tiles[y][x - 1].k === 'wall' || m.tiles[y][x - 1].k === 'cavewall');
      var rw = x + 1 < m.W && (m.tiles[y][x + 1].k === 'wall' || m.tiles[y][x + 1].k === 'cavewall');
      var cc = cliffCv(th, k, cap, bottom, lw, rw, Math.floor(hash(x * 5 + 1, y * 3 + 7) * TILEV));
      if (cc) g.drawImage(cc, x * T, y * T);
      else P.tile(g, th, k, x, y, t.v);
    }
    /* ---- 패스 5: 소품 (아래→위 순서로 겹침) ---- */
    var props = [];
    for (y = 0; y < m.H; y++) for (x = 0; x < m.W; x++) {
      t = m.tiles[y][x];
      if (!t.p) continue;
      props.push({ x: x, y: y, p: t.p, v: t.v, sc: t.psc || 1, glow: t.brazier, lamp: t.lamp });
    }
    props.sort(function (a, b) { return (a.y - b.y) || (a.x - b.x); });
    for (var pi = 0; pi < props.length; pi++) {
      var pp = props[pi];
      var drew = drawPropSprite(g, pp.p, th, pp.x * T, pp.y * T, pp.v, pp.sc);
      if (!drew) {
        var pr = P.prop(pp.p, th, pp.v);
        g.fillStyle = 'rgba(0,0,0,0.22)';
        g.beginPath(); g.ellipse(pp.x * T + 16, pp.y * T + T - 2, Math.min(15, pr.width * 0.36), 4.2, 0, 0, 6.283); g.fill();
        g.drawImage(pr, pp.x * T + T / 2 - pr.width / 2, pp.y * T + T - pr.height + 3);
      }
      if (pp.lamp || pp.glow) {
        var lx2 = pp.x * T + 16, ly2 = pp.y * T + 8;
        var gr = g.createRadialGradient(lx2, ly2, 2, lx2, ly2, 40);
        gr.addColorStop(0, 'rgba(255,196,120,0.40)');
        gr.addColorStop(0.5, 'rgba(255,170,90,0.14)');
        gr.addColorStop(1, 'rgba(255,150,60,0)');
        g.fillStyle = gr; g.fillRect(lx2 - 42, ly2 - 42, 84, 84);
      }
    }
    /* ---- 패스 6: 작은 장식 ---- */
    for (y = 0; y < m.H; y++) for (x = 0; x < m.W; x++) {
      t = m.tiles[y][x];
      if (!t.deco || window.__NODECO) continue;
      var dc = P.deco(t.deco, th, t.v);
      g.drawImage(dc, x * T, y * T);
    }
    /* ---- 패스 7: 절벽 아래 그늘·길 가장자리 ---- */
    for (y = 0; y < m.H; y++) for (x = 0; x < m.W; x++) {
      t = m.tiles[y][x];
      if (t.k !== 'wall' && t.k !== 'cavewall') continue;
      var below = (y + 1 < m.H) ? m.tiles[y + 1][x] : null;
      if (!below || below.k === 'wall' || below.k === 'cavewall') continue;
      for (var sh2 = 0; sh2 < 6; sh2++) {
        g.fillStyle = 'rgba(0,0,0,' + (0.24 - sh2 * 0.035).toFixed(2) + ')';
        g.fillRect(x * T, (y + 1) * T + sh2 * 2, T, 2);
      }
      for (var ru = 0; ru < 3; ru++) {
        if (hash(x * 7 + ru, y * 3) < 0.55) continue;
        var rxr = x * T + 4 + Math.floor(hash(x + ru * 5, y) * 24);
        var ryr = (y + 1) * T + 12 + Math.floor(hash(x + ru, y + 2) * 10);
        g.fillStyle = 'rgba(0,0,0,0.24)'; g.fillRect(rxr, ryr + 1, 3, 2);
        g.fillStyle = '#8a8072'; g.fillRect(rxr, ryr, 2, 1);
        g.fillStyle = '#a89c88'; g.fillRect(rxr, ryr, 1, 1);
      }
    }
    m.bg = cv2;
    m.bgKey = M.layer;
  }

  function themeId() { return M.layer === 'cave' ? M.R.cave.theme : M.R.theme; }

  function drawTileAnim(g, m, t) {
    var th = themeId();
    var x0 = Math.max(0, Math.floor(M.camX / T)), y0 = Math.max(0, Math.floor(M.camY / T));
    var x1 = Math.min(m.W - 1, Math.ceil((M.camX + M.bw) / T)), y1 = Math.min(m.H - 1, Math.ceil((M.camY + M.bh) / T));
    for (var y = y0; y <= y1; y++) for (var x = x0; x <= x1; x++) {
      var tile = m.tiles[y][x];
      var sx = x * T - M.camX, sy = y * T - M.camY;
      if (tile.k === 'water') {
        /* 물결 — 세 줄의 하이라이트가 각자 다른 속도로 흔들린다 */
        var w1 = Math.sin(t / 430 + x * 0.9 + y * 0.5), w2 = Math.sin(t / 610 + x * 0.4 - y * 0.7), w3 = Math.sin(t / 330 + y * 0.6 + x * 1.2);
        P.rect(g, sx + 5 + Math.round(w1 * 2), sy + 7, 9 + (w2 > 0 ? 2 : 0), 1, 'rgba(220,245,255,0.34)');
        P.rect(g, sx + 17 + Math.round(w2 * 2), sy + 15, 7, 1, 'rgba(210,240,255,0.22)');
        P.rect(g, sx + 4 + Math.round(w3 * 2), sy + 23, 6, 1, 'rgba(200,235,255,0.16)');
        P.px(g, sx + 12 + Math.round(w2 * 3), sy + 12, 'rgba(255,255,255,0.30)');
        /* 물가 포말 — 맡닿은 땅 쪽으로 하얀 거품 */
        var foam = 0.18 + 0.10 * Math.sin(t / 260 + x + y);
        if (y > 0 && m.tiles[y - 1][x].k !== 'water' && m.tiles[y - 1][x].k !== 'bridge') {
          P.rect(g, sx + 2, sy, T - 4, 1, 'rgba(235,250,255,' + foam.toFixed(2) + ')');
          P.rect(g, sx + 6 + Math.round(w1 * 2), sy + 1, 8, 1, 'rgba(235,250,255,' + (foam * 0.7).toFixed(2) + ')');
        }
      } else if (tile.k === 'lava') {
        var gl = 0.35 + 0.28 * Math.sin(t / 300 + x * 1.3 + y);
        var gl2 = 0.3 + 0.25 * Math.sin(t / 520 + x * 0.7 - y * 1.1);
        P.rect(g, sx + 3, sy + 9 + Math.round(gl2 * 2), 13, 2, 'rgba(255,200,110,' + gl.toFixed(2) + ')');
        P.rect(g, sx + 18, sy + 20, 9, 2, 'rgba(255,170,80,' + (gl2 * 0.9).toFixed(2) + ')');
        P.px(g, sx + 8 + Math.round(gl * 3), sy + 24, 'rgba(255,246,200,' + (gl + 0.2).toFixed(2) + ')');
        P.px(g, sx + 24, sy + 6 + Math.round(gl2 * 3), 'rgba(255,232,170,' + (gl2 + 0.25).toFixed(2) + ')');
        /* 열기 — 바닥 가까운 용암에서 피어오르는 아지랭이 */
        if (Math.sin(t / 900 + x * 2 + y) > 0.55) P.px(g, sx + 16, sy + 3, 'rgba(255,180,90,0.18)');
      }
      if (tile.feat) drawFeat(g, tile, x, y, sx, sy, t);
    }
    /* 동굴 횃불 */
    if (M.layer === 'cave') {
      for (var i = 0; i < m.torches.length; i++) {
        var tr = m.torches[i];
        var tx = tr.x * T - M.camX, ty = tr.y * T - M.camY;
        if (tx < -20 || ty < -20 || tx > M.bw + 20 || ty > M.bh + 20) continue;
        var pr = P.prop('torch', th, 0);
        g.drawImage(pr, tx + T / 2 - pr.width / 2, ty + T - pr.height + 2);
      }
    }
  }

  function drawFeat(g, tile, x, y, sx, sy, t) {
    var th = themeId();
    var k = tile.feat;
    if (k === 'chest') {
      if (tile.used) {
        P.rect(g, sx + 6, sy + 14, 20, 10, '#5a4028');
        P.rect(g, sx + 6, sy + 12, 20, 4, '#6b4f30');
        P.rect(g, sx + 6, sy + 12, 20, 1, '#8a6a45');
      } else {
        var pr = P.prop('chest', th, 0);
        g.drawImage(pr, sx + T / 2 - pr.width / 2, sy + T - pr.height + 2);
        var gl = 0.25 + 0.2 * Math.sin(t / 520 + x);
        P.rect(g, sx + 14, sy + 1, 4, 2, 'rgba(255,225,150,' + gl.toFixed(2) + ')');
      }
    } else if (k === 'camp') {
      var cp = P.prop('camp', th, 0);
      g.drawImage(cp, sx + T / 2 - cp.width / 2, sy + T - cp.height + 2);
      if (tile.used < 2) {
        var fl = 0.6 + 0.4 * Math.sin(t / 120 + x * 2);
        P.ell(g, sx + 16, sy + 22, 7, 6, 'rgba(255,170,80,' + (fl * 0.5).toFixed(2) + ')');
        P.ell(g, sx + 16, sy + 22, 3, 4, '#ffe6a0');
      }
    } else if (k === 'monument') {
      var monSpr = artImg('prop_obelisk');
      if (monSpr) {
        var mh2 = 64, mw2 = mh2 * (monSpr.width / monSpr.height);
        g.fillStyle = 'rgba(0,0,0,0.26)';
        g.beginPath(); g.ellipse(sx + 16, sy + T - 2, mw2 * 0.34, 4, 0, 0, 6.283); g.fill();
        g.drawImage(monSpr, Math.round(sx + 16 - mw2 / 2), Math.round(sy + T - mh2 + 2), Math.round(mw2), mh2);
      } else {
        var mp = P.prop('monument', th, 0);
        g.drawImage(mp, sx + T / 2 - mp.width / 2, sy + T - mp.height + 2);
      }
      if (!tile.used) P.px(g, sx + 16, sy + 4, 'rgba(190,225,255,' + (0.4 + 0.3 * Math.sin(t / 400 + y)).toFixed(2) + ')');
    } else if (k === 'spring') {
      var sp = P.prop('spring', th, 0);
      g.drawImage(sp, sx + T / 2 - sp.width / 2, sy + T - sp.height + 2);
    } else if (k === 'exit') {
      var ep = P.prop('exit', th, 0);
      g.drawImage(ep, sx + T / 2 - ep.width / 2, sy + T - ep.height + 2);
      P.ring(g, sx + 16, sy + 12, 12 + Math.sin(t / 300) * 2, 14, 'rgba(200,240,255,0.6)');
    } else if (k === 'boss') {
      if (!M.bossDead) {
        var bp = P.prop('boss', th, 0);
        g.drawImage(bp, sx + T / 2 - bp.width / 2, sy + T - bp.height + 2);
        P.ell(g, sx + 16, sy + 16, 10, 10, 'rgba(255,80,60,' + (0.25 + 0.2 * Math.sin(t / 260)).toFixed(2) + ')');
      }
    } else if (k === 'cave') {
      var ch = P.prop('cavehole', th, 0);
      g.drawImage(ch, sx + T / 2 - ch.width / 2, sy + T - ch.height + 2);
      P.ell(g, sx + 16, sy + 18, 12, 10, 'rgba(20,12,30,0.9)');
    } else if (k === 'petEgg' || k === 'starEgg') {
      var ep2 = P.prop(k, th, 0);
      var eby = sy + T - ep2.height + 2 + Math.round(Math.sin(t / 420 + x) * 1.5);
      g.drawImage(ep2, sx + T / 2 - ep2.width / 2, eby);
      var egl = 0.28 + 0.22 * Math.sin(t / 300 + x);
      P.ell(g, sx + 16, eby + 20, 11, 4, (k === 'starEgg' ? 'rgba(170,220,255,' : 'rgba(226,196,255,') + egl.toFixed(2) + ')');
      P.px(g, sx + 16, eby - 3, 'rgba(255,255,255,' + (0.4 + 0.3 * Math.sin(t / 240)).toFixed(2) + ')');
    } else if (k === 'altar') {
      var ap = P.prop('altar', th, 0);
      g.drawImage(ap, sx + T / 2 - ap.width / 2, sy + T - ap.height + 2);
      var ag = 0.35 + 0.25 * Math.sin(t / 380 + x);
      P.ell(g, sx + 16, sy + 6, 10, 4, 'rgba(160,220,255,' + ag.toFixed(2) + ')');
    } else if (k === 'lever') {
      var lp = P.prop('lever', th, tile.used ? 1 : 0);
      g.drawImage(lp, sx + T / 2 - lp.width / 2, sy + T - lp.height + 2);
      if (!tile.used) P.px(g, sx + 16, sy + 4, 'rgba(255,230,140,' + (0.4 + 0.3 * Math.sin(t / 260)).toFixed(2) + ')');
    } else if (k === 'gate') {
      var gp = P.prop('gate', th, 0);
      g.drawImage(gp, sx + T / 2 - gp.width / 2, sy + T - gp.height + 2);
    } else if (k === 'teleport') {
      var tp = P.prop('teleport', th, 0);
      g.drawImage(tp, sx + T / 2 - tp.width / 2, sy + T - tp.height + 2);
      P.ring(g, sx + 16, sy + 20, 14 + Math.sin(t / 300) * 2, 7, 'rgba(190,235,255,0.5)');
    } else if (k === 'trap') {
      if (!tile.trapDone) {
        var trp = P.prop('trap', th, 0);
        g.globalAlpha = 0.55;
        g.drawImage(trp, sx + T / 2 - trp.width / 2, sy + T - trp.height + 2);
        g.globalAlpha = 1;
      }
    } else if (k === 'stele') {
      var sp2 = P.prop('stele', th, 0);
      g.drawImage(sp2, sx + T / 2 - sp2.width / 2, sy + T - sp2.height + 2);
      if (!tile.used) P.px(g, sx + 16, sy + 2, 'rgba(200,225,255,' + (0.3 + 0.25 * Math.sin(t / 420)).toFixed(2) + ')');
    } else if (k === 'statue') {
      var stp = P.prop('statue', th, 0);
      g.drawImage(stp, sx + T / 2 - stp.width / 2, sy + T - stp.height + 2);
      if (!tile.used) P.ell(g, sx + 16, sy + 26, 12, 5, 'rgba(255,235,180,' + (0.10 + 0.06 * Math.sin(t / 500)).toFixed(2) + ')');
    } else if (k === 'fallen') {
      if (!tile.used) {
        var fp = P.prop('fallen', th, 0);
        g.drawImage(fp, sx + T / 2 - fp.width / 2, sy + T - fp.height + 2);
        P.px(g, sx + 22, sy + 6, 'rgba(255,120,110,' + (0.4 + 0.3 * Math.sin(t / 240)).toFixed(2) + ')');
      }
    } else if (k === 'stall') {
      var stl = P.prop('stall', th, 0);
      g.drawImage(stl, sx + T / 2 - stl.width / 2, sy + T - stl.height + 2);
    } else if (k === 'elite') {
      P.ell(g, sx + 16, sy + 18, 14, 8, 'rgba(255,90,70,0.18)');
      P.rect(g, sx + 14, sy + 6, 4, 14, '#ff8a7a'); P.rect(g, sx + 8, sy + 12, 16, 4, '#ff8a7a');
    }
  }

  function drawEntities(g, m, t) {
    var list = [];
    for (var i = 0; i < m.foes.length; i++) {
      var f = m.foes[i];
      if (!f.alive) continue;
      var fx = f.x * T - M.camX, fy = f.y * T - M.camY;
      if (fx < -80 || fy < -80 || fx > M.bw + 80 || fy > M.bh + 80) continue;
      list.push({ y: fy + T, fn: function (g, f, fx, fy, t) {
        var ai = artImg('mon_' + f.kind);
        var tall = f.boss ? 74 : (f.elite ? 60 : 46);
        var bob2 = Math.round(Math.sin(t / 380 + (f.bob || 0)) * 1.5);
        if (ai) {
          var w2 = tall * (ai.width / ai.height);
          P.ell(g, fx + 16, fy + 29, w2 * 0.32, 4, 'rgba(0,0,0,0.30)');
          g.drawImage(ai, Math.round(fx + 16 - w2 / 2), Math.round(fy + 31 - tall + bob2), Math.round(w2), tall);
        } else {
          var spr = P.monster(f.kind, Math.floor(t / 260 + f.bob) % 2, 1);
          var sc = P.monSize(f.kind, f.boss, f.elite) * (f.elite ? 1.12 : 1);
          var w = spr.width * sc, h = spr.height * sc;
          P.ell(g, fx + 16, fy + 29, w * 0.32, 4, 'rgba(0,0,0,0.30)');
          g.drawImage(spr, Math.round(fx + 16 - w / 2), Math.round(fy + 31 - h), Math.round(w), Math.round(h));
        }
        if (f.hp < f.hpMax) {
          P.rect(g, fx + 6, fy - 3, 20, 3, 'rgba(0,0,0,0.6)');
          P.rect(g, fx + 6, fy - 3, Math.max(2, Math.round(20 * f.hp / f.hpMax)), 3, '#e05545');
          P.rect(g, fx + 6, fy - 3, Math.max(2, Math.round(20 * f.hp / f.hpMax)), 1, '#ff8a6a');
        }
        if (f.treasure) P.px(g, fx + 16, fy - 6 + Math.round(Math.sin(t / 200) * 2), 'rgba(255,235,140,0.9)');
      }, args: [f, fx, fy, t] });
    }
    for (var n = 0; n < m.npcs.length; n++) {
      var np = m.npcs[n];
      var nx = np.x * T - M.camX, ny = np.y * T - M.camY;
      if (nx < -80 || ny < -80 || nx > M.bw + 80 || ny > M.bh + 80) continue;
      list.push({ y: ny + T, fn: function (g, np, nx, ny, t) {
        P.ell(g, nx + 16, ny + 29, 9, 3, 'rgba(0,0,0,0.30)');
        var spr = P.npc(np.k === 'knight' ? 'guard' : np.k, Math.floor(t / 420) % 3);
        var nsc2 = P.fitH(spr, P.npcPx(np.k));   /* 깊은 숲·동굴의 어른 NPC — 마을과 같은 키 기준 */
        g.drawImage(spr, Math.round(nx + 16 - spr.width * nsc2 / 2), Math.round(ny + 31 - spr.height * nsc2),
                    Math.round(spr.width * nsc2), Math.round(spr.height * nsc2));
        P.npcProp(g, np.k, nx + 16, ny + 31, false, nsc2);
        /* 머리 위 직업 표시 */
        var col = np.k === 'merchant' ? '#e6c46f' : (np.k === 'sage' ? '#8ed0ff' : (np.k === 'knight' ? '#ff9a8a' : '#b9e08a'));
        P.rect(g, nx + 9, ny - 9, 15, 3, 'rgba(0,0,0,0.55)');
        P.rect(g, nx + 9, ny - 9, 15, 3, col);
        P.rect(g, nx + 9, ny - 9, 15, 1, 'rgba(255,255,255,0.5)');
      }, args: [np, nx, ny, t] });
    }
    /* 펫 — 딸의 바로 뒤 칸을 졸졸 따라온다 */
    if (window.RG_PET && RG_PET.hasPet && RG_PET.hasPet() && M.trail && M.trail.length) {
      var tr = M.trail[Math.min(1, M.trail.length - 1)];
      var ptx = tr.x * T - M.camX + T / 2, pty = tr.y * T - M.camY + T;
      list.push({ y: pty - 1, fn: function (g, ptx2, pty2, t2) {
        RG_PET.drawFollow(g, ptx2, pty2 - 6, t2, M.moving, M.dir === 'side' && !M.faceLeft);
      }, args: [ptx, pty, t] });
    }
    /* player */
    var pxs = M.wx * T - M.camX + T / 2, pys = M.wy * T - M.camY + T;
    list.push({ y: pys + 1, fn: function (g) {
      if (P.footShadow) P.footShadow(g, pxs, pys - 2, T, 0.34);
      else P.ell(g, pxs, pys - 3, 10, 3, 'rgba(0,0,0,0.34)');
      var band = RG.stageOf ? RG.stageOf(RG.S.age) : 'child';
      var out = RG.outfitOf ? RG.outfitOf() : 'basic';
      var fr = M.moving ? (1 + Math.floor(t / (STEP_MS * 0.42)) % 3) : 0;
      var spr = P.girl(band, out, M.dir, fr);
      var sc = P.girlScale(band);
      P.drawSpr(g, spr, pxs, pys, sc, M.dir === 'side' && M.faceLeft);
      if (M.buff) {
        P.px(g, pxs - 14, pys - 62, 'rgba(140,220,255,' + (0.5 + 0.4 * Math.sin(t / 200)).toFixed(2) + ')');
        P.px(g, pxs + 12, pys - 66, '#cfeaff');
        P.px(g, pxs - 10, pys - 72, '#e8f6ff');
      }
    } });
    list.sort(function (a, b) { return a.y - b.y; });
    for (var q = 0; q < list.length; q++) list[q].fn.apply(null, [g].concat(list[q].args || []));
    /* 위로 뜨는 대화 표시 */
    var near = npcNearby();
    if (near) {
      var ex = near.x * T - M.camX + 16, ey = near.y * T - M.camY - 14;
      P.rect(g, ex - 11, ey - 9, 22, 14, '#f6efdc');
      P.rect(g, ex - 11, ey - 9, 22, 2, '#b58b4a'); P.rect(g, ex - 11, ey + 4, 22, 2, '#b58b4a');
      P.rect(g, ex - 11, ey - 9, 2, 14, '#b58b4a'); P.rect(g, ex + 9, ey - 9, 2, 14, '#b58b4a');
      P.rect(g, ex - 4, ey - 4, 2, 2, '#5a4028'); P.rect(g, ex + 3, ey - 4, 2, 2, '#5a4028');
      P.rect(g, ex - 4, ey + 1, 8, 2, '#5a4028');
      P.rect(g, ex - 2, ey + 5, 5, 3, '#f6efdc');
    }
  }

  function darkness(g) {
    if (M.layer !== 'cave') return;
    var d = P.make(M.bw, M.bh), dg = d.getContext('2d');
    dg.fillStyle = 'rgba(6,5,12,0.50)';
    dg.fillRect(0, 0, M.bw, M.bh);
    dg.globalCompositeOperation = 'destination-out';
    var pxs = M.wx * T - M.camX + 16, pys = M.wy * T - M.camY + 16;
    var rad = Math.max(M.bw, M.bh) * 0.62 + Math.sin(M.t / 500) * 8;
    var gr = dg.createRadialGradient(pxs, pys, 14, pxs, pys, rad);
    gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(0.34, 'rgba(0,0,0,0.96)');
    gr.addColorStop(0.66, 'rgba(0,0,0,0.62)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    dg.fillStyle = gr; dg.beginPath(); dg.arc(pxs, pys, rad, 0, Math.PI * 2); dg.fill();
    var m = cur();
    for (var i = 0; i < m.torches.length; i++) {
      var tr = m.torches[i];
      var tx = tr.x * T - M.camX + 16, ty = tr.y * T - M.camY + 16;
      var r2 = 118 + Math.sin(M.t / 180 + i) * 8;
      var g2 = dg.createRadialGradient(tx, ty, 4, tx, ty, r2);
      g2.addColorStop(0, 'rgba(0,0,0,0.98)'); g2.addColorStop(0.5, 'rgba(0,0,0,0.66)'); g2.addColorStop(1, 'rgba(0,0,0,0)');
      dg.fillStyle = g2; dg.beginPath(); dg.arc(tx, ty, r2, 0, Math.PI * 2); dg.fill();
    }
    dg.globalCompositeOperation = 'source-over';
    g.drawImage(d, 0, 0);
    /* 따뜻한 횃불 빛 — 노이즈를 섞어 불꽃의 흔들림을 살린다 */
    g.globalCompositeOperation = 'lighter';
    for (var j = 0; j < m.torches.length; j++) {
      var t2 = m.torches[j];
      var x2 = t2.x * T - M.camX + 16, y2 = t2.y * T - M.camY + 12;
      if (x2 < -60 || y2 < -60 || x2 > M.bw + 60 || y2 > M.bh + 60) continue;
      var fl = 0.24 + 0.07 * Math.sin(M.t / 150 + j) + 0.03 * Math.sin(M.t / 71 + j * 2);
      var gr2 = g.createRadialGradient(x2, y2, 2, x2, y2, 76);
      gr2.addColorStop(0, 'rgba(255,180,100,' + fl.toFixed(2) + ')');
      gr2.addColorStop(0.45, 'rgba(255,140,60,' + (fl * 0.55).toFixed(2) + ')');
      gr2.addColorStop(1, 'rgba(255,120,40,0)');
      g.fillStyle = gr2; g.beginPath(); g.arc(x2, y2, 80, 0, Math.PI * 2); g.fill();
    }
    g.globalCompositeOperation = 'source-over';
  }

  /* ================= HD-2D 연출 (빛·날씨·입자·발자국) ================= */
  var LIGHT_TEX = null;
  function lightTex() {
    if (LIGHT_TEX) return LIGHT_TEX;
    var c = P.make(128, 128), g = c.getContext('2d');
    var gr = g.createRadialGradient(64, 64, 2, 64, 64, 62);
    gr.addColorStop(0, 'rgba(255,246,214,0.92)');
    gr.addColorStop(0.35, 'rgba(255,214,150,0.42)');
    gr.addColorStop(1, 'rgba(255,190,120,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    LIGHT_TEX = c;
    return c;
  }
  function makeParts() {
    var a = [];
    for (var i = 0; i < 30; i++) {
      a.push({ x: Math.random(), y: Math.random(), s: 0.4 + Math.random() * 0.9, p: Math.random() * 6.28, r: 0.6 + Math.random() * 1.8 });
    }
    return a;
  }
  function atmo(g, m, t) {
    var theme = themeId(), cave = M.layer === 'cave';
    var w = M.bw, h = M.bh;
    if (!M.parts) M.parts = makeParts();
    /* 보스 구역 진입 — 횃불 점화 · 하늘빛 전환 */
    var bd = 99;
    if (m.bossAt) bd = Math.max(Math.abs(m.bossAt.x - M.px), Math.abs(m.bossAt.y - M.py));
    if (!M.ignite && bd <= 6) {
      M.ignite = t;
      M.log = '횃불이 잇따라 타올랐다 — 보스의 기운이 짙어진다';
    }
    if (M.ignite) {
      var k = Math.min(1, (t - M.ignite) / 1400);
      M.skyShift = k;
      g.fillStyle = 'rgba(58,10,34,' + (0.16 * k).toFixed(3) + ')';
      g.fillRect(0, 0, w, h);
    }
    /* 발자국 — 눈·모래·동굴 흙에만 */
    var printOn = (theme === 'snow' || theme === 'volcano' || theme === 'dark' || cave);
    if (printOn) {
      for (var f = 0; f < M.foot.length; f++) {
        var ft = M.foot[f];
        var px2 = ft.x * T - M.camX + 16 + (f % 2 ? 4 : -4);
        var py2 = ft.y * T - M.camY + 22;
        if (px2 < -8 || py2 < -8 || px2 > w + 8 || py2 > h + 8) continue;
        var age = 1 - f / Math.max(1, M.foot.length);
        g.fillStyle = 'rgba(38,30,24,' + (0.20 * age + 0.05).toFixed(3) + ')';
        g.beginPath(); g.ellipse(px2, py2, 3.2, 1.7, (f % 2 ? 0.5 : -0.5), 0, 7); g.fill();
        g.fillStyle = 'rgba(255,255,255,' + (0.10 * age).toFixed(3) + ')';
        g.fillRect(px2 - 1, py2 - 3, 2, 1);
      }
    }
    /* 공기 입자 — 테마별 (최대 30개) */
    var col = theme === 'snow' ? '255,255,255' : (theme === 'volcano' ? '255,168,90' : (theme === 'dark' ? '190,140,255' : (theme === 'sky' ? '210,232,255' : '255,240,190')));
    var drift = theme === 'snow' ? 0.024 : (theme === 'volcano' ? -0.03 : 0.008);
    var n = cave ? 16 : 26;
    g.globalCompositeOperation = 'lighter';
    for (var i = 0; i < n; i++) {
      var pt = M.parts[i];
      var yy2 = ((pt.y + t * 0.00004 * pt.s * (drift < 0 ? 1 : 1.2)) % 1);
      if (drift < 0) yy2 = 1 - yy2;
      var xx2 = ((pt.x + Math.sin(t * 0.0002 + pt.p) * 0.03) % 1);
      var sx2 = xx2 * w, sy2 = yy2 * h;
      var al = theme === 'snow' ? 0.55 : (theme === 'volcano' ? 0.45 : 0.30) * (0.55 + 0.45 * Math.abs(Math.sin(t * 0.001 + pt.p)));
      g.fillStyle = 'rgba(' + col + ',' + al.toFixed(2) + ')';
      g.fillRect(sx2, sy2, pt.r, pt.r);
    }
    g.globalCompositeOperation = 'source-over';
    /* 숲 햇살 · 하늘 구름 · 온천/설원 안개 */
    if (!cave && theme === 'forest') {
      g.globalCompositeOperation = 'lighter';
      for (var b2 = 0; b2 < 3; b2++) {
        var bx2 = ((b2 * 0.31 + 0.1) * w + Math.sin(t * 0.0003 + b2) * 18);
        var gr2 = g.createLinearGradient(bx2, 0, bx2 + 60, h);
        gr2.addColorStop(0, 'rgba(255,244,190,0.10)');
        gr2.addColorStop(1, 'rgba(255,240,170,0)');
        g.fillStyle = gr2;
        g.beginPath();
        g.moveTo(bx2, 0); g.lineTo(bx2 + 34, 0); g.lineTo(bx2 + 96, h); g.lineTo(bx2 + 58, h);
        g.closePath(); g.fill();
      }
      g.globalCompositeOperation = 'source-over';
    } else if (!cave && theme === 'sky') {
      for (var c2 = 0; c2 < 5; c2++) {
        var cx2 = ((c2 * 0.22 + t * 0.000006 * (1 + c2 * 0.2)) % 1) * w;
        var cy2 = (0.12 + c2 * 0.17) * h;
        g.fillStyle = 'rgba(255,255,255,0.10)';
        g.beginPath(); g.ellipse(cx2, cy2, 60, 12, 0, 0, 7); g.fill();
      }
    } else if (cave) {
      /* 횃불·용암 빛 번짐 — 미리 구운 빛 이미지 */
      var lt = lightTex();
      g.globalCompositeOperation = 'lighter';
      for (var k2 = 0; k2 < m.torches.length && k2 < 8; k2++) {
        var tr = m.torches[k2];
        var lx = tr.x * T - M.camX + 16, ly = tr.y * T - M.camY + 10;
        if (lx < -80 || ly < -80 || lx > w + 80 || ly > h + 80) continue;
        var scl = 1.05 + 0.08 * Math.sin(t * 0.004 + k2);
        g.drawImage(lt, lx - 64 * scl, ly - 64 * scl, 128 * scl, 128 * scl);
      }
      g.globalCompositeOperation = 'source-over';
    }
  }

  /* ================= 필드 액션 (베기 / 조사) ================= */
  function facingCell() {
    if (!M) return null;
    var dx = 0, dy = 0;
    if (M.dir === 'up') dy = -1;
    else if (M.dir === 'down') dy = 1;
    else dx = M.faceLeft ? -1 : 1;
    var x = M.px + dx, y = M.py + dy;
    var m = cur();
    if (!inb(m, x, y)) return null;
    return { x: x, y: y, t: m.tiles[y][x] };
  }
  function expStats(m) {
    if (m._exp) return m._exp;
    var o = { chest: 0, elite: 0, secret: 0, boss: 0, runes: (m.runes || []).length };
    for (var y = 0; y < m.H; y++) for (var x = 0; x < m.W; x++) {
      var t = m.tiles[y][x];
      if (t.feat === 'chest') o.chest++;
      if (t.feat === 'elite') o.elite++;
    }
    o.secret = m.secretAt ? 1 : 0;
    o.boss = m.bossAt ? 1 : 0;
    m._exp = o;
    return o;
  }
  function expPct() {
    if (!M) return 0;
    var m = cur(), o = expStats(m), got = 0, tot = 0;
    var chests = 0, elites = 0;
    for (var y = 0; y < m.H; y++) for (var x = 0; x < m.W; x++) {
      var t = m.tiles[y][x];
      if (t.feat === 'chest') { tot++; if (t.used) chests++; }
      if (t.feat === 'elite') { tot++; if (M.eliteKilled) elites++; }
    }
    got += chests + (M.secretFound ? 1 : 0) + (M.eliteKilled ? Math.min(1, elites) : 0) + (M.bossDead ? 1 : 0);
    tot += (o.secret || 0) + (o.elite ? 0 : 0) + (o.boss || 0);
    if (m.runes && m.runes.length) { tot += 1; if ((m.runeStep || 0) >= m.runes.length) got += 1; }
    if (!tot) return 0;
    return Math.min(100, Math.round(got / tot * 100));
  }
  function doCut() {
    if (!M || M.over || busyDlg || BATTLE) return;
    var c = facingCell();
    if (!c) { flash('앞이 막혀 있다'); return; }
    var t = c.t, m = cur();
    if (t.crack) {
      t.crack = 0; t.p = null; t.block = false;
      t.k = M.layer === 'cave' ? 'cave' : (themeId() === 'snow' ? 'path' : 'path');
      M.secretOpen = 1;
      flash('금 간 바위를 깨뜨렸다! 숨겨진 길이 열렸다');
      sfx('hurt');
      paintGround(); render();
      return;
    }
    if (t.deco) {
      t.deco = null;
      if (Math.random() < 0.4) {
        var g2 = rnd(8, 26);
        M.gold += g2;
        flash('덤불을 베어 은화 ' + g2 + 'G를 찾았다');
        sfx('coin');
      } else { flash('덤불을 베어 길을 틔웠다'); sfx('click'); }
      paintGround(); render();
      return;
    }
    if (t.p === 'tree' && !t.block) { t.p = null; flash('나무를 베어냈다'); paintGround(); render(); return; }
    flash('벨 것이 없다');
  }
  function doProbe() {
    if (!M || M.over || busyDlg || BATTLE) return;
    var c = facingCell();
    if (!c) { flash('살펴볼 것이 없다'); return; }
    var t = c.t, m = cur();
    var f = t.feat;
    if (f === 'chest' && !t.used) { openChest(t); return; }
    if (f === 'camp') { useCamp(t); return; }
    if (f === 'spring') { useSpring(t); return; }
    if (f === 'monument' && !t.used) { useMonument(t); return; }
    if (f === 'altar') { openAltar(t); return; }
    if (f === 'stele') { readStele(t); return; }
    if (f === 'statue') { prayStatue(t); return; }
    if (f === 'fallen' && !t.used) { rescueFallen(t); return; }
    if (f === 'lever') { pullLever(t); return; }
    if (f === 'teleport') { t.x0 = c.x; t.y0 = c.y; useTeleport(t); return; }
    if (f === 'stall') { openPeddler(); return; }
    if (f === 'elite') { t.feat = null; startFight('elite', c.x, c.y); return; }
    if (f === 'boss' && !M.bossDead) { startFight('boss', c.x, c.y); return; }
    if (f === 'cave' && M.layer === 'field') { enterCave(); return; }
    if (f === 'exit') { flash(M.layer === 'cave' ? '동굴 출구다 — 밖으로 나가려면 발을 들여놓자' : '귀환 포탈이다'); return; }
    if (t.npc) { var nn = npcAt(c.x, c.y); if (nn) { talk(nn); return; } }
    if (t.crack) { flash('바위에 금이 가 있다 — 칼로 부술 수 있겠다'); return; }
    if (t.rune) { flash('고대 룬 발판이다 (' + t.rune + ') — 다른 룬과 순서를 맞춰 밟아야 한다'); return; }
    if (t.secret) { flash('벽이 유난히 얇다… 뭔가 숨겨져 있다'); return; }
    flash('살펴볼 것이 없다'); 
  }

  function draw(ts) {
    if (!M || !bctx) return;
    window.__EXF = (window.__EXF || 0) + 1;
    raf = null;
    var t = ts || now();
    var dt = lastT ? Math.min(120, t - lastT) : 16;
    lastT = t; M.t = t;
    if (M.moving) {
      var p = clamp((t - M.moveT) / STEP_MS, 0, 1);
      var e = p * p * (3 - 2 * p);
      M.wx = M.fx + (M.px - M.fx) * e;
      M.wy = M.fy + (M.py - M.fy) * e;
      if (p >= 1) { M.moving = false; M.wx = M.px; M.wy = M.py; }
    } else { M.wx = M.px; M.wy = M.py; }
    var m = cur();
    if (m && m.rv2 && window.RG_RV2) {
      RG_RV2.draw(M, m, t, dt, { buf: buf, bctx: bctx, ctx: ctx, mini: mini, mctx: mctx });
      loop();
      return;
    }
    var tx = M.wx * T + T / 2 - M.bw / 2;
    var ty = M.wy * T + T / 2 - M.bh / 2;
    tx = clamp(tx, 0, Math.max(0, m.W * T - M.bw));
    ty = clamp(ty, 0, Math.max(0, m.H * T - M.bh));
    if (!M.camInit) { M.camX = tx; M.camY = ty; M.camInit = true; }
    M.camX += (tx - M.camX) * Math.min(1, dt / 90);
    M.camY += (ty - M.camY) * Math.min(1, dt / 90);

    bctx.clearRect(0, 0, M.bw, M.bh);
    bctx.fillStyle = M.layer === 'cave' ? '#0a0710' : P.TH[themeId()].sky;
    bctx.fillRect(0, 0, M.bw, M.bh);
    if (m.bg) bctx.drawImage(m.bg, Math.round(M.camX), Math.round(M.camY), M.bw, M.bh, 0, 0, M.bw, M.bh);
    drawTileAnim(bctx, m, t);
    drawEntities(bctx, m, t);
    try { atmo(bctx, m, t); } catch (e0) {}
    darkness(bctx);
    /* cave vignette */
    if (M.layer !== 'cave') {
      var vg = bctx.createRadialGradient(M.bw / 2, M.bh / 2, Math.min(M.bw, M.bh) * 0.42, M.bw / 2, M.bh / 2, Math.max(M.bw, M.bh) * 0.8);
      vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.34)');
      bctx.fillStyle = vg; bctx.fillRect(0, 0, M.bw, M.bh);
    }
    /* blit crisply */
    ctx.clearRect(0, 0, M.vw, M.vh);
    P.fit(ctx, false);
    ctx.drawImage(buf, 0, 0, M.bw, M.bh, 0, 0, M.vw, M.vh);
    drawMini();
    loop();
  }
  function loop() {
    if (!M || raf) return;
    if (typeof requestAnimationFrame === 'function') raf = requestAnimationFrame(function (t) { raf = null; draw(t); });
  }

  function drawMini() {
    if (!mctx || !M) return;
    var m = cur(), mw = mini.width, mh = mini.height;
    var sx = mw / m.W, sy = mh / m.H;
    mctx.clearRect(0, 0, mw, mh);
    mctx.fillStyle = 'rgba(8,6,14,0.9)';
    mctx.fillRect(0, 0, mw, mh);
    for (var y = 0; y < m.H; y++) for (var x = 0; x < m.W; x++) {
      var t = m.tiles[y][x], seen = m.seen[y * m.W + x];
      if (!seen) continue;
      var col = t.k === 'water' ? '#3f7896' : t.k === 'lava' ? '#c2572a' : t.k === 'void' ? '#243046'
        : (t.k === 'path' || t.k === 'stone' || t.k === 'bridge') ? '#b9a886' : t.k === 'cave' ? '#6a5a48' : '#4a6b48';
      if (t.k === 'cavewall' || t.k === 'wall') col = '#2a2230';
      mctx.fillStyle = col;
      mctx.fillRect(Math.floor(x * sx), Math.floor(y * sy), Math.ceil(sx), Math.ceil(sy));
    }
    for (var yy = 0; yy < m.H; yy++) for (var xx = 0; xx < m.W; xx++) {
      if (!m.seen[yy * m.W + xx]) continue;
      var f = m.tiles[yy][xx].feat;
      var px2 = (xx + 0.5) * sx, py2 = (yy + 0.5) * sy;
      if (f === 'boss' && !M.bossDead) { mctx.fillStyle = '#ff5a45'; mctx.fillRect(px2 - 2, py2 - 2, 4, 4); }
      else if (f === 'cave') { mctx.fillStyle = '#8a6aff'; mctx.fillRect(px2 - 2, py2 - 1.5, 4, 3); }
      else if (f === 'exit') { mctx.fillStyle = '#8ecbff'; mctx.beginPath(); mctx.arc(px2, py2, 2, 0, 6.28); mctx.fill(); }
      else if (f === 'chest' && !m.tiles[yy][xx].used) { mctx.fillStyle = '#ffd166'; mctx.fillRect(px2 - 1, py2 - 1, 2, 2); }
      else if (f === 'camp') { mctx.fillStyle = '#ff9a5a'; mctx.fillRect(px2 - 1, py2 - 1, 2, 2); }
      else if (f === 'elite') { mctx.fillStyle = '#ff7060'; mctx.fillRect(px2 - 1.5, py2 - 1.5, 3, 3); }
      if (m.tiles[yy][xx].npc) { mctx.fillStyle = '#9fe08a'; mctx.fillRect(px2 - 1, py2 - 1, 2, 2); }
    }
    var ppx = (M.wx + 0.5) * sx, ppy = (M.wy + 0.5) * sy;
    mctx.fillStyle = '#fff6d8';
    mctx.fillRect(ppx - 1.5, ppy - 1.5, 3, 3);
    mctx.fillRect(ppx - 3, ppy - 0.5, 6, 1);
  }

  /* ================= HUD ================= */
  function render() {
    if (!M) return;
    var m = cur();
    var title = $('mapTitle');
    if (title) title.textContent = M.area.n + (M.layer === 'cave' ? ' · ' + M.R.cave.name : '');
    var st = $('mapStep');
    if (st) st.textContent = M.bossDead ? '보스 처치 완료' : (M.layer === 'cave' ? '동굴 탐험' : '탐험 중');
    var bar = $('mapStamBar');
    if (bar) bar.style.width = Math.max(0, Math.round(M.stam / M.stamMax * 100)) + '%';
    var num = $('mapStamNum'); if (num) num.textContent = Math.max(0, M.stam) + '/' + M.stamMax;
    var meta = $('mapMeta');
    if (meta) meta.textContent = '은화 ' + fmt(M.gold) + 'G · 보물 ' + M.chests + ' · 걸음 ' + M.steps + ' · 탐험 ' + expPct() + '%';
    var items = $('mapItems');
    if (items) items.innerHTML = '🧪 ×' + ((RG.S.items && RG.S.items.potion) || 0) +
      (M.buff ? ' · <span style="color:#8ed0ff">버프 ' + M.buff.steps + '걸음</span>' : '') +
      ' <button class="rg-btn" id="pxGearBtn" style="padding:2px 7px;font-size:9.5px;margin-left:4px">장비</button>';
    var gb = $('pxGearBtn');
    if (gb) gb.onclick = function () { sfx('click'); openGear(); };
    var obj = $('mapObjective');
    if (obj) obj.innerHTML = M.bossDead
      ? '보스를 쓰러뜨렸습니다. 귀환 포탈로 돌아가면 이번 무사수행이 끝납니다.'
      : (M.layer === 'cave'
        ? '동굴 깊은 곳 — <b>지역 보스</b>를 찾아 쓰러뜨리세요. 횃불 곁의 보물을 챙기세요.'
        : '갈림길을 따라 <b>동굴 입구</b>를 찾으세요. 보스는 동굴 가장 깊은 곳에 있습니다.');
    var log = $('mapLog'); if (log) log.textContent = M.log;
    var lbl = $('miniLabel'); if (lbl) lbl.textContent = (M.layer === 'cave' ? M.R.cave.name : M.area.n) + ' · ' + Math.round(M.steps) + '걸음';
    var boss = $('fieldBoss');
    if (boss) {
      boss.hidden = M.layer !== 'cave' || M.bossDead;
      if (!boss.hidden) { boss.textContent = '☠ 보스 ' + (RG.BOSSES[M.area.id] || {}).n; }
    }
    updateTent();
    if (!raf) loop();
  }
  function flash(msg) { if (!M) return; M.log = msg; render(); }

  /* ================= movement ================= */
  function canWalk(m, x, y) {
    if (!inb(m, x, y)) return false;
    var t = m.tiles[y][x];
    if (t.block && !t.npc) return false;
    if (t.npc) return false;
    return true;
  }
  function reveal(m, x, y, r) {
    r = r || 5;
    for (var dy = -r; dy <= r; dy++) for (var dx = -r; dx <= r; dx++) {
      var nx = x + dx, ny = y + dy;
      if (!inb(m, nx, ny)) continue;
      if (dx * dx + dy * dy > r * r + 1) continue;
      m.seen[ny * m.W + nx] = 1;
    }
  }
  function move(dx, dy) {
    if (!M || M.over || M.moving || busyDlg || BATTLE) return false;
    if (dx < 0) { M.dir = 'side'; M.faceLeft = true; }
    else if (dx > 0) { M.dir = 'side'; M.faceLeft = false; }
    else if (dy < 0) M.dir = 'up';
    else if (dy > 0) M.dir = 'down';
    M.dirFlip = dx < 0;
    return stepTo(M.px + dx, M.py + dy);
  }
  function stepTo(x, y) {
    if (!M || M.over) return false;
    var m = cur();
    if (!canWalk(m, x, y)) {
      var nb = npcAt(x, y);
      if (nb) { talk(nb); return false; }
      M.dir = x > M.px ? 'side' : (x < M.px ? 'side' : M.dir);
      var gt = m.tiles[y] && m.tiles[y][x];
      if (gt && gt.feat === 'gate') flash('굳게 잠긴 철문이다 — 어딘가에 지렛대가 있을 것이다');
      else if (gt && gt.trap && !gt.trapDone) flash('뭔가 수상한 판이 길을 막고 있다');
      else flash('그쪽으로는 지나갈 수 없다');
      return false;
    }
    var t0 = m.tiles[y][x];
    var pvx = M.px, pvy = M.py;
    M.fx = M.wx; M.fy = M.wy;
    M.px = x; M.py = y;
    M.moveT = now(); M.moving = true;
    M.steps++;
    /* 펫이 따라올 발자국 — 최근 6칸 */
    M.trail.unshift({ x: x, y: y });
    if (M.trail.length > 6) M.trail.pop();
    /* 발자국 — 사막·설원·동굴 흙바닥에 남는다 */
    M.foot.unshift({ x: x, y: y, i: M.steps });
    if (M.foot.length > 12) M.foot.pop();
    if (t0.secret) M.secretFound = 1;
    /* 고대 룬 발판 퍼즐 — 순서대로 밟으면 철문이 열린다 */
    if (t0.rune) {
      var rn = m.runes || [];
      if (t0.rune === (m.runeStep || 0) + 1) {
        m.runeStep = t0.rune;
        m.log = '룬이 빛났다 (' + m.runeStep + '/' + rn.length + ')';
        sfx('warp');
        if (m.runeStep >= rn.length) openRuneGate(m);
      } else if (t0.rune !== (m.runeStep || 0)) {
        m.runeStep = 0;
        m.log = '룬의 빛이 꺼졌다 — 순서가 어긋났다';
      }
    }
    sfx(M.layer === 'cave' ? 'step' : 'stepGrass');
    if (t0.trap && !t0.trapDone) useTrap(t0);
    /* 넓어진 맵 — 두 걸음에 기력 1 (탐험 거리 2배) */
    M.stamAcc = (M.stamAcc || 0) + 1;
    if (M.stamAcc >= 3) { M.stamAcc = 0; M.stam--; }
    reveal(m, x, y, 5);
    /* 몬스터 타일로 걸어 들어가면 바로 교전 */
    var ff0 = foeAt(x, y);
    if (ff0) {
      var fd = DIRV[ff0.dir || 0] || DIRV[0];
      var fdx = pvx - ff0.x, fdy = pvy - ff0.y;
      var fromBack = fdx * fd[0] + fdy * fd[1] <= 0;
      startFight('normal', x, y, { pre: fromBack });
      return true;
    }
    if (M.buff) { M.buff.steps--; if (M.buff.steps <= 0) { M.buff = null; flash('현자의 가호가 옅어졌다'); } }
    var t = m.tiles[y][x];
    if (t.feat) {
      var f = t.feat;
      if (f === 'chest' && !t.used) { openChest(t); return true; }
      if (f === 'camp') { useCamp(t); return true; }
      if (f === 'spring') { useSpring(t); return true; }
      if (f === 'monument' && !t.used) { useMonument(t); return true; }
      if (f === 'altar') { openAltar(t); return true; }
      if (f === 'stele') { readStele(t); return true; }
      if (f === 'statue') { prayStatue(t); return true; }
      if (f === 'fallen' && !t.used) { rescueFallen(t); return true; }
      if (f === 'lever') { pullLever(t); return true; }
      if (f === 'teleport') { t.x0 = x; t.y0 = y; useTeleport(t); return true; }
      if (f === 'stall') { openPeddler(); return true; }
      if (f === 'elite') { t.feat = null; startFight('elite', x, y); return true; }
      if (f === 'boss' && !M.bossDead) { startFight('boss', x, y); return true; }
      if (f === 'cave' && M.layer === 'field') { enterCave(); return true; }
      if (f === 'petEgg') { t.feat = null; t.p = null; t.block = false; RG_PET && RG_PET.gainEgg('basic'); M.log = '알을 주웠다'; render(); return true; }
      if (f === 'starEgg') { t.feat = null; t.p = null; t.block = false; RG_PET && RG_PET.gainEgg('star'); sfx('warp'); return true; }
      if (f === 'exit') {
        if (M.layer === 'cave') { exitCave(); return true; }
        if (M.steps > 2 && M.bossDead) { finish('clear'); return true; }
        if (M.steps > 2) { flash('아직 보스를 쓰러뜨리지 않았다. 계속 탐험하려면 발을 돌리자'); }
      }
    }
    if (M.stam <= 0) { flash('기력이 다했다… 저택으로 돌아간다'); after(600, function () { if (M) finish('flee'); }); return true; }
    wander();
    render();
    return true;
  }
  function after(ms, fn) { if (RG.after) RG.after(ms, fn); else setTimeout(fn, ms); }

  /* NPC helper */
  function npcAt(x, y) {
    var m = cur();
    for (var i = 0; i < m.npcs.length; i++) if (m.npcs[i].x === x && m.npcs[i].y === y) return m.npcs[i];
    return null;
  }
  function npcNearby() {
    var m = cur();
    for (var i = 0; i < m.npcs.length; i++) {
      var n = m.npcs[i];
      if (Math.abs(n.x - M.px) + Math.abs(n.y - M.py) === 1) return n;
    }
    return null;
  }

  function enterCave() {
    if (!M) return;
    M.caveReturn = { x: M.px, y: M.py };
    M.layer = 'cave';
    M.dir = 'down';
    M.trail = [];
    try { RG.bgmScene && RG.bgmScene('dun_' + (M.area && M.area.id ? M.area.id : 'cave')); } catch (e2) { }
    var c = M.maps.cave;
    M.px = c.start.x; M.py = c.start.y;
    M.fx = M.px; M.fy = M.py; M.wx = M.px; M.wy = M.py;
    M.camInit = false;
    reveal(c, M.px, M.py, 7);
    sfx('ok');
    flash('어두운 동굴로 들어섰다. 횃불이 드문드문 길을 밝힌다');
    paintGround(); render();
  }
  function exitCave() {
    if (!M || M.layer !== 'cave') return;
    M.layer = 'field';
    M.dir = 'down';
    M.trail = [];
    try { RG.bgmScene && RG.bgmScene('dun_' + (M.area && M.area.id ? M.area.id : 'forest')); } catch (e0) { }
    var r = M.caveReturn || M.maps.field.start;
    M.px = r.x; M.py = r.y;
    M.fx = M.px; M.fy = M.py; M.wx = M.px; M.wy = M.py;
    M.camInit = false;
    sfx('click');
    flash('동굴 밖으로 나왔다. 바람이 차갑다');
    paintGround(); render();
  }

  function openChest(t) {
    t.used = 1;
    M.chests++;
    haptic([12, 16, 12]);   /* 📳 보물상자 열기 */
    var roll = Math.random();
    if (roll < 0.34) {
      RG.S.items.potion = (RG.S.items.potion || 0) + 1;
      flash('궤짝에서 회복 물약을 찾았다 (🧪 +1)');
      sfx('coin');
    } else if (roll < 0.74) {
      var g = rnd(M.area.gold[0], M.area.gold[1]) * 0.5 | 0;
      M.gold += g;
      flash('궤짝에서 은화 ' + fmt(g) + 'G를 찾았다');
      sfx('coin');
    } else {
      var tier = clamp((M.area.lv || 1) + (M.layer === 'cave' ? 1 : 0), 1, 4);
      var pool = GEAR.filter(function (g) { return g.slot !== 'relic' && g.rar <= tier; });
      var g2 = pool[Math.floor(Math.random() * pool.length)];
      if (g2) {
        var unid = Math.random() < 0.45;
        addGear(g2.id, unid);
        flash('희귀 장비를 찾았다! ' + (unid ? '감정이 필요한 ' + SLOT_KR[g2.slot] : g2.n) + ' — 장비에서 확인');
        sfx('fanfare');
      } else { M.gold += 80; flash('궤짝에서 은화 80G를 찾았다'); }
    }
    saveSoon();
    after(200, function () { if (M) { wander(); render(); } });
    return true;
  }
  function useCamp(t) {
    if (t.used < 2) {
      t.used++;
      var gain = Math.round(M.stamMax * 0.4);
      M.stam = Math.min(M.stamMax, M.stam + gain);
      flash('야영지에서 모닥불을 피웠다 (기력 +' + gain + ')');
      sfx('ok');
    } else flash('불씨가 꺼진 야영지다');
    after(150, function () { if (M) { wander(); render(); } });
    return true;
  }
  function useSpring(t) {
    if (!t.used) {
      t.used = 1;
      var key = ['str', 'int', 'sense', 'grace'][Math.floor(Math.random() * 4)];
      RG.S.st[key] = Math.min(999, Math.round((RG.S.st[key] || 0) + 2));
      M.stam = Math.min(M.stamMax, M.stam + 12);
      flash('요정의 샘 — ' + (RG.LABEL[key] || key) + ' +2 · 기력 +12');
      sfx('ok');
    } else flash('샘물이 조용히 반짝인다 (기력 +8)');
    M.stam = Math.min(M.stamMax, M.stam + 8);
    saveSoon(); after(150, function () { if (M) render(); });
    return true;
  }
  function useMonument(t) {
    t.used = 1;
    var r = Math.random();
    if (r < 0.4) {
      var g = rnd(M.area.gold[0], M.area.gold[1]) * 0.6 | 0;
      M.gold += g; flash('낡은 비석 아래에서 은화 ' + fmt(g) + 'G가 나왔다');
    } else if (r < 0.7) {
      RG.S.items.potion = (RG.S.items.potion || 0) + 1;
      flash('비석 옆에 누군가 두고 간 물약이 있었다 (🧪 +1)');
    } else {
      var key = ['str', 'int', 'sense', 'grace'][Math.floor(Math.random() * 4)];
      RG.S.st[key] = Math.min(999, Math.round((RG.S.st[key] || 0) + 2));
      flash('비석의 글을 읽었다 — ' + (RG.LABEL[key] || key) + ' +2');
    }
    sfx('ok'); saveSoon();
    after(150, function () { if (M) render(); });
    return true;
  }

  /* wandering monsters */
  function foeAt(x, y) {
    var m = cur();
    for (var i = 0; i < m.foes.length; i++) {
      var f = m.foes[i];
      if (f.alive && f.x === x && f.y === y) return f;
    }
    return null;
  }
  var DIRV = [[0, -1], [1, 0], [0, 1], [-1, 0]];
  function foeFacing(f) {
    var d = DIRV[f.dir || 0] || DIRV[0];
    var dx = M.px - f.x, dy = M.py - f.y;
    if (dx === 0 && dy === 0) return true;
    return dx * d[0] + dy * d[1] > 0;
  }
  function foeSees(f) {
    var dx = M.px - f.x, dy = M.py - f.y;
    var dist = Math.max(Math.abs(dx), Math.abs(dy));
    if (dist <= 2) return true;                       /* 바로 옆은 반드시 알아챈다 */
    if (dist <= 6 && foeFacing(f)) return true;       /* 정면 6칸 — 순찰 중 발견 */
    return false;
  }
  function wander() {
    var m = cur();
    for (var i = 0; i < m.foes.length; i++) {
      var f = m.foes[i];
      if (!f.alive) continue;
      if (f.cool > 0) { f.cool--; continue; }
      var dx = M.px - f.x, dy = M.py - f.y;
      var dist = Math.max(Math.abs(dx), Math.abs(dy));
      var tx = f.x, ty = f.y;
      /* 보물 몹 — 플레이어 반대 방향으로 도망친다 */
      if (f.treasure) {
        if (dist <= 7) {
          var ax = Math.abs(dx), ay = Math.abs(dy);
          if (ax > ay) tx += dx > 0 ? -1 : 1; else ty += dy > 0 ? -1 : 1;
          f.alert = 1;
        } else if (Math.random() < 0.5) {
          var df0 = DIRV[Math.floor(Math.random() * 4)];
          tx += df0[0]; ty += df0[1];
        }
      } else if (foeSees(f) || f.alert) {
        /* 발견 → 추격. 시야를 벗어나면 3걸음 더 쫓다가 순찰로 복귀 */
        f.alert = dist <= 7 ? 4 : Math.max(0, (f.alert || 0) - 1);
        if (dist <= 7) {
          if (Math.abs(dx) > Math.abs(dy)) { tx += dx > 0 ? 1 : -1; f.dir = dx > 0 ? 1 : 3; }
          else { ty += dy > 0 ? 1 : -1; f.dir = dy > 0 ? 2 : 0; }
        }
        if (dist <= 1) f.cool = 0; else f.cool = 0;
      } else {
        /* 순찰 — 정해진 방향으로 걷고, 막히면 방향을 튼다 */
        if (!f.pdirTick) f.pdirTick = 0;
        f.pdirTick++;
        if (f.pdirTick % 3 === 0) {
          var dp = DIRV[f.pdir || 0] || DIRV[0];
          tx += dp[0]; ty += dp[1];
          f.dir = f.pdir || 0;
          if (!canWalk(m, tx, ty) || otherFoe(i, tx, ty) || (tx === M.px && ty === M.py)) {
            f.pdir = ((f.pdir || 0) + 1 + Math.floor(Math.random() * 3)) % 4;
            tx = f.x; ty = f.y;
          }
        }
      }
      if (tx !== f.x || ty !== f.y) {
        if (canWalk(m, tx, ty) && !(tx === M.px && ty === M.py) && !otherFoe(i, tx, ty)) {
          f.x = tx; f.y = ty;
          if (f.treasure && Math.random() < 0.5) { M.log = '반짝이는 것이 도망친다! 잡으면 횡재'; }
        }
      }
      if (f.x === M.px && f.y === M.py) {
        if (f.treasure) { catchTreasure(f); return; }
        /* 등 뒤에서 닿았으면 선제공격 */
        var back = !foeFacing(f) && (Math.abs(dx) + Math.abs(dy)) >= 1;
        startFight('normal', f.x, f.y, { pre: back });
        return;
      }
    }
  }
  function catchTreasure(f) {
    f.alive = false;
    var g = f.gold || 120;
    M.gold += g;
    M.log = '황금 슬라임을 붙잡았다! 은화 +' + g + 'G';
    sfx('coin');
    try { if (window.LIVING) LIVING.onOuting('explore'); } catch (e) {}
    dmgFloat('+' + g + 'G', '#ffd166');
    render();
  }
  function otherFoe(idx, x, y) {
    var m = cur();
    for (var i = 0; i < m.foes.length; i++) {
      if (i === idx) continue;
      var f = m.foes[i];
      if (f.alive && f.x === x && f.y === y) return true;
    }
    return false;
  }

  /* ================= tap to walk ================= */
  function walkTo(tx, ty) {
    if (!M || M.over || M.moving || busyDlg || BATTLE) return;
    var m = cur();
    if (!inb(m, tx, ty)) return;
    var n = npcAt(tx, ty);
    if (n) { talk(n); return; }
    if (!canWalk(m, tx, ty)) { flash('그 칸으로는 갈 수 없다'); return; }
    var path = bfs(m, M.px, M.py, tx, ty);
    if (!path || !path.length) { flash('길이 막혀 있다'); return; }
    M.pending = path;
    tickPath();
  }
  function tickPath() {
    if (!M || M.over || !M.pending.length) return;
    var p = M.pending.shift();
    var ok = stepTo(p[0], p[1]);
    if (!ok || M.over || BATTLE) { M.pending = []; return; }
    if (M.pending.length) M.stepTimer = setTimeout(tickPath, STEP_MS + 16);
  }
  function bfs(m, sx, sy, tx, ty) {
    var prev = {}, q = [[sx, sy]];
    prev[sy * m.W + sx] = null;
    var found = false;
    while (q.length) {
      var c = q.shift();
      if (c[0] === tx && c[1] === ty) { found = true; break; }
      var dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
      for (var i = 0; i < 4; i++) {
        var nx = c[0] + dirs[i][0], ny = c[1] + dirs[i][1];
        if (!inb(m, nx, ny)) continue;
        var t = m.tiles[ny][nx];
        if ((t.block && !t.npc) || t.npc) continue;
        if (foeAt(nx, ny)) continue;
        var key = ny * m.W + nx;
        if (prev[key] !== undefined) continue;
        prev[key] = c; q.push([nx, ny]);
      }
    }
    if (!found || prev[ty * m.W + tx] === undefined) return null;
    var out = [], cur2 = [tx, ty];
    while (cur2 && !(cur2[0] === sx && cur2[1] === sy)) { out.unshift(cur2); cur2 = prev[cur2[1] * m.W + cur2[0]]; }
    return out;
  }

  /* ================= dialogue ================= */
  function modal(id) {
    var el = $(id);
    if (!el) {
      el = document.createElement('div');
      el.id = id;
      el.className = 'rg-modal';
      el.hidden = true;
      ($('mapLayer') || document.body).appendChild(el);
    }
    return el;
  }
  function closeModal(id) { var el = $(id); if (el) el.hidden = true; busyDlg = false; }

  var NPCDATA = {
    merchant: { n: '떠돌이 상인 무크', ico: '🛒', line: '“이런 곳에서 손님을 만나다니! 값은 후하게 쳐 주지. 동굴에 들어가기 전에 챙길 게 있나?”' },
    sage: { n: '수수께끼 현자 아를', ico: '🔮', line: '“길은 두 갈래, 답은 하나. 내 물음에 답하면 가호를 주마. 감정도 해 주지.”' },
    knight: { n: '부상당한 기사 도란', ico: '🛡️', line: '“…동굴 안의 그것이 나를 이렇게 만들었다. 네가 그 뿔을 가져온다면, 내 유물을 주마.”' },
    traveler: { n: '길 잃은 여행자 리아', ico: '🧭', line: '“지도를 잃어버렸어요. 대신 동굴로 가는 길은 알아요. 들어 보실래요?”' },
    priest: { n: '순례자 베넨', ico: '⛪', line: '“이 아래는 오래된 기도가 잠든 곳입니다. 몸을 좀 쉬게 해 드릴까요?”' }
  };
  function faceCanvas(kind) {
    var L = P.NPC_LOOK[kind] || P.NPC_LOOK.traveler;
    var wrap = document.createElement('div');
    wrap.className = 'rg-face';
    var c = document.createElement('canvas');
    c.width = 48; c.height = 48;
    var g = P.fit(c.getContext('2d'), false);
    var spr = P.npc(kind, 0);
    g.drawImage(spr, 0, 2, 48, 44);
    wrap.appendChild(c);
    return wrap;
  }
  function talk(npc) {
    if (!M || busyDlg) return;
    var d = NPCDATA[npc.k] || NPCDATA.traveler;
    busyDlg = true;
    var el = modal('pxDialog');
    el.hidden = false;
    var buttons = '';
    if (npc.k === 'merchant') buttons = '<button class="rg-btn main" data-dlg="buy">거래한다</button>';
    if (npc.k === 'sage') buttons = '<button class="rg-btn main" data-dlg="riddle">수수께끼에 답한다</button><button class="rg-btn" data-dlg="id">장비를 감정한다 (30G)</button>';
    if (npc.k === 'knight') buttons = '<button class="rg-btn main" data-dlg="quest">퀘스트를 받는다</button>';
    if (npc.k === 'traveler') buttons = '<button class="rg-btn main" data-dlg="hint">길을 묻는다</button>';
    if (npc.k === 'priest') buttons = '<button class="rg-btn main" data-dlg="heal">쉬어 간다 (40G)</button>';
    buttons += '<button class="rg-btn ghost" data-dlg="bye">인사하고 헤어진다</button>';
    var inner = '';
    if (npc.k === 'knight' && M.quest === 'done') inner = '<div class="rg-dlg-line">“뿔을 가져왔구나. 약속은 지키지. 이걸 받아.”</div>';
    else if (npc.k === 'knight' && M.quest === 'ing') inner = '<div class="rg-dlg-line">“아직인가… 동굴 깊은 곳의 큰뿔을 가져오게.”</div>';
    el.innerHTML = '<div class="rg-panel"><div class="rg-dialog">' +
      '<div class="rg-face" id="pxFace"></div>' +
      '<div style="flex:1;min-width:0"><div class="rg-dlg-name">' + esc(d.n) + '</div>' +
      '<div class="rg-dlg-line">' + esc(d.line) + '</div>' + inner + '</div></div>' +
      '<div class="rg-btns">' + buttons + '</div></div>';
    var fc = $('pxFace');
    if (fc) { fc.innerHTML = ''; var fcv = faceCanvas(npc.k); fc.appendChild(fcv.firstChild); }
    el.querySelectorAll('[data-dlg]').forEach(function (b) {
      b.onclick = function () { sfx('click'); dlgAction(npc, b.getAttribute('data-dlg')); };
    });
    sfx('ok');
  }
  function dlgAction(npc, act) {
    if (act === 'bye') { closeModal('pxDialog'); return; }
    if (act === 'buy') { closeModal('pxDialog'); openShop(); return; }
    if (act === 'id') { closeModal('pxDialog'); openGear(true); return; }
    if (act === 'heal') {
      if (RG.S.gold < 40) { flash('은화가 모자란다 (40G 필요)'); closeModal('pxDialog'); return; }
      RG.S.gold -= 40;
      M.stam = M.stamMax;
      RG.S.st.stress = Math.max(0, Math.round(RG.S.st.stress - 8));
      RG.S.st.hp = Math.min(999, Math.round(RG.S.st.hp + 3));
      saveSoon();
      flash('기도를 올렸다 — 기력 회복 · 피로 -8 · 체력 +3');
      closeModal('pxDialog'); render(); return;
    }
    if (act === 'hint') {
      var m = cur();
      if (M.layer === 'cave') {
        var b = m.bossAt;
        for (var y = 0; y < m.H; y++) for (var x = 0; x < m.W; x++) if (Math.abs(x - b.x) + Math.abs(y - b.y) < 12) m.seen[y * m.W + x] = 1;
        flash('리아가 지도에 보스 방을 표시해 주었다');
      } else if (m.caveAt) {
        var cx = m.caveAt[0], cy = m.caveAt[1];
        for (var yy = 0; yy < m.H; yy++) for (var xx = 0; xx < m.W; xx++) if (Math.abs(xx - cx) + Math.abs(yy - cy) < 14) m.seen[yy * m.W + xx] = 1;
        flash('리아가 동굴 입구까지의 길을 손가락으로 그어 주었다');
      }
      closeModal('pxDialog'); render(); return;
    }
    if (act === 'quest') {
      if (M.quest === 'done' && !M.questReward) {
        M.questReward = true;
        var rel = BOSS_RELIC[M.area.id];
        if (rel && !hasGear(rel)) { addGear(rel, false); flash('기사가 유물 ' + JW((GEAR_BY_ID[rel] || {}).n, '을') + ' 건넸다'); }
        else { RG.S.items.potion = (RG.S.items.potion || 0) + 2; flash('기사가 물약 두 병을 건넸다'); }
        RG.S.fame = Math.min(20, (RG.S.fame || 0) + 1);
        sfx('fanfare'); saveSoon(); closeModal('pxDialog'); render(); return;
      } else if (M.quest === 'done') {
        flash('기사는 이미 유물을 주었다. “고맙네.”');
      } else {
        M.quest = 'ing';
        flash('퀘스트 수락 — 동굴 깊은 곳의 보스를 쓰러뜨리고 뿔을 가져오자');
      }
      closeModal('pxDialog'); render(); return;
    }
    if (act === 'riddle') {
      var q = RIDDLES[Math.floor(Math.random() * RIDDLES.length)];
      var el = $('pxDialog');
      el.innerHTML = '<div class="rg-panel"><div class="rg-dlg-name">수수께끼 현자 아를</div>' +
        '<div class="rg-dlg-line">' + esc(q.q) + '</div><div class="rg-btns">' +
        q.a.map(function (a, i) { return '<button class="rg-btn' + (i === 0 ? ' main' : '') + '" data-ans="' + i + '">' + esc(a) + '</button>'; }).join('') +
        '</div></div>';
      el.querySelectorAll('[data-ans]').forEach(function (b) {
        b.onclick = function () {
          var i = +b.getAttribute('data-ans');
          if (i === q.c) {
            M.buff = { steps: 22, atk: 0.15, def: 0.2 };
            var key = ['int', 'sense', 'grace'][Math.floor(Math.random() * 3)];
            RG.S.st[key] = Math.min(999, Math.round((RG.S.st[key] || 0) + 2));
            flash('정답! 현자의 가호를 받았다 (22걸음 · 공격/방어 상승) · ' + (RG.LABEL[key] || key) + ' +2');
            sfx('fanfare');
          } else {
            flash('…틀렸다. 현자가 조용히 고개를 저었다');
            sfx('hurt');
          }
          closeModal('pxDialog'); saveSoon(); render();
        };
      });
      return;
    }
  }
  var RIDDLES = [
    { q: '“아침에는 네 발, 낮에는 두 발, 저녁에는 세 발로 걷는 것은?”', a: ['사람', '말', '새', '구름'], c: 0 },
    { q: '“가질수록 가벼워지는 것은?”', a: ['돌', '구멍', '불', '그림자'], c: 1 },
    { q: '“비가 오면 더 빨리 달리는 것은?”', a: ['강물', '말', '바람', '시간'], c: 0 },
    { q: '“문이 없는데 들어갈 수 있고, 벽이 없는데 갇히는 곳은?”', a: ['꿈', '숲', '동굴', '성'], c: 0 }
  ];

  /* ================= shop ================= */
  /* ================= 탐험 기믹 ================= */
  var LORE = {
    forest: ['뿌리 아래에서 별이 자란다. 길을 잃은 자에게 숲은 숨을 내어 준다.',
      '이끼 낀 비석: "사슴은 뿔을 앞세우면 몸을 낮춘다. 그때가 기회다."',
      '오래된 표식: 붉은 천이 걸린 나무는 함정이다. 밟기 전에 흙을 살펴라.'],
    temple: ['이 신전은 무언가를 가두려 세워졌다. 기도는 열쇠였고, 침묵은 자물쇠였다.',
      '석판: "빛의 문은 두 번 열린다. 한 번은 발로, 한 번은 마음으로."',
      '회랑의 낙서: 봉인된 것은 이름을 잃었다. 이름을 불러 주면 길이 열린다.'],
    dark: ['마왕령의 흙은 검다. 그래도 그 아래에 오래된 샘물이 흐른다.',
      '이름이 지워진 비석: "그림자를 이기려 하지 마라. 그림자에게 길을 물어라."',
      '낡은 이정표: 세 번 돌면 보이지 않는 문이 나타난다.'],
    snow: ['서리는 시간을 붙잡는다. 이 산에는 아직 멈춘 계절이 남아 있다.',
      '얼음에 새겨진 글: "숨을 세 번 고르면 발이 뜨겁지 않다."',
      '설벽의 표식: 높은 곳의 바위는 낮은 곳을 지킨다.'],
    volcano: ['불은 정직하다. 뜨거우면 뜨겁다고, 다 타면 재가 된다고 말한다.',
      '검게 그을린 비석: "용암은 등을 보이지 않는다. 정면으로 이 지점을 건너라."',
      '재 위의 낙서: 성배는 거신의 발치, 불의 그림자 아래.'],
    sky: ['이 섬들은 누군가의 꿈이 떠오른 것이다. 발을 딛으면 잠깐 꿈이 된다.',
      '바람에 흩어진 글: "구름은 다리보다 정직하지 않다. 얇은 곳을 밟아라."',
      '천공의 조각: 하늘의 수호자는 날개를 접을 때 약하다.']
  };
  function pickLore() {
    var arr = LORE[M.area.id] || LORE.forest;
    return arr[Math.floor(Math.random() * arr.length)];
  }
  function pxPanel(id, html) {
    var el = modal(id);
    el.hidden = false; busyDlg = true;
    el.innerHTML = '<div class="rg-panel">' + html + '</div>';
    return el;
  }
  function openAltar(tile) {
    var el = pxPanel('pxAltar',
      '<h4>고대의 제단</h4><p class="rg-note">푸른 불꽃이 낮게 흔들린다. 무엇을 바치겠는가?</p>' +
      '<div class="rg-row"><div class="rg-ico">🕯️</div><div class="rg-tx"><b>기도한다</b><i>기력을 크게 회복하고 몸을 가다듬는다 (피로 -10)</i></div><button class="rg-btn main" data-alt="pray">기도</button></div>' +
      '<div class="rg-row"><div class="rg-ico">✨</div><div class="rg-tx"><b>축복을 받는다</b><i>다음 세 걸음 동안 공격이 강해진다 (기력 -6)</i></div><button class="rg-btn" data-alt="bless">축복</button></div>' +
      '<div class="rg-row"><div class="rg-ico">🩸</div><div class="rg-tx"><b>위험을 무릅쓴다</b><i>체력을 30% 바쳐 유물·장비를 얻는다</i></div><button class="rg-btn" data-alt="risk">도전</button></div>' +
      '<div class="rg-btns"><button class="rg-btn ghost" data-alt="close">물러난다</button></div>');
    el.querySelectorAll('[data-alt]').forEach(function (b2) {
      b2.onclick = function () {
        var act = b2.getAttribute('data-alt');
        closeModal('pxAltar');
        if (act === 'pray') {
          var gain = Math.round(M.stamMax * 0.5);
          M.stam = Math.min(M.stamMax, M.stam + gain);
          RG.S.st.stress = Math.max(0, RG.S.st.stress - 10);
          flash('제단에 무릎을 꿇었다. 기력 +' + gain);
          sfx('fanfare');
        } else if (act === 'bless') {
          if (M.stam <= 6) { flash('기력이 모자란다'); return; }
          M.stam -= 6;
          M.buff = { steps: 60, atk: 4, name: '제단의 축복' };
          flash('푸른 불꽃이 손등에 스며들었다 — 공격 +4 (한동안)');
          sfx('ok');
        } else if (act === 'risk') {
          var cost = Math.max(4, Math.round(RG.statView().hp * 0.3));
          RG.S.st.hp = Math.max(1, RG.S.st.hp - cost);
          var rare = GEAR.filter(function (g2) { return g2.rar >= 3 && g2.slot !== 'relic'; });
          var got = rare[Math.floor(Math.random() * rare.length)];
          addGear(got.id);
          flash('피가 제단을 적셨다 — ' + got.n + ' 획득 (체력 -' + cost + ')');
          sfx('level');
        }
        tile.used = 1;
        saveSoon(); render();
      };
    });
  }
  function readStele(tile) {
    var el = pxPanel('pxStele',
      '<h4>낡은 비석</h4><p class="rg-note" style="white-space:pre-wrap">' + esc(pickLore()) + '</p>' +
      '<p class="rg-note">— 이 지역의 소문: ' +
      (M.area.id === 'forest' ? '깊은 숲에 잠긴 철문이 있고, 그 열쇠는 어딘가의 지렛대에 있다.' :
        M.area.id === 'temple' ? '신전 회랑의 마법진은 두 곳이 이어져 있다.' :
          M.area.id === 'dark' ? '좁은 길일수록 함정이 많다. 발밑을 살펴라.' :
            M.area.id === 'snow' ? '능선 위에서 내려다보면 숨은 길이 보인다.' :
              M.area.id === 'volcano' ? '용암을 건너는 다리는 하나뿐이 아니다.' :
                '구름 다리는 얇다. 빠르게 건너라.') + '</p>' +
      '<div class="rg-btns"><button class="rg-btn main" data-close2="1">새겨진 글을 읽었다</button></div>');
    el.querySelector('[data-close2]').onclick = function () {
      closeModal('pxStele');
      tile.used = 1;
      reveal(cur(), M.px, M.py, 9);
      flash('지도가 조금 밝아졌다');
      render();
    };
  }
  function prayStatue(tile) {
    var el = pxPanel('pxStatue',
      '<h4>고대의 석상</h4><p class="rg-note">오래된 손이 검을 쥔 채 서 있다. 가호를 청할 수 있다.</p>' +
      '<div class="rg-btns"><button class="rg-btn main" data-st="bless">가호를 청한다</button>' +
      '<button class="rg-btn ghost" data-st="close">조용히 지나간다</button></div>');
    el.querySelectorAll('[data-st]').forEach(function (b3) {
      b3.onclick = function () {
        closeModal('pxStatue');
        if (b3.getAttribute('data-st') === 'bless') {
          RG.S.st.hp = Math.min(999, RG.S.st.hp + 6);
          M.stam = Math.min(M.stamMax, M.stam + 10);
          M.buff = { steps: 90, atk: 2, def: 2, name: '석상의 가호' };
          reveal(cur(), M.px, M.py, 10);
          flash('석상의 눈이 잠깐 빛났다 — 가호와 지도');
          sfx('fanfare');
        }
        tile.used = 1; saveSoon(); render();
      };
    });
  }
  function rescueFallen(tile) {
    var gold = 30 + Math.floor(Math.random() * 60);
    var gotPotion = Math.random() < 0.7;
    var line = pickLore();
    tile.used = 1;
    RG.S.gold += gold;
    if (gotPotion) RG.S.items.potion = (RG.S.items.potion || 0) + 1;
    var el = pxPanel('pxFallen',
      '<h4>쓰러진 모험가</h4><p class="rg-note">숨은 붙어 있다. 물을 주고 일으켜 세웠다.</p>' +
      '<p class="rg-note">“고맙습니다… 이걸 받으세요. 그리고 조심하세요, ' + esc(line) + '”</p>' +
      '<div class="rg-btns"><button class="rg-btn main" data-close3="1">자리를 뜬다</button></div>');
    el.querySelector('[data-close3]').onclick = function () {
      closeModal('pxFallen'); render();
    };
    flash('은화 +' + gold + (gotPotion ? ' · 물약 +1' : ''));
    sfx('coin');
  }
  function openPeddler() {
    var pool = GEAR.filter(function (g2) { return g2.rar >= 2 && g2.price > 0; });
    var stock = [];
    while (stock.length < 3 && pool.length) stock.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
    var el = modal('pxShop'); el.hidden = false; busyDlg = true;
    var h = '<div class="rg-panel"><h4>수상한 행상인</h4><p class="rg-note">낡은 좌판에 비싼 물건만 늘어놓았다. 소지금 <b>' + fmt(RG.S.gold) + 'G</b></p>';
    stock.forEach(function (it, i2) {
      var price = Math.round(it.price * 1.5);
      h += '<div class="rg-row"><div class="rg-ico">🎁</div><div class="rg-tx"><b>' + esc(it.n) + '</b><i>' + esc(it.desc) + '</i></div>' +
        '<button class="rg-btn main" data-pb="' + i2 + '">' + fmt(price) + 'G</button></div>';
    });
    h += '<div class="rg-btns"><button class="rg-btn ghost" data-pc="1">나간다</button></div></div>';
    el.innerHTML = h;
    el.querySelectorAll('[data-pb]').forEach(function (b4) {
      b4.onclick = function () {
        var it2 = stock[+b4.getAttribute('data-pb')];
        var price2 = Math.round(it2.price * 1.5);
        if (RG.S.gold < price2) { flash('은화가 모자란다'); return; }
        RG.S.gold -= price2; addGear(it2.id);
        flash(JW(it2.n, '을') + ' 샀다'); sfx('coin'); saveSoon();
        b4.disabled = true; b4.textContent = '판매됨';
        render();
      };
    });
    el.querySelector('[data-pc]').onclick = function () { closeModal('pxShop'); render(); };
  }
  function pullLever(tile) {
    if (tile.used) { flash('이미 당겨진 지렛대다'); return; }
    tile.used = 1;
    var opened = 0;
    var cm = cur();
    (cm.gates || []).forEach(function (gt) {
      var t2 = cm.tiles[gt.y] && cm.tiles[gt.y][gt.x];
      if (!t2) return;
      t2.block = false; t2.feat = null; t2.k = (M.layer === 'cave' ? 'cave' : (M.R.theme === 'temple' || M.R.theme === 'sky' ? 'stone' : 'path'));
      opened++;
    });
    paintGround();
    flash(opened ? '지렛대가 묵직하게 돌아갔다 — 어딘가의 철문이 열렸다!' : '지렛대가 헛돌았다');
    sfx('fanfare'); saveSoon(); render();
  }
  function useTrap(tile) {
    if (tile.trapDone) return;
    var sense = RG.S.st.sense || 0;
    if (Math.random() < clamp(0.28 + sense * 0.004, 0.28, 0.8)) {
      tile.trapDone = 1;
      flash('발밑이 이상하다 — 함정을 피했다');
      return;
    }
    tile.trapDone = 1;
    var dmg = 5 + Math.floor(Math.random() * 7) + Math.round(RG.statView().hp * 0.02);
    var st = 3 + Math.floor(Math.random() * 3);
    RG.S.st.hp = Math.max(1, RG.S.st.hp - dmg);
    M.stam = Math.max(0, M.stam - st);
    flash('덫이 튀어 올랐다! 체력 -' + dmg + ' · 기력 -' + st);
    sfx('hurt');
    haptic(32);   /* 📳 함정 피격 */
    RG.S.st.stress = Math.min(100, (RG.S.st.stress || 0) + 2);
    saveSoon(); render();
  }
  function useTeleport(tile) {
    var pair = (M.teleports || []).filter(function (tp) { return tp.x === tile.x0 && tp.y === tile.y0; })[0];
    if (!pair) return;
    var m2 = cur();
    var t2 = m2.tiles[pair.to[1]] && m2.tiles[pair.to[1]][pair.to[0]];
    if (!t2) return;
    M.px = pair.to[0]; M.py = pair.to[1]; M.wx = M.px; M.wy = M.py; M.fx = M.px; M.fy = M.py;
    M.camInit = false; M.moving = false;
    reveal(m2, M.px, M.py, 6);
    flash('마법진이 빛나며 발밑이 바뀌었다');
    sfx('fanfare'); render();
  }

  function openShop() {
    var items = [
      { id: 'potion', n: '회복 물약', ico: '🧪', price: 55, note: '전투 중 체력을 45% 회복' },
      { id: 'tent', n: '휴대용 텐트', ico: '⛺', price: 180, note: '야영으로 기력을 크게 회복 (상점>모험)' },
      { id: 'elixir', n: '작은 영약', ico: '⚗️', price: 240, note: '피로 -12 · 체력 +4' },
      { id: 'idkit', n: '현자의 감정서', ico: '🔎', price: 90, note: '감정하지 못한 장비 하나를 밝혀 준다' }
    ];
    var el = modal('pxShop');
    el.hidden = false; busyDlg = true;
    function paint() {
      var h = '<div class="rg-panel"><h4>떠돌이 상인 무크</h4><p class="rg-note">소지금 <b>' + fmt(RG.S.gold) + 'G</b> · 동굴 안에서도 값은 그대로다.</p>';
      items.forEach(function (it, i) {
        h += '<div class="rg-row"><div class="rg-ico">' + it.ico + '</div><div class="rg-tx"><b>' + esc(it.n) + '</b><i>' + esc(it.note) + '</i></div>' +
          '<button class="rg-btn main" data-buy="' + i + '">' + fmt(it.price) + 'G</button></div>';
      });
      h += '<div class="rg-btns"><button class="rg-btn ghost" data-close="1">나간다</button></div></div>';
      el.innerHTML = h;
      el.querySelectorAll('[data-buy]').forEach(function (b) {
        b.onclick = function () {
          var it = items[+b.getAttribute('data-buy')];
          if (RG.S.gold < it.price) { flash('은화가 모자란다'); return; }
          RG.S.gold -= it.price;
          if (it.id === 'potion') RG.S.items.potion = (RG.S.items.potion || 0) + 1;
          else if (it.id === 'tent') { RG.S.arms = RG.S.arms || {}; RG.S.arms.tent = (RG.S.arms.tent || 0) + 1; }
          else if (it.id === 'elixir') { RG.S.st.stress = Math.max(0, RG.S.st.stress - 12); RG.S.st.hp = Math.min(999, RG.S.st.hp + 4); }
          else if (it.id === 'idkit') {
            var ex2 = expState(), done = false;
            for (var q2 = 0; q2 < ex2.inv.length; q2++) if (ex2.inv[q2].u) { ex2.inv[q2].u = 0; done = true; break; }
            if (!done) { RG.S.gold += it.price; flash('감정할 장비가 없다 — 값을 돌려받았다'); }
          }
          sfx('coin'); saveSoon(); paint(); render();
          flash(JW(it.n, '을') + ' 샀다');
        };
      });
      el.querySelector('[data-close]').onclick = function () { closeModal('pxShop'); render(); };
    }
    paint();
  }

  /* ================= gear UI ================= */
  function statLine(g) {
    var parts = [];
    [['atk', '공격'], ['def', '방어'], ['mag', '마법'], ['hp', '체력'], ['str', '근력'], ['int', '지력'], ['grace', '기품'], ['charm', '매력'], ['sense', '감수성'], ['moral', '도덕']].forEach(function (p) {
      if (g[p[0]]) parts.push(p[1] + ' +' + g[p[0]]);
    });
    return parts.join(' · ');
  }
  function openGear(identifyMode) {
    if (!M && !identifyMode) return;
    busyDlg = true;
    var ex = expState();
    var el = modal('pxGear');
    el.hidden = false;
    function paint() {
      var h = '<div class="rg-panel"><h4>모험 장비 · 유물</h4>' +
        '<p class="rg-note">장착하면 능력치에 실제로 반영됩니다. 감정하지 못한 장비는 이름과 성능이 가려져 있습니다.</p>';
      h += '<div style="font-family:var(--font-num,monospace);font-size:10px;color:#b9a888;margin:2px 0 4px">장착 중</div>';
      ['weapon', 'armor', 'acc', 'relic'].forEach(function (slot) {
        var g = GEAR_BY_ID[ex.eq[slot]];
        h += '<div class="rg-row"><div class="rg-ico">' + ({ weapon: '🗡️', armor: '🥋', acc: '💍', relic: '⚜️' }[slot]) + '</div>' +
          '<div class="rg-tx"><b class="rg-rarity-' + (g ? g.rar : 0) + '">' + SLOT_KR[slot] + ' · ' + (g ? esc(g.n) : '비어 있음') + '</b>' +
          '<i>' + (g ? statLine(g) : '아직 장착하지 않았습니다') + '</i></div>' +
          (g ? '<button class="rg-btn ghost" data-un="' + slot + '">해제</button>' : '') + '</div>';
      });
      h += '<div style="font-family:var(--font-num,monospace);font-size:10px;color:#b9a888;margin:8px 0 4px">가방 (' + ex.inv.length + ')</div>';
      if (!ex.inv.length) h += '<p class="rg-note">아직 장비가 없습니다. 궤짝·몬스터·보스를 노리세요.</p>';
      ex.inv.forEach(function (it, i) {
        var g = GEAR_BY_ID[it.id];
        if (!g) return;
        var nm = gearName(it);
        h += '<div class="rg-row"><div class="rg-ico">' + ({ weapon: '🗡️', armor: '🥋', acc: '💍', relic: '⚜️' }[g.slot]) + '</div>' +
          '<div class="rg-tx"><b class="rg-rarity-' + g.rar + '">' + esc(nm) + (ex.eq[g.slot] === g.id ? ' <span class="rg-tag">장착 중</span>' : '') + '</b>' +
          '<i>' + (it.u ? '감정이 필요합니다' : statLine(g)) + '</i></div>' +
          (it.u ? '<button class="rg-btn" data-id="' + i + '">감정 30G</button>' : '<button class="rg-btn main" data-eq="' + i + '">장착</button>') +
          '</div>';
      });
      h += '<div class="rg-btns"><button class="rg-btn ghost" data-close="1">닫기</button></div></div>';
      el.innerHTML = h;
      el.querySelectorAll('[data-eq]').forEach(function (b) {
        b.onclick = function () {
          var idx = +b.getAttribute('data-eq');
          if (equipGear(idx)) { sfx('ok'); flash('장비를 장착했다 — 능력치가 올랐다'); paint(); render(); }
        };
      });
      el.querySelectorAll('[data-un]').forEach(function (b) {
        b.onclick = function () { unequip(b.getAttribute('data-un')); sfx('click'); paint(); render(); };
      });
      el.querySelectorAll('[data-id]').forEach(function (b) {
        b.onclick = function () {
          var idx = +b.getAttribute('data-id'), it = ex.inv[idx];
          if (!it) return;
          if (RG.S.gold < 30) { flash('감정에는 30G가 필요하다'); return; }
          RG.S.gold -= 30; it.u = 0;
          sfx('fanfare'); saveSoon(); paint(); render();
          flash('감정 완료 — ' + gearName(it));
        };
      });
      var cb = el.querySelector('[data-close]');
      if (cb) cb.onclick = function () { closeModal('pxGear'); render(); };
    }
    paint();
  }

  /* ================= pixel battle ================= */
  function battleStats() {
    var v = RG.statView(), gc = gearCombat();
    var buff = M && M.buff ? M.buff : null;
    var maxHp = Math.round(26 + (v.hp || 0) * 0.26 + (v.str || 0) * 0.08 + (gc.hp || 0));
    var atk = 5 + (v.str || 0) * 0.11 + (v.hp || 0) * 0.02 + gc.atk;
    var mag = 4 + (v.int || 0) * 0.12 + (v.sense || 0) * 0.04 + gc.mag;
    var def = 1 + (v.hp || 0) * 0.012 + (v.str || 0) * 0.035 + gc.def;
    if (buff) { atk *= 1 + buff.atk; def *= 1 + buff.def; }
    return { hp: maxHp, maxHp: maxHp, atk: atk, mag: mag, def: def, mp: 6 + Math.round((v.int || 0) * 0.04), maxMp: 6 + Math.round((v.int || 0) * 0.04), potion: (RG.S.items && RG.S.items.potion) || 0 };
  }
  function foeOf(kind, x, y) {
    var m = cur(), R = M.R, B = RG.BOSSES[M.area.id] || {};
    if (kind === 'boss') {
      return { kind: R.boss, n: B.n || '지역 보스',
        hp: Math.round((B.hp || 120) * 1.5 * (1 + (RG.S.age - 10) * 0.06) * (AREA_TIER[M.area.id] || 1)),
        atk: Math.round((B.atk || 10) * (1 + (RG.S.age - 10) * 0.05) * (0.9 + (AREA_TIER[M.area.id] || 1) * 0.25)),
        boss: true, sk: 'heavy', trait: KIND_TRAIT[R.boss] || 'brute' };
    }
    if (kind === 'elite') {
      var base = foeEntry(M.area.id, 0);
      return { kind: R.elite, n: '우두머리 · ' + base.n,
        hp: Math.round(base.hp * 2.4 * (AREA_TIER[M.area.id] || 1)),
        atk: Math.round(base.atk * 1.5 * (AREA_TIER[M.area.id] || 1)),
        elite: true, sk: base.sk || 'double', trait: KIND_TRAIT[R.elite] || 'armor' };
    }
    var f = foeAt(x, y);
    if (f) return { kind: f.kind, n: f.n, hp: f.hp, atk: f.atk, sk: f.sk, trait: f.trait, ref: f };
    var e2 = foeEntry(M.area.id);
    return { kind: e2.kind, n: e2.n, hp: e2.hp, atk: e2.atk, sk: e2.sk, trait: KIND_TRAIT[e2.kind] || 'agile' };
  }
  function startFight(kind, x, y, opts) {
    if (!M || BATTLE) return;
    var foe = foeOf(kind, x, y);
    if (foe && foe.hp > 0) foe.maxHp = foe.hp;
    var pre = !!(opts && opts.pre);
    if (pre && foe) { foe.hp = Math.max(1, Math.round(foe.hp * 0.86)); }
    BATTLE = {
      foe: foe, kind: kind, x: x, y: y, turn: 0, phase: 'intro',
      me: battleStats(), guard: false, charges: 0, log: [], hitFlash: 0, pre: pre, parry: null, clang: 0
    };
    busyDlg = true;
    sfx(kind === 'boss' ? 'bossRoar' : 'hurt');
    try { if (kind === 'boss' || kind === 'elite') RG.bgmScene && RG.bgmScene('boss'); } catch (e3) { }
    if (window.RG_RV2 && RG_RV2.has && RG_RV2.has(M.area.id)) {
      preload(['bg_' + (ARTSET[M.area.id] ? M.area.id : 'forest'), 'hero_stance']);
      RG_RV2.preloadFoe(foe);
    } else {
      preload(['bg_' + (ARTSET[M.area.id] ? M.area.id : 'forest')].concat(ARTSET[M.area.id] || []));
      preload(['prop_tree', 'prop_pine', 'prop_snowpine', 'prop_palm', 'prop_bush', 'prop_rock', 'prop_lavarock', 'prop_crystal', 'prop_obelisk', 'prop_sandstone', 'prop_cactus', 'prop_stump', 'prop_lamp', 'prop_arch', 'prop_stairs', 'prop_chest', 'hero_stance']);
      preload([foeArtName(foe)].concat(FOE_KINDS[M.area.id] ? FOE_KINDS[M.area.id].map(function (k) { return 'mon_' + k; }) : []));
    }
    battleInit();
    var L = buildBattleLayer();
    L.hidden = false;
    var nameEl = $('pxbFoeName');
    if (nameEl) nameEl.textContent = foe.n + (foe.boss ? ' · 지역 보스' : (foe.elite ? ' · 우두머리' : ''));
    drawBattleStage(0);
    blog(pre ? '등 뒤에서 덮쳤다! ' + JW(foe.n, '이') + ' 미처 돌아보지 못했다 — 선제공격!' : ((kind === 'boss' ? '보스 ' : '') + JW(foe.n, '이') + ' 앞을 막아섰다!'));
    updateBattleBars();
    after(420, function () { if (BATTLE) { BATTLE.phase = 'player'; paintBattleButtons(); battleLoop(); } });
  }
  function battleLoop() {
    if (!BATTLE) return;
    var t0 = now();
    drawBattleStage(t0);
    parryTick(t0);
    if (typeof requestAnimationFrame === 'function') requestAnimationFrame(battleLoop);
  }
  /* ================= 16비트 턴제 전투 =================
     배경은 지역 픽셀아트, 적은 왼쪽·딸과 펫은 오른쪽. 아래는 네이비/골드 커맨드 창.
     적마다 행동 패턴과 예고(텔레그래프)가 있고, 약점 속성·상태이상·보스 2페이즈가 있다. */
  var ELEM = {
    phys: { n: '물리', c: '#e8dcc0', ico: '⚔️' },
    fire: { n: '화염', c: '#ff8a4a', ico: '🔥' },
    ice: { n: '빙결', c: '#8fd8ff', ico: '❄️' },
    bolt: { n: '번개', c: '#ffe07a', ico: '⚡' },
    holy: { n: '성광', c: '#fff2b0', ico: '✨' },
    dark: { n: '암흑', c: '#c08aff', ico: '🌑' }
  };
  var FOE_EL = { wolf: 'ice', bandit: 'phys', golem: 'phys', slime: 'ice', goblin: 'phys', ghost: 'dark',
    knight: 'phys', skeleton: 'dark', mage: 'holy', imp: 'dark', hound: 'fire', shaman: 'fire',
    harpy: 'phys', spirit: 'holy', stag: 'phys', marbleking: 'phys', crystal: 'ice', desert: 'phys',
    darklord: 'dark', wyrm: 'ice', titan: 'fire', seraph: 'holy',
    moss_wolf: 'ice', forest_bandit: 'phys', vine_golem: 'phys', statue_guardian: 'phys', wraith_knight: 'dark',
    crystal_bat: 'ice', cave_miner: 'dark', sun_shaman: 'fire', desert_scorpion: 'phys', shadow_hunter: 'dark',
    dark_imp: 'dark', snow_wolf: 'ice', frost_golem: 'ice', magma_demon: 'fire', volcano_salamander: 'fire',
    sky_guardian: 'holy', sky_griffin: 'phys',
    forest_treant: 'phys', temple_colossus: 'phys', cave_queen: 'ice', desert_sphinx: 'phys',
    dark_commander: 'dark', frost_wyrm: 'ice', volcano_lord: 'fire', sky_valkyrie: 'holy' };
  var EL_WEAK = { wolf: 'fire', bandit: 'bolt', golem: 'bolt', slime: 'fire', goblin: 'fire', ghost: 'holy',
    knight: 'bolt', skeleton: 'holy', mage: 'phys', imp: 'holy', hound: 'ice', shaman: 'ice',
    harpy: 'bolt', spirit: 'dark',
    moss_wolf: 'fire', forest_bandit: 'bolt', vine_golem: 'bolt', statue_guardian: 'bolt', wraith_knight: 'holy',
    crystal_bat: 'fire', cave_miner: 'holy', sun_shaman: 'ice', desert_scorpion: 'ice', shadow_hunter: 'holy',
    dark_imp: 'holy', snow_wolf: 'fire', frost_golem: 'fire', magma_demon: 'ice', volcano_salamander: 'ice',
    sky_guardian: 'dark', sky_griffin: 'bolt',
    forest_treant: 'fire', temple_colossus: 'bolt', cave_queen: 'bolt', desert_sphinx: 'ice',
    dark_commander: 'holy', frost_wyrm: 'fire', volcano_lord: 'ice', sky_valkyrie: 'dark' };
  var BOSS_WEAK = { forest: 'fire', temple: 'bolt', cave: 'bolt', desert: 'ice', dark: 'holy', snow: 'fire', volcano: 'ice', sky: 'dark' };
  var BOSSART = { marbleking: 'marble' };
  var FOE_MOVES = {
    wolf: [{ n: '물어뜯기', mul: 1.0, w: 3 }, { n: '우렁찬 울부짖음', self: 1, w: 1 }, { n: '도약 습격', mul: 2.0, tele: 1, w: 2 }],
    bandit: [{ n: '비수 찌르기', mul: 0.95, w: 3, st: 'poison', ch: 0.25 }, { n: '속임수 베기', mul: 1.25, w: 2 }, { n: '연막', self: 1, w: 1 }, { n: '기습 강타', mul: 1.95, tele: 1, w: 2 }],
    golem: [{ n: '돌주먹 내리치기', mul: 1.1, w: 3 }, { n: '몸 굳히기', shield: 1, w: 1 }, { n: '대지 강타', mul: 2.05, tele: 1, w: 2 }],
    slime: [{ n: '수액 튀기기', mul: 0.9, w: 3, st: 'poison', ch: 0.22 }, { n: '빨아들이기', mul: 0.85, drain: 1, w: 2 }, { n: '몸 터뜨리기', mul: 1.85, tele: 1, w: 2 }],
    goblin: [{ n: '창 찌르기', mul: 1.0, w: 3 }, { n: '돌 던지기', mul: 1.1, w: 2 }, { n: '날뛰기', mul: 1.75, tele: 1, w: 2 }],
    ghost: [{ n: '차가운 손길', mul: 0.95, w: 3, st: 'freeze', ch: 0.3 }, { n: '비명', mul: 0.7, w: 2, mp: -2 }, { n: '원혼의 저주', mul: 1.7, tele: 1, w: 2 }],
    knight: [{ n: '대검 베기', mul: 1.1, w: 3 }, { n: '방패 세우기', shield: 1, w: 1 }, { n: '돌진 참격', mul: 2.05, tele: 1, w: 2 }],
    skeleton: [{ n: '녹슨 검 휘두르기', mul: 1.0, w: 3 }, { n: '뼈 던지기', mul: 1.05, w: 2 }, { n: '분쇄 강타', mul: 1.8, tele: 1, w: 2 }],
    mage: [{ n: '빛의 화살', mul: 1.0, w: 3, el: 'holy' }, { n: '봉인의 사슬', mul: 0.8, w: 2, st: 'stun', ch: 0.22 }, { n: '주문 폭발', mul: 1.95, tele: 1, w: 2, el: 'holy' }],
    imp: [{ n: '할퀴기', mul: 0.95, w: 3 }, { n: '요술', mul: 0.7, w: 2, mp: -2 }, { n: '암흑 쐐기', mul: 1.85, tele: 1, w: 2, el: 'dark' }],
    hound: [{ n: '불꽃 깨물기', mul: 1.05, w: 3, st: 'burn', ch: 0.3 }, { n: '달려들기', mul: 1.3, w: 2 }, { n: '화염 분출', mul: 2.0, tele: 1, w: 2, el: 'fire' }],
    shaman: [{ n: '불씨 날리기', mul: 1.0, w: 3, el: 'fire', st: 'burn', ch: 0.25 }, { n: '재안개', mul: 0.8, w: 2 }, { n: '불기둥', mul: 2.05, tele: 1, w: 2, el: 'fire' }],
    harpy: [{ n: '발톱 낙하', mul: 1.0, w: 3 }, { n: '돌풍', mul: 0.9, w: 2, st: 'stun', ch: 0.15 }, { n: '급강하', mul: 1.9, tele: 1, w: 2 }],
    spirit: [{ n: '빛무리', mul: 1.0, w: 3, el: 'holy' }, { n: '고요한 빛', mul: 0.7, w: 2, heal: 1 }, { n: '심판의 광휘', mul: 1.9, tele: 1, w: 2, el: 'holy' }],
    moss_wolf: [{ n: '물어뜯기', mul: 1.0, w: 3 }, { n: '우렁찬 울부짖음', self: 1, w: 1 }, { n: '도약 습격', mul: 2.0, tele: 1, w: 2 }],
    forest_bandit: [{ n: '비수 찌르기', mul: 0.95, w: 3, st: 'poison', ch: 0.25 }, { n: '속임수 베기', mul: 1.25, w: 2 }, { n: '연막', self: 1, w: 1 }, { n: '기습 강타', mul: 1.95, tele: 1, w: 2 }],
    vine_golem: [{ n: '덩굴 채찍', mul: 1.1, w: 3 }, { n: '몸 굳히기', shield: 1, w: 1 }, { n: '뿌리 강타', mul: 2.05, tele: 1, w: 2 }],
    statue_guardian: [{ n: '석검 베기', mul: 1.1, w: 3 }, { n: '돌방패 세우기', shield: 1, w: 1 }, { n: '돌진 참격', mul: 2.05, tele: 1, w: 2 }],
    wraith_knight: [{ n: '차가운 검날', mul: 0.95, w: 3, st: 'freeze', ch: 0.25 }, { n: '비명', mul: 0.7, w: 2, mp: -2 }, { n: '원혼의 저주', mul: 1.75, tele: 1, w: 2 }],
    crystal_bat: [{ n: '수정 날개 베기', mul: 1.0, w: 3 }, { n: '초음파', mul: 0.75, w: 2, st: 'stun', ch: 0.18 }, { n: '급강하', mul: 1.9, tele: 1, w: 2 }],
    cave_miner: [{ n: '곡괭이 후려치기', mul: 1.0, w: 3 }, { n: '수정 랜턴 섬광', mul: 0.7, w: 2, mp: -2 }, { n: '원혼의 일격', mul: 1.8, tele: 1, w: 2 }],
    sun_shaman: [{ n: '태양 불씨', mul: 1.0, w: 3, el: 'fire', st: 'burn', ch: 0.25 }, { n: '모래 안개', mul: 0.8, w: 2 }, { n: '태양 기둥', mul: 2.05, tele: 1, w: 2, el: 'fire' }],
    desert_scorpion: [{ n: '집게 베기', mul: 1.0, w: 3, st: 'poison', ch: 0.25 }, { n: '독침 찌르기', mul: 1.15, w: 2, st: 'poison', ch: 0.35 }, { n: '모래 속 급습', mul: 1.9, tele: 1, w: 2 }],
    shadow_hunter: [{ n: '그림자 비수', mul: 0.95, w: 3, st: 'poison', ch: 0.25 }, { n: '속임수 베기', mul: 1.25, w: 2 }, { n: '암흑 기습', mul: 1.95, tele: 1, w: 2, el: 'dark' }],
    dark_imp: [{ n: '저주받은 발톱', mul: 0.95, w: 3 }, { n: '요술', mul: 0.7, w: 2, mp: -2 }, { n: '암흑 쐐기', mul: 1.85, tele: 1, w: 2, el: 'dark' }],
    snow_wolf: [{ n: '서리 이빨', mul: 1.0, w: 3, st: 'freeze', ch: 0.2 }, { n: '우렁찬 울부짖음', self: 1, w: 1 }, { n: '설원 도약', mul: 2.0, tele: 1, w: 2, el: 'ice' }],
    frost_golem: [{ n: '얼음 주먹', mul: 1.1, w: 3, el: 'ice' }, { n: '몸 굳히기', shield: 1, w: 1 }, { n: '빙결 강타', mul: 2.05, tele: 1, w: 2, el: 'ice' }],
    magma_demon: [{ n: '용암 주먹', mul: 1.1, w: 3, el: 'fire' }, { n: '몸 굳히기', shield: 1, w: 1 }, { n: '화산 강타', mul: 2.05, tele: 1, w: 2, el: 'fire' }],
    volcano_salamander: [{ n: '불꽃 깨물기', mul: 1.05, w: 3, st: 'burn', ch: 0.3 }, { n: '달려들기', mul: 1.3, w: 2 }, { n: '화염 분출', mul: 2.0, tele: 1, w: 2, el: 'fire' }],
    sky_guardian: [{ n: '빛의 대검', mul: 1.1, w: 3, el: 'holy' }, { n: '성광 방패', shield: 1, w: 1 }, { n: '천공 참격', mul: 2.05, tele: 1, w: 2, el: 'holy' }],
    sky_griffin: [{ n: '발톱 낙하', mul: 1.0, w: 3 }, { n: '깃바람', mul: 0.9, w: 2, st: 'stun', ch: 0.15 }, { n: '급강하', mul: 1.9, tele: 1, w: 2 }]
  };
  var BOSS_MOVES = {
    forest: [{ n: '거대 가지 휘두르기', mul: 1.15, w: 3 }, { n: '숲의 포효', self: 1, w: 1 }, { n: '뿌리 돌진', mul: 2.15, tele: 1, w: 2 }],
    temple: [{ n: '대검 내려치기', mul: 1.2, w: 3 }, { n: '황금 방패 세우기', shield: 1, w: 1 }, { n: '신전 붕괴', mul: 2.2, tele: 1, w: 2 }],
    cave: [{ n: '수정 파편', mul: 1.1, w: 3, el: 'ice' }, { n: '결정 방벽', shield: 1, w: 1 }, { n: '수정창 폭풍', mul: 2.15, tele: 1, w: 2, el: 'ice' }],
    desert: [{ n: '황금 발톱', mul: 1.2, w: 3 }, { n: '모래 폭풍', mul: 0.9, w: 2, st: 'poison', ch: 0.3 }, { n: '태양 원반의 심판', mul: 2.25, tele: 1, w: 2 }],
    dark: [{ n: '흑검 강타', mul: 1.25, w: 3 }, { n: '그림자 결박', mul: 0.85, w: 2, st: 'stun', ch: 0.3 }, { n: '암흑 참격', mul: 2.3, tele: 1, w: 2, el: 'dark' }],
    snow: [{ n: '서리 발톱', mul: 1.2, w: 3, el: 'ice' }, { n: '눈보라', mul: 0.95, w: 2, st: 'freeze', ch: 0.35 }, { n: '빙룡 강림', mul: 2.35, tele: 1, w: 2, el: 'ice' }],
    volcano: [{ n: '용암 망치', mul: 1.25, w: 3, el: 'fire' }, { n: '불의 숨결', mul: 1.0, w: 2, st: 'burn', ch: 0.4 }, { n: '화산 분출', mul: 2.4, tele: 1, w: 2, el: 'fire' }],
    sky: [{ n: '빛의 창', mul: 1.3, w: 3, el: 'holy' }, { n: '광휘의 날개', mul: 1.05, w: 2, el: 'holy' }, { n: '천공의 심판', mul: 2.5, tele: 1, w: 2, el: 'holy' }]
  };
  var SKILLS = [
    { id: 'fire', n: '화염 참격', mp: 4, el: 'fire', mul: 1.5, st: 'burn', ch: 0.35, ico: '🔥' },
    { id: 'ice', n: '빙결 창', mp: 4, el: 'ice', mul: 1.45, st: 'freeze', ch: 0.35, ico: '❄️' },
    { id: 'bolt', n: '번개 연쇄', mp: 5, el: 'bolt', mul: 0.95, hits: 2, ico: '⚡' },
    { id: 'holy', n: '성광 베기', mp: 6, el: 'holy', mul: 1.75, heal: 0.1, ico: '✨' },
    { id: 'heavy', n: '강타', mp: 3, el: 'phys', mul: 1.85, ico: '💥' }
  ];
  var DIFFTAB = { easy: { foe: 0.86, tele: 0.62 }, normal: { foe: 1.0, tele: 1.0 }, hard: { foe: 1.2, tele: 1.35 } };
  function diffOf() { try { return DIFFTAB[(RG.S && RG.S.diff) || 'normal'] || DIFFTAB.normal; } catch (e) { return DIFFTAB.normal; } }
  function skillById(id) { for (var i = 0; i < SKILLS.length; i++) if (SKILLS[i].id === id) return SKILLS[i]; return null; }
  function foeMoves(f) {
    if (f.boss) {
      var base = BOSS_MOVES[M.area.id] || BOSS_MOVES.forest;
      if (f.phase >= 2) {
        var out = [];
        for (var i = 0; i < base.length; i++) {
          var mv = {}; for (var k in base[i]) mv[k] = base[i][k];
          mv.mul = Math.round((mv.mul || 1) * 1.18 * 100) / 100;
          mv.n = mv.n + (i === base.length - 1 ? ' · 진' : '');
          out.push(mv);
        }
        out.push({ n: '파멸의 일격', mul: 2.6, tele: 1, w: 2, phase: 1 });
        return out;
      }
      return base.slice();
    }
    return (FOE_MOVES[f.kind] || FOE_MOVES.wolf).slice();
  }

  var BATTLE_CSS =
    '#pxBattle{position:fixed;inset:0;z-index:76;background:#05040a;display:flex;flex-direction:column;overflow:hidden;' +
    'font-family:var(--font-body,sans-serif);color:#f2e6c8;padding:calc(5px + env(safe-area-inset-top)) 7px calc(5px + env(safe-area-inset-bottom))}' +
    '.b16{position:relative;z-index:1;flex:1;min-height:0;display:flex;flex-direction:column;justify-content:center;max-width:560px;width:100%;margin:0 auto;gap:5px}' +
    '.b16-bd{position:fixed;inset:-24px;background-position:50% 45%;background-size:cover;filter:blur(9px) brightness(.42) saturate(1.1);z-index:0;pointer-events:none}' +
    '.b16-bd:after{content:"";position:absolute;inset:0;background:radial-gradient(120% 90% at 50% 40%,rgba(0,0,0,.15),rgba(0,0,0,.72))}' +
    '.b16-top{display:flex;align-items:center;gap:6px;padding:0 2px}' +
    '.b16-foe{flex:1;min-width:0}' +
    '.b16-foe b{font-family:var(--font-title,serif);font-size:14.5px;color:#ffe9b0;letter-spacing:0.3px;text-shadow:0 2px 0 #2a1608,0 0 8px rgba(0,0,0,.8)}' +
    '.b16-foe i{display:block;font-style:normal;font-size:9.5px;color:#b9a888;margin-top:1px;text-shadow:0 1px 0 #000}' +
    '.b16-tool{font-family:var(--font-body,sans-serif);font-size:9.5px;color:#e3d3ae;background:linear-gradient(180deg,#1c2438,#101728);' +
    'border:1px solid #8a6f3a;border-radius:3px;padding:4px 7px;cursor:pointer;white-space:nowrap;box-shadow:0 1px 0 #000 inset}' +
    '.b16-tool:active{transform:translateY(1px)}' +
    '.b16-fore{position:absolute;left:8px;top:8px;z-index:4;display:flex;align-items:center;gap:4px;font-size:10.5px;font-weight:700;' +
    'color:#ffe0b0;background:linear-gradient(180deg,#6a1622,#380a12);border:1px solid #c4503a;border-radius:3px;padding:3px 8px;' +
    'box-shadow:0 0 0 1px #1a0508 inset,0 0 12px rgba(255,90,60,.45);animation:b16pulse 1.1s infinite}' +
    '@keyframes b16pulse{0%,100%{box-shadow:0 0 0 1px #1a0508 inset,0 0 6px rgba(255,90,60,.25)}50%{box-shadow:0 0 0 1px #1a0508 inset,0 0 18px rgba(255,120,70,.7)}}' +
    '.b16-foehp{display:flex;align-items:center;gap:8px;padding:0 2px}' +
    '.b16-foehp .rg-hp{flex:1;min-width:0;height:9px}' +
    '.b16-foehp span{font-family:var(--font-num,monospace);font-size:9.5px;color:#e6c9a8;min-width:70px;text-align:right}' +
    '.b16-scene{position:relative;flex:0 1 auto;height:78vw;max-height:60vh;min-height:180px;border-radius:3px;overflow:hidden;background:#0a0a12;' +
    'border:2px solid #c9a45e;box-shadow:0 0 0 1px #2a1a08,0 0 0 4px rgba(10,8,14,.9),0 0 22px rgba(0,0,0,.7) inset}' +
    '.b16-scene canvas{position:absolute;inset:0;width:100%;height:100%;display:block;image-rendering:pixelated}' +
    '.b16-shake{animation:b16shake .32s steps(4)}' +
    '@keyframes b16shake{0%{transform:translate(0,0)}25%{transform:translate(-4px,2px)}50%{transform:translate(3px,-2px)}75%{transform:translate(-2px,-1px)}100%{transform:translate(0,0)}}' +
    '.b16-log{position:absolute;left:0;right:0;bottom:0;font-size:10.5px;line-height:1.5;color:#f4ead0;' +
    'background:linear-gradient(180deg,rgba(6,5,12,0),rgba(6,5,12,.86) 34%);padding:16px 9px 6px;' +
    'text-shadow:0 1px 0 #000,0 0 5px #000;pointer-events:none;max-height:52%}' +
    '.b16-log b{color:#ffe6a8}' +
    /* --- 커맨드 창: 네이비 + 금 이중 테두리 + 모서리 마름모 --- */
    '.b16-cmd{position:relative;border:2px solid #c9a45e;border-radius:3px;' +
    'background:linear-gradient(180deg,#1a2742 0%,#101a30 45%,#0a1120 100%);' +
    'box-shadow:0 0 0 1px #2a1a08,0 0 0 4px rgba(8,6,12,.85),0 -1px 0 rgba(255,220,150,.25) inset,0 6px 18px rgba(0,0,0,.6);' +
    'padding:7px 8px 8px}' +
    '.b16-cmd:before{content:"";position:absolute;inset:3px;border:1px solid rgba(201,164,94,.55);border-radius:2px;pointer-events:none}' +
    '.b16-cmd i.dm{position:absolute;width:9px;height:9px;background:linear-gradient(135deg,#ffe9a8,#c9a45e 55%,#8a6f3a);' +
    'transform:rotate(45deg);box-shadow:0 0 4px rgba(255,220,150,.5)}' +
    '.b16-cmd i.dm.tl{left:-3px;top:-3px}.b16-cmd i.dm.tr{right:-3px;top:-3px}.b16-cmd i.dm.bl{left:-3px;bottom:-3px}.b16-cmd i.dm.br{right:-3px;bottom:-3px}' +
    '.b16-me{display:flex;align-items:center;gap:7px;margin:0 0 6px}' +
    '.b16-portrait{position:relative;width:42px;height:42px;flex:0 0 auto;border:1.5px solid #c9a45e;border-radius:3px;' +
    'background:radial-gradient(60% 60% at 50% 35%,#2e3d5e,#0d1424);overflow:hidden;box-shadow:0 0 0 1px #000 inset}' +
    '.b16-portrait img{width:100%;height:100%;object-fit:cover;object-position:50% 12%;image-rendering:auto}' +
    '.b16-portrait .pet{position:absolute;right:-3px;bottom:-3px;width:20px;height:20px;border:1px solid #8a6f3a;border-radius:50%;background:#141c30;overflow:hidden}' +
    '.b16-me .info{flex:1;min-width:0}' +
    '.b16-me .row1{display:flex;align-items:baseline;gap:6px;margin-bottom:3px}' +
    '.b16-me .nm{font-family:var(--font-title,serif);font-size:12.5px;color:#ffe6a8}' +
    '.b16-me .hp,.b16-me .mp{font-size:9px;color:#c8b995}' +
    '.b16-me .hp b,.b16-me .mp b{font-family:var(--font-num,monospace);color:#fff}' +
    '.b16-me .bars{display:flex;flex-direction:column;gap:2px}' +
    '.b16-me .bars .rg-hp{height:7px}' +
    '.b16-me .st{font-size:8.5px;color:#ffb0a0;margin-left:4px}' +
    '.b16-acts{display:grid;grid-template-columns:1fr 1fr;gap:5px}' +
    '.b16-acts button,.b16-skills button{font-family:var(--font-body,sans-serif);font-size:12.5px;font-weight:700;color:#f8ecc8;' +
    'background:linear-gradient(180deg,#2c3a5c,#1a2440 55%,#131b32);border:1.5px solid #8a6f3a;border-radius:3px;' +
    'padding:8px 4px;display:flex;align-items:center;justify-content:center;gap:7px;cursor:pointer;line-height:1.1;' +
    'text-shadow:0 1px 0 #000;box-shadow:0 1px 0 rgba(255,220,150,.18) inset,0 2px 6px rgba(0,0,0,.5);min-height:44px}' +
    '.b16-acts button i{font-style:normal;font-size:16px;line-height:1}' +
    '.b16-acts button small{font-size:8.5px;color:#c0ac82;font-weight:400}' +
    '.b16-acts button:active{transform:translateY(1px)}' +
    '.b16-acts button[disabled]{opacity:.4}' +
    '.b16-acts .guard.tele{border-color:#ffb066;box-shadow:0 0 10px rgba(255,150,70,.5)' +
    '}' +
    /* --- 보스 필살 전조 — 실시간 반격 패링 (경고 배너 · 타이밍 바 · CLANG) --- */
    '.b16-pwarn{position:absolute;left:50%;top:7px;transform:translateX(-50%);z-index:5;display:flex;align-items:center;gap:5px;max-width:95%;' +
    'padding:3px 10px 3px 4px;border-radius:999px;background:linear-gradient(180deg,rgba(104,16,22,.97),rgba(48,7,11,.97));' +
    'border:1.5px solid #ffb066;box-shadow:0 0 0 1px #1a0508 inset,0 0 16px rgba(255,90,50,.65);animation:b16pulse .8s infinite;pointer-events:none}' +
    '.b16-pwarn[hidden]{display:none}' +
    '.b16-pwarn .bang{flex:none;width:21px;height:21px;border-radius:50%;display:grid;place-items:center;font-family:var(--font-title,serif);font-weight:900;font-size:14px;line-height:1;color:#fff6e0;background:radial-gradient(circle at 36% 30%,#ff7a5c,#d81e1e 70%);border:1.5px solid #ffe0a0;box-shadow:0 0 10px rgba(255,60,40,.85);text-shadow:0 1px 0 #7a0a0a}' +
    '.b16-pwarn b{font-family:var(--font-title,serif);font-weight:800;font-size:11.5px;line-height:1;color:#fff2dd;letter-spacing:.02em;white-space:nowrap}' +
    '.b16-pwarn .mv{font-family:var(--font-title,serif);font-weight:700;font-size:10.5px;line-height:1;color:#ffd9a0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:150px}' +
    '.b16-clang{position:absolute;left:50%;top:15%;transform:translateX(-50%) rotate(-5deg);z-index:6;text-align:center;white-space:nowrap;pointer-events:none;animation:b16clangpop .62s cubic-bezier(.2,1.4,.4,1) both}' +
    '.b16-clang[hidden]{display:none}' +
    '.b16-clang .big{display:block;font-family:var(--font-title,serif);font-weight:900;font-size:29px;line-height:1;letter-spacing:.02em;color:#fffbe0;text-shadow:0 3px 0 #b34a10,0 0 2px #5a1c00,0 0 16px rgba(255,190,70,.95),0 0 30px rgba(255,150,40,.7)}' +
    '.b16-clang .sub{display:inline-block;margin-top:2px;font-family:var(--font-title,serif);font-weight:800;font-size:12px;line-height:1;color:#2a1206;padding:4px 10px 3px;border-radius:999px;letter-spacing:.02em;background:linear-gradient(180deg,#fff2b8 0%,#ffc94f 55%,#e09a2c 100%);border:1.5px solid #fff6d0;box-shadow:0 2px 0 rgba(90,40,10,.85),0 0 12px rgba(255,190,90,.65)}' +
    '@keyframes b16clangpop{0%{transform:translateX(-50%) scale(.3) rotate(-5deg);opacity:0}25%{transform:translateX(-50%) scale(1.14) rotate(-5deg);opacity:1}70%{transform:translateX(-50%) scale(1) rotate(-5deg);opacity:1}100%{transform:translateX(-50%) scale(1.04) rotate(-5deg);opacity:0}}' +
    '.b16-acts .b16-parry{grid-column:1/-1;display:flex;flex-direction:column;min-width:0}' +
    '.b16-prow{display:flex;align-items:baseline;gap:6px;margin-bottom:1px}' +
    '.b16-prow .lab{font-family:var(--font-title,serif);font-weight:800;font-size:12px;color:#ffe0a0;letter-spacing:.01em;white-space:nowrap}' +
    '.b16-prow .hint{font-size:9.5px;color:#c9b795;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}' +
    '.b16-ptrack{position:relative;height:14px;border-radius:8px;background:#141c30;border:1px solid #8a6f3a;box-shadow:inset 0 1px 3px rgba(0,0,0,.75);overflow:hidden;margin:2px 0 6px}' +
    '.b16-pzone{position:absolute;top:0;bottom:0;left:56%;width:24%;background:linear-gradient(180deg,#fff2b8,#ffc94f 55%,#e09a2c);box-shadow:0 0 10px rgba(255,200,90,.75);border-left:1.5px solid #fff6d0;border-right:1.5px solid #fff6d0}' +
    '.b16-pzone i{position:absolute;left:35%;right:35%;top:0;bottom:0;background:rgba(255,255,255,.55)}' +
    '.b16-pmark{position:absolute;top:-1px;bottom:-1px;left:0%;width:4px;margin-left:-2px;border-radius:2px;background:#fff;box-shadow:0 0 8px #ffe08a,0 0 2px #fff}' +
    '.b16-parbtn{width:100%;min-height:46px;display:flex;align-items:center;justify-content:center;gap:8px;cursor:pointer;' +
    'font-family:var(--font-title,serif);font-weight:900;font-size:16px;line-height:1.1;color:#f4fbff;letter-spacing:.02em;' +
    'background:linear-gradient(180deg,#3d9ad8 0%,#1e5a94 55%,#123a66 100%);border:2px solid #9fdcff;border-radius:6px;' +
    'box-shadow:0 0 16px rgba(110,195,255,.55),inset 0 1px 0 rgba(220,244,255,.5),0 2px 0 #0a2340;' +
    'text-shadow:0 2px 0 #0c2a4a;animation:b16parpulse .5s ease-in-out infinite alternate}' +
    '.b16-parbtn .em{font-size:19px;line-height:1;filter:drop-shadow(0 2px 1px rgba(0,0,0,.45))}' +
    '.b16-parbtn small{font-size:10px;font-weight:700;color:#cfeaff;opacity:.95}' +
    '.b16-parbtn:active{transform:translateY(2px)}' +
    '@keyframes b16parpulse{0%{box-shadow:0 0 10px rgba(110,195,255,.4),inset 0 1px 0 rgba(220,244,255,.5),0 2px 0 #0a2340}' +
    '100%{box-shadow:0 0 24px rgba(150,220,255,.95),inset 0 0 12px rgba(190,235,255,.45),0 2px 0 #0a2340}}' +
    '.b16-skills{display:grid;grid-template-columns:1fr 1fr;gap:5px;margin-top:5px}' +
    '.b16-skills button{justify-content:flex-start;padding:7px 8px;font-size:11.5px;min-height:36px}' +
    '.b16-skills button b{font-family:var(--font-num,monospace);font-size:9px;color:#8fd8ff;margin-left:auto}' +
    '.rg-dmg{position:absolute;font-family:var(--font-num,monospace);font-weight:900;font-size:20px;color:#fff;' +
    'text-shadow:0 2px 0 #000,0 0 8px rgba(0,0,0,.8);pointer-events:none;animation:rgfloat 900ms ease-out forwards;z-index:3}' +
    '@keyframes rgfloat{0%{transform:translate(-50%,0) scale(.7);opacity:0}18%{transform:translate(-50%,-10px) scale(1.15);opacity:1}100%{transform:translate(-50%,-52px) scale(1);opacity:0}}';

  function battleShell() {
    P.css('rg-battle16', BATTLE_CSS);
    var el = $('pxBattle');
    if (!el) { el = document.createElement('div'); el.id = 'pxBattle'; document.body.appendChild(el); }
    var bdImg = '';
    try { bdImg = artImg('bg_' + battleArt()) ? '' : ''; } catch (e) { }
    el.innerHTML =
      '<div class="b16-bd" id="pxbBd"></div>' +
      '<div class="b16">' +
      '<div class="b16-top"><div class="b16-foe"><b id="pxbFoeName">적</b><i id="pxbFoeSub"></i></div>' +
      '<button class="b16-tool" id="pxbScan">살핀다</button>' +
      '<button class="b16-tool" id="pxbFlee">도망</button></div>' +
      '<div class="b16-foehp"><div class="rg-hp"><b id="pxbFoeHp" style="width:100%"></b></div><span id="pxbFoeHpN"></span></div>' +
      '<div class="b16-scene" id="pxbStage"><canvas id="pxbCv"></canvas>' +
      '<div class="b16-fore" id="pxbFore" hidden><span id="pxbForeTx"></span></div>' +
      '<div class="b16-pwarn" id="pxbPWarn" hidden><span class="bang">!</span><b>필살 전조</b><span class="mv" id="pxbPWarnS"></span></div>' +
      '<div class="b16-clang" id="pxbClang" hidden><span class="big">CLANG!</span><span class="sub" id="pxbClangSub">반격 패링!</span></div>' +
      '<div class="b16-log" id="pxbLog"></div></div>' +
      '<div class="b16-cmd">' +
      '<div class="b16-me"><div class="b16-portrait"><img id="pxbPortrait" alt=""><div class="pet" id="pxbPetPortrait" hidden></div></div>' +
      '<div class="info"><div class="row1"><span class="nm" id="pxbMeName">딸</span>' +
      '<span class="hp">HP <b id="pxbMeHpN">0</b></span><span class="mp">MP <b id="pxbMeMpN">0</b></span>' +
      '<span class="st" id="pxbMeSt"></span></div>' +
      '<div class="bars"><div class="rg-hp"><b id="pxbMeHp" style="width:100%"></b></div>' +
      '<div class="rg-hp mana"><b id="pxbMeMp" style="width:100%"></b></div></div></div></div>' +
      '<div class="b16-acts" id="pxbActs"></div>' +
      '<div class="b16-skills" id="pxbSkills" hidden></div>' +
      '</div></div>';
    var bd2 = $('pxbBd');
    if (bd2) {
      try {
        var aid0 = battleArt();
        bd2.style.backgroundImage = 'url(' + (window.A ? A('f16_bg_' + aid0 + '.webp') : '') + ')';
      } catch (e) { }
    }
    var flee = $('pxbFlee');
    if (flee) flee.onclick = function () { sfx('click'); bFlee(); };
    var scan = $('pxbScan');
    if (scan) scan.onclick = function () { sfx('click'); bAct('scan'); };
    /* 초상화 — 딸 그림과 펫 얼굴 */
    var pt = $('pxbPortrait');
    if (pt) {
      try { pt.src = RG.girlSrc ? RG.girlSrc(RG.stageOf(RG.S.age), RG.outfitOf ? RG.outfitOf() : 'basic') : ''; } catch (e) { }
    }
    var pp2 = $('pxbPetPortrait');
    if (pp2) {
      try {
        if (window.RG_PET && RG_PET.hasPet && RG_PET.hasPet() && RG_PET.imgUri) {
          var u = RG_PET.imgUri(RG_PET.petId(), RG_PET.stageOf ? RG_PET.stageOf() : 0);
          if (u) { pp2.style.backgroundImage = 'url(' + u + ')'; pp2.style.backgroundSize = 'cover'; pp2.hidden = false; }
        }
      } catch (e) { }
    }
    var nm = $('pxbMeName');
    if (nm) nm.textContent = (RG.S && RG.S.name) || '딸';
    return el;
  }

  function buildBattleLayer() { return battleShell(); }

  function blog(s) {
    if (!BATTLE) return;
    BATTLE.log.push(s);
    if (BATTLE.log.length > 3) BATTLE.log.shift();
    var el = $('pxbLog');
    if (el) el.innerHTML = BATTLE.log.map(function (x) { return esc(x); }).join('<br>');
  }
  function stText(st) {
    if (!st) return '';
    var out = [];
    if (st.poison > 0) out.push('독' + st.poison);
    if (st.burn > 0) out.push('화상' + st.burn);
    if (st.freeze > 0) out.push('빙결' + st.freeze);
    if (st.stun > 0) out.push('기절' + st.stun);
    return out.join(' · ');
  }
  function updateBattleBars() {
    if (!BATTLE) return;
    var b = BATTLE, me = b.me, f = b.foe;
    var fh = $('pxbFoeHp'); if (fh) fh.style.width = Math.max(0, Math.round(f.hp / f.maxHp * 100)) + '%';
    var fn2 = $('pxbFoeHpN'); if (fn2) fn2.textContent = Math.max(0, Math.ceil(f.hp)) + ' / ' + f.maxHp;
    var fsub = $('pxbFoeSub');
    if (fsub) {
      var bits = [];
      bits.push(ELEM[f.el] ? (ELEM[f.el].ico + ' ' + ELEM[f.el].n) : '');
      if (b.known && f.weak && ELEM[f.weak]) bits.push('약점 ' + ELEM[f.weak].n);
      if (f.phase >= 2) bits.push('2페이즈');
      var stx = stText(f.st);
      fsub.textContent = bits.filter(function (s) { return s; }).join(' · ') + (stx ? ' · ' + stx : '');
    }
    var mh = $('pxbMeHp'); if (mh) mh.style.width = Math.max(0, Math.round(me.hp / me.maxHp * 100)) + '%';
    var mm = $('pxbMeMp'); if (mm) mm.style.width = Math.max(0, Math.round(me.mp / Math.max(1, me.maxMp) * 100)) + '%';
    var t1 = $('pxbMeHpN'); if (t1) t1.textContent = Math.max(0, Math.ceil(me.hp)) + '/' + me.maxHp;
    var t2 = $('pxbMeMpN'); if (t2) t2.textContent = Math.round(me.mp) + '/' + me.maxMp;
    var st = $('pxbMeSt'); if (st) st.textContent = stText(me.st);
    var fore = $('pxbFore'), ftx = $('pxbForeTx');
    if (fore && ftx) {
      if (b.phase === 'parry') fore.hidden = true;   /* 필살 전조 배너(pxbPWarn)가 대신 보인다 */
      else if (b.tele && b.phase === 'player') {
        fore.hidden = false;
        ftx.textContent = '⚠ ' + b.tele.n + ' 예고 — 방어!';
      } else if (b.tele) {
        fore.hidden = false;
        ftx.textContent = '⚠ 예고됨';
      } else fore.hidden = true;
    }
    var tu = $('pxbTurn');
    if (tu) tu.textContent = b.turn + (b.phase === 'player' ? '턴 · 내 차례' : (b.phase === 'enemy' ? '턴 · 적의 차례' : ''));
  }

  function paintBattleButtons() {
    var box = $('pxbActs'), sk = $('pxbSkills');
    if (!box || !BATTLE) return;
    if (BATTLE.phase === 'parry') {
      if (sk) sk.hidden = true;
      box.innerHTML =
        '<div class="b16-parry" id="pxbParry">' +
        '<div class="b16-prow"><span class="lab">⚡ 반격 패링</span><span class="hint">황금 칸에 맞춰 누르세요!</span></div>' +
        '<div class="b16-ptrack" id="pxbPTrack"><div class="b16-pzone"><i></i></div><div class="b16-pmark" id="pxbPMark"></div></div>' +
        '<button class="b16-parbtn" id="pxbParBtn" type="button"><span class="em">🛡️</span><b>반격 패링!</b><small>지금!</small></button>' +
        '</div>';
      var pb = $('pxbParBtn');
      if (pb) pb.onclick = function () { bossParryPress(); };
      return;
    }
    if (BATTLE.phase !== 'player') {
      box.innerHTML = '<button disabled><i>⚔️</i>공격</button><button disabled><i>🛡️</i>방어</button>' +
        '<button disabled><i>🔥</i>스킬</button><button disabled><i>🧪</i>아이템</button>';
      if (sk) sk.hidden = true;
      return;
    }
    var me = BATTLE.me;
    box.innerHTML =
      '<button data-bact="attack"><i>⚔️</i>공격</button>' +
      '<button data-bact="skills"' + (me.mp < 3 ? ' disabled' : '') + '><i>🔥</i>스킬<small>MP</small></button>' +
      '<button data-bact="guard"' + (BATTLE.tele ? ' class="guard tele"' : '') + '><i>🛡️</i>방어<small>' + (BATTLE.tele ? '예고 대응' : '') + '</small></button>' +
      '<button data-bact="potion"><i>🧪</i>아이템<small>x' + me.potion + '</small></button>';
    box.querySelectorAll('[data-bact]').forEach(function (bt) {
      bt.onclick = function () { sfx('click'); bAct(bt.getAttribute('data-bact')); };
    });
    if (sk && !sk.hidden) paintSkills();
  }
  function paintSkills() {
    var sk = $('pxbSkills');
    if (!sk || !BATTLE) return;
    var me = BATTLE.me;
    sk.innerHTML = SKILLS.map(function (s) {
      var off = me.mp < s.mp;
      return '<button data-skill="' + s.id + '"' + (off ? ' disabled' : '') + '><i>' + s.ico + '</i>' + s.n + '<b>MP' + s.mp + '</b></button>';
    }).join('') + '<button data-skill="back" style="grid-column:span 2;justify-content:center"><i>↩</i>돌아가기</button>';
    sk.hidden = false;
    sk.querySelectorAll('[data-skill]').forEach(function (bt) {
      bt.onclick = function () {
        var id = bt.getAttribute('data-skill');
        sfx('click');
        if (id === 'back') { sk.hidden = true; return; }
        bAct('skill:' + id);
      };
    });
  }

  function fitCover(g, img, W, H, ox, oy) {
    var s = Math.max(W / img.width, H / img.height);
    var w = img.width * s, h = img.height * s;
    g.drawImage(img, Math.round((W - w) / 2 + ox), Math.round((H - h) / 2 + oy), Math.round(w), Math.round(h));
  }
  function battleArt() {
    var id = M && M.area ? M.area.id : 'forest';
    if (!ARTSET[id]) id = 'forest';
    return id;
  }
  function foeArtName(f) {
    if (f.boss) return 'boss_' + (BOSSART[M.area.id && REGION[M.area.id] ? (REGION[M.area.id].boss || 'stag') : 'stag'] || 'stag');
    return 'mon_' + f.kind;
  }
  function drawBattleStage(t) {
    var c = $('pxbCv');
    if (!c || !BATTLE) return;
    var sc = $('pxbStage');
    var W = Math.max(200, (sc && sc.clientWidth) || 360);
    var H = Math.max(160, (sc && sc.clientHeight) || 240);
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    if (c.width !== Math.round(W * dpr) || c.height !== Math.round(H * dpr)) {
      c.width = Math.round(W * dpr); c.height = Math.round(H * dpr);
    }
    var g = c.getContext('2d');
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.imageSmoothingEnabled = false;
    g.clearRect(0, 0, W, H);
    var b = BATTLE, f = b.foe;
    var aid = battleArt();
    var th = P.TH[aid] || P.TH.forest;

    /* ---- 배경 픽셀아트 ---- */
    var bg = artImg('bg_' + aid);
    var sway = Math.sin(t / 5200) * 6, swayY = Math.cos(t / 7000) * 2.5;
    if (bg) {
      fitCover(g, bg, W, H, sway, swayY);
    } else {
      var grd = g.createLinearGradient(0, 0, 0, H);
      grd.addColorStop(0, P.shade(th.sky, 0.28)); grd.addColorStop(1, P.shade(th.g1, -0.25));
      g.fillStyle = grd; g.fillRect(0, 0, W, H);
    }
    /* ---- 공기: 빛줄기·먼지 ---- */
    g.globalCompositeOperation = 'lighter';
    var lx = W * 0.5 + Math.sin(t / 6100) * W * 0.14;
    var lg = g.createLinearGradient(lx - 40, 0, lx + 70, H);
    lg.addColorStop(0, 'rgba(255,240,190,0.10)');
    lg.addColorStop(0.5, 'rgba(255,230,170,0.05)');
    lg.addColorStop(1, 'rgba(255,220,150,0)');
    g.fillStyle = lg;
    g.beginPath(); g.moveTo(lx - 26, 0); g.lineTo(lx + 12, 0); g.lineTo(lx + 86, H); g.lineTo(lx + 22, H); g.closePath(); g.fill();
    for (var i = 0; i < 26; i++) {
      var ph = (i * 0.618) % 1;
      var dx = ((ph * W + Math.sin(t / 2600 + i) * 12) % W);
      var dy = ((i * 0.137 + t / 14000) % 1) * H;
      var al = 0.10 + 0.14 * Math.abs(Math.sin(t / 900 + i * 1.7));
      g.fillStyle = 'rgba(255,244,200,' + al.toFixed(2) + ')';
      g.fillRect(Math.round(dx), Math.round(dy), 1.4, 1.4);
    }
    g.globalCompositeOperation = 'source-over';
    /* ---- 바닥 안개·전경 그늘 ---- */
    var gy = H * 0.79;
    var fg = g.createLinearGradient(0, gy - 26, 0, gy + 8);
    fg.addColorStop(0, 'rgba(10,8,16,0)');
    fg.addColorStop(1, 'rgba(10,8,16,0.34)');
    g.fillStyle = fg; g.fillRect(0, gy - 26, W, 34);
    var vg = g.createRadialGradient(W * 0.5, H * 0.44, Math.min(W, H) * 0.36, W * 0.5, H * 0.5, Math.max(W, H) * 0.78);
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.46)');
    g.fillStyle = vg; g.fillRect(0, 0, W, H);

    /* ---- 적 ---- */
    var anim = b.anim || { k: 'idle', t0: 0 };
    var ep = Math.min(1, (t - anim.t0) / (anim.k === 'hit' ? 260 : anim.k === 'lunge' ? 420 : anim.k === 'die' ? 700 : 1));
    var bob = Math.round(Math.sin(t / 420) * 3);
    var lunge = anim.k === 'lunge' ? Math.round(Math.sin(ep * Math.PI) * W * 0.16) : 0;
    var shakeX = anim.k === 'hit' ? Math.round(Math.sin(ep * Math.PI * 9) * (1 - ep) * 9) : 0;
    var dieFade = anim.k === 'die' ? ep : 0;
    var rvSheet = (window.RG_RV2 && RG_RV2.sheetFor) ? RG_RV2.sheetFor(f) : null;
    var fspr = rvSheet ? null : artImg(foeArtName(f));
    var fh = f.boss ? H * 0.60 : (f.elite ? H * 0.46 : H * 0.40);
    var fw = fh;
    if (rvSheet) { fw = fh; } else if (fspr) { fw = fh * (fspr.width / fspr.height); } else { fw = fh * 0.85; }
    var fcx = W * 0.27;
    var fx = Math.round(fcx - fw / 2 + lunge + shakeX);
    var fy = Math.round(gy + 6 - fh - bob);
    if (f.boss && f.phase >= 2) {
      g.globalCompositeOperation = 'lighter';
      var ar = g.createRadialGradient(fcx, gy - fh * 0.4, 4, fcx, gy - fh * 0.4, fw * 0.8);
      ar.addColorStop(0, 'rgba(255,70,50,' + (0.16 + 0.07 * Math.sin(t / 220)).toFixed(2) + ')');
      ar.addColorStop(1, 'rgba(255,60,40,0)');
      g.fillStyle = ar; g.beginPath(); g.arc(fcx, gy - fh * 0.4, fw * 0.8, 0, 7); g.fill();
      g.globalCompositeOperation = 'source-over';
    }
    /* 그림자 */
    g.globalAlpha = 0.34 * (1 - dieFade);
    g.fillStyle = '#000';
    g.beginPath(); g.ellipse(fcx + lunge + shakeX, gy + 5, fw * 0.34, Math.max(4, fh * 0.045), 0, 0, 6.283); g.fill();
    g.globalAlpha = 1;
    if (rvSheet) {
      g.globalAlpha = 1 - dieFade * 0.9;
      RG_RV2.drawBattleFoe(g, f, rvSheet, fx, fy, fw, fh, t, dieFade);
      g.globalAlpha = 1;
    } else if (fspr) {
      g.globalAlpha = 1 - dieFade * 0.9;
      g.drawImage(fspr, fx, fy + Math.round(dieFade * 18), Math.round(fw), Math.round(fh * (1 - dieFade * 0.15)));
      g.globalAlpha = 1;
    } else {
      var spr = P.monster(f.kind, Math.floor(t / 280) % 2, 1);
      var es = P.monBattleScale(f.kind, f.boss, f.elite);
      g.drawImage(spr, fx, fy, Math.round(spr.width * es), Math.round(spr.height * es));
    }
    /* 피격 — 하얀 섬광 */
    if (anim.k === 'hit') {
      g.globalCompositeOperation = 'lighter';
      g.globalAlpha = Math.max(0, 0.55 * (1 - ep));
      g.fillStyle = '#fff2d0';
      g.fillRect(fx, fy, fw, fh);
      g.globalAlpha = 1;
      g.globalCompositeOperation = 'source-over';
    }
    /* 예고 — 적 몸에 붉은 기운이 모인다 */
    if (b.tele) {
      g.globalCompositeOperation = 'lighter';
      var cg = g.createRadialGradient(fcx, gy - fh * 0.45, 2, fcx, gy - fh * 0.45, fw * 0.6);
      var ca = 0.16 + 0.12 * Math.sin(t / 130);
      cg.addColorStop(0, 'rgba(255,110,80,' + ca.toFixed(2) + ')');
      cg.addColorStop(1, 'rgba(255,60,40,0)');
      g.fillStyle = cg; g.beginPath(); g.arc(fcx, gy - fh * 0.45, fw * 0.6, 0, 7); g.fill();
      g.globalCompositeOperation = 'source-over';
      g.strokeStyle = 'rgba(255,140,110,' + (0.5 + 0.3 * Math.sin(t / 150)).toFixed(2) + ')';
      g.lineWidth = 2;
      g.beginPath(); g.arc(fcx, gy - fh * 0.45, fw * 0.46, -2.4 + Math.sin(t / 400), -1.2 + Math.sin(t / 400)); g.stroke();
    }

    /* ---- 딸과 펫 ---- */
    var band = RG.stageOf ? RG.stageOf(RG.S.age) : 'child';
    var hspr = artImg('hero_stance');
    var targetH = H * 0.35;
    var ppx = Math.round(W * 0.78);
    var ppy = Math.round(gy + 4);
    var psw, psh;
    var breathe = Math.round(Math.sin(t / 620) * 1.2);
    if (hspr) {
      psh = targetH; psw = psh * (hspr.width / hspr.height);
      g.globalAlpha = 0.38; g.fillStyle = '#000';
      g.beginPath(); g.ellipse(ppx + 4, ppy, psw * 0.34, 5, 0, 0, 6.283); g.fill();
      g.globalAlpha = 1;
      g.drawImage(hspr, Math.round(ppx - psw / 2), Math.round(ppy - psh + breathe), Math.round(psw), Math.round(psh));
    } else {
      var pspr = P.girl(band, RG.outfitOf ? RG.outfitOf() : 'basic', 'side', 0);
      var psc = targetH / pspr.height;
      psw = pspr.width * psc; psh = targetH;
      g.globalAlpha = 0.36; g.fillStyle = '#000';
      g.beginPath(); g.ellipse(ppx, ppy, psw * 0.30, 5, 0, 0, 6.283); g.fill();
      g.globalAlpha = 1;
      P.drawSpr(g, pspr, ppx, ppy, psc, true);
    }
    /* 파트너 펫 — 딸 옆에 나란히, 전투 크기로 */
    if (window.RG_PET && RG_PET.hasPet && RG_PET.hasPet()) {
      try {
        var pstage = RG_PET.stageOf ? RG_PET.stageOf() : 0;
        var psize = Math.round(H * 0.15);
        var pcan = RG_PET.canvasFor ? RG_PET.canvasFor(RG_PET.petId(), pstage, 96) : null;
        var pxp = ppx - targetH * 0.66, pyp = ppy + 2;
        g.globalAlpha = 0.34; g.fillStyle = '#000';
        g.beginPath(); g.ellipse(pxp, pyp, psize * 0.34, 4, 0, 0, 6.283); g.fill();
        g.globalAlpha = 1;
        if (pcan) {
          var pbob = Math.round(Math.sin(t / 500 + 1) * 2);
          g.drawImage(pcan, Math.round(pxp - psize / 2), Math.round(pyp - psize + pbob), psize, psize);
        } else {
          RG_PET.drawFollow(g, pxp, pyp, t + 300, false, false);
        }
      } catch (e) { }
    }

    /* ---- 이펙트 ---- */
    if (b.slash && t - b.slash < 340) {
      var pr = (t - b.slash) / 340;
      var sx0 = fcx, sy0 = gy - fh * 0.5;
      g.globalCompositeOperation = 'lighter';
      g.strokeStyle = 'rgba(255,252,230,' + (1 - pr).toFixed(2) + ')';
      g.lineWidth = 5 * (1 - pr * 0.5);
      g.beginPath(); g.arc(sx0, sy0, fw * 0.52, -1.5 + pr * 0.8, 0.4 + pr * 0.8); g.stroke();
      g.strokeStyle = 'rgba(180,230,255,' + (0.7 - pr * 0.7).toFixed(2) + ')';
      g.lineWidth = 2;
      g.beginPath(); g.moveTo(sx0 - fw * 0.6, sy0 - fh * 0.3); g.lineTo(sx0 + fw * 0.5, sy0 + fh * 0.28); g.stroke();
      g.globalCompositeOperation = 'source-over';
    }
    if (b.magic && t - b.magic < 520) {
      var mr = (t - b.magic) / 520;
      var col = (ELEM[b.magicEl] || ELEM.fire).c;
      g.globalCompositeOperation = 'lighter';
      for (var m = 0; m < 14; m++) {
        var ang = m / 14 * 6.283 + mr * 5;
        var rad = 14 + mr * fw * 0.62;
        g.fillStyle = col;
        g.globalAlpha = (1 - mr) * 0.9;
        g.fillRect(Math.round(fcx + Math.cos(ang) * rad), Math.round(gy - fh * 0.45 + Math.sin(ang) * rad * 0.7), 3, 3);
      }
      g.globalAlpha = 1;
      g.globalCompositeOperation = 'source-over';
    }
    if (b.spark && t - b.spark < 380) {
      var sp2 = (t - b.spark) / 380;
      var cx6 = fcx, cy6 = gy - fh * 0.52;
      g.globalCompositeOperation = 'lighter';
      for (var si = 0; si < 14; si++) {
        var ang2 = si / 14 * 6.283 + sp2 * 1.4;
        var rad2 = 6 + sp2 * (b.critHit ? 64 : 40);
        g.fillStyle = (b.critHit ? 'rgba(255,236,150,' : 'rgba(255,220,190,') + (1 - sp2).toFixed(2) + ')';
        g.fillRect(Math.round(cx6 + Math.cos(ang2) * rad2 * 1.15), Math.round(cy6 + Math.sin(ang2) * rad2 * 0.7), b.critHit ? 3 : 2, b.critHit ? 3 : 2);
      }
      g.globalCompositeOperation = 'source-over';
    }
    if (b.healFx && t - b.healFx < 700) {
      var hr = (t - b.healFx) / 700;
      g.globalCompositeOperation = 'lighter';
      for (var hi = 0; hi < 10; hi++) {
        var hx = ppx + Math.sin(hi * 2.1 + hr * 3) * 20;
        var hy = ppy - 10 - hr * 60 - (hi % 4) * 12;
        g.fillStyle = 'rgba(150,240,170,' + ((1 - hr) * 0.85).toFixed(2) + ')';
        g.fillRect(Math.round(hx), Math.round(hy), 2, 3);
      }
      g.globalCompositeOperation = 'source-over';
    }
    if (b.petFx && t - b.petFx < 600) {
      var ptr = (t - b.petFx) / 600;
      g.globalCompositeOperation = 'lighter';
      g.fillStyle = 'rgba(255,220,140,' + ((1 - ptr) * 0.8).toFixed(2) + ')';
      for (var pi = 0; pi < 8; pi++) {
        g.fillRect(Math.round(fcx + Math.cos(pi + ptr * 4) * (20 + ptr * 30)), Math.round(gy - fh * 0.5 + Math.sin(pi + ptr * 4) * 20), 2, 2);
      }
      g.globalCompositeOperation = 'source-over';
    }
    /* 반격 패링 CLANG — 황금 충돌 섬광 + 사방으로 뻗는 별빛 검광 */
    if (b.clang && t - b.clang < 640) {
      var cpr = (t - b.clang) / 640;
      var ccx = W * 0.5, ccy = gy - fh * 0.5;
      var crd = fw * (0.42 + cpr * 0.62);
      g.globalCompositeOperation = 'lighter';
      var crg = g.createRadialGradient(ccx, ccy, 2, ccx, ccy, crd);
      crg.addColorStop(0, 'rgba(255,252,226,' + (0.95 * (1 - cpr)).toFixed(2) + ')');
      crg.addColorStop(0.42, 'rgba(255,214,110,' + (0.78 * (1 - cpr)).toFixed(2) + ')');
      crg.addColorStop(1, 'rgba(255,150,40,0)');
      g.fillStyle = crg; g.beginPath(); g.arc(ccx, ccy, crd, 0, 7); g.fill();
      g.strokeStyle = 'rgba(255,246,208,' + (0.92 * (1 - cpr)).toFixed(2) + ')';
      g.lineWidth = 3 * (1 - cpr * 0.5);
      for (var ci = 0; ci < 10; ci++) {
        var cra = ci / 10 * 6.283 + cpr * 0.8;
        var cr0 = fw * 0.14, cr1 = fw * (0.34 + cpr * 0.48);
        g.beginPath();
        g.moveTo(ccx + Math.cos(cra) * cr0, ccy + Math.sin(cra) * cr0 * 0.72);
        g.lineTo(ccx + Math.cos(cra) * cr1, ccy + Math.sin(cra) * cr1 * 0.72);
        g.stroke();
      }
      g.globalCompositeOperation = 'source-over';
    }
  }

  function dmgFloat(txt, cls, area) {
    var st = $('pxbStage');
    if (!st) return;
    var d = document.createElement('div');
    d.className = 'rg-dmg';
    if (area === 'me') { d.style.left = '78%'; d.style.top = '40%'; }
    else { d.style.left = '30%'; d.style.top = '42%'; }
    d.style.color = cls || '#fff';
    d.textContent = txt;
    st.appendChild(d);
    setTimeout(function () { if (d.parentNode) d.parentNode.removeChild(d); }, 950);
  }
  function shakeStage(crit) {
    var st = $('pxbStage');
    if (!st || !st.classList) return;
    st.classList.remove('b16-shake');
    void st.offsetWidth;
    st.classList.add('b16-shake');
    after(360, function () { if (st && st.classList) st.classList.remove('b16-shake'); });
  }

  function battleInit() {
    var b = BATTLE, f = b.foe;
    f.el = f.el || FOE_EL[f.kind] || 'phys';
    f.weak = f.weak || EL_WEAK[f.kind] || null;
    if (f.boss) {
      f.el = BOSS_EL_OF(M.area.id) || f.el;
      f.weak = BOSS_WEAK[M.area.id] || f.weak;
    }
    f.phase = 1; f.shield = 0; f.buff = 0; f.st = { poison: 0, burn: 0, freeze: 0, stun: 0 };
    b.tele = null; b.known = false; b.scanned = false;
    b.anim = { k: 'idle', t0: now() };
    b.me.st = { poison: 0, burn: 0, freeze: 0, stun: 0 };
    b.me.shield = 0;
    b.log = [];
    var dm = diffOf();
    f.atk = Math.max(1, Math.round(f.atk * dm.foe));
    f.hp = f.maxHp = Math.max(1, Math.round(f.maxHp * (1 + (dm.foe - 1) * 0.8)));
  }
  function BOSS_EL_OF(aid) {
    return { forest: 'phys', temple: 'phys', cave: 'ice', desert: 'phys', dark: 'dark', snow: 'ice', volcano: 'fire', sky: 'holy' }[aid] || 'phys';
  }
  function animTo(k) { if (BATTLE) BATTLE.anim = { k: k, t0: now() }; }

  function foeTake(raw, el, opts) {
    var b = BATTLE, f = b.foe;
    var mult = 1, notes = [];
    if (el && ELEM[el] && el !== 'phys' && f.el && el === f.el) { mult *= 0.55; notes.push('반감'); }
    if (el && f.weak && el === f.weak) { mult *= 1.55; notes.push('약점!'); }
    if (f.shield > 0 && (el === 'phys' || el === 'bolt')) { mult *= 0.5; f.shield--; notes.push('방어막'); }
    if (f.trait === 'armor' && el === 'phys') { mult *= 0.72; }
    if (opts && opts.pre) { mult *= 1.35; notes.push('선제'); }
    if (opts && opts.crit) { mult *= 1.65; notes.push('치명타!'); }
    var out = Math.max(1, Math.round(raw * mult));
    f.hp -= out;
    return { dmg: out, note: notes.join(' ') };
  }

  function bAct(act) {
    var b = BATTLE;
    if (!b || b.phase !== 'player') return;
    var me = b.me, f = b.foe;
    if (act === 'skills') { paintSkills(); return; }
    if (act === 'scan') {
      if (b.scanned) { blog('이미 충분히 살폈다.'); return; }
      b.scanned = true; b.known = true; b.aimed = 2;
      var ti = TRAIT_INFO[f.trait] || TRAIT_INFO.agile;
      var wkn = f.weak && ELEM[f.weak] ? ('약점은 ' + ELEM[f.weak].n + '이다.') : '뚜렷한 약점이 없다.';
      blog(f.n + ' · ' + ti.n + ' — ' + ti.hint + ' ' + wkn + ' 다음 공격이 노려 맞는다.');
      sfx('ok'); updateBattleBars(); return;
    }
    if (act === 'guard') {
      b.phase = 'enemy'; paintBattleButtons();
      b.guard = true;
      me.mp = Math.min(me.maxMp, me.mp + 2);
      blog('방패를 세우고 숨을 골랐다. (방어 자세 · MP +2)');
      after(380, enemyTurn);
      return;
    }
    if (act === 'potion') {
      if (me.potion <= 0) { blog('물약이 없다!'); return; }
      b.phase = 'enemy'; paintBattleButtons();
      me.potion--;
      RG.S.items.potion = Math.max(0, (RG.S.items.potion || 0) - 1);
      var heal = Math.round(me.maxHp * 0.45);
      me.hp = Math.min(me.maxHp, me.hp + heal);
      b.healFx = now();
      blog('물약을 마셨다 — 체력 +' + heal);
      dmgFloat('+' + heal, '#9fe08a', 'me');
      updateBattleBars(); after(460, enemyTurn); return;
    }
    if (act.indexOf('skill:') === 0) {
      var s = skillById(act.slice(6));
      if (!s) return;
      if (me.mp < s.mp) { blog('MP가 부족하다'); return; }
      var sk2 = $('pxbSkills'); if (sk2) sk2.hidden = true;
      b.phase = 'enemy'; paintBattleButtons();
      me.mp -= s.mp;
      var hits = s.hits || 1, total = 0, notes = '';
      b.magic = now(); b.magicEl = s.el;
      for (var hi = 0; hi < hits; hi++) {
        var base2 = (s.el === 'phys' ? me.atk : me.mag) * s.mul * (0.95 + Math.random() * 0.16);
        var r2 = foeTake(base2, s.el);
        total += r2.dmg; if (r2.note) notes = r2.note;
      }
      if (s.heal) {
        var hh = Math.round(me.maxHp * s.heal);
        me.hp = Math.min(me.maxHp, me.hp + hh);
        b.healFx = now();
        dmgFloat('+' + hh, '#9fe08a', 'me');
      }
      if (s.st && Math.random() < (s.ch || 0.3) && f.hp > 0) {
        f.st[s.st === 'burn' ? 'burn' : 'stun'] = 2;
        notes += (s.st === 'burn' ? ' 화상!' : ' 기절!');
      }
      b.spark = now(); shakeStage();
      dmgFloat('-' + total, ELEM[s.el] ? ELEM[s.el].c : '#fff');
      sfx('hurt');
      blog(f.n + '에게 ' + s.n + ' — ' + total + '의 피해' + (hits > 1 ? ' (' + hits + '연격)' : '') + (notes ? ' · ' + notes : ''));
      updateBattleBars();
      after(520, function () { if (BATTLE) afterHitFoe(); });
      return;
    }
    /* ---- 보통 공격 ---- */
    b.phase = 'enemy'; paintBattleButtons();
    haptic(14);   /* 📳 무사수행 일반 공격 */
    var trait = f.trait || 'agile';
    var dmg = me.atk * (0.9 + Math.random() * 0.25) - f.atk * 0.1 + rnd(0, 3);
    var miss = (trait === 'agile' && !b.aimed && Math.random() < 0.26);
    if (miss) {
      blog(f.n + ' — 공격을 흘려냈다! (살피면 확실히 맞힌다)');
      after(420, enemyTurn); return;
    }
    b.aimed = Math.max(0, (b.aimed || 0) - 1);
    var critChance = 0.1 + (b.aimed ? 0.3 : 0) + ((window.RG_PET && RG_PET.critBonus) ? RG_PET.critBonus() : 0);
    var crit = Math.random() < critChance;
    var res = foeTake(dmg, 'phys', { crit: crit, pre: b.pre });
    b.pre = 0;
    b.slash = now(); b.critHit = crit; b.spark = now();
    shakeStage(crit); animTo('hit');
    dmgFloat('-' + res.dmg, crit ? '#fff0a0' : '#fff');
    sfx('hurt');
    blog(f.n + '에게 ' + res.dmg + '의 피해!' + (res.note ? ' ' + res.note : ''));
    updateBattleBars();
    if (window.RG_PET && RG_PET.battleTurn) {
      var pout = RG_PET.battleTurn(b, { log: blog, float: dmgFloat });
      if (pout && pout.text) {
        try { blog('🐾 ' + pout.text); } catch (e) { }
        b.petFx = now(); updateBattleBars(); if (pout.dmg) { b.spark = now(); }
      }
    }
    after(500, function () { if (BATTLE) afterHitFoe(); });
  }

  function afterHitFoe() {
    var b = BATTLE;
    if (!b) return;
    checkBossPhase();
    if (b.foe.hp <= 0) { winBattle(); return; }
    enemyTurn();
  }
  function checkBossPhase() {
    var b = BATTLE, f = b.foe;
    if (!f.boss || f.phase >= 2) return;
    if (f.hp <= f.maxHp * 0.5) {
      f.phase = 2;
      f.atk = Math.round(f.atk * 1.18);
      b.log = [];
      blog('👑 ' + f.n + ' — 본모습을 드러낸다! 공격이 거세지고 패턴이 바뀐다.');
      sfx('bossRoar'); shakeStage(true); animTo('cast');
      updateBattleBars();
    }
  }

  function endTurn(ms) {
    after(ms || 620, function () {
      if (!BATTLE) return;
      BATTLE.turn++;
      BATTLE.phase = 'player';
      if (BATTLE.foe) BATTLE.foe.shield = Math.max(0, BATTLE.foe.shield - 1);
      updateBattleBars();
      paintBattleButtons();
    });
  }

  /* ================= 보스 필살 전조 — 실시간 반격 패링 =================
     보스가 필살/강공격(tele)을 준비하면 경고 배너(!)와 타이밍 바가 뜬다.
     마커가 황금 칸(PARRY_Z0~Z1)을 지날 때 「반격 패링」 버튼을 누르면
     피해 무효 + 반격 치명타 + CLANG 연출. 놓치거나 누르지 않으면 일반 피격. */
  var PARRY_DUR = 1550, PARRY_Z0 = 0.56, PARRY_Z1 = 0.80, PARRY_C0 = 0.645, PARRY_C1 = 0.715;
  function startBossParry(mv) {
    var b = BATTLE;
    if (!b) return;
    b.phase = 'parry';
    b.guard = false;
    b.parry = { t0: now(), dur: PARRY_DUR, mv: mv, done: false, perfect: false };
    animTo('cast');
    var w = $('pxbPWarn'), ws = $('pxbPWarnS');
    if (w) w.hidden = false;
    if (ws) ws.textContent = mv ? mv.n : '';
    blog('⚠ ' + b.foe.n + ' — ' + mv.n + '! 필살의 전조다 — 황금 칸에 맞춰 반격 패링!');
    sfx('lever');
    haptic(18);   /* 📳 보스 필살 전조 경고 */
    updateBattleBars();
    paintBattleButtons();
    var pt = b.parry, bb = b;
    after(PARRY_DUR + 80, function () {
      if (BATTLE !== bb || bb.phase !== 'parry' || bb.parry !== pt || pt.done) return;
      pt.done = true; pt.perfect = false;
      resolveBossParry(false);
    });
  }
  function parryTick(t) {
    var b = BATTLE;
    if (!b || b.phase !== 'parry' || !b.parry || b.parry.done) return;
    var u = (t - b.parry.t0) / b.parry.dur;
    var mk = $('pxbPMark');
    if (mk) mk.style.left = (Math.round(Math.max(0, Math.min(1, u)) * 1000) / 10) + '%';
    if (u >= 1) { b.parry.done = true; b.parry.perfect = false; resolveBossParry(false); }
  }
  function bossParryPress() {
    var b = BATTLE;
    if (!b || b.phase !== 'parry' || !b.parry || b.parry.done) return;
    var p = b.parry;
    var u = (now() - p.t0) / p.dur;
    p.done = true;
    p.perfect = false;
    if (u >= PARRY_Z0 && u <= PARRY_Z1) {
      p.perfect = (u >= PARRY_C0 && u <= PARRY_C1);
      resolveBossParry(true);
    } else {
      sfx('click');
      resolveBossParry(false);
    }
  }
  function showClang(sub) {
    var el = $('pxbClang'), sb = $('pxbClangSub');
    if (!el) return;
    if (sb) sb.textContent = sub || '반격 패링!';
    el.hidden = true;
    void el.offsetWidth;
    el.hidden = false;
    after(720, function () { var e2 = $('pxbClang'); if (e2) e2.hidden = true; });
  }
  function resolveBossParry(ok) {
    var b = BATTLE;
    if (!b || !b.parry || b.phase !== 'parry') return;
    var f = b.foe, me = b.me, mv = b.parry.mv || b.tele || { n: '', mul: 1 };
    var perfect = !!b.parry.perfect;
    var w = $('pxbPWarn'); if (w) w.hidden = true;
    b.tele = null;
    b.phase = 'enemy';
    paintBattleButtons();
    if (ok) {
      /* 패링 성공 — 피해 무효 + 반격 치명타 */
      b.clang = now();
      b.critHit = true; b.slash = now(); b.spark = now();
      var cnt = Math.max(5, me.atk * (perfect ? 2.15 : 1.85));
      var res = foeTake(cnt, 'phys', { crit: true });
      animTo('hit'); shakeStage(true);
      showClang(perfect ? '완벽한 반격 패링!' : '반격 패링!');
      dmgFloat('-' + res.dmg, '#ffe6a8');
      sfx('parry'); sfx('crit');
      haptic([25, 18, 42]);   /* 📳 반격 패링 CLANG! 성공 */
      blog('⚡ 반격 패링 성공! ' + f.n + '의 ' + JW(mv.n, '을') + ' 받아넘기고 치명타 — ' + res.dmg + '의 피해!');
      checkBossPhase();
      updateBattleBars();
      if (f.hp <= 0) {
        after(560, function () { if (BATTLE === b) winBattle(); });
        return;
      }
      after(780, function () {
        if (BATTLE !== b || b.phase !== 'enemy') return;
        endTurn(0);
      });
      return;
    }
    /* 패링 실패(타이밍 놓침·버튼 안 누름) — 보스의 강공격을 그대로 맞는다 */
    var mul = mv.mul || 1;
    if (f.hp < f.maxHp * 0.25) mul *= 1.1;
    var dmg = Math.max(1, Math.round((f.atk * mul * (0.88 + Math.random() * 0.24)) - me.def * 0.5));
    me.hp -= dmg;
    animTo('lunge');
    dmgFloat('-' + dmg, '#ff9a8a', 'me');
    shakeStage(true);
    sfx('hurt');
    haptic(32);   /* 📳 패링 실패로 피격 */
    var extra = '';
    if (mv.st && Math.random() < (mv.ch || 0.2)) {
      if (mv.st === 'poison') { me.st.poison = 3; extra += ' 독이 스며든다'; }
      else if (mv.st === 'burn') { me.st.burn = 2; extra += ' 불이 옮겨붙었다'; }
      else if (mv.st === 'freeze') { me.st.freeze = 1; me.mp = Math.max(0, me.mp - 2); extra += ' 손이 얼어붙었다 (MP -2)'; }
      else if (mv.st === 'stun') { me.st.stun = 1; extra += ' 몸이 굳었다'; }
    }
    if (mv.drain && Math.random() < 0.5) { var dv = Math.round(dmg * 0.4); f.hp = Math.min(f.maxHp, f.hp + dv); extra += ' 생명을 빨아들인다 (+' + dv + ')'; }
    if (mv.mp) { me.mp = Math.max(0, me.mp + mv.mp); extra += ' MP ' + mv.mp; }
    blog(f.n + '의 ' + mv.n + '! 패링 실패 — ' + dmg + '의 피해' + (extra ? ' ·' + extra : ''));
    updateBattleBars();
    if (me.hp <= 0) { after(650, loseBattle); return; }
    endTurn(700);
  }

  function enemyTurn() {
    var b = BATTLE;
    if (!b) return;
    var me = b.me, f = b.foe;
    b.phase = 'enemy';
    updateBattleBars();
    /* --- 내 상태이상 지속 피해 --- */
    var dot = '';
    if (me.st.poison > 0) { me.st.poison--; me.hp -= 2; dot += ' 독 2'; }
    if (me.st.burn > 0) { me.st.burn--; me.hp -= 3; dot += ' 화상 3'; }
    if (dot) {
      dmgFloat('-', '#ff9a8a', 'me');
      blog('상태이상으로 피해를 입었다 —' + dot);
      updateBattleBars();
      if (me.hp <= 0) { after(500, loseBattle); return; }
    }
    /* --- 적 기절 --- */
    if (f.st.stun > 0) {
      f.st.stun--;
      blog(f.n + ' — 기절해 움직이지 못한다!');
      updateBattleBars(); endTurn(520); return;
    }
    /* --- 적 지속 피해 --- */
    if (f.st.burn > 0) {
      f.st.burn--; f.hp -= Math.max(2, Math.round(f.maxHp * 0.03));
      dmgFloat('-', '#ffb066');
      blog(f.n + ' — 화상으로 타들어간다');
      updateBattleBars();
      if (f.hp <= 0) { winBattle(); return; }
    }
    var wasCharged = !!b.tele;
    var mv = b.tele;
    b.tele = null;
    if (!mv) {
      var moves = foeMoves(f), tot = 0, i;
      for (i = 0; i < moves.length; i++) tot += (moves[i].w || 1);
      var r = Math.random() * tot, pick = moves[0];
      for (i = 0; i < moves.length; i++) { r -= (moves[i].w || 1); if (r <= 0) { pick = moves[i]; break; } }
      var teleChance = diffOf().tele;
      if (pick.tele && Math.random() < Math.min(1, teleChance)) {
        b.tele = pick;
        if (f.boss) { startBossParry(pick); return; }
        b.phase = 'player';
        animTo('cast');
        blog('⚠ ' + f.n + ' — ' + pick.n + ' 준비! 다음 턴 방어로 받아내면 반격할 수 있다.');
        sfx('ok'); updateBattleBars(); paintBattleButtons();
        return;
      }
      mv = pick;
    }
    b.phase = 'enemy';
    /* --- 적 행동 실행 --- */
    if (mv.self) {
      f.buff = (f.buff || 0) + 1;
      f.atk = Math.round(f.atk * 1.12);
      animTo('cast');
      blog(f.n + ' — 기세가 올라간다! 공격이 강해졌다.');
      updateBattleBars(); endTurn(620); return;
    }
    if (mv.shield) {
      f.shield = 2;
      animTo('cast');
      blog(f.n + ' — 몸을 단단히 굳혔다 (방어막 2)');
      updateBattleBars(); endTurn(520); return;
    }
    if (mv.heal && f.hp < f.maxHp * 0.7) {
      var hv = Math.round(f.maxHp * 0.08);
      f.hp = Math.min(f.maxHp, f.hp + hv);
      animTo('cast');
      blog(f.n + ' — 상처가 아문다 (+' + hv + ')');
      updateBattleBars(); endTurn(560); return;
    }
    var mul = mv.mul || 1;
    if (f.hp < f.maxHp * 0.25) mul *= 1.1;
    var guardNow = b.guard;
    b.guard = false;
    var dmg = Math.max(1, Math.round((f.atk * mul * (0.88 + Math.random() * 0.24)) - me.def * 0.5));
    var extra = '';
    if (guardNow) {
      dmg = Math.max(1, Math.round(dmg * (wasCharged ? 0.22 : 0.45)));
      if (wasCharged) {
        var counter = Math.max(5, Math.round(me.atk * 0.62));
        f.hp = Math.max(0, f.hp - counter);
        extra = ' 방패로 받아내고 반격했다 (+' + counter + ')';
        b.critHit = true; b.spark = now(); shakeStage(true);
        if (f.hp <= 0) {
          updateBattleBars();
          blog(f.n + '의 강공격을 흘리고 반격 — ' + JW(f.n, '이') + ' 쓰러졌다!');
          after(520, winBattle); return;
        }
      }
    }
    me.hp -= dmg;
    animTo('lunge');
    dmgFloat('-' + dmg, '#ff9a8a', 'me');
    shakeStage(wasCharged);
    sfx('hurt');
    haptic(32);   /* 📳 피격 */
    /* 상태이상 부여 */
    if (mv.st && Math.random() < (mv.ch || 0.2)) {
      if (mv.st === 'poison') { me.st.poison = 3; extra += ' 독이 스며든다'; }
      else if (mv.st === 'burn') { me.st.burn = 2; extra += ' 불이 옮겨붙었다'; }
      else if (mv.st === 'freeze') { me.st.freeze = 1; me.mp = Math.max(0, me.mp - 2); extra += ' 손이 얼어붙었다 (MP -2)'; }
      else if (mv.st === 'stun') { me.st.stun = 1; extra += ' 몸이 굳었다'; }
    }
    if (mv.drain && Math.random() < 0.5) { var dv = Math.round(dmg * 0.4); f.hp = Math.min(f.maxHp, f.hp + dv); extra += ' 생명을 빨아들인다 (+' + dv + ')'; }
    if (mv.mp) { me.mp = Math.max(0, me.mp + mv.mp); extra += ' MP ' + mv.mp; }
    blog(f.n + '의 ' + mv.n + '! ' + dmg + '의 피해' + (extra ? ' ·' + extra : ''));
    updateBattleBars();
    if (me.hp <= 0) { after(650, loseBattle); return; }
    endTurn(640);
  }

  function winBattle() {
    var b = BATTLE;
    if (!b) return;
    b.phase = 'win';
    sfx(b.foe && b.foe.boss ? 'bossDown' : 'fanfare');
    if (b.foe && b.foe.boss) { sfx('cheer'); haptic([30, 22, 50]); }   /* 📳 보스 격파 */
    var f = b.foe;
    var g = 0;
    var bgold = (RG.BOSSES[M.area.id] && RG.BOSSES[M.area.id].gold) || [200, 300];
    if (f.boss) g = Math.round(RG.rnd(bgold[0], bgold[1]));
    else if (f.elite) g = Math.round(RG.rnd(M.area.gold[0], M.area.gold[1]) * 1.2);
    else g = Math.round(RG.rnd(M.area.gold[0], M.area.gold[1]) * 0.45);
    M.gold += g;
    M.kills++;
    if (f.elite) M.eliteKilled = 1;
    if (M.ignite) M.ignite = now();
    if (window.RG_PET && RG_PET.hasPet && RG_PET.hasPet()) {
      try {
        var pst0 = RG_PET.ensure();
        if (pst0) pst0.wins = (pst0.wins || 0) + 1;
        RG_PET.addBond(f.boss ? 4 : 1, '');
      } catch (e) {}
    }
    var drop = null;
    if (f.boss) {
      var rel = BOSS_RELIC[M.area.id];
      if (rel && !hasGear(rel)) { addGear(rel, false); drop = GEAR_BY_ID[rel]; }
      else { var alt = GEAR.filter(function (x) { return x.rar >= 2 && x.slot !== 'relic'; }); drop = alt[Math.floor(Math.random() * alt.length)]; if (drop) addGear(drop.id, true); }
      M.bossDead = true;
      try { if (window.RG_CG) RG_CG.show('boss', '보스 격파'); } catch (eCG) {}
      try { if (window.RG_ALBUM) RG_ALBUM.add('⚔️', '첫 보스 격파', '동굴 가장 깊은 곳에서 큰 그림자가 무너졌다. 무섭지 않았다고 하면 거짓말이지만, 뒤를 돌아보니 내 발자국이 길처럼 남아 있었다.'); } catch (e0) {}
      M.quest = M.quest === 'ing' ? 'done' : M.quest;
      RG.S.fame = Math.min(20, (RG.S.fame || 0) + 2);
      if (!RG.S.titles) RG.S.titles = {};
      RG.S.titles[M.area.id] = BOSS_TITLE[M.area.id] || '보스를 이긴 자';
      RG.S.items.potion = (RG.S.items.potion || 0) + 1;
    } else if (f.elite) {
      var alt2 = GEAR.filter(function (x) { return x.rar >= 1 && x.rar <= 3; });
      drop = alt2[Math.floor(Math.random() * alt2.length)];
      if (drop) addGear(drop.id, Math.random() < 0.5);
      RG.S.fame = Math.min(20, (RG.S.fame || 0) + 1);
    } else if (Math.random() < 0.22) {
      var alt3 = GEAR.filter(function (x) { return x.rar <= 2; });
      drop = alt3[Math.floor(Math.random() * alt3.length)];
      if (drop) addGear(drop.id, Math.random() < 0.5);
    }
    if (f.ref) f.ref.alive = false;
    saveSoon();
    var el = $('pxbActs');
    if (el) el.innerHTML = '';
    var stage = $('pxbStage');
    if (stage) {
      var vb = document.createElement('div');
      vb.style.cssText = 'position:absolute;inset:0;display:grid;place-items:center;background:rgba(8,5,14,.5);font-family:var(--font-title,serif);font-size:22px;color:#ffe6a8;text-shadow:0 3px 0 #4a2a12';
      vb.textContent = f.boss ? '👑 승리!' : '승리!';
      stage.appendChild(vb);
    }
    after(900, function () { showLoot(g, drop, f); });
  }
  function showLoot(g, drop, f) {
    var el = $('pxBattle');
    if (!el) return;
    el.innerHTML = '<div class="rg-panel" style="margin:auto;max-width:400px"><h4>' + (f.boss ? '보스 격파' : '전투 승리') + '</h4>' +
      '<p class="rg-note">은화 <b>' + fmt(g) + 'G</b>를 얻었다.</p>' +
      (f.boss ? '<p class="rg-note">칭호 <b>' + esc(BOSS_TITLE[M.area.id] || '') + '</b> 획득 · 물약 +1</p>' : '') +
      (drop ? '<div class="rg-row"><div class="rg-ico">⚜️</div><div class="rg-tx"><b class="rg-rarity-' + drop.rar + '">' + esc(drop.n) + '</b><i>' + esc(statLine(drop)) + ' · ' + esc(RARAS[drop.rar]) + '</i></div></div>' : '<p class="rg-note">이번에는 장비가 떨어지지 않았다.</p>') +
      '<div class="rg-btns"><button class="rg-btn main" id="pxbDone">계속</button><button class="rg-btn ghost" id="pxbGear">장비 확인</button></div></div>';
    $('pxbDone').onclick = function () {
      closeBattle(true);
    };
    $('pxbGear').onclick = function () { openGear(); };
  }
  function loseBattle() {
    var b = BATTLE;
    if (!b) return;
    var el = $('pxBattle');
    if (el) {
      el.innerHTML = '<div class="rg-panel" style="margin:auto;max-width:380px"><h4>쓰러졌다…</h4>' +
        '<p class="rg-note">눈앞이 어두워졌다. 누군가 저택까지 데려다준 모양이다.</p>' +
        '<div class="rg-btns"><button class="rg-btn main" id="pxbLose">눈을 뜬다</button></div></div>';
      $('pxbLose').onclick = function () { closeBattle(false); };
    } else closeBattle(false);
  }
  function bFlee() {
    var b = BATTLE;
    if (!b || !M) return;
    if (b.foe.boss) { blog('보스에게서는 도망칠 수 없다!'); return; }
    var ok = Math.random() < 0.6;
    if (ok) {
      M.stam = Math.max(1, M.stam - 3);
      blog('가까스로 빠져나왔다 (기력 -3)');
      after(500, function () { closeBattle(true); });
    } else {
      blog('도망치지 못했다!');
      after(300, enemyTurn);
    }
  }
  function closeBattle(win) {
    var b = BATTLE;
    BATTLE = null;
    busyDlg = false;
    var el = $('pxBattle');
    if (el) { el.hidden = true; el.innerHTML = ''; }
    if (!M) return;
    if (!win) { finish('lose'); return; }
    try { RG.bgmScene && RG.bgmScene('dun_' + (M && M.area && M.area.id ? M.area.id : (M && M.layer === 'cave' ? 'cave' : 'forest'))); } catch (e4) { }
    if (b && b.foe.boss) {
      M.pending = [];
      after(300, function () { if (M && !M.over) finish('clear'); });
      return;
    }
    render();
  }
  function saveSoon() { try { RG.save && RG.save(); } catch (e) { } }

  /* ================= open / finish ================= */
  function open(area) {
    if (!RG.S) return;
    M = newSession(area);
    BATTLE = null; busyDlg = false;
    lastT = 0; raf = null;
    /* 마을·실내 레이어가 남아 있으면 필드 캔버스를 덮어 터치·십자키가 먹히지 않는다 */
    try {
      var tl0 = $('townLayer'); if (tl0) tl0.hidden = true;
      var il0 = $('inLayer'); if (il0) il0.hidden = true;
    } catch (e0) {}
    var layer = $('mapLayer');
    if (layer) layer.hidden = false;
    cv = $('fieldCanvas');
    mini = $('miniCanvas');
    ctx = cv && cv.getContext ? P.fit(cv.getContext('2d'), false) : null;
    mctx = mini && mini.getContext ? P.fit(mini.getContext('2d'), false) : null;
    var legend = document.querySelector('.map-legend');
    if (legend) legend.innerHTML = '<span><i class="lg lg-chest"></i>보물</span><span><i class="lg lg-camp"></i>야영지</span>' +
      '<span><i class="lg lg-mon"></i>몬스터</span><span><i class="lg lg-boss"></i>보스</span><span><i class="lg lg-exit"></i>귀환</span>';
    var hint = $('mapHint');
    if (hint) hint.textContent = '';
    var tip = $('fieldTip');
    if (tip) { tip.hidden = false; RG.after(4600, function () { if (tip) tip.hidden = true; }); }
    reveal(M.maps.field, M.px, M.py, 6);
    reveal(M.maps.cave, M.maps.cave.start.x, M.maps.cave.start.y, 5);
    if (window.RG_RV2 && RG_RV2.has && RG_RV2.has(area.id)) {
      /* 2단계 대형 던전: 필요한 16비트 에셋만 지연 로딩(첫 화면 로딩 속도 유지) */
      try { RG_RV2.preload(area.id); } catch (eP2) {}
      preload(['bg_' + (ARTSET[area.id] ? area.id : 'forest'), 'hero_stance', 'prop_chest']);
    } else {
      /* 이 지역의 16비트 그림을 먼저 불러 둔다 (지형 텍스처·전투 배경·몬스터) */
      preload(ARTSET[area.id] || ARTSET.forest);
      var mons = (REGION[area.id] && REGION[area.id].mon) || [];
      preload(mons.map(function (k) { return 'mon_' + k; }));
      var rb = REGION[area.id] && REGION[area.id].boss;
      if (rb) preload(['boss_' + (BOSSART[rb] || rb)]);
      preload(['prop_tree', 'prop_pine', 'prop_snowpine', 'prop_palm', 'prop_bush', 'prop_rock', 'prop_lavarock',
        'prop_crystal', 'prop_obelisk', 'prop_sandstone', 'prop_cactus', 'prop_stump', 'prop_lamp', 'prop_arch',
        'prop_stairs', 'prop_chest', 'hero_stance']);
    }
    if (layer) resize();
    render();
    updateTent();
    try { RG.bgmScene && RG.bgmScene('dun_' + (area && area.id ? area.id : (M.layer === 'cave' ? 'cave' : 'forest'))); } catch (e) { }
    sfx('ok');
    return M;
  }
  function finish(result) {
    if (!M || M.over) return;
    M.over = true;
    var info = { area: M.area, gold: M.gold, kills: M.kills, steps: M.steps, chests: M.chests, boss: M.bossDead };
    M.pending = [];
    if (M.stepTimer) clearTimeout(M.stepTimer);
    var layer = $('mapLayer');
    if (layer) layer.hidden = true;
    var bl = $('pxBattle'); if (bl) { bl.hidden = true; bl.innerHTML = ''; }
    var dl = $('pxDialog'); if (dl) dl.hidden = true;
    var gl = $('pxGear'); if (gl) gl.hidden = true;
    var sl = $('pxShop'); if (sl) sl.hidden = true;
    var cl = $('campLayer'); if (cl) cl.hidden = true;
    M = null; BATTLE = null; busyDlg = false;
    try { RG.bgmScene && RG.bgmScene(''); } catch (e) { }
    RG.settleTrip(result === 'lose' ? 'lose' : (info.boss ? 'clear' : (result === 'clear' ? 'clear' : 'flee')), info);
  }

  /* ================= tent camping (기존 기능 유지) ================= */
  var camping = false;
  function tentCount() { return (RG.S && RG.S.arms && RG.S.arms.tent) || 0; }
  function updateTent() {
    var b = $('mapTent');
    if (!b) return;
    var n = tentCount();
    b.textContent = n > 0 ? '⛺ 텐트 치고 쉬기 (' + n + ')' : '⛺ 텐트 없음 · 상점에서 구입';
    if (n > 0) b.classList.remove('off'); else b.classList.add('off');
  }
  function openCamp() {
    if (!M || M.over) return;
    if (tentCount() <= 0) { flash('텐트가 없다. 상점 > 모험에서 휴대용 텐트를 사자'); RG.toast && RG.toast('텐트가 없습니다 · 상점 > 모험'); return; }
    camping = true;
    var layer = $('campLayer');
    if (layer) layer.hidden = false;
    var t = $('campTitle');
    if (t) t.textContent = '텐트를 폈다 · ' + M.area.n;
    var cl = $('campLine');
    if (cl) cl.textContent = '모닥불이 타오른다. 기력 ' + Math.round(M.stam) + '/' + M.stamMax + ' · 피로 ' + Math.round(RG.S.st.stress) + ' · 텐트 ' + tentCount() + '벌';
    if (window.RG_ACTOR) { try { RG_ACTOR.setLook(RG.stageOf(RG.S.age), RG.outfitOf()); RG_ACTOR.playAt($('campCanvas'), 'camp'); } catch (e) { } }
    sfx('ok');
  }
  function campClose() {
    camping = false;
    var layer = $('campLayer'); if (layer) layer.hidden = true;
    if (window.RG_ACTOR) RG_ACTOR.stopAt($('campCanvas'));
    updateTent();
    if (M) render();
  }
  function campRest() {
    if (!M || !camping) return;
    if (tentCount() <= 0) return;
    RG.S.arms.tent--;
    var gain = Math.round(M.stamMax * 0.65);
    M.stam = Math.min(M.stamMax, M.stam + gain);
    RG.S.st.stress = Math.max(0, RG.S.st.stress - 8);
    flash('모닥불 곁에서 쉬었다 (기력 +' + gain + ' · 피로 -8)');
    var cl = $('campLine'); if (cl) cl.textContent = '불을 등지고 앉아 손을 녹였다. 기력 ' + Math.round(M.stam) + '/' + M.stamMax;
    sfx('coin'); saveSoon(); updateTent();
  }
  function campSleep() {
    if (!M || !camping) return;
    if (tentCount() <= 0) return;
    RG.S.arms.tent--;
    M.stam = M.stamMax;
    RG.S.st.stress = Math.max(0, RG.S.st.stress - 16);
    RG.S.st.hp = Math.min(999, RG.S.st.hp + 6);
    flash('텐트에서 아침까지 잤다 (기력 회복 · 피로 -16)');
    var cl = $('campLine'); if (cl) cl.textContent = '아침 햇빛이 텐트 천을 통과했다. 기력이 가득 찼다.';
    saveSoon(); updateTent();
    if (Math.random() < 0.2 && !M.bossDead) {
      after(900, function () {
        if (!M) return;
        campClose();
        startFight('normal', M.px, M.py);
      });
    } else sfx('fanfare');
  }

  /* ================= input ================= */
  function bind() {
    if (bound) return;
    bound = true;
    var dp = $('dpad');
    /* 십자키는 누르고 있는 동안 계속 걷는다 (한 번씩 톡톡 누를 필요 없음).
       손을 떼거나 취소되면 즉시 멈춘다. */
    var holdTimer = 0;
    function stepDir(mv) {
      if (!M || M.over || busyDlg || BATTLE) return;
      if (mv === 'up') move(0, -1); else if (mv === 'down') move(0, 1);
      else if (mv === 'left') move(-1, 0); else if (mv === 'right') move(1, 0);
    }
    function stopHold() {
      if (holdTimer) { clearInterval(holdTimer); holdTimer = 0; }
    }
    function startHold(mv) {
      stopHold();
      stepDir(mv);
      var gap = (typeof STEP_MS === 'number' ? STEP_MS : 140) + 18;
      holdTimer = setInterval(function () { stepDir(mv); }, gap);
    }
    if (dp && dp.addEventListener) {
      dp.addEventListener('contextmenu', function (e) { e.preventDefault(); });
      Array.prototype.forEach.call(dp.querySelectorAll('[data-mv]'), function (btn) {
        var mv = btn.getAttribute('data-mv');
        var down = function (e) {
          if (e && e.preventDefault) e.preventDefault();
          if (e && e.pointerId != null && btn.setPointerCapture) { try { btn.setPointerCapture(e.pointerId); } catch (er) {} }
          sfx('click');
          startHold(mv);
        };
        btn.addEventListener('pointerdown', down);
        btn.addEventListener('pointerup', stopHold);
        btn.addEventListener('pointercancel', stopHold);
        btn.addEventListener('pointerleave', stopHold);
        btn.addEventListener('lostpointercapture', stopHold);
        btn.addEventListener('touchstart', function (e) { e.preventDefault(); down(e); }, { passive: false });
        btn.addEventListener('touchend', function (e) { e.preventDefault(); stopHold(); }, { passive: false });
        btn.addEventListener('touchcancel', stopHold);
      });
    }
    var field = $('fieldWrap');
    if (field && field.addEventListener) {
      field.addEventListener('click', function (e) {
        if (!M || !cv || !cv.getBoundingClientRect) return;
        if (e.target && e.target.closest && e.target.closest('button')) return;
        var r = cv.getBoundingClientRect();
        var kx = (M.bw / M.vw), ky = (M.bh / M.vh);
        var vx = (e.clientX - r.left) * kx + M.camX;
        var vy = (e.clientY - r.top) * ky + M.camY;
        walkTo(Math.floor(vx / T), Math.floor(vy / T));
      });
      var st = null;
      field.addEventListener('touchstart', function (e) {
        if (!M || !e.touches || e.touches.length !== 1) return;
        st = { x: e.touches[0].clientX, y: e.touches[0].clientY, t: now() };
      }, { passive: true });
      field.addEventListener('touchend', function (e) {
        if (!M || !st || !e.changedTouches || !e.changedTouches.length) return;
        var dx = e.changedTouches[0].clientX - st.x, dy = e.changedTouches[0].clientY - st.y;
        var dt = now() - st.t; st = null;
        if (Math.abs(dx) < 24 && Math.abs(dy) < 24) {
          if (dt < 320) {
            var r2 = cv.getBoundingClientRect();
            var ch = e.changedTouches[0];
            walkTo(Math.floor(((ch.clientX - r2.left) * (M.bw / M.vw) + M.camX) / T), Math.floor(((ch.clientY - r2.top) * (M.bh / M.vh) + M.camY) / T));
          }
          return;
        }
        if (Math.abs(dx) > Math.abs(dy)) move(dx > 0 ? 1 : -1, 0); else move(0, dy > 0 ? 1 : -1);
      }, { passive: true });
    }
    var tb = $('mapTent');
    if (tb) tb.addEventListener('click', function () { sfx('click'); openCamp(); });
    var cb2 = $('mapCut'); if (cb2) cb2.addEventListener('click', function () { doCut(); });
    var pb2 = $('mapProbe'); if (pb2) pb2.addEventListener('click', function () { doProbe(); });
    var cr = $('campRest'); if (cr) cr.addEventListener('click', function () { campRest(); });
    var cs = $('campSleep'); if (cs) cs.addEventListener('click', function () { campSleep(); });
    var co = $('campOut'); if (co) co.addEventListener('click', function () { sfx('click'); campClose(); });
    var ex = $('mapExit');
    if (ex) ex.addEventListener('click', function () { if (!M) return; sfx('click'); finish('flee'); });
    if (document.addEventListener) {
      document.addEventListener('keydown', function (e) {
        var l = $('mapLayer');
        if (!M || !l || l.hidden || busyDlg || BATTLE) return;
        var k = e.key;
        if (k === 'ArrowUp' || k === 'w' || k === 'W') { e.preventDefault && e.preventDefault(); move(0, -1); }
        else if (k === 'ArrowDown' || k === 's' || k === 'S') { e.preventDefault && e.preventDefault(); move(0, 1); }
        else if (k === 'ArrowLeft' || k === 'a' || k === 'A') { e.preventDefault && e.preventDefault(); move(-1, 0); }
        else if (k === 'ArrowRight' || k === 'd' || k === 'D') { e.preventDefault && e.preventDefault(); move(1, 0); }
        else if (k === 'Escape') finish('flee');
      });
      window.addEventListener('resize', function () {
        if (!M || !ctx) return;
        var l = $('mapLayer'); if (!l || l.hidden) return;
        resize(); render();
      });
    }
  }

  window.RG_EXPLORE = {
    open: open, move: move, walkTo: walkTo, finish: finish, render: render, bind: bind, draw: draw,
    openCamp: openCamp, campRest: campRest, campSleep: campSleep, campClose: campClose,
    bonus: gearBonus, gear: gearCombat, gearList: GEAR, exp: expState,
    state: function () { return M; },
    areaId: function () { return M && M.area ? M.area.id : ''; },
    paint: paintGround,
    mask: function (x, y) { var m = cur(); return m ? shapeMask(m, x, y) + ':' + m.tiles[y][x].k : null; },
    art: function (n) { return artImg(n); },
    foeEntry: foeEntry,
    battle: function () { return BATTLE; },
    dbg: function () { return M ? {raf: raf, frames: window.__EXF, bctx: !!bctx, cv: !!cv, ctxq: !!ctx,  bw: M.bw, bh: M.bh, camX: M.camX, camY: M.camY, layer: M.layer, bg: !!cur().bg, wx: M.wx, wy: M.wy, vw: M.vw, vh: M.vh } : null; },
    meta: function (a) {
      var r = REGION[a.id] || REGION.forest;
      return { cave: r.cave.name, boss: (RG.BOSSES[a.id] || {}).n, mon: r.mon.slice() };
    },
    S: { TILE: T, W: F_W, H: F_H }
  };
  bind();
})();
