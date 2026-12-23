/* ================= 여왕이 되는 시간 — festival.js (v2 · 2026-12-20 전면 대개편 3단계) =================
   수확제·축전의 1:1 대결 연출 (100% 오리지널). 이 파일 하나로 축제 토너먼트 전체를 그린다.
   - 화면 ① 대진표 & 라이벌 입장 컷인: 4인 풀 16비트 초상화 대진표(rv_por_*),
     결승/준결승 상대 라이벌 1줄 도발·각오 컷인, “무대에 오른다” 버튼
   - 화면 ②-a 무투 대회·검술제 — 실시간 패링 액션:
     아레나 무대(rv_fest_arena)를 화면 60~68%로 크게 확장 · 상단 1줄 HP바 + ROUND 배지
     주인공(rv_fest_hero_battle) + 파트너 펫 응원/합동 필살 vs 상대(rv_fest_*_battle)
     적 돌진 전 붉은 ! 경고 → 타이밍 패링(🛡️) 성공 시 CLANG! 불꽃/검기/카운터
     하단 3버튼: ⚔️ 연타 공격 / 🛡️ 패링(방어) / 💥 합동 필살 + 환호 게이지(100% 크리티컬)
     (정답 스포일러 문구 없음 — 경고 표시와 링/게이지 상태만 보여 준다)
   - 화면 ②-b 예술·미인·무도·백일장 — 스포트라이트 1탭 쇼:
     심사위원 3인 착석 대연회장(rv_fest_stage) · 각자 머리 위 실시간 점수 말풍선
     스포트라이트 아래 주인공 정면 포즈(rv_fest_hero_stage) + 꽃가루 + 종목별 연출 문구
     대기석의 라이벌(rv_fest_lea_wait / rv_fest_mirel_wait) + 파트너 펫 응원
     하단: 어필 선택 칩(✨ 우아함 / 🔥 열정 / 👑 완성도) + 대형 황금 1탭 리듬 링
     (빛이 모이는 순간 1탭 → 심사위원 3인 즉각 동시 채점!)
   - 기존 보상·순위(rank·score·album·game.js 연동)·KO/EN 이중언어·세이브 호환 100% 유지
   - 에셋은 이 모듈이 열릴 때만 지연 로딩(rv_fest_* · rv_por_*) — 타이틀 용량 불변
   ================================================================ */
