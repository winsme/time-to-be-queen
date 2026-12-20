/* ================= 여왕이 되는 시간 — scene.js (4단계 v16) =================
   월간 스케줄(수업·알바·휴식·알현·축제) 실행 장면 — 16비트 미니 연출
   - 상단: 별빛 왕도 · 월간 스케줄 / 항목 + 단계 배지 / 날짜 + 계절
   - 3슬롯 진행바: 상순·중순·하순 카드(썸네일·완료✔·진행▶·예정○) + 이번 달 진행 n/3
   - 무대: 16비트 배경(rv_sch_*.webp / 방 / 휴양지) + 새 16비트 딸 동작(rv_act_sword/cheer)
           + 파트너 펫 고해상도 응원(rv_pet_*.webp) + 스탯 상승 칩 + 등급 도장
   - 하단: 대사 → 반응(도장·리액션) → 결과(스탯 칩·꼬리말·다음)
   beat 0 : 장면 (배경 + 움직이는 딸 + 첫 대사)
   beat 1 : 반응 (대성공/성공/보통/실패 도장 + 리액션 대사)
   beat 2 : 결과 (능력치 변화 칩 + 다음 순서 안내)
   ======================================================================== */
(function () {
  'use strict';
  var RG = window.RG;
  if (!RG) return;

  var res = null, done = null, beat = 0, timer = null, playing = false;
  var fxTimer = null, actNow = 'study';
  /* 이 파일은 '활동 장면'(#sceneLayer)만 담당한다. export 는 RG_ACT_SCENE. */

  function $(id) { return document.getElementById(id); }
  function A(p) { return window.A ? window.A(p) : p; }
  function esc(s) { return RG.esc ? RG.esc(s) : String(s == null ? '' : s); }
  function isEn() { try { return window.LANG === 'en'; } catch (e) { return false; } }
  function L(ko, en) { return isEn() ? en : ko; }

  /* ---------------- 활동 → 16비트 배경/동작 매핑 ---------------- */
  var DRILL_IDS = { sword: 1, martial: 1, court: 1, guard: 1 };
  var DANCE_IDS = { dance: 1 };
  var KITCHEN_IDS = { farm: 1, inn: 1, tavern: 1, tailor: 1, smith: 1, nursery: 1 };
  function sceneKeyFor(kind, item) {
    var id = (item && item.id) || '';
    if (kind === 'rest') return (item && item.trip && item.scene) ? ('IMG:' + item.scene) : 'myroom';
    if (kind === 'audience' || kind === 'event') return 'academy';
    if (kind === 'job') return KITCHEN_IDS[id] ? 'kitchen' : 'academy';
    if (DRILL_IDS[id]) return 'drill';
    if (DANCE_IDS[id]) return 'dance';
    return 'academy';
  }
  function sceneUrlFor(kind, item) {
    var k = sceneKeyFor(kind, item);
    if (k.indexOf('IMG:') === 0) return A(k.slice(4) + '.webp');
    if (k === 'myroom') return A('rv_myroom_bg.webp');
    return A('rv_sch_' + k + '.webp');
  }
  function actOf(r) {
    if (!r) return 'study';
    if (r.kind === 'class') {
      var id = r.item && r.item.id;
      if (DRILL_IDS[id]) return 'slash';
      if (DANCE_IDS[id]) return 'waltz';
      if (id === 'magic' || id === 'theology' || id === 'alchemy') return 'cast';
      if (id === 'art' || id === 'poetry') return 'paint';
      if (id === 'etiquette' || id === 'kingship' || id === 'courtier') return 'bow';
      return 'study';
    }
    if (r.kind === 'job') return 'serve';
    if (r.kind === 'rest') return 'rest';
    if (r.kind === 'audience') return 'bow';
    if (r.kind === 'event') return 'event';
    return 'study';
  }
  /* 이 장면에 설 딸의 16비트 동작 스프라이트 */
  function heroSpriteOf(r) {
    if (!r) return 'rv_act_cheer.webp';
    if (r.kind === 'rest') return 'rv_act_cheer.webp';
    if (r.kind === 'class' && r.item && DRILL_IDS[r.item.id]) return 'rv_act_sword.webp';
    if (r.kind === 'job' && r.item && r.item.id === 'smith') return 'rv_act_sword.webp';
    if (r.kind === 'event' || r.kind === 'audience') return 'rv_act_cheer.webp';
    if (r.tier === 'great') return 'rv_act_cheer.webp';
    return 'rv_act_sword.webp';
  }

  var FX_OF = {
    slash: ['spark', 'slash'], cast: ['orb', 'rune'], study: ['page', 'star'], paint: ['petal', 'star'],
    bow: ['note', 'star'], farm: ['dust', 'drop'], serve: ['drop', 'coin'], pray: ['candle', 'orb'],
    shelve: ['page', 'star'], rest: ['heart', 'petal'], waltz: ['petal', 'star'], ledger: ['page', 'coin'],
    sew: ['page', 'star'], smith: ['spark', 'dust'], care: ['heart', 'star'], teach: ['page', 'note'],
    event: ['confetti', 'star'], strategy: ['page', 'star'], night: ['coin', 'star']
  };

  function clearFx() { var box = $('actFx'); if (box) box.innerHTML = ''; }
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
  function burst(kind) { spawn(kind, 10, 'burst'); spawn('star', 6, 'burst'); }

  /* ---------------- 3슬롯 진행바 ---------------- */
  function slotIdxNow() {
    var S = RG.S;
    if (res && typeof res.slotIdx === 'number') return res.slotIdx;
    return (S && typeof S.slot === 'number') ? S.slot : 0;
  }
  function slotEntry(i) {
    var S = RG.S || {};
    var cur = slotIdxNow();
    if (i === cur && res) return { kind: res.kind, item: res.item, cls: 'now' };
    var sp = null;
    if (i < cur) sp = (S.planUsed && S.planUsed[i]) || (RG.planGet ? RG.planGet(i) : null);
    else sp = RG.planGet ? RG.planGet(i) : null;
    var it = null;
    try { it = (sp && RG.planItem) ? RG.planItem(sp) : null; } catch (e) {}
    var kn = sp ? sp.k : (it ? 'class' : 'rest');
    return { kind: kn, item: it, cls: i < cur ? 'done' : 'todo' };
  }
  function monthStrip() {
    var S = RG.S;
    if (!S) return '';
    var cur = slotIdxNow();
    var slots = RG.SLOTS || ['상순', '중순', '하순'];
    var h = '';
    for (var i = 0; i < 3; i++) {
      var e = slotEntry(i);
      var nm = (e.item && e.item.n) ? e.item.n : (i === cur && res && res.item ? res.item.n : '—');
      var th = sceneUrlFor(e.kind, e.item);
      var st = e.cls === 'done' ? '✔' : (e.cls === 'now' ? '▶' : '○');
      h += '<div class="sc-slot ' + e.cls + '">' +
        '<span class="th" style="background-image:url(\'' + th + '\')"></span>' +
        '<span class="tx"><span class="k">' + esc(slots[i]) + '</span><span class="n">' + esc(nm) + '</span></span>' +
        '<span class="st">' + st + '</span>' +
        (e.cls === 'now' ? '<span class="tagn">' + L('진행 중', 'Now') + '</span>' : '') +
        '</div>';
    }
    return h;
  }
  function paintSlots() {
    var S = RG.S; if (!S) return;
    var sm = $('scMonth'); if (sm) sm.innerHTML = monthStrip();
    var cur = slotIdxNow();
    var fill = $('scBarFill'); if (fill) fill.style.width = Math.round((cur + 0.5) / 3 * 100) + '%';
    var tot = $('scTotal'); if (tot) tot.innerHTML = L('이번 달 진행 ', 'This month ') + '<b>' + (cur + 1) + ' / 3</b>';
  }

  /* ---------------- 문구/칩 도우미 ---------------- */
  function fmt(v) { return RG.fmt ? RG.fmt(v) : String(v); }
  function statLabel(k) { return (RG.LABEL && RG.LABEL[k]) ? RG.LABEL[k] : k; }
  function fxEntries(fx) {
    var arr = [];
    for (var k in fx) { if (fx[k]) arr.push([k, fx[k]]); }
    return arr;
  }
  function chipClass(k, v) {
    if (k === 'gold') return 'gold';
    if (k === 'stress') return v > 0 ? 'fat' : 'hp';
    if (k === 'hp') return v > 0 ? 'hp' : 'fat';
    return v > 0 ? 'up' : 'fat';
  }
  function fxLabel(k, v) {
    var sign = (v > 0 ? '+' : '') + fmt(v);
    if (k === 'gold') return sign + ' G';
    if (k === 'fame') return L('명성 ', 'Fame ') + (v > 0 ? '+' : '') + v;
    return statLabel(k) + ' ' + sign;
  }
  function fxChipsHtml(fx) {
    var h = '', list = fxEntries(fx);
    for (var i = 0; i < list.length; i++) {
      var k = list[i][0], v = list[i][1];
      h += '<span class="' + chipClass(k, v) + '">' + esc(fxLabel(k, v)) + '</span>';
    }
    return h;
  }
  function riseChipsHtml(fx) {
    var h = '', list = fxEntries(fx).slice(0, 4);
    for (var i = 0; i < list.length; i++) {
      var k = list[i][0], v = list[i][1];
      var ar = v > 0 ? '▲' : '▼';
      h += '<span class="r-' + chipClass(k, v) + '"><i>' + ar + '</i>' + esc(fxLabel(k, v)) + '</span>';
    }
    return h;
  }
  function tierStamp(t) {
    if (!t || !t.tierName) return '';
    return '<div class="sc-stamp ' + (t.tierCls || 'good') + ' pop" id="scStamp">' + esc(t.tierName) +
      '<small>' + esc((t.item ? t.item.n : '') + (t.levelName ? ' · ' + t.levelName : '')) + '</small></div>';
  }
  function nextLabel() {
    if (res && res.nextLabel) return res.nextLabel;
    var S = RG.S; if (!S) return '';
    var nx = slotIdxNow() + 1;
    if (nx > 2) return L('월말 정산', 'Month-end');
    var sp = RG.planGet ? RG.planGet(nx) : null;
    var it = null;
    try { it = (sp && RG.planItem) ? RG.planItem(sp) : null; } catch (e) {}
    var slots = RG.SLOTS || ['상순', '중순', '하순'];
    return (slots[nx] || '') + (it ? ' · ' + it.n : '');
  }
  function kindKicker(r) {
    if (!r) return '';
    if (r.kind === 'class') return r.levelName || L('수업', 'Class');
    if (r.kind === 'job') return L('알바', 'Job');
    if (r.kind === 'event') return L('축제', 'Festival');
    if (r.kind === 'rest') return L('휴식', 'Rest');
    if (r.kind === 'audience') return L('알현', 'Court');
    return '';
  }

  /* ---------------- 하단 패널 ---------------- */
  function paint() {
    var S = RG.S;
    if (!res || !S) return;
    var panel = $('scPanel');
    if (!panel) return;
    var html = '';
    if (beat === 0) {
      html = '<div class="sc-beat">' +
        '<p class="sc-line"><span class="nm">' + esc(res.item.n + ' · ' + (res.tierName || '')) + '</span>' + esc(res.line) + '</p>' +
        (res.gradeLine ? '<p class="sc-sub">' + esc(res.gradeLine) + '</p>' : '') +
        '</div>';
    } else if (beat === 1) {
      var rival = '';
      if (res.kind === 'event' && res.rival) {
        rival = '<div class="sc-rival">' +
          '<img src="' + A(res.rival.img || 'rival.webp') + '" alt="">' +
          '<div><b>' + (isEn() ? 'Rival · ' : '라이벌 · ') + esc(res.rival.n || '') + '</b><span>' + fmt(res.rival.score) + (isEn() ? ' pts' : '점') + '</span></div>' +
          '</div>';
      }
      html = '<div class="sc-beat">' + rival +
        '<p class="sc-line"><span class="nm">' + esc(res.item.n + ' · ' + (res.tierName || '')) + '</span>' + esc(res.reactLine) + '</p>' +
        (res.kind === 'job' && res.pay ? '<p class="sc-sub">' + L('오늘의 급여 ', 'Today\'s pay ') + fmt(res.pay) + 'G</p>' : '') +
        (res.kind === 'event' ? '<p class="sc-sub">' + L('내 점수 ', 'My score ') + fmt(res.score || 0) + (isEn() ? ' · target ' : '점 · 기준 ') + fmt(res.need || 0) + (isEn() ? '' : '점') + '</p>' : '') +
        '</div>';
    } else {
      var tail, prog = '';
      if (res.kind === 'class') {
        var cnt = RG.classCntOf(res.item.id) + 1;
        var nx = RG.classNextOf ? RG.classNextOf(res.item.id) : null;
        prog = L('숙련 ', 'Practice ') + '<b>' + cnt + (isEn() ? '' : '회') + '</b>' + (nx ? L(' · 다음 단계까지 ', ' · next in ') + '<b>' + Math.max(0, nx.need - 1) + (isEn() ? '' : '회') + '</b>' : L(' · 최고 단계', ' · max'));
        tail = '';
      } else if (res.kind === 'job') {
        var rep = RG.jobRepOf(res.item.id);
        prog = L('일솜씨 ', 'Skill ') + '★'.repeat(rep) + '☆'.repeat(5 - rep);
      } else if (res.kind === 'audience') { tail = L('알현이 끝나고, 이름이 조금 더 알려졌습니다.', 'The audience ends — her name travels a little farther.'); }
      else if (res.kind === 'event') { tail = res.rank === 1 ? L('왕국이 그녀의 이름을 기억합니다.', 'The kingdom remembers her name.') : (res.rank === 2 ? L('다음 무대가 기다립니다.', 'Another stage awaits.') : L('다시 이를 갑니다.', 'She steels herself again.')); }
      else if (res.kind === 'rest') tail = L('피로가 조금 풀렸습니다.', 'The fatigue eases a little.');
      var nl = nextLabel();
      html = '<div class="sc-beat">' +
        '<div class="sc-fx">' + fxChipsHtml(res.fx) + '</div>' +
        (tail ? '<p class="sc-sub">' + esc(tail) + '</p>' : '') +
        '<div class="sc-meta">' +
        (prog ? '<span class="sc-prog">' + prog + '</span>' : '<span class="sc-prog">' + esc(res.item.n) + (res.tierName ? ' · ' + esc(res.tierName) : '') + '</span>') +
        (nl ? '<span class="sc-next">' + L('다음 · ', 'Next · ') + '<b>' + esc(nl) + '</b></span>' : '') +
        '</div></div>';
    }
    panel.innerHTML = html;

    var tap = $('scTap');
    if (tap) {
      tap.classList.toggle('hide', beat >= 2);
      tap.innerHTML = beat >= 2 ? '' : L('화면을 눌러 계속 <b>▶</b> · 오른쪽 위 버튼으로 장면 건너뛰기', 'Tap to continue <b>▶</b> · skip at top right');
    }
  }

  function paintHead() {
    var S = RG.S;
    if (!res || !S) return;
    var kicker = $('scKicker');
    if (kicker) {
      kicker.innerHTML = '<span class="ico">' + (res.item.ico || '') + '</span>' + esc(res.item.n) +
        (kindKicker(res) ? ' <span class="lv">' + esc(kindKicker(res)) + '</span>' : '');
    }
    var kt = $('scKickTop');
    if (kt) kt.textContent = L('별빛 왕도 · 월간 스케줄', 'Starlight Capital · Monthly Schedule');
    var date = $('scDate');
    if (date) date.textContent = L('별력 ', 'Year ') + (S.age - 9) + L('년 · ', ' · ') + S.month + L('월 ', ' ') + (RG.SLOTS ? RG.SLOTS[S.slot] : '');
    var sea = $('scSeason');
    if (sea) { try { sea.textContent = isEn() ? ({ winter: '❄ Winter', spring: '🌸 Spring', summer: '☀ Summer', autumn: '🍂 Autumn' })[RG.season().key] : RG.season().label; } catch (e) { sea.textContent = ''; } }
    var layer = $('sceneLayer');
    if (layer && layer.dataset) layer.dataset.season = (function () { try { return RG.season().key; } catch (e) { return ''; } })();
    var bg = $('sceneBg');
    if (bg) bg.src = sceneUrlFor(res.kind, res.item);
  }

  /* ---------------- 무대 ---------------- */
  function mountStage() {
    actNow = actOf(res);
    var S = RG.S || {};
    var bg = $('sceneBg'); if (bg) bg.src = sceneUrlFor(res.kind, res.item);
    var hero = $('scHero');
    if (hero) hero.src = A(heroSpriteOf(res));
    var wrap = $('scHeroWrap');
    if (wrap && wrap.classList) wrap.className = 'sc-hero live';
    /* 파트너 펫 응원 */
    var petWrap = $('scPetWrap'), petImg = $('scPet'), cheer = $('scCheer');
    var hasPet = !!(window.RG_PET && RG_PET.hasPet && RG_PET.hasPet());
    if (petWrap && petImg && cheer) {
      if (hasPet) {
        var pid = RG_PET.petId ? RG_PET.petId() : '';
        if (pid) {
          petWrap.hidden = false;
          petImg.src = A('rv_pet_' + pid + '.webp');
          cheer.hidden = false;
          cheer.innerHTML = '<span>✨</span> <b>' + esc((S.name || '세라') + L(', 화이팅!', ', cheer up!')) + '</b>';
        } else { petWrap.hidden = true; cheer.hidden = true; }
      } else { petWrap.hidden = true; cheer.hidden = true; }
    }
    /* 스탯 상승 칩(무대 위) */
    var rise = $('scRise');
    if (rise) { rise.innerHTML = riseChipsHtml(res.fx); rise.style.display = ''; }
    /* 도장 숨김 */
    var st = $('scStamp'); if (st && st.parentNode) st.parentNode.removeChild(st);
    var banner = $('actBanner'); if (banner) banner.hidden = true;
    clearFx();
    startFx();
  }

  function setPetJump() {
    var pw = $('scPetWrap');
    if (!pw || pw.hidden || !pw.classList) return;
    pw.classList.remove('jump');
    void pw.offsetWidth;
    pw.classList.add('jump');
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
    /* 도장 (성공/대성공/보통/실패) */
    var stage = $('scStage');
    if (stage) {
      var old = $('scStamp'); if (old && old.parentNode) old.parentNode.removeChild(old);
      stage.insertAdjacentHTML('beforeend', tierStamp(res));
    }
    var wrap = $('scHeroWrap');
    if (wrap && wrap.classList) {
      wrap.classList.remove('react-great', 'react-fail', 'react-good');
      wrap.classList.add(tier === 'great' ? 'react-great' : (tier === 'fail' ? 'react-fail' : 'react-good'));
    }
    if (tier === 'great') {
      burst('confetti');
      spawn('star', 8, 'burst');
      setPetJump();
      var banner = $('actBanner');
      if (banner) {
        if (res && res.kind === 'event') {
          banner.hidden = false;
          banner.textContent = (res.rank === 1 ? L('🏆 우승', '🏆 Champion') : (res.rank === 2 ? L('🥈 준우승', '🥈 Runner-up') : L('참가', 'Entered')));
          if (banner.classList) { banner.classList.remove('pop'); banner.classList.add('pop'); }
        } else { banner.hidden = true; }
      }
    } else if (tier === 'fail') {
      spawn('sweat', 5, 'burst');
      spawn('dust', 4, 'burst');
    } else {
      spawn('star', 3);
      setPetJump();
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
      var layer0 = $('sceneLayer');
      if (layer0) layer0.hidden = true;
      if (cb) RG.after(30, cb);
      return true;
    }
    res = r; done = cb; beat = 0; playing = true;
    var layer = $('sceneLayer');
    if (layer) layer.hidden = false;
    paintHead();
    paintSlots();
    mountStage();
    paint();
    if (r.tier === 'great') { RG.sfx.fanfare(); RG.sfx.ok(); } else RG.sfx.click();
    if (RG.bgmScene) {
      if (r.track || (r.item && r.item.track)) RG.bgmScene(r.track || r.item.track);
      else RG.bgmScene(r.kind === 'job' || r.kind === 'event' ? 'work' : (r.kind === 'rest' ? '' : 'study'));
    }
    arm(pace() === 'fast' ? 620 : 1700);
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
      arm(pace() === 'fast' ? 560 : 1500);
    } else if (beat === 2 && res.auto) {
      arm(Math.min(res.auto, 1500));
    }
  }

  function finish() {
    if (!playing) return;
    playing = false;
    clear();
    stopFx();
    clearFx();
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
    play: play, next: next, finishNow: finish, actOf: actOf, sceneUrlFor: sceneUrlFor, heroSpriteOf: heroSpriteOf,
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
