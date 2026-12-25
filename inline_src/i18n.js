/* ================= 여왕이 되는 시간 — i18n.js =================
   한국어(기본) / English 전환.
   - 화면에 닿는 마지막 순간에 번역한다: DOM 텍스트·속성, 캔버스 fillText/measureText,
     document.title, alert/confirm/prompt, navigator.share.
   - 게임 로직이 쓰는 문자열(저장 데이터·조건 비교)은 건드리지 않는다. 그래서 한국어 모드는
     글자 하나도 달라지지 않고, 영어 모드에서만 화면에 나가는 글자가 바뀐다.
   - 사전: window.RG_EN_DICT (i18n_dict.js). 없으면 그대로 한국어가 나간다.
   ================================================================ */
(function () {
  'use strict';

  var HANG = /[\uAC00-\uD7A3]/;
  var LS = 'lang_v1';
  var DICT = window.RG_EN_DICT || {};

  /* 2026-12-25 — 첫 방문 언어 감지 (PlayDrop 대응)
     우선순위:
       1) 게임 안 언어 토글로 저장된 값(localStorage 'lang_v1') — 저장된 선택은 언제나 이긴다.
       2) 저장된 값이 없을 때만 URL 쿼리 ?lang=en / ?lang=ko (PlayDrop Studio 에서 게임 주소를
          https://winsme.github.io/time-to-be-queen/?lang=en 으로 두면 첫 방문이 영문으로 뜬다).
       3) 저장도 쿼리도 없으면 PlayDrop(playdrop.ai) 에서 넘어온 첫 방문이면 'en'.
       4) 그 밖에는 'ko' (GitHub Pages 직접 방문·피클 미니앱 기본값).
     여기서는 localStorage 에 쓰지 않는다. 플레이어가 토글을 누를 때 setLang 이 저장하고,
     그 뒤로는 1) 이 우선하므로 PlayDrop/?lang=en 주소로 다시 들어와도 플레이어가 고른 언어가 유지된다. */
  function readLang() {
    var saved = null;
    try { saved = localStorage.getItem(LS); } catch (e) {}
    if (saved === 'en' || saved === 'ko') return saved;
    try {
      var m = /[?&]lang=(en|ko)(?:&|#|$)/i.exec(location.search || '');
      if (m) return m[1].toLowerCase();
    } catch (e2) {}
    try {
      var ref = document.referrer || '';
      if (ref) {
        var host = '';
        try { host = new URL(ref).hostname.toLowerCase(); } catch (e3) {}
        if (host === 'playdrop.ai' || /\.playdrop\.ai$/.test(host)) return 'en';
        if (!host && /(^|[\/.])playdrop\.ai([\/:?#]|$)/i.test(ref)) return 'en';
      }
    } catch (e4) {}
    return 'ko';
  }
  var lang = readLang();
  window.LANG = lang;

  /* ---------------- 한국어 조사 선택 (2026-12-23) ----------------
     JW('세라','이') -> '세라가', JW('세라','은') -> '세라는' ...
     영어 모드에서는 기존 번역 규칙(이(가)/은(는) 자리표시자)이 그대로 돌도록 자리표시자를 붙여 돌려준다. */
  function _hasBatchim(w) {
    var s = String(w == null ? '' : w).trim();
    if (!s) return false;
    var ch = s.charAt(s.length - 1);
    var c = ch.charCodeAt(0);
    if (c >= 0xAC00 && c <= 0xD7A3) return ((c - 0xAC00) % 28) !== 0;
    if (c >= 0x3131 && c <= 0x3163) {
      /* ㄱ ㄲ ㄳ ㄴ ㄵ ㄶ ㄷ ㄹ ㄺ ㄻ ㄼ ㄽ ㄾ ㄿ ㅀ ㅁ ㅂ ㅄ ㅅ ㅆ ㅇ ㅈ ㅊ ㅋ ㅌ ㅍ ㅎ */
      return 'ㄱㄲㄳㄴㄵㄶㄷㄹㄺㄻㄼㄽㄾㄿㅀㅁㅂㅄㅅㅆㅇㅈㅊㅋㅌㅍㅎ'.indexOf(ch) >= 0;
    }
    if (/[0-9]/.test(ch)) return '013678'.indexOf(ch) >= 0;   /* 영 일 삼 육 칠 팔 */
    if (/[a-z]/i.test(ch)) return 'bcdfghjklmnpqrstvwxyz'.indexOf(ch.toLowerCase()) >= 0;
    if (ch === '」' || ch === '』' || ch === '”' || ch === '"' || ch === ')' ) return false;
    return false;
  }
  var _JOSA_PH = { '이': '이(가)', '은': '은(는)', '을': '을(를)', '와': '와(과)', '과': '과(와)', '으로': '으로(로)', '이다': '이다(다)' };
  window.JW = function (word, k) {
    var w = (word == null) ? '' : String(word);
    if (window.LANG === 'en') return w + (_JOSA_PH[k] || '');
    var b = _hasBatchim(w);
    switch (k) {
      case '이': return w + (b ? '이' : '가');
      case '은': return w + (b ? '은' : '는');
      case '을': return w + (b ? '을' : '를');
      case '와': return w + (b ? '과' : '와');
      case '과': return w + (b ? '과' : '와');
      case '으로': return w + (b ? '으로' : '로');
      case '이다': return w + (b ? '이다' : '다');
    }
    return w;
  };
  window.JOJ = function (word, k) {
    var w = (word == null) ? '' : String(word);
    var full = window.JW(w, k);
    return full.slice(w.length);
  };

  /* ---------------- 사전 색인 ---------------- */
  var byFirst = Object.create(null);
  var maxKey = 1;
  for (var dk in DICT) {
    if (!Object.prototype.hasOwnProperty.call(DICT, dk)) continue;
    if (!dk) continue;
    if (dk.length > maxKey) maxKey = dk.length;
    if (dk.length < 2) continue; /* 한 글자 키는 통째 일치에만 쓴다 (조각 맞추기에서 엉뚱한 글자를 물어가지 않게) */
    var f0 = dk.charAt(0);
    (byFirst[f0] || (byFirst[f0] = [])).push(dk);
  }
  for (var f1 in byFirst) byFirst[f1].sort(function (a, b) { return b.length - a.length; });

  var cache = new Map();
  var misses = new Map();
  window.__I18N_MISSES = misses;

  function logMiss(src, out) {
    if (misses.size > 6000) return;
    var rec = misses.get(src);
    if (rec) { rec.n++; return; }
    misses.set(src, { n: 1, out: String(out || '').slice(0, 120) });
  }

  /* ---------------- 날짜·나이·숫자 도우미 ---------------- */
  var MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  /* 제목·문장에 쓰는 달 이름은 줄임말 대신 온전한 이름으로 (March Event) */
  var MON_FULL = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August',
    'September', 'October', 'November', 'December'];
  var PART = { '상순': 'early', '중순': 'mid', '하순': 'late' };
  var SEASON_EN = { 1: '❄ Winter', 2: '❄ Winter', 3: '🌸 Spring', 4: '🌸 Spring', 5: '🌸 Spring',
    6: '☀ Summer', 7: '☀ Summer', 8: '☀ Summer', 9: '🍂 Autumn', 10: '🍂 Autumn', 11: '🍂 Autumn', 12: '❄ Winter' };

  /* 동적으로 조립되는 흔한 표기 — 사전보다 먼저 적용한다 */
  var RULES = [
    /* --- 2026-12-16: 사건·업적 날짜 표기와 엔딩 도감 버튼 (직역 다듬기) --- */
    /* '3월의 사건 · 갑작스러운 손님' / '🦷 3월의 사건 · 이 빠진 날' -> 'March Event · A Sudden Guest' */
    [/^([^0-9]*?)(\d{1,2})월의 사건 · ([\s\S]+)$/, function (m) {
      return m[1] + (MON_FULL[+m[2] - 1] || m[2]) + ' Event · ' + tr(m[3]);
    }],
    [/^([^0-9]*?)(\d{1,2})월의 사건$/, function (m) { return m[1] + (MON_FULL[+m[2] - 1] || m[2]) + ' Event'; }],
    /* 업적 카드 머리: '10세 · 6월 달성' -> 'Age 10 · Jun', '10세 · 6월 달성 · 220G' -> 'Age 10 · Jun · 220G' */
    [/^(\d{1,2})세 · (\d{1,2})월 달성([\s\S]*)$/, function (m) {
      return 'Age ' + m[1] + ' · ' + (MON[+m[2] - 1] || m[2]) + m[3];
    }],
    [/^(\d{1,2})월 달성$/, function (m) { return (MON[+m[1] - 1] || m[1]) + ' achieved'; }],
    /* 엔딩 도감 카드 부제: '세라 · 18세 12월 · 2026.12.16' */
    [/^([\s\S]+?) · (\d{1,2})세 (\d{1,2})월 · (\d{4}\.\d{2}\.\d{2})$/, function (m) {
      return tr(m[1]) + ' · Age ' + m[2] + ' · ' + (MON[+m[3] - 1] || m[3]) + ' · ' + m[4];
    }],
    /* 엔딩 도감 상세 알약: '18세 12월 달성' -> 'Age 18 · Dec', '세라 · 친밀도 70' -> 'Sera · Closeness 70' */
    [/^(\d{1,2})세 (\d{1,2})월 달성$/, function (m) {
      return 'Age ' + m[1] + ' · ' + (MON[+m[2] - 1] || m[2]);
    }],
    [/^([\s\S]+?) · 친밀도 (\d{1,3})$/, function (m) { return tr(m[1]) + ' · Closeness ' + m[2]; }],
    /* 지난 회차 기록 줄: '세라 · 친밀도 70 · 명성 4' -> 'Sera · Closeness 70 · Fame 4' */
    [/^([\s\S]+?) · 친밀도 (\d{1,3}) · 명성 (\d{1,3})$/, function (m) {
      return tr(m[1]) + ' · Closeness ' + m[2] + ' · Fame ' + m[3];
    }],
    /* 월간 결과 시트 제목: '10월 결과 요약' -> 'October Summary' */
    [/^(\d{1,2})월 결과 요약$/, function (m) { return (MON_FULL[+m[1] - 1] || m[1]) + ' Summary'; }],
    /* 수집률이 붙은 도감 버튼: '엔딩 도감 · 3 / 32 (9%)' -> 'Ending Collection · 3/32 (9%)' */
    [/^엔딩 도감 · (\d{1,3}) \/ (\d{1,3}) \((\d{1,3})%\)$/, function (m) {
      return 'Ending Collection · ' + m[1] + '/' + m[2] + ' (' + m[3] + '%)';
    }],
    /* 낚시 성공: '🎣 은빛 청어을(를) 낚았다! (작고 야무지다)' */
    [/^(\S+) (.+?)[을를]\(를\) 낚았다! \((.+)\)$/, function (m) {
      return m[1] + ' Caught ' + tr(m[2]) + '! (' + tr(m[3]) + ')';
    }],
    /* 이달의 경쟁 정산 */
    [/^🏆 지난달 수확·판매 경쟁 1위! 상금 ([\d,]+)G · 마을 명성 \+2$/, function (m) {
      return '🏆 Last month you won the harvest race! Prize ' + m[1] + 'G · Town fame +2';
    }],
    /* 텃밭 동작 */
    [/^💧 (\d+)칸에 물을 주었습니다 · 피로 -2$/, function (m) { return '💧 Watered ' + m[1] + ' plots · Fatigue -2'; }],
    [/^🌱 (.+?) 씨앗을 심었습니다 \(밭 (\d+)\)$/, function (m) { return '🌱 Planted ' + tr(m[1]) + ' seeds (plot ' + m[2] + ')'; }],
    [/^🧺 (\d+)개 수확(?: · 특급 황금 작물 (\d+)개!)? \(\+(\d+)G 상당\)$/, function (m) {
      return '🧺 Harvested ' + m[1] + (m[2] ? ' · ' + m[2] + ' gold-grade!' : '') + ' (worth +' + m[3] + 'G)';
    }],
    [/^🌿 (\d+)칸의 잡초를 뽑았습니다$/, function (m) { return '🌿 Pulled weeds in ' + m[1] + ' plots'; }],
    [/^🐛 (\d+)칸의 벌레를 잡았습니다$/, function (m) { return '🐛 Caught pests in ' + m[1] + ' plots'; }],
    [/^💩 (\d+)칸에 비료를 주었습니다 \(-(\d+)G\)$/, function (m) { return '💩 Fertilised ' + m[1] + ' plots (-' + m[2] + 'G)'; }],
    /* 아빠와 함께한 낚시 결과 칩 */
    [/^💛 부녀 애정 \+(\d+)$/, function (m) { return '💛 Bond with Dad +' + m[1]; }],
    [/^😌 피로 (-?\d+)$/, function (m) { return '😌 Fatigue ' + m[1]; }],
    [/^✨ 감수성 \+(\d+)$/, function (m) { return '✨ Sensitivity +' + m[1]; }],
    [/^❤️ 체력 \+(\d+)$/, function (m) { return '❤️ Stamina +' + m[1]; }],
    /* 마을 텃밭 제목 */
    [/^🌱 (.+?) 마을 텃밭$/, function (m) { return '🌱 ' + tr(m[1]) + ' village garden'; }],
    [/^🌱 (.+?) 별채 텃밭$/, function (m) { return '🌱 ' + tr(m[1]) + ' garden plot'; }],
    /* 표지 이어하기 버튼 한 줄: '이어하기 · 세라 10세 1월 상순 · 900G · 12월 11일 14:22' */
    [/^이어하기 · (.+?) (\d{1,2})세 (\d{1,2})월 (상순|중순|하순) · (.+)$/, function (m) {
      var tail = m[5].replace(/(\d{1,2})월 (\d{1,2})일/g, function (mm, mo, dy) {
        return (MON[+mo - 1] || mo) + ' ' + (+dy);
      });
      return 'Continue · ' + tr(m[1]) + ' · Age ' + m[2] + ' · ' + (MON[+m[3] - 1] || m[3]) +
        ' (' + (PART[m[4]] || m[4]) + ') · ' + tail;
    }],
    /* '· ' 불릿이 붙은 안내문: 불릿만 떼고 안쪽을 옮긴다 */
    [/^[·•]\s+([\s\S]+)$/, function (m) { return '· ' + tr(m[1]); }],
    /* 나이 · 달 표기: '16세 · 6월' */
    [/^(\d{1,2})세 · (\d{1,2})월$/, function (m) { return 'Age ' + m[1] + ' · ' + (MON[+m[2] - 1] || m[2]); }],
    /* 해변에서 주운 것: '물이 발목을 스치고, 모래에서 🌺 산호 조각을(를) 주웠습니다.' */
    [/^물이 발목을 스치고, 모래에서 (.+?)[을를]\(를\) 주웠습니다\.$/, function (m) {
      return 'The water brushes her ankles, and in the sand she found ' + tr(m[1]) + '.';
    }],
    [/^물이 발목을 스치고, 모래에서 (.+?)을\(를\) 주웠습니다\.$/, function (m) {
      return 'The water brushes her ankles, and in the sand she found ' + tr(m[1]) + '.';
    }],
    /* '○○가 열렸습니다.' 가 이름과 따로 붙는 자리 */
    [/^가 열렸습니다\.$/, function () { return ' has opened.'; }],
    [/^이 열렸습니다\.$/, function () { return ' has opened.'; }],
    /* 펫 이름 짓기 줄: '지금 별여우 · 최대 10자' */
    [/^지금 (.+?) · 최대 (\d{1,2})자$/, function (m) { return 'now ' + tr(m[1]) + ' · max ' + m[2] + ' characters'; }],
    /* 활동 장면 결과 줄: '숙련 3회 · 다음 단계까지 4회' / '숙련 3회 · 최고 단계' */
    [/^숙련\s*(\d{1,3})\s*회\s*·\s*다음 단계까지\s*(\d{1,3})\s*회$/, function (m) {
      return 'Skill ' + m[1] + ' · ' + m[2] + ' more to the next level';
    }],
    [/^숙련\s*(\d{1,3})\s*회\s*·\s*최고 단계$/, function (m) { return 'Skill ' + m[1] + ' · max level'; }],
    /* 활동 장면 일솜씨 별 표기: '일솜씨 ★★★☆☆' */
    [/^일솜씨\s*([★☆]+)$/, function (m) { return 'Work skill ' + m[1]; }],
    /* 숙련 표기: 'Beginner · Next Level까지 6회' */
    [/^(.+?)까지 (\d{1,2})회$/, function (m) { return tr(m[1]) + ' · ' + m[2] + ' more'; }],
    /* 월간 결과 요약 머리: '세라은(는) 16세 7월 상순으로 넘어갑니다. …' */
    [/^(.+?)은\(는\) (\d{1,2})세 (\d{1,2})월 상순으로 넘어갑니다\. 세 순의 결과를 한 장으로 정리했어요\.$/, function (m) {
      return tr(m[1]) + ' moves on to Age ' + m[2] + ' · ' + (MON[+m[3] - 1] || m[3]) + ' (early). The three parts are gathered on one page.';
    }],
    /* 진화 단계 표기: '새끼 · 지금' */
    [/^(.+?) · 지금$/, function (m) { return tr(m[1]) + ' · Current'; }],
    /* 대화 시트 첫 줄: '세라와 이야기를 나눕니다. 대화는 …' */
    [/^(.+?)(?:와|과) 이야기를 나눕니다\. 대화는 시간을 쓰지 않지만, 한 순간에 세 번까지만 마음이 움직입니다\.$/, function (m) {
      return 'Talk with ' + tr(m[1]) + '. Conversation costs no time, but her heart can be moved only three times in one part of the day.';
    }],
    /* 엔딩 도감 시트 제목: '엔딩 도감 · 32종' */
    [/^엔딩 도감 · (\d{1,3})종$/, function (m) { return 'Ending Collection · ' + m[1]; }],
    /* 이달의 변수 카드 부제: '10세 1월에만 열리는 기회' */
    [/^(\d{1,2})세 (\d{1,2})월에만 열리는 기회$/, function (m) {
      return 'Exclusive Event · Age ' + m[1] + ', ' + (MON[+m[2] - 1] || m[2]) + ' Only';
    }],
    /* 10세 1월 상순 / 10세 1월 */
    [/^(\d{1,2})\s*세\s*(\d{1,2})\s*월\s*(상순|중순|하순)$/, function (m) {
      return 'Age ' + m[1] + ' · ' + (MON[+m[2] - 1] || m[2]) + ' (' + (PART[m[3]] || m[3]) + ')';
    }],
    [/^(\d{1,2})\s*세\s*(\d{1,2})\s*월$/, function (m) {
      return 'Age ' + m[1] + ' · ' + (MON[+m[2] - 1] || m[2]);
    }],
    [/^별력\s*(\d{1,2})\s*년\s*·\s*(\d{1,2})\s*월\s*(상순|중순|하순)$/, function (m) {
      return 'Year ' + m[1] + ' · ' + (MON[+m[2] - 1] || m[2]) + ' (' + (PART[m[3]] || m[3]) + ')';
    }],
    [/^별력\s*(\d{1,2})\s*년$/, function (m) { return 'Year ' + m[1]; }],
    [/^(\d{1,2})\s*월\s*(상순|중순|하순)$/, function (m) {
      return (MON[+m[1] - 1] || m[1]) + ' (' + (PART[m[2]] || m[2]) + ')';
    }],
    [/^(\d{1,2})\s*월$/, function (m) { return MON[+m[1] - 1] || m[1]; }],
    [/^(\d{1,2})\s*세$/, function (m) { return 'Age ' + m[1]; }],
    [/^(\d{1,3})\s*개월$/, function (m) { return m[1] + ' months'; }],
    [/^(\d{1,3})\s*년$/, function (m) { return m[1] + ' years'; }],
    [/^(\d{1,3})\s*일$/, function (m) { return m[1] + ' days'; }],
    [/^(\d{1,3})\s*시간$/, function (m) { return m[1] + ' hours'; }],
    [/^(\d{1,3})\s*분$/, function (m) { return m[1] + ' min'; }],
    [/^(\d{1,3})\s*초$/, function (m) { return m[1] + 's'; }],
    [/^(\d{1,3})\s*개$/, function (m) { return m[1]; }],
    [/^(\d{1,3})\s*명$/, function (m) { return m[1] + ' people'; }],
    [/^(\d{1,3})\s*번$/, function (m) { return m[1]; }],
    [/^(\d{1,3})\s*회$/, function (m) { return m[1] + ' times'; }],
    [/^(\d{1,3})\s*칸$/, function (m) { return m[1] + ' slots'; }],
    [/^(\d{1,3})\s*벌$/, function (m) { return '×' + m[1]; }],
    [/^(\d{1,3})\s*살$/, function (m) { return 'age ' + m[1]; }],
    [/^(\d{1,3})\s*종$/, function (m) { return m[1] + ' kinds'; }],
    [/^(\d{1,3})\s*권$/, function (m) { return m[1] + ' vols'; }],
    /* --- 팝업 시트 개편(2026-12-14): 조립되는 짧은 표기 --- */
    [/^(\d{1,2})세 · 1순$/, function (m) { return 'Age ' + m[1] + ' · 1 part'; }],
    [/^(\d{1,3})순$/, function (m) { return m[1] + ' part'; }],
    /* 딸의 스케줄 제안 대사 (2026-12-22) */
    [/^몸져누워 (상순|중순|하순)은\(는\) 휴식으로 대신합니다$/, function (m) { return 'Bedridden — ' + ({'상순':'early','중순':'mid','하순':'late'}[m[1]]||m[1]) + ' is replaced with rest.'; }],
    [/^아빠, 이번엔 (.+?) 배우고 싶어! 진짜야!$/, function (m) { return 'Dad, I want to learn ' + tr(m[1]) + ' this time! Really!'; }],
    [/^아빠, 나 (.+?) 해 보고 싶어\. 해도 돼\?$/, function (m) { return 'Dad, I want to try ' + tr(m[1]) + '. Can I?'; }],
    [/^아빠, 이번 달엔 (.+?) 하고 싶어\. 그냥… 하고 싶어서\.$/, function (m) { return 'Dad, this month I want to do ' + tr(m[1]) + '. Just… because I want to.'; }],
    [/^아빠, 나 (.+?)에 관심 생겼어\. 넣어 줄 수 있어\?$/, function (m) { return 'Dad, I\'ve got interested in ' + tr(m[1]) + '. Could you put it in my plan?'; }],
    [/^아빠, 이번 달 계획에 (.+?)을 넣고 싶어\. 준비해 두었어\.$/, function (m) { return 'Dad, I\'d like ' + tr(m[1]) + ' on this month\'s plan. I\'ve got it ready.'; }],
    [/^아빠, (.+?)을 해 보려고 해\. 해 보고 싶어서\.$/, function (m) { return 'Dad, I\'m going to try ' + tr(m[1]) + '. I just want to.'; }],
    [/^(\d{1,3})G \/ 순$/, function (m) { return m[1] + 'G / part'; }],
    [/^(\d{1,3})단계$/, function (m) { return 'Stage ' + m[1]; }],
    [/^기품 (\d{1,3}) 부족$/, function (m) { return 'Grace ' + m[1] + ' short'; }],
    [/^기품 (\d{1,3}) 충족$/, function (m) { return 'Grace ' + m[1] + ' met'; }],
    [/^명성 (\d{1,3}) 부족$/, function (m) { return 'Fame ' + m[1] + ' short'; }],
    [/^명성 (\d{1,3}) 충족$/, function (m) { return 'Fame ' + m[1] + ' met'; }],
    [/^예법 (.+?) 필요$/, function (m) { return 'Etiquette ' + tr(m[1]) + ' needed'; }],
    [/^예법 (.+?) 충족$/, function (m) { return 'Etiquette ' + tr(m[1]) + ' met'; }],
    [/^(\d{1,3})세 필요$/, function (m) { return 'Age ' + m[1] + ' required'; }],
    [/^(\d{1,3})세 이상$/, function (m) { return 'Age ' + m[1] + '+'; }],
    [/^피로 (\d{1,3}) → (\d{1,3})$/, function (m) { return 'Fatigue ' + m[1] + ' → ' + m[2]; }],
    [/^(체력|매력|지력|기품|감수성|도덕성|신앙심|예술성|근력|피로) (-?\d+)~(-?\d+)$/, function (m) {
      return tr(m[1]) + ' ' + m[2] + '~' + m[3];
    }],
    [/^(무술 대회|왕궁 무도회|마법 시험) · (\d{1,3})%$/, function (m) { return tr(m[1]) + ' · ' + m[2] + '%'; }],
    [/^기다리는 일 (\d{1,3})건$/, function (m) { return m[1] + ' waiting'; }],
    [/^피로 (\d{1,3}) \/ 100$/, function (m) { return 'Fatigue ' + m[1] + ' / 100'; }],
    [/^(\d{1,2})세부터 할 수 있습니다 \(지금 (\d{1,2})세, (\d{1,3})년 남음\)$/, function (m) {
      return 'From age ' + m[1] + ' (now ' + m[2] + ', ' + m[3] + ' years left)';
    }],
    [/^18세 12월 마지막 날, 능력치와 인맥으로 (\d{1,3})가지 결말 중 하나에 닿습니다\. 미발견 결말은 도감에서 힌트를 단계별로 열 수 있습니다\.$/, function (m) {
      return 'On the last day of December at age 18, her stats and connections lead her to one of ' + m[1] +
        ' endings. Undiscovered endings open their hints step by step in the Ending Collection.';
    }],
    /* --- 2026-12-21 EN 전수검수 보강: 탐험 전투 로그·보스 패링·조립 문장 --- */
    [/^패링 실패 — (\d+)의 피해$/, function (m) { return 'Parry failed — ' + m[1] + ' damage'; }],
    [/^(.+?)! 패링 실패 — (\d+)의 피해(?: · (.+))?$/, function (m) { var hs = splitFoeKo(m[1]) || [m[1], '']; return tr(hs[0]) + (hs[1] ? '\'s ' + tr(hs[1]) : '') + '! Parry failed — ' + m[2] + ' damage' + (m[3] ? ' · ' + tr(m[3]) : ''); }],
    [/^(.+?)! (\d+)의 피해(?: · (.+))?!?$/, function (m) { var hs = splitFoeKo(m[1]) || [m[1], '']; return tr(hs[0]) + (hs[1] ? '\'s ' + tr(hs[1]) : '') + '! ' + m[2] + ' damage' + (m[3] ? ' · ' + tr(m[3]) : ''); }],
    [/^⚡ 반격 패링 성공! (.+?)을\(를\) 받아넘기고 치명타 — (\d+)의 피해!$/, function (m) { var hs = splitFoeKo(m[1]) || [m[1], '']; return '⚡ Counter Parry! She turned aside ' + tr(hs[0]) + (hs[1] ? '\'s ' + tr(hs[1]) : '') + ' and struck back — ' + m[2] + ' critical damage!'; }],
    [/^⚠ (.+?) — (.+?) 준비! 다음 턴 방어로 받아내면 반격할 수 있다\.$/, function (m) { return '⚠ ' + tr(m[1]) + ' — ' + tr(m[2]) + ' incoming! Guard next turn to absorb it and counter.'; }],
    [/^⚠ (.+?) — (.+?)! 필살의 전조다 — 황금 칸에 맞춰 반격 패링!$/, function (m) { return '⚠ ' + tr(m[1]) + ' — ' + tr(m[2]) + '! Final strike incoming — tap Counter Parry as the marker hits the gold zone!'; }],
    [/^👑 (.+?) — 본모습을 드러낸다! 공격이 거세지고 패턴이 바뀐다\.$/, function (m) { return '👑 ' + tr(m[1]) + ' reveals its true form! Its attacks grow fiercer and its patterns change.'; }],
    [/^(.+?)에게 (.+?) — (\d+)의 피해(?: \((\d+)연격\))?(?: · (.+))?$/, function (m) { return tr(m[1]) + ' takes ' + tr(m[2]) + ' — ' + m[3] + ' damage' + (m[4] ? ' (' + m[4] + ' hits)' : '') + (m[5] ? ' · ' + tr(m[5]) : ''); }],
    [/^(.+?)에게 (\d+)의 피해! ?(.*)$/, function (m) { return tr(m[1]) + ' takes ' + m[2] + ' damage!' + (m[3] ? ' ' + tr(m[3]) : ''); }],
    [/^(.+?) — 공격을 흘려냈다! \(살피면 확실히 맞힌다\)$/, function (m) { return tr(m[1]) + ' dodged the attack! (Scan first to land a sure hit.)'; }],
    [/^(.+?) — 기세가 올라간다! 공격이 강해졌다\.$/, function (m) { return tr(m[1]) + ' grows bolder! Its attacks are stronger.'; }],
    [/^(.+?) — 몸을 단단히 굳혔다 \(방어막 2\)$/, function (m) { return tr(m[1]) + ' hardens its body (shield 2).'; }],
    [/^(.+?) — 상처가 아문다 \(\+(\d+)\)$/, function (m) { return tr(m[1]) + ' heals its wounds (+' + m[2] + ').'; }],
    [/^(.+?) — 기절해 움직이지 못한다!$/, function (m) { return tr(m[1]) + ' is stunned and cannot move!'; }],
    [/^(.+?) — 화상으로 타들어간다$/, function (m) { return tr(m[1]) + ' burns from the scorch!'; }],
    [/^(.+)의 강공격을 흘리고 반격 — (.+?)이\(가\) 쓰러졌다!$/, function (m) { return 'She slipped past ' + tr(m[1]) + '\'s heavy blow and counterattacked — ' + tr(m[2]) + ' is down!'; }],
    [/^등 뒤에서 덮쳤다! (.+?)이\(가\) 미처 돌아보지 못했다 — 선제공격!$/, function (m) { return 'Strike from behind! ' + tr(m[1]) + ' never saw it coming — first strike!'; }],
    [/^보스 (.+?)이\(가\) 앞을 막아섰다!$/, function (m) { return 'Boss ' + tr(m[1]) + ' blocks the way!'; }],
    [/^(.+?)이\(가\) 앞을 막아섰다!$/, function (m) { return tr(m[1]) + ' blocks the way!'; }],
    [/^물약을 마셨다 — 체력 \+(\d+)$/, function (m) { return 'Drank a potion — Stamina +' + m[1]; }],
    [/^상태이상으로 피해를 입었다 — (.+)$/, function (m) { return 'Hurt by a status ailment — ' + tr(m[1]); }],
    [/^단, (\d{1,2})세부터 입장할 수 있습니다 \(지금 (\d{1,2})세\)$/, function (m) { return 'However, she must be at least age ' + m[1] + ' to enter (now ' + m[2] + ').'; }],
    [/^명성 (\d+) · 방문 (\d+)회$/, function (m) { return 'Fame ' + m[1] + ' · ' + m[2] + ' visits'; }],
    [/^(.+?) · 10세 1월 · 첫 산책$/, function (m) { return tr(m[1]) + ' · Age 10 · Jan · First Walk'; }],
    [/^(.+?) 아가씨 (\d{1,2})세 · (\d{1,2})월 (상순|중순|하순) · 난이도 (하|중|상) · (.+)$/, function (m) { return tr(m[1]) + ' · Age ' + m[2] + ' · ' + (MON[+m[3] - 1] || m[3]) + ' (' + (PART[m[4]] || m[4]) + ') · Difficulty ' + ({ '하': 'Low', '중': 'Medium', '상': 'High' }[m[5]] || m[5]) + ' · ' + tr(m[6]); }],
    [/^피로가 (\d{1,3})입니다\. 이대로 몰아붙이면 다음 순에 앓아누우실 수 있습니다\. 하순 한 칸은 휴식이나 여행으로 비워 두시지요\.$/, function (m) { return 'Fatigue is ' + m[1] + '. Pushing on like this could put her to bed next part. Leave one late-month slot for rest or travel.'; }],
    [/^피로가 (\d{1,3})까지 올랐습니다\. 저녁 대화나 가벼운 휴식으로 조금 덜어 두시면 다음 달이 편합니다\.$/, function (m) { return 'Fatigue has climbed to ' + m[1] + '. Ease it a little with an evening talk or light rest, and next month will be easier.'; }],
    [/^(.+?)이 다음 달입니다\. 출전하실 종목을 정하고, 그 능력치에 이번 달 마지막 순을 쓰시면 좋겠습니다\.$/, function (m) { return tr(m[1]) + ' is next month. Pick the event to enter, and spend this month\'s last part on the stat it needs.'; }],
    [/^금고가 ([\d,]+)G입니다\. 다음 달 수강료를 감당하시려면 이번 순은 알바로 채우시는 편이 안전합니다\.$/, function (m) { return 'The coffers hold ' + m[1] + 'G. To cover next month\'s tuition, filling this part with part-time work is safer.'; }],
    [/^지금 할 수 있는 일 중에서는 「(.+?)」이 한 순에 ([\d,]+)~([\d,]+)G로 가장 좋습니다\. ?(.+)$/, function (m) { return 'Of the jobs open now, 「' + tr(m[1]) + '」 pays best at ' + m[2] + '~' + m[3] + 'G a part. ' + tr(m[4]); }],
    [/^온천 요양은 450G·2순이라 지금 소지금 ([\d,]+)G로는 ([\d,]+)G가 모자랍니다\. 먼저 휴식 한 칸과 대화로 피로를 낮추고, 알바로 요양비를 모으신 뒤 병원에 가시는 편이 안전합니다\.$/, function (m) { return 'Hot-spring therapy costs 450G for two parts, so with ' + m[1] + 'G on hand you are ' + m[2] + 'G short. First lower fatigue with a rest slot and a talk, save the fee through part-time work, then go to the hospital.'; }],
    [/^(.+?) 목표까지 (.+?) \+(\d+)가 남았습니다 \(남은 기간 약 (\d+)개월\)\. (.+?) 수업과 (.+?) 연습이 도움이 됩니다\.$/, function (m) { return 'To reach the ' + tr(m[1]) + ' goal, ' + tr(m[2]) + ' +' + m[3] + ' to go (about ' + m[4] + ' months left). ' + tr(m[5]) + ' classes and ' + tr(m[6]) + ' practice will help.'; }],
    [/^(.+?)이\(가\) 기다리고 있습니다\. 편성 전에 먼저 확인하시지요\.$/, function (m) { return tr(m[1]) + ' is waiting. Do check it before planning.'; }],
    [/^기품이 (\d+)에 이르렀습니다\. 다음 단계 알현을 올리실 수 있습니다\. 궁정의 문이 하나 열립니다\.$/, function (m) { return 'Grace has reached ' + m[1] + '. You may move up to the next audience. One more door of the court opens.'; }],
    [/^난이도 (.+?)에서는 사흘 연속 수업·알바를 몰아넣으면 실패가 늘고 병이 들기 쉽습니다\. 수업-알바-휴식의 세 칸 리듬을 권합니다\.$/, function (m) { return 'On ' + tr(m[1]) + ' difficulty, packing class and work three parts in a row brings more failures and illness. Keep to the class–work–rest rhythm.'; }],
    /* --- 2026-12-21 EN 전수검수 보강 B: 별장·방 조립 문장 --- */
    [/^해변 노을 · (.+?) (\d{1,2})세$/, function (m) { return 'Sunset by the sea · ' + tr(m[1]) + ' · Age ' + m[2]; }],
    /* --- 2026-12-21 EN 전수검수 보강 C: 요리·낚시·도박장 조립 문장 --- */
    [/^아빠와 함께 만든 (.+)\.$/, function (m) { return 'Made together with Dad: ' + tr(m[1]) + '.'; }],
    [/^알프레드가 차린 (.+)\.$/, function (m) { return 'Set out by Alfred: ' + tr(m[1]) + '.'; }],
    [/^내가 처음으로 끝까지 만든 (.+)\.$/, function (m) { return 'The first dish she made from start to finish: ' + tr(m[1]) + '.'; }],
    [/^(.+?) 한 마리$/, function (m) { return '1 ' + tr(m[1]); }],
    [/^(.+?) · 이 마을의 꾼$/, function (m) { return tr(m[1]) + ' · this village\'s sharper'; }],
    /* --- 2026-12-21 EN 전수검수 보강 D: 저장 코드 조립 문장 --- */
    [/^세이브 코드를 복사했습니다 \((\d+)자\)$/, function (m) { return 'Copied the save code (' + m[1] + ' characters).'; }],
    [/^지금 자동 저장 (.+?) 이 이 기록으로 바뀝니다\.$/, function (m) { return 'The current autosave (' + m[1] + ') will be replaced by this record.'; }],
    /* --- 2026-12-21 EN 전수검수 보강 E: 잠금 사유·진로 고민 · 조합 문장 --- */
    [/^앞 장 「(.+?)」의 보스를 처치하면 열립니다$/, function (m) { return 'Opens after you defeat the boss of the previous area, 「' + tr(m[1]) + '」.'; }],
    [/^(.+?)이\(가\) (\d+) 모자랍니다 \(지금 (\d+) \/ 필요 (\d+)\)$/, function (m) { return tr(m[1]) + ' is ' + m[2] + ' short (now ' + m[3] + ' / need ' + m[4] + ')'; }],
    [/^(.+?)이 (\d+) 모자랍니다 \(지금 (\d+) \/ 필요 (\d+)\)$/, function (m) { return tr(m[1]) + ' is ' + m[2] + ' short (now ' + m[3] + ' / need ' + m[4] + ')'; }],
    [/^(.+?)이 (\d+) 모자랍니다 \(지금 (\d+) \+ 마을 명성 보정 (\d+) \/ 필요 (\d+)\)$/, function (m) { return tr(m[1]) + ' is ' + m[2] + ' short (now ' + m[3] + ' + town fame bonus ' + m[4] + ' / need ' + m[5] + ')'; }],
    [/^(.+?) (\d+) 모자랍니다 \(지금 (\d+) \+ 마을 명성 보정 (\d+) \/ 필요 (\d+)\)$/, function (m) { return tr(m[1]) + ' is ' + m[2] + ' short (now ' + m[3] + ' + town fame bonus ' + m[4] + ' / need ' + m[5] + ')'; }],
    [/^골드가 ([\d,]+)G 모자랍니다 \(지금 ([\d,]+)G \/ 필요 ([\d,]+)G\)$/, function (m) { return 'Not enough gold — ' + m[1] + 'G short (now ' + m[2] + 'G / need ' + m[3] + 'G).'; }],
    [/^(\d{1,2})세부터 나아갈 수 있습니다 \(지금 (\d{1,2})세\)$/, function (m) { return 'Available from age ' + m[1] + ' (now ' + m[2] + ')'; }],
    /* --- 2026-12-21 EN 전수검수 보강 F: 나이 제한 문장 --- */
    [/^(\d{1,2})세부터 걸어 들어갈 수 있습니다 \(지금 (\d{1,2})세\)$/, function (m) { return 'She can walk in from age ' + m[1] + ' (now age ' + m[2] + ').'; }],
    /* --- 2026-12-21 EN 전수검수 보강 G: 도박장·생활 조립 문장 --- */
    [/^🪙 ([\d,]+)개$/, function (m) { return '🪙 ' + m[1]; }],
    [/^([+\-]?[\d,]+)개$/, function (m) { return m[1]; }],
    [/^([+\-]?[\d,]+)칩$/, function (m) { return m[1] + ' chips'; }],
    [/^(.+?) ([\d,]+)칩$/, function (m) { return tr(m[1]) + ' ' + m[2] + ' chips'; }],
    [/^(검|잔|동전|지팡이) (에이스|시종|기사|왕)$/, function (m) { return tr(m[1]) + ' ' + tr(m[2]); }],
    [/^([\d,]+)칩 레이즈!$/, function (m) { return 'Raise of ' + m[1] + ' chips!'; }],
    [/^([⬆️🔥]) 레이즈 \+([\d,]+)$/, function (m) { return m[1] + ' Raise +' + m[2]; }],
    [/^· 배당 (.+)$/, function (m) { return '· Odds ' + m[1]; }],
    [/^🪙 칩 ([\d,]+)개 교환 · 보유 칩 ([\d,]+)개 · 남은 돈 ([\d,]+)G$/, function (m) { return '🪙 Exchanged ' + m[1] + ' chips · Chips held ' + m[2] + ' · Gold left ' + m[3] + 'G'; }],
    [/^🪙 칩 ([\d,]+)개 환전 · \+([\d,]+)G · 남은 돈 ([\d,]+)G$/, function (m) { return '🪙 Cashed out ' + m[1] + ' chips · +' + m[2] + 'G · Gold left ' + m[3] + 'G'; }],
    [/^🪙 칩 ([\d,]+)개 전부 환전 · 남은 돈 ([\d,]+)G$/, function (m) { return '🪙 Cashed out all ' + m[1] + ' chips · Gold left ' + m[2] + 'G'; }],
    [/^🎲 도박장 평판 상승! 이제 「(.+?)」입니다$/, function (m) { return '🎲 Reputation up! You are now 「' + tr(m[1]) + '」.'; }],
    [/^🔒 고액 테이블은 평판 (\d+) \(카드꾼\)부터 앉을 수 있습니다$/, function (m) { return '🔒 The high table opens at reputation ' + m[1] + ' (Card Sharp).'; }],
    [/^뒷골목으로 나왔습니다$/, function () { return 'You step back out into the back alley.'; }],
    [/^항복 처리 · 베팅 칩 ([\d,]+)개를 돌려받았습니다$/, function (m) { return 'Surrender — ' + m[1] + ' of your betting chips returned.'; }],
    [/^폴드 처리 · 판돈은 상대의 몫이 됐습니다$/, function () { return 'Folded — the pot goes to your opponent.'; }],
    [/^소지금이 부족합니다$/, function () { return 'Not enough gold.'; }],
    [/^환전할 칩이 부족합니다$/, function () { return 'Not enough chips to exchange.'; }],
    [/^다음 단계 「(.+?)」까지 평판 (\d+) 남음 · (.+)$/, function (m) { return m[2] + ' more reputation to the next tier 「' + tr(m[1]) + '」 · ' + tr(m[3]); }],
    [/^최고 단계에 올랐습니다 · (.+)$/, function (m) { return 'Top tier reached · ' + tr(m[1]); }],
    [/^칩 \+([\d,]+)$/, function (m) { return 'Chips +' + m[1]; }],
    [/^([\d,]+)G 지불$/, function (m) { return m[1] + 'G paid'; }],
    [/^칩 ([\d,]+) 환전$/, function (m) { return 'Cash out ' + m[1] + ' chips'; }],
    [/^최소 ([\d,]+)$/, function (m) { return 'Min ' + m[1]; }],
    [/^절반 ([\d,]+)$/, function (m) { return 'Half ' + m[1]; }],
    [/^최대 ([\d,]+)$/, function (m) { return 'Max ' + m[1]; }],
    [/^🎴 칩 ([\d,]+)개 걸고 카드 받기$/, function (m) { return '🎴 Stake ' + m[1] + ' chips and take a card'; }],
    [/^♠️ 칩 ([\d,]+)개 걸고 카드 받기$/, function (m) { return '♠️ Stake ' + m[1] + ' chips and take a card'; }],
    [/^🎴 (.+?)에 칩 ([\d,]+)개 베팅$/, function (m) { return '🎴 Bet ' + m[2] + ' chips on ' + tr(m[1]); }],
    [/^감수성 힌트 · 남은 10짜리 약 (\d+)%$/, function (m) { return 'Sensitivity hint · about ' + m[1] + '% ten-value cards left'; }],
    [/^베팅 ([\d,]+) ~ ([\d,]+)칩$/, function (m) { return 'Betting ' + m[1] + ' ~ ' + m[2] + ' chips'; }],
    [/^베팅 한도 ([\d,]+) ~ ([\d,]+)칩$/, function (m) { return 'Bet limit ' + m[1] + ' ~ ' + m[2] + ' chips'; }],
    [/^평판 (.+?) (\d+)$/, function (m) { return 'Reputation ' + tr(m[1]) + ' ' + m[2]; }],
    [/^🔒 평판 (\d+) \(카드꾼\)부터 앉을 수 있습니다 · 지금 (\d+)$/, function (m) { return '🔒 Opens at reputation ' + m[1] + ' (Card Sharp) · now ' + m[2]; }],
    [/^(.+?) 테이블에 앉기 \(([\d,~]+)칩\)$/, function (m) { return 'Sit at ' + tr(m[1]) + ' table (' + m[2] + ' chips)'; }],
    [/^🪙 칩 ([\d,]+)개$/, function (m) { return '🪙 ' + m[1] + ' chips'; }],
    [/^([\d,]+)판$/, function (m) { return m[1] + ' hands'; }],
    [/^([\d,]+)판 · ([\d,]+)승$/, function (m) { return m[1] + ' hands · ' + m[2] + ' wins'; }],
    [/^([\d,]+)판 ([\d,]+)승$/, function (m) { return m[1] + ' hands, ' + m[2] + ' wins'; }],
    [/^([\d,]+)승$/, function (m) { return m[1] + ' wins'; }],
    [/^([\d,]+)연승$/, function (m) { return m[1] + ' win streak'; }],
    [/^(최고 |🔥 )?([\d,]+)연승 \/ ([\d,]+)연승$/, function (m) { return m[2] + ' / best ' + m[3]; }],
    [/^([\d,]+)연승 \/ ([\d,]+)연승$/, function (m) { return m[1] + ' / best ' + m[2]; }],
    [/^🔥 ([\d,]+)연승$/, function (m) { return '🔥 ' + m[1] + ' win streak'; }],
    [/^(.+?) 내부$/, function (m) { return 'Inside ' + tr(m[1]); }],
    [/^[“"]?어서 오세요, (.+?)님\. 오늘은 어느 테이블에 앉으시겠습니까\?[”"]?$/, function (m) { return '“Welcome, ' + tr(m[1]) + '. Which table would you like today?”'; }],
    [/^[“"]?또 왔나, (.+?)\. 오늘 파도는 잔잔해\. 판은 글쎄\.[”"]?$/, function (m) { return '“Back again, ' + tr(m[1]) + '? The waves are calm today. The tables, who knows.”'; }],
    [/^[“"]?물은 아직 따뜻하네\. (.+?)의 손도 식지 않았고\.[”"]?$/, function (m) { return '“The water is still warm. And ' + tr(m[1]) + '’s hands have not cooled either.”'; }],
    [/^[“"]?(.+?), 오늘은 어느 쪽에 걸겠어\? 태양인가, 그림자인가\.[”"]?$/, function (m) { return '“' + tr(m[1]) + ', which side will you back today? The sun or the shadow?”'; }],
    [/^[“"]?(.+?), 별이 좋은 밤입니다\. 한 판 어떻습니까\.[”"]?$/, function (m) { return '“' + tr(m[1]) + ', the stars are fine tonight. How about a round?”'; }],
    [/^(검|잔|동전|지팡이) (A|10|[2-9]|J|Q|K)$/, function (m) { return ({ '검': 'Sword', '잔': 'Cup', '동전': 'Coin', '지팡이': 'Staff' }[m[1]]) + ' ' + m[2]; }],
    [/^딜러의 첫 카드는 (.+?)입니다\. 히트할까요, 스탠드할까요\?$/, function (m) { return "The dealer's first card is " + tr(m[1]) + '. Hit or stand?'; }],
    [/^[“"]?21에 가깝게 만드세요\. 저는 17 이상에서 멈춥니다\. 블랙잭이면 (.+?)로 쳐 드리지요\.[”"]?$/, function (m) { return '“Get as close to 21 as you can. I stand on 17 or more. A blackjack pays ' + m[1] + '.”'; }],
    [/^처음 두 장이 21, 블랙잭입니다! 배당 (.+?)로 정산했습니다\.$/, function (m) { return 'Blackjack — 21 on the first two cards! Paid at ' + m[1] + '.'; }],
    [/^🤝 콜 \+([\d,]+)칩$/, function (m) { return '🤝 Call +' + m[1] + ' chips'; }],
    [/^(\d+)번째 승부$/, function (m) { var o = { 1: '1st', 2: '2nd', 3: '3rd', 4: '4th', 5: '5th' }[+m[1]] || (m[1] + 'th'); return o + ' duel'; }],
    [/^🔥 (.+?)이\(가\) 칩 ([\d,]+)개를 더 밀어 넣었다\. “레이즈\.” (.+)$/, function (m) { return '🔥 ' + tr(m[1]) + ' pushes in ' + m[2] + ' more chips. "Raise." ' + tr(m[3]); }],
    [/^“받지\.” (.+?)이\(가\) 칩 ([\d,]+)개를 밀어 넣었다\. 쇼다운!$/, function (m) { return '"I\'ll take that." ' + tr(m[1]) + ' pushes in ' + m[2] + ' chips. Showdown!'; }],
    [/^⬆️ ([\d,]+)칩 레이즈! (.+?)이\(가\) 카드를 다시 보고 있다…$/, function (m) { return '⬆️ Raise of ' + m[1] + ' chips! ' + tr(m[2]) + ' is looking at the cards again…'; }],
    /* --- 2026-12-23 2차 검수(EN 문법·표기) --- */
    [/^(\d{1,2})세 생일$/, function (m) { var n = +m[1]; var suf = (n % 100 >= 11 && n % 100 <= 13) ? 'th' : (['th', 'st', 'nd', 'rd'][n % 10] || 'th'); return n + suf + ' birthday'; }],
    [/^(\d{1,2})월 편성하기$/, function (m) { return 'Plan ' + (MON[+m[1] - 1] || m[1]); }],
    [/^(\d{1,2})월 (\d{1,2})일$/, function (m) { return (MON[+m[1] - 1] || m[1]) + ' ' + m[2]; }],
    [/^이번 달 외출 (\d{1,2})회 남음$/, function (m) { return +m[1] === 1 ? '1 outing left this month' : m[1] + ' outings left this month'; }],
    [/^(\d{1,2})회 남음$/, function (m) { return +m[1] === 1 ? '1 left this month' : m[1] + ' left this month'; }],
    [/^(\d{1,3})가지 결말$/, function (m) { return +m[1] === 1 ? '1 ending' : m[1] + ' endings'; }],
    [/^(\d{1,3})회 남음$/, function (m) { return +m[1] === 1 ? '1 left' : m[1] + ' left'; }],
    [/^(.+?) \((\d{1,2})~(\d{1,2})세\)$/, function (m) { return tr(m[1]) + ' (' + tr(m[2] + '~' + m[3] + '세') + ')'; }],
    [/^아빠, 나 (.+?)에 관심 생겼어\. 넣어 줄 수 있어\?$/, function (m) { return 'Dad, I\'m interested in ' + tr(m[1]) + '. Could you add it to my plan?'; }],
  ];

  function splitFoeKo(t) {
    /* '설산의 서릿룡'처럼 이름 안에 '의'가 있는 보스도 정확하게 '이름의 기술'로 나눈다 (2026-12-21 EN 검수) */
    var cuts = [], p = -1;
    while ((p = t.indexOf('의 ', p + 1)) >= 0) cuts.push(p);
    for (var i = 0; i < cuts.length; i++) {
      var a = t.slice(0, cuts[i]);
      if (Object.prototype.hasOwnProperty.call(DICT, a)) return [a, t.slice(cuts[i] + 2)];
    }
    if (!cuts.length) return null;
    return [t.slice(0, cuts[0]), t.slice(cuts[0] + 2)];
  }

  function applyRules(s) {
    for (var i = 0; i < RULES.length; i++) {
      var m = RULES[i][0].exec(s);
      if (m) return RULES[i][1](m);
    }
    return null;
  }

  /* '·' 로 시작하는 조각 키('· 도덕' 등)는 긴 키 우선 탐욕 분해에서 정상 단어('도덕성')를
     가로챈다. 그래서 1차로 그런 키를 빼고 맞춰 보고, 그래도 한글이 남으면 2차에 포함해 다시 맞춘다. */
  function walkDict(s, allowSep) {
    var out = '', i = 0, n = s.length;
    while (i < n) {
      var list = byFirst[s.charAt(i)];
      var hit = null, hk = null;
      if (list) {
        for (var j = 0; j < list.length; j++) {
          var key = list[j];
          if (!allowSep && (key.charAt(0) === '\u00b7' || (key.charAt(0) === ' ' && key.charAt(1) === '\u00b7'))) continue;
          if (key.length <= n - i && s.substr(i, key.length) === key) { hit = DICT[key]; hk = key; break; }
        }
      }
      if (hit != null && hit !== '') {
        /* 두 조각이 맞닿아 단어가 붙는 것 방지: 'Sword Knight' + 'The road of' -> 'Sword Knight The road of' */
        if (out && /[A-Za-z0-9)%\]]$/.test(out) && /^[A-Za-z0-9(\[]/.test(hit)) out += ' ';
        out += hit; i += hk.length;
      }
      else if (hit === '') { i += hk.length; }
      else { out += s.charAt(i); i++; }
    }
    return out;
  }

  /* 숫자가 섞인 조립 문자열: '쓰다듬기 (2/3)' -> 사전의 '쓰다듬기 (#/#)'.
     @ = 나이(16세), ~ = 달 이름(6월), # = 그 밖의 수. 사전에 그 틀이 있으면 수를 되돌린다. */
  function trMask(s) {
    if (!/[0-9]/.test(s)) return null;
    if (/\{AGE\}|\{MON\}|\{N\}/.test(s)) return null;
    var ages = [], mons = [], nums = [];
    var mask = s.replace(/(\d{1,2})\s*세/g, function (m, d) { ages.push(d); return '{AGE}세'; })
                .replace(/(\d{1,2})\s*월/g, function (m, d) { mons.push(d); return '{MON}월'; })
                .replace(/[0-9][0-9,]*(?:\.[0-9]+)?/g, function (m) { nums.push(m); return '{N}'; });
    if (!Object.prototype.hasOwnProperty.call(DICT, mask)) return null;
    var tpl = DICT[mask];
    if (tpl == null || tpl === '') return null;
    if ((tpl.match(/\{AGE\}/g) || []).length !== ages.length) return null;
    if ((tpl.match(/\{MON\}/g) || []).length !== mons.length) return null;
    if ((tpl.match(/\{N\}/g) || []).length !== nums.length) return null;
    var ai = 0, mi = 0, ni = 0;
    return tpl.replace(/\{AGE\}|\{MON\}|\{N\}/g, function (ch) {
      if (ch === '{AGE}') return ages[ai++];
      if (ch === '{MON}') { var mv = mons[mi++]; return MON[+mv - 1] || mv; }
      return nums[ni++];
    });
  }

  function trCore(s) {
    if (Object.prototype.hasOwnProperty.call(DICT, s)) return DICT[s];
    var ruled = applyRules(s);
    if (ruled != null) return ruled;
    var masked = trMask(s);
    if (masked != null) return masked;
    var out = walkDict(s, false);
    if (HANG.test(out)) {
      var alt = walkDict(s, true);
      if (!HANG.test(alt) || alt.length < out.length) out = alt;
    }
    return out;
  }

  /* 문장 한 덩이 번역 — 통짜 사전(줄바꿈 포함) → 규칙 → 숫자 마스크 → 줄 단위 → 조각 */
  function trFull(s) {
    var lead = '', trail = '', t = s;
    var tt = s.trim();
    if (tt !== s) {
      var i0 = s.indexOf(tt);
      lead = s.slice(0, i0); trail = s.slice(i0 + tt.length); t = tt;
    }
    if (Object.prototype.hasOwnProperty.call(DICT, t)) return lead + DICT[t] + trail;
    /* 따옴표로 감싼 대사: “…” 안쪽만 사전에 있으면 따옴표는 그대로 두고 안을 옮긴다 */
    var qm = /^[“‘"']([\s\S]+)[”’"']$/.exec(t);
    if (qm) {
      if (Object.prototype.hasOwnProperty.call(DICT, qm[1])) {
        return lead + t.charAt(0) + DICT[qm[1]] + t.charAt(t.length - 1) + trail;
      }
      var qmk = trMask(qm[1]);
      if (qmk != null) return lead + t.charAt(0) + qmk + t.charAt(t.length - 1) + trail;
    }
    var r = applyRules(t);
    if (r != null) return lead + r + trail;
    var mk = trMask(t);
    if (mk != null) return lead + mk + trail;
    if (t.indexOf('\n') >= 0) {
      return lead + t.split('\n').map(function (line) { return line ? tr(line) : line; }).join('\n') + trail;
    }
    /* 문장 여러 개를 이어 붙인 줄(코멘트·결말 문장)은 문장 단위로 옮긴다 */
    if (/[.!?…]\s/.test(t)) {
      var parts = null;
      try { parts = t.split(/(?<=[.!?…])\s+/); } catch (e) { parts = null; }
      if (parts && parts.length > 1) {
        var outs = parts.map(function (x) { return tr(x); });
        if (!outs.some(function (x) { return HANG.test(x); })) return lead + outs.join(' ') + trail;
      }
    }
    /* 2026-12-22 — 문장 안에 섞인 날짜('10세 1월 상순')를 조각 번역( yrs, / early)보다 먼저 통짜 표기로 바꾼다 */
    if (/(\d{1,2})\s*세\s*(\d{1,2})\s*월/.test(t)) {
      t = t.replace(/(\d{1,2})\s*세\s*(\d{1,2})\s*월\s*(상순|중순|하순)/g, function (m, a, b, c) { return 'Age ' + a + ' · ' + (MON[+b - 1] || b) + ' (' + (PART[c] || c) + ')'; })
           .replace(/(\d{1,2})\s*세\s*(\d{1,2})\s*월/g, function (m, a, b) { return 'Age ' + a + ' · ' + (MON[+b - 1] || b); });
    }
    /* 사전에 통짜 문장이 있으면 날짜 치환보다 먼저 시도한다.
       (예: '12세부터 나아갈 수 있습니다 (지금 10세)' — 'N세부터' 치환이 앞서면 문장 키가 깨진다) */
    var raw = walkDict(t, false);
    if (!HANG.test(raw)) return lead + raw + trail;
    /* 날짜 조각이 문장 안에 섞인 자리 — 조각 번역 전에 날짜 표기로 바꿔 둔다 */
    var t2 = t.replace(/(\d{1,2})\s*월\s*(상순|중순|하순)/g, function (m, d, p) {
        return (MON[+d - 1] || d) + ' (' + (PART[p] || p) + ')';
      })
      .replace(/(\d{1,2})\s*월/g, function (m, d) { return MON[+d - 1] || d; })
      .replace(/(\d{1,2})\s*세\s*부터/g, 'From age $1')
      .replace(/(\d{1,2})~\s*(\d{1,2})\s*세/g, 'Ages $1–$2')
      .replace(/결말\s*(\d{1,2})\s*회/g, function (m, d) { return (+d === 1 ? '1 run' : d + ' runs'); })
      .replace(/별력\s*(\d{1,2})\s*년/g, 'Year $1')
      .replace(/(\d{1,2})\s*세/g, 'Age $1');
    var o = walkDict(t2, false);
    if (HANG.test(o)) {
      var alt = walkDict(t2, true);
      if (!HANG.test(alt) || alt.length < o.length) o = alt;
    }
    return lead + o + trail;
  }

  function tr(s) {
    if (lang !== 'en' || typeof s !== 'string' || !s) return s;
    if (!HANG.test(s)) return s;
    if (s.indexOf('\u00a0') >= 0) s = s.replace(/\u00a0/g, ' ');   /* 줄바꿈 없는 공백은 보통 공백으로 */
    var c = cache.get(s);
    if (c !== undefined) return c;
    var out = trFull(s);
    /* 마지막 청소: 번역문에 붙어 남은 한국어 조사만 떼어 낸다 (Bet을 걸고 -> Bet and) */
    if (HANG.test(out)) {
      out = out.replace(/([A-Za-z0-9)%\]!?.])[을를이가은는의과와도만]\s/g, '$1 ');
    }
    /* 구두점 앞 공백 제거 — 조각 번역이 ' , and…' / ' .' 처럼 시작해 생기던 것 */
    out = out.replace(/\s+([,.;:!?])/g, '$1');
    cache.set(s, out);
    if (HANG.test(out)) logMiss(s, out);
    return out;
  }

  /* 문장 조립용: t('{0}이(가) 쓰러졌다!', name) — 영어 문장은 사전/규칙이 만든다 */
  function tf(fmt, args) {
    if (lang !== 'en') {
      var ko = String(fmt);
      (args || []).forEach(function (a, i) { ko = ko.split('{' + i + '}').join(String(a)); });
      return ko;
    }
    return tr(String(fmt)).replace(/\{(\d)\}/g, function (m, d) {
      var v = (args || [])[+d];
      return v == null ? m : String(v);
    });
  }

  /* ---------------- DOM ---------------- */
  var ATTRS = ['aria-label', 'placeholder', 'title', 'alt', 'data-tip', 'value'];
  var origText = new WeakMap();     /* Text -> {ko, en} */
  var origAttr = new WeakMap();     /* Element -> {attr: {ko,en}} */
  var origHtml = new WeakMap();     /* Element -> {ko,en}  data-i18n-html */
  var SKIP = /^(script|style|noscript|textarea|code|pre)$/i;
  var busy = false;

  function skipEl(el) {
    if (!el || el.nodeType !== 1) return false;
    if (SKIP.test(el.tagName || '')) return true;
    if (el.getAttribute && el.getAttribute('data-noi18n') != null) return true;
    if (el.classList && (el.classList.contains('no-i18n') || el.classList.contains('lang-toggle'))) return true;
    return false;
  }

  var ORD = { 1: 'st', 2: 'nd', 3: 'rd', 21: 'st', 22: 'nd', 23: 'rd', 31: 'st' };
  function ordinalDay(v) {
    var m = /^(\d{1,2})\s*일$/.exec(v.trim());
    if (!m) return null;
    var d = +m[1];
    if (d < 1 || d > 31) return null;
    return d + (ORD[d] || 'th');
  }

  function setTextNode(node) {
    var v = node.nodeValue;
    if (!v || !HANG.test(v)) return;
    /* 생일·날짜 선택지: '14일' -> '14th' */
    var pe = node.parentElement;
    if (pe && (pe.tagName === 'OPTION' || pe.tagName === 'LI' || pe.closest && pe.closest('select'))) {
      var od = ordinalDay(v);
      if (od) {
        var rc = origText.get(node);
        if (!rc) { origText.set(node, { ko: v, en: od }); }
        busy = true; node.nodeValue = od; busy = false;
        return;
      }
    }
    var o = tr(v);
    if (o === v) return;
    var rec = origText.get(node);
    if (!rec) { rec = { ko: v, en: o }; origText.set(node, rec); }
    busy = true;
    node.nodeValue = o;
    busy = false;
  }

  function setAttrs(el) {
    if (!el.getAttribute) return;
    for (var i = 0; i < ATTRS.length; i++) {
      var a = ATTRS[i], v = el.getAttribute(a);
      if (!v || !HANG.test(v)) continue;
      var o = tr(v);
      if (o === v) continue;
      var box = origAttr.get(el);
      if (!box) { box = {}; origAttr.set(el, box); }
      if (!box[a]) box[a] = { ko: v, en: o };
      el.setAttribute(a, o);
    }
  }

  /* data-i18n-html="<b>영문 HTML</b>" — 문장이 <b>·<span> 으로 쪼개져 조립 순서가 어긋나는 자리는
     영문 HTML 한 벌을 그대로 쓴다. 한국어로 되돌릴 때는 원래 innerHTML 로 복원한다. */
  function setHtmlEl(el) {
    if (!el.getAttribute) return false;
    var v = el.getAttribute('data-i18n-html');
    if (!v) return false;
    var rec = origHtml.get(el);
    if (!rec) { rec = { ko: el.innerHTML, en: v }; origHtml.set(el, rec); }
    else if (rec.en !== v) { rec.en = v; }
    if (el.innerHTML !== v) {
      busy = true;
      el.innerHTML = v;
      busy = false;
    }
    return true;
  }

  function walk(root) {
    if (!root) return;
    if (root.nodeType === 3) { setTextNode(root); return; }
    if (root.nodeType !== 1 && root.nodeType !== 9 && root.nodeType !== 11) return;
    if (root.nodeType === 1) {
      if (skipEl(root)) return;
      setAttrs(root);
      if (setHtmlEl(root)) return;
    }
    var kids = root.childNodes;
    if (!kids) return;
    for (var i = 0; i < kids.length; i++) walk(kids[i]);
  }

  function restore(root) {
    /* 한국어로 되돌릴 때: 우리가 바꾼 글자만 원래대로 */
    if (!root) return;
    if (root.nodeType === 3) {
      var rec = origText.get(root);
      if (rec && root.nodeValue === rec.en) root.nodeValue = rec.ko;
      return;
    }
    if (root.nodeType === 1) {
      var box = origAttr.get(root);
      if (box) for (var a in box) { if (root.getAttribute(a) === box[a].en) root.setAttribute(a, box[a].ko); }
      var rh = origHtml.get(root);
      if (rh && root.innerHTML === rh.en) { root.innerHTML = rh.ko; }
    }
    var kids = root.childNodes;
    if (!kids) return;
    for (var i = 0; i < kids.length; i++) restore(kids[i]);
  }

  var observer = null;
  function startObserver() {
    if (observer || typeof MutationObserver === 'undefined') return;
    observer = new MutationObserver(function (muts) {
      if (lang !== 'en' || busy) return;
      for (var i = 0; i < muts.length; i++) {
        var m = muts[i];
        if (m.type === 'childList' || m.type === 'attributes') { translateInputs(); }
        if (m.type === 'characterData') { setTextNode(m.target); continue; }
        if (m.type === 'attributes') { setAttrs(m.target); continue; }
        for (var j = 0; j < m.addedNodes.length; j++) walk(m.addedNodes[j]);
      }
    });
    observer.observe(document.documentElement, {
      childList: true, subtree: true, characterData: true,
      attributes: true, attributeFilter: ATTRS.concat(['hidden'])
    });
  }

  /* ---------------- 캔버스 ---------------- */
  function patchCanvas() {
    var proto = window.CanvasRenderingContext2D && CanvasRenderingContext2D.prototype;
    if (!proto || proto.__rgI18n) return;
    proto.__rgI18n = true;
    var ft = proto.fillText, st = proto.strokeText, mt = proto.measureText;
    proto.fillText = function (t, x, y, mw) { return ft.call(this, typeof t === 'string' ? tr(t) : t, x, y, mw); };
    proto.strokeText = function (t, x, y, mw) { return st.call(this, typeof t === 'string' ? tr(t) : t, x, y, mw); };
    proto.measureText = function (t) { return mt.call(this, typeof t === 'string' ? tr(t) : t); };
  }

  /* ---------------- 기타 문자열 통로 ---------------- */
  function patchMisc() {
    if (window.__rgI18nMisc) return;
    window.__rgI18nMisc = true;
    try {
      var al = window.alert, cf = window.confirm, pr = window.prompt;
      window.alert = function (m) { return al.call(window, typeof m === 'string' ? tr(m) : m); };
      window.confirm = function (m) { return cf.call(window, typeof m === 'string' ? tr(m) : m); };
      window.prompt = function (m, d) { return pr.call(window, typeof m === 'string' ? tr(m) : m, d); };
    } catch (e) {}
    try {
      if (navigator.share) {
        var sh = navigator.share.bind(navigator);
        navigator.share = function (d) {
          if (d && typeof d === 'object') {
            if (d.title) { try { d.title = tr(d.title); } catch (e) {} }
            if (d.text) { try { d.text = tr(d.text); } catch (e) {} }
          }
          return sh(d);
        };
      }
    } catch (e) {}
  }

  /* ---------------- 언어 바꾸기 ---------------- */
  var listeners = [];
  function applyDocLang() {
    var isEn = lang === 'en';
    try { document.documentElement.setAttribute('lang', isEn ? 'en' : 'ko'); } catch (e) {}
    try {
      document.documentElement.setAttribute('translate', 'no');
      document.documentElement.classList.add('notranslate');
      document.body.setAttribute('translate', 'no');
      document.body.classList.add('notranslate');
    } catch (e) {}
    try { document.documentElement.setAttribute('data-lang', isEn ? 'en' : 'ko'); } catch (e) {}
    try { document.title = isEn ? 'Time to Be Queen' : '여왕이 되는 시간'; } catch (e) {}
    var tgl = document.getElementById('langToggle');
    if (tgl) {
      var bs = tgl.querySelectorAll('[data-lang]');
      for (var i = 0; i < bs.length; i++) {
        if (bs[i].getAttribute('data-lang') === lang) bs[i].classList.add('on');
        else bs[i].classList.remove('on');
      }
    }
    var em = document.querySelector('.tb-age em');
    if (em) { em.setAttribute('data-noi18n', ''); em.textContent = isEn ? ' yrs' : '세'; }
  }

  function setLang(next, quiet) {
    next = next === 'en' ? 'en' : 'ko';
    if (next === lang) { applyDocLang(); return; }
    lang = next;
    window.LANG = lang;
    try { localStorage.setItem(LS, lang); } catch (e) {}
    if (lang === 'ko') {
      restore(document.body);
      /* 2026-12-23 — 영어 기본 이름 'Sera'가 한글판에 남지 않게: 입력칸 기본값과 저장된 기본 이름을 '세라'로 되돌린다 */
      try {
        var _ni = document.getElementById('nameInput');
        if (_ni && !(_ni.dataset && _ni.dataset.i18nTouched) && _ni.value === 'Sera') { _ni.value = '세라'; _ni.defaultValue = '세라'; }
      } catch (eN1) {}
      try {
        if (window.RG && RG.S && RG.S.name === 'Sera') {
          RG.S.name = '세라';
          if (RG.S.plan && RG.S.fun && RG.S.fun.pending) { /* noop */ }
          if (typeof RG.save === 'function') RG.save();
        }
      } catch (eN2) {}
    }
    applyDocLang();
    if (lang === 'en') {
      walk(document.body); translateInputs();
      var _ti = 0, _tmr = setInterval(function () { translateInputs(); if (++_ti > 30) clearInterval(_tmr); }, 300);
    }
    if (window.RG && window.RG.renderAll && window.RG.S) { try { window.RG.renderAll(); } catch (e) {} }
    if (window.RG_VILLAGE && window.RG_VILLAGE.redraw) { try { window.RG_VILLAGE.redraw(); } catch (e) {} }
    for (var i = 0; i < listeners.length; i++) { try { listeners[i](lang); } catch (e) {} }
    if (!quiet) {
      try { document.dispatchEvent(new CustomEvent('rg-lang', { detail: { lang: lang } })); } catch (e) {}
    }
  }

  function markTouched(e) {
    var t = e.target;
    if (t && t.tagName === 'INPUT') { try { t.dataset.i18nTouched = '1'; } catch (er) {} }
  }
  if (typeof document !== 'undefined') document.addEventListener('input', markTouched, true);

  function translateInputs() {
    var ins = document.querySelectorAll('input');
    for (var i = 0; i < ins.length; i++) {
      var inp = ins[i];
      if (!inp || inp.type === 'hidden') continue;
      if (inp.dataset && inp.dataset.i18nTouched) continue;   /* 사용자가 직접 고친 값은 두 손대지 않는다 */
      if (typeof inp.value === 'string' && HANG.test(inp.value) && document.activeElement !== inp) {
        var o = tr(inp.value);
        if (o !== inp.value) { inp.value = o; inp.defaultValue = o; }
      }
    }
  }

  function boot() {
    patchCanvas();
    patchMisc();
    applyDocLang();
    startObserver();
    if (lang === 'en') { walk(document.body); translateInputs(); }
    var tgl = document.getElementById('langToggle');
    if (tgl) tgl.addEventListener('click', function (e) {
      var b = e.target && e.target.closest ? e.target.closest('[data-lang]') : null;
      if (!b) return;
      e.preventDefault(); e.stopPropagation();
      setLang(b.getAttribute('data-lang'));
    });
    /* 설정 시트의 언어 줄도 같은 규칙으로 */
    document.addEventListener('click', function (e) {
      var b = e.target && e.target.closest ? e.target.closest('.lang-pick') : null;
      if (!b) return;
      e.preventDefault(); e.stopPropagation();
      setLang(b.getAttribute('data-lang'));
    }, true);
  }

  var API = {
    get lang() { return lang; },
    get isEn() { return lang === 'en'; },
    setLang: setLang,
    toggle: function () { setLang(lang === 'en' ? 'ko' : 'en'); },
    t: tr,
    tf: tf,
    fmt: function (fmt, args) { return tf(fmt, args); },
    date: function (age, month, slot) {
      if (lang !== 'en') return null;
      var part = PART[['상순', '중순', '하순'][slot || 0]] || '';
      return 'Age ' + age + ' · ' + (MON[(month || 1) - 1] || month) + (part ? ' (' + part + ')' : '');
    },
    month: function (m) { return MON[(m || 1) - 1] || String(m); },
    part: function (s) { return PART[s] || s; },
    season: function (m) { return SEASON_EN[m] || ''; },
    misses: misses,
    on: function (fn) { listeners.push(fn); },
    dict: DICT
  };
  window.RG_I18N = API;

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
