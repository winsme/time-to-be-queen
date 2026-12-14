/* ================= 여왕이 되는 시간 — sharecard.js =================
   18세 엔딩 「명예의 전당 · 공유 카드」
   - 900×1200 세로 포스터를 Canvas(2배 해상도 = 1800×2400)로 그려
     실제 <img src="data:image/png;base64,…"> 로 화면에 보여 준다.
     → 모바일·카카오 인앱에서 길게 눌러 저장이 되고, 💾 이미지 저장 /
       📤 공유(Web Share) 버튼도 함께 준다.
   - 여는 곳 두 곳: ① 18세 엔딩 화면의 버튼 ② ⚜️ 지난 회차 기록(archive_v1)
   - 카드에 담는 것: 엔딩 등급·칭호 / 딸의 최종 의상 일러스트 / 대표 능력치 /
     아빠 성적표 종합 평가 / 딸이 아빠에게 남기는 한 마디 / 명성·친밀도·소지금·알현
   ================================================================ */
(function () {
  'use strict';
  var RG = window.RG;
  if (!RG) return;

  var W = 900, H = 1200, SC = 2;                       // 카드 좌표계 / 출력 배율
  var FT = '"Hahmlet","Noto Serif KR","Nanum Myeongjo","Noto Serif CJK KR","Apple SD Gothic Neo","Malgun Gothic",serif';
  var FB = '"Pretendard","Hahmlet","Noto Sans KR","Noto Sans CJK KR","Apple SD Gothic Neo","Malgun Gothic",sans-serif';
  var GOLD = '#e8c579', GOLD_2 = '#c69a4a', CREAM = '#f7ecd6';

  var RANKC = {
    SSS: ['#fff6cc', '#e2a93c'], SS: ['#ffeab4', '#cf9a44'], S: ['#ffe0a0', '#c8933e'],
    X: ['#ffb4a4', '#8e2f46'], A: ['#e8f0fa', '#8ea4bd'], B: ['#f2d7b6', '#a97a52'],
    C: ['#dcd5e6', '#8a8198'], D: ['#dcd5e6', '#8a8198']
  };
  var GRADE_C = { S: '#ffd166', A: '#8fe08a', B: '#7fc8ff', C: '#e08a8a' };

  /* ---------------- 작은 도구들 ---------------- */
  function fmt(n) { try { return RG.fmt(n); } catch (e) { return String(Math.round(n || 0)); } }
  function mulberry32(a) {
    return function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      var t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  function circle(ctx, x, y, r) { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); }
  function roundRect(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }
  function diamond(ctx, x, y, r) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(Math.PI / 4); ctx.fillRect(-r, -r, r * 2, r * 2); ctx.restore();
  }
  function setFont(ctx, size, weight, fam) { ctx.font = (weight || 400) + ' ' + size + 'px ' + (fam || FT); }
  function tw(ctx, t) { return ctx.measureText(t).width; }

  /* 글자 사이를 벌려 그린다 (letter-spacing 미지원 웹뷰 대비 직접 구현) */
  function spacedW(ctx, text, sp) {
    var w = 0, i;
    for (i = 0; i < text.length; i++) w += tw(ctx, text.charAt(i));
    return w + sp * Math.max(0, text.length - 1);
  }
  function spacedDraw(ctx, text, cx, y, sp, align) {
    if (window.RG_I18N && RG_I18N.isEn) text = RG_I18N.t(text);
    var total = spacedW(ctx, text, sp);
    var x = align === 'left' ? cx : (align === 'right' ? cx - total : cx - total / 2);
    for (var i = 0; i < text.length; i++) {
      var ch = text.charAt(i);
      ctx.fillText(ch, x, y);
      x += tw(ctx, ch) + sp;
    }
    return total;
  }

  /* 공백 기준 줄바꿈, 한 단어가 폭을 넘으면 글자 단위로 자른다 */
  function wrapText(ctx, text, maxW) {
    if (window.RG_I18N && RG_I18N.isEn && typeof text === 'string') text = RG_I18N.t(text);
    var words = String(text || '').split(/\s+/).filter(Boolean);
    var lines = [], cur = '', i, j;
    for (i = 0; i < words.length; i++) {
      var w = words[i];
      var test = cur ? cur + ' ' + w : w;
      if (tw(ctx, test) <= maxW) { cur = test; continue; }
      if (cur) { lines.push(cur); cur = ''; }
      if (tw(ctx, w) <= maxW) { cur = w; continue; }
      var chunk = '';
      for (j = 0; j < w.length; j++) {
        if (tw(ctx, chunk + w.charAt(j)) <= maxW) chunk += w.charAt(j);
        else { if (chunk) lines.push(chunk); chunk = w.charAt(j); }
      }
      cur = chunk;
    }
    if (cur) lines.push(cur);
    return lines;
  }
  function clipLines(ctx, lines, maxLines, maxW) {
    if (lines.length <= maxLines) return lines;
    var out = lines.slice(0, maxLines);
    var last = out[maxLines - 1];
    while (last.length > 1 && tw(ctx, last + '…') > maxW) last = last.slice(0, -1);
    out[maxLines - 1] = last + '…';
    return out;
  }
  function fitWrap(ctx, text, maxW, maxLines, size, minSize, weight, fam) {
    var s = size, lines = [];
    for (; s >= minSize; s--) {
      setFont(ctx, s, weight, fam);
      lines = wrapText(ctx, text, maxW);
      if (lines.length <= maxLines) return { size: s, lines: lines };
    }
    setFont(ctx, minSize, weight, fam);
    return { size: minSize, lines: clipLines(ctx, wrapText(ctx, text, maxW), maxLines, maxW) };
  }
  /* 한 줄 폭에 맞춰 글자 크기를 줄인다 */
  function fitSize(ctx, text, maxW, size, minSize, weight, fam) {
    for (var s = size; s > minSize; s--) {
      setFont(ctx, s, weight, fam);
      if (tw(ctx, text) <= maxW) return s;
    }
    return minSize;
  }

  /* ---------------- 데이터 ---------------- */
  function byId(id) {
    var list = RG.ENDINGS || [];
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return null;
  }
  function outfitName(o) {
    try { var m = RG.OUTFIT_NAMES || {}; return m[o] || ''; } catch (e) { return ''; }
  }
  function reportNow() {
    try {
      var d = window.LIVING && LIVING.reportData ? LIVING.reportData() : null;
      if (!d || !d.rows) return null;
      return {
        months: d.months,
        play: Math.round(d.play), talk: Math.round(d.talk), learn: Math.round(d.learn),
        rows: d.rows.map(function (r) { return { k: r.k, v: Math.round(r.v * 100) / 100, g: r.g, unit: r.unit }; })
      };
    } catch (e) { return null; }
  }
  /* 지금 살아 있는 18세 기록 → 카드 데이터 */
  function snapshot() {
    var s = RG.S; if (!s) return null;
    var e = byId(s.endId) || {};
    var ts = null; try { ts = RG.titleState ? RG.titleState() : null; } catch (e1) { ts = null; }
    var q = ''; try { q = window.LIVING && LIVING.cardQuote ? LIVING.cardQuote() : ''; } catch (e2) { q = ''; }
    var outfit = 'basic';
    try { outfit = RG.outfitOf ? RG.outfitOf() : 'basic'; } catch (e3) { outfit = 'basic'; }
    /* 시작 복장은 13세부터 다른 옷으로 그려지므로, 카드에 적는 이름도 실제 그림과 맞춘다 */
    var stage = RG.stageOf ? RG.stageOf(s.age || 18) : 'late';
    if (outfit.indexOf('start_') === 0 && stage !== 'child') {
      outfit = { start_noble: 'dress', start_knight: 'knight', start_mage: 'suit', start_merchant: 'basic', start_drifter: 'cloak' }[outfit] || 'basic';
    }
    var st = s.st || {};
    return {
      v: 1, at: Date.now(),
      name: s.name || '세라', age: s.age || 18,
      id: s.endId || e.id || '', title: e.title || '이름 없는 나날', rank: e.rank || 'C',
      outfit: outfit, outfitName: outfitName(outfit),
      stage: stage,
      st: { hp: st.hp || 0, str: st.str || 0, int: st.int || 0, grace: st.grace || 0, charm: st.charm || 0,
        moral: st.moral || 0, faith: st.faith || 0, art: st.art || 0, sense: st.sense || 0 },
      fame: Math.round(s.fame || 0), aff: Math.round(s.aff || 0), gold: Math.round(s.gold || 0),
      audienceLv: s.audienceLv || 0,
      titleName: ts && ts.current ? ts.current.n : '',
      achv: ts && typeof ts.count === 'number' ? ts.count : 0,
      report: reportNow(), quote: q
    };
  }
  /* archive_v1 항목 → 카드 데이터 (예전 회차는 남은 값만으로) */
  function fromEntry(a) {
    if (!a) return null;
    if (a.card && a.card.v) {
      var c = a.card;
      return {
        v: 1, at: a.at || c.at || 0, name: c.name || a.name || '세라', age: c.age || 18,
        id: c.id || a.id, title: c.title || a.title || '결말', rank: c.rank || a.rank || 'C',
        outfit: c.outfit || 'basic', outfitName: c.outfitName || outfitName(c.outfit || 'basic'),
        stage: c.stage || 'late', st: c.st || a.st || {},
        fame: c.fame != null ? c.fame : (a.fame || 0), aff: c.aff != null ? c.aff : (a.aff || 0),
        gold: c.gold != null ? c.gold : (a.gold || 0), audienceLv: c.audienceLv || 0,
        titleName: c.titleName || '', achv: c.achv || 0,
        report: c.report || null, quote: c.quote || '', legacy: true
      };
    }
    var e = byId(a.id) || {};
    return {
      v: 1, at: a.at || 0, name: a.name || '세라', age: 18,
      id: a.id, title: a.title || e.title || '결말', rank: a.rank || e.rank || 'C',
      outfit: 'basic', outfitName: outfitName('basic'), stage: 'late', st: a.st || {},
      fame: a.fame || 0, aff: a.aff || 0, gold: a.gold || 0, audienceLv: 0,
      titleName: '', achv: 0, report: null, quote: '', legacy: true
    };
  }

  /* ---------------- 그림 ---------------- */
  function goldGrad(ctx, x0, y0, x1, y1) {
    var g = ctx.createLinearGradient(x0, y0, x1, y1);
    g.addColorStop(0, '#f6dd9c'); g.addColorStop(.45, GOLD); g.addColorStop(1, GOLD_2);
    return g;
  }
  function record(L, kind, x, y, w, h, t) {
    L.items.push({ k: kind, x: Math.round(x), y: Math.round(y), w: Math.round(w), h: Math.round(h), t: String(t || '').slice(0, 44) });
  }
  /* 텍스트 한 줄 — 그린 실제 상자를 L 에 남긴다 */
  function drawText(ctx, L, text, cx, y, o) {
    o = o || {};
    if (window.RG_I18N && RG_I18N.isEn && typeof text === 'string') text = RG_I18N.t(text);
    var size = o.size || 24, weight = o.weight || 400, fam = o.fam || FT;
    setFont(ctx, size, weight, fam);
    var w = o.sp ? spacedW(ctx, text, o.sp) : tw(ctx, text);
    var align = o.align || 'center';
    var x = align === 'center' ? cx - w / 2 : (align === 'right' ? cx - w : cx);
    var m = ctx.measureText(text);
    var asc = m.actualBoundingBoxAscent || size * 0.78, desc = m.actualBoundingBoxDescent || size * 0.22;
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    if (o.grad) ctx.fillStyle = o.grad;
    else ctx.fillStyle = o.color || CREAM;
    if (o.shadow) { ctx.shadowColor = o.shadow; ctx.shadowBlur = o.blur || 12; ctx.shadowOffsetY = o.offY || 0; }
    if (o.alpha != null) ctx.globalAlpha = o.alpha;
    if (o.sp) {
      ctx.textAlign = 'left';
      spacedDraw(ctx, text, align === 'center' ? (cx - w / 2) : (align === 'right' ? (cx - w) : cx), y, o.sp, 'left');
    } else {
      ctx.textAlign = align === 'center' ? 'center' : (align === 'right' ? 'right' : 'left');
      ctx.fillText(text, cx, y);
    }
    ctx.restore();
    record(L, 'text', x, y - asc, w, Math.max(size * 0.5, asc + desc), text);
    return { x: x, y: y - asc, w: w, h: asc + desc, size: size };
  }

  function drawBg(ctx) {
    var g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#221540'); g.addColorStop(.35, '#180f2b');
    g.addColorStop(.72, '#100a1e'); g.addColorStop(1, '#0a0614');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);

    var r1 = ctx.createRadialGradient(450, 200, 20, 450, 200, 640);
    r1.addColorStop(0, 'rgba(128,92,200,.34)'); r1.addColorStop(.5, 'rgba(88,60,144,.15)'); r1.addColorStop(1, 'rgba(20,12,34,0)');
    ctx.fillStyle = r1; ctx.fillRect(0, 0, W, H);

    var r3 = ctx.createRadialGradient(450, 1000, 40, 450, 1000, 540);
    r3.addColorStop(0, 'rgba(96,64,150,.20)'); r3.addColorStop(1, 'rgba(20,12,34,0)');
    ctx.fillStyle = r3; ctx.fillRect(0, 0, W, H);

    /* 별밭 — 위쪽은 촘촘하게, 기록이 오는 아래쪽은 성기게 */
    var rnd = mulberry32(0x51ea9c);
    var i, x, y, r, a;
    for (i = 0; i < 200; i++) {
      x = rnd() * W; y = Math.pow(rnd(), 1.5) * 1020;
      r = rnd() * 1.2 + 0.25; a = rnd() * 0.5 + 0.07;
      ctx.globalAlpha = a * (1 - y / 1600);
      ctx.fillStyle = i % 9 === 0 ? '#ffe6b0' : '#ffffff';
      circle(ctx, x, y, r); ctx.fill();
    }
    ctx.globalAlpha = 1;

    /* 네 갈래 반짝임 */
    var sp = [[136, 190, 8], [768, 268, 6], [214, 486, 5.5], [700, 636, 7], [612, 210, 4.5], [318, 700, 5.5], [180, 636, 4.5]];
    sp.forEach(function (s) {
      ctx.save();
      ctx.translate(s[0], s[1]);
      ctx.globalAlpha = 0.45;
      var gg = ctx.createRadialGradient(0, 0, 0, 0, 0, s[2] * 3);
      gg.addColorStop(0, 'rgba(255,236,190,.85)'); gg.addColorStop(1, 'rgba(255,236,190,0)');
      ctx.fillStyle = gg;
      circle(ctx, 0, 0, s[2] * 3); ctx.fill();
      ctx.fillStyle = 'rgba(255,246,214,.9)';
      ctx.beginPath();
      ctx.moveTo(0, -s[2]); ctx.quadraticCurveTo(s[2] * 0.18, -s[2] * 0.18, s[2], 0);
      ctx.quadraticCurveTo(s[2] * 0.18, s[2] * 0.18, 0, s[2]);
      ctx.quadraticCurveTo(-s[2] * 0.18, s[2] * 0.18, -s[2], 0);
      ctx.quadraticCurveTo(-s[2] * 0.18, -s[2] * 0.18, 0, -s[2]);
      ctx.fill();
      ctx.restore();
    });
    ctx.globalAlpha = 1;

    /* 가장자리 비네트 */
    var v = ctx.createRadialGradient(450, 560, 340, 450, 560, 790);
    v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.52)');
    ctx.fillStyle = v; ctx.fillRect(0, 0, W, H);
  }

  function cornerFlourish(ctx, x, y, sx, sy) {
    ctx.save();
    ctx.translate(x, y); ctx.scale(sx, sy);
    ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(232,197,121,.8)'; ctx.lineWidth = 1.7;
    ctx.beginPath(); ctx.moveTo(1, 62); ctx.lineTo(1, 20); ctx.quadraticCurveTo(1, 1, 20, 1); ctx.lineTo(62, 1); ctx.stroke();
    ctx.strokeStyle = 'rgba(232,197,121,.36)'; ctx.lineWidth = 0.9;
    ctx.beginPath(); ctx.moveTo(1, 44); ctx.lineTo(1, 15); ctx.quadraticCurveTo(1, 1, 15, 1); ctx.lineTo(44, 1); ctx.stroke();
    ctx.fillStyle = 'rgba(246,221,156,.9)';
    diamond(ctx, 26, 26, 4.2);
    ctx.globalAlpha = .55;
    circle(ctx, 44, 6, 1.6); ctx.fill();
    circle(ctx, 6, 44, 1.6); ctx.fill();
    ctx.restore();
  }

  function drawFrame(ctx) {
    var pad = 20;
    ctx.save();
    ctx.lineWidth = 2.6; ctx.strokeStyle = goldGrad(ctx, pad, pad, W - pad, H - pad);
    roundRect(ctx, pad, pad, W - pad * 2, H - pad * 2, 20); ctx.stroke();
    ctx.lineWidth = 1; ctx.strokeStyle = 'rgba(232,197,121,.24)';
    roundRect(ctx, pad + 9, pad + 9, W - (pad + 9) * 2, H - (pad + 9) * 2, 14); ctx.stroke();
    cornerFlourish(ctx, pad + 9, pad + 9, 1, 1);
    cornerFlourish(ctx, W - pad - 9, pad + 9, -1, 1);
    cornerFlourish(ctx, pad + 9, H - pad - 9, 1, -1);
    cornerFlourish(ctx, W - pad - 9, H - pad - 9, -1, -1);
    ctx.restore();
  }

  function drawCrest(ctx, cx, y) {
    ctx.save();
    ctx.translate(cx, y);
    ctx.strokeStyle = 'rgba(232,197,121,.7)'; ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(-15, 5); ctx.lineTo(-12, -6); ctx.lineTo(-5, 0); ctx.lineTo(0, -9);
    ctx.lineTo(5, 0); ctx.lineTo(12, -6); ctx.lineTo(15, 5);
    ctx.closePath(); ctx.stroke();
    ctx.fillStyle = 'rgba(246,221,156,.6)';
    circle(ctx, 0, -12, 1.5); ctx.fill();
    ctx.restore();
  }

  function drawRankBadge(ctx, L, rank, cx, cy) {
    var col = RANKC[rank] || RANKC.C;
    var R = 52;
    ctx.save();
    ctx.shadowColor = col[1]; ctx.shadowBlur = 26;
    var rg = ctx.createRadialGradient(cx, cy - 14, 4, cx, cy, R);
    rg.addColorStop(0, '#42305f'); rg.addColorStop(.65, '#241937'); rg.addColorStop(1, '#150e22');
    circle(ctx, cx, cy, R); ctx.fillStyle = rg; ctx.fill();
    ctx.restore();

    var lg = ctx.createLinearGradient(cx - R, cy - R, cx + R, cy + R);
    lg.addColorStop(0, col[0]); lg.addColorStop(.5, col[1]); lg.addColorStop(1, col[0]);
    ctx.lineWidth = 2.4; ctx.strokeStyle = lg; circle(ctx, cx, cy, R); ctx.stroke();
    ctx.lineWidth = 0.9; ctx.strokeStyle = 'rgba(255,255,255,.13)'; circle(ctx, cx, cy, R - 7); ctx.stroke();

    /* 좌우 작은 다이아몬드 장식 */
    ctx.fillStyle = 'rgba(246,221,156,.75)';
    diamond(ctx, cx - R - 20, cy, 3);
    diamond(ctx, cx + R + 20, cy, 3);
    ctx.strokeStyle = 'rgba(232,197,121,.4)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(cx - R - 15, cy); ctx.lineTo(cx - R - 4, cy); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx + R + 4, cy); ctx.lineTo(cx + R + 15, cy); ctx.stroke();

    setFont(ctx, 8.5, 600, FB);
    ctx.fillStyle = 'rgba(232,197,121,.78)'; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    spacedDraw(ctx, 'RANK', cx, cy - 22, 2.2, 'center');

    var size = rank.length >= 3 ? 27 : (rank.length === 2 ? 36 : 42);
    setFont(ctx, size, 700, FT);
    var g2 = ctx.createLinearGradient(0, cy - size, 0, cy + 14);
    g2.addColorStop(0, col[0]); g2.addColorStop(1, col[1]);
    ctx.save();
    ctx.textAlign = 'center';
    ctx.shadowColor = col[1]; ctx.shadowBlur = 14;
    ctx.fillStyle = g2;
    ctx.fillText(rank, cx, cy + 8 + size * 0.22);
    ctx.restore();
    var mw = tw(ctx, rank);
    record(L, 'text', cx - mw / 2, cy + 8 + size * 0.22 - size * 0.78, mw, size, 'RANK ' + rank);
  }

  function drawHeader(ctx, L, p) {
    /* 표제 */
    setFont(ctx, 21, 600, FT);
    var ttl = (window.RG_I18N && RG_I18N.isEn) ? RG_I18N.t('여왕이 되는 시간') : '여왕이 되는 시간';
    var kw = spacedW(ctx, ttl, 8);
    ctx.fillStyle = 'rgba(232,197,121,.9)';
    spacedDraw(ctx, ttl, 450, 62, 8, 'center');
    record(L, 'text', 450 - kw / 2, 62 - 17, kw, 21, '여왕이 되는 시간');
    var gapL = 450 - kw / 2 - 24, gapR = 450 + kw / 2 + 24;
    ctx.strokeStyle = 'rgba(232,197,121,.38)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(124, 55); ctx.lineTo(gapL, 55); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(gapR, 55); ctx.lineTo(W - 124, 55); ctx.stroke();
    ctx.fillStyle = 'rgba(246,221,156,.8)';
    diamond(ctx, 124, 55, 2.6); diamond(ctx, W - 124, 55, 2.6);

    drawCrest(ctx, 450, 96);
    drawRankBadge(ctx, L, p.rank || 'C', 450, 168);

    /* 엔딩 이름 */
    var ts = fitSize(ctx, p.title || '결말', 690, 52, 32, 700, FT);
    var tg = ctx.createLinearGradient(0, 276 - ts, 0, 276 + 16);
    tg.addColorStop(0, '#fff9e6'); tg.addColorStop(.48, '#ffe6ae'); tg.addColorStop(1, '#d3a75c');
    drawText(ctx, L, p.title || '결말', 450, 278, { size: ts, weight: 700, grad: tg, shadow: 'rgba(255,196,104,.34)', blur: 22, offY: 2, sp: 3.4 });

    /* 칭호 · 나이 */
    var sub = p.titleName ? ('「' + p.titleName + '」 · 18세') : '18세 · 마지막 날';
    drawText(ctx, L, sub, 450, 313, { size: 20, weight: 500, color: 'rgba(207,189,158,.95)', sp: 1.4 });
  }

  function archPath(ctx, x0, x1, top, bot) {
    var r = (x1 - x0) / 2, cx = (x0 + x1) / 2, sy = top + r;
    ctx.beginPath();
    ctx.moveTo(x0, bot);
    ctx.lineTo(x0, sy);
    ctx.arc(cx, sy, r, Math.PI, 0, false);
    ctx.lineTo(x1, bot);
    ctx.closePath();
  }

  function drawFigure(ctx, L, p, img) {
    var x0 = 282, x1 = 618, top = 330, bot = 768;
    var cx = (x0 + x1) / 2;
    var r = (x1 - x0) / 2;

    /* 받침 */
    ctx.strokeStyle = 'rgba(232,197,121,.5)'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(x0 - 26, bot + 8); ctx.lineTo(x1 + 26, bot + 8); ctx.stroke();
    ctx.strokeStyle = 'rgba(232,197,121,.22)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(x0 - 10, bot + 14); ctx.lineTo(x1 + 10, bot + 14); ctx.stroke();

    /* 아치 안쪽 */
    ctx.save();
    archPath(ctx, x0, x1, top, bot);
    ctx.clip();
    var ig = ctx.createRadialGradient(cx, top + r + 54, 10, cx, top + r + 54, r * 1.7);
    ig.addColorStop(0, 'rgba(78,56,116,.92)'); ig.addColorStop(.48, 'rgba(42,30,66,.93)'); ig.addColorStop(1, 'rgba(17,10,28,.97)');
    ctx.fillStyle = ig; ctx.fillRect(x0, top, x1 - x0, bot - top);

    var rnd = mulberry32(0xc0ffee);
    for (var i = 0; i < 40; i++) {
      var sx = x0 + rnd() * (x1 - x0), sy = top + 26 + rnd() * (bot - top - 34);
      ctx.globalAlpha = rnd() * 0.45 + 0.1; ctx.fillStyle = '#ffe9c0';
      circle(ctx, sx, sy, rnd() * 1.2 + 0.3); ctx.fill();
    }
    ctx.globalAlpha = 1;
    var halo = ctx.createRadialGradient(cx, top + r + 70, 6, cx, top + r + 70, 190);
    halo.addColorStop(0, 'rgba(255,231,180,.40)'); halo.addColorStop(.40, 'rgba(242,194,116,.15)'); halo.addColorStop(1, 'rgba(240,190,110,0)');
    ctx.fillStyle = halo; ctx.fillRect(x0, top, x1 - x0, bot - top);

    /* 일러스트 — 비율 유지(contain), 발끝을 받침에 붙인다 */
    if (img && img.naturalWidth) {
      var boxW = x1 - x0 - 12, boxH = bot - top - 12;
      var sc = Math.min(boxW / img.naturalWidth, boxH / img.naturalHeight);
      var dw = img.naturalWidth * sc, dh = img.naturalHeight * sc;
      var dx = cx - dw / 2, dy = bot - 6 - dh;
      var sh = ctx.createRadialGradient(cx, bot - 4, 4, cx, bot - 4, dw * 0.52);
      sh.addColorStop(0, 'rgba(0,0,0,.5)'); sh.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = sh;
      ctx.beginPath(); ctx.ellipse(cx, bot - 2, dw * 0.5, 14, 0, 0, Math.PI * 2); ctx.fill();
      ctx.save();
      ctx.shadowColor = 'rgba(255,226,170,.55)'; ctx.shadowBlur = 34;
      ctx.drawImage(img, dx, dy, dw, dh);
      ctx.restore();
      record(L, 'img', dx, dy, dw, dh, '딸 일러스트');
    } else {
      ctx.strokeStyle = 'rgba(232,197,121,.4)'; ctx.lineWidth = 2;
      circle(ctx, cx, top + 150, 44); ctx.stroke();
      record(L, 'img', cx - 80, top + 100, 160, bot - top - 120, '일러스트 없음');
    }
    /* 아치 가장자리를 살짝 어둡게 */
    var edge = ctx.createRadialGradient(cx, top + r + 90, r * 0.55, cx, top + r + 90, r * 1.25);
    edge.addColorStop(0, 'rgba(0,0,0,0)'); edge.addColorStop(1, 'rgba(0,0,0,.4)');
    ctx.fillStyle = edge; ctx.fillRect(x0, top, x1 - x0, bot - top);
    ctx.restore();

    /* 아치 테두리 */
    ctx.lineWidth = 2.2; ctx.strokeStyle = goldGrad(ctx, x0, top, x1, bot);
    archPath(ctx, x0, x1, top, bot); ctx.stroke();
    ctx.lineWidth = 1; ctx.strokeStyle = 'rgba(255,232,180,.20)';
    archPath(ctx, x0 + 8, x1 - 8, top - 8, bot); ctx.stroke();
    ctx.fillStyle = 'rgba(246,221,156,.95)';
    diamond(ctx, cx, top - 7, 4);
  }

  /* 인물 아치 좌우의 가는 세로 장식선 — 포스터 여백을 잡아 준다 */
  function drawSideRules(ctx) {
    ctx.save();
    [196, 704].forEach(function (x) {
      var g = ctx.createLinearGradient(0, 360, 0, 740);
      g.addColorStop(0, 'rgba(232,197,121,0)');
      g.addColorStop(.18, 'rgba(232,197,121,.22)');
      g.addColorStop(.82, 'rgba(232,197,121,.22)');
      g.addColorStop(1, 'rgba(232,197,121,0)');
      ctx.strokeStyle = g; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(x, 360); ctx.lineTo(x, 740); ctx.stroke();
      ctx.fillStyle = 'rgba(246,221,156,.5)';
      diamond(ctx, x, 552, 2.4);
    });
    ctx.restore();
  }

  function drawName(ctx, L, p) {
    var name = p.name || '세라';
    var size = fitSize(ctx, name, 400, 38, 24, 700, FT);
    setFont(ctx, size, 700, FT);
    var w = tw(ctx, name);
    drawText(ctx, L, name, 450, 812, { size: size, weight: 700, color: CREAM, shadow: 'rgba(0,0,0,.55)', blur: 10, offY: 1, sp: 0.4 });
    var y = 812 - size * 0.33;
    ctx.strokeStyle = 'rgba(232,197,121,.45)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(450 - w / 2 - 84, y); ctx.lineTo(450 - w / 2 - 30, y); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(450 + w / 2 + 30, y); ctx.lineTo(450 + w / 2 + 84, y); ctx.stroke();
    ctx.fillStyle = 'rgba(246,221,156,.85)';
    diamond(ctx, 450 - w / 2 - 22, y, 2.6);
    diamond(ctx, 450 + w / 2 + 22, y, 2.6);

    if (p.outfitName) {
      drawText(ctx, L, p.outfitName, 450, 840, { size: 18, weight: 400, color: 'rgba(203,185,152,.95)', sp: 0.8 });
    }
  }

  function statRow(ctx, L, p) {
    var st = p.st || {};
    var keys = ['hp', 'str', 'int', 'grace', 'charm', 'moral', 'faith', 'art', 'sense'];
    var list = keys.map(function (k) { return { k: k, v: Math.round(st[k] || 0) }; })
      .sort(function (a, b) { return b.v - a.v; }).slice(0, 3);
    var top = list[0] ? list[0].v : 100;
    var scale = Math.max(100, Math.ceil(top / 50) * 50);
    var cw = 208, gap = 24, x0 = (W - (cw * 3 + gap * 2)) / 2;
    list.forEach(function (it, i) {
      var x = x0 + i * (cw + gap), y = 866;
      var label = '';
      try { label = (RG.LABEL && RG.LABEL[it.k]) || it.k; } catch (e) { label = it.k; }
      drawText(ctx, L, label, x, y, { size: 16, weight: 500, color: 'rgba(205,187,156,.92)', align: 'left' });
      drawText(ctx, L, String(it.v), x + cw, y, { size: 17, weight: 700, color: '#f3dfae', align: 'right' });
      ctx.fillStyle = 'rgba(255,255,255,.10)';
      roundRect(ctx, x, y + 8, cw, 6, 3); ctx.fill();
      var pct = Math.max(0.04, Math.min(1, it.v / scale));
      var fg = ctx.createLinearGradient(x, 0, x + cw, 0);
      fg.addColorStop(0, '#c9a25e'); fg.addColorStop(1, '#f9e4b0');
      ctx.fillStyle = fg;
      roundRect(ctx, x, y + 8, cw * pct, 6, 3); ctx.fill();
      record(L, 'bar', x, y + 8, cw, 6, label + ' ' + it.v);
    });
  }

  function iconStar(ctx, x, y, r) {
    ctx.beginPath();
    for (var i = 0; i < 10; i++) {
      var a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.44 : r;
      var px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
  }
  function iconHeart(ctx, x, y, r) {
    ctx.beginPath();
    ctx.moveTo(x, y + r * 0.8);
    ctx.bezierCurveTo(x - r * 1.3, y - r * 0.15, x - r * 0.5, y - r * 1.0, x, y - r * 0.32);
    ctx.bezierCurveTo(x + r * 0.5, y - r * 1.0, x + r * 1.3, y - r * 0.15, x, y + r * 0.8);
    ctx.closePath();
  }
  function iconCoin(ctx, x, y, r) {
    circle(ctx, x, y, r); ctx.stroke();
    ctx.save(); ctx.fillStyle = ctx.strokeStyle;
    circle(ctx, x, y, r * 0.28); ctx.fill();
    ctx.restore();
  }
  function iconCrown(ctx, x, y, r) {
    ctx.beginPath();
    ctx.moveTo(x - r, y + r * 0.18); ctx.lineTo(x - r * 0.9, y - r * 0.55);
    ctx.lineTo(x - r * 0.42, y - r * 0.02); ctx.lineTo(x, y - r * 0.78);
    ctx.lineTo(x + r * 0.42, y - r * 0.02); ctx.lineTo(x + r * 0.9, y - r * 0.55);
    ctx.lineTo(x + r, y + r * 0.18);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(x - r * 0.95, y + r * 0.42, r * 1.9, r * 0.34);
  }

  /* 명성 · 친밀도 · 소지금 · 알현 — 한 줄로 가운데 정렬 */
  function drawChips(ctx, L, p) {
    var items = [
      { ic: iconStar, t: '명성', v: fmt(p.fame || 0) },
      { ic: iconHeart, t: '친밀도', v: String(p.aff || 0) },
      { ic: iconCoin, t: '소지금', v: fmt(p.gold || 0) + ' G' },
      { ic: iconCrown, t: '알현', v: (p.audienceLv || 0) + '단계' }
    ];
    var parts = [], total = 0, i;
    for (i = 0; i < items.length; i++) {
      setFont(ctx, 15.5, 500, FB); var lw = tw(ctx, items[i].t);
      setFont(ctx, 17, 700, FT); var vw = tw(ctx, items[i].v);
      parts.push({ w: 18 + 5 + lw + 5 + vw, lw: lw, vw: vw });
      total += parts[i].w;
    }
    var sep = 15;
    total += sep * (items.length - 1) * 2;
    var x = 450 - total / 2, y = 914;
    for (i = 0; i < items.length; i++) {
      var it = items[i], pt = parts[i];
      ctx.save();
      ctx.strokeStyle = 'rgba(232,197,121,.9)'; ctx.lineWidth = 1.6;
      ctx.lineJoin = 'round';
      it.ic(ctx, x + 9, y - 5, 7);
      ctx.stroke();
      ctx.restore();
      drawText(ctx, L, it.t, x + 18 + 5, y, { size: 15.5, weight: 500, color: 'rgba(203,184,151,.95)', fam: FB, align: 'left' });
      drawText(ctx, L, it.v, x + 18 + 5 + pt.lw + 5, y, { size: 17, weight: 700, color: '#f5e3b6', align: 'left' });
      x += pt.w;
      if (i < items.length - 1) {
        ctx.fillStyle = 'rgba(232,197,121,.6)';
        circle(ctx, x + sep, y - 5, 2.1); ctx.fill();
        x += sep * 2;
      }
    }
  }

  function overallOf(p) {
    var rows = p.report && p.report.rows;
    if (!rows || !rows.length) return null;
    var w = { S: 4, A: 3, B: 2, C: 1 }, sum = 0;
    rows.forEach(function (r) { sum += (w[r.g] || 2); });
    var avg = sum / rows.length;
    var g = avg >= 3.45 ? 'S' : avg >= 2.55 ? 'A' : avg >= 1.65 ? 'B' : 'C';
    var ph = { S: '최고의 아빠', A: '든든한 아빠', B: '서툴지만 따뜻한 아빠', C: '바빴던 아빠' }[g];
    return { g: g, phrase: ph };
  }

  function drawReport(ctx, L, p) {
    var x = 62, y = 942, w = W - 124, h = 106;
    var g = ctx.createLinearGradient(0, y, 0, y + h);
    g.addColorStop(0, 'rgba(48,33,70,.90)'); g.addColorStop(1, 'rgba(24,16,38,.94)');
    ctx.fillStyle = g; roundRect(ctx, x, y, w, h, 14); ctx.fill();
    ctx.lineWidth = 1.3; ctx.strokeStyle = 'rgba(201,162,83,.50)'; ctx.stroke();
    ctx.strokeStyle = 'rgba(255,232,180,.14)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(x + 20, y + 1.2); ctx.lineTo(x + w - 20, y + 1.2); ctx.stroke();

    var ov = overallOf(p);
    drawText(ctx, L, '아빠 성적표', x + 28, y + 32, { size: 21, weight: 600, color: 'rgba(232,197,121,.95)', align: 'left', sp: 1.6 });

    if (ov) {
      var gx = x + w - 28;
      setFont(ctx, 27, 700, FT);
      var gw = tw(ctx, ov.g);
      ctx.save();
      ctx.textAlign = 'right'; ctx.textBaseline = 'alphabetic';
      ctx.fillStyle = GRADE_C[ov.g] || CREAM;
      ctx.shadowColor = GRADE_C[ov.g] || '#fff'; ctx.shadowBlur = 12;
      ctx.fillText(ov.g, gx, y + 34);
      ctx.restore();
      record(L, 'text', gx - gw, y + 34 - 27 * 0.76, gw, 27, '종합 ' + ov.g);
      drawText(ctx, L, '종합 평가', gx - gw - 9, y + 32, { size: 15.5, weight: 600, color: 'rgba(232,197,121,.8)', align: 'right' });
    } else {
      drawText(ctx, L, '지난 회차 · 남은 기록', x + w - 28, y + 32, { size: 15.5, weight: 500, color: 'rgba(203,184,151,.9)', align: 'right' });
    }

    var rows = (p.report && p.report.rows) || [];
    if (rows.length) {
      var cw = (w - 56) / 5;
      rows.slice(0, 5).forEach(function (r, i) {
        var cx = x + 28 + i * cw;
        if (i > 0) {
          ctx.strokeStyle = 'rgba(232,197,121,.20)'; ctx.lineWidth = 1;
          ctx.beginPath(); ctx.moveTo(cx - 10, y + 56); ctx.lineTo(cx - 10, y + 90); ctx.stroke();
        }
        /* 영문 라벨은 한글보다 길어 등급 글자와 겹친다 — 칸에 맞게 줄이고, 그래도 넘치면 말줄임 */
        var lab = r.k, avail = cw - 34, lsz = 15;
        setFont(ctx, lsz, 500, FB);
        while (lsz > 10.5 && tw(ctx, lab) > avail) { lsz -= 0.5; setFont(ctx, lsz, 500, FB); }
        if (tw(ctx, lab) > avail) {
          while (lab.length > 2 && tw(ctx, lab + '…') > avail) lab = lab.slice(0, -1);
          lab += '…';
        }
        drawText(ctx, L, lab, cx, y + 76, { size: lsz, weight: 500, color: 'rgba(203,184,151,.95)', align: 'left' });
        drawText(ctx, L, r.g, cx + cw - 20, y + 77, { size: 19, weight: 700, color: GRADE_C[r.g] || CREAM, align: 'right' });
      });
    } else {
      var st = p.st || {};
      var ks = ['grace', 'charm', 'int'], scale = 100, lab = '';
      ks.forEach(function (k) { scale = Math.max(scale, Math.ceil((st[k] || 0) / 50) * 50); });
      ks.forEach(function (k, i) {
        var cx = x + 28 + i * ((w - 56) / 3);
        try { lab = (RG.LABEL && RG.LABEL[k]) || k; } catch (e) { lab = k; }
        var bw = 150;
        drawText(ctx, L, lab, cx, y + 70, { size: 15, weight: 500, color: 'rgba(203,184,151,.95)', align: 'left' });
        drawText(ctx, L, String(Math.round(st[k] || 0)), cx + bw, y + 70, { size: 16, weight: 700, color: '#f3dfae', align: 'right' });
        ctx.fillStyle = 'rgba(255,255,255,.10)'; roundRect(ctx, cx, y + 78, bw, 5, 2.5); ctx.fill();
        var pct = Math.max(.05, Math.min(1, (st[k] || 0) / scale));
        var grd = ctx.createLinearGradient(cx, 0, cx + bw, 0);
        grd.addColorStop(0, '#c9a25e'); grd.addColorStop(1, '#f9e4b0');
        ctx.fillStyle = grd; roundRect(ctx, cx, y + 78, bw * pct, 5, 2.5); ctx.fill();
        record(L, 'bar', cx, y + 78, bw, 5, lab);
      });
    }
  }

  function drawQuote(ctx, L, p) {
    var q = p.quote;
    if (!q) {
      if (!p.legacy) return;
      q = '지난 회차의 마지막 장면';
    }
    /* 구분 장식 */
    ctx.strokeStyle = 'rgba(232,197,121,.34)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(410, 1064); ctx.lineTo(438, 1064); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(462, 1064); ctx.lineTo(490, 1064); ctx.stroke();
    ctx.fillStyle = 'rgba(246,221,156,.7)';
    diamond(ctx, 450, 1064, 3.2);

    var box = fitWrap(ctx, q, 700, 2, 24, 17, 400, FT);
    /* 두 줄이면 살짝 줄여 위쪽 기록과 아래 저작권 표시 사이에 안전하게 넣는다 */
    var qs = box.lines.length > 1 ? Math.min(box.size, 22.5) : box.size;
    var lh = qs * 1.38;
    var first = box.lines.length > 1 ? 1097 : 1104;
    for (var i = 0; i < box.lines.length; i++) {
      drawText(ctx, L, box.lines[i], 450, first + i * lh, { size: qs, weight: 400, color: '#f4e7cf', shadow: 'rgba(0,0,0,.4)', blur: 8 });
    }
  }

  function drawFooter(ctx, L) {
    /* 마지막 구분선 대신 저작권만 — 두 줄 한마디와 부딪히지 않게 */
    drawText(ctx, L, '© 2026 흑풍동자(wins1983). All rights reserved.', 450, 1157, { size: 14.5, weight: 400, color: 'rgba(206,188,158,.62)', fam: FB, sp: 0.2 });
  }

  /* 카드 전체를 그린다 */
  function draw(ctx, p, img) {
    var L = { items: [], version: 1, size: [W, H] };
    ctx.clearRect(0, 0, W, H);
    drawBg(ctx);
    drawFrame(ctx);
    drawHeader(ctx, L, p);
    drawFigure(ctx, L, p, img);
    drawSideRules(ctx);
    drawName(ctx, L, p);
    statRow(ctx, L, p);
    drawChips(ctx, L, p);
    drawReport(ctx, L, p);
    drawQuote(ctx, L, p);
    drawFooter(ctx, L);
    return L;
  }

  function loadImg(src) {
    return new Promise(function (res) {
      if (!src) return res(null);
      var im = new Image();
      im.onload = function () { res(im); };
      im.onerror = function () { res(null); };
      im.src = src;
    });
  }
  function girlUrl(p) {
    try {
      var u = RG.girlSrc ? RG.girlSrc(p.stage || 'late', p.outfit || 'basic') : '';
      return u || (RG.girlSrc ? RG.girlSrc('late', 'basic') : '');
    } catch (e) { return ''; }
  }

  /* 미니앱/앱 웹뷰는 Hahmlet·Pretendard 를 이름만으로 내려 준다.
     첫 카드가 대체 글꼴로 그려지지 않게, 글꼴이 준비될 때까지만(최대 700ms) 기다린다. */
  function fontsReady() {
    try {
      if (!(document.fonts && document.fonts.load && document.fonts.ready)) return Promise.resolve();
      var want = [
        document.fonts.load('700 52px Hahmlet'),
        document.fonts.load('400 24px Hahmlet'),
        document.fonts.load('600 20px Pretendard'),
        document.fonts.load('500 16px Pretendard')
      ];
      var all = Promise.all(want.map(function (q) { return q.catch(function () { return null; }); }));
      return Promise.race([all, new Promise(function (r) { setTimeout(r, 700); })]);
    } catch (e) { return Promise.resolve(); }
  }

  /* 데이터 → PNG */
  function build(p) {
    var t0 = (window.performance && performance.now) ? performance.now() : Date.now();
    return fontsReady().then(function () { return loadImg(girlUrl(p)); }).then(function (im) {
      if (im) return im;
      var fallback = '';
      try { fallback = RG.girlSrc(p.stage || 'late', 'basic'); } catch (e) { fallback = ''; }
      return loadImg(fallback);
    }).then(function (im) {
      var cv = document.createElement('canvas');
      cv.width = W * SC; cv.height = H * SC;
      var ctx = cv.getContext('2d');
      ctx.scale(SC, SC);
      var L = draw(ctx, p, im);
      var url = '';
      try { url = cv.toDataURL('image/png'); } catch (e) { url = ''; }
      var ms = Math.round(((window.performance && performance.now) ? performance.now() : Date.now()) - t0);
      L.ms = ms; L.bytes = url ? Math.round(url.length * 3 / 4) : 0;
      return { url: url, layout: L, canvas: url ? null : cv, ms: ms, bytes: L.bytes };
    });
  }

  /* ---------------- 화면 (오버레이) ---------------- */
  var layer = null, imgEl = null, bodyEl = null, footEl = null, hintEl = null;
  var curPayload = null, curUrl = '', curBlob = null, busy = false;

  function css() {
    if (document.getElementById('scStyle')) return;
    var st = document.createElement('style');
    st.id = 'scStyle';
    st.textContent = [
      '.sc-layer{position:fixed;inset:0;z-index:4200;display:flex;flex-direction:column;',
      'background:radial-gradient(120% 70% at 50% 0%,rgba(40,26,62,.985),rgba(7,4,14,.995));',
      'padding:calc(env(safe-area-inset-top,0px) + 8px) 12px calc(env(safe-area-inset-bottom,0px) + 10px)}',
      '.sc-head{flex:0 0 auto;display:flex;align-items:center;justify-content:space-between;gap:10px;padding:0 2px 8px}',
      '.sc-head b{font-size:12.5px;color:#f0e0bd;letter-spacing:.02em}',
      '.sc-head .sc-x{flex:0 0 auto;border:1px solid rgba(201,162,83,.42);background:rgba(255,255,255,.06);',
      'color:#e9d9b6;border-radius:9px;padding:6px 13px;font-size:12px;font-family:inherit}',
      '.sc-body{flex:1 1 auto;min-height:0;display:flex;align-items:center;justify-content:center;overflow:hidden}',
      '.sc-shot{display:block;max-width:100%;max-height:100%;width:auto;height:auto;border-radius:10px;',
      'box-shadow:0 16px 44px rgba(0,0,0,.62),0 0 0 1px rgba(201,162,83,.28)}',
      '.sc-load{display:flex;flex-direction:column;align-items:center;gap:10px;color:#cdb896;font-size:12.5px}',
      '.sc-spin{width:26px;height:26px;border-radius:50%;border:2px solid rgba(232,197,121,.25);border-top-color:#e8c579;',
      'animation:scspin .9s linear infinite}','@keyframes scspin{to{transform:rotate(360deg)}}',
      '.sc-foot{flex:0 0 auto;display:flex;gap:8px;padding-top:9px}',
      '.sc-foot .btn{flex:1}',
      '.sc-hint{flex:0 0 auto;text-align:center;font-size:10.5px;color:#a89373;padding-top:6px;line-height:1.4}'
    ].join('');
    document.head.appendChild(st);
  }

  function ensureLayer() {
    css();
    if (layer && document.body.contains(layer)) return layer;
    layer = document.createElement('div');
    layer.className = 'sc-layer';
    layer.id = 'scLayer';
    layer.hidden = true;
    layer.innerHTML =
      '<div class="sc-head"><b>🖼️ 명예의 전당 · 공유 카드</b><button class="sc-x" id="scClose" type="button">닫기</button></div>' +
      '<div class="sc-body" id="scBody"></div>' +
      '<div class="sc-foot" id="scFoot">' +
      '<button class="btn btn-main" id="scSave" type="button">💾 이미지 저장</button>' +
      '<button class="btn btn-ghost" id="scShare" type="button" hidden>📤 공유</button>' +
      '</div>' +
      '<div class="sc-hint" id="scHint">이미지를 꾹 누르면 저장할 수 있습니다</div>';
    document.body.appendChild(layer);
    bodyEl = layer.querySelector('#scBody');
    footEl = layer.querySelector('#scFoot');
    hintEl = layer.querySelector('#scHint');
    layer.querySelector('#scClose').addEventListener('click', close);
    layer.querySelector('#scSave').addEventListener('click', download);
    layer.querySelector('#scShare').addEventListener('click', share);
    return layer;
  }

  function loading() {
    bodyEl.innerHTML = '<div class="sc-load"><div class="sc-spin"></div><span>카드를 그리는 중…</span></div>';
    footEl.hidden = true;
    hintEl.hidden = true;
  }

  function show(result) {
    bodyEl.innerHTML = '';
    curUrl = result.url || '';
    if (result.url) {
      imgEl = document.createElement('img');
      imgEl.className = 'sc-shot';
      imgEl.id = 'scShot';
      imgEl.alt = (curPayload.name || '딸') + ' · ' + curPayload.title + ' · 명예의 전당 공유 카드';
      imgEl.src = result.url;
      bodyEl.appendChild(imgEl);
    } else if (result.canvas) {
      result.canvas.className = 'sc-shot';
      result.canvas.id = 'scShot';
      bodyEl.appendChild(result.canvas);
    }
    footEl.hidden = false;
    hintEl.hidden = false;
    var shareBtn = layer.querySelector('#scShare');
    if (shareBtn) shareBtn.hidden = true;
    /* 공유는 실제 파일로 가능한지 확인한 뒤에만 버튼을 보여 준다 */
    if (shareBtn && curUrl && navigator.canShare && window.File) {
      fetch(curUrl).then(function (r) { return r.blob(); }).then(function (bl) {
        try {
          var f = new File([bl], fileName(), { type: 'image/png' });
          if (navigator.canShare({ files: [f] })) { curBlob = bl; shareBtn.hidden = false; }
        } catch (e) { }
      }).catch(function () { });
    }
    if (!curUrl) {
      var sv = layer.querySelector('#scSave'); if (sv) sv.hidden = true;
      hintEl.textContent = '이미지를 꾹 눌러 저장해 주세요';
    }
  }

  function open(opts) {
    opts = opts || {};
    var p = opts.payload || (opts.entry ? fromEntry(opts.entry) : snapshot());
    if (!p) { try { RG.toast('아직 공유할 기록이 없습니다'); } catch (e) { } return; }
    curPayload = p; curBlob = null;
    ensureLayer();
    layer.hidden = false;
    loading();
    busy = true;
    window.__SC_LAST = null;
    build(p).then(function (res) {
      busy = false;
      window.__SC_LAST = { ms: res.ms, bytes: res.bytes, layout: res.layout, name: p.name, rank: p.rank, title: p.title };
      show(res);
    }).catch(function (e) {
      busy = false;
      bodyEl.innerHTML = '<div class="sc-load"><span>카드를 그리지 못했습니다.</span></div>';
      hintEl.hidden = false; hintEl.textContent = String(e && e.message || e);
    });
  }

  function close() {
    if (!layer) return;
    layer.hidden = true;
    bodyEl.innerHTML = '';
    try { if (RG.sfx && RG.sfx.click) RG.sfx.click(); } catch (e) { }
  }

  function ymd() {
    var d = new Date();
    return d.getFullYear() + String(d.getMonth() + 1).padStart(2, '0') + String(d.getDate()).padStart(2, '0');
  }
  function fileName() {
    var n = (curPayload && curPayload.name ? curPayload.name : '세라').replace(/[\\/:*?"<>|]/g, '');
    return '여왕이되는시간_명예의전당_' + n + '_' + ymd() + '.png';
  }
  function download() {
    if (!curUrl) return;
    var a = document.createElement('a');
    a.href = curUrl;
    a.download = fileName();
    a.rel = 'noopener';
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { try { a.remove(); } catch (e) { } }, 400);
    try { RG.toast('이미지를 저장합니다'); } catch (e) { }
  }
  function share() {
    if (!curUrl) return;
    var go = function (blob) {
      var file = null;
      try { file = new File([blob], fileName(), { type: 'image/png' }); } catch (e) { file = null; }
      if (!file || !navigator.canShare || !navigator.canShare({ files: [file] })) { download(); return; }
      navigator.share({
        files: [file],
        title: '여왕이 되는 시간 · 명예의 전당',
        text: (curPayload ? curPayload.name : '') + ' · ' + (curPayload ? curPayload.title : '')
      }).catch(function () { });
    };
    if (curBlob) { go(curBlob); return; }
    fetch(curUrl).then(function (r) { return r.blob(); }).then(function (b) {
      curBlob = b; go(b);
    }).catch(function () { download(); });
  }

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && layer && !layer.hidden) close();
  });

  /* ---------------- 공개 ---------------- */
  window.RG_SHARECARD = {
    open: open,
    close: close,
    snapshot: snapshot,
    fromEntry: fromEntry,
    draw: draw,
    buildFor: function (p) { return build(p || snapshot()); },
    isOpen: function () { return !!(layer && !layer.hidden); },
    last: function () { return window.__SC_LAST; },
    LAYOUT: { W: W, H: H, SC: SC }
  };
})();
