/* ================= 여왕이 되는 시간 — audio.js =================
   100% 오리지널 칩튠 BGM + 효과음 (Web Audio 합성 · 추가 용량 없음)
   - 장면마다 다른 곡: 저택 / 별빛 왕도 / 무사수행 필드 / 동굴 / 보스전 / 수확제
   - 장면 전환은 짧게 겹쳐 사라지고 새 곡이 올라온다 (이중 재생 없음)
   - 기존 음소거·볼륨 설정(RG.settings)과 그대로 연동
   ================================================================ */
(function () {
  'use strict';
  var AU = {};
  var ac = null, master = null, bgmGain = null, sfxGain = null;
  var cur = '', timer = null, step = 0, nextT = 0, lastScene = '', swUntil = 0;
  var SCENES = {};

  function cfg() { try { return window.RG && RG.settings ? RG.settings : {}; } catch (e) { return {}; } }
  function resume() {
    /* 안드로이드 크롬·웹뷰는 첫 제스처 전까지 AudioContext 가 suspended 다.
       첫 터치·키 입력마다 조용히 resume() 를 걸어 두고, 실제로 풀렸는지도 상태로 확인한다. */
    if (!ac) return;
    try {
      if (ac.state === 'suspended' && ac.resume) {
        var pr = ac.resume();
        if (pr && pr.catch) pr.catch(function () {});
      }
    } catch (e) {}
  }
  function ensure() {
    if (ac) { resume(); return ac; }
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ac = new AC();
      master = ac.createGain();
      master.gain.value = 1;
      master.connect(ac.destination);
      bgmGain = ac.createGain(); bgmGain.gain.value = 0; bgmGain.connect(master);
      sfxGain = ac.createGain(); sfxGain.gain.value = 0.9; sfxGain.connect(master);
      resume();
      AU.sync();
    } catch (e) { ac = null; }
    return ac;
  }
  AU.sync = function () {
    var s = cfg();
    if (!ac) return;
    var muted = !!s.muted;
    var bgmv = (typeof s.bgm === 'number' ? s.bgm : 0.6);
    try {
      master.gain.setTargetAtTime(muted ? 0 : 1, ac.currentTime, 0.05);
      sfxGain.gain.setTargetAtTime(muted ? 0 : 0.9, ac.currentTime, 0.05);
      /* 전환 램프가 도는 동안에는 건드리지 않는다 — 램프와 setTarget 이 겹치면
         목표 gain 이 0 근처로 끌려 내려가 곡이 무음으로 남는다 */
      if (ac.currentTime >= swUntil) {
        if (!muted && cur) bgmGain.gain.setTargetAtTime(bgmv * 0.32, ac.currentTime, 0.12);
        else if (muted) bgmGain.gain.setTargetAtTime(0.0001, ac.currentTime, 0.08);
      }
      resume();
    } catch (e) {}
  };
  AU.state = function () { return ac ? ac.state : 'none'; };
  /* 진단·검수용 — 지금 배경음 gain (무음으로 남았는지 확인) */
  AU.gain = function () { try { return bgmGain ? bgmGain.gain.value : 0; } catch (e) { return 0; } };

  /* ---------------- 기본 발음 ---------------- */
  function voice(freq, t0, dur, type, vol, dest, glide) {
    if (!ac) return;
    try {
      var o = ac.createOscillator(), g = ac.createGain();
      o.type = type || 'square';
      o.frequency.setValueAtTime(freq, t0);
      if (glide) o.frequency.exponentialRampToValueAtTime(Math.max(20, glide), t0 + dur);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t0 + Math.min(0.03, dur * 0.3));
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(g); g.connect(dest || sfxGain);
      o.start(t0); o.stop(t0 + dur + 0.02);
    } catch (e) {}
  }
  function noise(t0, dur, vol, dest, hp) {
    if (!ac) return;
    try {
      var len = Math.max(1, Math.floor(ac.sampleRate * dur));
      var buf = ac.createBuffer(1, len, ac.sampleRate);
      var d = buf.getChannelData(0);
      for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
      var src = ac.createBufferSource(); src.buffer = buf;
      var g = ac.createGain(); g.gain.value = vol;
      var f = null;
      if (hp) { f = ac.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = hp; src.connect(f); f.connect(g); }
      else src.connect(g);
      g.connect(dest || sfxGain);
      src.start(t0);
    } catch (e) {}
  }
  function now() { return ac ? ac.currentTime : 0; }

  /* ---------------- 효과음 ---------------- */
  var SFX = {
    click: function () { voice(520, now(), 0.05, 'triangle', 0.045); },
    ok: function () { voice(660, now(), 0.07, 'triangle', 0.06); voice(880, now() + 0.06, 0.09, 'triangle', 0.05); },
    coin: function () { voice(1180, now(), 0.05, 'square', 0.05); voice(1560, now() + 0.05, 0.09, 'square', 0.04); },
    hurt: function () { voice(170, now(), 0.15, 'sawtooth', 0.07, null, 90); noise(now(), 0.08, 0.05); },
    fanfare: function () { [523, 659, 784, 1047, 1319].forEach(function (f, i) { voice(f, now() + i * 0.09, 0.18, 'triangle', 0.062); }); },
    lvl: function () { [784, 988, 1175].forEach(function (f, i) { voice(f, now() + i * 0.07, 0.14, 'sine', 0.07); }); },
    step: function () { noise(now(), 0.045, 0.028, null, 900); },
    stepGrass: function () { noise(now(), 0.06, 0.032, null, 2200); },
    chest: function () { voice(392, now(), 0.1, 'triangle', 0.06); voice(523, now() + 0.08, 0.12, 'triangle', 0.06); noise(now(), 0.1, 0.03, null, 1200); },
    lever: function () { noise(now(), 0.12, 0.06, null, 300); voice(220, now() + 0.04, 0.16, 'square', 0.05, null, 130); },
    gate: function () { noise(now(), 0.4, 0.05, null, 180); voice(120, now(), 0.4, 'sawtooth', 0.05, null, 70); },
    altar: function () { [392, 587, 784].forEach(function (f, i) { voice(f, now() + i * 0.09, 0.5, 'sine', 0.06); }); },
    statue: function () { voice(294, now(), 0.3, 'triangle', 0.05, null, 392); noise(now(), 0.2, 0.03); },
    magic: function () { [880, 1175, 1568].forEach(function (f, i) { voice(f, now() + i * 0.05, 0.24, 'sine', 0.05, null, f * 1.5); }); },
    heal: function () { [659, 880, 1047].forEach(function (f, i) { voice(f, now() + i * 0.08, 0.28, 'sine', 0.06); }); },
    crit: function () { noise(now(), 0.1, 0.09, null, 800); voice(1046, now(), 0.08, 'square', 0.07); voice(1568, now() + 0.06, 0.1, 'square', 0.05); },
    guard: function () { noise(now(), 0.12, 0.06, null, 400); voice(300, now(), 0.18, 'triangle', 0.05, null, 220); },
    cast: function () { voice(220, now(), 0.3, 'sine', 0.05, null, 880); noise(now(), 0.1, 0.03, null, 2000); },
    trap: function () { voice(160, now(), 0.18, 'sawtooth', 0.07, null, 80); noise(now(), 0.15, 0.05); },
    warp: function () { voice(200, now(), 0.45, 'sine', 0.06, null, 1200); },
    questDone: function () { [659, 784, 988, 1319].forEach(function (f, i) { voice(f, now() + i * 0.1, 0.24, 'triangle', 0.06); }); },
    potion: function () { voice(520, now(), 0.12, 'sine', 0.05, null, 780); },
    /* 파도 — 낮은 물소리가 두 번 밀려왔다 빠진다 (별장·바다 휴식) */
    wave: function () {
      for (var i = 0; i < 3; i++) noise(now() + i * 0.75, 1.1, 0.045 - i * 0.008, null, 260);
      voice(180, now(), 1.4, 'sine', 0.02, null, 130);
    },
    /* 등불 — 작은 촛농 소리와 함께 불이 붙는다 */
    lampOn: function () { noise(now(), 0.16, 0.035, null, 1200); voice(660, now() + 0.02, 0.1, 'triangle', 0.04); },
    lampOff: function () { noise(now(), 0.1, 0.025, null, 600); voice(300, now(), 0.08, 'sine', 0.03, null, 200); },
    /* 펫 */
    petHatch: function () { [523, 784, 1047, 1319].forEach(function (f, i) { voice(f, now() + i * 0.12, 0.3, 'sine', 0.07); }); noise(now(), 0.2, 0.03, null, 3000); },
    petPat: function () { [880, 1047, 1175].forEach(function (f, i) { voice(f, now() + i * 0.06, 0.13, 'triangle', 0.05); }); },
    petFeed: function () { [392, 523, 659].forEach(function (f, i) { voice(f, now() + i * 0.08, 0.16, 'sine', 0.06); }); },
    petEvolve: function () { [523, 659, 784, 1047, 1319, 1568].forEach(function (f, i) { voice(f, now() + i * 0.1, 0.36, 'triangle', 0.07); }); noise(now(), 0.5, 0.04, null, 2400); },
    petSkill: function () { [784, 988, 1175, 1568].forEach(function (f, i) { voice(f, now() + i * 0.05, 0.18, 'square', 0.045); }); },
    /* 수확제 */
    festScore: function () { voice(660, now(), 0.1, 'triangle', 0.06); voice(990, now() + 0.08, 0.14, 'triangle', 0.05); },
    festWin: function () { [523, 659, 784, 1047, 1319, 1568].forEach(function (f, i) { voice(f, now() + i * 0.11, 0.3, 'triangle', 0.06); }); noise(now(), 0.3, 0.03, null, 2600); }
  };
  AU.sfx = function (k) {
    if (!ensure()) return;
    var s = cfg();
    if (s.muted) return;
    AU.sync();
    var f = SFX[k];
    if (f) { try { f(); } catch (e) {} }
  };
  AU.hasSfx = function (k) { return !!SFX[k]; };
  /* 기존 game.js sfx 객체에 새 효과음을 채워 넣는다 */
  AU.patchSfx = function (obj) {
    if (!obj) return;
    for (var k in SFX) if (!obj[k]) obj[k] = (function (key) { return function () { AU.sfx(key); }; })(k);
  };

  /* ---------------- 칩튠 BGM ---------------- */
  var SC = {
    mansion: { bpm: 78, root: 57, wave: 'triangle', vol: 0.10, prog: [[0, 4, 7], [5, 9, 12], [-3, 0, 4], [-5, -1, 2]],
      lead: [12, null, 16, null, 19, null, 16, null, 14, null, 12, null, 11, null, 9, null],
      bass: [0, null, 0, null, 5, null, 5, null, -3, null, -3, null, -5, null, -5, null], drum: 0 },
    village: { bpm: 112, root: 62, wave: 'square', vol: 0.085, prog: [[0, 4, 7], [7, 11, 14], [5, 9, 12], [0, 4, 7]],
      lead: [12, 14, 16, 19, 16, 14, 12, null, 9, 12, 14, 16, 14, null, 12, null],
      bass: [0, null, 7, null, 7, null, 7, null, 5, null, 12, null, 0, null, 7, null], drum: 1 },
    field: { bpm: 124, root: 60, wave: 'square', vol: 0.08, prog: [[0, 4, 7], [-2, 2, 5], [3, 7, 10], [-4, 1, 4]],
      lead: [12, 12, 16, 19, 16, 12, 14, 16, 14, 12, 9, 12, 11, null, 7, null],
      bass: [0, 0, 7, 0, -2, -2, 5, -2, 3, 3, 10, 3, -4, -4, 3, -4],
      drum: 1, echo: true },
    cave: { bpm: 86, root: 53, wave: 'sawtooth', vol: 0.07, prog: [[0, 3, 7], [-3, 0, 5], [-5, -1, 2], [0, 3, 7]],
      lead: [12, null, 15, 12, null, 10, null, 12, null, 15, null, 18, 15, null, 12, null],
      bass: [0, null, 0, null, -3, null, -3, null, -5, null, -5, null, 0, null, 0, null], drum: 0 },
    boss: { bpm: 150, root: 55, wave: 'sawtooth', vol: 0.085, prog: [[0, 3, 7], [0, 3, 7], [-1, 2, 6], [-1, 2, 6]],
      lead: [12, 12, 15, 12, 18, 15, 12, 15, 11, 11, 14, 11, 17, 14, 11, 14],
      bass: [0, 0, 0, 0, 0, 0, 0, 3, -1, -1, -1, -1, -1, -1, 2, 6], drum: 2 },
    festival: { bpm: 132, root: 65, wave: 'square', vol: 0.085, prog: [[0, 4, 7], [2, 5, 9], [-3, 0, 4], [0, 4, 7]],
      lead: [12, 16, 19, 16, 14, 12, 14, 16, 12, 16, 21, 19, 16, 14, 12, null],
      bass: [0, 0, 7, 0, 2, 2, 9, 2, -3, -3, 4, -3, 0, 0, 7, 7], drum: 2 },
    night: { bpm: 74, root: 58, wave: 'sine', vol: 0.09, prog: [[0, 3, 7], [-4, 0, 3], [-2, 2, 5], [0, 3, 7]],
      lead: [12, null, null, 15, null, 19, null, null, 17, null, 12, null, 10, null, null, null],
      bass: [0, null, 7, null, -4, null, 3, null, -2, null, 5, null, 0, null, 7, null], drum: 0 },
    /* 승부장 — 낮게 깔리는 카드 섞는 리듬 (밤 산책과 구분되는 긴장) */
    den: { bpm: 98, root: 51, wave: 'triangle', vol: 0.072, prog: [[0, 3, 7], [0, 3, 7], [-2, 2, 5], [0, 3, 7]],
      lead: [12, null, 15, null, 19, 15, 12, null, 10, null, 12, 15, null, 12, null, 10],
      bass: [0, null, 0, 0, -2, null, -2, null, 0, null, 0, 3, 0, null, 0, null], drum: 1 }
  };
  SCENES = SC;
  AU.hasScene = function (k) { return !!SC[k]; };

  function freq(root, semi) { return 440 * Math.pow(2, (root + semi - 69) / 12); }
  function tick() {
    if (!ac || !cur) return;
    var s = cfg();
    if (s.muted) return;
    var sc = SC[cur];
    if (!sc) return;
    var spb = 60 / sc.bpm / 2;               /* 8분음표 */
    while (nextT < ac.currentTime + 0.35) {
      var bar = Math.floor(step / 16) % sc.prog.length;
      var ch = sc.prog[bar];
      var i = step % 16;
      var ln = sc.lead[i];
      if (ln != null) {
        var f = freq(sc.root, ch[ln % 3] + 12 * Math.floor(ln / 12) + (ln % 12) - (ln % 12) % 12 + (ln % 12));
        /* 단순화: 스케일 인덱스를 코드 톤 위 반음으로 */
        f = freq(sc.root, (ln % 12) + (ln >= 12 ? 12 : 0));
        voice(f, nextT, spb * 1.6, sc.wave, sc.vol, bgmGain);
        if (sc.echo) voice(f, nextT + spb * 0.5, spb, sc.wave, sc.vol * 0.35, bgmGain);
      }
      var bs = sc.bass[i];
      if (bs != null) voice(freq(sc.root, bs + ch[0] - ch[0]), nextT, spb * 1.8, 'triangle', sc.vol * 1.15, bgmGain);
      if (sc.drum) {
        if (i % 4 === 0) noise(nextT, 0.09, sc.vol * 0.9, bgmGain, 120);
        if (i % 8 === 4) noise(nextT, 0.05, sc.vol * 0.45, bgmGain, 2400);
        if (sc.drum === 2 && i % 2 === 1) noise(nextT, 0.03, sc.vol * 0.22, bgmGain, 5200);
      }
      nextT += spb;
      step++;
    }
  }
  AU.bgm = function (scene) {
    if (!scene) {
      /* 끄기 — 지금 크기에서 부드럽게 0 까지 내려간다 (예약값을 먼저 지운다) */
      if (ac && bgmGain) {
        try {
          var t0 = ac.currentTime;
          var now0 = bgmGain.gain.value;
          bgmGain.gain.cancelScheduledValues(t0);
          bgmGain.gain.setValueAtTime(Math.max(0.0001, now0), t0);
          bgmGain.gain.linearRampToValueAtTime(0.0001, t0 + 0.4);
          swUntil = t0 + 0.45;
        } catch (e) {}
      }
      cur = ''; lastScene = ''; step = 0;
      return;
    }
    if (!SC[scene]) return;
    if (!ensure()) return;
    var s = cfg();
    if (cur === scene) { if (s.muted) AU.sync(); return; }
    var switching = !!cur;
    var prev = 0;
    try { prev = bgmGain.gain.value; } catch (e) {}
    cur = scene; step = 0; nextT = ac.currentTime + 0.06; lastScene = scene;
    try {
      var t = ac.currentTime;
      var vol = Math.max(0.0001, (typeof s.bgm === 'number' ? s.bgm : 0.6) * 0.32);
      bgmGain.gain.cancelScheduledValues(t);
      bgmGain.gain.setValueAtTime(switching ? Math.max(0.0001, prev) : 0.0001, t);
      if (switching) bgmGain.gain.linearRampToValueAtTime(0.0001, t + 0.3);
      bgmGain.gain.linearRampToValueAtTime(s.muted ? 0.0001 : vol, t + (switching ? 0.85 : 0.7));
      swUntil = t + (switching ? 1.0 : 0.85);
    } catch (e) {}
    resume();
    if (!timer) timer = setInterval(tick, 120);
    tick();
  };
  AU.scene = function () { return cur; };
  AU.stop = function () { AU.bgm(null); };

  window.RG_AUDIO = AU;
  /* game.js가 이미 있으면 효과음 병합 */
  function merge() {
    try { if (window.RG && RG.sfx) AU.patchSfx(RG.sfx); } catch (e) {}
  }
  merge();
  setTimeout(merge, 0);
  document.addEventListener('visibilitychange', function () {
    if (!ac) return;
    try { if (document.hidden) { bgmGain.gain.setTargetAtTime(0.0001, ac.currentTime, 0.1); } else { AU.sync(); } } catch (e) {}
  });
  /* 첫 제스처에서 AudioContext 를 깨운다 — 곡이 무음으로 남는 모바일 문제의 근원 */
  (function armUnlock() {
    var go = function () {
      resume();
      setTimeout(resume, 60);
      setTimeout(resume, 300);
      document.removeEventListener('pointerdown', go);
      document.removeEventListener('touchstart', go);
      document.removeEventListener('keydown', go);
    };
    document.addEventListener('pointerdown', go, { passive: true });
    document.addEventListener('touchstart', go, { passive: true });
    document.addEventListener('keydown', go);
    AU.unlock = go;
  })();
})();
