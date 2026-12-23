/* ================= 여왕이 되는 시간 — village.js =================
   마을 가기(외출): 여섯 구역을 골라 걸으며 사건을 만난다.
   - 구역 카드: 썸네일 · 분위기 · 출몰 인물 · 기대 효과 · 해금 조건 · 남은 외출 횟수
   - 구역별 전용 사건(나이대별 대사 · 표정 · 목소리 · 선택지 · 보상)
   - 번화가/야시장의 '수상한 상인'은 3칸 진열대에서 골라 사고, 흥정하거나 지나친다
   ================================================================ */
(function () {
  'use strict';
  var RG = window.RG;
  if (!RG) return;

  function $(id) { return document.getElementById(id); }
  function esc(s) { return RG.esc ? RG.esc(s) : String(s); }
  function num(v) { return RG.fmt ? RG.fmt(v) : String(v); }
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function rnd(a, b) { return a + Math.floor(Math.random() * (b - a + 1)); }

  function stage() {
    var a = (RG.S && RG.S.age) || 10;
    return a <= 12 ? 'child' : (a <= 15 ? 'teen' : 'late');
  }
  /* 나이대별 한 줄: V(child, teen, late) */
  function V(c, t, l, a) { var s = stage(); return s === 'child' ? c : (s === 'teen' ? t : (s === 'late' ? l : (a === undefined ? l : a))); }

  /* ---------------- 남은 외출 횟수 ---------------- */
  function slotKey() {
    var S = RG.S;
    return 'y' + S.age + 'm' + S.month + 's' + S.slot;
  }
  function outState() {
    var S = RG.S;
    if (!S.out || typeof S.out !== 'object') S.out = { key: slotKey(), n: 0 };
    if (S.out.key !== slotKey()) { S.out.key = slotKey(); S.out.n = 0; }
    return S.out;
  }
  var OUT_MAX = 2;
  function outLeft() { return Math.max(0, OUT_MAX - outState().n); }

  /* ================= 구역 ================= */
  var DISTRICTS = [
    {
      id: 'plaza', n: '왕성 앞 광장', ico: '🏰', bg: 'village_plaza.webp',
      mood: '깃발이 펄럭이는 돌바닥. 왕성의 종소리가 발밑까지 울린다.',
      who: ['왕자', '레아', '음유시인'],
      gain: '공연 · 소문 · 왕실 인연',
      unlockAge: 0, minAge: 10
    },
    {
      id: 'mart', n: '번화가 · 상점가', ico: '🏮', bg: 'village_market.webp',
      mood: '구운 빵과 향신료 냄새, 값 부르는 소리. 하루가 가장 빨리 흐르는 곳.',
      who: ['수상한 상인', '대장장이', '음유시인'],
      gain: '흥정 · 전리품 판매 · 희귀 물품',
      unlockAge: 0, minAge: 10
    },
    {
      id: 'barracks', n: '기사단 연병장', ico: '⚔️', bg: 'village_barracks.webp',
      mood: '쇳소리와 구령. 모래 위에 검 그림자가 길게 누워 있다.',
      who: ['카일린', '병영 교관', '근위 기사'],
      gain: '무술 훈련 · 대련 · 근력',
      unlockAge: 0, minAge: 10
    },
    {
      id: 'tower', n: '마탑 · 왕립 도서관', ico: '📚', bg: 'village_tower.webp',
      mood: '먼지 냄새 나는 책장과 푸른 불빛. 발소리마저 조용해진다.',
      who: ['루나', '마법사 선생', '사서'],
      gain: '마법 수업 · 지력 · 고대 지식',
      unlockAge: 0, minAge: 10
    },
    {
      id: 'temple', n: '신전 · 치유의 샘', ico: '⛲', bg: 'village_temple.webp',
      mood: '물소리와 촛농 냄새. 아픈 마음도 잠시 눕는 곳.',
      who: ['사제', '수녀', '순례자'],
      gain: '기도 · 피로 회복 · 신앙',
      unlockAge: 0, minAge: 10
    },
    {
      id: 'night', n: '야시장 · 뒷골목', ico: '🌙', bg: 'village_night.webp',
      mood: '등불 아래 웃음소리와 낮은 목소리. 낮에는 없는 물건이 놓이고, 지하에서는 카드 섞는 소리가 난다.',
      who: ['밤의 상인', '야간 바텐더', '정보꾼', '검은 장갑 딜러'],
      gain: '야시장 · 별보기 · 숨은 도박장 (블랙잭·포커·바카라)',
      unlockAge: 15, minAge: 15
    }
  ];
  function distById(id) {
    for (var i = 0; i < DISTRICTS.length; i++) if (DISTRICTS[i].id === id) return DISTRICTS[i];
    return null;
  }
  function distLocked(d) {
    var S = RG.S;
    if (d.id === 'night') return !nightUnlocked();
    return (d.unlockAge && S.age < d.unlockAge);
  }
  function distLockNote(d) {
    if (d.id === 'night') return '15세부터, 또는 무사수행 탐험을 많이 하면 열립니다 (지금 ' + RG.S.age + '세)';
    return d.unlockAge + '세부터 열립니다 (지금 ' + RG.S.age + '세)';
  }

  /* ================= 인물 그림 ================= */
  var NPC_IMG = {
    prince: 'npc_prince.webp',
    merchant: 'npc_merchant.webp',
    bard: 'npc_bard.webp',
    smith: 'npc_smith.webp',
    priest: 'npc_priest.webp',
    mage: 'npc_mage.webp',
    instructor: 'npc_instructor.webp',
    librarian: 'npc_librarian.webp',
    nun: 'npc_nun.webp',
    barkeep: 'npc_barkeep.webp',
    informant: 'npc_informant.webp',
    lea: 'rival.webp',
    kailyn: 'rival_martial.webp',
    luna: 'rival_magic.webp'
  };
  function npcImg(id) { return NPC_IMG[id] || ''; }

  /* ================= 사건 =================
     ev = { id, who, img, face, voice, cond?, say:{c,t,a}, me:{c,t,a}, opts:[{...}] }
     opt = { label:{c,t,a}, out:{c,t,a}, fx:{}, aff:n, bond:'lea', prince:n, item:'...' }
  */
  var EV = {
    plaza: [
      {
        id: 'parade', who: '왕·왕비 행차', img: 'prince', face: 'smile', voice: 'greet',
        cond: function (S) { return S.fame >= 2 || S.st.grace >= 60; },
        say: { c: '아빠, 저기 왕관 쓴 사람들이야! 나도 손 흔들어도 돼?', t: '왕비님이 저쪽을 보신 것 같아요. 이렇게 떨리는 건 오랜만이에요.', a: '왕비님의 시선이 이쪽에 머물렀습니다. 예법대로 인사해야겠습니다.' },
        me: { c: '한 아이가 까치발로 손을 흔들자, 왕비가 아주 잠깐 미소를 지었다.', t: '왕비가 고개를 조금 기울여 답했다. 주변 귀부인들이 그걸 봤다.', a: '왕비가 부채를 접고 가볍게 목례를 했다. 광장의 시선이 잠시 그녀에게로 왔다.' },
        opts: [
          { label: { c: '크게 손 흔들기', t: '예법대로 깊이 인사하기', a: '한 걸음 나가 정식으로 인사하기' },
            out: { c: '왕비가 웃으며 손을 흔들어 줬어요!', t: '왕비가 눈을 마주치고 살짝 미소 지으셨어요.', a: '왕비가 시종에게 뭐라고 말했고, 시종이 그녀의 이름을 적었습니다.' },
            fx: { grace: 2, charm: 1, fame: 1 }, aff: 2 },
          { label: { c: '아빠 뒤에 숨기', t: '한 발 물러나 지켜보기', a: '조용히 예를 갖춘 뒤 물러나기' },
            out: { c: '조금 부끄러웠지만, 마음속으로는 기뻤어요.', t: '멀리서 봐도 충분히 근사했어요.', a: '소란을 만들지 않은 것이 오히려 품위로 남았습니다.' },
            fx: { grace: 1, sense: 1 }, aff: 1 }
        ]
      },
      {
        id: 'prince_meet', who: '왕자', img: 'prince', face: 'shy', voice: 'shy',
        cond: function (S) { return S.age >= 12; },
        say: { c: '아빠! 저기 왕자가 나한테 인사했어!', t: '왕자가… 방금 제 이름을 알고 물으셨어요. 왜죠?', a: '왕자가 광장 끝에서 기다리고 있었습니다. 무엇을 말할지 정해 두어야겠습니다.' },
        me: { c: '왕자는 한 손에 편지를 접어 들고 어색하게 서 있었다.', t: '"이름을 들었습니다. 광장에서 노래하는 걸 봤어요." 왕자의 목소리가 조금 떨렸다.', a: '"다음 축전에서 뵐 수 있을까요." 왕자가 그렇게 묻고는 곧장 자리를 떴습니다.' },
        opts: [
          { label: { c: '같이 놀자고 하기', t: '이름을 알려주고 이야기 나누기', a: '정중히 인사를 올리고 대화를 청하기' },
            out: { c: '왕자가 웃으면서 따라왔어요!', t: '왕자가 조금 놀란 듯하다가 자기 이름을 말했어요.', a: '왕자가 잠시 망설이다 자리를 잡고 앉았습니다.' },
            fx: { charm: 2, grace: 1, sense: 1 }, aff: 2, prince: 8 },
          { label: { c: '부끄러워서 도망치기', t: '웃기만 하고 지나가기', a: '예를 갖춘 뒤 조용히 물러나기' },
            out: { c: '도망쳤는데 마음이 자꾸 뒤돌아봐요.', t: '아무 말도 못 했어요. 내일은 인사할 거예요.', a: '품위는 지켰습니다. 다만 왕자의 표정이 조금 아쉬웠습니다.' },
            fx: { grace: 1 }, aff: 0, prince: 2 }
        ]
      },
      {
        id: 'lea_bump', who: '레아 아르덴', img: 'lea', face: 'pout', voice: 'scold',
        cond: function (S) { return true; },
        say: { c: '아빠, 레아가 또 나를 봐요. 무서운 얼굴로!', t: '레아가 광장에서 저를 기다리고 있었어요. 꼭 무도회장처럼 걷더라구요.', a: '레아가 부채로 입가를 가린 채 다가왔습니다. 눈은 웃고 있지 않습니다.' },
        me: { c: '"야, 너 또 여기 왔네. 왕성 앞은 아무나 서는 곳이 아니야."', t: '"광장에서 그렇게 눈에 띄면 곤란해요. 다음 축전은 제가 먼저 서 있을 거예요."', a: '"이 자리는 원래 제가 서 있던 곳입니다. 들어와 계시니 어떻습니까."' },
        opts: [
          { label: { c: '당당하게 서 있기', t: '한 걸음 앞으로 나가기', a: '미소로 받아치기' },
            out: { c: '레아가 입을 삐죽했지만 비켜 줬어요!', t: '레아가 잠깐 굳었다가 "…그래, 해봐." 하고 지나갔어요.', a: '레아가 눈을 가늘게 떴습니다. "재미있네요. 다음 무대에서 봅시다."' },
            fx: { grace: 2, moral: 1 }, aff: 1, bond: { lea: -6 } },
          { label: { c: '먼저 인사하기', t: '먼저 웃어 주기', a: '먼저 예를 갖추기' },
            out: { c: '내가 먼저 인사했더니 레아가 조금 놀랐어요.', t: '먼저 웃었더니 레아가 눈을 크게 떴어요. 나쁘지 않은 것 같아요.', a: '먼저 인사하자 레아가 부채를 내렸습니다. 경계가 조금 풀렸습니다.' },
            fx: { charm: 1, sense: 1 }, aff: 2, bond: { lea: 7 } }
        ]
      },
      {
        id: 'plaza_knight', who: '성문 수문장', img: '', face: 'smile', voice: 'greet',
        cond: function (S) { return true; },
        say: { c: '아빠, 수문장 아저씨가 나한테 인사해 줬어!', t: '수문장이 제 이름을 기억하더라구요. 성문을 지날 때마다 보셨대요.', a: '수문장이 창을 세우고 길을 비켜 주었습니다. 성 안의 소문이 그에게 모입니다.' },
        me: { c: '"이름이? 별빛 숲에 혼자 갔다는 아이가 너구나."', t: '"요즘 성 안에서 네 이야기가 돌아. 좋은 쪽으로도, 나쁜 쪽으로도."', a: '"오늘은 조용합니다. 다만 밤이 되면 뒷골목이 시끄러워지죠. 아가씨는 거기 가지 마시지요."' },
        opts: [
          { label: { c: '이야기 더 듣기', t: '성 안 소문 물어보기', a: '궁정의 상황을 묻기' },
            out: { c: '수문장이 낮은 목소리로 재밌는 이야기를 해줬어요!', t: '수문장이 "왕자님이 요즘 광장에 자주 나온다더라" 하고 웃었어요.', a: '수문장이 곤란한 표정으로 "재상이 축전 준비로 잠을 못 잔다더군요" 하고 힌트를 줬습니다.' },
            fx: { sense: 1, fame: 1 }, aff: 2 },
          { label: { c: '고맙다고 인사하기', t: '차 한 잔 받고 가기', a: '예를 갖추고 돌아서기' },
            out: { c: '수문장이 머리를 쓰다듬어 줬어요.', t: '초소에서 따뜻한 차를 한 잔 얻어 마셨어요.', a: '정중한 인사에 수문장이 "품위가 있으시군요" 하고 감탄했습니다.' },
            fx: { moral: 1, stress: -2, grace: 1 }, aff: 1, gold: 0 }
        ]
      },
      {
        id: 'plaza_debut', who: '광장의 무대', img: 'bard', face: 'smile', voice: 'win',
        cond: function (S) { return S.st.art >= 30 || S.st.grace >= 90; },
        say: { c: '아빠! 저기서 나 보고 박수 쳐 주는 사람 있어요!', t: '광장 무대가 비었다고 해서 노래를 한 소절 불렀어요. 손이 떨렸지만 기분이 좋았어요.', a: '광장의 음악대가 자리를 비켰습니다. 지금이 보여 줄 자리입니다.' },
        me: { c: '"소리 좋은데? 한 곡 더 불러 볼래?"', t: '지나가던 상인들이 발을 멈췄습니다. 동전 몇 닢이 모자 위로 떨어졌습니다.', a: '풍금대가 곡을 바꿔 주었습니다. 광장이 잠깐 조용해졌습니다.' },
        opts: [
          { label: { c: '한 곡 부르기', t: '떨려도 불러 보기', a: '정성껏 한 곡 올리기' },
            out: { c: '박수를 많이 받았어요! 오늘 최고의 순간이에요!', t: '긴장했는데, 끝나고 나니 뿌듯했어요. 손바닥이 아파요.', a: '박수와 함께 동전이 쏟아졌습니다. 낯선 사람이 이름을 물었습니다.' },
            fx: { art: 3, charm: 1, fame: 1, stress: -2 }, aff: 2 },
          { label: { c: '부끄러워서 사양하기', t: '다음 기회로 미루기', a: '준비가 될 때 하겠다고 하기' },
            out: { c: '그래도 용기 낸 것만으로 좋았어요.', t: '오늘은 연습만 하고 돌아왔어요. 다음엔 꼭 해볼래요.', a: '준비되지 않은 무대는 오히려 품위를 깎습니다. 옳은 판단이었습니다.' },
            fx: { sense: 1, sense2: 0 }, aff: 1 }
        ]
      }
    ],

    mart: [
      {
        id: 'merchant', who: '수상한 상인', img: 'merchant', face: 'shy', voice: 'night',
        cond: function (S) { return true; },
        trade: true,
        say: { c: '아빠, 저 사람 망토를 이렇게 뒤집어쓰고 있어! 저기 뭐가 있지?', t: '저 상인, 좀 수상한데요. 손님이 오자마자 천을 덮었어요.', a: '남루한 망토는 몸값이 아닙니다. 저 안에는 상점에 놓지 못할 물건이 있습니다.' },
        me: { c: '"들어와, 꼬마야. 내 물건은 셈이 좀 달라."', t: '"눈이 좋네요, 아가씨. 여기 놓인 건 정식 상점에선 볼 수 없는 것들이에요."', a: '"값은 제가 부릅니다. 다만 들어 보고 원치 않으면 바로 돌려 드리지요."' }
      },
      {
        id: 'bard', who: '음유시인', img: 'bard', face: 'smile', voice: 'great',
        cond: function (S) { return true; },
        say: { c: '아빠! 저기 노래하는 아저씨! 내 이야기도 노래로 만들어 줄까?', t: '음유시인이 방금 제 별자리 이야기를 노래로 불렀어요. 신기하지 않아요?', a: '음유시인의 노래에는 왕국 소문이 다 들어 있습니다. 값은 이야기 하나면 족합니다.' },
        me: { c: '"너, 앞으로 여왕이 될 상인데? 내 노래에 넣어 줄까?"', t: '"네 이름으로 이미 한 소절을 지어 뒀어. 오늘은 왕자의 광장 이야기가 유행이야."', a: '"명성은 곡조를 타고 퍼집니다. 오늘 이 소절이 열두 걸음 안에 성벽을 넘을 겁니다."' },
        opts: [
          { label: { c: '내 이름 넣어 달라고 하기', t: '노래 값을 이야기로 주기', a: '한 소절을 더 청하기' },
            out: { c: '내 이름 + 세라! 하고 큰 소리로 불렀어요!', t: '제 이름이 노래 가사에 들어갔어요. 부끄럽고 뿌듯했어요.', a: '그녀의 이름이 광장에서 성문까지 이어졌습니다. 미루와 명성은 동의어입니다.' },
            fx: { fame: 1, charm: 1, art: 1 }, aff: 2 },
          { label: { c: '별 이야기 들어주기', t: '오늘 있었던 일 들려주기', a: '궁정 소문을 물어보기' },
            out: { c: '재밌는 이야기 많이 들었어요!', t: '이야기를 들려줬더니 다음 곡에 넣겠대요.', a: '왕자와 왕비의 오래된 이야기를 들었습니다. 여기저기 쓸 데가 있을 겁니다.' },
            fx: { sense: 2, charm: 1 }, aff: 2, gold: 8 }
        ]
      },
      {
        id: 'streetkid', who: '길거리 아이', img: '', face: 'smile', voice: 'greet',
        cond: function (S) { return true; },
        say: { c: '아빠, 저기 아이가 나를 보고 있어! 나랑 눈이 마주쳤어!', t: '아이가 떨어진 단추를 주워서 제 손에 쥐여 줬어요. 뭔가 그리고 있더라구요.', a: '구석에서 아이가 벽에 별을 그립니다. 손에는 몽당연필 하나뿐입니다.' },
        me: { c: '"누, 누나… 이거. 네 별이랑 닮았지." 손에 든 건 부러진 초가루였습니다.', t: '"이거, 그림인데… 초를 갈아서 그렸어요. 누나 옷이 이 색인 걸 본 적 있어서."', a: '아이가 줄을 놓치지 않으려는 듯 말합니다. "도시에 큰 그림 그리는 사람이 되어서 벽에 그리고 싶어요."' },
        opts: [
          { label: { c: '칭찬하고 안아주기', t: '초 몽당이를 받고 칭찬하기', a: '그림을 받고 화구를 사 주기' },
            out: { c: '아이가 웃었어요! 나도 기분이 좋아요!', t: '아이가 자기가 그린 것을 주고 갔어요.', a: '골드를 주고 화구를 사 주었습니다. 아이는 고개를 숙인 채 굳어 있었습니다.' },
            fx: { moral: 1, sense: 1, faith: 1 }, aff: 2, gold: -12 },
          { label: { c: '모른 척 지나가기', t: '바쁜 척 지나가기', a: '품위를 지키며 지나가기' },
            out: { c: '아이가 어린 그림자가 골목으로 사라졌어요.', t: '돌아보니 아이가 벽을 보고 있었어요. 조금 마음이 쓰였습니다.', a: '광장에는 거지가 많습니다. 응대하는 게 오히려 해가 될 때가 있지요.' },
            fx: {}, aff: 0 }
        ]
      },
      {
        id: 'scout', who: '스카우트', img: '', face: 'smile', voice: 'great',
        cond: function (S) { return RG.S.fame >= 3; },
        say: { c: '아빠, 저 사람 나한테 명함을 줬어! 무슨 뜻이야?', t: '어떤 남자가 제 이름을 정확히 알고 있더라구요. 오늘 처음 보는 사람인데요.', a: '군 장교의 제복을 입은 남자가 그녀의 이름을 정확히 발음했습니다.' },
        me: { c: '"장래에 나를 도와주면, 네가 하고 싶은 것 하나는 뭐든 할 수 있어. 끝!"', t: '"광장에서 노래했다죠? 같은 나이들보다 특별한데요. 눈여겨보고 있겠습니다."', a: '"난 왕국 기사단 사람입니다. 아가씨가 기사든 왕관이든, 지금부터 기억해 두겠습니다."' },
        opts: [
          { label: { c: '멋지다고 말하기', t: '명함을 받아 저장하기', a: '조건을 묻고 인연을 남기기' },
            out: { c: '멋진 사람이라는 생각이 들었어요!', t: '명함을 소중히 넣어 두었어요. 이런 사람이 있다니 든든해요.', a: '명성을 익히 지켜보겠다는 약속을 받았습니다. 진로에 이름 하나가 붙었습니다.' },
            fx: { fame: 1, sense: 1, grace: 1 }, aff: 1 },
          { label: { c: '아직 어리다고 말하기', t: '조금 겁난다고 말하기', a: '정중히 고맙다 하고 물러나기' },
            out: { c: '아저씨가 크게 웃었어요. 나쁘지 않았어요.', t: '아직 뭘 하겠다는 건지 모르겠어요. 어른들 일은 어려워요.', a: '명성은 미루고, 때가 되면 다시 오라는 말을 남겼습니다.' },
            fx: { moral: 1 }, aff: 1 }
        ]
      },
      {
        id: 'smith', who: '대장장이 브람', img: 'smith', face: 'smile', voice: 'great',
        cond: function (S) { return true; },
        say: { c: '아빠, 대장간에서 불꽃이 튀어! 저 아저씨 팔이 엄청 굵어!', t: '대장장이 브람이 망치를 내려놓고 제 손을 봤어요. "검 잡는 손이군."', a: '브람이 달궈진 쇠를 물에 담그며 말했습니다. "좋은 검은 주인을 닮지요."' },
        me: { c: '"꼬마 아가씨, 풀무 좀 밟아 볼래? 불이 춤추는 걸 보여 주지."', t: '"쇠는 거짓말을 안 해. 두드린 만큼 단단해지지. 사람도 그래."', a: '"아가씨의 검, 손질해 드릴까요. 전장에 나가는 사람의 칼은 제가 먼저 압니다."' },
        opts: [
          { label: { c: '풀무 밟아 보기', t: '망치질 구경하고 돕기', a: '검 손질을 부탁하기' },
            out: { c: '불꽃이 팡팡 튀었어요! 브람 아저씨가 웃었어요!', t: '망치 소리에 맞춰 숨 쉬는 법을 배웠어요.', a: '날이 새로 서자 검이 가벼워졌습니다. 브람이 만족스럽게 끄덕였습니다.' },
            fx: { str: 2, hp: 1, stress: 2 }, aff: 2 },
          { label: { c: '불꽃만 구경하기', t: '무기 구경하기', a: '쇠의 성질을 묻기' },
            out: { c: '반짝이는 불꽃이 별 같았어요!', t: '진열된 검마다 사연이 있었어요.', a: '좋은 쇠를 고르는 눈을 조금 배웠습니다.' },
            fx: { sense: 2, str: 1 }, aff: 1 }
        ]
      },
      {
        id: 'mart_cat', who: '상점가 고양이', img: '', face: 'smile', voice: 'praise',
        cond: function (S) { return true; },
        say: { c: '아빠! 고양이가 내 신발에 몸을 비벼!', t: '상점가 고양이가 따라오다가 제 발치에 앉았어요. 주인이 없다고 해요.', a: '상점가 살쾡이가 발치에 앉았다. 이 거리의 진짜 주인은 저쪽이다.' },
        me: { c: '고양이가 목을 길게 늘여 나를 봤다. 무척 도도하다.', t: '고양이가 목에 매달린 조그만 방울을 달랑거렸다. 주인을 찾는다면 상점가 소문이 시작될지 모른다.', a: '고양이의 방울에 작은 종이 다발이 매달려 있습니다. "되었습니다. 찾도록 하지요."' },
        opts: [
          { label: { c: '만져 주기', t: '방울을 살펴보기', a: '종이쪽지를 읽어 보기' },
            out: { c: '고양이가 가르랑거렸어요. 마음이 편해져요.', t: '방울 끝에 상점 이름이 하나 적혀 있었어요. 신기했어요.', a: '쪽지에는 시장에 오는 상인들의 이름이 적혀 있었습니다. 요긴한 정보입니다.' },
            fx: { stress: -3, sense: 1 }, aff: 1 },
          { label: { c: '그냥 보내기', t: '구경만 하기', a: '모른 체하고 지나가기' },
            out: { c: '고양이는 금세 다른 곳으로 갔어요.', t: '고양이는 금방 잊은 얼굴로 다른 사람에게 갔어요.', a: '별 일 없이 지나갔습니다.' },
            fx: { sense: 1 }, aff: 0 }
        ]
      }
    ],

    barracks: [
      {
        id: 'kailyn', who: '카일린 로웬', img: 'kailyn', face: 'smile', voice: 'great',
        cond: function (S) { return true; },
        say: { c: '아빠, 카일린이 나한테 같이 해보자고 했어! 목검 있는데!', t: '카일린이 연병장에서 저를 봤어요. "한 번만 해. 한 번만." 이러네요.', a: '카일린이 검을 등에 멘 채 기다리고 있었습니다. 눈빛이 이미 격렬합니다.' },
        me: { c: '"숲에서 늑대랑 싸웠다며? 그럼 나랑도 한 번이지!"', t: '"실전을 겪은 사람은 다릅니다. 한 번만 겨뤄 보고 싶어요. 그런데, 진짜로요."', a: '"아가씨와는 언젠가 큰 무대에서 배를 맞대겠지요. 그전에 내 기량을 봐 두겠습니다."' },
        opts: [
          { label: { x: 1, c: '같이 겨루기', t: '목검으로 겨루기', a: '제대로 겨루기' },
            out: { c: '졌지만 엄청 재밌었어요! 카일린이 칭찬해 줬어요!', t: '두 번 쓰러졌지만 마지막에 한 번 맞혔어요. 카일린이 웃었어요.', a: '세 합 만에 끝났습니다. 카일린이 검을 내리며 "다음엔 다르겠군요" 하고 말했습니다.' },
            fx: { str: 2, hp: 2, stress: 3 }, aff: 2, bond: { kailyn: 8 } },
          { label: { c: '구경만 하기', t: '연습하는 모습 지켜보기', a: '훈련을 관찰하고 조언 구하기' },
            out: { c: '카일린이 검을 휘두르는 게 너무 멋졌어요!', t: '카일린이 혼자 연습하는 모습을 봤어요. 발 디딤이 정말 예뻐요.', a: '카일린의 발디딤과 호흡이 기교가 아니라 체력에서 나온다는 걸 알았습니다.' },
            fx: { sense: 1, str: 1 }, aff: 1, bond: { kailyn: 3 } }
        ]
      },
      {
        id: 'guardpat', who: '근위 기사', img: 'instructor', face: 'smile', voice: 'greet',
        cond: function (S) { return true; },
        say: { c: '아빠, 기사들이 나를 보고 "훈련할 거냐"고 물었어!', t: '근위 기사들이 제 자세를 봐 주고 발 위치를 알려 줬어요. 재밌었어요!', a: '근위 기사들이 그녀의 칼을 잡는 손을 살펴보고, 허리의 각을 바로잡아 주었습니다.' },
        me: { c: '"팔이 길어서 유리해. 힘은 아직 없지만, 그건 자라지."', t: '"칼을 너무 세게 쥐면 손이 굳어. 손끝의 힘만 빼 봐."', a: '"검은 든 사람의 사람됨을 먼저 보지요. 아가씨는 아직 칼보다 눈이 좋습니다."' },
        opts: [
          { label: { c: '자세 배우기', t: '기본 자세부터 배우기', a: '검을 쥐는 법을 배우기' },
            out: { c: '발을 이렇게 놓는대요! 기사님들이 칭찬했어요!', t: '자세를 고쳤더니 허리가 훨씬 편해요. 알려 주길 잘했어요.', a: '손목이 아니라 어깨에서 힘이 나온다는 걸 알아듣고 돌아왔습니다.' },
            fx: { str: 2, hp: 1, stress: 2 }, aff: 1 },
          { label: { c: '도움 받지 않고 혼자 해보기', t: '혼자 해 보고 질문하기', a: '자기 방식대로 해 보기' },
            out: { c: '혼자 해봤는데 물어보는 게 나을 것 같아요.', t: '혼자 해보니 왜 안 되는지가 오히려 궁금해졌어요.', a: '자기 손에 맞는 방식을 찾는 편이 낫습니다. 다만 남의 자세를 배우지 않으면 길어집니다.' },
            fx: { str: 1, sense: 1 }, aff: 1 }
        ]
      },
      {
        id: 'target', who: '훈련 교관', img: 'instructor', face: 'pout', voice: 'scold',
        cond: function (S) { return true; },
        say: { c: '아빠, 저 아저씨가 나한테 화살 맞추기 시키는데 무서워!', t: '교관님이 "지금 못하면 언제 하겠냐"고 하셨어요. 조금 무서웠어요.', a: '교관이 장궁을 건네며 말했습니다. "힘은 나중입니다. 지금은 바른 호흡만 해 보세요."' },
        me: { c: '"봐. 손 떨면 화살은 그 자리에 안 가. 숨 한 번 쉬고, 쉼표에서 놔."', t: '"오늘 화살은 넓은 가슴으로 호흡을 고르는 법을 첫걸음으로 가르치는 거다."', a: '"바람이 있으면 미루는 게 실력입니다. 오늘은 화살 하나만 바르게 놓아 보지요."' },
        opts: [
          { label: { c: '한 번 더 해 보기', t: '호흡을 고르고 다시 하기', a: '교관의 지적을 받아들여 교정하기' },
            out: { c: '화살이 과녁에 닿았어요! 교관님이 웃었어요!', t: '세 번째에 맞혔어요. 손이 아직 떨려요.', a: '교정을 받은 대로 호흡을 고치니 화살이 과녁의 안쪽에 박혔습니다.' },
            fx: { str: 2, sense: 2, stress: 2 }, aff: 1, bond: { kailyn: 3 } },
          { label: { c: '쉬고 싶다고 말하기', t: '팔이 아프다고 솔직히 말하기', a: '오늘은 관찰만 하고 돌아가기' },
            out: { c: '교관님이 "쉬어도 돼"라고 하셨어요. 편안했어요.', t: '무리하지 않기로 했어요. 몸이 먼저 신호를 보내더라구요.', a: '무리하지 않았다는 판단은 옳습니다. 훈련은 다음 순에도 이어집니다.' },
            fx: { stress: -2, hp: -1 }, aff: 1 }
        ]
      },
      {
        id: 'barracks_rest', who: '연병장 구석의 그늘', img: '', face: 'smile', voice: 'tired',
        cond: function (S) { return S.st.stress >= 45; },
        say: { c: '아빠, 여기 그늘이 시원해! 잠깐 앉아도 돼?', t: '연병장 그늘에 앉았더니 몸이 풀려요. 다들 저만 신나 있네요.', a: '연병장 담장 그늘은 바람길입니다. 잠시 앉으면 몸의 열이 빠집니다.' },
        me: { c: '바람이 불자 연병장 모래가 발목을 스쳤다.', t: '창가에서 기사들이 부르는 노래가 들려왔다. 군가인데도 구슬프다.', a: '멀리서 검들이 부딪히는 소리. 이 소리는 아가씨를 해치지 않습니다.' },
        opts: [
          { label: { c: '그늘에서 쉬기', t: '잠깐 앉아 숨 고르기', a: '그늘에서 호흡 가다듬기' },
            out: { c: '기분이 좋아졌어요! 다시 뛰고 싶어요!', t: '십 분만 앉아도 이렇게 가볍다니요.', a: '피로가 눈에 띄게 가셨습니다.' },
            fx: { stress: -8, hp: 1 }, aff: 1 },
          { label: { c: '바로 돌아가기', t: '금방 일어나기', a: '일어나 걸어보기' },
            out: { c: '조금 아쉬웠지만 괜찮아요.', t: '일어서니 다시 어지러웠지만 참았어요.', a: '품위를 지키겠다는 판단은 좋지만, 몸이 먼저입니다.' },
            fx: { stress: 1 }, aff: 0 }
        ]
      }
    ],

    tower: [
      {
        id: 'luna', who: '루나 베스', img: 'luna', face: 'shy', voice: 'shy',
        cond: function (S) { return true; },
        say: { c: '아빠, 루나가 나한테 책을 보여줬어! 마법서래!', t: '루나가 마탑 계단에 앉아 있었어요. 제가 지나가니까 책을 덮더라구요.', a: '루나가 난간에 기대어 책을 덮었습니다. 반쯤 읽던 마법 구조도가 보입니다.' },
        me: { c: '"너도 마법… 그거, 할 수 있어? 책 읽으면 돼." 루나가 이상하게 말했다.', t: '"이 책, 너도 이해할 것 같아서… 아니면 말고. 지금 읽어 볼래?"', a: '"이 구조도, 아가씨라면 다를 것 같습니다. 제 눈엔 너무 어렵지만, 제 나이는 어른인데도요."' },
        opts: [
          { label: { c: '같이 책 읽기', t: '마법서 펼쳐 보기', a: '구조도를 함께 짚어 보기' },
            out: { c: '루나가 내 머리를 쓰다듬었어요! 신기한 책이었어요!', t: '같이 읽었는데 루나가 자꾸 제 눈치를 봐요. 귀여웠어요.', a: '제가 잘못 짚은 곳을 루나가 얼굴을 붉히며 다시 설명해 주었습니다. 조금 더 가까워졌습니다.' },
            fx: { int: 3, sense: 1 }, aff: 2, bond: { luna: 8 } },
          { label: { c: '책만 보기', t: '혼자 읽어 보기', a: '보관된 자료를 찾아보기' },
            out: { c: '글씨가 어려워서 조금 잠이 왔어요…', t: '조금 어려웠지만 끝까지 읽어볼래요.', a: '자료를 스스로 찾는 것이 마법의 첫걸음입니다.' },
            fx: { int: 2, stress: 1 }, aff: 1, bond: { luna: 3 } }
        ]
      },
      {
        id: 'librarian', who: '사서', img: 'librarian', face: 'smile', voice: 'greet',
        cond: function (S) { return true; },
        say: { c: '아빠, 사서님이 나한테 책을 골라 주셨어!', t: '사서님이 "이 책은 아직 이르다"면서 다른 책을 골라 주셨어요.', a: '사서가 난간 너머로 그녀를 살폈습니다. "왕립 도서관의 정식 열람증은 갖고 계신가요?"' },
        me: { c: '"이 그림책이 네 나이에 맞아. 어려운 책은 나중에."', t: '"책은 사람을 벌하지 않습니다. 다만 그 나이에 필요한 것이 있습니다."', a: '"이 서가의 열람증은 기품과 예법으로 받습니다. 아가씨는 오늘 반 걸음 들어왔습니다."' },
        opts: [
          { label: { c: '책 빌려서 읽기', t: '추천 책을 차분히 읽기', a: '서가 목록을 훑어보기' },
            out: { c: '책이 너무 재밌어서 다 읽어버렸어요!', t: '앉은 자리에서 다 읽었어요. 사서님이 놀라셨어요.', a: '도서 목록에서 잊힌 왕가의 이름들을 찾았습니다. 조용한 기쁨입니다.' },
            fx: { int: 2, art: 1, faith: 1 }, aff: 1 },
          { label: { c: '책을 들어 놓기', t: '어렵다며 되돌려 드리기', a: '낯선 서가를 정리해 드리기' },
            out: { c: '사서님이 "솔직해서 좋다"고 하셨어요.', t: '아직 부담스러워서 돌려 드렸어요. 다음에 다시 도전할래요.', a: '서가를 정리하겠다는 말에 사서가 반가워했습니다.' },
            fx: { moral: 1, int: 1 }, aff: 1 }
        ]
      },
      {
        id: 'mage', who: '늙은 마법사', img: 'mage', face: 'shy', voice: 'night',
        cond: function (S) { return S.st.int >= 40 || S.st.art >= 30; },
        say: { c: '아빠, 머리 털 많고 안경 쓴 할아버지가 나한테 말 걸었어!', t: '마법사님이 제 손을 보고 "불이 좋아, 얼음이 좋아" 하고 물으셨어요.', a: '노(老) 마법사가 두 손을 다르게 접고 있습니다. "불인가, 얼음인가."' },
        me: { c: '"불은 손이 남아. 얼음은 마음이 남거든."', t: '"사람은 타고난 장기(臟器)를 이미 다 갔습니다. 불이 좋고 물이 좋은 것이 첫 문장입니다."', a: '"마법이 아니라 사람을 봅니다. 용감한지, 은근한지. 아가씨는 은근한 쪽입니다."' },
        opts: [
          { label: { c: '불이 좋다고 답하기', t: '불의 속성을 택하기', a: '불의 마법을 택하기' },
            out: { c: '할아버지가 "그 눈빛이면 불이지" 하고 웃었어요!', t: '불에 대해 설명해 주셨어요. 처음으로 마법이 재밌어졌어요.', a: '불의 성질은 집중과 통제에서 나온다는 가르침을 받았습니다.' },
            fx: { int: 2, sense: 2, stress: 1 }, aff: 1 },
          { label: { c: '얼음이 좋다고 답하기', t: '얼음의 속성을 택하기', a: '얼음의 마법을 택하기' },
            out: { c: '얼음이 더 좋다고 했더니 "정직하네"라고 하셨어요.', t: '얼음은 시간이 필요하다고 하셨어요. 저는 기다리는 걸 좋아해요.', a: '얼음은 가만히 늘어놓는 길이라고 말해 주셨습니다.' },
            fx: { int: 3, faith: 1 }, aff: 1 }
        ]
      },
      {
        id: 'grimoire', who: '서가의 낡은 책', img: '', face: 'shy', voice: 'great',
        cond: function (S) { return RG.S.st.int >= 25; },
        say: { c: '아빠, 여기 이상한 글씨가 빛나고 있어!', t: '먼지 쌓인 책에서 글자가 은은하게 빛나요. 다들 안 보이나 봐요.', a: '서가 가장 아래의 낡은 책이 미세하게 빛납니다. 아무도 손을 대지 않은 책입니다.' },
        me: { c: '글자가 꿈틀거린다. 읽으면 무언가가 열릴 것 같다.', t: '읽는 순간 공기가 조용해졌다. 책장이 저절로 넘어간다.', a: '고대의 문장은 마법이 아니라 기도에 가깝습니다. 이 책은 주인을 가립니다.' },
        opts: [
          { label: { c: '특별히 읽어 보기', t: '글자를 따라 읽어 보기', a: '고대어의 구조를 확인하기' },
            out: { c: '글자가 반짝하고 사라졌어요! 무슨 뜻이었을까요?', t: '읽었더니 손끝이 따뜻해졌어요. 이상한 기분이에요.', a: '고대어의 한 구절이 해석되었습니다. 마법 기록이 갱신됩니다.' },
            fx: { int: 3, faith: 1, sense: 1 }, aff: 1 },
          { label: { c: '조용히 덮기', t: '책을 제자리에 꽂기', a: '자료를 정리해 두기' },
            out: { c: '뭔가 하지 말라는 기분이라 덮었어요.', t: '왠지 두려워서 덮었어요. 나중에 다시 볼래요.', a: '함부로 읽지 않는 판단이 이 서고의 규칙입니다.' },
            fx: { moral: 1, int: 1 }, aff: 1 }
        ]
      }
    ],

    temple: [
      {
        id: 'priest', who: '사제', img: 'priest', face: 'smile', voice: 'greet',
        cond: function (S) { return true; },
        say: { c: '아빠, 사제님이 나한테 기도하라고 해! 어떻게 해?', t: '사제님이 "무엇을 바라겠는가" 하고 물으셨어요. 대답을 못 했어요.', a: '사제가 그녀의 이마를 보지 않고 앉았습니다. "스스로 바라는 것을 말하십시오."' },
        me: { c: '"아이, 기도는 대답을 받는 일이 아니라 가만히 있는 일이야."', t: '"바람은 거창할 필요 없습니다. 오늘 하루가 무사하기를, 정도면 충분합니다."', a: '"샘은 이 도시에서 가장 오래된 이야기입니다. 하고 싶은 이야기를 꺼내 보십시오."' },
        opts: [
          { label: { c: '오늘 하루 기도하기', t: '마음속 소원을 읽기', a: '정원의 오래된 기도를 읊기' },
            out: { c: '기도하니까 마음이 쿵쾅거리지 않아요!', t: '기도하니 마음이 조금 가벼워졌어요. 남은 한 해도 잘했으면 좋겠어요.', a: '오래된 기도를 읊으면 마음의 소음이 가라앉습니다.' },
            fx: { faith: 2, stress: -6, moral: 1 }, aff: 2 },
          { label: { c: '소원 빌기', t: '조용히 자신을 위해 빌기', a: '왕국의 안녕을 빌기' },
            out: { c: '성공하는 소원은 말하지 않아야 한대요!', t: '소원은 마음속에만 담아 설교에 두었어요.', a: '왕국의 안녕을 비는 기도는 곧 그 서약자가 되려는 준비입니다.' },
            fx: { faith: 2, grace: 1, moral: 1 }, aff: 2 }
        ]
      },
      {
        id: 'nun', who: '수녀', img: 'nun', face: 'smile', voice: 'praise',
        cond: function (S) { return true; },
        say: { c: '아빠, 수녀님이 나한테 약초 냄새가 난대!', t: '수녀님이 제 손을 잡고 "이 손은 무언가를 도왔던 손이네" 하셨어요.', a: '수녀가 약초를 말리다 고개를 들었습니다. 그녀의 손을 잠깐 살펴봅니다.' },
        me: { c: '"이 약초는 향이 좋아서 추천해. 다만 손에 물을 묻히지 마."', t: '"기도가 힘들면 사람을 도와보세요. 도움 그 자체가 기도입니다."', a: '"가난한 이에게 쓸 돈이 있다면, 말을 고르지 말고 그냥 놓으세요. 그게 최고의 기도입니다."' },
        opts: [
          { label: { c: '약초 말리는 것 돕기', t: '병자에게 물을 가져다 드리기', a: '신전의 구호품을 정리하기' },
            out: { c: '약초 냄새가 좋아요! 다 도와드렸어요!', t: '환자 옆에서 물을 드렸을 때 눈빛이 아직 기억에 남아요.', a: '구호품 정리를 마치고, 수녀가 그녀의 이름을 명부에 적었습니다.' },
            fx: { moral: 3, faith: 1, stress: 2 }, aff: 2, gold: -10 },
          { label: { c: '구경만 하기', t: '조용히 앉아 있기', a: '서신을 남기고 돌아나오기' },
            out: { c: '너무 조용해서 조금 졸렸어요.', t: '앉아 있는 것만으로도 마음이 편해졌어요.', a: '이름 대신 골드를 남기고 나왔습니다. 신전은 그것도 받아 줍니다.' },
            fx: { faith: 1, stress: -3 }, aff: 1 }
        ]
      },
      {
        id: 'fountain', who: '치유의 샘', img: '', face: 'smile', voice: 'tired',
        cond: function (S) { return S.st.stress >= 30; },
        say: { c: '아빠, 물이 엄청 맑아! 내 얼굴 다 보여!', t: '샘물에 손을 담갔더니 손끝이 시원해요. 만지작거리고 있었더니 사람들이 신기한 얼굴로 봐요.', a: '샘은 성수로도, 약수로도 불립니다. 적어도 여기서 병을 다스렸다는 이야기는 오래되었습니다.' },
        me: { c: '물이 손끝을 간지럽게 감아 간다.', t: '물비린내와 쇠 냄새가 섞여 들어온다. 오래 서 있으면 안 될 것 같다.', a: '샘가에는 아직 아무도 머리를 담그지 않습니다. 그녀가 첫 번째가 됩니다.' },
        opts: [
          { label: { c: '손을 담그고 놀기', t: '샘물로 얼굴을 씻기', a: '목을 축이고 기도하기' },
            out: { c: '시원하고 기분이 좋아졌어요!', t: '씻고 나니 머리가 맑아졌어요. 오늘은 집중이 잘 될 것 같아요.', a: '샘물을 마시고 잠시 앉아 있자 몸의 열이 가라앉았습니다.' },
            fx: { stress: -12, hp: 2, faith: 1 }, aff: 1 },
          { label: { c: '그냥 지나가기', t: '멀리서 구경하기', a: '예를 갖추고 돌아서기' },
            out: { c: '물이 참 예뻤어요. 다음에 또 올래요.', t: '샘은 조용히 빛나고 있었어요.', a: '신전의 물은 함부로 쓰지 않습니다. 겉으로 보는 것만으로 족합니다.' },
            fx: { faith: 1, sense: 1 }, aff: 0 }
        ]
      },
      {
        id: 'prophecy', who: '순례자', img: '', face: 'shy', voice: 'great',
        cond: function (S) { return RG.S.st.faith >= 20; },
        say: { c: '아빠, 저 할아버지가 나보고 "빛나는 아이"래!', t: '순례자가 제 어깨를 보고 뭔가를 중얼거리셨어요. 좀 무서웠어요.', a: '순례자의 지팡이 끝이 그녀의 그림자를 가리켰습니다. 표정은 웃고 있지 않습니다.' },
        me: { c: '"왕관이 아니라 별을 좇게 될 것이다. 다만 무엇이든 골라야 하고, 고른 뒤에는 돌아오지 못한다."', t: '"예언이 아니라 길입니다. 가난하든 귀하든, 문은 한 번만 열린다."', a: '"가장 예쁜 길을 고르는 겁니다. 아가씨는 아직 젊지만, 시간은 많지 않습니다."' },
        opts: [
          { label: { c: '궁금하다고 말하기', t: '더 묻고 싶다고 말하기', a: '의미를 정확히 캐묻기' },
            out: { c: '무슨 말인지 몰라도 가슴이 두근거렸어요.', t: '설명을 듣고도 반은 이해 못 했어요. 다만 잊지 않을 것 같아요.', a: '합격이나 결혼보다 무서운 말이었습니다. 아마 다시 정해질 때가 올 것입니다.' },
            fx: { faith: 2, sense: 1, int: 1 }, aff: 1 },
          { label: { c: '지팡이만 보고 있기', t: '웃으며 인사하고 나오기', a: '궁금하지만 더 묻지 않기' },
            out: { c: '나쁜 말은 아니었던 것 같아요!', t: '무섭기도 하고 이상하기도 해서 인사만 하고 나왔어요.', a: '예언을 캐묻지 않겠다는 판단은 안전합니다. 다만 시간은 흐릅니다.' },
            fx: { faith: 1, moral: 1 }, aff: 1 }
        ]
      }
    ],

    night: [
      {
        id: 'night_trade', who: '밤의 상인', img: 'merchant', face: 'shy', voice: 'night',
        cond: function (S) { return true; },
        trade: true,
        say: { c: '아빠, 여기 밤인데도 사람이 많아! 저 상인은 웃는 얼굴이 무서워.', t: '밤 시장은 낮보다 밝아요. 이상한 등불이 걸려 있고, 사람들 말이 다 빠르네요.', a: '밤의 장에는 낮에 볼 수 없는 물건이 있습니다. 값을 깎으려면 먼저 손을 보여야 합니다.' },
        me: { c: '"낮에는 안 파는 것도 있지. 꼬마한테는… 특별히 보여 주지."', t: '"이건 낮에 세관에 걸리는 물건입니다. 사가실 겁니까?"', a: '"이쪽은 글자가 적힌 병입니다. 뜻은 사는 사람 몫이지요. 값을 말해 드리겠습니다."' }
      },
      {
        id: 'rumor', who: '이름 없는 정보꾼', img: 'informant', face: 'shy', voice: 'scold',
        cond: function (S) { return true; },
        say: { c: '아빠, 저 사람이 우리 얘기하고 있어. 무서워.', t: '골목에서 제 이름이 들렸어요. 돌아보니 아무도 없었지만요.', a: '골목의 말들은 그녀의 이름과 밤일 소문을 함께 쓰고 있습니다.' },
        me: { c: '"시끄러워. 아이가 다 들었잖아."', t: '"아가씨, 소문은 값이 싸요. 오늘은 반값에 팔지요."', a: '"밤 이야기는 낮에 안 씁니다. 특히 이름이 걸린 밤에는 더."' },
        opts: [
          { label: { c: '아빠에게 사실대로 말하기', t: '들은 말을 그대로 옮기기', a: '출처를 확인하려 들기' },
            out: { c: '아빠가 꼭 안아 줬어요. 덜 무서워졌어요.', t: '말하고 나니 마음이 무거웠지만, 숨기는 것보다 나았어요.', a: '이름이 도는 경로를 역으로 추적했습니다. 위험은 줄었지만 완전히 사라지지 않았습니다.' },
            fx: { stress: 2, moral: 2, sense: 1 }, aff: 3 },
          { label: { c: '모른 척 돌아가기', t: '무시하고 지나가기', a: '골목에서 자리를 피하기' },
            out: { c: '그냥 빨리 걸어왔어요. 무서웠어요.', t: '아무 일 없는 척했어요. 그런데 계속 뒤를 돌아봤어요.', a: '소문은 지나갑니다. 다만 밤의 말은 오래 남습니다.' },
            fx: { stress: 4, churn: 0 }, aff: 0 }
        ]
      },
      {
        id: 'barkeep', who: '야간 바텐더', img: 'barkeep', face: 'smile', voice: 'greet',
        cond: function (S) { return S.age >= 17; },
        say: { c: '아빠, 저 아저씨가 내 이야기 한다면서 자꾸 웃어!', t: '바텐더가 제 앞에 잔을 놓았어요. 주스인데도 분위기가 이상해요.', a: '바텐더는 그녀가 앉자마자 잔을 내려놓았습니다. 이 집의 신뢰는 값이 옵니다.' },
        me: { c: '"물을 마셔. 아이가 앉는 자리는 저쪽이야."', t: '"여기서는 이름 안 팔고, 누가 다녔는지만 팝니다. 그걸 듣고 싶으세요?"', a: '"궁정 사람들은 여기 자주 오지 않습니다. 오면 대개 무슨 이유가 있지요."' },
        opts: [
          { label: { c: '정보를 듣기', t: '오늘의 소문을 묻기', a: '단골들의 이야기를 청하기' },
            out: { c: '어른들이 하는 이야기를 엿들었어요. 무슨 말인지 반은 몰라요.', t: '바텐더가 오늘의 소문을 골라서 들려줬어요. 실례는 아니었어요.', a: '귀족가의 채무와 궁정의 취향, 그리고 위험한 이름 하나를 싼값에 샀습니다.' },
            fx: { sense: 2, int: 1, stress: 2 }, aff: 1, gold: -15, rumor: 1 },
          { label: { c: '그냥 앉아 있기', t: '잔만 만지고 일어나기', a: '값을 치르고 나오기' },
            out: { c: '음악은 좋았어요! 춤추는 사람도 있었어요!', t: '분위기는 신기했지만 오래 있고 싶지 않았어요.', a: '이 집에서 오래 앉아 있는 사람은 대개 마실 게 남아 있지 않습니다.' },
            fx: { sense: 1, stress: -1 }, aff: 1 }
        ]
      },
      {
        id: 'fight_night', who: '골목의 소란', img: '', face: 'pout', voice: 'scold',
        cond: function (S) { return true; },
        say: { c: '아빠! 저기서 싸우는 것 같아!', t: '골목 안쪽에서 소리가 났어요. 사람들이 재빨리 비켜서요.', a: '골목 안쪽에서 주먹과 술병이 오갑니다. 이 거리에서는 흔한 일입니다.' },
        me: { c: '아이를 끌어안은 손이 내 어깨를 덮었다. 곧 순찰대의 호루라기가 울린다.', t: '사내들이 쓰러지고 순찰대가 달려간다. 남은 것은 깨진 잔과 낯선 남자.', a: '싸움을 말리는 사이에도 값은 오갑니다. 그중 하나는 절반이 가짜 같이 보였습니다.' },
        opts: [
          { label: { c: '아빠 손을 꽉 잡기', t: '한 걸음 물러나 기다리기', a: '순찰대에 알리기' },
            out: { c: '아빠 손이 따뜻해서 무섭지 않았어요.', t: '무서웠지만 다음엔 혼자 있어도 괜찮을 것 같아요.', a: '순찰대가 곧 도착했습니다. 골목은 원래 이런 속도로 정리됩니다.' },
            fx: { moral: 1, stress: -2, sense: 1 }, aff: 2 },
          { label: { c: '한 번 더 보고 가기', t: '자세히 지켜보기', a: '싸움의 이유를 들여다보기' },
            out: { c: '사람들이 화내는 게 무섭기도 하고 신기해요.', t: '왜 싸우는지 궁금했어요. 다음엔 말려야지.', a: '싸움의 명분은 돈이 아니라 이름이었습니다. 이 거리에서는 둘이 같은 값입니다.' },
            fx: { sense: 2, stress: 1 }, aff: 1, gold: 0 }
        ]
      }
    ]
  };

  /* ================= 희귀 거래 물품 ================= */
  var VIALS = [
    { id: 'int', n: '지혜의 청록 비약', ico: '🧪', price: 220, fx: { int: 3 }, hint: '지력 +3 (영구)', tone: 'good' },
    { id: 'grace', n: '기품의 금빛 비약', ico: '⚗️', price: 260, fx: { grace: 3 }, hint: '기품 +3 (영구)', tone: 'good' },
    { id: 'charm', n: '매력의 분홍 비약', ico: '🌸', price: 240, fx: { charm: 3 }, hint: '매력 +3 (영구)', tone: 'good' },
    { id: 'hp', n: '건강의 백옥 비약', ico: '🩶', price: 200, fx: { hp: 3, str: 1 }, hint: '체력 +3 · 근력 +1', tone: 'good' },
    { id: 'tonic', n: '특제 피로 회복제', ico: '🍯', price: 160, fx: { stress: -30 }, hint: '피로 -30 (즉시)', tone: 'good' }
  ];
  var GEAR = [
    { id: 'weapon', n: '재의 은장 단검', ico: '🗡️', price: 420, hint: '무기 숙련 +1 (전투 공격·주문 강화)', tone: 'good' },
    { id: 'acc_ruby', n: '별빛 루비 귀걸이', ico: '💎', price: 250, hint: '장신구 · 매력 +7 · 기품 +4', acc: 'ruby', tone: 'good' },
    { id: 'acc_tiara', n: '월광 티아라', ico: '👑', price: 440, hint: '장신구 · 기품 +10 · 매력 +5', acc: 'tiara', tone: 'good' },
    { id: 'acc_brooch', n: '왕실 황금 브로치', ico: '🏵️', price: 300, hint: '장신구 · 기품 +8 · 도덕 +4', acc: 'brooch', tone: 'good' },
    { id: 'elix', n: '불로의 금단', ico: '⚜️', price: 520, hint: '모든 능력치 +1', fx: { int: 1, grace: 1, charm: 1, hp: 1, str: 1, art: 1 }, tone: 'good' }
  ];
  var ANTIQUES = [
    { id: 'candle', n: '녹슨 은촛대', ico: '🕯️', price: 70, real: { gold: 210, fame: 1 }, hint: '진품이면 값이 네 배', tone: 'risky' },
    { id: 'locket', n: '빛바랜 로켓 목걸이', ico: '📿', price: 90, real: { grace: 3, sense: 2 }, hint: '진품이면 옛 가문의 유물', tone: 'risky' },
    { id: 'medal', n: '이름 없는 훈장', ico: '🎖️', price: 60, real: { fame: 2, grace: 2 }, hint: '진품이면 명성이 오른다', tone: 'risky' },
    { id: 'map', n: '반쯤 탄 고지도', ico: '🗺️', price: 80, real: { gold: 150, int: 2 }, hint: '진품이면 숨은 길이 보인다', tone: 'risky' }
  ];
  function pickN(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
  function shuffle(a) {
    var x = a.slice();
    for (var i = x.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = x[i]; x[i] = x[j]; x[j] = t; }
    return x;
  }
  var NIGHT_GOODS = [
    { id: 'moonvial', n: '월광 비약', ico: '🌙', price: 340, hint: '감수성 +5 · 매력 +2 (밤 전용)', tone: 'good', fx: { sense: 5, charm: 2 } },
    { id: 'shadowcloak', n: '그림자 망토 조각', ico: '🦇', price: 460, hint: '무기 숙련 +1 (밤 전용)', tone: 'good' },
    { id: 'starmap', n: '별자리 비밀 지도', ico: '✨', price: 280, hint: '지력 +4 · 감수성 +3 (밤 전용)', tone: 'good', fx: { int: 4, sense: 3 } }
  ];
  function tradeStock(districtId) {
    var vial = pickN(VIALS), gear = pickN(GEAR), ant = pickN(ANTIQUES);
    if (districtId === 'night') { vial = pickN(NIGHT_GOODS); gear = pickN(NIGHT_GOODS.concat(GEAR)); }
    var fake = Math.random() < 0.45;
    return { vial: vial, gear: gear, ant: ant, antFake: fake, bargained: false };
  }

  /* ================= 상태 ================= */
  var CUR = null;   /* { d, pool, n, stock } */
  var BUSY = false;

  function figureFor(ev) {
    if (ev.img && NPC_IMG[ev.img]) return NPC_IMG[ev.img];
    return '';
  }

  /* ================= 외출 화면 ================= */
  function boardSheet() {
    RG.openSheet('📜 마을 게시판', villageInfoHtml());
  }
  function openVillage() {
    if (!RG.S || RG.S.ended) return;
    RC_setLast('village');
    var S = RG.S;
    ensureVillage();
    /* 이 시트는 '이동'만 담는다 — 의뢰·축제·시장은 아래 게시판 버튼에서 따로 본다 */
    var h = '';
    /* 다른 마을로 가는 길 — 시트 맨 위에 한눈에 보이게 둔다 */
    h += '<p class="sheet-note">🐎 마차·비행선으로 <b>다른 마을</b>로 갈 수 있습니다. 마을을 옮겨도 외출 횟수는 그대로이고, 한 달에 한 번만 삯을 받습니다.</p>';
    var _here = (window.RG_TOWN && RG_TOWN.id) ? RG_TOWN.id() : 'byeolbit';
    h += '<div class="town-go-row">' + [['byeolbit', '👑 별빛 왕도'], ['port', '⛵ 푸른 항구'], ['onsen', '♨️ 안개 온천'], ['desert', '🐪 황금 사막'], ['sky', '🛩️ 하늘 마을']].filter(function (t) { return t[0] !== _here; }).map(function (t) {
      var cost = 0;
      try { cost = (window.RG_TOWN && RG_TOWN.travelCost) ? RG_TOWN.travelCost(t[0]) : 0; } catch (e) {}
      return '<button class="town-go" data-town-go="' + t[0] + '">' + t[1] +
        '<i>' + (cost ? '마차·비행선 삯 ' + cost + 'G' : '오늘 삯 지불됨 · 바로 출발') + '</i></button>';
    }).join('') + '</div>';
    var _curTown = (window.RG_TOWN && RG_TOWN.id) ? RG_TOWN.id() : 'byeolbit';
    if (_curTown !== 'byeolbit') {
      /* 다른 마을에 있을 때는 별빛 왕도 구역·건물을 섞어 보여 주지 않는다 */
      h += '<p class="sheet-note">지금은 ' + esc(((window.RG_TOWN && RG_TOWN.here) ? RG_TOWN.here().n : '다른 마을')) + '에 있습니다. 위에서 갈 마을을 고르거나, 마차 정류장에서 돌아올 수 있습니다.</p>';
      RG.openSheet('🐎 다른 마을 이동 · 마을 지도', h);
      var sb0 = document.getElementById('sheetBody');
      if (sb0) sb0.querySelectorAll('[data-town-go]').forEach(function (btn) {
        btn.onclick = function () {
          try { if (window.RG_TOWN && RG_TOWN.goTown) RG_TOWN.goTown(btn.getAttribute('data-town-go')); } catch (e) {}
        };
      });
      return;
    }
    h += '<p class="sheet-note">구역으로 나가기</p><div class="village-grid">';
    DISTRICTS.forEach(function (d) {
      var locked = distLocked(d);
      var tags = d.who.map(function (w) { return '<i>' + w + '</i>'; }).join('');
      h += '<button class="vg-card' + (locked ? ' locked' : '') + '" data-act="out" data-id="' + d.id + '">' +
        '<span class="vg-thumb"><img src="' + RG.A(d.bg) + '" alt="' + esc(d.n) + '" loading="lazy">' +
        '<b class="vg-ico">' + d.ico + '</b>' + (locked ? '<span class="vg-lock">🔒</span>' : '') + '</span>' +
        '<span class="vg-body"><b class="vg-name">' + esc(d.n) + '</b>' +
        '<span class="vg-mood">' + esc(d.mood) + '</span>' +
        '<span class="vg-tags">' + tags + '</span>' +
        '<span class="vg-gain">기대 · ' + esc(d.gain) + '</span>' +
        (locked ? '<span class="vg-cond">' + distLockNote(d) + '</span>' : '<span class="vg-cond ok">지금 나설 수 있음</span>') +
        '</span></button>';
    });
    h += '</div>';
    h += '<p class="sheet-note" style="margin-top:10px">건물로 바로 이동</p><div class="village-grid">';
    BUILDINGS.forEach(function (b) {
      var d = distById(b.id);
      var locked = d ? distLocked(d) : false;
      h += '<button class="vg-card' + (locked ? ' locked' : '') + '" data-townspot="' + b.id + '">' +
        '<span class="vg-body"><b class="vg-name">' + esc(b.label) + '</b>' +
        '<span class="vg-gain">' + (locked ? '🔒 ' + distLockNote(d) : '문 앞으로 이동') + '</span></span></button>';
    });
    h += '</div>';
    h += '<p class="sheet-note" style="margin-top:8px">구역마다 만나는 사람과 사건이 다릅니다. 같은 곳이라도 나이와 능력치에 따라 다른 일이 생깁니다.</p>';
    RG.openSheet('🐎 다른 마을 이동 · 마을 지도', h);
    var sb = document.getElementById('sheetBody');
    if (sb) sb.querySelectorAll('[data-town-go]').forEach(function (btn) {
      btn.onclick = function () {
        var id = btn.getAttribute('data-town-go');
        try {
          if (window.RG_TOWN && RG_TOWN.goTown) RG_TOWN.goTown(id);
        } catch (e) {}
      };
    });
    if (sb) sb.querySelectorAll('[data-townspot]').forEach(function (btn) {
      btn.onclick = function () {
        var id = btn.getAttribute('data-townspot');
        var bb = null;
        BUILDINGS.forEach(function (b2) { if (b2.id === id) bb = b2; });
        if (!bb) return;
        RG.closeSheet();
        townSession = true;
        town.px = bb.door.x; town.py = bb.door.y;
        town.path = []; town.nearKey = '';
        try { if (RG.bgmScene) RG.bgmScene('village'); } catch (e) {}
        openTown();
        try { RG_VILLAGE.showTown(); } catch (e) {}
      };
    });
  }

  function RC_setLast(x) { try { if (RG.setLastPanel) RG.setLastPanel(x); } catch (e) {} }

  /* ================= 구역 방문 ================= */
  function visit(id, opts) {
    var d = distById(id);
    if (!d) return;
    if (distLocked(d)) { RG.toast(distLockNote(d)); return; }
    opts = opts || {};
    if (!opts.free && outLeft() <= 0) { RG.toast('이번 달 외출을 다 썼습니다. 다음 순에 다시 나설 수 있습니다'); return; }
    var S = RG.S;
    if (!opts.free) {
      var st = outState();
      st.n++;
      RG.applyFx({ stress: 1 });
    }
    questProgress('visit', d.id);
    var town = document.getElementById('townLayer');
    if (town) town.hidden = true;
    RG.save();
    RG.closeSheet();
    CUR = { d: d, pool: shuffle(EV[d.id] || []), i: 0, seen: 0, stock: tradeStock(d.id) };
    var layer = $('outLayer');
    if (!layer) return;
    layer.hidden = false;
    if ($('outBg')) $('outBg').src = RG.A(d.bg);
    if ($('outName')) $('outName').textContent = d.n;
    if ($('outMood')) $('outMood').textContent = d.mood;
    refreshLeft();
    spawnPetals(d.id);
    nextEvent();
    try { RG.bgmOut && RG.bgmOut(d.id); } catch (e) {}
  }

  function refreshLeft() {
    var el = $('outLeft');
    if (el) {
      var _o2 = outLeft();
      el.textContent = (window.LANG === 'en')
        ? (_o2 === 1 ? '1 outing left this month' : _o2 + ' outings left this month')
        : ('이번 달 외출 ' + _o2 + '회 남음');
    }
  }

  function spawnPetals(id) {
    var box = $('outPetals');
    if (!box) return;
    box.innerHTML = '';
    var kind = (id === 'night') ? 'lantern' : (id === 'temple' ? 'spark' : (id === 'barracks' ? 'dust' : 'petal'));
    box.setAttribute('data-kind', kind);
    for (var i = 0; i < 14; i++) {
      var s = document.createElement('i');
      s.className = 'op ' + kind;
      s.style.left = (Math.random() * 100) + '%';
      s.style.animationDuration = (7 + Math.random() * 9).toFixed(1) + 's';
      s.style.animationDelay = (-Math.random() * 12).toFixed(1) + 's';
      s.style.setProperty('--dx', Math.round(Math.random() * 120 - 60) + 'px');
      var sz = 3 + Math.random() * 5;
      s.style.width = sz.toFixed(1) + 'px';
      s.style.height = sz.toFixed(1) + 'px';
      box.appendChild(s);
    }
  }

  function pickEvent() {
    if (!CUR) return null;
    var S = RG.S;
    var pool = CUR.pool;
    for (var k = 0; k < pool.length; k++) {
      var ev = pool[(CUR.i + k) % pool.length];
      var ok = true;
      try { ok = !ev.cond || ev.cond(S); } catch (e) { ok = true; }
      if (!ok) continue;
      CUR.i = (CUR.i + k + 1) % pool.length;
      return ev;
    }
    return pool[0] || null;
  }

  function nextEvent() {
    if (!CUR) return;
    var ev = pickEvent();
    if (!ev) { exitVisit(); return; }
    CUR.ev = ev;
    var d = CUR.d;
    var img = figureFor(ev);
    var fig = $('outFig');
    if (fig) {
      if (img) { fig.hidden = false; $('outFigImg').src = RG.A(img); $('outFigImg').alt = ev.who; }
      else fig.hidden = true;
    }
    if ($('outWho')) $('outWho').textContent = ev.who || '마을 사람';
    if ($('outLine')) {
      $('outLine').hidden = false;
      $('outLine').textContent = (ev.say && V(ev.say.c, ev.say.t, ev.say.a)) || '안녕하세요. 오늘도 마을에 오셨네요.';
    }
    if ($('outMe')) {
      $('outMe').hidden = false;
      $('outMe').textContent = (ev.me && V(ev.me.c, ev.me.t, ev.me.a)) || '';
    }
    if ($('outFx')) $('outFx').hidden = false;
    if ($('outFx')) $('outFx').innerHTML = '';
    var gimg = $('outGirlImg');
    if (gimg) {
      gimg.src = girlBase();
      gimg.onerror = function () { var fb = RG.girlSrc(RG.stageOf(RG.S.age), 'basic'); if (gimg.getAttribute('src') !== fb) gimg.src = fb; };
    }
    var oacc = $('outAcc');
    if (oacc) {
      try {
        if (window.RG_ACC) RG_ACC.render(oacc, (RG.S.wardrobe && RG.S.wardrobe.acc) || [], RG.stageOf(RG.S.age), RG.outfitOf ? RG.outfitOf() : 'basic');
        else oacc.innerHTML = '';
      } catch (e) { oacc.innerHTML = ''; }
    }
    setFace(ev.face || 'smile', true);
    playVoice(ev.voice || 'greet');
    paintChoices(ev);
    var p = $('outPanel');
    if (p) { p.classList.remove('pop'); void p.offsetWidth; p.classList.add('pop'); }
  }

  function girlBase() {
    return RG.girlSrc(RG.stageOf(RG.S.age), RG.outfitOf());
  }
  function faceSrc(expr) {
    try {
      if (window.RG_ACTOR && RG_ACTOR.face) return RG_ACTOR.face(RG.stageOf(RG.S.age), expr || 'smile');
    } catch (e) {}
    return '';
  }
  function playVoice(k) { try { if (RG.voice) RG.voice(k); } catch (e) {} }

  function paintChoices(ev) {
    var box = $('outChoices');
    if (!box) return;
    box.innerHTML = '';
    if (!ev) ev = fallbackEv();
    if (ev.trade) {
      paintTrade(box);
      return;
    }
    (ev.opts || []).forEach(function (o, i) {
      var b = document.createElement('button');
      b.className = 'out-opt';
      b.setAttribute('data-oi', String(i));
      b.textContent = (o.label && V(o.label.c, o.label.t, o.label.a)) || '이야기 나누기';
      b.addEventListener('click', function () {
        try { choose(ev, o); } catch (e) { safeTalkClose(); }
      });
      box.appendChild(b);
    });
    var leave = document.createElement('button');
    leave.className = 'out-opt ghost';
    leave.textContent = (CUR && CUR.single) ? '마을로 돌아가기' : '돌아가기';
    leave.addEventListener('click', function () {
      try { walkMore(ev); } catch (e) { safeTalkClose(); }
    });
    box.appendChild(leave);
  }

  /* -------- 희귀 거래 진열대 -------- */
  function paintTrade(box) {
    var st = CUR.stock;
    box.innerHTML = '';
    var wrap = document.createElement('div');
    wrap.className = 'trade-wrap';
    var tiers = [
      { k: 'vial', label: '① 영약', it: st.vial },
      { k: 'gear', label: '② 희귀 장비·장신구', it: st.gear },
      { k: 'ant', label: '③ 진위 불명', it: st.ant }
    ];
    tiers.forEach(function (t) {
      var it = t.it;
      var price = Math.round(it.price * priceFactor('supply') * (st.bargained ? 0.72 : 1));
      var card = document.createElement('div');
      card.className = 'trade-slot ' + (it.tone || '');
      card.innerHTML = '<div class="ts-tag">' + t.label + '</div>' +
        '<div class="ts-ico">' + it.ico + '</div>' +
        '<div class="ts-name">' + esc(it.n) + '</div>' +
        '<div class="ts-hint">' + esc(it.hint) + '</div>' +
        '<div class="ts-price">' + num(price) + ' G' + (st.bargained ? ' <i>흥정가</i>' : '') + '</div>' +
        (t.k === 'ant' ? '<div class="ts-risk">⚠ 진위 불명 · 흥정하면 더 싸지만 가짜일 확률이 높습니다</div>' : '');
      var b = document.createElement('button');
      var afford = RG.S.gold >= price;
      b.className = 'ts-buy' + (afford ? '' : ' off');
      b.textContent = afford ? '사기' : '골드 부족';
      if (afford) b.addEventListener('click', function () { buyTrade(t.k, t.it, price); });
      card.appendChild(b);
      wrap.appendChild(card);
    });
    box.appendChild(wrap);
    var row = document.createElement('div');
    row.className = 'trade-acts';
    var bg = document.createElement('button');
    bg.className = 'out-opt';
    bg.textContent = st.bargained ? '흥정은 이미 했습니다' : '값을 흥정한다 (30% 할인 · 골동품 위험↑)';
    if (!st.bargained) bg.addEventListener('click', function () {
      st.bargained = true;
      st.antFake = Math.random() < 0.6;
      RG.toast('상인이 낮은 목소리로 값을 낮췄습니다');
      paintChoices(CUR.ev);
    });
    var go = document.createElement('button');
    go.className = 'out-opt ghost';
    go.textContent = '그냥 가기';
    go.addEventListener('click', function () { walkMore(CUR.ev); });
    row.appendChild(bg); row.appendChild(go);
    box.appendChild(row);
  }

  function buyTrade(kind, it, price) {
    var S = RG.S;
    if (S.gold < price) { RG.toast('소지금이 부족합니다'); return; }
    S.gold -= price;
    var msg = '', fx = null;
    if (kind === 'vial') {
      fx = it.fx; RG.applyFx(it.fx);
      RG.toast(JW(it.n, '을') + ' 마셨습니다 · ' + RG.fxSummary(it.fx));
      msg = V('달콤한 냄새가 났어요! 몸이 따뜻해져요!', '목이 조금 얼얼해요. 몸속이 바뀌는 기분이에요.', '약 기운이 몸 안에서 천천히 돕니다. 이제 돌이킬 수 없는 변화입니다.');
    } else if (kind === 'gear') {
      if (it.acc) {
        if (!S.wardrobe) S.wardrobe = { own: ['basic'], outfit: 'basic', ownA: [], acc: [] };
        if (S.wardrobe.ownA.indexOf(it.acc) < 0) S.wardrobe.ownA.push(it.acc);
        S.wardrobe.acc = (S.wardrobe.acc || []).filter(function (a) {
          try { return RG_SHOP && RG_SHOP.accOf ? (RG_SHOP.accOf(a) || {}).slot !== (RG_SHOP.accOf(it.acc) || {}).slot : true; } catch (e) { return true; }
        });
        S.wardrobe.acc.push(it.acc);
        msg = V('반짝이는 걸 받았어요! 이거 진짜예요?', '이건… 상점에 없던 거네요. 언제 써 볼까요.', '진품입니다. 감정서까지 붙어 있습니다.');
        RG.toast(JW(it.n, '을') + ' 받아 바로 착용했습니다');
      } else {
        if (!S.arms) S.arms = { weapon: 'none', weaponLv: 0, tent: 0, elixir: 0 };
        if (!S.arms.weapon) S.arms.weapon = 'wood';
        S.arms.weaponLv = clamp((S.arms.weaponLv || 0) + 1, 0, 5);
        msg = V('내 칼이 더 세졌어! 무서운 칼이에요!', '이런 건 처음 써 봐요. 손이 가볍네요.', '날이 다르군요. 값에 걸맞은 물건입니다.');
        RG.toast(it.n + ' 획득 · 무기 숙련 +1');
      }
      RG.applyFx({ fame: 0 });
    } else {
      // 골동품: 진위 판정
      var fake = CUR.stock.antFake;
      if (!fake) {
        RG.applyFx(it.real);
        msg = V('이거 진짜 보물이래요! 아빠한테 자랑할래요!', '진품이라니요. 이렇게 운이 좋아도 되나요.', '감정가가 값을 몇 배로 넘습니다. 좋은 거래였습니다.');
        RG.toast('진품! ' + RG.fxSummary(it.real));
      } else {
        RG.applyFx({ moral: -2, fame: -1, stress: 3 });
        msg = V('아저씨가 웃으면서 갔어요. 이상해…', '가짜래요. 돈이 아깝고 창피해요.', '위조품이었습니다. 값을 치렀다기보다 값을 배웠지요.');
        RG.toast('가짜였습니다 · 명성 -1 · 도덕 -2');
      }
    }
    try { RG.save(); RG.renderAll(); } catch (e) {}
    showOutcome(msg, null);
    CUR.seen++;
    paintAfterTrade();
  }

  function paintAfterTrade() {
    var box = $('outChoices');
    if (!box) return;
    box.innerHTML = '';
    var b = document.createElement('button');
    b.className = 'out-opt';
    b.textContent = V('한 번 더 구경할래요', '한 곳만 더 볼까요', '진열대를 한 번 더 보겠습니다');
    b.addEventListener('click', function () { CUR.stock = tradeStock(CUR.d.id); paintChoices(CUR.ev); });
    var g = document.createElement('button');
    g.className = 'out-opt ghost';
    g.textContent = '이제 돌아갈게요';
    g.addEventListener('click', function () { walkMore(CUR.ev); });
    box.appendChild(b); box.appendChild(g);
  }

  /* -------- 선택지 결과 -------- */
  function choose(ev, o) {
    var S = RG.S;
    var fx = {};
    for (var k in (o.fx || {})) fx[k] = o.fx[k];
    if (o.gold) fx.gold = (fx.gold || 0) + o.gold;
    var changed = Object.keys(fx).length ? RG.applyFx(fx) : [];
    if (o.aff) S.aff = clamp((S.aff || 0) + o.aff, 0, 100);
    if (o.prince) S.prince = clamp((S.prince || 0) + o.prince, 0, 100);
    if (o.bond) {
      Object.keys(o.bond).forEach(function (id) {
        if (RG.bondAdd) RG.bondAdd(id, o.bond[id]);
        else S.bond[id] = (S.bond[id] || 0) + o.bond[id];
      });
    }
    if (o.rumor) S.rumor = (S.rumor || 0) + o.rumor;
    var npcMsg = npcTalkGain(ev);
    if (changed.length) {
      try { RG.floaters(RG.floatList(fx)); } catch (e) {}
    }
    var bits = [];
    if (npcMsg) bits.push(npcMsg);
    if (o.aff) bits.push('친밀도 +' + o.aff);
    if (o.prince) bits.push('왕자 호감 +' + o.prince);
    if (o.bond) Object.keys(o.bond).forEach(function (id) {
      var nm = (RG.rivalById && RG.rivalById(id) ? RG.rivalById(id).n : id);
      bits.push(nm + ' 인연 ' + (o.bond[id] > 0 ? '+' : '') + o.bond[id]);
    });
    var sum = RG.fxSummary(fx);
    if (sum) bits.unshift(sum);
    showOutcome((o.out && V(o.out.c, o.out.t, o.out.a)) || '이야기를 나눴다.', bits.join(' · '));
    setFace(o.face || (fx.stress >= 4 ? 'tired' : (o.aff && o.aff > 0 ? 'laugh' : (fx.gold < 0 ? 'pout' : 'smile'))));
    try { RG.save(); RG.renderAll(); } catch (e) {}
    if (CUR) CUR.seen++;
    var box = $('outChoices');
    if (box) {
      box.innerHTML = '';
      var back = document.createElement('button');
      if (CUR && CUR.single) {
        back.className = 'out-opt';
        back.textContent = '마을로 돌아가기';
        back.addEventListener('click', function () { exitVisit(); });
        box.appendChild(back);
      } else {
        var again = document.createElement('button');
        again.className = 'out-opt';
        again.textContent = V('한 곳 더 둘러볼래요', '조금만 더 걷고 싶어요', '한 곳 더 돌아보겠습니다');
        again.addEventListener('click', function () { nextEvent(); });
        back.className = 'out-opt ghost';
        back.textContent = V('집으로 돌아갈래요', '오늘은 이만 돌아갈게요', '저택으로 돌아가겠습니다');
        back.addEventListener('click', function () { exitVisit(); });
        box.appendChild(again); box.appendChild(back);
      }
    }
  }

  function setFace(expr, quiet) {
    var img = $('outFaceImg');
    if (!img) return;
    var src = faceSrc(expr);
    if (!src) return;
    img.src = src;
    if (quiet) return;
    img.classList.remove('pop');
    void img.offsetWidth;
    img.classList.add('pop');
    var box = $('outFace');
    if (box) { box.classList.remove('say'); void box.offsetWidth; box.classList.add('say'); }
    var nm = $('outFaceName');
    if (nm) nm.textContent = RG.S ? RG.S.name : '';
  }

  function showOutcome(text, sys) {
    var el = $('outMe');
    if (el) el.textContent = text;
    var fx = $('outFx');
    if (fx) fx.innerHTML = sys ? '<span class="ofx">' + esc(sys) + '</span>' : '';
  }

  function walkMore(ev) {
    if (!CUR || CUR.single) { exitVisit(); return; }
    if (CUR.seen >= 2) { exitVisit(); return; }
    nextEvent();
  }

  /* 대화 중 오류가 나도 타이틀로 가지 않고 마을로 안전하게 닫는다 */
  function safeTalkClose() {
    try { var layer = $('outLayer'); if (layer) layer.hidden = true; } catch (e) {}
    CUR = null;
    try {
      if (townSession) { showTown(); return; }
    } catch (e) {
      try { var t = $('townLayer'); if (t) t.hidden = false; } catch (e2) {}
      return;
    }
    try { RG.toast('대화를 마치고 돌아왔습니다'); } catch (e) {}
  }

  function exitVisit() {
    var layer = $('outLayer');
    if (layer) layer.hidden = true;
    CUR = null;
    try { if (RG.bgmScene) RG.bgmScene(''); } catch (e) {}
    try { RG.save(); RG.renderAll(); } catch (e) {}
    if (townSession) {
      try { showTown(); } catch (e) {
        var t = $('townLayer'); if (t) t.hidden = false;
      }
      return;
    }
    RG.toast('저택으로 돌아왔습니다');
  }

  /* ================= 마을 시스템: NPC · 축제 · 시장 · 의뢰 · 명성 ================= */
  var NPCS = {
    merchant:  { n: '수상한 상인', ico: '🧳', district: 'mart', event: 'merchant', stat: 'sense', statN: '감수성', gift: { gold: 150 }, giftN: '150G' },
    bard:      { n: '음유시인', ico: '🎻', district: 'mart', event: 'bard', stat: 'charm', statN: '매력', gift: { charm: 6 }, giftN: '매력 +6' },
    smith:     { n: '대장장이 브람', ico: '⚒️', district: 'mart', event: 'smith', stat: 'str', statN: '근력', gift: { str: 6 }, giftN: '근력 +6' },
    prince:    { n: '왕자', ico: '🤴', district: 'plaza', event: 'prince_meet', stat: 'grace', statN: '기품', gift: { grace: 6 }, giftN: '기품 +6' },
    priest:    { n: '사제', ico: '🕊️', district: 'temple', event: 'priest', stat: 'faith', statN: '신앙', gift: { faith: 6, stress: -10 }, giftN: '신앙 +6 · 피로 -10' },
    nun:       { n: '수녀', ico: '🌿', district: 'temple', event: 'nun', stat: 'moral', statN: '도덕성', gift: { moral: 6 }, giftN: '도덕성 +6' },
    mage:      { n: '마법사 선생', ico: '🧙', district: 'tower', event: 'mage', stat: 'int', statN: '지력', gift: { int: 6 }, giftN: '지력 +6' },
    librarian: { n: '사서', ico: '📚', district: 'tower', event: 'librarian', stat: 'int', statN: '지력', gift: { int: 5, sense: 3 }, giftN: '지력 +5 · 감수성 +3' },
    instructor:{ n: '병영 교관', ico: '🛡️', district: 'barracks', event: 'target', stat: 'hp', statN: '체력', gift: { hp: 8 }, giftN: '체력 +8' },
    barkeep:   { n: '야간 바텐더', ico: '🍸', district: 'night', event: 'barkeep', stat: 'charm', statN: '매력', gift: { gold: 180 }, giftN: '180G' },
    informant: { n: '정보꾼', ico: '🗝️', district: 'night', event: 'rumor', stat: 'sense', statN: '감수성', gift: { sense: 6 }, giftN: '감수성 +6' }
  };
  var EV_NPC = { merchant: 'merchant', night_trade: 'merchant', bard: 'bard', smith: 'smith',
    prince_meet: 'prince', priest: 'priest', nun: 'nun', mage: 'mage', librarian: 'librarian',
    target: 'instructor', guardpat: 'instructor', barkeep: 'barkeep', rumor: 'informant' };

  function ensureVillage() {
    var S = RG.S;
    if (!S) return null;
    if (!S.village || typeof S.village !== 'object') S.village = {};
    var v = S.village;
    if (!v.npc || typeof v.npc !== 'object') v.npc = {};
    if (typeof v.fame !== 'number') v.fame = 0;
    if (typeof v.fameTier !== 'number') v.fameTier = 0;
    if (!('quest' in v)) v.quest = null;
    if (!v.questDone || typeof v.questDone !== 'object') v.questDone = {};
    if (!v.fest || typeof v.fest !== 'object') v.fest = {};
    if (!v.bonus || typeof v.bonus !== 'object') v.bonus = {};
    if (!Array.isArray(v.loot)) v.loot = [];
    if (!('promise' in v)) v.promise = null;
    if (!('celebrate' in v)) v.celebrate = null;
    if (!v.exploreBest || typeof v.exploreBest !== 'object') v.exploreBest = {};
    if (typeof v.bargainMonth !== 'string') v.bargainMonth = '';
    if (!v.affSlot || typeof v.affSlot !== 'object') v.affSlot = {};
    if (!v.actSlot || typeof v.actSlot !== 'object') v.actSlot = {};
    if (!v.mile || typeof v.mile !== 'object') v.mile = {};
    if (!v.den || typeof v.den !== 'object') v.den = {};
    var dn = v.den;
    ['chips', 'rep', 'hands', 'wins', 'losses', 'pushes', 'bjs', 'streak', 'bestStreak', 'biggestWin', 'net'].forEach(function (k) {
      if (typeof dn[k] !== 'number' || !isFinite(dn[k])) dn[k] = 0;
    });
    if (typeof dn.visited !== 'boolean') dn.visited = false;
    if (!dn.games || typeof dn.games !== 'object') dn.games = {};
    ['bj', 'poker', 'baccarat'].forEach(function (gk) {
      if (!dn.games[gk] || typeof dn.games[gk] !== 'object') dn.games[gk] = {};
      ['hands', 'wins', 'losses', 'pushes'].forEach(function (k) {
        if (typeof dn.games[gk][k] !== 'number' || !isFinite(dn.games[gk][k])) dn.games[gk][k] = 0;
      });
    });
    return v;
  }
  function slotKey() { var S = RG.S; return 'y' + S.age + 'm' + S.month + 's' + S.slot; }
  function monthKey(off) {
    var S = RG.S, t = (S.age * 12 + (S.month - 1)) + (off || 0);
    return 'y' + Math.floor(t / 12) + 'm' + (t % 12 + 1);
  }
  function npcAff(id) {
    var v = ensureVillage(); if (!v) return 0;
    var a = v.npc[id] || 0;
    if (id === 'prince') a = Math.max(a, RG.S.prince || 0);
    return Math.min(100, a);
  }
  function recomputeBonus() {
    var v = ensureVillage(); if (!v) return;
    var b = {};
    Object.keys(NPCS).forEach(function (id) {
      var a = npcAff(id);
      var add = a >= 90 ? 12 : (a >= 50 ? 5 : 0);
      if (add) b[NPCS[id].stat] = (b[NPCS[id].stat] || 0) + add;
    });
    v.bonus = b;
  }
  function addVillageFame(n, why) {
    var v = ensureVillage(); if (!v || !n) return '';
    v.fame = Math.max(0, Math.min(150, v.fame + n));
    var tier = v.fame >= 100 ? 3 : (v.fame >= 50 ? 2 : (v.fame >= 20 ? 1 : 0));
    if (tier > v.fameTier) {
      var up = tier - v.fameTier;
      v.fameTier = tier;
      RG.applyFx({ fame: up });
      return '마을 명성 단계 상승! 명성 +' + up + (tier >= 2 ? ' · 알현이 쉬워지고 상점 할인 확대' : ' · 상점 할인 시작');
    }
    return '';
  }
  function addNpcAff(id, amt, why) {
    var v = ensureVillage(); if (!v || !NPCS[id]) return '';
    var key = slotKey() + ':' + id;
    if (why === 'talk') {
      if (v.affSlot[key]) return '';
      v.affSlot[key] = 1;
    }
    var before = npcAff(id);
    v.npc[id] = Math.min(100, (v.npc[id] || 0) + amt);
    if (id === 'prince') RG.S.prince = Math.min(100, Math.max(RG.S.prince || 0, v.npc[id]));
    var after = npcAff(id);
    var bits = [NPCS[id].n + ' 친밀도 ' + before + '→' + after];
    [30, 60, 90].forEach(function (m) {
      var mk = id + ':' + m;
      if (before < m && after >= m && !v.mile[mk]) {
        v.mile[mk] = 1;
        if (m === 30) {
          RG.applyFx(NPCS[id].gift);
          bits.push('🎁 ' + NPCS[id].n + '의 선물: ' + NPCS[id].giftN + (id === 'merchant' ? ' · 상점 할인 시작' : ''));
        } else if (m === 60) {
          RG.applyFx({ fame: 1 });
          var vf = addVillageFame(6);
          bits.push('✨ ' + NPCS[id].n + ' 전용 이벤트! 명성 +1' + (vf ? ' · ' + vf : ''));
        } else {
          bits.push('💛 ' + JW(NPCS[id].n, '와') + ' 절친! ' + NPCS[id].statN + ' 보너스 +12 (결말 판정에도 반영)');
        }
      }
    });
    recomputeBonus();
    questProgress('talk', id);
    return bits.join(' · ');
  }
  function npcTalkGain(ev) {
    var id = EV_NPC[ev.id];
    if (!id) return '';
    return addNpcAff(id, 4, 'talk');
  }

  /* ---- 시장 가격 ---- */
  function marketFactor(cat, off) {
    var S = RG.S;
    var t = (S.age * 12 + (S.month - 1)) + (off || 0);
    var code = { outfit: 3, acc: 7, weapon: 11, supply: 5 }[cat] || 3;
    var h = Math.abs(Math.sin(t * 127.1 + code * 311.7) * 43758.5453);
    var frac = h - Math.floor(h);
    return 0.85 + frac * 0.33; /* 0.85 ~ 1.18 */
  }
  function discountFactor() {
    var S = RG.S, v = ensureVillage();
    var f = 1, why = [];
    if (S.origin === 'merchant') { f *= 0.95; why.push('상인 아빠 -5%'); }
    var ma = npcAff('merchant');
    if (ma >= 70) { f *= 0.90; why.push('상인 절친 -10%'); }
    else if (ma >= 30) { f *= 0.95; why.push('상인 친밀 -5%'); }
    if (v && v.fame >= 100) { f *= 0.90; why.push('마을 명성 -10%'); }
    else if (v && v.fame >= 50) { f *= 0.94; why.push('마을 명성 -6%'); }
    else if (v && v.fame >= 20) { f *= 0.97; why.push('마을 명성 -3%'); }
    if (v && v.bargainMonth === monthKey(0)) {
      var hr = (RG.fun && RG.fun.haggleRate) ? RG.fun.haggleRate() : 0.08;
      if (hr > 0) { f *= (1 - hr); why.push('블랙잭 흥정 승리 -' + Math.round(hr * 100) + '%'); }
    }
    return { f: Math.max(0.68, f), why: why };
  }
  function priceFactor(cat) { return marketFactor(cat, 0) * discountFactor().f; }
  function pct(f) { var p = Math.round((f - 1) * 100); return (p > 0 ? '+' : '') + p + '%'; }
  function priceNote() {
    var S = RG.S;
    var cats = [['outfit', '옷'], ['weapon', '무기'], ['supply', '소모품'], ['acc', '장신구']];
    var parts = cats.map(function (c) { return c[1] + ' ' + pct(marketFactor(c[0], 0)); });
    var d = discountFactor();
    var h = '📈 이번 달 시장 물가: ' + parts.join(' · ');
    if (d.why.length) h += '<br>할인 적용: ' + d.why.join(' · ');
    if (S.origin === 'merchant') {
      var nx = cats.map(function (c) { return c[1] + ' ' + pct(marketFactor(c[0], 1)); });
      h += '<br>🔮 상인 아빠의 눈 — 다음 달 물가: ' + nx.join(' · ');
    }
    return h;
  }

  /* ---- 계절 축제 ---- */
  var FESTIVALS = {
    4:  { id: 'spring', n: '봄 축제', ico: '🌸', district: 'plaza', unlockArea: 'temple',
          desc: '광장에 꽃등이 걸리고 분수가 분홍빛으로 물듭니다.',
          games: [ { n: '꽃다발 경연', ico: '💐', stat: 'grace', statN: '기품' },
                   { n: '봄 노래 자랑', ico: '🎤', stat: 'charm', statN: '매력' },
                   { n: '꽃말 맞히기', ico: '🌷', stat: 'sense', statN: '감수성' } ],
          item: { n: '봄꽃 화관', ico: '👑', price: 220, fx: { charm: 4, grace: 2 } } },
    7:  { id: 'summer', n: '여름 밤 시장', ico: '🏮', district: 'night', unlockArea: 'sky',
          desc: '등불이 강물처럼 흐르는 한여름 밤의 야시장입니다.',
          games: [ { n: '등불 띄우기', ico: '🏮', stat: 'sense', statN: '감수성' },
                   { n: '밤거리 공연', ico: '🎻', stat: 'art', statN: '예술' },
                   { n: '수박 빨리 먹기', ico: '🍉', stat: 'hp', statN: '체력' } ],
          item: { n: '등불 부채', ico: '🪭', price: 200, fx: { charm: 4 } } },
    10: { id: 'autumn', n: '가을 수확제', ico: '🍂', district: 'plaza', unlockArea: 'desert',
          desc: '곡식 자루와 사과주가 광장을 가득 채웁니다.',
          games: [ { n: '힘자랑 대회', ico: '💪', stat: 'str', statN: '근력' },
                   { n: '요리 경연', ico: '🥧', stat: 'sense', statN: '감수성' },
                   { n: '수확 춤판', ico: '💃', stat: 'grace', statN: '기품' } ],
          item: { n: '황금 밀 이삭', ico: '🌾', price: 260, fx: { moral: 3, faith: 3 } } },
    12: { id: 'winter', n: '겨울 눈 축제', ico: '❄️', district: 'plaza', unlockArea: 'snow',
          desc: '눈 조각과 모닥불, 따뜻한 코코아 향이 광장에 퍼집니다.',
          games: [ { n: '눈 조각 경연', ico: '⛄', stat: 'art', statN: '예술' },
                   { n: '얼음 위 춤', ico: '⛸️', stat: 'grace', statN: '기품' },
                   { n: '별자리 이야기', ico: '🌟', stat: 'int', statN: '지력' } ],
          item: { n: '눈꽃 브로치', ico: '💎', price: 300, fx: { faith: 4, charm: 2 } } }
  };
  function festivalNow() { return FESTIVALS[RG.S.month] || null; }
  function festKey() { var S = RG.S; return 'y' + S.age + 'm' + S.month; }
  function festPlayed() { var v = ensureVillage(); return !!(v && v.fest[festKey()]); }
  function festParticipated(id) {
    var v = ensureVillage(); if (!v) return false;
    return Object.keys(v.fest).some(function (k) { return v.fest[k] === id; });
  }
  var FEST_MINI = {
    spring: ['cooking', 'rune', 'rune'],
    summer: ['archery', 'sword', 'cooking'],
    autumn: ['sword', 'cooking', 'archery'],
    winter: ['rune', 'archery', 'rune']
  };
  function openFestival() {
    var f = festivalNow();
    if (!f) { RG.toast('지금은 축제 달이 아닙니다 (4월·7월·10월·12월)'); return; }
    var S = RG.S;
    var h = '<p class="sheet-note">' + f.ico + ' <b>' + f.n + '</b> — ' + f.desc +
      '<br>축제 종목은 실제 미니게임으로 겨룹니다. 이번 달 한 번만 참가할 수 있고, 능력치가 점수에 조금 더해집니다. 한정 아이템은 축제 달에만 팝니다.</p>';
    f.games.forEach(function (g, i) {
      var st = RG.statView()[g.stat] || 0;
      var miniId = (FEST_MINI[f.id] || [])[i];
      var miniName = (RG.fun && RG.fun.miniDefs[miniId]) ? RG.fun.miniDefs[miniId].n : '미니게임';
      h += '<div class="row"><div class="ico">' + g.ico + '</div>' +
        '<div class="txt"><div class="nm">' + g.n + '</div><div class="sub">' + miniName + '으로 겨룹니다 · ' + g.statN + ' ' + Math.round(st) + ' 보정. 잘하면 골드·명성·마을 명성!</div></div>' +
        (festPlayed() ? '<button class="go off" data-act="vboard" data-id="noop">참가 완료</button>'
                      : '<button class="go" data-act="vboard" data-id="festgame:' + i + '">참가</button>') + '</div>';
    });
    var ip = Math.round(f.item.price * priceFactor('acc'));
    h += '<div class="row"><div class="ico">' + f.item.ico + '</div>' +
      '<div class="txt"><div class="nm">한정 · ' + f.item.n + ' <span class="tag">' + RG.fmt(ip) + 'G</span></div>' +
      '<div class="sub">' + RG.fxSummary(f.item.fx) + ' · 소지금 ' + RG.fmt(S.gold) + 'G</div></div>' +
      '<button class="go' + (S.gold < ip ? ' off' : '') + '" data-act="vboard" data-id="festitem">사기</button></div>';
    RG.openSheet(f.ico + ' ' + f.n, h);
  }
  function playFestival(i) {
    var f = festivalNow(); if (!f || festPlayed()) return;
    var g = f.games[i];
    var miniId = (FEST_MINI[f.id] || [])[i] || 'archery';
    if (RG.fun && RG.fun.openMini) {
      RG.closeSheet();
      setTimeout(function () {
        RG.fun.openMini(miniId, {
          context: 'festival', returnTo: 'festival',
          onDone: function (score, grade) {
            var v = ensureVillage();
            v.fest[festKey()] = f.id;
            var statBonus = Math.round(Math.min(18, (RG.statView()[g.stat] || 0) / 14));
            var eff = score + statBonus;
            var fx, msg;
            if (eff >= 92) { fx = { gold: 320 + (RG.S.age - 10) * 35, fame: 1, stress: -6 }; msg = '🏆 우승! ' + g.n + '에서 압도적인 실력을 보였습니다.'; }
            else if (eff >= 68) { fx = { gold: 180 + (RG.S.age - 10) * 20, stress: -4 }; msg = '🥈 입상! ' + g.n + '에서 박수를 받았습니다.'; }
            else if (eff >= 42) { fx = { gold: 90, stress: -3 }; msg = g.n + '에서 좋은 모습을 보였습니다.'; }
            else { fx = { gold: 45, stress: -2 }; msg = g.n + '에 참가해 즐겁게 놀았습니다.'; }
            RG.applyFx(fx);
            var vf = addVillageFame(eff >= 68 ? 6 : 3);
            questProgress('fest', f.id);
            RG.save(); RG.renderAll();
            return msg + ' (미니게임 ' + score + '점 + ' + g.statN + ' 보정 ' + statBonus + ') · ' +
              RG.fxSummary(fx) + (vf ? ' · ' + vf : '');
          }
        });
      }, 60);
      return;
    }
    RG.toast('미니게임을 불러오지 못했습니다');
  }
  function buyFestItem() {
    var f = festivalNow(); if (!f) return;
    var ip = Math.round(f.item.price * priceFactor('acc'));
    if (RG.S.gold < ip) { RG.toast('골드가 부족합니다 (필요 ' + RG.fmt(ip) + 'G)'); return; }
    RG.applyFx({ gold: -ip });
    RG.applyFx(f.item.fx);
    RG.toast(f.item.ico + ' ' + JW(f.item.n, '을') + ' 샀습니다 · ' + RG.fxSummary(f.item.fx));
    RG.save(); RG.renderAll();
    openFestival();
  }

  /* ---- 의뢰 ---- */
  var QUESTS = [
    { id: 'q_forest_bandit', giver: 'instructor', minAge: 10, area: 'forest',
      n: '숲의 도적 소탕', desc: '교관이 말합니다. "숲길 도적들이 마을 상인을 노린다. 무사수행에서 숲을 돌파해 주면 사례하지."',
      need: { type: 'clear', key: 'forest', n: 1, label: '바람숲 돌파' },
      reward: { gold: 300, fame: 1 }, bond: { kailyn: 4 } },
    { id: 'q_cave_beast', giver: 'smith', minAge: 12, area: 'cave',
      n: '동굴의 마물', desc: '브람이 쇠를 두드립니다. "동굴 마물이 광석 운반을 막고 있어. 동굴을 돌파하면 좋은 쇠로 보답하지."',
      need: { type: 'clear', key: 'cave', n: 1, label: '수정 동굴 돌파' },
      reward: { gold: 420, str: 4 } },
    { id: 'q_desert_treasure', giver: 'merchant', minAge: 13, area: 'desert',
      n: '사막 유적의 보물', desc: '상인이 속삭입니다. "사막 유적에 보물이 있다는 소문이… 돌파해 오면 비싸게 사 드리죠."',
      need: { type: 'clear', key: 'desert', n: 1, label: '사막 유적 돌파' },
      reward: { gold: 600 } },
    { id: 'q_temple_pilgrim', giver: 'priest', minAge: 11, area: 'temple',
      n: '순례자의 길', desc: '사제가 부탁합니다. "옛 신전의 순례길을 열어 주십시오. 신전을 돌파하면 축복을 드리겠습니다."',
      need: { type: 'clear', key: 'temple', n: 1, label: '옛 신전 돌파' },
      reward: { gold: 200, faith: 8, moral: 4 } },
    { id: 'q_mage_relic', giver: 'mage', minAge: 14, area: 'dark',
      n: '어둠의 유물 회수', desc: '마법사 선생이 말합니다. "암흑 숲의 유물이 위험하게 깨어나고 있다. 돌파해 오너라."',
      need: { type: 'clear', key: 'dark', n: 1, label: '암흑 숲 돌파' },
      reward: { gold: 500, int: 8 }, bond: { luna: 4 } },
    { id: 'q_snow_star', giver: 'librarian', minAge: 15, area: 'snow',
      n: '설원의 기록', desc: '사서가 책을 펼칩니다. "설원 탑의 기록이 필요해요. 설원을 돌파해 주세요."',
      need: { type: 'clear', key: 'snow', n: 1, label: '설원 돌파' },
      reward: { gold: 550, int: 6, sense: 4 } },
    { id: 'q_bard_song', giver: 'bard', minAge: 10,
      n: '새 노래의 소재', desc: '음유시인이 류트를 듭니다. "광장에서 공연을 세 번만 보여 주세요. 그 이야기를 노래로 만들게요."',
      need: { type: 'act', key: 'perform', n: 3, label: '광장 공연 3회' },
      reward: { gold: 220, charm: 5 } },
    { id: 'q_nun_herb', giver: 'nun', minAge: 10,
      n: '약초 바구니', desc: '수녀가 부탁합니다. "신전에서 기도를 세 번 드려 주세요. 마음이 모이면 약초도 잘 자란답니다."',
      need: { type: 'act', key: 'pray', n: 3, label: '신전 기도 3회' },
      reward: { gold: 160, moral: 5, faith: 4 } },
    { id: 'q_prince_fest', giver: 'prince', minAge: 12,
      n: '왕자와 축제', desc: '왕자가 말합니다. "다음 축제에서 좋은 모습을 보여 주게. 궁에서도 자네 이야기가 돌고 있네."',
      need: { type: 'fest', key: 'any', n: 1, label: '축제 미니게임 참가' },
      reward: { gold: 250, grace: 6 }, prince: 6 },
    { id: 'q_informant_night', giver: 'informant', minAge: 15,
      n: '밤의 소문 수집', desc: '정보꾼이 웃습니다. "별보기 세 번이면 밤하늘의 비밀을 하나 알려 드리죠."',
      need: { type: 'act', key: 'stargaze', n: 3, label: '밤 마을 별보기 3회' },
      reward: { gold: 380, sense: 6 } }
  ];
  function questById(id) { return QUESTS.filter(function (q) { return q.id === id; })[0] || null; }
  function questOffer() {
    var v = ensureVillage(); if (!v || v.quest) return null;
    var pool = QUESTS.filter(function (q) { return RG.S.age >= q.minAge && !v.questDone[q.id]; });
    if (!pool.length) return null;
    var t = RG.S.age * 12 + RG.S.month;
    return pool[t % pool.length];
  }
  function acceptQuest(id) {
    var v = ensureVillage(), q = questById(id);
    if (!v || !q || v.quest) return;
    v.quest = { id: id, prog: 0 };
    RG.toast('📜 의뢰 수락: ' + q.n + ' — ' + q.need.label +
      (q.area ? ' (의뢰 중에는 해당 지역을 한 살 일찍 들어갈 수 있습니다)' : ''));
    RG.save();
  }
  function questProgress(type, key) {
    var v = ensureVillage(); if (!v || !v.quest) return;
    var q = questById(v.quest.id); if (!q) return;
    if (q.need.type !== type) return;
    if (q.need.key !== 'any' && q.need.key !== key) return;
    if (v.quest.prog >= q.need.n) return;
    v.quest.prog++;
    if (v.quest.prog >= q.need.n) RG.toast('📜 의뢰 달성! ' + NPCS[q.giver].n + '에게 돌아가 보고하세요: ' + q.n);
    else RG.toast('📜 의뢰 진행 ' + v.quest.prog + '/' + q.need.n + ' — ' + q.n);
    RG.save();
  }
  function completeQuest() {
    var v = ensureVillage(); if (!v || !v.quest) return;
    var q = questById(v.quest.id);
    if (!q || v.quest.prog < q.need.n) { RG.toast('아직 의뢰를 마치지 못했습니다'); return; }
    v.questDone[q.id] = 1;
    v.quest = null;
    RG.applyFx(q.reward);
    var bits = ['📜 의뢰 완료: ' + q.n + ' · ' + RG.fxSummary(q.reward)];
    if (q.bond && RG.bondAdd) Object.keys(q.bond).forEach(function (id) {
      RG.bondAdd(id, q.bond[id]);
      bits.push(RG.rivalName(id) + ' 호감 +' + q.bond[id]);
    });
    if (q.prince) { RG.S.prince = Math.min(100, (RG.S.prince || 0) + q.prince); bits.push('왕자 호감 +' + q.prince); }
    var aff = addNpcAff(q.giver, 10, 'quest');
    if (aff) bits.push(aff);
    var vf = addVillageFame(6);
    if (vf) bits.push(vf);
    RG.toast(bits.join(' · '));
    RG.save(); RG.renderAll();
  }
  function questArea() {
    var v = ensureVillage();
    if (!v || !v.quest) return null;
    var q = questById(v.quest.id);
    return q ? (q.area || null) : null;
  }
  function areaUnlockedByVillage(id) {
    if (questArea() === id) return true;
    var f = Object.keys(FESTIVALS).map(function (m) { return FESTIVALS[m]; })
      .filter(function (x) { return x.unlockArea === id; })[0];
    return !!(f && festParticipated(f.id));
  }

  /* ---- 전리품 · 축하 · 약속 ---- */
  var LOOT = {
    forest: { n: '도적의 은화 주머니', ico: '🪙', price: 180 },
    temple: { n: '신전의 성유물 조각', ico: '🏺', price: 320 },
    cave:   { n: '수정 원석', ico: '🔮', price: 420 },
    desert: { n: '유적의 황금 가면', ico: '🎭', price: 650 },
    dark:   { n: '어둠의 마석', ico: '🌑', price: 720 },
    snow:   { n: '설원의 얼음 보석', ico: '🧊', price: 820 },
    volcano:{ n: '화산의 용암 핵', ico: '🔥', price: 980 },
    sky:    { n: '하늘섬의 별조각', ico: '⭐', price: 1300 }
  };
  function lootValue(it) { return Math.round(it.price * marketFactor('supply', 0) * (npcAff('merchant') >= 50 ? 1.15 : 1)); }
  function sellLoot() {
    var v = ensureVillage(); if (!v || !v.loot.length) { RG.toast('팔 전리품이 없습니다'); return; }
    var total = v.loot.reduce(function (a, it) { return a + lootValue(it); }, 0);
    var names = v.loot.map(function (it) { return it.ico + it.n; }).join(', ');
    v.loot = [];
    RG.applyFx({ gold: total });
    var aff = addNpcAff('merchant', 3, 'sell');
    RG.toast('🧳 전리품 판매: ' + names + ' · +' + RG.fmt(total) + 'G' + (aff ? ' · ' + aff : ''));
    RG.save(); RG.renderAll();
  }
  function nightUnlocked() {
    var S = RG.S, v = ensureVillage();
    if (S.age >= 15) return true;
    if (!v) return false;
    var total = Object.keys(v.exploreBest).reduce(function (a, k) { return a + (v.exploreBest[k] || 0); }, 0);
    var clears = Object.keys(S.cleared || {}).length;
    return total >= 180 || clears >= 2;
  }
  function onTripStart(area) {
    var v = ensureVillage(); if (!v || !v.promise) return;
    if (v.promise.area !== area.id) return;
    var rival = v.promise.rival;
    v.promise = null;
    var stat = rival === 'lea' ? 'grace' : (rival === 'kailyn' ? 'str' : 'int');
    var sub = rival === 'lea' ? (RG.statView().charm || 0) * 0.2
      : (rival === 'kailyn' ? (RG.statView().hp || 0) * 0.12 : (RG.statView().sense || 0) * 0.15);
    var mine = Math.round((RG.statView()[stat] || 0) * 1.05 + sub + Math.random() * 60);
    var their = RG.rivalScore(RG.S.age, rival);
    var win = mine >= their;
    if (RG.bondAdd) RG.bondAdd(rival, win ? 6 : 3);
    RG.applyFx(win ? { gold: 200, fame: 1 } : { stress: 3 });
    RG.toast('⚔️ 약속 대결! ' + area.n + ' 입구에서 ' + JW(RG.rivalName(rival), '와') + ' 겨뤄 ' +
      (win ? '승리했습니다 · +200G · 명성 +1' : '아쉽게 졌습니다 · 피로 +3') + ' (나 ' + mine + ' vs ' + their + ')');
    RG.save();
  }
  function onTripReturn(result, area, extra) {
    var v = ensureVillage(); if (!v) return '';
    extra = extra || {};
    var explore = Math.round(extra.explore || 0);
    if (explore > (v.exploreBest[area.id] || 0)) v.exploreBest[area.id] = explore;
    var bits = [];
    if (extra.boss || (extra.chests || 0) >= 2 || explore >= 60) {
      var loot = LOOT[area.id];
      if (loot) {
        v.loot.push({ id: area.id, n: loot.n, ico: loot.ico, price: loot.price });
        bits.push('🎒 전리품 획득: ' + loot.ico + ' ' + loot.n + ' (마을 상인에게 팔 수 있습니다)');
      }
    }
    if (extra.boss) {
      v.celebrate = { area: area.id, n: area.n };
      questProgress('clear', area.id);
      bits.push('🎉 마을에서 축하 행사가 열릴 예정입니다. 마을로 가 보세요!');
    } else if (result === 'clear') {
      questProgress('clear', area.id);
    }
    if (explore >= 35) questProgress('explore', area.id);
    RG.save();
    return bits.join('\n');
  }
  function consumeCelebrate() {
    var v = ensureVillage(); if (!v || !v.celebrate) return;
    var c = v.celebrate;
    v.celebrate = null;
    RG.applyFx({ fame: 1, gold: 150 });
    var vf = addVillageFame(10);
    var aff = addNpcAff('merchant', 4, 'celebrate');
    RG.toast('🎉 ' + c.n + ' 돌파 축하 행사! 광장에서 환호가 터집니다 · 명성 +1 · +150G' +
      (vf ? ' · ' + vf : '') + (aff ? ' · ' + aff : ''));
    RG.save(); RG.renderAll();
  }
  function adventureNote() {
    var v = ensureVillage(); if (!v) return '';
    var parts = [];
    if (v.quest) {
      var q = questById(v.quest.id);
      if (q) parts.push('📜 진행 중 의뢰: <b>' + q.n + '</b> (' + q.need.label + ' ' +
        Math.min(v.quest.prog, q.need.n) + '/' + q.need.n + ') — 완료하면 ' + NPCS[q.giver].n + '에게 보고');
    }
    if (v.promise) parts.push('⚔️ 라이벌 약속: <b>' + RG.rivalName(v.promise.rival) + '</b>' + JOJ(RG.rivalName(v.promise.rival), '와') + ' ' +
      '해당 지역에 들어가면 대결이 열립니다');
    if (v.loot.length) parts.push('🎒 전리품 ' + v.loot.length + '개 보유 — 마을 상인에게 팔 수 있습니다');
    if (!parts.length) return '';
    return '<p class="sheet-note">' + parts.join('<br>') + '</p>';
  }

  /* ---- 소문 ---- */
  function rumorText() {
    var S = RG.S, v = ensureVillage();
    var pool = [];
    var mf = marketFactor('supply', 1);
    pool.push(mf > 1.05 ? '다음 달 소모품 값이 오를 거래요. 지금 사 두는 게 이득이래요.'
      : (mf < 0.95 ? '다음 달엔 물가가 내릴 거래요. 큰 쇼핑은 조금 미루는 게 좋대요.' : '물가는 당분간 조용할 거래요.'));
    var offer = questOffer();
    if (offer) pool.push(JW(NPCS[offer.giver].n, '이') + ' 누군가에게 부탁할 일이 있대요. 찾아가 보세요.');
    var f = festivalNow();
    if (f) pool.push('지금은 ' + f.n + ' 기간이에요! 미니게임과 한정 아이템을 놓치지 마세요.');
    else pool.push('다음 축제는 ' + ([4, 7, 10, 12].filter(function (m) { return m > S.month; })[0] || 4) + '월에 열린대요.');
    if (!nightUnlocked()) pool.push('밤 마을은 15세부터, 무사수행 탐험을 많이 하면 더 일찍 열린대요.');
    else {
      pool.push('밤 마을 별보기는 감수성이 오르고 피로가 풀린대요. 가끔 비밀 이벤트도 있대요.');
      pool.push('뒷골목 지하에서 카드 섞는 소리가 난대요. 간판은 없는데, 등불 옆 지하 문이 사설 도박장이라더라구요. 블랙잭이랑 포커, 바카라를 한대요.');
    }
    if (v && v.celebrate) pool.push('보스 돌파 축하 행사가 광장에서 열릴 거래요!');
    if (v && v.loot.length) pool.push('전리품은 상인 친밀도가 높을수록 비싸게 쳐 준대요.');
    return pool[Math.floor(Math.random() * pool.length)];
  }

  /* ---- 건물별 행동 ---- */
  var BUILD_ACTIONS = {
    plaza: [
      { id: 'perform', n: '광장 공연', ico: '🎤', desc: '노래와 춤으로 골드·마을 명성' },
      { id: 'rumor', n: '소문 듣기', ico: '👂', desc: '시장·축제·의뢰 정보 + 감수성' }
    ],
    mart: [
      { id: 'bargain', n: '시장 흥정 블랙잭', ico: '🃏', desc: '베팅금을 걸고 상인과 룬 카드 대결 · 이기면 할인' },
      { id: 'sell', n: '전리품 팔기', ico: '🧳', desc: '무사수행 전리품을 상인에게 판매' }
    ],
    temple: [
      { id: 'pray', n: '기도하기', ico: '🙏', desc: '피로 -18 · 신앙 +2' }
    ],
    tower: [
      { id: 'study', n: '마법 수업', ico: '🔮', desc: '지력 +3 · 감수성 +1 (20G)' }
    ],
    barracks: [
      { id: 'train', n: '무술 훈련', ico: '⚔️', desc: '근력 +3 · 체력 +1' },
      { id: 'duel', n: '라이벌 대련', ico: '🏟️', desc: '카일린과 대련 약속 잡기' }
    ],
    night: [
      { id: 'den', n: '사설 도박장', ico: '🎴', desc: '뒷골목 지하 · 블랙잭·포커·바카라 · 칩 교환소와 한도별 테이블' },
      { id: 'stargaze', n: '별보기', ico: '🌌', desc: '감수성 +3 · 피로 -8 · 비밀 이벤트' },
      { id: 'nightshop', n: '뒷골목 상점', ico: '🦇', desc: '밤 전용 희귀 물품 거래' }
    ]
  };
  function buildingAction(districtId, actId) {
    var S = RG.S, v = ensureVillage();
    var key = slotKey() + ':' + actId;
    /* 기도는 한 순에 한 번 제한 대신 '한 달에 한 번 축복'으로 바뀌었다 — 전용 연출로 넘긴다 */
    if (actId === 'pray' && window.RG_SCENE && RG_SCENE.playPrayer) {
      try { RG.closeSheet && RG.closeSheet(); } catch (e) {}
      RG_SCENE.playPrayer({ shrine: 'temple', place: '별빛 사원', npcId: 'priest' });
      try { addNpcAff('priest', 1, 'act'); } catch (e) {}
      return;
    }
    if (actId !== 'sell' && actId !== 'nightshop' && actId !== 'duel' && actId !== 'den' && v.actSlot[key]) {
      RG.toast('이번 순에는 이미 했습니다. 다음 순에 다시 해 보세요');
      return;
    }
    var msg = '';
    if (actId === 'pray') {
      RG.applyFx({ stress: -18, faith: 2 });
      msg = '🙏 기도를 마쳤습니다 · 피로 -18 · 신앙 +2';
      var a1 = addNpcAff('priest', 2, 'act'); if (a1) msg += ' · ' + a1;
    } else if (actId === 'study') {
      if (S.gold < 20) { RG.toast('수업료 20G가 부족합니다'); return; }
      RG.applyFx({ gold: -20, int: 3, sense: 1, stress: 3 });
      msg = '🔮 마법 수업 완료 · 지력 +3 · 감수성 +1 · -20G';
      var a2 = addNpcAff('mage', 2, 'act'); if (a2) msg += ' · ' + a2;
    } else if (actId === 'train') {
      RG.applyFx({ str: 3, hp: 1, stress: 4 });
      msg = '⚔️ 무술 훈련 완료 · 근력 +3 · 체력 +1';
      var a3 = addNpcAff('instructor', 2, 'act'); if (a3) msg += ' · ' + a3;
    } else if (actId === 'bargain') {
      v.actSlot[key] = 1;
      RG.save();
      if (RG.fun && RG.fun.openMini) {
        RG.fun.openMini('haggle', {
          context: 'village',
          onDone: function () { addNpcAff('merchant', 2, 'act'); refreshTownInfo(); }
        });
      } else {
        RG.toast('미니게임을 불러오지 못했습니다');
      }
      return;
    } else if (actId === 'perform') {
      var sc = (RG.statView().charm || 0) + (RG.statView().art || 0) * 0.6 + Math.random() * 90;
      var gold = Math.round(30 + sc * 0.35);
      RG.applyFx({ gold: gold, stress: 3 });
      var vf = addVillageFame(sc >= 260 ? 5 : 3);
      msg = '🎤 광장 공연 완료 · +' + gold + 'G' + (vf ? ' · ' + vf : '');
      var a5 = addNpcAff('bard', 2, 'act'); if (a5) msg += ' · ' + a5;
      try { if (window.LIVING && LIVING.onPlay) LIVING.onPlay('perform'); } catch (eP) {}
    } else if (actId === 'rumor') {
      RG.applyFx({ sense: 2 });
      var vf2 = addVillageFame(1);
      msg = '👂 소문: ' + rumorText() + ' · 감수성 +2' + (vf2 ? ' · ' + vf2 : '');
    } else if (actId === 'stargaze') {
      RG.applyFx({ sense: 3, stress: -8 });
      msg = '🌌 별보기 완료 · 감수성 +3 · 피로 -8';
      if (Math.random() < 0.25) {
        RG.applyFx({ gold: 120, sense: 2 });
        msg += ' · ✨ 비밀 이벤트! 떨어진 별조각을 주웠습니다 +120G · 감수성 +2';
      }
      var a6 = addNpcAff('informant', 2, 'act'); if (a6) msg += ' · ' + a6;
    } else if (actId === 'sell') {
      sellLoot(); return;
    } else if (actId === 'den') {
      openDen(); return;
    } else if (actId === 'nightshop') {
      visit('night', { free: townSession }); return;
    } else if (actId === 'duel') {
      makePromise('kailyn'); return;
    } else {
      return;
    }
    v.actSlot[key] = 1;
    questProgress('act', actId);
    RG.toast(msg);
    RG.save(); RG.renderAll();
    refreshTownInfo();
  }
  function makePromise(rival) {
    var v = ensureVillage();
    if (v.promise) { RG.toast('이미 ' + JW(RG.rivalName(v.promise.rival), '와') + ' 약속이 있습니다. 해당 무사수행 지역으로 가세요'); return; }
    var areas = ['forest', 'temple', 'cave', 'desert', 'dark', 'snow', 'volcano', 'sky'];
    var minAge = { forest: 10, temple: 12, cave: 13, desert: 14, dark: 15, snow: 16, volcano: 17, sky: 18 };
    var area = areas.filter(function (a) { return !(RG.S.cleared || {})[a] && RG.S.age + 1 >= minAge[a]; })[0] || 'forest';
    v.promise = { rival: rival, area: area };
    var names = { forest: '바람숲', temple: '옛 신전', cave: '수정 동굴', desert: '사막 유적', dark: '암흑 숲', snow: '설원', volcano: '화산', sky: '하늘섬' };
    RG.toast('⚔️ ' + JW(RG.rivalName(rival), '와') + ' 약속! ' + names[area] + ' 무사수행에 들어가면 대결이 열립니다');
    RG.save();
  }

  /* ================= 사설 도박장: 블랙잭 · 포커 · 바카라 =================
     밤 마을 뒷골목 지하. 게임 돈(G)을 칩으로 바꿔 베팅하고, 칩은 언제든
     다시 G로 환전한다. 실제 돈은 들어가지 않는다. 소액/중액/고액 테이블,
     연승·최고 기록, 도박장 평판(고액 해금·항복 반환·블랙잭 배당 보너스). */
  var DEN_GAMES = {
    bj: { id: 'bj', n: '블랙잭', ico: '🎴',
      desc: '룬 카드로 <b>21에 가깝게</b>. 히트·스탠드·더블 다운·항복, 딜러는 17 이상에서 멈춥니다. 처음 두 장이 21인 <b>블랙잭은 3:2 큰 보상</b> (평판 최고 단계에서는 2:1).' },
    poker: { id: 'poker', n: '포커', ico: '♠️',
      desc: '<b>5장 카드 족보 대결</b>. 원페어부터 로열 스트레이트 플러시까지. 상대 NPC의 <b>표정을 읽고</b> 콜·레이즈·폴드를 고르세요. 상대는 약한 패로도 <b>블러핑</b>을 겁니다. 이기면 판돈을 모두 가져갑니다.' },
    baccarat: { id: 'baccarat', n: '바카라', ico: '🎴',
      desc: '<b>플레이어 / 뱅커 / 타이</b> 중 9에 가까운 쪽을 맞추세요. 카드 합이 10을 넘으면 10을 빼고, 세 번째 카드 규칙이 자동으로 적용됩니다. 플레이어 1:1 · 뱅커 0.95:1 (수수료 5%) · <b>타이 8:1 고배당</b>.' }
  };
  var DEN_TABLES = [
    { id: 'low', n: '소액 테이블 · 촛불 자리', min: 10, max: 100, chips: [10, 25, 50, 100], repGain: 1, bluff: 0.22,
      dealer: { n: '상인 딜러 보리스', img: 'npc_merchant.webp' },
      opponent: { n: '대장장이 브람', img: 'npc_smith.webp' },
      gamblers: [
        { n: '대장장이 브람', img: 'npc_smith.webp' },
        { n: '음유시인', img: 'npc_bard.webp' },
        { n: '순례자 노파', img: 'npc_nun.webp' } ],
      mood: '촛불 아래 웃음소리가 가볍다. 처음 온 손님도 부담 없이 앉는 자리.',
      greet: '어서 오세요. 촛불 자리는 가볍게 즐기는 곳입니다. 칩은 교환소에서 바꿔 오셨지요?' },
    { id: 'mid', n: '중액 테이블 · 등불 자리', min: 50, max: 500, chips: [50, 100, 250, 500], repGain: 2, bluff: 0.34,
      dealer: { n: '정보꾼 딜러 실라스', img: 'npc_informant.webp' },
      opponent: { n: '밤의 상인', img: 'npc_merchant.webp' },
      gamblers: [
        { n: '밤의 상인', img: 'npc_merchant.webp' },
        { n: '사서', img: 'npc_librarian.webp' },
        { n: '마법사 선생', img: 'npc_mage.webp' } ],
      mood: '등불이 흔들릴 때마다 칩 더미 그림자가 길어진다. 말수가 적은 승부사들.',
      greet: '등불 자리에 앉으셨군요. 여기서는 표정 하나가 칩 수백 개 값입니다.' },
    { id: 'high', n: '고액 테이블 · 검은 장갑 자리', min: 200, max: 2000, chips: [200, 500, 1000, 2000], repGain: 4, bluff: 0.46, reqRep: 30,
      dealer: { n: '검은 장갑 루시안', img: 'npc_barkeep.webp' },
      opponent: { n: '가면 쓴 귀족', img: 'npc_prince.webp' },
      gamblers: [
        { n: '가면 쓴 귀족', img: 'npc_prince.webp' },
        { n: '병영 교관', img: 'npc_instructor.webp' },
        { n: '마법사 선생', img: 'npc_mage.webp' } ],
      mood: '검은 장갑의 딜러가 말없이 카드를 섞는다. 칩 하나가 한 달 생활비인 자리.',
      greet: '검은 장갑 자리에 오신 것을 환영합니다. 평판이 닿는 분만 앉을 수 있는 테이블입니다.' }
  ];
  /* ================= 5대 마을 승부장 =================
     별빛(뒷골목 지하) · 항구(선원 선실) · 온천(다다미 다락) · 사막(벨벳 천막) · 하늘(수정 살롱)
     모두 게임 재화(G)·칩만 사용하고 현금·환전은 없다. */
  var DEN_HALLS = {
    byeolbit: {
      key: 'byeolbit', n: '사설 도박장', ico: '🎴', kicker: '별빛 왕도 · 뒷골목 지하',
      hero: 'bg_den.webp', hero2: '', sub: '간판 없는 문 아래, 촛불과 초록 펠트 테이블 세 개.',
      host: { n: '주인 · 야간 바텐더', img: 'npc_barkeep.webp' },
      hostFirst: '처음 오셨군요. 여긴 블랙잭, 포커, 바카라 세 가지만 합니다. 먼저 교환소에서 칩을 바꿔 오세요.',
      hostAgain: '어서 오세요, {tier}님. 오늘은 어느 테이블에 앉으시겠습니까?',
      felt: '#1d4a34', lamp: 'rgba(255,196,110,0.5)',
      gambler: { id: 'silas', n: '정보꾼 실라스', img: 'npc_informant.webp', line: '“여기선 표정이 곧 패다. …네 얼굴, 아직 읽힌다.”' }
    },
    port: {
      key: 'port', n: '선원 선실 승부장', ico: '⚓', kicker: '푸른 항구 · 선술집 뒷문 너머',
      hero: '', hero2: 'bg.den_port', sub: '삐걱이는 선실, 등유 램프, 파도 소리. 선원들이 주사위와 카드를 펼친다.',
      host: { n: '선실의 주인 · 선술집 바텐더', img: 'npc_barkeep.webp' },
      hostFirst: '육지에선 못 하는 판이야. 여긴 배 위라서, 이긴 놈이 돛을 잡지.',
      hostAgain: '또 왔나, {tier}. 오늘 파도는 잔잔해. 판은 글쎄.',
      felt: '#1b3a4a', lamp: 'rgba(255,206,130,0.42)',
      gambler: { id: 'gambler_port', n: '늙은 선원 도일', img: '', img2: 'misc.npc_gambler_port', line: '“바다는 거짓말을 안 해. 사람만 하지.”' }
    },
    onsen: {
      key: 'onsen', n: '다다미 비밀 승부방', ico: '♨️', kicker: '안개 온천 · 료칸 다락',
      hero: '', hero2: 'bg.den_onsen', sub: '대나무 벽, 종이 문 너머 증기, 낮은 탁자 위의 룬 카드.',
      host: { n: '다락 주인 · 료칸 여관 주인', img: 'npc_innkeeper.webp' },
      hostFirst: '온천은 몸을 데우고, 여기선 머리를 데우지. 천천히 앉게.',
      hostAgain: '물은 아직 따뜻하네. {tier}의 손도 식지 않았고.',
      felt: '#2d3b2a', lamp: 'rgba(200,240,200,0.36)',
      gambler: { id: 'gambler_onsen', n: '다락 노인 무라', img: '', img2: 'misc.npc_gambler_onsen', line: '“카드는 김처럼 흐른다. 잡으려 하면 사라지지.”' }
    },
    desert: {
      key: 'desert', n: '벨벳 천막 라운지', ico: '🐪', kicker: '황금 사막 · 천막 시장 안쪽',
      hero: '', hero2: 'bg.den_desert', sub: '붉은 벨벳 쿠션, 놋 촛대, 융단 위에 놓인 주사위.',
      host: { n: '천막의 여주인 · 향신료 상인', img: '', img2: 'misc.npc_desert_merchant' },
      hostFirst: '사막에서는 물보다 소문이 비싸지. 여기 앉으면 둘 다 걸게 되는 거야.',
      hostAgain: '{tier}, 오늘은 어느 쪽에 걸겠어? 태양인가, 그림자인가.',
      felt: '#4a2436', lamp: 'rgba(255,180,120,0.44)',
      gambler: { id: 'gambler_desert', n: '라시드', img: '', img2: 'misc.npc_gambler_desert', line: '“주사위는 정직해. 굴리는 손이 문제지.”' }
    },
    sky: {
      key: 'sky', n: '별빛 수정 살롱', ico: '💎', kicker: '하늘 마을 · 에델의 저택',
      hero: '', hero2: 'bg.den_sky', sub: '유리 바닥 아래로 구름, 수정 샹들리에, 은빛 카드.',
      host: { n: '살롱 집사', img: 'npc_steward.webp' },
      hostFirst: '구름 위에서는 발밑이 없지. 그래서 판이 더 정직하게 보여.',
      hostAgain: '{tier}, 별이 좋은 밤입니다. 한 판 어떻습니까.',
      felt: '#2a3358', lamp: 'rgba(190,230,255,0.42)',
      gambler: { id: 'gambler_sky', n: '세베르', img: '', img2: 'misc.npc_gambler_sky', line: '“나는 이기는 법보다, 언제 그만둘지를 먼저 배웠습니다.”' }
    }
  };
  var HALL_TIERS = {
    port: [
      { n: '갑판 자리 · 소액', min: 10, max: 120, chips: [10, 25, 50, 120], repGain: 1, bluff: 0.24,
        dealer: { n: '키잡이 딜러', img: 'npc_sailor.webp' }, gamblers: [{ n: '늙은 선원', img: '', img2: 'misc.npc_gambler_port' }, { n: '항해사', img: 'npc_sailor.webp' }],
        mood: '닻줄이 삐걱일 때마다 카드가 미끄러진다.', greet: '앉아. 배는 이미 떠났어.' },
      { n: '선실 자리 · 중액', min: 50, max: 600, chips: [50, 100, 250, 600], repGain: 2, bluff: 0.36,
        dealer: { n: '일등항해사 딜러', img: 'npc_captain.webp' }, gamblers: [{ n: '선장', img: 'npc_captain.webp' }, { n: '무역상', img: 'npc_merchant.webp' }],
        mood: '램프가 흔들리면 그림자가 길어진다. 바다가 판을 엿보는 것 같다.', greet: '여기서 이기면 상륙해서도 통할 거야.' },
      { n: '선장실 자리 · 고액', min: 200, max: 2400, chips: [200, 500, 1200, 2400], repGain: 4, bluff: 0.48, reqRep: 30,
        dealer: { n: '안대의 딜러', img: 'npc_informant.webp' }, gamblers: [{ n: '가면 선주', img: 'npc_prince.webp' }, { n: '늙은 선원', img: '', img2: 'misc.npc_gambler_port' }],
        mood: '선장실 문은 잠겨 있다. 한 판에 배 한 척이 오간다는 소문.', greet: '목숨은 걸지 않네. 대신 이름을 걸지.' }
    ],
    onsen: [
      { n: '다다미 낮은 상 · 소액', min: 10, max: 120, chips: [10, 25, 50, 120], repGain: 1, bluff: 0.22,
        dealer: { n: '료칸 주인', img: 'npc_innkeeper.webp' }, gamblers: [{ n: '다락 노인', img: '', img2: 'misc.npc_gambler_onsen' }, { n: '찻집 주인', img: 'npc_tealady.webp' }],
        mood: '김이 오르는 차와 함께 카드가 놓인다.', greet: '따뜻할 때 앉게. 손이 굳으면 패가 굳어.' },
      { n: '증기 방 · 중액', min: 50, max: 600, chips: [50, 100, 250, 600], repGain: 2, bluff: 0.34,
        dealer: { n: '온천지기', img: 'npc_bathkeeper.webp' }, gamblers: [{ n: '약초상', img: 'npc_herbalist.webp' }, { n: '다락 노인', img: '', img2: 'misc.npc_gambler_onsen' }],
        mood: '종이 문 너머로 물소리. 누가 들어오는지 아무도 신경 쓰지 않는다.', greet: '물에 들기 전에 한 판, 나올 때 한 판. 그게 순서지.' },
      { n: '비밀 족보방 · 고액', min: 200, max: 2400, chips: [200, 500, 1200, 2400], repGain: 4, bluff: 0.46, reqRep: 30,
        dealer: { n: '가면 객주', img: 'npc_prince.webp' }, gamblers: [{ n: '다락 노인', img: '', img2: 'misc.npc_gambler_onsen' }, { n: '사서', img: 'npc_librarian.webp' }],
        mood: '벽장 안쪽, 족보가 적힌 두루마리가 쌓여 있다.', greet: '여기 적힌 이름은 밖으로 나가지 않네.' }
    ],
    desert: [
      { n: '쿠션 자리 · 소액', min: 10, max: 120, chips: [10, 25, 50, 120], repGain: 1, bluff: 0.26,
        dealer: { n: '천막 딜러', img: 'npc_merchant.webp' }, gamblers: [{ n: '라시드', img: '', img2: 'misc.npc_gambler_desert' }, { n: '향신료 상인', img: '', img2: 'misc.npc_desert_merchant' }],
        mood: '쿠션에 앉으면 모래 냄새와 향신료 냄새가 섞인다.', greet: '편히 앉아. 사막은 서두르는 사람을 싫어해.' },
      { n: '융단 자리 · 중액', min: 50, max: 600, chips: [50, 100, 250, 600], repGain: 2, bluff: 0.36,
        dealer: { n: '카라반 주인', img: 'npc_merchant.webp' }, gamblers: [{ n: '유적지기', img: '', img2: 'misc.npc_desert_keeper' }, { n: '라시드', img: '', img2: 'misc.npc_gambler_desert' }],
        mood: '융단 무늬가 카드처럼 펼쳐진다. 촛불이 금빛으로 흔들린다.', greet: '이 자리에서는 약속보다 주사위가 먼저야.' },
      { n: '벨벳 안쪽 · 고액', min: 200, max: 2400, chips: [200, 500, 1200, 2400], repGain: 4, bluff: 0.5, reqRep: 30,
        dealer: { n: '가면 대상', img: 'npc_prince.webp' }, gamblers: [{ n: '라시드', img: '', img2: 'misc.npc_gambler_desert' }, { n: '밤의 상인', img: 'npc_merchant.webp' }],
        mood: '천막이 겹겹이 드리워 바깥소리가 없다. 판만 남았다.', greet: '여기서 잃는 것은 금화가 아니라 이름이지.' }
    ],
    sky: [
      { n: '유리 테이블 · 소액', min: 10, max: 120, chips: [10, 25, 50, 120], repGain: 1, bluff: 0.24,
        dealer: { n: '살롱 집사', img: 'npc_steward.webp' }, gamblers: [{ n: '세베르', img: '', img2: 'misc.npc_gambler_sky' }, { n: '별지기', img: '', img2: 'misc.npc_sky_stargazer' }],
        mood: '유리 아래로 구름이 흐른다. 카드가 떠 있는 것 같다.', greet: '발밑은 없지만, 접시는 있습니다. 편히 앉으세요.' },
      { n: '수정 방 · 중액', min: 50, max: 600, chips: [50, 100, 250, 600], repGain: 2, bluff: 0.38,
        dealer: { n: '수정 딜러', img: 'npc_mage.webp' }, gamblers: [{ n: '세베르', img: '', img2: 'misc.npc_gambler_sky' }, { n: '왕자', img: 'npc_prince.webp' }],
        mood: '샹들리에 빛이 카드 위에서 잘게 부서진다.', greet: '별이 좋은 밤입니다. 판도 좋겠군요.' },
      { n: '별빛 전당 · 고액', min: 200, max: 2400, chips: [200, 500, 1200, 2400], repGain: 4, bluff: 0.5, reqRep: 30,
        dealer: { n: '가면 살롱주', img: 'npc_prince.webp' }, gamblers: [{ n: '세베르', img: '', img2: 'misc.npc_gambler_sky' }, { n: '가면 귀족', img: 'npc_noble.webp' }],
        mood: '하늘 위에서 가장 조용한 방. 칩 소리만 별처럼 떨어진다.', greet: '여기선 목소리를 낮추지요. 별이 듣고 있으니까.' }
    ]
  };
  function hallOf(key) { return DEN_HALLS[key] || DEN_HALLS.byeolbit; }
  function hallNow() { return hallOf((DEN && DEN.hall) || 'byeolbit'); }
  function hallTables() {
    var k = (DEN && DEN.hall) || 'byeolbit';
    if (k === 'byeolbit') return DEN_TABLES;
    return HALL_TIERS[k] || DEN_TABLES;
  }
  function denImg(e) {
    if (!e) return '';
    if (e.img2) { try { var u = RG_A2.uri(e.img2); if (u) return u; } catch (x) {} }
    if (e.img) {
      var a = '';
      try { a = RG.A(e.img) || ''; } catch (x2) {}
      if (a && a.indexOf('data:') === 0) return a;
      var key = String(e.img).split('/').pop().split('.webp').join('').split('?')[0];
      try { if (window.RG_PIXIMG && RG_PIXIMG.misc && RG_PIXIMG.misc[key]) return RG_PIXIMG.misc[key]; } catch (x4) {}
      try { var u2 = RG_A2.uri('misc.' + key); if (u2) return u2; } catch (x3) {}
      if (a) return a;
    }
    return '';
  }
  var DEN_TIERS = [
    { at: 0, n: '낯선 손님' }, { at: 15, n: '단골' }, { at: 30, n: '카드꾼' },
    { at: 60, n: '테이블의 귀빈' }, { at: 110, n: '전설의 승부사' }
  ];
  var DEN_SUITS = [
    { id: 'sword', ico: '⚔️', n: '검', red: false },
    { id: 'cup', ico: '🍷', n: '잔', red: true },
    { id: 'coin', ico: '🪙', n: '동전', red: true },
    { id: 'wand', ico: '🪄', n: '지팡이', red: false }
  ];
  var DEN_RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
  var DEN_RUNES = ['ᚠ', 'ᚢ', 'ᚦ', 'ᚨ', 'ᚱ', 'ᚲ', 'ᚷ', 'ᚹ', 'ᚺ', 'ᚾ', 'ᛁ', 'ᛃ', 'ᛇ'];
  var DEN = null;
  var denTimers = [];
  function denTimer(ms, fn) { var id = setTimeout(fn, ms); denTimers.push(id); return id; }
  function denClearTimers() { denTimers.forEach(function (id) { clearTimeout(id); }); denTimers = []; }
  function denState() { var v = ensureVillage(); return v ? v.den : null; }
  function denTier(rep) {
    var t = DEN_TIERS[0];
    DEN_TIERS.forEach(function (x) { if (rep >= x.at) t = x; });
    return t;
  }
  function denNextTier(rep) {
    for (var i = 0; i < DEN_TIERS.length; i++) if (rep < DEN_TIERS[i].at) return DEN_TIERS[i];
    return null;
  }
  function denSurrenderRate() { var r = denState().rep; return r >= 60 ? 0.6 : (r >= 15 ? 0.55 : 0.5); }
  function denBjRate() { return denState().rep >= 110 ? 2 : 1.5; }
  function denDeck() {
    var deck = [];
    DEN_SUITS.forEach(function (s) {
      DEN_RANKS.forEach(function (r, i) {
        deck.push({ suit: s, rank: r, rune: DEN_RUNES[i], idx: i,
          val: r === 'A' ? 11 : (i >= 10 ? 10 : i + 1),
          pval: r === 'A' ? 14 : i + 1,
          bval: i >= 10 ? 0 : (r === 'A' ? 1 : i + 1),
          ace: r === 'A', face: i >= 10 });
      });
    });
    for (var i = deck.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var tmp = deck[i]; deck[i] = deck[j]; deck[j] = tmp;
    }
    return deck;
  }
  function denCardHTML(c, hidden) {
    if (hidden) return '<div class="bj-card back"><span class="bc-suit">ᛟ</span></div>';
    var rankName = c.rank === 'J' ? '시종' : (c.rank === 'Q' ? '기사' : (c.rank === 'K' ? '왕' : (c.rank === 'A' ? '에이스' : '')));
    return '<div class="bj-card' + (c.suit.red ? ' red' : '') + (c.face ? ' face' : '') + '">' +
      '<span class="bc-rank">' + c.rank + '</span><span class="bc-suit-sm">' + c.suit.ico + '</span>' +
      '<span class="bc-suit">' + (c.face ? c.rune : c.suit.ico) + '</span>' +
      '<span class="bc-name">' + c.suit.n + (rankName ? ' ' + rankName : '') + '</span>' +
      '<span class="bc-rune">' + c.rune + '</span></div>';
  }
  function denBjTotal(hand) {
    var sum = 0, aces = 0;
    hand.forEach(function (c) { sum += c.val; if (c.ace) aces++; });
    while (sum > 21 && aces > 0) { sum -= 10; aces--; }
    return { total: sum, soft: aces > 0 && sum <= 21, bust: sum > 21, bj: hand.length === 2 && sum === 21 };
  }
  /* 포커 족보 판정: 0 하이카드 ~ 9 로열 스트레이트 플러시 */
  var POKER_NAMES = ['하이카드', '원페어', '투페어', '트리플', '스트레이트', '플러시',
    '풀하우스', '포카드', '스트레이트 플러시', '로열 스트레이트 플러시'];
  function pokerEval(hand) {
    var vals = hand.map(function (c) { return c.pval; }).sort(function (a, b) { return b - a; });
    var flush = hand.every(function (c) { return c.suit.id === hand[0].suit.id; });
    var uniq = [];
    vals.forEach(function (v) { if (uniq.indexOf(v) < 0) uniq.push(v); });
    var straightHigh = 0;
    if (uniq.length === 5) {
      if (uniq[0] - uniq[4] === 4) straightHigh = uniq[0];
      else if (uniq.join(',') === '14,5,4,3,2') straightHigh = 5;
    }
    var counts = {};
    vals.forEach(function (v) { counts[v] = (counts[v] || 0) + 1; });
    var groups = Object.keys(counts).map(function (k) { return { v: +k, n: counts[k] }; })
      .sort(function (a, b) { return b.n - a.n || b.v - a.v; });
    var cat, tie;
    if (straightHigh && flush) { cat = straightHigh === 14 ? 9 : 8; tie = [straightHigh]; }
    else if (groups[0].n === 4) { cat = 7; tie = [groups[0].v, groups[1].v]; }
    else if (groups[0].n === 3 && groups[1].n === 2) { cat = 6; tie = [groups[0].v, groups[1].v]; }
    else if (flush) { cat = 5; tie = vals.slice(); }
    else if (straightHigh) { cat = 4; tie = [straightHigh]; }
    else if (groups[0].n === 3) { cat = 3; tie = groups.map(function (g) { return g.v; }); }
    else if (groups[0].n === 2 && groups[1].n === 2) { cat = 2; tie = groups.map(function (g) { return g.v; }); }
    else if (groups[0].n === 2) { cat = 1; tie = groups.map(function (g) { return g.v; }); }
    else { cat = 0; tie = vals.slice(); }
    var score = cat;
    tie.forEach(function (v, i) { score += v / Math.pow(20, i + 1); });
    return { cat: cat, name: POKER_NAMES[cat], tie: tie, score: score,
      strength: clamp(cat / 6 + (tie[0] || 0) / 90, 0, 1) };
  }
  function pokerCompare(a, b) {
    if (a.cat !== b.cat) return a.cat - b.cat;
    for (var i = 0; i < Math.max(a.tie.length, b.tie.length); i++) {
      var d = (a.tie[i] || 0) - (b.tie[i] || 0);
      if (d) return d;
    }
    return 0;
  }
  /* 바카라: 합 % 10, 세 번째 카드 규칙 */
  function bacTotal(hand) {
    return hand.reduce(function (a, c) { return a + c.bval; }, 0) % 10;
  }
  function bacBankerDraws(bTotal, playerThird) {
    if (playerThird === null || playerThird === undefined) return bTotal <= 5;
    if (bTotal <= 2) return true;
    if (bTotal === 3) return playerThird !== 8;
    if (bTotal === 4) return playerThird >= 2 && playerThird <= 7;
    if (bTotal === 5) return playerThird >= 4 && playerThird <= 7;
    if (bTotal === 6) return playerThird === 6 || playerThird === 7;
    return false;
  }

  function denLayer() {
    var el = $('denLayer');
    if (!el) {
      el = document.createElement('div');
      el.id = 'denLayer';
      el.className = 'den-layer';
      el.hidden = true;
      el.innerHTML = '<div class="den-wrap" id="denWrap" role="dialog" aria-modal="true" aria-label="사설 도박장"></div>';
      document.body.appendChild(el);
    }
    return el;
  }
  function openDen(hall) {
    if (!RG.S || RG.S.ended) return;
    var hk = (typeof hall === 'string' && DEN_HALLS[hall]) ? hall : ((window.RG_TOWN && RG_TOWN.id && RG_TOWN.id() !== 'byeolbit') ? RG_TOWN.id() : 'byeolbit');
    if (hk === 'byeolbit' && !nightUnlocked()) {
      RG.toast('🔒 굳게 닫힌 지하 문입니다. 밤 마을이 열리는 15세부터, 또는 무사수행 탐험을 많이 하면 들어갈 수 있습니다');
      return;
    }
    var dn = denState();
    var first = !dn.visited || !dn.halls || !dn.halls[hk];
    dn.visited = true;
    if (!dn.halls) dn.halls = {};
    dn.halls[hk] = 1;
    if (!dn.union) dn.union = { tries: 0, won: 0, best: 0 };
    denClearTimers();
    DEN = { view: 'lobby', game: (DEN && DEN.game) || 'bj', table: null, phase: 'bet', bet: 0, hall: hk };
    try { RG.closeSheet(); } catch (e) {}
    denLayer().hidden = false;
    denCss();
    renderDenLobby(first);
    try { if (RG.bgmScene) RG.bgmScene(RG_AUDIO && RG_AUDIO.hasScene && RG_AUDIO.hasScene('den') ? 'den' : 'night'); } catch (e) {}
    RG.save();
  }
  function denCss() {
    if (document.getElementById('denHallCss')) return;
    var st = document.createElement('style');
    st.id = 'denHallCss';
    st.textContent =
      '.den-wrap.hall-port .den-hero{box-shadow:inset 0 0 90px rgba(20,70,110,.6)}' +
      '.den-wrap.hall-onsen .den-hero{box-shadow:inset 0 0 90px rgba(60,120,90,.55)}' +
      '.den-wrap.hall-desert .den-hero{box-shadow:inset 0 0 90px rgba(150,60,40,.6)}' +
      '.den-wrap.hall-sky .den-hero{box-shadow:inset 0 0 90px rgba(90,120,200,.6)}' +
      '.den-hall-tag{display:inline-block;margin-top:4px;padding:2px 8px;border-radius:999px;font:700 10px "Pretendard",sans-serif;' +
      'border:1px solid rgba(255,220,160,.45);background:rgba(255,214,140,.14);color:#ffe9bc}' +
      '.den-gambler{display:flex;gap:10px;align-items:center;margin-top:10px;padding:10px;border-radius:12px;' +
      'border:1px solid rgba(201,162,83,.32);background:linear-gradient(180deg,rgba(40,28,54,.8),rgba(22,16,32,.9))}' +
      '.den-gambler img{width:54px;height:70px;object-fit:contain;image-rendering:pixelated;border-radius:8px;background:rgba(0,0,0,.25)}' +
      '.den-gambler .dg-tx{flex:1;min-width:0}' +
      '.den-gambler b{display:block;font:700 13px "Pretendard",sans-serif;color:#ffe9bc}' +
      '.den-gambler span{display:block;font:500 11.5px/1.5 "Pretendard",sans-serif;color:#c9bbd6;margin-top:2px}' +
      '.den-union{margin-top:12px;padding:12px;border-radius:14px;border:1px solid rgba(240,200,120,.5);' +
      'background:radial-gradient(120% 120% at 20% 0%,rgba(120,70,40,.55),rgba(26,18,36,.92))}' +
      '.den-union h3{margin:0 0 4px;font:700 14px "Pretendard",sans-serif;color:#ffe1a8}' +
      '.den-union p{margin:0 0 8px;font:500 11.5px/1.55 "Pretendard",sans-serif;color:#e0cfb6}' +
      '.union-hero{position:relative;border-radius:12px;overflow:hidden;border:1px solid rgba(240,200,120,.4);margin-bottom:10px}' +
      '.union-hero img{display:block;width:100%;height:auto}' +
      '.union-hero .uh-k{position:absolute;left:10px;bottom:8px;font:700 11px "Pretendard",sans-serif;color:#ffe9bc;text-shadow:0 2px 6px rgba(0,0,0,.8)}' +
      '.union-foes{display:grid;grid-template-columns:repeat(5,1fr);gap:5px;margin:8px 0}' +
      '.union-foe{border:1px solid rgba(201,162,83,.3);border-radius:9px;padding:4px;text-align:center;background:rgba(255,255,255,.03)}' +
      '.union-foe img{width:100%;height:56px;object-fit:contain;image-rendering:pixelated}' +
      '.union-foe small{display:block;font:600 9px "Pretendard",sans-serif;color:#d8c7a4;margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;letter-spacing:-.2px}' +
      '.union-foes{grid-auto-rows:1fr}' +
      '.union-foe.done{border-color:#8fe08a;background:rgba(120,220,140,.10)}' +
      '.union-foe.cur{border-color:#ffe6a8;background:rgba(255,230,168,.14)}' +
      '.union-hand{display:flex;gap:5px;justify-content:center;min-height:86px;align-items:center;flex-wrap:wrap}' +
      '.union-note{font:600 12px "Pretendard",sans-serif;color:#e8d7bb;text-align:center;margin:6px 0}' +
      '.union-acts{display:grid;grid-template-columns:1fr 1fr;gap:7px;margin-top:6px}' +
      '.union-acts .den-big{font-size:13px}';
    document.head.appendChild(st);
  }
  function denActiveHand() {
    return DEN && DEN.view === 'table' && DEN.phase !== 'bet' && DEN.phase !== 'settled';
  }
  function closeDen() {
    if (denActiveHand()) {
      if (DEN.game === 'baccarat') { RG.toast('판이 끝나기 전에는 자리를 뜰 수 없습니다'); return; }
      denForfeit();
    }
    denClearTimers();
    var el = $('denLayer');
    if (el) el.hidden = true;
    DEN = null;
    try { RG.save(); RG.renderAll(); } catch (e) {}
    if (townSession) { showTown(); refreshTownInfo(); }
    else RG.toast('뒷골목으로 나왔습니다');
  }
  function denForfeit() {
    var dn = denState(), t = DEN.table;
    if (DEN.game === 'bj') {
      var back = Math.floor(DEN.bet * denSurrenderRate());
      dn.chips += back;
      denRecord('bj', 'lose', DEN.bet, back, t.repGain);
      RG.toast('항복 처리 · 베팅 칩 ' + num(back) + '개를 돌려받았습니다');
    } else if (DEN.game === 'poker') {
      denRecord('poker', 'lose', DEN.paid, 0, t.repGain);
      RG.toast('폴드 처리 · 판돈은 상대의 몫이 됐습니다');
    }
    DEN.phase = 'settled';
    RG.save(); RG.renderAll();
  }
  /* 승패 기록 · 연승 · 평판 공통 정산 (칩 지급은 호출 쪽에서) */
  function denRecord(game, outcome, totalBet, payout, repGain) {
    var dn = denState();
    var beforeTier = denTier(dn.rep).n;
    dn.hands++;
    var g = dn.games[game];
    g.hands++;
    if (outcome === 'win') {
      dn.wins++; g.wins++;
      dn.streak++;
      if (dn.streak > dn.bestStreak) dn.bestStreak = dn.streak;
    } else if (outcome === 'lose') {
      dn.losses++; g.losses++;
      dn.streak = 0;
    } else {
      dn.pushes++; g.pushes++;
    }
    var net = payout - totalBet;
    dn.net += net;
    if (net > dn.biggestWin) dn.biggestWin = net;
    dn.rep += repGain + (outcome === 'win' ? repGain : 0) + (dn.streak > 0 && dn.streak % 5 === 0 ? 5 : 0);
    var afterTier = denTier(dn.rep).n;
    if (afterTier !== beforeTier) {
      denTimer(600, function () { RG.toast('🎲 도박장 평판 상승! 이제 「' + afterTier + '」입니다'); });
    }
    return net;
  }
  function denCrowdLine(outcome) {
    var lines = {
      win: ['“오, 손이 빠르네!” 옆자리에서 감탄이 터졌다.', '칩이 쓸려 오는 소리에 테이블이 술렁였다.', '“오늘 운이 붙었구먼.” 노파가 고개를 끄덕였다.'],
      lose: ['“아이고…” 옆자리에서 짧은 탄식이 새어 나왔다.', '딜러가 말없이 칩을 거둬 갔다.', '“다음 판이 있지.” 누군가 낮게 중얼거렸다.'],
      push: ['“비겼네, 비겼어.” 테이블이 김빠진 웃음을 흘렸다.', '칩이 그대로 돌아왔다. 숨을 고를 시간이다.'],
      bj: ['“블랙잭!” 테이블 전체가 들썩였다.', '검은 장갑 딜러조차 눈썹을 올렸다.']
    };
    var pool = lines[outcome] || lines.push;
    return pool[Math.floor(Math.random() * pool.length)];
  }
  function denStatsHTML() {
    var dn = denState(), tier = denTier(dn.rep), next = denNextTier(dn.rep);
    var pct = next ? clamp(Math.round((dn.rep - tier.at) / (next.at - tier.at) * 100), 0, 100) : 100;
    var h = '<div class="den-stats">' +
      '<div class="den-stat"><small>보유 칩</small><b>🪙 ' + num(dn.chips) + '</b></div>' +
      '<div class="den-stat"><small>소지금</small><b>' + num(RG.S.gold) + 'G</b></div>' +
      '<div class="den-stat"><small>현재 연승</small><b>' + (dn.streak >= 2 ? '🔥 ' : '') + dn.streak + '연승</b></div>' +
      '<div class="den-stat"><small>최고 연승</small><b>' + dn.bestStreak + '연승</b></div></div>';
    h += '<div class="den-panel"><h3>🎲 도박장 평판 · ' + tier.n + ' <span style="font-size:12px;color:#e8c98a">(' + dn.rep + ')</span></h3>' +
      '<div class="den-repbar"><b style="width:' + pct + '%"></b></div>' +
      '<div class="den-rep-note">' + (next ? '다음 단계 「' + next.n + '」까지 평판 ' + (next.at - dn.rep) + ' 남음 · ' : '최고 단계에 올랐습니다 · ') +
      '단골(15)부터 항복 반환 55%, 카드꾼(30)부터 고액 테이블 해금, 귀빈(60)부터 항복 반환 60%, 전설의 승부사(110)부터 블랙잭 배당 2:1</div></div>';
    return h;
  }
  function denExchangeHTML() {
    var dn = denState();
    return '<div class="den-panel"><h3>🪙 칩 교환소</h3>' +
      '<p class="dp-sub">게임 돈 <b>1G = 칩 1개</b>로 바꿉니다. 칩은 언제든 다시 G로 환전할 수 있고, 남은 칩은 다음에 와도 그대로 보관됩니다. 실제 돈은 들어가지 않습니다.</p>' +
      '<div class="den-btnrow">' + [100, 500, 1000].map(function (v) {
        return '<button data-den-buy="' + v + '"' + (RG.S.gold < v ? ' disabled' : '') + '>칩 +' + num(v) + '<small>' + num(v) + 'G 지불</small></button>';
      }).join('') + '</div>' +
      '<div class="den-btnrow">' + [100, 500].map(function (v) {
        return '<button data-den-cash="' + v + '"' + (dn.chips < v ? ' disabled' : '') + '>칩 ' + num(v) + ' 환전<small>+' + num(v) + 'G</small></button>';
      }).join('') +
      '<button data-den-cash="all"' + (dn.chips <= 0 ? ' disabled' : '') + '>전부 환전<small>+' + num(dn.chips) + 'G</small></button></div></div>';
  }
  function bindDenExchange(rerender) {
    Array.prototype.forEach.call(document.querySelectorAll('[data-den-buy]'), function (btn) {
      btn.addEventListener('click', function () {
        var v = +btn.getAttribute('data-den-buy'), dn = denState();
        if (RG.S.gold < v) { RG.toast('소지금이 부족합니다'); return; }
        RG.S.gold -= v; dn.chips += v;
        if (RG.sfx) RG.sfx.coin();
        RG.toast('🪙 칩 ' + num(v) + '개 교환 · 보유 칩 ' + num(dn.chips) + '개 · 남은 돈 ' + num(RG.S.gold) + 'G');
        RG.save(); RG.renderAll(); rerender();
      });
    });
    Array.prototype.forEach.call(document.querySelectorAll('[data-den-cash]'), function (btn) {
      btn.addEventListener('click', function () {
        var dn = denState();
        var v = btn.getAttribute('data-den-cash') === 'all' ? dn.chips : +btn.getAttribute('data-den-cash');
        if (v <= 0 || dn.chips < v) { RG.toast('환전할 칩이 부족합니다'); return; }
        dn.chips -= v; RG.S.gold += v;
        if (RG.sfx) RG.sfx.coin();
        RG.toast('🪙 칩 ' + num(v) + '개 환전 · +' + num(v) + 'G · 남은 돈 ' + num(RG.S.gold) + 'G');
        RG.save(); RG.renderAll(); rerender();
      });
    });
  }
  function denRecordsHTML() {
    var dn = denState();
    var rate = dn.hands ? Math.round(dn.wins / dn.hands * 100) : 0;
    var h = '<div class="den-panel"><h3>🏆 도박장 기록</h3><div class="den-records">' +
      '<div class="den-rec"><small>총 판수</small><b>' + num(dn.hands) + '판</b></div>' +
      '<div class="den-rec"><small>승 / 패 / 무</small><b>' + dn.wins + ' / ' + dn.losses + ' / ' + dn.pushes + '</b></div>' +
      '<div class="den-rec"><small>승률</small><b>' + rate + '%</b></div>' +
      '<div class="den-rec"><small>블랙잭</small><b>' + dn.bjs + '회</b></div>' +
      '<div class="den-rec"><small>현재 연승</small><b>' + dn.streak + '연승</b></div>' +
      '<div class="den-rec"><small>최고 연승</small><b>' + dn.bestStreak + '연승</b></div>' +
      '<div class="den-rec"><small>최대 한 판 수익</small><b class="pos">+' + num(dn.biggestWin) + '</b></div>' +
      '<div class="den-rec"><small>누적 순손익</small><b class="' + (dn.net > 0 ? 'pos' : (dn.net < 0 ? 'neg' : '')) + '">' +
      (dn.net > 0 ? '+' : '') + num(dn.net) + '칩</b></div></div>';
    h += '<p class="dp-sub" style="margin:10px 0 0">' + Object.keys(DEN_GAMES).map(function (k) {
      var g = dn.games[k];
      return DEN_GAMES[k].ico + ' ' + DEN_GAMES[k].n + ' <b>' + g.hands + '판 ' + g.wins + '승</b>';
    }).join(' · ') + '</p></div>';
    return h;
  }
  function renderDenLobby(first) {
    DEN.view = 'lobby'; DEN.table = null; DEN.phase = 'bet';
    var dn0 = denState(); if (dn0 && !dn0.visited) { dn0.visited = true; RG.save(); }
    var dn = denState(), game = DEN_GAMES[DEN.game], H = hallNow();
    var wrapEl = $('denWrap');
    if (wrapEl) wrapEl.className = 'den-wrap hall-' + H.key;
    var heroSrc = H.hero2 ? uri2(H.hero2) : RG.A(H.hero);
    var h = '<div class="den-hero"><img src="' + heroSrc + '" alt="' + esc(H.n) + ' 내부">' +
      '<div class="den-hero-txt"><div class="dh-k">' + esc(H.kicker) + '</div>' +
      '<h2>' + H.ico + ' ' + esc(H.n) + '</h2>' +
      '<p>' + esc(H.sub) + '<br>블랙잭 · 포커 · 바카라 — 승부는 게임 돈(G)과 칩으로만. <span class="den-hall-tag">현금·환전 없음</span></p></div></div>';
    h += '<div class="den-host"><img src="' + denImg(H.host) + '" alt="' + esc(H.host.n) + '">' +
      '<div><b>' + esc(H.host.n) + '</b><span>“' + esc(first ? H.hostFirst : H.hostAgain.replace('{tier}', denTier(dn.rep).n)) + '”</span></div></div>';
    /* 이 마을의 꾼 */
    h += '<div class="den-gambler"><img src="' + denImg(H.gambler) + '" alt="' + esc(H.gambler.n) + '">' +
      '<div class="dg-tx"><b>' + esc(H.gambler.n) + ' · 이 마을의 꾼</b><span>' + esc(H.gambler.line) + '</span></div></div>';
    h += denStatsHTML();
    h += denExchangeHTML();
    h += '<div class="den-panel"><h3>🎲 게임 고르기</h3><div class="den-gametabs">' +
      Object.keys(DEN_GAMES).map(function (k) {
        var g = DEN_GAMES[k];
        return '<button data-den-game="' + k + '" class="' + (DEN.game === k ? 'on' : '') + '">' +
          g.ico + ' ' + g.n + '<small>' + dn.games[k].hands + '판 · ' + dn.games[k].wins + '승</small></button>';
      }).join('') + '</div><p class="dp-sub" style="margin:9px 0 0">' + game.desc + '</p></div>';
    h += '<div class="den-tables">' + hallTables().map(function (t, ti) {
      var locked = t.reqRep && dn.rep < t.reqRep;
      t = Object.assign({ id: 't' + ti }, t);
      var seats = '<div class="den-seat dealer"><img src="' + denImg(t.dealer) + '" alt="' + esc(t.dealer.n) + '">' +
        '<small>' + esc(t.dealer.n) + '</small></div>' +
        t.gamblers.map(function (g, i) {
          return '<div class="den-seat g' + (i + 1) + '"><img src="' + denImg(g) + '" alt="' + esc(g.n) + '">' +
            '<small>' + esc(g.n) + '</small><span class="den-minicards">🂠🂠</span></div>';
        }).join('') +
        '<span class="den-chipstack c1">🪙🪙🪙</span><span class="den-chipstack c2">🪙🪙</span>';
      return '<div class="den-tcard' + (locked ? ' locked' : '') + '">' +
        '<div class="den-thead"><b>' + t.n + '</b><span>베팅 ' + num(t.min) + ' ~ ' + num(t.max) + '칩</span></div>' +
        '<div class="den-felt">' + seats + '</div>' +
        '<div class="den-tline">' + esc(t.mood) + '<br><b>' + esc(t.dealer.n) + '</b> · “' + esc(t.greet) + '”</div>' +
        '<button class="den-enter" data-den-table="' + t.id + '"' + (locked ? ' disabled' : '') + '>' +
        (locked ? '🔒 평판 ' + t.reqRep + ' (카드꾼)부터 앉을 수 있습니다 · 지금 ' + dn.rep
          : game.ico + ' ' + game.n + ' 테이블에 앉기 (' + num(t.min) + '~' + num(t.max) + '칩)') + '</button></div>';
    }).join('') + '</div>';
    h += denRecordsHTML();
    h += unionPanelHTML();
    h += '<button class="den-leave" id="denLeave">🌙 승부장을 나간다</button>';
    $('denWrap').innerHTML = h;
    $('denLayer').scrollTop = 0;
    bindDenExchange(function () { renderDenLobby(false); });
    Array.prototype.forEach.call(document.querySelectorAll('[data-den-game]'), function (btn) {
      btn.addEventListener('click', function () {
        DEN.game = btn.getAttribute('data-den-game');
        if (RG.sfx) RG.sfx.click();
        renderDenLobby(false);
      });
    });
    Array.prototype.forEach.call(document.querySelectorAll('[data-den-table]'), function (btn) {
      btn.addEventListener('click', function () { enterDenTable(btn.getAttribute('data-den-table')); });
    });
    var ub = $('denUnion');
    if (ub) ub.addEventListener('click', function () { startUnion(); });
    $('denLeave').addEventListener('click', closeDen);
  }
  /* ---- 전설의 승부사 연합 ---- */
  function uri2(k) { try { return RG_A2.uri(k); } catch (e) { return ''; } }
  function unionReady() {
    var dn = denState();
    if (!dn.halls) dn.halls = {};
    var halls = Object.keys(DEN_HALLS).filter(function (k) { return dn.halls[k]; }).length;
    return { ok: dn.rep >= 50 && halls >= 4, halls: halls, rep: dn.rep, fee: 300 };
  }
  function unionPanelHTML(getReady) {
    var dn = denState(), st = unionReady();
    var halls = Object.keys(DEN_HALLS).filter(function (k) { return dn.halls && dn.halls[k]; });
    var h = '<div class="den-union"><h3>🏆 전설의 승부사 연합</h3>';
    h += '<p>다섯 마을의 꾼들이 이름을 걸고 한자리에 모입니다. 평판이 쌓이면 그들이 먼저 당신을 찾아옵니다.<br>' +
      '방문한 승부장 ' + halls.length + '/5 · 평판 ' + dn.rep + '/50 · 참가비 300칩 · 5연전 전승 시 「전설의 승부사」 훈장</p>';
    h += '<div class="union-foes">' + Object.keys(DEN_HALLS).map(function (k) {
      var H = DEN_HALLS[k];
      return '<div class="union-foe' + (dn.halls && dn.halls[k] ? ' done' : '') + '"><img src="' + denImg(H.gambler) + '" alt="">' +
        '<small>' + esc(H.gambler.n) + '</small></div>';
    }).join('') + '</div>';
    h += '<p class="dp-sub" style="margin:4px 0 8px">연승 기록 ' + ((dn.union && dn.union.best) || 0) + '/5 · 도전 ' + ((dn.union && dn.union.tries) || 0) + '회</p>';
    h += '<button class="den-enter" id="denUnion"' + (st.ok ? '' : ' disabled') + '>' +
      (st.ok ? '🎴 연합 배틀에 나간다 (참가비 300칩)' : '🔒 평판 50 · 승부장 4곳 이상이면 열립니다') + '</button></div>';
    return h;
  }
  function startUnion() {
    var dn = denState(), st = unionReady();
    if (!st.ok) { RG.toast('아직 연합이 부르지 않습니다 (평판 50 · 승부장 4곳)'); return; }
    if (dn.chips < 300) { RG.toast('참가비 300칩이 부족합니다 · 교환소에서 칩을 바꿔 오세요'); return; }
    dn.chips -= 300;
    if (!dn.union) dn.union = { tries: 0, won: 0, best: 0 };
    dn.union.tries++;
    DEN.view = 'union';
    DEN.u = { i: 0, wins: 0, phase: 'intro', hand: [], foe: [], deck: denDeck(), line: '', round: null };
    renderUnion();
    RG.save(); RG.renderAll();
  }
  function unionFoes() {
    return ['port', 'onsen', 'desert', 'sky', 'byeolbit'].map(function (k) {
      var H = DEN_HALLS[k];
      return { key: k, n: H.gambler.n, img: denImg(H.gambler), line: String(H.gambler.line).replace(/[“”]/g, ''), skill: k === 'sky' ? 18 : (k === 'desert' ? 17 : (k === 'byeolbit' ? 17 : 16)) };
    });
  }
  function unionDeal() {
    var u = DEN.u, foes = unionFoes();
    u.hand = [u.deck.pop(), u.deck.pop()];
    u.foe = [u.deck.pop(), u.deck.pop()];
    u.phase = 'play';
    u.line = '<b>' + esc(foes[u.i].n) + '</b> · ' + esc(foes[u.i].line);
    renderUnion();
  }
  function unionDraw(who) {
    var u = DEN.u;
    if (who === 'me') u.hand.push(u.deck.pop()); else u.foe.push(u.deck.pop());
  }
  function unionAct(kind) {
    var u = DEN.u, foes = unionFoes(), me = denBjTotal(u.hand), fo = denBjTotal(u.foe);
    if (u.phase !== 'play') return;
    if (kind === 'hit') {
      unionDraw('me');
      me = denBjTotal(u.hand);
      if (me.bust) { u.phase = 'settle'; u.round = 'lose'; u.line = '21을 넘겼습니다. ' + esc(foes[u.i].n) + '이 고개를 저었습니다.'; if (RG.sfx) RG.sfx.hurt(); }
      renderUnion();
      return;
    }
    /* stand → 꾼의 차례 */
    var guard = 0;
    while (denBjTotal(u.foe).total < foes[u.i].skill && guard < 8) { unionDraw('foe'); guard++; }
    fo = denBjTotal(u.foe); me = denBjTotal(u.hand);
    u.phase = 'settle';
    if (fo.bust || me.total > fo.total) { u.round = 'win'; u.wins++; denState().chips += 100; if (RG.sfx) RG.sfx.coin(); }
    else if (me.total === fo.total) u.round = 'push';
    else { u.round = 'lose'; if (RG.sfx) RG.sfx.hurt(); }
    u.line = u.round === 'win' ? '내 패 ' + me.total + ' · 상대 ' + (fo.bust ? '버스트' : fo.total) + ' — 이겼습니다!' :
      (u.round === 'push' ? '내 패 ' + me.total + ' · 상대 ' + fo.total + ' — 비겼습니다.' :
        '내 패 ' + me.total + ' · 상대 ' + (fo.bust ? '버스트' : fo.total) + ' — 졌습니다.');
    renderUnion();
  }
  function unionNext() {
    var u = DEN.u, dn = denState(), foes = unionFoes();
    if (u.round === 'push') { unionDeal(); return; }
    u.i++;
    /* 다섯 꾼과 차례로 겨루고, 3승 이상이면 「전설의 승부사」 */
    if (u.i >= 5) {
      dn.union.best = Math.max(dn.union.best || 0, u.wins);
      var v = ensureVillage();
      if (u.wins >= 3) {
        dn.chips += 1200;
        dn.rep += 40;
        if (!v.flags) v.flags = {};
        v.flags.unionWin = 1;
        dn.union.won = (dn.union.won || 0) + 1;
        dn.union.best = u.wins;
        try { RG_ALBUM && RG_ALBUM.add('🏆', '전설의 승부사 연합', '다섯 마을의 꾼이 한 테이블에 모였다. 마지막 카드가 뒤집히자, 그들은 조용히 자리에서 일어나 나를 똑바로 바라보았다.'); } catch (e) {}
        try { showUnionCG(); } catch (e) {}
        RG.toast('🏆 전설의 승부사 연합 · ' + u.wins + '승! 칩 +1,200 · 평판 +40');
        if (RG.sfx) RG.sfx.fanfare();
      } else {
        dn.rep += 6;
        RG.toast('연합 배틀 ' + u.wins + '승 ' + (5 - u.wins) + '패 · 승리 보상 칩 +' + (u.wins * 100) + ' · 평판 +6');
      }
      DEN.view = 'lobby';
      RG.save(); RG.renderAll();
      renderDenLobby(false);
      return;
    }
    u.phase = 'intro';
    u.line = '<b>' + esc(foes[u.i].n) + '</b>' + JOJ(foes[u.i].n, '이') + ' 테이블 앞에 섰습니다. (' + u.wins + '승 / ' + (u.i - u.wins) + '패)';
    renderUnion();
  }
  function showUnionCG() {
    var uri = '';
    try { uri = RG_A2.uri('bg.den_union'); } catch (e) {}
    if (!uri) { try { if (RG_CG && RG_CG.show) RG_CG.show('harvest', '전설의 승부사'); } catch (e2) {} return; }
    var el = document.createElement('div');
    el.className = 'cg-layer';
    el.innerHTML = '<div class="cg-card"><div class="cg-art"><img src="' + uri + '" alt=""></div>' +
      '<div class="cg-txt"><b>🏆 전설의 승부사</b><p>다섯 마을의 꾼이 한 테이블에 모였다. 마지막 카드가 뒤집히자, 그들은 조용히 자리에서 일어나 나를 똑바로 바라보았다.</p><span>터치하면 닫힙니다</span></div></div>';
    document.body.appendChild(el);
    if (RG_AUDIO) { try { RG_AUDIO.sfx('fanfare'); } catch (e3) {} }
    var close = function () { el.classList.add('out'); setTimeout(function () { try { el.remove(); } catch (e4) {} }, 260); };
    el.addEventListener('click', close);
    setTimeout(function () { if (el.parentNode) close(); }, 12000);
  }
  function curUnionFlag() { try { return (ensureVillage().flags || {}).unionWin; } catch (e) { return 0; } }
  function renderUnion() {
    var u = DEN.u, foes = unionFoes(), dn = denState();
    if (!u) { renderDenLobby(false); return; }
    var wrapEl = $('denWrap');
    if (wrapEl) wrapEl.className = 'den-wrap hall-union';
    var f = foes[Math.min(u.i, 4)];
    var me = denBjTotal(u.hand || []), fo = denBjTotal(u.foe || []);
    var h = '<div class="den-topbar"><button class="den-back" id="denBackU">← 로비</button>' +
      '<div><b>🏆 전설의 승부사 연합</b><span>' + (u.i + 1) + '번째 승부 · ' + u.wins + '승 · 보유 칩 🪙 ' + num(dn.chips) + '</span></div></div>';
    h += '<div class="union-hero"><img src="' + (uri2('bg.den_union') || RG.A('bg_den.webp')) + '" alt="다섯 꾼의 테이블"><span class="uh-k">' + esc(f.n) + ' · ' + esc(f.line).replace(/[“”]/g, '') + '</span></div>';
    h += '<div class="union-foes">' + foes.map(function (x, i) {
      return '<div class="union-foe' + (i < u.i ? ' done' : (i === u.i ? ' cur' : '')) + '"><img src="' + x.img + '" alt="">' +
        '<small>' + esc(x.n) + '</small></div>';
    }).join('') + '</div>';
    h += '<div class="union-note">' + (u.line || '카드를 나눠 드립니다. 21에 가깝게, 넘지 않게.') + '</div>';
    if (u.hand && u.hand.length) {
      h += '<p class="dp-sub" style="margin:6px 0 2px">내 패 · ' + me.total + (me.bust ? ' (버스트)' : (me.bj ? ' 블랙잭!' : '')) + '</p>';
      h += '<div class="union-hand">' + u.hand.map(function (c) { return denCardHTML(c, false); }).join('') + '</div>';
      h += '<p class="dp-sub" style="margin:6px 0 2px">상대 패 · ' + (u.phase === 'play' ? '?' : (fo.bust ? '버스트' : fo.total)) + '</p>';
      h += '<div class="union-hand">' + u.foe.map(function (c, i) { return denCardHTML(c, u.phase === 'play' && i === 1); }).join('') + '</div>';
    }
    if (u.phase === 'intro') {
      h += '<div class="union-acts"><button class="den-big" id="uDeal">🎴 카드를 나눠 받는다</button>' +
        '<button class="den-sub" id="uQuit">자리에서 일어난다</button></div>';
    } else if (u.phase === 'play') {
      h += '<div class="union-acts"><button class="den-big" id="uHit">🂠 한 장 더</button>' +
        '<button class="den-big" id="uStay">✋ 멈춘다</button></div>';
    } else {
      h += '<div class="union-acts"><button class="den-big" id="uNext">' + (u.round === 'push' ? '다시 나눈다' : (u.round === 'win' ? '다음 승부' : '결과 확인')) + '</button>' +
        '<button class="den-sub" id="uQuit">로비로</button></div>';
    }
    $('denWrap').innerHTML = h;
    $('denLayer').scrollTop = 0;
    var b = $('denBackU'); if (b) b.onclick = function () { DEN.view = 'lobby'; renderDenLobby(false); };
    var d = $('uDeal'); if (d) d.onclick = function () { if (RG.sfx) RG.sfx.click(); unionDeal(); };
    var hi = $('uHit'); if (hi) hi.onclick = function () { if (RG.sfx) RG.sfx.click(); unionAct('hit'); };
    var st2 = $('uStay'); if (st2) st2.onclick = function () { if (RG.sfx) RG.sfx.click(); unionAct('stay'); };
    var nx = $('uNext'); if (nx) nx.onclick = function () { unionNext(); };
    var qt = $('uQuit'); if (qt) qt.onclick = function () { if (DEN.u && DEN.u.wins) { denState().union.best = Math.max(denState().union.best || 0, DEN.u.wins); } DEN.view = 'lobby'; renderDenLobby(false); };
  }
  function enterDenTable(id) {
    var idx = parseInt(String(id).replace('t', ''), 10);
    var t = hallTables()[isNaN(idx) ? 0 : idx];
    if (!t) return;
    var dn = denState();
    if (t.reqRep && dn.rep < t.reqRep) { RG.toast('🔒 고액 테이블은 평판 ' + t.reqRep + ' (카드꾼)부터 앉을 수 있습니다'); return; }
    denClearTimers();
    DEN.view = 'table'; DEN.table = t; DEN.phase = 'bet';
    DEN.bet = t.min; DEN.side = 'player'; DEN.result = null;
    DEN.line = t.greet;
    if (RG.sfx) RG.sfx.click();
    renderDenTable();
  }
  function denHeadHTML() {
    var t = DEN.table, game = DEN_GAMES[DEN.game];
    return '<div class="den-topbar"><button class="den-back" id="denBack">← 로비</button>' +
      '<div><b>' + game.ico + ' ' + game.n + ' · ' + t.n + '</b>' +
      '<span>베팅 한도 ' + num(t.min) + ' ~ ' + num(t.max) + '칩 · 딜러 ' + esc(t.dealer.n) + '</span></div></div>';
  }
  function denCrowdHTML() {
    var t = DEN.table;
    return '<div class="den-crowd">' + (t.gamblers || []).map(function (g) {
      return '<div class="dc"><img src="' + denImg(g) + '" alt="' + esc(g.n) + '">' +
        '<small>' + esc(g.n) + '</small><i>🂠🂠 🪙</i></div>';
    }).join('') + '</div>';
  }
  function denHudHTML(extra) {
    var dn = denState();
    return '<div class="mini-hud"><span>보유 칩 <b>🪙 ' + num(dn.chips) + '</b></span>' +
      '<span>소지금 <b>' + num(RG.S.gold) + 'G</b></span>' +
      '<span>' + (dn.streak >= 2 ? '🔥 ' : '') + '연승 <b>' + dn.streak + '</b> (최고 ' + dn.bestStreak + ')</span>' +
      '<span>평판 <b>' + denTier(dn.rep).n + ' ' + dn.rep + '</b></span>' + (extra || '') + '</div>';
  }
  function denBetHTML() {
    var t = DEN.table, dn = denState();
    var cls = ['den-chip-a', 'den-chip-b', 'den-chip-c', 'den-chip-d'];
    var h = '<div class="bj-betbar"><span>베팅 칩 <b>' + num(DEN.bet) + '개</b></span>' +
      '<span>한도 ' + num(t.min) + ' ~ ' + num(t.max) + '</span>' +
      '<span class="coins">' + (DEN.bet ? '🪙'.repeat(clamp(Math.ceil(DEN.bet / (t.max / 5)), 1, 5)) : '·') + '</span></div>';
    if (dn.chips < t.min) {
      h += '<p class="mini-note">칩이 부족합니다. 교환소에서 게임 돈(G)을 칩으로 바꿔 오세요. (보유 칩 ' + num(dn.chips) + '개 · 소지금 ' + num(RG.S.gold) + 'G)</p>' +
        '<div class="den-btnrow">' + [100, 500, 1000].map(function (v) {
          return '<button data-den-buy="' + v + '"' + (RG.S.gold < v ? ' disabled' : '') + '>칩 +' + num(v) + '<small>' + num(v) + 'G 지불</small></button>';
        }).join('') + '</div>';
    }
    h += '<div class="den-chips">' + t.chips.map(function (v, i) {
      return '<button class="' + cls[i % 4] + '" data-den-chip="' + v + '"' +
        (DEN.bet + v > t.max ? ' disabled' : '') + '>+' + num(v) + '</button>';
    }).join('') + '</div>' +
      '<div class="den-btnrow" style="grid-template-columns:repeat(3,1fr)">' +
      '<button data-den-betset="min">최소 ' + num(t.min) + '</button>' +
      '<button data-den-betset="half">절반 ' + num(Math.max(t.min, Math.floor(t.max / 2))) + '</button>' +
      '<button data-den-betset="max">최대 ' + num(t.max) + '</button></div>';
    return h;
  }
  function bindDenBet(rerender) {
    var t = DEN.table;
    Array.prototype.forEach.call(document.querySelectorAll('[data-den-chip]'), function (btn) {
      btn.addEventListener('click', function () {
        DEN.bet = Math.min(t.max, DEN.bet + (+btn.getAttribute('data-den-chip')));
        if (RG.sfx) RG.sfx.coin();
        rerender();
      });
    });
    Array.prototype.forEach.call(document.querySelectorAll('[data-den-betset]'), function (btn) {
      btn.addEventListener('click', function () {
        var k = btn.getAttribute('data-den-betset');
        DEN.bet = k === 'min' ? t.min : (k === 'max' ? t.max : Math.max(t.min, Math.floor(t.max / 2)));
        if (RG.sfx) RG.sfx.click();
        rerender();
      });
    });
    bindDenExchange(rerender);
  }
  function denResultHTML(r) {
    return '<div class="bj-result"><div class="br-t">' + r.title + '</div>' +
      r.rows.map(function (row) {
        return '<div class="br-row"><span>' + row[0] + '</span><b' + (row[2] ? ' class="' + row[2] + '"' : '') + '>' + row[1] + '</b></div>';
      }).join('') + '</div>' +
      '<button class="den-big" id="denAgain" style="margin-top:11px">🎴 한 판 더</button>' +
      '<button class="den-sub" id="denToLobby">테이블 바꾸기 · 로비로</button>' +
      '<button class="den-sub" id="denCashLeave">칩 환전하고 나가기</button>';
  }
  function bindDenResult() {
    var again = $('denAgain'), lobby = $('denToLobby'), cash = $('denCashLeave');
    if (again) again.addEventListener('click', function () {
      DEN.phase = 'bet'; DEN.result = null;
      DEN.bet = clamp(DEN.bet, DEN.table.min, DEN.table.max);
      DEN.line = '다음 판입니다. 칩을 거세요.';
      renderDenTable();
    });
    if (lobby) lobby.addEventListener('click', function () { renderDenLobby(false); });
    if (cash) cash.addEventListener('click', function () {
      var dn = denState();
      if (dn.chips > 0) {
        RG.S.gold += dn.chips;
        RG.toast('🪙 칩 ' + num(dn.chips) + '개 전부 환전 · 남은 돈 ' + num(RG.S.gold) + 'G');
        dn.chips = 0;
        if (RG.sfx) RG.sfx.coin();
      }
      RG.save(); RG.renderAll();
      closeDen();
    });
  }
  function renderDenTable() {
    if (DEN.game === 'bj') renderDenBj(DEN.line, DEN.phase === 'settled' || DEN.reveal);
    else if (DEN.game === 'poker') renderDenPoker();
    else renderDenBaccarat();
    var back = $('denBack');
    if (back) back.addEventListener('click', function () {
      if (denActiveHand()) {
        if (DEN.game === 'baccarat') { RG.toast('판이 끝나기 전에는 자리를 뜰 수 없습니다'); return; }
        denForfeit();
      }
      denClearTimers();
      renderDenLobby(false);
    });
  }
  function denSayHTML() {
    return '<div class="den-say">' + DEN.line + '</div>';
  }
  function denFinish(game, outcome, totalBet, payout, title, rows, crowdKey) {
    var dn = denState(), t = DEN.table;
    dn.chips += payout;
    if (game === 'bj' && outcome === 'bj') dn.bjs++;
    var net = denRecord(game, outcome === 'bj' ? 'win' : outcome, totalBet, payout, t.repGain);
    DEN.phase = 'settled';
    DEN.result = { title: title, rows: rows.concat([
      ['베팅 칩', num(totalBet) + '개'],
      ['돌려받은 칩', num(payout) + '개'],
      ['순이익 / 손실', (net > 0 ? '+' : '') + num(net) + '칩', net > 0 ? 'pos' : (net < 0 ? 'neg' : '')],
      ['보유 칩', '🪙 ' + num(dn.chips) + '개'],
      ['남은 돈', num(RG.S.gold) + 'G'],
      ['연승 / 최고 연승', dn.streak + '연승 / ' + dn.bestStreak + '연승'],
      ['도박장 평판', denTier(dn.rep).n + ' (' + dn.rep + ')']
    ]) };
    DEN.line = '<b>' + esc(t.dealer.n) + '</b> · ' + denCrowdLine(crowdKey || outcome);
    if (outcome === 'win' || outcome === 'bj') { if (RG.sfx) RG.sfx.coin(); if (RG.voice) RG.after(450, function () { RG.voice('denwin'); }); }
    else if (outcome === 'lose') { if (RG.sfx) RG.sfx.hurt(); if (RG.voice) RG.after(450, function () { RG.voice('denlose'); }); }
    else if (RG.sfx) RG.sfx.ok();
    RG.save(); RG.renderAll();
    renderDenTable();
  }

  /* ---- 블랙잭 ---- */
  function renderDenBj(line, reveal) {
    var t = DEN.table, dn = denState();
    var h = denHeadHTML() + denCrowdHTML() + denHudHTML(
      DEN.phase !== 'bet' ? '<span>베팅 <b>' + num(DEN.bet) + '칩</b>' + (DEN.doubled ? ' (더블)' : '') + '</span>' : '');
    h += denSayHTML();
    if (DEN.phase === 'bet') {
      h += '<div class="bj-table"><div class="bj-merchant"><img src="' + denImg(t.dealer) + '" alt="' + esc(t.dealer.n) + '">' +
        '<div><b>' + esc(t.dealer.n) + '</b><span>“21에 가깝게 만드세요. 저는 17 이상에서 멈춥니다. 블랙잭이면 ' +
        (denBjRate() === 2 ? '2:1' : '3:2') + '로 쳐 드리지요.”</span></div></div>' +
        '<div class="bj-line" style="margin:2px 0 0">에이스 1 또는 11 · 그림 카드 10 · 히트/스탠드/더블 다운/항복(반환 ' +
        Math.round(denSurrenderRate() * 100) + '%)</div></div>';
      h += denBetHTML();
      h += '<button class="den-big" id="denDeal" style="margin-top:10px"' +
        (dn.chips >= DEN.bet && DEN.bet >= t.min ? '' : ' disabled') + '>🎴 칩 ' + num(DEN.bet) + '개 걸고 카드 받기</button>';
      $('denWrap').innerHTML = h;
      bindDenBet(function () { renderDenTable(); });
      var deal = $('denDeal');
      if (deal && !deal.disabled) deal.addEventListener('click', denBjDeal);
      return;
    }
    var p = denBjTotal(DEN.player), dAll = denBjTotal(DEN.dealer);
    var pTxt = p.bj ? '블랙잭 21' : (p.bust ? p.total + ' 버스트' : (p.soft ? p.total + ' (소프트)' : String(p.total)));
    var dTxt = reveal ? (dAll.bj ? '블랙잭 21' : (dAll.bust ? dAll.total + ' 버스트' : String(dAll.total)))
      : denBjTotal([DEN.dealer[0]]).total + ' + ?';
    var sense = (RG.statView && RG.statView().sense) || 0;
    var hint = '';
    if (sense >= 150 && DEN.phase === 'player') {
      var high = DEN.deck.filter(function (c) { return c.val >= 10; }).length;
      hint = '<span>감수성 힌트 · 남은 10짜리 약 ' + Math.round(high / Math.max(1, DEN.deck.length) * 100) + '%</span>';
    }
    h = denHeadHTML() + denCrowdHTML() + denHudHTML('<span>베팅 <b>' + num(DEN.bet) + '칩</b>' +
      (DEN.doubled ? ' (더블)' : '') + '</span>' + hint) + denSayHTML();
    h += '<div class="bj-table">' +
      '<div class="bj-side"><div class="bj-who">🎩 <b>' + esc(t.dealer.n) + ' (딜러)</b><span class="bj-total' +
      (reveal && dAll.bust ? ' bust' : (reveal && dAll.bj ? ' bj' : '')) + '">' + dTxt + '</span></div>' +
      '<div class="bj-hand">' + DEN.dealer.map(function (c, i) { return denCardHTML(c, !reveal && i === 1); }).join('') + '</div></div>' +
      '<div class="bj-side"><div class="bj-who">👧 <b>' + esc(RG.S.name) + '</b><span class="bj-total' +
      (p.bust ? ' bust' : (p.bj ? ' bj' : '')) + '">' + pTxt + '</span></div>' +
      '<div class="bj-hand">' + DEN.player.map(function (c) { return denCardHTML(c, false); }).join('') + '</div></div></div>';
    if (DEN.phase === 'player') {
      var canDouble = DEN.player.length === 2 && !DEN.doubled && dn.chips >= DEN.bet && DEN.bet * 2 <= t.max * 2;
      h += '<div class="bj-acts">' +
        '<button id="denHit">🎴 히트 (카드 받기)</button>' +
        '<button id="denStand" class="alt">✋ 스탠드 (멈추기)</button>' +
        '<button id="denDouble" class="alt"' + (canDouble ? '' : ' disabled') + '>⚖️ 더블 다운<small style="display:block;font-size:10px;font-weight:400">베팅 2배 · 한 장만 받기</small></button>' +
        '<button id="denSurrender" class="alt"' + (DEN.player.length === 2 ? '' : ' disabled') + '>🏳️ 항복<small style="display:block;font-size:10px;font-weight:400">칩 ' +
        Math.round(denSurrenderRate() * 100) + '% 돌려받기</small></button></div>';
    }
    if (DEN.phase === 'settled' && DEN.result) h += denResultHTML(DEN.result);
    $('denWrap').innerHTML = h;
    if (DEN.phase === 'player') {
      $('denHit').addEventListener('click', denBjHit);
      $('denStand').addEventListener('click', function () { denBjDealerTurn(); });
      var dbl = $('denDouble'); if (dbl && !dbl.disabled) dbl.addEventListener('click', denBjDouble);
      var sur = $('denSurrender'); if (sur && !sur.disabled) sur.addEventListener('click', denBjSurrender);
    }
    if (DEN.phase === 'settled') bindDenResult();
  }
  function denBjDeal() {
    var dn = denState();
    if (dn.chips < DEN.bet) { RG.toast('칩이 부족합니다. 교환소에서 바꿔 오세요'); return; }
    dn.chips -= DEN.bet;
    DEN.deck = denDeck();
    DEN.player = [DEN.deck.pop(), DEN.deck.pop()];
    DEN.dealer = [DEN.deck.pop(), DEN.deck.pop()];
    DEN.doubled = false; DEN.reveal = false; DEN.phase = 'player';
    if (RG.sfx) RG.sfx.click();
    var p = denBjTotal(DEN.player), d = denBjTotal(DEN.dealer);
    RG.save(); RG.renderAll();
    if (p.bj || d.bj) {
      DEN.reveal = true; DEN.phase = 'dealer';
      DEN.line = p.bj && d.bj ? '둘 다 블랙잭…!' : (p.bj ? '블랙잭! 처음 두 장이 21입니다!' : '딜러의 블랙잭…!');
      renderDenTable();
      denTimer(1250, function () { denBjSettle(); });
      return;
    }
    DEN.line = '딜러의 첫 카드는 ' + DEN.dealer[0].suit.n + ' ' + DEN.dealer[0].rank + '입니다. 히트할까요, 스탠드할까요?';
    renderDenTable();
  }
  function denBjHit() {
    if (DEN.phase !== 'player') return;
    DEN.player.push(DEN.deck.pop());
    if (RG.sfx) RG.sfx.click();
    var p = denBjTotal(DEN.player);
    if (p.bust) {
      DEN.phase = 'dealer'; DEN.reveal = true;
      DEN.line = '21을 넘었습니다. 버스트 패배…';
      renderDenTable();
      denTimer(1100, function () { denBjSettle('bust'); });
    } else if (p.total === 21) {
      DEN.line = '21! 딜러의 차례입니다.';
      renderDenTable();
      denTimer(800, denBjDealerTurn);
    } else {
      DEN.line = p.total + '입니다. 히트할까요, 스탠드할까요?';
      renderDenTable();
    }
  }
  function denBjDouble() {
    var dn = denState();
    if (DEN.phase !== 'player' || DEN.player.length !== 2) return;
    if (dn.chips < DEN.bet) { RG.toast('더블 다운할 칩이 부족합니다'); return; }
    dn.chips -= DEN.bet;
    DEN.bet *= 2; DEN.doubled = true;
    DEN.player.push(DEN.deck.pop());
    if (RG.sfx) RG.sfx.coin();
    RG.save(); RG.renderAll();
    var p = denBjTotal(DEN.player);
    if (p.bust) {
      DEN.phase = 'dealer'; DEN.reveal = true;
      DEN.line = '더블 다운 후 21을 넘었습니다…!';
      renderDenTable();
      denTimer(1100, function () { denBjSettle('bust'); });
    } else {
      DEN.line = '더블 다운! 베팅 ' + num(DEN.bet) + '칩, ' + p.total + '에서 딜러의 차례입니다.';
      renderDenTable();
      denTimer(850, denBjDealerTurn);
    }
  }
  function denBjSurrender() {
    if (DEN.phase !== 'player' || DEN.player.length !== 2) return;
    DEN.phase = 'dealer'; DEN.reveal = true;
    DEN.line = '딜러가 고개를 끄덕였다. “현명한 물러섬입니다.”';
    renderDenTable();
    denTimer(950, function () { denBjSettle('surrender'); });
  }
  function denBjDealerTurn() {
    if (!DEN || DEN.phase === 'settled') return;
    DEN.phase = 'dealer'; DEN.reveal = true;
    DEN.line = '딜러가 뒤집힌 카드를 공개했다. 17 이상이면 멈춥니다.';
    renderDenTable();
    var step = function () {
      if (!DEN || DEN.phase === 'settled') return;
      var d = denBjTotal(DEN.dealer);
      if (d.total < 17) {
        DEN.dealer.push(DEN.deck.pop());
        if (RG.sfx) RG.sfx.click();
        DEN.line = '딜러가 ' + d.total + '에서 카드를 한 장 더 받았다.';
        renderDenTable();
        denTimer(780, step);
      } else {
        DEN.line = '딜러가 ' + d.total + '에서 멈췄습니다.';
        renderDenTable();
        denTimer(700, function () { denBjSettle(); });
      }
    };
    denTimer(820, step);
  }
  function denBjSettle(force) {
    if (!DEN || DEN.phase === 'settled') return;
    var p = denBjTotal(DEN.player), d = denBjTotal(DEN.dealer);
    var outcome, title, payout, detail;
    if (force === 'surrender') {
      outcome = 'lose'; title = '🏳️ 항복';
      payout = Math.floor(DEN.bet * denSurrenderRate());
      detail = '항복해 베팅 칩의 ' + Math.round(denSurrenderRate() * 100) + '%를 돌려받았습니다.';
    } else if (p.bj && d.bj) {
      outcome = 'push'; title = '무승부'; payout = DEN.bet;
      detail = '둘 다 블랙잭이라 비겼습니다. 베팅 칩만 돌려받습니다.';
    } else if (p.bj) {
      outcome = 'bj'; title = '🏆 블랙잭 승리!';
      payout = DEN.bet + Math.round(DEN.bet * denBjRate());
      detail = '처음 두 장이 21, 블랙잭입니다! 배당 ' + (denBjRate() === 2 ? '2:1' : '3:2') + '로 정산했습니다.';
    } else if (d.bj) {
      outcome = 'lose'; title = '패배'; payout = 0;
      detail = '딜러의 블랙잭에 졌습니다.';
    } else if (p.bust) {
      outcome = 'lose'; title = '버스트 패배'; payout = 0;
      detail = '21을 넘어 버스트로 졌습니다.';
    } else if (d.bust) {
      outcome = 'win'; title = '🏆 승리!'; payout = DEN.bet * 2;
      detail = '딜러가 21을 넘었습니다.';
    } else if (p.total > d.total) {
      outcome = 'win'; title = '🏆 승리!'; payout = DEN.bet * 2;
      detail = p.total + ' 대 ' + d.total + '으로 이겼습니다.';
    } else if (p.total < d.total) {
      outcome = 'lose'; title = '패배'; payout = 0;
      detail = p.total + ' 대 ' + d.total + '으로 졌습니다.';
    } else {
      outcome = 'push'; title = '무승부'; payout = DEN.bet;
      detail = p.total + ' 대 ' + d.total + '으로 비겼습니다. 베팅 칩만 돌려받습니다.';
    }
    DEN.reveal = true;
    denFinish('bj', outcome, DEN.bet, payout, title, [
      ['결과', detail],
      ['내 패 / 딜러 패', p.total + (p.bj ? ' (블랙잭)' : '') + ' / ' + d.total + (d.bj ? ' (블랙잭)' : '')]
    ], outcome === 'bj' ? 'bj' : outcome);
  }

  /* ---- 포커: 5장 족보 대결 · 블러핑 · 표정 읽기 ---- */
  var POKER_TELLS = [
    { n: '불안한 표정', ico: '😰', txt: '상대의 손가락이 칩을 자꾸 만지작거린다. 눈이 카드와 칩 사이를 오간다.' },
    { n: '평온한 표정', ico: '😐', txt: '상대는 숨을 고르며 가만히 앉아 있다. 읽어 내기 어려운 얼굴이다.' },
    { n: '자신만만한 표정', ico: '😏', txt: '상대가 입꼬리를 올리고 칩 더미를 앞으로 밀 준비를 한다. 강한 패일까, 허세일까.' }
  ];
  function renderDenPoker() {
    var t = DEN.table, dn = denState(), opp = t.opponent || (t.gamblers && t.gamblers[0]) || { n: '상대', img: 'npc_merchant.webp' };
    var h = denHeadHTML() + denCrowdHTML() + denHudHTML(
      DEN.phase !== 'bet' ? '<span>판돈 <b>' + num(DEN.pot) + '칩</b></span><span>내 베팅 <b>' + num(DEN.paid) + '칩</b></span>' : '');
    h += denSayHTML();
    if (DEN.phase === 'bet') {
      h += '<div class="bj-table"><div class="bj-merchant"><img src="' + denImg(opp) + '" alt="' + esc(opp.n) + '">' +
        '<div><b>상대 · ' + esc(opp.n) + '</b><span>“5장 족보로 겨룹시다. 원페어부터 로열 스트레이트 플러시까지. 제 표정을 읽을 수 있겠습니까?”</span></div></div>' +
        '<div class="bj-line" style="margin:2px 0 0">기본 베팅을 걸면 상대도 같은 칩을 겁니다. 그 뒤 콜·레이즈·폴드로 승부하고, 이기면 판돈을 모두 가져갑니다.</div></div>';
      h += denBetHTML();
      h += '<button class="den-big" id="denDeal" style="margin-top:10px"' +
        (dn.chips >= DEN.bet && DEN.bet >= t.min ? '' : ' disabled') + '>♠️ 칩 ' + num(DEN.bet) + '개 걸고 카드 받기</button>';
      $('denWrap').innerHTML = h;
      bindDenBet(function () { renderDenTable(); });
      var deal = $('denDeal');
      if (deal && !deal.disabled) deal.addEventListener('click', denPokerDeal);
      return;
    }
    var reveal = DEN.phase === 'settled';
    var myEv = pokerEval(DEN.player);
    var oppEv = pokerEval(DEN.opponentHand);
    h += '<div class="bj-table">' +
      '<div class="bj-side"><div class="bj-who">' + (reveal ? '🃏' : DEN.tell.ico) + ' <b>' + esc(opp.n) + '</b>' +
      '<span class="bj-total' + (reveal && pokerCompare(oppEv, myEv) > 0 ? ' bj' : '') + '">' +
      (reveal ? oppEv.name : DEN.tell.n) + '</span></div>' +
      '<div class="bj-hand">' + DEN.opponentHand.map(function (c) { return denCardHTML(c, !reveal); }).join('') + '</div></div>' +
      '<div class="bj-side"><div class="bj-who">👧 <b>' + esc(RG.S.name) + '</b>' +
      '<span class="bj-total' + (reveal && pokerCompare(myEv, oppEv) > 0 ? ' bj' : '') + '">' + myEv.name + '</span></div>' +
      '<div class="bj-hand">' + DEN.player.map(function (c) { return denCardHTML(c, false); }).join('') + '</div></div>' +
      '<div class="bj-line">판돈 <b>' + num(DEN.pot) + '칩</b> · 내 베팅 ' + num(DEN.paid) + '칩 · 상대 베팅 ' + num(DEN.oppPaid) + '칩</div></div>';
    if (DEN.phase === 'act') {
      var raise50 = Math.max(t.min, Math.round(DEN.stake * 0.5));
      var raise100 = DEN.stake;
      h += '<div class="bj-acts">' +
        '<button id="denCall">🤝 콜 (쇼다운)</button>' +
        '<button id="denFold" class="alt">🏳️ 폴드 (포기)</button>' +
        '<button id="denRaise50" class="alt"' + (dn.chips >= raise50 ? '' : ' disabled') + '>⬆️ 레이즈 +' + num(raise50) +
        '<small style="display:block;font-size:10px;font-weight:400">상대가 받으면 판돈이 커집니다</small></button>' +
        '<button id="denRaise100" class="alt"' + (dn.chips >= raise100 ? '' : ' disabled') + '>🔥 레이즈 +' + num(raise100) +
        '<small style="display:block;font-size:10px;font-weight:400">강하게 압박하기 · 블러핑도 가능</small></button></div>';
    } else if (DEN.phase === 'npcRaise') {
      h += '<div class="bj-acts">' +
        '<button id="denCallRaise"' + (dn.chips >= DEN.npcRaiseAmt ? '' : ' disabled') + '>🤝 콜 +' + num(DEN.npcRaiseAmt) + '칩</button>' +
        '<button id="denFold2" class="alt">🏳️ 폴드 (포기)</button></div>';
    }
    if (reveal && DEN.result) h += denResultHTML(DEN.result);
    $('denWrap').innerHTML = h;
    if (DEN.phase === 'act') {
      $('denCall').addEventListener('click', denPokerCall);
      $('denFold').addEventListener('click', function () { denPokerFold('폴드했습니다. 판돈은 상대의 몫입니다.'); });
      var r50 = $('denRaise50'); if (r50 && !r50.disabled) r50.addEventListener('click', function () { denPokerRaise(Math.max(t.min, Math.round(DEN.stake * 0.5))); });
      var r100 = $('denRaise100'); if (r100 && !r100.disabled) r100.addEventListener('click', function () { denPokerRaise(DEN.stake); });
    } else if (DEN.phase === 'npcRaise') {
      var cr = $('denCallRaise'); if (cr && !cr.disabled) cr.addEventListener('click', denPokerCallRaise);
      $('denFold2').addEventListener('click', function () { denPokerFold('상대의 레이즈에 폴드했습니다.'); });
    }
    if (reveal) bindDenResult();
  }
  function denPokerDeal() {
    var dn = denState(), t = DEN.table;
    if (dn.chips < DEN.bet) { RG.toast('칩이 부족합니다. 교환소에서 바꿔 오세요'); return; }
    dn.chips -= DEN.bet;
    DEN.stake = DEN.bet;
    DEN.paid = DEN.bet;
    DEN.oppPaid = DEN.bet;
    DEN.pot = DEN.bet * 2;
    DEN.deck = denDeck();
    DEN.player = [DEN.deck.pop(), DEN.deck.pop(), DEN.deck.pop(), DEN.deck.pop(), DEN.deck.pop()];
    DEN.opponentHand = [DEN.deck.pop(), DEN.deck.pop(), DEN.deck.pop(), DEN.deck.pop(), DEN.deck.pop()];
    DEN.phase = 'act';
    var oppEv = pokerEval(DEN.opponentHand);
    var bluffing = Math.random() < t.bluff;
    DEN.bluffing = bluffing;
    var shown = bluffing ? clamp(1 - oppEv.strength, 0, 1) : oppEv.strength;
    shown = clamp(shown + (Math.random() * 0.24 - 0.12), 0, 1);
    DEN.tell = POKER_TELLS[shown < 0.34 ? 0 : (shown < 0.62 ? 1 : 2)];
    var sense = (RG.statView && RG.statView().sense) || 0;
    var read = '';
    if (sense >= 150) {
      var correct = Math.random() < 0.72;
      var strong = oppEv.strength >= 0.5;
      read = '<br><b>감수성의 표정 읽기</b> — ' + ((strong === correct)
        ? '저 자신감, 진짜로 패가 좋아 보인다.'
        : '저 표정, 어딘가 허세 냄새가 난다.');
    }
    DEN.line = DEN.tell.ico + ' <b>' + esc(t.opponent.n) + '의 표정</b> · ' + DEN.tell.txt + read +
      '<br>내 족보는 <b>' + pokerEval(DEN.player).name + '</b>. 콜할까요, 레이즈할까요, 폴드할까요?';
    if (RG.sfx) RG.sfx.click();
    RG.save(); RG.renderAll();
    renderDenTable();
  }
  function denPokerFold(detail) {
    if (DEN.phase === 'settled') return;
    denFinish('poker', 'lose', DEN.paid, 0, '🏳️ 폴드', [
      ['결과', detail],
      ['내 족보', pokerEval(DEN.player).name],
      ['판돈', num(DEN.pot) + '칩']
    ], 'lose');
  }
  function denPokerRaise(amt) {
    var dn = denState(), t = DEN.table;
    if (DEN.phase !== 'act') return;
    if (dn.chips < amt) { RG.toast('레이즈할 칩이 부족합니다'); return; }
    dn.chips -= amt;
    DEN.paid += amt;
    DEN.pot += amt;
    DEN.phase = 'dealer';
    DEN.line = '⬆️ <b>' + num(amt) + '칩 레이즈!</b> ' + JW(esc(t.opponent.n), '이') + ' 카드를 다시 보고 있다…';
    if (RG.sfx) RG.sfx.coin();
    RG.save(); RG.renderAll();
    renderDenTable();
    denTimer(1150, function () {
      if (!DEN || DEN.phase === 'settled') return;
      var oppEv = pokerEval(DEN.opponentHand);
      var callProb = clamp(0.14 + oppEv.strength * 0.95 - (amt / Math.max(1, DEN.stake)) * 0.14, 0.05, 0.96);
      if (Math.random() < callProb) {
        DEN.oppPaid += amt;
        DEN.pot += amt;
        DEN.line = '“받지.” ' + JW(esc(t.opponent.n), '이') + ' 칩 ' + num(amt) + '개를 밀어 넣었다. 쇼다운!';
        renderDenTable();
        denTimer(950, denPokerShowdown);
      } else {
        denFinish('poker', 'win', DEN.paid, DEN.pot, '🏆 상대 폴드 · 승리!', [
          ['결과', JW(esc(t.opponent.n), '이') + ' 레이즈를 받고 카드를 덮었습니다. 판돈을 모두 가져갑니다.'],
          ['내 족보', pokerEval(DEN.player).name + (DEN.bluffing ? ' (상대는 블러핑 중이었습니다)' : '')],
          ['판돈 회수', num(DEN.pot) + '칩']
        ], 'win');
      }
    });
  }
  function denPokerCall() {
    if (DEN.phase !== 'act') return;
    var t = DEN.table;
    var oppEv = pokerEval(DEN.opponentHand);
    var raiseChance = oppEv.strength > 0.6 ? 0.55 : (DEN.bluffing && oppEv.strength < 0.4 ? 0.5 : 0.12);
    if (Math.random() < raiseChance) {
      DEN.npcRaiseAmt = Math.max(t.min, Math.round(DEN.stake * 0.5));
      DEN.phase = 'npcRaise';
      DEN.line = '🔥 ' + JW(esc(t.opponent.n), '이') + ' 칩 ' + num(DEN.npcRaiseAmt) + '개를 더 밀어 넣었다. “레이즈.” ' +
        (DEN.bluffing ? '저 자신감… 진짜일까, 블러핑일까.' : '표정이 흔들리지 않는다.') +
        '<br>콜해서 쇼다운으로 갈까요, 폴드할까요?';
      if (RG.sfx) RG.sfx.coin();
      renderDenTable();
      return;
    }
    DEN.phase = 'dealer';
    DEN.line = '🤝 콜. 두 사람 다 카드를 뒤집는다…';
    renderDenTable();
    denTimer(950, denPokerShowdown);
  }
  function denPokerCallRaise() {
    var dn = denState();
    if (DEN.phase !== 'npcRaise') return;
    if (dn.chips < DEN.npcRaiseAmt) { RG.toast('콜할 칩이 부족합니다'); return; }
    dn.chips -= DEN.npcRaiseAmt;
    DEN.paid += DEN.npcRaiseAmt;
    DEN.oppPaid += DEN.npcRaiseAmt;
    DEN.pot += DEN.npcRaiseAmt * 2;
    DEN.phase = 'dealer';
    DEN.line = '🤝 콜! 판돈 ' + num(DEN.pot) + '칩을 걸고 쇼다운…';
    if (RG.sfx) RG.sfx.coin();
    RG.save(); RG.renderAll();
    renderDenTable();
    denTimer(950, denPokerShowdown);
  }
  function denPokerShowdown() {
    if (!DEN || DEN.phase === 'settled') return;
    var myEv = pokerEval(DEN.player), oppEv = pokerEval(DEN.opponentHand);
    var cmp = pokerCompare(myEv, oppEv);
    var rows = [
      ['내 족보', myEv.name],
      ['상대 족보', oppEv.name + (DEN.bluffing ? ' (블러핑이었습니다)' : '')],
      ['판돈', num(DEN.pot) + '칩']
    ];
    if (cmp > 0) {
      denFinish('poker', 'win', DEN.paid, DEN.pot,
        myEv.cat >= 8 ? '🏆 ' + myEv.name + '!' : '🏆 쇼다운 승리!',
        [['결과', myEv.name + ' 대 ' + oppEv.name + '으로 이겨 판돈을 모두 가져갑니다.']].concat(rows),
        myEv.cat >= 6 ? 'bj' : 'win');
    } else if (cmp < 0) {
      denFinish('poker', 'lose', DEN.paid, 0, '쇼다운 패배',
        [['결과', myEv.name + ' 대 ' + oppEv.name + '으로 졌습니다.']].concat(rows), 'lose');
    } else {
      denFinish('poker', 'push', DEN.paid, Math.floor(DEN.pot / 2), '무승부 · 판돈 반반',
        [['결과', '같은 족보, 같은 숫자라 판돈을 반씩 나눴습니다.']].concat(rows), 'push');
    }
  }

  /* ---- 바카라: 플레이어/뱅커/타이 · 세 번째 카드 규칙 ---- */
  var BAC_SIDES = {
    player: { n: '플레이어', ico: '🔵', odds: '1:1', desc: '이기면 베팅 칩만큼 이익' },
    banker: { n: '뱅커', ico: '🔴', odds: '0.95:1', desc: '수수료 5% · 대신 조금 유리' },
    tie: { n: '타이', ico: '🟢', odds: '8:1', desc: '무승부 맞추면 고배당' }
  };
  function renderDenBaccarat() {
    var t = DEN.table, dn = denState();
    var h = denHeadHTML() + denCrowdHTML() + denHudHTML(
      DEN.phase !== 'bet' ? '<span>베팅 <b>' + BAC_SIDES[DEN.side].n + ' ' + num(DEN.bet) + '칩</b></span>' : '');
    h += denSayHTML();
    if (DEN.phase === 'bet') {
      h += '<div class="bj-table"><div class="bj-merchant"><img src="' + denImg(t.dealer) + '" alt="' + esc(t.dealer.n) + '">' +
        '<div><b>' + esc(t.dealer.n) + '</b><span>“플레이어와 뱅커, 9에 가까운 쪽이 이깁니다. 합이 10을 넘으면 10을 빼고 셉니다.”</span></div></div>' +
        '<div class="den-sides">' + Object.keys(BAC_SIDES).map(function (k) {
          var s = BAC_SIDES[k];
          return '<button data-den-side="' + k + '" class="den-side side-' + k + (DEN.side === k ? ' on' : '') + '">' +
            s.ico + ' ' + s.n + '<b>' + s.odds + '</b><small>' + s.desc + '</small></button>';
        }).join('') + '</div></div>';
      h += denBetHTML();
      h += '<button class="den-big" id="denDeal" style="margin-top:10px"' +
        (dn.chips >= DEN.bet && DEN.bet >= t.min ? '' : ' disabled') + '>🎴 ' + BAC_SIDES[DEN.side].n +
        '에 칩 ' + num(DEN.bet) + '개 베팅</button>';
      $('denWrap').innerHTML = h;
      bindDenBet(function () { renderDenTable(); });
      Array.prototype.forEach.call(document.querySelectorAll('[data-den-side]'), function (btn) {
        btn.addEventListener('click', function () {
          DEN.side = btn.getAttribute('data-den-side');
          if (RG.sfx) RG.sfx.click();
          renderDenTable();
        });
      });
      var deal = $('denDeal');
      if (deal && !deal.disabled) deal.addEventListener('click', denBacDeal);
      return;
    }
    var pT = bacTotal(DEN.player), bT = bacTotal(DEN.banker);
    h += '<div class="bj-table">' +
      '<div class="bj-side"><div class="bj-who">🔴 <b>뱅커</b><span class="bj-total' +
      (DEN.phase === 'settled' && bT > pT ? ' bj' : '') + '">' + bT + '</span></div>' +
      '<div class="bj-hand">' + DEN.banker.map(function (c) { return denCardHTML(c, false); }).join('') + '</div></div>' +
      '<div class="bj-side"><div class="bj-who">🔵 <b>플레이어</b><span class="bj-total' +
      (DEN.phase === 'settled' && pT > bT ? ' bj' : '') + '">' + pT + '</span></div>' +
      '<div class="bj-hand">' + DEN.player.map(function (c) { return denCardHTML(c, false); }).join('') + '</div></div>' +
      '<div class="bj-line">내 베팅: <b>' + BAC_SIDES[DEN.side].ico + ' ' + BAC_SIDES[DEN.side].n + ' ' + num(DEN.bet) +
      '칩</b> · 배당 ' + BAC_SIDES[DEN.side].odds + '</div></div>';
    if (DEN.phase === 'settled' && DEN.result) h += denResultHTML(DEN.result);
    $('denWrap').innerHTML = h;
    if (DEN.phase === 'settled') bindDenResult();
  }
  function denBacDeal() {
    var dn = denState();
    if (dn.chips < DEN.bet) { RG.toast('칩이 부족합니다. 교환소에서 바꿔 오세요'); return; }
    dn.chips -= DEN.bet;
    DEN.deck = denDeck();
    DEN.player = [DEN.deck.pop(), DEN.deck.pop()];
    DEN.banker = [DEN.deck.pop(), DEN.deck.pop()];
    DEN.phase = 'dealer';
    if (RG.sfx) RG.sfx.click();
    RG.save(); RG.renderAll();
    var pT = bacTotal(DEN.player), bT = bacTotal(DEN.banker);
    DEN.line = '플레이어 <b>' + pT + '</b> · 뱅커 <b>' + bT + '</b>' +
      (pT >= 8 || bT >= 8 ? ' — 내추럴! 세 번째 카드는 없습니다.' : ' — 세 번째 카드 규칙을 봅니다…');
    renderDenTable();
    denTimer(1150, function () {
      if (!DEN || DEN.phase === 'settled') return;
      var playerThird = null;
      if (pT < 8 && bT < 8) {
        if (pT <= 5) {
          var pc = DEN.deck.pop();
          DEN.player.push(pc);
          playerThird = pc.bval;
          DEN.line = '플레이어가 ' + pT + '이라 세 번째 카드를 받았습니다. 플레이어 <b>' + bacTotal(DEN.player) + '</b>…';
          if (RG.sfx) RG.sfx.click();
          renderDenTable();
        } else {
          DEN.line = '플레이어는 ' + pT + '이라 멈춥니다. 뱅커 차례…';
          renderDenTable();
        }
      }
      denTimer(1050, function () {
        if (!DEN || DEN.phase === 'settled') return;
        if (pT < 8 && bT < 8 && bacBankerDraws(bT, playerThird)) {
          DEN.banker.push(DEN.deck.pop());
          DEN.line = '뱅커가 규칙대로 세 번째 카드를 받았습니다. 뱅커 <b>' + bacTotal(DEN.banker) + '</b>…';
          if (RG.sfx) RG.sfx.click();
          renderDenTable();
          denTimer(950, denBacSettle);
        } else {
          if (pT < 8 && bT < 8) DEN.line = '뱅커는 ' + bT + '이라 멈춥니다.';
          renderDenTable();
          denTimer(800, denBacSettle);
        }
      });
    });
  }
  function denBacSettle() {
    if (!DEN || DEN.phase === 'settled') return;
    var pT = bacTotal(DEN.player), bT = bacTotal(DEN.banker);
    var winner = pT > bT ? 'player' : (bT > pT ? 'banker' : 'tie');
    var outcome, payout, title, detail;
    if (DEN.side === 'tie' && winner === 'tie') {
      outcome = 'win'; payout = DEN.bet * 9;
      title = '🏆 타이 적중! 8:1 고배당!';
      detail = '플레이어 ' + pT + ' 대 뱅커 ' + bT + ', 무승부를 맞혔습니다!';
    } else if (winner === 'tie') {
      outcome = 'push'; payout = DEN.bet;
      title = '타이 · 베팅 칩 반환';
      detail = '플레이어 ' + pT + ' 대 뱅커 ' + bT + '으로 비겨 베팅 칩을 돌려받습니다.';
    } else if (DEN.side === winner) {
      outcome = 'win';
      payout = DEN.side === 'banker' ? DEN.bet + Math.floor(DEN.bet * 0.95) : DEN.bet * 2;
      title = '🏆 ' + BAC_SIDES[winner].n + ' 승리 · 적중!';
      detail = '플레이어 ' + pT + ' 대 뱅커 ' + bT + ', ' + BAC_SIDES[winner].n + ' 쪽이 9에 가깝습니다.' +
        (DEN.side === 'banker' ? ' 뱅커 배당 0.95:1 (수수료 5%)로 정산했습니다.' : '');
    } else {
      outcome = 'lose'; payout = 0;
      title = BAC_SIDES[winner].n + ' 승리 · 빗나감';
      detail = '플레이어 ' + pT + ' 대 뱅커 ' + bT + ', ' + BAC_SIDES[winner].n + ' 쪽이 이겼습니다.';
    }
    denFinish('baccarat', outcome, DEN.bet, payout, title, [
      ['결과', detail],
      ['내 베팅', BAC_SIDES[DEN.side].ico + ' ' + BAC_SIDES[DEN.side].n + ' · 배당 ' + BAC_SIDES[DEN.side].odds],
      ['플레이어 / 뱅커', pT + ' / ' + bT]
    ], outcome === 'win' && DEN.side === 'tie' ? 'bj' : outcome);
  }

  /* ---- 마을 정보 시트 ---- */
  function villageInfoHtml() {
    var S = RG.S, v = ensureVillage();
    var h = '<p class="sheet-note">🏘️ 마을 명성 <b>' + Math.round(v.fame) + '</b>' +
      (v.fame >= 100 ? ' (전설의 아가씨 · 알현 보정 +2 · 상점 -10%)' :
       v.fame >= 50 ? ' (마을의 자랑 · 알현 보정 +2 · 상점 -6%)' :
       v.fame >= 20 ? ' (익숙한 얼굴 · 알현 보정 +1 · 상점 -3%)' : ' (20부터 할인·알현 보정)') +
      '<br>' + priceNote() + '</p>';
    h += '<div class="row"><div class="ico">🎲</div><div class="txt"><div class="nm">미니게임 · 중반 목표</div>' +
      '<div class="sub">활쏘기 · 시장 흥정 블랙잭 · 룬 외우기 · 검술 대련 · 요리 대결</div></div>' +
      '<button class="go" data-act="fun" data-id="hub">열기</button></div>';
    if (nightUnlocked()) {
      var dn0 = v.den, tier0 = denTier(dn0.rep);
      h += '<div class="row"><div class="ico">🎴</div><div class="txt"><div class="nm">사설 도박장 · 블랙잭·포커·바카라</div>' +
        '<div class="sub">밤 마을 뒷골목 지하 · 블랙잭·포커·바카라 · 보유 칩 ' + num(dn0.chips) + '개 · 평판 ' + tier0.n + ' (' + dn0.rep + ')' +
        (dn0.streak >= 2 ? ' · 🔥 ' + dn0.streak + '연승 중' : '') + ' · 소액/중액/고액 테이블</div></div>' +
        '<button class="go" data-act="vboard" data-id="den">들어가기</button></div>';
    }
    var f = festivalNow();
    if (f) {
      h += '<div class="row"><div class="ico">' + f.ico + '</div><div class="txt"><div class="nm">' + f.n + ' 개최 중!</div>' +
        '<div class="sub">미니게임' + (festPlayed() ? ' 참가 완료' : ' 참가 가능') + ' · 한정 ' + f.item.n + '</div></div>' +
        '<button class="go" data-act="vboard" data-id="fest">축제 가기</button></div>';
    }
    if (v.quest) {
      var q = questById(v.quest.id);
      if (q) {
        var done = v.quest.prog >= q.need.n;
        h += '<div class="row"><div class="ico">📜</div><div class="txt"><div class="nm">의뢰: ' + q.n + '</div>' +
          '<div class="sub">' + q.need.label + ' ' + Math.min(v.quest.prog, q.need.n) + '/' + q.need.n +
          ' · 의뢰인 ' + NPCS[q.giver].n + ' · 보상 ' + RG.fxSummary(q.reward) + '</div></div>' +
          (done ? '<button class="go" data-act="vboard" data-id="questdone">보고하기</button>' : '') + '</div>';
      }
    } else {
      var offer = questOffer();
      if (offer) {
        h += '<div class="row"><div class="ico">📜</div><div class="txt"><div class="nm">새 의뢰: ' + offer.n + '</div>' +
          '<div class="sub">' + offer.desc + '<br>목표 ' + offer.need.label + ' · 보상 ' + RG.fxSummary(offer.reward) + '</div></div>' +
          '<button class="go" data-act="vboard" data-id="quest:' + offer.id + '">받기</button></div>';
      }
    }
    if (v.promise) {
      h += '<p class="sheet-note">⚔️ 라이벌 약속: ' + RG.rivalName(v.promise.rival) + ' — 해당 무사수행 지역에 들어가면 대결이 열립니다.</p>';
    }
    if (v.loot.length) {
      var total = v.loot.reduce(function (a, it) { return a + lootValue(it); }, 0);
      h += '<div class="row"><div class="ico">🎒</div><div class="txt"><div class="nm">전리품 ' + v.loot.length + '개</div>' +
        '<div class="sub">' + v.loot.map(function (it) { return it.ico + it.n; }).join(', ') + ' · 예상 ' + RG.fmt(total) + 'G</div></div>' +
        '<button class="go" data-act="vboard" data-id="sell">상인에게 팔기</button></div>';
    }
    var npcRows = Object.keys(NPCS).map(function (id) {
      var a = npcAff(id);
      return NPCS[id].ico + ' ' + NPCS[id].n + ' <b>' + a + '</b>' + (a >= 90 ? '💛' : (a >= 50 ? '✨' : ''));
    }).join(' · ');
    h += '<p class="sheet-note">🧑‍🤝‍🧑 NPC 친밀도: ' + npcRows +
      '<br>30 선물·할인 · 50 능력치 보너스 +5 · 60 전용 이벤트·명성 · 90 보너스 +12</p>';
    try { if (window.RG_STAGE2 && RG_STAGE2.boardExtra) h += RG_STAGE2.boardExtra(); } catch (e) {}
    return h;
  }
  function boardAction(id) {
    if (window.RG_STAGE2 && RG_STAGE2.boardAction && RG_STAGE2.boardAction(id)) return;
    if (id === 'fest') { openFestival(); return; }
    if (id.indexOf('festgame:') === 0) { playFestival(parseInt(id.split(':')[1], 10)); return; }
    if (id === 'festitem') { buyFestItem(); return; }
    if (id.indexOf('quest:') === 0) { acceptQuest(id.split(':')[1]); openVillage(); return; }
    if (id === 'questdone') { completeQuest(); openVillage(); return; }
    if (id === 'sell') { sellLoot(); openVillage(); return; }
    if (id === 'den') { openDen(); return; }
  }

  /* ================= 마을 직접 이동 ================= */
  var GW = 40, GH = 28;
  var BUILDINGS = [
    { id: 'castle',   x: 16, y: 1,  w: 8, h: 5, door: { x: 19, y: 6 },  label: '왕성 · 알현실', build: 'castle2' },
    { id: 'temple',   x: 7,  y: 1,  w: 5, h: 4, door: { x: 9,  y: 5 },  label: '신전', build: 'temple2' },
    { id: 'academy',  x: 28, y: 1,  w: 5, h: 4, door: { x: 30, y: 5 },  label: '학당 「별의 서원」', build: 'academy2' },
    { id: 'tower',    x: 2,  y: 8,  w: 4, h: 4, door: { x: 4,  y: 12 }, label: '마탑 · 도서관', build: 'tower2' },
    { id: 'barracks', x: 33, y: 8,  w: 5, h: 4, door: { x: 35, y: 12 }, label: '기사단 연병장', build: 'barracks2' },
    { id: 'mart',     x: 2,  y: 15, w: 5, h: 4, door: { x: 4,  y: 19 }, label: '번화가 · 상점', build: 'mart2' },
    { id: 'tailor',   x: 8,  y: 15, w: 4, h: 3, door: { x: 10, y: 18 }, label: '의상실 「별실」', build: 'tailor2' },
    { id: 'guild',    x: 14, y: 15, w: 4, h: 3, door: { x: 16, y: 18 }, label: '모험가 길드', build: 'guild2' },
    { id: 'smith',    x: 26, y: 15, w: 4, h: 3, door: { x: 28, y: 18 }, label: '브람의 대장간', build: 'smith2' },
    { id: 'inn',      x: 33, y: 15, w: 5, h: 4, door: { x: 35, y: 19 }, label: '야간 주점 · 여관', build: 'inn2' },
    { id: 'lea_house',    x: 9,  y: 21, w: 5, h: 3, door: { x: 11, y: 24 }, label: '레아의 저택', build: 'lea2' },
    { id: 'kailyn_house', x: 16, y: 21, w: 5, h: 3, door: { x: 18, y: 24 }, label: '카일린의 숙소', build: 'kailyn2' },
    { id: 'luna_house',   x: 27, y: 21, w: 5, h: 3, door: { x: 29, y: 24 }, label: '루나의 서재', build: 'luna2' },
    { id: 'home',         x: 21, y: 21, w: 5, h: 3, door: { x: 23, y: 24 }, label: '우리 저택 · 내 방', build: 'home', ico: '🏠' }
  ];
  var TOWN_NPCS = [
    { npc: 'prince', x: 18, y: 9,  img: 'npc_prince.webp' },
    { npc: 'bard', x: 21, y: 15, img: 'npc_bard.webp' },
    { npc: 'merchant', x: 5, y: 20, img: 'npc_merchant.webp' },
    { npc: 'smith', x: 28, y: 20, img: 'npc_smith.webp' },
    { npc: 'priest', x: 9, y: 7,  img: 'npc_priest.webp' },
    { npc: 'nun', x: 11, y: 7,  img: 'npc_nun.webp' },
    { npc: 'mage', x: 4, y: 10, img: 'npc_mage.webp' },
    { npc: 'librarian', x: 5, y: 10, img: 'npc_librarian.webp' },
    { npc: 'instructor', x: 34, y: 10, img: 'npc_instructor.webp' },
    { npc: 'barkeep', x: 35, y: 21, img: 'npc_barkeep.webp' },
    { npc: 'informant', x: 36, y: 23, img: 'npc_informant.webp' },
    { rival: 'lea', x: 13, y: 22, img: 'rival.webp', n: '레아', event: 'lea_bump', district: 'plaza' },
    { rival: 'kailyn', x: 20, y: 22, img: 'rival_martial.webp', n: '카일린', event: 'kailyn', district: 'barracks' },
    { rival: 'luna', x: 31, y: 22, img: 'rival_magic.webp', n: '루나', event: 'luna', district: 'tower' }
  ];
  var FOUNTAIN = { x: 18, y: 11, w: 4, h: 3 };
  var EXTRA_DOORS = [ /* 새 건물들은 BUILDINGS 로 옮겼다 */
  ];
  var OLD_EXTRA = [
    { id: 'shop', x: 8, y: 18, bx: 6, by: 16, w: 3, h: 2, label: '의상실 「별실」', ico: '👗', build: 'tailor' },
    { id: 'academy', x: 17, y: 18, bx: 16, by: 16, w: 3, h: 2, label: '학당 「별의 서재」', ico: '🎓', build: 'academy' }
  ];
  function extraAction(id) {
    if (id === 'shop') {
      try { if (window.RG_SHOP && RG_SHOP.tab) RG_SHOP.tab('outfit'); } catch (e) {}
      if (RG.cmds && RG.cmds.shop) RG.cmds.shop();
    } else if (id === 'academy') {
      if (RG.sheetSchedule) RG.sheetSchedule();
    }
  }
  var DEN_DOOR = { x: 36, y: 24 }; /* 밤 마을 뒷골목 지하 · 사설 도박장 숨은 입구 */
  var BOOTH = { x: 22, y: 15 };
  var GATE = { x: 19, y: 26 };
  var townSession = false;
  var town = { px: 12, py: 16, path: [], held: null, face: 1, bob: 0, moving: false, dir: 'down',
    raf: 0, last: 0, imgs: {}, nearKey: '', pet: { x: 13.15, y: 16.34 } };

  function townImg(src) {
    if (!town.imgs[src]) {
      var im = new Image();
      im.src = window.A ? window.A(src) : src;
      town.imgs[src] = im;
    }
    return town.imgs[src];
  }
  function tileBlocked(x, y) {
    /* 2026-12-20 개편: 통이미지 마을(RG_RV) 보행 마스크를 최우선으로 쓴다 */
    if (window.RG_RV && RG_RV.usesMap && RG_RV.usesMap()) { try { return RG_RV.blocked((window.RG_TOWN && RG_TOWN.id) ? RG_TOWN.id() : 'byeolbit', x, y); } catch (e0) {} }
    if (window.RG_TOWN && RG_TOWN.active && RG_TOWN.active()) { try { return RG_TOWN.blocked(RG_TOWN.id(), x, y); } catch (e) {} }
    if (x < 1 || y < 0 || x >= GW - 1 || y >= GH) return true;    var i, b;
    /* 연못 */
    if (x >= 32 && x <= 38 && y >= 1 && y <= 6) {
      if (Math.pow((x - 35) / 2.6, 2) + Math.pow((y - 3.6) / 1.9, 2) < 1) {
        if (!(x >= 34 && x <= 35 && y >= 5 && y <= 6)) return true; /* 부두는 지나갈 수 있다 */
      }
    }
    for (i = 0; i < BUILDINGS.length; i++) {
      b = BUILDINGS[i];
      if (x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h) return true;
    }
    if (x >= FOUNTAIN.x && x < FOUNTAIN.x + FOUNTAIN.w && y >= FOUNTAIN.y && y < FOUNTAIN.y + FOUNTAIN.h) return true;
    for (i = 0; i < TOWN_NPCS.length; i++) {
      if (TOWN_NPCS[i].x === x && TOWN_NPCS[i].y === y) return true;
    }
    if (DEN_DOOR.x === x && DEN_DOOR.y === y) return true;
    if (window.RG_TOWN && RG_TOWN.blocked) { try { if (RG_TOWN.blocked('byeolbit', x, y)) return true; } catch (e) {} }
    if (festivalNow() && BOOTH.x === x && BOOTH.y === y) return true;
    return false;
  }
  /* 2026-12-23 — 통이미지 마을(RG_RV)의 보행 충돌을 칸 반올림이 아니라 점 단위로 검사한다.
     몸 반경만큼 가장자리 4점까지 확인해 벽·지붕·카운터 모서리 위로 걸어 올라가는 일을 막는다. */
  function pointBlocked(x, y) {
    if (window.RG_RV && RG_RV.usesMap && RG_RV.usesMap()) {
      var id = (window.RG_TOWN && RG_TOWN.id) ? RG_TOWN.id() : 'byeolbit';
      if (!RG_RV.walkable) return tileBlocked(Math.round(x), Math.round(y));
      var R = 0.22;
      if (!RG_RV.walkable(id, x, y)) return true;
      if (!RG_RV.walkable(id, x + R, y) || !RG_RV.walkable(id, x - R, y)) return true;
      if (!RG_RV.walkable(id, x, y + R) || !RG_RV.walkable(id, x, y - R)) return true;
      return false;
    }
    return tileBlocked(Math.round(x), Math.round(y));
  }
  /* 스폰·이동 지점이 막힌 칸에 걸렸으면 가장 가까운 빈 칸으로 밀어낸다.
     (마차 정류장 위에 서서 나면 그 자리에서 걸음이 아예 막힌 채 갇히는 문제를 막는다) */
  function freeNear(x, y, maxR) {
    x = Math.round(x); y = Math.round(y);
    if (!tileBlocked(x, y)) return { x: x, y: y };
    for (var r = 1; r <= (maxR || 4); r++) {
      for (var dy = -r; dy <= r; dy++) {
        for (var dx = -r; dx <= r; dx++) {
          if (Math.abs(dx) !== r && Math.abs(dy) !== r) continue;
          var nx = x + dx, ny = y + dy;
          if (!tileBlocked(nx, ny)) return { x: nx, y: ny };
        }
      }
    }
    return { x: x, y: y };
  }
  function findPath(sx, sy, tx, ty) {
    if (tileBlocked(tx, ty)) {
      var cands = [[tx, ty + 1], [tx, ty - 1], [tx + 1, ty], [tx - 1, ty],
        [tx + 1, ty + 1], [tx - 1, ty + 1], [tx + 1, ty - 1], [tx - 1, ty - 1]]
        .filter(function (c) { return !tileBlocked(c[0], c[1]); });
      if (!cands.length) return [];
      cands.sort(function (a, b2) {
        return (Math.abs(a[0] - sx) + Math.abs(a[1] - sy)) - (Math.abs(b2[0] - sx) + Math.abs(b2[1] - sy));
      });
      tx = cands[0][0]; ty = cands[0][1];
    }
    var key = function (x, y) { return x + ',' + y; };
    var prev = {}, seen = {}, q = [[sx, sy]];
    seen[key(sx, sy)] = 1;
    while (q.length) {
      var cur = q.shift();
      if (cur[0] === tx && cur[1] === ty) break;
      [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) {
        var nx = cur[0] + d[0], ny = cur[1] + d[1];
        if (tileBlocked(nx, ny) || seen[key(nx, ny)]) return;
        seen[key(nx, ny)] = 1;
        prev[key(nx, ny)] = cur;
        q.push([nx, ny]);
      });
    }
    if (!seen[key(tx, ty)]) return [];
    var path = [], node = [tx, ty];
    while (!(node[0] === sx && node[1] === sy)) {
      path.unshift({ x: node[0], y: node[1] });
      node = prev[key(node[0], node[1])];
      if (!node) return [];
    }
    return path;
  }
  function townTile() { return { x: Math.round(town.px), y: Math.round(town.py) }; }
  function goToTile(tx, ty) {
    var t = townTile();
    town.path = findPath(t.x, t.y, tx, ty);
  }
  /* 방향 버튼을 한 번 눌렀을 때 확실히 한 칸 걷는다.
     터치 브라우저(카카오톡 인앱 등)에서 pointer 이벤트가 끊기거나
     pointercancel 로 held 가 풀려도 발이 묶이지 않게 하는 안전장치다. */
  function moveStep(dir) {
    var d = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[dir];
    if (!d || !townSession) return false;
    var t = townTile();
    var nx = t.x + d[0], ny = t.y + d[1];
    var ok = !tileBlocked(nx, ny);
    if (!ok) {
      /* 막힌 칸이라도 지금 서 있는 칸이 막힌 칸(소품·NPC 자리)이면
         빈 칸으로 비켜 나오는 것만은 허용한다 */
      if (tileBlocked(t.x, t.y)) {
        var esc = freeNear(t.x + d[0], t.y + d[1], 6);
        if (!tileBlocked(esc.x, esc.y)) { nx = esc.x; ny = esc.y; ok = true; }
      }
    }
    if (!ok) return false;
    town.px = nx; town.py = ny; town.path = [];
    if (d[0]) { town.dir = 'side'; town.face = d[0] > 0 ? 1 : -1; }
    else town.dir = d[1] < 0 ? 'up' : 'down';
    town.bob += 2.4;
    town.moving = true;
    return true;
  }

  function nearTargets() {
    if (window.RG_RV && RG_RV.usesMap && RG_RV.usesMap()) { try { return RG_RV.targets(); } catch (e0) {} }
    if (window.RG_TOWN && RG_TOWN.active && RG_TOWN.active()) { try { return RG_TOWN.targets(); } catch (e) {} }
    var t = townTile(), out = [];
    BUILDINGS.forEach(function (b) {
      if (Math.abs(t.x - b.door.x) + Math.abs(t.y - b.door.y) <= 1) out.push({ kind: 'building', b: b });
    });
    if (Math.abs(t.x - 19) + Math.abs(t.y - 12) <= 3 || (t.x >= 15 && t.x <= 24 && t.y >= 8 && t.y <= 16 && !tileBlocked(t.x, t.y))) {
      out.push({ kind: 'plaza' });
    }
    TOWN_NPCS.forEach(function (n) {
      if (Math.abs(t.x - n.x) + Math.abs(t.y - n.y) <= 1) out.push({ kind: 'npc', n: n });
    });
    if (festivalNow() && Math.abs(t.x - BOOTH.x) + Math.abs(t.y - BOOTH.y) <= 1) out.push({ kind: 'booth' });
    if (Math.abs(t.x - GATE.x) + Math.abs(t.y - GATE.y) <= 1) out.push({ kind: 'gate' });
    if (Math.abs(t.x - DEN_DOOR.x) + Math.abs(t.y - DEN_DOOR.y) <= 1) out.push({ kind: 'den' });
    EXTRA_DOORS.forEach(function (e) {
      if (Math.abs(t.x - e.x) + Math.abs(t.y - e.y) <= 1) out.push({ kind: 'extra', e: e });
    });
    if (Math.abs(t.x - 34) + Math.abs(t.y - 6) <= 1) out.push({ kind: 'dock' });
    if (t.x >= 2 && t.x <= 7 && t.y >= 21 && t.y <= 24) out.push({ kind: 'garden' });
    if (Math.abs(t.x - 3) + Math.abs(t.y - 4) <= 1) out.push({ kind: 'hill' });
    if (Math.abs(t.x - 12) + Math.abs(t.y - 21) <= 1) out.push({ kind: 'ranch' });
    /* 교역 시세판 — 번화가 상점 문 앞과 수상한 상인 곁 */
    if (Math.abs(t.x - 5) + Math.abs(t.y - 20) <= 1 || Math.abs(t.x - 4) + Math.abs(t.y - 19) <= 1) out.push({ kind: 'trade' });
    return out;
  }
  function townLog(msg) { var el = $('townLog'); if (el) el.textContent = msg; }

  /* ================= 문 앞 자동 출입 =================
     마을: 문 정면 바로 앞(문 칸 중심에서 좌우 반 칸 안)에서 위로 걸을 때만 그 건물로 들어간다.
           옆 칸에서 스치거나 한 칸 떨어진 자리에서는 절대 들어가지 않는다.
     실내: 출구 문 바로 위 경계에 닿은 자리에서 아래로 걸을 때만 마을로 나간다.
     무한 출입을 막으려고 출입 직후 held 를 비우고 0.5초 쿨다운을 둔다. */
  /* 문 칸 중심에서 좌우로 허용하는 거리(칸).
     예전 0.42 는 '문 바로 코앞'만 인정해, 버튼(「○○ 들어가기」)이 뜨는 옆 칸(문에서 1칸)에 서서
     ▲ 를 눌러도 들어가지지 않았다(2026-12-15 안개 온천 제보). 버튼이 뜨는 범위와 같게 맞춘다. */
  var DOOR_HALF = 1.05;
  function curBuildings() {
    try {
      if (window.RG_TOWN && RG_TOWN.active && RG_TOWN.active()) {
        var id = RG_TOWN.id();
        if (id && id !== 'byeolbit') {
          var list = ((RG_TOWN.TOWNS || {})[id] || {}).buildings || [];
          /* 건물 목록에 없는 '문'만 있는 집(비밀섬 별장) — 그림은 지형에 박혀 있고 문만 따로 알려 준다 */
          var extra = (RG_TOWN.doors ? RG_TOWN.doors(id) : null) || [];
          if (extra.length) return list.concat(extra);
          return list;
        }
      }
    } catch (e) {}
    return BUILDINGS;
  }
  /* 문 바로 앞 칸이 사람·바위로 막혀 있으면(등대 지기·생선장수 등) 그 뒤의 가장 가까운 빈 칸까지만 문 앞으로 인정한다 */
  function doorFrontRow(b) {
    var row = b.door.y + 1, n = 0;
    while (n++ < 2 && tileBlocked(b.door.x, row)) row++;
    return row;
  }
  function doorInFront() {
    if (!townSession) return null;
    var list = curBuildings(), px = town.px, py = town.py;
    for (var i = 0; i < list.length; i++) {
      var b = list[i];
      if (!b || !b.door) continue;
      /* 가로: 문 중심에서 반 칸 안 — 옆 칸이나 한 칸 떨어진 자리에서는 들어가지 않는다 */
      if (Math.abs(px - b.door.x) > DOOR_HALF) continue;
      /* 세로: 문 바로 앞 칸에 걸을 수 있는 데까지 붙어 섰을 때만.
         앞 칸 중심(py = door.y+1)에서 반 칸 떨어진 자리(예: 1.49)에서는 들어가지 않는다.
         앞 칸이 사람·바위로 막혀 있으면 그 앞 칸(문에서 두 칸)까지 붙었을 때 인정한다. */
      if (py < b.door.y - 0.5) continue;
      if (py > doorFrontRow(b) - 0.15) continue;
      return b;
    }
    return null;
  }
  function autoCdOk() { return !(town.cd && performance.now() < town.cd); }
  /* 실내에서 막 나온 직후 — 문 앞에서 위를 계속 누르고 있어도 바로 재입장하지 않게 한다.
     한 번 손을 떼었다가 다시 문 앞에 서면 들어간다(시간이 아니라 '다시 누름'으로 푼다). */
  function exitGrace(ms) { town.exitLk = performance.now() + (ms || 1200); town.exitArmed = false; town.exitSeenUp = false; town.cd = Math.max(town.cd || 0, performance.now() + 260); }
  function exitLocked() {
    if (town.exitArmed === false) return true;     /* 한 번 누르고 떼었다가 다시 눌러야 들어간다 */
    return !!(town.exitLk && performance.now() < town.exitLk);
  }
  function enterBuildingAuto(b) {
    if (!b || !autoCdOk()) return false;
    town.held = null;
    town.path = [];
    town.cd = performance.now() + 500;
    var d = null;
    try { d = distById(b.id); } catch (e) {}
    if (d && distLocked(d)) {
      townLog('🔒 ' + (b.label || '이 건물') + ' · ' + distLockNote(d));
      return false;
    }
    if (window.RG_TOWN && RG_TOWN.active && RG_TOWN.active() && RG_TOWN.id() !== 'byeolbit') {
      try { RG_TOWN.action('enter:' + b.id); return true; } catch (e) {}
    }
    if (window.RG_IN) {
      try { if (RG_IN.open(b.id)) return true; } catch (e) {}
    }
    if (d) visit(b.id, { free: true });
    return false;
  }
  function tryAutoEnter() {
    if (!townSession) return;
    var layer = $('townLayer');
    if (!layer || layer.hidden) return;             /* 실내에 있을 때는 동작하지 않는다 */
    if (town.held !== 'up') { town.exitLk = 0; return; }
    if (exitLocked()) return;
    if (!autoCdOk()) return;
    var b = doorInFront();
    if (b) enterBuildingAuto(b);
  }
  /* 실내에서 나왔을 때: 그 건물 문 바로 앞(남쪽) 칸에서 아래를 보고 선다 */
  function leaveRoom(bid) {
    /* 마을 세션 없이 방에 들어온 경우(시작 갈림길 시트의 「내 방」 등) —
       세션 없이 townLayer 만 열면 캔버스가 한 번도 그려지지 않아
       CSS 배경(연두 단색)만 보인다. 먼저 마을 세션을 열어 타일·건물·NPC 가 그려지게 한다.
       이 경로는 외출 횟수를 쓰지 않는다(집 안방에서 문을 나선 것과 같다). */
    if (!townSession) { try { beginTownSession(0); } catch (e0) {} }
    town.held = null; town.path = []; town.nearKey = '';
    town.cd = performance.now() + 500;
    var b = null, list = curBuildings();
    for (var i = 0; i < list.length; i++) {
      if (list[i] && (list[i].id === bid || list[i].room === bid)) { b = list[i]; break; }
    }
    if (b && b.door) {
      var p = freeNear(b.door.x, b.door.y + 1);
      town.px = p.x; town.py = p.y;
    }
    town.dir = 'down'; town.face = 1;
    try { refreshInteract(); } catch (e) {}
  }
  function refreshTownInfo() {
    try {
      var tn = document.querySelector('.town-top b');
      if (tn && window.RG_TOWN && RG_TOWN.here) tn.textContent = RG_TOWN.here().n;
    } catch (e) {}
    var el = $('townInfo');
    if (!el || !RG.S) return;
    var v = ensureVillage();
    var f = festivalNow();
    var _ol = outLeft();
    if (window.LANG === 'en') {
      var _monN = (window.RG_I18N && RG_I18N.month) ? RG_I18N.month(RG.S.month) : RG.S.month;
      el.textContent = 'Age ' + RG.S.age + ' · ' + _monN + ' · ' + (_ol === 1 ? '1 outing left' : _ol + ' outings left') + ' · village fame ' +
        Math.round(v ? v.fame : 0) + (f ? ' · ' + ((window.RG_I18N && RG_I18N.t) ? RG_I18N.t(f.ico + ' ' + f.n) : f.ico + ' ' + f.n) : '') +
        (v && v.quest ? ' · 📜 quest in progress' : '');
    } else {
      el.textContent = RG.S.age + '세 ' + RG.S.month + '월 · 외출 ' + _ol + '회 남음 · 마을 명성 ' +
        Math.round(v ? v.fame : 0) + (f ? ' · ' + f.ico + ' ' + f.n : '') +
        (v && v.quest ? ' · 📜 의뢰 진행 중' : '');
    }
  }
  /* 버튼이 두 줄을 넘어 스크롤로 더 있다는 것을 아래쪽 흐림으로 알린다 */
  function markMore(box) {
    try { box.dataset.more = (box.scrollHeight > box.clientHeight + 2) ? '1' : '0'; } catch (e) {}
  }
  function refreshInteract() {
    var box = $('townInteract');
    if (!box) return;
    if (window.RG_TOWN && RG_TOWN.active && RG_TOWN.active()) {
      var tg2 = RG_TOWN.targets();
      var key2 = (RG_TOWN.id ? RG_TOWN.id() : '') + '|' + tg2.map(function (t) { return t.kind + ':' + (t.b ? t.b.id : (t.n ? t.n.id : '')) + (t.c ? t.c.n : ''); }).join('|');
      if (key2 !== town.nearKey || box.dataset.town2 !== '1') {
        town.nearKey = key2; box.dataset.town2 = '1';
        box.innerHTML = RG_TOWN.html(tg2);
        markMore(box);
        box.querySelectorAll('[data-t2]').forEach(function (b) {
          b.onclick = function () { try { RG_TOWN.action(b.getAttribute('data-t2')); } catch (e) { safeTalkClose(); } town.nearKey = ''; refreshInteract(); };
        });
      }
      return;
    }
    if (box.dataset.town2 === '1') { box.dataset.town2 = '0'; }
    var targets = nearTargets();
    var key = targets.map(function (t) {
      return t.kind + ':' + (t.b ? t.b.id : (t.n ? (t.n.npc || t.n.rival) : ''));
    }).join('|');
    if (!town.forceIx && key === town.nearKey) return;
    town.forceIx = 0;
    town.nearKey = key;
    var v = ensureVillage();
    var html = '';
    targets.forEach(function (t) {
      if (t.kind === 'building') {
        var d = distById(t.b.id) || { id: t.b.id, ico: t.b.ico || '🏠', label: t.b.label, unlock: null };
        var locked = distLocked(d);
        html += '<button class="town-act" data-tact="enter:' + t.b.id + '">' +
          (locked ? '🔒 ' : '') + d.ico + ' ' + t.b.label + ' 들어가기</button>';
        (BUILD_ACTIONS[t.b.id] || []).forEach(function (a) {
          html += '<button class="town-act alt" data-tact="act:' + t.b.id + ':' + a.id + '">' + a.ico + ' ' + a.n + '</button>';
        });
      } else if (t.kind === 'trade') {
        html += '<button class="town-act alt" data-tact="trade">⚖️ 교역 시세판 (특산품 매입·판매)</button>';
      } else if (t.kind === 'plaza') {
        (BUILD_ACTIONS.plaza || []).forEach(function (a) {
          html += '<button class="town-act alt" data-tact="act:plaza:' + a.id + '">' + a.ico + ' ' + a.n + '</button>';
        });
        html += '<button class="town-act alt" data-tact="news">📰 별빛 왕도 신문</button>';
        html += '<button class="town-act alt" data-tact="album">📔 성장 그림일기</button>';
      } else if (t.kind === 'npc' && t.n.npc) {
        var npc = NPCS[t.n.npc] || { n: '마을 사람' };
        html += '<button class="town-act" data-tact="talk:' + t.n.npc + '">💬 ' + npc.n + '에게 말 걸기 (친밀 ' + npcAff(t.n.npc) + ')</button>';
        if (v && v.quest) {
          var q = questById(v.quest.id);
          if (q && q.giver === t.n.npc && v.quest.prog >= q.need.n) {
            html += '<button class="town-act" data-tact="questdone">📜 의뢰 보고하기</button>';
          }
        } else {
          var offer = questOffer();
          if (offer && offer.giver === t.n.npc) {
            html += '<button class="town-act" data-tact="quest:' + offer.id + '">📜 의뢰 받기: ' + offer.n + '</button>';
          }
        }
        if (t.n.npc === 'merchant' && v && v.loot.length) {
          html += '<button class="town-act alt" data-tact="sell">🎒 전리품 팔기 (' + v.loot.length + '개)</button>';
        }
      } else if (t.kind === 'npc' && t.n.rival) {
        var bond = (RG.S.bond || {})[t.n.rival] || 0;
        html += '<button class="town-act" data-tact="rival:' + t.n.rival + '">💬 ' + t.n.n + '에게 말 걸기 (호감 ' + bond + ')</button>';
        html += '<button class="town-act alt" data-tact="promise:' + t.n.rival + '">⚔️ 무사수행 대결 약속</button>';
      } else if (t.kind === 'dock') {
        html += '<button class="town-act" data-tact="fish">🎣 낚시하기</button>';
        html += '<button class="town-act alt" data-tact="pantry">🎒 수확물·물고기</button>';
      } else if (t.kind === 'garden') {
        html += '<button class="town-act" data-tact="garden">🌱 텃밭·꽃밭 가꾸기</button>';
        html += '<button class="town-act alt" data-tact="pantry">🎒 수확물 팔기·선물</button>';
      } else if (t.kind === 'hill') {
        html += '<button class="town-act" data-tact="hike">⛰️ 전망대까지 오른다</button>';
      } else if (t.kind === 'ranch') {
        html += '<button class="town-act" data-tact="ranch">🐾 펫 목장 · 거래소</button>';
      } else if (t.kind === 'extra') {
        html += '<button class="town-act" data-tact="extra:' + t.e.id + '">' + t.e.ico + ' ' + t.e.label + ' 들어가기</button>';
      } else if (t.kind === 'booth') {
        var f = festivalNow();
        html += '<button class="town-act" data-tact="fest">' + f.ico + ' ' + f.n + ' 참가하기</button>';
      } else if (t.kind === 'gate') {
        html += '<button class="town-act" data-tact="night">' + (window.RG_NIGHT && RG_NIGHT.on() ? '☀️ 낮으로 돌아가기' : '🌙 밤 산책 나가기') + '</button>';
        if (window.RG_NIGHT && RG_NIGHT.on()) html += '<button class="town-act alt" data-tact="wish">🌠 유성우에 소원 빌기</button>';
        /* 다른 마을 이동은 아래 고정 버튼('다른 마을 이동 · 지도') 하나로 통일 — 같은 버튼을 두 번 두지 않는다 */
        html += '<button class="town-act alt" data-tact="home">🏠 저택으로 돌아가기</button>';
      } else if (t.kind === 'den') {
        var dnT = denState();
        html += '<button class="town-act" data-tact="den">' +
          (!nightUnlocked() ? '🔒 굳게 닫힌 지하 문'
            : (dnT && dnT.visited ? '🎴 사설 도박장 들어가기 (블랙잭·포커·바카라)' : '🎴 수상한 지하 문 열기')) + '</button>';
      }
    });
    box.innerHTML = html;
    markMore(box);
    if (targets.length) {
      var t0 = targets[0];
      if (t0.kind === 'building') { var _d0 = distById(t0.b.id); townLog(_d0 ? _d0.desc : ((t0.b && t0.b.label) || '건물')); }
      else if (t0.kind === 'npc') townLog(t0.n.npc ? JW(((NPCS[t0.n.npc] || {}).n || '마을 사람'), '이') + ' 가까이에 있습니다.' : JW(t0.n.n, '이') + ' 가까이에 있습니다.');
      else if (t0.kind === 'den') townLog(nightUnlocked()
        ? '등불 아래, 간판 없는 지하 문 틈으로 카드 섞는 소리와 낮은 웃음소리가 새어 나옵니다.'
        : '굳게 닫힌 지하 문입니다. 밤이 깊어져야 열릴 것 같습니다.');
      else if (t0.kind === 'booth') { var _f0 = festivalNow(); if (_f0) townLog(_f0.desc); }
    }
  }
  function townAction(tact) {
    if (window.RG_TOWN && RG_TOWN.active && RG_TOWN.active()) { try { RG_TOWN.action(tact); town.nearKey = ''; refreshInteract(); return; } catch (e) {} }
    var parts = tact.split(':');
    if (parts[0] === 'enter') {
      var d = distById(parts[1]);
      if (d && distLocked(d)) { RG.toast(distLockNote(d)); return; }
      if (window.RG_IN && RG_IN.open(parts[1])) return;
      if (d) visit(parts[1], { free: true });
    } else if (parts[0] === 'act') {
      buildingAction(parts[1], parts[2]);
      town.nearKey = ''; refreshInteract();
    } else if (parts[0] === 'talk') {
      var npc = NPCS[parts[1]];
      if (window.RG_TALK) RG_TALK.openTown(parts[1]);
      else if (npc) visitEvent(npc.district, npc.event);
      else visitEvent('plaza', '__fallback');
    } else if (parts[0] === 'rival') {
      if (window.RG_TALK) RG_TALK.openTown(parts[1]);
      else {
        var rn = TOWN_NPCS.filter(function (n) { return n.rival === parts[1]; })[0];
        if (rn) visitEvent(rn.district, rn.event);
        else visitEvent('plaza', '__fallback');
      }
    } else if (parts[0] === 'promise') {
      makePromise(parts[1]);
    } else if (parts[0] === 'quest') {
      acceptQuest(parts[1]);
      town.nearKey = ''; refreshInteract(); refreshTownInfo();
    } else if (parts[0] === 'questdone') {
      completeQuest();
      town.nearKey = ''; refreshInteract(); refreshTownInfo();
    } else if (parts[0] === 'fish') {
      try { if (window.RG_LIFE) RG_LIFE.fish(); } catch (e) {}
    } else if (parts[0] === 'garden') {
      try { if (window.RG_LIFE) RG_LIFE.garden(); } catch (e) {}
    } else if (parts[0] === 'hike') {
      try { if (window.RG_LIFE) RG_LIFE.hike(); } catch (e) {}
    } else if (parts[0] === 'pantry') {
      try { if (window.RG_LIFE) RG_LIFE.pantry(); } catch (e) {}
    } else if (parts[0] === 'news') {
      try { if (window.RG_NEWS) RG_NEWS.open(); } catch (e) {}
    } else if (parts[0] === 'album') {
      try { if (window.RG_ALBUM) RG_ALBUM.open(); } catch (e) {}
    } else if (parts[0] === 'night') {
      try { if (window.RG_NIGHT) RG_NIGHT.toggle(); town.nearKey = ''; refreshInteract(); } catch (e) {}
    } else if (parts[0] === 'wish') {
      try { if (window.RG_NIGHT) RG_NIGHT.openWish(); } catch (e) {}
    } else if (parts[0] === 'ranch') {
      try { if (window.RG_PET && RG_PET.openRanch) RG_PET.openRanch(); } catch (e) {}
    } else if (parts[0] === 'trade') {
      try { if (window.RG_STAGE2 && RG_STAGE2.trade) RG_STAGE2.trade(); } catch (e) {}
      town.nearKey = ''; refreshInteract();
    } else if (parts[0] === 'sell') {
      sellLoot();
      town.nearKey = ''; refreshInteract();
    } else if (parts[0] === 'fest') {
      openFestival();
    } else if (parts[0] === 'travel') {
      if (window.RG_TOWN) RG_TOWN.travel();
    } else if (parts[0] === 'home') {
      closeTown();
    } else if (parts[0] === 'den') {
      openDen();
    } else if (parts[0] === 'extra') {
      extraAction(parts[1]);
      town.nearKey = ''; refreshInteract();
    }
  }
  /* NPC 데이터가 없을 때 쓰는 기본 대사 */
  function fallbackEv() {
    return {
      id: '__fallback', who: '마을 사람', img: '', face: 'smile', voice: 'greet',
      say: { c: '안녕! 오늘도 마을에 놀러 왔구나.', t: '안녕하세요. 오늘 마을은 참 활기차네요.', a: '어서 오세요. 오늘도 좋은 날입니다.' },
      me: { c: '마을 사람이 웃으며 손을 흔들었다.', t: '마을 사람이 반갑게 인사를 건넸다.', a: '마을 사람이 정중히 고개를 숙였다.' },
      opts: [
        { label: { c: '인사하기', t: '인사 나누기', a: '인사 나누기' },
          out: { c: '인사를 나눴더니 기분이 좋아졌어요!', t: '짧은 인사였지만 마음이 따뜻해졌어요.', a: '정중한 인사를 주고받았습니다.' },
          fx: { charm: 1 }, aff: 1 },
        { label: { c: '마을 소식 묻기', t: '마을 소식 묻기', a: '마을 소식을 묻기' },
          out: { c: '재밌는 이야기를 들었어요!', t: '마을에서 요즘 무슨 일이 있는지 들었어요.', a: '마을의 근황을 차분히 들었습니다.' },
          fx: { sense: 1 }, aff: 1 }
      ]
    };
  }
  function visitEvent(districtId, eventId) {
    try {
      var d = distById(districtId) || DISTRICTS[0];
      if (distLocked(d)) { RG.toast(distLockNote(d)); return; }
      var ev = (EV[d.id] || []).filter(function (e) { return e.id === eventId; })[0] || fallbackEv();
      var ok = true;
      try { ok = !ev.cond || ev.cond(RG.S); } catch (e) { ok = true; }
      if (!ok) {
        RG.toast(ev.id === 'prince_meet' ? '왕자는 12세부터 광장에서 만날 수 있습니다'
          : ev.id === 'barkeep' ? '바텐더와는 17세부터 이야기할 수 있습니다'
          : ev.id === 'mage' ? '마법사 선생은 지력 40 또는 예술성 30부터 수업을 열어 줍니다'
          : '지금은 만날 수 없습니다');
        return;
      }
      questProgress('visit', d.id);
      var townEl = $('townLayer');
      if (townEl) townEl.hidden = true;
      try { if (RG.closeSheet) RG.closeSheet(); } catch (e) {}
      CUR = { d: d, pool: [ev], i: 0, seen: 0, stock: tradeStock(d.id), single: true };
      var layer = $('outLayer');
      if (!layer) throw new Error('outLayer missing');
      layer.hidden = false;
      if ($('outBg')) $('outBg').src = RG.A(d.bg);
      if ($('outName')) $('outName').textContent = d.n;
      if ($('outMood')) $('outMood').textContent = d.mood;
      refreshLeft();
      spawnPetals(d.id);
      nextEvent();
      try { if (RG.bgmScene) RG.bgmScene(d.id === 'night' ? 'night' : 'village'); } catch (e) {}
      try { RG.save(); } catch (e) {}
    } catch (e) {
      safeTalkClose();
    }
  }

  /* ================= 별빛 왕도 — 도트(Pixel Art) 렌더러 ================= */
  var townBgCache = null, townBgKey = '';
  function townPixelBg() {
    var season = RG.S.month >= 11 || RG.S.month <= 2 ? 'w' : (RG.S.month >= 9 ? 'a' : (RG.S.month >= 6 ? 's' : 'p'));
    var key = 'v6|' + season + '|' + (nightUnlocked() ? 1 : 0) + '|' + (festivalNow() ? 1 : 0);
    if (townBgCache && townBgKey === key) return townBgCache;
    var B = window.RG_PIX;
    var c = B.make(GW * 32, GH * 32), g = B.fit(c.getContext('2d'), false);
    for (var y = 0; y < GH; y++) for (var x = 0; x < GW; x++) B.tile(g, 'forest', 'grass', x, y, Math.floor(B.hash(x, y) * 3));
    function pave(x0, y0, w, h, kind) {
      for (var yy = y0; yy < y0 + h; yy++) for (var xx = x0; xx < x0 + w; xx++) {
        if (xx < 0 || yy < 0 || xx >= GW || yy >= GH) continue;
        B.tile(g, 'temple', kind === 'road' ? 'path' : 'stone', xx, yy, Math.floor(B.hash(xx, yy) * 3));
      }
    }
    /* --- 큰길: 동서 대로 + 남북 대로 --- */
    pave(1, 12, 38, 2, 'road');
    pave(19, 6, 2, 20, 'road');
    /* --- 광장 --- */
    pave(15, 8, 10, 9, 'plaza');
    /* --- 골목길 --- */
    pave(9, 5, 2, 8, 'road');      /* 신전 */
    pave(30, 5, 2, 8, 'road');     /* 학당 */
    pave(19, 5, 2, 4, 'road');     /* 왕성 */
    pave(4, 12, 2, 8, 'road');     /* 마탑·상점 */
    pave(10, 12, 2, 6, 'road');    /* 의상실 */
    pave(16, 12, 2, 6, 'road');    /* 길드 */
    pave(28, 12, 2, 6, 'road');    /* 대장간 */
    pave(35, 12, 2, 8, 'road');    /* 연병장·주점 */
    pave(5, 24, 30, 2, 'road');    /* 주거 구역 길 */
    /* --- 광장 상감 테두리 --- */
    for (var ring = 0; ring < 2; ring++) {
      var rr = 4.6 + ring * 0.9, cx0 = 19.9 * 32, cy0 = 12.2 * 32;
      for (var a = 0; a < 460; a++) {
        var ang = a / 460 * Math.PI * 2;
        B.rect(g, cx0 + Math.cos(ang) * rr * 32, cy0 + Math.sin(ang) * rr * 32 * 0.7, 3, 2, ring ? 'rgba(146,112,66,.5)' : 'rgba(250,238,206,.55)');
      }
    }
    /* --- 연못과 부두 (북동) --- */
    for (var py = 2; py < 6; py++) for (var px2 = 33; px2 < 38; px2++) {
      var inside = Math.pow((px2 - 35) / 2.6, 2) + Math.pow((py - 3.6) / 1.9, 2) < 1;
      if (!inside) continue;
      B.tile(g, 'forest', 'water', px2, py, Math.floor(B.hash(px2, py) * 3));
      if (py === 2 || py === 5) {
        B.rect(g, px2 * 32, py * 32 + (py === 2 ? 30 : 0), 32, 2, 'rgba(200,230,240,0.35)');
      }
    }
    /* 나무 부두 */
    for (var dyy = 0; dyy < 3; dyy++) {
      for (var dxx = 0; dxx < 2; dxx++) {
        B.tile(g, 'temple', 'wood' === 'wood' ? 'path' : 'path', 34 + dxx, 5 + dyy, dyy % 2);
        B.rect(g, (34 + dxx) * 32, (5 + dyy) * 32, 32, 1, 'rgba(60,40,20,0.35)');
      }
    }
    /* --- 북서 산길 (계단) --- */
    var hill = [[4, 12], [4, 11], [3, 10], [3, 9], [2, 8], [2, 7], [3, 6], [3, 5], [3, 4]];
    hill.forEach(function (hpt, hi) {
      for (var hy = -1; hy <= 1; hy++) for (var hx = -1; hx <= 1; hx++) {
        if (Math.abs(hx) + Math.abs(hy) > 1) continue;
        var tx = hpt[0] + hx, ty = hpt[1] + hy;
        if (tx < 1 || ty < 1 || tx >= GW || ty >= GH) continue;
        B.tile(g, 'forest', hi > 3 ? 'stone' : 'path', tx, ty, hi % 3);
      }
    });
    /* 바위 능선 */
    for (var ry2 = 1; ry2 < 8; ry2++) for (var rx2 = 1; rx2 < 8; rx2++) {
      if (Math.abs(rx2 - 4) + Math.abs(ry2 - 8) < 6) continue;
      if (B.hash(rx2 * 3, ry2 * 5) > 0.78) {
        var rp = B.prop('rock', 'forest', 0);
        g.drawImage(rp, rx2 * 32 + 16 - rp.width / 2, ry2 * 32 + 30 - rp.height);
      }
    }
    /* --- 텃밭 · 꽃밭 (남서) --- */
    for (var gy2 = 21; gy2 < 25; gy2++) for (var gx2 = 2; gx2 < 8; gx2++) {
      B.tile(g, 'forest', 'path', gx2, gy2, (gx2 + gy2) % 3);
      g.fillStyle = 'rgba(60,40,24,0.35)';
      g.fillRect(gx2 * 32 + 2, gy2 * 32 + 2, 28, 28);
      g.fillStyle = 'rgba(52,34,20,0.55)';
      for (var f2 = 0; f2 < 3; f2++) g.fillRect(gx2 * 32 + 4, gy2 * 32 + 8 + f2 * 8, 24, 2);
    }
    /* --- 나무·꽃·가로등·벤치 --- */
    var trees = [[1, 6], [1, 10], [12, 2], [24, 2], [38, 8], [38, 11], [1, 16], [12, 19], [24, 19], [38, 20],
      [1, 26], [13, 26], [25, 26], [38, 26], [7, 8], [31, 9], [6, 13], [33, 6], [12, 10], [27, 10]];
    trees.forEach(function (t) {
      if (t[0] >= 2 && t[0] <= 7 && t[1] >= 21 && t[1] <= 25) return;
      var pr = B.prop('tree', 'forest', Math.floor(B.hash(t[0], t[1]) * 3));
      g.drawImage(pr, t[0] * 32 + 16 - pr.width / 2, t[1] * 32 + 32 - pr.height + 4);
    });
    var lamps = [[15, 7], [23, 7], [15, 16], [23, 16], [17, 10], [22, 10], [9, 12], [30, 12], [4, 20], [35, 14], [10, 24], [29, 24]];
    lamps.forEach(function (l) {
      var pr = B.prop('lamp', 'forest', 0);
      g.drawImage(pr, l[0] * 32 + 16 - pr.width / 2, l[1] * 32 + 32 - pr.height + 4);
    });
    var benches = [[16, 9], [22, 9], [16, 15], [22, 15], [12, 13], [27, 13]];
    benches.forEach(function (b2) {
      var pr = B.prop('bench', 'forest', 0);
      g.drawImage(pr, b2[0] * 32 + 16 - pr.width / 2, b2[1] * 32 + 32 - pr.height + 4);
    });
    var beds = [[13, 9], [25, 9], [13, 15], [25, 15], [1, 13], [38, 13]];
    beds.forEach(function (b3) {
      for (var dy = 0; dy < 2; dy++) for (var dx = 0; dx < 2; dx++) {
        var x3 = b3[0] + dx, y3 = b3[1] + dy;
        B.rect(g, x3 * 32, y3 * 32, 32, 32, 'rgba(70,110,60,0.52)');
        B.px(g, x3 * 32 + 8, y3 * 32 + 10, '#e88aa8'); B.px(g, x3 * 32 + 10, y3 * 32 + 8, '#f7c6d6');
        B.px(g, x3 * 32 + 20, y3 * 32 + 18, '#e8d27a'); B.px(g, x3 * 32 + 18, y3 * 32 + 20, '#fff2c0');
      }
    });
    /* --- 분수대 --- */
    var fx = 19.9 * 32, fy = 12.2 * 32;
    B.ell(g, fx, fy + 20, 62, 30, 'rgba(0,0,0,0.20)');
    B.ell(g, fx, fy + 16, 60, 26, '#b9ac93');
    B.ell(g, fx, fy + 14, 54, 21, '#6aa6c4');
    B.ell(g, fx, fy + 14, 46, 17, '#a6dcef');
    B.ell(g, fx, fy + 12, 31, 11, '#cdeef8');
    /* --- 성문 --- */
    var gx = 19 * 32, gy3 = 26 * 32;
    B.rect(g, gx - 16, gy3 + 4, 96, 28, '#6b5a45');
    B.rect(g, gx - 16, gy3 + 4, 96, 4, '#8a7a5a');
    for (var gt = 0; gt < 2; gt++) {
      B.rect(g, gx + gt * 80, gy3 - 20, 28, 52, '#8a7a5a');
      B.rect(g, gx + gt * 80, gy3 - 20, 28, 4, '#a99a80');
      for (var bb = 0; bb < 3; bb++) B.rect(g, gx + gt * 80 + 2 + bb * 10, gy3 - 30, 8, 10, '#6b5a45');
    }
    B.rect(g, gx + 24, gy3 + 4, 32, 28, '#2a2030');
    for (var gi = 0; gi < 5; gi++) B.rect(g, gx + 26 + gi * 6, gy3 + 8, 2, 16, '#5a4a38');
    /* 지역 표지판 */
    function sign(x, y, label) {
      g.fillStyle = 'rgba(20,12,8,.62)';
      var w = Math.max(52, label.length * 11);
      roundRect(g, x * 32 + 16 - w / 2, y * 32 + 2, w, 16, 4); g.fill();
      g.fillStyle = '#f6e8c8';
      g.font = '600 11px "Pretendard",system-ui,sans-serif';
      g.textAlign = 'center';
      g.fillText(label, x * 32 + 16, y * 32 + 14);
    }
    sign(3, 6, '뒷산 산책로');
    sign(35, 7, '연못 · 낚시터');
    sign(4, 25, '텃밭 · 꽃밭');
    sign(19, 20, '주거 구역');
    sign(19, 8, '왕성 광장');
    townBgCache = c; townBgKey = key;
    return c;
  }

  function drawTown() {
    if (window.RG_TOWN && RG_TOWN.drawTown) { try { return RG_TOWN.drawTown(); } catch (e) { try { console.warn('town2', e); } catch (e2) {} } }
    var cv = $('townCanvas');
    if (!cv || !RG.S) return;
    var wrap = $('townWrap');
    var W = wrap.clientWidth, H = wrap.clientHeight;
    if (!W || !H) return;
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) {
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    }
    var ctx = cv.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var B = window.RG_PIX;
    B.fit(ctx, false);
    /* 한 아트 픽셀이 화면에서 몇 px인지 — 정수배로 그려 도트를 선명하게 */
    /* 아트 32px를 화면 픽셀에 1:1로 — 촘촘한 질감 유지 */
    var pxs = 1;
    var ts = 32;
    var ox = GW * ts <= W ? (W - ts * GW) / 2
      : Math.max(W - ts * GW, Math.min(0, W / 2 - (town.px + 0.5) * ts));
    var oy = GH * ts <= H ? (H - ts * GH) / 2
      : Math.max(H - ts * GH, Math.min(0, H / 2 - (town.py + 0.5) * ts));
    town.ts = ts; town.ox = ox; town.oy = oy;
    var X = function (x) { return ox + x * ts; };
    var Y = function (y) { return oy + y * ts; };
    var mono = '600 ' + Math.max(10, Math.round(ts * 0.34)) + 'px "Pretendard",system-ui,sans-serif';
    var monoB = '700 ' + Math.max(10, Math.round(ts * 0.34)) + 'px "Pretendard",system-ui,sans-serif';

    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#20301c'; ctx.fillRect(0, 0, W, H);
    var bg = townPixelBg();
    ctx.drawImage(bg, Math.round(ox), Math.round(oy), bg.width * pxs, bg.height * pxs);

    /* 밤 산책 연출 */
    var nightWalk = !!(window.RG_NIGHT && RG_NIGHT.on && RG_NIGHT.on());
    if (nightWalk) {
      ctx.fillStyle = 'rgba(12,10,38,0.62)';
      ctx.fillRect(0, 0, W, H);
      var gr = ctx.createRadialGradient(W / 2, H * 0.2, 10, W / 2, H * 0.2, W * 0.7);
      gr.addColorStop(0, 'rgba(180,200,255,0.16)');
      gr.addColorStop(1, 'rgba(120,140,220,0)');
      ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H);
    }
    /* 계절 색감 */
    var m = RG.S.month;
    ctx.fillStyle = m === 12 || m <= 2 ? 'rgba(225,238,255,.13)' : (m >= 9 && m <= 11 ? 'rgba(214,120,40,.08)' :
      (m >= 6 && m <= 8 ? 'rgba(255,196,80,.05)' : 'rgba(255,170,200,.05)'));
    ctx.fillRect(0, 0, W, H);
    /* 밤 골목 음영 */
    ctx.fillStyle = nightUnlocked() ? 'rgba(20,14,44,.26)' : 'rgba(10,8,24,.42)';
    ctx.fillRect(X(32), Y(14), ts * 7, ts * 11);
    for (var li = 0; li < 5; li++) {
      var lx = X(33.4 + li * 1.1), ly = Y(20.6);
      var grad = ctx.createRadialGradient(lx, ly, 0, lx, ly, ts * 0.7);
      grad.addColorStop(0, 'rgba(255,205,110,.5)'); grad.addColorStop(1, 'rgba(255,205,110,0)');
      ctx.fillStyle = grad; ctx.beginPath(); ctx.arc(lx, ly, ts * 0.7, 0, 7); ctx.fill();
    }
    if (!nightUnlocked()) {
      ctx.fillStyle = '#f3e7cf'; ctx.font = monoB; ctx.textAlign = 'center';
      ctx.fillText('🔒 밤 마을', X(35.5), Y(16.6));
    }

    /* 건물 */
    BUILDINGS.forEach(function (b) {
      var bx = X(b.x + 0.5), by = Y(b.y), bw = ts * (b.w - 1), bh = ts * b.h;
      B.ell(ctx, bx + bw / 2, by + bh - ts * 0.15, bw * 0.46, ts * 0.16, 'rgba(0,0,0,0.28)');
      var img = B.building(b.build || 'inn');
      var bsc = Math.min(bw / img.width, bh / img.height);
      var bdw = Math.round(img.width * bsc), bdh = Math.round(img.height * bsc);
      ctx.drawImage(img, Math.round(bx + (bw - bdw) / 2), Math.round(by + bh - bdh), bdw, bdh);
      /* 이름표 대신 그림 간판 */
      if (window.RG_TA && RG_TA.sign) {
        var sk2 = (RG_TA.signOf ? RG_TA.signOf(b.id) : 'home');
        var ss2 = Math.max(1.0, Math.min(1.5, ts / 28));
        RG_TA.sign(ctx, sk2, X(b.door.x + 0.5), Y(b.door.y) - 20 * ss2, ss2);
      }
      /* 문 표시 */
      var pulse = 0.5 + Math.sin(Date.now() / 380) * 0.3;
      ctx.fillStyle = 'rgba(255,214,120,' + pulse + ')';
      ctx.beginPath(); ctx.arc(X(b.door.x + 0.5), Y(b.door.y + 0.5), Math.max(3, ts * 0.14), 0, 7); ctx.fill();
    });
    /* 문 바로 코앞에서만 작게 건물 이름 */
    BUILDINGS.forEach(function (b) {
      if (!b.label) return;
      if (Math.abs(town.px - b.door.x) > 0.62) return;
      if (Math.abs(town.py - (b.door.y + 1)) > 0.78) return;
      ctx.font = '600 ' + Math.max(9, Math.round(ts * 0.30)) + 'px "Pretendard",system-ui,sans-serif';
      ctx.textAlign = 'center';
      var nmw = ctx.measureText(b.label).width + ts * 0.30;
      var nmx = Math.max(nmw / 2 + 2, Math.min(W - nmw / 2 - 2, X(b.door.x + 0.5)));
      var nmy = Y(b.door.y) - ts * 0.28;
      ctx.fillStyle = 'rgba(14,9,18,0.62)';
      roundRect(ctx, nmx - nmw / 2, nmy - ts * 0.30, nmw, ts * 0.34, ts * 0.10); ctx.fill();
      ctx.fillStyle = 'rgba(246,232,200,0.92)';
      ctx.fillText(b.label, nmx, nmy - ts * 0.055);
    });

    /* 작은 가게 · 학당 */
    EXTRA_DOORS.forEach(function (e) {
      var bx = X(e.bx), by = Y(e.by), bw = ts * e.w, bh = ts * e.h;
      B.ell(ctx, bx + bw / 2, by + bh - ts * 0.1, bw * 0.44, ts * 0.14, 'rgba(0,0,0,0.26)');
      var eb = B.building(e.build);
      var esc = Math.min(bw / eb.width, (bh + ts * 0.3) / eb.height);
      ctx.drawImage(eb, Math.round(bx + (bw - eb.width * esc) / 2), Math.round(by + bh - eb.height * esc + ts * 0.0), Math.round(eb.width * esc), Math.round(eb.height * esc));
      if (window.RG_TA && RG_TA.sign) {
        RG_TA.sign(ctx, (RG_TA.signOf ? RG_TA.signOf(e.build) : 'home'), bx + bw / 2, by + bh - ts * 0.1 - 13, 1);
      }
    });
    /* 분수 물결 */
    var wfx = X(19.9), wfy = Y(12.2) + ts * 0.35;
    for (var wi = 0; wi < 3; wi++) {
      B.rect(ctx, wfx - ts * 0.55 + wi * ts * 0.35, wfy + Math.sin(Date.now() / 300 + wi) * 2, ts * 0.22, 2, 'rgba(220,250,255,0.55)');
    }
    if (nightWalk) {
      for (var ff = 0; ff < 26; ff++) {
        var fx3 = X((ff * 1.7 + (Date.now() / 2600) % 4) % 38);
        var fy3 = Y(9 + ((ff * 2.3) % 15)) + Math.sin(Date.now() / 640 + ff) * 8;
        var al = 0.35 + 0.4 * Math.abs(Math.sin(Date.now() / 700 + ff));
        ctx.fillStyle = 'rgba(220,255,150,' + al.toFixed(2) + ')';
        ctx.fillRect(fx3, fy3, 2, 2);
      }
    }
    B.rect(ctx, wfx - 2, Y(10.8), 3, ts * 0.9, '#c4bcab');
    B.ell(ctx, wfx, Y(10.7), ts * 0.3, ts * 0.12, '#dde8ea');
    /* 광장 표지 */
    ctx.font = monoB; ctx.fillStyle = 'rgba(18,12,8,.72)';
    var pl = '⛲ 왕성 앞 광장';
    var pw = Math.min(ctx.measureText(pl).width + ts * 0.3, W - 4);
    var px2 = Math.max(2, Math.min(X(19.9) - pw / 2, W - pw - 2));
    roundRect(ctx, px2, Y(10.2), pw, ts * 0.42, ts * 0.1); ctx.fill();
    ctx.fillStyle = '#f6e8c8'; ctx.textAlign = 'center';
    ctx.fillText(pl, px2 + pw / 2, Y(10.2) + ts * 0.3);

    /* 사설 도박장 지하 문 */
    (function () {
      var dx = X(DEN_DOOR.x), dy = Y(DEN_DOOR.y);
      var glow = ctx.createRadialGradient(dx + ts * 0.5, dy + ts * 0.4, 0, dx + ts * 0.5, dy + ts * 0.4, ts * 0.9);
      glow.addColorStop(0, 'rgba(255,190,90,.42)'); glow.addColorStop(1, 'rgba(255,190,90,0)');
      ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(dx + ts * 0.5, dy + ts * 0.4, ts * 0.9, 0, 7); ctx.fill();
      B.rect(ctx, dx + ts * 0.18, dy + ts * 0.2, ts * 0.64, ts * 0.8, '#241428');
      B.rect(ctx, dx + ts * 0.18, dy + ts * 0.2, ts * 0.64, 2, '#6b4a2e');
      B.px(ctx, dx + ts * 0.5, dy + ts * 0.28, '#ffd98a');
      ctx.font = mono; ctx.textAlign = 'center';
      var dl = !nightUnlocked() ? '🔒 ???' : (denState() && denState().visited ? '🎴 도박장' : '🎴 수상한 문');
      var dw = ctx.measureText(dl).width + ts * 0.28;
      ctx.fillStyle = 'rgba(16,8,20,.85)';
      roundRect(ctx, dx + ts * 0.5 - dw / 2, dy + ts * 1.0, dw, ts * 0.4, ts * 0.1); ctx.fill();
      ctx.fillStyle = '#f6e8c8'; ctx.fillText(dl, dx + ts * 0.5, dy + ts * 1.3);
    })();
    /* 축제 부스 */
    var f = festivalNow();
    if (f) {
      var bx2 = X(BOOTH.x), by2 = Y(BOOTH.y);
      B.rect(ctx, bx2 + 2, by2 + 2, ts - 4, ts * 0.5, '#a8443f');
      for (var si = 0; si < 4; si++) B.rect(ctx, bx2 + 4 + si * (ts - 8) / 4, by2 + 3, (ts - 10) / 4, ts * 0.16, '#f2e6c8');
      B.rect(ctx, bx2 + 2, by2 + ts * 0.5, ts - 4, ts * 0.5, '#c9a253');
      B.rect(ctx, bx2 + 4, by2 + ts * 0.5, 2, ts * 0.5, '#8a6a3a');
      B.rect(ctx, bx2 + ts - 6, by2 + ts * 0.5, 2, ts * 0.5, '#8a6a3a');
      ctx.font = monoB; ctx.textAlign = 'center'; ctx.fillStyle = '#fff0c8';
      ctx.fillText(f.ico, bx2 + ts / 2, by2 + ts * 1.12);
    }
    /* NPC */
    var spriteFor = {
      prince: 'prince', bard: 'bard', merchant: 'merchant', smith: 'smith', priest: 'priest',
      nun: 'nun', mage: 'mage', librarian: 'librarian', instructor: 'instructor', barkeep: 'barkeep', informant: 'informant'
    };
    var rivalCol = {
      lea: { hair: '#e2c07a', hairD: '#b08d4a', dress: '#b0708a', dressD: '#7f4a60', cape: '#6a3a52' },
      kailyn: { hair: '#c9a26a', hairD: '#8a6a3a', dress: '#6b7a90', dressD: '#46536a', cape: '#3d4a60' },
      luna: { hair: '#8a6ac9', hairD: '#5a408a', dress: '#4a5a9a', dressD: '#33406f', cape: '#2a3358' }
    };
    TOWN_NPCS.forEach(function (n, i) {
      var cx = X(n.x + 0.5), cy = Y(n.y + 1);
      var spr, kind = spriteFor[n.npc] || 'traveler';
      if (n.rival) spr = B.rival(n.rival, rivalCol[n.rival] || rivalCol.lea, 'down', Math.floor(Date.now() / 520 + i) % 3);
      else spr = B.npc(kind, Math.floor(Date.now() / 520 + i) % 3);
      /* 키 기준은 towns_extra 와 같다 — 또래 라이벌은 세라와 어깨를 나란히,
         일반 NPC는 머리 하나만 크게(45px). 캔버스 높이가 달라도 화면 키는 같다. */
      var band = RG.stageOf(RG.S.age);
      var wPx = n.rival ? B.peerPx(band) : B.npcPx(kind);
      var sc = B.fitH(spr, wPx) * pxs;
      B.ell(ctx, cx, cy, ts * 0.28, ts * 0.09, 'rgba(0,0,0,0.32)');
      B.drawSpr(ctx, spr, cx, cy, sc, false);
      if (!n.rival) B.npcProp(ctx, kind, cx, cy, false, sc);
      var name = n.npc ? ((NPCS[n.npc] || {}).n || '마을 사람') : n.n;
      var aff = n.npc ? npcAff(n.npc) : ((RG.S.bond || {})[n.rival] || 0);
      var lab2 = name + (aff >= 90 ? ' 💛' : (aff >= 50 ? ' ✨' : ''));
      ctx.font = mono;
      var nw = ctx.measureText(lab2).width + ts * 0.3;
      var boxY = cy - (spr ? spr.height * sc : 48) - ts * 0.5;
      ctx.fillStyle = 'rgba(18,12,8,.8)';
      roundRect(ctx, cx - nw / 2, boxY, nw, ts * 0.4, ts * 0.1); ctx.fill();
      ctx.fillStyle = '#f6e8c8'; ctx.textAlign = 'center';
      ctx.fillText(lab2, cx, boxY + ts * 0.29);
      if (Math.abs(Math.round(town.px) - n.x) + Math.abs(Math.round(town.py) - n.y) <= 1) {
        B.rect(ctx, cx - 6, boxY - 10, 12, 9, '#f6efdc');
        B.rect(ctx, cx - 6, boxY - 10, 12, 1, '#b58b4a'); B.rect(ctx, cx - 6, boxY - 2, 12, 1, '#b58b4a');
        B.px(ctx, cx - 3, boxY - 7, '#5a4028'); B.px(ctx, cx + 2, boxY - 7, '#5a4028');
        B.rect(ctx, cx - 2, boxY - 5, 4, 1, '#5a4028');
      }
    });
    /* 세라 */
    var px = X(town.px + 0.5), py = Y(town.py + 1);
    var fr = town.moving ? (1 + Math.floor(town.bob / 1.8) % 3) : 0;
    var girl = B.girl(RG.stageOf(RG.S.age), RG.outfitOf(), town.dir || 'down', fr);
    var gsc = (B.girlScale ? B.girlScale(RG.stageOf(RG.S.age)) : 0.6) * pxs;
    var petBehind = false;
    var ppx3 = 0, ppy3 = 0;
    if (window.RG_PET && RG_PET.hasPet && RG_PET.hasPet() && town.pet) {
      petBehind = town.pet.y <= town.py;
      ppx3 = X(town.pet.x + 0.5); ppy3 = Y(town.pet.y + 1);
      if (petBehind) RG_PET.drawFollow(ctx, ppx3, ppy3, Date.now(), town.moving, town.dir === 'side' && town.face > 0);
    }
    if (B.footShadow) B.footShadow(ctx, px, py - 1, ts, 0.34);
    else B.ell(ctx, px, py - 2, ts * 0.26, ts * 0.10, 'rgba(0,0,0,0.34)');
    B.drawSpr(ctx, girl, px, py, gsc, town.dir === 'side' && town.face < 0);
    if (!petBehind && ppx3) RG_PET.drawFollow(ctx, ppx3, ppy3, Date.now(), town.moving, town.dir === 'side' && town.face > 0);
    /* 상호작용 링 */
    var targets = nearTargets();
    if (targets.length) {
      ctx.strokeStyle = 'rgba(255,220,140,' + (0.6 + Math.sin(Date.now() / 300) * 0.35) + ')';
      ctx.lineWidth = Math.max(2, ts * 0.06);
      ctx.beginPath();
      ctx.ellipse(px, py, ts * 0.42, ts * 0.18, 0, 0, 7);
      ctx.stroke();
    }
  }
  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  function townStep(tsNow) {
    if (!townSession) return;
    try { townFrame(tsNow); }
    catch (err) {
      town.held = null;
      if (window.console && console.warn) console.warn('townStep', err);
    }
    if (!townSession) return;
    town.raf = requestAnimationFrame(townStep);
  }
  function townFrame(tsNow) {
    var dt = Math.min(0.05, (tsNow - town.last) / 1000 || 0.016);
    town.last = tsNow;
    var speed = 4.2; /* 칸/초 */
    var dx = 0, dy = 0;
    /* 어떤 이유로든 막힌 칸에 서 있으면 먼저 빈 칸으로 빠져나온다 — 걸음이 잠기는 일 없음 */
    if (pointBlocked(town.px, town.py)) {
      var esc = freeNear(town.px, town.py, 8);
      if (!tileBlocked(esc.x, esc.y)) { town.px = esc.x; town.py = esc.y; town.path = []; town.held = null; }
    }
    var _busy = !!(window.RG_LIFE && RG_LIFE.busy && RG_LIFE.busy());
    if (_busy) town.held = null;
    /* 안전망： 생활 모드가 아닌데 .life-on 이 남아 있으면(예전 버그·예외) 방향키를 되살린다 */
    if (!_busy) {
      var _lw = $('townLayer');
      if (_lw && _lw.classList.contains('life-on')) {
        _lw.classList.remove('life-on');
        var _lb = $('lifeBar'); if (_lb) { _lb.hidden = true; _lb.innerHTML = ''; }
      }
    }
    if (town.held) {
      town.path = [];
      var d = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[town.held];
      var nx = town.px + d[0] * speed * dt;
      var ny = town.py + d[1] * speed * dt;
      if (!pointBlocked(nx, town.py)) town.px = nx;
      if (!pointBlocked(town.px, ny)) town.py = ny;
      var _rvDm = (window.RG_RV && RG_RV.dims) ? RG_RV.dims() : null;
      var _gwC = _rvDm ? _rvDm.w : GW, _ghC = _rvDm ? _rvDm.h : GH;
      town.px = Math.max(1, Math.min(_gwC - 2, town.px));
      town.py = Math.max(0, Math.min(_ghC - 1, town.py));
      if (d[0]) { town.face = d[0] > 0 ? 1 : -1; town.dir = 'side'; }
      else if (d[1]) town.dir = d[1] < 0 ? 'up' : 'down';
      dx = d[0]; dy = d[1];
    } else if (town.path.length) {
      var target = town.path[0];
      var vx = target.x - town.px, vy = target.y - town.py;
      var dist = Math.hypot(vx, vy);
      var move = speed * dt;
      if (dist <= move) {
        town.px = target.x; town.py = target.y;
        town.path.shift();
      } else {
        town.px += vx / dist * move;
        town.py += vy / dist * move;
      }
      if (Math.abs(vx) > 0.05) { town.face = vx > 0 ? 1 : -1; }
      if (Math.abs(vx) > Math.abs(vy)) town.dir = 'side'; else if (Math.abs(vy) > 0.05) town.dir = vy < 0 ? 'up' : 'down';
      dx = vx; dy = vy;
    }
    town.moving = !!(dx || dy);
    if (town.moving) town.bob += dt * 11;
    /* 바다에서는 배가 관성·해류·소용돌이에 따라 움직인다 */
    try {
      if (window.RG_SEA && window.RG_TOWN && RG_TOWN.id && RG_TOWN.id() === 'sea') {
        RG_SEA.step(town, dt);
        town.dir = town.held ? town.dir : town.dir;
      }
    } catch (eSea) {}

    /* 문 바로 앞에서 위로 걸으면 그 건물로 들어간다 (들어간 경우 프레임을 마친다) */
    if (town.exitArmed === false) {
      if (town.held === 'up') town.exitSeenUp = true;
      else if (town.exitSeenUp) { town.exitArmed = true; town.exitLk = 0; }
    }
    if (town.held === 'up' && !town.path.length) {
      var _db = doorInFront();
      if (_db && !exitLocked() && autoCdOk() && enterBuildingAuto(_db)) return;
    }
    /* 펫이 반 걸음 뒤에서 따라온다 */
    if (window.RG_PET && RG_PET.hasPet && RG_PET.hasPet()) {
      if (!town.pet) town.pet = { x: town.px + 1.15, y: town.py + 0.34 };
      /* 뒤·옆 대각선 자리로 따라온다 (딸 머리 위에 겹치지 않게) */
      /* 펫은 딸의 '뒤' 반 걸음 — 보는 쪽(face) 반대편에 선다 */
      var tx2 = town.px + (town.face > 0 ? -1.15 : 1.15), ty2 = town.py + 0.34;
      var pdx = tx2 - town.pet.x, pdy = ty2 - town.pet.y;
      var pd = Math.hypot(pdx, pdy);
      if (pd > 0.3) {
        var mv = Math.min(pd, speed * 1.35 * dt);
        town.pet.x += pdx / pd * mv; town.pet.y += pdy / pd * mv;
      }
    }
    drawTown();
    /* 계절 공기(꽃잎·반딧불·낙엽·눈)와 길거리 잠깐 이벤트 */
    try { if (window.RG_STREET) { RG_STREET.tick(dt, town.moving); RG_STREET.drawOn(); } } catch (e) {}
    if (!_busy) refreshInteract();
    try {
      if (window.RG_LIFE && RG_LIFE.mode && RG_LIFE.mode() === 'hike' && !town.path.length) {
        if (!town._hikeDone) { town._hikeDone = 1; RG_LIFE.hikeTop(); }
      } else if (!town.path.length) town._hikeDone = 0;
    } catch (e) {}
  }
  function showTown() {
    var layer = $('townLayer');
    if (!layer) return;
    /* 세션이 없으면 캔버스를 비운 채 띄우지 않는다 — 연두 단색 사각형 방지 */
    if (!townSession) { layer.hidden = true; return; }
    layer.hidden = false;
    town.nearKey = '';
    town.forceIx = 1;
    try { refreshTownInfo(); refreshInteract(); } catch (e) { if (window.console && console.warn) console.warn('showTown', e); }
    cancelAnimationFrame(town.raf);
    town.last = performance.now();
    town.raf = requestAnimationFrame(townStep);
  }
  /* 마을 세션 열기 — spawn·배경음·상태 초기화를 한 곳에서 (openTown·실내 나가기 공용) */
  function beginTownSession(charge) {
    if (townSession) return true;
    ensureVillage();
    recomputeBonus();
    if (charge && outLeft() > 0) {
      var st = outState();
      st.n++;
      try { RG.applyFx({ stress: 1 }); } catch (e) {}
    }
    townSession = true;
    var _sp = (window.RG_TOWN && RG_TOWN.here) ? RG_TOWN.here().spawn : { x: 19, y: 25 };
    if (window.RG_RV && RG_RV.spawnFor) { var _spv = RG_RV.spawnFor(window.RG_TOWN && RG_TOWN.id ? RG_TOWN.id() : 'byeolbit'); if (_spv) _sp = _spv; }
    else if (window.RG_TOWN && RG_TOWN.id && RG_TOWN.id() === 'byeolbit') _sp = { x: 19, y: 25 };
    var _fs = freeNear(_sp.x, _sp.y);
    town.px = _fs.x; town.py = _fs.y; town.path = [];
    try { if (RG.bgmScene) RG.bgmScene('village'); } catch (e2) {}
    return true;
  }
  function openTown() {
    if (!RG.S || RG.S.ended) return;
    RC_setLast('village');
    ensureVillage();
    recomputeBonus();
    if (!townSession) {
      if (outLeft() <= 0) { RG.toast('이번 달 외출을 다 썼습니다. 다음 순에 다시 나설 수 있습니다'); return; }
      if (!beginTownSession(1)) return;
    }
    showTown();
    consumeCelebrate();
    refreshTownInfo();
    RG.save();
  }
  function closeTown() {
    try { if (window.RG_LIFE && RG_LIFE.close) RG_LIFE.close(); } catch (e) {}
    townSession = false;
    town.held = null; town.path = [];
    cancelAnimationFrame(town.raf);
    var layer = $('townLayer');
    if (layer) layer.hidden = true;
    try { if (RG.bgmScene) RG.bgmScene(''); } catch (e) {}
    try { RG.save(); RG.renderAll(); } catch (e) {}
    RG.toast('저택으로 돌아왔습니다');
    /* 마을을 닫아 집에 돌아온 순간, 미뤄 둔 카드(목표·사건)를 이어서 띄운다 */
    try { if (window.RG && RG.fun && RG.fun.pumpSoon) RG.fun.pumpSoon(); } catch (e) {}
  }
  function bindTown() {
    var layer = $('townLayer');
    if (!layer || layer.dataset.bound) return;
    layer.dataset.bound = '1';
    $('townHome').addEventListener('click', closeTown);
    $('townQuick').addEventListener('click', function () { openVillage(); });
    $('townBoard').addEventListener('click', function () { boardSheet(); });
    $('townInteract').addEventListener('click', function (e) {
      var btn = e.target.closest('[data-tact]');
      if (btn) { try { townAction(btn.dataset.tact); } catch (err) { safeTalkClose(); } }
    });
    var dpad = $('townDpad');
    if (dpad) dpad.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    /* 방향 버튼 — 터치·포인터·마우스 어느 쪽으로 와도 먹히게 3중으로 받는다.
       2026-12-13: 카카오톡 인앱 브라우저에서 pointer 이벤트가 스크롤 제스처로
       취소되며 '방향키가 말을 안 듣던' 증상 → touchstart 를 passive:false 로
       직접 받아 기본 스크롤을 막고, 손을 떼면 한 칸 보정 걷기를 한다. */
    function releaseAllHeld() { town.held = null; }
    if (dpad) dpad.querySelectorAll('[data-tmv]').forEach(function (btn) {
      var dir = btn.dataset.tmv;
      var pressed = false, pressT = 0, pressX = 0, pressY = 0;
      var start = function (e) {
        if (e) {
          if (e.cancelable && e.preventDefault) e.preventDefault();
          if (e.stopPropagation) e.stopPropagation();
        }
        if (pressed) return;
        pressed = true; pressT = Date.now();
        pressX = town.px; pressY = town.py;
        town.held = dir; town.path = [];
        /* 손가락이 버튼 밖으로 조금 흘러도 계속 걷도록 (지원되는 곳에서만) */
        if (e && e.pointerId != null && btn.setPointerCapture) { try { btn.setPointerCapture(e.pointerId); } catch (er) {} }
      };
      var end = function (e) {
        if (e && e.stopPropagation) e.stopPropagation();
        if (!pressed) return;
        pressed = false;
        if (town.held === dir) town.held = null;
        /* 아주 짧게 눌렀는데 한 칸도 못 움직였으면(이벤트가 끊긴 경우 포함)
           한 칸은 반드시 걷게 한다 — '눌러도 안 움직인다'를 막는다 */
        var moved = Math.abs(town.px - pressX) + Math.abs(town.py - pressY);
        if (moved < 0.6 && Date.now() - pressT < 600) moveStep(dir);
      };
      btn.addEventListener('touchstart', start, { passive: false });
      btn.addEventListener('pointerdown', start);
      btn.addEventListener('mousedown', start);
      btn.addEventListener('touchend', end, { passive: false });
      btn.addEventListener('pointerup', end);
      btn.addEventListener('mouseup', end);
      btn.addEventListener('touchcancel', end);
      btn.addEventListener('pointercancel', end);
      btn.addEventListener('mouseleave', end);
      btn.addEventListener('lostpointercapture', end);
      btn.addEventListener('click', function (e) { if (e && e.preventDefault) e.preventDefault(); });
      btn.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    });
    /* 어떤 경로로 손을 떼든 held 가 남아 혼자 걷지 않게 */
    ['pointerup', 'touchend', 'touchcancel', 'pointercancel', 'mouseup', 'blur'].forEach(function (ev) {
      window.addEventListener(ev, releaseAllHeld);
    });
    document.addEventListener('visibilitychange', function () { if (document.hidden) releaseAllHeld(); });
    var wrap = $('townWrap');
    var touch = null;
    wrap.addEventListener('pointerdown', function (e) {
      touch = { x: e.clientX, y: e.clientY, t: Date.now() };
    });
    wrap.addEventListener('pointerup', function (e) {
      if (!touch) return;
      var dx = e.clientX - touch.x, dy = e.clientY - touch.y;
      var adx = Math.abs(dx), ady = Math.abs(dy);
      if (Math.max(adx, ady) > 28) {
        /* 스와이프: 그 방향으로 세 칸 */
        var t = townTile();
        if (adx > ady) goToTile(t.x + (dx > 0 ? 3 : -3), t.y);
        else goToTile(t.x, t.y + (dy > 0 ? 3 : -3));
      } else {
        /* 탭: 그곳으로 이동 */
        var rect = wrap.getBoundingClientRect();
        var ts = town.ts || 24, ox = town.ox || 0, oy = town.oy || 0;
        var tx = Math.floor((e.clientX - rect.left - ox) / ts);
        var ty = Math.floor((e.clientY - rect.top - oy) / ts);
        goToTile(tx, ty);
      }
      touch = null;
    });
    document.addEventListener('keydown', function (e) {
      if (!townSession || layer.hidden) return;
      /* 시트가 '화면에 보일 때'만 막는다 — 닫힌 시트(hidden=false, display:none)가 남아
         키보드 방향키를 통째로 막던 문제 */
      var sheet = document.querySelector('.sheet-wrap');
      if (sheet && !sheet.hidden && sheet.offsetParent) return;
      var map = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right',
        w: 'up', s: 'down', a: 'left', d: 'right' };
      if (map[e.key]) { town.held = map[e.key]; e.preventDefault(); }
    });
    document.addEventListener('keyup', function (e) {
      var map = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right',
        w: 'up', s: 'down', a: 'left', d: 'right' };
      if (map[e.key] && town.held === map[e.key]) town.held = null;
    });
  }

  /* ================= 이벤트 연결 ================= */
  RG.cmds = RG.cmds || {};
  RG.cmds.out = openTown;
  RG.acts = RG.acts || {};
  RG.acts.out = function (id) { visit(id, { free: townSession }); };
  RG.acts.vboard = function (id) { boardAction(id); };
  bindTown();
  RG.village = { open: openVillage, openTown: openTown, visit: visit, visitEvent: visitEvent, townAction: townAction,
    npcs: NPCS, townNpcs: TOWN_NPCS, districts: DISTRICTS, outLeft: outLeft,
    tradeStock: tradeStock, npcAff: npcAff, priceFactor: priceFactor, questOffer: questOffer,
    buildingAction: buildingAction,
    openDen: openDen, denHalls: DEN_HALLS, festivalNow: festivalNow, nightUnlocked: nightUnlocked, openFestival: openFestival,
    openDen: openDen, denState: denState, denTables: DEN_TABLES, denGames: DEN_GAMES,
    pokerEval: pokerEval, pokerCompare: pokerCompare, bacTotal: bacTotal, bacBankerDraws: bacBankerDraws };
  window.RG_VILLAGE = {
    priceFactor: priceFactor, priceNote: priceNote,
    questArea: questArea, areaUnlockedByVillage: areaUnlockedByVillage,
    onTripStart: onTripStart, onTripReturn: onTripReturn,
    adventureNote: adventureNote, nightUnlocked: nightUnlocked,
    npcAff: npcAff, ensureVillage: ensureVillage,
    buildingAction: buildingAction,
    openDen: openDen, denHalls: DEN_HALLS, denState: denState,
    openFestival: openFestival, festivalNow: festivalNow, festPlayed: festPlayed,
    showTown: function () { try { showTown(); } catch (e) {} },
    leaveRoom: function (bid) { try { leaveRoom(bid); showTown(); } catch (e) {} },
    doorInFront: doorInFront,
    exitGrace: exitGrace,
    openTown: function () { try { openTown(); } catch (e) {} },
    closeTown: function () { try { closeTown(); } catch (e) {} },
    visitDistrict: function (id) { try { visit(id, {}); } catch (e) {} },
    townPos: function (x, y) { if (x != null) { town.px = x; town.py = y; town.path = []; town.nearKey = ''; } return { x: town.px, y: town.py }; },
    /* 개발·검증용: 위치를 옮긴 뒤 상호작용 버튼/로그를 즉시 다시 계산 */
    refreshActs: function () { town.nearKey = ''; try { refreshInteract(); refreshTownInfo(); } catch (e) {} },
    openFast: openVillage,
    buildings: BUILDINGS,
    townNpcs: TOWN_NPCS,
    state: function () { return town; },
    freeNear: freeNear,
    session: function () { return townSession; }
  };

  /* 화면 버튼 */
  function bind() {
    var back = $('outBack');
    if (back) back.addEventListener('click', function () { RG.sfx && RG.sfx.click(); exitVisit(); });
    var bg = $('outBackToMenu');
    if (bg) bg.addEventListener('click', function () { exitVisit(); openVillage(); });
    var b2 = $('btnOutMenu');
    if (b2) b2.addEventListener('click', function () { RG.sfx && RG.sfx.click(); openVillage(); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bind);
  else bind();
})();
