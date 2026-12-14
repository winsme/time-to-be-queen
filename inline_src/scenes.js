/* ================= 여왕이 되는 시간 — scenes.js =================
   주요 인물 전용 스크립트 (100% 오리지널)
   - 인물마다 2~3컷짜리 자기 이야기 + 두 갈래 선택 + 전용 화면 연출
   - 마지막에 소소한 보상(월 1회). 다시 만나면 이야기는 또 할 수 있고
     보상만 이번 달 몫이 아니라고 알려 준다
   - 별지기의 밤하늘 관측은 계절·성향·회차에 따라 별자리와 대사가 달라진다
   ================================================================ */
(function () {
  'use strict';
  function S() { try { return RG && RG.S; } catch (e) { return null; } }
  function $(x) { return document.getElementById(x); }
  function esc(s) { try { return RG.esc(s); } catch (e) { return String(s); } }
  function sfx(k) { try { if (window.RG_AUDIO) RG_AUDIO.sfx(k); } catch (e) {} }
  function monthKey() { var s = S(); return s ? (s.age + '-' + s.month) : '0-0'; }
  function month() { var s = S(); return (s && s.month) || 4; }
  function seasonOf() {
    var m = month();
    return (m === 12 || m <= 2) ? '겨울' : (m <= 5 ? '봄' : (m <= 8 ? '여름' : '가을'));
  }
  function st() { var s = S(); return (s && s.st) || {}; }
  /* 성향 — 감수성·지력 중 높은 쪽으로 별을 읽는 말투를 바꾼다 */
  function temper() {
    var x = st();
    if ((x.sense || 0) >= (x.int || 0) + 6) return 'sense';
    if ((x.int || 0) >= (x.sense || 0) + 6) return 'int';
    return 'even';
  }
  /* ---------------- 일기장·앨범 기록 ----------------
     별 보기·여관 숙박·신전 기도처럼 그달에 한 번뿐인 경험은
     딸의 일기장과 앨범에 자연스러운 한 줄로 남긴다. */
  function bandOf() {
    var s = S(); var a = (s && s.age) || 10;
    return a <= 12 ? 'child' : (a <= 15 ? 'teen' : 'late');
  }
  function record(key, ico, title, text, secret) {
    var s = S(); if (!s) return false;
    if (!s.village) s.village = {};
    if (!s.village.memoMonth) s.village.memoMonth = {};
    if (key) {
      if (s.village.memoMonth[key] === monthKey()) return false;
      s.village.memoMonth[key] = monthKey();
    }
    if (!s.live || typeof s.live !== 'object') s.live = {};
    if (!Array.isArray(s.live.diary)) s.live.diary = [];
    s.live.diary.push({ ico: ico, t: title, x: text, age: s.age, month: s.month, at: Date.now(),
      secret: secret || '', special: 'scene' });
    if (s.live.diary.length > 120) s.live.diary.shift();
    try { RG_ALBUM && RG_ALBUM.add && RG_ALBUM.add(ico, title, text); } catch (e) {}
    try { RG.save && RG.save(); } catch (e) {}
    return true;
  }

  /* ---------------- 별자리 (계절마다 다른 별, 이름은 이 세계의 것) ---------------- */
  var CONST = {
    '겨울': { n: '잠든 사슴',
      pts: [[.16, .66], [.3, .58], [.44, .52], [.58, .46], [.70, .38], [.78, .26],
            [.60, .58], [.66, .68], [.46, .66], [.36, .74]],
      segs: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [4, 6], [6, 7], [2, 8], [8, 9]] },
    '봄': { n: '꽃잎 나침반',
      pts: [[.5, .34], [.63, .43], [.60, .56], [.5, .63], [.40, .56], [.37, .43], [.5, .18], [.5, .80]],
      segs: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 0], [0, 6], [3, 7]] },
    '여름': { n: '물결뱀',
      pts: [[.14, .62], [.26, .54], [.36, .62], [.48, .52], [.58, .62], [.70, .50], [.84, .56], [.30, .40], [.62, .38]],
      segs: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [1, 7], [5, 8]] },
    '가을': { n: '수확의 손',
      pts: [[.46, .70], [.42, .52], [.34, .34], [.44, .32], [.50, .50], [.54, .28], [.62, .34],
            [.55, .52], [.68, .44], [.74, .52], [.58, .60]],
      segs: [[0, 1], [1, 2], [2, 3], [3, 4], [1, 4], [4, 5], [5, 6], [6, 7], [7, 9], [9, 8], [7, 10], [10, 0]] }
  };

  /* ---------------- 장면 ---------------- */
  var SCENES = {
    /* ===== 별빛 왕도 ===== */
    smith: {
      npc: 'smith', n: '대장장이 브람', ico: '⚒️', bg: 'forge', title: '쇠가 식기 전에',
      steps: [
        { who: '브람', t: '“마침 잘 왔다. 이 철 좀 봐라. 오늘 세 번째로 접었는데 아직도 버틴다.”' },
        { who: '브람', t: '“쇠는 맞는 소리를 들어야 한다. 네 귀가 쓸 만한지 한번 보자고.” 집게가 모루 위로 쇠를 옮긴다.' }
      ],
      choice: { q: '모루 앞에 선다.', at: 2, a: [
        { label: '🔨 망치를 이어받아 두드린다', r: '“각을 봐라, 각을. 힘은 팔이 아니라 눈에서 나온다.” 세 번째 내리칠 때 소리가 달라졌다. 브람이 짧게 웃었다.', sfx: 'crit', aff: 3 },
        { label: '🔥 풀무질로 불을 살린다', r: '“불이 죽으면 쇠가 거짓말을 한다. 숨을 고르게, 그게 풀무의 전부야.” 불꽃이 낮게 깔리자 브람이 고개를 끄덕였다.', sfx: 'heal', aff: 2 }
      ] },
      end: { who: '브람', t: '“오늘 만든 건 네 거다. 값은 다음에 받지. 대신 이건 아껴 써라.”' },
      reward: { fx: { str: 1, stress: -4 } }
    },
    librarian: {
      npc: 'librarian', n: '사서', ico: '📚', bg: 'library', title: '닫힌 서가의 밤',
      steps: [
        { who: '사서', t: '“이 시간에 오는 분은 책을 빌리러 오는 게 아니지요. …네가 마지막 페이지를 넘기지 못한 것, 나도 알고 있어요.”' },
        { who: '사서', t: '서가 맨 끝, 사슬로 묶인 책이 등잔 너머로 반쯤 보인다. “읽어도 되는 책이에요. 다만 읽으면 누군가 기억하게 됩니다.”' }
      ],
      choice: { q: '사슬을 만진다.', at: 2, a: [
        { label: '📖 책장을 펼쳐 읽는다', r: '“잊힌 이름을 다시 부르는 일은 조용해요. 그래서 오래 남지요.” 글자가 손끝으로 흘러내리는 것 같았다.', sfx: 'altar', fx: { int: 1 }, aff: 3 },
        { label: '🕯️ 사슬을 그대로 두고 등잔만 밝힌다', r: '“읽지 않는 것도 독서예요. …이런 손님은 드물어요.” 사슬이 아주 조금 덜 검게 보였다.', sfx: 'ok', aff: 2 }
      ] },
      end: { who: '사서', t: '“이 책을 대신 빌려 갈 사람이 있다면 저예요. 오늘은 네가 빌렸어요.”' },
      reward: { fx: { int: 1, sense: 1 } }
    },
    steward: {
      npc: 'steward', n: '시종', ico: '🕯️', bg: 'hall', title: '두 번째 종이 울리기 전',
      steps: [
        { who: '시종', t: '“오늘 알현 명단은 서른둘입니다. 그중 그대를 찾는 사람은 없습니다. …그래서, 오히려 좋습니다.”' },
        { who: '시종', t: '“아무도 부르지 않는 사람만이 복도를 제대로 볼 수 있지요. 저를 따라오십시오.” 촛대가 하나, 둘 꺼진다.' }
      ],
      choice: { q: '불 꺼진 복도에 선다.', at: 2, a: [
        { label: '🚪 문 너머의 소리를 듣는다', r: '“저 문 안에서 오늘 세 번 이름이 바뀌었습니다. 서기가 모시는 분들이 서두르는 겁니다.”', sfx: 'lever', fx: { grace: 1 }, aff: 3 },
        { label: '🕯️ 촛대를 다시 밝힌다', r: '“밝혀 두는 쪽이 어려운 쪽입니다. 어둠은 늘 편하니까요.” 시종이 나를 조금 오래 보았다.', sfx: 'heal', aff: 2 }
      ] },
      end: { who: '시종', t: '“명단에 이름이 없다고 문이 닫힌 건 아닙니다. 제가 기억했으니까요.”' },
      reward: { fx: { grace: 1, stress: -3 } }
    },
    barkeep: {
      npc: 'barkeep', n: '야간 바텐더', ico: '🍸', bg: 'tavern', title: '잔의 순서',
      steps: [
        { who: '바텐더', t: '“오늘은 손님이 적어서 조용하네. 이런 날엔 손님이 아니라 잔을 봐.”' },
        { who: '바텐더', t: '“이 바의 잔은 오래된 것부터 오른쪽에 세워 둬. 그래야 내일 누가 와도 순서를 알지.”' }
      ],
      choice: { q: '바에 기대어 선다.', at: 2, a: [
        { label: '🍷 잔 하나를 골라 이야기를 들려준다', r: '“그 잔 주인, 삼 년 전에 마지막으로 왔어. 이야기만 하고 값을 두 배로 냈지.”', sfx: 'ok', fx: { charm: 1 }, aff: 3 },
        { label: '🧽 잔을 닦아 정리한다', r: '“순서를 바꾸는 사람은 오래 못 하지. …넌 조심스럽네.” 조용히 웃었다.', sfx: 'heal', aff: 2 }
      ] },
      end: { who: '바텐더', t: '“이야기 값은 받지 않아. 대신 다음에 올 때 밝게 서 있어.”' },
      reward: { fx: { stress: -6, charm: 1 } }
    },
    /* ===== 푸른 항구 ===== */
    captain: {
      npc: 'captain', n: '선장', ico: '⚓', bg: 'sea', title: '썰물이 말하는 것',
      steps: [
        { who: '선장', t: '“씨앗을 뿌리는 땅만 봤으면 이런 거 못 봐. 돌아오는 바닷물이 부두에 뭘 남기는지.”' },
        { who: '선장', t: '부두 아래. 썰물이 물러난 자리에 오래된 밧줄 끝과, 아무도 줍지 않은 표식 하나가 있다. “저건 배에 붙은 이름이야. 지워진 이름.”' }
      ],
      choice: { q: '물가에 쪼그려 앉는다.', at: 2, a: [
        { label: '🪢 밧줄을 풀어 넘긴다', r: '“조류가 풀면 다 전해 줘야 돼. 남의 이름도, 우리 이름도.” 선장이 밧줄을 감아 허리에 둘렀다.', sfx: 'ok', fx: { sense: 1 }, aff: 3 },
        { label: '🌊 표식의 이름을 읽는다', r: '“반쯤 지워졌어도 글은 남아. …읽을 줄 아는 사람이 바다를 이기는 거지.”', sfx: 'lever', fx: { int: 1 }, aff: 2 }
      ] },
      end: { who: '선장', t: '“물이 물러날 때 조용한 것 같지만, 그 사이 바다가 숨을 쉬는 거야.”' },
      reward: { fx: { sense: 1, stress: -4 } }
    },
    keeper: {
      npc: 'keeper', n: '등대지기', ico: '🗼', bg: 'sea', title: '불을 올리는 밤',
      steps: [
        { who: '등대지기', t: '“계단이 서른아홉 개야. 매일 세어 보면 왜 서른아홉인지 모를 것이 보여.”' },
        { who: '등대지기', t: '렌즈를 닦자 바다가 돌아서서 빛을 물고 갔다. “오늘은 바람이 뒤에서 불어. 불이 조금 더 멀리 갈 거야.”' }
      ],
      choice: { q: '렌즈 손잡이를 잡는다.', at: 2, a: [
        { label: '🪔 심지를 올려 불을 키운다', r: '“배 여러 척이 한 번에 이 불을 볼 거야. 누구 하나는 우리를 원망하고, 누구 하나는 고마워하겠지.”', sfx: 'altar', fx: { faith: 1 }, aff: 3 },
        { label: '🔭 수평선을 오래 본다', r: '“배가 안 오는 밤도 지켜야 해. 그게 일이야.” 등대지기의 목소리가 조금 낮아졌다.', sfx: 'ok', fx: { int: 1 }, aff: 2 }
      ] },
      end: { who: '등대지기', t: '“네가 다녀간 밤은 기록에 남기지 않아. 그런 밤이 더 많아야 하거든.”' },
      reward: { fx: { int: 1, stress: -3 } }
    },
    fishmonger: {
      npc: 'fishmonger', n: '생선장수', ico: '🐟', bg: 'market', title: '새벽 경매',
      steps: [
        { who: '생선장수', t: '“새벽 시장은 소리가 먼저 와. 값이 아니라 배가 먼저 알지, 뭐가 들어왔는지.”' },
        { who: '생선장수', t: '얼음 아래에서 은색 등이 번뜩인다. “이놈은 오늘 새벽에 잡혔어. 눈이 아직 물속에 있는 놈이야.”' }
      ],
      choice: { q: '손을 씻고 등 뒤에 선다.', at: 2, a: [
        { label: '🔪 손질을 배운다', r: '“칼등은 등지, 칼날은 뼈를 피해. …어때, 손이 기억하겠어?” 손끝이 시려서 오래 기억에 남았다.', sfx: 'crit', fx: { str: 1 }, aff: 3 },
        { label: '⚖️ 값을 먼저 불러 본다', r: '“값을 먼저 부르는 손님은 오래 못 와. 그래도 오늘은 봐줄게.” 웃으면서 생선 하나를 덤으로 쥐여 줬다.', sfx: 'coin', aff: 2 }
      ] },
      end: { who: '생선장수', t: '“해 뜨면 값이 반이야. 사람도 그렇고. 그러니까 아침에 움직여.”' },
      reward: { fx: { str: 1, hp: 2 } }
    },
    /* ===== 안개 온천 ===== */
    bathkeeper: {
      npc: 'bathkeeper', n: '온천지기', ico: '♨️', bg: 'steam', title: '물의 온도',
      steps: [
        { who: '온천지기', t: '“오늘 물이 조금 뜨겁네. 손을 넣지 말고 발부터. 몸이 먼저 정직해지거든.”' },
        { who: '온천지기', t: '김이 발목을 감싼다. “온천은 땅이 내준 차야. 값은 우리가 아니라 다음 사람이 치르지.”' }
      ],
      choice: { q: '돌 가장자리에 앉는다.', at: 2, a: [
        { label: '♨️ 물에 발을 담근다', r: '“숨을 세 번 쉬어. 뜨거우면 네가 아직 급한 거야.” 세 번째 숨에 어깨가 내려갔다.', sfx: 'heal', fx: { stress: -8 }, aff: 3 },
        { label: '🫗 뜨거운 물을 식힌다', r: '“다음 사람이 들어올 자리를 미리 만드는 거지. 그게 이 일의 절반이야.”', sfx: 'ok', fx: { moral: 1 }, aff: 2 }
      ] },
      end: { who: '온천지기', t: '“나갈 때는 문을 조금 열어 두고 나가. 김이 밖을 봐야 해.”' },
      reward: { fx: { stress: -8, hp: 1 } }
    },
    herbalist: {
      npc: 'herbalist', n: '산속 약초상', ico: '🌿', bg: 'steam', title: '뿌리의 시간',
      steps: [
        { who: '약초상', t: '“잎만 보는 사람은 봄에만 산에 오지. 뿌리를 보는 사람은 겨울에도 와.”' },
        { who: '약초상', t: '손바닥만 한 뿌리를 내밀며 “이건 달인 물이 아니라, 말린 물에 써야 해. 급하면 독이 되지.”' }
      ],
      choice: { q: '약초 단지 앞에 앉는다.', at: 2, a: [
        { label: '🌱 잎으로 약초를 맞힌다', r: '“잎이 화를 내면 뿌리는 웃는다고 했지. …맞혔어. 이건 네 몫으로 두게.”', sfx: 'ok', fx: { int: 1 }, aff: 3 },
        { label: '🍵 달인 차를 나눈다', r: '“쓴맛이 먼저 오고, 단맛이 늦게 온다. 사람도 그렇게 늙어야 하는 건데.”', sfx: 'heal', fx: { stress: -5 }, aff: 2 }
      ] },
      end: { who: '약초상', t: '“약은 병을 이기지 않아. 병이 지칠 때까지 기다려 주는 거지.”' },
      reward: { fx: { int: 1, stress: -4 } }
    },
    tealady: {
      npc: 'tealady', n: '찻집 주인', ico: '🍵', bg: 'steam', title: '세 번째 잔',
      steps: [
        { who: '찻집 주인', t: '“첫 잔은 향, 둘째 잔은 온도, 셋째 잔은 사람이라고 했어요. 오늘은 세 번째 잔을 드릴게요.”' },
        { who: '찻집 주인', t: '찻잔 위로 안개가 흐른다. “바깥 안개와 이 김이 같은 것 같지요? 다른 건데.”' }
      ],
      choice: { q: '잔을 두 손으로 감싼다.', at: 2, a: [
        { label: '🍵 조용히 세 번째 잔을 비운다', r: '우리 사이에 아무 말도 없었다. 그게 대화라는 걸 나중에 알았다.', sfx: 'heal', fx: { stress: -7 }, aff: 3 },
        { label: '🫖 다음 찻잎을 골라 본다', r: '“이 잎은 산 위쪽 것이에요. 해를 오래 본 잎은 향이 다르지요.”', sfx: 'ok', fx: { sense: 1 }, aff: 2 }
      ] },
      end: { who: '찻집 주인', t: '“차가 식으면 다시 데워 드릴게요. 사람은 그게 안 되지만요.”' },
      reward: { fx: { stress: -6, sense: 1 } }
    },
    /* ===== 황금 사막 ===== */
    desert_merchant: {
      npc: 'desert_merchant', n: '향신료 상인', ico: '🧺', bg: 'sand', title: '무게와 향',
      steps: [
        { who: '향신료 상인', t: '“향신료는 무게로 팔지만 향으로 값을 쳐. 저울은 정직하고, 코는 더 정직하지.”' },
        { who: '향신료 상인', t: '단지 뚜껑을 열자 매운 냄새가 눈을 찔렀다. “이건 세 해 묵은 거요. 묵은 건 조금만 넣어야 오래가요.”' }
      ],
      choice: { q: '단지 사이에 손을 넣는다.', at: 2, a: [
        { label: '👃 향으로 세 단지를 가려낸다', r: '“호오, 코가 상인 같소. 이건 값을 깎아 드리지. 대신 다른 마을 값 좀 알려 주시오.”', sfx: 'coin', fx: { sense: 1 }, aff: 3 },
        { label: '⚖️ 저울의 눈금을 살핀다', r: '“눈금은 거짓말을 안 하오. 다만 손이 눈금을 속이지.” 손잡이를 고쳐 잡아 주었다.', sfx: 'ok', fx: { int: 1 }, aff: 2 }
      ] },
      end: { who: '향신료 상인', t: '“길 위에서는 향이 먼저 사람을 알아보오. 네 냄새는 아직 여행자 냄새요. 나쁜 뜻이 아니오.”' },
      reward: { fx: { int: 1, gold: 90 } }
    },
    desert_keeper: {
      npc: 'desert_keeper', n: '유적지기', ico: '🌞', bg: 'sand', title: '모래가 덮은 이름',
      steps: [
        { who: '유적지기', t: '“이 신전은 여름에 모래를 삼키고, 겨울에 다시 토해 낸다. 그래서 매년 조금씩 다른 얼굴이지.”' },
        { who: '유적지기', t: '기둥 아래, 반쯤 드러난 글자가 햇빛에 번들거린다. “읽지 마라. 먼저 발로 훑어라. 돌이 말을 걸어 온다.”' }
      ],
      choice: { q: '모래 위에 발을 디딘다.', at: 2, a: [
        { label: '🏺 모래를 발로 훑어 유물을 찾는다', r: '작은 호박 조각이 발끝에 걸렸다. “네가 찾았으니 네 것이다. 다만 이름은 신전에 남겨라.”', sfx: 'questDone', fx: { sense: 1 }, aff: 3 },
        { label: '🌞 태양 제단에 절한다', r: '“해는 매일 같은 자리에서 뜨지 않는다. 그래서 우리는 매일 기도한다.”', sfx: 'altar', fx: { faith: 1 }, aff: 2 }
      ] },
      end: { who: '유적지기', t: '“모래는 잊지 않는다. 다만 천천히 기억할 뿐이다.”' },
      reward: { fx: { faith: 1, sense: 1 } }
    },
    /* ===== 하늘 마을 ===== */
    sky_keeper: {
      npc: 'sky_keeper', n: '정거장지기', ico: '🛩️', bg: 'sky', title: '뜨기 전의 십 분',
      steps: [
        { who: '정거장지기', t: '“비행선은 거짓말을 못 해요. 바람이 안 좋으면 안 뜨니까. 사람은 그러지 못하죠.”' },
        { who: '정거장지기', t: '정박 줄이 팽팽하게 당겨진다. “이 십 분이 제일 조용해요. 뜨고 나면 시끄럽거든요.”' }
      ],
      choice: { q: '정박 줄을 함께 잡는다.', at: 2, a: [
        { label: '🪢 줄을 당겨 매듭을 확인한다', r: '“이 매듭 하나가 백 명을 살려요. 안 풀리게 하는 건 재주가 아니라 습관이죠.”', sfx: 'ok', fx: { str: 1 }, aff: 3 },
        { label: '☁️ 구름 아래 마을을 내려다본다', r: '“다섯 마을이 다 보여요. 저기 작은 점이 우리 정거장이죠.” 손끝이 하나씩 마을을 짚었다.', sfx: 'altar', fx: { sense: 1 }, aff: 2 }
      ] },
      end: { who: '정거장지기', t: '“오늘 바람은 순해요. 이런 날은 어디로 가도 돌아올 수 있어요.”' },
      reward: { fx: { int: 1, stress: -3 } }
    },
    /* ===== 라이벌 ===== */
    marina: {
      npc: 'marina', n: '마리나', ico: '⛵', bg: 'sea', title: '닻을 올리기 전',
      steps: [
        { who: '마리나', t: '“이 배, 이름이 아직 없어. 이름을 붙이면 물이 알아본대. 그래서 미뤘어.”' },
        { who: '마리나', t: '뱃전에 손을 얹자 나무가 아주 조금 울렸다. “너였으면 뭐라고 붙였어?”' }
      ],
      choice: { q: '뱃머리에 손을 얹는다.', at: 2, a: [
        { label: '🌊 “첫 파도”라고 붙인다', r: '“……좋다. 첫 파도. 우리가 처음 만난 것도 파도 소리였잖아.” 마리나가 고개를 숙여 웃었다.', sfx: 'ok', fx: { charm: 1 }, aff: 3 },
        { label: '⚓ “돌아올 자리”라고 붙인다', r: '“돌아올 자리… 그건 배 이름이 아니라 사람 이름 같아. 그래도 좋아.”', sfx: 'heal', fx: { sense: 1 }, aff: 3 }
      ] },
      end: { who: '마리나', t: '“이름 붙인 배는 처음 나갈 때 꼭 태워 줘야 해. 약속해.”' },
      reward: { fx: { sense: 1, stress: -4 } }
    },
    yuna: {
      npc: 'yuna', n: '유나', ico: '♨️', bg: 'steam', title: '겨울의 빈 탕',
      steps: [
        { who: '유나', t: '“오늘 손님이 없어. 물이 이상하게 조용해. 이럴 때만 소리가 다 들려.”' },
        { who: '유나', t: '탕가에 앉아 물을 만지작거린다. “너는 이런 날에 뭐 들어?”' }
      ],
      choice: { q: '탕가 옆에 앉는다.', at: 2, a: [
        { label: '💧 물소리만 듣고 앉아 있는다', r: '유나가 조금 기대어 왔다. “……이런 날은 네가 있어서 좋아. 아무 말 안 해도 되잖아.”', sfx: 'heal', fx: { stress: -8 }, aff: 3 },
        { label: '🍵 찻집 차를 가져온다', r: '“온천 다녀와서 차 마시면, 하루가 두 번 쉬는 거야. 너는 그걸 알아.”', sfx: 'ok', fx: { charm: 1 }, aff: 2 }
      ] },
      end: { who: '유나', t: '“물이 식으면 다시 데우면 돼. 사람은 안 되지만, 우리는 그러자.”' },
      reward: { fx: { stress: -8 } }
    },
    zahira: {
      npc: 'zahira', n: '자히라', ico: '🌴', bg: 'sand', title: '우물에 돌 던지기',
      steps: [
        { who: '자히라', t: '“이 우물은 우리 할머니 때도 있었어. 누가 팠는지는 아무도 몰라. 그래서 우리가 지켜.”' },
        { who: '자히라', t: '돌을 하나 건네며 “던져 봐. 소원은 말하면 안 된대. 물이 먼저 들었대.”' }
      ],
      choice: { q: '돌을 받아 든다.', at: 2, a: [
        { label: '🪨 소원을 품고 던진다', r: '돌이 물에 닿는 소리가 한 번, 그리고 한 번 더. “두 번 울렸어. 그건 이뤄진대.” 자히라가 진지하게 말했다.', sfx: 'ok', fx: { sense: 1 }, aff: 3 },
        { label: '🫗 물동이를 대신 들어 준다', r: '무거운 동이를 옮기자 자히라가 눈을 크게 떴다. “너, 힘이 좋구나? 우리 마을 사람 같아.”', sfx: 'heal', fx: { hp: 1, str: 1 }, aff: 3 }
      ] },
      end: { who: '자히라', t: '“사막은 돌을 다 세. 그래서 아무도 함부로 못 던져. 너도 이제 셀 수 있겠다.”' },
      reward: { fx: { sense: 1, hp: 1 } }
    },
    edel: {
      npc: 'edel', n: '에델', ico: '💎', bg: 'sky', title: '구름 위의 손님',
      steps: [
        { who: '에델', t: '“난간이 낮지? 여기서 보면 다섯 마을이 다 보여. 작아서, 손으로 덮을 수 있을 것 같아.”' },
        { who: '에델', t: '구름이 발밑을 지나간다. “한 번도 구름 아래로 내려가 본 적 없어. 무섭다기보다… 이상해.”' }
      ],
      choice: { q: '난간 옆에 나란히 선다.', at: 2, a: [
        { label: '☁️ 손을 잡아 준다', r: '에델이 잠깐 놀랐다가 손을 맞잡았다. “난간이 낮아서 그런 거지. …고마워.”', sfx: 'heal', fx: { charm: 1 }, aff: 3 },
        { label: '🔭 아래 마을을 하나씩 짚는다', r: '“별빛 왕도, 항구, 온천, 사막. 그리고 저 위가 우리 집.” 손끝이 마지막에 하늘을 가리켰다.', sfx: 'altar', fx: { sense: 1 }, aff: 2 }
      ] },
      end: { who: '에델', t: '“구름은 만지면 물이 돼. 그게 제일 신기해. 네 손도 그런 것 같아.”' },
      reward: { fx: { int: 1, sense: 1 } }
    },
    /* ===== 별지기 — 밤하늘 관측 (계절·성향·회차 변주) ===== */
    stargazer: {
      npc: 'sky_stargazer', n: '별지기', ico: '🔭', bg: 'stars', title: '오늘의 별자리',
      star: true,
      reward: { fx: { sense: 2, int: 1, stress: -6 } }
    }
  };

  /* 별지기 장면은 회차·계절·성향으로 매번 조금씩 달라진다 */
  function starScene() {
    var c = CONST[seasonOf()] || CONST['봄'];
    var tp = temper();
    var s = S() || {};
    var v = s.village || {};
    var seen = (v.starSeen || 0) + 1;
    var persona = tp === 'sense'
      ? '“별을 보는 사람은 별이 아니라 자기 그림자를 봐요. 그래도 괜찮아요. 그림자도 별빛이니까.”'
      : (tp === 'int'
        ? '“별은 다섯 개씩 묶으면 셈이 쉬워요. 옛 사람들은 그렇게 시간을 쟀지요.”'
        : '“별은 누구에게나 같은 자리에 있어요. 다른 건 그걸 보는 사람의 하루뿐이죠.”');
    var first = seen <= 1;
    var steps = [
      { who: '별지기', t: first ? '“마침 잘 왔어요. 오늘은 하늘이 유난히 맑아요. 눈을 조금만 올려 봐요.”'
        : '“또 왔네요. 오늘 하늘은 지난번과 조금 달라요. 같은데, 달라요.”' },
      { who: '별지기', t: '관측 일지를 넘긴다. “이 계절에는 ' + c.n + '이 잘 보여요. ' + c.line + '”' },
      { who: '별지기', t: persona }
    ];
    var choices = [
      { label: '🔭 망원경으로 ' + c.n + '을 따라간다', r: '“선을 잇는 건 눈이 아니라 기억이에요. 한 번 이으면 그다음부터는 하늘이 먼저 보여요.”', sfx: 'altar', fx: { sense: 1 } },
      { label: '✨ 별자리에 이름을 붙여 본다', r: '별지기가 일지 여백에 내가 말한 이름을 적었다. “이 이름은 오늘만 쓰는 거예요. 내일은 또 달라질 테니까.”', sfx: 'ok', fx: { int: 1 } }
    ];
    var end = { who: '별지기', t: first
      ? '“이제 이 하늘이 조금은 네 것이 됐네요. 다음에 오면, 다른 별을 찾아 드릴게요.”'
      : (seen >= 4 ? '“벌써 네 번째예요. …제 일지에 같은 사람 이름이 여러 번 적히는 건 처음이에요.”'
        : '“오늘 본 별은 일지에 적어 둘게요. 네가 다음에 왔을 때, 이어서 볼 수 있게.”') };
    return { npc: 'sky_stargazer', n: '별지기', ico: '🔭', bg: 'stars', title: '🔭 ' + seasonOf() + '의 밤 · ' + c.n, star: true,
      constName: c.n, season: seasonOf(), steps: steps, choice: { q: '별빛 아래에 선다.', at: 3, a: choices }, end: end,
      reward: { fx: { sense: 2, int: 1, stress: -6 } } };
  }

  /* 인물 id → 장면 키 (마을 사람 id와 장면 이름이 다른 경우) */
  var ALIAS = { sky_stargazer: 'stargazer', desert_merchant: 'desert_merchant' };
  function sceneKeyOf(id) { return ALIAS[id] || id; }
  function sceneOf(key) { return key === 'stargazer' ? starScene() : SCENES[key]; }

  /* ================= 기도 · 성소 =================
     별빛 신전 · 별빛 사원 · 모래의 신전 · 산호 신단에서 기도하면
     별빛/금빛 연출 + 기도 주제 선택 + 2~3컷 응답, 월 1회 축복
     ================================================================ */
  var SHRINES = {
    sky: {
      place: '별빛 신전', hue: '176,212,255',
      base: { faith: 2, charm: 1, stress: -12 },
      open: '돌바닥에 별빛이 내려앉는다. 발소리조차 빛에 먹혀 조용해진다.',
      mid: '제단 위 수정이 아주 천천히 숨을 쉰다. 누군가 오래 기다린 것처럼.',
      ask: '무엇을 빌고 싶으냐고, 빛이 먼저 물어온다.',
      end: '빛이 손끝에서 한 번 접혔다 펴진다. 기도는 끝났고, 하늘은 그대로다.'
    },
    temple: {
      place: '별빛 사원', hue: '255,222,150',
      base: { stress: -18, faith: 2 },
      open: '향초 연기가 제단 쪽으로 천천히 흘러간다. 촛불이 하나도 흔들리지 않는다.',
      mid: '기도용 방석이 발치에 놓여 있다. 앉으라는 뜻인지, 오래 앉아 있던 자리인지.',
      ask: '조용한 빛이 기다린다. 먼저 말을 꺼내는 쪽은 늘 사람이다.',
      end: '종이 한 번 낮게 울린다. 마음속에 남은 말이 조금 가벼워졌다.'
    },
    desert: {
      place: '모래의 신전', hue: '255,196,110',
      base: { faith: 2, sense: 1, stress: -10 },
      open: '모래가 기둥 사이로 흘러내린다. 햇빛이 바닥에 오래된 문양을 그려 놓았다.',
      mid: '태양 제단은 뜨겁지 않다. 오히려 손을 대면 서늘하다.',
      ask: '해는 매일 같은 자리에서 뜨지 않는다. 그래서 오늘의 빌기도 달라야 한다.',
      end: '모래가 발등을 스치고 지나갔다. 빌은 것이 모래에 남은 것 같았다.'
    },
    island: {
      place: '산호 신단', hue: '150,235,255',
      base: { sense: 2, charm: 1, stress: -8 },
      open: '바닷물이 유적 사이로 흐른다. 신단은 오래된 노래를 흥얼거리는 것 같다.',
      mid: '산호 빛이 물결에 섞여 발목을 감쌌다. 차갑지 않다.',
      ask: '물소리가 잠깐 멈췄다. 이 섬이 묻는다.',
      end: '파도가 한 번 크게 부서지고, 다시 조용해졌다. 섬은 대답을 서두르지 않았다.'
    }
  };
  var PRAY_THEMES = [
    { k: 'family', label: '🕯️ 가족의 평안', fx: { moral: 1 },
      r: '가족의 얼굴이 하나씩 떠올랐다. 빛은 아무 말도 하지 않았지만, 이름을 부르는 것만으로 충분했다.' },
    { k: 'wisdom', label: '📖 지혜', fx: { int: 1 },
      r: '모르는 것을 모른다고 말했더니, 빛이 길을 가리켰다. 답이 아니라 다음 질문이었다.' },
    { k: 'courage', label: '🔥 용기', fx: { faith: 1, str: 1 },
      r: '무섭지 않게 해 달라고는 하지 않았다. 무서워도 한 걸음 더 걷게 해 달라고 했다. 빛이 조금 밝아졌다.' },
    { k: 'bond', label: '🤝 좋은 인연', fx: { charm: 1 },
      r: '누군가의 이름이 떠올랐다. 빛은 그 이름을 지우지 않고, 조금 더 오래 비춰 주었다.' }
  ];
  function prayScene(key) {
    var sh = SHRINES[key] || SHRINES.sky;
    return {
      npc: 'pray_' + key, n: sh.place, ico: '🙏', bg: 'prayer', title: sh.place + ' · 기도',
      pray: true, shrine: key, hue: sh.hue, placeName: sh.place,
      steps: [
        { who: sh.place, t: sh.open },
        { who: sh.place, t: sh.mid }
      ],
      choice: { q: sh.ask, at: 2, a: PRAY_THEMES.map(function (t2) { return { label: t2.label, r: t2.r, theme: t2.k, sfx: 'altar' }; }) },
      end: { who: sh.place, t: sh.end },
      reward: { fx: sh.base }
    };
  }
  /* shrine: 'sky' · 'temple' · 'desert' · 'island' */
  function playPrayer(opts) {
    opts = opts || {};
    var key = opts.shrine || 'sky';
    var sc = prayScene(key);
    if (opts.place) { sc.title = opts.place + ' · 기도'; sc.n = opts.place; sc.placeName = opts.place; }
    if (opts.base) sc.reward.fx = opts.base;
    return play(sc, opts.npcId);
  }

  /* 대화창에 끼워 넣을 전용 스크립트 선택지 */
  function choiceFor(id) {
    if (!id) return null;
    var key = sceneKeyOf(id);
    if (!SCENES[key]) return null;
    var sc = SCENES[key];
    var lab = {
      smith: '⚒️ 쇠가 식기 전에 — 함께 모루 앞에 선다',
      librarian: '📖 닫힌 서가의 밤 — 사슬 묶인 책을 본다',
      steward: '🕯️ 두 번째 종이 울리기 전 — 불 꺼진 복도로 간다',
      barkeep: '🍸 잔의 순서 — 바의 오래된 잔을 본다',
      captain: '⚓ 썰물이 말하는 것 — 부두 아래로 내려간다',
      keeper: '🗼 불을 올리는 밤 — 등대 계단을 오른다',
      fishmonger: '🐟 새벽 경매 — 얼음 아래 생선을 본다',
      bathkeeper: '♨️ 물의 온도 — 탕가 가장자리에 앉는다',
      herbalist: '🌿 뿌리의 시간 — 약초 단지를 연다',
      tealady: '🍵 세 번째 잔 — 조용히 차를 마신다',
      desert_merchant: '🧺 무게와 향 — 향신료 단지를 연다',
      desert_keeper: '🌞 모래가 덮은 이름 — 신전 아래로 간다',
      sky_keeper: '🛩️ 뜨기 전의 십 분 — 정박 줄을 잡는다',
      stargazer: '🔭 같이 별을 본다',
      marina: '⛵ 닻을 올리기 전 — 배 이름을 짓는다',
      yuna: '♨️ 겨울의 빈 탕 — 빈 온천에 같이 앉는다',
      zahira: '🌴 우물에 돌 던지기 — 소원을 던진다',
      edel: '💎 구름 위의 손님 — 난간에 나란히 선다'
    }[key];
    return { scene: key, label: lab || ('✨ ' + sc.title) };
  }

  /* ---------------- 화면 연출 ---------------- */
  var LAYER = null, CV = null, G = null, RAF = 0, LASTSTATE = null;
  var STARS = [], PARTS = [], SHOOT = [];
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function seedStars() {
    STARS = [];
    for (var i = 0; i < 190; i++) STARS.push({ x: Math.random(), y: Math.random() * 0.72, r: rnd(0.5, 1.7), p: rnd(0, 6.28), s: rnd(0.4, 1.9), b: rnd(0.35, 1) });
    PARTS = [];
    SHOOT = [];
  }
  function css() {
    if ($('scnCss')) return;
    var st = document.createElement('style');
    st.id = 'scnCss';
    st.textContent =
      '.scn-layer{position:fixed;inset:0;z-index:130;background:#06050b;overflow:hidden}' +
      '.scn-cv{position:absolute;inset:0;width:100%;height:100%;display:block}' +
      '.scn-head{position:absolute;left:12px;right:12px;top:calc(10px + env(safe-area-inset-top));display:flex;align-items:center;gap:8px}' +
      '.scn-head b{font:700 14px/1.25 "Pretendard",system-ui,sans-serif;color:#ffeec4;letter-spacing:.02em;text-shadow:0 2px 8px rgba(0,0,0,.75)}' +
      '.scn-dots{margin-left:auto;display:flex;gap:4px}' +
      '.scn-dots i{width:5px;height:5px;border-radius:50%;background:rgba(255,238,196,.28)}' +
      '.scn-dots i.on{background:#ffe09a}' +
      '.scn-x{position:absolute;right:12px;top:calc(34px + env(safe-area-inset-top));padding:6px 11px;border-radius:10px;border:1px solid rgba(255,226,170,.35);background:rgba(20,14,26,.5);color:#ffe9bc;font:600 11.5px "Pretendard",system-ui,sans-serif}' +
      '.scn-panel{position:absolute;left:10px;right:10px;bottom:calc(10px + env(safe-area-inset-bottom));padding:13px 14px 14px;border-radius:16px;background:linear-gradient(180deg,rgba(26,19,34,.93),rgba(14,10,20,.97));border:1px solid rgba(255,222,164,.28);box-shadow:0 14px 40px rgba(0,0,0,.55);max-height:50vh;overflow:auto}' +
      '.scn-name{display:inline-block;margin:0 0 7px;padding:3px 9px;border-radius:8px;background:rgba(255,222,164,.16);color:#ffe6b4;font:700 11.5px "Pretendard",system-ui,sans-serif;letter-spacing:.02em}' +
      '.scn-text{margin:0;font:500 13.5px/1.72 "Pretendard",system-ui,sans-serif;color:#f2e8d6;letter-spacing:.005em}' +
      '.scn-text.pop{animation:scnPop .2s ease-out}' +
      '@keyframes scnPop{from{opacity:.15;transform:translateY(4px)}to{opacity:1;transform:none}}' +
      '.scn-choices{display:flex;flex-direction:column;gap:8px;margin-top:11px}' +
      '.scn-choice{padding:11px 12px;border-radius:12px;border:1px solid rgba(255,222,164,.3);background:rgba(255,240,208,.1);color:#ffeec8;font:600 12.5px/1.4 "Pretendard",system-ui,sans-serif;text-align:left}' +
      '.scn-choice:active{background:rgba(255,240,208,.2)}' +
      '.scn-next{margin-top:11px;width:100%;padding:11px 12px;border-radius:12px;border:1px solid #b98a42;background:linear-gradient(180deg,#ffe2a8,#e8b45f);color:#3a2410;font:700 13px "Pretendard",system-ui,sans-serif}' +
      '.scn-reward{margin-top:11px;padding:11px 12px;border-radius:12px;background:rgba(255,222,164,.14);border:1px solid rgba(255,222,164,.32)}' +
      '.scn-reward b{display:block;margin-bottom:4px;font:700 12px "Pretendard",system-ui,sans-serif;color:#ffe6b4}' +
      '.scn-reward span{font:600 11.5px/1.6 "Pretendard",system-ui,sans-serif;color:#e8dcc2}' +
      '.scn-reward i{display:block;margin-top:5px;font-style:normal;font-size:10.5px;color:#b6a688}' +
      '.scn-foot{margin-top:8px;font:500 10.5px/1.5 "Pretendard",system-ui,sans-serif;color:#9d9078;text-align:center}';
    document.head.appendChild(st);
  }

  function render() {
    if (!LAYER || !LASTSTATE) return;
    var s = LASTSTATE, seq = s.seq, cur = seq[s.i] || { type: 'end' };
    var dots = '';
    for (var i = 0; i < seq.length; i++) dots += '<i' + (i <= s.i ? ' class="on"' : '') + '></i>';
    var h = '';
    if (cur.type === 'choice') {
      h += '<span class="scn-name">' + esc(s.sc.n || '') + '</span>';
      h += '<p class="scn-text pop">' + esc(s.sc.choice.q || '어떻게 할까.') + '</p>';
      h += '<div class="scn-choices">' + s.sc.choice.a.map(function (a, k) {
        return '<button class="scn-choice" data-scnpick="' + k + '">' + esc(a.label) + '</button>';
      }).join('') + '</div>';
    } else if (cur.type === 'end') {
      var rw = '<div class="scn-reward"><b>🌟 ' + esc(s.sc.title) + ' · 이번 달의 기록</b><span>' + esc(s.rewardText()) + '</span>' +
        '<i>' + (s.rewardDone ? '이번 달 보상은 이미 받았습니다. 다음 달에 다시 들러 주세요.' : '같은 이야기는 다시 해도 되지만, 이 보상은 한 달에 한 번입니다.') + '</i></div>';
      h += '<span class="scn-name">' + esc(s.sc.n || '') + '</span>';
      h += '<p class="scn-text pop">' + esc(s.closing) + '</p>' + rw;
      h += '<button class="scn-next" data-scnclose="1">마치기</button>';
    } else {
      h += '<span class="scn-name">' + esc(cur.who || '') + '</span>';
      h += '<p class="scn-text pop">' + esc(cur.t) + '</p>';
      h += '<button class="scn-next" data-scnnext="1">' + (s.i >= seq.length - 2 ? '마무리 짓는다 ▶' : '다음 ▶') + '</button>';
    }
    var panel = $('scnPanel');
    if (panel) panel.innerHTML = h;
    var d = $('scnDots'); if (d) d.innerHTML = dots;
    var t = $('scnTitle'); if (t) t.textContent = s.sc.title || '이야기';
    if (panel) {
      panel.querySelectorAll('[data-scnnext]').forEach(function (b) { b.onclick = function () { advance(); }; });
      panel.querySelectorAll('[data-scnpick]').forEach(function (b) {
        b.onclick = function () { pick(parseInt(b.getAttribute('data-scnpick'), 10) || 0); };
      });
      panel.querySelectorAll('[data-scnclose]').forEach(function (b) { b.onclick = function () { close(); }; });
    }
  }

  function advance() {
    if (!LASTSTATE) return;
    var s = LASTSTATE;
    if (s.i < s.seq.length - 1) { s.i++; sfx('click'); render(); }
    else finish();
  }
  function pick(k) {
    var s = LASTSTATE; if (!s) return;
    var a = s.sc.choice.a[k]; if (!a) return;
    sfx(a.sfx || 'ok');
    if (a.fx) { try { RG.applyFx(a.fx); } catch (e) {} }
    if (a.aff) bump(s.sc.npc, a.aff);
    if (a.theme) {
      s.themeIdx = k;
      /* 기도 주제에 따라 빛깔이 바뀐다 */
      s.hue = { family: '255,214,158', wisdom: '168,204,255', courage: '255,176,112', bond: '255,196,214' }[a.theme] || s.hue;
    }
    s.seq.splice(s.i + 1, 0, { type: 'cut', who: s.sc.n || '', t: a.r, reply: 1 });
    s.picked = a.label;
    s.i++;
    render();
  }
  function bump(id, n) {
    var s = S(); if (!s || !id) return;
    if (!s.village) s.village = {};
    if (!s.village.npc) s.village.npc = {};
    s.village.npc[id] = Math.max(0, Math.min(100, (s.village.npc[id] || 0) + n));
  }
  function finish() {
    var s = LASTSTATE; if (!s || s.done) return;
    s.done = true;
    s.closing = (s.sc.end && s.sc.end.t) || '이야기가 여기서 끝났다.';
    if (s.picked) s.closing = s.closing;
    s.i = s.seq.length;          /* end 단계 */
    s.seq.push({ type: 'end' });
    if (!s.rewardUsed) {
      s.rewardUsed = true;
      var once = rewardAlready(s.sc.npc);
      s.rewardDone = once;
      var fxOut = s.sc.reward.fx;
      if (!once && s.sc.pray && s.themeIdx != null) {
        var th = PRAY_THEMES[s.themeIdx];
        fxOut = {};
        [s.sc.reward.fx, th && th.fx].forEach(function (f) { for (var k2 in (f || {})) fxOut[k2] = (fxOut[k2] || 0) + f[k2]; });
      }
      s.fxOut = fxOut;
      if (!once) {
        try { RG.applyFx(fxOut); } catch (e) {}
        markReward(s.sc.npc);
        sfx(s.sc.pray ? 'altar' : 'fanfare');
      }
    } else { s.fxOut = s.fxOut || s.sc.reward.fx; }
    s.rewardText = function () {
      if (s.rewardDone) return '이번 달의 축복은 이미 받았습니다 · 기도는 언제든 다시 할 수 있습니다';
      var t = ''; try { t = RG.fxSummary(s.fxOut || s.sc.reward.fx); } catch (e) {}
      return (s.sc.pray ? '오늘의 축복 · ' : '') + (t || '기록을 남겼습니다');
    };
    try { if (s.sc.npc === 'sky_stargazer') { var sv = S().village || {}; sv.starSeen = (sv.starSeen || 0) + 1; } } catch (e) {}
    /* 이번 달 첫 경험이면 일기·앨범에 남긴다 */
    try {
      if (!s.rewardDone) {
        var b = bandOf();
        if (s.sc.pray) {
          var th = PRAY_THEMES[s.themeIdx] || PRAY_THEMES[0];
          var dline = {
            family: b === 'child' ? '아빠랑 같이 기도했어. 우리 집이 계속 이랬으면 좋겠어.'
              : (b === 'teen' ? '가족이 오래 함께 있게 해 달라고 빌었어. 말하지 않아도 아빠는 알 거야.'
                : '우리 집이 무사하기를 빌었다. 빌는 동안에도 아빠 얼굴이 떠올랐어.'),
            wisdom: b === 'child' ? '모르는 걸 알게 해 달라고 빌었어. 대답은 안 왔지만 기분은 좋았어.'
              : (b === 'teen' ? '지혜를 달라고 빌었어. 답보다 다음 질문을 받은 것 같아.'
                : '지혜를 빌었다. 모르는 것을 인정하는 게 먼저라는 걸 알았다.'),
            courage: b === 'child' ? '무섭지 않게 해 달라고는 안 했어. 한 걸음 더 걷게 해 달라고 했어.'
              : (b === 'teen' ? '용기를 빌었어. 안 무서운 게 아니라, 무서워도 가는 거라고 생각했어.'
                : '용기를 빌었다. 두려움이 없어지길 비는 건 아니었다.'),
            bond: b === 'child' ? '좋은 친구를 만나게 해 달라고 빌었어. 누구였는지는 비밀이야.'
              : (b === 'teen' ? '좋은 인연을 빌었어. 떠오른 이름은 말하지 않을 거야.'
                : '좋은 인연을 빌었다. 빛이 그 이름을 조금 더 오래 비춰 주었다.')
          }[th.k] || '빛 앞에서 조용히 빌었다. 마음이 조금 가벼워졌어.';
          record('pray:' + s.sc.shrine, '🙏', (s.sc.placeName || s.sc.n) + ' · ' + th.label.replace(/^[^ ]+\s/, '') + '의 기도', dline,
            b === 'child' ? '기도할 때 눈을 감으면 아빠가 뒤에 서 있는 것 같아.' : '기도는 대답을 바라는 게 아니라, 말해 두는 거라는 걸 알았어.');
        } else if (s.sc.star) {
          var cn = s.sc.constName || '이름 없는 별';
          var sline = b === 'child' ? '별지기 선생님이랑 ' + cn + '을 봤어. 하늘이 우리 쪽으로 조금 기울어 보였어.'
            : (b === 'teen' ? '밤에 별지기 선생님과 ' + cn + '을 봤어. 같은 별을 매일 다르게 본다는 말이 좋았어.'
              : '별지기와 ' + cn + '을 오래 보았다. 별은 그대로인데, 나는 조금 달라져 있었다.');
          record('star:' + monthKey(), '🌠', s.sc.season + '의 밤 · ' + cn, sline,
            '별이 정말 나를 보는 것 같았어. 아빠한테는 말 안 했지만.');
        }
      }
    } catch (e) {}
    try { RG.save && RG.save(); } catch (e) {}
    render();
  }
  function rewardAlready(id) {
    var s = S(); if (!s) return false;
    var v = s.village || {};
    return !!(v.sceneMonth && v.sceneMonth[id] === monthKey());
  }
  function markReward(id) {
    var s = S(); if (!s) return;
    if (!s.village) s.village = {};
    if (!s.village.sceneMonth) s.village.sceneMonth = {};
    s.village.sceneMonth[id] = monthKey();
  }

  /* ---------------- 연출 캔버스 ---------------- */
  function resize() {
    if (!CV) return;
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    var W = LAYER.clientWidth, H = LAYER.clientHeight;
    CV.width = Math.round(W * dpr); CV.height = Math.round(H * dpr);
    CV.style.width = W + 'px'; CV.style.height = H + 'px';
    G = CV.getContext('2d');
    G.setTransform(dpr, 0, 0, dpr, 0, 0);
    LASTSTATE.W = W; LASTSTATE.H = H;
  }
  function grad(g, W, H, a, b, c) {
    var lg = g.createLinearGradient(0, 0, 0, H);
    lg.addColorStop(0, a); lg.addColorStop(0.55, b); lg.addColorStop(1, c);
    g.fillStyle = lg; g.fillRect(0, 0, W, H);
  }
  function glow(g, x, y, r, col, a) {
    var rg = g.createRadialGradient(x, y, 1, x, y, r);
    rg.addColorStop(0, 'rgba(' + col + ',' + a + ')');
    rg.addColorStop(1, 'rgba(' + col + ',0)');
    g.fillStyle = rg; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
  }
  function drawGlowRest(g, x, y, r, col, a) {
    var rg = g.createRadialGradient(x, y, 1, x, y, r);
    rg.addColorStop(0, 'rgba(' + col + ',' + a.toFixed(3) + ')');
    rg.addColorStop(0.55, 'rgba(' + col + ',' + (a * 0.45).toFixed(3) + ')');
    rg.addColorStop(1, 'rgba(' + col + ',0)');
    g.fillStyle = rg; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
  }
  function poly(g, pts, fill) {
    g.beginPath(); g.moveTo(pts[0][0], pts[0][1]);
    for (var i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]);
    g.closePath(); g.fillStyle = fill; g.fill();
  }
  function starsLayer(g, W, H, t, n) {
    for (var i = 0; i < (n || STARS.length); i++) {
      var s = STARS[i]; if (!s) continue;
      var tw = 0.55 + 0.45 * Math.sin(t / 620 * s.s + s.p);
      g.fillStyle = 'rgba(230,240,255,' + (s.b * tw).toFixed(3) + ')';
      var x = s.x * W, y = s.y * H;
      g.fillRect(Math.round(x), Math.round(y), s.r > 1.2 ? 2 : 1, s.r > 1.2 ? 2 : 1);
      if (s.r > 1.45) g.fillRect(Math.round(x - 1), Math.round(y), 3, 1);
    }
  }
  function constellation(g, W, H, t, c) {
    if (!c) return;
    var ox = W * 0.06, oy = H * 0.12, sx = W * 0.86, sy = H * 0.42;
    var pts = c.pts.map(function (p) { return [ox + p[0] * sx, oy + p[1] * sy]; });
    g.save(); g.globalCompositeOperation = 'lighter';
    g.strokeStyle = 'rgba(168,204,255,' + (0.30 + 0.10 * Math.sin(t / 900)).toFixed(3) + ')';
    g.lineWidth = 1.2;
    var segs = c.segs || [];
    for (var i = 0; i < segs.length; i++) {
      var a0 = pts[segs[i][0]], a1 = pts[segs[i][1]];
      if (!a0 || !a1) continue;
      g.beginPath(); g.moveTo(a0[0], a0[1]); g.lineTo(a1[0], a1[1]); g.stroke();
    }
    /* 별자리 이름 — 선 위쪽에 작게 */
    try {
      var topY = 1e9, topX = 0;
      pts.forEach(function (pp) { if (pp[1] < topY) { topY = pp[1]; topX = pp[0]; } });
      g.save(); g.globalCompositeOperation = 'source-over';
      g.font = '700 ' + Math.max(10, Math.round(W * 0.030)) + 'px "Pretendard",system-ui,sans-serif';
      g.textAlign = 'center';
      var lx = Math.max(52, Math.min(W - 52, topX));
      var ly = Math.max(H * 0.11, topY - 26);
      g.fillStyle = 'rgba(9,12,26,.88)';
      var tw2 = g.measureText(c.n).width + 20;
      g.beginPath();
      if (g.roundRect) g.roundRect(lx - tw2 / 2, ly - 14, tw2, 21, 9);
      else { g.rect(lx - tw2 / 2, ly - 14, tw2, 21); }
      g.fill();
      g.strokeStyle = 'rgba(168,204,255,.35)'; g.lineWidth = 1;
      if (g.roundRect) { g.beginPath(); g.roundRect(lx - tw2 / 2, ly - 14, tw2, 21, 9); g.stroke(); }
      g.fillStyle = 'rgba(206,226,255,.92)';
      g.fillText(c.n, lx, ly + 1);
      g.restore();
      g.globalCompositeOperation = 'lighter';
    } catch (e) {}
    for (var k = 0; k < pts.length; k++) {
      var tw = 0.6 + 0.4 * Math.sin(t / 500 + k);
      glow(g, pts[k][0], pts[k][1], 11, '210,232,255', 0.28 * tw);
      g.fillStyle = 'rgba(255,255,255,' + (0.72 + 0.2 * tw).toFixed(2) + ')';
      g.fillRect(Math.round(pts[k][0]) - 1, Math.round(pts[k][1]) - 1, 2, 2);
    }
    g.restore();
  }
  function shooting(g, W, H, t) {
    if (Math.random() < 0.006) SHOOT.push({ x: rnd(0.1, 0.8) * W, y: rnd(0.05, 0.3) * H, l: 0, sp: rnd(2.2, 3.6) });
    for (var i = SHOOT.length - 1; i >= 0; i--) {
      var s = SHOOT[i];
      s.l += s.sp; s.x += s.sp * 1.6; s.y += s.sp * 0.8;
      var len = 40;
      var gg = g.createLinearGradient(s.x - len, s.y - len / 2, s.x, s.y);
      gg.addColorStop(0, 'rgba(255,255,255,0)'); gg.addColorStop(1, 'rgba(240,248,255,.95)');
      g.strokeStyle = gg; g.lineWidth = 1.6;
      g.beginPath(); g.moveTo(s.x - len, s.y - len / 2); g.lineTo(s.x, s.y); g.stroke();
      if (s.y > H * 0.6 || s.l > 420) SHOOT.splice(i, 1);
    }
  }
  function steam(g, W, H, t) {
    for (var i = 0; i < 14; i++) {
      var ph = ((t / 5600) + i / 14) % 1;
      var x = W * (0.10 + (i % 5) * 0.19) + Math.sin(t / 1900 + i * 1.7) * W * 0.035;
      var y = H * 0.88 - ph * H * 0.66;
      var r = W * (0.055 + ph * 0.075);
      var a = 0.16 * (1 - ph) * (0.6 + 0.4 * Math.sin(i + t / 900));
      g.save();
      g.translate(x, y);
      g.scale(1, 0.72);
      var rg = g.createRadialGradient(0, 0, 1, 0, 0, r);
      rg.addColorStop(0, 'rgba(238,250,252,' + a.toFixed(3) + ')');
      rg.addColorStop(0.55, 'rgba(220,242,246,' + (a * 0.5).toFixed(3) + ')');
      rg.addColorStop(1, 'rgba(214,240,244,0)');
      g.fillStyle = rg; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill();
      g.restore();
    }
  }
  function sparks(g, W, H, t, col) {
    if (PARTS.length < 46) PARTS.push({ x: rnd(0.2, 0.7) * W, y: H * rnd(0.62, 0.8), vy: rnd(0.25, 0.9), vx: rnd(-0.25, 0.25), l: 0, m: rnd(0.6, 1.4) });
    for (var i = PARTS.length - 1; i >= 0; i--) {
      var p = PARTS[i];
      p.l += 1; p.x += p.vx + Math.sin((t / 300) + i) * 0.14; p.y -= p.vy;
      g.fillStyle = 'rgba(' + col + ',' + Math.max(0, 0.85 - p.l / 120).toFixed(3) + ')';
      g.fillRect(Math.round(p.x), Math.round(p.y), 2, 2);
      if (p.l > 120 || p.y < H * 0.3) PARTS.splice(i, 1);
    }
  }
  function dust(g, W, H, t) {
    for (var i = 0; i < 34; i++) {
      var ph = ((t / 7000) + i / 34) % 1;
      var x = ((i * 97) % W) + Math.sin(t / 1200 + i) * 12;
      var y = H * 0.86 - ph * H * 0.7;
      g.fillStyle = 'rgba(255,238,205,' + (0.16 * Math.sin(ph * Math.PI)).toFixed(3) + ')';
      g.fillRect(Math.round(x), Math.round(y), 1.5, 1.5);
    }
  }
  function drawBG(kind, g, W, H, t) {
    var i;
    var VH = H * 0.66;              /* 패널에 가리지 않는 연출 영역 */
    function flameLocal(cx, by, w, h, seed) {
      g.save();
      g.globalCompositeOperation = 'lighter';
      for (var f = 0; f < 7; f++) {
        var ph = t / 170 + f * 1.1 + seed;
        var fx = cx + (f - 3) * (w / 11) + Math.sin(ph) * w * 0.02;
        var fh = h * (0.32 + 0.68 * Math.pow(Math.abs(Math.sin(ph * 0.9)), 1.3)) * (1 - Math.abs(f - 3) / 5.4);
        var grd = g.createLinearGradient(fx, by, fx, by - fh);
        grd.addColorStop(0, 'rgba(255,120,40,.85)');
        grd.addColorStop(0.5, 'rgba(255,190,84,.72)');
        grd.addColorStop(1, 'rgba(255,246,206,0)');
        g.fillStyle = grd;
        g.beginPath();
        g.moveTo(fx - w / 17, by);
        g.bezierCurveTo(fx - w / 10, by - fh * 0.45, fx - w / 22, by - fh * 0.78, fx, by - fh);
        g.bezierCurveTo(fx + w / 22, by - fh * 0.78, fx + w / 10, by - fh * 0.45, fx + w / 17, by);
        g.closePath(); g.fill();
      }
      /* 심지 근처 밝은 속불 */
      var core = g.createRadialGradient(cx, by - h * 0.22, 1, cx, by - h * 0.22, w * 0.32);
      core.addColorStop(0, 'rgba(255,250,225,.55)');
      core.addColorStop(1, 'rgba(255,220,150,0)');
      g.fillStyle = core;
      g.beginPath(); g.ellipse(cx, by - h * 0.22, w * 0.32, h * 0.42, 0, 0, 7); g.fill();
      g.restore();
    }
    function bookRow(x, y, w, rows, cols) {
      for (var r = 0; r < rows; r++) {
        var ry = y + r * (w * 0.16);
        g.fillStyle = 'rgba(26,18,16,.85)';
        g.fillRect(x - 2, ry + w * 0.145, w + 4, 3);
        for (var c = 0; c < cols; c++) {
          var bh = w * (0.09 + ((r * 7 + c * 5) % 4) * 0.012);
          var bw = w / cols - 3;
          var col = ['#7a4a3a', '#4a5a7a', '#7a6a3a', '#3f5e4c', '#6a3f5a', '#8a6a4a'][(r + c) % 6];
          g.fillStyle = col; g.globalAlpha = 0.62;
          g.fillRect(x + c * (w / cols) + 1, ry + w * 0.145 - bh, bw, bh);
          g.globalAlpha = 1;
        }
      }
    }

    if (kind === 'forge') {
      grad(g, W, H, '#150d0b', '#1d110d', '#080506');
      /* 벽돌 벽 */
      for (i = 0; i < 9; i++) {
        g.fillStyle = 'rgba(84,52,38,' + (0.10 + (i % 2) * 0.04).toFixed(2) + ')';
        g.fillRect(0, VH * i / 9, W, VH / 22);
      }
      /* 화덕 — 아치와 불 */
      var fx0 = W * 0.34, fy0 = VH * 0.80, fw = W * 0.30, fh = VH * 0.30;
      g.fillStyle = '#2a1a15';
      g.beginPath();
      g.moveTo(fx0 - fw / 2, fy0); g.lineTo(fx0 - fw / 2, fy0 - fh + fw / 3);
      g.arc(fx0, fy0 - fh + fw / 3, fw / 2, Math.PI, 0);
      g.lineTo(fx0 + fw / 2, fy0); g.closePath(); g.fill();
      g.save(); g.beginPath();
      g.moveTo(fx0 - fw / 2 + 5, fy0 - 3); g.lineTo(fx0 - fw / 2 + 5, fy0 - fh + fw / 3);
      g.arc(fx0, fy0 - fh + fw / 3, fw / 2 - 5, Math.PI, 0);
      g.lineTo(fx0 + fw / 2 - 5, fy0 - 3); g.closePath(); g.clip();
      g.fillStyle = 'rgba(255,120,40,.28)'; g.fillRect(fx0 - fw / 2, fy0 - fh, fw, fh);
      g.globalCompositeOperation = 'lighter';
      var baseG = g.createRadialGradient(fx0, fy0 - fh * 0.18, 2, fx0, fy0 - fh * 0.18, fw * 0.42);
      baseG.addColorStop(0, 'rgba(255,190,90,.55)');
      baseG.addColorStop(1, 'rgba(255,120,40,0)');
      g.fillStyle = baseG;
      g.beginPath(); g.ellipse(fx0, fy0 - fh * 0.2, fw * 0.42, fh * 0.42, 0, 0, 7); g.fill();
      flameLocal(fx0, fy0 - 4, fw * 0.95, fh * 0.92, 1.3);
      g.restore();
      g.save(); g.globalCompositeOperation = 'lighter';
      drawGlowRest(g, fx0, fy0 - fh * 0.3, W * 0.34, '255,150,60', 0.30 + 0.05 * Math.sin(t / 240));
      g.restore();
      /* 석탄 불티 */
      for (i = 0; i < 16; i++) {
        var ph2 = ((t / 1700) + i / 16) % 1;
        var sx = fx0 + Math.sin(t / 300 + i) * fw * 0.4;
        var sy = fy0 - ph2 * VH * 0.42;
        g.fillStyle = 'rgba(255,' + (150 + (i % 4) * 24) + ',110,' + (0.8 * (1 - ph2)).toFixed(2) + ')';
        g.fillRect(Math.round(sx), Math.round(sy), 2, 2);
      }
      /* 모루 — 나무 그루 + 모루(받침·허리·상판·뿔) + 달군 쇠 */
      var ax0 = W * 0.70, ay0 = VH * 0.86;
      g.fillStyle = '#3a2a20'; g.fillRect(ax0 - W * 0.055, ay0, W * 0.11, VH * 0.12);
      g.fillStyle = 'rgba(255,255,255,.05)'; g.fillRect(ax0 - W * 0.055, ay0, W * 0.11, 2);
      g.fillStyle = '#39404a';
      g.beginPath(); /* 받침 */
      g.moveTo(ax0 - W * 0.075, ay0); g.lineTo(ax0 + W * 0.075, ay0);
      g.lineTo(ax0 + W * 0.055, ay0 - VH * 0.022); g.lineTo(ax0 - W * 0.055, ay0 - VH * 0.022);
      g.closePath(); g.fill();
      g.beginPath(); /* 허리 */
      g.moveTo(ax0 - W * 0.055, ay0 - VH * 0.022); g.lineTo(ax0 + W * 0.055, ay0 - VH * 0.022);
      g.lineTo(ax0 + W * 0.038, ay0 - VH * 0.058); g.lineTo(ax0 - W * 0.038, ay0 - VH * 0.058);
      g.closePath(); g.fill();
      g.fillStyle = '#4a525e';
      g.beginPath(); /* 상판 + 오른쪽 뿔 */
      g.moveTo(ax0 - W * 0.078, ay0 - VH * 0.058); g.lineTo(ax0 + W * 0.050, ay0 - VH * 0.058);
      g.lineTo(ax0 + W * 0.105, ay0 - VH * 0.075); g.lineTo(ax0 + W * 0.048, ay0 - VH * 0.092);
      g.lineTo(ax0 - W * 0.070, ay0 - VH * 0.092);
      g.closePath(); g.fill();
      g.fillStyle = 'rgba(255,255,255,.10)'; g.fillRect(ax0 - W * 0.070, ay0 - VH * 0.092, W * 0.118, 2);
      g.save(); g.globalCompositeOperation = 'lighter';
      var hx = ax0 - W * 0.005, hy = ay0 - VH * 0.105;
      g.fillStyle = 'rgba(255,190,90,.95)'; g.fillRect(hx - W * 0.055, hy, W * 0.11, VH * 0.012);
      drawGlowRest(g, hx, hy, W * 0.10, '255,170,80', 0.45 + 0.1 * Math.sin(t / 200));
      for (i = 0; i < 8; i++) {
        var sp2 = ((t / 900) + i / 8) % 1;
        g.fillStyle = 'rgba(255,210,140,' + (0.9 * (1 - sp2)).toFixed(2) + ')';
        g.fillRect(Math.round(hx + Math.sin(i * 2 + t / 260) * W * 0.06), Math.round(hy - sp2 * VH * 0.16), 2, 2);
      }
      g.restore();
      /* 담금통 — 김이 오르는 물통 */
      var qx = W * 0.10, qy = VH * 0.90;
      g.fillStyle = '#3a2b1e'; g.fillRect(qx - W * 0.055, qy - VH * 0.10, W * 0.11, VH * 0.10);
      g.fillStyle = '#4a3626'; g.fillRect(qx - W * 0.06, qy - VH * 0.10, W * 0.12, VH * 0.016);
      g.fillStyle = 'rgba(150,210,230,.35)'; g.beginPath(); g.ellipse(qx, qy - VH * 0.10, W * 0.055, VH * 0.012, 0, 0, 7); g.fill();
      for (i = 0; i < 3; i++) {
        var qp = ((t / 3600) + i / 3) % 1;
        g.fillStyle = 'rgba(230,244,255,' + (0.10 * (1 - qp)).toFixed(3) + ')';
        g.beginPath(); g.arc(qx + Math.sin(i + t / 900) * W * 0.02, qy - VH * (0.11 + qp * 0.16), W * (0.03 + qp * 0.05), 0, 7); g.fill();
      }
      /* 바닥 */
      g.fillStyle = 'rgba(10,7,8,.55)'; g.fillRect(0, VH * 0.94, W, H - VH * 0.94);
      /* 연장 걸이 — 망치 세 자루 */
      g.strokeStyle = 'rgba(120,96,70,.55)'; g.lineWidth = 2;
      g.beginPath(); g.moveTo(W * 0.06, VH * 0.1); g.lineTo(W * 0.28, VH * 0.1); g.stroke();
      for (i = 0; i < 3; i++) {
        var hxx = W * (0.10 + i * 0.06), hyy = VH * 0.1;
        g.fillStyle = '#3a2a20'; g.fillRect(hxx - 1.5, hyy, 3, VH * 0.10);
        g.fillStyle = '#4a5560'; g.fillRect(hxx - W * 0.02, hyy + VH * 0.085, W * 0.04, VH * 0.025);
      }
      dust(g, W, H, t);
    } else if (kind === 'sea') {
      grad(g, W, H, '#081128', '#102340', '#050a16');
      starsLayer(g, W, H, t, 120);
      /* 달 */
      g.save(); g.globalCompositeOperation = 'lighter';
      drawGlowRest(g, W * 0.78, VH * 0.22, W * 0.20, '255,246,214', 0.35);
      g.restore();
      g.fillStyle = 'rgba(255,250,224,.92)';
      g.beginPath(); g.arc(W * 0.78, VH * 0.22, W * 0.045, 0, 7); g.fill();
      /* 바다 */
      var seaY = VH * 0.62;
      g.fillStyle = '#0a1830'; g.fillRect(0, seaY, W, H - seaY);
      var sg = g.createLinearGradient(0, seaY, 0, H);
      sg.addColorStop(0, 'rgba(90,150,220,.22)'); sg.addColorStop(1, 'rgba(10,20,40,0)');
      g.fillStyle = sg; g.fillRect(0, seaY, W, H - seaY);
      for (i = 0; i < 5; i++) {
        var yy = seaY + H * (0.015 + i * 0.05);
        g.strokeStyle = 'rgba(' + (i % 2 ? '150,200,255' : '110,170,230') + ',' + (0.22 - i * 0.03).toFixed(2) + ')';
        g.lineWidth = 2; g.beginPath();
        for (var x = 0; x <= W; x += 8) {
          var yy2 = yy + Math.sin(x / 34 + t / 700 + i) * (3 + i);
          if (x === 0) g.moveTo(x, yy2); else g.lineTo(x, yy2);
        }
        g.stroke();
      }
      /* 달빛 길 */
      g.save(); g.globalCompositeOperation = 'lighter';
      var mg = g.createLinearGradient(W * 0.78, seaY, W * 0.78, H);
      mg.addColorStop(0, 'rgba(255,246,214,.30)'); mg.addColorStop(1, 'rgba(255,246,214,0)');
      g.fillStyle = mg;
      g.beginPath(); g.moveTo(W * 0.72, seaY); g.lineTo(W * 0.84, seaY); g.lineTo(W * 0.92, H); g.lineTo(W * 0.62, H); g.closePath(); g.fill();
      g.restore();
      /* 등대 */
      var lx0 = W * 0.88;
      g.fillStyle = '#131a28';
      g.beginPath(); g.moveTo(lx0 - W * 0.035, seaY); g.lineTo(lx0 - W * 0.022, VH * 0.30);
      g.lineTo(lx0 + W * 0.022, VH * 0.30); g.lineTo(lx0 + W * 0.035, seaY); g.closePath(); g.fill();
      g.fillStyle = '#0e1522'; g.fillRect(lx0 - W * 0.05, VH * 0.285, W * 0.10, VH * 0.02);
      g.save(); g.globalCompositeOperation = 'lighter';
      drawGlowRest(g, lx0, VH * 0.29, W * 0.07, '255,232,150', 0.6);
      g.restore();
      var ang = t / 2600;
      g.save(); g.translate(lx0, VH * 0.29); g.rotate(ang);
      var lg = g.createLinearGradient(0, 0, -W * 0.8, 0);
      lg.addColorStop(0, 'rgba(255,240,190,.26)'); lg.addColorStop(1, 'rgba(255,240,190,0)');
      g.fillStyle = lg; g.beginPath(); g.moveTo(0, 0); g.lineTo(-W * 0.8, -H * 0.12); g.lineTo(-W * 0.8, H * 0.12); g.closePath(); g.fill();
      g.restore();
      /* 작은 배 */
      g.fillStyle = '#0c1420';
      g.beginPath(); g.moveTo(W * 0.16, seaY + H * 0.02); g.lineTo(W * 0.3, seaY + H * 0.02);
      g.lineTo(W * 0.27, seaY + H * 0.045); g.lineTo(W * 0.19, seaY + H * 0.045); g.closePath(); g.fill();
      g.fillRect(W * 0.225, VH * 0.46, 2, seaY - VH * 0.46);
      g.beginPath(); g.moveTo(W * 0.227, VH * 0.47); g.lineTo(W * 0.30, seaY - H * 0.01);
      g.lineTo(W * 0.227, seaY - H * 0.01); g.closePath(); g.fill();
    } else if (kind === 'steam') {
      grad(g, W, H, '#1c1410', '#2a1c15', '#0a0708');
      /* 나무 벽 */
      for (i = 0; i < 9; i++) {
        g.fillStyle = 'rgba(132,92,60,' + (0.07 + (i % 2) * 0.03).toFixed(2) + ')';
        g.fillRect(i * W / 9, 0, W / 18, VH * 0.52);
      }
      /* 목책 */
      g.fillStyle = 'rgba(36,24,18,.95)';
      for (i = 0; i < 7; i++) g.fillRect(W * (0.04 + i * 0.14), VH * 0.16, W * 0.015, VH * 0.30);
      g.fillRect(0, VH * 0.19, W, VH * 0.013);
      g.fillRect(0, VH * 0.34, W, VH * 0.011);
      g.fillStyle = 'rgba(255,214,150,.08)'; g.fillRect(0, VH * 0.19, W, 2);
      /* 노천탕 — 아래에서 올려다본 물그릇 */
      /* 마루 — 물가 앞쪽 */
      g.fillStyle = 'rgba(78,54,36,.9)';
      g.fillRect(0, VH * 0.56, W, VH * 0.10);
      g.fillStyle = 'rgba(255,214,150,.07)'; g.fillRect(0, VH * 0.56, W, 2);
      for (i = 0; i < 12; i++) { g.fillStyle = 'rgba(40,26,16,.35)'; g.fillRect(i * W / 12, VH * 0.56, 1, VH * 0.10); }
      /* 수건 바구니 */
      g.fillStyle = 'rgba(120,86,54,.95)';
      g.fillRect(W * 0.06, VH * 0.50, W * 0.11, VH * 0.07);
      g.fillStyle = 'rgba(240,236,224,.9)';
      g.fillRect(W * 0.07, VH * 0.485, W * 0.09, VH * 0.022);
      /* 물그릇 */
      g.fillStyle = 'rgba(58,50,44,.95)';
      g.beginPath(); g.ellipse(W * 0.86, VH * 0.545, W * 0.055, VH * 0.016, 0, 0, 7); g.fill();
      var px0 = W * 0.5, py0 = VH * 1.02;
      g.fillStyle = 'rgba(52,44,38,.95)';
      g.beginPath(); g.ellipse(px0, py0, W * 0.62, VH * 0.26, 0, 0, 7); g.fill();
      var wg = g.createLinearGradient(0, VH * 0.74, 0, py0);
      wg.addColorStop(0, 'rgba(96,178,186,.85)');
      wg.addColorStop(0.6, 'rgba(52,124,140,.9)');
      wg.addColorStop(1, 'rgba(24,72,88,.95)');
      g.fillStyle = wg;
      g.beginPath(); g.ellipse(px0, py0, W * 0.56, VH * 0.225, 0, 0, 7); g.fill();
      /* 수면 결 */
      g.strokeStyle = 'rgba(220,250,252,.20)'; g.lineWidth = 2;
      for (i = 0; i < 3; i++) {
        var ry3 = VH * (0.06 + i * 0.055);
        g.beginPath(); g.ellipse(px0, py0, W * 0.50, ry3, 0, Math.PI * 1.06, Math.PI * 1.94); g.stroke();
      }
      /* 돌 테두리 — 앞쪽 몇 개 */
      for (i = 0; i < 5; i++) {
        var rxp = W * (0.14 + i * 0.18), ryp = VH * (0.80 + (i % 2) * 0.035);
        g.fillStyle = 'rgba(58,50,44,.98)';
        g.beginPath(); g.ellipse(rxp, ryp, W * 0.062, VH * 0.026, 0, 0, 7); g.fill();
        g.fillStyle = 'rgba(88,78,68,.9)';
        g.beginPath(); g.ellipse(rxp, ryp - VH * 0.009, W * 0.050, VH * 0.016, 0, 0, 7); g.fill();
      }
      /* 등불 두 개 */
      for (i = 0; i < 2; i++) {
        var lx1 = W * (0.16 + i * 0.68), ly1 = VH * 0.16;
        g.fillStyle = 'rgba(60,44,30,.9)'; g.fillRect(lx1 - 1, 0, 2, ly1);
        g.fillStyle = 'rgba(74,56,36,.95)'; g.fillRect(lx1 - W * 0.020, ly1, W * 0.040, VH * 0.042);
        g.fillStyle = 'rgba(255,226,170,.85)'; g.fillRect(lx1 - W * 0.012, ly1 + VH * 0.008, W * 0.024, VH * 0.026);
        g.save(); g.globalCompositeOperation = 'lighter';
        drawGlowRest(g, lx1, ly1 + VH * 0.022, W * 0.085, '255,200,140', 0.34 + 0.05 * Math.sin(t / 240 + i));
        g.restore();
      }
      steam(g, W, H, t);
        } else if (kind === 'sand') {
      grad(g, W, H, '#1a1024', '#4a2830', '#a05a32');
      starsLayer(g, W, H, t, 60);
      /* 해 */
      g.save(); g.globalCompositeOperation = 'lighter';
      drawGlowRest(g, W * 0.30, VH * 0.42, W * 0.35, '255,190,110', 0.30);
      g.restore();
      g.fillStyle = 'rgba(255,226,170,.85)';
      g.beginPath(); g.arc(W * 0.30, VH * 0.42, W * 0.075, 0, 7); g.fill();
      /* 먼 산 */
      poly(g, [[0, VH * 0.62], [W * 0.22, VH * 0.5], [W * 0.44, VH * 0.62], [W * 0.62, VH * 0.55], [W, VH * 0.64], [W, VH], [0, VH]], 'rgba(78,40,40,.75)');
      /* 모래 언덕 두 겹 */
      g.fillStyle = 'rgba(126,66,44,.85)';
      g.beginPath(); g.moveTo(0, VH * 0.78);
      for (var dx = 0; dx <= W; dx += 8) g.lineTo(dx, VH * 0.78 + Math.sin(dx / 90 + 1) * 14);
      g.lineTo(W, VH); g.lineTo(0, VH); g.closePath(); g.fill();
      g.fillStyle = '#3a2018';
      g.beginPath(); g.moveTo(0, VH * 0.90);
      for (var dx2 = 0; dx2 <= W; dx2 += 8) g.lineTo(dx2, VH * 0.90 + Math.sin(dx2 / 60 + 3) * 8);
      g.lineTo(W, VH); g.lineTo(0, VH); g.closePath(); g.fill();
      /* 대상 실루엣 — 낙타 세 마리 */
      function camel(cx, gy, s8, bob) {
        var col = 'rgba(22,12,10,.92)';
        g.fillStyle = col; g.strokeStyle = col;
        var leg = VH * 0.028 * s8;
        g.lineWidth = Math.max(2, W * 0.007 * s8);
        /* 다리 네 개 */
        g.beginPath(); g.moveTo(cx - W * 0.026 * s8, gy - leg * 0.9); g.lineTo(cx - W * 0.030 * s8, gy); g.stroke();
        g.beginPath(); g.moveTo(cx - W * 0.012 * s8, gy - leg * 0.9); g.lineTo(cx - W * 0.008 * s8, gy); g.stroke();
        g.beginPath(); g.moveTo(cx + W * 0.016 * s8, gy - leg * 0.9); g.lineTo(cx + W * 0.014 * s8, gy); g.stroke();
        g.beginPath(); g.moveTo(cx + W * 0.030 * s8, gy - leg * 0.9); g.lineTo(cx + W * 0.034 * s8, gy); g.stroke();
        /* 몸통 */
        g.beginPath(); g.ellipse(cx, gy - leg * 1.6 - bob, W * 0.036 * s8, VH * 0.021 * s8, 0, 0, 7); g.fill();
        /* 혹 */
        g.beginPath(); g.ellipse(cx, gy - leg * 2.1 - bob, W * 0.016 * s8, VH * 0.017 * s8, 0, 0, 7); g.fill();
        /* 목과 머리 */
        g.lineWidth = Math.max(2, W * 0.010 * s8);
        g.beginPath();
        g.moveTo(cx + W * 0.028 * s8, gy - leg * 1.7 - bob);
        g.quadraticCurveTo(cx + W * 0.048 * s8, gy - leg * 2.2 - bob, cx + W * 0.042 * s8, gy - leg * 2.9 - bob);
        g.stroke();
        g.beginPath(); g.ellipse(cx + W * 0.046 * s8, gy - leg * 3.0 - bob, W * 0.013 * s8, VH * 0.010 * s8, -0.2, 0, 7); g.fill();
      }
      var cx0 = W * 0.58 + Math.sin(t / 3200) * W * 0.02;
      for (i = 0; i < 3; i++) camel(cx0 + i * W * 0.115, VH * (0.86 + i % 2 * 0.02), 1 - i * 0.08, Math.sin(t / 900 + i) * 2);
      /* 천막 */
      poly(g, [[W * 0.06, VH * 0.86], [W * 0.14, VH * 0.72], [W * 0.24, VH * 0.86]], 'rgba(120,44,38,.9)');
      g.fillStyle = 'rgba(60,26,22,.9)'; g.fillRect(W * 0.08, VH * 0.86, W * 0.14, VH * 0.06);
      dust(g, W, H, t);
    } else if (kind === 'sky') {
      grad(g, W, H, '#16234a', '#31517e', '#8fa6c8');
      /* 구름 — 덩어리 세 무리, 천천히 흐른다 */
      function cloudCluster(cx7, cy7, sc7, a7) {
        var puffs = [[0, 0, 1.0], [-0.85, 0.18, 0.72], [0.9, 0.2, 0.66], [-0.4, -0.28, 0.62], [0.45, -0.3, 0.58]];
        for (var k = 0; k < puffs.length; k++) {
          var rx7 = W * 0.17 * sc7 * puffs[k][2];
          var ry7 = VH * 0.055 * sc7 * puffs[k][2];
          var px7 = cx7 + W * 0.17 * sc7 * puffs[k][0];
          var py7 = cy7 + VH * 0.055 * sc7 * puffs[k][1];
          g.save();
          g.translate(px7, py7); g.scale(1, ry7 / rx7);
          var rg7 = g.createRadialGradient(0, 0, 1, 0, 0, rx7);
          rg7.addColorStop(0, 'rgba(250,253,255,' + a7.toFixed(3) + ')');
          rg7.addColorStop(0.45, 'rgba(224,236,252,' + (a7 * 0.8).toFixed(3) + ')');
          rg7.addColorStop(1, 'rgba(190,210,240,0)');
          g.fillStyle = rg7; g.beginPath(); g.arc(0, 0, rx7, 0, 7); g.fill();
          g.restore();
        }
      }
      for (i = 0; i < 3; i++) {
        var cy8 = VH * (0.22 + i * 0.16);
        var a8 = 0.55 - i * 0.12;
        var sc8 = 1.15 - i * 0.18;
        for (var cw = -1; cw < 4; cw++) {
          var cx8 = ((cw * W * 0.55 + t / (110 - i * 26) + i * 130) % (W * 2.0)) - W * 0.5;
          cloudCluster(cx8, cy8, sc8, a8);
        }
      }
      /* 떠 있는 섬 — 윗면 잔디, 아래는 바위 절벽 */
      function isle(cx3, cy3, rw, rh, seed) {
        var rock = g.createLinearGradient(0, cy3, 0, cy3 + rh * 1.7);
        rock.addColorStop(0, 'rgba(64,82,104,.98)');
        rock.addColorStop(0.55, 'rgba(38,50,68,.98)');
        rock.addColorStop(1, 'rgba(18,24,36,.98)');
        g.fillStyle = rock;
        g.beginPath();
        g.moveTo(cx3 - rw, cy3);
        g.lineTo(cx3 - rw * 0.74, cy3 + rh * 0.85);
        g.lineTo(cx3 - rw * 0.50, cy3 + rh * 0.45);
        g.lineTo(cx3 - rw * 0.26, cy3 + rh * 1.45);
        g.lineTo(cx3 + rw * 0.02, cy3 + rh * 0.80);
        g.lineTo(cx3 + rw * 0.28, cy3 + rh * 1.40);
        g.lineTo(cx3 + rw * 0.56, cy3 + rh * 0.66);
        g.lineTo(cx3 + rw * 0.80, cy3 + rh * 0.98);
        g.lineTo(cx3 + rw, cy3);
        g.closePath(); g.fill();
        g.strokeStyle = 'rgba(255,255,255,.06)'; g.lineWidth = 1.5;
        g.beginPath(); g.moveTo(cx3 - rw * 0.5, cy3 + rh * 0.15); g.lineTo(cx3 - rw * 0.3, cy3 + rh * 0.75); g.stroke();
        g.beginPath(); g.moveTo(cx3 + rw * 0.35, cy3 + rh * 0.1); g.lineTo(cx3 + rw * 0.2, cy3 + rh * 0.7); g.stroke();
        /* 잔디 윗면 */
        g.fillStyle = 'rgba(96,142,104,.98)';
        g.beginPath(); g.ellipse(cx3, cy3 - rh * 0.06, rw * 0.98, rh * 0.30, 0, 0, 7); g.fill();
        g.fillStyle = 'rgba(132,180,132,.85)';
        g.beginPath(); g.ellipse(cx3 - rw * 0.08, cy3 - rh * 0.14, rw * 0.72, rh * 0.20, 0, 0, 7); g.fill();
        g.strokeStyle = 'rgba(40,72,52,.5)'; g.lineWidth = 1.5;
        g.beginPath(); g.ellipse(cx3, cy3 - rh * 0.06, rw * 0.98, rh * 0.30, 0, 0, 7); g.stroke();
        /* 소나무 두 그루 */
        for (var tr = 0; tr < 2; tr++) {
          var tx9 = cx3 + (tr ? rw * 0.36 : -rw * 0.34), ty9 = cy3 - rh * 0.14;
          g.fillStyle = 'rgba(28,44,38,.95)';
          g.fillRect(tx9 - 1.5, ty9 - rh * 0.06, 3, rh * 0.14);
          g.beginPath(); g.moveTo(tx9, ty9 - rh * 0.62); g.lineTo(tx9 + rw * 0.11, ty9 - rh * 0.02);
          g.lineTo(tx9 - rw * 0.11, ty9 - rh * 0.02); g.closePath(); g.fill();
          g.fillStyle = 'rgba(44,66,56,.9)';
          g.beginPath(); g.moveTo(tx9, ty9 - rh * 0.44); g.lineTo(tx9 + rw * 0.085, ty9 + rh * 0.04);
          g.lineTo(tx9 - rw * 0.085, ty9 + rh * 0.04); g.closePath(); g.fill();
        }
        /* 아래로 늘어진 덩굴 */
        g.strokeStyle = 'rgba(70,104,80,.75)'; g.lineWidth = 1.5;
        for (var v = 0; v < 2; v++) {
          var vx = cx3 + (v ? rw * 0.55 : -rw * 0.6);
          g.beginPath(); g.moveTo(vx, cy3 + rh * 0.05);
          g.quadraticCurveTo(vx + 6, cy3 + rh * 0.6, vx - 5, cy3 + rh * 1.05);
          g.stroke();
        }
      }
      isle(W * 0.22, VH * 0.58 + Math.sin(t / 3000) * 3, W * 0.17, VH * 0.10, 1);
      isle(W * 0.74, VH * 0.50 + Math.sin(t / 2600 + 2) * 3, W * 0.13, VH * 0.08, 2);
      /* 비행선 */
      var ax2 = W * 0.5 + Math.sin(t / 6000) * W * 0.06, ay2 = VH * 0.26;
      g.fillStyle = 'rgba(42,32,60,.96)';
      g.beginPath(); g.ellipse(ax2, ay2, W * 0.13, VH * 0.042, 0, 0, 7); g.fill();
      g.fillStyle = 'rgba(66,52,92,.85)';
      g.beginPath(); g.ellipse(ax2, ay2 - VH * 0.014, W * 0.115, VH * 0.024, 0, 0, 7); g.fill();
      /* 꼬리 날개 */
      g.fillStyle = 'rgba(34,26,48,.96)';
      poly(g, [[ax2 + W * 0.12, ay2], [ax2 + W * 0.185, ay2 - VH * 0.045], [ax2 + W * 0.175, ay2 + VH * 0.008]], 'rgba(34,26,48,.96)');
      poly(g, [[ax2 + W * 0.12, ay2], [ax2 + W * 0.185, ay2 + VH * 0.030], [ax2 + W * 0.175, ay2 - VH * 0.008]], 'rgba(28,22,40,.96)');
      /* 곤돌라 */
      g.fillStyle = 'rgba(24,18,36,.96)';
      if (g.roundRect) { g.beginPath(); g.roundRect(ax2 - W * 0.055, ay2 + VH * 0.038, W * 0.11, VH * 0.032, 6); g.fill(); }
      else g.fillRect(ax2 - W * 0.055, ay2 + VH * 0.038, W * 0.11, VH * 0.032);
      g.strokeStyle = 'rgba(40,30,54,.9)'; g.lineWidth = 1.5;
      g.beginPath(); g.moveTo(ax2 - W * 0.035, ay2 + VH * 0.038); g.lineTo(ax2 - W * 0.035, ay2 + VH * 0.016); g.stroke();
      g.beginPath(); g.moveTo(ax2 + W * 0.035, ay2 + VH * 0.038); g.lineTo(ax2 + W * 0.035, ay2 + VH * 0.016); g.stroke();
      g.save(); g.globalCompositeOperation = 'lighter';
      drawGlowRest(g, ax2, ay2 + VH * 0.054, W * 0.09, '255,220,150', 0.35);
      for (i = 0; i < 3; i++) {
        g.fillStyle = 'rgba(255,230,170,.85)';
        g.fillRect(ax2 - W * 0.03 + i * W * 0.028, ay2 + VH * 0.050, W * 0.010, VH * 0.010);
      }
      g.restore();
      dust(g, W, H, t);
    } else if (kind === 'library') {
      grad(g, W, H, '#140e1c', '#1c1426', '#08060c');
      /* 서가 세 벽 */
      bookRow(W * 0.04, VH * 0.14, W * 0.26, 5, 6);
      bookRow(W * 0.37, VH * 0.12, W * 0.26, 5, 6);
      bookRow(W * 0.70, VH * 0.14, W * 0.26, 5, 6);
      /* 서가 테두리 */
      g.strokeStyle = 'rgba(96,66,44,.75)'; g.lineWidth = 4;
      [W * 0.04, W * 0.37, W * 0.70].forEach(function (bx2) {
        g.strokeRect(bx2 - 3, VH * 0.10, W * 0.26 + 6, VH * 0.44);
      });
      /* 사다리 */
      g.strokeStyle = 'rgba(120,86,56,.85)'; g.lineWidth = 3;
      g.beginPath(); g.moveTo(W * 0.66, VH * 0.56); g.lineTo(W * 0.72, VH * 0.14); g.stroke();
      g.beginPath(); g.moveTo(W * 0.70, VH * 0.56); g.lineTo(W * 0.76, VH * 0.14); g.stroke();
      for (i = 0; i < 5; i++) {
        var ly2 = VH * (0.18 + i * 0.08);
        g.beginPath(); g.moveTo(W * 0.665 + i * 0.008, ly2); g.lineTo(W * 0.705 + i * 0.008, ly2); g.stroke();
      }
      /* 열람 책상 + 촛불 + 펼친 책 */
      g.fillStyle = '#2a1e1a'; g.fillRect(W * 0.24, VH * 0.66, W * 0.52, VH * 0.05);
      g.fillRect(W * 0.27, VH * 0.71, W * 0.04, VH * 0.06);
      g.fillRect(W * 0.69, VH * 0.71, W * 0.04, VH * 0.06);
      g.fillStyle = 'rgba(246,238,216,.92)';
      g.beginPath(); g.moveTo(W * 0.42, VH * 0.66); g.lineTo(W * 0.5, VH * 0.645); g.lineTo(W * 0.58, VH * 0.66); g.closePath(); g.fill();
      g.strokeStyle = 'rgba(120,96,70,.5)'; g.lineWidth = 1;
      g.beginPath(); g.moveTo(W * 0.5, VH * 0.645); g.lineTo(W * 0.5, VH * 0.66); g.stroke();
      g.fillStyle = '#4a3826'; g.fillRect(W * 0.63, VH * 0.60, W * 0.02, VH * 0.06);
      g.save(); g.globalCompositeOperation = 'lighter';
      drawGlowRest(g, W * 0.64, VH * 0.585, W * 0.22, '255,214,150', 0.34 + 0.05 * Math.sin(t / 260));
      g.restore();
      g.fillStyle = 'rgba(255,226,160,.9)';
      g.beginPath(); g.ellipse(W * 0.64, VH * 0.585, W * 0.008, VH * 0.016, 0, 0, 7); g.fill();
      /* 별 지도 원 */
      g.strokeStyle = 'rgba(170,200,255,.22)'; g.lineWidth = 1.5;
      g.beginPath(); g.arc(W * 0.14, VH * 0.66, W * 0.10, 0, 7); g.stroke();
      for (i = 0; i < 5; i++) {
        g.fillStyle = 'rgba(200,225,255,.5)';
        g.fillRect(Math.round(W * 0.14 + Math.cos(i * 1.4) * W * 0.06), Math.round(VH * 0.66 + Math.sin(i * 1.4) * W * 0.06), 2, 2);
      }
      dust(g, W, H, t);
    } else if (kind === 'hall') {
      grad(g, W, H, '#1a1430', '#241a34', '#0b0810');
      /* 기둥 */
      for (i = 0; i < 4; i++) {
        var colx = W * (0.05 + i * 0.29);
        g.fillStyle = 'rgba(206,186,148,.13)'; g.fillRect(colx, 0, W * 0.075, VH);
        g.fillStyle = 'rgba(255,244,210,.08)'; g.fillRect(colx + W * 0.010, 0, W * 0.012, VH);
        g.fillStyle = 'rgba(206,186,148,.20)'; g.fillRect(colx - W * 0.012, 0, W * 0.10, VH * 0.035);
        g.fillRect(colx - W * 0.012, VH * 0.93, W * 0.10, VH * 0.05);
      }
      /* 걸개 — 왕가 문장 */
      for (i = 0; i < 3; i++) {
        var bx3 = W * (0.21 + i * 0.29);
        poly(g, [[bx3, VH * 0.10], [bx3 + W * 0.09, VH * 0.10], [bx3 + W * 0.09, VH * 0.46], [bx3 + W * 0.045, VH * 0.52], [bx3, VH * 0.46]], 'rgba(126,30,40,.66)');
        g.fillStyle = 'rgba(255,214,140,.5)';
        g.beginPath(); g.arc(bx3 + W * 0.045, VH * 0.27, W * 0.016, 0, 7); g.fill();
        g.fillRect(bx3 + W * 0.043, VH * 0.29, W * 0.004, VH * 0.05);
      }
      /* 샹들리에 */
      g.strokeStyle = 'rgba(240,220,170,.35)'; g.lineWidth = 1.5;
      g.beginPath(); g.moveTo(W * 0.5, 0); g.lineTo(W * 0.5, VH * 0.10); g.stroke();
      g.strokeStyle = 'rgba(220,196,140,.55)'; g.lineWidth = 3;
      g.beginPath(); g.ellipse(W * 0.5, VH * 0.14, W * 0.14, VH * 0.02, 0, 0, 7); g.stroke();
      for (i = 0; i < 5; i++) {
        var cxx2 = W * (0.5 + (i - 2) * 0.06);
        g.fillStyle = 'rgba(246,236,214,.9)'; g.fillRect(cxx2 - 2, VH * 0.14, 4, VH * 0.02);
        g.save(); g.globalCompositeOperation = 'lighter';
        drawGlowRest(g, cxx2, VH * 0.135, W * 0.05, '255,226,160', 0.42 + 0.08 * Math.sin(t / 200 + i));
        g.restore();
      }
      /* 붉은 융단 */
      g.fillStyle = 'rgba(126,26,36,.75)';
      g.beginPath(); g.moveTo(W * 0.34, VH); g.lineTo(W * 0.66, VH); g.lineTo(W * 0.56, VH * 0.62); g.lineTo(W * 0.44, VH * 0.62); g.closePath(); g.fill();
      g.strokeStyle = 'rgba(255,214,140,.25)'; g.lineWidth = 2;
      g.beginPath(); g.moveTo(W * 0.36, VH); g.lineTo(W * 0.45, VH * 0.62); g.stroke();
      g.beginPath(); g.moveTo(W * 0.64, VH); g.lineTo(W * 0.55, VH * 0.62); g.stroke();
      dust(g, W, H, t);
    } else if (kind === 'tavern') {
      grad(g, W, H, '#1a1010', '#2c1a14', '#0a0708');
      /* 선반 + 병 */
      /* 뒷벽 거울 문양 */
      g.fillStyle = 'rgba(80,110,120,.10)';
      g.beginPath(); g.ellipse(W * 0.5, VH * 0.20, W * 0.20, VH * 0.10, 0, 0, 7); g.fill();
      g.strokeStyle = 'rgba(160,140,100,.22)'; g.lineWidth = 2;
      g.beginPath(); g.ellipse(W * 0.5, VH * 0.20, W * 0.20, VH * 0.10, 0, 0, 7); g.stroke();
      g.fillStyle = 'rgba(70,46,32,.92)'; g.fillRect(W * 0.08, VH * 0.30, W * 0.84, VH * 0.028);
      g.fillRect(W * 0.08, VH * 0.44, W * 0.84, VH * 0.028);
      g.fillStyle = 'rgba(255,226,180,.10)'; g.fillRect(W * 0.08, VH * 0.30, W * 0.84, 2);
      for (i = 0; i < 11; i++) {
        var bx4 = W * (0.10 + i * 0.075), by4 = VH * 0.30;
        var bcol = ['rgba(140,96,52,.85)', 'rgba(64,116,96,.85)', 'rgba(126,62,74,.85)'][i % 3];
        g.fillStyle = bcol;
        g.fillRect(bx4, by4 - VH * 0.075, W * 0.022, VH * 0.075);
        g.fillRect(bx4 + W * 0.006, by4 - VH * 0.098, W * 0.010, VH * 0.026);
      }
      for (i = 0; i < 9; i++) {
        var gx1 = W * (0.11 + i * 0.09), gy1 = VH * 0.44;
        g.fillStyle = 'rgba(200,214,226,.5)';
        g.fillRect(gx1, gy1 - VH * 0.035, W * 0.026, VH * 0.035);
        g.fillStyle = 'rgba(255,255,255,.25)';
        g.fillRect(gx1 + 2, gy1 - VH * 0.03, 2, VH * 0.024);
      }
      /* 매달린 램프 */
      g.strokeStyle = 'rgba(150,116,80,.6)'; g.lineWidth = 1.5;
      g.beginPath(); g.moveTo(W * 0.5, 0); g.lineTo(W * 0.5, VH * 0.12); g.stroke();
      poly(g, [[W * 0.46, VH * 0.12], [W * 0.54, VH * 0.12], [W * 0.52, VH * 0.20], [W * 0.48, VH * 0.20]], '#3e2c1e');
      g.save(); g.globalCompositeOperation = 'lighter';
      drawGlowRest(g, W * 0.5, VH * 0.22, W * 0.34, '255,196,120', 0.40 + 0.05 * Math.sin(t / 240));
      g.restore();
      /* 카운터 */
      g.fillStyle = '#2e1c14';
      g.fillRect(0, VH * 0.66, W, H - VH * 0.66);
      g.fillRect(W * 0.04, VH * 0.60, W * 0.92, VH * 0.06);
      g.fillStyle = 'rgba(255,214,150,.14)'; g.fillRect(W * 0.04, VH * 0.60, W * 0.92, 3);
      g.fillStyle = 'rgba(150,108,70,.35)'; g.fillRect(0, VH * 0.70, W, 3);
      /* 잔과 술병 */
      g.fillStyle = 'rgba(210,230,240,.55)';
      g.fillRect(W * 0.40, VH * 0.555, W * 0.026, VH * 0.045);
      g.fillRect(W * 0.62, VH * 0.545, W * 0.022, VH * 0.055);
      g.fillStyle = 'rgba(255,200,120,.55)';
      g.fillRect(W * 0.402, VH * 0.572, W * 0.022, VH * 0.024);
      /* 술통 */
      g.fillStyle = '#3e2a1c';
      g.beginPath(); g.ellipse(W * 0.86, VH * 0.585, W * 0.06, VH * 0.035, 0, 0, 7); g.fill();
      g.fillStyle = '#4a3322'; g.fillRect(W * 0.80, VH * 0.60, W * 0.12, VH * 0.07);
      g.fillStyle = 'rgba(200,170,120,.25)'; g.fillRect(W * 0.80, VH * 0.625, W * 0.12, 2);
      /* 걸상 세 개 */
      for (i = 0; i < 3; i++) {
        var sx7 = W * (0.16 + i * 0.16), sy7 = VH * 0.74;
        g.fillStyle = '#2a1c14';
        g.beginPath(); g.ellipse(sx7, sy7, W * 0.048, VH * 0.014, 0, 0, 7); g.fill();
        g.fillRect(sx7 - W * 0.042, sy7, W * 0.008, VH * 0.06);
        g.fillRect(sx7 + W * 0.034, sy7, W * 0.008, VH * 0.06);
      }
      dust(g, W, H, t);
    } else if (kind === 'market') {
      grad(g, W, H, '#1a1226', '#3c2520', '#0c0810');
      /* 천막 두 개 — 줄무늬 */
      for (var st2 = 0; st2 < 2; st2++) {
        var tx3 = W * (st2 ? 0.54 : 0.06), tw3 = W * 0.38, ty3 = VH * (st2 ? 0.42 : 0.48);
        for (var st3 = 0; st3 < 6; st3++) {
          g.fillStyle = st3 % 2 ? 'rgba(196,74,58,.78)' : 'rgba(240,226,196,.70)';
          var sx6 = tx3 + st3 * tw3 / 6;
          g.fillRect(sx6, ty3 - VH * 0.10, tw3 / 6, VH * 0.10);
          g.beginPath();
          g.moveTo(sx6, ty3 - 1); g.lineTo(sx6 + tw3 / 6, ty3 - 1);
          g.lineTo(sx6 + tw3 / 12, ty3 + VH * 0.022); g.closePath();
          g.fill();
        }
        g.fillStyle = 'rgba(30,18,14,.92)'; g.fillRect(tx3, ty3, tw3, VH * 0.22);
        g.fillStyle = 'rgba(255,214,150,.10)'; g.fillRect(tx3, ty3, tw3, 3);
        /* 상자 */
        g.fillStyle = 'rgba(120,86,54,.95)';
        g.fillRect(tx3 + tw3 * 0.12, ty3 + VH * 0.10, tw3 * 0.18, VH * 0.10);
        g.fillRect(tx3 + tw3 * 0.62, ty3 + VH * 0.06, tw3 * 0.16, VH * 0.14);
      }
      /* 줄에 매단 등불 */
      g.strokeStyle = 'rgba(120,90,60,.55)'; g.lineWidth = 1.5;
      g.beginPath(); g.moveTo(0, VH * 0.24); g.quadraticCurveTo(W * 0.5, VH * 0.32, W, VH * 0.22); g.stroke();
      for (i = 0; i < 6; i++) {
        var lx2 = W * (0.08 + i * 0.17), ly3 = VH * (0.265 + Math.sin(i / 5 * Math.PI) * 0.03);
        g.fillStyle = 'rgba(255,226,170,.9)';
        g.beginPath(); g.ellipse(lx2, ly3, W * 0.016, VH * 0.018, 0, 0, 7); g.fill();
        g.save(); g.globalCompositeOperation = 'lighter';
        drawGlowRest(g, lx2, ly3, W * 0.11, '255,200,120', 0.40 + 0.06 * Math.sin(t / 260 + i));
        g.restore();
      }
      dust(g, W, H, t);
    } else if (kind === 'prayer') {

      var phue = (LASTSTATE && LASTSTATE.hue) || '255,222,150';
      grad(g, W, H, '#06070f', '#12101f', '#05040a');
      /* 뒤쪽 기둥 */
      for (i = 0; i < 4; i++) {
        var px3 = W * (0.04 + i * 0.27);
        g.fillStyle = 'rgba(255,255,255,.035)';
        g.fillRect(px3, 0, W * 0.09, H * 0.9);
        g.fillStyle = 'rgba(' + phue + ',.05)';
        g.fillRect(px3, 0, W * 0.012, H * 0.9);
      }
      /* 아치 창 — 위에서 빛이 쏟아지는 자리 */
      var wx0 = W * 0.5, wy0 = H * 0.30, wr = W * 0.30;
      var archBottom = H * 0.46;
      function archPath(gg) {
        gg.beginPath();
        gg.moveTo(wx0 - wr, archBottom);
        gg.lineTo(wx0 - wr, wy0);
        gg.arc(wx0, wy0, wr, Math.PI, 0);
        gg.lineTo(wx0 + wr, archBottom);
        gg.closePath();
      }
      /* 창 안쪽 — 아치 모양으로 잘라 스테인드글라스를 채운다 */
      g.save();
      archPath(g); g.clip();
      var sky2 = g.createLinearGradient(0, wy0 - wr, 0, archBottom);
      sky2.addColorStop(0, 'rgba(' + phue + ',.42)');
      sky2.addColorStop(0.55, 'rgba(' + phue + ',.20)');
      sky2.addColorStop(1, 'rgba(' + phue + ',.10)');
      g.fillStyle = sky2; g.fillRect(wx0 - wr - 4, wy0 - wr - 4, wr * 2 + 8, archBottom - wy0 + wr + 8);
      var glass = ['rgba(255,255,255,.10)', 'rgba(0,0,0,.16)', 'rgba(255,255,255,.05)'];
      for (var gv = 0; gv < 7; gv++) {
        var gx0 = wx0 - wr + gv * (wr * 2 / 7);
        g.fillStyle = glass[gv % 3];
        g.fillRect(gx0, wy0 - wr, wr * 2 / 7 - 2, archBottom - wy0 + wr);
      }
      /* 창살 */
      g.strokeStyle = 'rgba(20,18,30,.55)'; g.lineWidth = 3;
      for (var gb = 1; gb < 3; gb++) {
        g.beginPath(); g.moveTo(wx0 - wr + gb * (wr * 2 / 3), wy0 - wr); g.lineTo(wx0 - wr + gb * (wr * 2 / 3), archBottom); g.stroke();
      }
      for (var gh = 1; gh < 4; gh++) {
        g.beginPath(); g.moveTo(wx0 - wr, wy0 + gh * (archBottom - wy0) / 4); g.lineTo(wx0 + wr, wy0 + gh * (archBottom - wy0) / 4); g.stroke();
      }
      g.restore();
      /* 창 테두리 */
      g.strokeStyle = 'rgba(255,240,210,.22)'; g.lineWidth = 3; archPath(g); g.stroke();
      g.strokeStyle = 'rgba(255,240,210,.10)'; g.lineWidth = 1;
      g.beginPath(); g.arc(wx0, wy0, wr * 0.62, Math.PI, 0); g.stroke();
      /* 쏟아지는 빛줄기 — 창에서 제단으로 모인다 */
      g.save();
      g.globalCompositeOperation = 'lighter';
      var ax = W * 0.5, ay = H * 0.74;
      for (i = 0; i < 7; i++) {
        var sx5 = wx0 - wr + i * (wr * 2 / 6);
        var a4 = 0.12 + 0.05 * Math.sin(t / 900 + i);
        var bg5 = g.createLinearGradient(sx5, wy0 - wr * 0.4, ax, ay);
        bg5.addColorStop(0, 'rgba(' + phue + ',0)');
        bg5.addColorStop(0.35, 'rgba(' + phue + ',' + (a4 * 1.4).toFixed(3) + ')');
        bg5.addColorStop(1, 'rgba(' + phue + ',0)');
        g.fillStyle = bg5;
        g.beginPath(); g.moveTo(sx5 - 8, wy0 - wr * 0.4); g.lineTo(sx5 + 8, wy0 - wr * 0.4); g.lineTo(ax + W * 0.07, ay); g.lineTo(ax - W * 0.07, ay); g.closePath(); g.fill();
      }
      drawGlowRest(g, ax, ay - H * 0.06, W * 0.32, phue, 0.24 + 0.05 * Math.sin(t / 800));
      g.restore();
      /* 계단 · 제단 */
      g.fillStyle = '#0d0b16';
      g.fillRect(0, H * 0.86, W, H * 0.14);
      g.fillStyle = 'rgba(255,255,255,.04)'; g.fillRect(0, H * 0.86, W, 2);
      g.fillStyle = '#141122';
      g.fillRect(ax - W * 0.16, H * 0.80, W * 0.32, H * 0.08);
      g.fillStyle = '#191527';
      g.fillRect(ax - W * 0.13, H * 0.74, W * 0.26, H * 0.07);
      /* 제단보 */
      g.fillStyle = 'rgba(' + phue + ',.20)';
      g.fillRect(ax - W * 0.125, H * 0.745, W * 0.25, H * 0.022);
      g.fillStyle = 'rgba(255,255,255,.09)';
      g.fillRect(ax - W * 0.125, H * 0.766, W * 0.25, 2);
      /* 촛대 세 개 + 불꽃 */
      for (i = 0; i < 3; i++) {
        var cx2 = ax + (i - 1) * W * 0.085;
        var cy2 = H * 0.735;
        g.fillStyle = '#241d1a'; g.fillRect(cx2 - 2, cy2, 4, H * 0.022);
        g.fillStyle = 'rgba(246,236,214,.92)'; g.fillRect(cx2 - 3, cy2 - H * 0.026, 6, H * 0.026);
        var flick = 0.75 + 0.25 * Math.sin(t / 150 + i * 2);
        g.save(); g.globalCompositeOperation = 'lighter';
        drawGlowRest(g, cx2, cy2 - H * 0.034, W * 0.05, '255,214,150', 0.5 * flick);
        g.fillStyle = 'rgba(255,226,160,' + (0.9 * flick).toFixed(2) + ')';
        g.beginPath(); g.ellipse(cx2, cy2 - H * 0.034, W * 0.007, H * 0.014 * flick, 0, 0, 7); g.fill();
        g.restore();
      }
      /* 봉헌 그릇 */
      g.fillStyle = 'rgba(210,180,120,.5)';
      g.beginPath(); g.ellipse(ax, H * 0.728, W * 0.045, H * 0.010, 0, 0, 7); g.fill();
      /* 후광 + 사방 별 */
      g.save(); g.globalCompositeOperation = 'lighter';
      g.strokeStyle = 'rgba(' + phue + ',' + (0.22 + 0.06 * Math.sin(t / 700)).toFixed(3) + ')';
      g.lineWidth = 1.5;
      g.beginPath(); g.arc(ax, ay - H * 0.10, W * 0.16 + Math.sin(t / 1100) * 2, 0, 7); g.stroke();
      g.beginPath(); g.arc(ax, ay - H * 0.10, W * 0.10, 0, 7); g.stroke();
      for (var sp = 0; sp < 8; sp++) {
        var an = sp * Math.PI / 4 + t / 6000;
        var rr2 = W * (sp % 2 ? 0.05 : 0.14);
        g.fillStyle = 'rgba(' + phue + ',' + (0.55 * (0.6 + 0.4 * Math.sin(t / 500 + sp))).toFixed(2) + ')';
        g.fillRect(Math.round(ax + Math.cos(an) * rr2), Math.round(ay - H * 0.10 + Math.sin(an) * rr2), 2, 2);
      }
      g.restore();
      /* 제단 위로 떠오르는 빛 알갱이 */
      for (i = 0; i < 22; i++) {
        var ph2 = ((t / 6400) + i / 22) % 1;
        var mx = ax + Math.sin(i * 2.3 + t / 1700) * W * (0.05 + (i % 4) * 0.035);
        var my = H * 0.74 - ph2 * H * 0.52;
        g.fillStyle = 'rgba(' + phue + ',' + (0.65 * Math.sin(ph2 * Math.PI)).toFixed(3) + ')';
        g.fillRect(Math.round(mx), Math.round(my), 2, 2);
      }
      dust(g, W, H, t);
    } else if (kind === 'stars') {
      grad(g, W, H, '#04050f', '#0a1030', '#161a3c');
      /* 은하수 — 가장자리를 풀어 놓은 두 겹 */
      g.save();
      poly(g, [[0, H * 0.46], [W, H * 0.12], [W, H * 0.38], [0, H * 0.72]], 'rgba(150,175,235,.055)');
      poly(g, [[0, H * 0.52], [W, H * 0.19], [W, H * 0.31], [0, H * 0.66]], 'rgba(198,214,255,.075)');
      var mw = g.createLinearGradient(0, H * 0.1, 0, H * 0.75);
      mw.addColorStop(0, 'rgba(120,150,220,0)');
      mw.addColorStop(0.5, 'rgba(150,175,235,.10)');
      mw.addColorStop(1, 'rgba(120,150,220,0)');
      g.fillStyle = mw; g.fillRect(0, 0, W, H);
      g.restore();
      starsLayer(g, W, H, t, 190);
      constellation(g, W, H, t, LASTSTATE && LASTSTATE.cst);
      shooting(g, W, H, t);
      /* 섬 실루엣 + 망원경 */
      g.fillStyle = 'rgba(8,10,20,.95)';
      g.beginPath(); g.moveTo(0, H * 0.92);
      for (var sx3 = 0; sx3 <= W; sx3 += 12) g.lineTo(sx3, H * 0.92 + Math.sin(sx3 / 70) * 6);
      g.lineTo(W, H); g.lineTo(0, H); g.closePath(); g.fill();
      /* 망원경 — 세 발 받침 + 긴 관, 오른쪽 아래 실루엣 */
      var tgx = W * 0.80, tgy = VH * 0.90, thx = W * 0.80, thy = VH * 0.66;
      g.strokeStyle = 'rgba(8,10,20,.96)'; g.lineCap = 'round';
      g.lineWidth = Math.max(3, W * 0.011);
      g.beginPath(); g.moveTo(tgx, tgy); g.lineTo(thx, thy); g.stroke();
      g.beginPath(); g.moveTo(tgx, tgy); g.lineTo(thx - W * 0.06, thy + W * 0.05); g.stroke();
      g.beginPath(); g.moveTo(tgx, tgy); g.lineTo(thx + W * 0.06, thy + W * 0.05); g.stroke();
      g.beginPath(); g.moveTo(tgx - W * 0.05, tgy - 2); g.lineTo(tgx + W * 0.05, tgy - 2); g.stroke();
      g.save();
      g.translate(thx, thy);
      g.rotate(-0.7);
      /* 관 — 굵은 원통 + 앞 렌즈 후드 + 뒤 접안부 */
      g.fillStyle = 'rgba(10,12,24,.98)';
      if (g.roundRect) { g.beginPath(); g.roundRect(-W * 0.030, -W * 0.022, W * 0.155, W * 0.044, W * 0.012); g.fill(); }
      else g.fillRect(-W * 0.030, -W * 0.022, W * 0.155, W * 0.044);
      g.fillStyle = 'rgba(22,26,44,.98)';
      if (g.roundRect) { g.beginPath(); g.roundRect(W * 0.118, -W * 0.030, W * 0.030, W * 0.060, W * 0.010); g.fill(); }
      else g.fillRect(W * 0.118, -W * 0.030, W * 0.030, W * 0.060);
      g.fillStyle = 'rgba(8,10,20,.98)';
      g.fillRect(-W * 0.048, -W * 0.016, W * 0.022, W * 0.032);
      /* 받침 연결부 */
      g.fillRect(-W * 0.006, -W * 0.010, W * 0.020, W * 0.048);
      g.restore();
      glow(g, W * 0.5, H * 0.5, W * 0.5, '120,150,220', 0.10);
    }
    /* 공통 비네트 */
    var vg = g.createRadialGradient(W / 2, H * 0.45, W * 0.2, W / 2, H * 0.45, W * 0.95);
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.62)');
    g.fillStyle = vg; g.fillRect(0, 0, W, H);
  }
  function HREST(H) { return H * 0.45; }

  function loop(ts) {
    if (!LASTSTATE || !G) return;
    var W = LASTSTATE.W || 390, H = LASTSTATE.H || 844;
    LASTSTATE.t0 = LASTSTATE.t0 || ts;
    var t = ts - LASTSTATE.t0;
    G.clearRect(0, 0, W, H);
    try { drawBG(LASTSTATE.sc.bg || 'stars', G, W, H, t); } catch (e) {
      G.fillStyle = '#08060c'; G.fillRect(0, 0, W, H);
    }
    RAF = requestAnimationFrame(loop);
  }

  function play(key, npcId) {
    var sc = (typeof key === 'object') ? key : sceneOf(key);
    if (!sc) return false;
    /* 2026-12-13: 장면 스펙이 아니면(활동 결과 객체 등) 레이어를 만들지 않는다.
       예전에는 레이어를 먼저 띄우고 steps 를 읽다가 던져서 검은 화면이 남았다. */
    if (!sc.steps || !sc.steps.length || typeof sc.steps.forEach !== 'function') return false;
    css(); seedStars();
    var old = $('scnLayer'); if (old && old.parentNode) old.parentNode.removeChild(old);
    LAYER = document.createElement('div');
    LAYER.id = 'scnLayer'; LAYER.className = 'scn-layer';
    LAYER.innerHTML =
      '<canvas id="scnCanvas" class="scn-cv"></canvas>' +
      '<div class="scn-head"><b id="scnTitle">' + esc(sc.title || '') + '</b><div class="scn-dots" id="scnDots"></div></div>' +
      '<button class="scn-x" id="scnX">닫기</button>' +
      '<div class="scn-panel" id="scnPanel"></div>';
    document.body.appendChild(LAYER);
    CV = $('scnCanvas');
    /* 닫기 버튼은 레이어를 만든 직후 바로 연결한다 — 아래에서 무엇이 잘못돼도 갇히지 않게 */
    var xBtn = $('scnX');
    if (xBtn) xBtn.onclick = function () { close(); };
    var seq = [];
    try {
      sc.steps.forEach(function (s2, i) {
        seq.push({ type: 'cut', who: s2.who, t: s2.t });
        if (sc.choice && sc.choice.at === i + 1) seq.push({ type: 'choice' });
      });
      if (sc.choice && sc.choice.at > sc.steps.length) seq.push({ type: 'choice' });
    } catch (e) {
      try { console.warn('scene', e); } catch (e2) {}
      close();
      return false;
    }
    LASTSTATE = { sc: sc, key: (typeof key === 'string' ? key : (sc.shrine ? 'pray_' + sc.shrine : 'scene')), seq: seq, i: 0, npc: npcId || sc.npc, cst: (sc.star ? (CONST[seasonOf()] || CONST['봄']) : null), W: 390, H: 844, t0: 0 };
    LASTSTATE.hue = sc.hue || '176,212,255';
    /* 별지기 장면이면 제목에 계절과 별자리 이름을 붙인다 */
    if (sc.star) { var tt = $('scnTitle'); if (tt) tt.textContent = '🔭 ' + sc.season + '의 밤 · ' + sc.constName; }
    resize();
    render();
    window.addEventListener('resize', resize);
    cancelAnimationFrame(RAF);
    RAF = requestAnimationFrame(loop);
    sfx(sc.star ? 'altar' : 'ok');
    try { if (typeof RG !== 'undefined' && RG.bgmScene) RG.bgmScene('mansion'); else if (window.RG_AUDIO && RG_AUDIO.bgm) RG_AUDIO.bgm('mansion'); } catch (e) {}
    return true;
  }

  function close() {
    cancelAnimationFrame(RAF); RAF = 0;
    try { window.removeEventListener('resize', resize); } catch (e) {}
    var el = $('scnLayer');
    if (el && el.parentNode) el.parentNode.removeChild(el);
    LASTSTATE = null; LAYER = null; CV = null; G = null;
    try { RG.save && RG.save(); } catch (e) {}
  }

  window.RG_SCENE = {
    play: play, close: close, choiceFor: choiceFor, scenes: SCENES,
    playPrayer: playPrayer, shrines: SHRINES, prayThemes: PRAY_THEMES, record: record,
    isOpen: function () { return !!LASTSTATE; },
    season: seasonOf,
    /* 검사용 — 현재 화면 단계 · 문구 */
    state: function () {
      if (!LASTSTATE) return null;
      var cur = LASTSTATE.seq[LASTSTATE.i] || { type: 'end' };
      return { key: LASTSTATE.key, i: LASTSTATE.i, of: LASTSTATE.seq.length, type: cur.type,
        text: (document.getElementById('scnPanel') || {}).innerText || '' };
    }
  };
})();
