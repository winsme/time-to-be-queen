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
    return a <= 12 ? 'child' : (a <= 15 ? 'teen' : 'adult');
  }
  /* 나이대별 한 줄: V(child, teen, adult) */
  function V(c, t, a) { var s = stage(); return s === 'child' ? c : (s === 'teen' ? t : a); }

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
      id: 'plaza', n: '왕성 앞 광장', ico: '🏰', bg: 'assets/village_plaza.webp',
      mood: '깃발이 펄럭이는 돌바닥. 왕성의 종소리가 발밑까지 울린다.',
      who: ['왕·왕비 행차', '왕자', '레아'],
      gain: '기품 · 매력 · 왕실 인연',
      unlockAge: 0, minAge: 10
    },
    {
      id: 'mart', n: '번화가 · 상점가', ico: '🏮', bg: 'assets/village_market.webp',
      mood: '구운 빵과 향신료 냄새, 값 부르는 소리. 하루가 가장 빨리 흐르는 곳.',
      who: ['수상한 상인', '음유시인', '길거리 아이', '스카우트'],
      gain: '골드 · 감수성 · 희귀 물품',
      unlockAge: 0, minAge: 10
    },
    {
      id: 'barracks', n: '기사단 연병장', ico: '⚔️', bg: 'assets/village_barracks.webp',
      mood: '쇳소리와 구령. 모래 위에 검 그림자가 길게 누워 있다.',
      who: ['카일린', '근위 기사', '훈련 교관'],
      gain: '근력 · 체력 · 무술 조언',
      unlockAge: 0, minAge: 10
    },
    {
      id: 'tower', n: '마탑 · 왕립 도서관', ico: '📚', bg: 'assets/village_tower.webp',
      mood: '먼지 냄새 나는 책장과 푸른 불빛. 발소리마저 조용해진다.',
      who: ['루나', '사서', '늙은 마법사'],
      gain: '지력 · 마법 · 고대 지식',
      unlockAge: 0, minAge: 10
    },
    {
      id: 'temple', n: '신전 · 치유의 샘', ico: '⛲', bg: 'assets/village_temple.webp',
      mood: '물소리와 촛농 냄새. 아픈 마음도 잠시 눕는 곳.',
      who: ['사제', '수녀', '순례자'],
      gain: '피로 회복 · 신앙 · 도덕',
      unlockAge: 0, minAge: 10
    },
    {
      id: 'night', n: '야시장 · 뒷골목', ico: '🌙', bg: 'assets/village_night.webp',
      mood: '등불 아래 웃음소리와 낮은 목소리. 낮에는 없는 물건이 놓인다.',
      who: ['밤의 상인', '야간 바텐더', '이름 없는 정보꾼'],
      gain: '큰 골드 · 소문 · 위험',
      unlockAge: 15, minAge: 15
    }
  ];
  function distById(id) {
    for (var i = 0; i < DISTRICTS.length; i++) if (DISTRICTS[i].id === id) return DISTRICTS[i];
    return null;
  }
  function distLocked(d) {
    var S = RG.S;
    return (d.unlockAge && S.age < d.unlockAge);
  }
  function distLockNote(d) {
    return d.unlockAge + '세부터 열립니다 (지금 ' + RG.S.age + '세)';
  }

  /* ================= 인물 그림 ================= */
  var NPC_IMG = {
    prince: 'assets/npc_prince.webp',
    merchant: 'assets/npc_merchant.webp',
    bard: 'assets/npc_bard.webp',
    lea: 'assets/rival.webp',
    kailyn: 'assets/rival_martial.webp',
    luna: 'assets/rival_magic.webp'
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
        say: { c: '아빠, 저기 아이가 나를 보고 있어! 나랑 눈이 마주쳤어!', t: '아이가 떨어진 단추를 주워서 제 손에 쥐여 줬어요. 뭔가 그리고 있더라구요.', a: '구석에서 아이가 벽에 별을 그립니다. 손에는 연필 stub 하나뿐입니다.' },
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
        id: 'guardpat', who: '근위 기사', img: '', face: 'smile', voice: 'greet',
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
        id: 'target', who: '훈련 교관', img: '', face: 'pout', voice: 'scold',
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
            out: { c: '루나가 내 머리를 쓰다듬었어요! 신기한 책이었어요!', t: '같이 읽었는데 루나가 자꾸 제 눈치를 봐요. 귀여웠어요.', a: '람다고 지적한 곳을 루나가 붉히며 다시 설명해 주었습니다. 조금 더 가까워졌습니다.' },
            fx: { int: 3, sense: 1 }, aff: 2, bond: { luna: 8 } },
          { label: { c: '책만 보기', t: '혼자 읽어 보기', a: '보관된 자료를 찾아보기' },
            out: { c: '글씨가 어려워서 조금 잠이 왔어요…', t: '조금 어려웠지만 끝까지 읽어볼래요.', a: '자료를 스스로 찾는 것이 마법의 첫걸음입니다.' },
            fx: { int: 2, stress: 1 }, aff: 1, bond: { luna: 3 } }
        ]
      },
      {
        id: 'librarian', who: '사서', img: '', face: 'smile', voice: 'greet',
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
        id: 'mage', who: '늙은 마법사', img: '', face: 'shy', voice: 'night',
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
        id: 'priest', who: '사제', img: '', face: 'smile', voice: 'greet',
        cond: function (S) { return true; },
        say: { c: '아빠, 사제님이 나한테 기도하라고 해! 어떻게 해?', t: '사제님이 "무엇을 바라겠는가" 하고 물으셨어요. 대답을 못 했어요.', a: '사제가 그녀의 이마를 보지 않고 앉았습니다. "스스로 바라는 것을 말하십시오."' },
        me: { c: '"아이, 기도는 대답을 받는 일이 아니라 가만히 있는 일이야."', t: '"바램은 거창할 필요 없습니다. 오늘 하루가 무사하기를, 정도면 충분합니다."', a: '"샘은 이 도시에서 가장 오래된 이야기입니다. 하고 싶은 이야기를 꺼내 보십시오."' },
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
        id: 'nun', who: '수녀', img: '', face: 'smile', voice: 'praise',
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
        id: 'rumor', who: '이름 없는 정보꾼', img: '', face: 'shy', voice: 'scold',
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
        id: 'barkeep', who: '야간 바텐더', img: '', face: 'smile', voice: 'greet',
        cond: function (S) { return S.age >= 17; },
        say: { c: '아빠, 저 아저씨가 내 이야기 한다면서 자꾸 웃어!', t: '바텐더가 제 앞에 잔을 놓았어요. 주스인데도 분위기가 이상해요.', a: '바텐더는 그녀가 앉자마자 잔을 내려놓았습니다. 이 집의 신뢰는 값이 옵니다.' },
        me: { c: '"물을 마셔. 아이가 앉는 자리는 저쪽이야."', t: '"여기서는 이름 안 팔고, 누가 다녔는지만 팝니다. 그걸 듣고 싶으세요?"', a: '"궁정 사람들은 여기 자주 오지 않습니다. 오면 대개 무슨 이유가 있지요."' },
        opts: [
          { label: { c: '정보를 듣기', t: '오늘의 소문을 묻기', a: '단골들의 이야기를 청하기' },
            out: { c: '어른들이 하는 이야기를 엿들었어요. 무슨 말인지 반은 몰라요.', t: '바텐더가 오늘의 소문을 골라서 들려줬어요. 실례는 아니었어요.', a: '귀족가의 채무와 궁정의 취향, 그리고 위험한 이름 하나를 salesman 값에 샀습니다.' },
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
  function tradeStock() {
    var vial = pickN(VIALS), gear = pickN(GEAR), ant = pickN(ANTIQUES);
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
  function openVillage() {
    if (!RG.S || RG.S.ended) return;
    RC_setLast('village');
    var S = RG.S;
    var h = '<p class="sheet-note">' + (S.age) + '세 ' + S.month + '월 · 이번 달 외출 <b>' + outLeft() + '회</b> 남음. 걸어 나가면 그 자리에서 사건이 생깁니다. (한 번 나설 때 피로 +1)</p>';
    h += '<div class="village-grid">';
    DISTRICTS.forEach(function (d) {
      var locked = distLocked(d);
      var tags = d.who.map(function (w) { return '<i>' + w + '</i>'; }).join('');
      h += '<button class="vg-card' + (locked ? ' locked' : '') + '" data-act="out" data-id="' + d.id + '"' + (locked ? ' disabled' : '') + '>' +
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
    h += '<p class="sheet-note" style="margin-top:8px">구역마다 만나는 사람과 사건이 다릅니다. 같은 곳이라도 나이와 능력치에 따라 다른 일이 생깁니다.</p>';
    RG.openSheet('마을 가기 · 어디로 나설까', h);
  }

  function RC_setLast(x) { try { if (RG.setLastPanel) RG.setLastPanel(x); } catch (e) {} }

  /* ================= 구역 방문 ================= */
  function visit(id) {
    var d = distById(id);
    if (!d) return;
    if (distLocked(d)) { RG.toast(distLockNote(d)); return; }
    if (outLeft() <= 0) { RG.toast('이번 달 외출을 다 썼습니다. 다음 순에 다시 나설 수 있습니다'); return; }
    var S = RG.S;
    var st = outState();
    st.n++;
    RG.applyFx({ stress: 1 });
    RG.save();
    RG.closeSheet();
    CUR = { d: d, pool: shuffle(EV[d.id] || []), i: 0, seen: 0, stock: tradeStock() };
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
    if (el) el.textContent = '이번 달 외출 ' + outLeft() + '회 남음';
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
      if (ev.cond && !ev.cond(S)) continue;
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
    if ($('outWho')) $('outWho').textContent = ev.who;
    if ($('outLine')) {
      $('outLine').textContent = ev.say ? V(ev.say.c, ev.say.t, ev.say.a) : '';
    }
    if ($('outMe')) {
      $('outMe').textContent = ev.me ? V(ev.me.c, ev.me.t, ev.me.a) : '';
    }
    if ($('outFx')) $('outFx').innerHTML = '';
    var gimg = $('outGirlImg');
    if (gimg) gimg.src = girlBase();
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
    if (ev.trade) {
      paintTrade(box);
      return;
    }
    (ev.opts || []).forEach(function (o, i) {
      var b = document.createElement('button');
      b.className = 'out-opt';
      b.setAttribute('data-oi', String(i));
      b.textContent = V(o.label.c, o.label.t, o.label.a);
      b.addEventListener('click', function () { choose(ev, o); });
      box.appendChild(b);
    });
    var leave = document.createElement('button');
    leave.className = 'out-opt ghost';
    leave.textContent = '돌아가기';
    leave.addEventListener('click', function () { walkMore(ev); });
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
      var price = Math.round(it.price * (st.bargained ? 0.72 : 1));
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
      RG.toast(it.n + '을(를) 마셨습니다 · ' + RG.fxSummary(it.fx));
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
        RG.toast(it.n + '을(를) 받아 바로 착용했습니다');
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
    b.addEventListener('click', function () { CUR.stock = tradeStock(); paintChoices(CUR.ev); });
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
    if (changed.length) {
      try { RG.floaters(RG.floatList(fx)); } catch (e) {}
    }
    var bits = [];
    if (o.aff) bits.push('친밀도 +' + o.aff);
    if (o.prince) bits.push('왕자 호감 +' + o.prince);
    if (o.bond) Object.keys(o.bond).forEach(function (id) {
      var nm = (RG.rivalById && RG.rivalById(id) ? RG.rivalById(id).n : id);
      bits.push(nm + ' 인연 ' + (o.bond[id] > 0 ? '+' : '') + o.bond[id]);
    });
    var sum = RG.fxSummary(fx);
    if (sum) bits.unshift(sum);
    showOutcome(V(o.out.c, o.out.t, o.out.a), bits.join(' · '));
    setFace(o.face || (o.aff && o.aff > 0 ? 'smile' : 'pout'));
    try { RG.save(); RG.renderAll(); } catch (e) {}
    CUR.seen++;
    var box = $('outChoices');
    if (box) {
      box.innerHTML = '';
      var again = document.createElement('button');
      again.className = 'out-opt';
      again.textContent = V('한 곳 더 둘러볼래요', '조금만 더 걷고 싶어요', '한 곳 더 돌아보겠습니다');
      again.addEventListener('click', function () { nextEvent(); });
      var back = document.createElement('button');
      back.className = 'out-opt ghost';
      back.textContent = V('집으로 돌아갈래요', '오늘은 이만 돌아갈게요', '저택으로 돌아가겠습니다');
      back.addEventListener('click', function () { exitVisit(); });
      box.appendChild(again); box.appendChild(back);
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
    if (!CUR) { exitVisit(); return; }
    if (CUR.seen >= 2) { exitVisit(); return; }
    nextEvent();
  }

  function exitVisit() {
    var layer = $('outLayer');
    if (layer) layer.hidden = true;
    CUR = null;
    try { if (RG.bgmScene) RG.bgmScene(''); } catch (e) {}
    try { RG.save(); RG.renderAll(); } catch (e) {}
    RG.toast('저택으로 돌아왔습니다');
  }

  /* ================= 이벤트 연결 ================= */
  RG.cmds = RG.cmds || {};
  RG.cmds.out = openVillage;
  RG.acts = RG.acts || {};
  RG.acts.out = function (id) { visit(id); };
  RG.village = { open: openVillage, visit: visit, districts: DISTRICTS, outLeft: outLeft, tradeStock: tradeStock };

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
