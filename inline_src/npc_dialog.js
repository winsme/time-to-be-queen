/* ================= 여왕이 되는 시간 — npc_dialog.js =================
   마을·무사수행 NPC 대화 (100% 오리지널)
   - 나이대·계절·의상·파트너 펫·친밀도·방문 횟수·수확제/탐험 성과에 반응
   - 인물마다 말투·속내가 다른 대사 풀 + 플레이어 선택지와 소소한 보상
   ================================================================ */
(function () {
  'use strict';
  var SEASON = { 1: '겨울', 2: '겨울', 3: '봄', 4: '봄', 5: '봄', 6: '여름', 7: '여름', 8: '여름', 9: '가을', 10: '가을', 11: '가을', 12: '겨울' };
  var OUTFIT_N = {
    basic: '기본 드레스', dress: '금빛 꽃잎 드레스', knight: '기사 갑주', cloak: '여행 망토', resort: '휴양지 원피스',
    suit: '정장', academy: '학당 교복', dancer: '무희의 드레스', start_noble: '귀족 드레스', start_knight: '기사 가문 갑주',
    start_mage: '마법사 로브', start_merchant: '상인 옷', start_drifter: '낡은 용병 옷'
  };

  function S() { try { return window.RG && RG.S; } catch (e) { return null; } }
  function esc(s) { try { return RG.esc(s); } catch (e) { return String(s); } }
  function band(age) { return age <= 12 ? 'child' : (age <= 15 ? 'teen' : 'late'); }
  function ctx(id) {
    var s = S() || {};
    var v = (s.village || {});
    var aff = (v.npc && v.npc[id]) || 0;
    var talks = (v.talk && v.talk[id]) || 0;
    var pet = (window.RG_PET && RG_PET.hasPet && RG_PET.hasPet()) ? RG_PET.name() : '';
    var outfit = OUTFIT_N[(s.wardrobe || {}).outfit] || '드레스';
    var festWins = 0;
    try { festWins = (RG.S.rivalWins || 0); } catch (e) {}
    var clears = 0;
    try { clears = Object.keys(RG.S.cleared || {}).length; } catch (e) {}
    return {
      id: id, age: s.age || 10, band: band(s.age || 10), season: SEASON[s.month] || '봄',
      month: s.month || 1, aff: aff, talks: talks, pet: pet, outfit: outfit,
      fame: v.fame || 0, festWins: festWins, clears: clears,
      stress: ((s.st || {}).stress || 0), gold: s.gold || 0,
      bondPet: (window.RG_PET && RG_PET.ensure) ? ((RG_PET.ensure() || {}).bond || 0) : 0
    };
  }
  function outfitFamily() {
    var s = S() || {};
    var o = (s.wardrobe || {}).outfit || 'basic';
    if (o === 'knight' || o === 'start_knight') return 'knight';
    if (o === 'party' || o === 'dancer') return 'party';
    if (o === 'mage' || o === 'start_mage') return 'mage';
    return 'neutral';
  }
  function faceUri(ch, expr) {
    try {
      var F = window.RG_PIXIMG2 && RG_PIXIMG2.face && RG_PIXIMG2.face[ch];
      if (!F) return '';
      var pick = F[expr] ? expr : (F.neutral ? 'neutral' : Object.keys(F)[0]);
      return RG_A2 ? RG_A2.uri('face.' + ch + '.' + pick) : (F[pick] || '');
    } catch (e) { return ''; }
  }
  function thumbUri(data) {
    if (!data) return '';
    var uri = '';
    /* 1) 인물 전용 스탠딩과 같은 계열의 작은 도트 */
    if (data.rival && window.RG_A2) {
      try { uri = RG_A2.uri('rival.' + data.rival + '.down'); } catch (e) {}
      if (!uri && window.RG_PIXIMG && RG_PIXIMG.rival && RG_PIXIMG.rival[data.rival]) {
        var rv = RG_PIXIMG.rival[data.rival];
        uri = (typeof rv === 'string') ? rv : ((rv.down && (rv.down.img || rv.down)) || '');
      }
    }
    if (!uri && data.face) {
      var nm = 'npc_' + data.face;
      try { if (window.RG_PIXIMG && RG_PIXIMG.misc && RG_PIXIMG.misc[nm]) uri = RG_PIXIMG.misc[nm]; } catch (e) {}
      if (!uri && window.RG_A2) { try { uri = RG_A2.uri('misc.' + nm); } catch (e) {} }
    }
    if (!uri && data.img) {
      try { if (window.RG_PIXIMG && RG_PIXIMG.misc && RG_PIXIMG.misc[data.img]) uri = RG_PIXIMG.misc[data.img]; } catch (e) {}
      if (!uri && window.RG_A2) { try { uri = RG_A2.uri('misc.' + data.img); } catch (e) {} }
    }
    return uri;
  }
  function exprFor(ch, c) {
    var F = window.RG_PIXIMG2 && RG_PIXIMG2.face && RG_PIXIMG2.face[ch];
    if (!F) return 'neutral';
    var order = [];
    if (c.aff >= 60) order.push('smile');
    if (c.stress >= 55) order.push('shock');
    if (c.festWins > 0) order.push('serious');
    if ((c.talks || 0) % 5 === 3) order.push('shock');
    order.push('neutral');
    for (var i = 0; i < order.length; i++) if (F[order[i]]) return order[i];
    return 'neutral';
  }
  function pickLine(pool, c) {
    var ok = pool.filter(function (l) { return !l.when || l.when(c); });
    if (!ok.length) ok = pool;
    var seed = (c.talks * 7 + c.age * 3 + c.month + (c.aff >> 2) + (c.id.length * 5)) % ok.length;
    return ok[seed].t;
  }
  function bump(id, n) {
    var s = S();
    if (!s.village) s.village = {};
    if (!s.village.npc) s.village.npc = {};
    var b = s.village.npc[id] || 0;
    s.village.npc[id] = Math.max(0, Math.min(100, b + n));
    return s.village.npc[id];
  }

  /* ================= 마을 인물 ================= */
  var TOWN = {
    prince: {
      n: '왕자', ico: '🤴', img: 'npc_prince', face: 'prince',
      lines: [
        { when: function (c) { return c.band === 'child'; }, t: '“또 왔군. …네가 왕성 복도를 뛰어다닌다는 얘기는 들었어. 나는 그런 거 못 하는데.”' },
        { when: function (c) { return c.pet; }, t: '“그 작은 것이 네 뒤를 따라다니더군. 왕성에서는 개조차 허락이 필요한데, 부럽군.”' },
        { when: function (c) { return c.aff >= 60; }, t: '“솔직히 말하면, 너와 겨루는 게 요즘 제일 재미있다. 그건 아무한테도 말하지 마.”' },
        { when: function (c) { return c.season === '가을'; }, t: '“수확제 때 광장에서 네 이름이 몇 번 오르던지. 왕실 서기까지 듣고 왔더군.”' },
        { when: function (c) { return c.outfit === '기사 갑주' || c.outfit === '기사 가문 갑주'; }, t: '“갑주를 입고 광장에 나오다니. …그런 당당함은 배우고 싶군.”' },
        { t: '“왕성의 예법은 재미없어. 그래도 네가 오면 조금 덜 지루해진다.”' }
      ],
      choices: [
        { k: 'court', label: '왕성 이야기를 묻는다', rep: '“다음 알현은 열두 번째 종이 울린 뒤야. 남작들이 줄을 세우겠지만, 너라면 순서쯤은 넘어서겠지.”', hint: '알현은 오후 늦게가 한산합니다', aff: 2 },
        { k: 'lea', label: '레아에 대해 묻는다', rep: '“레아는 무대 위에서만 강한 게 아니야. …네가 이기면, 나는 조용히 박수를 칠 거다.”', aff: 1 },
        { k: 'joke', label: '농담을 건넨다', rep: '“하, 하하. …크흠. 그런 말은 대신 들으면 웃음이 새어 나온다.”', fx: { charm: 1 }, aff: 1 }
      ]
    },
    tailor: {
      n: '재단사 마담', ico: '🧵', img: 'npc_noble',
      lines: [
        { when: function (c) { return c.band === 'child'; }, t: '“어린 손님은 자라는 몸이라 재단이 어렵지. 한 뼘은 넉넉하게 남겨 둘게.”' },
        { when: function (c) { return c.outfit === '무희의 드레스'; }, t: '“그 드레스, 내가 손본 거야. 움직일 때 자락이 이렇게 흐르도록 말이지.”' },
        { when: function (c) { return c.season === '겨울'; }, t: '“겨울 천은 무거워야 따뜻해. 대신 안감을 부드럽게 넣었어.”' },
        { t: '“옷은 사람을 바꾸지 않아. 다만 숨겨 둔 것을 꺼내 줄 뿐이지.”' }
      ],
      choices: [
        { k: 'fit', label: '옷을 맞춘다', rep: '“허리는 이만큼, 어깨는 이만큼. …좋아, 이건 네 몸이 아니라 네 걸음에 맞춘 거야.”', fx: { grace: 1 }, aff: 2 },
        { k: 'color', label: '색을 상담한다', rep: '“자주색은 기품, 연분홍은 사교, 먹색은 결심. 무대에 따라 골라.”', fx: { charm: 1 }, aff: 1 },
        { k: 'gossip', label: '요즘 유행을 묻는다', rep: '“요즘 귀족가에서는 별자수 자락이 유행이야. 다음 계절엔 네 옷에도 넣어 줄까.”', aff: 1 }
      ]
    },
    steward: {
      n: '시종', ico: '🕯️', img: 'npc_steward',
      lines: [
        { when: function (c) { return c.fame >= 50; }, t: '“성의 기록에 그대 이름이 자주 오릅니다. 좋은 뜻으로요.”' },
        { when: function (c) { return c.pet; }, t: '“환수를 데리고 알현실에 오시다니. 왕자님은 좋아하시겠지만, 서기는 곤란해하겠군요.”' },
        { when: function (c) { return c.age <= 12; }, t: '“어린 손님이 알현실 복도를 이렇게 당당히 걷다니. 저도 허리를 펴야겠습니다.”' },
        { t: '“알현은 정해진 순서가 있습니다. 다만 이름을 아는 사람에게는 순서가 조금 짧아지지요.”' }
      ],
      choices: [
        { k: 'order', label: '알현 순서를 묻는다', rep: '“오후 두 번째 종이 울린 뒤가 가장 한산합니다. 그때 오시면 서기도 웃을 겁니다.”', hint: '알현은 오후 늦게가 유리합니다', aff: 1 },
        { k: 'rumor', label: '성 안 소식을 묻는다', rep: '“북쪽 변경의 세리가 최근 성에 편지를 보냈습니다. 내용은… 제가 아는 것보다 많을 겁니다.”', aff: 1 },
        { k: 'thank', label: '시종에게 감사를 표한다', rep: '“이런 말을 듣는 일은 드뭅니다. 오늘은 제가 문을 조금 더 활짝 열어 두겠습니다.”', fx: { grace: 1 }, aff: 2 }
      ]
    },
    lea: {
      n: '레아', ico: '👑', img: 'rival_lea', face: 'lea', rival: 'lea',
      lines: [
        { when: function (c) { return c.band === 'child'; }, t: '“네 드레스… 나쁘지 않네. 다음엔 나보다 예쁘게 입지 마.”' },
        { when: function (c) { return c.pet; }, t: '“그 동물, 네 곁에 있는 걸 보니 꽤 길들었네. …나도 하나 키워 볼까.”' },
        { when: function (c) { return c.aff >= 60; }, t: '“우리가 겨루는 건 무대에서만이야. 여기서는… 그냥 이야기해도 되는 거지?”' },
        { when: function (c) { return c.season === '봄'; }, t: '“광장 꽃등이 올라왔어. 무대 조명보다 정직한 빛이야. …왠지 네가 떠오르더라.”' },
        { when: function (c) { return c.outfit === '무희의 드레스'; }, t: '“무희의 옷… 나도 입어 봤지만, 넌 그 옷을 이기는 게 아니라 살리는구나.”' },
        { t: '“다음 무대는 양보하지 않아. 그 전에, 잠깐 이야기라면 들어줄게.”' }
      ],
      choices: [
        { k: 'stage', label: '무대 이야기를 꺼낸다', rep: '“무대는 이기는 곳이 아니라 기억되는 곳이야. …네가 그걸 안다면, 무섭겠다.”', fx: { grace: 1 }, aff: 1 },
        { k: 'praise', label: '그녀를 진심으로 칭찬한다', rep: '“…그런 말, 대놓고 하지 마. 볼이 붉으니까.”', aff: 2 },
        { k: 'secret', label: '속마음을 살짝 묻는다', rep: '“가끔은… 아무도 보지 않을 때, 네 이름이 어떻게 불릴지 상상해. 무섭고, 부럽고, 이상해.”', aff: 1, hint: '레아와의 이야기는 무대 이후로 이어집니다' }
      ]
    },
    kailyn: {
      n: '카일린', ico: '⚔️', img: 'rival_kailyn', face: 'kailyn', rival: 'kailyn',
      lines: [
        { when: function (c) { return c.aff >= 60; }, t: '“밥은 먹고 다니나? …훈련만 하는 얼굴이다. 내가 이 한 갈래, 나눠 주지.”' },
        { when: function (c) { return c.season === '겨울'; }, t: '“손이 얼어 칼자루가 아플 거야. 손목을 감아 둬. 그게 실력이다.”' },
        { when: function (c) { return c.clears > 0; }, t: '“동굴에서 큰 것을 잡았더군. …소문은 빠르다. 다음엔 같이 가라.”' },
        { when: function (c) { return c.pet; }, t: '“그 녀석, 전투 중에 네 뒤를 지켰겠지. 좋은 동료야. …내 말은, 진짜 전투에서는 말이다.”' },
        { t: '“말은 짧게. 대신 훈련은 길게.”' }
      ],
      choices: [
        { k: 'train', label: '훈련 비법을 묻는다', rep: '“매일 같은 검을 열 번. 그다음 한 번만 다르게. 그 한 번이 너를 바꿔.”', fx: { str: 1 }, aff: 1, hint: '무예 수업 효율 20% 상승' },
        { k: 'gear', label: '장비를 추천받는다', rep: '“가벼운 걸 골라. 무거운 방패는 도망칠 때 발이 느리다.”', aff: 1 },
        { k: 'care', label: '다친 곳을 살핀다', rep: '“…사람이 이러면 약해 보이는 거였군. 그래도 싫지 않다.”', fx: { hp: 1 }, aff: 2 }
      ]
    },
    luna: {
      n: '루나', ico: '📘', img: 'rival_luna', face: 'luna', rival: 'luna',
      lines: [
        { when: function (c) { return c.band === 'child'; }, t: '“이 책, 네 수준에는 조금 어려울 거야. 대신 그림이 많아. 가져가.”' },
        { when: function (c) { return c.season === '겨울'; }, t: '“겨울 밤에는 별이 가장 선명해. 별자리를 읽으면 길을 잃지 않아. 사람 마음도 그렇게 읽히면 좋을 텐데.”' },
        { when: function (c) { return c.aff >= 60; }, t: '“너와 이야기하면 수첩이 두 페이지씩 늘어. …고맙다고 해 두지.”' },
        { when: function (c) { return c.pet; }, t: '“그 환수, 별빛을 먹던데. 수첩에 적을 수 있을까.”' },
        { t: '“정확한 질문은 정확한 답을 데려와. 그래서 나는 질문을 먼저 고쳐.”' }
      ],
      choices: [
        { k: 'study', label: '마법 공부 조언을 듣는다', rep: '“암기보다 연결이야. 별자리와 축제와 사람을 연결하면 마법보다 오래 남아.”', fx: { int: 1 }, aff: 1 },
        { k: 'star', label: '별자리 운세를 묻는다', rep: '“네 별은 이번 달 회합 자리에 있어. 움직이면 커지고, 가만히 있으면 식어.”', hint: '이번 달은 알현·외출이 유리합니다', aff: 1 },
        { k: 'thank', label: '그동안의 도움에 감사한다', rep: '“…그런 말은 수첩에 적어 둘게. 지우지 않을 자신 있어.”', aff: 2 }
      ]
    },
    priest: {
      n: '사제', ico: '🕊️', img: 'npc_priest', face: 'priest',
      lines: [
        { when: function (c) { return c.band === 'child'; }, t: '“어린 영혼이 계단을 오르는 소리가 들리는 듯하군요. 신전은 늘 열려 있습니다.”' },
        { when: function (c) { return c.stress >= 60; }, t: '“얼굴에 그늘이 깊군요. 정오 기도만으로 모든 것이 풀리진 않지만, 적어도 숨은 고를 수 있지요.”' },
        { when: function (c) { return c.season === '가을'; }, t: '“수확제의 이름은 하늘에 적히고, 사람의 이름은 마음에 적힙니다. 둘 다 거둘 수 있다면 인복이 있네요.”' },
        { when: function (c) { return c.fame >= 50; }, t: '“성문지기의 오래된 기록에 그대 이름이 보였습니다. 별이 조금씩 자리를 옮기는군요.”' },
        { t: '“별빛 신전의 종은 세 번 울린 뒤에야 진짜로 울린다고 하지요.”' }
      ],
      choices: [
        { k: 'hint', label: '별빛 신화를 묻는다', rep: '“별빛을 이어받은 자는 왕관이 아니라 길을 얻게 된다지요. 마지막 계단에서 뒤를 돌아보면 흔적이 보일 겁니다.”', hint: '엔딩은 길의 연결에 따라 달라집니다', aff: 1 },
        { k: 'rest', label: '잠시 기도하고 싶다', rep: '“눈을 감으세요. 내일의 소리를 듣는 것이 기도입니다.”', fx: { stress: -8 }, aff: 2 },
        { k: 'faith', label: '기도를 올린다', rep: '“별빛이 그대의 손을 잡을 것입니다.”', fx: { faith: 1 }, aff: 1 }
      ]
    },
    nun: {
      n: '수녀', ico: '🌿', img: 'npc_nun', face: 'nun',
      lines: [
        { when: function (c) { return c.band === 'child'; }, t: '“어서 오세요. 꽃을 좋아하나 봐요, 기도의 섬돌에 잎이 붙었네요.”' },
        { when: function (c) { return c.stress >= 50; }, t: '“숨을 고르는 것도 기도랍니다. 서두르지 않아도 괜찮아요.”' },
        { when: function (c) { return c.pet; }, t: '“저 아이가 웃고 있네요. 동물은 사람이 감춘 피로를 알아채요. 조금 쉬어 주세요.”' },
        { when: function (c) { return c.season === '봄'; }, t: '“봄꽃은 저물면서도 향을 남기지요. 사람도 그렇습니다.”' },
        { t: '“오늘도 스스로를 너무 몰아세우지 않으셨으면 좋겠어요.”' }
      ],
      choices: [
        { k: 'rest', label: '차 한 잔을 청한다', rep: '“따뜻한 것을 드세요. 지친 마음은 천천히 데워야 해요.”', fx: { stress: -10 }, aff: 1 },
        { k: 'advice', label: '고민을 털어놓는다', rep: '“답을 드릴 수는 없어요. 대신 함께 조금 앉아 있을 수는 있어요.”', aff: 2 },
        { k: 'gift', label: '작은 빵을 나눈다', rep: '“이런 것까지… 아이들이 좋아하겠어요. 복 많이 받으세요.”', fx: { moral: 1 }, aff: 1 }
      ]
    },
    smith: {
      n: '대장장이 브람', ico: '⚒️', img: 'npc_smith',
      lines: [
        { when: function (c) { return c.band === 'child'; }, t: '“어, 꼬맹이. 칼은 아직 이르다. 대신 못 하나 만들어 볼래? 손이 기억해야 해.”' },
        { when: function (c) { return c.clears > 0; }, t: '“동굴에서 뭘 좀 부숴 왔다고? 바위 골렘은 균열부터 노려. 번쩍이는 데만 보면 손해라구.”' },
        { when: function (c) { return c.outfit === '기사 갑주'; }, t: '“갑주는 함부로 줄이지 마라. 어깨가 끼면 검을 못 들지.”' },
        { when: function (c) { return c.season === '겨울'; }, t: '“쇠도 겨울엔 잘 부러진다. 장비는 따뜻한 데 두고 써라.”' },
        { t: '“불은 정직해. 잘못하면 바로 데이지.”' }
      ],
      choices: [
        { k: 'tip', label: '전투 요령을 묻는다', rep: '“방패를 든 놈은 발을 본다. 검이 무거운 놈은 숨을 본다. 그게 다야.”', hint: '철벽 속성은 강타·마법에 약합니다', aff: 1 },
        { k: 'gear', label: '장비를 점검받는다', rep: '“…봐라, 이 자국. 아껴 썼구나. 오늘은 무료로 다듬어 주지.”', fx: { str: 1 }, aff: 2 },
        { k: 'lore', label: '무기 이야기를 듣는다', rep: '“젊었을 때 왕실 무구를 손봤지. 그때 만든 검 하나가 아직 어딘가 돌아다닌다더라.”', aff: 1 }
      ]
    },
    merchant: {
      n: '수상한 상인', ico: '🧳', img: 'npc_merchant',
      lines: [
        { when: function (c) { return c.band === 'child'; }, t: '“어린 손님은 처음이군. 첫 손님은 값을 반으로 깎아 주지… 농담이야, 반은 손해라.”' },
        { when: function (c) { return c.season === '가을'; }, t: '“수확제 철에는 씨앗값이 오르지. 사 두면 이득일걸?”' },
        { when: function (c) { return c.aff >= 60; }, t: '“자네가 오면 나도 값을 못 속이겠어. …진짜로 이득은 여기서 봤네.”' },
        { when: function (c) { return c.gold < 100; }, t: '“주머니가 가벼워 보이는군. 이번엔 외상이야. 다음에 갚아.”' },
        { t: '“좋은 물건은 재고가 아니라 사람에게 붙는 법이지.”' }
      ],
      choices: [
        { k: 'deal', label: '물가 정보를 묻는다', rep: '“가죽은 내릴 거고, 씨앗은 오를 거야. 필요한 건 지금이야.”', hint: '이번 달 물가 정보를 갱신했습니다', aff: 1 },
        { k: 'rumor', label: '수상한 소문을 묻는다', rep: '“밤 마을 뒷골목 문이 열린다더군. 주머니가 두둑할 때만 말이지.”', aff: 1 },
        { k: 'barter', label: '값을 깎아 달라 조른다', rep: '“하아… 자네 앞에서는 장사꾼 체면이 서질 않아. 5%만!”', fx: { sense: 1 }, aff: 1 }
      ]
    },
    bard: {
      n: '음유시인', ico: '🎻', img: 'npc_bard',
      lines: [
        { when: function (c) { return c.season === '봄'; }, t: '“봄 노래는 멜로디가 짧아야 해. 길면 봄이 가버리니까.”' },
        { when: function (c) { return c.pet; }, t: '“네 동료와 어울리는 리듬이 있더라. 그걸 곡으로 만들어 볼까?”' },
        { when: function (c) { return c.festWins > 0; }, t: '“무대에서 네 이름이 울릴 때, 나는 장조를 틀었어. 사람들은 그걸 모르지.”' },
        { when: function (c) { return c.aff >= 60; }, t: '“곡 하나를 다 듣게 해 줄까? 제목은 아직 없어. …네 이름은 넣지 않을게, 부끄러우니까.”' },
        { t: '“이야기는 노래가 되고, 노래는 도시의 기억이 되지.”' }
      ],
      choices: [
        { k: 'song', label: '한 곡을 청한다', rep: '사부곡을 연주했다. 낯익은 곡인데, 마지막 소절이 다르다.', fx: { art: 1 }, aff: 2 },
        { k: 'story', label: '이야기를 하나 듣는다', rep: '“옛날 별을 훔친 아이가 있었어. 아이는 별을 돌려준 대신 밤하늘의 규칙을 배웠지.”', hint: '별자리는 종족·운명 힌트가 됩니다', aff: 1 },
        { k: 'tease', label: '그의 노래를 맞힌다', rep: '“헉, 그 마지막 구절은 아무한테도 안 불렀는데!”', fx: { charm: 1 }, aff: 1 }
      ]
    },
    mage: {
      n: '마법사 선생', ico: '🧙', img: 'npc_mage',
      lines: [
        { when: function (c) { return c.band === 'child'; }, t: '“10살에게 마법은 너무 이르나? 천재는 늘 이르게 시작하지.”' },
        { when: function (c) { return c.season === '겨울'; }, t: '“겨울에는 정전기가 마나를 싣는다. 실수도 늘어나지. 조심하게.”' },
        { when: function (c) { return c.aff >= 60; }, t: '“자네가 탑에 오면 종이 냄새가 달라진다. 좋은 의미일세.”' },
        { t: '“마법은 소원을 명령어로 바꾸는 일일세. 그래서 단어가 가장 어렵지.”' }
      ],
      choices: [
        { k: 'magic', label: '마법을 배우고 싶다', rep: '“불꽃은 작게, 정확하게. 마력은 미사여구를 싫어하네.”', fx: { int: 1 }, aff: 1 },
        { k: 'theory', label: '탑의 이론을 묻는다', rep: '“모든 주문은 이름보다 위치가 중요하다네. 어디에 서 있느냐가 결과를 바꾸지.”', hint: '전투에서 위치·각도가 판정에 영향합니다', aff: 1 },
        { k: 'joke', label: '실수담을 조른다', rep: '“한 번은 의자에게 폭풍을 불렀지. 의자는 돌아오지 않았네.”', aff: 1 }
      ]
    },
    librarian: {
      n: '사서', ico: '📚', img: 'npc_librarian',
      lines: [
        { when: function (c) { return c.band === 'child'; }, t: '“아직 책을 넘기는 손이 서툴군요. 괜찮아요, 넘기다 베이는 사람이 더 잘 읽는 법이니까.”' },
        { when: function (c) { return c.season === '여름'; }, t: '“여름엔 서고가 습해요. 책은 견디는데 사람은 못 견디죠.”' },
        { when: function (c) { return c.aff >= 60; }, t: '“당신이 읽은 책에 메모가 남아 있어요. 나는 그게 제일 좋아요.”' },
        { t: '“모르는 것을 모른다고 적는 게 독서의 절반이에요.”' }
      ],
      choices: [
        { k: 'book', label: '책을 추천받는다', rep: '“이번엔 『별의 발자국』을 권해요. 길을 잃은 사람이 별을 읽는 이야기죠.”', fx: { int: 1 }, aff: 1 },
        { k: 'study', label: '공부 요령을 묻는다', rep: '“한 시간에 한 권보다, 한 권을 세 번 읽는 게 좋아요. 세 번째에야 내 것이 돼요.”', hint: '지력 수업은 반복이 유리합니다', aff: 1 },
        { k: 'quiet', label: '함께 조용히 읽는다', rep: '“…이런 시간도 도서관의 일부네요.”', fx: { stress: -6 }, aff: 2 }
      ]
    },
    instructor: {
      n: '병영 교관', ico: '🛡️', img: 'npc_instructor',
      lines: [
        { when: function (c) { return c.band === 'child'; }, t: '“어린 것치고 눈이 살아 있군. 오늘은 목검부터 쥐어 봐라.”' },
        { when: function (c) { return c.clears > 0; }, t: '“보고받았다. 동굴에서 물러서지 않았다더군. 병영에서는 그걸 가장 높이 산다.”' },
        { when: function (c) { return c.season === '겨울'; }, t: '“겨울 훈련은 짧게, 대신 뜨겁게. 감기로 쓰러지면 그게 패배다.”' },
        { t: '“검은 무섭지 않다. 무서운 건 검이 떨리는 순간이다.”' }
      ],
      choices: [
        { k: 'train', label: '훈련을 부탁한다', rep: '“좋다. 오늘은 발부터. 발이 무너지면 검은 거짓말을 한다.”', fx: { hp: 1 }, aff: 1 },
        { k: 'report', label: '전투 보고를 한다', rep: '“적의 전조를 봤다면 그건 이미 절반은 이긴 것이다. 다음엔 반격까지.”', hint: '강공격 전조는 방어로 받아내면 반격합니다', aff: 2 },
        { k: 'ask', label: '병영의 고민을 묻는다', rep: '“병사들이 요즘 별자리 이야기를 한다. …그걸 두려움이 아니라 희망으로 바꾸는 게 내 일이지.”', aff: 1 }
      ]
    },
    barkeep: {
      n: '야간 바텐더', ico: '🍸', img: 'npc_barkeep',
      lines: [
        { when: function (c) { return c.age < 16; }, t: '“어린 손님에게는 주스지. 대신 나쁜 소식은 무료로 들려주지.”' },
        { when: function (c) { return c.pet; }, t: '“그 동물, 내 술잔 냄새를 기억하네. 손님보다 인사성이 좋아.”' },
        { when: function (c) { return c.season === '여름'; }, t: '“여름밤은 손님이 많아. 소문도 많고, 계산은 더러워지지.”' },
        { when: function (c) { return c.aff >= 60; }, t: '“당신이 오면 조용한 자리를 비워 둬. 그건 내 방식의 신뢰야.”' },
        { t: '“왕국의 소문은 잔보다 빨리 돌아.”' }
      ],
      choices: [
        { k: 'rumor', label: '왕국 소문을 묻는다', rep: '“북쪽 변경의 세리가 최근 움직인다더군. 좋은 뜻은 아닐 거야.”', aff: 1 },
        { k: 'drink', label: '따뜻한 음료를 청한다', rep: '“여기, 오늘의 잔. 값은 이야기로 받지.”', fx: { stress: -6 }, aff: 2 },
        { k: 'tip', label: '팁을 남긴다', rep: '“이 정도면 다음 소문은 먼저 알려주지.”', fx: { charm: 1 }, aff: 1 }
      ]
    },
    informant: {
      n: '정보꾼', ico: '🗝️', img: 'npc_informant',
      lines: [
        { when: function (c) { return c.band === 'child'; }, t: '“어린 아이가 이런 골목에. …뭐, 나쁜 사람은 아니야. 아직은.”' },
        { when: function (c) { return c.clears > 1; }, t: '“동굴 지도를 세 번이나 들고 나왔다지. 내 정보보다 정확하군. 자존심 상해.”' },
        { when: function (c) { return c.pet; }, t: '“그 환수, 숨은 문 냄새를 맡는다고? …나보다 나은데.”' },
        { when: function (c) { return c.aff >= 60; }, t: '“좋은 정보는 사람을 고르지. 내가 널 고른 거지.”' },
        { t: '“비밀은 값이 있고, 값은 사람을 가려.”' }
      ],
      choices: [
        { k: 'hint', label: '숨은 방을 묻는다', rep: '“동굴 벽이 너무 매끈한 곳이 있어. 그 뒤에 뭔가 있지. 지렛대는 항상 가까이에 둬.”', hint: '지렛대로 철문을 열면 보물 금고가 있습니다', aff: 1 },
        { k: 'boss', label: '보스 약점을 묻는다', rep: '“사슴은 뿔, 골렘은 균열, 마왕은 그림자. 빛이 닿지 않는 곳을 노려.”', hint: '보스마다 약점 속성이 다릅니다', aff: 1 },
        { k: 'egg', label: '별빛 알 이야기를 묻는다', rep: '“동굴 깊은 곳에서 알을 봤다는 이야기가 있어. 값은… 네가 별을 좋아한다는 것 정도.”', hint: '동굴에서 별빛 알을 찾을 수 있습니다', aff: 2 }
      ]
    }
  };

  /* ================= 무사수행 NPC ================= */
  var FIELD = {
    merchant: {
      n: '행상인', ico: '🧳', img: 'npc_merchant',
      lines: [
        { when: function (c) { return c.pet; }, t: '“그 동료, 이 근처에서 냄새를 맡더니 보물을 찾아냈어. 거래는 다음에 하지, 지금은 봐주는 중이야.”' },
        { when: function (c) { return c.clears > 0; }, t: '“사슴 뿔을 가져왔다는 소문을 들었어. 그런 손님은 값을 잘 안 따져서 좋아.”' },
        { when: function (c) { return c.age > 15; }, t: '“자네 같은 여행자를 보면 나도 한 번쯤은 지도 없이 가 보고 싶어져.”' },
        { t: '“길 위에서 만난 인연은 값이 없지. 팔 순 없지만.”' }
      ],
      choices: [
        { k: 'market', label: '물건을 구경한다', rep: '“좋은 물건이 있어. 다만 이번 지갑보다는 다음 지갑이 더 잘 맞겠군.”', aff: 1 },
        { k: 'tip', label: '동굴 안쪽 소식을 묻는다', rep: '“동굴은 세 갈래야. 오른쪽은 함정, 가운데는 물, 왼쪽은… 운이 좋으면 알이 있지.”', hint: '동굴 갈림길은 왼쪽을 먼저 살펴보세요', aff: 1 },
        { k: 'tea', label: '따뜻한 차를 나눈다', rep: '“이런 곳에서 차라니. 오늘 장사는 여기까지가 맞겠어.”', fx: { stress: -5 }, aff: 2 }
      ]
    },
    sage: {
      n: '은둔 현자', ico: '🧙', img: 'npc_sage',
      lines: [
        { when: function (c) { return c.festWins > 0; }, t: '“무대의 이름은 바람을 타지. 대지의 뿌리는 무대를 모르지. 둘 다 필요하다네.”' },
        { when: function (c) { return c.season === '겨울'; }, t: '“겨울에는 별이 많이 내려오지. 대신 오래 남지.”' },
        { when: function (c) { return c.pet; }, t: '“그 환수와 대화를 나눠 봤나? 동물은 대답보다 표정이 정확하다네.”' },
        { t: '“길을 묻는 자에게는 길이 아니라 눈을 주지.”' }
      ],
      choices: [
        { k: 'riddle', label: '수수께끼에 답한다', rep: '“정답이군. 오래 닫힌 문은 대개 안쪽에서 잠근 것이지. 이 열쇠를 가져가게.”', fx: { int: 1 }, aff: 2 },
        { k: 'star', label: '별자리 이야기를 듣는다', rep: '“네 별은 망설임의 자리에 있네. 망설임은 나쁜 게 아니지, 한 걸음이 더 무거울 뿐.”', hint: '불확실할 때는 한 번 더 확인하세요', aff: 1 },
        { k: 'tea', label: '차를 함께 한다', rep: '“뜨거운 차와 뜨거운 마음은 함께 두면 다칠 것이네.”', fx: { stress: -6 }, aff: 1 }
      ]
    },
    traveler: {
      n: '리아', ico: '🗺️', img: 'npc_traveler',
      lines: [
        { when: function (c) { return c.aff >= 50; }, t: '“우리 또 만났네. 길 위에서 세 번째 만남이면, 이제 친구라고 불러도 되지?”' },
        { when: function (c) { return c.pet; }, t: '“너희 둘 보면 한 쌍의 여행자 같아. 지도 없이도 길을 잃지 않을 것 같아.”' },
        { when: function (c) { return c.season === '여름'; }, t: '“여름 강변길은 시원하지만, 모래가 발목을 잡아. 발목을 조심해.”' },
        { t: '“멀리 가는 내내, 난 가끔 뒤를 돌아봐. 집이 아직 있는지 확인하느라.”' }
      ],
      choices: [
        { k: 'hint', label: '길을 묻는다', rep: '“이 방향으로 두 번, 그다음 물을 오른쪽에 두고 세 번. 잊지 마.”', aff: 1 },
        { k: 'story', label: '그녀의 여행을 듣는다', rep: '“바다 끝에서 성문처럼 하얀 절벽을 봤어. 그날 이후로 지도가 재미없어졌지.”', fx: { sense: 1 }, aff: 2 },
        { k: 'care', label: '물을 나눠 준다', rep: '“고맙다, 이건 정말 컸어. 다음엔 내가 챙길게.”', fx: { hp: 1 }, aff: 1 }
      ]
    },
    knight: {
      n: '순찰 기사', ico: '🛡️', img: 'npc_guard',
      lines: [
        { when: function (c) { return c.band === 'child'; }, t: '“동굴에 혼자 들어간 아이가 있다고 해서 순찰을 나섰다. …너구나.”' },
        { when: function (c) { return c.clears > 0; }, t: '“동굴 입구에 표식을 남겼지? 그 표식 덕에 다친 사람을 찾았네.”' },
        { when: function (c) { return c.season === '겨울'; }, t: '“설산은 발자국이 빨리 지워져. 길을 잃으면 바람을 등지고 서.”' },
        { t: '“기사는 이기는 사람이 아니라 돌아오는 사람입니다.”' }
      ],
      choices: [
        { k: 'quest', label: '의뢰를 받는다', rep: '“동굴 안쪽 큰뿔을 가져와 주게. 부탁은 하나뿐이네.”', aff: 1 },
        { k: 'tip', label: '전투 요령을 묻는다', rep: '“적의 강공격 전조를 보면 방어로 받아내게. 받아내고 나면 반격의 기회가 온다.”', hint: '방어는 전조를 흘리고 반격합니다', aff: 1 },
        { k: 'thank', label: '치안에 감사한다', rep: '“…이런 말 듣는 것도 오랜만이군. 조심히 다녀오게.”', fx: { moral: 1 }, aff: 2 }
      ]
    },
    priest: {
      n: '사제', ico: '🕊️', img: 'npc_priest',
      lines: [
        { when: function (c) { return c.stress >= 50; }, t: '“여긴 어두우니 마음도 어둡다 여기기 쉽지. 하지만 횃불은 어둠을 이기지 않고, 그냥 같이 걷지.”' },
        { when: function (c) { return c.pet; }, t: '“저 환수도 기도하는 것처럼 조용하군요. 별빛은 원래 말이 없습니다.”' },
        { t: '“동굴의 제단은 욕심이 아니라 정직함을 바랍니다.”' }
      ],
      choices: [
        { k: 'heal', label: '쉬어 간다', rep: '“기도를 올리겠습니다. …기력이 돌아왔을 겁니다.”', aff: 1 },
        { k: 'bless', label: '가호를 청한다', rep: '“별빛이 그대의 다음 걸음을 지켜 주기를.”', fx: { faith: 1 }, aff: 1 },
        { k: 'talk', label: '동굴 이야기를 나눈다', rep: '“이곳의 비석은 잊힌 이름을 새긴 것이지요. 잊지 않는 것이 가장 오래된 기도입니다.”', fx: { sense: 1 }, aff: 2 }
      ]
    }
  };

  var NONE = { n: '여행자', ico: '💬', img: 'npc_traveler', lines: [{ t: '“이 근처에서 길을 잃었나 보군요.”' }], choices: [{ k: 'bye', label: '헤어진다', rep: '“조심히 가세요.”' }] };

  function metaLine(c, isTown) {
    var meta = [];
    if (isTown) meta.push('친밀도 ' + c.aff);
    if (c.pet) meta.push('함께: ' + c.pet);
    meta.push(c.season);
    return meta.join(' · ');
  }

  function sheetFor(data, c, isTown) {
    var line = pickLine(data.lines || [], c);
    var portrait = '', big = '';
    try {
      if (data.face) {
        var ex = exprFor(data.face, c);
        var u = faceUri(data.face, ex);
        if (u) big = '<img class="talk-portrait" src="' + u + '" alt="">';
      }
      var uri = thumbUri(data);
      if (uri) portrait = '<img src="' + uri + '" alt="" class="talk-face">';
    } catch (e) {}
    var h = '<div class="talk-wrap">';
    if (big) h += '<div class="talk-stage">' + big + '</div>';
    h += '<div class="talk-head">' + portrait +
      '<div><div class="talk-name">' + esc(data.n) + '</div><div class="talk-meta" data-tmeta="1">' + esc(metaLine(c, isTown)) + '</div></div></div>';
    /* 대사 말풍선 바로 아래에 답변 말풍선이 이어 붙는다.
       질문은 아래 선택지에 있고, 답변은 화면 맨 아래가 아니라 이 자리(초상화 아래 말풍선)에 뜬다. */
    /* 계절 인사 · 단골 표시 — 말풍선 위에 한 줄 */
    try { if (window.RG_STREET && RG_STREET.seasonLine) { var _sl = RG_STREET.seasonLine(); if (_sl) h += '<p class="talk-season">' + esc(_sl) + '</p>'; } } catch (e0) {}
    try { if (window.RG_IN && RG_IN.regularLine) { var _rl = RG_IN.regularLine(); if (_rl) h += '<p class="talk-season">' + esc(_rl) + '</p>'; } } catch (e0) {}
    h += '<p class="talk-line" data-tline="1">' + esc(line) + '</p>';
    h += '<div class="talk-say" data-tsay="1" hidden></div>';
    try {
      if (window.RG_NEWS) h += '<p class="talk-news">📰 요즘 소문 · ' + esc(RG_NEWS.head()) + '</p>';
    } catch (e0) {}
    h += '<div class="talk-choices" data-tchoices="1">';
    /* 이 인물만의 전용 스크립트(2~3컷 연출) — 대화 선택지 맨 위에 붙는다 */
    try {
      var sp = (window.RG_SCENE && RG_SCENE.choiceFor) ? RG_SCENE.choiceFor(c.id) : null;
      if (sp && isTown) h += '<button class="talk-choice scene" data-scene="' + esc(sp.scene) + '">' + esc(sp.label) + '</button>';
    } catch (e0) {}
    (data.choices || []).forEach(function (ch, i) {
      h += '<button class="talk-choice" data-talk="' + i + '">' + esc(ch.label) + '</button>';
    });
    h += '<button class="talk-choice ghost" data-talk="self">👗 내 딸의 지금 모습</button>';
    h += '<button class="talk-choice ghost" data-talk="bye">인사하고 헤어진다</button>';
    h += '<button class="talk-choice ghost back" data-talk="bye">← 돌아가기</button>';
    h += '</div>';
    h += '</div>';
    return h;
  }

  /* 답변은 말풍선 자리에 넣고, 시트를 다시 그리지 않는다.
     (예전엔 innerHTML을 통째로 갈아 끼우면서 모든 선택지 클릭이 '닫기'로 바뀌어
      두 번째 질문을 누르면 대화창이 닫혀 버렸다) */
  function showReply(body, data, id, isTown, btn, repHtml, chipsHtml) {
    var c = ctx(id);
    var meta = body.querySelector('[data-tmeta]');
    if (meta) meta.textContent = metaLine(c, isTown);
    var say = body.querySelector('[data-tsay]');
    if (say) {
      var q = btn ? (btn.textContent || '').replace(/^[✓✔]\s*/, '').trim() : '';
      say.innerHTML = '<div class="talk-bubble">' +
        (q ? '<span class="talk-q">' + esc(q) + '</span>' : '') +
        repHtml + (chipsHtml ? '<div class="talk-chips">' + chipsHtml + '</div>' : '') +
        '</div>';
      say.hidden = false;
      say.classList.remove('pop');
      void say.offsetWidth;
      say.classList.add('pop');
    }
    body.querySelectorAll('[data-talk]').forEach(function (x) { if (x.classList) x.classList.remove('on'); });
    if (btn && btn.classList) btn.classList.add('on');
    focusReply(body, say);
  }

  /* 답변이 말풍선 자리에 보이도록 시트 본문만 살짝 스크롤한다(화면 전체는 움직이지 않는다) */
  function focusReply(body, say) {
    if (!body || !say) return;
    var bb = body.getBoundingClientRect();
    var line = body.querySelector('[data-tline]');
    if (line) {
      var lr = line.getBoundingClientRect();
      if (lr.top < bb.top + 6) body.scrollTop += Math.floor(lr.top - bb.top - 8);
    }
    var sr = say.getBoundingClientRect();
    if (sr.bottom > bb.bottom - 8) body.scrollTop += Math.ceil(sr.bottom - bb.bottom + 12);
    else if (sr.top < bb.top + 6) body.scrollTop += Math.floor(sr.top - bb.top - 8);
  }

  /* 선택지 클릭 — 몇 번째 질문을 눌러도 대화창이 닫히지 않고 그 자리에서 답변이 갱신된다 */
  function bindTalk(body, data, id, isTown) {
    if (!body) return;
    body.querySelectorAll('[data-scene]').forEach(function (b) {
      b.onclick = function () {
        var sc = b.getAttribute('data-scene');
        if (!sc || !window.RG_SCENE) return;
        try { if (RG_AUDIO) RG_AUDIO.sfx('ok'); } catch (e) {}
        try { RG.closeSheet(); } catch (e) {}
        setTimeout(function () { try { RG_SCENE.play(sc, id); } catch (e) {} }, 70);
      };
    });
    body.querySelectorAll('[data-talk]').forEach(function (b) {
      b.onclick = function () {
        var k = b.getAttribute('data-talk');
        if (k === 'bye') {
          /* 두 번 눌러도 안전하게 — 닫은 뒤 같은 클릭이 다시 들어오지 않게 막는다 */
          if (b.__closing) return;
          b.__closing = 1;
          try { RG.closeSheet(); } catch (e) {}
          setTimeout(function () { b.__closing = 0; }, 500);
          /* 실내에서 닫았다면 방 안 조작 버튼을 다시 세워 둔다 */
          try { if (window.RG_IN && RG_IN.isOpen && RG_IN.isOpen()) { var st = RG_IN.state(); if (st) { st.nearKey = ''; RG_IN.refresh(); } } } catch (e2) {}
          return;
        }
        if (k === 'self') { css(); showSelf(); return; }
        var ch = (data.choices || [])[parseInt(k, 10)];
        if (!ch) return;
        if (ch.k === 'story' && window.RG_STAGE2 && RG_STAGE2.openStory) {
          try { RG_STAGE2.openStory(id); } catch (e) {}
          return;
        }
        try { if (RG_AUDIO) RG_AUDIO.sfx('ok'); } catch (e) {}
        var rep = [], chips = [];
        if (ch.rep) rep.push('<p class="talk-reply">' + esc(ch.rep) + '</p>');
        if (ch.hint) chips.push('<span class="talk-chip hint">💡 ' + esc(ch.hint) + '</span>');
        if (ch.fx) {
          try { RG.applyFx(ch.fx); } catch (e) {}
          var fl = fxLine(ch.fx);
          if (fl) chips.push('<span class="talk-chip fx">' + esc(fl) + '</span>');
        }
        if (ch.aff) {
          var na = bump(id, ch.aff);
          if (data.rival) { try { RG.assetBondAdd && RG.assetBondAdd(data.rival, ch.aff); } catch (e) {} }
          chips.push('<span class="talk-chip aff">💗 친밀도 +' + ch.aff + ' <i>현재 ' + na + '</i></span>');
        }
        try { RG.save && RG.save(); } catch (e) {}
        showReply(body, data, id, isTown, b, rep.join(''), chips.join(''));
      };
    });
  }

  function openTown(id) {
    var data = TOWN[id];
    if (!data) data = NONE;
    var c = ctx(id);
    var s = S();
    if (s) {
      if (!s.village) s.village = {};
      if (!s.village.talk) s.village.talk = {};
      s.village.talk[id] = (s.village.talk[id] || 0) + 1;
      c.talks = s.village.talk[id];
      /* 2026-12-23 — 마을 사람과의 대화도 성적표 「함께한 시간·대화」에 잡히게 */
      try { if (window.LIVING && LIVING.onTalk) LIVING.onTalk(id); } catch (eLt) {}
    }
    RG.openSheet(data.ico + ' ' + data.n, sheetFor(data, c, true));
    var body = document.getElementById('sheetBody');
    if (!body) return;
    bindTalk(body, data, id, true);
    /* 여관 안에서 숙소 주인과 이야기하면 '방을 잡고 잔다'가 하나 더 붙는다 */
    try { if (window.RG_IN && RG_IN.talkExtra) RG_IN.talkExtra(body, id); } catch (e) {}
  }

  function fxLine(fx) {
    var L = { hp: '체력', str: '근력', int: '지력', grace: '기품', charm: '매력', moral: '도덕성', faith: '신앙', art: '예술', sense: '감수성', stress: '피로' };
    var out = [];
    Object.keys(fx || {}).forEach(function (k) {
      if (!L[k]) return;
      out.push(L[k] + (fx[k] > 0 ? ' +' : ' ') + fx[k]);
    });
    return out.length ? '✨ ' + out.join(' · ') : '';
  }

  function openField(kind) {
    var data = FIELD[kind] || NONE;
    var c = ctx(kind);
    RG.openSheet(data.ico + ' ' + data.n, sheetFor(data, c, false));
    var body = document.getElementById('sheetBody');
    if (!body) return;
    bindTalk(body, data, kind, false);
  }

  /* 시트 대화 스타일 */
  function css() {
    if (document.getElementById('talkCss')) return;
    var st = document.createElement('style');
    st.id = 'talkCss';
    st.textContent =
      '.talk-wrap{display:flex;flex-direction:column;gap:12px}' +
      '.talk-head{display:flex;gap:11px;align-items:center}' +
      '.talk-face{width:50px;height:50px;object-fit:contain;image-rendering:pixelated;background:rgba(20,14,28,.05);border-radius:10px;padding:2px}' +
      '.talk-name{font:700 15px/1.2 "Pretendard",system-ui,sans-serif;color:#3d2a16}' +
      '.talk-meta{font-size:11px;color:#7a6650;margin-top:2px}' +
      '.talk-line{margin:0;padding:12px 13px;border-radius:13px;background:rgba(255,252,244,.75);border:1px solid rgba(140,104,58,.16);font-size:13.5px;line-height:1.7;color:#33240f}' +
      '.talk-say{margin:0}' +
      '.talk-say[hidden]{display:none}' +
      '.talk-bubble{position:relative;padding:12px 13px 13px;border-radius:13px;background:rgba(255,250,238,.9);border:1px solid rgba(150,110,60,.22)}' +
      '.talk-bubble:before{content:"";position:absolute;left:18px;top:-5px;width:9px;height:9px;background:rgba(255,250,238,.95);border-left:1px solid rgba(150,110,60,.22);border-top:1px solid rgba(150,110,60,.22);transform:rotate(45deg)}' +
      '.talk-q{display:inline-block;margin:0 0 7px;padding:0;color:#8a6a3c;font-size:10.5px;font-weight:700;line-height:1.5}' +
      '.talk-q:before{content:"↩ "}' +
      '.talk-say .talk-reply{margin:0;font-size:13.5px;line-height:1.7;color:#2f2109}' +
      '.talk-chips{display:flex;flex-wrap:wrap;gap:6px;margin-top:9px}' +
      '.talk-chip{display:inline-block;padding:3px 9px;border-radius:9px;font-size:10.5px;font-weight:700;line-height:1.55;border:none}' +
      '.talk-chip i{font-style:normal;opacity:.75;font-weight:600}' +
      '.talk-chip.aff{background:rgba(244,208,226,.55);color:#7a3a55}' +
      '.talk-chip.fx{background:rgba(208,238,202,.6);color:#3a6634}' +
      '.talk-chip.hint{background:rgba(255,226,160,.6);color:#5a3d14}' +
      '.talk-choice.on{border-color:rgba(185,138,66,.9);background:rgba(255,246,226,.95)}' +
      '.talk-say.pop .talk-bubble{animation:talkPop .22s ease-out}' +
      '@keyframes talkPop{from{opacity:.2;transform:translateY(-5px)}to{opacity:1;transform:none}}' +
      '.talk-choices{display:flex;flex-direction:column;gap:8px}' +
      '.talk-choice{padding:12px 13px;border-radius:12px;border:1px solid rgba(150,110,60,.22);background:rgba(255,250,238,.85);color:#43301b;font:600 13px/1.35 "Pretendard",system-ui,sans-serif;text-align:left;cursor:pointer}' +
      '.talk-choice.ghost{background:transparent;color:#7a6450;border-color:rgba(150,110,60,.14)}' +
      '.talk-choice.scene{border-color:rgba(186,140,60,.5);background:linear-gradient(180deg,rgba(255,240,206,.96),rgba(250,224,170,.9));color:#4a3010;font-weight:700}' +
      '.talk-choice.sleep{border-color:rgba(120,120,190,.45);background:linear-gradient(180deg,rgba(232,236,255,.95),rgba(206,214,246,.9));color:#2c2c52;font-weight:700}' +
      '.talk-result{display:flex;flex-direction:column;gap:7px;margin-top:4px}' +
      '.talk-reply{margin:0;font-size:13px;line-height:1.62;color:#33240f}' +
      '.talk-hint{margin:0;padding:9px 11px;border-radius:10px;background:rgba(255,226,160,.55);border:1px solid rgba(186,140,60,.4);font-size:12px;color:#5a3d14}' +
      '.talk-fx{margin:0;font-size:12px;color:#3f6b3a;font-weight:600}' +
      '.talk-news{margin:0;font-size:11px;line-height:1.55;color:#8d7a5c}' +
      '.talk-stage{position:relative;border-radius:14px;overflow:hidden;background:radial-gradient(120% 90% at 50% 0%,rgba(255,236,200,.55),rgba(180,150,190,.28) 65%,rgba(60,40,70,.35));border:1px solid rgba(150,110,60,.3)}' +
      '.talk-stage .talk-portrait{display:block;width:100%;height:auto;max-height:44vh;object-fit:contain;object-position:center top;filter:drop-shadow(0 8px 14px rgba(40,20,10,.35))}' +
      '.self-wrap{display:flex;flex-direction:column;gap:8px;align-items:center}' +
      '.self-portrait{width:100%;max-height:52vh;object-fit:contain;border-radius:14px;background:radial-gradient(120% 90% at 50% 0%,rgba(255,236,200,.5),rgba(120,90,140,.3));border:1px solid rgba(150,110,60,.3)}' +
      '.self-name{font:700 13.5px "Pretendard",system-ui,sans-serif;color:#3d2a16}' +
      '.self-exprs{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;width:100%}' +
      '.self-exprs .talk-choice{text-align:center;padding:8px 4px}';
    document.head.appendChild(st);
  }

  function showSelf() {
    var s = S() || {};
    var fam = outfitFamily();
    var names = { knight: '기사 갑주', party: '무도회 드레스', mage: '마법사 로브', neutral: '기본 드레스' };
    var o = (s.wardrobe || {}).outfit;
    var OUTFIT_N2 = { basic: '기본 드레스', dress: '금빛 꽃잎 드레스', knight: '기사 갑주', cloak: '여행 망토',
      resort: '휴양지 원피스', suit: '정장', academy: '학당 교복', dancer: '무희의 드레스', start_noble: '귀족 드레스',
      start_knight: '기사 가문 갑주', start_mage: '마법사 로브', start_merchant: '상인 옷', start_drifter: '낡은 용병 옷',
      party: '무도회 드레스' };
    var h = '<div class="self-wrap"><img id="selfFace" class="self-portrait" src="' + faceUri('hero', fam === 'neutral' ? 'smile' : fam) + '" alt="">';
    h += '<div class="self-name">' + esc(s.name || '세라') + ' · ' + esc(OUTFIT_N2[o] || '기본 드레스') + '</div>';
    h += '<div class="self-exprs">';
    ['neutral', 'smile', 'shock', 'serious'].forEach(function (e) {
      var lab = { neutral: '기본', smile: '미소', shock: '놀람', serious: '진지' }[e];
      h += '<button class="talk-choice" data-selfexpr="' + e + '">' + lab + '</button>';
    });
    h += '</div><p class="talk-meta" style="text-align:center">옷을 갈아입으면 이 스탠딩도 함께 바뀝니다.</p></div>';
    RG.openSheet('👗 ' + (s.name || '세라'), h);
    var body = document.getElementById('sheetBody');
    if (!body) return;
    body.querySelectorAll('[data-selfexpr]').forEach(function (b) {
      b.onclick = function () {
        var e = b.getAttribute('data-selfexpr');
        var img = document.getElementById('selfFace');
        var fam2 = outfitFamily() === 'neutral' ? '' : outfitFamily();
        var u = '';
        if (fam2 && (e === 'neutral')) u = faceUri('hero', fam2);
        else u = faceUri('hero', e) || (fam2 ? faceUri('hero', fam2) : '');
        if (img && u) img.src = u;
        if (RG_AUDIO) try { RG_AUDIO.sfx('ok'); } catch (e2) {}
      };
    });
  }

  window.RG_TALK = {
    openTown: function (id) { css(); openTown(id); },
    openField: function (k) { css(); openField(k); },
    hasTown: function (id) { return !!TOWN[id]; },
    ctx: ctx, TOWN: TOWN, FIELD: FIELD
  };
})();
