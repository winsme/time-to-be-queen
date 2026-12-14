/* ================= 여왕이 되는 시간 — scene.js =================
   수업 / 아르바이트 / 휴식 / 알현 / 축제를 한 장면처럼 보여 준다.
   beat 0 : 장면 (배경 + 움직이는 딸 + 첫 대사)
   beat 1 : 반응 (대성공 / 성공 / 보통 / 실패 도장 + 리액션 대사)
   beat 2 : 결과 (능력치 변화가 크게 쌓인다)
   아이는 지금 입은 옷 그대로 배경 위에서 직접 움직인다.
   ================================================================ */
(function () {
  'use strict';
  var RG = window.RG;
  if (!RG) return;

  var res = null, done = null, beat = 0, timer = null, playing = false;
  var fxTimer = null, actNow = 'study';
  /* 2026-12-14: 이 파일은 '활동 장면'(#sceneLayer)만 담당한다. scenes.js(별지기·신전 기도 등
     마을 컷신)가 같은 window.RG_SCENE 이름을 쓰고 있어서, 나중에 로드되는 scenes.js 가 이
     플레이어를 덮어써 스케줄 장면이 늘 스킵되던 문제가 있었다. 그래서 export 이름을
     RG_ACT_SCENE 으로 나눈다. (game.js playScene 이 res.steps 유무로 둘을 갈라 부른다) */

  function $(id) { return document.getElementById(id); }

  function A(p) { return window.A ? window.A(p) : p; }
  function sceneImg(item) {
    if (item && item.scene) return A('' + item.scene + '.webp');
    return A('scene_study.webp');
  }

  /* ---------------- which motion this activity uses ---------------- */
  function actOf(r) {
    if (!r) return 'study';
    if (r.act) return r.act;
    var id = r.item && r.item.id;
    if (r.kind === 'class') {
      if (id === 'sword' || id === 'martial') return 'slash';
      if (id === 'magic' || id === 'theology' || id === 'alchemy') return 'cast';
      if (id === 'etiquette' || id === 'kingship' || id === 'courtier') return 'bow';
      if (id === 'art') return 'paint';
      if (id === 'dance') return 'waltz';
      if (id === 'strategy') return 'strategy';
      return 'study';
    }
    if (r.kind === 'job') {
      if (id === 'farm') return 'farm';
      if (id === 'inn' || id === 'tavern' || id === 'banquet') return 'serve';
      if (id === 'church') return 'pray';
      if (id === 'bookshop' || id === 'librarian') return 'shelve';
      if (id === 'court' || id === 'guard') return 'bow';
      if (id === 'tailor') return 'sew';
      if (id === 'smith') return 'smith';
      if (id === 'nursery') return 'care';
      if (id === 'tutor') return 'teach';
      if (id === 'bartender' || id === 'dealer') return 'night';
      return 'serve';
    }
    if (r.kind === 'rest') return 'rest';
    if (r.kind === 'audience') return 'bow';
    if (r.kind === 'event') return 'event';
    return 'study';
  }

  var FX_OF = {
    slash: ['spark', 'slash'],
    cast: ['orb', 'rune'],
    study: ['page', 'star'],
    paint: ['petal', 'star'],
    bow: ['note', 'star'],
    farm: ['dust', 'drop'],
    serve: ['drop', 'coin'],
    pray: ['candle', 'orb'],
    shelve: ['page', 'star'],
    rest: ['heart', 'petal'],
    waltz: ['petal', 'star'],
    ledger: ['page', 'coin'],
    sew: ['page', 'star'],
    smith: ['spark', 'dust'],
    care: ['heart', 'star'],
    teach: ['page', 'note'],
    event: ['confetti', 'star'],
    strategy: ['page', 'star'],
    night: ['coin', 'star']
  };

  function clearFx() {
    var box = $('actFx');
    if (box) box.innerHTML = '';
  }

  function spawn(kind, n, extraCls) {
    var box = $('actFx');
    if (!box || !document.createElement) return;
    for (var i = 0; i < n; i++) {
      var el = document.createElement('i');
      el.className = 'p p-' + kind + (extraCls ? ' ' + extraCls : '');
      var x = 8 + Math.random() * 84;
      var d = (Math.random() * 1.4).toFixed(2);
      var s = (0.7 + Math.random() * 0.8).toFixed(2);
      var r = Math.round(-30 + Math.random() * 60);
      el.style.left = x + '%';
      el.style.animationDelay = d + 's';
      el.style.setProperty('--s', s);
      el.style.setProperty('--r', r + 'deg');
      box.appendChild(el);
      (function (node) {
        RG.after(2600, function () { if (node && node.parentNode) node.parentNode.removeChild(node); });
      })(el);
    }
  }

  function burst(kind) {
    spawn(kind, 10, 'burst');
    spawn('star', 6, 'burst');
  }

  /* ---------------- monthly strip ---------------- */
  function monthStrip() {
    var S = RG.S;
    var h = '';
    for (var i = 0; i < 3; i++) {
      var cls = i < S.slot ? 'done' : (i === S.slot ? 'on' : '');
      var mark = '';
      if (i < S.slot) mark = '✔';
      else if (i === S.slot) mark = '▶';
      h += '<div class="sm ' + cls + '">' + RG.SLOTS[i] + '<b>' + mark + '</b></div>';
    }
    return h;
  }

  function tierStamp(t) {
    if (!t || !t.tierName) return '';
    return '<div class="sc-stamp ' + (t.tierCls || 'good') + '">' + t.tierName + '</div>';
  }

  function fxChips(fx) {
    var h = '';
    for (var k in fx) {
      if (!fx[k]) continue;
      var cls = k === 'gold' ? 'gold' : (fx[k] > 0 ? (k === 'stress' ? 'down' : 'up') : 'down');
      var label = k === 'gold' ? (fx[k] > 0 ? '+' : '') + RG.fmt(fx[k]) + ' G'
        : k === 'fame' ? '명성 ' + (fx[k] > 0 ? '+' : '') + fx[k]
          : (RG.LABEL[k] || k) + ' ' + (fx[k] > 0 ? '+' : '') + fx[k];
      h += '<span class="' + cls + '">' + label + '</span>';
    }
    return h;
  }

  function paint() {
    var S = RG.S;
    if (!res || !S) return;
    var panel = $('scPanel');
    if (!panel) return;
    var html = '';
    if (beat === 0) {
      html = '<div class="sc-beat">' +
        '<p class="sc-line">' + RG.esc(res.line) + '</p>' +
        (res.gradeLine ? '<p class="sc-sub">' + RG.esc(res.gradeLine) + '</p>' : '') +
        '</div>';
    } else if (beat === 1) {
      var rival = '';
      if (res.kind === 'event' && res.rival) {
        rival = '<div class="sc-rival">' +
          '<img src="' + RG.A(res.rival.img || 'rival.webp') + '" alt="라이벌">' +
          '<div><b>라이벌 · ' + RG.esc(res.rival.n || '') + '</b><span>' + RG.fmt(res.rival.score) + '점</span></div>' +
          '</div>';
      }
      html = '<div class="sc-beat">' + tierStamp(res) + rival +
        '<p class="sc-line">' + RG.esc(res.reactLine) + '</p>' +
        (res.kind === 'job' && res.pay ? '<p class="sc-sub">오늘의 급여 ' + RG.fmt(res.pay) + 'G</p>' : '') +
        (res.kind === 'event' ? '<p class="sc-sub">내 점수 ' + RG.fmt(res.score || 0) + '점 · 기준 ' + RG.fmt(res.need || 0) + '점</p>' : '') +
        '</div>';
    } else {
      var tail;
      if (res.kind === 'class') tail = '숙련 ' + (RG.classCntOf(res.item.id) + 1) + '회 · ' + (RG.classNextOf(res.item.id) ? '다음 단계까지 ' + Math.max(0, RG.classNextOf(res.item.id).need - 1) + '회' : '최고 단계');
      else if (res.kind === 'job') tail = '일솜씨 ' + '★'.repeat(RG.jobRepOf(res.item.id)) + '☆'.repeat(5 - RG.jobRepOf(res.item.id));
      else if (res.kind === 'audience') tail = '알현이 끝나고, 이름이 조금 더 알려졌습니다.';
      else if (res.kind === 'event') tail = (res.rank === 1 ? '왕국이 그녀의 이름을 기억합니다.' : (res.rank === 2 ? '다음 무대가 기다립니다.' : '다시 이를 갑니다.'));
      else tail = '피로가 조금 풀렸습니다.';
      html = '<div class="sc-beat">' +
        '<p class="sc-sub" style="margin:0 0 6px">' + RG.esc(res.item.n) + ' · ' + (res.tierName || '') + '</p>' +
        '<div class="sc-fx">' + fxChips(res.fx) + '</div>' +
        '<p class="sc-sub" style="margin-top:10px">' + tail + '</p>' +
        (res.nextLabel ? '<p class="sc-next">다음 · <b>' + RG.esc(res.nextLabel) + '</b></p>' : '') +
        '</div>';
    }
    panel.innerHTML = html;

    var tap = $('scTap');
    if (tap) {
      tap.classList.toggle('hide', beat >= 2);
      tap.innerHTML = beat >= 2 ? '' : '화면을 눌러 계속 <b>▶</b> · 오른쪽 위 버튼으로 장면 건너뛰기';
    }
    var sm = $('scMonth');
    if (sm) sm.innerHTML = monthStrip();
  }

  function paintHead() {
    var S = RG.S;
    if (!res || !S) return;
    var kicker = $('scKicker');
    if (kicker) {
      kicker.innerHTML = res.item.ico + ' ' + RG.esc(res.item.n) +
        (res.kind === 'class' ? '<i>' + res.levelName + '</i>' : (res.kind === 'job' ? '<i>알바</i>' : (res.kind === 'event' ? '<i>축제</i>' : '')));
    }
    var date = $('scDate');
    if (date) date.textContent = '별력 ' + (S.age - 9) + '년 · ' + S.month + '월 ' + RG.SLOTS[S.slot];
    var bg = $('sceneBg');
    if (bg) bg.src = sceneImg(res.item);
    var layer = $('sceneLayer');
    if (layer && layer.dataset) layer.dataset.season = RG.season().key;

    var src = RG.girlSrc(RG.stageOf(S.age), RG.outfitOf());
    if (window.RG_ACTOR) RG_ACTOR.setLook(RG.stageOf(S.age), RG.outfitOf());
    var pf = $('apImg');
    if (pf) pf.src = src;
    var av = $('chatAv');
    if (av) av.src = src;
  }

  /* ---------------- the moving stage ---------------- */
  function mountStage() {
    actNow = actOf(res);
    var stage = $('actStage');
    if (stage && stage.dataset) stage.dataset.act = actNow;
    if (stage && stage.classList) {
      stage.classList.remove('react-great', 'react-fail', 'react-good');
      stage.classList.add('live');
    }
    var banner = $('actBanner');
    if (banner) banner.hidden = true;
    clearFx();
    setMood(res.kind === 'job' ? 'sweat' : res.kind === 'class' ? 'focus'
      : res.kind === 'rest' ? 'calm' : res.kind === 'audience' ? 'shy'
      : res.kind === 'event' ? 'determined' : 'focus');
    var cv = $('actCanvas');
    if (cv && window.RG_ACTOR) {
      RG_ACTOR.mount(cv);
      RG_ACTOR.play(actNow);
    }
  }

  /* the small portrait frame follows her face: 집중 / 기쁨 / 지침 … */
  function setMood(m) {
    var label = { focus: '집중', happy: '활짝 웃음', sweat: '힘듦', calm: '미소', pout: '뾰로통', shy: '부끄러움', surprise: '놀람', serious: '집중', determined: '결의', worried: '걱정', sick: '아픔', tired: '피곤함' }[m] || '집중';
    var chip = $('apMood');
    if (chip) chip.textContent = label;
    var box = $('actPortrait');
    if (box && box.dataset) box.dataset.mood = m;
    var S = RG.S;
    var pf = $('apImg');
    if (pf && S && window.RG_ACTOR && RG_ACTOR.face) {
      var expr = ({ focus: 'serious', serious: 'serious', happy: 'laugh', calm: 'smile', sweat: 'tired', tired: 'tired', pout: 'pout', shy: 'shy', surprise: 'surprise', determined: 'determined', worried: 'worried', sick: 'sick' })[m] || 'smile';
      pf.src = RG_ACTOR.face(RG.stageOf(S.age), expr);
    }
    if (window.RG_ACTOR && RG_ACTOR.mood) {
      RG_ACTOR.mood(m === 'happy' ? 'great' : (m === 'sweat' ? 'fail' : null));
    }
  }

  function startFx() {
    stopFx();
    var kinds = FX_OF[actNow] || FX_OF.event;
    var tick = 0;
    var loop = function () {
      if (!playing || tick > 40) return;
      tick++;
      spawn(kinds[tick % kinds.length], 2 + Math.floor(Math.random() * 2));
      if (actNow === 'slash' && tick % 2 === 0) spawn('slash', 1);
      if (actNow === 'waltz' && tick % 3 === 0) spawn('petal', 3);
      if (actNow === 'farm' || actNow === 'serve') { if (tick % 3 === 0) spawn('coin', 1); }
    };
    loop();
    fxTimer = RG.after(620, function again() {
      loop();
      if (playing && tick <= 40) fxTimer = RG.after(620, again);
    });
  }

  function stopFx() {
    if (fxTimer && typeof clearTimeout === 'function') clearTimeout(fxTimer);
    fxTimer = null;
  }

  function react(tier) {
    var stage = $('actStage');
    if (stage && stage.classList) {
      stage.classList.remove('react-great', 'react-fail', 'react-good');
      stage.classList.add(tier === 'great' ? 'react-great' : (tier === 'fail' ? 'react-fail' : 'react-good'));
    }
    setMood(tier === 'great' ? 'happy' : tier === 'fail' ? 'pout' : tier === 'plain' ? 'sweat' : tier === 'good' ? 'calm' : 'focus');
    if (tier === 'great') {
      burst('confetti');
      spawn('star', 8, 'burst');
      var banner = $('actBanner');
      if (banner) {
        banner.hidden = false;
        banner.textContent = (res && res.kind === 'event')
          ? (res.rank === 1 ? '🏆 우승' : (res.rank === 2 ? '🥈 준우승' : '참가'))
          : (res && res.tierName ? res.tierName : '대성공');
        if (banner.classList) { banner.classList.remove('pop'); banner.classList.add('pop'); }
      }
    } else if (tier === 'fail') {
      spawn('sweat', 5, 'burst');
      spawn('dust', 4, 'burst');
    } else {
      spawn('star', 3);
    }
  }

  function arm(ms) {
    clear();
    timer = RG.after(ms, function () { timer = null; next(); });
  }
  function clear() {
    if (timer && typeof clearTimeout === 'function') clearTimeout(timer);
    timer = null;
  }

  function pace() { return (RG.settings && RG.settings.sceneMode) || 'all'; }
  /* 반환값: true = 이 플레이어가 cb 를 이어받는다 (game.js 는 false 일 때만 결과 요약으로 넘긴다) */
  function play(r, cb) {
    if (pace() === 'skip') {
      /* 장면 스킵: 장면을 열지 않고 결과 처리로 바로 간다 (월간 요약은 그대로) */
      var layer0 = $('sceneLayer');
      if (layer0) layer0.hidden = true;
      if (cb) RG.after(30, cb);
      return true;
    }
    res = r; done = cb; beat = 0; playing = true;
    var layer = $('sceneLayer');
    if (layer) layer.hidden = false;
    paintHead();
    mountStage();
    paint();
    if (r.tier === 'great') RG.sfx.fanfare(); else RG.sfx.click();
    if (RG.bgmScene) {
      if (r.track || (r.item && r.item.track)) RG.bgmScene(r.track || r.item.track);
      else RG.bgmScene(r.kind === 'job' || r.kind === 'event' ? 'work' : (r.kind === 'rest' ? '' : 'study'));
    }
    startFx();
    arm(pace() === 'fast' ? 700 : 2400);
    return true;
  }

  function next() {
    if (!playing || !res) return;
    clear();
    if (beat >= 2) { finish(); return; }
    beat++;
    paint();
    if (beat === 1) {
      react(res.tier);
      if (res.tier === 'great') RG.sfx.ok();
      else if (res.tier === 'fail') RG.sfx.hurt();
      else RG.sfx.click();
      arm(pace() === 'fast' ? 650 : 2200);
    } else if (beat === 2 && res.auto) {
      /* a month run keeps going on its own; a tap still skips ahead */
      arm(res.auto);
    }
  }

  function finish() {
    if (!playing) return;
    playing = false;
    clear();
    stopFx();
    clearFx();
    if (window.RG_ACTOR) RG_ACTOR.stop();
    if (RG.bgmScene) RG.bgmScene('');
    var layer = $('sceneLayer');
    if (layer) layer.hidden = true;
    var cb = done;
    res = null; done = null; beat = 0;
    if (cb) cb();
  }

  /* tapping anywhere on the layer moves on */
  var lastTap = 0;
  function onTap(e) {
    if (e && e.preventDefault) e.preventDefault();
    var t = Date.now ? Date.now() : new Date().getTime();
    if (t - lastTap < 260) return;
    lastTap = t;
    if (!playing) return;
    if (beat >= 2) { finish(); return; }
    next();
  }

  window.RG_ACT_SCENE = {
    play: play, next: next, finishNow: finish, actOf: actOf,
    isPlaying: function () { return !!playing; },
    state: function () { return { beat: beat, playing: playing, res: res, act: actNow }; }
  };

  var layer = document.getElementById('sceneLayer');
  if (layer) {
    layer.addEventListener('click', onTap);
    layer.addEventListener('touchstart', onTap);
  }
  var skipBtn = document.getElementById('scSkip');
  if (skipBtn) {
    var doSkip = function (e) {
      if (e && e.stopPropagation) e.stopPropagation();
      if (e && e.preventDefault) e.preventDefault();
      if (playing) finish();
    };
    skipBtn.addEventListener('click', doSkip);
    skipBtn.addEventListener('touchstart', doSkip);
  }
})();