(function () {
  'use strict';
  var RG = window.RG, P = window.RG_PIX;
  if (!RG || !P) return;
  function $(id) { return document.getElementById(id); }
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function rnd(a, b) { return a + Math.floor(Math.random() * (b - a + 1)); }
  function rndf(a, b) { return a + Math.random() * (b - a); }
  function round1(v) { return Math.round(v * 10) / 10; }
  function esc(s) { return RG.esc ? RG.esc(s) : String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]; }); }
  function fmt(v) { return RG.fmt ? RG.fmt(v) : String(v); }
  function now() { return (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now(); }
  function after(ms, fn) { if (RG.after) RG.after(ms, fn); else setTimeout(fn, ms); }
  function sfx(k) { try { if (RG.sfx && RG.sfx[k]) RG.sfx[k](); } catch (e) { } }
  /* 📳 햅틱 — 음소거 설정과 미지원 환경을 RG.haptic이 안전하게 처리한다 */
  function haptic(p) { try { if (RG.haptic) RG.haptic(p); } catch (e) { } }
  function isEn() { try { return window.LANG === 'en'; } catch (e) { return false; } }
  function L(ko, en) { return isEn() ? en : ko; }
  function A(key) { if (key && key.indexOf('.') < 0) key += '.webp'; try { return window.A ? window.A(key) : ('assets/a/' + key); } catch (e) { return key; } }
  function S() { try { return window.RG && RG.S; } catch (e) { return null; } }

  /* ============================================================
     CSS — v2 시안(fest_v2_bracket / arena / stage) 실기 비율 재현
     게임 서체(Hahmlet: --font-title/--font-body/--font-num)만 사용
     ============================================================ */
  P.css('rg-fest-style', ''
    + '.fv2-layer{position:fixed;inset:0;z-index:76;overflow:auto;-webkit-overflow-scrolling:touch;touch-action:manipulation;color:#f2e6cf;'
    + 'background:radial-gradient(120% 42% at 50% 0%,rgba(92,52,104,.85),rgba(26,15,40,0) 70%),radial-gradient(100% 50% at 50% 100%,rgba(70,34,22,.38),rgba(10,7,16,0) 70%),linear-gradient(180deg,#1a0f28 0%,#120b1f 48%,#0a0710 100%);'
    + '-webkit-font-smoothing:antialiased;font-family:var(--font-body,"Hahmlet",serif)}'
    + '.fv2-layer *{box-sizing:border-box;-webkit-tap-highlight-color:transparent}'
    + '.fv2-layer button{font-family:inherit;color:inherit;background:none;border:none;padding:0;margin:0;cursor:pointer;user-select:none;-webkit-user-select:none}'
    + '.fv2-phone{position:relative;width:100%;max-width:520px;margin:0 auto;padding:9px 10px calc(7px + env(safe-area-inset-bottom));display:flex;flex-direction:column;gap:6px;min-height:100%}'
    + '.fv2-phone.match{gap:6px;height:100%}'
    + '.fv2-phone::before{content:"";position:absolute;inset:3px;border-radius:14px;border:1px solid rgba(201,162,83,.22);pointer-events:none}'
    + '.fv2-phone::after{content:"";position:absolute;left:16px;right:16px;top:0;height:2px;background:linear-gradient(90deg,transparent,rgba(255,224,150,.75),transparent);pointer-events:none}'
    /* header */
    + '.fv2-top{display:flex;flex-direction:column;gap:2px;padding:4px 2px 0;flex:none}'
    + '.fv2-kicker{font-size:9.5px;letter-spacing:.18em;color:#d8bd86;font-weight:700;display:flex;align-items:center;gap:6px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
    + '.fv2-kicker::before{content:"";width:12px;height:1px;flex:none;background:linear-gradient(90deg,#c9a253,#ffe6a8)}'
    + '.fv2-title-row{display:flex;align-items:center;justify-content:space-between;gap:8px}'
    + '.fv2-title{font-family:var(--font-title,serif);font-weight:800;font-size:clamp(18px,5.6vw,22px);line-height:1.15;color:#ffe8b0;letter-spacing:.01em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin:0;min-width:0;text-shadow:0 2px 0 rgba(30,12,40,.95),0 0 14px rgba(255,200,110,.35)}'
    + '.fv2-title .dot{color:#c9a253;margin:0 1px}'
    + '.fv2-round{font-family:var(--font-num,serif);font-weight:800;font-size:12px;letter-spacing:.12em;color:#ffe0a0;padding:3px 9px 2px;border-radius:999px;white-space:nowrap;flex:none;border:1px solid rgba(201,162,83,.7);background:linear-gradient(180deg,rgba(201,162,83,.28),rgba(201,162,83,.08));box-shadow:0 0 10px rgba(255,200,110,.25),inset 0 1px 0 rgba(255,240,200,.25)}'
    + '.fv2-sub{font-size:11px;color:#c9b795;line-height:1.55;margin:0;padding:1px 2px 0;word-break:keep-all}'
    + '.fv2-sub b{color:#ffe2a6;font-weight:700}'
    + '.fv2-foot{text-align:center;font-family:var(--font-num,serif);font-size:8px;letter-spacing:.06em;color:#7a6b8c;line-height:1.2;flex:none}'
    /* ════ ① 대진표 ════ */
    + '.fv2-bracket-page{gap:8px}'
    + '.fv2-brk{flex:none;display:flex;flex-direction:column;gap:7px;padding:11px 9px 11px;border-radius:14px;border:1px solid rgba(201,162,83,.48);background:linear-gradient(180deg,rgba(36,22,50,.92),rgba(15,9,25,.95));box-shadow:0 3px 10px rgba(0,0,0,.45),inset 0 1px 0 rgba(255,232,176,.12)}'
    + '.fv2-match{display:flex;flex-direction:column;gap:4px}'
    + '.fv2-mlabel{display:flex;align-items:center;gap:6px;padding-left:2px}'
    + '.fv2-mlabel .mk{font-family:var(--font-num,serif);font-weight:800;font-size:11px;letter-spacing:.12em;color:#d8bd86}'
    + '.fv2-mlabel .mychip{font-family:var(--font-title,serif);font-weight:800;font-size:9.5px;line-height:1;color:#23160a;background:linear-gradient(180deg,#ffe6a8,#d6a84e);border-radius:5px;padding:3px 6px 2px;box-shadow:0 1px 0 rgba(0,0,0,.45);white-space:nowrap}'
    + '.fv2-mlabel .mtag{margin-left:auto;font-family:var(--font-num,serif);font-weight:700;font-size:9.5px;letter-spacing:.1em;color:#b9a888;white-space:nowrap}'
    + '.fv2-mrow{display:flex;align-items:stretch;gap:4px}'
    + '.fv2-fcard{flex:1 1 0;min-width:0;display:flex;align-items:center;gap:7px;padding:8px 7px;border-radius:13px;border:1.5px solid rgba(201,162,83,.32);background:rgba(255,255,255,.04)}'
    + '.fv2-fcard .por{width:clamp(54px,17.3vw,68px);aspect-ratio:1;flex:none;border-radius:12px;overflow:hidden;border:1.5px solid rgba(201,162,83,.6);background:#241630;box-shadow:inset 0 0 0 1px rgba(0,0,0,.4),0 2px 6px rgba(0,0,0,.45)}'
    + '.fv2-fcard .por img{width:100%;height:100%;object-fit:cover;display:block;image-rendering:pixelated}'
    + '.fv2-fcard .tx{min-width:0;flex:1}'
    + '.fv2-fcard .tx b{display:block;font-family:var(--font-title,serif);font-weight:800;font-size:clamp(15px,4.4vw,18px);line-height:1.12;color:#ffe2a6;letter-spacing:.01em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
    + '.fv2-fcard .tx i{display:block;font-style:normal;font-size:10px;line-height:1.25;color:#b9a888;margin-top:3px;word-break:keep-all}'
    + '.fv2-fcard.me{border-color:rgba(245,224,160,.9);background:linear-gradient(180deg,rgba(240,220,160,.22),rgba(240,220,160,.05));box-shadow:0 0 12px rgba(255,200,110,.18),inset 0 1px 0 rgba(255,240,200,.25)}'
    + '.fv2-fcard.me .tx b{color:#fff4cc}.fv2-fcard.me .tx i{color:#ecd8a8}'
    + '.fv2-fcard.win{border-color:rgba(143,224,138,.85)}'
    + '.fv2-fcard.lose{opacity:.5}'
    + '.fv2-vs{flex:none;width:26px;display:grid;place-items:center;font-family:var(--font-num,serif);font-weight:800;font-size:18px;letter-spacing:.02em;color:#e9c476;text-shadow:0 2px 0 rgba(0,0,0,.55),0 0 10px rgba(255,200,110,.4)}'
    + '.fv2-conn{height:15px;display:flex;flex-direction:column;align-items:center}'
    + '.fv2-conn span{width:3px;flex:1;background:linear-gradient(180deg,rgba(201,162,83,.25),rgba(201,162,83,.8));border-radius:2px}'
    + '.fv2-conn em{width:0;height:0;border-left:4.5px solid transparent;border-right:4.5px solid transparent;border-top:6px solid rgba(233,196,118,.95);margin-top:-1px}'
    + '.fv2-finalrow{display:flex;align-items:center;gap:5px;padding:7px 7px;border-radius:12px;border:1px dashed rgba(201,162,83,.6);background:rgba(201,162,83,.08)}'
    + '.fv2-flabel{font-family:var(--font-title,serif);font-weight:800;font-size:12.5px;line-height:1;color:#23160a;background:linear-gradient(180deg,#ffe6a8,#d6a84e);border-radius:6px;padding:6px 8px 5px;white-space:nowrap;box-shadow:0 1px 0 rgba(0,0,0,.45);flex:none}'
    + '.fv2-fslot{flex:1 1 0;min-width:0;text-align:center;font-size:11px;color:#e0d0b2;font-weight:700;background:rgba(0,0,0,.32);border:1px solid rgba(201,162,83,.28);border-radius:8px;padding:8px 2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
    + '.fv2-fslot.me{border-color:rgba(245,224,160,.85);color:#fff4cc;background:rgba(240,220,160,.12)}'
    + '.fv2-fvs{font-size:11px;color:#e9c476;font-family:var(--font-num,serif);font-weight:800;flex:none}'
    /* 라이벌 입장 컷인 */
    + '.fv2-cutin{flex:none;position:relative;overflow:hidden;border-radius:15px;border:1.5px solid rgba(232,190,110,.72);'
    + 'background:radial-gradient(95% 150% at 22% 46%,rgba(140,62,120,.55),rgba(40,20,60,0) 62%),linear-gradient(128deg,rgba(64,32,84,.97) 0%,rgba(30,16,46,.98) 52%,rgba(16,9,26,.99) 100%);'
    + 'box-shadow:0 4px 16px rgba(0,0,0,.55),inset 0 1px 0 rgba(255,232,176,.18);padding:10px 12px 12px}'
    + '.fv2-cutin::before{content:"";position:absolute;right:-40px;top:-46px;width:190px;height:190px;background:repeating-conic-gradient(from 0deg,rgba(255,214,130,.16) 0deg 9deg,transparent 9deg 20deg);border-radius:50%;pointer-events:none}'
    + '.fv2-cutin::after{content:"";position:absolute;left:0;top:0;bottom:0;width:4px;background:linear-gradient(180deg,#ffe6a8,#c9a253 55%,rgba(201,162,83,.15))}'
    + '.fv2-cut-head{display:flex;align-items:center;gap:7px;position:relative;z-index:2;padding-left:2px}'
    + '.fv2-cut-head .ck{font-family:var(--font-title,serif);font-weight:800;font-size:11px;line-height:1;letter-spacing:.03em;color:#2a1206;background:linear-gradient(180deg,#ffe9a8,#f0b048);border-radius:6px;padding:4px 7px 3px;box-shadow:0 1px 0 rgba(0,0,0,.5),0 0 10px rgba(255,190,90,.35);white-space:nowrap}'
    + '.fv2-cut-head .seed{font-style:normal;font-family:var(--font-num,serif);font-size:9.5px;font-weight:800;letter-spacing:.04em;color:#ffd9e2;border:1px solid rgba(232,120,150,.6);background:rgba(232,120,150,.16);border-radius:999px;padding:3px 8px 2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
    + '.fv2-cut-body{display:flex;align-items:center;gap:12px;margin-top:9px;position:relative;z-index:2}'
    + '.fv2-cut-por{position:relative;width:clamp(104px,37.5vw,144px);aspect-ratio:1;flex:none;border-radius:18px;overflow:hidden;border:2px solid #f2d78a;background:#241630;box-shadow:0 0 0 2px rgba(40,20,10,.9),0 0 20px rgba(255,200,110,.38),0 4px 10px rgba(0,0,0,.55);transform:rotate(-2.5deg)}'
    + '.fv2-cut-por img{width:100%;height:100%;object-fit:cover;display:block;image-rendering:pixelated}'
    + '.fv2-cut-por::after{content:"";position:absolute;inset:0;border-radius:13px;box-shadow:inset 0 0 0 1px rgba(255,240,200,.4),inset 0 0 22px rgba(30,10,40,.35)}'
    + '.fv2-cut-tx{flex:1;min-width:0}'
    + '.fv2-cut-name{display:flex;align-items:baseline;gap:6px;flex-wrap:wrap}'
    + '.fv2-cut-name b{font-family:var(--font-title,serif);font-weight:800;font-size:clamp(20px,6.6vw,26px);line-height:1;color:#fff0c0;letter-spacing:.01em;text-shadow:0 2px 0 rgba(30,12,40,.9),0 0 14px rgba(255,190,90,.4);white-space:nowrap}'
    + '.fv2-cut-name i{font-style:normal;font-size:9.5px;font-weight:800;color:#ffb4cc;border:1px solid rgba(232,120,150,.55);border-radius:999px;padding:2px 7px 1px;background:rgba(232,120,150,.14);white-space:nowrap}'
    + '.fv2-quote{margin:7px 0 0;font-family:var(--font-title,serif);font-weight:700;font-size:clamp(12.5px,3.9vw,15.5px);line-height:1.5;color:#ffe8b8;letter-spacing:.01em;word-break:keep-all;text-shadow:0 1.5px 0 rgba(20,8,30,.9)}'
    + '.fv2-quote .q{color:#f0b048}'
    + '.fv2-cut-match{margin-top:6px;font-size:10px;color:#c9b795;letter-spacing:.02em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
    + '.fv2-cut-match b{color:#ffe2a6;font-weight:700}'
    + '.fv2-cut-match .x{color:#e9c476;font-family:var(--font-num,serif);font-weight:800;font-size:11.5px;margin:0 3px}'
    + '.fv2-phone .fv2-btn-go{flex:none;width:100%;height:52px;border-radius:15px;display:flex;align-items:center;justify-content:center;gap:6px;font-family:var(--font-title,serif);font-weight:800;font-size:18px;letter-spacing:.02em;color:#2a1606;'
    + 'border:1.5px solid #ffeaa8;border-bottom-width:4px;border-bottom-color:#b07c2c;background:linear-gradient(180deg,#ffefb4 0%,#ffc94f 48%,#d89a2a 100%);box-shadow:0 0 18px rgba(255,200,90,.4),inset 0 1px 0 rgba(255,255,230,.75);text-shadow:0 1px 0 rgba(255,245,210,.65);margin-top:auto;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;padding:0 10px}'
    + '.fv2-btn-go:active{transform:translateY(2px)}'
    + '.fv2-btn-go .ar{font-family:var(--font-num,serif);font-weight:800;font-size:14px;margin-top:1px}'
    /* ════ ②-a/b 공통 상단 바 (HP · 점수) ════ */
    + '.fv2-bar-row{flex:none;display:flex;align-items:flex-end;gap:7px;padding:0 2px}'
    + '.fv2-bar-row .side{flex:1;min-width:0}'
    + '.fv2-bar-row .nm{display:flex;align-items:baseline;gap:4px;margin-bottom:3px}'
    + '.fv2-bar-row .side.foe .nm{flex-direction:row-reverse}'
    + '.fv2-bar-row .nm b{font-family:var(--font-title,serif);font-weight:800;font-size:14px;color:#ffe8b0;letter-spacing:.01em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
    + '.fv2-bar-row .nm span{font-family:var(--font-num,serif);font-weight:800;font-size:8.5px;letter-spacing:.12em;color:#e7cf9a;background:rgba(201,162,83,.2);border:1px solid rgba(201,162,83,.35);border-radius:4px;padding:1px 4px 0;line-height:1.3;flex:none}'
    + '.fv2-bar-row .nm em{font-style:normal;font-family:var(--font-num,serif);font-weight:800;font-size:14.5px;color:#ffe6a8;letter-spacing:.01em;line-height:1;flex:none}'
    + '.fv2-bar-row .nm em small{font-size:9.5px;color:#b9a888;font-weight:700;letter-spacing:0}'
    + '.fv2-bar-row .bar{position:relative;height:11px;border-radius:7px;overflow:hidden;background:rgba(0,0,0,.58);border:1px solid rgba(255,255,255,.16);box-shadow:inset 0 1px 3px rgba(0,0,0,.7)}'
    + '.fv2-bar-row .bar i{display:block;height:100%;border-radius:6px;transition:width .18s ease-out}'
    + '.fv2-bar-row .side.me .bar i{background:linear-gradient(180deg,#fff0b0 0%,#ffc54c 42%,#c9821f 100%);box-shadow:0 0 9px rgba(255,190,90,.55)}'
    + '.fv2-bar-row .side.foe .bar{display:flex;justify-content:flex-end}'
    + '.fv2-bar-row .side.foe .bar i{background:linear-gradient(180deg,#ffb4d2 0%,#e2578f 42%,#8f2a5a 100%);box-shadow:0 0 9px rgba(255,120,170,.5)}'
    + '.fv2-bar-mid{flex:none;align-self:flex-end;padding-bottom:1px;font-family:var(--font-num,serif);font-weight:800;font-size:12.5px;letter-spacing:.02em;color:#e9c476;text-shadow:0 1px 0 rgba(0,0,0,.6)}'
    /* ════ 무대 프레임 ════ */
    + '.fv2-stage{position:relative;flex:1 1 auto;min-height:0;border-radius:14px;overflow:hidden;border:2px solid #b08a4a;box-shadow:0 0 0 1px #2a1a10,0 3px 0 rgba(0,0,0,.55),inset 0 0 26px rgba(0,0,0,.35);background:#0b0812}'
    + '.fv2-stage .art{position:absolute;inset:0;background-repeat:no-repeat;background-position:50% 50%;background-size:cover}'
    + '.fv2-stage .art.arena{background-position:50% 56%}'
    + '.fv2-stage .vig{position:absolute;inset:0;pointer-events:none;z-index:1;background:radial-gradient(115% 88% at 50% 48%,rgba(0,0,0,0) 54%,rgba(12,6,20,.5) 100%)}'
    + '.fv2-stage .frame{position:absolute;inset:0;pointer-events:none;border-radius:13px;z-index:30;box-shadow:inset 0 0 0 1px rgba(255,232,176,.3),inset 0 0 0 4px rgba(20,10,6,.35)}'
    + '.fv2-stage.hit{animation:fv2-shake .32s linear}'
    + '@keyframes fv2-shake{0%,100%{transform:translate(0,0)}20%{transform:translate(-5px,2px)}40%{transform:translate(5px,-2px)}60%{transform:translate(-4px,1px)}80%{transform:translate(3px,-1px)}}'
    /* 전투 배치 */
    + '.fv2-fighter{position:absolute;height:36%;width:auto;z-index:4}'
    + '.fv2-fighter>img,.fv2-fighter>.fv2-sheetimg{display:block;height:100%;width:auto;max-width:none;filter:drop-shadow(0 4px 3px rgba(0,0,0,.45))}'
    + '.fv2-sheetimg{background-repeat:no-repeat;background-size:400% 400%;image-rendering:pixelated}'
    + '.fv2-fighter .shad{position:absolute;left:8%;right:8%;bottom:-3%;height:8%;border-radius:50%;background:radial-gradient(closest-side,rgba(20,10,14,.55),rgba(20,10,14,0) 100%);z-index:-1}'
    + '.fv2-fighter.hero{left:1.5%;bottom:8%;z-index:6;height:36%}'
    + '.fv2-fighter.foe{right:0.5%;bottom:9.5%;z-index:5;height:24.5%}'
    + '.fv2-fighter.foe.foe-b{height:27.5%}'
    + '.fv2-fighter.hero.atkA{animation:fv2-heroatkA .22s ease-out}'
    + '.fv2-fighter.hero.atkB{animation:fv2-heroatkB .22s ease-out}'
    + '@keyframes fv2-heroatkA{0%{transform:translate(0,0)}35%{transform:translate(9%,-3%) rotate(-2deg)}100%{transform:translate(0,0)}}'
    + '@keyframes fv2-heroatkB{0%{transform:translate(0,0)}35%{transform:translate(12%,-2%) rotate(-3deg)}100%{transform:translate(0,0)}}'
    + '.fv2-fighter.hero.guard{filter:drop-shadow(0 0 13px rgba(140,215,255,.95)) drop-shadow(0 0 6px rgba(255,240,180,.9))}'
    + '.fv2-fighter.hero.guard::after{content:"";position:absolute;left:40%;top:32%;width:48%;aspect-ratio:1;border-radius:50%;border:3px solid rgba(190,235,255,.95);box-shadow:0 0 18px rgba(140,215,255,.95),inset 0 0 14px rgba(140,215,255,.6);animation:fv2-shield .5s ease-out both;pointer-events:none}'
    + '@keyframes fv2-shield{0%{transform:scale(.6);opacity:0}25%{transform:scale(1.06);opacity:1}100%{transform:scale(1);opacity:.8}}'
    + '.fv2-fighter.foe{transition:transform .2s cubic-bezier(.5,0,.9,.6)}'
    + '.fv2-fighter.foe.windup{animation:fv2-windup .62s ease-in-out both}'
    + '@keyframes fv2-windup{0%{transform:translateX(0)}100%{transform:translateX(15%) rotate(3deg)}}'
    + '.fv2-fighter.foe.lunge{transform:translateX(-40%);transition:transform .2s cubic-bezier(.4,0,1,1)}'
    + '.fv2-fighter.foe.recoil{animation:fv2-recoil .56s ease-out both}'
    + '@keyframes fv2-recoil{0%{transform:translateX(0)}25%{transform:translateX(22%) rotate(5deg)}100%{transform:translateX(0)}}'
    + '.fv2-fighter.foe.stagger{animation:fv2-stagger .9s linear both}'
    + '@keyframes fv2-stagger{0%,100%{transform:translateX(0) rotate(0)}15%{transform:translateX(10%) rotate(5deg)}35%{transform:translateX(-4%) rotate(-4deg)}55%{transform:translateX(8%) rotate(4deg)}78%{transform:translateX(-2%) rotate(-2deg)}}'
    + '.fv2-plate{position:absolute;left:50%;bottom:-21px;transform:translateX(-50%);font-family:var(--font-title,serif);font-weight:800;font-size:11px;line-height:1;letter-spacing:.01em;color:#ffe8b0;padding:4px 10px 3px;border-radius:999px;white-space:nowrap;background:rgba(14,9,24,.88);box-shadow:0 2px 7px rgba(0,0,0,.55);z-index:12}'
    + '.fv2-fighter.hero .fv2-plate{border:1px solid rgba(255,224,150,.8)}'
    + '.fv2-fighter.foe .fv2-plate{border:1px solid rgba(232,120,150,.75);color:#ffd9e2;bottom:-19px}'
    + '.fv2-warn{position:absolute;right:10%;top:-32%;z-index:14;display:flex;flex-direction:column;align-items:center;gap:2px;transform:rotate(6deg);opacity:0;transition:opacity .08s;pointer-events:none}'
    + '.fv2-warn.on{opacity:1;animation:fv2-warnpulse .42s ease-in-out infinite alternate}'
    + '@keyframes fv2-warnpulse{0%{transform:rotate(6deg) scale(1)}100%{transform:rotate(6deg) scale(1.14)}}'
    + '.fv2-warn .bang{width:30px;height:30px;border-radius:50%;display:grid;place-items:center;font-family:var(--font-title,serif);font-weight:900;font-size:20px;line-height:1;color:#fff6e0;background:radial-gradient(circle at 36% 30%,#ff7a5c,#d81e1e 70%);border:2px solid #ffe0a0;box-shadow:0 0 0 2px rgba(120,10,10,.65),0 0 16px rgba(255,60,40,.85),inset 0 2px 0 rgba(255,220,190,.5);text-shadow:0 2px 0 #7a0a0a}'
    + '.fv2-warn .wl{font-family:var(--font-title,serif);font-weight:800;font-size:9px;line-height:1;color:#fff2dd;white-space:nowrap;background:rgba(150,18,18,.92);border:1px solid rgba(255,190,150,.75);border-radius:999px;padding:2px 6px 1px;box-shadow:0 1px 4px rgba(0,0,0,.55),0 0 10px rgba(255,60,40,.5)}'
    + '.fv2-pet{position:absolute;left:2%;bottom:9.5%;width:13%;aspect-ratio:1;height:auto;z-index:8;pointer-events:none;image-rendering:auto;filter:drop-shadow(0 3px 2px rgba(20,10,10,.55)) drop-shadow(0 0 6px rgba(255,230,150,.55))}'
    + '.fv2-pet.jump{animation:fv2-petjump .45s ease-out}'
    + '@keyframes fv2-petjump{0%{transform:translateY(0)}40%{transform:translateY(-28%) scale(1.1)}100%{transform:translateY(0)}}'
    + '.fv2-pet-cheer{position:absolute;left:1.2%;bottom:21.5%;z-index:9;display:flex;align-items:center;gap:2px;font-family:var(--font-title,serif);font-weight:800;font-size:9.5px;line-height:1;color:#2a1606;background:linear-gradient(180deg,#fff2b8,#ffc94f);border-radius:999px;padding:3px 6px 2px;box-shadow:0 2px 0 rgba(90,40,10,.75),0 0 10px rgba(255,200,90,.5);white-space:nowrap}'
    + '.fv2-pet-cheer::after{content:"";position:absolute;left:10px;bottom:-4px;width:7px;height:7px;transform:rotate(45deg);background:#ffd76a;border-right:1px solid rgba(120,60,10,.25);border-bottom:1px solid rgba(120,60,10,.25)}'
    + '.fv2-clash{position:absolute;left:47%;bottom:22.5%;width:0;height:0;z-index:16;pointer-events:none;opacity:0}'
    + '.fv2-clash.on{opacity:1;animation:fv2-clashpop .56s cubic-bezier(.2,1.4,.4,1) both}'
    + '@keyframes fv2-clashpop{0%{transform:scale(.3);opacity:0}25%{transform:scale(1.14);opacity:1}70%{transform:scale(1);opacity:1}100%{transform:scale(1.04);opacity:0}}'
    + '.fv2-clash svg.burst{position:absolute;left:-80px;top:-80px;width:160px;height:160px;overflow:visible}'
    + '.fv2-clang{position:absolute;left:0;bottom:24px;transform:translateX(-50%) rotate(-6deg);text-align:center;white-space:nowrap}'
    + '.fv2-clang .big{display:block;font-family:var(--font-title,serif);font-weight:900;font-size:31px;line-height:1;letter-spacing:.02em;color:#fffbe0;text-shadow:0 3px 0 #b34a10,0 0 2px #5a1c00,0 0 16px rgba(255,190,70,.95),0 0 30px rgba(255,150,40,.7)}'
    + '.fv2-clang .sub{display:inline-block;margin-top:3px;font-family:var(--font-title,serif);font-weight:800;font-size:13.5px;line-height:1;color:#2a1206;padding:5px 12px 4px;border-radius:999px;letter-spacing:.02em;background:linear-gradient(180deg,#fff2b8 0%,#ffc94f 55%,#e09a2c 100%);border:1.5px solid #fff6d0;box-shadow:0 2px 0 rgba(90,40,10,.85),0 0 16px rgba(255,190,90,.65);transform:rotate(2deg)}'
    + '.fv2-flash{position:absolute;inset:0;z-index:29;pointer-events:none;opacity:0;background:radial-gradient(circle at 47% 56%,rgba(255,246,208,.92),rgba(255,200,90,0) 62%)}'
    + '.fv2-flash.on{animation:fv2-flashfade .48s ease-out both}'
    + '.fv2-flash.violet{background:radial-gradient(circle at 50% 52%,rgba(230,204,255,.95),rgba(150,96,232,0) 64%)}'
    + '@keyframes fv2-flashfade{0%{opacity:0}18%{opacity:1}100%{opacity:0}}'
    + '.fv2-float{position:absolute;z-index:19;font-family:var(--font-title,serif);font-weight:900;font-size:19px;color:#ffe6a8;text-shadow:0 2px 0 rgba(40,20,10,.9),0 0 10px rgba(255,200,90,.6);pointer-events:none;animation:fv2-floatup .9s ease-out both;white-space:nowrap;transform:translate(-50%,0)}'
    + '@keyframes fv2-floatup{0%{transform:translate(-50%,6px) scale(.7);opacity:0}18%{transform:translate(-50%,-8px) scale(1.14);opacity:1}100%{transform:translate(-50%,-46px) scale(1);opacity:0}}'
    + '.fv2-endov{position:absolute;inset:0;z-index:35;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;background:radial-gradient(circle at 50% 45%,rgba(30,18,46,.42),rgba(8,5,14,.74));animation:fv2-fadein .28s ease-out both}'
    + '@keyframes fv2-fadein{0%{opacity:0}100%{opacity:1}}'
    + '.fv2-endov .big{font-family:var(--font-title,serif);font-weight:900;font-size:46px;line-height:1.05;color:#ffe6a8;text-shadow:0 4px 0 #6a3410,0 0 24px rgba(255,200,100,.7)}'
    + '.fv2-endov .sub{font-family:var(--font-title,serif);font-weight:800;font-size:14px;color:#ffeec6;background:rgba(14,9,24,.78);border:1px solid rgba(201,162,83,.6);border-radius:999px;padding:5px 13px 4px}'
    /* 하단 조작 패널 (전투) */
    + '.fv2-panel{flex:none;display:flex;flex-direction:column;gap:5px;padding:6px 8px 7px;border-radius:15px;border:1px solid rgba(201,162,83,.5);background:linear-gradient(180deg,rgba(36,22,50,.94),rgba(13,8,22,.97));box-shadow:0 4px 16px rgba(0,0,0,.55),inset 0 1px 0 rgba(255,232,176,.14)}'
    + '.fv2-gauge-row{display:flex;align-items:baseline;gap:6px}'
    + '.fv2-gauge-row .lab{display:flex;align-items:center;gap:4px;font-family:var(--font-title,serif);font-weight:800;font-size:11.5px;color:#ffe0a0;letter-spacing:.01em;white-space:nowrap}'
    + '.fv2-gauge-row .hint{font-size:8.5px;color:#c9b795;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
    + '.fv2-gauge-row .pct{margin-left:auto;font-family:var(--font-num,serif);font-weight:800;font-size:15px;color:#ffd268;letter-spacing:.02em;line-height:1;flex:none}'
    + '.fv2-gauge{position:relative;height:13px;border-radius:8px;overflow:hidden;background:#1a0f08;border:1px solid rgba(255,190,90,.5);box-shadow:inset 0 1px 3px rgba(0,0,0,.7)}'
    + '.fv2-gauge i{display:block;height:100%;border-radius:7px;width:0;background:linear-gradient(90deg,#a63a1e 0%,#ff7a2a 42%,#ffc24a 74%,#fff2b0 100%);box-shadow:0 0 10px rgba(255,170,60,.8);position:relative;transition:width .2s ease-out}'
    + '.fv2-gauge i::after{content:"";position:absolute;right:0;top:0;bottom:0;width:5px;background:#fff8d8;box-shadow:0 0 8px #ffd268}'
    + '.fv2-gauge .seg{position:absolute;inset:0;background:repeating-linear-gradient(90deg,transparent 0 24px,rgba(0,0,0,.42) 24px 26px)}'
    + '.fv2-gauge .full{position:absolute;right:6px;top:50%;transform:translateY(-52%);font-family:var(--font-num,serif);font-weight:800;font-size:8.5px;letter-spacing:.1em;color:rgba(255,224,160,.68)}'
    + '.fv2-btns3{display:grid;grid-template-columns:repeat(3,1fr);gap:7px;margin-top:1px}'
    + '.fv2-bigbtn{position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;padding:7px 3px 6px;border-radius:14px;border:2px solid;border-bottom-width:5px;min-height:86px;color:#fff6e2}'
    + '.fv2-bigbtn .em{font-size:21px;line-height:1.1;margin-bottom:1px;filter:drop-shadow(0 2px 1px rgba(0,0,0,.5))}'
    + '.fv2-bigbtn b{font-family:var(--font-title,serif);font-weight:800;font-size:15.5px;line-height:1.05;letter-spacing:0;text-shadow:0 1.5px 0 rgba(0,0,0,.6);white-space:nowrap}'
    + '.fv2-bigbtn b small{font-family:var(--font-title,serif);font-size:11px;opacity:.95}'
    + '.fv2-bigbtn i{font-style:normal;font-size:8px;line-height:1.2;opacity:.92;white-space:nowrap}'
    + '.fv2-bigbtn:active{transform:translateY(2px)}'
    + '.fv2-bigbtn.atk{border-color:#ff9a5c;background:linear-gradient(180deg,#c04a2c 0%,#7a2418 100%);box-shadow:0 0 12px rgba(255,120,60,.32),inset 0 1px 0 rgba(255,220,180,.3)}'
    + '.fv2-bigbtn.par{border-color:#8fd4ff;background:linear-gradient(180deg,#3186c4 0%,#14406e 100%);box-shadow:0 0 12px rgba(110,195,255,.45),inset 0 1px 0 rgba(215,240,255,.4)}'
    + '.fv2-bigbtn.par.on{transform:translateY(-2px);box-shadow:0 0 22px rgba(150,215,255,.95),inset 0 0 12px rgba(190,235,255,.55)}'
    + '.fv2-bigbtn.fin{border-color:#ffe08a;background:linear-gradient(180deg,#9a66de 0%,#43247a 100%);box-shadow:0 0 12px rgba(255,210,110,.3),inset 0 1px 0 rgba(255,240,200,.35);opacity:.82}'
    + '.fv2-bigbtn.fin .star{position:absolute;top:-8px;right:7px;display:none;font-size:11px;line-height:1;color:#2a1506;background:linear-gradient(180deg,#fff0b0,#ffc24a);padding:2px 5px 1px;border-radius:5px;box-shadow:0 1px 0 rgba(0,0,0,.5),0 0 8px rgba(255,200,90,.7)}'
    + '.fv2-bigbtn.fin.ready{opacity:1;animation:fv2-finready .6s ease-in-out infinite alternate}'
    + '.fv2-bigbtn.fin.ready .star{display:block}'
    + '@keyframes fv2-finready{0%{box-shadow:0 0 10px rgba(255,210,110,.45),inset 0 1px 0 rgba(255,240,200,.35)}100%{box-shadow:0 0 24px rgba(255,220,130,.95),inset 0 0 12px rgba(255,236,180,.4)}}'
    + '.fv2-bigbtn.shake{animation:fv2-btndash .3s linear}'
    + '@keyframes fv2-btndash{0%,100%{transform:translateX(0)}25%{transform:translateX(-4px)}50%{transform:translateX(4px)}75%{transform:translateX(-3px)}}'
    /* ════ 경연 무대 ════ */
    + '.fv2-stage .spot{position:absolute;inset:0;width:100%;height:100%;z-index:2;pointer-events:none;mix-blend-mode:screen}'
    + '.fv2-spark{position:absolute;z-index:11;pointer-events:none;filter:drop-shadow(0 0 5px rgba(255,220,130,.95));animation:fv2-twinkle 1.8s ease-in-out infinite alternate}'
    + '@keyframes fv2-twinkle{0%{opacity:.55;transform:scale(.85)}100%{opacity:1;transform:scale(1.15)}}'
    + '.fv2-conf{position:absolute;z-index:12;pointer-events:none;border-radius:1px;box-shadow:0 1px 2px rgba(0,0,0,.35);animation:fv2-conffall 3.2s ease-in-out infinite alternate}'
    + '@keyframes fv2-conffall{0%{transform:translateY(-4px) rotate(var(--r,0deg))}100%{transform:translateY(10px) rotate(calc(var(--r,0deg) + 22deg))}}'
    + '.fv2-cap{position:absolute;left:50%;top:3.2%;transform:translateX(-50%);z-index:13;font-family:var(--font-title,serif);font-weight:800;font-size:11px;line-height:1.15;color:#fff2cc;background:rgba(18,10,28,.84);border:1px solid rgba(255,224,150,.65);border-radius:999px;padding:5px 12px 4px;white-space:nowrap;box-shadow:0 2px 8px rgba(0,0,0,.5),0 0 12px rgba(255,200,110,.25);max-width:94%;overflow:hidden;text-overflow:ellipsis}'
    + '.fv2-cap.show{animation:fv2-capin .4s ease-out both}'
    + '@keyframes fv2-capin{0%{opacity:0;transform:translateX(-50%) translateY(-6px)}100%{opacity:1;transform:translateX(-50%) translateY(0)}}'
    + '.fv2-jb{position:absolute;z-index:10;width:50px;transform:translateX(-50%);padding:3px 2px 2px;text-align:center;border-radius:10px;background:rgba(14,9,24,.9);border:1.5px solid rgba(201,162,83,.75);box-shadow:0 3px 10px rgba(0,0,0,.6),inset 0 1px 0 rgba(255,232,176,.2)}'
    + '.fv2-jb::after{content:"";position:absolute;left:50%;bottom:-5.5px;width:9px;height:9px;transform:translateX(-50%) rotate(45deg);background:rgba(14,9,24,.9);border-right:1.5px solid rgba(201,162,83,.75);border-bottom:1.5px solid rgba(201,162,83,.75)}'
    + '.fv2-jb span{display:block;font-size:6.5px;color:#c9b795;letter-spacing:0;line-height:1.25;white-space:nowrap}'
    + '.fv2-jb b{display:block;font-family:var(--font-num,serif);font-weight:800;font-size:15px;line-height:1;color:#ffe6a8;letter-spacing:0}'
    + '.fv2-jb.hi{border-color:#fff0c0;box-shadow:0 0 16px rgba(255,210,110,.7),inset 0 1px 0 rgba(255,232,176,.35)}'
    + '.fv2-jb.hi b{color:#fff8d2;text-shadow:0 0 10px rgba(255,210,110,.85)}'
    + '.fv2-jb.pop{animation:fv2-jbpop .42s cubic-bezier(.2,1.5,.4,1) both}'
    + '@keyframes fv2-jbpop{0%{transform:translateX(-50%) scale(.72)}55%{transform:translateX(-50%) scale(1.16)}100%{transform:translateX(-50%) scale(1)}}'
    + '.fv2-hero-stage{position:absolute;left:50%;bottom:5.5%;height:41%;width:auto;transform:translateX(-50%);z-index:6}'
    + '.fv2-hero-stage>img,.fv2-hero-stage>.fv2-sheetimg{display:block;height:100%;width:auto;filter:drop-shadow(0 4px 4px rgba(40,16,20,.5)) drop-shadow(0 0 12px rgba(255,226,150,.45))}'
    + '.fv2-hero-stage .shad{position:absolute;left:16%;right:16%;bottom:-4%;height:7%;border-radius:50%;background:radial-gradient(closest-side,rgba(20,10,14,.55),rgba(20,10,14,0) 100%);z-index:-1}'
    + '.fv2-hero-stage .fv2-plate{bottom:-23px;border:1px solid rgba(255,224,150,.85)}'
    + '.fv2-hero-stage.pose{animation:fv2-pose .46s ease-out}'
    + '@keyframes fv2-pose{0%{transform:translateX(-50%) scale(1) rotate(0)}35%{transform:translateX(-50%) scale(1.07) rotate(-3deg)}70%{transform:translateX(-50%) scale(1.03) rotate(2deg)}100%{transform:translateX(-50%) scale(1) rotate(0)}}'
    + '.fv2-hero-stage.oops{animation:fv2-oops .4s linear}'
    + '@keyframes fv2-oops{0%,100%{transform:translateX(-50%)}25%{transform:translateX(-54%)}75%{transform:translateX(-46%)}}'
    + '.fv2-pet2{position:absolute;left:19.5%;bottom:6.5%;width:12.8%;aspect-ratio:1;height:auto;z-index:8;pointer-events:none;image-rendering:auto;filter:drop-shadow(0 3px 2px rgba(20,10,10,.5)) drop-shadow(0 0 7px rgba(255,230,150,.6))}'
    + '.fv2-pet2.jump{animation:fv2-petjump .45s ease-out}'
    + '.fv2-pet2-cheer{position:absolute;left:15.5%;bottom:16.5%;z-index:9;display:flex;align-items:center;gap:2px;font-family:var(--font-title,serif);font-weight:800;font-size:9.5px;line-height:1;color:#2a1606;background:linear-gradient(180deg,#fff2b8,#ffc94f);border-radius:999px;padding:3px 7px 2px;box-shadow:0 2px 0 rgba(90,40,10,.75),0 0 10px rgba(255,200,90,.5);white-space:nowrap}'
    + '.fv2-pet2-cheer::after{content:"";position:absolute;left:12px;bottom:-4px;width:7px;height:7px;transform:rotate(45deg);background:#ffd76a;border-right:1px solid rgba(120,60,10,.25);border-bottom:1px solid rgba(120,60,10,.25)}'
    + '.fv2-waitseat{position:absolute;right:1.4%;bottom:4.5%;width:23%;z-index:5;display:flex;flex-direction:column;align-items:center}'
    + '.fv2-waitseat .ws-tag{font-family:var(--font-title,serif);font-weight:800;font-size:9px;line-height:1;color:#f2e6cf;background:rgba(24,14,34,.86);border:1px solid rgba(201,162,83,.55);border-radius:999px;padding:3px 8px 2px;box-shadow:0 2px 6px rgba(0,0,0,.5);white-space:nowrap}'
    + '.fv2-waitseat .ws-spr{display:block;width:74%;height:auto;margin-top:3px;filter:drop-shadow(0 3px 2px rgba(0,0,0,.5));position:relative;z-index:2}'
    + '.fv2-waitseat .ws-spr.ws-mirel{width:56%}'
    + '.fv2-waitseat .ws-sh{position:absolute;bottom:15%;width:60%;height:8px;border-radius:50%;background:radial-gradient(closest-side,rgba(20,10,14,.55),rgba(20,10,14,0) 100%);z-index:1}'
    + '.fv2-waitseat .ws-name{margin-top:2px;font-family:var(--font-title,serif);font-weight:800;font-size:9.5px;line-height:1;color:#ffe0ea;background:rgba(14,9,24,.86);border:1px solid rgba(232,120,150,.6);border-radius:999px;padding:3px 7px 2px;white-space:nowrap;box-shadow:0 2px 6px rgba(0,0,0,.5);max-width:100%;overflow:hidden;text-overflow:ellipsis}'
    /* 경연 하단 패널 */
    + '.fv2-chips-row{display:flex;align-items:center;gap:6px}'
    + '.fv2-chips-lab{font-family:var(--font-title,serif);font-weight:800;font-size:11px;color:#ffe0a0;letter-spacing:.01em;white-space:nowrap;flex:none}'
    + '.fv2-chip{flex:1 1 0;min-width:0;display:flex;align-items:center;justify-content:center;gap:3px;height:35px;border-radius:11px;border:1.5px solid rgba(201,162,83,.45);background:rgba(255,255,255,.05);color:#d8c9ae;font-family:var(--font-title,serif);font-weight:800;font-size:12.5px;letter-spacing:0;white-space:nowrap;overflow:hidden}'
    + '.fv2-chip .emo{font-size:12.5px}'
    + '.fv2-chip.on{border-color:#ffe9a8;color:#2a1606;background:linear-gradient(180deg,#fff0b8 0%,#ffc94f 52%,#d89a2a 100%);box-shadow:0 0 14px rgba(255,205,95,.55),inset 0 1px 0 rgba(255,255,230,.8);transform:translateY(-1px)}'
    + '.fv2-chip.on::after{content:"\\2713";font-family:var(--font-num,serif);font-weight:800;font-size:11px;margin-left:1px}'
    + '.fv2-ring-wrap{display:flex;align-items:center;justify-content:center;gap:12px;padding:5px 0 3px}'
    + '.fv2-ring-side{width:64px;text-align:center;flex:none}'
    + '.fv2-ring-side b{display:block;font-family:var(--font-num,serif);font-weight:800;font-size:10.5px;letter-spacing:.14em;color:#c9b795}'
    + '.fv2-ring-side em{display:block;font-style:normal;font-family:var(--font-num,serif);font-weight:800;font-size:21px;line-height:1.05;color:#ffe2a6;text-shadow:0 0 10px rgba(255,200,110,.45)}'
    + '.fv2-ring-side.right em{color:#ffd268}'
    + '.fv2-ring{position:relative;width:130px;height:130px;flex:none;border-radius:50%;display:grid;place-items:center;background:radial-gradient(circle at 50% 45%,rgba(90,44,30,.55) 0%,rgba(30,14,30,.85) 62%,rgba(12,7,18,.95) 100%);box-shadow:0 0 22px rgba(255,190,80,.45),inset 0 0 18px rgba(0,0,0,.65);cursor:pointer;touch-action:manipulation}'
    + '.fv2-ring .track{position:absolute;inset:0;border-radius:50%;background:conic-gradient(from 210deg,#fff2b0 0deg,#ffc24a 78deg,#c97a1c 150deg,#6a3a14 230deg,#ffd268 310deg,#fff2b0 360deg);-webkit-mask:radial-gradient(circle,transparent 0 52px,#000 53px 64px,transparent 65px);mask:radial-gradient(circle,transparent 0 52px,#000 53px 64px,transparent 65px)}'
    + '.fv2-ring .track2{position:absolute;inset:0;border-radius:50%;background:conic-gradient(from 210deg,rgba(255,250,220,.95) 0deg,rgba(255,200,90,.05) 34deg,transparent 60deg,transparent 250deg,rgba(255,240,180,.9) 360deg);-webkit-mask:radial-gradient(circle,transparent 0 52px,#000 53px 64px,transparent 65px);mask:radial-gradient(circle,transparent 0 52px,#000 53px 64px,transparent 65px);filter:drop-shadow(0 0 6px rgba(255,220,140,.95));animation:fv2-spin 3.2s linear infinite}'
    + '@keyframes fv2-spin{0%{transform:rotate(0)}100%{transform:rotate(360deg)}}'
    + '.fv2-ring .ticks{position:absolute;inset:-7px;border-radius:50%;border:1.5px dashed rgba(255,224,150,.45)}'
    + '.fv2-ring .shrink{position:absolute;inset:0;border-radius:50%;border:3px solid #fff2b0;box-shadow:0 0 14px rgba(255,220,130,.95),inset 0 0 10px rgba(255,220,130,.5);pointer-events:none;opacity:0;will-change:transform,opacity}'
    + '.fv2-ring .core{position:relative;z-index:3;width:94px;height:94px;border-radius:50%;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;background:radial-gradient(circle at 50% 34%,#fff3c2 0%,#ffcb52 46%,#c47a1e 100%);border:2px solid #fff6d4;box-shadow:inset 0 2px 0 rgba(255,255,235,.8),inset 0 -4px 8px rgba(120,60,10,.55),0 0 20px rgba(255,200,90,.8);pointer-events:none}'
    + '.fv2-ring .core b{font-family:var(--font-title,serif);font-weight:900;font-size:28px;line-height:1;color:#3a1c06;letter-spacing:.01em;text-shadow:0 1px 0 rgba(255,245,205,.7)}'
    + '.fv2-ring .core i{font-style:normal;font-family:var(--font-title,serif);font-weight:800;font-size:11px;line-height:1;color:#5a2c08;letter-spacing:.05em}'
    + '.fv2-ring.hit .core{animation:fv2-corehit .42s cubic-bezier(.2,1.5,.4,1)}'
    + '@keyframes fv2-corehit{0%{transform:scale(1)}40%{transform:scale(1.12);filter:brightness(1.3)}100%{transform:scale(1)}}'
    + '.fv2-ring-cap{text-align:center;font-family:var(--font-title,serif);font-weight:800;font-size:11.5px;letter-spacing:.01em;color:#ffe2a6;line-height:1.2;margin-top:-1px}'
    /* 결과 페이지 */
    + '.fv2-result-page{justify-content:flex-start;gap:10px}'
    + '.fv2-result-center{display:flex;flex-direction:column;align-items:center;gap:8px;text-align:center;width:100%;margin:auto 0}'
    + '.fv2-rank{font-family:var(--font-num,serif);font-weight:800;font-size:11.5px;letter-spacing:.16em;color:#d8bd86}'
    + '.fv2-big{font-family:var(--font-title,serif);font-weight:900;font-size:40px;line-height:1.1;color:#ffe6a8;margin:0;text-shadow:0 3px 0 #5a2c10,0 0 20px rgba(255,200,100,.5)}'
    + '.fv2-rpanel{width:100%;text-align:left;border:1px solid rgba(201,162,83,.45);border-radius:14px;background:linear-gradient(180deg,rgba(36,22,50,.92),rgba(15,9,25,.95));padding:11px 13px;box-shadow:0 4px 16px rgba(0,0,0,.5),inset 0 1px 0 rgba(255,232,176,.12)}'
    + '.fv2-rpanel h4{margin:0 0 5px;font-family:var(--font-title,serif);font-weight:800;font-size:13px;color:#ffe8b0;letter-spacing:.02em}'
    + '.fv2-rpanel p{margin:0 0 9px;font-size:11.5px;line-height:1.65;color:#d8c9ae;word-break:keep-all}'
    + '.fv2-rpanel p b{color:#ffe2a6}'
    + 'html[lang="en"] .fv2-title{font-size:16.5px}'
    + 'html[lang="en"] .fv2-bracket-page .fv2-title{font-size:15px}'
    + 'html[lang="en"] .fv2-fcard .tx b{font-size:16px}'
    + 'html[lang="en"] .fv2-waitseat .ws-name{font-size:8.6px;padding:3px 6px 2px}'
    + 'html[lang="en"] .fv2-cut-match{font-size:9.5px}'
    + 'html[lang="en"] .fv2-bigbtn b{font-size:14.5px}');

  /* ============================================================
     데이터 — 종목 · 라이벌 · 대사
     ============================================================ */
  var KIND_GROUP = { fight: 'combat', duel: 'combat', art: 'stage', beauty: 'stage', ball: 'stage', poem: 'stage' };
  var KIND_KO = { fight: '무투 대회', duel: '친선 검술제', art: '예술 경연', beauty: '왕국 미인 대회', ball: '왕실 무도회', poem: '봄날 백일장' };
  var KIND_EN = { fight: 'Martial Tournament', duel: 'Friendly Fencing Meet', art: 'Arts Competition', beauty: 'Kingdom Beauty Pageant', ball: 'Royal Ball', poem: 'Spring Poetry Contest' };
  var SHORT_KO = { fight: '무투 대회', duel: '친선 검술제', art: '예술 경연', beauty: '미인 대회', ball: '왕실 무도회', poem: '봄날 백일장' };
  var SHORT_EN = { fight: 'Martial Tournament', duel: 'Fencing Meet', art: 'Arts Competition', beauty: 'Beauty Pageant', ball: 'Royal Ball', poem: 'Poetry Contest' };
  var FEST_EN = { '왕국 수확제': 'Kingdom Harvest Festival', '봄 왕국 축전': 'Spring Kingdom Festival' };
  var RV = {
    kailyn: { id: 'kailyn', n: '카일린', nEn: 'Kailyn', f: '기사단', fEn: 'The Knights', tag: '기사단 · 검', tagEn: 'The Knights · Sword', por: 'rv_por_kailyn', spr: 'rv_fest_kailyn_battle', sprCls: '',
      line: '검은 말보다 빠르지.\n이번엔 진심으로 상대해 주마!', lineEn: 'Faster than any horse.\nThis time, no holding back!' },
    berna: { id: 'berna', n: '베르나', nEn: 'Verna', f: '용병', fEn: 'Mercenary', tag: '용병 · 검', tagEn: 'Mercenary · Blade', por: 'rv_por_berna', spr: 'rv_fest_berna_battle', sprCls: 'foe-b',
      line: '사람을 이기는 건 돈이 아니라 배짱이야.\n무대 위에서도 다르지 않지!', lineEn: "Guts beat gold in a fight.\nLet's see what you've got!" },
    lowen: { id: 'lowen', n: '로웬', nEn: 'Lowen', f: '성문 수비대', fEn: 'The Gate Watch', tag: '성문 수비대', tagEn: 'The Gate Watch', por: 'rv_por_lowen' },
    lea: { id: 'lea', n: '레아', nEn: 'Lea', f: '공작가', fEn: 'The Ducal House', tag: '공작가', tagEn: 'The Ducal House', por: 'rv_por_lea', spr: 'rv_fest_lea_wait',
      line: '반 걸음 앞에서 기다릴게요.\n오늘도 제가 빛나겠어요.', lineEn: "I'll wait half a step ahead.\nI'll be the one shining." },
    ethan: { id: 'ethan', n: '에단', nEn: 'Ethan', f: '음유시인', fEn: 'The Minstrel', tag: '음유시인', tagEn: 'The Minstrel', por: 'rv_por_ethan' },
    mirel: { id: 'mirel', n: '미렐', nEn: 'Mirelle', f: '궁정 화공', fEn: 'Court Painter', tag: '궁정 화공', tagEn: 'Court Painter', por: 'rv_por_mirel', spr: 'rv_fest_mirel_wait',
      line: '색은 거짓말을 하지 않으니까요.\n제 무대를 지켜보세요.', lineEn: 'Colors never lie.\nWatch what I paint today.' }
  };
  var CAPS = {
    ball: [['1회전 · 왈츠의 첫 걸음', 'Turn 1 · First step of the waltz'], ['2회전 · 홀을 가르는 회전', 'Turn 2 · Spinning across the hall'], ['3회전 · 마지막 소절, 손끝까지', 'Turn 3 · Final bar, down to her fingertips']],
    art: [['1절 · 첫 음이 홀에 울리고', 'Verse 1 · The first note rings out'], ['2절 · 빛이 고조되고', 'Verse 2 · The light swells'], ['3절 · 마지막 음이 별을 그리고', 'Verse 3 · The last note draws a star']],
    beauty: [['런웨이 · 첫 걸음', 'Runway · The first step'], ['런웨이 · 중앙에서 한 바퀴', 'Runway · A turn at center stage'], ['런웨이 · 마지막 포즈', 'Runway · The final pose']],
    poem: [['첫 구절 · 붓을 들고', 'First verse · Brush in hand'], ['둘째 구절 · 꽃잎이 흩날리고', 'Second verse · Petals drift down'], ['마지막 구절 · 낭송이 끝나고', 'Last verse · The recitation ends']]
  };
  var BEATS = 3;

  /* ============================================================
     상태 · 레이어
     ============================================================ */
  var F = null;
  var GEN = 0;
  function layer() {
    var el = $('festLayer');
    if (el) return el;
    el = document.createElement('div');
    el.id = 'festLayer';
    el.className = 'fv2-layer';
    el.setAttribute('data-noi18n', '');
    el.hidden = true;
    document.body.appendChild(el);
    return el;
  }
  function stopRaf() { if (F && F.raf) { try { cancelAnimationFrame(F.raf); } catch (e) { } F.raf = null; } }
  function close() {
    stopRaf();
    GEN++;
    F = null;
    var el = $('festLayer');
    if (el) { el.hidden = true; el.innerHTML = ''; }
  }
  function meName() {
    var s = S(); var nm = (s && s.name) || '세라';
    if (!isEn()) return nm;
    return ({ '세라': 'Sera' })[nm] || nm;
  }
  function rvName(rv) { return isEn() ? rv.nEn : rv.n; }
  function rvField(rv) { return isEn() ? rv.fEn : rv.f; }
  function rvTag(rv) { return isEn() ? rv.tagEn : rv.tag; }
  function rvLine(rv) { return isEn() ? rv.lineEn : rv.line; }
  function labelOf() { return isEn() ? (KIND_EN[F.kind] || 'Stage') : ((F.opt && F.opt.label) || KIND_KO[F.kind] || '무대'); }
  function labelShort() { return isEn() ? (SHORT_EN[F.kind] || 'Stage') : (SHORT_KO[F.kind] || labelOf()); }
  function festNameOf() {
    /* 2026-12-23 — 축제 이름을 못 받았을 때 결투(친선 검술제)까지 '왕국 수확제/Harvest Festival'로 잘못 표시되던 문제 */
    var fb = (F.kind === 'duel' || F.kind === 'ball' || F.kind === 'poem') ? '봄 왕국 축전' : '왕국 수확제';
    var n = (F.opt && F.opt.festName) || fb;
    return isEn() ? (FEST_EN[n] || n) : n;
  }
  function stageName() { return F.round === 0 ? L('준결승', 'Semifinal') : L('결승', 'Final'); }
  function roundBadge() { return F.round === 0 ? 'ROUND 1' : 'ROUND 3'; }
  function footHtml() { return '<footer class="fv2-foot">© 2026 흑풍동자(wins1983). All rights reserved.</footer>'; }
  function headerHtml() {
    var kicker = isEn()
      ? ('Starlight Capital · ' + labelShort())
      : ('별빛 왕도 · ' + festNameOf() + ' ' + labelOf());
    return '<header class="fv2-top">'
      + '<div class="fv2-kicker">' + esc(kicker) + '</div>'
      + '<div class="fv2-title-row"><h1 class="fv2-title">' + esc(labelShort()) + ' <span class="dot">·</span> ' + esc(stageName()) + '</h1>'
      + '<span class="fv2-round">' + roundBadge() + '</span></div>'
      + '</header>';
  }
  function heroStageKey() {
    var st = 'late'; try { st = RG.stageOf(S().age); } catch (e) { }
    if (st === 'late') return { img: 'rv_fest_hero_stage' };
    return { sheet: st === 'child' ? 'rv_spr_hero_girl' : 'rv_spr_hero_youth', row: 0, col: 0 };
  }
  function heroBattleKey() {
    var st = 'late'; try { st = RG.stageOf(S().age); } catch (e) { }
    if (st === 'late') return { img: 'rv_fest_hero_battle' };
    return { sheet: st === 'child' ? 'rv_spr_hero_girl' : 'rv_spr_hero_youth', row: 2, col: 0 };
  }
  function specHtml(spec) {
    if (spec.img) return '<img src="' + A(spec.img) + '" alt="" draggable="false">';
    var bx = (spec.col * 100 / 3).toFixed(2), by = (spec.row * 100 / 3).toFixed(2);
    return '<div class="fv2-sheetimg" style="background-image:url(\'' + A(spec.sheet) + '\');background-position:' + bx + '% ' + by + '%"></div>';
  }
  function petInfo() {
    try {
      if (!window.RG_PET || !RG_PET.hasPet()) return null;
      var id = RG_PET.petId(); var p = RG_PET.ensure(); var st = RG_PET.stageOf(p.bond);
      /* 4단계 — 수확제 무대에서도 고해상도 16비트 펫(rv_pet_*.webp)으로 선명하게 */
      var hiUri = (RG_PET.hiUri ? RG_PET.hiUri(id) : '');
      var uri = hiUri || RG_PET.imgUri(id, st);
      if (!uri) { try { var cv = RG_PET.canvasFor(id, st, 96); if (cv) uri = cv.toDataURL('image/png'); } catch (e1) { } }
      if (!uri) return null;
      return { uri: uri, hi: !!hiUri, nm: RG_PET.name(), st: st, id: id };
    } catch (e) { return null; }
  }
  function preload(keys) {
    for (var i = 0; i < keys.length; i++) { try { var im = new Image(); im.decoding = 'async'; im.src = A(keys[i]); } catch (e) { } }
  }
  function placeJudges() {
    var stage = document.querySelector('#festLayer .fv2-stage');
    if (!stage || !stage.querySelector('.fv2-jb')) return;
    var w = stage.clientWidth, h = stage.clientHeight;
    if (!w || !h) return;
    var s = Math.max(w / 1152, h / 864);
    var ox = (w - 1152 * s) / 2, oy = (h - 864 * s) / 2;
    /* 심사위원 머리 중심 (원화 1152×864 기준 — 확정 시안 좌표) */
    var pts = [[478, 322], [574, 322], [665, 330]];
    var bs = stage.querySelectorAll('.fv2-jb');
    for (var i = 0; i < bs.length && i < pts.length; i++) {
      bs[i].style.left = Math.round(ox + pts[i][0] * s) + 'px';
      bs[i].style.top = Math.round(oy + pts[i][1] * s - bs[i].offsetHeight - 7) + 'px';
    }
  }
  try { window.addEventListener('resize', function () { placeJudges(); }); } catch (eR) { }
  try {
    document.addEventListener('rg-lang', function () {
      if (!F) return;
      if (F.phase === 'bracket') showBracket();
      else if (F.phase === 'final') showFinalPage();
    });
  } catch (eL) { }

  /* ============================================================
     진입점 — RG_FEST.run(kind, opt, cb)
     opt: { label, festName, score, need, age, auto }
     cb({ rank, score, rival })  rank 1=우승 2=준우승 3=참가
     ============================================================ */
  function run(kind, opt, cb) {
    opt = opt || {};
    var group = KIND_GROUP[kind] || 'stage';
    var me = { me: true, n: (S() && S().name) || '세라', por: 'rv_por_sera' };
    var semiA, semiB, finalOpp;
    if (group === 'combat') { semiA = [me, RV.berna]; semiB = [RV.kailyn, RV.lowen]; finalOpp = RV.kailyn; }
    else { semiA = [me, RV.mirel]; semiB = [RV.lea, RV.ethan]; finalOpp = RV.lea; }
    GEN++;
    F = {
      gen: GEN, kind: kind, group: group, opt: opt, cb: cb, me: me,
      semiA: semiA, semiB: semiB, finalOpp: finalOpp,
      need: Math.max(1, opt.need || 100), score: Math.max(1, opt.score || (opt.need || 100) * 0.9),
      round: 0, myWins: 0, lastScore: 0, foePower: Math.round((opt.need || 100) * 0.95),
      phase: 'bracket', raf: null, duel: null, show: null, auto: !!opt.auto
    };
    var el = layer();
    el.hidden = false;
    el.scrollTop = 0;
    /* 지연 로딩: 무대 원화 · 초상화를 이때 미리 받아 둔다 */
    preload(['rv_fest_arena', 'rv_fest_stage', 'rv_por_sera', 'rv_por_berna', 'rv_por_mirel', 'rv_por_kailyn', 'rv_por_lowen', 'rv_por_lea', 'rv_por_ethan',
      'rv_fest_hero_battle', 'rv_fest_kailyn_battle', 'rv_fest_berna_battle', 'rv_fest_hero_stage', 'rv_fest_lea_wait', 'rv_fest_mirel_wait']);
    if (F.auto) { autoRun(); return; }
    sfx('fanfare');
    showBracket();
  }

  function autoRun() {
    /* 한 달 연속 실행: 연출 없이 토너먼트 확률만 계산 */
    var myP = F.score / F.need;
    var winSemi = Math.random() < clamp(0.35 + (myP - 0.9) * 0.9, 0.15, 0.985);
    var winFinal = Math.random() < clamp(0.3 + (myP - 1.0) * 0.85, 0.12, 0.975);
    var rank = winSemi ? (winFinal ? 1 : 2) : 3;
    var rv = Math.round(F.need * (0.95 + Math.random() * 0.1));
    var out = { rank: rank, score: Math.round(F.score), rival: rv };
    var cb2 = F.cb;
    close();
    setTimeout(function () { cb2(out); }, 1);
  }

  /* ============================================================
     ① 대진표 & 라이벌 입장 컷인
     ============================================================ */
  function porHtml(rv, alt) {
    var key = rv.me ? 'rv_por_sera' : rv.por;
    return '<span class="por"><img src="' + A(key) + '" alt="' + esc(alt || '') + '" draggable="false"></span>';
  }
  function fcardHtml(rv, cls, nameOverride) {
    var isMe = !!rv.me;
    var nm = isMe ? (nameOverride || meName()) : rvName(rv);
    var sub = isMe ? (F.group === 'combat' ? L('나 · 검술', 'Me · Sword') : L('나 · 무대', 'Me · Stage')) : rvField(rv);
    return '<div class="fv2-fcard ' + (cls || '') + '">' + porHtml(rv, nm)
      + '<div class="tx"><b>' + esc(nm) + '</b><i>' + esc(sub) + '</i></div></div>';
  }
  function showBracket() {
    if (!F) return;
    stopRaf();
    F.phase = 'bracket'; F.duel = null; F.show = null;
    var el = layer();
    var r0 = F.round === 0;
    var sA = F.semiA, sB = F.semiB;
    var A1 = sA[0], B1 = sA[1], A2 = sB[0], B2 = sB[1];
    var finA = r0 ? L('준결승 A 승자', 'Semifinal A winner') : null;
    var finB = r0 ? L('준결승 B 승자', 'Semifinal B winner') : null;
    var cut = r0 ? B1 : F.finalOpp;
    var seedTxt = r0 ? L('준결승 상대 · 2번 시드', 'Semifinal Rival · Seed 2') : L('결승 예상 상대 · 1번 시드', 'Projected Finalist · Seed 1');
    var matchLabel = r0 ? L('예상 매치업 · ', 'Projected Matchup · ') : L('결승 매치업 · ', 'Final Matchup · ');
    var q = rvLine(cut).split('\n').map(function (x) { return esc(x); }).join('<br>');
    var subLine = isEn()
      ? ('Four of the eight <b>' + esc(festNameOf()) + '</b> entrants step onto the <b>' + esc(labelOf()) + '</b> stage today.<br>Two semifinals, then the final.')
      : (esc(festNameOf()) + ' 출전 <b>8인</b> 중, 이번 종목 <b>' + esc(labelOf()) + '</b>에 오르는 4인입니다.<br>준결승 두 경기, 그리고 결승.');
    var h = '<div class="fv2-phone fv2-bracket-page">'
      + '<header class="fv2-top">'
      + '<div class="fv2-kicker">' + esc(isEn() ? ('Starlight Capital · ' + festNameOf()) : ('별빛 왕도 · ' + festNameOf() + ' 토너먼트')) + '</div>'
      + '<div class="fv2-title-row"><h1 class="fv2-title">' + esc(labelShort()) + ' <span class="dot">·</span> ' + esc(L('대진표', 'Bracket')) + '</h1>'
      + '<span class="fv2-round">' + esc(L('4인 출전', '4 Entrants')) + '</span></div>'
      + '<p class="fv2-sub">' + subLine + '</p>'
      + '</header>'
      + '<section class="fv2-brk">'
      + '<div class="fv2-match"><div class="fv2-mlabel"><span class="mk">' + esc(L('준결승 A', 'Semifinal A')) + '</span>'
      + (r0 ? '<em class="mychip">' + esc(L('내 경기', 'My Match')) + '</em>' : '')
      + '<span class="mtag">FIRST MATCH</span></div>'
      + '<div class="fv2-mrow">' + fcardHtml(A1, r0 ? 'me' : 'me win', null) + '<span class="fv2-vs">VS</span>' + fcardHtml(B1, r0 ? '' : 'lose', null) + '</div></div>'
      + '<div class="fv2-match"><div class="fv2-mlabel"><span class="mk">' + esc(L('준결승 B', 'Semifinal B')) + '</span><span class="mtag">SECOND MATCH</span></div>'
      + '<div class="fv2-mrow">' + fcardHtml(A2, r0 ? '' : 'win', null) + '<span class="fv2-vs">VS</span>' + fcardHtml(B2, r0 ? '' : 'lose', null) + '</div></div>'
      + '<div class="fv2-conn"><span></span><em></em></div>'
      + '<div class="fv2-finalrow"><span class="fv2-flabel">' + esc(L('결승', 'Final')) + '</span>'
      + (r0 ? '<div class="fv2-fslot">' + esc(finA) + '</div>' : '<div class="fv2-fslot me">' + esc(meName()) + '</div>')
      + '<span class="fv2-fvs">VS</span>'
      + (r0 ? '<div class="fv2-fslot">' + esc(finB) + '</div>' : '<div class="fv2-fslot">' + esc(rvName(F.finalOpp)) + '</div>')
      + '</div></section>'
      + '<section class="fv2-cutin">'
      + '<div class="fv2-cut-head"><span class="ck">' + esc(L('라이벌 입장 컷인', 'RIVAL ENTRANCE')) + '</span><em class="seed">' + esc(seedTxt) + '</em></div>'
      + '<div class="fv2-cut-body">'
      + '<div class="fv2-cut-por"><img src="' + A(cut.por) + '" alt="' + esc(rvName(cut)) + '" draggable="false"></div>'
      + '<div class="fv2-cut-tx">'
      + '<div class="fv2-cut-name"><b>' + esc(rvName(cut)) + '</b><i>' + esc(rvTag(cut)) + '</i></div>'
      + '<p class="fv2-quote"><span class="q">“</span>' + q + '<span class="q">”</span></p>'
      + '<div class="fv2-cut-match">' + esc(matchLabel) + '<b>' + esc(meName()) + '</b><span class="x">VS</span><b>' + esc(rvName(cut)) + '</b></div>'
      + '</div></div></section>'
      + '<button class="fv2-btn-go" id="fv2Go">' + esc(r0 ? L('준결승 무대에 오른다', 'Enter the Semifinal Stage') : L('결승 무대에 오른다', 'Enter the Final Stage')) + ' <span class="ar">▶</span></button>'
      + footHtml()
      + '</div>';
    el.innerHTML = h;
    el.scrollTop = 0;
    var go = $('fv2Go');
    if (go) go.onclick = function () { sfx('click'); startMatch(F.round); };
  }

  /* ============================================================
     경기 시작 — 준결승(round 0) / 결승(round 1)
     ============================================================ */
  function startMatch(idx) {
    if (!F) return;
    F.round = idx;
    F.phase = 'match';
    var foe = idx === 0 ? F.semiA[1] : F.finalOpp;
    F.foe = foe;
    F.foePower = Math.round(F.need * (idx === 0 ? 0.9 + Math.random() * 0.14 : 0.97 + Math.random() * 0.12));
    if (F.group === 'combat') startDuel(foe);
    else startStage(foe);
  }

  function floatAt(stage, xPct, yPct, txt, col, size, cls) {
    if (!stage) return;
    var el = document.createElement('div');
    el.className = 'fv2-float' + (cls ? ' ' + cls : '');
    el.textContent = txt;
    el.style.left = xPct + '%';
    el.style.top = yPct + '%';
    if (col) el.style.color = col;
    if (size) el.style.fontSize = size + 'px';
    stage.appendChild(el);
    setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 950);
  }
  function retrigger(el, cls, ms) {
    if (!el) return;
    el.classList.remove(cls);
    void el.offsetWidth;
    el.classList.add(cls);
    if (ms) setTimeout(function () { if (el) el.classList.remove(cls); }, ms);
  }
  function showEndOverlay(win, sub) {
    var stage = document.querySelector('#festLayer .fv2-stage');
    if (!stage) return;
    var b = document.createElement('div');
    b.className = 'fv2-endov';
    b.innerHTML = '<b class="big">' + esc(win ? L('승리!', 'Victory!') : L('패배…', 'Defeat…')) + '</b>' + (sub ? '<span class="sub">' + esc(sub) + '</span>' : '');
    stage.appendChild(b);
  }

  /* ============================================================
     ②-a 무투 대회 · 검술제 — 실시간 패링 액션
     ============================================================ */
  var DWIND = 620, DLUNGE = 215, DSHIELD = 520, DSHIELD_CD = 900, DATK_CD = 185, DPERFECT = 280;
  function burstSvg() {
    return '<svg class="burst" viewBox="0 0 172 172">'
      + '<defs><radialGradient id="fv2cg" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="#ffffff" stop-opacity="1"/><stop offset="38%" stop-color="#fff3a8" stop-opacity=".95"/><stop offset="72%" stop-color="#ffb23c" stop-opacity=".55"/><stop offset="100%" stop-color="#ff7a1c" stop-opacity="0"/></radialGradient>'
      + '<filter id="fv2glow" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="2.6" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>'
      + '<circle cx="86" cy="86" r="86" fill="url(#fv2cg)" opacity=".85"/>'
      + '<polygon filter="url(#fv2glow)" fill="#ffd45a" fill-opacity=".92" stroke="#fff6cf" stroke-width="2.2" points="86.0,4.0 93.8,57.0 127.0,15.0 107.2,64.8 157.0,45.0 115.0,78.2 168.0,86.0 115.0,93.8 157.0,127.0 107.2,107.2 127.0,157.0 93.8,115.0 86.0,168.0 78.2,115.0 45.0,157.0 64.8,107.2 15.0,127.0 57.0,93.8 4.0,86.0 57.0,78.2 15.0,45.0 64.8,64.8 45.0,15.0 78.2,57.0"/>'
      + '<polygon fill="#fffbe0" stroke="#fff" stroke-width="1.4" opacity=".95" points="105.9,38.0 100.1,71.9 134.0,66.1 106.0,86.0 134.0,105.9 100.1,100.1 105.9,134.0 86.0,106.0 66.1,134.0 71.9,100.1 38.0,105.9 66.0,86.0 38.0,66.1 71.9,71.9 66.1,38.0 86.0,66.0"/>'
      + '<circle cx="86" cy="86" r="17" fill="#ffffff"/>'
      + '<path d="M18 86 A68 68 0 0 1 86 18" fill="none" stroke="#fff8d8" stroke-width="3.2" stroke-linecap="round" opacity=".9"/>'
      + '<path d="M154 86 A68 68 0 0 1 118 145" fill="none" stroke="#ffe6a0" stroke-width="2.4" stroke-linecap="round" opacity=".75"/>'
      + '</svg>';
  }
  function sparkSvg(style, color) {
    return '<svg class="fv2-spark" style="' + style + '" viewBox="0 0 24 24" fill="currentColor"><path d="M12 1.5 14.2 9.8 22.5 12l-8.3 2.2L12 22.5l-2.2-8.3L1.5 12l8.3-2.2z"/></svg>';
  }

  function startDuel(foe) {
    try { if (RG.bgmScene) RG.bgmScene('festival'); } catch (e) { sfx('ok'); }
    var isFinal = F.round === 1;
    /* 2026-12-22 밸런스: 압도적 실력(score/need)이 승률로 이어지도록 상한을 넓히고
       우세할수록 아군 HP·공격이 커지고 상대 HP·공격이 줄어든다 (ratio 1.0 = 기존과 동일) */
    var ratio = clamp(F.score / F.need, 0.35, 3.0);
    var adv = (ratio - 1.0);
    var myMax = Math.round((150 + 45 * Math.min(ratio, 1.5)) * clamp(1 + Math.max(0, adv) * 0.55, 1, 2.3));
    var foeBase = clamp(F.foePower / F.need, 0.35, 1.5);
    var foeShrink = clamp(1 - Math.max(0, adv) * 0.28, 0.6, 1);
    var foeMax = Math.round((150 + 70 * foeBase) * (isFinal ? 1.15 : 1) * foeShrink);
    var pet = petInfo();
    var d = F.duel = {
      gen: F.gen, meHp: myMax, meMax: myMax, foeHp: foeMax, foeMax: foeMax, gauge: 0,
      atk: Math.max(4, Math.round(myMax * 0.05 * clamp(1 + Math.max(0, adv) * 0.45, 1, 2.4))),
      foeAtk: Math.round(foeMax * 0.11 * clamp(1 - Math.max(0, adv) * 0.22, 0.65, 1)),
      pet: pet, petBonus: pet ? (5 + pet.st * 5) : 0, phase: 'intro', tIntro: now() + 650,
      foeState: 'idle', nextAtk: 0, windEnd: 0, lungeEnd: 0, idleEnd: 0,
      shieldStart: 0, shieldUntil: 0, shieldCd: 0, lastAtk: 0, atkFlip: false, over: false
    };
    var meSpr = heroBattleKey();
    var petHtml = pet ? '<img class="fv2-pet" id="fv2Pet" src="' + pet.uri + '" alt="" draggable="false"><div class="fv2-pet-cheer" id="fv2petCheer">✨ ' + esc(L('응원!', 'Cheer!')) + '</div>' : '';
    var finLabel = pet ? L('합동 필살', 'Joint Finisher') : L('필살 일격', 'Finisher Strike');
    var finSub = pet ? L('파트너와 함께', 'With your partner') : L('혼자 힘으로', 'On her own');
    var el = layer();
    el.innerHTML = '<div class="fv2-phone match">'
      + headerHtml()
      + '<section class="fv2-bar-row">'
      + '<div class="side me"><div class="nm"><b>' + esc(meName()) + '</b><span>HP</span><em id="fv2MeNum">' + myMax + '<small>/' + myMax + '</small></em></div>'
      + '<div class="bar"><i id="fv2MeBar" style="width:100%"></i></div></div>'
      + '<div class="fv2-bar-mid">VS</div>'
      + '<div class="side foe"><div class="nm"><b>' + esc(rvName(foe)) + '</b><span>HP</span><em id="fv2FoeNum">' + foeMax + '<small>/' + foeMax + '</small></em></div>'
      + '<div class="bar"><i id="fv2FoeBar" style="width:100%"></i></div></div>'
      + '</section>'
      + '<section class="fv2-stage" id="fv2Stage">'
      + '<div class="art arena" style="background-image:url(\'' + A('rv_fest_arena') + '\')"></div>'
      + '<div class="vig"></div>'
      + petHtml
      + '<div class="fv2-fighter hero" id="fv2Hero"><div class="shad"></div>' + specHtml(meSpr) + '<span class="fv2-plate">' + esc(meName()) + '</span></div>'
      + '<div class="fv2-fighter foe ' + (foe.sprCls || '') + '" id="fv2Foe"><div class="shad"></div><img src="' + A(foe.spr) + '" alt="" draggable="false">'
      + '<div class="fv2-warn" id="fv2Warn"><span class="bang">!</span><span class="wl">' + esc(L('돌진 경고', 'Charge Warning')) + '</span></div>'
      + '<span class="fv2-plate">' + esc(rvName(foe)) + '</span></div>'
      + '<div class="fv2-clash" id="fv2Clash">' + burstSvg() + '<div class="fv2-clang"><span class="big">CLANG!</span><span class="sub" id="fv2ClangSub">' + esc(L('패링 성공!', 'Parry!')) + '</span></div></div>'
      + '<div class="fv2-flash" id="fv2Flash"></div>'
      + '<div class="frame"></div>'
      + '</section>'
      + '<section class="fv2-panel">'
      + '<div class="fv2-gauge-row"><span class="lab">⚡ ' + esc(L('환호 게이지', 'Cheer Gauge')) + '</span><span class="hint">' + esc(L('가득 차면 크리티컬!', 'Full = Critical!')) + '</span><span class="pct" id="fv2Pct">0%</span></div>'
      + '<div class="fv2-gauge"><i id="fv2Gauge"></i><div class="seg"></div><span class="full">CRITICAL</span></div>'
      + '<div class="fv2-btns3">'
      + '<button class="fv2-bigbtn atk" id="fv2Atk"><span class="em">⚔️</span><b>' + esc(L('연타 공격', 'Quick Slash')) + '</b><i>' + esc(L('빠르게 몰아친다', 'Press in fast')) + '</i></button>'
      + '<button class="fv2-bigbtn par" id="fv2Par"><span class="em">🛡️</span><b>' + esc(L('패링', 'Parry')) + ' <small>' + esc(L('(방어)', '(Guard)')) + '</small></b><i>' + esc(L('받아넘긴다', 'Turn it aside')) + '</i></button>'
      + '<button class="fv2-bigbtn fin" id="fv2Fin"><span class="star">★</span><span class="em">💥</span><b>' + esc(finLabel) + '</b><i>' + esc(finSub) + '</i></button>'
      + '</div></section>'
      + footHtml()
      + '</div>';
    var atk = $('fv2Atk'), par = $('fv2Par'), fin = $('fv2Fin');
    if (atk) atk.addEventListener('pointerdown', function (e) { e.preventDefault(); sfx('click'); duelAttack(); });
    if (par) par.addEventListener('pointerdown', function (e) { e.preventDefault(); duelParry(); });
    if (fin) fin.addEventListener('pointerdown', function (e) { e.preventDefault(); duelFinisher(); });
    updateDuelBars();
    duelLoop();
  }

  function duelEls() {
    var d = F && F.duel;
    if (!d) return null;
    return {
      stage: $('fv2Stage'), hero: $('fv2Hero'), foe: $('fv2Foe'), warn: $('fv2Warn'),
      meBar: $('fv2MeBar'), foeBar: $('fv2FoeBar'), meNum: $('fv2MeNum'), foeNum: $('fv2FoeNum'),
      gauge: $('fv2Gauge'), pct: $('fv2Pct'), atk: $('fv2Atk'), par: $('fv2Par'), fin: $('fv2Fin'),
      clash: $('fv2Clash'), clangSub: $('fv2ClangSub'), flash: $('fv2Flash'), pet: $('fv2Pet')
    };
  }
  function updateDuelBars() {
    var d = F && F.duel, e = duelEls();
    if (!d || !e) return;
    var me = Math.max(0, Math.ceil(d.meHp)), foe = Math.max(0, Math.ceil(d.foeHp));
    if (e.meBar) e.meBar.style.width = clamp(d.meHp / d.meMax * 100, 0, 100) + '%';
    if (e.foeBar) e.foeBar.style.width = clamp(d.foeHp / d.foeMax * 100, 0, 100) + '%';
    if (e.meNum) e.meNum.innerHTML = me + '<small>/' + d.meMax + '</small>';
    if (e.foeNum) e.foeNum.innerHTML = foe + '<small>/' + d.foeMax + '</small>';
    paintGauge(d, e);
  }
  function paintGauge(d, e) {
    e = e || duelEls();
    if (!e) return;
    var g = clamp(Math.round(d.gauge), 0, 100);
    if (e.gauge) e.gauge.style.width = g + '%';
    if (e.pct) e.pct.textContent = g + '%';
    if (e.fin) { if (g >= 100) e.fin.classList.add('ready'); else e.fin.classList.remove('ready'); }
  }
  function duelLoop() {
    var d = F && F.duel;
    if (!d) return;
    var t = now();
    if (d.phase === 'intro' && t >= d.tIntro) {
      d.phase = 'fight'; d.foeState = 'idle'; d.nextAtk = t + 850 + Math.random() * 650;
    }
    if (d.phase === 'fight') {
      var e = duelEls();
      if (!e) return;
      if (d.foeState === 'idle' && t >= d.nextAtk) {
        d.foeState = 'windup'; d.windEnd = t + DWIND;
        retrigger(e.foe, 'windup', DWIND + 40);
        if (e.warn) e.warn.classList.add('on');
        sfx('lever');
      } else if (d.foeState === 'windup' && t >= d.windEnd) {
        d.foeState = 'lunge'; d.lungeEnd = t + DLUNGE;
        if (e.foe) e.foe.classList.remove('windup');
        if (e.foe) { void e.foe.offsetWidth; e.foe.classList.add('lunge'); }
      } else if (d.foeState === 'lunge' && t >= d.lungeEnd) {
        if (e.foe) e.foe.classList.remove('lunge');
        if (e.warn) e.warn.classList.remove('on');
        var impact = t;
        if (impact < d.shieldUntil && !d.over) {
          /* 패링 성공 — CLANG! 불꽃/검기 + 카운터 */
          var perfect = (impact - d.shieldStart) <= DPERFECT;
          var cnt = Math.round(d.atk * 1.3 + rnd(0, 2));
          d.foeHp = Math.max(0, d.foeHp - cnt);
          d.gauge = Math.min(100, d.gauge + (perfect ? 26 : 18));
          if (e.clash) {
            if (e.clangSub) e.clangSub.textContent = perfect ? L('완벽한 패링!', 'Perfect Parry!') : L('패링 성공!', 'Parry!');
            retrigger(e.clash, 'on', 580);
          }
          if (e.flash) { e.flash.className = 'fv2-flash'; void e.flash.offsetWidth; e.flash.classList.add('on'); }
          floatAt(e.stage, 72, 46, '-' + cnt, '#ffe6a8', 23);
          if (e.pet) retrigger(e.pet, 'jump', 470);
          sfx(perfect ? 'parry' : 'guard');
          haptic([22, 16, 36]);   /* 📳 수확제 무투 결투 패링 CLANG! */
          if (e.foe) retrigger(e.foe, 'recoil', 560);
          d.foeState = 'recoil'; d.idleEnd = impact + 620;
          d.nextAtk = d.idleEnd + 520 + Math.random() * 900;
          updateDuelBars();
          if (d.foeHp <= 0) { endDuel(true); return; }
        } else if (!d.over) {
          /* 맞음 — 흔들림 + 붉은 피해 */
          var dmg = Math.round(d.foeAtk * (0.85 + Math.random() * 0.3));
          d.meHp = Math.max(0, d.meHp - dmg);
          d.gauge = Math.min(100, d.gauge + 8);
          floatAt(e.stage, 24, 44, '-' + dmg, '#ff9a8a', 23);
          retrigger(e.stage, 'hit', 330);
          sfx('hurt');
          haptic(32);   /* 📳 결투 피격 */
          d.foeState = 'recover'; d.idleEnd = impact + 380;
          d.nextAtk = d.idleEnd + 680 + Math.random() * 900;
          updateDuelBars();
          if (d.meHp <= 0) { endDuel(false); return; }
        }
      } else if ((d.foeState === 'recoil' || d.foeState === 'recover' || d.foeState === 'stagger') && t >= d.idleEnd) {
        d.foeState = 'idle';
        if (e.foe) e.foe.classList.remove('stagger');
      }
      /* 방어 자세 표시 */
      var up = t < d.shieldUntil;
      if (e.hero) { if (up) e.hero.classList.add('guard'); else e.hero.classList.remove('guard'); }
      if (e.par) { if (up) e.par.classList.add('on'); else e.par.classList.remove('on'); }
      paintGauge(d, e);
    } else if (d.phase === 'over') {
      var e2 = duelEls();
      if (e2) { if (e2.hero) e2.hero.classList.remove('guard'); if (e2.par) e2.par.classList.remove('on'); }
    }
    if (F && F.duel === d) F.raf = requestAnimationFrame(duelLoop);
  }
  function duelAttack() {
    var d = F && F.duel; if (!d || d.phase !== 'fight' || d.over) return;
    var t = now();
    if (t - d.lastAtk < DATK_CD) return;
    d.lastAtk = t;
    var e = duelEls(); if (!e) return;
    var open = (d.foeState === 'recoil' || d.foeState === 'stagger');
    var dmg = Math.max(1, Math.round(d.atk * rndf(0.85, 1.15) * (open ? 1.5 : 0.38)));
    d.foeHp = Math.max(0, d.foeHp - dmg);
    d.gauge = Math.min(100, d.gauge + (open ? 6 : 4));
    d.atkFlip = !d.atkFlip;
    retrigger(e.hero, d.atkFlip ? 'atkA' : 'atkB', 240);
    floatAt(e.stage, 71 + rnd(-4, 4), 47 + rnd(-3, 3), '-' + dmg, open ? '#fff6d0' : '#e6d6bb', open ? 20 : 16);
    updateDuelBars();
    if (d.foeHp <= 0) { endDuel(true); }
  }
  function duelParry() {
    var d = F && F.duel; if (!d || d.phase !== 'fight' || d.over) return;
    var t = now();
    if (t < d.shieldCd) return;
    d.shieldStart = t; d.shieldUntil = t + DSHIELD; d.shieldCd = t + DSHIELD_CD;
    sfx('click');
  }
  function duelFinisher() {
    var d = F && F.duel; if (!d || d.phase !== 'fight' || d.over) return;
    var e = duelEls(); if (!e) return;
    if (d.gauge < 100) {
      retrigger(e.fin, 'shake', 320);
      floatAt(e.stage, 50, 30, L('환호 게이지가 부족하다!', 'Cheer gauge not full!'), '#ffd0a0', 13);
      return;
    }
    var t = now();
    d.gauge = 0;
    var dmg = Math.round(d.foeMax * 0.22 + d.atk * 2 + (d.pet ? d.petBonus : 0));
    d.foeHp = Math.max(0, d.foeHp - dmg);
    /* 적의 돌진 예고를 끊고 경직 */
    if (e.foe) { e.foe.classList.remove('windup'); e.foe.classList.remove('lunge'); retrigger(e.foe, 'stagger', 920); }
    if (e.warn) e.warn.classList.remove('on');
    d.foeState = 'stagger'; d.idleEnd = t + 1000; d.nextAtk = d.idleEnd + 600 + Math.random() * 800;
    if (e.flash) { e.flash.className = 'fv2-flash violet'; void e.flash.offsetWidth; e.flash.classList.add('on'); }
    retrigger(e.hero, 'atkA', 260);
    if (e.pet) retrigger(e.pet, 'jump', 470);
    floatAt(e.stage, 50, 33, d.pet ? L(d.pet.nm + '와 합동 필살!', 'Joint finisher with ' + d.pet.nm + '!') : L('필살 일격!', 'Finisher Strike!'), '#f0e0ff', 15);
    floatAt(e.stage, 70, 42, '-' + dmg, '#fff2c0', 30);
    sfx('petSkill'); sfx('finisher'); sfx('crit');
    updateDuelBars();
    if (d.foeHp <= 0) { endDuel(true); }
  }
  function endDuel(win) {
    var d = F && F.duel; if (!d || d.over) return;
    d.over = true; d.phase = 'over';
    var e = duelEls();
    if (e) {
      if (e.foe) { e.foe.classList.remove('windup'); e.foe.classList.remove('lunge'); }
      if (e.warn) e.warn.classList.remove('on');
      if (e.hero) e.hero.classList.remove('guard');
      if (e.par) e.par.classList.remove('on');
    }
    var petBonus = (window.RG_PET && RG_PET.festivalBonus) ? RG_PET.festivalBonus() : 0;
    F.lastScore = Math.round((F.score + petBonus) * (win ? 1.04 : 0.96));
    if (win) {
      sfx('festWin'); sfx('cheer');
      if (F.round === 1) haptic([25, 20, 45]);   /* 📳 수확제 대회 우승 */
      try { if (window.RG_ALBUM) RG_ALBUM.add('🏆', '수확제 무대에서', '관중의 함성이 이름을 불렀다. 무대 조명이 눈부셨지만, 나는 웃고 있었다. 연습한 만큼만 떨렸다.'); } catch (e0) { }
    } else sfx('hurt');
    showEndOverlay(win, win ? (F.round === 0 ? L('결승 진출!', 'On to the final!') : L('우승이다!', 'Champion!')) : (F.round === 0 ? L('준결승 탈락…', 'Out in the semifinal…') : L('준우승…', 'Runner-up…')));
    var gen = F.gen;
    after(1250, function () {
      if (!F || F.gen !== gen || F.duel !== d) return;
      stopRaf();
      F.duel = null;
      if (win) F.myWins++;
      if (win && F.round === 0) { F.round = 1; showBracket(); }
      else finishTournament();
    });
  }

  /* ============================================================
     ②-b 예술·미인·무도·백일장 — 스포트라이트 1탭 쇼
     ============================================================ */
  var GATHER = 1150, MISS_AFTER = 420, PERFECT_MS = 110, GOOD_MS = 240, OK_MS = 380;
  function spotlightSvg() {
    return '<svg class="spot" viewBox="0 0 369 514" preserveAspectRatio="none">'
      + '<defs>'
      + '<linearGradient id="fv2beam" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#fff8dc" stop-opacity=".55"/><stop offset="55%" stop-color="#ffe9a6" stop-opacity=".26"/><stop offset="100%" stop-color="#ffe6a0" stop-opacity=".08"/></linearGradient>'
      + '<radialGradient id="fv2pool" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="#fffbe6" stop-opacity=".85"/><stop offset="55%" stop-color="#ffe08a" stop-opacity=".38"/><stop offset="100%" stop-color="#ffe08a" stop-opacity="0"/></radialGradient>'
      + '<linearGradient id="fv2ray" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#ffffff" stop-opacity=".42"/><stop offset="100%" stop-color="#ffe9b0" stop-opacity="0"/></linearGradient>'
      + '</defs>'
      + '<polygon points="184,-12 74,514 296,514" fill="url(#fv2beam)"/>'
      + '<polygon points="184,-12 132,514 168,514" fill="url(#fv2ray)" opacity=".55"/>'
      + '<polygon points="184,-12 214,514 244,514" fill="url(#fv2ray)" opacity=".4"/>'
      + '<ellipse cx="185" cy="466" rx="106" ry="34" fill="url(#fv2pool)"/>'
      + '</svg>';
  }
  function confItems() {
    var cols = ['#ffd86a', '#ff9ec0', '#8fd4ff', '#ffd86a', '#b6a6ff', '#fff3b8', '#ff9ec0', '#8fd4ff', '#ffd86a', '#ffffff', '#ff9ec0', '#ffd86a', '#ffe6a8', '#ff9ec0', '#ffe6a8', '#ffd86a'];
    var pos = [[22, 56], [30, 53], [67, 55], [72, 60], [16, 64], [26, 66], [65, 66], [11, 72], [23, 74], [61, 72], [17, 80], [66, 80], [7, 61], [86, 56], [37, 52], [59, 52]];
    var rot = [18, -24, 40, -14, -30, 12, 22, 46, -18, -16, 24, 30, 14, -22, 20, -32];
    var h = '';
    for (var i = 0; i < pos.length; i++) {
      var round = (i === 5 || i === 14);
      h += '<i class="fv2-conf" style="left:' + pos[i][0] + '%;top:' + pos[i][1] + '%;width:' + (round ? 6 : 7) + 'px;height:' + (round ? 6 : 9) + 'px;background:' + cols[i] + ';--r:' + rot[i] + 'deg;' + (round ? 'border-radius:50%;' : '') + 'animation-delay:' + ((i % 5) * 0.35).toFixed(2) + 's"></i>';
    }
    return h;
  }
  function showStageHtml(foe, pet) {
    var meSpr = heroStageKey();
    var waitSpr = foe.spr || 'rv_fest_lea_wait';
    var petHtml = pet
      ? '<img class="fv2-pet2" id="fv2Pet2" src="' + pet.uri + '" alt="" draggable="false"><div class="fv2-pet2-cheer" id="fv2pet2Cheer">✨ ' + esc(L('응원!', 'Cheer!')) + '</div>'
      : '';
    var h = headerHtml()
      + '<section class="fv2-bar-row fv2-score-row">'
      + '<div class="side me"><div class="nm"><b>' + esc(meName()) + '</b><span>' + esc(L('점수', 'SCORE')) + '</span><em id="fv2MeTotal">0.0</em></div><div class="bar"><i id="fv2MeBar" style="width:0%"></i></div></div>'
      + '<div class="fv2-bar-mid">VS</div>'
      + '<div class="side foe"><div class="nm"><b>' + esc(rvName(foe)) + '</b><span>' + esc(L('점수', 'SCORE')) + '</span><em id="fv2FoeTotal">0.0</em></div><div class="bar"><i id="fv2FoeBar" style="width:0%"></i></div></div>'
      + '</section>'
      + '<section class="fv2-stage" id="fv2Stage">'
      + '<div class="art" style="background-image:url(\'' + A('rv_fest_stage') + '\')"></div>'
      + '<div class="vig"></div>'
      + spotlightSvg()
      + confItems()
      + sparkSvg('left:22%;top:54%;width:15px;height:15px;color:#fff6cc', '') + sparkSvg('left:71%;top:55%;width:12px;height:12px;color:#ffe6a0', '')
      + sparkSvg('left:70%;top:75%;width:11px;height:11px;color:#ffd8ec', '') + sparkSvg('left:22%;top:70%;width:10px;height:10px;color:#fff0b8', '')
      + '<div class="fv2-cap" id="fv2Cap"></div>'
      + '<div class="fv2-jb" id="fv2J0"><span>' + esc(L('심사위원 1', 'Judge 1')) + '</span><b>–</b></div>'
      + '<div class="fv2-jb" id="fv2J1"><span>' + esc(L('심사위원 2', 'Judge 2')) + '</span><b>–</b></div>'
      + '<div class="fv2-jb hi" id="fv2J2"><span>' + esc(L('심사위원 3', 'Judge 3')) + '</span><b>–</b></div>'
      + '<div class="fv2-hero-stage" id="fv2HeroStage"><div class="shad"></div>' + specHtml(meSpr) + '<span class="fv2-plate">' + esc(meName()) + '</span></div>'
      + petHtml
      + '<div class="fv2-waitseat" id="fv2Wait"><span class="ws-tag">' + esc(L('대기석', 'Waiting Seat')) + '</span>'
      + '<img class="ws-spr' + (foe.id === 'mirel' ? ' ws-mirel' : '') + '" src="' + A(waitSpr) + '" alt="' + esc(rvName(foe)) + '" draggable="false"><div class="ws-sh"></div>'
      + '<span class="ws-name" id="fv2WaitName">' + esc(rvName(foe)) + ' · 0.0</span></div>'
      + '<div class="fv2-flash" id="fv2Flash"></div>'
      + '<div class="frame"></div>'
      + '</section>'
      + '<section class="fv2-panel">'
      + '<div class="fv2-chips-row"><span class="fv2-chips-lab">' + esc(L('어필 선택', 'Appeal')) + '</span>'
      + '<button class="fv2-chip on" data-chip="grace"><span class="emo">✨</span>' + esc(L('우아함', 'Grace')) + '</button>'
      + '<button class="fv2-chip" data-chip="passion"><span class="emo">🔥</span>' + esc(L('열정', 'Passion')) + '</button>'
      + '<button class="fv2-chip" data-chip="crown"><span class="emo">👑</span>' + esc(L('완성도', 'Poise')) + '</button>'
      + '</div>'
      + '<div class="fv2-ring-wrap">'
      + '<div class="fv2-ring-side left"><b>COMBO</b><em id="fv2Combo">×0</em></div>'
      + '<div class="fv2-ring" id="fv2Ring"><div class="ticks"></div><div class="track"></div><div class="track2"></div><div class="shrink" id="fv2Shrink"></div>'
      + '<div class="core"><b>TAP!</b><i id="fv2TapWord">' + esc(L('지금!', 'NOW!')) + '</i></div></div>'
      + '<div class="fv2-ring-side right"><b>BPM</b><em>128</em></div>'
      + '</div>'
      + '<div class="fv2-ring-cap"><span class="emo">✨</span> ' + esc(L('빛이 모이는 순간 탭!', 'Tap when the light gathers!')) + '</div>'
      + '</section>'
      + footHtml();
    return h;
  }
  function startStage(foe) {
    try { if (RG.bgmScene) RG.bgmScene('festival'); } catch (e) { sfx('ok'); }
    var pet = petInfo();
    var s = F.show = {
      gen: F.gen, foe: foe, beat: 0, phase: 'intro', introEnd: now() + 520, combo: 0, chip: 'grace',
      myBase: clamp(F.score / F.need, 0.35, 1.62), foeBase: 2.2 + 6.4 * clamp(F.foePower / F.need, 0.35, 1.3) * 0.97,
      mine: [], mineJ: [[], [], []], foeAll: [], foeBeat: [], foeJ: [[], [], []],
      mineTotal: 0, foeTotal: 0, pet: pet, gatherStart: 0, targetT: 0, tapDone: false, over: false, fin: false
    };
    /* 상대 심사 점수 미리 계산 — 3비트 × 심사위원 3인 */
    for (var b = 0; b < BEATS; b++) {
      var arr = [];
      for (var j = 0; j < 3; j++) arr.push(round1(clamp(s.foeBase + rndf(-0.28, 0.28) - 0.05 + (j === 2 ? 0.06 : 0), 1, 10)));
      s.foeBeat.push(arr);
    }
    var el = layer();
    el.innerHTML = '<div class="fv2-phone match">' + showStageHtml(foe, pet) + '</div>';
    var chips = el.querySelectorAll('[data-chip]');
    for (var i = 0; i < chips.length; i++) {
      chips[i].addEventListener('pointerdown', function (ev) {
        ev.preventDefault();
        if (!F || !F.show || F.show.phase === 'over') return;
        var c = this.getAttribute('data-chip');
        F.show.chip = c;
        for (var k = 0; k < chips.length; k++) { if (chips[k] === this) chips[k].classList.add('on'); else chips[k].classList.remove('on'); }
        sfx('click');
      });
    }
    var ring = $('fv2Ring');
    if (ring) ring.addEventListener('pointerdown', function (ev) { ev.preventDefault(); stageTap(); });
    placeJudges();
    setTimeout(placeJudges, 60);
    showLoop();
  }
  function capText() {
    var s = F && F.show; if (!s) return '';
    var k = (F.kind === 'ball' || F.kind === 'poem' || F.kind === 'beauty') ? F.kind : 'art';
    var arr = CAPS[k] || CAPS.art;
    var row = arr[s.beat] || arr[arr.length - 1];
    return isEn() ? row[1] : row[0];
  }
  function startBeat(t) {
    var s = F && F.show; if (!s) return;
    s.phase = 'gather'; s.gatherStart = t; s.targetT = t + GATHER; s.tapDone = false;
    var cap = $('fv2Cap');
    if (cap) { cap.textContent = capText(); cap.classList.remove('show'); void cap.offsetWidth; cap.classList.add('show'); }
  }
  function judgeVal(s, timing, j) {
    var base = 2.2 + 6.4 * s.myBase;
    var bonus = ({ perfect: 0.72, good: 0.42, ok: 0.12, early: -0.55, miss: -1.1 })[timing] || 0;
    if (s.chip === 'grace') bonus *= 1.15;
    else if (s.chip === 'passion') { base += rndf(-0.4, 0.4); bonus *= 1.1; }
    else if (s.chip === 'crown') { base += 0.32; bonus *= 0.85; }
    return round1(clamp(base + bonus + rndf(-0.22, 0.22) + (j === 2 ? 0.06 : 0), 1, 10));
  }
  function stageTap() {
    var s = F && F.show; if (!s) return;
    if (s.phase !== 'gather' || s.tapDone || s.over) return;
    resolveBeat(now(), false);
  }
  function resolveBeat(tapT, missed) {
    var s = F && F.show; if (!s || s.phase !== 'gather' || s.tapDone) return;
    s.tapDone = true;
    var dt = tapT - s.targetT;
    var timing;
    if (missed) timing = 'miss';
    else if (Math.abs(dt) <= PERFECT_MS) timing = 'perfect';
    else if (Math.abs(dt) <= GOOD_MS) timing = 'good';
    else if (Math.abs(dt) <= OK_MS) timing = 'ok';
    else timing = dt < 0 ? 'early' : 'miss';
    /* 콤보 갱신 */
    if (timing === 'perfect' || timing === 'good') s.combo++;
    else if (timing === 'ok') { /* 유지 */ }
    else s.combo = 0;
    /* 심사위원 3인 즉각 동시 채점 */
    var beatScores = [];
    for (var j = 0; j < 3; j++) beatScores.push(judgeVal(s, timing, j));
    /* 마지막 비트에서 COMBO ×3(모두 GOOD 이상) 달성 시 피니시 가점 */
    var finishBonus = (s.beat === BEATS - 1 && s.combo >= BEATS);
    if (finishBonus) {
      for (var j2 = 0; j2 < 3; j2++) beatScores[j2] = round1(clamp(beatScores[j2] + 0.3, 1, 10));
      s.fin = true;
    }
    for (var j3 = 0; j3 < 3; j3++) {
      s.mine.push(beatScores[j3]); s.mineJ[j3].push(beatScores[j3]);
      s.foeAll.push(s.foeBeat[s.beat][j3]); s.foeJ[j3].push(s.foeBeat[s.beat][j3]);
    }
    var cnt = (s.beat + 1) * 3;
    s.mineTotal = Math.round(s.mine.reduce(function (a, b) { return a + b; }, 0) / cnt * 10 * 10) / 10;
    s.foeTotal = Math.round(s.foeAll.reduce(function (a, b) { return a + b; }, 0) / cnt * 10 * 10) / 10;
    /* 화면 갱신 */
    for (var k = 0; k < 3; k++) {
      var jb = $('fv2J' + k);
      if (jb) {
        var avg = s.mineJ[k].reduce(function (a, b) { return a + b; }, 0) / s.mineJ[k].length;
        var bEl = jb.querySelector('b'); if (bEl) bEl.textContent = avg.toFixed(1);
        retrigger(jb, 'pop', 460);
      }
    }
    var mt = $('fv2MeTotal'), ft = $('fv2FoeTotal'), mb = $('fv2MeBar'), fb = $('fv2FoeBar');
    if (mt) mt.textContent = s.mineTotal.toFixed(1);
    if (ft) ft.textContent = s.foeTotal.toFixed(1);
    if (mb) mb.style.width = clamp(s.mineTotal, 0, 100) + '%';
    if (fb) fb.style.width = clamp(s.foeTotal, 0, 100) + '%';
    var wn = $('fv2WaitName'); if (wn) wn.textContent = rvName(s.foe) + ' · ' + s.foeTotal.toFixed(1);
    var cb = $('fv2Combo'); if (cb) cb.textContent = '×' + s.combo;
    /* 반응 연출 */
    var stage = $('fv2Stage'), hero = $('fv2HeroStage'), ring = $('fv2Ring'), flash = $('fv2Flash'), pet = $('fv2Pet2');
    var word = timing === 'perfect' ? 'PERFECT!' : (timing === 'good' ? 'GOOD!' : (timing === 'ok' ? 'OK' : (timing === 'early' ? L('조금 빠르다!', 'Too early!') : L('박자를 놓쳤다!', 'Missed!'))));
    var col = (timing === 'perfect') ? '#fff6cc' : (timing === 'good' ? '#ffe6a8' : (timing === 'ok' ? '#e6d6bb' : '#ff9a8a'));
    floatAt(stage, 50, 44 + rnd(-2, 2), word, col, timing === 'perfect' ? 26 : 21);
    if (timing === 'perfect' || timing === 'good') {
      if (hero) retrigger(hero, 'pose', 480);
      if (ring) retrigger(ring, 'hit', 440);
      if (flash) { flash.className = 'fv2-flash'; void flash.offsetWidth; flash.classList.add('on'); }
      if (pet) retrigger(pet, 'jump', 470);
      sfx(timing === 'perfect' ? 'lvl' : 'festScore');
    } else if (timing === 'ok') {
      if (hero) retrigger(hero, 'pose', 480);
      sfx('festScore');
    } else {
      if (hero) retrigger(hero, 'oops', 420);
      sfx('ok');
    }
    if (finishBonus && stage) floatAt(stage, 50, 46, L('피니시!', 'FINISH!'), '#fff2c0', 28);
    s.phase = 'hit';
    var gen = F.gen;
    var delay = 640;
    after(delay, function () {
      if (!F || F.gen !== gen || F.show !== s || s.over) return;
      if (s.beat < BEATS - 1) { s.beat++; startBeat(now()); }
      else finishShow(s);
    });
  }
  function showLoop() {
    var s = F && F.show; if (!s) return;
    var t = now();
    if (s.phase === 'intro' && t >= s.introEnd) { startBeat(t); }
    if (s.phase === 'gather') {
      var sh = $('fv2Shrink');
      var p = (t - s.gatherStart) / GATHER;   /* 1.0 = 빛이 모이는 순간(core 경계) */
      if (sh) {
        var sc = 1.09 - (1.09 - 0.715) * p;
        if (p > 1) sc = 0.715 - Math.min(0.07, (p - 1) * 0.14);
        sh.style.transform = 'scale(' + clamp(sc, 0.63, 1.09).toFixed(3) + ')';
        sh.style.opacity = (p < 0.05 ? (p / 0.05) : (p > 1.03 ? Math.max(0, 1 - (p - 1.03) * 2.4) : 1)).toFixed(2);
      }
      if (t > s.targetT + MISS_AFTER) resolveBeat(t, true);
    }
    if (F && F.show === s) F.raf = requestAnimationFrame(showLoop);
  }
  function finishShow(s) {
    s.phase = 'over';
    var meT = round1(s.mineTotal), foeT = round1(s.foeTotal);
    var win = meT > foeT;      /* 동점이면 상대(라이벌)가 이긴다 — 원작 규칙 */
    s.final = { me: meT, foe: foeT, win: win };
    var petBonus = (window.RG_PET && RG_PET.festivalBonus) ? RG_PET.festivalBonus() : 0;
    F.lastScore = Math.round((F.score + petBonus) * (win ? 1.03 : 0.97));
    if (win) {
      sfx('festWin'); sfx('cheer');
      if (F.round === 1) haptic([25, 20, 45]);   /* 📳 수확제 대회 우승 */
      try { if (window.RG_ALBUM) RG_ALBUM.add('🏆', '수확제 무대에서', '관중의 함성이 이름을 불렀다. 무대 조명이 눈부셨지만, 나는 웃고 있었다. 연습한 만큼만 떨렸다.'); } catch (e0) { }
    } else sfx('ok');
    showEndOverlay(win, L('심사 합계 ', 'Judges: ') + meT.toFixed(1) + ' : ' + foeT.toFixed(1) + (meT === foeT ? L(' (동점 — 라이벌 우선)', ' (tie — rival wins)') : ''));
    var gen = F.gen;
    after(1400, function () {
      if (!F || F.gen !== gen || F.show !== s) return;
      stopRaf();
      F.show = null;
      if (win) F.myWins++;
      if (win && F.round === 0) { F.round = 1; showBracket(); }
      else finishTournament();
    });
  }

  /* ============================================================
     결과 — 최종 순위 페이지
     ============================================================ */
  function finishTournament() {
    if (F) showFinalPage();
  }
  function showFinalPage() {
    if (!F) return;
    stopRaf();
    F.phase = 'final'; F.duel = null; F.show = null;
    var rank = F.myWins >= 2 ? 1 : (F.myWins === 1 ? 2 : 3);
    var el = layer();
    var title = rank === 1 ? L('🏆 우승', '🏆 Champion') : rank === 2 ? L('🥈 준우승', '🥈 Runner-up') : L('🎗 참가', '🎗 Entry');
    var line = rank === 1 ? L('무대의 불빛이 그녀에게로 모였다. 관중석이 일어났다.', 'The stage lights gathered on her. The stands rose to their feet.')
      : rank === 2 ? L('결승까지 올랐다. 반 걸음 차이였다.', 'She reached the final. Half a step short.')
        : L('이번 무대는 여기까지였다. 다음을 기약한다.', 'This stage ends here. Next time.');
    var resultTxt = rank === 1 ? L('결승 승리', 'Final won') : (rank === 2 ? L('결승 패배', 'Final lost') : L('준결승 패배', 'Semifinal lost'));
    var record = F.lastScore ? L(' · 기록 ', ' · Score ') + fmt(F.lastScore) : '';
    var h = '<div class="fv2-phone fv2-result-page">'
      + '<header class="fv2-top"><div class="fv2-kicker">' + esc(L('별빛 왕도 · ', 'Starlight Capital · ') + festNameOf()) + '</div>'
      + '<div class="fv2-title-row"><h1 class="fv2-title">' + esc(labelShort()) + ' <span class="dot">·</span> ' + esc(L('결과', 'Result')) + '</h1>'
      + '<span class="fv2-round">' + esc(rank === 1 ? L('우승', 'CHAMPION') : rank === 2 ? L('준우승', '2ND') : L('참가', 'ENTRY')) + '</span></div></header>'
      + '<div class="fv2-result-center">'
      + '<div class="fv2-rank">' + esc(festNameOf() + ' · ' + labelOf()) + '</div>'
      + '<h2 class="fv2-big">' + esc(title) + '</h2>'
      + '<p class="fv2-sub">' + esc(line) + '</p>'
      + '<div class="fv2-rpanel"><h4>' + esc(L('대진 결과', 'Tournament Result')) + '</h4>'
      + '<p>' + esc(meName()) + ' · ' + esc(resultTxt) + esc(record) + '</p>'
      + '<button class="fv2-btn-go" id="fv2Done" style="margin-top:2px">' + esc(L('무대를 마친다', 'Leave the stage')) + '</button></div>'
      + '</div>'
      + footHtml()
      + '</div>';
    el.innerHTML = h;
    el.scrollTop = 0;
    var dn = $('fv2Done');
    if (dn) dn.onclick = function () {
      sfx('click');
      var out = { rank: rank, score: Math.round(F.lastScore || F.score), rival: Math.round(F.foePower || F.need) };
      var cb = F.cb;
      close();
      setTimeout(function () { try { cb && cb(out); } catch (e) { } }, 60);
    };
    sfx(rank === 1 ? 'festFanfare' : 'ok');
    if (rank === 1) sfx('cheer');
  }

  window.RG_FEST = { run: run, close: close, state: function () { return F; } };
})();
