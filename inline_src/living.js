/* ================= 여왕이 되는 시간 — living.js =================
   「살아있는 딸」 시스템
   1) 반항기(13~15) — 스케줄을 제멋대로 바꾸는 날 + 아빠의 세 가지 대응
   2) 월간 일기장 — 그달의 실제 활동·감정을 담은 2~3줄 속마음 + 몰래 훔쳐보기
   3) 추억 이벤트 — 생일 · 첫 월급 선물 · 아빠가 앓아눕는 날(역할 반전 간호)
   4) 엔딩 「아빠 성적표」 — 5개 항목 S/A/B/C + 에피소드를 콕 집는 딸의 평가
   5) 현실 시간 인사 — 시간대 6구간 × 방문 간격 × 나이대로 달라지는 첫 대사
   6) 스케줄 제안 — 딸이 먼저 배우고 싶은 것을 말한다 (수락/거절 반응)
   7) 소문 시스템 — 도박장·신전·무사수행·축제 성적이 신문·소문·평판에 반영
   8) 아빠 컨디션 — 일만 시키면 쓰러지고, 딸이 간호하는 장면
   ================================================================ */
(function () {
  'use strict';
  var RG = window.RG;
  if (!RG) return;

  var CNT = ['play', 'vac', 'talk', 'work', 'class', 'gift', 'pet', 'clothes', 'heal', 'rest', 'explore', 'fest', 'den', 'walk'];
  var TOWNS = { byeolbit: '별빛 왕도', port: '푸른 항구', onsen: '안개 온천', desert: '황금 사막', sky: '하늘 마을' };

  function S() { return RG.S || null; }
  function esc(x) { try { return RG.esc(x); } catch (e) { return String(x); } }
  function pick(a) { return a[(Math.random() * a.length) | 0]; }
  function clamp(v, a, b) { return RG.clamp(v, a, b); }
  function after(ms, fn) { RG.after(ms, fn); }
  function toast(t) { try { RG.toast(t); } catch (e) { } }
  function say(t, who) { try { RG.say(t, who); } catch (e) { } }
  /* 대화창이 떠 있는 동안에는 끼어들지 않고, 창이 닫힌 뒤에 말한다
     (결과 대화를 읽는 중에 인사·제안이 덮어써 '깨진' 것처럼 보이던 문제) */
  function sayWhenFree(t, who) {
    var run = function () { say(t, who); };
    try { if (RG.afterIdle && RG.afterIdle(run)) return; } catch (e) { }
    say(t, who);
  }
  function openWhenFree(fn) {
    try { if (RG.afterIdle && RG.afterIdle(fn)) return true; } catch (e) { }
    fn(); return false;
  }
  function fmt(v) { try { return RG.fmt(v); } catch (e) { return String(v); } }
  function num(v) { return Math.round(v); }

  function live() {
    var s = S(); if (!s) return null;
    if (!s.live || typeof s.live !== 'object') s.live = {};
    var l = s.live;
    if (!l.cnt || typeof l.cnt !== 'object') l.cnt = {};
    for (var i = 0; i < CNT.length; i++) if (typeof l.cnt[CNT[i]] !== 'number') l.cnt[CNT[i]] = 0;
    if (!Array.isArray(l.diary)) l.diary = [];
    if (!Array.isArray(l.mem)) l.mem = [];
    if (!Array.isArray(l.rumor)) l.rumor = [];
    if (!l.dad || typeof l.dad.hp !== 'number') l.dad = { hp: 100 };
    if (!l.peek || typeof l.peek.n !== 'number') l.peek = { n: 0, caught: 0 };
    if (!l.rep || typeof l.rep !== 'object') l.rep = { byeolbit: 0, port: 0, onsen: 0, desert: 0, sky: 0 };
    if (typeof l.visits !== 'number') l.visits = 0;
    if (typeof l.lastSeen !== 'number') l.lastSeen = 0;
    if (l.prop === undefined) l.prop = null;
    if (!Array.isArray(l.propHist)) l.propHist = [];
    if (l.reb === undefined) l.reb = null;
    if (typeof l.rebelRisk !== 'number') l.rebelRisk = 0;
    return l;
  }
  function band() { var s = S(); if (!s) return 'child'; return s.age <= 12 ? 'child' : (s.age <= 15 ? 'teen' : 'late'); }
  function name() { var s = S(); return (s && s.name) || '세라'; }
  function itemName(kind, id) {
    var list = kind === 'class' ? RG.CLASSES : (kind === 'job' ? RG.JOBS : RG.RESTS);
    var out = '';
    (list || []).forEach(function (x) { if (x.id === id) out = x.n; });
    return out || '쉼';
  }
  function outfitCount() { var s = S(); try { return ((s.wardrobe.own || []).length - 1) + (s.wardrobe.ownA || []).length; } catch (e) { return 0; } }

  /* ================= 5. 현실 시간 인사 ================= */
  var HOUR_SLOT = [
    { k: 'dawn', a: 0, b: 4 },     /* 새벽 */
    { k: 'sunup', a: 4, b: 6 },    /* 동틀녘 */
    { k: 'morning', a: 6, b: 9 },  /* 아침 */
    { k: 'forenoon', a: 9, b: 12 },
    { k: 'noon', a: 12, b: 14 },   /* 점심 */
    { k: 'after', a: 14, b: 18 },
    { k: 'evening', a: 18, b: 21 },/* 저녁 */
    { k: 'night', a: 21, b: 24 }   /* 밤 */
  ];
  function slotOf(h) {
    for (var i = 0; i < HOUR_SLOT.length; i++) if (h >= HOUR_SLOT[i].a && h < HOUR_SLOT[i].b) return HOUR_SLOT[i].k;
    return 'night';
  }
  /* 시간대 인사 — 나이대별 말투 */
  var HELLO = {
    dawn: {
      child: ['아빠, 아직 안 잤어? 나도 방금 깼어…', '이 시간에 아빠가 깨어 있으면 나도 자다가 눈이 떠져.'],
      teen: ['아빠 또 늦게 잤지? 창밖이 아직 깜깜한데.', '새벽에 깨어 있는 아빠 보면… 조금 걱정돼.'],
      late: ['아빠, 새벽이야. 물 한 잔 마시고 자자.', '이 시간까지 깨어 있으면 내일 아침에 또 피곤하잖아, 아빠.']
    },
    sunup: {
      child: ['아빠, 하늘이 붉어졌어! 같이 창밖 봐.', '동트는 소리에 깼어. 아빠도 들었어?'],
      teen: ['해 뜨는 거 봤어? 나 오늘은 일찍 일어났다?', '새벽 공기가 차가워. 아빠 겉옷 챙겨.'],
      late: ['동틀녘 빛은 늘 같으면서도 달라. 아빠, 오늘은 좀 천천히 시작하자.']
    },
    morning: {
      child: ['아빠, 아침! 나 오늘 뭐 배울까?', '아빠가 깨워 주면 기분이 좋아. 좋은 아침!'],
      teen: ['…아침이야. 밥은 먹었어? 나는 아직 졸려.', '아빠, 오늘 아침은 조용하네. 좋다.'],
      late: ['아빠, 아침이야. 오늘 일정은 어떻게 돼?', '좋은 아침. 창문 열었더니 오늘 바람이 좋아.']
    },
    forenoon: {
      child: ['아빠, 나 지금 제일 열심히 하는 중!', '아빠는 뭐 해? 나는 오전이 제일 좋아.'],
      teen: ['오전인데 벌써 지쳤어… 아빠는 힘들지 않아?', '아빠, 나 오전에는 머리가 잘 돌아가.'],
      late: ['오전에는 집중이 잘 돼. 아빠도 무리하지 마.']
    },
    noon: {
      child: ['아빠, 점심 먹었어? 나는 빵 먹었어!', '점심시간! 아빠랑 같이 먹으면 좋겠다.'],
      teen: ['점심 먹었어? 나는 대충 넘겼어… 아빠는 꼭 챙겨 먹어.', '아빠, 이 시간엔 좀 쉬어. 일만 하면 안 돼.'],
      late: ['점심은 챙겨 먹었어? 나는 아직인데, 같이 먹을까?']
    },
    after: {
      child: ['아빠, 오후다! 나 이제 놀아도 돼?', '오후엔 햇빛이 좋아서 마음이 들떠.'],
      teen: ['오후엔 이상하게 시간이 빨라. 아빠는 어때?', '아빠, 오늘 오후는 나랑 좀 있어 줄 수 있어?'],
      late: ['오후 햇살이 좋아. 아빠, 잠깐 창가에 앉아 있을래?']
    },
    evening: {
      child: ['아빠, 저녁이다! 오늘 하루 어땠어?', '저녁엔 아빠랑 이야기하는 게 제일 좋아.'],
      teen: ['저녁이야. …오늘은 별로였어. 아빠는?', '아빠, 저녁 먹으면서 이야기하자.'],
      late: ['하루가 저물었네. 아빠, 오늘 수고했어.']
    },
    night: {
      child: ['아빠, 잘 자! 내일도 같이 놀자.', '밤이야. 아빠, 문단속 했어?'],
      teen: ['아직 안 자? 나는 이제 자려고. …아빠도 자.', '밤에 혼자 있는 거 싫어. 아빠는 안 그러지?'],
      late: ['아빠, 오늘 하루도 끝났어. 잘 자.', '밤 공기가 차. 아빠, 이불 잘 덮고 자.']
    }
  };
  var GAP_LINE = {
    same: { child: ['오늘 또 왔네! 나 아까부터 기다렸어.', '또 봤다! 아빠 얼굴 보니까 좋아.'],
      teen: ['또 왔어? …뭐, 반가운 건 사실이야.', '아까도 봤는데. …또 오면 어쩌려고.'],
      late: ['다시 왔네. 나는 늘 여기 있어.', '또 만났어. 오늘은 두 번이라 기분이 좋아.'] },
    one: { child: ['하루 만이야! 나 아빠 보고 싶었어.', '어제 안 왔잖아. 나 기다렸는데!'],
      teen: ['하루 만이네. …별로 안 기다렸어. 조금은.', '어제는 안 왔지. 뭐, 바빴겠지.'],
      late: ['하루 만에 왔네. 나는 잘 지냈어, 아빠는?', '하루가 길었어. 그래도 아빠가 왔으니까.'] },
    few: { child: ['며칠 만이다! 나 그동안 아빠 얘기만 했어.', '오랜만이야! 나 아빠가 보고 싶어서 그림 그렸어.'],
      teen: ['며칠 만이잖아. …나 그동안 많이 컸어, 봐.', '오랜만이네. 별일 없었어? …없었지?'],
      late: ['며칠 만이야. 아빠가 없으니까 집이 조금 조용했어.', '오랜만에 왔네. 나는 그동안 책을 읽고 있었어.'] },
    long: { child: ['아빠! 진짜 오랜만이야! 나 보고 싶었어!', '아빠가 없어서 심심했어… 이제 같이 놀자!'],
      teen: ['…오랜만이네. 나 기다린 거 아니야. 정말이야.', '아빠, 너무 오래 걸렸어. …보고 싶었어, 한 번만 말할게.'],
      late: ['오랜만이에요, 아빠. 보고 싶었어요. 말하지 않아도 알았죠?', '기다렸어요. 아빠가 오면 이 이야기부터 하려고 했는데… 보고 싶었어요.'] }
  };
  function gapOf(now, last) {
    if (!last) return 'same';
    var d = Math.floor((now - last) / 86400000);
    if (d <= 0) return 'same';
    if (d === 1) return 'one';
    if (d <= 6) return 'few';
    return 'long';
  }
  function greet() {
    var s = S(), l = live(); if (!s || !l || s.ended) return;
    if (l._greeted) return;
    /* 오프닝·갈림길·이벤트 시트가 떠 있으면 잠시 미룬다 */
    var busy = false;
    try {
      var open = document.getElementById('ehOpen');
      if (open && !open.hidden) busy = true;
      var sw = document.getElementById('sheetWrap');
      if (sw && !sw.hidden) busy = true;
      var ol = document.getElementById('outLayer');
      if (ol && !ol.hidden) busy = true;
    } catch (e) { }
    if (busy) { after(2500, greet); return; }
    l._greeted = 1;
    var now = new Date();
    var slot = slotOf(now.getHours());
    var gap = gapOf(now.getTime(), l.lastSeen);
    var b = band();
    var line = pick(HELLO[slot][b]);
    if (l.visits > 0) line += ' ' + pick(GAP_LINE[gap][b]);
    /* 생일·시험 같은 개인 사실 한 줄 덧붙이기 */
    var extra = '';
    if (l.prop && l.prop.state === 'open') extra = ' 그리고… 아빠, 지난번에 말한 거 기억해?';
    else if (l.dad.hp < 45) extra = ' 아빠 얼굴이 좀 안 좋아 보여. 오늘은 쉬어.';
    else if (s.aff >= 80) extra = ' 요즘 아빠랑 있으면 마음이 놓여.';
    else if (s.aff <= 30) extra = ' …요즘 아빠랑 말이 잘 안 통하는 것 같아.';
    l.lastSeen = now.getTime();
    l.visits++;
    var who = b === 'child' ? name() : name();
    after(900, function () { sayWhenFree(line + extra, who); });
  }

  /* ================= 1. 반항기 ================= */
  var REBEL_OPEN = {
    child: [''],
    teen: [
      '{n}: 아빠, 이번 달은 내가 정했어. 학원 대신 친구들이랑 시장에 갈 거야.',
      '{n}: 아빠는 늘 정해 주기만 하잖아. 이번엔 내가 하고 싶은 걸 할래.',
      '{n}: …그 수업, 사실 가기 싫었어. 말 안 했지만. 이번 달은 안 갈 거야.'
    ],
    late: ['']
  };
  function rebelDue(prevAge) {
    var s = S(), l = live(); if (!s || !l) return false;
    var age = prevAge || s.age;
    if (age < 13 || age > 15) return false;
    if (s.flags && s.flags.rebelMonth === (s.age + '-' + s.month)) return false;
    var risk = 0.10 + (l.rebelRisk || 0) * 0.05;
    if (s.aff < 45) risk += 0.18;
    if (s.st.stress > 58) risk += 0.16;
    if (l.prop && l.prop.state === 'ignored') risk += 0.12;
    return Math.random() < risk;
  }
  function openRebel() {
    var s = S(), l = live(); if (!s || !l) return;
    s.flags = s.flags || {};
    s.flags.rebelMonth = s.age + '-' + s.month;
    var line = pick(REBEL_OPEN[band()] || REBEL_OPEN.teen);
    if (!line) return;
    var h = '<div class="lv-card"><div class="lv-ico">🌪️</div><div><b>반항기 · 스케줄을 바꿔 버렸다</b>' +
      '<p>' + esc(line.replace('{n}', name())) + '</p></div></div>';
    h += '<p class="sheet-note">이번 달 한 번, 딸이 자기 마음대로 하루를 보냈습니다. 아빠는 어떻게 답하시겠습니까?</p>';
    h += '<div class="lv-choices">';
    h += '<button class="lv-ch" data-act="lvRebel" data-id="trust"><b>믿고 맡긴다</b><span>“그렇게 해 봐. 대신 스스로 책임지는 거다.”</span><i>친밀도 소폭↑ · 스트레스↓ · 자율성↑</i></button>';
    h += '<button class="lv-ch" data-act="lvRebel" data-id="hurt"><b>서운함을 전한다</b><span>“말도 없이 그러면 아빠는 서운해.”</span><i>친밀도 유지 · 스트레스 소폭↑ · 솔직함</i></button>';
    h += '<button class="lv-ch" data-act="lvRebel" data-id="strict"><b>단호히 타이른다</b><span>“약속한 건 지켜야지. 다음엔 안 된다.”</span><i>친밀도↓ · 스트레스↑ · 규율↑</i></button>';
    h += '</div>';
    RG.openSheet('🌪️ 반항기', h, false, 'event');
  }
  function resolveRebel(choice) {
    var s = S(), l = live(); if (!s || !l) return;
    var b = band();
    var aff = 0, stress = 0, line = '', fx = {};
    if (choice === 'trust') {
      aff = 3; stress = -7;
      line = b === 'teen'
        ? '“정말? …믿어 주는 거야? 그럼 나, 잘하고 올게. 약속해.” 딸의 어깨에서 힘이 빠졌다. 창밖으로 나가던 발걸음이 조금 가벼워 보였다.'
        : '딸이 잠깐 아무 말도 못 했다. 그러다 작게 “고마워, 아빠”라고 말하고 방으로 들어갔다.';
      l.rebelRisk = Math.max(0, (l.rebelRisk || 0) - 1);
    } else if (choice === 'hurt') {
      aff = 1; stress = 2;
      line = '“미안… 나 그런 뜻은 아니었어.” 딸이 손끝으로 소매를 만지작거렸다. 화난 게 아니라, 아빠가 서운했다는 말이 더 아픈 얼굴이었다.';
      l.rebelRisk = Math.max(0, (l.rebelRisk || 0));
    } else {
      aff = -5; stress = 7;
      line = '“…알았어. 다음엔 안 그러면 되잖아.” 딸은 대답 대신 방문을 닫았다. 문 너머에서 침대가 삐걱이는 소리가 한참 이어졌다.';
      l.rebelRisk = (l.rebelRisk || 0) + 1;
      s.st.moral = clamp(s.st.moral + 1, 0, 100);
    }
    s.aff = clamp(s.aff + aff, 0, 100);
    s.st.stress = clamp(s.st.stress + stress, 0, 100);
    l.mem.push({ id: 'rebel_' + choice, age: s.age, month: s.month, at: Date.now() });
    var secret = choice === 'trust'
      ? '사실은 아빠가 화낼까 봐 무서웠어. 믿어 줘서… 생각보다 마음이 놨어.'
      : (choice === 'hurt' ? '아빠가 서운하다고 하니까 내가 나쁜 아이 같았어. 다음엔 말하고 갈게.'
        : '아빠는 늘 옳아. 그래서 더 답답해. …그래도 아빠니까 참는 거야.');
    l.diary.push({
      ico: '🌪️', t: '반항기 · ' + (choice === 'trust' ? '믿어 주신 날' : (choice === 'hurt' ? '서운함을 들은 날' : '혼난 날')),
      x: line, age: s.age, month: s.month, at: Date.now(), secret: secret, special: 'rebel'
    });
    try { RG_ALBUM && RG_ALBUM.add && RG_ALBUM.add('🌪️', '반항기 · 스케줄을 바꾼 날', line); } catch (e) { }
    RG.closeSheet();
    say(line + '\n\n' + (aff >= 0 ? '친밀도 +' + aff : '친밀도 ' + aff) + (stress ? ' · 스트레스 ' + (stress > 0 ? '+' : '') + stress : ''));
    RG.renderAll(); RG.save && RG.save();
  }

  /* ================= 2. 월간 일기 ================= */
  function writeMonthlyDiary(age, month) {
    var s = S(), l = live(); if (!s || !l) return;
    var key = age + '-' + month;
    for (var i = 0; i < l.diary.length; i++) if (l.diary[i].key === key) return;
    var plan = (s.lastPlan || []).filter(Boolean);
    var acts = plan.map(function (p) { return itemName(p.k, p.id); });
    var uniq = [];
    acts.forEach(function (a) { if (a && uniq.indexOf(a) < 0) uniq.push(a); });
    var workN = 0, restN = 0, classN = 0;
    plan.forEach(function (p) { if (p.k === 'job') workN++; else if (p.k === 'class') classN++; else restN++; });
    var b = age <= 12 ? 'child' : (age <= 15 ? 'teen' : 'late');
    var moodTxt = s.aff >= 70 ? '아빠랑 있는 시간이 좋았어'
      : (s.aff <= 35 ? '아빠랑 조금 어색했어' : '그럭저럭 괜찮았어');
    var parts = [];
    if (uniq.length) {
      parts.push(b === 'child'
        ? month + '월엔 ' + uniq.slice(0, 2).join(', ') + (uniq.length > 2 ? '도' : '') + ' 했어!'
        : month + '월엔 ' + uniq.slice(0, 2).join(', ') + (uniq.length > 2 ? ' 같은 것도' : '') + ' 했어.');
    } else {
      parts.push(month + '월엔 별로 한 게 없어. 그냥 흘러갔어.');
    }
    if (workN >= 2) parts.push(b === 'child' ? '아빠가 일을 많이 시켜서 조금 피곤했어.' : '일이 많았어. 몸이 무거웠지만 아빠도 힘들 거라고 생각했어.');
    else if (restN >= 2) parts.push(b === 'child' ? '쉬는 날이 많아서 좋았어!' : '쉬는 시간이 많아서 머리가 맑았어.');
    if (classN && b !== 'child') parts.push('배운 건 조금씩 쌓이고 있어. 아직 서툴지만.');
    var memo = (l.mem || []).filter(function (m) { return m.age === age && m.month === month; });
    memo.forEach(function (m) {
      if (m.id === 'porridge') parts.push('아빠가 아팠을 때 죽을 끓였어. 짜긴 했는데 다 드셨어.');
      if (m.id === 'towel') parts.push('아빠 이마에 물수건을 올려 드렸어. 손이 떨렸어.');
      if (m.id === 'story') parts.push('아빠 손을 잡고 옛날 이야기를 해 드렸어. 아빠가 웃었어.');
      if (m.id === 'firstpay') parts.push('첫 월급으로 아빠한테 작은 목도리를 샀어. 아직 안 보여 줬는데.');
      if (m.id === 'birthday') parts.push('생일에 아빠가 선물을 줬어. 포장을 뜯을 때 손이 떨렸어.');
    });
    if (s.ill > 0) parts.push('몸이 안 좋아서 하루종일 누워 있었어. 아빠가 걱정했어.');
    try {
      if (window.RG_PET && RG_PET.hasPet && RG_PET.hasPet()) {
        var p = RG_PET.ensure();
        parts.push(RG_PET.name() + '랑 놀았어. ' + (p.bond > 60 ? '이제 나를 알아보는 것 같아.' : '아직 조금 낯가려.'));
      }
    } catch (e) { }
    parts.push(moodTxt + '.');
    var text = parts.slice(0, 3).join(' ');
    var secret = b === 'child'
      ? '아빠가 나를 자랑스러워했으면 좋겠어. 그래서 안 힘들다고 말했어.'
      : (b === 'teen'
        ? '아빠는 나를 아직 어린애로 보는 것 같아. 나도 많이 자랐는데.'
        : '아빠가 언제까지 나랑 이렇게 지낼 수 있을까. 그게 가끔 무서워.');
    var entry = { key: key, ico: '📔', t: age + '세 ' + month + '월의 일기', x: text, age: age, month: month, at: Date.now(), secret: secret };
    l.diary.push(entry);
    if (l.diary.length > 120) l.diary.shift();
    try { RG_ALBUM && RG_ALBUM.add && RG_ALBUM.add('📔', age + '세 ' + month + '월', text); } catch (e) { }
  }
  function openDiary() {
    var s = S(), l = live(); if (!s || !l) return;
    var h = '<div class="lv-head"><b>' + esc(name()) + '의 일기장</b><span>지금 ' + s.age + '세 · 친밀도 ' + num(s.aff) + '</span></div>';
    if (!l.diary.length) h += '<p class="sheet-note">아직 적힌 일기가 없습니다. 한 달을 마치면 그달의 일기가 여기에 쌓입니다.</p>';
    h += '<div class="lv-diary">';
    l.diary.slice().reverse().slice(0, 24).forEach(function (d, i) {
      var idx = l.diary.length - 1 - i;
      h += '<div class="lv-dcard"><div class="lv-dt"><span>' + (d.ico || '📔') + '</span><b>' + esc(d.t || '') + '</b><i>' + esc((d.age || '') + '세 ' + (d.month || '') + '월') + '</i></div>' +
        '<p>' + esc(d.x || '') + '</p></div>';
    });
    h += '</div>';
    h += '<div class="lv-actions"><button class="lv-btn" data-act="lvPeek">👀 몰래 훔쳐보기</button></div>' +
      '<p class="sheet-note">훔쳐보면 딸이 적어 둔 속마음을 볼 수 있습니다. 다만, 들키면 크게 서운해합니다.</p>';
    RG.openSheet('📔 일기장', h);
  }
  function openPeek() {
    var s = S(), l = live(); if (!s || !l) return;
    if (!l.diary.length) { toast('아직 훔쳐볼 일기가 없습니다'); return; }
    var b = band();
    var chance = 0.34 + (s.aff < 40 ? 0.10 : 0) + (b === 'teen' ? 0.06 : 0);
    var caught = Math.random() < chance;
    l.peek.n++;
    if (!caught) {
      var d = l.diary[l.diary.length - 1];
      var secret = d.secret || '요즘 아빠가 나를 어떻게 생각하는지 궁금해. 물어보지는 못하지만.';
      var h = '<div class="lv-card"><div class="lv-ico">👀</div><div><b>몰래 넘겨 본 마지막 장</b>' +
        '<p>' + esc(secret) + '</p></div></div>' +
        '<p class="sheet-note">아무도 모르게 덮었다. 페이지 모서리가 조금 접혀 있었다.</p>' +
        '<div class="lv-actions"><button class="lv-btn" data-act="lvClose">조용히 덮는다</button></div>';
      RG.openSheet('👀 일기장 · 몰래', h);
      s.aff = clamp(s.aff + 0.5, 0, 100);
      /* 속마음 힌트는 다음 달 제안·반항 확률에 반영 */
      l.rebelRisk = Math.max(0, (l.rebelRisk || 0) - 0.5);
    } else {
      l.peek.caught++;
      l.rebelRisk = (l.rebelRisk || 0) + 1;
      var pen = b === 'teen' ? RG.rnd(6, 9) : (b === 'late' ? RG.rnd(5, 8) : RG.rnd(3, 5));
      s.aff = clamp(s.aff - pen, 0, 100);
      var line = b === 'teen'
        ? '“아빠, 지금 내 일기 봤지.” 딸이 문가에 서 있었다. 목소리가 낮았다. “그런 것도 몰래 보는 거야? 나는 아빠한테 그런 거 안 해.”'
        : (b === 'late' ? '“아빠.” 딸이 일기장을 조용히 가져갔다. “물어보면 말해 줄 수도 있었는데. 그렇게 하면… 나는 이제 뭘 믿어.”'
          : '“아빠, 그거 내 일기야!” 딸이 울먹이며 일기장을 빼앗아 갔다. “보면 안 되는 거잖아!”');
      var h2 = '<div class="lv-card bad"><div class="lv-ico">💢</div><div><b>들켰다</b><p>' + esc(line) + '</p></div></div>' +
        '<p class="sheet-note">친밀도 -' + pen + ' · 다음 달 반항기가 일어나기 쉬워졌습니다.</p>' +
        '<div class="lv-actions"><button class="lv-btn" data-act="lvClose">사과한다</button></div>';
      RG.openSheet('💢 들켰다', h2);
      s.st.stress = clamp(s.st.stress + 2, 0, 100);
      l.mem.push({ id: 'peek_caught', age: s.age, month: s.month, at: Date.now() });
    }
    RG.save && RG.save();
  }

  /* ================= 3. 추억 이벤트 · 아빠 컨디션 ================= */
  function dadHp(v) {
    var l = live(); if (!l) return;
    l.dad.hp = clamp(l.dad.hp + v, 0, 100);
    if (l.dad.hp <= 0 && !l.dad.fainted) collapse();
  }
  function collapse() {
    var s = S(), l = live(); if (!s || !l) return;
    l.dad.fainted = 1;
    l.mem.push({ id: 'collapse', age: s.age, month: s.month, at: Date.now() });
    var b = band();
    var open = b === 'child'
      ? '아빠가 바닥에 앉은 채로 눈을 감고 있었어. “아빠? 아빠!” 부르는데 대답이 늦었어.'
      : (b === 'teen'
        ? '아빠가 식탁에 엎드린 채 일어나지 못했다. 손목을 잡아 보니 차가웠다. “아빠, 일어나 봐. 나 여기 있어.”'
        : '아빠가 의자에서 미끄러지듯 주저앉았다. 나는 울지 않으려고 숨을 세 번 쉬고 나서야 전화를 걸었다.');
    var h = '<div class="lv-card bad"><div class="lv-ico">🛏️</div><div><b>아빠가 쓰러졌다</b><p>' + esc(open) + '</p></div></div>' +
      '<p class="sheet-note">딸이 아빠 곁에 앉았다. 무엇을 해 줄까.</p><div class="lv-choices">' +
      '<button class="lv-ch" data-act="lvCare" data-id="porridge"><b>죽을 쑤어 먹인다</b><span>“아빠, 뜨거우니까 식혀서 먹어.”</span><i>솜씨는 서툴지만 마음이 담긴 한 그릇</i></button>' +
      '<button class="lv-ch" data-act="lvCare" data-id="towel"><b>물수건으로 이마를 식힌다</b><span>조용히 옆에 앉아 몇 번이고 물을 갈아 준다</span><i>말없는 간호</i></button>' +
      '<button class="lv-ch" data-act="lvCare" data-id="story"><b>손을 잡고 이야기를 해 준다</b><span>“옛날에 아빠가 나한테 해 준 이야기, 기억나?”</span><i>마음을 놓게 하는 목소리</i></button>' +
      '</div>';
    RG.openSheet('🛏️ 아빠가 쓰러진 날', h, false, 'event');
  }
  function resolveCare(kind) {
    var s = S(), l = live(); if (!s || !l) return;
    var b = band(), txt = '', aff = 0;
    if (kind === 'porridge') {
      txt = b === 'child' ? '죽이 조금 짰지만, 아빠는 한 숟갈도 남기지 않았다. 나는 그게 제일 기뻤다.'
        : (b === 'teen' ? '죽을 끓이다가 손을 데었다. 아빠가 그 손을 먼저 봐 줬다. “네가 아프면 안 되지.”'
          : '죽을 쑤면서 아빠가 늘 해 주던 말을 떠올렸다. “따뜻한 건 천천히.” 이번엔 내가 그 말을 했다.');
      aff = 5; dadHp(28);
    } else if (kind === 'towel') {
      txt = '물수건을 네 번 갈았다. 아빠가 잠들자 나는 의자에 앉아 새벽까지 깨어 있었다. 아무 말도 하지 않았는데, 그게 더 편했다.';
      aff = 4; dadHp(24);
    } else {
      txt = '아빠가 어릴 적 이야기를 해 달라고 했다. 나는 기억나는 대로 이어 붙였다. 아빠는 웃다가 잠이 들었다. 손은 아직 내 손을 잡고 있었다.';
      aff = 6; dadHp(22); s.st.stress = clamp(s.st.stress - 4, 0, 100);
    }
    l.mem.push({ id: kind, age: s.age, month: s.month, at: Date.now() });
    l.cnt.heal++;
    s.aff = clamp(s.aff + aff, 0, 100);
    l.dad.fainted = 0;
    RG.closeSheet();
    say(txt + '\n\n아빠 컨디션 +' + (kind === 'porridge' ? 28 : kind === 'towel' ? 24 : 22) + ' · 친밀도 +' + aff);
    RG.toast('딸이 아빠를 간호했습니다 (회상에 기록)');
    RG.renderAll(); RG.save && RG.save();
  }
  /* 첫 월급 선물 — 첫 알바(work) 달에 한 번 */
  function firstPayCheck() {
    var s = S(), l = live(); if (!s || !l) return;
    if (l.firstPay) return;
    l.firstPay = 1;
    l.mem.push({ id: 'firstpay', age: s.age, month: s.month, at: Date.now() });
    l.cnt.gift++;
    var b = band();
    var line = b === 'child'
      ? '“아빠, 이거… 내가 번 돈으로 산 거야.” 작은 종이 봉투 안에 손수건이 들어 있었다. “아빠가 땀을 많이 흘리니까.”'
      : (b === 'teen' ? '“별거 아니야. 그냥…” 딸이 목도리를 밀어 넣었다. “첫 월급이잖아. 아빠한테 주고 싶었어. 안 받으면 서운해.”'
        : '“첫 월급은 아빠한테 드리는 게 맞다고 생각했어.” 목도리 끝에 딸의 손바느질이 조금 삐뚤어져 있었다. “다음엔 더 잘 만들게.”');
    s.aff = clamp(s.aff + 5, 0, 100);
    after(1200, function () { sayWhenFree(line + '\n\n친밀도 +5 · 첫 월급 선물'); toast('🎁 첫 월급으로 아빠에게 선물을 샀습니다'); });
    try { RG_ALBUM && RG_ALBUM.add && RG_ALBUM.add('🎁', '첫 월급 선물', line); } catch (e) { }
    RG.save && RG.save();
  }
  function birthdayMemory(g) {
    var s = S(), l = live(); if (!s || !l) return;
    var dup = (l.mem || []).some(function (m) { return m.id === 'birthday' && m.age === s.age; });
    if (!dup) l.mem.push({ id: 'birthday', age: s.age, month: s.month, at: Date.now(), gift: g });
    l.cnt.gift++;
  }

  /* ================= 6. 스케줄 제안 ================= */
  var PROPOSE_LINES = {
    child: ['아빠, 이번엔 {x} 배우고 싶어! 진짜야!', '아빠, 나 {x} 해 보고 싶어. 해도 돼?'],
    teen: ['아빠, 이번 달엔 {x} 하고 싶어. 그냥… 하고 싶어서.', '아빠, 나 {x}에 관심 생겼어. 넣어 줄 수 있어?'],
    late: ['아빠, 이번 달 계획에 {x}을 넣고 싶어. 준비해 두었어.', '아빠, {x}을 해 보려고 해. 해 보고 싶어서.']
  };
  function proposeCandidate() {
    var s = S(), l = live(); if (!s || !l) return null;
    var pool = [];
    (RG.CLASSES || []).forEach(function (c) { if (!c.req || !c.req.age || s.age >= c.req.age) pool.push({ k: 'class', id: c.id, n: c.n, stat: c.key || '' }); });
    (RG.JOBS || []).forEach(function (j) { if (!j.req || !j.req.age || s.age >= j.req.age) pool.push({ k: 'job', id: j.id, n: j.n }); });
    (RG.RESTS || []).forEach(function (r) { if (r.id !== 'vacation') pool.push({ k: 'rest', id: r.id, n: r.n }); });
    if (!pool.length) return null;
    /* 2026-12-23 — 최근에 냈던 제안은 다시 고르지 않는다(같은 제안 반복 방지) */
    var hist = (l.propHist || []).slice(-4);
    var fresh = pool.filter(function (x) { return hist.indexOf(x.k + ':' + x.id) < 0; });
    if (fresh.length) pool = fresh;
    /* 성향 반영: 능력치가 낮은 쪽 수업을 조금 더 고른다 */
    var want = pool[(Math.random() * pool.length) | 0];
    return want;
  }
  function openProposal(cand) {
    var s = S(), l = live(); if (!s || !l || !cand) return;
    var b = band();
    var line = pick(PROPOSE_LINES[b]).replace('{x}', cand.n);
    var h = '<div class="lv-card"><div class="lv-ico">💬</div><div><b>' + esc(name()) + '의 제안</b><p>' + esc(line) + '</p></div></div>' +
      '<p class="sheet-note">수락하면 이번 달 빈 칸에 바로 편성됩니다. 미뤄도 이번 달 스케줄 실행은 그대로 할 수 있어요.</p>' +
      '<div class="lv-choices">' +
      '<button class="lv-ch" data-act="lvProposal" data-id="yes"><b>스케줄에 넣는다</b><span>“좋아, 이번 달은 그걸 해 보자.”</span><i>' + esc(cand.n) + ' 편성 · 실행하면 친밀도 보너스</i></button>' +
      '<button class="lv-ch" data-act="lvProposal" data-id="no"><b>이번 달은 미룬다</b><span>“다음에 하자. 이번 달은 다른 걸 하자.”</span><i>살짝 서운함 · 다음 달 반응 변화</i></button>' +
      '</div>';
    RG.openSheet('💬 이번 달 제안', h, false, 'event');
  }
  function resolveProposal(ans) {
    var s = S(), l = live(); if (!s || !l) { RG.closeSheet(); return; }
    var p = l.prop; if (!p || p.state !== 'open') { RG.closeSheet(); return; }
    if (ans !== 'yes' && ans !== 'no') ans = 'no';
    var b = band();
    if (ans === 'yes') {
      var slot = -1;
      for (var i = (s.slot || 0); i < 3; i++) { if (!s.plan || !s.plan[i]) { slot = i; break; } }
      if (slot < 0) { p.state = 'declined'; toast('이번 달은 이미 세 칸이 다 찼습니다'); RG.closeSheet(); RG.save && RG.save(); return; }
      try { RG.planSet(slot, p.k, p.id); } catch (e) { }
      p.state = 'accepted';
      var line = b === 'child' ? '“진짜? 신난다! 나 잘할 거야!” 딸이 방 안을 한 바퀴 돌았다.'
        : (b === 'teen' ? '“…응. 고마워, 아빠.” 짧게 대답했지만 입꼬리가 올라가 있었다.'
          : '“고마워요. 기대해도 돼요.” 딸이 계획표에 조용히 동그라미를 쳤다.');
      say(line);
      toast('🗓️ ' + p.n + ' 편성 — 실행하면 친밀도 보너스');
    } else {
      p.state = 'declined';
      var line2 = b === 'child' ? '“아… 응. 알았어.” 딸이 고개를 숙였다. 대답은 했지만 목소리가 작았다.'
        : (b === 'teen' ? '“됐어. 그냥 물어본 거야.” 딸이 어깨를 으쓱하고 돌아섰다. 등이 조금 굳어 있었다.'
          : '“네, 알겠어요.” 딸은 더 말하지 않았다. 대신 계획표를 접어 서랍에 넣었다.');
      s.aff = clamp(s.aff - 1, 0, 100);
      s.st.stress = clamp(s.st.stress + 1, 0, 100);
      say(line2 + '\n\n친밀도 -1');
    }
    RG.closeSheet();
    RG.renderAll(); RG.save && RG.save();
  }
  function checkProposalDone() {
    var s = S(), l = live(); if (!s || !l || !l.prop) return;
    if (l.prop.state !== 'accepted' && l.prop.state !== 'open') return;
    if (l.prop.age !== s.age || l.prop.month !== s.month) return;
    var used = s.planUsed || {};
    for (var k in used) {
      if (used[k] && used[k].k === l.prop.k && used[k].id === l.prop.id) {
        l.prop.state = 'done';
        l.prop.doneAt = Date.now();
        s.aff = clamp(s.aff + 3, 0, 100);
        l.cnt.play++;
        var b = band();
        after(700, function () {
          say(b === 'child' ? '“아빠! 나 오늘 ' + l.prop.n + ' 했어! 봤지? 나 잘했지?”'
            : (b === 'teen' ? '“오늘 ' + l.prop.n + ' 해 봤어. …생각보다 재밌었어. 아빠가 넣어 줘서 다행이야.”'
              : '“' + l.prop.n + ', 해 냈어요. 아빠가 믿어 줘서 할 수 있었어요.”') + '\n\n친밀도 +3');
        });
        try { RG_ALBUM && RG_ALBUM.add && RG_ALBUM.add('🗓️', '딸이 고른 ' + l.prop.n, '딸이 먼저 말한 활동을 그대로 해 냈다.'); } catch (e) { }
        RG.save && RG.save();
        return;
      }
    }
  }

  /* ================= 7. 소문 시스템 ================= */
  var RUMOR_STYLE = {
    byeolbit: function (t) { return '광장에서 들리는 이야기 — ' + t; },
    port: function (t) { return '부두 노무자들 사이에서 — ' + t; },
    onsen: function (t) { return '온천탕 처마 밑에서 — ' + t; },
    desert: function (t) { return '시장 천막 그늘에서 — ' + t; },
    sky: function (t) { return '구름 정거장에서 — ' + t; }
  };
  function rumor(tag, text, town, delta) {
    var s = S(), l = live(); if (!s || !l) return;
    town = town || 'byeolbit';
    l.rumor.push({ tag: tag, text: text, town: town, at: Date.now(), age: s.age, month: s.month });
    if (l.rumor.length > 60) l.rumor.shift();
    if (delta) l.rep[town] = clamp((l.rep[town] || 0) + delta, -50, 100);
    if (delta > 0) s.fame = clamp((s.fame || 0) + 0.5, 0, 999);
    RG.save && RG.save();
  }
  function newsItems() {
    var s = S(), l = live(); if (!s || !l) return [];
    var out = [];
    var recent = l.rumor.slice(-3).reverse();
    recent.forEach(function (r) {
      out.push({ ico: '🗣️', img: 'bld.temple2', t: TOWNS[r.town] + '의 소문', b: (RUMOR_STYLE[r.town] || RUMOR_STYLE.byeolbit)(r.text) });
    });
    return out;
  }
  function openRumor() {
    var s = S(), l = live(); if (!s || !l) return;
    var h = '<div class="lv-head"><b>마을의 소문</b><span>명성 ' + num(s.fame) + ' · 방문 ' + l.visits + '회</span></div>';
    h += '<div class="lv-rep">';
    Object.keys(TOWNS).forEach(function (t) {
      var v = l.rep[t] || 0;
      var pct = Math.max(0, Math.min(100, 50 + v));
      h += '<div class="lv-reprow"><span>' + TOWNS[t] + '</span><div class="lv-bar"><i style="width:' + pct + '%"></i></div><b>' + (v > 0 ? '+' : '') + v + '</b></div>';
    });
    h += '</div>';
    if (!l.rumor.length) h += '<p class="sheet-note">아직 들리는 이야기가 없습니다. 도박장·신전·무사수행·축제에서 무언가를 해 보세요.</p>';
    h += '<div class="lv-diary">';
    l.rumor.slice().reverse().slice(0, 14).forEach(function (r) {
      h += '<div class="lv-dcard"><div class="lv-dt"><span>🗣️</span><b>' + esc(TOWNS[r.town] || '마을') + '</b><i>' + esc((r.age || '') + '세 ' + (r.month || '') + '월') + '</i></div>' +
        '<p>' + esc(r.text) + '</p></div>';
    });
    h += '</div>';
    RG.openSheet('🗣️ 소문 듣기', h);
  }

  /* ================= 4. 아빠 성적표 ================= */
  function grade(score, cuts) {
    if (score >= cuts[0]) return 'S';
    if (score >= cuts[1]) return 'A';
    if (score >= cuts[2]) return 'B';
    return 'C';
  }
  function reportData() {
    var s = S(), l = live(); if (!s || !l) return null;
    var c = l.cnt;
    var months = Math.max(1, (s.age - 10) * 12 + s.month);
    var play = c.play + c.vac * 2 + c.walk + c.pet * 0.5;
    var talk = c.talk + c.gift * 0.5;
    var learn = c.class;
    var work = c.work;
    var rest = c.rest + c.vac * 2;
    var care = c.gift + c.heal * 2 + outfitCount() + c.pet * 0.4;
    var rows = [
      { k: '함께한 시간', v: play, cut: [months * 1.1, months * 0.65, months * 0.3], unit: '회' },
      { k: '대화·다정함', v: talk, cut: [months * 0.9, months * 0.5, months * 0.2], unit: '회' },
      { k: '배움 응원', v: learn, cut: [months * 0.85, months * 0.5, months * 0.22], unit: '회' },
      { k: '쉼의 균형', v: work ? rest / Math.max(1, work) : 1.5, cut: [1.0, 0.6, 0.32], unit: '' },
      { k: '선물·배려', v: care, cut: [12, 7, 3], unit: '회' }
    ];
    rows.forEach(function (r) { r.g = grade(r.v, r.cut); });
    return { rows: rows, play: play, talk: talk, learn: learn, rest: rest, work: work, care: care, months: months };
  }
  function reportHTML() {
    var s = S(), l = live(); if (!s || !l) return '';
    var d = reportData(); if (!d) return '';
    var c = l.cnt;
    var gcol = { S: '#ffd166', A: '#8fe08a', B: '#7fc8ff', C: '#e08a8a' };
    var h = '<div class="lv-report"><div class="lv-rt">' + esc(name()) + '의 아빠 성적표</div><div class="lv-rsub">' +
      d.months + '개월 · 함께한 시간 ' + num(d.play) + '회 · 대화 ' + num(d.talk) + '회 · 배움 ' + num(d.learn) + '회</div>' +
      '<div class="lv-rows">';
    d.rows.forEach(function (r) {
      var show = r.unit === '' ? (window.LANG === 'en' ? '×' + (Math.round(r.v * 100) / 100) : (Math.round(r.v * 100) / 100) + '배') : ((window.LANG === 'en' ? num(r.v) : num(r.v)) + (window.LANG === 'en' && r.unit === '회' ? ' times' : r.unit));
      h += '<div class="lv-rrow"><span class="lv-rk">' + r.k + '</span><span class="lv-rd">' + show + '</span>' +
        '<b class="lv-rg" style="color:' + (gcol[r.g] || '#fff') + '">' + r.g + '</b></div>';
    });
    h += '</div>';
    var comment = commentText();
    h += '<div class="lv-comment">“' + esc(comment) + '”</div></div>';
    return h;
  }
  /* 딸의 코멘트 — 패턴 조합 (성적표와 공유 카드가 같은 문장을 쓴다) */
  var _usedMem = {};
  function commentLines() {
    var s = S(), l = live(); if (!s || !l) return [];
    var d = reportData(); if (!d) return [];
    var c = l.cnt;
    var lines = [];
    _usedMem = {};
    var b = s.age >= 16 ? 'late' : (s.age >= 13 ? 'teen' : 'child');
    if (d.play < d.months * 0.3) lines.push('아빠는 돈은 잘 벌었지만, 나랑 놀아준 시간은 조금 부족했어.');
    else if (d.play > d.months * 0.9) lines.push('아빠는 늘 내 곁에 있어 줬어. 그게 제일 좋았어.');
    else lines.push('바쁜 와중에도 나랑 시간을 내 줘서 고마웠어.');
    if (d.talk > d.months * 0.6) lines.push('매번 말 걸어 주고 챙겨 줘서 늘 든든했어.');
    else if (d.talk < d.months * 0.2) lines.push('말을 조금만 더 걸어 줬으면 했어. 나는 아빠 목소리가 좋아.');
    if (d.work > d.rest * 2) lines.push('일만 너무 많이 시켰어. 그땐 조금 힘들었어. …그래도 아빠도 힘들었겠지.');
    if (d.work <= d.rest) lines.push('일만 시키지 않고 쉬게 해 준 건 최고였어.');
    if (c.gift >= 6) lines.push('선물도, 옷도, 펫도… 내가 좋아하는 걸 다 기억해 줬어.');
    if (c.heal) lines.push('아빠가 아팠을 때 내가 간호한 거, 아빠는 기억해? 나는 그날이 제일 어른 같았어.');
    var MEM_COMMENT = {
      firstpay: '첫 월급으로 산 목도리, 아직도 아빠 서랍에 있지?',
      rebel_trust: '13살 때 내가 스케줄을 바꿨을 때, 믿어 줘서 고마웠어.',
      rebel_strict: '그때 혼난 건 좀 서운했어. 그래도 아빠 말이 맞았어.',
      porridge: '아빠가 드신 내 죽, 짰는데도 다 드셨잖아.',
      towel: '물수건 네 번 갈아 드린 거, 나는 안 잊었어.',
      story: '손 잡고 이야기해 준 밤, 아빠 목소리가 아직 기억나.',
      peek_caught: '내 일기 몰래 본 건… 아직도 조금 서운해. 그래도 이제 괜찮아.'
    };
    (l.mem || []).forEach(function (m) {
      if (MEM_COMMENT[m.id] && !_usedMem[m.id]) { _usedMem[m.id] = 1; lines.push(MEM_COMMENT[m.id]); }
    });
    if (l.peek && l.peek.caught === 0 && l.peek.n > 0) lines.push('내 일기 몰래 본 거, 사실 알고 있었어. 모른 척해 줬어.');
    if ((l.rep.byeolbit || 0) >= 10 || (l.rep.port || 0) >= 10) lines.push('마을 사람들이 아빠 이야기를 하면 나는 조금 자랑스러워.');
    if (c.den) lines.push('도박장 이야기는… 아빠한테만 하는 거야. 엄마한테는 말하지 마.');
    if (b === 'late') lines.push('이제 내가 아빠를 챙길 차례야. 그동안 고마웠어, 아빠.');
    else if (b === 'teen') lines.push('…고마웠어. 이런 말 잘 안 하는데. 진짜야.');
    else lines.push('아빠, 나 아직 아빠가 제일 좋아!');
    return lines;
  }
  function commentText() {
    return commentLines().slice(0, 5).join(' ');
  }
  /* 공유 카드용 한 마디 — 마지막 인사 + 가장 따뜻한 한 문장 (짧게) */
  function cardQuote() {
    var lines = commentLines();
    if (!lines.length) return '아빠, 그동안 고마웠어.';
    var last = lines[lines.length - 1];
    var warm = '';
    for (var i = lines.length - 2; i >= 0; i--) {
      if (lines[i].length <= 30) { warm = lines[i]; break; }
    }
    if (warm && (warm.length + last.length) <= 62) return warm + ' ' + last;
    return last;
  }
  function endingRecollections() {
    var s = S(), l = live(); if (!s || !l) return '';
    var out = [], seen = {};
    var MEM_LINE = {
      birthday: '생일에 아빠가 건넨 선물을, 딸은 아직 상자째 간직하고 있었다.',
      firstpay: '첫 월급으로 산 목도리는, 그 뒤로 매 겨울 아빠의 목에 걸렸다.',
      porridge: '아빠가 앓아누운 날의 죽은 조금 짰지만, 그 냄새만 맡아도 딸은 그날을 떠올렸다.',
      towel: '물수건을 갈던 새벽, 딸은 처음으로 아빠가 늙어 간다는 걸 알았다.',
      story: '손을 잡고 이야기하던 밤, 딸은 그 목소리를 평생의 자장가로 기억했다.',
      rebel_trust: '믿어 준 그 한마디가, 딸에게는 세상 어느 훈장보다 무거웠다.',
      rebel_strict: '그날의 꾸지람은 오래 남았지만, 딸은 결국 아빠의 말이 옳았음을 알았다.'
    };
    /* 성적표 코멘트에 이미 나온 추억은 엔딩 본문에서 또 쓰지 않는다 (같은 감사 문장 2회 반복 제거) */
    try { var _txt = commentText(); } catch (eC) { _txt = ''; }
    (l.mem || []).forEach(function (m) {
      /* 같은 추억이 여러 해 쌓여도 문장은 한 번만 (같은 말이 세 번 반복되던 문제) */
      var line = MEM_LINE[m.id];
      if (!line || seen[m.id] || _usedMem[m.id]) return;
      seen[m.id] = 1;
      out.push(line);
    });
    if (!out.length) return '';
    return '\n\n' + out.slice(0, 4).join(' ');
  }

  /* ================= 활동 훅 ================= */
  function onActivity(res) {
    var s = S(), l = live(); if (!s || !l || !res || !res.item) return;
    var kind = res.kind || (res.item.k === 'job' ? 'job' : 'rest');
    var id = res.item.id;
    if (kind === 'job') { l.cnt.work++; dadHp(-8); }
    else if (kind === 'class') { l.cnt.class++; dadHp(-3); }
    else {
      if (id === 'vacation') { l.cnt.vac++; dadHp(+30); }
      else { l.cnt.rest++; dadHp(+14); }
      l.cnt.play++;
    }
    if (kind === 'job' && !l.firstPay && l.cnt.work >= 5 && (S().age >= 13)) firstPayCheck();
    checkProposalDone();
    RG.save && RG.save();
  }
  function onTalk(id) {
    var l = live(); if (!l) return;
    l.cnt.talk++; dadHp(+4); l.cnt.play++;
    RG.save && RG.save();
  }
  /* 마을 공연·거리 활동도 「함께한 시간」에 잡히게 (2026-12-23) */
  function onPlay(tag) {
    var l = live(); if (!l) return;
    l.cnt.play++;
    if (tag === 'walk') l.cnt.walk++;
    RG.save && RG.save();
  }
  function onGift(g) {
    var s = S(), l = live(); if (!s || !l) return;
    l.cnt.gift++;
    birthdayMemory(g && g.n ? g.n : '');
    RG.save && RG.save();
  }
  function onPet() { var l = live(); if (!l) return; l.cnt.pet++; }
  function onClothes() { var l = live(); if (!l) return; l.cnt.clothes++; }
  function onOuting(where) {
    var l = live(); if (!l) return;
    if (where === 'town') l.cnt.walk++;
    RG.save && RG.save();
  }

  /* ================= 월 경계 ================= */
  function onMonthStart(age, month, prevAge, prevMonth) {
    var s = S(), l = live(); if (!s || !l) return;
    if (prevMonth != null && (prevAge !== age || prevMonth !== month)) {
      writeMonthlyDiary(prevAge, prevMonth);
      /* 지난달 제안을 무시했다면 삐짐 */
      if (l.prop && l.prop.state === 'open' && (l.prop.age !== age || l.prop.month !== month)) {
        l.prop.state = 'ignored';
        var b0 = band();
        s.aff = clamp(s.aff - 2, 0, 100);
        after(900, function () {
          sayWhenFree(b0 === 'child' ? '“아빠, 지난번에 내가 하고 싶다고 한 거… 잊어버린 거야?”'
            : (b0 === 'teen' ? '“됐어. 이제 안 물어볼 거야.” 딸이 말끝을 흐렸다.'
              : '“아빠는 늘 바쁘니까. …제 이야기는 다음에 해요.”') + '\n\n친밀도 -2');
        });
      }
    }
    dadHp(+8);
    /* 이번 달 제안 (35%, 친밀도 높으면 조금 더) */
    if (!s.ended && Math.random() < (s.aff >= 60 ? 0.42 : 0.30)) {
      var cand = proposeCandidate();
      if (cand) {
        l.prop = { k: cand.k, id: cand.id, n: cand.n, age: age, month: month, state: 'open' };
        if (!Array.isArray(l.propHist)) l.propHist = [];
        l.propHist.push(cand.k + ':' + cand.id);
        if (l.propHist.length > 8) l.propHist = l.propHist.slice(-8);
        after(1600, function () {
          if (s.ended) return;
          /* 2026-12-22 — 팝업이 뜨기 전에 이미 처리(수락/보류)했거나 달이 바뀌었으면 다시 띄우지 않는다 */
          var okNow = function () { var L = live(); return !S().ended && L.prop && L.prop.state === 'open' && L.prop.age === age && L.prop.month === month; };
          if (!okNow()) return;
          openWhenFree(function () { if (okNow()) openProposal(cand); });
        });
      }
    }
    /* 반항기 */
    if (rebelDue(prevAge)) after(2600, function () { if (!S().ended) openRebel(); });
    RG.save && RG.save();
  }

  /* ================= 칩 UI ================= */
  function chipHTML() {
    var s = S(), l = live(); if (!s || !l) return '';
    var h = '';
    if (l.prop && l.prop.state === 'open' && l.prop.age === s.age && l.prop.month === s.month) {
      h += '<div class="lv-chip"><span>💬</span><div><b>' + esc(name()) + '의 제안</b><i>' + esc(l.prop.n) + ' · ' + '아직 확인 전' + '</i></div>' +
        '<button data-act="lvProposalOpen">보기</button></div>';
    } else if (l.prop && l.prop.state === 'accepted' && l.prop.age === s.age && l.prop.month === s.month) {
      h += '<div class="lv-chip"><span>💬</span><div><b>' + esc(name()) + '의 제안</b><i>' + esc(l.prop.n) + ' · ' + '편성됨' + '</i></div></div>';
    }
    var d = live().dad.hp;
    if (d < 55) {
      h += '<div class="lv-chip warn"><span>🫖</span><div><b>아빠 컨디션 ' + num(d) + '</b><i>' + (d < 30 ? '오늘은 꼭 쉬어야 합니다' : '조금 무리하고 있습니다') + '</i></div>' +
        '<button data-act="lvRest">쉬기</button></div>';
    }
    if ((l.rumor || []).length) {
      h += '<div class="lv-chip"><span>🗣️</span><div><b>마을 소문 ' + l.rumor.length + '건</b><i>' + esc((l.rumor[l.rumor.length - 1] || {}).text || '') + '</i></div>' +
        '<button data-act="lvRumor">듣기</button></div>';
    }
    return h;
  }
  function restNow() {
    var s = S(), l = live(); if (!s || !l) return;
    if (l.dad.hp >= 90) { toast('아빠는 지금 컨디션이 좋습니다'); return; }
    dadHp(+18); s.st.stress = clamp(s.st.stress - 3, 0, 100);
    toast('🫖 아빠가 잠깐 쉬었습니다 (컨디션 +18)');
    RGBusyRender();
    RG.save && RG.save();
  }
  function RGBusyRender() { try { RG.renderAll(); } catch (e) { } }

  /* ================= 스타일 ================= */
  function css() {
    if (document.getElementById('lvCss')) return;
    var st = document.createElement('style'); st.id = 'lvCss';
    st.textContent =
      '.lv-card{display:flex;gap:10px;padding:12px;border-radius:14px;background:linear-gradient(160deg,rgba(255,244,214,.95),rgba(255,255,255,.78));border:1px solid rgba(176,132,68,.4);margin-bottom:9px}' +
      '.lv-card.bad{background:linear-gradient(160deg,rgba(255,226,226,.95),rgba(255,255,255,.78));border-color:rgba(176,80,80,.45)}' +
      '.lv-card .lv-ico{font-size:22px;line-height:1}' +
      '.lv-card b{display:block;font-size:13px;color:#3d2a16;margin-bottom:3px}' +
      '.lv-card p{margin:0;font-size:12px;line-height:1.6;color:#5a4632}' +
      '.lv-choices{display:flex;flex-direction:column;gap:8px;margin-top:6px}' +
      '.lv-ch{text-align:left;padding:11px 12px;border-radius:13px;border:1px solid rgba(176,132,68,.45);background:rgba(255,255,255,.72);cursor:pointer}' +
      '.lv-ch b{display:block;font-size:13px;color:#3d2a16}' +
      '.lv-ch span{display:block;font-size:11.5px;color:#6a5640;margin-top:3px;line-height:1.5}' +
      '.lv-ch i{display:block;font-style:normal;font-size:10.5px;color:#9a7c48;margin-top:4px}' +
      '.lv-head{display:flex;justify-content:space-between;align-items:baseline;margin-bottom:8px}' +
      '.lv-head b{font-size:14px;color:#3d2a16}.lv-head span{font-size:11px;color:#8a7660}' +
      '.lv-diary{display:flex;flex-direction:column;gap:7px;max-height:46vh;overflow-y:auto}' +
      '.lv-dcard{padding:9px 10px;border-radius:12px;background:rgba(255,255,255,.7);border:1px solid rgba(150,110,60,.24)}' +
      '.lv-dt{display:flex;align-items:center;gap:6px}.lv-dt b{font-size:12px;color:#3d2a16}.lv-dt i{font-style:normal;font-size:10px;color:#8a7660}' +
      '.lv-dcard p{margin:4px 0 0;font-size:11.8px;line-height:1.6;color:#5a4632}' +
      '.lv-actions{margin-top:10px}.lv-btn{padding:10px 14px;border-radius:12px;border:1px solid rgba(176,132,68,.5);background:linear-gradient(180deg,#ffe2a8,#e8b45f);color:#3a2410;font-weight:700;cursor:pointer}' +
      '.lv-rep{display:flex;flex-direction:column;gap:5px;margin:6px 0 10px}.lv-reprow{display:flex;align-items:center;gap:8px;font-size:11px;color:#5a4632}' +
      '.lv-reprow span{width:64px;flex:0 0 auto}.lv-reprow b{width:34px;text-align:right;color:#8a6a2a}' +
      '.lv-bar{flex:1;height:7px;border-radius:4px;background:rgba(120,96,60,.22);overflow:hidden}.lv-bar i{display:block;height:100%;background:linear-gradient(90deg,#ffe2a8,#e8b45f)}' +
      '.lv-chip{display:flex;align-items:center;gap:8px;padding:8px 10px;border-radius:12px;background:rgba(255,255,255,.72);border:1px solid rgba(150,110,60,.26);margin:6px 0}' +
      '.lv-chip>span{font-size:16px}.lv-chip>div{flex:1;min-width:0}.lv-chip b{display:block;font-size:12px;color:#3d2a16}' +
      '.lv-chip i{display:block;font-style:normal;font-size:10.5px;color:#8a7660;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
      '.lv-chip button{padding:6px 10px;border-radius:9px;border:1px solid rgba(176,132,68,.45);background:rgba(255,226,168,.8);color:#4a3216;font-size:11px;font-weight:700;cursor:pointer}' +
      '.lv-chip.warn{border-color:rgba(196,86,60,.45);background:rgba(255,236,228,.8)}' +
      '.lv-report{margin:10px 0 2px;padding:12px;border-radius:14px;background:linear-gradient(160deg,rgba(38,28,52,.92),rgba(22,16,32,.94));border:1px solid rgba(232,196,128,.5)}' +
      '.lv-rt{font-size:14px;font-weight:800;color:#ffe9bc;letter-spacing:.02em}.lv-rsub{font-size:10.5px;color:#c8b48a;margin:3px 0 8px}' +
      '.lv-rows{display:flex;flex-direction:column;gap:4px}' +
      '.lv-rrow{display:flex;align-items:center;gap:8px;padding:5px 8px;border-radius:9px;background:rgba(255,255,255,.06);font-size:11.5px;color:#efe4cf}' +
      '.lv-rk{flex:1}.lv-rd{color:#c8b48a;font-size:10.5px}.lv-rg{font-size:14px;width:20px;text-align:right}' +
      '.lv-comment{margin-top:9px;padding:9px 10px;border-radius:10px;background:rgba(255,236,190,.14);font-size:11.8px;line-height:1.65;color:#ffe9bc}';
    document.head.appendChild(st);
  }

  /* ================= 액션 ================= */
  try {
    RG.acts.lvRebel = function (id) { resolveRebel(id); };
    RG.acts.lvPeek = function () { openPeek(); };
    RG.acts.lvClose = function () { RG.closeSheet(); };
    RG.acts.lvCare = function (id) { resolveCare(id); };
    RG.acts.lvProposal = function (id) { resolveProposal(id); };
    RG.acts.lvProposalOpen = function () {
      var s = S(), l = live(); if (!s || !l || !l.prop) return;
      if (l.prop.state !== 'open') { RG.closeSheet(); toast(l.prop.state === 'accepted' ? '이미 이번 달 편성에 넣은 제안입니다' : '이미 정리된 제안입니다'); return; }
      openProposal({ k: l.prop.k, id: l.prop.id, n: l.prop.n });
    };
    RG.acts.lvRumor = function () { openRumor(); };
    RG.acts.lvDiary = function () { openDiary(); };
    RG.acts.lvRest = function () { restNow(); };
  } catch (e) { }

  /* ================= 첫 진입 / 세이브 복원 ================= */
  function onSessionStart() {
    css();
    var l = live(); if (!l) return;
    l._greeted = 0;
    after(1200, greet);
  }

  window.LIVING = {
    css: css, greet: greet, onSessionStart: onSessionStart,
    onActivity: onActivity, onTalk: onTalk, onPlay: onPlay, onGift: onGift, onPet: onPet, onClothes: onClothes, onOuting: onOuting,
    onMonthStart: onMonthStart,
    chipHTML: chipHTML, newsItems: newsItems, rumor: rumor,
    reportHTML: reportHTML, reportData: reportData, commentText: commentText, cardQuote: cardQuote,
    endingRecollections: endingRecollections,
    openDiary: openDiary, openRumor: openRumor, openPeek: openPeek,
    live: live
  };
  css();
  /* 게임이 시작된 뒤(타이틀/이어하기) 인사가 뜨도록 준비 */
  after(2200, function () { if (S() && !S().ended) greet(); });
})();
