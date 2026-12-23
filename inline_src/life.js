/* ================= 여왕이 되는 시간 — life.js =================
   마을 생활 콘텐츠: 낚시 · 텃밭/꽃밭 · 뒷산 산책 · 해변 · 온천
   - 화면을 덮는 모달 대신, 맵 위에서 딸이 직접 하는 모습 + 하단 컴팩트 바
   - 물고기·작물은 마을마다 다르고, 타지에서 팔면 시세 차익(교역)
   ================================================================ */
(function () {
  'use strict';
  /* 16비트 아빠 스프라이트 — images 로 생성 → 마젠타 누끼 → 84px WebP (2.6KB) */
  try {
    var _dadImg = new Image();
    _dadImg.src = 'data:image/webp;base64,UklGRigKAABXRUJQVlA4WAoAAAAQAAAAIQAAUwAAQUxQSBkDAAABoIRte1lbe5P2t23btm3btm3b1ogj27Zt2+be+5zkyzPYbdL+GkfEBKjd1ZrtqJFgvLS0nHcqd270fb4hAYkfn7qglity8ncTjOHJIleoKvI6i2A0pxDYU1WB1/zERGbiz8Xk8yptipEdOFR1yc3EkoPL7io7tOwmQm8rkbISv0wnn+e1YtGPk8mV3E/MInCo6r/fDYzMG8muJU6TvIflRG6RU6HXIu+Q/fBkZao03udYk/G8vFMHJ5JoTozcRVWJG007kGhPhJU0mstxvtJUL2IZRO4eU967Fldpqu0+JpGdeGP7aVU3OY22xnuYUWiJjw73rkGj3UaMieIUIlc7J6nS+USjUwscpEpeM3+E0XHkqcnkam1BoPPI6qqkq7DujAvlNP7PpD4+G1Ua74d+PhlVmubXfr6aSLqOSI+RK6Rb+wlcqZnewfowXp5hB4xejR127G/HHfrb4WZSP4kb+Btaf8b/aGtI3aQGo4fUNHAKCQa+JHVgPzWcNN0fGD8dRnnigzOIxsejT/87KfHeUBcfv4oZH4wx3R8kktGpgfHRaBO9i9Fj5BGnoxhhf7xD6sBeHogj2Vwa774R/HR6hqWmxK+HBAZuHV3yWvm6o3YktrQnRixz5rULyknOqdYmLYlXfyQ12Szyck6S/OgZkVNfwVpm1ahezXXWma9mzCKvjI1zXu5qk4wzXunGaZTHiE077kkcFjhPXpmVbiYAid+0KaHpMNUlsWXztiPKQsumbYeV3EIsO6LkZkLZYVlOYz5HLIlcJpdRaxMiJQmbRT5n405iwSad2N9u47Zfu9ukN6dRnyACgUs17psYELlIXpmVbiY0HCs9SQQCh6nOqLR8IDUcJz3VkPhsSvm2WpsQaThGeqLFZsnbtO1Y6cmWOFtOpZWxYZFdpdtafp5cLufgJphDOobQMLCOqhavY0gAKdhc0nEMAiSG1pNvqLQVNiwZgzNL+xEtAcZvC8gPq3UUI4HI5xdsJ6/RjrnoVwyIrKqqLUDi55XkJclrh0QCa/Oa53uS8foyGrWS5OpRtMonmPHM+HISAFZQOCDoBgAAMB4AnQEqIgBUAD4xFIdCoiEMBqriEAGCWgAuzMqw6/E+b5Yn7B9/OKHJf2PzmNs75gP1u9X7/JftH7gP169Gb1lvUb9B39h/Tn/Yr4Sv7r5yV394neMv0v7P7bd3GHzfC378so27egA+of+v/pPh5ak3dXzPP9n6XfrN4t/hnsB/yb+p/7309/+b/K+gP6K/8/uCfzT+t/7r+zdrj0df1jE1f4uD+AW83W4g72F8H26TywDs1maSqzSVNYRkyTYfBUxMY63Mgl29zbw+sQNGlSckLOQWw9As5ud/kVVOQ65dhrtLkRP7Jftu2wp43StgMNxHTzLHVzbIQAD+/0k9BJsx15nmJaSLBKH+Jj4Ma0zUoUq9yS2NfN4PIXy6WKjVjykF4ra9S+0Elfc9qEsQcfKcFY2ywZ7JwCuhlTpBtWl+I1QhqC+zOy05Fdk/qfkmBuws3hbLdQHweR7RXUIgcoNHwAhR1LlZ2VeXkkJ+5D+c/+H23zutFjg1xdmdz0l1fwlZiatHd4/WzbHRO05CSpmH9UwZxvdVq4fgWbkqBx5O1H8cBi+gZa0+C6pjh9hj1sYVU/acu2mj4AQRLp4YbMff+rSsQAl9xriSM/Uxf+r6i1L5EuZEjQ7CX2WMKOHnlvQa+Mzjkff5EXtgIPScsG/aO/3v9Azh/ozEpXpg989jenHOCmHkPomg/V3502jRrqBdJnsfEix4ihEP4FYpxNC+QOWcMvBS2d/tsgh2F4zr82plAJTCsCnAseKrf09NG0P1qC9GBLgZveivjT8KANQ+Vi4MaEBVvM8vle1LxoIv48e+uzIc6ZKbrqN21WUXSB2RiV9xjE9/YUE9TaC4+dsaQIZtk/uUe8tf9LaA/qSFO6ymwKyZQJnCE1GA5+b0OdgRZENP/dlO25rsuznBvCha/SJkSQ141Wb/qlX96A8X03ttmcRHt892x92S3t3B6QqzWJz66jHf5Ekmlsy7J3LHR753Nzvl4xtUkRCxjwBC5vU+43yo4aMoVnSz5C07BHbboqiM6qhKCjPVyg6+UQ80Hx+wo4isT3HBmp8fOHa6NTh9GZryngvXI4BTjSW8L9eLEUZS22XJtPF0HgDXDtMAILN4L/NkY2X/FNlErq78WdIMTQE231TK7VhJVhzNDBDOMJLfiF99y+8pNnPsDhXXogT83QKKxWwULbqZBAUZa06vwvgnpHMxq6SbTE+iqKUWN1F4RlQ23efV0JKFV1dgzZGWYMXLvTdLEbqGxxVsA4TxkYvPYeH5g0w2Sgc6ruu381d7mhjHS7t8vbKUFpOFDVV4Dik3yxRrrA53tC1QWEwEzCc6dw/kbewJMatCqcHMCfqKS3IHd8H+/mL/oLQI/CfCR6cfhBO4luAsk9rNo5KNhjuj7f1+p2Kf0FBA0OCZLJlBoE5tCSmb0DQwpiXbITsXg61aZXLZ70ADSycGgT03QuTGBX/RjPEXgRGjRKKyPwmJRZcQqn6ZR7sM7GkL98z4hjQS+FP597JmCf2nBTH9+pQLY78l1lIKKKzbV33Uo658mxv5Jg67+K8/La9fnEnfDSpcgTt5NNQI4zRwwIe8P/LqQblyTHp261ul0cbKrESVZh9LIfYsWxe+p/IbrEAqf6h0GV18HGDsqMqhOPBKVHkBZvpeNny/GYWfwyT6SjcHUdPCwAkkD38E3iHu4ZwpfsLVPhuJxT8WMKGKbQln8jxTLpQsdDF5clgJ86Iyvmpv/oB455u/5Nvkyd/2122GZbPpRBiCDuwqXgkYoSNJVbpPYibiSOf50jscyFQMlmjFyglZ9rxL/8XEB96FvxB5GoRbUPJ6VZSxit/XGAVDqmKmhom3TnyTkFVija5ulJhf3dRyUSluRGFgGx+87W+AbH7zsp7/3V7bxc1I+k2AY4R0j1EhNXs/nFe5O/2OagDrnrG+y0ym6goF+6QM34hjkxX4YpoLUBt+1pGg4DajSV2LHF2tZ113Fc+cnynqrNzVc5Q9lycyFbcVv8oiD2H3eGnYsxDoNIzLMo4FfYRioKsvEk3UkoUxlOF1I657S4ssPSTZUtxoFhMYscdg/LDA1v3Moj/2Xkq3l3npn3CYaYX5R2Dw/XIw3lWZbeTrtPdjS9Z2jGYij2+qaOt11zS5gs/u8xP+NAuMmuaXdh48ivg+frVWuA6U+WdM38hy8fDBfFdJHuLd0t9heSL4w14lFVTiwfgKTJ5/kPzAe389pjPwUUAgp58w/6eMpyrijxGPLQitgzxRoo7BLgt0T1VxzUkxLnQaqIVgWQv1QGaQjhS3FMT3IqX0nQRaYHbmV/1U0sZC2IpI5JRi4RIyq2tKT1swkHnnfaCH61h1489wAAAAAA==';
    window.RG_IMG = window.RG_IMG || {};
    window.RG_IMG['misc.npc_dad'] = _dadImg;
  } catch (eDadImg) {}
  function S() { try { return window.RG && RG.S; } catch (e) { return null; } }
  function $(x) { return document.getElementById(x); }
  function toast(t) { try { RG.toast(t); } catch (e) {} }
  function sfx(k) { try { window.RG_AUDIO ? RG_AUDIO.sfx(k) : (RG.sfx && RG.sfx[k] && RG.sfx[k]()); } catch (e) {} }
  function town() { try { return RG_TOWN.id(); } catch (e) { return 'byeolbit'; } }
  function tstate() { try { return RG_VILLAGE.state(); } catch (e) { return null; } }

  function ensure(place) {
    var s = S(); if (!s) return null;
    if (!s.village) s.village = {};
    var v = s.village;
    if (!v.life || typeof v.life !== 'object') v.life = {};
    var L = v.life;
    if (!L.fish || typeof L.fish !== 'object') L.fish = {};
    if (!L.produce || typeof L.produce !== 'object') L.produce = {};
    if (!Array.isArray(L.plots)) L.plots = [null, null, null, null, null, null];
    if (typeof L.hikes !== 'number') L.hikes = 0;
    if (typeof L.hikeMonth !== 'string') L.hikeMonth = '';
    if (!L.plotsBy) L.plotsBy = {};
    if (!L.plotsBy[town()]) L.plotsBy[town()] = [null, null, null, null, null, null];
    return place === 'local' ? L.plotsBy[town()] : null || L;
  }
  function plots(place) {
    var L = ensure(), s = S(); if (!L || !s) return [];
    if (place === 'local') {
      var t = town();
      if (!L.plotsBy) L.plotsBy = {};
      if (!L.plotsBy[t]) L.plotsBy[t] = [null, null, null, null, null, null];
      return L.plotsBy[t];
    }
    return L.plots;
  }

  /* ---------------- 물고기 · 작물 ---------------- */
  var FISH = {
    byeolbit: [
      { id: 'trout', n: '무지개 송어', ico: '🐟', price: 34, w: 30, size: '작다', town: 'byeolbit' },
      { id: 'carp', n: '은빛 잉어', ico: '🐠', price: 58, w: 22, size: '제법 크다', town: 'byeolbit' },
      { id: 'eel', n: '별빛 장어', ico: '🐍', price: 88, w: 12, size: '미끌미끌하다', town: 'byeolbit' },
      { id: 'gold', n: '황금잉어', ico: '✨', price: 260, w: 3, size: '빛난다', town: 'byeolbit' }
    ],
    port: [
      { id: 'bream', n: '은빛 참돔', ico: '🐟', price: 62, w: 24, size: '손맛이 좋다', town: 'port' },
      { id: 'herring', n: '은빛 청어', ico: '🐟', price: 44, w: 20, size: '작고 야무지다', town: 'port' },
      { id: 'mackerel', n: '등푸른 고등어', ico: '🐟', price: 56, w: 18, size: '비늘이 파랗다', town: 'port' },
      { id: 'squid', n: '별빛 오징어', ico: '🦑', price: 48, w: 20, size: '미끄럽다', town: 'port' },
      { id: 'tuna', n: '푸른 참치', ico: '🐟', price: 168, w: 9, size: '무겁다', town: 'port' },
      { id: 'pearl', n: '진주조개', ico: '🦪', price: 240, w: 4, size: '단단히 닫혀 있다', town: 'port' }
    ],
    sea: [
      { id: 'tuna', n: '푸른 참치', ico: '🐟', price: 168, w: 20, size: '무겁다', town: 'port' },
      { id: 'herring', n: '은빛 청어', ico: '🐟', price: 44, w: 10, size: '작고 야무지다', town: 'port' },
      { id: 'octopus', n: '대왕문어', ico: '🐙', price: 420, w: 4, size: '팔이 길다', town: 'port' },
      { id: 'sword', n: '돛새치', ico: '🐟', price: 300, w: 8, size: '날렵하다', town: 'port' },
      { id: 'deep', n: '심해 등불어', ico: '🪔', price: 380, w: 5, size: '빛을 낸다', town: 'port' },
      { id: 'kingtuna', n: '대왕참치', ico: '🐟', price: 620, w: 2, size: '두 사람이 들어야 한다', town: 'port' },
      { id: 'goldpearl', n: '황금 진주', ico: '🟡', price: 480, w: 3, size: '눈이 부시다', town: 'port' }
    ],
    island: [
      { id: 'coralfish', n: '산호 고비', ico: '🐠', price: 64, w: 26, size: '알록달록하다', town: 'island' },
      { id: 'parrot', n: '앵무돔', ico: '🐠', price: 132, w: 12, size: '비늘빛이 형형하다', town: 'island' },
      { id: 'seahorse', n: '산호 해마', ico: '🐴', price: 210, w: 5, size: '작고 단단하다', town: 'island' },
      { id: 'shelleel', n: '조개장어', ico: '🐍', price: 96, w: 10, size: '미끄럽고 길다', town: 'island' }
    ],
    onsen: [
      { id: 'masu', n: '산천어', ico: '🐟', price: 58, w: 26, size: '차갑다', town: 'onsen' },
      { id: 'ayu', n: '은어', ico: '🐠', price: 76, w: 20, size: '향긋하다', town: 'onsen' },
      { id: 'salamander', n: '황금도롱뇽', ico: '🦎', price: 300, w: 5, size: '따뜻하다', town: 'onsen' },
      { id: 'koi', n: '안개 잉어', ico: '✨', price: 180, w: 8, size: '흐릿하다', town: 'onsen' }
    ],
    desert: [
      { id: 'lungfish', n: '모래 폐어', ico: '🐟', price: 84, w: 24, size: '진흙 냄새가 난다', town: 'desert' },
      { id: 'cichlid', n: '오아시스 시클리드', ico: '🐠', price: 112, w: 18, size: '비늘이 금빛이다', town: 'desert' },
      { id: 'sunglass', n: '유리눈 물고기', ico: '🐡', price: 260, w: 7, size: '투명하다', town: 'desert' },
      { id: 'sunscale', n: '태양비늘 잉어', ico: '🌟', price: 340, w: 4, size: '손을 데일 듯하다', town: 'desert' }
    ],
    sky: [
      { id: 'cloudkoi', n: '구름 잉어', ico: '🐟', price: 120, w: 22, size: '물보다 구름을 헤엄친다', town: 'sky' },
      { id: 'starfry', n: '별빛 치어', ico: '🐠', price: 168, w: 15, size: '반짝인다', town: 'sky' },
      { id: 'mistlamp', n: '안개 등불어', ico: '🪔', price: 300, w: 6, size: '은은히 빛난다', town: 'sky' },
      { id: 'aurora', n: '오로라 치어', ico: '🌈', price: 430, w: 3, size: '눈이 부시다', town: 'sky' }
    ]
  };
  var CROPS = {
    radish: { n: '무', ico: '🥕', kind: 'veg', seed: 18, price: 42, days: 1, town: 'byeolbit' },
    pumpkin: { n: '호박', ico: '🎃', kind: 'veg', seed: 30, price: 76, days: 2, town: 'byeolbit' },
    tomato: { n: '토마토', ico: '🍅', kind: 'veg', seed: 24, price: 58, days: 1, town: 'byeolbit' },
    tulip: { n: '별빛 튤립', ico: '🌷', kind: 'flower', seed: 26, price: 64, days: 1, town: 'byeolbit' },
    rose: { n: '장미', ico: '🌹', kind: 'flower', seed: 34, price: 82, days: 2, town: 'byeolbit' },
    lavender: { n: '라벤더', ico: '💜', kind: 'flower', seed: 30, price: 72, days: 1, town: 'byeolbit' },
    lily: { n: '은방울꽃', ico: '🌸', kind: 'flower', seed: 40, price: 98, days: 2, town: 'byeolbit' },
    citrus: { n: '바다 감귤', ico: '🍊', kind: 'veg', seed: 34, price: 88, days: 2, town: 'port' },
    searose: { n: '산호 장미', ico: '🌺', kind: 'flower', seed: 38, price: 96, days: 2, town: 'port' },
    coral: { n: '산호초', ico: '🪸', kind: 'flower', seed: 44, price: 120, days: 2, town: 'port' },
    camellia: { n: '동백', ico: '🌺', kind: 'flower', seed: 36, price: 92, days: 2, town: 'onsen' },
    ginseng: { n: '산삼', ico: '🌿', kind: 'veg', seed: 60, price: 180, days: 3, town: 'onsen' },
    yuja: { n: '유자', ico: '🍋', kind: 'veg', seed: 32, price: 84, days: 2, town: 'onsen' },
    bamboo: { n: '죽순', ico: '🎍', kind: 'veg', seed: 28, price: 70, days: 1, town: 'onsen' },
    dates: { n: '대추야자', ico: '🌴', kind: 'veg', seed: 30, price: 78, days: 2, town: 'desert' },
    cactusfig: { n: '선인장 열매', ico: '🌵', kind: 'veg', seed: 34, price: 92, days: 2, town: 'desert' },
    desertrose: { n: '사막 장미', ico: '🌺', kind: 'flower', seed: 42, price: 116, days: 2, town: 'desert' },
    sunflower: { n: '태양꽃', ico: '🌻', kind: 'flower', seed: 40, price: 104, days: 2, town: 'desert' },
    cloudberry: { n: '구름 열매', ico: '🫐', kind: 'veg', seed: 38, price: 104, days: 2, town: 'sky' },
    starwheat: { n: '별밀', ico: '🌾', kind: 'veg', seed: 44, price: 128, days: 3, town: 'sky' },
    moonflower: { n: '달빛꽃', ico: '🌸', kind: 'flower', seed: 46, price: 132, days: 2, town: 'sky' },
    skyorchid: { n: '하늘 난초', ico: '🪻', kind: 'flower', seed: 52, price: 150, days: 3, town: 'sky' },
    /* ---- 마을별 특산 채소 ---- */
    starradish: { n: '별빛 무', ico: '🌙', kind: 'veg', seed: 30, price: 76, days: 1, town: 'byeolbit', art: 'root', spec: 1 },
    goldcarrot: { n: '황금 당근', ico: '🥕', kind: 'veg', seed: 38, price: 96, days: 2, town: 'byeolbit', art: 'root', spec: 1 },
    seabasil: { n: '해풍 바질', ico: '🌿', kind: 'herb', seed: 26, price: 68, days: 1, town: 'port', art: 'herb', spec: 1 },
    saltspinach: { n: '소금 시금치', ico: '🥬', kind: 'veg', seed: 32, price: 82, days: 1, town: 'port', art: 'leaf', spec: 1 },
    onsenturnip: { n: '온천 순무', ico: '🥬', kind: 'veg', seed: 34, price: 88, days: 2, town: 'onsen', art: 'root', spec: 1 },
    hotspringherb: { n: '온천 약초', ico: '🌿', kind: 'herb', seed: 40, price: 104, days: 2, town: 'onsen', art: 'herb', spec: 1 },
    sandmelon: { n: '모래 멜론', ico: '🍈', kind: 'veg', seed: 42, price: 118, days: 2, town: 'desert', art: 'melon', spec: 1 },
    sandchili: { n: '사막 고추', ico: '🌶️', kind: 'veg', seed: 30, price: 84, days: 1, town: 'desert', art: 'chili', spec: 1 },
    cloudcabbage: { n: '구름 배추', ico: '🥬', kind: 'veg', seed: 44, price: 126, days: 2, town: 'sky', art: 'leaf', spec: 1 },
    starherb: { n: '별빛 허브', ico: '🌿', kind: 'herb', seed: 46, price: 132, days: 2, town: 'sky', art: 'herb', spec: 1 },
    pineapple: { n: '산호 파인애플', ico: '🍍', kind: 'veg', seed: 46, price: 148, days: 2, town: 'island', art: 'pineapple', spec: 1 },
    tropicchili: { n: '열대 고추', ico: '🌶️', kind: 'veg', seed: 34, price: 96, days: 1, town: 'island', art: 'chili', spec: 1 },
    coralcabbage: { n: '산호 배추', ico: '🥬', kind: 'veg', seed: 38, price: 108, days: 2, town: 'island', art: 'leaf', spec: 1 }
  };
  /* ---------------- 물고기 도트 그림 (16비트 픽셀아트) --------------
     어종마다 몸통 비율·꼬리·지느러미·무늬·색이 다르고, 비늘 음영·눈·하이라이트를
     픽셀 단위로 찍는다. 그림은 20×12 격자에 그린 뒤 화면 크기에 맞춰 정수 배율로 확대한다. */
  var GW_F = 28, GH_F = 16;
  var FART_DEF = { o: '#22181f', O: '#3a2a33', 1: '#8a9cae', 2: '#53647a', 3: '#dbe7f0',
    4: '#5c6f84', 5: '#a5b8c8', 6: '#41526a', 7: '#f6fbff', 8: '#1b1822', 9: '#ffffff', g: '#ffe08a',
    r0: '#ff8a6a', r1: '#ffc46a', r2: '#ffe98a', r3: '#9ae08a', r4: '#7ad8c8', r5: '#8ab4ff',
    r6: '#a98aff', r7: '#e08aff', r8: '#ff8ab4', r9: '#ffb0d0' };
  var FISH_ART = {
    /* 별빛 왕도 못 */
    trout: { h: 1.00, tail: 'fork', dorsal: 'small', pattern: 'spot', glow: '#cfe6f2',
      p: { 1: '#a1b7c6', 2: '#63788e', 3: '#eef6fb', 4: '#71889a', 5: '#b3c6d4', 6: '#d0748c' } },
    carp: { h: 1.16, tail: 'fan', dorsal: 'sail', pattern: 'scale', glow: '#e6eef6',
      p: { 1: '#b9c6d2', 2: '#7b8a99', 3: '#f4f9fc', 4: '#8d9cab', 5: '#cfdae4', 6: '#93a2b1' } },
    eel: { s: 'long', h: 0.52, tail: 'ribbon', dorsal: 'ridge', pattern: 'none', glow: '#bcd2ff',
      p: { 1: '#4a5470', 2: '#2c3247', 3: '#93a0c0', 4: '#39405a', 5: '#7d8cb0', 6: '#6d7a9e' } },
    gold: { h: 1.12, tail: 'ribbon', dorsal: 'sail', pattern: 'scale', glow: '#ffd35e',
      p: { 1: '#e9b64a', 2: '#b57d1e', 3: '#fff1bd', 4: '#f3cb6d', 5: '#ffe9a8', 6: '#c98f28' } },
    /* 푸른 항구 */
    bream: { h: 1.20, tail: 'fork', dorsal: 'spiky', pattern: 'scale', glow: '#ffd2c8',
      p: { 1: '#d4777f', 2: '#a04a58', 3: '#ffe0d6', 4: '#c8687a', 5: '#f2a8a4', 6: '#eaa6a2' } },
    herring: { h: 0.90, tail: 'fork', dorsal: 'small', pattern: 'stripe', glow: '#dcecff',
      p: { 1: '#b6c9da', 2: '#5b7a99', 3: '#f2f9ff', 4: '#7e9cb8', 5: '#cfe0ee', 6: '#41637f' } },
    mackerel: { h: 0.94, tail: 'crescent', dorsal: 'small', pattern: 'wave', glow: '#c9e6f4',
      p: { 1: '#8fb2c4', 2: '#2f5470', 3: '#e6f2f8', 4: '#3f6b88', 5: '#a8c8da', 6: '#1f3f58' } },
    squid: { s: 'squid', glow: '#e8d6ff',
      p: { 1: '#d8c4dc', 2: '#a98cb8', 3: '#f6ecf8', 4: '#b79ac4', 5: '#e2cdea', 6: '#8f6fa0' } },
    octopus: { s: 'octopus', glow: '#ffb0a0',
      p: { 1: '#c76a6a', 2: '#8f3f4a', 3: '#f2b9ae', 4: '#a8545e', 5: '#e08a84', 6: '#7a2f3c' } },
    tuna: { s: 'tuna', h: 1.12, tail: 'crescent', dorsal: 'small', pattern: 'none', glow: '#a8d0ee',
      p: { 1: '#3f6f9c', 2: '#23405f', 3: '#cfe4f2', 4: '#efcf5c', 5: '#ffe9a0', 6: '#2c5478' } },
    pearl: { s: 'shell', glow: '#ffe9b0',
      p: { 1: '#c3aed2', 2: '#9078a4', 3: '#f3eaf8', 4: '#a48fb8', 5: '#d8c8e4', 6: '#7d6592', g: '#ffe9a8' } },
    /* 먼바다 */
    sword: { s: 'sword', h: 1.16, tail: 'crescent', dorsal: 'sail', pattern: 'none', glow: '#bfe4f6',
      p: { 1: '#4a7f9f', 2: '#24506e', 3: '#d8ecf6', 4: '#2f6284', 5: '#8fc4dc', 6: '#1c3f58' } },
    deep: { h: 1.02, tail: 'fan', dorsal: 'spiky', pattern: 'none', glow: '#ffd98a', lamp: 1,
      p: { 1: '#3a3a52', 2: '#20202f', 3: '#8b8bb0', 4: '#2a2a3e', 5: '#6a6a90', 6: '#5a5a7a' } },
    kingtuna: { s: 'tuna', h: 1.30, tail: 'crescent', dorsal: 'small', pattern: 'none', glow: '#9cc8ea',
      p: { 1: '#33587f', 2: '#1b3348', 3: '#dcecf6', 4: '#f0c84a', 5: '#ffe595', 6: '#25425f' } },
    goldpearl: { s: 'shell', glow: '#ffe27a',
      p: { 1: '#d9b45c', 2: '#a9832f', 3: '#fff4c8', 4: '#bb923e', 5: '#ecd08a', 6: '#8f6a22', g: '#fff0a8' } },
    /* 안개 온천 */
    masu: { h: 0.96, tail: 'fork', dorsal: 'small', pattern: 'spot', glow: '#e2f0c8',
      p: { 1: '#8f9a76', 2: '#5b6650', 3: '#eef0d8', 4: '#6f7a5e', 5: '#b3bda0', 6: '#3f4a3a' } },
    ayu: { h: 0.92, tail: 'fork', dorsal: 'small', pattern: 'band', glow: '#e8f0c0',
      p: { 1: '#a9bb8c', 2: '#77865f', 3: '#f2f6dc', 4: '#87976c', 5: '#c6d2aa', 6: '#e2c86a' } },
    salamander: { s: 'long', h: 0.64, tail: 'ribbon', dorsal: 'ridge', pattern: 'spot', glow: '#ffd15a', legs: 1,
      p: { 1: '#dfae3e', 2: '#b07e1e', 3: '#ffe9a0', 4: '#c8942a', 5: '#f6d685', 6: '#8a6014' } },
    koi: { h: 1.14, tail: 'ribbon', dorsal: 'sail', pattern: 'cloud', glow: '#e4eeff',
      p: { 1: '#dfe4ef', 2: '#a8afc4', 3: '#ffffff', 4: '#c3c9da', 5: '#eef1f8', 6: '#9aa2ba' } },
    /* 황금 사막 오아시스 */
    lungfish: { s: 'long', h: 0.70, tail: 'ribbon', dorsal: 'ridge', pattern: 'spot', glow: '#e8c99a', legs: 1,
      p: { 1: '#8f6f48', 2: '#6a4f30', 3: '#dcc296', 4: '#75583a', 5: '#ab8a5e', 6: '#543c22' } },
    cichlid: { h: 1.10, tail: 'fan', dorsal: 'spiky', pattern: 'band', glow: '#ffe08a',
      p: { 1: '#d6a83e', 2: '#a87c22', 3: '#f8e6a8', 4: '#bf8f2c', 5: '#eed48a', 6: '#3c5c6a' } },
    sunglass: { s: 'round', tail: 'fan', dorsal: 'spiky', pattern: 'none', glow: '#dffaff',
      p: { 1: '#c6ecf2', 2: '#8fc8d6', 3: '#f4fdff', 4: '#a8dbe6', 5: '#d8f4fa', 6: '#7fb8c8' } },
    sunscale: { h: 1.06, tail: 'fork', dorsal: 'sail', pattern: 'scale', glow: '#ffb340',
      p: { 1: '#e08a2a', 2: '#b06018', 3: '#ffd98a', 4: '#c9741e', 5: '#f5b976', 6: '#8f4a10' } },
    /* 하늘 마을 */
    cloudkoi: { h: 1.12, tail: 'ribbon', dorsal: 'sail', pattern: 'cloud', glow: '#eef4ff',
      p: { 1: '#cfd8f0', 2: '#a3aed2', 3: '#ffffff', 4: '#b8c2e2', 5: '#eef2ff', 6: '#c8d4f4' } },
    starfry: { h: 0.92, tail: 'fork', dorsal: 'small', pattern: 'spot', glow: '#d4e2ff',
      p: { 1: '#93aae4', 2: '#6478b8', 3: '#eef4ff', 4: '#7b8fd0', 5: '#b8c8f2', 6: '#ffe9a0' } },
    mistlamp: { h: 1.02, tail: 'fan', dorsal: 'spiky', pattern: 'none', glow: '#c8d8ff', lamp: 1,
      p: { 1: '#5f5f80', 2: '#3e3e58', 3: '#b4b4d2', 4: '#4a4a66', 5: '#8a8ab0', 6: '#7a7aa0' } },
    aurora: { h: 0.96, tail: 'ribbon', dorsal: 'sail', pattern: 'rainbow', glow: '#9affd8',
      p: { 1: '#7ad8c8', 2: '#4aa8a0', 3: '#e4fff6', 4: '#5fc4b8', 5: '#b0f2e8', 6: '#a0ffe0' } },
    /* 비밀 산호섬 */
    coralfish: { h: 1.10, tail: 'fork', dorsal: 'spiky', pattern: 'band', glow: '#ffd27a',
      p: { 1: '#ffb04a', 2: '#d47a1e', 3: '#ffe6b0', 4: '#e89030', 5: '#ffd08a', 6: '#ffffff' } },
    parrot: { h: 1.18, tail: 'fan', dorsal: 'sail', pattern: 'scale', glow: '#9cffe8',
      p: { 1: '#57d0c0', 2: '#2f9a92', 3: '#dcfff8', 4: '#3fb4ac', 5: '#9fe8de', 6: '#e86aa0' } },
    seahorse: { s: 'seahorse', glow: '#ffd98a',
      p: { 1: '#e2a84a', 2: '#b47a1e', 3: '#ffe6ac', 4: '#c98f2a', 5: '#f0c876', 6: '#8a5a10' } },
    shelleel: { s: 'long', h: 0.58, tail: 'ribbon', dorsal: 'ridge', pattern: 'band', glow: '#d8ecf6',
      p: { 1: '#9fb8c9', 2: '#6a8397', 3: '#eaf6fc', 4: '#7d97a8', 5: '#c2d8e4', 6: '#d8b06a' } }
  };
  var FART_FALLBACK = [
    { h: 1.00, tail: 'fork', dorsal: 'small', pattern: 'scale', glow: '#d8e8f4' },
    { h: 1.14, tail: 'fan', dorsal: 'spiky', pattern: 'spot', glow: '#ffe0b0' },
    { s: 'long', h: 0.60, tail: 'ribbon', dorsal: 'ridge', pattern: 'band', glow: '#c8dcf0' },
    { h: 0.94, tail: 'fork', dorsal: 'sail', pattern: 'stripe', glow: '#e0f0ff' }
  ];
  function fishArtOf(id) {
    if (FISH_ART[id]) return FISH_ART[id];
    var h = 0, i;
    for (i = 0; i < (id || '').length; i++) h = (h * 31 + id.charCodeAt(i)) & 0xffff;
    var base = FART_FALLBACK[h % FART_FALLBACK.length];
    var A = {}, k;
    for (k in base) A[k] = base[k];
    A.p = {
      1: 'hsl(' + (h % 360) + ',40%,62%)', 2: 'hsl(' + (h % 360) + ',40%,40%)',
      3: 'hsl(' + (h % 360) + ',55%,88%)', 4: 'hsl(' + (h % 360) + ',36%,50%)',
      5: 'hsl(' + (h % 360) + ',50%,78%)', 6: 'hsl(' + ((h + 40) % 360) + ',44%,44%)'
    };
    return A;
  }
  /* 한 마리 그리기 — 28×16 격자에 몸통·꼬리·지느러미·무늬·눈을 찍고 테두리를 두른다 */
  function fishGrid(A) {
    var g = [], x, y, i, k;
    for (y = 0; y < GH_F; y++) { var row = []; for (x = 0; x < GW_F; x++) row.push(''); g.push(row); }
    function set(px, py, c) { px = Math.round(px); py = Math.round(py); if (px >= 0 && px < GW_F && py >= 0 && py < GH_F) g[py][px] = c; }
    function at(px, py) { px = Math.round(px); py = Math.round(py); return (px >= 0 && px < GW_F && py >= 0 && py < GH_F) ? g[py][px] : ''; }
    /* 몸통 테두리만 두른다 — 지느러미는 색이 살아 보이게 테두리를 두르지 않는다 */
    function bodyOut() {
      var add = [];
      for (var yy = 0; yy < GH_F; yy++) for (var xx = 0; xx < GW_F; xx++) {
        var c = g[yy][xx];
        if (!c || c === 'o' || c === '4' || c === '5' || c === 'O') continue;
        if (!at(xx - 1, yy) || !at(xx + 1, yy) || !at(xx, yy - 1) || !at(xx, yy + 1)) add.push([xx, yy]);
      }
      for (var a = 0; a < add.length; a++) g[add[a][1]][add[a][0]] = 'o';
    }
    var S_ = A.s || 'fish';
    var cy = 8, x0 = 6, x1 = 25, ry = 4.6 * (A.h || 1);
    if (S_ === 'long') { x0 = 4; ry = 2.2 * (A.h || 1); }
    if (S_ === 'tuna') { x0 = 5; x1 = 25; ry = 5.0 * (A.h || 1); }
    if (S_ === 'sword') { x0 = 5; x1 = 24; ry = 4.4 * (A.h || 1); }
    if (S_ === 'round') { x0 = 9; x1 = 24; ry = 5.6 * (A.h || 1); }
    var span = x1 - x0;
    function prof(t) {
      t = Math.max(0, Math.min(1, t));
      if (S_ === 'long') return 0.72 + 0.28 * Math.pow(Math.sin(Math.PI * t), 0.5);
      if (S_ === 'round') return 0.60 + 0.40 * Math.pow(Math.sin(Math.PI * t), 0.24);
      if (S_ === 'tuna' || S_ === 'sword') {
        if (t < 0.30) return 0.55 + 0.45 * (t / 0.30);
        if (t < 0.74) return 1 - 0.14 * ((t - 0.30) / 0.44);
        return 0.86 - 0.50 * Math.pow((t - 0.74) / 0.26, 1.25);
      }
      if (t < 0.26) return 0.52 + 0.48 * (t / 0.26);
      if (t < 0.72) return 1 - 0.10 * ((t - 0.26) / 0.46);
      return 0.90 - 0.48 * Math.pow((t - 0.72) / 0.28, 1.3);
    }
    function topAt(xx) { return cy - ry * prof((xx - x0) / span); }
    function botAt(xx) { return cy + ry * prof((xx - x0) / span); }

    /* ---------- 조개 ---------- */
    if (S_ === 'shell') {
      var hx2 = 14, hy2 = 14;
      for (y = 1; y <= 13; y++) for (x = 2; x <= 26; x++) {
        var ax = (x - hx2) / 10.6, ay = (y - hy2) / 12.0;
        var dd = Math.sqrt(ax * ax + ay * ay);
        var ang = Math.atan2(hy2 - y, x - hx2);
        if (dd <= 1 && ang > 0.08 && ang < Math.PI - 0.08) {
          set(x, y, Math.abs(Math.sin(ang * 11)) < 0.3 ? '2' : (dd < 0.42 ? '3' : '1'));
        }
      }
      bodyOut();
      set(13, 6, 'g'); set(14, 6, 'g'); set(13, 7, 'g'); set(14, 7, 'g');
      set(12, 6, 'g'); set(15, 6, 'g'); set(12, 7, '6'); set(15, 7, '6');
      set(12, 5, '9'); set(15, 5, '9'); set(13, 5, '9'); set(14, 5, '9');
      return g;
    }
    /* ---------- 오징어 · 문어 ---------- */
    if (S_ === 'squid' || S_ === 'octopus') {
      var oct = S_ === 'octopus';
      var mx = 14, my = oct ? 4.8 : 4.4, mrx = oct ? 5.4 : 3.4, mry = oct ? 3.8 : 2.4;
      for (y = 0; y < 12; y++) for (x = 0; x < GW_F; x++) {
        var qx = (x - mx) / mrx, qy = (y - my) / mry;
        if (qx * qx + qy * qy <= 1) set(x, y, qy < -0.35 ? '2' : (qy > 0.42 ? '3' : '1'));
      }
      var legs = oct ? 8 : 7;
      for (i = 0; i < legs; i++) {
        var lx = mx - mrx + 1.2 + i * (2 * mrx - 2.4) / (legs - 1);
        var ln = oct ? 8 : 9;
        for (k = 1; k <= ln; k++) {
          var sway = Math.sin(k * 0.66 + i * 1.5) * (0.5 + k * 0.32);
          var px2 = lx + sway, py2 = my + mry * 0.55 + k;
          set(px2, py2, k > ln - 3 ? '5' : '4');
          set(px2 + (k > 2 ? 1 : 0), py2, '4');
        }
      }
      bodyOut();
      set(mx - 2, my - 1, '7'); set(mx - 1, my - 1, '7'); set(mx - 2, my, '8');
      set(mx + 2, my - 1, '7'); set(mx + 3, my - 1, '7'); set(mx + 3, my, '8');
      set(mx - 3, my - 2, '9'); set(mx + 2, my - 2, '9');
      if (oct) { set(mx, my - 1, '2'); set(mx - 1, my + 1, '2'); set(mx + 1, my + 1, '2'); }
      return g;
    }
    /* ---------- 해마 ---------- */
    if (S_ === 'seahorse') {
      var path = [[13, 2], [14, 2], [13, 3], [14, 3], [12, 3], [12, 4], [13, 4], [14, 4], [11, 5], [12, 5], [13, 5], [14, 5],
        [11, 6], [12, 6], [13, 6], [14, 6], [11, 7], [12, 7], [13, 7], [11, 8], [12, 8], [13, 8],
        [10, 9], [11, 9], [12, 9], [10, 10], [11, 10], [9, 10], [9, 11], [10, 11], [8, 11], [8, 12], [9, 12], [7, 12], [7, 13], [8, 13]];
      for (i = 0; i < path.length; i++) set(path[i][0], path[i][1], '1');
      /* 주둥이 */
      set(15, 4, '1'); set(16, 4, '2'); set(17, 4, '2'); set(16, 3, '1'); set(15, 3, '1');
      /* 등지느러미 */
      for (i = 0; i < 5; i++) { set(15, 6 + i, '4'); set(16, 6 + i, i % 2 ? '5' : '4'); }
      /* 배 하이라이트 */
      for (i = 0; i < 4; i++) set(13, 6 + i, '3');
      bodyOut();
      set(13, 2, '7'); set(14, 2, '8'); set(14, 1, '9'); set(12, 2, '9'); set(12, 1, '2');
      return g;
    }

    /* ---------- 몸통 ---------- */
    for (x = x0; x <= x1; x++) {
      var hh = ry * prof((x - x0) / span);
      var yTop = Math.round(cy - hh), yBot = Math.round(cy + hh);
      for (y = yTop; y <= yBot; y++) {
        var v = (y - cy) / Math.max(0.6, hh);
        set(x, y, v < -0.40 ? '2' : (v > 0.30 ? '3' : '1'));
      }
    }
    /* ---------- 꼬리 ---------- */
    if (A.tail === 'fork' || A.tail === 'crescent' || A.tail === 'fan') {
      var tl = A.tail === 'crescent' ? 7 : 6;
      for (i = 1; i <= tl; i++) {
        var txx = x0 - i;
        var gap = A.tail === 'fan' ? 0.15 : (A.tail === 'crescent' ? 2.0 + i * 0.95 : 1.0 + i * 0.5);
        var band = A.tail === 'crescent' ? 1.6 + i * 0.15 : (A.tail === 'fan' ? 2.4 + i * 0.8 : 2.0 + i * 0.4);
        var nb = Math.max(1, Math.round(band));
        for (k = 0; k < nb; k++) {
          set(txx, cy - gap - k, k === 0 ? '5' : '4');
          set(txx, cy + gap + k, k === 0 ? '5' : '4');
        }
      }
      /* 꼬리 뿌리 — 몸통과 이어지게 두 칸 두께로 채운다 */
      for (i = 0; i <= 2; i++) {
        var rootH = Math.round(ry * prof(0) * 0.9);
        for (k = -rootH; k <= rootH; k++) set(x0 - i, cy + k, k === -rootH || k === rootH ? '5' : '4');
      }
    } else if (A.tail === 'ribbon') {
      for (i = 1; i <= 9; i++) {
        var wv2 = Math.sin(i * 0.62) * 2.0;
        set(x0 - i, cy - 1 + wv2, '5');
        set(x0 - i, cy + wv2, '4');
        set(x0 - i, cy + 1 + wv2, i < 5 ? '4' : '');
      }
    }
    /* ---------- 등지느러미 ---------- */
    var ds = x0 + Math.round(span * 0.26), de = x0 + Math.round(span * 0.58);
    if (A.dorsal === 'sail' || A.dorsal === 'spiky' || A.dorsal === 'small') {
      for (x = ds; x <= de; x++) {
        var tt = (x - ds) / Math.max(1, de - ds);
        var fh = A.dorsal === 'sail' ? (1.0 + Math.sin(Math.PI * (0.2 + tt * 0.8)) * 4.0)
          : A.dorsal === 'spiky' ? ((x % 2 === 0) ? 3.0 : 1.2)
            : (1 + Math.sin(Math.PI * tt) * 1.6);
        var tpx = Math.round(topAt(x)), nn = Math.max(1, Math.round(fh));
        for (k = 1; k <= nn; k++) set(x, tpx - k, k === nn ? '5' : '4');
      }
    } else if (A.dorsal === 'ridge') {
      for (x = x0 + 1; x <= x1 - 2; x++) { set(x, topAt(x) - 1, '4'); if (x % 3 === 0) set(x, topAt(x) - 2, '5'); }
    }
    /* ---------- 배지느러미 ---------- */
    var as2 = x0 + Math.round(span * 0.42), ae2 = x0 + Math.round(span * 0.70);
    for (x = as2; x <= ae2; x++) {
      var tt2 = (x - as2) / Math.max(1, ae2 - as2);
      var ah = 1 + Math.sin(Math.PI * tt2) * 2.0;
      var bpx = Math.round(botAt(x)), nn2 = Math.max(1, Math.round(ah));
      for (k = 1; k <= nn2; k++) set(x, bpx + k, k === nn2 ? '5' : '4');
    }
    /* ---------- 가슴지느러미 ---------- */
    var pcx = x0 + Math.round(span * 0.60), pcy = Math.round(cy + ry * 0.26);
    for (i = 0; i < 3; i++) { set(pcx + i, pcy + Math.round(i * 0.6), '4'); set(pcx + i + 1, pcy + Math.round(i * 0.6), '5'); }
    /* ---------- 다리(폐어·도롱뇽) ---------- */
    if (A.legs) {
      [[x0 + 4, 1], [x1 - 6, -1], [x0 + 10, 1], [x1 - 11, -1]].forEach(function (L) {
        var bx2 = L[0], by2 = Math.round(botAt(L[0])) + 1;
        set(bx2, by2, '4'); set(bx2 + L[1], by2 + 1, '4'); set(bx2, by2 + 1, '5');
      });
    }
    /* ---------- 가시(복어) ---------- */
    if (S_ === 'round') {
      for (i = 0; i < 16; i++) {
        var an = i / 16 * Math.PI * 2;
        var sx2 = 16.5 + Math.cos(an) * 6.8, sy2 = cy + Math.sin(an) * 6.1;
        if (!at(sx2, sy2)) set(sx2, sy2, '5');
      }
    }

    /* ---------- 무늬 ---------- */
    var pat = A.pattern || 'none';
    if (pat !== 'none') {
      for (y = 0; y < GH_F; y++) for (x = 0; x < GW_F; x++) {
        var c2 = g[y][x];
        if (c2 !== '1' && c2 !== '2' && c2 !== '3') continue;
        if (pat === 'scale') { if (x % 3 === 0 && y % 2 === 1) g[y][x] = '6'; }
        else if (pat === 'stripe') { if (x % 4 === 1 && y < cy + 1) g[y][x] = '6'; }
        else if (pat === 'wave') { if (Math.abs((y - cy) - Math.sin(x * 0.62) * 1.5) < 0.62 && y <= cy) g[y][x] = '6'; }
        else if (pat === 'spot') { if (((x * 13 + y * 7) % 11) === 0 && y < cy + 1) g[y][x] = '6'; }
        else if (pat === 'band') { if (Math.abs(y - cy) <= 0.55) g[y][x] = '6'; }
        else if (pat === 'cloud') {
          if (((x * 3 + y * 5) % 9) === 0) g[y][x] = '9';
          else if (((x * 5 + y * 3) % 13) === 0) g[y][x] = '6';
        } else if (pat === 'rainbow') {
          g[y][x] = 'r' + Math.floor(((x * 17 + y * 29) % 300) / 30);
        }
      }
    }
    bodyOut();

    /* ---------- 아가미 · 입 · 눈 ---------- */
    var gx2 = Math.round(x0 + span * 0.66);
    for (i = -2; i <= 2; i++) set(gx2 - Math.abs(i) * 0.4, cy + i, '2');
    var mY = Math.round(cy + ry * 0.26);
    set(x1, mY, 'o'); set(x1 - 1, mY, 'o');
    if (A.bill) { for (i = 1; i <= 4; i++) { set(x1 + i, cy, '2'); set(x1 + i, cy + 1, 'o'); } }
    var ex = Math.round(x0 + span * 0.80), ey = Math.round(cy - ry * 0.30);
    set(ex, ey, '7'); set(ex + 1, ey, '7');
    set(ex, ey + 1, '7'); set(ex + 1, ey + 1, '8');
    set(ex + 1, ey - 1, '9');
    /* 비늘 하이라이트 */
    set(Math.round(x0 + span * 0.52), Math.round(cy - ry * 0.55), '9');
    set(Math.round(x0 + span * 0.56), Math.round(cy - ry * 0.55), '9');
    return g;
  }
  /* 16비트 물고기 WebP — images 로 생성한 어종별 스프라이트 (없으면 코드 도트로 폴백) */
  var FIMG = {};
  function fishImg(id) {
    if (FIMG[id] !== undefined) return FIMG[id];
    var im = null;
    try {
      var src = (typeof window.A === 'function') ? window.A('fish_' + id + '.webp') : '';
      if (src && String(src).indexOf('fish_') !== 0) { im = new Image(); im.src = src; }
    } catch (eImg) { im = null; }
    FIMG[id] = im;
    return im;
  }
  function imgReady(im) { return !!(im && im.complete && im.naturalWidth > 0); }
  function warmFish() {
    for (var t in FISH) {
      for (var i = 0; i < FISH[t].length; i++) fishImg(FISH[t][i].id);
    }
  }
  /* 16비트 요리 도구·접시 WebP */
  var CIMG = {};
  function cookImg(key) {
    if (CIMG[key] !== undefined) return CIMG[key];
    var im = null;
    try {
      var src = (typeof window.A === 'function') ? window.A('cook_' + key + '.webp') : '';
      if (src && String(src).indexOf('cook_') !== 0) { im = new Image(); im.src = src; }
    } catch (eImg2) { im = null; }
    CIMG[key] = im;
    return im;
  }
  function warmCook() {
    ['pan', 'pot', 'herbgrill', 'vegsoup', 'seafoodpot', 'goldplate', 'salad'].forEach(function (k) { cookImg(k); });
  }
  function fishThumb(id, f) {
    var src = '';
    try { src = (typeof window.A === 'function') ? window.A('fish_' + id + '.webp') : ''; } catch (eT) { src = ''; }
    if (!src || String(src).indexOf('fish_') === 0) return (f && f.ico) || '🐟';
    return '<img class="fthumb" src="' + src + '" alt="">';
  }
  function cookThumb(key, ico) {
    var src = '';
    try { src = (typeof window.A === 'function') ? window.A('cook_' + key + '.webp') : ''; } catch (eT2) { src = ''; }
    if (!src || String(src).indexOf('cook_') === 0) return ico;
    return '<img class="cthumb" src="' + src + '" alt="">';
  }
  /* 물고기 한 마리를 화면에 그린다 — lenPx 는 꼬리부터 주둥이까지 길이 */
  function drawFishPix(ctx, x, y, lenPx, id, opt) {
    opt = opt || {};
    var A = fishArtOf(id);
    var IM = fishImg(id);
    if (imgReady(IM)) {
      var iw = IM.naturalWidth, ih = IM.naturalHeight;
      var w2 = Math.max(10, lenPx), h2 = w2 * ih / iw;
      /* 세로로 긴 어종(해마·잉어)이 화면을 덮지 않게 높이를 함께 제한한다 */
      var maxH = lenPx * 0.92;
      if (h2 > maxH) { h2 = maxH; w2 = h2 * iw / ih; }
      ctx.save();
      ctx.translate(Math.round(x), Math.round(y));
      if (opt.rot) ctx.rotate(opt.rot);
      if (opt.flip) ctx.scale(-1, 1);
      if (opt.alpha !== undefined) ctx.globalAlpha = opt.alpha;
      if (A.glow) {
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        var gr1 = ctx.createRadialGradient(0, 0, 1, 0, 0, w2 * 0.62);
        gr1.addColorStop(0, A.glow); gr1.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.globalAlpha = (opt.alpha === undefined ? 1 : opt.alpha) * 0.26;
        ctx.fillStyle = gr1; ctx.beginPath(); ctx.arc(0, 0, w2 * 0.62, 0, 7); ctx.fill();
        ctx.restore();
      }
      var sm1 = ctx.imageSmoothingEnabled;
      ctx.imageSmoothingEnabled = (w2 < iw * 0.92);
      ctx.drawImage(IM, -w2 / 2, -h2 / 2, w2, h2);
      ctx.imageSmoothingEnabled = sm1;
      ctx.restore();
      return { w: w2, h: h2 };
    }
    var grid = fishGrid(A);
    var p = Math.max(1, Math.round(lenPx / GW_F));
    var w = GW_F * p, h = GH_F * p;
    var pal = {}, k;
    for (k in FART_DEF) pal[k] = FART_DEF[k];
    if (A.p) for (k in A.p) pal[k] = A.p[k];
    ctx.save();
    ctx.translate(Math.round(x), Math.round(y));
    if (opt.rot) ctx.rotate(opt.rot);
    if (opt.flip) ctx.scale(-1, 1);
    if (opt.alpha !== undefined) ctx.globalAlpha = opt.alpha;
    if (A.glow) {
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      var gr = ctx.createRadialGradient(0, 0, 1, 0, 0, w * 0.62);
      gr.addColorStop(0, A.glow); gr.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.globalAlpha = (opt.alpha === undefined ? 1 : opt.alpha) * 0.30;
      ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(0, 0, w * 0.62, 0, 7); ctx.fill();
      ctx.restore();
    }
    var x0p = -Math.round(w / 2), y0p = -Math.round(h / 2);
    for (var gy = 0; gy < GH_F; gy++) {
      for (var gx = 0; gx < GW_F; gx++) {
        var ch = grid[gy][gx];
        if (!ch) continue;
        ctx.fillStyle = pal[ch] || pal[1];
        ctx.fillRect(x0p + gx * p, y0p + gy * p, p, p);
      }
    }
    if (A.lamp) {
      ctx.fillStyle = pal.g;
      ctx.fillRect(x0p + 22 * p, y0p + 1 * p, p, p);
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = 'rgba(255,235,160,0.5)';
      ctx.beginPath(); ctx.arc(x0p + 22.5 * p, y0p + 1.5 * p, p * 2.4, 0, 7); ctx.fill();
      ctx.restore();
    }
    ctx.restore();
    return { w: w, h: h };
  }
  function fishTable(place) {
    var t = town();
    if (place === 'sea' || (t === 'sea')) return FISH.sea;
    if (place === 'oasis') return FISH.desert;
    if (place === 'sky') return FISH.sky;
    return FISH[t] || FISH.byeolbit;
  }
  /* 검수용 — 모든 어종을 한 판에 그려 본다 (게임 화면에는 나오지 않는다) */
  function fishGallery(cv) {
    var ids = [], seen = {};
    for (var t in FISH) {
      FISH[t].forEach(function (f) { if (!seen[f.id]) { seen[f.id] = 1; ids.push(f); } });
    }
    var cols = 4, cw = 168, ch = 118;
    var rows = Math.ceil(ids.length / cols);
    cv.width = cols * cw; cv.height = rows * ch;
    var ctx = cv.getContext('2d');
    var grd = ctx.createLinearGradient(0, 0, 0, cv.height);
    grd.addColorStop(0, '#16222c'); grd.addColorStop(1, '#0a1016');
    ctx.fillStyle = grd; ctx.fillRect(0, 0, cv.width, cv.height);
    ids.forEach(function (f, i) {
      var cx = (i % cols) * cw + cw / 2, cy = Math.floor(i / cols) * ch + ch / 2 - 8;
      drawFishPix(ctx, cx, cy, 86, f.id, {});
      ctx.fillStyle = '#ffe9bc'; ctx.font = '700 13px "Pretendard",system-ui,sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(f.n, cx, cy + 52);
      ctx.fillStyle = '#8fa6b8'; ctx.font = '500 10px "Pretendard",system-ui,sans-serif';
      ctx.fillText(f.id + ' · ' + f.price + 'G', cx, cy + 67);
    });
    return ids.length;
  }
  function cropList(place) {
    var t = town();
    return Object.keys(CROPS).filter(function (k) { return CROPS[k].town === t; });
  }
  function sellOf(id, base) {
    try { return RG_TOWN.sellPrice(id, base); } catch (e) { return base; }
  }

  /* ---------------- 생활 바 (하단 컴팩트) ---------------- */
  var BAR = null;
  function css() {
    if ($('life2css')) return;
    var st = document.createElement('style');
    st.id = 'life2css';
    st.textContent =
      '.life2{position:relative;z-index:5;display:flex;flex-direction:column;gap:5px;padding:6px 8px 8px;border-radius:12px;background:linear-gradient(180deg,rgba(22,16,30,.94),rgba(12,9,18,.97));border:1px solid rgba(255,220,160,.26);box-shadow:0 -6px 18px rgba(0,0,0,.4);backdrop-filter:blur(3px)}' +
      '.life2 .l2-top{display:flex;align-items:center;gap:7px;font:700 12.5px "Pretendard",system-ui,sans-serif;color:#ffe9bc}' +
      '.life2 .l2-top .l2-x{margin-left:auto;border:none;background:rgba(255,220,160,.12);color:#ffe9bc;border-radius:8px;padding:4px 8px;font:600 11px "Pretendard",sans-serif}' +
      '.life2 .l2-note{font:500 11px "Pretendard",system-ui,sans-serif;color:#c9bcd4;line-height:1.45;margin:0}' +
      '.life2 .l2-bar{position:relative;height:14px;border-radius:7px;background:rgba(120,96,60,.35);overflow:hidden;border:1px solid rgba(180,140,80,.4)}' +
      '.life2 .l2-zone{position:absolute;top:0;bottom:0;background:linear-gradient(180deg,#b6f08a,#4fae45);opacity:.9}' +
      '.life2 .l2-mark{position:absolute;top:-3px;bottom:-3px;width:4px;border-radius:2px;background:#fff2c8;box-shadow:0 0 7px rgba(255,240,180,.9);left:0}' +
      '.life2 .l2-btns{display:flex;gap:6px}' +
      '.life2 button.l2b{flex:1;padding:8px 6px;border-radius:9px;border:1px solid rgba(255,220,160,.3);background:rgba(255,214,140,.12);color:#ffe9bc;font:600 11.5px "Pretendard",system-ui,sans-serif;cursor:pointer;white-space:nowrap}' +
      '.life2 button.l2b.main{background:linear-gradient(180deg,#ffe2a8,#e8b45f);color:#3a2410;border-color:#b98a42}' +
      '.life2 .l2-tries{display:flex;gap:5px;margin-left:auto}' +
      '.life2 .l2-tries i{width:7px;height:7px;border-radius:50%;background:#5b4b6a;display:inline-block}' +
      '.life2 .l2-tries i.on{background:#ffd98a;box-shadow:0 0 6px rgba(255,220,140,.8)}' +
      '.life2 .l2-seeds{display:flex;gap:5px;overflow-x:auto;padding-bottom:2px}' +
      '.life2 .l2-seeds button{flex:0 0 auto;padding:6px 9px;border-radius:8px;border:1px solid rgba(255,220,160,.26);background:rgba(255,255,255,.08);color:#ffe9bc;font:600 11px "Pretendard",sans-serif}' +
      '.town-layer.life-on .town-log,.town-layer.life-on .town-interact,.town-layer.life-on .town-foot{display:none}' +
      '.town-layer.life-on .town-wrap{flex:1 1 auto;min-height:0}' +
      /* 낚시 */
      '.life2 .l2-water{position:relative;height:46px;border-radius:10px;overflow:hidden;background:linear-gradient(180deg,#123a52,#0b2434);border:1px solid rgba(120,190,220,.3)}' +
      '.life2 .l2-water::after{content:"";position:absolute;left:0;right:0;top:14px;height:2px;background:rgba(150,220,240,.25)}' +
      '.life2 .l2-bob{position:absolute;left:50%;top:16px;transform:translateX(-50%);font-size:18px;filter:drop-shadow(0 2px 2px rgba(0,0,0,.5))}' +
      '.life2 .l2-hint{color:#ffe9a8}' +
      '.life2 .l2-alert{color:#ffb0a0;font-weight:800;animation:l2pulse .5s ease-in-out infinite alternate}' +
      '@keyframes l2pulse{from{opacity:.65}to{opacity:1}}' +
      '.life2 .l2-timeout{height:9px;border-radius:5px;background:rgba(120,60,50,.5);overflow:hidden;border:1px solid rgba(255,150,120,.5)}' +
      '.life2 .l2-timeout b{display:block;height:100%;background:linear-gradient(90deg,#ffb36a,#ff6a4a)}' +
      '.life2 .l2-tensionbar{position:relative;height:18px;border-radius:9px;background:linear-gradient(90deg,#3a2a18,#4a3520);border:1px solid rgba(180,140,80,.45);overflow:hidden}' +
      '.life2 .l2-tensionbar .l2-good{position:absolute;left:34%;width:34%;top:0;bottom:0;background:rgba(120,220,120,.30);border-left:1px solid rgba(150,240,150,.7);border-right:1px solid rgba(150,240,150,.7)}' +
      '.life2 .l2-tensionbar i{position:absolute;top:-2px;bottom:-2px;width:6px;margin-left:-3px;border-radius:3px;background:#fff2c8;box-shadow:0 0 8px rgba(255,240,180,.9)}' +
      '.life2 .l2-progress{height:9px;border-radius:5px;background:rgba(60,80,60,.55);overflow:hidden;border:1px solid rgba(120,180,120,.4)}' +
      '.life2 .l2-progress b{display:block;height:100%;width:0;background:linear-gradient(90deg,#8fe07a,#4cae42)}' +
      '.life2 button.l2b.big{padding:11px 8px;font-size:12.5px}' +
      '.life2 button.l2b.on{background:linear-gradient(180deg,#fff0c0,#e8b45f);color:#3a2410}' +
      /* 텃밭 */
      '.life2 .l2-plots{display:flex;gap:5px}' +
      '.life2 .l2-plots .pl{flex:1;height:30px;border-radius:8px;display:flex;align-items:center;justify-content:center;position:relative;font-size:15px;background:rgba(70,50,32,.6);border:1px solid rgba(150,110,70,.5)}' +
      '.life2 .l2-plots .pl.empty{color:#6d5a44}' +
      '.life2 .l2-plots .pl.good{border-color:#9ad07a;box-shadow:inset 0 0 8px rgba(120,210,110,.35)}' +
      '.life2 .l2-plots .pl.gold{border-color:#ffd166;box-shadow:inset 0 0 10px rgba(255,210,110,.55)}' +
      '.life2 .l2-plots .pl.dirt{background:rgba(58,44,30,.85)}' +
      '.life2 .l2-plots .pl i{position:absolute;font-size:9px;font-style:normal}' +
      '.life2 .l2-plots .pl i.w{left:1px;top:0}' +
      '.life2 .l2-plots .pl i.b{right:1px;bottom:0}';
    document.head.appendChild(st);
  }
  function bar() {
    css();
    var layer = $('townLayer');
    /* 방(실내) 안에서 생활을 열면(수산시장 그물 정리·온천장 목욕 등) 마을 지도로 나와서 진행한다.
       숨은 마을 레이어 안에 바가 생겨 '아무 일도 안 일어나고' 모드만 잡히는 것을 막는다. */
    if (!layer || layer.hidden) {
      try { if (window.RG_IN && RG_IN.isOpen && RG_IN.isOpen()) RG_IN.close(); } catch (e0) {}
      layer = $('townLayer');
    }
    if (!layer || layer.hidden) {
      /* 마을 지도가 없으면 생활 무대도 없다 — 모드를 남기지 않고 안내만 한다 */
      LIFE.mode = ''; LIFE.phase = '';
      toast('마을에 나가서 이용할 수 있습니다');
      return null;
    }
    if (!BAR) {
      BAR = document.createElement('div');
      BAR.id = 'lifeBar'; BAR.className = 'life2';
      if (layer) layer.appendChild(BAR);
    }
    if (layer) layer.classList.add('life-on');
    BAR.hidden = false;
    return BAR;
  }
  function hideBar() {
    var layer = $('townLayer');
    if (layer) layer.classList.remove('life-on');
    if (BAR) { BAR.hidden = true; BAR.innerHTML = ''; }
  }
  function setBar(html, binds) {
    var b = bar();
    if (!b) return;
    b.innerHTML = html;
    b.querySelectorAll('[data-l2]').forEach(function (el) {
      el.onclick = function () {
        var a = el.getAttribute('data-l2');
        sfx('click');
        if (binds && binds[a]) binds[a]();
      };
    });
  }
  /* 이 파일 안에서만 쓰는 달 표기 (마을별 1회 제한 기록용) */
  function monthKey() { var s = S(); return s ? ('y' + s.age + 'm' + s.month) : ''; }

  /* 예약된 setTimeout은 닫을 때 한 번에 정리한다 */
  var timers = [];
  function later(fn, ms) {
    var id = setTimeout(function () {
      var i = timers.indexOf(id); if (i >= 0) timers.splice(i, 1);
      fn();
    }, ms);
    timers.push(id);
    return id;
  }
  function clearTimers() {
    for (var i = 0; i < timers.length; i++) clearTimeout(timers[i]);
    timers = [];
  }

  /* 낚시 릴 버튼에 붙인 리스너(창 pointerup 포함)를 다음 그리기·닫기 때 걷어낸다 */
  var reelOff = null;
  function close() {
    /* 어떤 단계에서 닫아도 반드시 .town-layer.life-on 을 풀고 방향키를 돌려준다.
       (예전 코드는 없는 stopTick() 을 불러 close 가 그 자리에서 멈췄다) */
    try { stopBite(); } catch (e0) {}
    try { stopFight(); } catch (e1) {}
    try { clearTimers(); } catch (e2) {}
    try { if (reelOff) { reelOff(); reelOff = null; } } catch (e3) {}
    LIFE.mode = ''; LIFE.phase = '';
    LIFE.hold = false; LIFE.fish = null; LIFE.zone = null;
    LIFE.dad = null; LIFE.jump = null; LIFE.dadRes = null;
    try { var dp = $('lifeDadPick'); if (dp) dp.hidden = true; } catch (e4) {}
    try { hideBar(); } catch (e4) {}
    try { RG.save && RG.save(); } catch (e) {}
  }
  window.addEventListener('RG_LIFE_CLOSED', function () { close(); });

  /* ---------------- 생활 상태 ---------------- */
  var LIFE = { mode: '', phase: '', t0: 0, spot: null, tries: 0, got: [], bob: 0, pullT: 0, fish: null, water: 0, seed: '' };

  /* 스팟: 마을별 낚시·밭·산길 좌표 */
  var SPOT = {
    byeolbit: { fish: { x: 34.5, y: 5.3, dir: 'down', bob: { x: 34.7, y: 3.3 } }, plots: { x: 2, y: 23, w: 6 }, stand: { x: 4.5, y: 25.2 },
      hike: [[4, 12], [4, 11], [3, 10], [3, 9], [2, 8], [2, 7], [3, 6], [3, 5], [3, 4]] },
    port: { fish: { x: 28, y: 24.2, dir: 'down', bob: { x: 28, y: 26.6 } }, plots: { x: 2, y: 13, w: 6 }, stand: { x: 4.5, y: 15.0 },
      beach: { x: 12, y: 17 } },
    onsen: { fish: { x: 10.4, y: 18.4, dir: 'down', bob: { x: 8.6, y: 20.2 } }, plots: { x: 32, y: 11, w: 6 }, stand: { x: 34.5, y: 13.0 },
      bath: { x: 10.2, y: 19.6 } },
    desert: { fish: { x: 8.6, y: 21.4, dir: 'down', bob: { x: 9.2, y: 22.4 } }, plots: { x: 2, y: 20, w: 6 }, stand: { x: 4.4, y: 21.8 } },
    sky: { fish: { x: 17.4, y: 18.0, dir: 'down', bob: { x: 18.0, y: 19.2 } }, plots: { x: 14, y: 19, w: 6 }, stand: { x: 16.4, y: 20.6 } },
    island: { fish: { x: 21, y: 32.4, dir: 'down', bob: { x: 21, y: 34.6 } }, plots: { x: 2, y: 20, w: 6 }, stand: { x: 4.4, y: 21.8 } },
    sea: { fish: { x: 13, y: 16, dir: 'down', bob: { x: 13, y: 17 } }, plots: { x: 2, y: 10, w: 6 }, stand: { x: 4.4, y: 11.8 } }
  };
  function spotOf() { return SPOT[town()] || SPOT.byeolbit; }

  /* 생활 무대 보장 — 실내(방)에 있으면 마을로 나온 뒤 물가·밭 좌표에 세운다 */
  function stage() {
    var layer = $('townLayer');
    if (layer && !layer.hidden) return true;
    try { if (window.RG_IN && RG_IN.isOpen && RG_IN.isOpen()) RG_IN.close(); } catch (e0) {}
    layer = $('townLayer');
    if (layer && !layer.hidden) return true;
    toast('마을에 나가서 이용할 수 있습니다');
    return false;
  }

  /* ---------------- 낚시 ---------------- */
  function fish(place) {
    try { warmFish(); warmCook(); } catch (eWarm) {}
    var L = ensure(), s = S(); if (!L || !s) return;
    if (!stage()) return;
    LIFE.mode = 'fish'; LIFE.phase = 'cast'; LIFE.t0 = performance.now(); LIFE.tries = 3; LIFE.got = []; LIFE.place = place || town();
    LIFE.fish = null; LIFE.tension = 0.42; LIFE.prog = 0; LIFE.hold = false; LIFE.lowT = 0;
    var sp = spotOf().fish, t = tstate();
    if (t) { t.held = null; t.path = []; t.px = sp.x; t.py = sp.y; t.dir = sp.dir; t.face = 1; }
    sfx('ok');
    drawFishBar('cast');
    later(function () { if (LIFE.mode === 'fish' && LIFE.phase === 'cast') startBite(); }, 720);
    try { if (RG.bgmScene) RG.bgmScene('village'); } catch (e) {}
  }
  /* ---------------- 낚시: 입질 → 챌질 → 릴 장력 싸움 ---------------- */
  function pickFish() {
    var tbl = fishTable(LIFE.place), pool = [], total = 0;
    tbl.forEach(function (f) { total += f.w; for (var i = 0; i < f.w; i++) pool.push(f); });
    return pool[Math.floor(Math.random() * pool.length)];
  }
  function startBite() {
    LIFE.phase = 'bite';
    LIFE.biteAt = performance.now() + 700 + Math.random() * 1500;
    LIFE.windowMs = 980;
    drawFishBar('bite');
    tickBite();
  }
  var biteRaf = 0;
  function tickBite() {
    if (biteRaf) return;
    function step(now) {
      if (LIFE.mode !== 'fish' || LIFE.phase !== 'bite') { biteRaf = 0; return; }
      var bt = $('l2bite');
      if (bt) {
        var wob = Math.sin(now / 140) * 2;
        bt.style.transform = 'translateY(' + wob.toFixed(1) + 'px)';
      }
      if (now >= LIFE.biteAt) {
        LIFE.phase = 'hooked';
        LIFE.hookUntil = now + LIFE.windowMs;
        drawFishBar('hook');
        biteRaf = requestAnimationFrame(function loop2(n2) {
          if (LIFE.mode !== 'fish' || LIFE.phase !== 'hooked') { biteRaf = 0; return; }
          var el = $('l2hookbar');
          if (el) el.style.width = Math.max(0, 100 * (LIFE.hookUntil - n2) / LIFE.windowMs).toFixed(1) + '%';
          if (n2 > LIFE.hookUntil) {
            biteRaf = 0;
            freezeFish();
            toast('입질을 놓쳤다… 찌만 둥실 떠 있다');
            LIFE.tries--;
            endTryOrNext();
            return;
          }
          biteRaf = requestAnimationFrame(loop2);
        });
        return;
      }
      biteRaf = requestAnimationFrame(step);
    }
    biteRaf = requestAnimationFrame(step);
  }
  function stopBite() { if (biteRaf) { cancelAnimationFrame(biteRaf); biteRaf = 0; } }
  function freezeFish() { LIFE.phase = 'waitagain'; }
  function endTryOrNext() {
    try { RG.save && RG.save(); } catch (e) {}
    if (LIFE.tries <= 0) { later(function () { if (LIFE.mode === 'fish') { LIFE.phase = 'done'; drawFishBar('done'); } }, 420); }
    else later(function () {
      if (LIFE.mode !== 'fish') return;
      LIFE.phase = 'cast'; drawFishBar('cast');
      later(function () { if (LIFE.mode === 'fish' && LIFE.phase === 'cast') startBite(); }, 620);
    }, 460);
  }
  function hook() {
    if (LIFE.phase !== 'hooked') return;
    stopBite();
    var f = pickFish();
    LIFE.fish = f;
    LIFE.res = Math.max(0.45, Math.min(1.3, (f.price || 40) / 190 + 0.35));
    LIFE.phase = 'fight';
    LIFE.tension = 0.45; LIFE.prog = 0; LIFE.lowT = 0; LIFE.hold = false;
    sfx('ok');
    drawFishBar('fight');
    startFight();
  }
  var fightRaf = 0, fightLast = 0;
  function startFight() {
    if (fightRaf) return;
    fightLast = performance.now();
    function step(now) {
      if (LIFE.mode !== 'fish' || LIFE.phase !== 'fight') { fightRaf = 0; return; }
      var dt = Math.min(0.05, (now - fightLast) / 1000 || 0.016); fightLast = now;
      var tsec = (now - LIFE.t0) / 1000;
      /* 물고기 저항: 기본 저항 + 주기적 파동 + 이따금 튀는 힘 */
      var wave = Math.sin(tsec * (2.2 + LIFE.res * 1.7)) * 0.5 + Math.sin(tsec * 5.3) * 0.2;
      var kick = (Math.sin(tsec * 0.9 + 1.3) > 0.93) ? 0.55 : 0;
      var pull = 0.30 * LIFE.res + wave * 0.16 * LIFE.res + kick * LIFE.res;
      if (LIFE.hold) { LIFE.tension += (0.58 - pull) * dt; LIFE.prog += (0.30 + 0.24 * (1 - Math.abs(LIFE.tension - 0.55))) * dt; }
      else { LIFE.tension -= (0.30 + pull * 0.45) * dt; LIFE.prog -= 0.018 * dt; }
      LIFE.tension = Math.max(0, Math.min(1.2, LIFE.tension));
      LIFE.prog = Math.max(0, Math.min(1, LIFE.prog));
      if (LIFE.tension < 0.12) LIFE.lowT += dt; else LIFE.lowT = 0;
      var el = $('l2tension'), bar = $('l2prog');
      if (bar) bar.style.width = (LIFE.prog * 100).toFixed(1) + '%';
      if (el) {
        el.style.left = Math.min(100, LIFE.tension * 100) + '%';
        el.style.background = LIFE.tension > 0.9 ? '#ff8a6a' : (LIFE.tension < 0.16 ? '#7fb8ff' : '#fff2c8');
      }
      if (LIFE.tension >= 1.16) { fightRaf = 0; return failFish('줄이 팽팽하다… 결국 끊어졌다'); }
      if (LIFE.lowT > 1.7) { fightRaf = 0; return failFish('줄이 늘어졌다… 물고기가 빠져나갔다'); }
      if (LIFE.prog >= 1) { fightRaf = 0; return landFish(); }
      fightRaf = requestAnimationFrame(step);
    }
    fightRaf = requestAnimationFrame(step);
  }
  function stopFight() { if (fightRaf) { cancelAnimationFrame(fightRaf); fightRaf = 0; } }
  function failFish(msg) {
    stopFight();
    sfx('click');
    toast('🎣 ' + msg);
    LIFE.tries--;
    LIFE.phase = 'waitagain';
    endTryOrNext();
  }
  function landFish() {
    stopFight();
    var f2 = LIFE.fish;
    LIFE.got.push(f2);
    ensure().fish[f2.id] = (ensure().fish[f2.id] || 0) + 1;
    sfx(f2.price >= 120 ? 'fanfare' : 'coin');
    toast(f2.ico + ' ' + JW(f2.n, '을') + ' 낚았다! (' + f2.size + ')');
    try { if (RG_ALBUM && f2.price >= 150) RG_ALBUM.add('🐟', '큰 물고기', '물 위로 튀어 오른 것은 생각보다 무거웠다. 손아귀에 남은 비늘을 오래 들여다보았다.'); } catch (e) {}
    /* 물고기가 물에서 튀어 오르는 연출 — 찌 자리에서 물보라와 함께 세라(와 아빠) 쪽으로 */
    LIFE.jump = { f: f2, t0: Date.now(), dur: LIFE.dad ? 1200 : 1050 };
    if (LIFE.dad) {
      LIFE.phase = 'dadtalk';
      later(function () { if (LIFE.mode === 'fish') drawFishBar('dadtalk'); }, 1050);
      return;
    }
    LIFE.phase = 'waitagain';
    endTryOrNext();
  }
  /* ---------------- 요리 — 잡은 물고기·기른 채소로 한 끼 ---------------- */
  var RECIPES = [
    { id: 'herbgrill', n: '허브 생선구이', ico: '🐟', kind: 'fish', need: { fish: 1, crop: 1 },
      fx: { stress: -10, hp: 2, sense: 1 }, note: '프라이팬에 생선을 올리고 허브를 뿌린다.' },
    { id: 'vegsoup', n: '맑은 채소 수프', ico: '🥣', kind: 'veg', need: { crop: 2 },
      fx: { stress: -8, hp: 1, grace: 1 }, note: '채소를 잘게 썰어 냄비에 넣고 끓인다.' },
    { id: 'seafoodpot', n: '해산물 찜', ico: '🍲', kind: 'deluxe', need: { fish: 2, crop: 1 },
      fx: { stress: -14, hp: 3, grace: 1, charm: 1 }, note: '생선과 채소를 한 냄비에 겹겹이 안친다.' },
    { id: 'goldplate', n: '특급 황금 정식', ico: '🍱', kind: 'deluxe', need: { fish: 1, crop: 1, rare: 1 },
      fx: { stress: -20, hp: 4, grace: 2, sense: 2 }, note: '황금빛 생선과 특산 채소를 한 상에 올린다.' },
    { id: 'salad', n: '채소 샐러드', ico: '🥗', kind: 'veg', need: { crop: 2 },
      fx: { stress: -6, charm: 1, sense: 1 }, note: '싱싱한 채소를 그릇에 수북이 담는다.' }
  ];
  function pantryCount(kind) {
    var L = ensure(); if (!L) return 0;
    var n = 0, k;
    if (kind === 'fish') { for (k in L.fish) n += L.fish[k] || 0; }
    else {
      for (k in L.produce) {
        var base = String(k).split('#')[0], c = CROPS[base] || {};
        if (kind === 'rare') { if (c.spec) n += L.produce[k] || 0; }
        else n += L.produce[k] || 0;
      }
    }
    return n;
  }
  function canCook(r) {
    return pantryCount('fish') >= (r.need.fish || 0) && pantryCount('crop') >= (r.need.crop || 0) &&
      pantryCount('rare') >= (r.need.rare || 0);
  }
  /* 재료 소모 — 생선은 값싼 것부터, 채소는 일반 → 특산 순 */
  function eatIngredient(kind, rareFirst) {
    var L = ensure(); if (!L) return null;
    var k;
    if (kind === 'fish') {
      var best = null;
      for (k in L.fish) if (L.fish[k] > 0 && (!best || fishBase(k) < fishBase(best))) best = k;
      if (best) { L.fish[best]--; if (!L.fish[best]) delete L.fish[best]; return fishName(best).n; }
      return null;
    }
    var pick = null;
    for (k in L.produce) {
      if (!(L.produce[k] > 0)) continue;
      var base = String(k).split('#')[0], c = CROPS[base] || {};
      if (rareFirst ? !c.spec : c.spec) continue;
      pick = k; break;
    }
    if (!pick) for (k in L.produce) if (L.produce[k] > 0) { pick = k; break; }
    if (pick) {
      L.produce[pick]--; if (!L.produce[pick]) delete L.produce[pick];
      var b2 = String(pick).split('#')[0];
      return (CROPS[b2] || {}).n || '채소';
    }
    return null;
  }
  /* 요리 화면 */
  function cookSheet() {
    marketCss(); dadCss();
    var rows = '';
    RECIPES.forEach(function (r) {
      var ok = canCook(r);
      rows += '<div class="sheet-row"><div class="sheet-ico cico">' + cookThumb(r.id, r.ico) + '</div>' +
        '<div class="sheet-tx"><b>' + r.n + '</b><i>' + r.note + '</i>' +
        '<i>' + (ok ? '재료 충분' : '재료 부족') + ' · 생선 ' + pantryCount('fish') + '/' + (r.need.fish || 0) +
        ' · 채소 ' + pantryCount('crop') + '/' + (r.need.crop || 0) + (r.need.rare ? ' · 특산 ' + pantryCount('rare') + '/' + r.need.rare : '') + '</i></div>' +
        '<button class="go" data-cook="' + r.id + '"' + (ok ? '' : ' disabled') + '>요리</button></div>';
    });
    var h = '<p class="sheet-note">보유한 물고기·채소로 한 끼를 만듭니다. 재료가 소모되고 피로가 풀립니다. 누가 조리할지도 고를 수 있습니다.</p>' +
      rows + '<div class="sheet-btns"><button class="go alt" data-cookclose="1">닫기</button></div>';
    RG.openSheet('🍳 요리', h);
    var body = $('sheetBody'); if (!body) return;
    body.querySelectorAll('[data-cook]').forEach(function (b) {
      b.onclick = function () { chefPick(b.getAttribute('data-cook')); };
    });
    body.querySelectorAll('[data-cookclose]').forEach(function (b) {
      b.onclick = function () { try { RG.closeSheet(); } catch (e) {} };
    });
  }
  function chefPick(id) {
    dadCss();
    var r = null;
    RECIPES.forEach(function (x) { if (x.id === id) r = x; });
    if (!r || !canCook(r)) { toast('재료가 부족합니다'); return; }
    var layer = $('townLayer'); if (!layer) return;
    var el = $('lifeChefPick');
    if (!el) { el = document.createElement('div'); el.id = 'lifeChefPick'; el.className = 'dadpick'; layer.appendChild(el); }
    el.innerHTML = '<div class="dp-box">' +
      '<div class="dp-t">' + r.ico + ' ' + r.n + '</div>' +
      '<p class="dp-n">누가 조리할까요?</p>' +
      '<button class="dp-card" data-chef="alone">👧 혼자 요리한다<em>세라가 직접 팬과 냄비를 다룹니다.</em><i>감수성 · 기품 보너스</i></button>' +
      '<button class="dp-card" data-chef="dad">👨‍👧 아빠와 함께 요리한다<em>아빠가 옆에서 함께 손을 보탭니다.</em><i>부녀 애정 보너스</i></button>' +
      '<button class="dp-card" data-chef="butler">🤵 집사 알프레드에게 맡긴다<em>알프레드가 앞치마를 두르고 완벽하게 차립니다.</em><i>피로 추가 회복</i></button>' +
      '<button class="dp-cancel" data-chef="cancel">그만두기</button></div>';
    el.hidden = false;
    el.querySelectorAll('[data-chef]').forEach(function (b) {
      b.onclick = function () {
        var k = b.getAttribute('data-chef');
        el.hidden = true; sfx('click');
        if (k === 'cancel') return;
        try { RG.closeSheet(); } catch (e) {}
        cookStart(id, k);
      };
    });
  }
  function cookStart(id, chef) {
    var r = null;
    RECIPES.forEach(function (x) { if (x.id === id) r = x; });
    if (!r || !canCook(r)) { toast('재료가 부족합니다'); return; }
    var t = tstate();
    if (t) { t.held = null; t.path = []; }
    /* 요리는 반드시 집·별장의 주방(화덕 앞)에서 — 야외에서 누르면 실내로 들어가 이어서 한다 */
    startRoomCook(r, chef);
  }
  function drawCookBar() {
    var ck = LIFE.cook; if (!ck) return;
    var who = ck.chef === 'dad' ? '👨‍👧 아빠와 함께' : (ck.chef === 'butler' ? '🤵 알프레드가' : '👧 혼자');
    var h = '<div class="l2-top">🍳 ' + ck.r.n + '<span class="l2-tries">' + who + '</span><button class="l2-x" data-l2="stopcook">그만</button></div>' +
      '<p class="l2-note">' + (ck.r.kind === 'fish' ? '프라이팬이 지글지글… 생선 살이 하얗게 익어 갑니다.' :
        (ck.r.kind === 'deluxe' ? '고급 냄비에 황금빛 기운이 돕니다… 재료가 어우러집니다.' : '냄비가 보글보글… 채소 색이 국물에 번집니다.')) + '</p>' +
      '<div class="l2-progress"><b id="l2cookprog"></b></div>' +
      '<p class="l2-note">재료: ' + (ck.used.join(' · ') || '—') + '</p>';
    setBar(h, { stopcook: function () { finishCook(true); } });
    var raf = 0;
    var step = function () {
      if (LIFE.cook !== ck) return;
      var q = (Date.now() - ck.t0) / ck.dur;
      var el = $('l2cookprog'); if (el) el.style.width = Math.min(100, q * 100).toFixed(1) + '%';
      if (q >= 1) { finishCook(); return; }
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
  }
  function finishCook(early) {
    var ck = LIFE.cook; if (!ck) return;
    var r = ck.r, fx = {}, k;
    for (k in r.fx) fx[k] = r.fx[k];
    if (ck.chef === 'alone') { fx.sense = (fx.sense || 0) + 1; fx.grace = (fx.grace || 0) + 1; }
    if (ck.chef === 'dad') {
      fx.stress = (fx.stress || 0) - 4;
      try {
        var s1 = S(); if (s1) { if (!s1.village) s1.village = {}; if (!s1.village.npc) s1.village.npc = {};
          s1.village.npc.dad = Math.min(100, (s1.village.npc.dad || 0) + 4); }
      } catch (e1) {}
    }
    if (ck.chef === 'butler') { fx.stress = (fx.stress || 0) - 8; fx.hp = (fx.hp || 0) + 1; }
    if (!early) {
      try { RG.applyFx(fx); } catch (e2) {}
      sfx('fanfare');
      try { RG_ALBUM && RG_ALBUM.add(r.ico, r.n, ck.chef === 'dad' ? '아빠와 함께 만든 ' + r.n + '. 손이 부딪히고 웃음이 났다.' :
        (ck.chef === 'butler' ? '알프레드가 차린 ' + r.n + '. 식탁 위가 조용히 정돈되어 있었다.' :
          '내가 처음으로 끝까지 만든 ' + r.n + '. 짜고 맵고 그래도 다 먹었다.')); } catch (e3) {}
    }
    var word = early ? '요리를 그만두었다' : (r.ico + ' ' + r.n + ' 완성!');
    var line = [];
    if (fx.stress) line.push('😌 피로 ' + fx.stress);
    if (fx.hp) line.push('❤️ 체력 +' + fx.hp);
    if (fx.grace) line.push('👑 기품 +' + fx.grace);
    if (fx.sense) line.push('✨ 감수성 +' + fx.sense);
    if (fx.charm) line.push('💗 매력 +' + fx.charm);
    if (ck.chef === 'dad') line.push('💛 아빠와의 정 +4');
    LIFE.cook = null;
    LIFE.mode = '';
    hideBar();
    /* 실내 주방이면 걷기 잠금을 풀고, 완성 접시를 조리대 위에 남긴다 */
    endRoomCook(ck, early);
    try { RG.save && RG.save(); } catch (e4) {}
    toast(word + ' · ' + line.join(' · '));
    LIFE.cookDone = { t0: Date.now(), r: r, chef: ck.chef };
  }
  /* 16비트 조리 도구 — 지글지글 생선 프라이팬 / 보글보글 채소 냄비 */
  function drawCookware(ctx, cx, cy, ts, now, r) {    var key = (r.kind === 'fish') ? 'pan' : 'pot';
    var im = cookImg(key);
    cx = cx + ts * 0.42;
    var W = Math.round(ts * 1.95);
    var H = imgReady(im) ? Math.round(W * im.naturalHeight / im.naturalWidth) : Math.round(W * 0.62);
    var bx = Math.round(cx - W / 2), by = Math.round(cy + 4 - H);
    var fire = 0.72 + Math.sin(now / 90) * 0.28;
    if (imgReady(im)) {
      var sm2 = ctx.imageSmoothingEnabled;
      ctx.imageSmoothingEnabled = true;
      /* 바닥 그림자 */
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ctx.beginPath(); ctx.ellipse(cx, cy + 4, W * 0.42, 3.4, 0, 0, 7); ctx.fill();
      ctx.drawImage(im, bx, by, W, H);
      ctx.imageSmoothingEnabled = sm2;
    } else {
      ctx.fillStyle = r.kind === 'fish' ? '#3d3a44' : '#4a4652';
      ctx.fillRect(bx, by + H * 0.4, W, H * 0.6);
    }
    /* 화덕 불 — 장작 위에서 일렁이는 불꽃 */
    var fw2 = Math.round(W * 0.52);
    var baseY = Math.round(cy + 7);
    ctx.fillStyle = 'rgba(62,40,24,0.92)';
    ctx.fillRect(Math.round(cx - fw2 / 2 - 3), baseY, fw2 + 6, 3);
    ctx.fillStyle = 'rgba(120,78,42,0.85)';
    ctx.fillRect(Math.round(cx - fw2 / 2), baseY - 1, fw2, 2);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    var gg = ctx.createRadialGradient(cx, baseY - 5, 1, cx, baseY - 5, fw2 * 0.95);
    gg.addColorStop(0, 'rgba(255,190,96,' + (0.5 * fire).toFixed(2) + ')');
    gg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = gg;
    ctx.beginPath(); ctx.arc(cx, baseY - 5, fw2 * 0.95, 0, 7); ctx.fill();
    for (var fq = 0; fq < 5; fq++) {
      var tw2 = Math.max(3, Math.round(fw2 / 6));
      var tx2 = Math.round(cx - fw2 / 2 + fq * (fw2 / 5) + Math.sin(now / 140 + fq * 1.1) * 1.4);
      var th2 = Math.round(10 + 6 * (0.5 + 0.5 * Math.sin(now / 110 + fq * 1.7)));
      ctx.fillStyle = 'rgba(255,128,32,' + (0.7 * fire).toFixed(2) + ')';
      ctx.beginPath(); ctx.moveTo(tx2, baseY + 1); ctx.lineTo(tx2 + tw2, baseY + 1);
      ctx.lineTo(tx2 + tw2 / 2, baseY - th2); ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(255,232,150,' + (0.85 * fire).toFixed(2) + ')';
      ctx.beginPath(); ctx.moveTo(tx2 + tw2 * 0.28, baseY + 1); ctx.lineTo(tx2 + tw2 * 0.72, baseY + 1);
      ctx.lineTo(tx2 + tw2 / 2, baseY - th2 * 0.55); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
    /* 지글지글 튀는 기름방울 / 보글보글 김 */
    if (r.kind === 'fish') {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (var sp3 = 0; sp3 < 7; sp3++) {
        var t3 = ((now / 420 + sp3 * 0.17) % 1);
        ctx.fillStyle = 'rgba(255,236,168,' + (0.85 * (1 - t3)).toFixed(2) + ')';
        ctx.fillRect(Math.round(bx + W * 0.22 + ((sp3 * 37) % Math.round(W * 0.5))), Math.round(by + H * 0.34 - t3 * 14), 2, 2);
      }
      ctx.restore();
    } else {
      ctx.fillStyle = 'rgba(240,248,255,0.42)';
      for (var st4 = 0; st4 < 5; st4++) {
        var ty = ((now / 520 + st4 * 0.21) % 1);
        var tx = bx + W * 0.3 + ((st4 * 29) % Math.round(W * 0.42));
        ctx.fillRect(Math.round(tx), Math.round(by + 2 - ty * 18), 2, 3);
      }
    }
    if (r.kind === 'deluxe') {
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      for (var g4 = 0; g4 < 7; g4++) {
        var a4 = now / 300 + g4;
        ctx.fillStyle = 'rgba(255,226,140,0.85)';
        ctx.fillRect(cx + Math.cos(a4) * (W * 0.34), by + H * 0.3 + Math.sin(a4) * (H * 0.34), 2, 2);
      }
      ctx.restore();
    }
  }
  /* 요리·시식 연출 — 팬/냄비 위 조리 → 접시 → 먹기 */
  function drawCook(ctx, X, Y, ts, now, T2) {
    var ck = LIFE.cook; if (!ck || LIFE.mode !== 'cook') return;
    if (ck.room) return;      /* 실내 주방 요리는 drawCookRoom 이 그린다 (야외 풀밭 금지) */
    var q = (now - ck.t0) / ck.dur;
    var px = T2 ? X(T2.px + 0.5) : 0, py = T2 ? Y(T2.py + 1) : 0;
    var cx = px + ts * 0.95, cy = py - ts * 0.1;
    /* 조리 도구 — 16비트 프라이팬·냄비 WebP 위에 불·김·기름방울을 코드로 얹는다 */
    if (q < 0.62) {
      drawCookware(ctx, cx, cy, ts, now, ck.r);

    } else {
      /* 완성 접시 */
      var pq = Math.min(1, (q - 0.62) / 0.12);
      var sy2 = cy - 6 - (1 - pq) * 10;
      drawDish(ctx, cx, sy2, ts, ck.r.id, now);
      /* 시식 — 하트·반짝임 */
      if (q > 0.74) {
        for (var hh = 0; hh < 5; hh++) {
          var ht = ((q - 0.74) * 3 + hh * 0.18) % 1;
          ctx.fillStyle = 'rgba(255,140,180,' + (0.9 * (1 - ht)).toFixed(2) + ')';
          ctx.fillRect(px - 10 + hh * 5, py - 30 - ht * 34, 3, 3);
        }
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        for (var s3 = 0; s3 < 6; s3++) {
          ctx.fillStyle = 'rgba(255,244,200,0.6)';
          ctx.fillRect(cx - 12 + s3 * 5, cy - 22 - (s3 % 3) * 5, 2, 2);
        }
        ctx.restore();
      }
    }
    /* 조리 파트너 */
    if (ck.chef !== 'alone' && window.RG_PIX) {
      var PX2 = window.RG_PIX;
      var kind = ck.chef === 'dad' ? 'dad' : 'steward';
      var spr2 = null;
      try { spr2 = PX2.npc(kind, Math.floor(now / 520) % 2); } catch (e5) {}
      if (spr2) {
        var sc2 = PX2.fitH(spr2, ck.chef === 'dad' ? 40 : 38);
        var dx2 = px - ts * 0.75, dy2 = py + 1;
        PX2.footShadow(ctx, dx2, dy2 - 1, ts, 0.26);
        PX2.drawSpr(ctx, spr2, dx2, dy2, sc2, false);
      }
    }
  }
  /* 16비트 완성 접시 5종 WebP — 요리 이름으로 고른다 (없으면 코드 접시로 폴백) */
  function dishKindOf(rid) {
    for (var i = 0; i < RECIPES.length; i++) if (RECIPES[i].id === rid) return RECIPES[i].kind;
    return 'veg';
  }
  function drawDish(ctx, cx, cy, ts, rid, now) {
    var im = cookImg(rid);
    cx = cx + ts * 0.16;
    if (imgReady(im)) {
      var W = Math.round(ts * 1.78);
      var H = Math.round(W * im.naturalHeight / im.naturalWidth);
      var sm3 = ctx.imageSmoothingEnabled;
      ctx.imageSmoothingEnabled = true;
      ctx.fillStyle = 'rgba(0,0,0,0.2)';
      ctx.beginPath(); ctx.ellipse(cx, cy + 1, W * 0.34, 3, 0, 0, 7); ctx.fill();
      ctx.drawImage(im, Math.round(cx - W / 2), Math.round(cy - H + 3), W, H);
      ctx.imageSmoothingEnabled = sm3;
      return;
    }
    var kind = dishKindOf(rid);
    var u = Math.max(1, Math.round(ts / 12));
    function R(x, y, w, h, c) { ctx.fillStyle = c; ctx.fillRect(Math.round(cx + x * u), Math.round(cy + y * u), Math.round(w * u), Math.round(h * u)); }
    /* 접시 */
    R(-4, -0.6, 8, 1.2, '#e8e4dc'); R(-3.4, -0.2, 6.8, 0.7, '#ffffff');
    if (kind === 'fish') {
      R(-2.6, -1.6, 5.2, 1.2, '#d89a52'); R(-2.2, -1.9, 4.4, 0.6, '#f0bc74');
      R(1.4, -1.5, 1.2, 0.8, '#c9803a');
      R(-1.6, -2.1, 0.7, 0.4, '#5fbf58'); R(0.4, -2.2, 0.7, 0.4, '#5fbf58');
      R(-2.0, -1.2, 1.2, 0.3, '#8a5a2a');
    } else if (kind === 'veg') {
      R(-2.8, -0.6, 5.6, 0.8, '#ffffff');
      R(-2.6, -2.2, 5.2, 1.7, '#e8a23a');
      R(-2.2, -2.0, 1.0, 0.6, '#d8564a'); R(-0.9, -2.2, 0.9, 0.6, '#8ac86a'); R(0.4, -2.0, 1.0, 0.6, '#e8e2f0');
      R(-1.4, -2.6, 0.5, 0.4, '#5fbf58');
      ctx.fillStyle = 'rgba(240,248,255,0.45)';
      for (var st2 = 0; st2 < 3; st2++) ctx.fillRect(Math.round(cx - 2 * u + st2 * 2 * u), Math.round(cy - (3.4 + (st2 % 2)) * u), 2, 2);
    } else {
      R(-4.2, -0.6, 8.4, 1.2, '#d8b45a'); R(-3.6, -0.2, 7.2, 0.7, '#fff0c0');
      R(-3.0, -1.8, 2.6, 1.4, '#e8a24a'); R(0.4, -1.9, 2.2, 1.5, '#8ac86a');
      R(-1.2, -2.3, 1.8, 1.2, '#ffd166');
      R(-2.4, -2.2, 0.5, 0.4, '#ffffff'); R(1.6, -2.3, 0.5, 0.4, '#ffffff');
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      for (var g3 = 0; g3 < 5; g3++) {
        var a4 = now / 320 + g3 * 1.3;
        ctx.fillStyle = 'rgba(255,238,160,0.9)';
        ctx.fillRect(Math.round(cx + Math.cos(a4) * 4 * u), Math.round(cy - 2 * u + Math.sin(a4) * 2 * u), 2, 2);
      }
      ctx.restore();
    }
  }
  /* ================= 실내 주방 요리 (내 방 5직업 · 비밀섬 별장) =================
     팬·냄비는 반드시 화덕 상판(plateY) 위에, 완성 접시는 조리대(plateY) 위에 올린다.
     세라는 화덕 앞에 서고, 접시가 나오면 조리대 앞으로 한 걸음 옮겨 시식한다.
     ============================================================================ */
  function roomNow() {
    try { if (window.RG_IN && RG_IN.isOpen && RG_IN.isOpen()) return RG_IN.state(); } catch (e) {}
    return null;
  }
  function kitchenOf(roomId) {
    var rooms = window.RG_IN && RG_IN.rooms; if (!rooms) return null;
    var r = rooms[roomId]; if (!r || !r.objs) return null;
    var hob = null, prep = null, i;
    for (i = 0; i < r.objs.length; i++) {
      var o = r.objs[i];
      if (!hob && o.hearth) hob = o;
      if (!prep && o.k === 'prep') prep = o;
    }
    if (!hob) return null;
    return { room: r, hob: hob, prep: prep };
  }
  function tileFreeIn(r, x, y) {
    if (!r) return false;
    var wy = r.wallY || 2;
    if (x < 1 || y < wy || x > r.w - 2 || y > r.h - 2) return false;
    for (var i = 0; i < r.objs.length; i++) {
      if (Math.round(r.objs[i].x) === x && Math.round(r.objs[i].y) === y) return false;
    }
    for (var j = 0; j < (r.npcs || []).length; j++) {
      if (Math.round(r.npcs[j].x) === x && Math.round(r.npcs[j].y) === y) return false;
    }
    return true;
  }
  function cookVenue() {
    var st = roomNow();
    if (st && (st.id === 'home' || st.id === 'island_villa')) return st.id;
    return (town() === 'island') ? 'island_villa' : 'home';
  }
  function placeButler(room, spot) {
    if (!room || !room.npcs) return null;
    for (var i = 0; i < room.npcs.length; i++) {
      var n = room.npcs[i];
      if (n.k === 'butler') { var old = { x: n.x, y: n.y }; n.x = spot.x; n.y = spot.y; return old; }
    }
    room.npcs.push({ k: 'butler', x: spot.x, y: spot.y, talk: 'butler' });
    return { tmp: 1 };
  }
  function restoreButler(room, old) {
    if (!room || !old || !room.npcs) return;
    if (old.tmp) {
      for (var i = room.npcs.length - 1; i >= 0; i--) if (room.npcs[i].k === 'butler') { room.npcs.splice(i, 1); break; }
      return;
    }
    for (var j = 0; j < room.npcs.length; j++) if (room.npcs[j].k === 'butler') { room.npcs[j].x = old.x; room.npcs[j].y = old.y; break; }
  }
  /* 실내 요리 시작 — 방 안이면 그대로, 야외면 집·별장 주방으로 들어가 시작한다 */
  function startRoomCook(r, chef) {
    var venue = cookVenue();
    var st = roomNow();
    var moved = false;
    if (!st || st.id !== venue) {
      try { RG.closeSheet && RG.closeSheet(); } catch (e0) {}
      var ok = false;
      try { ok = !!(window.RG_IN && RG_IN.open && RG_IN.open(venue)); } catch (e1) { ok = false; }
      if (!ok) { toast('주방으로 들어갈 수 없습니다'); return false; }
      st = roomNow(); moved = true;
    }
    var K = kitchenOf(venue);
    if (!st || !K) { toast('화덕을 찾지 못했습니다'); return false; }
    var room = K.room, hob = K.hob, prep = K.prep;
    var hx = Math.round(hob.x), hy = Math.round(hob.y);
    var stand = { x: hx, y: hy + 1 };
    if (!tileFreeIn(room, stand.x, stand.y)) {
      stand = { x: hx, y: hy + 2 };
      if (!tileFreeIn(room, stand.x, stand.y)) stand = { x: hx, y: hy + 1 };
    }
    /* 완성 접시를 올릴 조리대 — 그 앞자리로 옮겨 시식한다 */
    var pSpot = null;
    if (prep) {
      var pxx = Math.round(prep.x), pyy = Math.round(prep.y);
      if (tileFreeIn(room, pxx, pyy + 1)) pSpot = { x: pxx, y: pyy + 1 };
      else if (tileFreeIn(room, pxx + (pxx > hx ? -1 : 1), pyy + 1)) pSpot = { x: pxx + (pxx > hx ? -1 : 1), y: pyy + 1 };
    }
    /* 함께 요리하는 사람(아빠·집사) 자리 */
    var mate = null, cands = [[hx + 1, hy + 1], [hx - 1, hy + 1], [hx + 1, hy], [hx - 1, hy]];
    for (var ci = 0; ci < cands.length && !mate; ci++) {
      var c = cands[ci];
      if (stand.x === c[0] && stand.y === c[1]) continue;
      if (pSpot && pSpot.x === c[0] && pSpot.y === c[1]) continue;
      if (tileFreeIn(room, c[0], c[1])) mate = { x: c[0], y: c[1] };
    }
    try { if (RG_IN.lightFire) RG_IN.lightFire(hob); } catch (e2) {}
    st.px = stand.x; st.py = stand.y; st.dir = 'up'; st.face = 1;
    st.held = null; st.path = []; st.moving = false; st.lookObj = null; st.nearKey = '';
    st.cook = 1; st.cookWalk = null;
    LIFE.butlerRoom = null; LIFE.butlerOld = null;
    if (chef === 'butler' && mate) {
      LIFE.butlerRoom = room; LIFE.butlerOld = placeButler(room, mate);
    }
    LIFE.mode = 'cook';
    LIFE.dish = null;
    /* 재료 소모는 주방에 들어와 화덕 자리를 잡은 뒤에 — 실패해도 재료를 잃지 않는다 */
    var used = [], ui;
    for (ui = 0; ui < (r.need.fish || 0); ui++) { var f = eatIngredient('fish'); if (f) used.push(f); }
    for (ui = 0; ui < (r.need.crop || 0); ui++) { var c = eatIngredient('crop', !!r.need.rare); if (c) used.push(c); }
    if (r.need.rare) { var rr = eatIngredient('crop', true); if (rr) used.push(rr); }
    try { warmCook(); warmFish(); } catch (eWarm2) {}
    LIFE.cook = {
      r: r, chef: chef, t0: Date.now(), dur: chef === 'butler' ? 2600 : 2400, used: used,
      room: venue, hx: hx, hy: hy,
      mx: mate ? mate.x : null, my: mate ? mate.y : null,
      px2: pSpot ? pSpot.x : hx, py2: pSpot ? pSpot.y : hy + 1,
      phase: 'cook'
    };
    sfx('ok');
    try { if (RG.bgmScene) RG.bgmScene('mansion'); } catch (e5) {}
    if (moved) {
      toast(venue === 'island_villa' ? '🏝️ 별장 주방으로 들어가 요리를 시작합니다'
        : '🏠 우리 집 주방으로 들어가 요리를 시작합니다');
    }
    return true;
  }
  /* 실내 요리 정리 — 걷기 잠금 해제 · 집사 자리 복귀 · 완성 접시 남기기 */
  function endRoomCook(ck, early) {
    try {
      if (LIFE.butlerRoom) { restoreButler(LIFE.butlerRoom, LIFE.butlerOld); }
    } catch (e0) {}
    LIFE.butlerRoom = null; LIFE.butlerOld = null;
    try {
      var st = roomNow();
      if (st && ck && st.id === ck.room) {
        st.cook = 0; st.cookWalk = null; st.nearKey = '';
        if (!early) {
          LIFE.dish = { t0: Date.now(), r: ck.r, chef: ck.chef, room: ck.room, hx: ck.hx, hy: ck.hy,
            mx: ck.mx, my: ck.my, px2: ck.px2, py2: ck.py2 };
        }
      }
    } catch (e1) {}
  }
  /* 조리대 위 완성 접시 · 화덕 상판 위 팬/냄비 — interior.js 가 매 프레임 부른다 */
  function drawCookRoom(ctx, V, now) {
    if (!V || !ctx) return;
    var ck = LIFE.cook, dn = LIFE.dish;
    var r = null, chef = 'alone', q = 0, mxx = null, myy = null;
    if (ck && ck.room && ck.room === V.room) {
      r = ck.r; chef = ck.chef; mxx = ck.mx; myy = ck.my;
      q = Math.max(0, Math.min(1, (Date.now() - ck.t0) / ck.dur));
    } else if (dn && dn.room && dn.room === V.room && (Date.now() - dn.t0) < 3800) {
      r = dn.r; chef = dn.chef; mxx = dn.mx; myy = dn.my; q = 1;
    }
    if (!r) return;
    var ts = V.ts, ox = V.ox, oy = V.oy;
    var hobX = ox + (V.hx + 0.5) * ts;
    var plateY = (V.plateY != null) ? V.plateY : (oy + (V.hy + 1) * ts - ts * 0.84);
    if (q < 0.62) {
      /* 1) 조리 — 화덕 무쇠 상판 위에 정확히 올린 프라이팬·구리 냄비 */
      drawRoomCookware(ctx, hobX, plateY, ts, now, r);
    } else {
      /* 2) 완성 접시 — 조리대 상판 위 (조리대가 없으면 화덕 상판) */
      var dx = (V.prepX != null) ? ox + (V.prepX + 0.5) * ts : hobX;
      var dy = (V.prepPlateY != null) ? V.prepPlateY : plateY;
      var pq = Math.max(0, Math.min(1, (q - 0.62) / 0.10));
      drawDish(ctx, dx, dy - (1 - pq) * ts * 0.24, ts * 0.60, r.id, now);
      if (q > 0.74) drawTasteFx(ctx, dx, dy, ts, now, (q - 0.74) / 0.26);
    }
    /* 3) 아빠 — 집사는 방 NPC 자리로 옮겨 그려진다 */
    if (chef === 'dad' && mxx != null && window.RG_PIX) {
      var spr = null;
      try { spr = window.RG_PIX.npc('dad', Math.floor(now / 520) % 2); } catch (e5) {}
      if (spr) {
        var dx2 = ox + (mxx + 0.5) * ts, dy2 = oy + (myy + 1) * ts;
        var sc2 = window.RG_PIX.fitH(spr, (V.girlH || ts * 0.95) * 1.32);
        try { window.RG_PIX.footShadow(ctx, dx2, dy2 - 1, ts, 0.26); } catch (e6) {}
        window.RG_PIX.drawSpr(ctx, spr, dx2, dy2, sc2, false);
      }
    }
  }
  /* 화덕 상판 위 팬·냄비 — 아래에서 올라오는 열기와 지글지글/보글보글 */
  function drawRoomCookware(ctx, cx, plateY, ts, now, r) {
    var key = (r.kind === 'fish') ? 'pan' : 'pot';
    var im = cookImg(key);
    var W = Math.round(ts * 1.30);
    var H = imgReady(im) ? Math.round(W * im.naturalHeight / im.naturalWidth) : Math.round(W * 0.62);
    var by = Math.round(plateY - H + Math.max(1, ts * 0.04));
    var bx = Math.round(cx - W / 2);
    /* 상판 위 그림자 */
    ctx.fillStyle = 'rgba(0,0,0,0.26)';
    ctx.beginPath(); ctx.ellipse(cx, plateY, W * 0.36, 3.2, 0, 0, 7); ctx.fill();
    if (imgReady(im)) {
      var sm = ctx.imageSmoothingEnabled;
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(im, bx, by, W, H);
      ctx.imageSmoothingEnabled = sm;
    } else {
      ctx.fillStyle = r.kind === 'fish' ? '#3d3a44' : '#4a4652';
      ctx.fillRect(bx, by + H * 0.4, W, H * 0.6);
    }
    /* 화덕 입에서 새어 나오는 불빛 — 팬 아래 상판을 붉게 */
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    var fire = 0.62 + Math.sin(now / 120) * 0.22;
    var gg = ctx.createRadialGradient(cx, plateY + ts * 0.06, 1, cx, plateY + ts * 0.06, ts * 0.62);
    gg.addColorStop(0, 'rgba(255,168,72,' + (0.34 * fire).toFixed(2) + ')');
    gg.addColorStop(1, 'rgba(255,120,40,0)');
    ctx.fillStyle = gg;
    ctx.beginPath(); ctx.arc(cx, plateY + ts * 0.06, ts * 0.62, 0, 7); ctx.fill();
    ctx.restore();
    if (r.kind === 'fish') {
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      for (var sp = 0; sp < 7; sp++) {
        var t3 = ((now / 420 + sp * 0.17) % 1);
        ctx.fillStyle = 'rgba(255,236,168,' + (0.85 * (1 - t3)).toFixed(2) + ')';
        ctx.fillRect(Math.round(bx + W * 0.22 + ((sp * 37) % Math.round(W * 0.5))), Math.round(by + H * 0.34 - t3 * 13), 2, 2);
      }
      ctx.restore();
    } else {
      ctx.fillStyle = 'rgba(240,248,255,0.42)';
      for (var st4 = 0; st4 < 5; st4++) {
        var ty = ((now / 520 + st4 * 0.21) % 1);
        var tx = bx + W * 0.3 + ((st4 * 29) % Math.round(W * 0.42));
        ctx.fillRect(Math.round(tx), Math.round(by + 2 - ty * 18), 2, 3);
      }
    }
    if (r.kind === 'deluxe') {
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      for (var g4 = 0; g4 < 7; g4++) {
        var a4 = now / 300 + g4;
        ctx.fillStyle = 'rgba(255,226,140,0.85)';
        ctx.fillRect(cx + Math.cos(a4) * (W * 0.3), by + H * 0.3 + Math.sin(a4) * (H * 0.3), 2, 2);
      }
      ctx.restore();
    }
  }
  /* 시식 연출 — 접시 위로 피어오르는 김과 하트·반짝임 */
  function drawTasteFx(ctx, cx, cy, ts, now, p) {
    ctx.fillStyle = 'rgba(240,248,255,0.34)';
    for (var st = 0; st < 4; st++) {
      var ty = ((now / 620 + st * 0.24) % 1);
      ctx.fillRect(Math.round(cx - ts * 0.16 + st * ts * 0.1), Math.round(cy - ts * 0.34 - ty * ts * 0.5), 2, 3);
    }
    for (var hh = 0; hh < 5; hh++) {
      var ht = ((p * 1.6 + hh * 0.18) % 1);
      ctx.fillStyle = 'rgba(255,140,180,' + (0.9 * (1 - ht)).toFixed(2) + ')';
      ctx.fillRect(Math.round(cx - ts * 0.3 + hh * ts * 0.12), Math.round(cy - ts * 0.5 - ht * ts * 0.7), 3, 3);
    }
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (var s3 = 0; s3 < 6; s3++) {
      ctx.fillStyle = 'rgba(255,244,200,0.6)';
      ctx.fillRect(Math.round(cx - ts * 0.4 + s3 * ts * 0.14), Math.round(cy - ts * 0.42 - (s3 % 3) * ts * 0.1), 2, 2);
    }
    ctx.restore();
  }

  /* 식단 식비 절감 — 보유 식자재 1~2개를 쓰고 그만큼 아낀다 */
  function dietSave(cost) {
    var L = ensure();
    if (!L) return { cut: 0, used: [] };
    var have = pantryCount('fish') + pantryCount('crop');
    if (!have) return { cut: 0, used: [] };
    var use = Math.min(2, have);
    var used = [], i;
    for (i = 0; i < use; i++) {
      var got = eatIngredient(i % 2 === 0 ? 'crop' : 'fish');
      if (!got) got = eatIngredient(i % 2 === 0 ? 'fish' : 'crop');
      if (got) used.push(got);
    }
    var cut = Math.min(Math.ceil(cost * 0.5), used.length * 4);
    return { cut: cut, used: used };
  }
  /* ---------------- 라이벌 생활 · 이달의 판매 경쟁 ---------------- */
  var RIVALS = [
    { id: 'lea', n: '레아', town: 'byeolbit', ico: '👑' },
    { id: 'kailyn', n: '카일린', town: 'byeolbit', ico: '⚔️' },
    { id: 'marina', n: '마리나', town: 'port', ico: '⚓' },
    { id: 'yuna', n: '유나', town: 'onsen', ico: '♨️' },
    { id: 'zahira', n: '자히라', town: 'desert', ico: '🌴' },
    { id: 'edel', n: '에델', town: 'sky', ico: '💎' }
  ];
  /* 마을별 라이벌이 실제로 낚시·밭일을 하는 자리 */
  var RIVAL_SPOT = {
    byeolbit: { id: 'kailyn', x: 4.6, y: 25.2, act: 'farm', face: 'up' },
    port: { id: 'marina', x: 29.6, y: 24.4, act: 'fish', face: 'down' },
    onsen: { id: 'yuna', x: 34.4, y: 13.2, act: 'farm', face: 'up' },
    desert: { id: 'zahira', x: 9.6, y: 21.6, act: 'fish', face: 'down' },
    sky: { id: 'edel', x: 16.4, y: 20.6, act: 'farm', face: 'up' }
  };
  var RIVAL_TALK = {
    fish: ['이번 달 어획왕은 나야. 뱃전에서 기다려 봐.', '찌가 가라앉는 순간이 제일 좋아. 넌 어때?',
      '오늘은 큰 놈이 물었다. 손이 아직 얼얼해.', '바다는 달마다 다른 얼굴을 보여 줘.'],
    farm: ['이번 달 특급 채소는 내가 1등 할 거야.', '흙을 만지면 머리가 맑아져. 너도 해 볼래?',
      '황금빛으로 여무는 순간을 알면 못 참아.', '물은 아침에 줘. 그래야 잎이 단단해져.']
  };
  function rvHash(str) {
    var h = 2166136261, i;
    for (i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
    return (h % 10000) / 10000;
  }
  function rivalTotal(key, id, age) {
    var a = rvHash(key + '|' + id), b = rvHash(id + '#' + key);
    /* 한 달에 낚시·재배·판매를 2~4번 하면 1~2위 접전이 되는 폭 */
    var base = 300 + a * 470;
    return Math.round(base * (1 + Math.min(12, age || 10) * 0.03) * (0.9 + b * 0.2));
  }
  function mkt() {
    var s = S(); if (!s) return null;
    if (!s.village) s.village = {};
    var v = s.village, key = monthKey();
    if (!v.market || typeof v.market !== 'object') v.market = { key: key, me: 0, r: {} };
    var M = v.market;
    if (M.key !== key) {
      settleMarket(M);
      M.key = key; M.me = 0; M.r = {};
    }
    if (typeof M.me !== 'number') M.me = 0;
    if (!M.r) M.r = {};
    RIVALS.forEach(function (r) {
      if (typeof M.r[r.id] !== 'number') M.r[r.id] = rivalTotal(key, r.id, s.age);
    });
    return M;
  }
  function marketRows(M) {
    var s = S() || {};
    var rows = [{ id: 'me', n: s.name || '세라', ico: '👑', v: M.me || 0, me: 1 }];
    RIVALS.forEach(function (r) { rows.push({ id: r.id, n: r.n, ico: r.ico, v: M.r[r.id] || 0 }); });
    rows.sort(function (a, b) { return b.v - a.v; });
    return rows;
  }
  function settleMarket(M) {
    if (!M || !M.key || !(M.me > 0)) return;
    var rows = marketRows(M);
    if (rows[0] && rows[0].me) {
      var gold = 260 + Math.round(M.me * 0.14);
      try { RG.addGold(gold); } catch (e) { var s0 = S(); if (s0) s0.gold = (s0.gold || 0) + gold; }
      try { var s1 = S(); if (s1) s1.fame = Math.min(20, (s1.fame || 0) + 2); } catch (e2) {}
      toast('🏆 지난달 수확·판매 경쟁 1위! 상금 ' + gold + 'G · 마을 명성 +2');
      try { RG_ALBUM && RG_ALBUM.add('🏆', '이달의 수확왕', '시장 장부 맨 윗줄에 내 이름이 섰다. 레아가 다음 달엔 두고 보자며 웃었다.'); } catch (e3) {}
    }
  }
  function marketAdd(v) {
    var M = mkt(); if (!M) return;
    M.me = (M.me || 0) + Math.max(0, Math.round(v || 0));
  }
  /* 시장·교역·수확물 화면 맨 위에 붙는 순위표 */
  function marketHtml(opt) {
    marketCss();
    var M = mkt(); if (!M) return '';
    var rows = marketRows(M), myRank = 0, i;
    for (i = 0; i < rows.length; i++) if (rows[i].me) myRank = i + 1;
    var top = rows[0] || { n: '-', v: 0 };
    var max = Math.max(1, top.v);
    var EN = (window.LANG === 'en');
    var myLine = EN
      ? 'My rank <b>' + myRank + '</b> · sold this month <b>' + Math.round(M.me) + 'G</b>' +
        (myRank === 1 ? ' <i class="win">1st!</i>' : ' · 1st ' + top.n + ' ' + Math.round(top.v) + 'G')
      : '내 순위 <b>' + myRank + '위</b> · 이번 달 판매 <b>' + Math.round(M.me) + 'G</b>' +
        (myRank === 1 ? ' <i class="win">1위!</i>' : ' · 1위 ' + top.n + ' ' + Math.round(top.v) + 'G');
    var h = '<div class="mkt3">' +
      '<div class="mkt3-t">🏆 ' + (EN ? "This Month's Harvest & Sales Race" : '이달의 수확·판매 경쟁') + ' <span>' + (opt && opt.month || '') + '</span></div>' +
      '<div class="mkt3-my">' + myLine + '</div>';
    rows.forEach(function (r, k) {
      var pct = Math.round(r.v / max * 100);
      h += '<div class="mkt3-r' + (r.me ? ' me' : '') + '"><span class="mkt3-n">' + (k + 1) + '. ' + r.ico + ' ' + r.n + '</span>' +
        '<span class="mkt3-bar"><i style="width:' + pct + '%"></i></span>' +
        '<b class="mkt3-v">' + Math.round(r.v) + 'G</b></div>';
    });
    h += '<p class="mkt3-note">물고기·특수 채소를 팔면 내 실적에 쌓입니다. 달이 바뀔 때 1위면 상금과 마을 명성을 받습니다.</p></div>';
    return h;
  }
  function marketCss() {
    if ($('lifeMktCss')) return;
    var st = document.createElement('style');
    st.id = 'lifeMktCss';
    st.textContent =
      '.mkt3{margin:6px 0 8px;padding:9px 10px 7px;border-radius:12px;background:linear-gradient(180deg,rgba(58,42,24,.92),rgba(34,24,16,.96));border:1px solid rgba(255,214,140,.34)}' +
      '.mkt3-t{font:800 12.5px "Pretendard",system-ui,sans-serif;color:#ffe2a8;display:flex;justify-content:space-between}' +
      '.mkt3-t span{font:600 10.5px "Pretendard",sans-serif;color:#c8b48a}' +
      '.mkt3-my{margin:4px 0 6px;font:600 11px "Pretendard",system-ui,sans-serif;color:#e8d8bc}' +
      '.mkt3-my b{color:#ffe9a8}.mkt3-my i.win{font-style:normal;color:#7ae08a;font-weight:800}' +
      '.mkt3-r{display:flex;align-items:center;gap:6px;margin:2px 0;font:600 10.5px "Pretendard",system-ui,sans-serif;color:#cfc2ac}' +
      '.mkt3-r.me{color:#ffe9bc}' +
      '.mkt3-n{flex:0 0 92px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
      '.mkt3-bar{flex:1;height:7px;border-radius:4px;background:rgba(255,255,255,.1);overflow:hidden}' +
      '.mkt3-bar i{display:block;height:100%;background:linear-gradient(90deg,#8fd8a0,#4ea86a)}' +
      '.mkt3-r.me .mkt3-bar i{background:linear-gradient(90deg,#ffe2a8,#e0a44a)}' +
      '.mkt3-v{flex:0 0 52px;text-align:right;color:#ffe9a8}' +
      '.mkt3-note{margin:5px 0 0;font:500 9.5px "Pretendard",system-ui,sans-serif;color:#a89a84;line-height:1.4}' +
      '.sheet-row .sheet-ico.fico{width:42px;margin-right:7px}' +
      '.sheet-row .sheet-ico.cico{width:36px;margin-right:6px}' +
      '.sheet-ico img.fthumb{width:38px;height:auto;max-height:28px;object-fit:contain;image-rendering:pixelated;display:block;margin:0 auto}' +
      '.sheet-ico img.cthumb{width:32px;height:auto;max-height:28px;object-fit:contain;display:block;margin:0 auto}';
    document.head.appendChild(st);
  }
  /* 마을 라이벌 — 낚싯대를 드리우거나 밭을 가꾸고, 다가가면 경쟁 대사를 건넨다 */
  /* 밭 앞에서 실제로 몸을 쓰는 동작 — 도구·흙먼지·물줄기·뽑아 올린 작물 */
  function drawGardenMotion(ctx, X, Y, ts, now, T2) {
    var gm = LIFE.gm;
    if (!gm) return;
    var q = (now - gm.t0) / gm.dur;
    if (q < 0 || q >= 1) { LIFE.gm = null; return; }
    var sp = spotOf(), rect = (LIFE.place === 'local' ? sp.plots : sp.plots);
    if (!rect) return;
    var gx = X(rect.x + rect.w * 0.5), gy = Y(rect.y + 0.92);
    var px = T2 ? X(T2.px + 0.5) : gx, py = T2 ? Y(T2.py + 1) : gy;
    var handX = px + 6, handY = py - 24;
    var bob = Math.sin(q * Math.PI);

    if (gm.kind === 'water') {
      /* 물뿌리개를 들고 밭 쪽으로 기울인다 */
      var tip = Math.sin(Math.min(1, q * 2.2) * Math.PI * 0.5);
      ctx.save();
      ctx.translate(handX, handY);
      ctx.rotate(0.5 * tip);
      ctx.fillStyle = '#9fb6c8'; ctx.fillRect(-3, -3, 8, 7);
      ctx.fillStyle = '#cfe0ee'; ctx.fillRect(-3, -3, 8, 2);
      ctx.fillStyle = '#7f96a8'; ctx.fillRect(5, -1, 7, 3);
      ctx.fillStyle = '#6f8494'; ctx.fillRect(-5, -1, 3, 2);
      ctx.restore();
      /* 물줄기 — 손에서 밭으로 포물선 */
      for (var w = 0; w < 26; w++) {
        var tt = ((q * 2.6 + w * 0.037) % 1);
        var x0 = handX + 12, y0 = handY - 2;
        var bx = x0 + (gx - x0) * tt;
        var by = y0 + (gy - y0) * tt * tt + Math.sin(tt * Math.PI) * 6;
        ctx.fillStyle = 'rgba(150,220,255,' + (0.75 * (1 - Math.abs(tt - 0.5))).toFixed(2) + ')';
        ctx.fillRect(bx, by, 2, 3);
      }
      ctx.strokeStyle = 'rgba(160,225,255,0.5)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.ellipse(gx, gy, 16, 5, 0, 0, 7); ctx.stroke();
    } else if (gm.kind === 'dig' || gm.kind === 'seed' || gm.kind === 'weed' || gm.kind === 'pest') {
      /* 허리를 숙여 호미질 / 손으로 톡톡 */
      var sw = Math.sin(q * Math.PI * 3);
      var tipX = handX + 9 + sw * 4, tipY = handY + 15 + Math.abs(sw) * 3;
      if (gm.kind === 'dig' || gm.kind === 'weed') {
        ctx.strokeStyle = '#6b4a2e'; ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.moveTo(handX, handY); ctx.lineTo(tipX, tipY); ctx.stroke();
        ctx.fillStyle = '#b8bcc6'; ctx.fillRect(tipX - 1, tipY, 6, 3);
      } else {
        ctx.strokeStyle = '#e8c49a'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(handX, handY); ctx.lineTo(handX + 8, handY + 10 + Math.abs(sw) * 2); ctx.stroke();
      }
      /* 흙먼지 */
      for (var d = 0; d < 7; d++) {
        var dtt = ((q * 3 + d * 0.14) % 1);
        var dx2 = gx + Math.sin(d * 2.1) * (6 + dtt * 16);
        var dy2 = gy - dtt * 12 + dtt * dtt * 10;
        ctx.fillStyle = 'rgba(150,112,70,' + (0.7 * (1 - dtt)).toFixed(2) + ')';
        ctx.fillRect(dx2, dy2, 2, 2);
      }
      if (gm.kind === 'pest') {
        for (var b2 = 0; b2 < 3; b2++) {
          var bt = ((q * 2.4 + b2 * 0.3) % 1);
          ctx.fillStyle = 'rgba(90,180,90,' + (0.8 * (1 - bt)).toFixed(2) + ')';
          ctx.fillRect(gx + Math.sin(bt * 6 + b2) * 12, gy - 6 - bt * 16, 2, 2);
        }
      }
    } else if (gm.kind === 'harvest') {
      /* 두 손으로 쑥 뽑아 머리 위로 툭 — 뽑힌 작물이 포물선을 그린다 */
      var pull = Math.min(1, q * 1.8);
      var hx2 = px, hy2 = py - 54 - pull * 12;
      /* 빛무리(테두리만) — 뽑힌 작물을 가리지 않게 */
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = 'rgba(255,246,200,' + (0.5 * (1 - q)).toFixed(2) + ')'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(hx2, hy2 + 10, 18 + 12 * q, 0, 7); ctx.stroke(); ctx.restore();
      if (gm.crop) {
        try { drawCropMature(ctx, hx2, hy2 + 16, ts * 1.35, gm.crop, now); } catch (eC) {}
      }
      for (var s2 = 0; s2 < 10; s2++) {
        var st = ((q * 2.2 + s2 * 0.1) % 1);
        ctx.fillStyle = 'rgba(255,246,190,' + (0.8 * (1 - st)).toFixed(2) + ')';
        ctx.fillRect(px - 10 + Math.sin(s2 * 2.2) * 16, py - 30 - st * 34, 2, 2);
      }
      /* 뽑힌 자리의 흙먼지 */
      for (var h3 = 0; h3 < 8; h3++) {
        var ht = ((q * 2 + h3 * 0.12) % 1);
        ctx.fillStyle = 'rgba(150,112,70,' + (0.65 * (1 - ht)).toFixed(2) + ')';
        ctx.fillRect(gx + Math.sin(h3 * 2.7) * (4 + ht * 14), gy - ht * 10, 2, 2);
      }
    }
  }
  function drawRivals(ctx, X, Y, ts, now, id, T2) {
    var rs = RIVAL_SPOT[id];
    if (!rs || !window.RG_PIX) return;
    var PXR = window.RG_PIX;
    var spr = null;
    try { spr = PXR.rival(rs.id, {}, rs.face === 'up' ? 'up' : 'down', Math.floor(now / 520) % 2); } catch (e) {}
    if (!spr) return;
    var cx = X(rs.x + 0.5), cy = Y(rs.y + 1);
    var sc = PXR.fitH(spr, PXR.peerPx ? PXR.peerPx('teen') + 3 : 44);
    PXR.footShadow(ctx, cx, cy - 1, ts, 0.28);
    PXR.drawSpr(ctx, spr, cx, cy, sc, false);
    if (rs.act === 'fish') {
      /* 낚싯대 + 줄 + 찌 */
      var hx = cx + 6, hy = cy - 24;
      var tipX = hx + 13, tipY = hy - 22;
      ctx.strokeStyle = '#7a5a38'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(tipX, tipY); ctx.stroke();
      var bx = cx + 34, by = cy + 4 + Math.sin(now / 430) * 1.2;
      ctx.strokeStyle = 'rgba(245,245,255,0.55)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(tipX, tipY); ctx.quadraticCurveTo((tipX + bx) / 2, tipY - 8, bx, by); ctx.stroke();
      ctx.fillStyle = '#e05545'; ctx.fillRect(bx - 1.5, by - 5, 3, 5);
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      for (var r2 = 0; r2 < 2; r2++) {
        var ph = ((now / 1100 + r2 / 2) % 1);
        ctx.strokeStyle = 'rgba(220,248,255,' + (0.2 * (1 - ph)).toFixed(2) + ')';
        ctx.beginPath(); ctx.ellipse(bx, by + 2, 5 + ph * 18, 1.5 + ph * 5, 0, 0, 7); ctx.stroke();
      }
      ctx.restore();
    } else {
      /* 호미질 — 흙먼지 */
      var sw = Math.sin(now / 320);
      var hx2 = cx + 8, hy2 = cy - 20;
      ctx.strokeStyle = '#6b4a2e'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(hx2, hy2); ctx.lineTo(hx2 + 10 + sw * 3, hy2 + 14 + sw * 2); ctx.stroke();
      ctx.fillStyle = '#b8bcc6'; ctx.fillRect(hx2 + 8 + sw * 3, hy2 + 14 + sw * 2, 6, 3);
      if (sw > 0.4) {
        for (var d2 = 0; d2 < 4; d2++) {
          ctx.fillStyle = 'rgba(150,110,70,' + (0.5 * sw).toFixed(2) + ')';
          ctx.fillRect(hx2 + 12 + d2 * 2, hy2 + 18 + (d2 % 2) * 2, 2, 2);
        }
      }
    }
    /* 다가가면 경쟁 대사 */
    if (T2) {
      var d = Math.abs(T2.px - rs.x) + Math.abs(T2.py - rs.y);
      if (d <= 2.4 && !LIFE.mode) {
        var lines = RIVAL_TALK[rs.act] || RIVAL_TALK.farm;
        var ln = lines[Math.floor(now / 5200) % lines.length];
        ctx.font = '600 ' + Math.max(10, Math.round(ts * 0.31)) + 'px "Pretendard",system-ui,sans-serif';
        var tw = ctx.measureText(ln).width + 12;
        var bxx = Math.max(4, Math.min(cx - tw / 2, (ctx.canvas ? ctx.canvas.clientWidth : 400) - tw - 4));
        var byy = cy - 64;
        ctx.fillStyle = 'rgba(16,12,20,0.86)';
        ctx.beginPath();
        ctx.moveTo(bxx + 8, byy); ctx.lineTo(bxx + tw - 8, byy);
        ctx.quadraticCurveTo(bxx + tw, byy, bxx + tw, byy + 8);
        ctx.lineTo(bxx + tw, byy + 20); ctx.quadraticCurveTo(bxx + tw, byy + 28, bxx + tw - 8, byy + 28);
        ctx.lineTo(bxx + 8, byy + 28); ctx.quadraticCurveTo(bxx, byy + 28, bxx, byy + 20);
        ctx.lineTo(bxx, byy + 8); ctx.quadraticCurveTo(bxx, byy, bxx + 8, byy); ctx.fill();
        ctx.fillStyle = '#ffe9bc'; ctx.textAlign = 'center';
        ctx.fillText(ln, bxx + tw / 2, byy + 19);
      }
    }
  }
  function drawFishBar(phase) {
    var tries = LIFE.tries;
    var dots = '';
    for (var i = 0; i < 3; i++) dots += '<i class="' + (i < tries ? 'on' : '') + '"></i>';
    var title = (LIFE.place === 'sea' ? '뱃전 낚시' :
      (LIFE.place === 'island' || town() === 'island' ? '산호섬 백사장 낚시' :
      (town() === 'port' ? '부두 낚시' : (town() === 'onsen' ? '계곡 낚시' : '연못 낚시'))));
    var html = '<div class="l2-top">🎣 ' + title + '<span class="l2-tries">' + dots + '</span><button class="l2-x" data-l2="stop">그만</button></div>';
    if (phase === 'cast') {
      html += '<p class="l2-note">낚싯대를 휘둘러 물 위로 던집니다… 찌가 떨리다 멈추면 입질입니다.</p>' +
        '<div class="l2-water"><b class="l2-bob" id="l2bite">🎣</b></div>' +
        '<div class="l2-btns"><button class="l2b main" disabled>던지는 중…</button></div>' +
        (dadSpot() && !LIFE.dad ? '<div class="l2-btns"><button class="l2b alt-dad" data-l2="dadpick">🎣 아빠와 함께 낚시한다</button></div>' : '');
    } else if (phase === 'bite') {
      html += '<p class="l2-note">찌가 둥실 떠 있습니다. <b class="l2-hint">입질이 오면 화면이 붉어지고 챌질 버튼이 열립니다.</b></p>' +
        '<div class="l2-water"><b class="l2-bob" id="l2bite">🎣</b></div>' +
        '<div class="l2-btns"><button class="l2b main" disabled>기다리는 중…</button><button class="l2b" data-l2="stop">그만두기</button></div>' +
        (dadSpot() && !LIFE.dad ? '<div class="l2-btns"><button class="l2b alt-dad" data-l2="dadpick">🎣 아빠와 함께 낚시한다</button></div>' : '');
    } else if (phase === 'hook') {
      html += '<p class="l2-note l2-alert">입질! 지금 챌질하세요!</p>' +
        '<div class="l2-timeout"><b id="l2hookbar" style="width:100%"></b></div>' +
        '<div class="l2-btns"><button class="l2b main big" data-l2="hook">🎣 챌질!</button></div>';
    } else if (phase === 'fight') {
      var fn = LIFE.fish || {};
      html += '<p class="l2-note"><b class="l2-hint">' + (fn.ico || '🐟') + ' ' + (fn.n || '물고기') + '</b> · 릴을 감아 장력을 초록 구간에 유지하세요. 너무 세게 감으면 줄이 끊어집니다.</p>' +
        '<div class="l2-tensionbar"><b class="l2-good"></b><i id="l2tension"></i></div>' +
        '<div class="l2-progress"><b id="l2prog"></b></div>' +
        '<div class="l2-btns"><button class="l2b main big" id="l2reel">🌀 릴 감기 (누르고 있기)</button></div>';
    } else if (phase === 'waitagain') {
      html += '<p class="l2-note">다음 입질을 기다립니다…</p><div class="l2-btns"><button class="l2b" disabled>잠시 후…</button></div>';
    } else if (phase === 'dadtalk') {
      var df = (LIFE.got[LIFE.got.length - 1] || {});
      var line = LIFE.dad && LIFE.dad.kind === 'boat'
        ? '아빠: “이 바다에서 이만한 걸 올리다니! …잡아라, 내가 뒤를 받칠게.”'
        : '아빠: “줄이 팽팽하더라. …잘했어, 딸.”';
      html += '<p class="l2-note"><b class="l2-hint">🎣 ' + (df.ico || '🐟') + ' ' + (df.n || '물고기') + '</b> — ' + line + '</p>' +
        '<p class="l2-note">아빠가 옆에서 함빡 웃습니다. 어떻게 대답할까요?</p>' +
        '<div class="l2-btns"><button class="l2b main" data-l2="dadtalk:boast">😤 자랑한다</button>' +
        '<button class="l2b" data-l2="dadtalk:hold">🤝 손을 잡는다</button></div>' +
        '<div class="l2-btns"><button class="l2b" data-l2="dadtalk:give">🎁 아빠에게 드린다</button></div>';
    } else if (phase === 'dadout') {
      var dr = LIFE.dadRes || {};
      html += '<p class="l2-note"><b class="l2-hint">🎣 ' + (dr.title || '함께한 낚시') + '</b></p>' +
        '<p class="l2-note">' + (dr.line || '') + '</p>' +
        '<div class="l2-seeds"><button disabled>💛 부녀 애정 +' + (dr.aff || 0) + '</button>' +
        '<button disabled>😌 피로 ' + (dr.stress || 0) + '</button>' +
        (dr.sense ? '<button disabled>✨ 감수성 +' + dr.sense + '</button>' : '') +
        (dr.hp ? '<button disabled>❤️ 체력 +' + dr.hp + '</button>' : '') + '</div>' +
        '<div class="l2-btns"><button class="l2b" data-l2="pantry">🎒 수확물 보기</button>' +
        '<button class="l2b main" data-l2="exit">닫기</button></div>';
    } else if (phase === 'done') {
      html += '<p class="l2-note">' + (LIFE.got.length ? '낚시를 마쳤습니다. 잡은 물고기는 팬트리에서 팔거나 선물할 수 있어요.' : '오늘은 입질이 없었습니다. 다음에 다시 와 보세요.') + '</p>';
      if (LIFE.got.length) {
        html += '<div class="l2-seeds">' + LIFE.got.map(function (g) { return '<button disabled>' + g.ico + ' ' + g.n + ' · ' + sellOf(g.id, g.price) + 'G</button>'; }).join('') + '</div>';
      }
      html += '<div class="l2-btns"><button class="l2b" data-l2="pantry">🎒 수확물 보기</button><button class="l2b main" data-l2="exit">닫기</button></div>';
    }
    setBar(html, {
      hook: function () { hook(); },
      pull: function () { hook(); },
      dadpick: function () { dadPick(); },
      'dadtalk:boast': function () { dadAnswer('boast'); },
      'dadtalk:hold': function () { dadAnswer('hold'); },
      'dadtalk:give': function () { dadAnswer('give'); },
      stop: function () {
        /* 이미 끝난 화면에서 한 번 더 누르면 그대로 닫는다 */
        if (LIFE.phase === 'done' || LIFE.phase === 'waitagain') { close(); return; }
        stopBite(); stopFight(); clearTimers(); LIFE.phase = 'done'; drawFishBar('done');
      },
      pantry: function () { close(); pantry(); },
      exit: function () { close(); }
    });
    var reel = $('l2reel');
    if (reel) {
      if (reelOff) { try { reelOff(); } catch (eR0) {} reelOff = null; }
      var down = function (e) { if (e && e.preventDefault) e.preventDefault(); LIFE.hold = true; reel.classList.add('on'); };
      var up = function (e) { if (e && e.preventDefault) e.preventDefault(); LIFE.hold = false; reel.classList.remove('on'); };
      reel.addEventListener('pointerdown', down);
      reel.addEventListener('pointerup', up);
      reel.addEventListener('pointercancel', up);
      reel.addEventListener('pointerleave', up);
      window.addEventListener('pointerup', up);
      reelOff = function () {
        reel.removeEventListener('pointerdown', down);
        reel.removeEventListener('pointerup', up);
        reel.removeEventListener('pointercancel', up);
        reel.removeEventListener('pointerleave', up);
        window.removeEventListener('pointerup', up);
      };
    }
    if (phase === 'hook') sfx('notify');
  }

  /* ---------------- 아빠와 함께하는 낚시 ---------------- */
  /* 항구·비밀섬·먼바다에서만 아빠를 부를 수 있다 */
  function dadSpot() {
    var t = town();
    return t === 'port' || t === 'island' || t === 'sea';
  }
  function dadCss() {
    if ($('lifeDadCss')) return;
    var st = document.createElement('style');
    st.id = 'lifeDadCss';
    st.textContent =
      '.dadpick{position:absolute;inset:0;z-index:40;display:flex;align-items:center;justify-content:center;background:rgba(8,6,14,.72);backdrop-filter:blur(2px);padding:14px}' +
      '.dadpick[hidden]{display:none}' +
      '.dadpick .dp-box{width:100%;max-width:320px;border-radius:16px;padding:14px 13px 12px;background:linear-gradient(180deg,rgba(38,26,44,.98),rgba(22,15,28,.99));border:1px solid rgba(255,220,160,.34);box-shadow:0 12px 40px rgba(0,0,0,.55)}' +
      '.dadpick .dp-t{font:800 15px "Pretendard",system-ui,sans-serif;color:#ffe9bc;text-align:center}' +
      '.dadpick .dp-n{margin:5px 0 10px;font:500 11.5px "Pretendard",system-ui,sans-serif;color:#cbbcd8;text-align:center}' +
      '.dadpick button.dp-card{display:block;width:100%;margin:0 0 7px;padding:10px 11px;border-radius:12px;text-align:left;border:1px solid rgba(255,220,160,.3);background:linear-gradient(180deg,rgba(255,214,140,.16),rgba(255,214,140,.07));color:#ffe9bc;font:700 12.5px "Pretendard",system-ui,sans-serif;cursor:pointer}' +
      '.dadpick button.dp-card em{display:block;margin-top:3px;font:500 10.5px "Pretendard",system-ui,sans-serif;font-style:normal;color:#d7c9e2;line-height:1.45}' +
      '.dadpick button.dp-card i{display:block;margin-top:3px;font:600 10px "Pretendard",system-ui,sans-serif;font-style:normal;color:#a8e0c0}' +
      '.dadpick button.dp-cancel{width:100%;padding:8px;border-radius:10px;border:none;background:rgba(255,255,255,.07);color:#bfb0cc;font:600 11px "Pretendard",system-ui,sans-serif;cursor:pointer}' +
      '.life2 button.l2b.alt-dad{background:linear-gradient(180deg,rgba(255,190,150,.26),rgba(220,130,110,.18));border-color:rgba(255,190,150,.5);color:#ffdcc4}';
    document.head.appendChild(st);
  }
  function dadPick() {
    dadCss();
    var layer = $('townLayer'); if (!layer) return;
    var el = $('lifeDadPick');
    if (!el) {
      el = document.createElement('div'); el.id = 'lifeDadPick'; el.className = 'dadpick';
      layer.appendChild(el);
    }
    el.innerHTML = '<div class="dp-box">' +
      '<div class="dp-t">🎣 아빠와 함께 낚시한다</div>' +
      '<p class="dp-n">어떤 낚시를 함께할까요?</p>' +
      '<button class="dp-card" data-dp="boat">⛵ 배낚시 — 배를 타고 바다로<em>아빠와 나란히 뱃전에 앉아 낚싯대를 드리웁니다.</em><i>먼바다 어종 · 참치 · 새치 · 대왕문어</i></button>' +
      '<button class="dp-card" data-dp="shore">🎣 바다낚시 — 부두·백사장에서<em>물가에 나란히 서서 아빠와 겨루듯 낚싯대를 드리웁니다.</em><i>연안 어종 · 돔 · 청어 · 고등어</i></button>' +
      '<button class="dp-cancel" data-dp="cancel">그만두기</button></div>';
    el.hidden = false;
    el.querySelectorAll('[data-dp]').forEach(function (b) {
      b.onclick = function () {
        var k = b.getAttribute('data-dp');
        el.hidden = true; sfx('click');
        if (k === 'cancel') return;
        startDad(k);
      };
    });
  }
  function startDad(kind) {
    if (LIFE.mode !== 'fish') return;
    var fromTown = town();
    var target = kind === 'boat' ? 'sea' : (fromTown === 'island' ? 'island' : 'port');
    stopBite(); stopFight(); clearTimers();
    LIFE.dad = { kind: kind === 'boat' ? 'boat' : 'shore', from: fromTown };
    if (target !== fromTown) { try { RG_TOWN.set(target, null); } catch (e0) {} }
    var sp = (SPOT[target] || SPOT.port).fish;
    var t = tstate();
    if (t) { t.held = null; t.path = []; t.px = sp.x; t.py = sp.y; t.dir = sp.dir; t.face = 1; }
    LIFE.place = target; LIFE.tries = 3; LIFE.got = []; LIFE.fish = null; LIFE.jump = null;
    LIFE.phase = 'cast'; LIFE.t0 = performance.now();
    sfx('ok');
    drawFishBar('cast');
    toast(kind === 'boat' ? '⛵ 아빠와 배를 타고 바다로 나갔습니다' : '🎣 아빠와 나란히 물가에 섰습니다');
    later(function () { if (LIFE.mode === 'fish' && LIFE.phase === 'cast') startBite(); }, 950);
  }
  var DAD_LINE = {
    boast: { line: '“아빠! 봤어? 내가 잡았어!” — 아빠가 엄지를 치켜들고 크게 웃었다.', title: '자랑하는 딸',
      memo: '아빠가 웃음보를 터뜨렸다. 이 바다에서 그 웃음소리를 처음 들었다.' },
    hold: { line: '말없이 아빠의 손을 잡았다. 손바닥이 낚싯대 자국으로 따뜻했다.', title: '잡은 손',
      memo: '낚싯대를 쥐던 손과 내 손이 같은 자리에 굳은살이 있었다.' },
    give: { line: '“아빠가 드세요.” 아빠가 한참 물끄러미 보다가 조용히 웃었다.', title: '아빠에게 드린 물고기',
      memo: '아빠는 그 물고기를 놓지 않고 집까지 들고 갔다.' }
  };
  function dadAnswer(which) {
    var s = S(); if (!s) return;
    if (!s.village) s.village = {};
    var v = s.village;
    if (!v.npc) v.npc = {};
    var key = monthKey();
    var first = v.dadFish !== key;
    var aff = first ? 6 : 2, stress = first ? -14 : -6, sense = first ? 2 : 1, hp = first ? 2 : 1;
    v.npc.dad = Math.max(0, Math.min(100, (v.npc.dad || 0) + aff));
    if (first) v.dadFish = key;
    var ch = DAD_LINE[which] || DAD_LINE.boast;
    try { RG.applyFx({ stress: stress, sense: sense, hp: hp }); } catch (e) {}
    if (first) {
      try {
        RG_ALBUM && RG_ALBUM.add('🎣', '아빠와 함께한 낚시', ch.memo + ' (' + (LIFE.dad && LIFE.dad.kind === 'boat' ? '배 위' : '물가') + '에서)');
      } catch (e2) {}
    }
    var df = LIFE.got[LIFE.got.length - 1] || {};
    LIFE.dadRes = { title: ch.title, line: ch.line + ' · ' + (df.n || '물고기') + ' 한 마리',
      aff: aff, stress: stress, sense: sense, hp: hp };
    sfx('fanfare');
    LIFE.phase = 'dadout';
    drawFishBar('dadout');
    try { RG.save && RG.save(); } catch (e3) {}
  }

  /* ---------------- 텃밭 (관리형: 물·김매기·벌레·비료 → 등급) ---------------- */
  var GRADE_NAME = { 1: '일반', 2: '상급', 3: '특급' };
  var GRADE_MULT = { 1: 1, 2: 1.55, 3: 2.4 };
  function cropOf(k) {
    var g = 1, base = String(k), i = base.indexOf('#');
    if (i > 0) { g = parseInt(base.slice(i + 1), 10) || 1; base = base.slice(0, i); }
    return { c: CROPS[base], g: g, base: base };
  }
  function monthIndex() { var s = S(); return s ? (s.age * 12 + s.month) : 0; }
  function plantedMonth(p) {
    var m = String(p.m || '').match(/y(\d+)m(\d+)/);
    return m ? (parseInt(m[1], 10) * 12 + parseInt(m[2], 10)) : monthIndex();
  }
  function growth(p) {
    var s = S(); if (!s || !p) return 0;
    var c = CROPS[p.id]; if (!c) return 0;
    var months = monthIndex() - plantedMonth(p);
    return months + (p.watered ? 1 : 0);
  }
  /* 밭 상태 갱신 — 달이 바뀔 때마다 잡초·해충이 자란다(지연 계산) */
  function tend(p) {
    if (!p) return p;
    if (!p.care) p.care = { water: 0, weed: 0, pest: 0, fert: 0 };
    var now = monthIndex(), pm = plantedMonth(p);
    if (p._lm === undefined) p._lm = pm;
    var steps = Math.max(0, now - p._lm);
    for (var k = 0; k < steps; k++) {
      p.weeds = (p.weeds || 0) + 1;
      var seed = ((pm + p._lm + k) * 7919 + (p.id || '').length * 31) % 100;
      if (seed < 42) p.pests = (p.pests || 0) + 1;
      p._lm++;
    }
    return p;
  }
  function careScore(p) {
    var months = Math.max(1, growth(p));
    var c = p.care || {};
    var good = (c.water || 0) * 1.0 + (c.weed || 0) * 1.4 + (c.pest || 0) * 1.8 + (c.fert || 0) * 2.2;
    var bad = (p.weeds || 0) * 1.5 + (p.pests || 0) * 2.0;
    var max = months * 2.2 + 4;
    return Math.max(0, Math.min(1, (good - bad) / max));
  }
  function gradeOf(p) {
    var r = careScore(p);
    return r >= 0.72 ? 3 : (r >= 0.42 ? 2 : 1);
  }
  function garden(place) {
    var L = ensure(), s = S(); if (!L || !s) return;
    if (!stage()) return;
    var pl = plots(place);
    LIFE.mode = 'garden'; LIFE.phase = 'idle'; LIFE.t0 = performance.now(); LIFE.place = place || 'home';
    /* 별채가 없는 마을에서도 '마을 텃밭'으로 쓸 수 있다 — 마을마다 다른 특산 채소를 기른다 */
    pl.forEach(function (p) { tend(p); });
    var sp = spotOf(), t = tstate();
    if (t) { t.held = null; t.path = []; t.px = sp.stand.x; t.py = sp.stand.y; t.dir = 'up'; }
    sfx('ok');
    drawGardenBar();
  }
  function drawGardenBar() {
    var pl = plots(LIFE.place === 'local' ? 'local' : null), s = S();
    var own = false;
    try { own = !!(RG_TOWN.homes()[town()] || {}).estate; } catch (eO) {}
    var h = '<div class="l2-top">🌱 ' + (LIFE.place === 'local' ? RG_TOWN.here().n + (own ? ' 별채 텃밭' : ' 마을 텃밭') : '텃밭과 꽃밭') +
      '<span class="l2-tries">' + pl.filter(Boolean).length + '/6</span><button class="l2-x" data-l2="exit">나가기</button></div>';
    var ready = 0, weeds = 0, pests = 0;
    pl.forEach(function (p) {
      if (!p) return;
      tend(p);
      if (growth(p) >= (CROPS[p.id] || {}).days) ready++;
      weeds += (p.weeds || 0); pests += (p.pests || 0);
    });
    var msg;
    if (ready) msg = ready + '칸이 다 자랐습니다. 수확하면 그동안의 관리에 따라 등급이 갈립니다.';
    else if (weeds || pests) msg = '잡초 ' + weeds + ' · 해충 ' + pests + ' — 방치하면 수확 등급이 떨어집니다.';
    else msg = '밭 앞에서 씨앗을 심고, 달마다 물·김매기·벌레를 챙기면 특급 작물이 나옵니다.';
    h += '<p class="l2-note">' + msg + '</p>';
    /* 밭 상태 6칸 */
    h += '<div class="l2-plots">';
    for (var i = 0; i < pl.length; i++) {
      var p = pl[i];
      if (!p) { h += '<span class="pl empty">·</span>'; continue; }
      var c = CROPS[p.id] || { ico: '🌱' };
      var gd = gradeOf(p);
      var cls = 'pl' + (gd === 3 ? ' gold' : (gd === 2 ? ' good' : '')) + ((p.weeds || p.pests) ? ' dirt' : '');
      h += '<span class="' + cls + '">' + c.ico + (p.weeds ? '<i class="w">🌿</i>' : '') + (p.pests ? '<i class="b">🐛</i>' : '') + '</span>';
    }
    h += '</div>';
    h += '<div class="l2-btns">' +
      '<button class="l2b main" data-l2="seed">🌱 심기</button>' +
      '<button class="l2b" data-l2="water">💧 물</button>' +
      '<button class="l2b" data-l2="weed">🌿 김매기</button>' +
      '<button class="l2b" data-l2="pest">🐛 벌레</button></div>' +
      '<div class="l2-btns"><button class="l2b" data-l2="fert">💩 비료(칸당 12G)</button>' +
      '<button class="l2b main" data-l2="harvest">🧺 수확</button>' +
      '<button class="l2b" data-l2="pantry">🎒 팔기</button></div>';
    setBar(h, {
      seed: seedBar, water: waterAll, weed: weedAll, pest: pestAll, fert: fertAll,
      harvest: harvest, pantry: function () { close(); pantry(); }, exit: close
    });
  }
  function seedBar() {
    var list = cropList();
    var h = '<div class="l2-top">🌱 씨앗 고르기<button class="l2-x" data-l2="back">뒤로</button></div>';
    h += '<div class="l2-seeds">' + list.map(function (k) {
      var c = CROPS[k];
      return '<button data-l2="plant:' + k + '">' + c.ico + ' ' + c.n + ' · ' + c.seed + 'G</button>';
    }).join('') + '</div>';
    h += '<p class="l2-note">이 마을에서 자라는 씨앗만 심을 수 있습니다. 다 자란 뒤 관리 점수가 높으면 특급(황금) 작물이 됩니다.</p>';
    var binds = { back: drawGardenBar };
    list.forEach(function (k) { binds['plant:' + k] = function () { plant(k); }; });
    setBar(h, binds);
  }
  function plant(id) {
    var L = ensure(), s = S(), pl = plots(LIFE.place === 'local' ? 'local' : null);
    if (!L || !s) return;
    var c = CROPS[id]; if (!c) return;
    var idx = -1;
    for (var i = 0; i < pl.length; i++) if (!pl[i]) { idx = i; break; }
    if (idx < 0) { toast('빈 밭이 없습니다. 먼저 수확하세요'); return; }
    if ((s.gold || 0) < c.seed) { toast('씨앗값이 부족합니다 (' + c.seed + 'G)'); return; }
    try { RG.addGold(-c.seed); } catch (e) { s.gold -= c.seed; }
    pl[idx] = { id: id, m: 'y' + s.age + 'm' + s.month, watered: false, bob: 0,
      care: { water: 0, weed: 0, pest: 0, fert: 0 }, weeds: 0, pests: 0, _lm: monthIndex() };
    gmStart('seed', 1500, id);
    sfx('coin');
    toast(c.ico + ' ' + c.n + ' 씨앗을 심었습니다 (밭 ' + (idx + 1) + ')');
    LIFE.plantT = Date.now(); LIFE.plantIdx = idx;
    try { RG.save && RG.save(); } catch (e) {}
    drawGardenBar();
  }
  /* ---------------- 세라의 농사 동작 ---------------- */
  function gmStart(kind, ms, crop) {
    LIFE.gm = { kind: kind, t0: Date.now(), dur: ms || 1500, crop: crop || '' };
  }
  /* towns_extra 가 세라를 그릴 때 쓰는 자세 — 허리를 숙이고, 물을 주려 몸을 기울인다 */
  function girlPose() {
    var gm = LIFE.gm;
    if (!gm || LIFE.mode !== 'garden') return null;
    var q = (Date.now() - gm.t0) / gm.dur;
    if (q >= 1) { LIFE.gm = null; return null; }
    var bob = Math.sin(q * Math.PI);
    if (gm.kind === 'dig' || gm.kind === 'seed') return { sy: 1 - 0.14 * bob, sx: 1 + 0.04 * bob, dy: 0 };
    if (gm.kind === 'water') return { sy: 1 - 0.06 * bob, sx: 1 + 0.02 * bob, dy: 0 };
    if (gm.kind === 'harvest') return { sy: 1 + 0.05 * Math.sin(q * Math.PI * 2), sx: 1, dy: -Math.round(2 * bob) };
    if (gm.kind === 'pest' || gm.kind === 'weed') return { sy: 1 - 0.10 * bob, sx: 1 + 0.02 * bob, dy: 0 };
    return null;
  }
  function waterAll() {
    var pl = plots(LIFE.place === 'local' ? 'local' : null), n = 0;
    pl.forEach(function (p) {
      if (!p) return; tend(p);
      if (growth(p) < (CROPS[p.id] || {}).days) { p.care.water++; p.watered = true; n++; }
    });
    if (!n) { toast('물을 줄 밭이 없습니다'); return; }
    gmStart('water', 1700);
    try { RG.applyFx({ stress: -2 }); } catch (e) {}
    sfx('potion');
    toast('💧 ' + n + '칸에 물을 주었습니다 · 피로 -2');
    try { RG.save && RG.save(); } catch (e) {}
    drawGardenBar();
  }
  function weedAll() {
    var pl = plots(LIFE.place === 'local' ? 'local' : null), n = 0;
    pl.forEach(function (p) { if (p && p.weeds) { p.care.weed += p.weeds; p.weeds = 0; n++; } });
    if (!n) { toast('뽑을 잡초가 없습니다'); return; }
    gmStart('weed', 1400);
    sfx('click'); try { RG.applyFx({ stress: -1 }); } catch (e) {}
    toast('🌿 ' + n + '칸의 잡초를 뽑았습니다');
    try { RG.save && RG.save(); } catch (e) {}
    drawGardenBar();
  }
  function pestAll() {
    var pl = plots(LIFE.place === 'local' ? 'local' : null), n = 0;
    pl.forEach(function (p) { if (p && p.pests) { p.care.pest += p.pests; p.pests = 0; n++; } });
    if (!n) { toast('잡을 벌레가 없습니다'); return; }
    gmStart('pest', 1400);
    sfx('click');
    toast('🐛 ' + n + '칸의 벌레를 잡았습니다');
    try { RG.save && RG.save(); } catch (e) {}
    drawGardenBar();
  }
  function fertAll() {
    var pl = plots(LIFE.place === 'local' ? 'local' : null), s = S(), n = 0;
    pl.forEach(function (p) {
      if (!p) return;
      if ((s.gold || 0) < 12) return;
      try { RG.addGold(-12); } catch (e) { s.gold -= 12; }
      p.care.fert++; n++;
    });
    if (!n) { toast('비료를 줄 밭이 없거나 골드가 부족합니다 (칸당 12G)'); return; }
    sfx('coin');
    toast('💩 ' + n + '칸에 비료를 주었습니다 (-' + (n * 12) + 'G)');
    try { RG.save && RG.save(); } catch (e) {}
    drawGardenBar();
  }
  function harvest() {
    var pl = plots(LIFE.place === 'local' ? 'local' : null), n = 0, val = 0, gold = 0;
    pl.forEach(function (p, i) {
      if (!p) return;
      var c = CROPS[p.id]; if (!c) { pl[i] = null; return; }
      tend(p);
      if (growth(p) >= c.days) {
        var gd = gradeOf(p);
        LIFE.lastCrop = p.id;
        var key = p.id + (gd > 1 ? '#' + gd : '');
        ensure().produce[key] = (ensure().produce[key] || 0) + 1;
        pl[i] = null; n++; val += Math.round(c.price * GRADE_MULT[gd]);
        if (gd === 3) gold++;
      }
    });
    if (!n) { toast('아직 다 자란 작물이 없습니다'); return; }
    gmStart('harvest', 1700, LIFE.lastCrop || '');
    sfx(gold ? 'fanfare' : 'coin');
    toast('🧺 ' + n + '개 수확' + (gold ? ' · 특급 황금 작물 ' + gold + '개!' : '') + ' (+' + val + 'G 상당)');
    try { if (window.RG_ALBUM && gold) RG_ALBUM.add('🌾', '황금 작물', '흙을 만지던 손끝이 노랗게 물들었다. 특급 작물은 크기도 빛깔도 달랐다.'); } catch (e0) {}
    try { RG.save && RG.save(); } catch (e) {}
    drawGardenBar();
  }

  /* ---------------- 팬트리 ---------------- */
  function pantryValue() {
    var L = ensure(), g = 0;
    if (!L) return 0;
    for (var k in L.fish) g += sellOf(k, fishBase(k)) * L.fish[k];
    for (var p in L.produce) {
      var co = cropOf(p);
      var pr = (co.c ? co.c.price : 30) * (GRADE_MULT[co.g] || 1);
      g += sellOf(co.base, Math.round(pr)) * L.produce[p];
    }
    return g;
  }
  function fishBase(id) {
    for (var t in FISH) for (var i = 0; i < FISH[t].length; i++) if (FISH[t][i].id === id) return FISH[t][i].price;
    return 30;
  }
  function fishName(id) {
    for (var t in FISH) for (var i = 0; i < FISH[t].length; i++) if (FISH[t][i].id === id) return FISH[t][i];
    return { n: id, ico: '🐟', price: 30 };
  }
  function pantry() {
    var L = ensure(); if (!L) return;
    var rows = '', total = 0;
    for (var k in L.fish) {
      var f = fishName(k), price = sellOf(k, f.price), sum = price * L.fish[k];
      total += sum;
      rows += '<div class="sheet-row"><div class="sheet-ico fico">' + fishThumb(k, f) + '</div><div class="sheet-tx"><b>' + f.n + '</b><i>' + price + 'G × ' + L.fish[k] + (ORIGNOTE(k, f)) + '</i></div><span class="sheet-tag">' + sum + 'G</span></div>';
    }
    for (var p in L.produce) {
      var co2 = cropOf(p), c = co2.c; if (!c) continue;
      var price2 = sellOf(co2.base, Math.round(c.price * (GRADE_MULT[co2.g] || 1))), sum2 = price2 * L.produce[p];
      total += sum2;
      var gtag = co2.g > 1 ? ' · ' + GRADE_NAME[co2.g] : '';
      rows += '<div class="sheet-row"><div class="sheet-ico">' + c.ico + '</div><div class="sheet-tx"><b>' + c.n + gtag + '</b><i>' + price2 + 'G × ' + L.produce[p] + (ORIGNOTE(co2.base, c)) + '</i></div><span class="sheet-tag">' + sum2 + 'G</span></div>';
    }
    marketCss();
    var h = marketHtml() + '<p class="sheet-note">산지에서 싸고, 먼 마을에서 비쌉니다. 지금 이 마을 시세로 계산했습니다.</p>' +
      (rows || '<p class="sheet-note">아직 모은 것이 없습니다. 낚시터와 텃밭을 들러 보세요.</p>') +
      '<div class="sheet-btns"><button class="go wide" data-l2p="cook">🍳 요리하기</button></div>' +
      '<div class="sheet-btns"><button class="go wide" data-l2p="sell">💰 모두 팔기 (+' + total + 'G)</button>' +
      '<button class="go alt" data-l2p="gift">🎁 선물하기</button><button class="go alt" data-l2p="close">닫기</button></div>';
    RG.openSheet('🎒 수확물 · 어획물', h);
    var box = $('sheetBody');
    if (box) box.querySelectorAll('[data-l2p]').forEach(function (b) {
      b.onclick = function () {
        var a = b.getAttribute('data-l2p');
        if (a === 'close') { try { RG.closeSheet(); } catch (e) {} return; }
        if (a === 'cook') { try { RG.closeSheet(); } catch (e) {} return cookSheet(); }
        if (a === 'sell') return sellAll();
        if (a === 'gift') return giftSheet();
      };
    });
  }
  function ORIGNOTE(id, obj) {
    try {
      var org = RG_TOWN.ORIGIN[id] || (obj && obj.town) || town();
      if (org === town()) return ' · 산지';
      return ' · 타지 +' + Math.round((RG_TOWN.sellPrice(id, obj.price) / obj.price - 1) * 100) + '%';
    } catch (e) { return ''; }
  }
  function sellAll() {
    var L = ensure(), s = S(); if (!L || !s) return;
    var g = pantryValue();
    if (!g) { toast('팔 것이 없습니다'); return; }
    try { RG.addGold(g); } catch (e) { s.gold += g; }
    marketAdd(g);
    L.fish = {}; L.produce = {};
    sfx('coin');
    toast('💰 ' + g + 'G에 모두 팔았습니다');
    try { RG.save && RG.save(); } catch (e) {}
    pantry();
  }
  function giftSheet() {
    var L = ensure(); if (!L) return;
    var h = '<p class="sheet-note">누구에게 선물할까요? 선물은 유대와 친밀도를 올립니다.</p><div class="sheet-btns">';
    if (window.RG_PET && RG_PET.hasPet && RG_PET.hasPet()) h += '<button class="go" data-l2p="givepet">🐾 ' + RG_PET.name() + '에게</button>';
    ['lea', 'kailyn', 'luna', 'marina', 'yuna'].forEach(function (id) {
      var nm = { lea: '레아', kailyn: '카일린', luna: '루나', marina: '마리나', yuna: '유나' }[id];
      h += '<button class="go alt" data-l2p="give:' + id + '">💝 ' + nm + '에게</button>';
    });
    h += '</div><div class="sheet-btns"><button class="go alt" data-l2p="pantry">돌아가기</button></div>';
    RG.openSheet('🎁 선물하기', h);
    var box = $('sheetBody');
    if (box) box.querySelectorAll('[data-l2p]').forEach(function (b) {
      b.onclick = function () {
        var a = b.getAttribute('data-l2p');
        if (a === 'pantry') return pantry();
        if (a === 'givepet') return givePet();
        if (a.indexOf('give:') === 0) return giveNpc(a.slice(5));
      };
    });
  }
  function takeOne() {
    var L = ensure(); if (!L) return;
    for (var k in L.fish) { if (L.fish[k] > 0) { L.fish[k]--; if (!L.fish[k]) delete L.fish[k]; return; } }
    for (var p in L.produce) { if (L.produce[p] > 0) { L.produce[p]--; if (!L.produce[p]) delete L.produce[p]; return; } }
  }
  function givePet() {
    if (!window.RG_PET || !RG_PET.hasPet || !RG_PET.hasPet()) { toast('함께하는 펫이 없습니다'); return; }
    if (!pantryValue()) { toast('선물할 것이 없습니다'); return; }
    takeOne(); RG_PET.addBond(5, 'gift'); sfx('petFeed');
    toast('🎁 ' + JW(RG_PET.name(), '이') + ' 맛있게 먹었다 · 유대 +5');
    try { RG.save && RG.save(); } catch (e) {}
    pantry();
  }
  function giveNpc(id) {
    if (!pantryValue()) { toast('선물할 것이 없습니다'); return; }
    takeOne();
    try { RG_TOWN && RG_TOWN.homes; } catch (e) {}
    var s = S();
    if (!s.village.npc) s.village.npc = {};
    var b = s.village.npc[id] || 0;
    s.village.npc[id] = Math.min(100, b + 6);
    sfx('ok');
    toast('💝 선물을 건넸습니다 · 친밀도 ' + b + '→' + s.village.npc[id]);
    try { RG.save && RG.save(); } catch (e) {}
    pantry();
  }

  /* ---------------- 뒷산 산책 ---------------- */
  function hike() {
    var L = ensure(), s = S(); if (!L || !s) return;
    if (!stage()) return;
    LIFE.mode = 'hike'; LIFE.t0 = performance.now(); LIFE.phase = 'walk';
    var t = tstate(), sp = spotOf().hike;
    if (!t || !sp) { toast('지금은 산길을 오를 수 없습니다'); LIFE.mode = ''; return; }
    t.held = null;
    t.path = sp.map(function (p) { return { x: p[0], y: p[1] }; });
    t.px = sp[0][0]; t.py = sp[0][1];
    t.dir = 'up';
    sfx('ok');
    var h = '<div class="l2-top">⛰️ 뒷산 산책로<button class="l2-x" data-l2="hikeout">내려가기</button></div>' +
      '<p class="l2-note">돌계단을 따라 전망대까지 올라가는 중입니다. 펫이 뒤따라옵니다.</p>';
    setBar(h, { hikeout: function () { close(); } });
  }
  function hikeTop() {
    var L = ensure(), s = S(); if (!L || !s) return;
    var key = 'y' + s.age + 'm' + s.month;
    var first = L.hikeMonth !== key;
    var h = '<div class="l2-top">⛰️ 전망대<button class="l2-x" data-l2="hikeout">내려가기</button></div>';
    if (first) {
      L.hikeMonth = key; L.hikes++;
      try { RG.applyFx({ stress: -14, hp: 2, sense: 2 }); } catch (e) {}
      L.produce.herb = (L.produce.herb || 0) + 1;
      h += '<p class="l2-note">마을이 한눈에 내려다보입니다. 바람결에 풀 냄새가 섞여 있고, 약초를 한 줌 채집했습니다.</p>' +
        '<div class="l2-seeds"><button disabled>🌿 야생 약초 · 채집</button><button disabled>🌬 피로 -14 · 감수성 +2</button></div>';
      sfx('questDone');
      try { RG.save && RG.save(); } catch (e) {}
    } else {
      try { RG.applyFx({ stress: -4 }); } catch (e) {}
      h += '<p class="l2-note">이번 달에는 이미 올라왔습니다. 구름만 천천히 지나갑니다. (피로 -4)</p>';
    }
    setBar(h, { hikeout: function () { close(); } });
  }

  /* ---------------- 해변 · 온천 ---------------- */
  function beach() {
    var L = ensure(), s = S(); if (!L || !s) return;
    if (!stage()) return;
    var key = 'beach';
    if (!L[key]) L[key] = '';
    LIFE.mode = 'beach'; LIFE.t0 = performance.now();
    var t = tstate(), sp = spotOf().beach;
    if (t && sp) { t.held = null; t.path = []; t.px = sp.x; t.py = sp.y; }
    var first = L[key] !== monthKey();
    var h = '<div class="l2-top">🐚 해변 산책<button class="l2-x" data-l2="exit">돌아가기</button></div>';
    if (first) {
      L[key] = monthKey();
      var find = Math.random();
      var item = find < 0.42 ? { id: 'pearl', ico: '🦪', n: '작은 진주', g: 60 } :
        (find < 0.74 ? { id: 'searose', ico: '🌺', n: '산호 조각', g: 45 } : { id: 'goldpearl', ico: '🟡', n: '황금 진주 조개', g: 140 });
      L.produce[item.id] = (L.produce[item.id] || 0) + 1;
      try { RG.applyFx({ stress: -6, sense: 1 }); } catch (e) {}
      h += '<p class="l2-note">물이 발목을 스치고, 모래에서 ' + item.ico + ' ' + JW(item.n, '을') + ' 주웠습니다. (피로 -6 · 감수성 +1)</p>' +
        '<div class="l2-seeds"><button disabled>' + item.ico + ' ' + item.n + ' · ' + item.g + 'G</button></div>';
      sfx('coin');
      try { RG.save && RG.save(); } catch (e) {}
    } else {
      try { RG.applyFx({ stress: -2 }); } catch (e) {}
      h += '<p class="l2-note">이번 달에는 이미 해변을 걸었습니다. 파도 소리만 듣습니다.</p>';
    }
    setBar(h, { exit: close });
  }
  function bath() {
    var L = ensure(), s = S(); if (!L || !s) return;
    if (!stage()) return;
    LIFE.mode = 'bath'; LIFE.t0 = performance.now();
    var t = tstate(), sp = spotOf().bath;
    if (t && sp) { t.held = null; t.path = []; t.px = sp.x; t.py = sp.y; t.dir = 'up'; }
    var cost = 30;
    var h = '<div class="l2-top">♨️ 노천 온천<button class="l2-x" data-l2="exit">나가기</button></div>';
    h += '<p class="l2-note">수증기가 얼굴을 감쌉니다. 입욕하면 피로가 크게 줄고 매력·체력이 오릅니다. (30G)</p>';
    h += '<div class="l2-btns"><button class="l2b main" data-l2="soak">♨️ 몸을 담근다 (30G)</button><button class="l2b" data-l2="exit">그만두기</button></div>';
    setBar(h, {
      soak: function () {
        if ((s.gold || 0) < cost) { toast('은화가 부족합니다 (30G)'); return; }
        try { RG.addGold(-cost); } catch (e) { s.gold -= cost; }
        try { RG.applyFx({ stress: -26, hp: 3, charm: 1 }); } catch (e) {}
        sfx('potion'); LIFE.bathT = Date.now();
        toast('♨️ 온천에 몸을 담갔습니다 · 피로 -26 · 체력 +3 · 매력 +1');
        try { RG_ALBUM && RG_ALBUM.add('♨️', '안개 온천', '물이 몸을 감싸자 소리가 멀어졌다. 세상에서 제일 조용한 곳에 온 것 같았다.'); } catch (e) {}
        /* 첫 입욕: 안개 너구리가 인연을 맺는다 */
        var racc = '';
        try {
          var pp = window.RG_PET && RG_PET.ensure();
          if (pp && !(pp.seen && pp.seen.raccoon)) {
            pp.seen = pp.seen || {}; pp.seen.raccoon = 1;
            racc = '<div class="l2-seeds"><button disabled>🦝 안개 너구리가 물가에 앉아 있습니다 · 펫 목장에서 만날 수 있어요</button></div>';
            try { RG_ALBUM && RG_ALBUM.add('🐾', '안개 너구리', '수증기 사이로 작은 너구리가 얼굴을 내밀었다. 물이 뜨거운지 발끝만 살짝 담갔다.'); } catch (e0) {}
          }
        } catch (eR) {}
        try { RG.save && RG.save(); } catch (e) {}
        var h2 = '<div class="l2-top">♨️ 온천<button class="l2-x" data-l2="exit">나가기</button></div>' + racc +
          '<p class="l2-note">수증기가 피어오릅니다. 피로가 스며들 듯 풀렸습니다.</p>' +
          '<div class="l2-seeds"><button disabled>🌬 피로 -26</button><button disabled>❤️ 체력 +3</button><button disabled>✨ 매력 +1</button></div>';
        setBar(h2, { exit: close });
      },
      exit: close
    });
  }

  /* ---------------- 맵 위 연출 (RG_TOWN.drawTown 이 호출) ---------------- */
  function drawMap(ctx, X, Y, ts, now, layer) {
    var id = town();
    var sp = spotOf();
    /* 요리 연출 — 팬/냄비 → 접시 → 시식 */
    if (LIFE.mode === 'cook' && layer === 'over') {
      try { drawCook(ctx, X, Y, ts, now, tstate()); } catch (eCK) {}
    }
    /* 세라의 농사 동작 — 호미질·물주기·수확 */
    if (LIFE.mode === 'garden' && LIFE.gm && layer === 'over') {
      try { drawGardenMotion(ctx, X, Y, ts, now, tstate()); } catch (eGM) {}
    }
    /* 텃밭 작물은 생활 모드와 무관하게 항상 보인다 */
    if (layer === 'under') {
      /* 밭두둑 — 칸마다 갈아 놓은 흙을 깔아 밭이 눈에 보이게 */
      var bedRect = (SPOT[id] || {}).plots;
      var bedList = null;
      try { var Lb = ensure(); bedList = (Lb && Lb.plotsBy && Lb.plotsBy[id]) || (id === 'byeolbit' ? Lb.plots : null); } catch (eB) {}
      if (bedRect && bedList) {
        for (var bi = 0; bi < bedRect.w; bi++) {
          var bxp = X(bedRect.x + bi + 0.08), byp = Y(bedRect.y + 0.28);
          var bw2 = ts * 0.84, bh2 = ts * 0.62;
          ctx.fillStyle = 'rgba(84,58,34,0.92)';
          ctx.fillRect(Math.round(bxp), Math.round(byp), Math.round(bw2), Math.round(bh2));
          ctx.fillStyle = 'rgba(120,86,52,0.95)';
          for (var f2 = 0; f2 < 3; f2++) ctx.fillRect(Math.round(bxp + 2), Math.round(byp + 3 + f2 * (bh2 / 3.4)), Math.round(bw2 - 4), 2);
          ctx.strokeStyle = 'rgba(60,40,22,0.8)'; ctx.lineWidth = 1;
          ctx.strokeRect(Math.round(bxp) + 0.5, Math.round(byp) + 0.5, Math.round(bw2) - 1, Math.round(bh2) - 1);
          /* 젖은 흙은 더 어둡게 */
          if (bedList[bi] && bedList[bi].watered) { ctx.fillStyle = 'rgba(20,30,50,0.22)'; ctx.fillRect(Math.round(bxp), Math.round(byp), Math.round(bw2), Math.round(bh2)); }
        }
      }
      var plAll = [];
      try { var L = ensure(); if (L.plotsBy) { for (var k in L.plotsBy) plAll.push([k, L.plotsBy[k]]); } plAll.push(['byeolbit', L.plots]); } catch (e) {}
      plAll.forEach(function (pair) {
        var tn = pair[0], pl = pair[1];
        if (tn !== id) return;
        var rect = (SPOT[tn] || {}).plots; if (!rect) return;
        for (var i = 0; i < rect.w; i++) {
          var p = pl[i]; if (!p) continue;
          var cx = X(rect.x + i + 0.5), by = Y(rect.y + 0.86);
          var g = growth(p), c = CROPS[p.id] || { n: '?', ico: '🌱' };
          var need = (CROPS[p.id] || {}).days || 1;
          var stage = g >= need ? 3 : (g >= Math.max(1, need - 1) ? 2 : (g >= 1 ? 1 : 0));
          drawCrop(ctx, cx, by, ts, p.id, stage, now, p.watered);
        }
      });
    }
    /* 마을 라이벌의 낚시·밭일 */
    if (layer === 'under') {
      try { drawRivals(ctx, X, Y, ts, now, id, tstate()); } catch (eRV) {}
    }
    /* 낚시 */
    if (LIFE.mode === 'fish') {
      var f = sp.fish;
      var bx = X(f.bob.x), byy = Y(f.bob.y);
      if (layer === 'under') {
        /* 찌 아래 물결 */
        for (var r = 0; r < 3; r++) {
          var ph = ((now / 900 + r / 3) % 1);
          ctx.strokeStyle = 'rgba(220,248,255,' + (0.32 * (1 - ph)).toFixed(2) + ')';
          ctx.lineWidth = 1.2;
          ctx.beginPath(); ctx.ellipse(bx, byy, 6 + ph * 26, 2 + ph * 9, 0, 0, 7); ctx.stroke();
        }
      } else {
        /* 낚싯대 + 줄 + 찌 — 낚싯대 손잡이는 지금 서 있는(배 위) 세라의 손에 붙는다 */
        var T2 = tstate();
        var pgx = T2 ? X(T2.px + 0.5) : X(f.x);
        var pgy = T2 ? Y(T2.py + 1) : Y(f.y) + 2;
        var onBoat = id === 'sea';
        var hullBob = (onBoat && window.RG_SEA && RG_SEA.bob) ? RG_SEA.bob(now) : 0;
        var footY = pgy - (onBoat ? 6 : 0) + hullBob;
        var face = (T2 && T2.face < 0) ? -1 : 1;
        var handX = pgx + face * 7, handY = footY - (onBoat ? 21 : 25);
        var castP = LIFE.phase === 'cast' ? Math.min(1, (now - LIFE.t0) / 620) : 1;
        var tipX = handX + face * 14 * castP, tipY = handY - 27 - 5 * castP;
        ctx.strokeStyle = '#7a5a38'; ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.moveTo(handX, handY); ctx.lineTo(tipX, tipY); ctx.stroke();
        /* 손잡이·릴 */
        ctx.fillStyle = '#4a3220'; ctx.fillRect(handX - 1.5, handY - 2, 3, 5);
        ctx.fillStyle = '#c9a24a'; ctx.fillRect(handX + face * 2 - 1, handY - 1, 3, 2);
        ctx.strokeStyle = 'rgba(245,245,255,0.72)'; ctx.lineWidth = 1;
        var bobY = byy + Math.sin(now / 420) * (LIFE.phase === 'wait' ? 1.6 : 0.8);
        var bobX = bx + Math.sin(now / 700) * 1.4;
        ctx.beginPath(); ctx.moveTo(tipX, tipY); ctx.quadraticCurveTo((tipX + bobX) / 2, Math.min(tipY, bobY) - 14, bobX, bobY); ctx.stroke();
        ctx.fillStyle = '#e05545'; ctx.fillRect(bobX - 1.5, bobY - 5, 3, 6);
        ctx.fillStyle = '#ffe08a'; ctx.fillRect(bobX - 1.5, bobY - 9, 3, 3);
        ctx.fillStyle = 'rgba(255,255,255,0.8)'; ctx.fillRect(bobX - 0.5, bobY - 5, 1, 3);
        /* 입질 흔들림 */
        if (LIFE.phase === 'wait' && LIFE.zone) {
          var near = Math.abs(LIFE.pos - (LIFE.zone.x + LIFE.zone.w / 2)) < 6;
          if (near) {
            ctx.strokeStyle = 'rgba(255,244,200,' + (0.4 + 0.4 * Math.sin(now / 90)).toFixed(2) + ')';
            ctx.beginPath(); ctx.arc(bobX, bobY, 5, 0, 7); ctx.stroke();
          }
        }
        /* ---- 아빠 — 세라 바로 옆에서 함께 낚싯대를 드리운다 ---- */
        var dadHandX = 0, dadHandY = 0, dadBobX = 0, dadBobY = 0, hasDad = false;
        if (LIFE.dad && window.RG_PIX) {
          var PXD = window.RG_PIX;
          hasDad = true;
          var boatD = LIFE.dad.kind === 'boat';
          var dOff = boatD ? -0.30 : 1.25;
          var dCX = X((T2 ? T2.px : f.x) + dOff + 0.5);
          var dCY = (T2 ? Y(T2.py + 1) : Y(f.y) + 2) - (onBoat ? 6 : 0) + hullBob + (boatD ? -3 : 0);
          var dspr = null;
          try { dspr = PXD.npc('dad', Math.floor(now / 560) % 2); } catch (eD) {}
          if (dspr) {
            /* 배 위에서는 세라와 같은 배율대(작게) — 배 밖으로 삐져나오지 않게 */
            var dsc = PXD.fitH(dspr, boatD ? 34 : (PXD.npcPx ? PXD.npcPx('dad') : 45) + 4);
            PXD.footShadow(ctx, dCX, dCY - 1, ts, 0.28);
            PXD.drawSpr(ctx, dspr, dCX, dCY, dsc, false);
          }
          /* 아빠의 낚싯대·줄·찌 */
          dadHandX = dCX + 7; dadHandY = dCY - (onBoat ? 21 : 25);
          var dTipX = dadHandX + 13, dTipY = dadHandY - 25 - 4 * castP;
          ctx.strokeStyle = '#6b4a2e'; ctx.lineWidth = 2.2;
          ctx.beginPath(); ctx.moveTo(dadHandX, dadHandY); ctx.lineTo(dTipX, dTipY); ctx.stroke();
          ctx.fillStyle = '#3d291a'; ctx.fillRect(dadHandX - 1.5, dadHandY - 2, 3, 5);
          ctx.fillStyle = '#c9a24a'; ctx.fillRect(dadHandX + 1, dadHandY - 1, 3, 2);
          dadBobX = bobX + ts * 1.55; dadBobY = bobY + ts * 0.35 + Math.sin(now / 470 + 1.2) * 0.9;
          ctx.strokeStyle = 'rgba(245,245,255,0.62)'; ctx.lineWidth = 1;
          ctx.beginPath(); ctx.moveTo(dTipX, dTipY); ctx.quadraticCurveTo((dTipX + dadBobX) / 2, Math.min(dTipY, dadBobY) - 13, dadBobX, dadBobY); ctx.stroke();
          ctx.fillStyle = '#e8b34a'; ctx.fillRect(dadBobX - 1.5, dadBobY - 5, 3, 6);
          ctx.fillStyle = '#fff0b8'; ctx.fillRect(dadBobX - 1.5, dadBobY - 9, 3, 3);
          ctx.save(); ctx.globalCompositeOperation = 'lighter';
          for (var dr2 = 0; dr2 < 2; dr2++) {
            var ph2 = ((now / 1000 + dr2 / 2) % 1);
            ctx.strokeStyle = 'rgba(220,248,255,' + (0.25 * (1 - ph2)).toFixed(2) + ')';
            ctx.lineWidth = 1.1;
            ctx.beginPath(); ctx.ellipse(dadBobX, dadBobY + 2, 5 + ph2 * 20, 1.6 + ph2 * 6, 0, 0, 7); ctx.stroke();
          }
          ctx.restore();
        }
        /* ---- 잡은 물고기가 물보라와 함께 튀어 오르는 연출 ---- */
        if (LIFE.jump) {
          var jf = LIFE.jump;
          var jq = (now - jf.t0) / (jf.dur || 1050);
          if (jq >= 1) { LIFE.jump = null; jq = 1; }
          else {
            var toX = hasDad ? (handX + dadHandX) / 2 : handX + 4;
            var toY = hasDad ? Math.min(handY, dadHandY) - 32 : handY - 44;
            var arcH = 58 + Math.min(1, (jf.f.price || 40) / 420) * 30;
            function leap(q) {
              var e = q < 0.5 ? 2 * q * q : -1 + (4 - 2 * q) * q;
              return { x: bobX + (toX - bobX) * e, y: bobY + (toY - bobY) * e - Math.sin(Math.PI * q) * arcH };
            }
            var p1 = leap(jq), p2 = leap(Math.min(1, jq + 0.03));
            var flip2 = (p2.x - p1.x) < 0;
            var lenPx = 44 + Math.min(1, (jf.f.price || 40) / 460) * 34;
            /* 물보라 — 수면에서 터지는 흰 물방울 */
            if (jq < 0.55) {
              var fade = 1 - jq / 0.55;
              for (var sp2 = 0; sp2 < 16; sp2++) {
                var a2 = (sp2 / 16) * Math.PI;
                var rr2 = 4 + jq * 62;
                ctx.fillStyle = 'rgba(244,254,255,' + (0.9 * fade).toFixed(2) + ')';
                ctx.fillRect(bobX + Math.cos(a2) * rr2, bobY - Math.sin(a2) * rr2 * 0.62 + jq * 12, 2, 2);
              }
              ctx.strokeStyle = 'rgba(230,250,255,' + (0.55 * fade).toFixed(2) + ')';
              ctx.lineWidth = 1.4;
              ctx.beginPath(); ctx.ellipse(bobX, bobY + 1, 6 + jq * 40, 2 + jq * 12, 0, 0, 7); ctx.stroke();
            }
            /* 물고기 도트 — 궤적을 따라 기울며 난다 */
            /* 물고기는 눕힌 채 파닥이며 난다 — 세워 두면 서 있는 것처럼 보인다 */
            drawFishPix(ctx, p1.x, p1.y, lenPx, jf.f.id,
              { rot: Math.sin(jq * 10) * 0.17, flip: flip2 });
            /* 손에 닿을 즈음 반짝임 */
            if (jq > 0.72) {
              var tw = (jq - 0.72) / 0.28;
              ctx.save(); ctx.globalCompositeOperation = 'lighter';
              for (var st2 = 0; st2 < 7; st2++) {
                var aa2 = st2 * 1.9 + now / 260;
                ctx.fillStyle = 'rgba(255,240,190,' + (0.75 * (1 - tw * 0.6)).toFixed(2) + ')';
                ctx.fillRect(toX + Math.cos(aa2) * (10 + tw * 20), toY + Math.sin(aa2) * (7 + tw * 14), 2, 2);
              }
              ctx.restore();
            }
          }
        }
      }
    }
    /* 물주기 물방울 */
    if (LIFE.mode === 'garden' && LIFE.waterT) {
      var wt = (now - LIFE.waterT) / 1000;
      if (wt < 2.2) {
        var rect2 = sp.plots;
        for (var d = 0; d < 26; d++) {
          var t0 = Math.max(0, wt - d * 0.03);
          var px2 = X(rect2.x + ((d * 37) % rect2.w) + 0.5 + Math.sin(d) * 0.2);
          var py2 = Y(rect2.y + 0.1) + t0 * 44 + (d % 5) * 3;
          if (t0 > 0 && t0 < 0.9) {
            ctx.fillStyle = 'rgba(150,220,255,' + (0.8 * (1 - t0)).toFixed(2) + ')';
            ctx.fillRect(px2, py2, 2, 3);
          }
        }
      }
    }
    /* 심기 · 수확 반짝임 */
    if (LIFE.mode === 'garden' && LIFE.plantT && (now - LIFE.plantT) < 1400) {
      var pt = (now - LIFE.plantT) / 1400, rect3 = sp.plots, idx = LIFE.plantIdx || 0;
      var sx = X(rect3.x + idx + 0.5), sy = Y(rect3.y + 0.7);
      ctx.strokeStyle = 'rgba(255,240,180,' + (0.8 * (1 - pt)).toFixed(2) + ')';
      ctx.beginPath(); ctx.arc(sx, sy, 8 + pt * 16, 0, 7); ctx.stroke();
    }
    if (LIFE.mode === 'garden' && LIFE.harvestT && (now - LIFE.harvestT) < 1500) {
      var ht = (now - LIFE.harvestT) / 1500, rect4 = sp.plots;
      for (var h2 = 0; h2 < 18; h2++) {
        var hx = X(rect4.x + (h2 % rect4.w) + 0.5), hy = Y(rect4.y + 0.5) - ht * 30 - (h2 % 4) * 6;
        ctx.fillStyle = 'rgba(255,246,190,' + (0.9 * (1 - ht)).toFixed(2) + ')';
        ctx.fillRect(hx + Math.sin(h2 * 2 + ht * 6) * 8, hy, 2, 2);
      }
    }
    /* 온천 입욕 증기 */
    if (LIFE.mode === 'bath' && LIFE.bathT) {
      var bt = (now - LIFE.bathT) / 1000;
      if (bt < 3) {
        for (var b2 = 0; b2 < 12; b2++) {
          var ph2 = ((bt * 0.4 + b2 / 12) % 1);
          ctx.fillStyle = 'rgba(240,250,252,' + (0.26 * (1 - ph2)).toFixed(3) + ')';
          ctx.beginPath(); ctx.arc(X(sp.bath.x) + Math.sin(b2) * 16, Y(sp.bath.y) - ph2 * 60, 6 + ph2 * 10, 0, 7); ctx.fill();
        }
      }
    }
  }
  /* ---------------- 특산 채소 도트 ----------------
     다 자란 작물은 모양이 서로 다르다 — 뿌리채소·잎채소·열매·고추·멜론·파인애플·허브. */
  var CROP_COL = {
    starradish: ['#dfe4ff', '#a8b4ee', '#5f8ac4'], goldcarrot: ['#e8b03a', '#c8892a', '#5f9a44'],
    seabasil: ['#6ac87a', '#4aa85c', '#3f7a34'], saltspinach: ['#a8d88a', '#7ab466', '#4f8a3c'],
    onsenturnip: ['#f2ecf8', '#c8bcd8', '#6a9a5c'], hotspringherb: ['#8ad8a8', '#5ab080', '#3f7a5c'],
    sandmelon: ['#8ac86a', '#5f9a44', '#c8e08a'], sandchili: ['#e04a3a', '#b8322a', '#5f9a5a'],
    cloudcabbage: ['#dcf4e8', '#a8d8c0', '#6ac8a8'], starherb: ['#b8e8d0', '#8ac8b0', '#5f9a8a'],
    pineapple: ['#e8b83a', '#b88a22', '#5fb04a'], tropicchili: ['#e85a3a', '#bc3a22', '#4f9a4a'],
    coralcabbage: ['#f2c8d8', '#d89ab4', '#5f9a8a']
  };
  function cropArtOf(id) {
    var c = CROPS[id] || {};
    if (c.art) return c.art;
    if (c.kind === 'flower') return 'flower';
    var i2 = c.ico || '';
    if (i2 === '🎃') return 'gourd';
    if (i2 === '🍅') return 'fruit';
    if (i2 === '🍊' || i2 === '🍋') return 'fruit';
    if (i2 === '🫐') return 'bush';
    if (i2 === '🌾') return 'corn';
    if (i2 === '🌵') return 'cactus';
    if (i2 === '🌴') return 'palm';
    if (i2 === '🎍') return 'bamboo';
    if (i2 === '🍍') return 'pineapple';
    if (i2 === '🌶️') return 'chili';
    if (i2 === '🥬' || i2 === '🥬') return 'leaf';
    if (i2 === '🌿') return 'herb';
    if (i2 === '🍈') return 'melon';
    return 'root';
  }
  function drawCropMature(ctx, cx, by, ts, id, now) {
    var c = CROPS[id] || {};
    var kind = cropArtOf(id);
    var col = CROP_COL[id] || (c.kind === 'flower' ? ['#f2e8f8', '#d8c8e8', '#4f8a3c'] : ['#d8564a', '#a83a32', '#3f7a34']);
    var u = Math.max(1, Math.round(ts / 10));        /* 도트 한 칸 */
    var c1 = col[0], c2 = col[1], lf = col[2];
    function R(x, y, w, h, cc) { ctx.fillStyle = cc; ctx.fillRect(Math.round(cx + x * u), Math.round(by + y * u), Math.round(w * u), Math.round(h * u)); }
    /* 공통: 흙더미 */
    R(-1.2, -0.7, 2.4, 0.7, '#4a3320');
    if (kind === 'flower') {
      R(-0.3, -5.4, 0.6, 4.6, lf); R(-1.3, -3.4, 1.0, 0.6, lf); R(0.3, -2.6, 1.0, 0.6, lf);
      R(-1.4, -6.2, 1.1, 1.1, c1); R(0.3, -6.2, 1.1, 1.1, c1);
      R(-0.6, -7.1, 1.2, 1.0, c1); R(-0.6, -5.3, 1.2, 1.0, c1);
      R(-0.4, -6.3, 0.8, 0.8, '#f2d06a'); R(-0.4, -6.6, 0.3, 0.3, '#fff6d0');
    } else if (kind === 'root') {
      /* 잎은 위로, 뿌리는 흙에 반쯤 묻혀 */
      for (var i = 0; i < 3; i++) {
        R(-0.3 + i * 0.5 - 0.55, -4.4 - Math.abs(i - 1) * 0.5, 0.7, 3.4, i === 1 ? lf : c2 && lf);
      }
      R(-1.4, -1.5, 2.8, 1.6, c1); R(-1.4, -1.5, 0.8, 1.6, c2);
      R(-0.5, -1.9, 1.0, 0.5, c2); R(-1.0, -0.2, 0.6, 0.4, c2);
      R(-0.9, -1.3, 0.4, 0.3, '#ffffff');
    } else if (kind === 'leaf') {
      /* 잎채소 — 둥근 잎 여러 겹 */
      R(-1.9, -3.6, 3.8, 2.6, c2); R(-1.5, -4.4, 3.0, 1.4, c1);
      R(-0.9, -5.0, 1.8, 1.0, c1); R(-0.3, -4.0, 0.6, 2.6, c2);
      R(-1.2, -4.2, 0.6, 0.5, '#ffffff'); R(0.7, -3.4, 0.5, 0.4, '#ffffff');
    } else if (kind === 'herb') {
      /* 허브 — 잔가지에 작은 잎 */
      R(-0.2, -4.6, 0.5, 3.8, lf);
      for (var hb = 0; hb < 4; hb++) {
        var yy = -4.2 + hb * 0.9;
        R(0.3, yy, 1.0, 0.5, c1); R(-1.3, yy + 0.3, 1.0, 0.5, c2);
      }
      R(-0.3, -5.0, 0.7, 0.5, c1);
    } else if (kind === 'fruit') {
      R(-0.25, -4.2, 0.5, 3.6, lf);
      R(-1.5, -3.6, 0.9, 0.5, lf); R(0.6, -3.0, 0.9, 0.5, lf);
      R(-1.6, -2.6, 1.6, 1.6, c1); R(-0.1, -3.4, 1.5, 1.5, c1); R(0.4, -1.9, 1.3, 1.3, c1);
      R(-1.4, -2.4, 0.5, 0.4, '#ffffff'); R(0.2, -3.2, 0.4, 0.3, '#ffffff');
      R(-0.8, -2.8, 0.4, 0.3, c2);
    } else if (kind === 'gourd') {
      R(-0.25, -4.4, 0.5, 2.4, lf);
      R(-1.2, -2.4, 2.4, 2.2, c1); R(-0.9, -2.2, 0.6, 1.6, c2);
      R(-0.4, -2.6, 0.5, 0.6, lf); R(-0.6, -3.6, 1.2, 0.5, lf);
      R(-1.0, -2.2, 0.5, 0.4, '#ffffff');
    } else if (kind === 'melon') {
      R(-0.2, -3.0, 0.5, 2.6, lf);
      R(-1.7, -2.6, 3.4, 2.4, c1);
      for (var st = 0; st < 3; st++) R(-1.4 + st * 1.0, -2.6, 0.35, 2.4, c2);
      R(-1.2, -2.4, 0.6, 0.4, '#ffffff');
    } else if (kind === 'chili') {
      R(-0.2, -4.4, 0.5, 3.6, lf);
      for (var ch = 0; ch < 3; ch++) {
        R(-1.2 + ch * 1.0, -3.4 + ch * 0.5, 0.8, 0.45, lf);
        R(-1.0 + ch * 1.0, -2.6 + ch * 0.5, 0.5, 1.1, c1);
        R(-0.9 + ch * 1.0, -1.5 + ch * 0.5, 0.4, 0.35, c2);
      }
      R(-0.4, -3.0, 0.3, 0.3, '#ffffff');
    } else if (kind === 'pineapple') {
      R(-1.3, -2.6, 2.6, 2.6, c1);
      for (var pn = 0; pn < 3; pn++) R(-1.3, -1.6 + pn * 0.7, 2.6, 0.25, c2);
      for (var pn2 = 0; pn2 < 3; pn2++) R(-1.1 + pn2 * 0.8, -2.6, 0.25, 2.6, c2);
      R(-1.0, -3.6, 0.5, 1.1, lf); R(0.1, -3.9, 0.5, 1.3, lf); R(0.5, -3.2, 0.9, 0.4, lf);
      R(-0.6, -2.2, 0.5, 0.4, '#ffffff');
    } else if (kind === 'corn') {
      R(-0.2, -5.0, 0.5, 4.4, lf);
      R(-1.6, -4.2, 1.4, 0.4, lf); R(0.3, -3.4, 1.4, 0.4, lf);
      R(-1.1, -3.4, 1.0, 1.8, c1); R(0.1, -2.8, 0.9, 1.5, c1);
      R(-1.1, -3.4, 1.0, 0.3, c2); R(0.1, -2.8, 0.9, 0.25, c2);
    } else if (kind === 'cactus') {
      R(-0.6, -3.4, 1.2, 3.0, c2); R(-2.0, -3.0, 0.8, 1.6, c2); R(0.7, -3.6, 0.8, 1.8, c2);
      R(-0.4, -2.6, 0.5, 0.5, c1); R(0.4, -3.0, 0.4, 0.4, c1); R(-1.8, -2.6, 0.4, 0.4, c1);
    } else if (kind === 'bush') {
      R(-1.8, -3.2, 3.6, 2.6, lf); R(-1.2, -3.8, 2.4, 0.8, lf);
      R(-1.2, -2.6, 0.7, 0.7, c1); R(0.4, -2.8, 0.7, 0.7, c1); R(-0.4, -2.0, 0.7, 0.7, c1);
      R(-1.1, -2.5, 0.3, 0.3, '#ffffff');
    } else if (kind === 'bamboo') {
      R(-0.7, -5.0, 0.6, 4.4, c1); R(0.3, -4.4, 0.6, 3.8, c2);
      R(-1.4, -4.2, 0.8, 0.4, lf); R(0.9, -3.6, 0.8, 0.4, lf);
    } else {
      R(-1.2, -3.0, 2.4, 2.2, c1); R(-0.4, -2.8, 0.5, 0.5, '#ffffff');
    }
    /* 반짝임 — 잘 자란 작물 */
    ctx.fillStyle = 'rgba(255,246,200,0.75)';
    var tw = (Math.sin(now / 520 + cx) + 1) / 2;
    ctx.fillRect(Math.round(cx - 2 - tw * 4), Math.round(by - 3.4 * u - tw * 3), 1, 1);
    ctx.fillRect(Math.round(cx + 2 + tw * 3), Math.round(by - 4.2 * u - tw * 2), 1, 1);
  }
  function drawCrop(ctx, cx, by, ts, id, stage, now, watered) {
    var sway = Math.sin(now / 700 + cx * 0.05) * 1.2;
    if (stage === 0) {
      /* 흙더미와 씨앗 */
      ctx.fillStyle = '#5a3d22'; ctx.fillRect(cx - 6, by - 3, 12, 3);
      ctx.fillStyle = '#d8c07a'; ctx.fillRect(cx - 1, by - 5, 3, 3);
      ctx.fillStyle = '#f0e0a8'; ctx.fillRect(cx - 1, by - 5, 1, 1);
    } else if (stage === 1) {
      ctx.fillStyle = '#4f8a3c';
      ctx.fillRect(cx - 1, by - 11, 3, 9);
      ctx.fillRect(cx - 7, by - 10, 6, 3); ctx.fillRect(cx + 2, by - 8, 6, 3);
      ctx.fillStyle = '#6fbf58'; ctx.fillRect(cx - 7, by - 10, 3, 1); ctx.fillRect(cx + 2, by - 8, 3, 1);
    } else if (stage === 2) {
      ctx.fillStyle = '#4f8a3c';
      ctx.fillRect(cx - 1, by - 18, 3, 16);
      for (var i = 0; i < 3; i++) {
        ctx.fillRect(cx - 9 + i * 2, by - 17 + i * 3, 6, 3);
        ctx.fillRect(cx + 3 + i * 2, by - 14 + i * 3, 6, 3);
      }
      ctx.fillStyle = '#6fbf58'; ctx.fillRect(cx - 9, by - 17, 3, 1); ctx.fillRect(cx + 3, by - 14, 3, 1);
    } else {
      drawCropMature(ctx, cx + sway, by, ts, id, now);
    }
    if (watered) {
      ctx.fillStyle = 'rgba(120,200,255,0.85)';
      ctx.fillRect(cx + (Math.sin(now / 600 + cx) > 0 ? 6 : -7), by - 2, 2, 2);
    }
  }

  /* ---------------- 공개 ---------------- */
  window.RG_LIFE = {
    fish: fish, garden: garden, hike: hike, pantry: pantry, bath: bath, beach: beach,
    pantryValue: pantryValue, ensure: ensure, FISH: FISH, CROPS: CROPS, plots: plots,
    givePet: givePet, giveNpc: giveNpc, close: close, mode: function () { return LIFE.mode; },
    busy: function () { return !!LIFE.mode; }, drawMap: drawMap,
    fishArtOf: fishArtOf, drawFishPix: drawFishPix, fishGallery: fishGallery,
    drawDish: drawDish, cookImg: cookImg, fishImg: fishImg, warmFish: warmFish, warmCook: warmCook,
    dadPick: dadPick, startDad: startDad, girlPose: girlPose,
    cookSheet: cookSheet, cookStart: cookStart, RECIPES: RECIPES, canCook: canCook, dietSave: dietSave,
    finishCook: finishCook, cancelCook: function () { if (LIFE.cook) finishCook(true); },
    drawCookRoom: drawCookRoom, kitchenOf: kitchenOf, roomNow: roomNow,
    pantryCount: pantryCount,
    marketHtml: function () { marketCss(); return marketHtml(); }, marketAdd: marketAdd, market: mkt, RIVALS: RIVALS,
    hikeTop: hikeTop, isBusy: function () { return !!LIFE.mode; },
    state: function () { return LIFE; }, crops: CROPS, cropList: cropList, harvest: harvest,
    waterAll: waterAll, plant: plant, drawRivals: drawRivals
  };
})();
