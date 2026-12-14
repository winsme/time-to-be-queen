/* ================= 여왕이 되는 시간 — festival.js =================
   수확제·축전의 1:1 대결 연출 (100% 오리지널).
   - 4인 토너먼트 대진표: 준결승 2경기 → 결승
   - 무예·마법 계열: 무대 위 1:1 턴제 대결 (공격/방어/특기/회복 · HP 게이지 · 타격 이펙트)
   - 예술·요리·매력·학술 계열: 심사위원 3인의 점수판이 하나씩 열리는 경연 (실시간 점수 게이지)
   - 기존 보상 계산은 game.js가 그대로 담당하고, 이 모듈은 순위(rank)와 연출만 돌려준다.
   ================================================================ */
(function () {
  'use strict';
  var RG = window.RG, P = window.RG_PIX;
  if (!RG || !P) return;
  function $(id) { return document.getElementById(id); }
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function rnd(a, b) { return a + Math.floor(Math.random() * (b - a + 1)); }
  function esc(s) { return RG.esc ? RG.esc(s) : String(s); }
  function fmt(v) { return RG.fmt ? RG.fmt(v) : String(v); }
  function now() { return (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now(); }
  function after(ms, fn) { if (RG.after) RG.after(ms, fn); else setTimeout(fn, ms); }
  function sfx(k) { try { RG.sfx[k] && RG.sfx[k](); } catch (e) { } }

  P.css('rg-fest-style', ''
    + '.fest-layer{position:fixed;inset:0;z-index:76;display:flex;flex-direction:column;padding:10px 10px calc(10px + env(safe-area-inset-bottom));'
    + 'background:radial-gradient(120% 80% at 50% 0%,#3a2340,#120c1c 62%,#0a0710);color:#f2e6cf;overflow:auto}'
    + '.fest-inner{width:100%;max-width:520px;margin:0 auto;display:flex;flex-direction:column;gap:8px;flex:1;min-height:0;justify-content:center}'
    + '.fest-kicker{font-family:var(--font-num,monospace);font-size:9px;letter-spacing:.28em;color:#d8bd86}'
    + '.fest-title{font-family:var(--font-title,serif);font-size:19px;color:#ffe8b0;margin:0;line-height:1.3}'
    + '.fest-sub{font-size:11px;color:#c9b795;margin:0;line-height:1.6}'
    + '.fest-bracket{display:grid;grid-template-columns:1fr 26px 1fr;gap:6px;align-items:center;background:rgba(10,7,16,.55);'
    + 'border:1px solid rgba(201,162,83,.3);border-radius:12px;padding:8px}'
    + '.fest-col{display:flex;flex-direction:column;gap:6px}'
    + '.fest-mid{display:flex;flex-direction:column;gap:6px;align-items:center;color:#8a7a5e;font-family:var(--font-num,monospace);font-size:9px}'
    + '.fest-card{display:flex;align-items:center;gap:6px;border:1px solid rgba(201,162,83,.25);border-radius:9px;padding:4px 6px;'
    + 'background:rgba(255,255,255,.03);font-size:10.5px;min-height:38px}'
    + '.fest-card.me{border-color:#f0dca0;background:linear-gradient(180deg,rgba(240,220,160,.16),rgba(240,220,160,.04))}'
    + '.fest-card.win{border-color:#8fe08a}'
    + '.fest-card.lose{opacity:.5}'
    + '.fest-card canvas{width:26px;height:26px;image-rendering:pixelated;flex:0 0 auto}'
    + '.fest-card b{display:block;font-size:11px;color:#ffe0a0}'
    + '.fest-card i{font-style:normal;font-size:9px;color:#b9a888}'
    + '.fest-arena{position:relative;border:2px solid #7a5a9a;border-radius:12px;overflow:hidden;background:#0b0812}'
    + '.fest-arena canvas{display:block;width:100%;height:auto;image-rendering:pixelated}'
    + '.fest-hp{display:flex;gap:8px;align-items:center;font-family:var(--font-num,monospace);font-size:10px;color:#e6d6bb}'
    + '.fest-hp .rg-hp{flex:1}'
    + '.fest-log{font-family:var(--font-num,monospace);font-size:10.5px;line-height:1.55;color:#d8c9ae;background:rgba(0,0,0,.35);'
    + 'border-radius:8px;padding:6px 8px;min-height:32px}'
    + '.fest-acts{display:grid;grid-template-columns:repeat(4,1fr);gap:6px}'
    + '.fest-acts .rg-btn{padding:8px 2px;font-size:10.5px}'
    + '.fest-judges{display:flex;gap:6px;justify-content:center;margin-top:4px}'
    + '.fest-judge{width:30%;border:1px solid rgba(201,162,83,.3);border-radius:9px;padding:4px;text-align:center;background:rgba(255,255,255,.03)}'
    + '.fest-judge b{display:block;font-size:9.5px;color:#d8c7a4}'
    + '.fest-judge .sc{font-family:var(--font-num,monospace);font-size:19px;color:#ffe6a8;min-height:24px}'
    + '.fest-judge.reveal{border-color:#f0dca0;background:rgba(240,220,160,.12)}'
    + '.fest-gauge{height:10px;border-radius:6px;background:rgba(0,0,0,.5);overflow:hidden;border:1px solid rgba(255,255,255,.14);margin-top:4px}'
    + '.fest-gauge b{display:block;height:100%;width:0;background:linear-gradient(90deg,#c9a253,#ffe6a8);transition:width .3s}'
    + '.fest-gauge.foe b{background:linear-gradient(90deg,#a04a6a,#ff9ac0)}'
    + '.fest-timing{display:flex;align-items:center;gap:8px;margin:2px 0 4px;font-family:var(--font-num,monospace);font-size:9px;color:#d8c7a4}'
    + '.fest-timing > div{position:relative;flex:1;height:12px;border-radius:6px;background:rgba(0,0,0,.55);border:1px solid rgba(255,255,255,.16);overflow:hidden}'
    + '.fest-timing > div b{position:absolute;left:42%;width:16%;top:0;bottom:0;background:rgba(255,230,160,.28);border-left:1px solid rgba(255,230,160,.7);border-right:1px solid rgba(255,230,160,.7)}'
    + '.fest-timing > div i{position:absolute;top:-2px;bottom:-2px;width:3px;background:#fff2c0;box-shadow:0 0 6px rgba(255,230,160,.9);transform:translateX(-50%)}'
    + '.fest-center{display:flex;align-items:center;justify-content:center;gap:10px;flex-direction:column;text-align:center;padding:12px 0}'
    + '.fest-big{font-family:var(--font-title,serif);font-size:28px;color:#ffe6a8;margin:0}'
    + '.fest-rank{font-family:var(--font-num,monospace);font-size:13px;letter-spacing:.2em;color:#d8bd86}');

  var KIND_GROUP = { fight: 'combat', duel: 'combat', art: 'stage', beauty: 'stage', ball: 'stage', poem: 'stage' };
  var KIND_WORD = {
    fight: { n: '무투 대회', verb: '결투', stat: 'str' }, duel: { n: '친선 검술제', verb: '시합', stat: 'str' },
    art: { n: '예술 경연', verb: '경연', stat: 'art' }, beauty: { n: '왕국 미인 대회', verb: '경연', stat: 'charm' },
    ball: { n: '왕실 무도회', verb: '무도', stat: 'grace' }, poem: { n: '봄날 백일장', verb: '백일장', stat: 'int' }
  };
  var RIVAL_POOL = {
    combat: [
      { id: 'kailyn', n: '카일린', f: '기사단', hair: '#c9a26a', hairD: '#8a6a3a', dress: '#6b7a90', dressD: '#46536a', cape: '#3d4a60' },
      { id: 'berna', n: '베르나', f: '용병', hair: '#7a4a3a', hairD: '#4a2a20', dress: '#7a4a3a', dressD: '#523024', cape: '#3a241c' },
      { id: 'lowen', n: '로웬', f: '성문 수비대', hair: '#3d3a44', hairD: '#26232c', dress: '#57606e', dressD: '#3a414c', cape: '#2c323c' }
    ],
    stage: [
      { id: 'lea', n: '레아', f: '공작가', hair: '#e2c07a', hairD: '#b08d4a', dress: '#b0708a', dressD: '#7f4a60', cape: '#6a3a52' },
      { id: 'ethan', n: '에단', f: '음유시인', hair: '#8a5a3a', hairD: '#5a3620', dress: '#5a6a9a', dressD: '#3c4a72', cape: '#2f3a5c' },
      { id: 'mirel', n: '미렐', f: '궁정 화공', hair: '#4a3a56', hairD: '#2f2438', dress: '#6a8a7a', dressD: '#486054', cape: '#33473d' }
    ]
  };

  var F = null;
  function layer() {
    var el = $('festLayer');
    if (el) return el;
    el = document.createElement('div');
    el.id = 'festLayer';
    el.className = 'fest-layer';
    el.hidden = true;
    document.body.appendChild(el);
    return el;
  }
  function close() {
    F = null;
    var el = $('festLayer');
    if (el) { el.hidden = true; el.innerHTML = ''; }
  }
  function portrait(rv) {
    var c = document.createElement('canvas');
    c.width = 26; c.height = 26;
    var g = P.fit(c.getContext('2d'), false);
    var spr = P.rival(rv.id, rv, 'down', 0);
    var pw = Math.round(26 * spr.width / spr.height);
    g.drawImage(spr, Math.round((26 - pw) / 2), 0, pw, 26);
    return c;
  }

  /* opt: {kind, label, score, need, age, auto} cb({rank, score, rival}) */
  function run(kind, opt, cb) {
    var group = KIND_GROUP[kind] || 'stage';
    var me = { n: (RG.S && RG.S.name) || '세라', f: '나', me: true };
    var pool = RIVAL_POOL[group].slice();
    /* 게임의 주 라이벌을 1번 시드로 */
    var mainId = (kind === 'fight' || kind === 'duel') ? 'kailyn' : 'lea';
    pool.sort(function (a, b) { return (a.id === mainId ? -1 : 0) - (b.id === mainId ? -1 : 0); });
    var rivals = pool.slice(0, 3);
    var need = Math.max(1, opt.need || 100);
    var score = Math.max(1, opt.score || need * 0.9);
    F = {
      kind: kind, group: group, opt: opt, cb: cb, me: me, rivals: rivals, need: need, score: score,
      round: 0, other: null, myWins: 0, last: null, auto: !!opt.auto, raf: null, phase: 'bracket'
    };
    /* 준결승 상대의 힘: 기준 점수 근처. 다른 경기는 확률로 */
    F.matches = [
      { a: me, b: rivals[0] },
      { a: rivals[1], b: rivals[2] }
    ];
    F.foePower = Math.round(need * (0.92 + Math.random() * 0.12));
    var el = layer();
    el.hidden = false;
    if (F.auto) { autoRun(); return; }
    sfx('fanfare');
    showBracket();
  }

  function autoRun() {
    /* 한 달 연속 실행: 연출 없이 토너먼트 확률만 계산 */
    var myP = F.score / F.need;
    var winSemi = Math.random() < clamp(0.35 + (myP - 0.9) * 0.9, 0.15, 0.92);
    var winFinal = Math.random() < clamp(0.3 + (myP - 1.0) * 0.85, 0.12, 0.9);
    var rank = winSemi ? (winFinal ? 1 : 2) : 3;
    var rv = Math.round(F.need * (0.95 + Math.random() * 0.1));
    var out = { rank: rank, score: Math.round(F.score), rival: rv };
    var cb2 = F.cb;
    close();
    setTimeout(function () { cb2(out); }, 1);
  }

  function showBracket(res) {
    if (!F) return;
    var el = layer();
    var KIND_LABEL = (F.opt && F.opt.label) || (KIND_WORD[F.kind] || {}).n || '무대';
    var semi1 = F.matches[0], semi2 = F.matches[1];
    function card(x, cls) {
      if (!x) return '<div class="fest-card lose"><div style="flex:1"><b>?</b><i>미정</i></div></div>';
      var h = '<div class="fest-card ' + (cls || '') + '">';
      var div = document.createElement('div');
      h += '<span class="fest-port" data-rv="' + (x.id || 'me') + '"></span>';
      h += '<div style="flex:1;min-width:0"><b>' + esc(x.n) + '</b><i>' + esc(x.me ? '이번 무대의 출전자' : x.f + ' · 라이벌') + '</i></div></div>';
      return h;
    }
    var h = '<div class="fest-inner">' +
      '<div><div class="fest-kicker">STARLIGHT KINGDOM · FESTIVAL</div>' +
      '<h2 class="fest-title">' + esc(F.opt.festName || '왕국 수확제') + ' · ' + esc(KIND_LABEL) + '</h2>' +
      '<p class="fest-sub">네 사람이 무대에 오릅니다. 준결승 두 경기, 그리고 결승. 이번 무대의 기준 점수는 <b>' + fmt(F.need) + '점</b>입니다.</p></div>' +
      '<div class="fest-bracket">' +
      '<div class="fest-col"><div style="font-size:9px;color:#b9a888;font-family:var(--font-num,monospace)">준결승 A</div>' +
      card(semi1.a, 'me') + card(semi1.b) +
      '<div style="font-size:9px;color:#b9a888;font-family:var(--font-num,monospace);margin-top:4px">준결승 B</div>' +
      card(semi2.a) + card(semi2.b) + '</div>' +
      '<div class="fest-mid"><span>▶</span><span>▶</span><span>▶</span></div>' +
      '<div class="fest-col"><div style="font-size:9px;color:#b9a888;font-family:var(--font-num,monospace)">결승</div>' +
      '<div class="fest-card' + (F.myWins ? ' win' : '') + '" id="festFinalA"><div style="flex:1"><b>' + (F.myWins ? esc(F.me.n) : '승자 A') + '</b><i>' + (F.myWins ? '준결승 A 승자' : '준결승 A 승자') + '</i></div></div>' +
      '<div class="fest-card" id="festFinalB"><div style="flex:1"><b>' + (F.other ? esc(F.other.n) : '승자 B') + '</b><i>' + (F.other ? '준결승 B 승자' : '준결승 B 승자') + '</i></div></div>' +
      '<div style="margin-top:6px;font-size:10px;color:#d8bd86;line-height:' + '1.6">' + (F.group === 'combat' ? '무대 위 1:1 대결 — HP를 먼저 0으로 만든 쪽이 이깁니다.' : '심사위원 3인의 점수판 — 합산 점수가 높은 쪽이 이깁니다.') + '</div>' +
      '</div></div>' +
      '<div id="festBracketResult" style="min-height:0"></div>' +
      '<div class="rg-btns" style="margin-top:auto"><button class="rg-btn main" id="festGo" style="flex:1">' + (F.myWins ? '결승 무대에 오른다' : '준결승 무대에 오른다') + '</button></div>' +
      '</div>';
    el.innerHTML = h;
    el.querySelectorAll('.fest-port').forEach(function (sp) {
      var id = sp.getAttribute('data-rv');
      if (id === 'me') {
        var c = document.createElement('canvas'); c.width = 26; c.height = 26;
        var g = P.fit(c.getContext('2d'), false);
        g.drawImage(P.girl(RG.stageOf(RG.S.age), RG.outfitOf ? RG.outfitOf() : 'basic', 'down', 0), 5, 0, 16, 24);
        sp.appendChild(c);
      } else {
        var rv = F.rivals.filter(function (r) { return r.id === id; })[0];
        if (rv) sp.appendChild(portrait(rv));
      }
    });
    var go = $('festGo');
    if (go) go.onclick = function () { sfx('click'); startMatch(F.myWins ? 1 : 0); };
  }

  function startMatch(idx) {
    if (!F) return;
    F.round = idx;
    F.phase = 'match';
    var foe = idx === 0 ? F.matches[0].b : (F.other || F.matches[1].a);
    F.foe = foe;
    F.foePower = Math.round(F.need * (idx === 0 ? 0.9 + Math.random() * 0.14 : 0.97 + Math.random() * 0.12));
    if (F.group === 'combat') startDuel(foe);
    else startStage(foe);
  }

  /* ---------------- 결과 화면 ---------------- */
  function showMatchResult(res) {
    var el = layer();
    var win = res.win;
    F.last = res;
    if (win) F.myWins++;
    var box = $('festBracketResult');
    var html = '<div class="rg-panel" style="margin-top:8px"><h4>' +
      (win ? '🏆 ' + (F.round === 0 ? '준결승' : '결승') + ' 승리' : '패배') + '</h4>' +
      '<p class="rg-note">' + (win ? esc(res.foe.n) + '을(를) 이겼습니다.' : esc(res.foe.n) + '에게 무대를 내주었습니다.') +
      (res.detail ? '<br>' + esc(res.detail) : '') + '</p>' +
      '<div class="rg-btns">' + (win && F.round === 0 ? '<button class="rg-btn main" id="festNext">결승으로</button>' :
        '<button class="rg-btn main" id="festEnd">무대를 마친다</button>') + '</div></div>';
    if (box) box.innerHTML = html;
    else {
      var acts = $('fdActs') || $('fsTap');
      if (acts && acts.closest) {
        var row = acts.closest('.rg-btns');
        if (row) row.style.display = 'none';
        if (acts.id === 'fsTap') { var bar = $('fsBarWrap'); if (bar) bar.style.display = 'none'; }
      }
      var host = document.querySelector('#festLayer .fest-inner');
      if (host) {
        var wrap = document.createElement('div');
        wrap.innerHTML = html;
        host.appendChild(wrap);
      }
    }
    var n1 = $('festNext');
    if (n1) n1.onclick = function () {
      sfx('click');
      /* 다른 준결승 결과 → 대진표로 돌아가 결승 상대 공개 */
      var o = F.matches[1];
      F.other = Math.random() < 0.5 ? o.a : o.b;
      showBracket();
    };
    var n2 = $('festEnd');
    if (n2) n2.onclick = function () { sfx('click'); finishTournament(); };
    if (!win) {
      /* 패배하면 3위로 마무리 */
      after(50, function () { var end = $('festEnd'); if (end) end.textContent = '무대를 마친다'; });
    }
    updateBracketCards();
  }
  function updateBracketCards() {
    var s1 = F.matches[0], s2 = F.matches[1];
    var cards = document.querySelectorAll('#festLayer .fest-bracket .fest-card');
    if (!cards.length) return;
    /* 단순 표시: 승자는 초록 테두리 */
    if (F.last && F.last.win && F.round === 0) {
      cards[0].className = cards[0].className.replace(' lose', '') + ' win';
    }
  }

  /* ---------------- 무예·마법 : 1:1 대결 ---------------- */
  function startDuel(foe) {
    try { if (RG.bgmScene) RG.bgmScene('festival'); } catch (e) { sfx('ok'); }
    var v = RG.statView();
    var myMax = Math.round(30 + (v.hp || 0) * 0.2 + (v.str || 0) * 0.06);
    var foeMax = Math.round(26 + F.foePower * 0.05 + (F.round === 0 ? 0 : 12));
    F.duel = {
      meHp: myMax, meMax: myMax, foeHp: foeMax, foeMax: foeMax, turn: 1, phase: 'player',
      guard: false, heals: 2, hit: 0, slash: 0, t: 0, log: []
    };
    var el = layer();
    el.innerHTML = '<div class="fest-inner">' +
      '<div><div class="fest-kicker">FESTIVAL DUEL</div><h2 class="fest-title">' + esc((KIND_WORD[F.kind] || {}).n || '무대') + ' · ' + (F.round === 0 ? '준결승' : '결승') + '</h2>' +
      '<p class="fest-sub">' + esc(F.me.n) + ' vs ' + esc(foe.n) + '</p></div>' +
      '<div class="fest-hp"><span>' + esc(foe.n) + '</span><div class="rg-hp"><b id="fdFoeHp" style="width:100%"></b></div><span id="fdFoeN"></span></div>' +
      '<div class="fest-arena"><canvas id="fdCv" width="356" height="240"></canvas></div>' +
      '<div class="fest-log" id="fdLog"></div>' +
      '<div class="fest-hp"><span>' + esc(F.me.n) + '</span><div class="rg-hp"><b id="fdMeHp" style="width:100%"></b></div><span id="fdMeN"></span></div>' +
      '<div class="fest-acts" id="fdActs"></div>' +
      '<div class="rg-btns"><button class="rg-btn ghost" id="fdGive" style="display:none">다음</button></div>' +
      '</div>';
    flog(esc(foe.n) + '이(가) 무대 위로 올라섰다. 관중이 숨을 죽인다.');
    paintDuelActs();
    duelBars();
    duelLoop();
    after(400, function () { if (F && F.duel) { F.duel.phase = 'player'; paintDuelActs(); } });
  }
  function flog(s) {
    if (!F || !F.duel) return;
    F.duel.log.push(s);
    if (F.duel.log.length > 3) F.duel.log.shift();
    var el = $('fdLog');
    if (el) el.innerHTML = F.duel.log.join('<br>');
  }
  function duelBars() {
    var d = F && F.duel;
    if (!d) return;
    var a = $('fdFoeHp'), b = $('fdMeHp');
    if (a) a.style.width = Math.max(0, Math.round(d.foeHp / d.foeMax * 100)) + '%';
    if (b) b.style.width = Math.max(0, Math.round(d.meHp / d.meMax * 100)) + '%';
    var an = $('fdFoeN'); if (an) an.textContent = Math.max(0, Math.ceil(d.foeHp)) + '/' + d.foeMax;
    var bn = $('fdMeN'); if (bn) bn.textContent = Math.max(0, Math.ceil(d.meHp)) + '/' + d.meMax;
  }
  function paintDuelActs() {
    var box = $('fdActs');
    var d = F && F.duel;
    if (!box || !d) return;
    if (d.phase !== 'player') {
      box.innerHTML = '<button class="rg-btn" disabled>⚔️ 공격</button><button class="rg-btn" disabled>🛡️ 방어</button>' +
        '<button class="rg-btn" disabled>💥 특기</button><button class="rg-btn" disabled>💗 회복</button>';
      return;
    }
    box.innerHTML = '<button class="rg-btn main" data-fd="atk">⚔️ 공격</button>' +
      '<button class="rg-btn" data-fd="def">🛡️ 방어</button>' +
      '<button class="rg-btn" data-fd="sp">💥 특기</button>' +
      '<button class="rg-btn" data-fd="heal">💗 회복 ' + d.heals + '</button>';
    box.querySelectorAll('[data-fd]').forEach(function (b) {
      b.onclick = function () { sfx('click'); duelAct(b.getAttribute('data-fd')); };
    });
  }
  function duelAct(act) {
    var d = F && F.duel;
    if (!d || d.phase !== 'player') return;
    var v = RG.statView();
    var atk = 6 + (v.str || 0) * 0.09 + (v.hp || 0) * 0.02;
    d.phase = 'enemy';
    paintDuelActs();
    if (act === 'heal') {
      if (d.heals <= 0) { flog('더는 회복할 수 없다.'); d.phase = 'player'; paintDuelActs(); return; }
      d.heals--;
      var h = Math.round(d.meMax * 0.3);
      d.meHp = Math.min(d.meMax, d.meHp + h);
      flog('숨을 고르며 상처를 감쌌다 — 체력 +' + h);
      duelBars(); after(500, duelFoeTurn); return;
    }
    if (act === 'def') {
      d.guard = true;
      flog('방어 자세를 잡았다. 다음 공격을 막아낸다.');
      after(420, duelFoeTurn); return;
    }
    var dmg = act === 'sp' ? Math.round(atk * 1.7 + rnd(0, 4)) : Math.round(atk * (0.9 + Math.random() * 0.3) + rnd(0, 3));
    if (act === 'sp' && Math.random() < 0.14) {
      flog('특기가 빗나갔다! 관중이 탄식한다.');
      after(420, duelFoeTurn); return;
    }
    d.foeHp -= dmg;
    d.slash = now();
    flog((act === 'sp' ? '특기 — ' : '') + F.foe.n + '에게 ' + dmg + '의 타격!');
    floatDmg('-' + dmg);
    sfx('hurt');
    /* 파트너 펫의 지원 */
    if (window.RG_PET && RG_PET.hasPet && RG_PET.hasPet()) {
      d.petCd = (d.petCd == null ? 2 : d.petCd - 1);
      if (d.petCd <= 0) {
        d.petCd = 3;
        var st9 = RG_PET.stageOf(RG_PET.ensure().bond);
        var pw9 = 4 + st9 * 4;
        var pid9 = RG_PET.petId();
        var pn9 = RG_PET.name();
        if (pid9 === 'owl' || pid9 === 'fox') {
          d.meHp = Math.min(d.meMax, d.meHp + pw9);
          flog('🐾 ' + pn9 + '의 응원 — 체력 +' + pw9 + ', 관중이 환호한다');
        } else {
          d.foeHp -= pw9;
          flog('🐾 ' + pn9 + '의 지원 공격! +' + pw9 + '의 피해');
          floatDmg('-' + pw9, '#ffd08a');
        }
        sfx('petSkill');
        duelBars();
        if (d.foeHp <= 0) { after(560, function () { if (F && F.duel) endDuel(true); }); return; }
      }
    }
    duelBars();
    after(560, function () {
      if (!F || !F.duel) return;
      if (d.foeHp <= 0) { endDuel(true); return; }
      duelFoeTurn();
    });
  }
  function duelFoeTurn() {
    var d = F && F.duel;
    if (!d) return;
    d.phase = 'enemy';
    var v = RG.statView();
    var foeAtk = 5 + F.foePower * 0.045;
    var dmg = Math.round(foeAtk * (0.85 + Math.random() * 0.35) - (v.hp || 0) * 0.006);
    dmg = Math.max(1, dmg);
    if (d.guard) { dmg = Math.max(1, Math.round(dmg * 0.4)); d.guard = false; }
    d.meHp -= dmg;
    flog(F.foe.n + '의 반격! ' + dmg + '의 피해');
    floatDmg('-' + dmg, '#ff9a8a');
    sfx('hurt');
    duelBars();
    after(600, function () {
      if (!F || !F.duel) return;
      if (d.meHp <= 0) { endDuel(false); return; }
      d.turn++;
      d.phase = 'player';
      paintDuelActs();
    });
  }
  function floatDmg(txt, col) {
    var ar = $('fdCv');
    if (!ar) return;
    var wrap = ar.parentNode;
    var el = document.createElement('div');
    el.className = 'rg-dmg';
    el.textContent = txt;
    el.style.left = '68%'; el.style.top = '34%';
    if (col) el.style.color = col;
    wrap.appendChild(el);
    setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 900);
  }
  function endDuel(win) {
    var d = F && F.duel;
    if (!d) return;
    d.phase = 'over';
    var res = { win: win, foe: F.foe, detail: win ? '타격 ' + (d.turn) + '합 만에 승부가 났습니다.' : '체력이 먼저 다했습니다.' };
    F.lastScore = Math.round((F.score + (window.RG_PET ? RG_PET.festivalBonus() : 0)) * (win ? 1.04 : 0.96));
    if (win) { sfx('festWin'); try { if (window.RG_ALBUM) RG_ALBUM.add('🏆', '수확제 무대에서', '관중의 함성이 이름을 불렀다. 무대 조명이 눈부셨지만, 나는 웃고 있었다. 연습한 만큼만 떨렸다.'); } catch (e0) {} } else sfx('hurt');
    var el = $('fdActs');
    if (el) el.innerHTML = '';
    var stage = document.querySelector('#festLayer .fest-arena');
    if (stage) {
      var b = document.createElement('div');
      b.style.cssText = 'position:absolute;inset:0;display:grid;place-items:center;background:rgba(8,5,14,.45);font-family:var(--font-title,serif);font-size:24px;color:#ffe6a8;text-shadow:0 3px 0 #4a2a12';
      b.textContent = win ? '승리!' : '패배…';
      stage.appendChild(b);
    }
    after(900, function () { if (F) { F.duel = null; showMatchResult(res); } });
  }
  function duelLoop() {
    if (!F || !F.duel) return;
    var c = $('fdCv');
    if (c) {
      var g = P.fit(c.getContext('2d'), false), W = c.width, H = c.height;
      var t = now();
      /* 무대 배경 */
      for (var i = 0; i < H; i++) {
        g.fillStyle = i < H * 0.62 ? (i < 26 ? '#3a2340' : '#2a1a34') : '#6a4a2e';
        g.fillRect(0, i, W, 1);
      }
      /* 커튼 */
      for (var k = 0; k < 6; k++) {
        P.rect(g, 6 + k * 16, 6, 10, H * 0.56, k % 2 ? '#7a2f4a' : '#8a3a56');
        P.rect(g, 6 + k * 16, 6, 2, H * 0.56, '#a84a6a');
      }
      /* 관중 */
      for (var a = 0; a < 22; a++) {
        var ax = 8 + a * 14, ay = H * 0.58 + (a % 3) * 2;
        P.rect(g, ax, ay, 8, 8, '#2b2038');
        P.rect(g, ax + 2, ay + 2, 4, 3, '#3d3050');
      }
      /* 무대 바닥 */
      for (var tx9 = 0; tx9 * 32 < W; tx9++) {
        for (var ty9 = Math.floor(H * 0.66 / 32); ty9 * 32 < H; ty9++) P.tile(g, 'temple', 'stone', tx9, ty9, 1);
      }
      /* 바닥 원근 음영 */
      var fsh = g.createLinearGradient(0, H * 0.66, 0, H);
      fsh.addColorStop(0, 'rgba(0,0,0,0.28)'); fsh.addColorStop(0.5, 'rgba(0,0,0,0)'); fsh.addColorStop(1, 'rgba(0,0,0,0.30)');
      g.fillStyle = fsh; g.fillRect(0, H * 0.66, W, H * 0.34);
      /* 조명 */
      g.globalCompositeOperation = 'lighter';
      var gr = g.createRadialGradient(W / 2, 20, 4, W / 2, H * 0.6, W * 0.55);
      gr.addColorStop(0, 'rgba(255,220,150,0.16)'); gr.addColorStop(1, 'rgba(255,180,90,0)');
      g.fillStyle = gr; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over';
      /* 두 사람 */
      var meSpr = P.girl(RG.stageOf(RG.S.age), RG.outfitOf ? RG.outfitOf() : 'basic', 'side', Math.floor(t / 200) % 2);
      var fv = F.foe;
      var foeSpr = P.rival(fv.id || 'rival', fv, 'side', Math.floor(t / 220) % 2);
      var sc = 1.75;
      var gy = H * 0.86;
      P.ell(g, W * 0.28, gy, 26, 7, 'rgba(0,0,0,0.42)');
      P.drawSpr(g, meSpr, W * 0.28, gy, sc, false);
      if (window.RG_PET && RG_PET.hasPet && RG_PET.hasPet()) RG_PET.drawFollow(g, W * 0.28 + 62, gy + 4, t, false, false);
      P.ell(g, W * 0.72, gy, 26, 7, 'rgba(0,0,0,0.42)');
      P.drawSpr(g, foeSpr, W * 0.72, gy, sc, true);
      /* 타격 이펙트 */
      var d = F.duel;
      if (d.slash && t - d.slash < 320) {
        var pr = (t - d.slash) / 320;
        g.strokeStyle = 'rgba(255,248,220,' + (1 - pr).toFixed(2) + ')';
        g.lineWidth = 3;
        g.beginPath(); g.arc(W * 0.72, gy - 50, 30 + pr * 16, -1.3 + pr, 0.5 + pr); g.stroke();
        g.beginPath(); g.moveTo(W * 0.72 - 40, gy - 84); g.lineTo(W * 0.72 + 20, gy - 26); g.stroke();
      }
      if (d && d.phase === 'enemy') {
        P.rect(g, W * 0.28 - 12, gy - 108, 24, 2, 'rgba(255,120,100,' + (0.3 + 0.3 * Math.sin(t / 90)).toFixed(2) + ')');
      }
    }
    if (F && F.duel) requestAnimationFrame(duelLoop);
  }

  /* ---------------- 예술·매력·학술 : 심사위원 경연 ---------------- */
  function startStage(foe) {
    var v = RG.statView();
    var word = KIND_WORD[F.kind] || {};
    var center = clamp(Math.round(F.score / F.need * 6), 2, 9);
    F.perf = {
      judge: 0, mine: 0, foe: 0, phase: 'ready', center: center, marker: 0, dir: 1,
      bonus: 0, cards: [null, null, null], t: 0, revealed: 0, tapped: false
    };
    /* 상대 심사 점수 미리 계산 */
    var foeBase = clamp(Math.round(F.foePower / F.need * 6), 2, 9);
    F.perf.foeCards = [0, 1, 2].map(function (i) { return clamp(foeBase + rnd(-1, 1), 1, 10); });
    var el = layer();
    el.innerHTML = '<div class="fest-inner">' +
      '<div><div class="fest-kicker">FESTIVAL STAGE</div><h2 class="fest-title">' + esc(word.n || '경연') + ' · ' + (F.round === 0 ? '준결승' : '결승') + '</h2>' +
      '<p class="fest-sub">' + esc(F.me.n) + ' vs ' + esc(foe.n) + ' — 심사위원 세 사람이 점수를 매깁니다.</p></div>' +
      '<div class="fest-arena"><canvas id="fsCv" width="356" height="240"></canvas></div>' +
      '<div class="fest-judges" id="fsJudges">' +
      '<div class="fest-judge" id="fsJ0"><b>왕국 예술가</b><div class="sc">–</div></div>' +
      '<div class="fest-judge" id="fsJ1"><b>장인 조합장</b><div class="sc">–</div></div>' +
      '<div class="fest-judge" id="fsJ2"><b>궁정 귀족</b><div class="sc">–</div></div></div>' +
      '<div class="fest-hp"><span>나</span><div class="fest-gauge"><b id="fsMe"></b></div><span id="fsMeN">0</span></div>' +
      '<div class="fest-hp"><span>상대</span><div class="fest-gauge foe"><b id="fsFoe"></b></div><span id="fsFoeN">0</span></div>' +
      '<div class="fest-log" id="fsLog">무대의 불이 켜졌다. 심사위원이 점수판을 든다.</div>' +
      '<div class="fest-timing" id="fsBarWrap"><span>박자</span><div><b></b><i id="fsNeedle" style="left:50%"></i></div><em>중앙</em></div>' +
      '<div class="rg-btns"><button class="rg-btn main" id="fsTap" style="flex:1">무대에 집중한다</button></div>' +
      '</div>';
    var tap = $('fsTap');
    if (tap) tap.onclick = function () { sfx('click'); stageTap(); };
    stageLoop();
    after(500, function () { if (F && F.perf) { F.perf.phase = 'ready'; } });
  }
  function stageTap() {
    var p = F && F.perf;
    if (!p || p.phase !== 'ready' || p.judge > 2) return;
    /* 마커가 중앙에 가까울수록 보너스 */
    var dist = Math.abs(p.marker - 0.5);
    var bonus = dist < 0.07 ? 3 : dist < 0.16 ? 2 : dist < 0.28 ? 1 : 0;
    var sc = clamp(p.center + bonus + rnd(-1, 1), 1, 10);
    p.cards[p.judge] = sc;
    p.mine += sc;
    p.phase = 'reveal';
    var je = $('fsJ' + p.judge);
    if (je) { je.classList.add('reveal'); var scEl = je.querySelector('.sc'); if (scEl) scEl.textContent = sc; }
    var words = bonus === 3 ? '완벽한 타이밍! 심사위원이 고개를 끄덕인다.' : bonus === 2 ? '좋은 박자였다.' : bonus === 1 ? '무난한 무대였다.' : '조금 늦었다. 그래도 무대는 계속된다.';
    flogS(words + ' — ' + sc + '점');
    stageGauges();
    sfx(bonus >= 2 ? 'fanfare' : 'ok');
    var tapBtn = $('fsTap');
    if (tapBtn) { tapBtn.textContent = p.judge >= 2 ? '…' : '다음 심사위원'; tapBtn.disabled = true; }
    after(900, function () {
      if (!F || !F.perf) return;
      p.judge++;
      if (p.judge > 2) {
        /* 상대 점수 차례로 공개 */
        revealFoe(function () { endStage(); });
        return;
      }
      p.phase = 'ready';
      if (tapBtn) { tapBtn.disabled = false; tapBtn.textContent = '무대에 집중한다'; }
      flogS('다음 심사위원이 점수판을 든다.');
    });
  }
  function revealFoe(done) {
    var p = F.perf;
    var i = 0;
    function next() {
      if (!F || !F.perf) return;
      if (i > 2) { done(); return; }
      p.foe += p.foeCards[i];
      flogS('상대 ' + F.foe.n + ' — 심사위원 ' + (i + 1) + '의 점수 ' + p.foeCards[i] + '점');
      stageGauges();
      i++;
      after(620, next);
    }
    next();
  }
  function stageGauges() {
    var p = F && F.perf;
    if (!p) return;
    var me = $('fsMe'), foe = $('fsFoe');
    if (me) me.style.width = clamp(p.mine / 30 * 100, 0, 100) + '%';
    if (foe) foe.style.width = clamp(p.foe / 30 * 100, 0, 100) + '%';
    var mn = $('fsMeN'); if (mn) mn.textContent = p.mine + '점';
    var fn = $('fsFoeN'); if (fn) fn.textContent = p.foe + '점';
  }
  function flogS(s) { var el = $('fsLog'); if (el) el.textContent = s; }
  function endStage() {
    var p = F && F.perf;
    if (!p) return;
    var win = p.mine > p.foe;       /* 동점이면 상대(라이벌)가 이긴다 — 원작 규칙 */
    p.phase = 'over';
    var tapB = $('fsTap'); if (tapB) tapB.disabled = true;
    var barB = $('fsBarWrap'); if (barB) barB.style.display = 'none';
    var res = { win: win, foe: F.foe, detail: '심사 합계 ' + p.mine + ' : ' + p.foe + (p.mine === p.foe ? ' (동점 — 라이벌 우선)' : '') };
    F.lastScore = Math.round(F.score * (win ? 1.03 : 0.97));
    if (win) sfx('fanfare'); else sfx('ok');
    after(700, function () { if (F) { F.perf = null; showMatchResult(res); } });
  }
  function stageLoop() {
    if (!F || !F.perf) return;
    var p = F.perf;
    p.marker += p.dir * 0.014;
    var nd = $('fsNeedle'); if (nd) nd.style.left = Math.round(p.marker * 100) + '%';
    if (p.marker > 1) { p.marker = 1; p.dir = -1; }
    if (p.marker < 0) { p.marker = 0; p.dir = 1; }
    var c = $('fsCv');
    if (c) {
      var g = P.fit(c.getContext('2d'), false), W = c.width, H = c.height;
      for (var i = 0; i < H; i++) { g.fillStyle = i < H * 0.6 ? '#241a34' : '#6a4a2e'; g.fillRect(0, i, W, 1); }
      /* 커튼 */
      for (var k = 0; k < 7; k++) { P.rect(g, k * 46, 4, 40, H * 0.52, k % 2 ? '#8a3a56' : '#7a2f4a'); P.rect(g, k * 46, 4, 3, H * 0.52, '#a84a6a'); }
      /* 조명 */
      g.globalCompositeOperation = 'lighter';
      var gr = g.createRadialGradient(W / 2, 10, 6, W / 2, H * 0.55, W * 0.6);
      gr.addColorStop(0, 'rgba(255,226,160,0.18)'); gr.addColorStop(1, 'rgba(255,180,90,0)');
      g.fillStyle = gr; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over';
      /* 무대 바닥 — 나무 판자 */
      var fy = Math.round(H * 0.74);
      P.rect(g, 0, fy, W, H - fy, '#6a4a2e');
      for (var pi = 0; pi < 6; pi++) P.rect(g, 0, fy + pi * 8, W, 1, 'rgba(40,24,12,0.35)');
      for (var pj = 0; pj < 20; pj++) P.rect(g, pj * 17, fy, 1, H - fy, 'rgba(40,24,12,0.22)');
      P.rect(g, 0, fy - 4, W, 4, '#8a6a42');
      P.rect(g, 0, fy - 6, W, 2, '#c9a253');
      var gy = fy + 10;
      var sc = 1.7;
      var meSpr = P.girl(RG.stageOf(RG.S.age), RG.outfitOf ? RG.outfitOf() : 'basic', 'down', (p.mine + p.judge) % 3);
      var foeSpr = P.rival(F.foe.id || 'rival', F.foe, 'down', (p.foe + p.judge) % 3);
      P.ell(g, W * 0.24, gy, 22, 6, 'rgba(0,0,0,0.38)');
      P.ell(g, W * 0.76, gy, 22, 6, 'rgba(0,0,0,0.38)');
      g.drawImage(meSpr, Math.round(W * 0.24 - meSpr.width * sc / 2), Math.round(gy - meSpr.height * sc), Math.round(meSpr.width * sc), Math.round(meSpr.height * sc));
      if (window.RG_PET && RG_PET.hasPet && RG_PET.hasPet()) RG_PET.drawFollow(g, W * 0.24 + 44, gy + 3, Date.now(), false, false);
      g.drawImage(foeSpr, Math.round(W * 0.76 - foeSpr.width * sc / 2), Math.round(gy - foeSpr.height * sc), Math.round(foeSpr.width * sc), Math.round(foeSpr.height * sc));
      /* 심사위원 석 — 무대 앞 난간 너머 */
      P.rect(g, 0, H - 22, W, 2, '#3a2b4a');
      for (var j = 0; j < 3; j++) {
        var jx = W * 0.22 + j * W * 0.28, jy = H - 20;
        P.ell(g, jx, jy + 6, 10, 5, '#241a30');
        P.rect(g, jx - 5, jy - 4, 10, 9, '#e8c9a8');
        P.rect(g, jx - 5, jy - 6, 10, 3, j === 0 ? '#8a5a3a' : j === 1 ? '#4a4a56' : '#6a4a6a');
        P.px(g, jx - 2, jy - 1, '#2b2030'); P.px(g, jx + 2, jy - 1, '#2b2030');
        var card = p.cards[j];
        P.rect(g, jx + 8, jy - 6, 9, 12, card ? '#f6efdc' : '#8a7a5e');
        if (card) { P.rect(g, jx + 10, jy - 2, 5, 4, '#8a3a2a'); }
      }
      /* 점수판 */
      P.rect(g, 8, 8, 84, 16, 'rgba(8,6,14,0.7)');
      P.px(g, 14, 14, '#ffe6a8'); P.rect(g, 18, 13, 30, 1, '#c9b795'); P.rect(g, 18, 17, 20, 1, '#8a7a5e');
    }
    if (F && F.perf) requestAnimationFrame(stageLoop);
  }

  function finishTournament() {
    if (F) showFinalPage();
  }
  function showFinalPage() {
    var rank = F.myWins >= 2 ? 1 : (F.myWins === 1 ? 2 : 3);
    var el = layer();
    var title = rank === 1 ? '🏆 우승' : rank === 2 ? '🥈 준우승' : '🎗 참가';
    var line = rank === 1 ? '무대의 불빛이 그녀에게로 모였다. 관중석이 일어났다.'
      : rank === 2 ? '결승까지 올랐다. 반 걸음 차이였다.' : '이번 무대는 여기까지였다. 다음을 기약한다.';
    el.innerHTML = '<div class="fest-inner"><div class="fest-center" style="margin:auto">' +
      '<div class="fest-rank">' + esc(F.opt.festName || '왕국 수확제') + '</div>' +
      '<h2 class="fest-big">' + title + '</h2>' +
      '<p class="fest-sub">' + esc(line) + '</p>' +
      '<div class="rg-panel" style="width:100%;text-align:left"><h4>대진 결과</h4>' +
      '<p class="rg-note">' + esc(F.me.n) + ' · ' + (rank === 1 ? '결승 승리' : rank === 2 ? '결승 패배' : '준결승 패배') +
      (F.lastScore ? ' · 기록 ' + fmt(F.lastScore) : '') + '</p>' +
      '<div class="rg-btns"><button class="rg-btn main" id="festDone" style="flex:1">무대를 마친다</button></div></div>' +
      '</div></div>';
    var d = $('festDone');
    if (d) d.onclick = function () {
      sfx('click');
      var out = { rank: rank, score: Math.round(F.lastScore || F.score), rival: Math.round(F.foePower || F.need) };
      var cb = F.cb;
      close();
      setTimeout(function () { cb(out); }, 60);
    };
    sfx(rank === 1 ? 'fanfare' : 'ok');
  }

  window.RG_FEST = { run: run, close: close, state: function () { return F; } };
})();
