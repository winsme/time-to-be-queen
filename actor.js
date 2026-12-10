/* ================= 여왕이 되는 시간 — actor.js =================
   활동 장면의 딸 — 2026-12 재작성.
   도형(원·선분)으로 인체를 그리던 절차적 액터를 완전히 버리고,
   게임 일러스트와 같은 2D 셀 애니 화풍으로 그린 "액션 컷" 두 장을
   번갈아 보여 주며 움직인다.

   · 컷 한 벌 = 준비 자세(a) + 임팩트 자세(b)
   · 활동군 20종 × 나이대 2종(10~13세 young / 14~20세 grown)
   · 컷에는 스승·대련 상대·동료·손님·아이들 같은 주변 인물이 함께 있다
   · 컷은 마젠타 배경을 키잉해 투명 WebP 로 저장되어 배경 위에 얹힌다
   · 프레임 교차 + 흔들림/내려치기 모션 + 빛·파티클 오버레이로 살아 움직인다
   ================================================================ */
(function () {
  'use strict';
  var RG = window.RG;
  if (!RG) return;

  /* 활동 id → 컷 그룹 */
  var GROUP_OF = {
    /* 무예 */
    slash: 'sword', martial: 'sword', festDuel: 'sword', fight: 'sword',
    /* 마법 */
    cast: 'magic', magic: 'magic', theology: 'magic', alchemy: 'magic', spell: 'magic',
    /* 학문 */
    study: 'study', poetry: 'study', commerce: 'study', strategy: 'study',
    bookshop: 'study', librarian: 'study', tutor: 'study', scribe: 'study',
    /* 예법·궁정 */
    bow: 'court', etiquette: 'court', kingship: 'court', courtier: 'court',
    court: 'court', audience: 'court', banquet: 'court', guard: 'court',
    /* 미술 */
    paint: 'art', art: 'art',
    /* 무용 */
    waltz: 'dance', dance: 'dance', festBall: 'dance', festBeauty: 'dance',
    /* 생활 */
    farm: 'farm',
    inn: 'service', tavern: 'service', service: 'service', tailor: 'service',
    care: 'care', nursery: 'care', church: 'care',
    smith: 'smith',
    /* 밤일 */
    night: 'night', dealer: 'night', bartender: 'night',
    /* 여행 · 야영 */
    tripOnsen: 'onsen', onsen: 'onsen',
    tripMountain: 'mountain', mountain: 'mountain',
    tripSki: 'ski', ski: 'ski',
    tripBeach: 'beach', beach: 'beach',
    camp: 'camp', adventure: 'adventure',
    /* 전투 */
    battle: 'battle_sword', battleSword: 'battle_sword', battleCast: 'battle_cast',
    battle_sword: 'battle_sword', battle_cast: 'battle_cast',
    /* 휴식 */
    rest: 'rest'
  };

  /* 프레임 길이(ms) — 동작마다 다르게 */
  var BEAT = {
    sword: 460, battle_sword: 380, magic: 620, battle_cast: 560, study: 900,
    court: 780, art: 720, dance: 700, farm: 520, service: 640, care: 760,
    smith: 420, night: 700, onsen: 1100, mountain: 620, ski: 480, beach: 620,
    camp: 1150, adventure: 560, rest: 1400
  };

  /* 컷 위에 얹는 빛/효과 */
  var FXCLS = {
    sword: 'fx-blade', battle_sword: 'fx-blade', smith: 'fx-blade',
    magic: 'fx-arcane', battle_cast: 'fx-arcane',
    art: 'fx-paint', dance: 'fx-petal', night: 'fx-coin',
    onsen: 'fx-steam', camp: 'fx-fire', adventure: 'fx-dust',
    beach: 'fx-wave', ski: 'fx-snow', mountain: 'fx-leaf'
  };

  var FACE = { focus: 'serious', serious: 'serious', calm: 'smile', happy: 'smile', smile: 'smile',
    sweat: 'tired', tired: 'tired', pout: 'pout', shy: 'shy', surprise: 'surprise' };

  var look = { stage: 'child', outfit: 'basic' };
  var instances = [];

  function bandOf(stage) { return stage === 'adult' ? 'grown' : (stage === 'teen' ? 'grown' : 'young'); }
  function src(group, band, frame) { return A('assets/act_' + group + '_' + band + '_' + frame + '.webp'); }
  function faceSrc(stage, expr) {
    var b = stage === 'adult' ? 'adult' : (stage === 'teen' ? 'teen' : 'child');
    return A('assets/face_' + b + '_' + (expr || 'smile') + '.webp');
  }
  function nowMs() { return (typeof Date !== 'undefined' && Date.now) ? Date.now() : new Date().getTime(); }

  var warm = {};
  function preload(url) {
    if (warm[url] || typeof Image === 'undefined') return;
    warm[url] = 1;
    try { var im = new Image(); im.src = url; } catch (e) {}
  }

  function Live(host) {
    this.host = host;            /* 활동 캔버스(또는 그 자리) */
    this.box = null;
    this.imgA = null; this.imgB = null;
    this.fx = null;
    this.group = null; this.band = null;
    this.timer = null; this.running = false; this.frame = 0;
    instances.push(this);
  }
  Live.prototype.build = function () {
    if (this.box) return;
    var parent = this.host && this.host.parentNode;
    if (!parent) return;
    var d = document.createElement('div');
    d.className = 'live-actor';
    d.innerHTML = '<img class="la-img la-b" alt="">' +
      '<img class="la-img la-a" alt="">' +
      '<i class="la-fx"></i>' +
      '<i class="la-streak"></i>';
    parent.appendChild(d);
    this.box = d;
    this.imgA = d.querySelector('.la-a');
    this.imgB = d.querySelector('.la-b');
    this.fx = d.querySelector('.la-fx');
    if (this.host.classList) this.host.classList.add('act-canvas-off');
  };
  Live.prototype.load = function (group, band) {
    if (!this.box) this.build();
    if (!this.imgA) return;
    if (this.group === group && this.band === band) return;
    this.group = group; this.band = band;
    var a = src(group, band, 'a'), b = src(group, band, 'b');
    preload(a); preload(b);
    this.imgA.src = a;
    this.imgB.src = b;
    if (this.box) {
      this.box.setAttribute('data-group', group);
      this.box.setAttribute('data-band', band);
      this.box.className = 'live-actor' + (FXCLS[group] ? ' ' + FXCLS[group] : '');
    }
  };
  Live.prototype.start = function (group, band) {
    var self = this;
    this.build();
    this.load(group, band);
    this.running = true;
    this.frame = 0;
    this.paint(0);
    if (this.timer && typeof clearTimeout === 'function') clearTimeout(this.timer);
    var beat = BEAT[group] || 620;
    var tick = function () {
      if (!self.running) return;
      self.frame = self.frame ? 0 : 1;
      self.paint(self.frame);
      self.timer = (typeof setTimeout === 'function') ? setTimeout(tick, self.frame ? beat : Math.round(beat * 0.8)) : null;
      if (!self.timer) { self.running = false; }
    };
    this.timer = (typeof setTimeout === 'function') ? setTimeout(tick, beat) : null;
  };
  Live.prototype.paint = function (f) {
    if (!this.box) return;
    this.box.classList.toggle('on-b', !!f);
    this.box.classList.toggle('on-a', !f);
    /* 리액션 리셋용 */
    if (this.box.classList && f === 0) {
      this.box.classList.remove('beat-now');
      /* force reflow-free re-add */
    }
    if (this.box.classList && f === 1) {
      this.box.classList.remove('beat-now');
      this.box.classList.add('beat-now');
    }
  };
  Live.prototype.stop = function () {
    this.running = false;
    if (this.timer && typeof clearTimeout === 'function') clearTimeout(this.timer);
    this.timer = null;
    if (this.box && this.box.classList) this.box.classList.remove('beat-now');
  };
  Live.prototype.remove = function () {
    this.stop();
    if (this.box && this.box.parentNode) this.box.parentNode.removeChild(this.box);
    this.box = null;
  };

  function findLive(el) {
    for (var i = 0; i < instances.length; i++) if (instances[i].host === el) return instances[i];
    return null;
  }

  function mount(el) {
    if (!el) return null;
    var lv = findLive(el);
    if (!lv) lv = new Live(el);
    lv.build();
    return lv;
  }

  function play(id, opt) {
    opt = opt || {};
    var group = GROUP_OF[id] || 'study';
    var band = opt.band || bandOf(look.stage);
    var el = opt.el || lastCanvas();
    if (!el) return;
    var lv = mount(el);
    if (!lv) return;
    if (opt.once) {
      /* battle / camp: keep it running but the scene layer owns its own */
    }
    lv.start(group, band);
    return lv;
  }

  var canvasEl = null;
  function lastCanvas() { return canvasEl; }

  window.RG_ACTOR = {
    setLook: function (stage, outfit) {
      if (stage) look.stage = stage;
      if (outfit) look.outfit = outfit;
    },
    look: function () { return { stage: look.stage, outfit: look.outfit }; },
    band: function () { return bandOf(look.stage); },
    face: faceSrc,
    groupOf: function (id) { return GROUP_OF[id] || 'study'; },
    mount: function (el) {
      canvasEl = el;
      if (el && el.classList) el.classList.add('act-canvas-off');
      return mount(el);
    },
    play: function (id) { return play(id); },
    playAt: function (el, id, o) { o = o || {}; o.el = el; return play(id, o); },
    stopAt: function (el) { var lv = findLive(el); if (lv) lv.stop(); },
    stop: function () {
      for (var i = 0; i < instances.length; i++) instances[i].stop();
    },
    clear: function () { for (var i = 0; i < instances.length; i++) instances[i].remove(); instances = []; },
    mood: function (m) {
      var box = document.getElementById('actPortrait');
      if (box && box.dataset) box.dataset.mood = m || 'focus';
    },
    seek: function () { /* frame timing is CSS driven now */ },
    state: function () {
      var i = instances[0];
      return { act: i ? i.group : null, band: i ? i.band : null, running: i ? i.running : false, frame: i ? i.frame : 0 };
    },
    metrics: function () {
      var i = instances[0], box = i && i.box;
      var w = (box && box.clientWidth) || 300, h = (box && box.clientHeight) || 300;
      return { act: i ? i.group : '', hip: h * 0.55, shY: h * 0.4, headY: h * 0.24, k: 1, cw: w, ch: h, ox: 0, oy: 0, feetDevice: h, headTopDevice: h * 0.1 };
    }
  };
})();
