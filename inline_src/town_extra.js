/* ================= 여왕이 되는 시간 — town_extra.js =================
   별빛 왕도 신문 · 성장 그림일기 앨범 · 밤 산책 · 펫 목장/거래소
   ================================================================ */
(function () {
  'use strict';
  function S() { try { return window.RG && RG.S; } catch (e) { return null; } }
  function toast(t) { try { RG.toast(t); } catch (e) {} }
  function sfx(k) { try { window.RG_AUDIO ? RG_AUDIO.sfx(k) : (RG.sfx && RG.sfx[k] && RG.sfx[k]()); } catch (e) {} }
  function esc(x) { try { return RG.esc(x); } catch (e) { return String(x); } }
  function monthKey() { var s = S(); return s ? (s.age + '-' + s.month) : '0-0'; }

  /* ---------------- 그림일기 앨범 ---------------- */
  function album() {
    var s = S(); if (!s) return [];
    if (!Array.isArray(s.album)) s.album = [];
    return s.album;
  }
  function addDiary(ico, title, text) {
    var s = S(); if (!s) return;
    var a = album();
    a.push({ ico: ico, t: title, x: text, age: s.age, month: s.month, at: Date.now() });
    if (a.length > 80) a.shift();
    try { RG.save && RG.save(); } catch (e) {}
  }
  function openAlbum() {
    var a = album();
    var h = '<p class="sheet-note">딸의 시선으로 적어 둔 성장 기록입니다. 이정표마다 한 장씩 쌓입니다.</p>';
    if (!a.length) h += '<p class="sheet-note">아직 기록이 없습니다. 펫을 만나거나 꽃을 수확하면 한 장씩 쌓입니다.</p>';
    h += '<div class="album-list">';
    var THUMB = { '🥚': 'face.hero.smile', '🌷': 'bld.lea2', '🐟': 'bld.temple2', '⛵': 'bld.lighthouse',
      '🏝️': 'bld.lighthouse', '♨️': 'bld.bathhouse', '🔮': 'bld.luna2', '🏡': 'bld.marina', '🐾': 'pet',
      '⚔️': 'cg.dress.boss', '🏆': 'cg.dress.harvest', '🌙': 'bld.inn2', '🌠': 'bld.temple2' };
    a.slice().reverse().forEach(function (e) {
      var th = '';
      try {
        var key = THUMB[e.ico];
        if (key === 'pet' && window.RG_PET && RG_PET.imgUri) th = RG_PET.imgUri(RG_PET.ensure().id, 0) || '';
        else if (key && window.RG_A2) th = RG_A2.uri(key) || '';
      } catch (e2) {}
      h += '<div class="album-card">' + (th ? '<img class="album-thumb" src="' + th + '" alt="">' : '<div class="album-ico">' + e.ico + '</div>') +
        '<div><b>' + esc(e.t) + '</b><i>' + e.age + '세 ' + e.month + '월</i><p>' + esc(e.x) + '</p></div></div>';
    });
    h += '</div>';
    /* 지난 회차 기록으로 이어지는 문 */
    try {
      var past = (window.RG && RG.pastRuns) ? RG.pastRuns() : [];
      if (past.length) h += '<button class="go wide" id="albumPast" style="margin-top:8px">⚜️ 지난 회차 기록 보기 · ' + past.length + '회</button>';
    } catch (e3) {}
    RG.openSheet('📔 성장 그림일기', h);
    var pb = document.getElementById('albumPast');
    if (pb) pb.onclick = function () { try { RG.sheetPastRuns(); } catch (e) {} };
  }

  /* ---------------- 별빛 왕도 신문 ---------------- */
  function buildNews() {
    var s = S(); if (!s) return { head: '별빛 왕도의 평범한 하루', items: [] };
    var arts = [];
    var cleared = Object.keys(s.cleared || {}).length;
    if (cleared) arts.push({ ico: '⚔️', img: 'cg.dress.boss', t: '동굴의 주인이 쓰러졌다', b: '마을 밖 동굴에서 ' + cleared + '곳의 보스가 격파되었습니다. 기사단은 “성문 밖 안전이 한 뼘 넓어졌다”고 전했습니다.' });
    if ((s.rivalWins || 0) > 0) arts.push({ ico: '🏆', img: 'cg.dress.harvest', t: '수확제 무대의 새 별', b: '수확제에서 ' + s.rivalWins + '번의 승리를 거둔 ' + (s.name || '세라') + '. 광장에서는 그녀의 이름이 이미 노래가 되었습니다.' });
    if (window.RG_PET && RG_PET.hasPet && RG_PET.hasPet()) {
      var p = RG_PET.ensure();
      if (p && p.bond >= 66) arts.push({ ico: '💎', img: 'pet', t: '환수가 날개를 폈다', b: '저택의 환수 ' + JW(RG_PET.name(), '이') + ' 각성했습니다. 목격자들은 “밤에도 빛이 났다”고 말합니다.' });
    }
    try { if (window.LIVING && LIVING.newsItems) arts = arts.concat(LIVING.newsItems()); } catch (e0) {}
    var L = (s.village && s.village.life) || {};
    if (L.fish && L.fish.gold) arts.push({ ico: '✨', img: 'bld.temple2', t: '연못의 황금잉어, 잡혔다', b: '연못에서 황금잉어가 낚였습니다. 낚시터에는 구경꾼이 몰렸고, 상인들은 값을 두 배로 부르고 있습니다.' });
    if (L.hikes) arts.push({ ico: '⛰️', img: 'bld.academy2', t: '뒷산 전망대의 아침', b: '이달에도 전망대에 오른 발자국이 남았습니다. 바람이 좋은 날, 마을이 한눈에 보인다고 합니다.' });
    var prod = L.produce || {};
    if (prod.rose || prod.tulip || prod.lily || prod.camellia || prod.searose) arts.push({ ico: '🌹', img: 'bld.lea2', t: '꽃밭이 물들었다', b: '텃밭 한쪽 꽃밭에서 희귀한 꽃이 피었습니다. 신전에서는 제단 장식으로 쓰겠다고 손을 들었습니다.' });
    if (!arts.length) arts.push({ ico: '🌤️', img: 'bld.castle2', t: '평온한 계절', b: '광장의 분수는 오늘도 조용합니다. 상인들은 다음 축제를 기다리고 있습니다.' });
    return { head: arts[0].t, items: arts };
  }
  function openNews() {
    var n = buildNews();
    var h = '<div class="news-sheet"><p class="news-kicker">BYEOLBIT TOWN NEWS · ' + (S() ? (S().age + '세 ' + S().month + '월') : '') + '</p>';
    n.items.forEach(function (a, i) {
      var thumb = '';
      try {
        if (a.img === 'pet' && window.RG_PET && RG_PET.imgUri) thumb = RG_PET.imgUri(RG_PET.ensure().id, 1) || '';
        else if (a.img && window.RG_A2) thumb = RG_A2.uri(a.img) || '';
      } catch (e) {}
      h += '<article class="news-item' + (i === 0 ? ' lead' : '') + '">' +
        (thumb ? '<img class="news-thumb" src="' + thumb + '" alt="">' : '<div class="news-ico">' + a.ico + '</div>') +
        '<div><h4>' + esc(a.t) + '</h4><p>' + esc(a.b) + '</p></div></article>';
    });
    h += '</div>';
    RG.openSheet('📰 별빛 왕도 신문', h);
  }

  /* ---------------- 밤 산책 ---------------- */
  function night() {
    var s = S(); if (!s) return;
    if (!s.village) s.village = {};
    var v = s.village;
    if (!v.night) v.night = { on: false, wishMonth: '' };
    v.night.on = !v.night.on;
    try { RG_VILLAGE && RG_VILLAGE.showTown && RG_VILLAGE.showTown(); } catch (e) {}
    sfx(v.night.on ? 'warp' : 'ok');
    if (v.night.on) {
      toast('🌙 밤 산책 — 반딧불이 광장으로 내려왔습니다');
      addDiary('🌙', '밤의 마을', '낮과 다른 얼굴이었다. 등불이 물 위에 흔들리고, 반딧불이가 손끝을 스쳤다.');
    } else toast('해가 떠올랐습니다');
  }
  function nightOn() { var v = S() && S().village; return !!(v && v.night && v.night.on); }
  function wish() {
    var s = S(); if (!s) return;
    var v = s.village.night = s.village.night || { on: true, wishMonth: '' };
    if (v.wishMonth === monthKey()) { toast('이번 달에는 이미 소원을 빌었습니다'); return; }
    v.wishMonth = monthKey();
    try { RG.applyFx({ sense: 2, stress: -6 }); } catch (e) {}
    sfx('altar');
    addDiary('🌠', '유성우에 소원을', '별이 떨어지는 동안 소원을 빌었다. 말하지 않아도 이루어질 것 같았다.');
    RG.openSheet('🌠 유성우', '<p class="sheet-note">밤하늘을 가로질러 별이 떨어졌습니다. 딸이 두 손을 모으고 오래 눈을 감았습니다.</p>' +
      '<p class="sheet-note">감수성 +2 · 피로 -6</p><div class="sheet-btns"><button class="go" data-tx="close">돌아가기</button></div>');
    bindTx(document.getElementById('sheetBody'));
  }

  /* ---------------- 펫 목장 · 거래소 ---------------- */
  function bondsOf(p) {
    if (!p) return {};
    if (!p.bonds || typeof p.bonds !== 'object') p.bonds = {};
    if (p.id && typeof p.bond === 'number') p.bonds[p.id] = p.bond;
    return p.bonds;
  }
  function openRanch() {
    if (!window.RG_PET) { toast('펫 시스템을 불러오지 못했습니다'); return; }
    var p = RG_PET.ensure();
    var bonds = bondsOf(p);
    var seen = Object.keys(p.seen || {}).filter(function (k) { return RG_PET.PETS[k]; });
    if (p.id && seen.indexOf(p.id) < 0) seen.unshift(p.id);
    var h = '<p class="sheet-note">울타리 안의 모든 친구를 돌볼 수 있습니다. 하루 세 번까지 함께 놀면 유대가 쌓입니다.</p>';
    var careLeft = careAllowance(p);
    h += '<div class="ranch-count"><b>돌봄 ' + (3 - careLeft) + '/3</b><span>' + (careLeft ? '아직 ' + careLeft + '번 더 함께 놀 수 있어요' : '오늘은 충분히 놀았어요') + '</span></div>';
    if (!seen.length) {
      h += '<p class="sheet-note">아직 만난 친구가 없습니다. 알을 부화시키거나 항구·온천에서 인연을 찾아보세요.</p>';
    }
    seen.forEach(function (k) {
      var d = RG_PET.PETS[k];
      var b = bonds[k] || 0;
      var st = RG_PET.stageOf ? RG_PET.stageOf(b) : 0;
      var uri = RG_PET.imgUri(k, st);
      var isMain = (p.id === k);
      h += '<div class="ranch-pet' + (isMain ? ' main' : '') + '">' +
        (uri ? '<img src="' + uri + '" alt="">' : '<div class="rp-ph">' + d.ico + '</div>') +
        '<div class="rp-tx"><b>' + d.ico + ' ' + d.n + (isMain ? ' <i>동행 중</i>' : '') + '</b>' +
        '<span>' + RG_PET.stageName(b) + ' · 유대 ' + b + '/100</span>' +
        '<div class="rp-bar"><i style="width:' + b + '%"></i></div>' +
        '<em>' + d.role + '</em></div>' +
        '<div class="rp-act"><button class="go" data-tx="care:' + k + '">🤲 놀기 +4</button>' +
        '<button class="go alt" data-tx="train:' + k + '">🎾 훈련 +3·20G</button>' +
        (isMain ? '' : '<button class="go alt" data-tx="lead:' + k + '">👣 동행</button>') + '</div></div>';
    });
    h += '<div class="sheet-btns">' +
      '<button class="go alt" data-tx="adopt">🥚 새 알 입양 (600G)</button>' +
      '<button class="go alt" data-tx="market">💱 거래소 열기</button>' +
      '<button class="go alt" data-tx="close">나가기</button></div>';
    RG.openSheet('🐾 펫 목장', h);
    bindTx(document.getElementById('sheetBody'));
  }
  function careAllowance(p) {
    var s = S(); var key = s ? (s.age + '-' + s.month + '-' + (s.slot || 0)) : '0';
    if (p.careDay !== key) { p.careDay = key; p.cares = 0; }
    return Math.max(0, 3 - (p.cares || 0));
  }
  function addBondOf(k, n) {
    var p = RG_PET.ensure();
    var bonds = bondsOf(p);
    bonds[k] = Math.min(100, (bonds[k] || 0) + n);
    if (p.id === k) { p.bond = bonds[k]; }
    return bonds[k];
  }
  function care(k) {
    var p = RG_PET.ensure();
    if (!RG_PET.hasPet()) { toast('먼저 알을 부화시켜 주세요'); return; }
    if (!careAllowance(p)) { toast('오늘은 이미 세 번 함께 놀았습니다'); return; }
    p.cares = (p.cares || 0) + 1;
    var b = addBondOf(k, 4);
    sfx('petPat');
    toast('🤲 함께 놀았다 · ' + (RG_PET.PETS[k] || {}).n + ' 유대 ' + b);
    try { RG.save && RG.save(); } catch (e) {}
    if (p.id === k) { try { RG_PET.refresh(); } catch (e2) {} }
    openRanch();
  }
  function train(k) {
    var s = S(), p = RG_PET.ensure();
    if (!RG_PET.hasPet()) { toast('먼저 알을 부화시켜 주세요'); return; }
    if ((s.gold || 0) < 20) { toast('훈련비 20G가 부족합니다'); return; }
    try { RG.addGold(-20); } catch (e) { s.gold -= 20; }
    var b = addBondOf(k, 3);
    sfx('petSkill'); toast('🎾 훈련했다 · ' + (RG_PET.PETS[k] || {}).n + ' 유대 ' + b);
    try { RG.save && RG.save(); } catch (e2) {}
    if (p.id === k) { try { RG_PET.refresh(); } catch (e3) {} }
    openRanch();
  }
  function lead(k) {
    var p = RG_PET.ensure();
    p.bonds = bondsOf(p);
    p.id = k;
    p.bond = p.bonds[k] || 0;
    p.seen[k] = 1;
    sfx('ok');
    toast('👣 ' + JW((RG_PET.PETS[k] || {}).n, '이') + ' 함께 걷기 시작했습니다');
    try { RG_PET.refresh(); RG.save && RG.save(); } catch (e) {}
    openRanch();
  }
  function market() {
    var s = S(), p = RG_PET.ensure();
    var h = '<p class="sheet-note">거래소는 유대·성장 단계에 따라 값을 매깁니다. <b>동행 중인 주력 펫은 보호</b>되어 팔 수 없고, 알은 시세의 절반입니다.</p>';
    var seen = Object.keys(p.seen || {});
    if (!seen.length) h += '<p class="sheet-note">거래할 만한 친구가 아직 없습니다.</p>';
    seen.forEach(function (k) {
      var d = RG_PET.PETS[k]; if (!d) return;
      var isMain = (p.id === k);
      var price = Math.round(120 + (isMain ? p.bond : 0) * 3 + (isMain ? RG_PET.stageOf(p.bond) * 120 : 0));
      h += '<div class="sheet-row"><div class="sheet-ico">' + d.ico + '</div><div class="sheet-tx"><b>' + d.n + '</b><i>' +
        (isMain ? '동행 중 · 유대 ' + p.bond : '함께 자란 친구') + '</i></div>' +
        (isMain ? '<span class="sheet-tag">보호됨</span>' : '<button class="go" data-tx="sell:' + k + '">' + price + 'G에 보내기</button>') + '</div>';
    });
    h += '<div class="sheet-btns"><button class="go alt" data-tx="ranch">돌아가기</button></div>';
    RG.openSheet('💱 펫 거래소', h);
    bindTx(document.getElementById('sheetBody'));
  }
  function sellPet(k) {
    var p = RG_PET.ensure();
    if (!p || k === p.id) { toast('동행 중인 펫은 보낼 수 없습니다'); return; }
    var price = 260;
    try { RG.addGold(price); } catch (e) { S().gold += price; }
    delete p.seen[k];
    try { RG.save && RG.save(); } catch (e) {}
    sfx('coin');
    toast('💱 ' + price + 'G에 보냈습니다. 좋은 집을 만났기를');
    market();
  }

  function bindTx(box) {
    if (!box) return;
    box.querySelectorAll('[data-tx]').forEach(function (b) {
      b.onclick = function () {
        var a = b.getAttribute('data-tx');
        sfx('click');
        if (a === 'close') { try { RG.closeSheet(); } catch (e) {} return; }
        if (a === 'care') return care();
        if (a === 'train') return train();
        if (a.indexOf('care:') === 0) return care(a.slice(5));
        if (a.indexOf('train:') === 0) return train(a.slice(6));
        if (a.indexOf('lead:') === 0) return lead(a.slice(5));
        if (a === 'adopt') return adopt();
        if (a === 'market') return market();
        if (a === 'ranch') return openRanch();
        if (a.indexOf('sell:') === 0) return sellPet(a.slice(5));
      };
    });
  }

  function css() {
    if (document.getElementById('txCss')) return;
    var st = document.createElement('style');
    st.id = 'txCss';
    st.textContent =
      '.album-list{display:flex;flex-direction:column;gap:8px}' +
      '.album-card{display:flex;gap:10px;padding:10px;border-radius:12px;background:rgba(255,255,255,.62);border:1px solid rgba(140,104,58,.2)}' +
      '.album-card .album-ico{font-size:20px}' +
      '.album-card b{font-size:13px;color:#3d2a16}' +
      '.album-card i{display:block;font-style:normal;font-size:10.5px;color:#8a7660;margin:2px 0 3px}' +
      '.album-card p{margin:0;font-size:12px;line-height:1.55;color:#5a4632}' +
      '.news-sheet{display:flex;flex-direction:column;gap:9px}' +
      '.news-kicker{font-size:10px;letter-spacing:.14em;color:#8a7660;margin:0}' +
      '.news-item{display:flex;gap:9px;padding:10px;border-radius:12px;background:rgba(255,255,255,.62);border:1px solid rgba(140,104,58,.2)}' +
      '.news-item.lead{background:linear-gradient(160deg,rgba(255,236,190,.9),rgba(255,255,255,.7));border-color:rgba(186,140,60,.5)}' +
      '.news-item h4{margin:0 0 3px;font-size:13px;color:#3d2a16}' +
      '.news-item p{margin:0;font-size:12px;line-height:1.55;color:#5a4632}' +
      '.news-item .news-ico{font-size:18px}' +
      '.news-thumb{width:56px;height:56px;border-radius:10px;object-fit:cover;border:1px solid rgba(150,110,60,.35);flex:0 0 auto}' +
      '.album-card .album-thumb{width:54px;height:54px;border-radius:10px;object-fit:cover;border:1px solid rgba(150,110,60,.3);flex:0 0 auto;background:#e8dcc4}' +
      '.ranch-count{display:flex;align-items:center;gap:8px;font-size:11.5px;color:#6d5a44;margin:0 2px 6px}' +
      '.ranch-count b{font-size:12px;color:#3d2a16}' +
      '.ranch-pet{display:flex;align-items:center;gap:9px;padding:9px;border-radius:12px;background:rgba(255,255,255,.66);border:1px solid rgba(140,104,58,.2);margin-bottom:7px}' +
      '.ranch-pet.main{background:linear-gradient(150deg,rgba(255,238,196,.95),rgba(255,255,255,.7));border-color:rgba(186,140,60,.55)}' +
      '.ranch-pet>img,.ranch-pet>.rp-ph{width:58px;height:58px;border-radius:10px;object-fit:contain;background:#efe4cf;flex:0 0 auto;display:flex;align-items:center;justify-content:center;font-size:26px}' +
      '.ranch-pet .rp-tx{flex:1;min-width:0}' +
      '.ranch-pet .rp-tx b{display:block;font-size:12.5px;color:#3d2a16}' +
      '.ranch-pet .rp-tx b i{font-style:normal;font-size:10px;color:#8a6a2a;background:rgba(230,190,110,.35);border-radius:6px;padding:1px 5px;margin-left:4px}' +
      '.ranch-pet .rp-tx span{display:block;font-size:10.5px;color:#7a6650;margin:2px 0 3px}' +
      '.ranch-pet .rp-tx em{display:block;font-style:normal;font-size:10px;color:#9a8668}' +
      '.rp-bar{height:6px;border-radius:3px;background:rgba(120,96,60,.25);overflow:hidden;margin-bottom:3px}' +
      '.rp-bar i{display:block;height:100%;background:linear-gradient(90deg,#ffe2a8,#e8b45f)}' +
      '.ranch-pet .rp-act{display:flex;flex-direction:column;gap:4px;flex:0 0 auto}' +
      '.ranch-pet .rp-act .go{padding:5px 7px;font-size:10px}';
    document.head.appendChild(st);
  }

  window.RG_NEWS = { open: openNews, build: buildNews, head: function () { return buildNews().head; } };
  window.RG_ALBUM = { open: function () { css(); openAlbum(); }, add: addDiary, list: album };
  window.RG_NIGHT = { toggle: night, on: nightOn, wish: wish, openWish: function () { css(); wish(); } };
  window.RG_RANCH = { open: function () { css(); openRanch(); } };
})();
