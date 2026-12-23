/* ================= 여왕이 되는 시간 — stage2.js =================
   2단계 대확장
   - 사막·하늘 마을 전용 실내 17곳(항구·온천 실내까지 전용 가구/배경)
   - 양방향 교역(산지 매입 → 타지 시세 차익)
   - 내 방 꾸미기(벽지·바닥·조명·가구·트로피·기념품)
   - 라이벌 연속 스토리 · 라이벌 연합 도전 · 5대 마을 그랜드 축제
   100% 오리지널 · 게임 재화(G)만 사용
   ================================================================ */
(function () {
  'use strict';
  var T = 32;
  function $(id) { return document.getElementById(id); }
  function S() { try { return window.RG && RG.S; } catch (e) { return null; } }
  function esc(s) { try { return RG.esc(s); } catch (e) { return String(s); } }
  function num(v) { try { return RG.fmt(v); } catch (e) { return String(v); } }
  function toast(t) { try { RG.toast(t); } catch (e) {} }
  function sfx(k) { try { window.RG_AUDIO ? RG_AUDIO.sfx(k) : (RG.sfx && RG.sfx[k] && RG.sfx[k]()); } catch (e) {} }
  function A2() { return window.RG_A2; }
  function uri(k) { try { return RG_A2.uri(k); } catch (e) { return ''; } }
  function townId() { try { return RG_TOWN.id(); } catch (e) { return 'byeolbit'; } }
  function monthKey() { var s = S(); return s ? (s.age + '-' + s.month) : '0-0'; }
  function curVillage() { try { return RG_VILLAGE.ensureVillage(); } catch (e) { return null; } }

  /* ================================================================
     1. 실내 — 건물마다 전용 배경·가구·소품
     ================================================================ */
  function R(id, def) { RG_IN.rooms[id] = def; RG_IN.map[id] = id; }

  function registerRooms() {
    if (!window.RG_IN) return;

    /* ---------- 푸른 항구 ---------- */
    R('lighthouse', {
      n: '별빛 등대', theme: 'port', floorTiles: ['stone', 'cobble'], w: 13, h: 10, exitX: 6,
      rug: true, rugCol: 'rgba(38,58,82,0.7)',
      objs: [
        { x: 4, y: 2, k: 'starglobe', label: '등대 렌즈를 살핀다', act: 'talk:keeper' },
        { x: 7, y: 2, k: 'desk', label: '항해 일지를 펼친다', act: 'talk:keeper' },
        { x: 10, y: 2, k: 'lantern', label: '등잔에 기름을 채운다', act: 'talk:keeper' },
        { x: 1, y: 2, k: 'net', label: '수선한 그물을 살핀다', act: 'look', note: '찢어진 자리를 촘촘히 꿰매 두었다.' },
        { x: 2, y: 2, k: 'barrel', label: '등대 기름통을 살핀다', act: 'look', note: '기름이 반쯤 남았다. 오늘 밤은 넉넉하다.' },
        { x: 12, y: 2, k: 'chest', label: '항해 도구 상자를 연다', act: 'look', note: '나침반과 지도가 곱게 개어져 있다.' },
        { x: 11, y: 3, k: 'grind', label: '예비 조타륜을 본다', act: 'look', note: '낡은 배에서 내린 손잡이다.' },
        { x: 1, y: 3, k: 'crates', label: '비상 식량 상자를 본다', act: 'look', note: '건빵과 물주머니가 들어 있다.' },
        { x: 12, y: 4, k: 'pottery', label: '등대 찻주전자를 본다', act: 'look', note: '밤샘용 진한 차가 식어 있다.' }
      ],
      wallDecor: [{ x: 2, y: 0, k: 'net' }, { x: 6, y: 0, k: 'banner' }, { x: 11, y: 0, k: 'lamp' }],
      lights: [{ x: 7, y: 2, r: 3.2, c: 'rgba(255,230,160,0.30)' }, { x: 3, y: 4, r: 2.2, c: 'rgba(180,220,255,0.18)' }],
      npcs: [{ k: 'keeper', x: 6, y: 5, talk: 'keeper' }]
    });
    R('tradehall', {
      n: '파도 무역 상회', theme: 'port', floorTiles: ['wood', 'stone'], w: 14, h: 10, exitX: 7,
      objs: [
        { x: 4, y: 2, k: 'desk', label: '시세 장부를 펼친다 (교역소)', act: 'trade' },
        { x: 7, y: 2, k: 'chest', label: '교역 화물을 살핀다', act: 'trade' },
        { x: 10, y: 2, k: 'barrel', label: '소금 통을 연다', act: 'trade' },
        { x: 12, y: 2, k: 'net', label: '건어물 그물을 본다', act: 'talk:trader' },
        { x: 1, y: 2, k: 'crates', label: '수입 상자를 살핀다', act: 'look', note: '먼 항구의 낙인이 찍힌 상자다.' },
        { x: 2, y: 2, k: 'pottery', label: '기름 단지를 본다', act: 'look', note: '뚜껑에 값표가 붙어 있다.' },
        { x: 11, y: 2, k: 'shelf', label: '견본 선반을 본다', act: 'look', note: '천 조각과 향신료 봉지가 나란히 놓여 있다.' },
        { x: 1, y: 3, k: 'barrel', label: '짐칸 술통을 본다', act: 'look', note: '선원 몫으로 실어 온 술통이다.' },
        { x: 12, y: 3, k: 'desk', label: '계약서 책상을 본다', act: 'look', note: '서명을 기다리는 계약서가 펼쳐져 있다.' },
        { x: 13, y: 2, k: 'lantern', label: '등불을 밝힌다', act: 'look', note: '장부가 잘 보이도록 등불을 당겼다.' }
      ],
      wallDecor: [{ x: 2, y: 0, k: 'wheel' }, { x: 5, y: 0, k: 'banner' }, { x: 9, y: 0, k: 'net' }, { x: 12, y: 0, k: 'lamp' }],
      lights: [{ x: 7, y: 3, r: 3.4 }, { x: 3, y: 5, r: 2.0, c: 'rgba(255,230,180,0.18)' }],
      npcs: [{ k: 'trader', x: 6, y: 5, talk: 'trader' }, { k: 'sailor', x: 10, y: 5, talk: 'sailor' }]
    });
    R('harbortavern', {
      n: '소금물 선술집', theme: 'port', floorTiles: ['wood', 'stone'], w: 15, h: 11, exitX: 7,
      rug: true, rugCol: 'rgba(56,44,40,0.72)',
      objs: [
        { x: 4, y: 2, k: 'teatable', label: '바에 앉는다', act: 'talk:captain' },
        { x: 7, y: 2, k: 'barrel', label: '술통을 살핀다', act: 'talk:captain' },
        { x: 10, y: 2, k: 'wheel', label: '벽에 걸린 조타륜을 본다', act: 'talk:sailor' },
        { x: 12, y: 3, k: 'door', label: '선실 문을 두드린다 (승부장)', act: 'den' },
        { x: 1, y: 2, k: 'barrel', label: '소금물 술통을 살핀다', act: 'look', note: '뚜껑에 소금 결정이 하얗게 붙었다.' },
        { x: 2, y: 2, k: 'net', label: '벽 그물을 본다', act: 'look', note: '그물에 조개와 유리구슬이 걸려 있다.' },
        { x: 3, y: 2, k: 'teatable', label: '구석 테이블을 본다', act: 'look', note: '카드가 아무렇게나 흩어져 있다.' },
        { x: 13, y: 2, k: 'lantern', label: '바 등불을 밝힌다', act: 'look', note: '기름 등불이 술잔을 붉게 비춘다.' },
        { x: 11, y: 2, k: 'chest', label: '선원의 궤짝을 본다', act: 'look', note: '여행 짐이 든 낡은 궤짝이다.' },
        { x: 2, y: 4, k: 'teatable', label: '창가 자리를 본다', act: 'look', note: '창밖으로 밤바다가 보인다.' },
        { x: 13, y: 4, k: 'barrel', label: '빈 통에 걸터앉는다', act: 'look', note: '앉으면 통이 조금 삐걱인다.' }
      ],
      wallDecor: [{ x: 2, y: 0, k: 'plaque' }, { x: 6, y: 0, k: 'banner' }, { x: 12, y: 0, k: 'candle' }],
      lights: [{ x: 5, y: 3, r: 3.0 }, { x: 11, y: 3, r: 2.6 }],
      npcs: [{ k: 'captain', x: 6, y: 5, talk: 'captain' }, { k: 'gambler_port', x: 11, y: 6, talk: 'gambler_port' }]
    });
    R('fishmarket', {
      n: '아침 수산시장', theme: 'port', floorTiles: ['stone', 'marble'], w: 14, h: 10, exitX: 7,
      objs: [
        { x: 4, y: 2, k: 'chest', label: '어획물을 판다', act: 'pantry' },
        { x: 7, y: 2, k: 'net', label: '그물을 정리한다', act: 'fish' },
        { x: 10, y: 2, k: 'teatable', label: '손질대를 살핀다', act: 'talk:fishmonger' },
        { x: 1, y: 2, k: 'barrel', label: '얼음 통을 살핀다', act: 'look', note: '얼음 사이로 생선 꼬리가 보인다.' },
        { x: 2, y: 2, k: 'crates', label: '어획 상자를 연다', act: 'look', note: '소금에 절인 생선이 가지런하다.' },
        { x: 12, y: 2, k: 'pottery', label: '소금 단지를 본다', act: 'look', note: '뚜껑을 열자 바다 냄새가 난다.' },
        { x: 13, y: 2, k: 'lantern', label: '새벽 등불을 밝힌다', act: 'look', note: '새벽 경매 때 쓰는 등불이다.' },
        { x: 1, y: 3, k: 'net', label: '그물을 고친다', act: 'look', note: '찢어진 그물을 꿰매는 중이다.' },
        { x: 12, y: 3, k: 'barrel', label: '빈 통을 살핀다', act: 'look', note: '오늘 물량이 다 나갔다.' },
        { x: 13, y: 3, k: 'crates', label: '운반 상자를 본다', act: 'look', note: '항구 배로 실어 보낼 상자다.' }
      ],
      wallDecor: [{ x: 2, y: 0, k: 'net' }, { x: 6, y: 0, k: 'banner' }, { x: 11, y: 0, k: 'barrel' }],
      lights: [{ x: 7, y: 3, r: 3.2, c: 'rgba(200,240,255,0.24)' }, { x: 3, y: 4, r: 2.0, c: 'rgba(200,240,255,0.16)' }],
      npcs: [{ k: 'fishmonger', x: 6, y: 5, talk: 'fishmonger' }]
    });
    R('marina_house', {
      n: '마리나의 오두막', theme: 'port', floorTiles: ['wood', 'stone'], w: 13, h: 10, exitX: 6, rug: true, rugCol: 'rgba(40,66,92,0.72)',
      objs: [
        { x: 2, y: 2, k: 'crates', label: '항해 상자를 연다', act: 'talk:marina' },
        { x: 3, y: 2, k: 'barrel', label: '소금 통을 살핀다', act: 'talk:marina' },
        { x: 5, y: 2, k: 'shelf', label: '조개껍질 수집품을 본다', act: 'talk:marina' },
        { x: 7, y: 2, k: 'desk', label: '항해 일지를 펼친다', act: 'talk:marina' },
        { x: 9, y: 2, k: 'bed', label: '침대에 걸터앉는다', act: 'rest' },
        { x: 10, y: 2, k: 'net', label: '그물을 정리한다', act: 'talk:marina' },
        { x: 11, y: 2, k: 'lantern', label: '등불을 밝힌다', act: 'look', note: '파도 소리를 등지고 작은 불을 켠다.' },
        { x: 12, y: 2, k: 'wheel', label: '작은 조타륜을 본다', act: 'look', note: '첫 배에서 떼어 낸 손잡이다.' },
        { x: 2, y: 4, k: 'coral', label: '산호 조각을 본다', act: 'talk:marina' },
        { x: 10, y: 4, k: 'starglobe', label: '해도를 돌려 본다', act: 'talk:marina' },
        { x: 1, y: 3, k: 'pottery', label: '조개 단지를 본다', act: 'look', note: '무늬가 다른 조개가 가득하다.' }
      ],
      wallDecor: [{ x: 2, y: 0, k: 'net' }, { x: 6, y: 0, k: 'wheel' }, { x: 10, y: 0, k: 'lamp' }],
      lights: [{ x: 3, y: 3, r: 2.6 }, { x: 9, y: 3, r: 2.6 }],
      npcs: [{ k: 'marina', x: 5, y: 5, talk: 'marina' }]
    });

    /* ---------- 안개 온천 ---------- */
    R('bathhouse', {
      n: '노천 온천장', theme: 'onsen', floorTiles: ['stone', 'wood'], w: 15, h: 11, exitX: 7,
      objs: [
        { x: 4, y: 2, k: 'altar', label: '온천에 몸을 담근다', act: 'bath' },
        { x: 7, y: 2, k: 'yukata', label: '유카타를 개어 둔다', act: 'bath' },
        { x: 10, y: 2, k: 'teatable', label: '온천 달걀을 집는다', act: 'talk:bathkeeper' },
        { x: 1, y: 2, k: 'reeds', label: '갈대 발을 살핀다', act: 'look', note: '바람이 통하는 자리만 살짝 비어 있다.' },
        { x: 2, y: 2, k: 'barrel', label: '물동이를 본다', act: 'look', note: '뜨거운 물을 식히는 통이다.' },
        { x: 5, y: 2, k: 'lantern', label: '돌등불을 밝힌다', act: 'look', note: '김이 등불을 뿌옇게 만든다.' },
        { x: 12, y: 2, k: 'yukata', label: '수건을 살핀다', act: 'look', note: '따뜻하게 데운 수건이 개어 있다.' },
        { x: 13, y: 2, k: 'flowpot', label: '탕가의 화분을 본다', act: 'look', note: '김이 좋은 이파리는 윤이 난다.' },
        { x: 14, y: 2, k: 'shelf', label: '세면 도구 선반을 본다', act: 'look', note: '작은 바가지가 손님 수만큼 놓여 있다.' },
        { x: 1, y: 3, k: 'reeds', label: '발을 살짝 걷어 본다', act: 'look', note: '바깥 산바람이 발끝으로 들어온다.' },
        { x: 13, y: 4, k: 'cushion', label: '쉼터 방석에 앉는다', act: 'rest' }
      ],
      wallDecor: [{ x: 2, y: 0, k: 'reeds' }, { x: 6, y: 0, k: 'yukata' }, { x: 12, y: 0, k: 'lamp' }],
      lights: [{ x: 7, y: 3, r: 3.6, c: 'rgba(220,246,255,0.26)' }, { x: 3, y: 5, r: 2.4, c: 'rgba(200,240,230,0.18)' }],
      motes: { n: 10, c: 'rgba(230,248,255,0.5)' },
      npcs: [{ k: 'bathkeeper', x: 6, y: 5, talk: 'bathkeeper' }, { k: 'herbalist', x: 10, y: 5, talk: 'herbalist' }]
    });
    R('ryokan', {
      n: '달빛 료칸', theme: 'onsen', floorTiles: ['wood', 'stone'], w: 15, h: 11, exitX: 7, rug: true, rugCol: 'rgba(84,48,44,0.7)',
      objs: [
        { x: 4, y: 2, k: 'teatable', label: '객실에서 차를 마신다', act: 'rest' },
        { x: 7, y: 2, k: 'cushion', label: '방석에 앉는다', act: 'talk:innkeeper' },
        { x: 10, y: 2, k: 'bed', label: '이불을 펴 본다', act: 'rest' },
        { x: 12, y: 3, k: 'door', label: '다락 계단을 오른다 (승부장)', act: 'den' },
        { x: 1, y: 2, k: 'yukata', label: '유카타를 고른다', act: 'look', note: '무늬가 저마다 다르다.' },
        { x: 2, y: 2, k: 'shelf', label: '찻잔 선반을 본다', act: 'look', note: '작은 찻잔이 가지런히 놓여 있다.' },
        { x: 3, y: 2, k: 'lantern', label: '방 등불을 밝힌다', act: 'look', note: '종이등이 방을 부드럽게 밝힌다.' },
        { x: 5, y: 2, k: 'flowpot', label: '객실 꽃을 본다', act: 'look', note: '가지 하나만 꽂아 둔 담백한 꽃이다.' },
        { x: 12, y: 2, k: 'cushion', label: '창가 방석에 앉는다', act: 'look', note: '온천 김이 창가로 흘러간다.' },
        { x: 1, y: 4, k: 'chest', label: '여행 궤짝을 본다', act: 'look', note: '앞 손님이 두고 간 궤짝이다.' },
        { x: 14, y: 2, k: 'starglobe', label: '달빛 지구의를 본다', act: 'look', note: '달 위치가 오늘 밤과 맞춰져 있다.' }
      ],
      wallDecor: [{ x: 2, y: 0, k: 'yukata' }, { x: 6, y: 0, k: 'banner' }, { x: 11, y: 0, k: 'candle' }],
      lights: [{ x: 7, y: 3, r: 3.2 }, { x: 3, y: 5, r: 2.2, c: 'rgba(255,220,180,0.18)' }],
      npcs: [{ k: 'innkeeper', x: 6, y: 5, talk: 'innkeeper' }, { k: 'gambler_onsen', x: 11, y: 6, talk: 'gambler_onsen' }]
    });
    R('herbworkshop', {
      n: '산약초 공방', theme: 'onsen', floorTiles: ['wood', 'stone'], w: 13, h: 10, exitX: 6,
      objs: [
        { x: 3, y: 2, k: 'shelf', label: '약초 단지를 살핀다', act: 'talk:herbalist' },
        { x: 6, y: 2, k: 'teatable', label: '달인 차를 청한다', act: 'talk:herbalist' },
        { x: 9, y: 2, k: 'flowpot', label: '화분을 살핀다', act: 'garden' },
        { x: 1, y: 2, k: 'reeds', label: '건조대를 살핀다', act: 'look', note: '말린 약초가 묶음마다 매달려 있다.' },
        { x: 2, y: 2, k: 'pottery', label: '약초 단지를 본다', act: 'look', note: '뚜껑마다 약초 이름이 적혀 있다.' },
        { x: 5, y: 2, k: 'desk', label: '조제대를 본다', act: 'look', note: '절구와 체가 나란히 놓여 있다.' },
        { x: 7, y: 2, k: 'crates', label: '건초 상자를 연다', act: 'look', note: '건초 냄새가 은은하다.' },
        { x: 10, y: 2, k: 'lantern', label: '불을 밝힌다', act: 'look', note: '약초 색이 잘 보이도록 밝게 켠다.' },
        { x: 11, y: 2, k: 'barrel', label: '달인 물통을 본다', act: 'look', note: '끓인 약초 물이 식어 있다.' },
        { x: 12, y: 2, k: 'shelf', label: '씨앗 서랍을 연다', act: 'look', note: '작은 서랍마다 씨앗 봉지가 들어 있다.' }
      ],
      wallDecor: [{ x: 2, y: 0, k: 'reeds' }, { x: 8, y: 0, k: 'flowpot' }, { x: 10, y: 0, k: 'lamp' }],
      lights: [{ x: 6, y: 3, r: 2.8, c: 'rgba(200,240,190,0.22)' }, { x: 2, y: 5, r: 2.0, c: 'rgba(200,240,190,0.16)' }],
      npcs: [{ k: 'herbalist', x: 6, y: 5, talk: 'herbalist' }]
    });
    R('teahouse', {
      n: '김이 서린 찻집', theme: 'onsen', floorTiles: ['wood', 'stone'], w: 13, h: 10, exitX: 6, rug: true, rugCol: 'rgba(96,52,40,0.68)',
      objs: [
        { x: 3, y: 2, k: 'teatable', label: '차를 청한다', act: 'talk:tealady' },
        { x: 6, y: 2, k: 'cushion', label: '방석에 앉는다', act: 'talk:tealady' },
        { x: 9, y: 2, k: 'harp', label: '작은 하프를 본다', act: 'rest' },
        { x: 1, y: 2, k: 'shelf', label: '찻잎 단지를 본다', act: 'look', note: '단지마다 다른 산의 찻잎이 든 듯하다.' },
        { x: 2, y: 2, k: 'lantern', label: '찻집 등불을 밝힌다', act: 'look', note: '따뜻한 빛이 찻물에 번진다.' },
        { x: 4, y: 2, k: 'teatable', label: '창가 탁자를 본다', act: 'look', note: '밖의 안개가 유리처럼 비친다.' },
        { x: 7, y: 2, k: 'flowpot', label: '탁자 꽃을 본다', act: 'look', note: '계절 꽃 한 송이가 꽂혀 있다.' },
        { x: 10, y: 2, k: 'pottery', label: '찻잔 단지를 본다', act: 'look', note: '손님이 직접 고르는 찻잔이 들어 있다.' },
        { x: 11, y: 2, k: 'cushion', label: '구석 방석을 본다', act: 'look', note: '조용히 앉기 좋은 자리다.' },
        { x: 12, y: 2, k: 'barrel', label: '물통을 살핀다', act: 'look', note: '찻물을 받아 둔 통이다.' }
      ],
      wallDecor: [{ x: 2, y: 0, k: 'reeds' }, { x: 6, y: 0, k: 'banner' }, { x: 11, y: 0, k: 'lamp' }],
      lights: [{ x: 6, y: 3, r: 3.0 }, { x: 2, y: 4, r: 2.2, c: 'rgba(255,220,180,0.2)' }],
      npcs: [{ k: 'tealady', x: 6, y: 5, talk: 'tealady' }]
    });
    R('yuna_house', {
      n: '유나의 집', theme: 'onsen', floorTiles: ['wood', 'stone'], w: 13, h: 10, exitX: 6, rug: true, rugCol: 'rgba(96,44,44,0.72)',
      objs: [
        { x: 2, y: 2, k: 'shelf', label: '약초 단지를 살핀다', act: 'talk:yuna' },
        { x: 3, y: 2, k: 'flowpot', label: '창가 화분을 본다', act: 'talk:yuna' },
        { x: 5, y: 2, k: 'teatable', label: '온천 달걀 바구니를 본다', act: 'talk:yuna' },
        { x: 7, y: 2, k: 'yukata', label: '유카타를 살핀다', act: 'talk:yuna' },
        { x: 9, y: 2, k: 'bed', label: '이불을 개어 준다', act: 'rest' },
        { x: 10, y: 2, k: 'cushion', label: '방석에 앉는다', act: 'rest' },
        { x: 10, y: 4, k: 'lantern', label: '등불을 밝힌다', act: 'talk:yuna' },
        { x: 1, y: 2, k: 'reeds', label: '발을 살핀다', act: 'look', note: '온천 김이 발 사이로 스민다.' },
        { x: 11, y: 2, k: 'pottery', label: '물동이를 본다', act: 'look', note: '손끝이 따뜻해지는 물이다.' },
        { x: 12, y: 2, k: 'shelf', label: '찻잔 선반을 본다', act: 'look', note: '유나가 아끼는 잔이 맨 앞에 있다.' },
        { x: 1, y: 3, k: 'chest', label: '작은 궤짝을 본다', act: 'look', note: '손편지가 가지런히 묶여 있다.' }
      ],
      wallDecor: [{ x: 2, y: 0, k: 'reeds' }, { x: 6, y: 0, k: 'lamp' }, { x: 11, y: 0, k: 'flowpot' }],
      lights: [{ x: 3, y: 3, r: 2.6 }, { x: 9, y: 3, r: 2.6 }],
      npcs: [{ k: 'yuna', x: 5, y: 5, talk: 'yuna' }]
    });

    /* ---------- 황금 사막 ---------- */
    R('bazaar', {
      n: '황금 천막 시장', theme: 'desert', floorTiles: ['sand', 'stone'], w: 15, h: 11, exitX: 7, rug: true, rugCol: 'rgba(120,46,40,0.85)',
      objs: [
        { x: 3, y: 2, k: 'pottery', label: '향신료 단지를 살핀다 (교역소)', act: 'trade' },
        { x: 6, y: 2, k: 'desk', label: '장부를 펼친다 (교역소)', act: 'trade' },
        { x: 9, y: 2, k: 'stall', label: '노점 천을 살핀다', act: 'talk:desert_merchant' },
        { x: 12, y: 3, k: 'door', label: '벨벳 커튼을 걷는다 (승부장)', act: 'den' },
        { x: 1, y: 2, k: 'crates', label: '교역 상자를 연다', act: 'look', note: '모래가 스민 상자다. 먼 길을 왔다.' },
        { x: 2, y: 2, k: 'pottery', label: '향신료 항아리를 본다', act: 'look', note: '뚜껑을 열자 매운 냄새가 훅 끼친다.' },
        { x: 4, y: 2, k: 'cushion', label: '쿠션에 앉는다', act: 'look', note: '천막 안쪽은 볕이 들지 않아 서늘하다.' },
        { x: 7, y: 2, k: 'teatable', label: '대추야자 차를 본다', act: 'look', note: '찻잔이 모래빛으로 반짝인다.' },
        { x: 11, y: 2, k: 'lantern', label: '등잔을 밝힌다', act: 'look', note: '천막 기둥에 매단 등잔이다.' },
        { x: 13, y: 2, k: 'pottery', label: '물 항아리를 본다', act: 'look', note: '물이 절반쯤 남았다.' },
        { x: 14, y: 2, k: 'chest', label: '값진 궤짝을 본다', act: 'look', note: '자물쇠가 이중으로 채워져 있다.' },
        { x: 1, y: 4, k: 'rug', label: '직조 카펫을 살핀다', act: 'look', note: '손으로 짠 무늬가 촘촘하다.' }
      ],
      wallDecor: [{ x: 2, y: 0, k: 'plaque' }, { x: 6, y: 0, k: 'banner' }, { x: 11, y: 0, k: 'candle' }],
      lights: [{ x: 7, y: 3, r: 3.2, c: 'rgba(255,206,140,0.30)' }, { x: 3, y: 5, r: 2.4, c: 'rgba(255,200,130,0.2)' }],
      npcs: [{ k: 'desert_merchant', x: 6, y: 5, talk: 'desert_merchant' }, { k: 'gambler_desert', x: 11, y: 6, talk: 'gambler_desert' }]
    });
    R('desert_inn', {
      n: '카라반 여관', theme: 'desert', floorTiles: ['wood', 'sand'], w: 15, h: 11, exitX: 7, rug: true, rugCol: 'rgba(126,52,40,0.78)',
      objs: [
        { x: 4, y: 2, k: 'teatable', label: '대추야자 차를 청한다', act: 'rest' },
        { x: 7, y: 2, k: 'cushion', label: '쿠션에 앉는다', act: 'talk:desert_merchant' },
        { x: 10, y: 2, k: 'bed', label: '이불을 펴 본다', act: 'rest' },
        { x: 1, y: 2, k: 'pottery', label: '물 항아리를 본다', act: 'look', note: '손을 담그면 금세 시원해진다.' },
        { x: 2, y: 2, k: 'crates', label: '카라반 짐을 본다', act: 'look', note: '먼 길의 낙타 안장이 얹혀 있다.' },
        { x: 3, y: 2, k: 'lantern', label: '등잔을 밝힌다', act: 'look', note: '밤에도 길이 밝게 남아 있다.' },
        { x: 5, y: 2, k: 'cushion', label: '벽 쿠션에 기댄다', act: 'look', note: '기대면 모래 냄새가 난다.' },
        { x: 12, y: 2, k: 'teatable', label: '창가 탁자를 본다', act: 'look', note: '창밖으로 별이 또렷하다.' },
        { x: 13, y: 2, k: 'shelf', label: '여행자 서가를 본다', act: 'look', note: '여행자가 두고 간 책이 몇 권 있다.' },
        { x: 14, y: 2, k: 'chest', label: '보관 궤짝을 본다', act: 'look', note: '주인 없는 짐이 쌓여 있다.' }
      ],
      wallDecor: [{ x: 2, y: 0, k: 'rug' }, { x: 6, y: 0, k: 'banner' }, { x: 11, y: 0, k: 'lamp' }],
      lights: [{ x: 7, y: 3, r: 3.4, c: 'rgba(255,210,150,0.28)' }, { x: 2, y: 5, r: 2.2, c: 'rgba(255,200,130,0.18)' }],
      npcs: [{ k: 'desert_keeper', x: 6, y: 5, talk: 'desert_keeper' }, { k: 'desert_merchant', x: 10, y: 5, talk: 'desert_merchant' }]
    });
    R('desert_oasis', {
      n: '오아시스 물가', theme: 'desert', floorTiles: ['sand', 'stone'], w: 15, h: 11, exitX: 7,
      objs: [
        { x: 4, y: 2, k: 'barrel', label: '물을 길어 올린다 (낚시)', act: 'fish' },
        { x: 7, y: 2, k: 'pottery', label: '물동이를 살핀다', act: 'pantry' },
        { x: 10, y: 2, k: 'teatable', label: '물가에 앉아 쉰다', act: 'rest' },
        { x: 1, y: 2, k: 'palm', label: '야자수를 본다', act: 'look', note: '잎 그늘에 모래가 서늘하다.' },
        { x: 2, y: 2, k: 'reeds', label: '물가 갈대를 본다', act: 'look', note: '갈대 사이로 물고기가 지나간다.' },
        { x: 5, y: 2, k: 'rock', label: '물가 바위를 본다', act: 'look', note: '바위에 물이 스며 반짝인다.' },
        { x: 12, y: 2, k: 'coral', label: '물빛 조각을 본다', act: 'look', note: '오래전 바다였던 때의 흔적이다.' },
        { x: 13, y: 2, k: 'cushion', label: '모래 위 방석에 앉는다', act: 'rest' },
        { x: 14, y: 2, k: 'lantern', label: '물가 등불을 밝힌다', act: 'look', note: '물 위에 불빛이 길게 늘어진다.' },
        { x: 1, y: 3, k: 'pottery', label: '물동이를 나란히 본다', act: 'look', note: '마을 사람들이 쓰는 물동이다.' }
      ],
      wallDecor: [{ x: 2, y: 0, k: 'reeds' }, { x: 7, y: 0, k: 'palm' }, { x: 12, y: 0, k: 'reeds' }],
      lights: [{ x: 7, y: 3, r: 3.6, c: 'rgba(180,240,255,0.26)' }, { x: 3, y: 4, r: 2.2, c: 'rgba(255,210,150,0.16)' }],
      npcs: [{ k: 'desert_traveler', x: 6, y: 5, talk: 'desert_traveler' }]
    });
    R('desert_temple', {
      n: '모래의 신전', theme: 'desert', floorTiles: ['stone', 'sand'], w: 14, h: 10, exitX: 6, rug: true, rugCol: 'rgba(140,54,40,0.8)',
      objs: [
        { x: 4, y: 2, k: 'altar', label: '태양 제단에 절한다', act: 'skybless' },
        { x: 7, y: 2, k: 'statue', label: '모래의 수호상을 본다', act: 'dig' },
        { x: 10, y: 2, k: 'crystal', label: '호박 유물을 살핀다', act: 'talk:desert_keeper' },
        { x: 1, y: 2, k: 'pillar', label: '돌기둥을 살핀다', act: 'look', note: '모래에 반쯤 묻힌 옛 기둥이다.' },
        { x: 12, y: 2, k: 'pillar', label: '돌기둥을 살핀다', act: 'look', note: '기둥에 태양 문양이 새겨져 있다.' },
        { x: 2, y: 2, k: 'lantern', label: '등잔을 밝힌다', act: 'look', note: '모래바람에 불빛이 흔들린다.' },
        { x: 11, y: 2, k: 'pottery', label: '봉헌 단지를 본다', act: 'look', note: '누군가 물과 대추야자를 담아 두었다.' },
        { x: 5, y: 3, k: 'cushion', label: '기도 방석에 앉는다', act: 'rest' },
        { x: 9, y: 3, k: 'cushion', label: '기도 방석에 앉는다', act: 'rest' },
        { x: 13, y: 2, k: 'chest', label: '유물 상자를 본다', act: 'look', note: '발굴한 유물이 천에 싸여 있다.' },
        { x: 1, y: 3, k: 'statue', label: '작은 수호상을 본다', act: 'look', note: '손바닥만 한 수호상이다.' }
      ],
      wallDecor: [{ x: 2, y: 0, k: 'lamp' }, { x: 6, y: 0, k: 'rune' }, { x: 12, y: 0, k: 'lamp' }],
      lights: [{ x: 7, y: 3, r: 3.8, c: 'rgba(255,214,140,0.30)' }, { x: 3, y: 5, r: 2.4, c: 'rgba(255,200,130,0.2)' }],
      npcs: [{ k: 'desert_keeper', x: 6, y: 5, talk: 'desert_keeper' }]
    });
    R('desert_stable', {
      n: '낙타 마구간', theme: 'desert', floorTiles: ['sand', 'stone'], w: 14, h: 10, exitX: 6,
      objs: [
        { x: 3, y: 2, k: 'barrel', label: '물통을 채운다', act: 'rest' },
        { x: 6, y: 2, k: 'chest', label: '카라반 짐을 살핀다', act: 'travel' },
        { x: 9, y: 2, k: 'cushion', label: '안장에 걸터앉는다', act: 'travel' },
        { x: 1, y: 2, k: 'crates', label: '먹이 상자를 연다', act: 'look', note: '마른 풀과 곡물이 섞여 있다.' },
        { x: 2, y: 2, k: 'fence', label: '우리 울타리를 본다', act: 'look', note: '낙타가 목을 길게 빼고 있다.' },
        { x: 5, y: 2, k: 'net', label: '그물 짐을 본다', act: 'look', note: '교역 짐을 묶어 둔 그물이다.' },
        { x: 11, y: 2, k: 'barrel', label: '물통을 살핀다', act: 'look', note: '물이 가득하다. 출발 준비가 됐다.' },
        { x: 12, y: 2, k: 'lantern', label: '마구간 등불을 밝힌다', act: 'look', note: '밤에도 짐을 실을 수 있게 켜 둔다.' },
        { x: 13, y: 2, k: 'crates', label: '교역 짐을 본다', act: 'look', note: '값표가 붙은 상자다.' },
        { x: 13, y: 3, k: 'pottery', label: '물동이를 본다', act: 'look', note: '낙타가 먼저 마실 물이다.' }
      ],
      wallDecor: [{ x: 3, y: 0, k: 'reeds' }, { x: 8, y: 0, k: 'banner' }, { x: 11, y: 0, k: 'reeds' }],
      lights: [{ x: 6, y: 3, r: 3.0 }, { x: 2, y: 5, r: 2.0, c: 'rgba(255,210,160,0.18)' }],
      npcs: [{ k: 'desert_traveler', x: 6, y: 5, talk: 'desert_traveler' }]
    });
    R('zahira_tent', {
      n: '자히라의 천막', theme: 'desert', floorTiles: ['sand', 'stone'], w: 13, h: 10, exitX: 6, rug: true, rugCol: 'rgba(126,44,42,0.85)',
      objs: [
        { x: 2, y: 2, k: 'pottery', label: '도기 항아리를 본다', act: 'talk:zahira' },
        { x: 3, y: 2, k: 'crates', label: '교역 상자를 연다', act: 'talk:zahira' },
        { x: 5, y: 2, k: 'cushion', label: '쿠션에 앉는다', act: 'talk:zahira' },
        { x: 7, y: 2, k: 'teatable', label: '대추야자 차를 나눈다', act: 'talk:zahira' },
        { x: 9, y: 2, k: 'harp', label: '작은 류트를 본다', act: 'talk:zahira' },
        { x: 10, y: 2, k: 'bed', label: '천막 침상에 눕는다', act: 'rest' },
        { x: 10, y: 4, k: 'lantern', label: '등잔을 살핀다', act: 'talk:zahira' },
        { x: 1, y: 2, k: 'lantern', label: '천막 등잔을 밝힌다', act: 'look', note: '천막 안이 붉게 물든다.' },
        { x: 11, y: 2, k: 'rug', label: '작은 융단을 본다', act: 'look', note: '손바느질이 촘촘하다.' },
        { x: 12, y: 2, k: 'pottery', label: '향신료 단지를 본다', act: 'look', note: '뚜껑에 실크 끈이 묶여 있다.' },
        { x: 1, y: 3, k: 'cushion', label: '가장자리 쿠션에 기댄다', act: 'look', note: '모래가 스며든 천이다.' }
      ],
      wallDecor: [{ x: 2, y: 0, k: 'stall' }, { x: 6, y: 0, k: 'pottery' }, { x: 11, y: 0, k: 'rune' }],
      lights: [{ x: 3, y: 3, r: 2.8, c: 'rgba(255,200,130,0.30)' }, { x: 9, y: 3, r: 2.6, c: 'rgba(255,200,130,0.28)' }],
      npcs: [{ k: 'zahira', x: 5, y: 5, talk: 'zahira' }]
    });

    /* ---------- 하늘 마을 ---------- */
    R('sky_temple', {
      n: '별빛 신전', theme: 'sky', floorTiles: ['pearl', 'cloud'], w: 14, h: 10, exitX: 6, rug: true, rugCol: 'rgba(58,62,110,0.7)',
      objs: [
        { x: 4, y: 2, k: 'altar', label: '별빛 제단에 기도한다', act: 'skybless' },
        { x: 7, y: 2, k: 'starglobe', label: '별의 궤도를 돌려 본다', act: 'starwatch' },
        { x: 10, y: 2, k: 'crystal', label: '별빛 수정을 본다', act: 'skybless' },
        { x: 1, y: 2, k: 'starlamp', label: '별등을 밝힌다', act: 'look', note: '별빛이 푸르게 내려앉는다.' },
        { x: 2, y: 2, k: 'crystal', label: '작은 수정을 본다', act: 'look', note: '손을 대면 미지근하다.' },
        { x: 5, y: 2, k: 'lantern', label: '등불을 살핀다', act: 'look', note: '구름 사이로 빛이 번진다.' },
        { x: 12, y: 2, k: 'floatrock', label: '떠 있는 돌을 본다', act: 'look', note: '발밑에서 조금씩 떠 있다.' },
        { x: 13, y: 2, k: 'floatrock', label: '떠 있는 돌을 본다', act: 'look', note: '손을 얹으면 반대로 밀려난다.' },
        { x: 6, y: 3, k: 'cushion', label: '기도 방석에 앉는다', act: 'skybless' },
        { x: 8, y: 3, k: 'cushion', label: '기도 방석에 앉는다', act: 'skybless' },
        { x: 1, y: 3, k: 'shelf', label: '별빛 서가를 본다', act: 'look', note: '별 이름이 적힌 두루마리가 꽂혀 있다.' }
      ],
      wallDecor: [{ x: 2, y: 0, k: 'starlamp' }, { x: 6, y: 0, k: 'rune' }, { x: 11, y: 0, k: 'starlamp' }],
      lights: [{ x: 7, y: 3, r: 4.0, c: 'rgba(190,230,255,0.28)' }, { x: 2, y: 5, r: 2.4, c: 'rgba(190,230,255,0.18)' }],
      motes: { n: 8, c: 'rgba(220,240,255,0.55)' },
      npcs: [{ k: 'sky_stargazer', x: 6, y: 5, talk: 'sky_stargazer' }]
    });
    R('sky_exchange', {
      n: '구름 교역소', theme: 'sky', floorTiles: ['pearl', 'stone'], w: 15, h: 11, exitX: 7,
      objs: [
        { x: 3, y: 2, k: 'desk', label: '교역 장부를 펼친다 (교역소)', act: 'trade' },
        { x: 6, y: 2, k: 'chest', label: '하늘 화물을 살핀다', act: 'trade' },
        { x: 9, y: 2, k: 'crystal', label: '수정 저울을 본다', act: 'trade' },
        { x: 12, y: 2, k: 'airship', label: '정거장 창밖을 본다', act: 'travel' },
        { x: 1, y: 2, k: 'crates', label: '화물 상자를 연다', act: 'look', note: '구름 솜이 상자 사이로 삐져나왔다.' },
        { x: 2, y: 2, k: 'shelf', label: '견본 선반을 본다', act: 'look', note: '다른 마을 물건이 가지런히 놓여 있다.' },
        { x: 7, y: 2, k: 'desk', label: '계약 책상을 본다', act: 'look', note: '서명란만 비어 있는 계약서다.' },
        { x: 11, y: 2, k: 'barrel', label: '하늘 술통을 본다', act: 'look', note: '구름 위에서 익은 술이라 한다.' },
        { x: 13, y: 2, k: 'lantern', label: '정거장 등불을 밝힌다', act: 'look', note: '안개 속에서도 잘 보이는 빛이다.' },
        { x: 14, y: 2, k: 'crystal', label: '수정 구슬을 본다', act: 'look', note: '구름이 흐르는 모습이 비친다.' },
        { x: 1, y: 3, k: 'net', label: '화물 그물을 본다', act: 'look', note: '비행선에 매다는 그물이다.' }
      ],
      wallDecor: [{ x: 2, y: 0, k: 'starlamp' }, { x: 6, y: 0, k: 'airship' }, { x: 12, y: 0, k: 'wheel' }],
      lights: [{ x: 7, y: 3, r: 3.4, c: 'rgba(200,235,255,0.26)' }, { x: 2, y: 5, r: 2.2, c: 'rgba(200,235,255,0.16)' }],
      npcs: [{ k: 'sky_keeper', x: 6, y: 5, talk: 'sky_keeper' }]
    });
    R('sky_inn', {
      n: '구름 여관', theme: 'sky', floorTiles: ['wood', 'pearl'], w: 15, h: 11, exitX: 7, rug: true, rugCol: 'rgba(56,60,104,0.7)',
      objs: [
        { x: 4, y: 2, k: 'bed', label: '구름 이불에 누운다', act: 'rest' },
        { x: 7, y: 2, k: 'teatable', label: '따뜻한 차를 청한다', act: 'rest' },
        { x: 10, y: 2, k: 'harp', label: '하프를 한 번 튕긴다', act: 'rest' },
        { x: 1, y: 2, k: 'starlamp', label: '별등을 밝힌다', act: 'look', note: '방이 은은한 푸른빛이 된다.' },
        { x: 2, y: 2, k: 'shelf', label: '여행자 책장을 본다', act: 'look', note: '누가 읽던 책이 펼쳐져 있다.' },
        { x: 3, y: 2, k: 'cushion', label: '창가 방석에 앉는다', act: 'look', note: '창밖으로 구름이 흐른다.' },
        { x: 5, y: 2, k: 'lantern', label: '작은 등불을 켠다', act: 'look', note: '따뜻한 빛이 이불 위에 내려앉는다.' },
        { x: 12, y: 2, k: 'starglobe', label: '별 지구의를 돌린다', act: 'look', note: '오늘 밤 별자리가 맞춰져 있다.' },
        { x: 13, y: 2, k: 'crystal', label: '수정 장식을 본다', act: 'look', note: '수정 안에서 구름이 천천히 돈다.' },
        { x: 14, y: 2, k: 'flowpot', label: '구름 화분을 본다', act: 'look', note: '구름에서 자란다는 꽃이다.' },
        { x: 1, y: 3, k: 'teatable', label: '구석 탁자를 본다', act: 'look', note: '조용히 차 마시기 좋은 자리다.' }
      ],
      wallDecor: [{ x: 2, y: 0, k: 'starlamp' }, { x: 6, y: 0, k: 'banner' }, { x: 11, y: 0, k: 'plaque' }],
      lights: [{ x: 7, y: 3, r: 3.2 }, { x: 3, y: 5, r: 2.2, c: 'rgba(200,235,255,0.16)' }],
      npcs: [{ k: 'sky_stargazer', x: 6, y: 5, talk: 'sky_stargazer' }]
    });
    R('sky_observatory', {
      n: '별 관측소', theme: 'sky', floorTiles: ['pearl', 'cloud'], w: 14, h: 10, exitX: 6,
      objs: [
        { x: 4, y: 2, k: 'starglobe', label: '별 지도를 돌린다', act: 'starwatch' },
        { x: 7, y: 2, k: 'desk', label: '관측 일지를 적는다', act: 'starwatch' },
        { x: 10, y: 2, k: 'crystal', label: '관측 렌즈를 본다', act: 'starwatch' },
        { x: 1, y: 2, k: 'shelf', label: '관측 일지 서가를 본다', act: 'look', note: '권마다 같은 하늘이 조금 다르게 적혀 있다.' },
        { x: 2, y: 2, k: 'shelf', label: '별자리 두루마리를 본다', act: 'look', note: '별을 잇는 선이 손으로 그려져 있다.' },
        { x: 5, y: 2, k: 'lantern', label: '관측등을 낮춘다', act: 'look', note: '별을 보려고 불빛을 줄였다.' },
        { x: 12, y: 2, k: 'starlamp', label: '별등을 켠다', act: 'look', note: '관측이 끝나면 다시 켜 두는 불이다.' },
        { x: 13, y: 2, k: 'floatrock', label: '뜬 돌을 본다', act: 'look', note: '망원경 받침으로 쓰는 돌이다.' },
        { x: 1, y: 3, k: 'desk', label: '계산 책상을 본다', act: 'look', note: '별의 움직임을 계산한 종이가 쌓여 있다.' },
        { x: 12, y: 3, k: 'chest', label: '렌즈 상자를 연다', act: 'look', note: '여분 렌즈가 천에 싸여 있다.' }
      ],
      wallDecor: [{ x: 2, y: 0, k: 'rug' }, { x: 5, y: 0, k: 'rune' }, { x: 11, y: 0, k: 'starlamp' }],
      lights: [{ x: 7, y: 3, r: 3.8, c: 'rgba(180,220,255,0.28)' }, { x: 2, y: 4, r: 2.2, c: 'rgba(180,220,255,0.16)' }],
      motes: { n: 9, c: 'rgba(220,240,255,0.6)' },
      npcs: [{ k: 'sky_stargazer', x: 6, y: 5, talk: 'sky_stargazer' }]
    });
    R('edel_manor', {
      n: '에델의 수정 살롱', theme: 'sky', floorTiles: ['pearl', 'marble'], w: 15, h: 11, exitX: 7, rug: true, rugCol: 'rgba(48,52,96,0.72)',
      objs: [
        { x: 2, y: 2, k: 'harp', label: '수정 하프를 본다', act: 'talk:edel' },
        { x: 3, y: 2, k: 'cushion', label: '긴 의자에 앉는다', act: 'rest' },
        { x: 5, y: 2, k: 'teatable', label: '살롱 차를 청한다', act: 'talk:edel' },
        { x: 7, y: 2, k: 'crystal', label: '수정 장식을 본다', act: 'talk:edel' },
        { x: 9, y: 2, k: 'starglobe', label: '별 지구의를 돌린다', act: 'talk:edel' },
        { x: 11, y: 2, k: 'shelf', label: '서재를 살핀다', act: 'talk:edel' },
        { x: 12, y: 3, k: 'door', label: '수정 문을 연다 (승부장)', act: 'den' },
        { x: 3, y: 5, k: 'flowpot', label: '수정 화분을 본다', act: 'talk:edel' },
        { x: 1, y: 2, k: 'starlamp', label: '살롱 별등을 밝힌다', act: 'look', note: '수정 벽에 별빛이 부서진다.' },
        { x: 13, y: 2, k: 'floatrock', label: '떠 있는 수정을 본다', act: 'look', note: '천장을 향해 아주 느리게 떠오른다.' },
        { x: 14, y: 2, k: 'crystal', label: '수정 기둥을 본다', act: 'look', note: '손을 대면 은은하게 울린다.' },
        { x: 1, y: 3, k: 'cushion', label: '창가 의자에 앉는다', act: 'look', note: '발밑으로 구름이 지나간다.' }
      ],
      wallDecor: [{ x: 2, y: 0, k: 'starlamp' }, { x: 6, y: 0, k: 'crystal' }, { x: 11, y: 0, k: 'banner' }, { x: 13, y: 0, k: 'starlamp' }],
      lights: [{ x: 4, y: 3, r: 3.0, c: 'rgba(200,235,255,0.26)' }, { x: 10, y: 3, r: 3.4, c: 'rgba(200,235,255,0.26)' }],
      npcs: [{ k: 'edel', x: 5, y: 5, talk: 'edel' }, { k: 'gambler_sky', x: 11, y: 6, talk: 'gambler_sky' }]
    });

    /* ---------- 우리 저택 · 내 방 ---------- */
    R('home', buildMyRoom('home', '내 방'));

    /* ---------- 비밀 산호섬 · 비밀섬 별장 ---------- */
    /* 남국 휴양지 별장 — 내 방과 같은 정통 16비트 타일 룸(그림 배경 없음).
       13×10 · 문은 아래 가운데(6). 양쪽 창으로 노을 바다가 들어오고,
       러그 위 찻상 · 오른쪽 뒤 캐노피 침대 · 왼쪽 창가 벤치에서 노을을 본다.
       문 앞 (5~7, 8)과 문칸 (6, 9)은 비워 둔다. */
    R('island_villa', {
      n: '비밀섬 별장', theme: 'onsen', w: 13, h: 10, exitX: 6, wallY: 2,
      _furnished: 1,                 /* 자동 소품 채우기 금지 — 배치는 아래에서 직접 잡는다 */
      floorTiles: ['wood'], floorPattern: 'plain', planks: true,
      floorTint: 'rgba(206,140,72,0.13)',
      wallCols: ['rgba(126,80,46,0.40)', 'rgba(255,208,152,0.34)'], wallTile: 'wood',
      rug: true, rugCol: 'rgba(192,108,64,0.84)', rugBox: [2, 4.8, 7.5, 3.0],
      windowSky: ['#ffb168', '#ff7a4e'], windowSea: true, curtain: 'rgba(214,120,88,0.55)',
      wallDecor: [{ x: 11, y: 0, k: 'flowpot' }, { x: 6, y: 0, k: 'dishshelf' }],
      lights: [
        { x: 1.4, y: 3.4, r: 4.6, c: 'rgba(255,170,96,0.30)' },
        { x: 9.4, y: 3.4, r: 4.2, c: 'rgba(255,196,120,0.24)' },
        { x: 6, y: 6.4, r: 3.6, c: 'rgba(255,226,170,0.16)' }
      ],
      motes: { n: 14, c: 'rgba(255,240,200,0.5)' },
      objs: [
        { x: 9, y: 2, k: 'bed', label: '🛏️ 캐노피 침대에서 푹 쉬며 낮잠을 잔다 (피로 -34 · 체력 +4)', act: 'villa:rest' },
        { x: 4, y: 6, k: 'teatable', label: '🍵 원목 찻상에서 열대 과일차를 마신다 (피로 -12 · 감수성 +2)', act: 'villa:tea' },
        { x: 7, y: 6, k: 'cushion', label: '러그 방석에 앉아 파도 소리를 듣는다', act: 'look', note: '앉으면 등받이가 없어 저절로 하늘이 보인다.' },
        { x: 1, y: 3, k: 'bench', label: '👑 창가 벤치에 앉아 노을 바다를 보며 왕자를 초대한다', act: 'villa:date' },
        { x: 2, y: 2, k: 'flowpot', label: '야자 화분을 살핀다', act: 'look', note: '잎이 손바닥만 하다. 바닷바람에 조금씩 기울어 있다.' },
        { x: 11, y: 2, k: 'flowpot', label: '부겐빌레아 화분을 살핀다', act: 'look', note: '분홍 꽃이 창가 빛을 받아 더 짙다.' },
        { x: 12, y: 6, k: 'chest', label: '여행 상자를 연다', act: 'look', note: '섬에서만 나는 조개와 마른 꽃이 종이에 싸여 있다.' },
        { x: 11, y: 7, k: 'flowpot', label: '문가 화분을 살핀다', act: 'look', note: '모래가 아직 화분 흙에 섞여 있다.' },
        { x: 11, y: 3, k: 'crates', label: '여행 짐 상자를 살핀다', act: 'look', note: '섬에 두고 갈 물건과 가지고 돌아갈 물건이 반반이다.' },
        { x: 2, y: 7, k: 'flowpot', label: '창가 화분을 살핀다', act: 'look', note: '해 질 무렵에만 피는 꽃이 심겨 있다.' },
        { x: 1, y: 8, k: 'candle', label: '촛불을 밝힌다', act: 'look', note: '해가 지면 이 촛불 하나로 방이 충분하다.' },
        { x: 6, y: 2, k: 'hearth', label: '🍳 화덕에 불을 피워 요리한다', act: 'cookhearth', hearth: 1, plate: 27 },
        { x: 5, y: 2, k: 'prep', label: '🍳 조리대에 재료를 놓고 요리한다', act: 'cookhearth', plate: 20 }
      ],
      npcs: []
    });
  }

  /* ================================================================
     2. 내 방 꾸미기 (하우징)
     ================================================================ */
  var HOME_CAT = {
    wall: { n: '벽지', ico: '🧱' },
    floor: { n: '바닥', ico: '🪵' },
    light: { n: '조명', ico: '💡' },
    fur: { n: '가구', ico: '🛋️' },
    tro: { n: '트로피', ico: '🏆' },
    sou: { n: '기념품', ico: '🎁' }
  };
  var HOME_WALL = {
    warm: { n: '따뜻한 벽지', price: 0, tint: 'rgba(70,46,38,0.50)', swatch: '#6b4436' },
    rose: { n: '장미 벽지', price: 220, tint: 'rgba(86,40,54,0.50)', swatch: '#7a3a4c' },
    blue: { n: '별빛 벽지', price: 260, tint: 'rgba(38,44,86,0.52)', swatch: '#2f3a6e' },
    sand: { n: '사막 벽지', price: 300, tint: 'rgba(92,62,34,0.48)', swatch: '#8a6238' },
    pearl: { n: '진주 벽지', price: 380, tint: 'rgba(52,64,96,0.46)', swatch: '#5c6e96' }
  };
  var HOME_FLOOR = {
    wood: { n: '나무 마루', price: 0, img: 'wood' },
    stone: { n: '돌 바닥', price: 180, img: 'stone' },
    marble: { n: '대리석', price: 320, img: 'marble' },
    pearl: { n: '진주 포장', price: 420, img: 'pearl' },
    sand: { n: '모래 바닥', price: 260, img: 'sand' }
  };
  var HOME_LIGHT = {
    lamp: { n: '촛불 등잔', price: 0, c: 'rgba(255,226,160,0.30)' },
    crystal: { n: '수정 샹들리에', price: 340, c: 'rgba(190,230,255,0.32)' },
    lantern: { n: '별빛 등불', price: 280, c: 'rgba(255,206,150,0.34)' }
  };
  var HOME_ITEMS = {
    bed: { n: '하늘빛 침대', cat: 'fur', price: 260, k: 'bed', req: null },
    wardrobe: { n: '조각 장롱', cat: 'fur', price: 220, k: 'wardrobe', req: null },
    teatable: { n: '찻상', cat: 'fur', price: 160, k: 'teatable', req: null },
    harp: { n: '작은 하프', cat: 'fur', price: 300, k: 'harp', req: null },
    starglobe: { n: '별의 궤도 장치', cat: 'fur', price: 340, k: 'starglobe', req: null },
    cushion: { n: '벨벳 방석', cat: 'fur', price: 140, k: 'cushion', req: null },
    shelf: { n: '책장', cat: 'fur', price: 200, k: 'shelf', req: null },
    flowpot: { n: '화분', cat: 'fur', price: 120, k: 'flowpot', req: null },
    rug: { n: '사막 융단', cat: 'fur', price: 240, k: 'rug', req: null },
    statue: { n: '별빛 석상', cat: 'fur', price: 420, k: 'statue', req: null },
    fountain: { n: '작은 분수', cat: 'fur', price: 520, k: 'fountain', req: null },
    crystal: { n: '수정 장식', cat: 'fur', price: 380, k: 'crystal', req: null },
    tro_queen: { n: '수확제 월계관', cat: 'tro', price: 0, k: 'altar', req: { fest: 1 } },
    tro_union: { n: '승부사 연합 훈장', cat: 'tro', price: 0, k: 'throne', req: { union: 1 } },
    tro_boss: { n: '보스 격파 트로피', cat: 'tro', price: 0, k: 'statue', req: { clear: 1 } },
    sou_shell: { n: '산호 조개', cat: 'sou', price: 0, k: 'pottery', req: { town: 'island' } },
    sou_onsen: { n: '온천 달걀 바구니', cat: 'sou', price: 0, k: 'chest', req: { town: 'onsen' } },
    sou_desert: { n: '호박 원석', cat: 'sou', price: 0, k: 'lamp', req: { town: 'desert' } },
    sou_sky: { n: '별조각', cat: 'sou', price: 0, k: 'starlamp', req: { town: 'sky' } }
  };
  function homeState() {
    var s = S(); if (!s) return { wall: 'warm', floor: 'wood', light: 'lamp', items: [] };
    if (!s.home) s.home = { wall: 'warm', floor: 'wood', light: 'lamp', items: [] };
    if (!s.home.items) s.home.items = [];
    return s.home;
  }
  function itemReqOk(it) {
    if (!it.req) return true;
    var s = S(), v = curVillage() || {};
    if (it.req.fest) return ((s.rivalWins || 0) > 0 || (v.festWin || 0) > 0);
    if (it.req.union) return !!(v.flags && v.flags.unionWin);
    if (it.req.clear) return Object.keys(s.cleared || {}).length > 0;
    if (it.req.town) return !!(v.seenTown && v.seenTown[it.req.town]);
    return true;
  }
  /* ================================================================
     내 방 — 아빠 직업 5종 인테리어
     · 그림 배경은 이미 index.html 에 들어 있는 bg_room_* 5종을 그대로 쓴다
       (귀족·기사단장·대마법사·대상인·떠돌이 용병) — 용량 0KB
     · 그림 안에 이미 그려진 가구는 'ghost' 오브젝트(투명 핫스팟)로 만져 보고,
       비어 있는 자리에는 실제 16비트 소품과 유저가 산 가구를 놓는다
     ================================================================ */
  var JOB_ROOM = {
    /* ---------------- 귀족: 넓고 격식 있는 대칭 응접실 ---------------- */
    noble: {
      w: 14, h: 11, exitX: 7, theme: 'byeolbit', wallY: 3,
      floorTiles: ['marble', 'wood'], floorPattern: 'checker',
      wallCols: ['rgba(84,28,44,0.56)', 'rgba(230,190,140,0.24)'], wallTile: 'wood',
      rug: true, rugCol: 'rgba(150,26,58,0.88)', rugBox: [2, 5.2, 9, 3.2],
      wallDecor: [{ x: 1, y: 0, k: 'banner' }, { x: 4, y: 0, k: 'lamp' }, { x: 7, y: 0, k: 'starlamp' },
        { x: 10, y: 0, k: 'lamp' }, { x: 12, y: 0, k: 'banner' }, { x: 8, y: 0, k: 'dishshelf' }],
      lights: [{ x: 7, y: 5.6, r: 5.6, c: 'rgba(255,220,164,0.26)' }, { x: 2.6, y: 4.2, r: 2.8, c: 'rgba(255,206,150,0.16)' }],
      objs: [
        { x: 2, y: 2, k: 'bed', label: '캐노피 침대에 잠깐 눕는다', act: 'rest' },
        { x: 4, y: 2, k: 'wardrobe', label: '금장 서랍장을 연다', act: 'look', note: '서랍마다 리본이 달려 있다. 어머니가 쓰던 장이다.' },
        { x: 6, y: 2, k: 'harp', label: '하프를 한 곡 퉁긴다', act: 'look', note: '줄이 손끝에서 길게 울린다. 아버지는 이 소리를 듣고 잠이 들었다고 했다.' },
        { x: 9, y: 2, k: 'desk', label: '아버지의 서류를 정리한다', act: 'news' },
        { x: 11, y: 2, k: 'mirror', label: '거울 앞에서 옷매무새를 고른다', act: 'look', note: '금테가 조금 닳았다. 그래도 비추는 얼굴은 또렷하다.' },
        { x: 5, y: 6, k: 'teatable', label: '응접 찻상에서 차를 마신다', act: 'look', note: '찻잔 두 개가 마주 놓여 있다. 손님이 오면 쓸 자리다.' },
        { x: 9, y: 6, k: 'cushion', label: '벨벳 의자에 앉는다', act: 'look', note: '앉으면 허리가 곧게 펴진다.' },
        { x: 12, y: 5, k: 'flowpot', label: '장미 화분을 살핀다', act: 'look', note: '이 방에서 유일하게 손이 가는 식물이다. 물은 집사가 준다.' },
        { x: 2, y: 6, k: 'candle', label: '벽 촛대에 불을 붙인다', act: 'look', note: '촛농이 황금빛이다.' },
        { x: 8, y: 2, k: 'hearth', label: '🍳 화덕에 불을 피워 요리한다', act: 'cookhearth', hearth: 1, plate: 27 },
        { x: 7, y: 2, k: 'prep', label: '🍳 조리대에 재료를 놓고 요리한다', act: 'cookhearth', plate: 20 }
      ],
      /* 슬롯은 출입문(exitX)앞 동선을 비켜 둔다 — 문 바로 앞·옆칸 금지 */
      butler: [11, 8], slots: [[3, 9], [10, 9], [12, 8]]
    },
    /* ---------------- 기사단장: 석조 무가 ---------------- */
    knight: {
      w: 12, h: 10, exitX: 6, theme: 'byeolbit', wallY: 3,
      floorTiles: ['stone', 'marble'], floorPattern: 'checker',
      wallCols: ['rgba(38,44,58,0.62)', 'rgba(150,176,210,0.22)'], wallTile: 'stone',
      rug: true, rugCol: 'rgba(36,52,78,0.82)', rugBox: [1.5, 5.2, 8, 2.6],
      wallDecor: [{ x: 1, y: 0, k: 'banner' }, { x: 3, y: 0, k: 'toolwall' }, { x: 6, y: 0, k: 'banner' },
        { x: 9, y: 0, k: 'lamp' }, { x: 10, y: 0, k: 'banner' }, { x: 7, y: 0, k: 'dishshelf' }],
      lights: [{ x: 6, y: 4.4, r: 5.0, c: 'rgba(206,224,255,0.22)' }, { x: 2.4, y: 4, r: 2.6, c: 'rgba(255,214,150,0.12)' }],
      objs: [
        { x: 2, y: 2, k: 'rack', label: '무구 거치대에서 검을 살핀다', act: 'look', note: '아버지가 처음 쓴 검이다. 손잡이 가죽이 손 모양으로 패어 있다.' },
        { x: 4, y: 2, k: 'crates', label: '철제 상자를 연다', act: 'look', note: '훈련용 붕대와 숫돌이 가지런히 들어 있다.' },
        { x: 6, y: 2, k: 'anvil', label: '작은 모루를 만져 본다', act: 'look', note: '차갑다. 두드린 자리가 오목하다.' },
        { x: 9, y: 2, k: 'bed', label: '단단한 침대에 눕는다', act: 'rest' },
        { x: 8, y: 6, k: 'bench', label: '벤치에 앉아 숨을 고른다', act: 'look', note: '등받이가 없다. 기대지 말고 앉으라는 뜻이다.' },
        { x: 2, y: 6, k: 'ore', label: '광석 더미를 살핀다', act: 'look', note: '무기 수리에 쓸 철광석이 쌓여 있다.' },
        { x: 7, y: 2, k: 'hearth', label: '🍳 화덕에 불을 피워 요리한다', act: 'cookhearth', hearth: 1, plate: 27 },
        { x: 8, y: 2, k: 'prep', label: '🍳 조리대에 재료를 놓고 요리한다', act: 'cookhearth', plate: 20 }
      ],
      butler: [10, 7], slots: [[3, 8], [8, 8]]
    },
    /* ---------------- 대마법사: 별빛 서재 + 바닥 마법진 ---------------- */
    mage: {
      w: 13, h: 11, exitX: 6, theme: 'byeolbit', wallY: 3,
      floorTiles: ['marble', 'stone'], floorPattern: 'plain', floorTint: 'rgba(30,20,58,0.34)',
      wallCols: ['rgba(46,36,92,0.62)', 'rgba(176,160,255,0.20)'], wallTile: 'stone',
      rug: false, decal: 'rune', decalAt: [6.5, 6.6], decalR: 2.15,
      wallDecor: [{ x: 2, y: 0, k: 'starlamp' }, { x: 6, y: 0, k: 'rune' }, { x: 11, y: 0, k: 'starlamp' }, { x: 4, y: 0, k: 'banner' }, { x: 5, y: 0, k: 'dishshelf' }],
      lights: [{ x: 6.5, y: 6.6, r: 6.4, c: 'rgba(178,196,255,0.26)' }, { x: 2.4, y: 3.6, r: 2.8, c: 'rgba(150,120,255,0.18)' }],
      objs: [
        { x: 2, y: 2, k: 'shelf', label: '마법 서가에서 책을 꺼낸다', act: 'look', note: '등뼈에 적힌 글씨가 책마다 다르게 흔들린다.' },
        { x: 6, y: 2, k: 'bed', label: '별빛 침대에 눕는다', act: 'rest' },
        { x: 5, y: 2, k: 'starglobe', label: '별 지구의를 돌린다', act: 'look', note: '오늘 밤 별자리가 맞춰져 있다.' },
        { x: 8, y: 2, k: 'desk', label: '연금술 탁자의 약병을 살핀다', act: 'look', note: '푸른 액체가 밤새 스스로 돌고 있다.' },
        { x: 10, y: 2, k: 'candle', label: '관측용 촛불을 낮춘다', act: 'look', note: '별을 보려고 불빛을 줄였다.' },
        { x: 11, y: 2, k: 'crystal', label: '수정 등잔을 밝힌다', act: 'look', note: '손을 대면 은은하게 울린다.' },
        { x: 1, y: 2, k: 'shelf', label: '아버지의 주문 노트를 펼친다', act: 'look', note: '“빛은 끝까지 따라와 준다. 최소한 그것만은.”' },
        { x: 3, y: 8, k: 'cushion', label: '방석에 앉아 명상한다', act: 'look', note: '앉은 자리 주위로 공기가 조용해진다.' },
        { x: 10, y: 8, k: 'flowpot', label: '별꽃 화분을 살핀다', act: 'look', note: '밤에만 피는 꽃이다.' },
        { x: 4, y: 2, k: 'hearth', label: '🍳 화덕에 불을 피워 요리한다', act: 'cookhearth', hearth: 1, plate: 27 },
        { x: 3, y: 2, k: 'prep', label: '🍳 조리대에 재료를 놓고 요리한다', act: 'cookhearth', plate: 20 }
      ],
      butler: [9, 9], slots: [[4, 9], [8, 9]]
    },
    /* ---------------- 대상인: 교역 저택 + 큰 페르시아 융단 ---------------- */
    merchant: {
      w: 14, h: 11, exitX: 7, theme: 'byeolbit', wallY: 3,
      floorTiles: ['wood', 'marble'], floorPattern: 'checker',
      wallCols: ['rgba(74,48,26,0.58)', 'rgba(232,190,120,0.24)'], wallTile: 'wood',
      rug: true, rugCol: 'rgba(158,74,32,0.90)', rugBox: [1.2, 4.4, 11.4, 3.6],
      wallDecor: [{ x: 1, y: 0, k: 'banner' }, { x: 4, y: 0, k: 'lamp' }, { x: 7, y: 0, k: 'banner' },
        { x: 10, y: 0, k: 'lamp' }, { x: 12, y: 0, k: 'starlamp' }, { x: 8, y: 0, k: 'dishshelf' }],
      lights: [{ x: 4, y: 5.6, r: 5.4, c: 'rgba(255,206,140,0.26)' }, { x: 10.5, y: 5.4, r: 3.6, c: 'rgba(255,226,170,0.18)' }],
      objs: [
        { x: 2, y: 2, k: 'counter', label: '장부대에서 오늘의 장부를 편다', act: 'look', note: '먼 길 다녀온 상인의 기록이 빽빽하다.' },
        { x: 4, y: 2, k: 'desk', label: '교역 장부를 넘긴다', act: 'look', note: '여덟 번 건너간 길이 붉은 실로 표시되어 있다.' },
        { x: 6, y: 2, k: 'chest', label: '보물 상자를 연다', act: 'look', note: '금화가 아니라 표본 동전이 종류별로 들어 있다.' },
        { x: 9, y: 2, k: 'barrel', label: '교역품 통을 살핀다', act: 'look', note: '뚜껑을 열자 향신료 냄새가 훅 끼친다.' },
        { x: 10, y: 2, k: 'crates', label: '짐 상자를 살핀다', act: 'look', note: '항구에서 막 올라온 짐이다.' },
        { x: 11, y: 2, k: 'pottery', label: '향신료 단지를 연다', act: 'look', note: '사막에서 실어 온 천이 단지 사이에 접혀 있다.' },
        { x: 6, y: 6, k: 'teatable', label: '응접 탁자에서 차를 마신다', act: 'look', note: '거래는 대개 이 탁자에서 끝났다.' },
        { x: 3, y: 6, k: 'cushion', label: '카펫 위에 앉아 계산을 맞춰 본다', act: 'look', note: '융단이 두껍다. 숫자가 잘못 세어지지 않는다.' },
        { x: 12, y: 6, k: 'flowpot', label: '거래처에서 온 화분을 살핀다', act: 'look', note: '먼 항구의 흙이 아직 마르지 않았다.' },
        { x: 12, y: 2, k: 'bed', label: '큰 침대에 눕는다', act: 'rest' },
        { x: 7, y: 2, k: 'hearth', label: '🍳 화덕에 불을 피워 요리한다', act: 'cookhearth', hearth: 1, plate: 27 },
        { x: 8, y: 2, k: 'prep', label: '🍳 조리대에 재료를 놓고 요리한다', act: 'cookhearth', plate: 20 }
      ],
      butler: [11, 8], slots: [[4, 9], [9, 9], [12, 8]]
    },
    /* ---------------- 떠돌이 용병: 소박한 오두막 ---------------- */
    drifter: {
      w: 12, h: 9, exitX: 5, theme: 'byeolbit', wallY: 2,
      floorTiles: ['wood'], floorPattern: 'plain', planks: true, floorTint: 'rgba(150,96,46,0.14)',
      wallCols: ['rgba(56,38,24,0.60)', 'rgba(190,150,100,0.20)'], wallTile: 'wood',
      rug: true, rugCol: 'rgba(104,64,36,0.88)', rugBox: [2.2, 4.4, 5.6, 2.6],
      motes: { n: 10, c: 'rgba(255,186,120,0.55)' },
      wallDecor: [{ x: 1, y: 0, k: 'lantern' }, { x: 8, y: 0, k: 'banner' }, { x: 10, y: 0, k: 'lantern' }, { x: 7, y: 0, k: 'dishshelf' }],
      lights: [{ x: 5, y: 3.4, r: 5.6, c: 'rgba(255,178,96,0.30)' }, { x: 2, y: 4, r: 2.6, c: 'rgba(255,196,120,0.16)' }],
      objs: [
        { x: 5, y: 2, k: 'fireplace', label: '벽난로에 장작을 넣는다', act: 'look', note: '장작이 낮게 타고 있다. 겨울이면 이 앞에서 잔다.' },
        { x: 2, y: 2, k: 'bed', label: '나무 침대에 눕는다', act: 'rest' },
        { x: 8, y: 2, k: 'barrel', label: '여행 통을 살핀다', act: 'look', note: '물과 건빵이 반쯤 남았다.' },
        { x: 9, y: 2, k: 'crates', label: '배낭을 내려놓는다', act: 'look', note: '아버지가 꿰맨 자국이 있다. 바늘땀이 반듯하지 않아 더 좋다.' },
        { x: 3, y: 5, k: 'bench', label: '벤치에 앉아 불을 쬔다', act: 'look', note: '얇은 요가 깔려 있다. 그래도 여기 앉으면 하루가 정리된다.' },
        { x: 10, y: 4, k: 'candle', label: '촛불을 밝힌다', act: 'look', note: '초가 얼마 남지 않았다. 아껴 써야 한다.' },
        { x: 7, y: 2, k: 'hearth', label: '🍳 화덕에 불을 피워 요리한다', act: 'cookhearth', hearth: 1, plate: 27 },
        { x: 6, y: 2, k: 'prep', label: '🍳 조리대에 재료를 놓고 요리한다', act: 'cookhearth', plate: 20 }
      ],
      butler: [9, 6], slots: [[2, 6], [7, 6]]
    }
  };
  function jobKey() {
    var o = (S() && S().origin) || 'noble';
    return JOB_ROOM[o] ? o : 'noble';
  }
  var JOB_SHORT = { noble: '귀족', knight: '기사단장', mage: '대마법사', merchant: '대상인', drifter: '떠돌이 용병' };
  function jobRoom() { return JOB_ROOM[jobKey()] || JOB_ROOM.noble; }

  /* ================================================================
     4단계 — 16비트 내 방(통이미지 rv_myroom_bg.webp) 하나로 통합
     · 1152×864 원화를 1728×1296 으로 선명화한 16비트 방 배경을 그대로 깐다.
     · 그림 속 가구(벽난로·캐노피 침대·찻상·소파·화장대·서랍장)에 투명 핫스팟을 맞춘다.
     · 딸·집사 알프레드는 같은 16비트 4방향 시트를 쓰고, 키는 1:1 비율(rvScale 로 확대).
     · rvScale 1.5 — 그림 속 가구 실측 비율에 맞춘 값: 16세 딸 108px(타일 42px×1.72×1.5),
       찻상 46px(0.43배)·벽난로 81px(0.75배)·옷장 115px(1.06배)·캐노피 침대 175px(1.62배)와
       인체 비율이 자연스럽다(2.35배였을 때는 딸 170px로 침대 전체·벽난로 2배의 '거인' 비율).
     ================================================================ */
  var HOME16 = {
    w: 14, h: 11, exitX: 7, theme: 'byeolbit', wallY: 3, bgImg: 'rv_myroom_bg.webp', rvScale: 1.5, noDim: 1, rvFill: 1,
    objs: [
      { x: 5, y: 4, k: 'hearth', label: '🍳 화덕에 불을 피워 요리한다', act: 'cookhearth', hearth: 1, plate: 27 },
      { x: 4, y: 4, k: 'prep', label: '🍳 조리대에 재료를 놓고 요리한다', act: 'cookhearth', plate: 20 },
      { x: 9, y: 4, k: 'bed', label: '캐노피 침대에 잠깐 눕는다', act: 'rest' },
      { x: 12, y: 4, k: 'wardrobe', label: '금장 서랍장을 연다', act: 'look', note: '서랍마다 리본이 달려 있다. 어머니가 쓰던 장이다.' },
      { x: 12, y: 6, k: 'mirror', label: '거울 앞에서 옷매무새를 고른다', act: 'look', note: '금테가 조금 닳았다. 그래도 비추는 얼굴은 또렷하다.' },
      { x: 3, y: 7, k: 'teatable', label: '응접 찻상에서 차를 마신다', act: 'look', note: '찻잔 두 개가 마주 놓여 있다. 손님이 오면 쓸 자리다.' },
      { x: 2, y: 6, k: 'cushion', label: '벨벳 소파에 앉는다', act: 'look', note: '앉으면 허리가 곧게 펴진다.' },
      { x: 4, y: 3, k: 'flowpot', label: '장미 화분을 살핀다', act: 'look', note: '이 방에서 유일하게 손이 가는 식물이다. 물은 집사가 준다.' },
      { x: 6, y: 3, k: 'desk', label: '아버지의 서류를 정리한다', act: 'news' },
      { x: 10, y: 3, k: 'harp', label: '하프를 한 곡 퉁긴다', act: 'look', note: '줄이 손끝에서 길게 울린다. 아버지는 이 소리를 듣고 잠이 들었다고 했다.' }
    ],
    /* 집사는 오른쪽 벽(13열)에서 한 칸 안쪽에 선다 — 기본 카메라에서 몸과 이름표가 모두 화면 안에 보이도록 */
    butler: [10, 8], slots: [[4, 9], [11, 9], [8, 8]]
  };

  /* 내 방 가구 — 직업별 고정 가구 + (방마다 비워 둔 자리에) 내가 들인 가구
     · 출입문 앞 동선(exitX ±1칸, 바닥 맨 아랫줄)은 어떤 가구도 놓지 않는다.
       슬롯이 그 자리로 어긋나 있으면 가까운 안전한 빈 칸으로 비켜 놓는다. */
  function roomSafeTile(J, x, y, occ) {
    function ok(px, py) {
      if (px < 1 || py < (J.wallY || 2) || px > J.w - 2 || py > J.h - 2) return false;
      if (py >= J.h - 2 && Math.abs(px - J.exitX) <= 1) return false;  /* 문 앞 3칸 */
      return !occ[px + ',' + py];
    }
    if (ok(x, y)) return [x, y];
    /* 가까운 칸부터 — 아래(문 쪽)로는 밀지 않고 위·좌·우로만 비켜 둔다 */
    for (var d = 1; d <= J.w + J.h; d++) {
      for (var dy = -d; dy <= d; dy++) {
        var rest = d - Math.abs(dy);
        if (rest === 0) { if (ok(x, y + dy)) return [x, y + dy]; continue; }
        if (ok(x + rest, y + dy)) return [x + rest, y + dy];
        if (ok(x - rest, y + dy)) return [x - rest, y + dy];
      }
    }
    return null;
  }
  function myRoomObjs() {
    var h = homeState(), J = HOME16;
    var out = [];
    var occ = {};
    (J.objs || []).forEach(function (o) {
      var c = { x: o.x, y: o.y, k: o.k, label: o.label, act: o.act };
      if (o.note) c.note = o.note;
      /* 2회차 왕실 계승 특전 — 서랍장에서 여왕의 유품을 꺼내 볼 수 있다 */
      if (o.k === 'wardrobe' && window.RG && RG.hasQueenRelic && RG.hasQueenRelic()) {
        c.label = '👑 서랍장에서 여왕의 유품을 꺼내 본다';
        c.note = '여왕의 유품 · 별빛의 계관 — 2회차 왕실 계승 특전으로 물려받은 장신구. 기본 능력치 +10이 깃들어 있다.';
      }
      /* 주방 화덕·조리대 표시(hearth·plate)는 방을 다시 꾸릴 때도 그대로 옮긴다 */
      if (o.hearth) c.hearth = 1;
      if (o.plate) c.plate = o.plate;
      out.push(c);
      occ[o.x + ',' + o.y] = 1;
    });
    if (J.butler) occ[J.butler[0] + ',' + J.butler[1]] = 1;
    (J.slots || []).forEach(function (sp, i) {
      var it = h.items[i]; if (!it) return;
      var def = HOME_ITEMS[it.id]; if (!def) return;
      var at = roomSafeTile(J, sp[0], sp[1], occ);
      if (!at) return;
      occ[at[0] + ',' + at[1]] = 1;
      out.push({ x: at[0], y: at[1], k: def.k, label: def.n + ' · 손본다', act: 'home:edit', mine: 1 });
    });
    return out;
  }
  function buildMyRoom(id, name) {
    var h = homeState();
    var J = HOME16;
    var r = {
      n: name || '내 방', theme: J.theme || 'byeolbit', w: J.w, h: J.h, exitX: J.exitX,
      bgImg: J.bgImg, rv: 1, rvFill: J.rvFill || 0, rvScale: J.rvScale, noDim: 1,
      floorTiles: ['wood'], floorPattern: 'plain', wallCols: ['rgba(46,34,50,0.5)', 'rgba(190,150,110,0.24)'], wallTile: 'wood',
      wallY: J.wallY || 2, wallDecor: [], lights: [], motes: { n: 12, c: 'rgba(255,244,214,0.5)' },
      objs: myRoomObjs(),
      npcs: [{ k: 'butler', x: J.butler[0], y: J.butler[1], talk: 'butler' }]
    };
    /* 그림 배경 방 — 그림 속 가구가 곧 배치도: 소품은 투명 핫스팟(ghost)만 남긴다 */
    (r.objs || []).forEach(function (o) { o.ghost = 1; o.hide = 1; });
    /* 4단계 — 방 꾸미기로 산 벽지·바닥은 16비트 배경 위에는 덧칠하지 않는다(그림 온전성 유지) */
    return r;
  }
  function refreshMyRoom() {
    var r = RG_IN.rooms.home;
    if (!r) return;
    var fresh = buildMyRoom('home', r.n || '내 방');
    for (var k in fresh) if (k !== 'n') r[k] = fresh[k];
    r._furnished = 1; r._purposeFilled = 1;
    try { RG_IN.refresh(); } catch (e) {}
  }

  /* ---------------- 집사 알프레드 ---------------- */
  function butlerMonthKey() { var s = S(); return s ? (s.age + '-' + s.month) : '0-0'; }
  var DAD_TALK = {
    noble: {
      n: '아버지 · 옛 가문의 이름',
      t: '“선대 마님은 이 저택의 촛불을 직접 끄고 다니셨습니다. 아무도 모르게, 매일 밤. 그분은 이름보다 그 일을 오래 남기고 가셨지요.”<br>“아가씨, 가문은 초상화가 아니라 사람이 기억하는 일로 남습니다. 오늘 무엇을 남기실지, 저는 조용히 지켜보겠습니다.”'
    },
    knight: {
      n: '아버지 · 성문을 지킨 사람',
      t: '“마님께서 처음 기사가 되셨을 때 검을 쥔 손이 떨려 숟가락을 놓치셨다고 합니다. 그래도 매일 성문에 섰지요. 이레 뒤에는 아무도 그 손을 웃지 않았습니다.”<br>“두려움은 없애는 것이 아니라 함께 걷는 것이라고 마님이 말씀하셨습니다. 아가씨도 오늘 그렇게 한 걸음만 내디디시면 됩니다.”'
    },
    mage: {
      n: '아버지 · 별을 읽은 사람',
      t: '“마님의 서재에는 하늘을 옮겨 그린 천장이 있었습니다. 별을 잃지 않으시려고, 스스로 한 장씩 발라 만드신 거였지요.”<br>“어떤 밤에는 실패한 주문 때문에 방이 온통 김이 났습니다. 그래도 다음 날 아침에는 맨 처음부터 다시 외우셨어요. 아가씨가 오늘 무엇을 배우든, 저는 그 ‘다시’를 기억하겠습니다.”'
    },
    merchant: {
      n: '아버지 · 여덟 번 바다를 건넌 사람',
      t: '“마님께서 처음 팔러 가신 물건은 꿀 한 통이었습니다. 절반은 길에서 새어 나갔고, 남은 절반으로 신용을 사셨지요. 그 신용이 지금 이 집을 세우고 있습니다.”<br>“돈은 세는 것이 아니라 믿음을 쌓는 일이라고 하셨습니다. 아가씨가 값을 부를 때, 그 말을 한 번만 떠올려 주십시오.”'
    },
    drifter: {
      n: '아버지 · 끝까지 지킨 약속',
      t: '“마님께 남은 것이 낡은 외투 하나뿐이었을 때도, 마님은 길에서 만난 아이의 몫을 남겨 두셨습니다. 그게 우리 집의 첫 재산입니다.”<br>“아가씨, 가난한 사람이 지킬 수 있는 것은 약속밖에 없습니다. 그래서 저는 그 약속을 제일 무겁게 여깁니다. 오늘 아가씨가 지킨 약속도 그렇게 남을 겁니다.”'
    }
  };
  function openButler() {
    var s = S(); if (!s) return;
    butlerCSS();
    var h = homeState();
    if (!h.teaMonth) h.teaMonth = '';
    var J = jobRoom();
    var key = jobKey();
    var canTea = h.teaMonth !== butlerMonthKey();
    var body = '<div class="but-card"><img src="' + (typeof A === 'function' ? A('butler.webp') : '') + '" alt="집사 알프레드">' +
      '<div><b>집사 · 알프레드</b><span>' + esc(s.name) + ' 아가씨 ' + s.age + '세 · ' + s.month + '월</span>' +
      '<i>저택의 집사 · 알프레드가 맞이합니다</i></div></div>' +
      '<p class="sheet-note">“다녀오셨습니까, 아가씨. 방은 늘 이 자리에서 기다리고 있었습니다.”</p>';
    body += '<div class="but-menu">' +
      '<button class="but-item" data-bt="tea"' + (canTea ? '' : ' disabled') + '><span class="bi">🍵</span><span><b>따뜻한 차 한 잔 부탁해요</b><i>' +
        (canTea ? '피로 -9 · 친밀도 +2 (달에 한 번)' : '이번 달은 이미 차를 마셨습니다') + '</i></span></button>' +
      '<button class="but-item" data-bt="dad"><span class="bi">🕯️</span><span><b>아버지의 이야기를 듣는다</b><i>' + esc((DAD_TALK[key] || DAD_TALK.noble).n) + '</i></span></button>' +
      '<button class="but-item" data-bt="adv"><span class="bi">📜</span><span><b>이달의 조언을 듣는다</b><i>피로·질병·축제·생일·목표를 짚어 드립니다</i></span></button>' +
      '<button class="but-item" data-bt="news"><span class="bi">📰</span><span><b>오늘 아침 신문이 도착했습니다</b><i>별빛 왕도 신문 1면 보기</i></span></button>' +
      '<button class="but-item" data-bt="deco"><span class="bi">📔</span><span><b>방 꾸미기 수첩을 편다</b><i>벽지·바닥·가구를 바꿉니다</i></span></button>' +
      '</div>';
    body += '<button class="go wide" type="button" data-bt="close" style="margin-top:8px">← 방으로 돌아가기</button>';
    RG.openSheet('🎩 집사 알프레드', body);
    var box = document.getElementById('sheetBody');
    if (!box) return;
    box.querySelectorAll('[data-bt]').forEach(function (b) {
      b.onclick = function () {
        var k = b.getAttribute('data-bt');
        try { if (window.RG_AUDIO) RG_AUDIO.sfx('click'); } catch (e0) {}
        if (k === 'close') { try { RG.closeSheet(); } catch (e) {} return; }
        if (k === 'tea') {
          if (h.teaMonth === butlerMonthKey()) return;
          h.teaMonth = butlerMonthKey();
          try { RG.applyFx({ stress: -9 }); } catch (e1) {}
          try { RG.toast('🍵 알프레드가 홍차와 마들렌을 내왔습니다 · 피로 -9'); } catch (e2) {}
          try { RG.save && RG.save(); } catch (e3) {}
          try { RG.openSheet('🍵 차 한 잔', '<p class="sheet-note">알프레드가 은쟁반에 홍차와 마들렌을 올려 왔습니다.</p>' +
            '<p class="sheet-note">“오늘은 조금만 앉아 계십시오, 아가씨. 세상은 잠깐 늦어도 괜찮습니다.”</p>' +
            '<p class="sheet-note"><b>피로 -9</b> · 마음이 조금 가벼워졌습니다</p>' +
            '<button class="go wide" type="button" data-bt2="back">← 방으로 돌아가기</button>'); } catch (e4) {}
          var bb = document.getElementById('sheetBody');
          if (bb) bb.querySelectorAll('[data-bt2]').forEach(function (x) { x.onclick = function () { openButler(); }; });
          return;
        }
        if (k === 'dad') {
          var d = DAD_TALK[key] || DAD_TALK.noble;
          try { if (typeof RG !== 'undefined' && RG.bgmScene) RG.bgmScene('mansion'); else if (window.RG_AUDIO && RG_AUDIO.bgm) RG_AUDIO.bgm('mansion'); } catch (e5) {}
          RG.openSheet('🕯️ ' + d.n, '<div class="but-card"><img src="' + (typeof A === 'function' ? A('butler.webp') : '') + '" alt="">' +
            '<div><b>집사 · 알프레드</b><span>벽난로 앞, 낮은 목소리로</span></div></div>' +
            '<p class="sheet-note" style="line-height:1.85">' + d.t + '</p>' +
            '<button class="go wide" type="button" data-bt2="back">← 방으로 돌아가기</button>');
          var bb2 = document.getElementById('sheetBody');
          if (bb2) bb2.querySelectorAll('[data-bt2]').forEach(function (x) { x.onclick = function () { openButler(); }; });
          return;
        }
        if (k === 'adv') { try { RG.sheetButler && RG.sheetButler(); } catch (e6) {} return; }
        if (k === 'news') { try { RG.closeSheet(); } catch (e7) {} setTimeout(function () { try { RG_NEWS.open(); } catch (e8) {} }, 140); return; }
        if (k === 'deco') { try { RG.closeSheet(); } catch (e7) {} setTimeout(function () { try { RG_IN_EXT['home:edit'](); } catch (e8) {} }, 140); return; }
      };
    });
  }
  /* ---------------- 비밀섬 별장 · 왕자 데이트 ---------------- */
  function openVillaDate() {
    var s = S(); if (!s) return;
    butlerCSS();            /* 시트 카드(.but-card) 서식을 먼저 깔아 둔다 */
    var aff = s.prince || 0;
    if (s.age < 15 || aff < 30) {
      RG.openSheet('👑 왕자를 별장에 초대한다',
        '<p class="sheet-note">아직은 이 초대를 건넬 수 없습니다.</p>' +
        '<p class="sheet-note">15세 이상 · 왕자 친밀도 30 이상이면 함께 별장에 올 수 있습니다</p>' +
        '<p class="sheet-note">현재 ' + s.age + '세 · 친밀도 <b>' + aff + '</b></p>' +
        '<p class="sheet-note">친밀도는 왕성 알현과 광장에서의 대화로 쌓입니다.</p>' +
        '<button class="go wide" type="button" data-vd="close">← 방으로 돌아가기</button>');
      bindVillaDate();
      return;
    }
    var v = curVillage();
    var key = 'vdate' + monthKey();
    var done = !!(v && v.actSlot && v.actSlot[key]);
    var h = '<div class="but-card"><img src="' + A('npc_prince.webp') + '" alt="">' +
      '<div><b>왕자 · 별빛 왕가의 첫째</b><span>해변 노을 · ' + esc(s.name) + ' ' + s.age + '세</span>' +
      '<i>왕자 친밀도 ' + aff + '</i></div></div>' +
      '<p class="sheet-note" style="line-height:1.8">“이런 곳이 있었다니. 지도에도 없는 섬이라, 아버지께는 내가 말해 두지.”<br>' +
      '노을이 백사장을 붉게 물들일 때, 두 사람은 별장 쪽으로 천천히 걸었다.</p>' +
      '<p class="sheet-note">테라스에는 홍차 두 잔이 놓였다. 그의 잔은 아직 식지 않았다.</p>';
    if (done) {
      h += '<p class="sheet-note">이번 달의 별장 초대는 이미 마쳤습니다. 다음 달에 다시 불러 보세요.</p>';
    } else {
      h += '<div class="but-menu">' +
        '<button class="but-item" data-vd="a"><span class="bi">🌊</span><span><b>“그래도 저는 왕국을 맡고 싶어요.”</b><i>기품 +3 · 친밀도 +4</i></span></button>' +
        '<button class="but-item" data-vd="b"><span class="bi">🕯️</span><span><b>“왕자가 아닌 당신은 어떤 사람이에요?”</b><i>매력 +3 · 친밀도 +5</i></span></button>' +
        '<button class="but-item" data-vd="c"><span class="bi">🍃</span><span><b>“오늘은 아무것도 정하지 말아요.”</b><i>감수성 +3 · 피로 -14 · 친밀도 +3</i></span></button>' +
        '</div>';
    }
    h += '<button class="go wide" type="button" data-vd="close" style="margin-top:8px">← 방으로 돌아가기</button>';
    RG.openSheet('👑 별장에서의 노을', h);
    bindVillaDate();
  }
  function bindVillaDate() {
    var box = document.getElementById('sheetBody');
    if (!box) return;
    box.querySelectorAll('[data-vd]').forEach(function (b) {
      b.onclick = function () {
        var k = b.getAttribute('data-vd');
        if (k === 'close') { try { RG.closeSheet(); } catch (e) {} return; }
        var s = S(); if (!s) return;
        var v = curVillage();
        var key = 'vdate' + monthKey();
        if (v && v.actSlot && v.actSlot[key]) return;
        if (v) { v.actSlot = v.actSlot || {}; v.actSlot[key] = 1; }
        var fx = { stress: -8 }, line = '', bump = 3;
        if (k === 'a') { fx = { grace: 3, stress: -8 }; bump = 4; line = '“그렇다면 내가 그 왕관을 반대할 이유가 없군. …그 옆에 내가 서도 되겠지?”'; }
        if (k === 'b') { fx = { charm: 3, stress: -8 }; bump = 5; line = '“그건 아무도 물어본 적이 없어. …내가 아닌 사람으로 보이려면 조금 연습해야겠어.”<br>그가 처음으로 이름만 부르며 웃었다.'; }
        if (k === 'c') { fx = { sense: 3, stress: -14 }; bump = 3; line = '“좋아. 오늘은 왕국도 미래도 잠시 두고, 차가 식는 것만 신경 쓰자.”'; }
        try { RG.applyFx(fx); } catch (e) {}
        s.prince = Math.max(0, Math.min(100, (s.prince || 0) + bump));
        try { RG.save && RG.save(); } catch (e2) {}
        try { RG_ALBUM && RG_ALBUM.add('👑', '별장에서의 노을', '지도에 없는 섬, 남은 차 한 잔, 그가 처음으로 이름만 부르던 목소리.'); } catch (e3) {}
        RG.openSheet('👑 별장에서의 노을',
          '<div class="but-card"><img src="' + A('npc_prince.webp') + '" alt="">' +
          '<div><b>왕자 · 별빛 왕가의 첫째</b><span>해가 바다로 저린 뒤</span><i>왕자 친밀도 ' + s.prince + '</i></div></div>' +
          '<p class="sheet-note" style="line-height:1.85">' + line + '</p>' +
          '<p class="sheet-note">친밀도 +' + bump + ' · ' + (k === 'a' ? '기품 +3' : (k === 'b' ? '매력 +3' : '감수성 +3')) +
          ' · 피로 ' + (k === 'c' ? '-14' : '-8') + '</p>' +
          '<button class="go wide" type="button" data-vd="close">← 방으로 돌아가기</button>');
        bindVillaDate();
      };
    });
  }

  function butlerCSS() {
    if (document.getElementById('butCss')) return;
    var st = document.createElement('style'); st.id = 'butCss';
    st.textContent = '.but-card{display:flex;gap:10px;align-items:center;margin-bottom:8px}' +
      '.but-card img{width:56px;height:68px;object-fit:cover;border-radius:10px;border:1px solid rgba(201,162,83,.4);box-shadow:0 3px 10px rgba(0,0,0,.3)}' +
      '.but-card b{display:block;font-size:14px;color:#f0dfb6}' +
      '.but-card span{display:block;font-size:11.5px;color:#c8b390;margin-top:2px}' +
      '.but-card i{display:block;font-style:normal;font-size:11px;color:#a89272;margin-top:3px}' +
      '.but-menu{display:flex;flex-direction:column;gap:7px}' +
      '.but-item{display:flex;gap:10px;align-items:center;text-align:left;border:1px solid rgba(201,162,83,.32);' +
      'background:linear-gradient(180deg,rgba(40,30,52,.92),rgba(26,18,34,.92));border-radius:12px;padding:9px 11px;color:#f2e6cc;cursor:pointer}' +
      '.but-item:active{transform:translateY(1px)}' +
      '.but-item[disabled]{opacity:.45}' +
      '.but-item .bi{font-size:19px;flex:0 0 auto}' +
      '.but-item b{display:block;font-size:13px}' +
      '.but-item i{display:block;font-style:normal;font-size:11px;color:#b9a480;margin-top:2px}';
    document.head.appendChild(st);
  }

  function openHomeEdit() {
    var h = homeState(), s = S();
    var h_ = '<p class="sheet-note">저택의 내 방입니다. 벽지·바닥·조명과 가구를 바꾸면 방 안 모습이 바로 달라집니다. 트로피와 기념품은 지금까지의 업적으로 열립니다.</p>';
    /* 2회차 왕실 계승 특전 — 여왕의 유품을 내 방에서 확인 */
    if (window.RG && RG.hasQueenRelic && RG.hasQueenRelic()) {
      var _enR = !!(window.RG_I18N && RG_I18N.isEn);
      h_ += '<p class="sheet-note"><b>' + (_enR ? '👑 Queen\'s Keepsake' : '👑 여왕의 유품') + '</b></p>' +
        '<div class="sheet-row"><div class="sheet-ico">👑</div><div class="sheet-tx"><b>' + (_enR ? 'Queen\'s Keepsake · Starry Diadem' : '여왕의 유품 · 별빛의 계관') + '</b>' +
        '<i>' + (_enR ? 'Royal Legacy Bonus · worn · All stats +10' : '2회차 왕실 계승 특전 · 착용 중 · 기본 능력치 +10') + '</i></div>' +
        '<span class="sheet-tag">' + (_enR ? 'Legacy' : '계승 특전') + '</span></div>';
    }
    h_ += '<div class="sheet-row"><div class="sheet-ico">🧱</div><div class="sheet-tx"><b>벽지</b><i>' + esc((HOME_WALL[h.wall] || {}).n || '') + '</i></div><span class="sheet-tag">' + Object.keys(HOME_WALL).length + '종</span></div>' +
      '<div class="sheet-btns">' + Object.keys(HOME_WALL).map(function (k) {
        var w = HOME_WALL[k], on = h.wall === k;
        return '<button class="go' + (on ? '' : ' alt') + '" data-home-wall="' + k + '">' + (on ? '✓ ' : '') + esc(w.n) + (w.price ? ' · ' + w.price + 'G' : ' · 기본') + '</button>';
      }).join('') + '</div>';
    h_ += '<div class="sheet-btns">' + Object.keys(HOME_FLOOR).map(function (k) {
      var f = HOME_FLOOR[k], on = h.floor === k;
      return '<button class="go' + (on ? '' : ' alt') + '" data-home-floor="' + k + '">' + (on ? '✓ ' : '') + esc(f.n) + (f.price ? ' · ' + f.price + 'G' : ' · 기본') + '</button>';
    }).join('') + '</div>';
    h_ += '<div class="sheet-btns">' + Object.keys(HOME_LIGHT).map(function (k) {
      var l = HOME_LIGHT[k], on = h.light === k;
      return '<button class="go' + (on ? '' : ' alt') + '" data-home-light="' + k + '">' + (on ? '✓ ' : '') + esc(l.n) + (l.price ? ' · ' + l.price + 'G' : ' · 기본') + '</button>';
    }).join('') + '</div>';
    h_ += '<p class="sheet-note"><b>가구 · 트로피 · 기념품</b> (배치 ' + h.items.length + '/8)</p>';
    Object.keys(HOME_ITEMS).forEach(function (k) {
      var it = HOME_ITEMS[k], owned = h.items.some(function (x) { return x.id === k; });
      var ok = itemReqOk(it);
      h_ += '<div class="sheet-row"><div class="sheet-ico">' + (HOME_CAT[it.cat] || {}).ico + '</div>' +
        '<div class="sheet-tx"><b>' + esc(it.n) + '</b><i>' + esc((HOME_CAT[it.cat] || {}).n) + (it.price ? ' · ' + it.price + 'G' : ' · 업적 보상') + (ok ? '' : ' · 아직 잠김') + '</i></div>' +
        '<span class="sheet-tag">' + (owned ? '배치됨' : (ok ? '가능' : '잠김')) + '</span>' +
        (owned ? '<button class="go alt" data-home-rm="' + k + '">치우기</button>' :
          '<button class="go" data-home-add="' + k + '"' + (ok ? '' : ' disabled') + '>' + (it.price ? '사서 배치' : '배치') + '</button>') + '</div>';
    });
    h_ += '<p class="sheet-note">방을 나갔다 와도 배치는 저장됩니다. 매입한 별채에서도 같은 가구를 쓸 수 있습니다.</p>';
    RG.openSheet('🏠 내 방 꾸미기', h_);
    var body = $('sheetBody');
    if (!body) return;
    function bind2() {
      body.querySelectorAll('[data-home-wall]').forEach(function (b) {
        b.onclick = function () { setHomeStyle('wall', b.getAttribute('data-home-wall')); openHomeEdit(); };
      });
      body.querySelectorAll('[data-home-floor]').forEach(function (b) {
        b.onclick = function () { setHomeStyle('floor', b.getAttribute('data-home-floor')); openHomeEdit(); };
      });
      body.querySelectorAll('[data-home-light]').forEach(function (b) {
        b.onclick = function () { setHomeStyle('light', b.getAttribute('data-home-light')); openHomeEdit(); };
      });
      body.querySelectorAll('[data-home-add]').forEach(function (b) {
        b.onclick = function () { addHomeItem(b.getAttribute('data-home-add')); openHomeEdit(); };
      });
      body.querySelectorAll('[data-home-rm]').forEach(function (b) {
        b.onclick = function () { removeHomeItem(b.getAttribute('data-home-rm')); openHomeEdit(); };
      });
    }
    bind2();
  }
  function setHomeStyle(kind, key) {
    var s = S(), h = homeState();
    var table = kind === 'wall' ? HOME_WALL : (kind === 'floor' ? HOME_FLOOR : HOME_LIGHT);
    var it = table[key]; if (!it) return;
    if (h[kind] === key) return;
    if (it.price > 0) {
      if ((s.gold || 0) < it.price) { toast('은화가 부족합니다 (' + it.price + 'G)'); return; }
      try { RG.addGold(-it.price); } catch (e) { s.gold -= it.price; }
    }
    h[kind] = key;
    sfx('ok');
    toast('🏠 ' + it.n + '으로 바꿨습니다' + (it.price ? ' (-' + it.price + 'G)' : ''));
    refreshMyRoom();
    try { RG.save && RG.save(); } catch (e) {}
  }
  function addHomeItem(key) {
    var s = S(), h = homeState(), it = HOME_ITEMS[key];
    if (!it) return;
    if (!itemReqOk(it)) { toast('아직 열리지 않은 기념품입니다'); return; }
    if (h.items.length >= 8) { toast('방이 가득 찼습니다. 하나를 치우고 배치하세요'); return; }
    if (h.items.some(function (x) { return x.id === key; })) return;
    if (it.price > 0) {
      if ((s.gold || 0) < it.price) { toast('은화가 부족합니다 (' + it.price + 'G)'); return; }
      try { RG.addGold(-it.price); } catch (e) { s.gold -= it.price; }
    }
    h.items.push({ id: key });
    sfx('ok');
    toast('🛋️ ' + JW(it.n, '을') + ' 방에 들였습니다');
    refreshMyRoom();
    try { RG.save && RG.save(); } catch (e) {}
  }
  function removeHomeItem(key) {
    var h = homeState();
    h.items = h.items.filter(function (x) { return x.id !== key; });
    sfx('click');
    toast('가구를 치웠습니다');
    refreshMyRoom();
    try { RG.save && RG.save(); } catch (e) {}
  }

  /* ================================================================
     3. 특산품 교역 — 다섯 마을 · 달마다 바뀌는 시세 · 월간 매입 한도
     ----------------------------------------------------------------
     · 산지에서만 살 수 있고, 사 온 물건은 다른 마을에서만 값을 받는다.
     · 매입가 = 기준가 × 그 달 그 마을 생산 사정(풍작 0.94 ~ 흉작 1.06)
     · 판매가 = 기준가 × 그 달 그 마을 시세
                (과잉 -10~-5% · 평시 +10~25% · 호황 +30~40% · 대유행 +42~48%)
                + 그 마을이 유난히 찾는 물건 +5% · 외면하는 물건 -6%
     · 한 달에 품목당 2개 · 마을당 3개 · 전부 합쳐 3개까지만 매입 (돈 복사 차단)
     · 짐칸 6칸 (별채를 사면 1칸씩 늘어난다) — 창고에 쌓아 두고 시세를 기다리는 것도 한도 안에서만
     · 같은 달에 같은 마을에서 많이 팔수록 그 값이 조금씩 내려간다 (최대 -20%)
     ================================================================ */
  var GOODS = {
    /* ---- 별빛 왕도 ---- */
    honey: { n: '별빛 꿀', ico: '🍯', base: 110, town: 'byeolbit', like: ['port', 'onsen'], dislike: ['desert'],
      d: '왕도 뒷산의 별꽃에서 딴 꿀. 궁정 과자에 들어간다.' },
    pastry: { n: '왕도 화과자', ico: '🍡', base: 86, town: 'byeolbit', like: ['onsen', 'sky'], dislike: ['port'],
      d: '계절 꽃을 닮게 빚은 과자. 선물 상자로 인기가 좋다.' },
    brocade: { n: '별빛 비단', ico: '🧵', base: 190, town: 'byeolbit', like: ['sky', 'desert'], dislike: ['onsen'],
      d: '밤하늘 실을 섞어 짠 비단. 왕도 밖에서는 구하기 어렵다.' },
    /* ---- 푸른 항구 ---- */
    saltfish: { n: '소금 굴비', ico: '🐟', base: 96, town: 'port', like: ['desert', 'byeolbit'], dislike: ['sky'],
      d: '항구식으로 소금에 절인 굴비. 오래 두고 먹을 수 있다.' },
    pearl: { n: '항구 진주', ico: '🦪', base: 205, town: 'port', like: ['byeolbit', 'sky'], dislike: ['desert'],
      d: '항구 진주조개에서 나온 분홍 진주. 빛을 받으면 속이 돈다.' },
    citrus: { n: '바다 감귤청', ico: '🍊', base: 78, town: 'port', like: ['onsen', 'desert'], dislike: ['byeolbit'],
      d: '항구 감귤을 졸여 만든 청. 찬물에 타 마시면 목이 시원하다.' },
    /* ---- 안개 온천 ---- */
    sulfuregg: { n: '유황 온천달걀', ico: '🥚', base: 72, town: 'onsen', like: ['port', 'byeolbit'], dislike: ['desert'],
      d: '온천수에 익힌 달걀. 반숙이 진리라고들 한다.' },
    herbpill: { n: '산약초 환', ico: '🌿', base: 138, town: 'onsen', like: ['byeolbit', 'desert'], dislike: ['port'],
      d: '산속 약초를 갈아 빚은 환. 피로에 좋다고 소문났다.' },
    misttea: { n: '안개 찻잎', ico: '🍵', base: 162, town: 'onsen', like: ['sky', 'byeolbit'], dislike: [],
      d: '안개 속에서 자란 찻잎. 향이 오래 남는다.' },
    /* ---- 황금 사막 ---- */
    spice: { n: '사막 향신료', ico: '🌶️', base: 104, town: 'desert', like: ['port', 'byeolbit'], dislike: ['sky'],
      d: '여러 향신료를 섞은 봉지. 사막 여관의 필수품이다.' },
    datewine: { n: '대추야자 술', ico: '🍷', base: 132, town: 'desert', like: ['onsen', 'port'], dislike: ['sky'],
      d: '대추야자로 빚은 달콤한 술. 모래 밑에서 익힌다.' },
    sandglass: { n: '모래 유리병', ico: '🏺', base: 186, town: 'desert', like: ['sky', 'byeolbit'], dislike: ['port'],
      d: '모래를 녹여 만든 유리병. 햇빛에 색이 흐른다.' },
    /* ---- 하늘 마을 ---- */
    cloudwool: { n: '구름 솜', ico: '☁️', base: 84, town: 'sky', like: ['onsen', 'desert'], dislike: ['port'],
      d: '구름에서 거둔 솜. 베개 속에 넣으면 꿈이 가볍다 한다.' },
    stardust: { n: '별가루', ico: '✨', base: 218, town: 'sky', like: ['byeolbit', 'desert'], dislike: [],
      d: '별빛 신전에서 모은 가루. 밤에 은은히 빛난다.' },
    orchid: { n: '하늘 난초', ico: '🪻', base: 152, town: 'sky', like: ['byeolbit', 'onsen'], dislike: ['desert'],
      d: '구름 사이에서만 피는 난초. 향이 얇고 길다.' }
  };
  var TOWNS5 = ['byeolbit', 'port', 'onsen', 'desert', 'sky'];
  var TOWN_SHORT = { byeolbit: '별빛 왕도', port: '푸른 항구', onsen: '안개 온천', desert: '황금 사막', sky: '하늘 마을' };
  var TOWN_MARK = { byeolbit: '👑', port: '⛵', onsen: '♨️', desert: '🐪', sky: '🛩️' };
  var TOWN_MINI = { byeolbit: '별빛', port: '항구', onsen: '온천', desert: '사막', sky: '하늘' };
  /* 받침에 맞춰 조사를 고른다 — '푸른 항구는' / '안개 온천은' */
  function josa(word, withB, noB) {
    var w = String(word || ''), c = w.charCodeAt(w.length - 1);
    var has = (c >= 0xAC00 && c <= 0xD7A3) ? ((c - 0xAC00) % 28 !== 0) : true;
    return has ? withB : noB;
  }
  var LIMIT = { perGood: 2, perTown: 3, perMonth: 3 };

  function mkNum() { var s = S() || { age: 10, month: 1 }; return s.age * 12 + s.month; }
  function r01(str) {
    /* FNV-1a — Math.imul 로 32비트 곱을 정확히 접는다(그냥 * 를 쓰면 2^53 을 넘어 하위 비트가 뭉개져
       마을·품목이 늘 같은 시세로 나온다) */
    var h = 2166136261, i;
    for (i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619) >>> 0;
    return ((h >>> 9) % 100000) / 100000;
  }
  /* 그 달 그 마을의 생산 사정 — 매입가 배율 */
  function prodOf(town, good) {
    var r = r01('P|' + town + '|' + good + '|' + mkNum());
    return { f: 0.94 + r * 0.12, k: r < 0.34 ? 'good' : (r > 0.72 ? 'bad' : 'mid') };
  }
  /* 그 달 그 마을 전체의 값 사정 — 그 마을이 이번 달 특산품을 통째로 비싸게/싸게 사는 폭 */
  function townBias(town) { return (r01('T|' + town + '|' + mkNum()) - 0.5) * 0.24; }
  /* 그 달 그 마을의 시세 — 기준가 대비 증감 */
  function marketOf(town, good) {
    var g = GOODS[good];
    if (!g) return { add: 0, k: 'calm' };
    var r = r01('M|' + town + '|' + good + '|' + mkNum());
    var add, k;
    if (r < 0.12) { k = 'glut'; add = -0.10 + (r / 0.12) * 0.05; }              /* -10% ~ -5% */
    else if (r < 0.50) { k = 'calm'; add = 0.10 + ((r - 0.12) / 0.38) * 0.15; }  /* +10% ~ +25% */
    else if (r < 0.90) { k = 'boom'; add = 0.30 + ((r - 0.50) / 0.40) * 0.10; }  /* +30% ~ +40% */
    else { k = 'fever'; add = 0.42 + ((r - 0.90) / 0.10) * 0.06; }              /* +42% ~ +48% */
    if (g.like && g.like.indexOf(town) >= 0) add += 0.05;
    if (g.dislike && g.dislike.indexOf(town) >= 0) add -= 0.06;
    add += townBias(town);
    return { add: add, k: k };
  }
  /* 이 마을이 이번 달 특산품을 대체로 얼마나 비싸게 사는가 (힌트) */
  function townMood(town) {
    var sum = 0, n = 0;
    Object.keys(GOODS).forEach(function (k) {
      if (GOODS[k].town === town) return;
      sum += marketOf(town, k).add; n++;
    });
    return n ? sum / n : 0;
  }
  function moodTag(add) {
    if (add >= 0.34) return { t: '▲▲ 대유행', c: 'hot' };
    if (add >= 0.28) return { t: '▲ 호황', c: 'up' };
    if (add >= 0.21) return { t: '＝ 평시', c: 'flat' };
    return { t: '▼ 과잉', c: 'down' };
  }

  function tradeState() {
    var s = S(); if (!s) return { cargo: {}, trips: 0, profit: 0, bought: {} };
    if (!s.trade) s.trade = {};
    var tr = s.trade;
    if (!tr.cargo) tr.cargo = {};
    if (!tr.cost) tr.cost = {};
    if (typeof tr.trips !== 'number') tr.trips = 0;
    if (typeof tr.profit !== 'number') tr.profit = 0;
    /* 달이 바뀌면 매입·판매 한도를 새로 채운다 */
    var mk = monthKey();
    if (tr.month !== mk) { tr.month = mk; tr.bought = {}; tr.sold = {}; }
    if (!tr.bought) tr.bought = {};
    if (!tr.sold) tr.sold = {};
    /* 예전 시세표의 물건 이름이 바뀌었으면 없는 물건은 버린다 (세이브 호환) */
    Object.keys(tr.cargo).forEach(function (k) { if (!GOODS[k] || !(tr.cargo[k] > 0)) { delete tr.cargo[k]; delete tr.cost[k]; } });
    Object.keys(tr.cost).forEach(function (k) { if (!tr.cargo[k]) delete tr.cost[k]; });
    return tr;
  }
  function cargoMax() {
    var n = 6;
    try { var v = curVillage() || {}; var homes = v.towns || {};
      var owned = Object.keys(homes).filter(function (k) { return homes[k] && homes[k].estate; }).length;
      n += Math.min(5, owned);
    } catch (e) {}
    return n;
  }
  function cargoCount() {
    var c = tradeState().cargo, n = 0;
    Object.keys(c).forEach(function (k) { n += c[k] || 0; });
    return n;
  }
  function boughtTotal(tr) {
    var n = 0;
    Object.keys(tr.bought).forEach(function (k) { if (k.charAt(0) !== '#') n += tr.bought[k] || 0; });
    return n;
  }
  function monthLeftGood(tr, good) { return Math.max(0, LIMIT.perGood - (tr.bought[good] || 0)); }
  function monthLeftTown(tr, town) { return Math.max(0, LIMIT.perTown - (tr.bought['#' + town] || 0)); }
  function monthLeftAll(tr) { return Math.max(0, LIMIT.perMonth - boughtTotal(tr)); }

  function buyPrice(good) {
    var g = GOODS[good]; if (!g) return 0;
    if (g.town !== townId()) return 0;            /* 산지에서만 살 수 있다 */
    return Math.max(1, Math.round(g.base * prodOf(g.town, good).f));
  }
  function sellPrice2(good) {
    var g = GOODS[good]; if (!g) return 0;
    var t = townId();
    if (g.town === t) return Math.round(g.base * 0.55);   /* 산지에서 되팔면 손해 */
    var m = marketOf(t, good);
    var sat = 1 - Math.min(0.20, soldCount(t, good) * 0.02);
    /* 상회가 값을 물건마다 12% 떼고 사들인다 — 왕복 차비와 함께 이문을 얇게 만드는 몫.
       화면에 보이는 값은 수수료를 뺀, 실제로 손에 쥐는 값이다. */
    return Math.max(1, Math.round(g.base * (1 + m.add) * sat * 0.88));
  }
  function soldCount(town, good) {
    var tr = tradeState();
    return tr.sold[town + ':' + good] || 0;
  }
  function addSold(town, good, n) {
    var tr = tradeState();
    var k = town + ':' + good;
    tr.sold[k] = (tr.sold[k] || 0) + (n || 1);
  }
  /* 짐에 든 한 개의 실제 매입 단가 — 값 없이 들어온 물건(이달의 변수)은 기준가를 원가로 친다 */
  function unitCost(tr, good) {
    var q = tr.cargo[good] || 0, c = tr.cost[good] || 0;
    if (!q) return GOODS[good] ? GOODS[good].base : 0;
    if (c > 0) return Math.round(c / q);
    return GOODS[good] ? GOODS[good].base : 0;
  }
  function bestMarket(good) {
    var best = null;
    TOWNS5.forEach(function (t) {
      if (t === townId() || (GOODS[good] && GOODS[good].town === t)) return;
      var p = 0;
      try { p = Math.round(GOODS[good].base * (1 + marketOf(t, good).add)); } catch (e) {}
      if (!best || p > best.p) best = { t: t, p: p };
    });
    return best;
  }

  function openTrade() {
    var s = S(); if (!s) return;
    var tr = tradeState();
    var t = townId(), here = TOWN_SHORT[t] || '이 마을';
    var total = boughtTotal(tr), cargo = cargoCount(), cmax = cargoMax();
    var h = '';

    try { if (window.RG_LIFE && RG_LIFE.marketHtml) h += RG_LIFE.marketHtml(); } catch (eMkt) {}
    h += '<p class="sheet-note">산지에서 사서 <b>다른 마을</b>에서 파는 교역입니다. 값은 달마다 바뀌고, 그 마을이 그 물건을 얼마나 찾는지에 따라 오르내립니다. ' +
      '<br>이번 달 매입 <b>' + total + '/' + LIMIT.perMonth + '개</b> · 짐칸 <b>' + cargo + '/' + cmax + '</b> · 누적 순이익 <b>' + (tr.profit >= 0 ? '+' : '') + num(tr.profit) + 'G</b></p>';

    /* 이번 달 다섯 마을 시세 힌트 */
    h += '<p class="sheet-note"><b>이번 달 다섯 마을 시세</b> · 그 마을이 특산품을 비싸게 사는 달인지 봅니다 (마을 평균이라 품목마다 다릅니다)</p><div class="t3-chips">';
    TOWNS5.forEach(function (k) {
      var add = townMood(k), m = moodTag(add);
      h += '<span class="t3-chip' + (k === t ? ' on' : '') + '" title="' + TOWN_SHORT[k] + '">' +
        '<b>' + TOWN_MARK[k] + ' ' + TOWN_MINI[k] + '</b>' +
        '<i class="' + m.c + '">' + m.t + '</i>' +
        '<u>' + (add >= 0 ? '+' : '') + Math.round(add * 100) + '%</u></span>';
    });
    h += '</div>';

    /* 이 마을 산지 특산품 — 매입 */
    var locals = Object.keys(GOODS).filter(function (k) { return GOODS[k].town === t; });
    h += '<p class="sheet-note"><b>' + here + ' 산지 특산품 — 매입</b> · 품목당 ' + LIMIT.perGood + '개 · 마을당 ' + LIMIT.perTown + '개</p>';
    locals.forEach(function (k) {
      var g = GOODS[k], bp = buyPrice(k), pd = prodOf(t, k);
      var lg = monthLeftGood(tr, k), lt = monthLeftTown(tr, t), la = monthLeftAll(tr);
      var space = cmax - cargo;
      var room = Math.min(lg, lt, la, space);
      var hold = tr.cargo[k] || 0;
      var pdTxt = pd.k === 'good' ? '<span class="t3-d up">풍작 · 싸다</span>' :
        (pd.k === 'bad' ? '<span class="t3-d down">흉작 · 비싸다</span>' : '<span class="t3-d">평년</span>');
      var likeN = (g.like || []).map(function (x) { return TOWN_SHORT[x]; }).join('·');
      var disN = (g.dislike || []).map(function (x) { return TOWN_SHORT[x]; }).join('·');
      var who = (likeN ? likeN + '에서 잘 팔림' : '') +
        (disN ? (likeN ? ' · ' : '') + disN + josa(disN, '은', '는') + ' 외면' : '');
      var leftTxt = room > 0
        ? '남은 매입 품목 ' + lg + ' · 마을 ' + lt + ' · 이달 ' + la + '개'
        : (space <= 0 ? '짐칸이 가득 찼습니다 (' + cmax + '칸)' :
          (la <= 0 ? '이번 달 매입 한도 소진 (' + LIMIT.perMonth + '개)' :
            (lt <= 0 ? '이 마을 한도 소진 (마을당 ' + LIMIT.perTown + '개)' :
              '이 품목 한도 소진 (품목당 ' + LIMIT.perGood + '개)')));
      var b2 = Math.min(2, room);
      h += '<div class="sheet-row t3-row"><div class="sheet-ico">' + g.ico + '</div>' +
        '<div class="sheet-tx"><b>' + esc(g.n) + (hold ? ' <span class="t3-tag">보유 ' + hold + '</span>' : '') + '</b>' +
        '<i>' + esc(g.d) + '</i>' +
        '<i>매입 <span class="t3-n">' + bp + 'G</span> ' + pdTxt + (who ? ' · ' + who : '') + '</i>' +
        '<i>' + leftTxt + '</i></div>' +
        '<button class="go" data-tr-buy="' + k + '" data-n="1"' + (room <= 0 || s.gold < bp ? ' disabled' : '') + '>1개</button>' +
        '<button class="go alt" data-tr-buy="' + k + '" data-n="' + Math.max(1, b2) + '"' + (room < 2 || s.gold < bp * 2 ? ' disabled' : '') + '>' + Math.max(2, b2) + '개</button></div>';
    });

    /* 짐칸 — 이 마을에서 파는 값 */
    h += '<p class="sheet-note"><b>내 짐칸 — ' + here + '에서 파는 값</b></p>';
    var keys = Object.keys(tr.cargo).filter(function (k) { return tr.cargo[k] > 0 && GOODS[k]; });
    if (!keys.length) {
      h += '<p class="sheet-note">짐칸이 비어 있습니다. 다른 마을 산지에 가서 특산품을 사 두세요.</p>';
    }
    keys.forEach(function (k) {
      var g = GOODS[k], q = tr.cargo[k], unit = unitCost(tr, k);
      var same = g.town === t;
      var sp = sellPrice2(k);
      var delta = sp - unit, dcls = delta > 0 ? 'up' : (delta < 0 ? 'down' : 'flat');
      var arrow = delta > 0 ? '▲ +' + delta : (delta < 0 ? '▼ ' + delta : '＝ 0');
      var allTxt = (delta * q >= 0 ? '+' : '') + (delta * q);
      h += '<div class="sheet-row t3-row"><div class="sheet-ico">' + g.ico + '</div>' +
        '<div class="sheet-tx"><b>' + esc(g.n) + ' ×' + q + '</b>' +
        '<i>매입 <span class="t3-n">' + unit + 'G</span> · ' +
        (same ? '여기가 산지라 값을 쳐주지 않습니다' : '여기 판매 <span class="t3-n">' + sp + 'G</span>') + '</i>' +
        (same ? '' : '<i><span class="t3-d ' + dcls + '">' + arrow + 'G</span> 한 개 · 전부 <span class="t3-n">' + allTxt + 'G</span></i>') + '</div>' +
        (same ? '' : '<button class="go" data-tr-sell="' + k + '" data-n="1">' + (q > 1 ? '1개' : '팔기') + '</button>' +
          (q > 1 ? '<button class="go alt" data-tr-sell="' + k + '">전부</button>' : '')) + '</div>';
    });

    h += '<p class="sheet-note">· 표시된 값은 상회 수수료를 뺀 실제로 받는 값입니다. · 마차·비행선 삯은 한 달에 한 번만 냅니다(12~20G). · 같은 달에 같은 마을에서 많이 팔수록 그 값이 조금씩 내려갑니다. · 짐칸은 별채를 사면 1칸씩 늘어납니다.</p>' +
      '<div class="sheet-btns"><button class="go alt" data-tr-close="1">닫기</button></div>';

    RG.openSheet('⚖️ 교역 시세판 · ' + here, h);
    var body = $('sheetBody'); if (!body) return;
    function rerender() {
      var sc = body.scrollTop || 0;
      openTrade();
      var b2 = $('sheetBody'); if (b2) b2.scrollTop = sc;
    }
    body.querySelectorAll('[data-tr-buy]').forEach(function (b) {
      b.onclick = function () { tradeBuy(b.getAttribute('data-tr-buy'), parseInt(b.getAttribute('data-n'), 10) || 1); rerender(); };
    });
    body.querySelectorAll('[data-tr-sell]').forEach(function (b) {
      b.onclick = function () {
        var n = b.getAttribute('data-n');
        tradeSell(b.getAttribute('data-tr-sell'), n ? parseInt(n, 10) : 0);
        rerender();
      };
    });
    body.querySelectorAll('[data-tr-close]').forEach(function (b) {
      b.onclick = function () { try { RG.closeSheet(); } catch (e) {} };
    });
  }
  function tradeBuy(good, n) {
    var s = S(), tr = tradeState(), g = GOODS[good];
    if (!s || !g) return;
    var t = townId();
    if (g.town !== t) { toast('이 물건의 산지는 ' + TOWN_SHORT[g.town] + '입니다'); return; }
    var lg = monthLeftGood(tr, good), lt = monthLeftTown(tr, t), la = monthLeftAll(tr);
    var space = cargoMax() - cargoCount();
    var room = Math.min(lg, lt, la, space);
    if (room <= 0) {
      toast(space <= 0 ? '짐칸이 가득 찼습니다 (' + cargoMax() + '칸)' :
        (la <= 0 ? '이번 달 매입 한도를 다 썼습니다 (' + LIMIT.perMonth + '개)' :
          (lt <= 0 ? '이 마을 매입 한도를 다 썼습니다 (마을당 ' + LIMIT.perTown + '개)' :
            '이 품목은 이번 달 한도까지 샀습니다 (품목당 ' + LIMIT.perGood + '개)')));
      return;
    }
    var want = Math.max(1, n || 1), take = Math.min(want, room);
    var bp = buyPrice(good), cost = 0, i;
    if ((s.gold || 0) < bp) { toast('은화가 부족합니다 (' + bp + 'G)'); return; }
    while (take > 0 && (s.gold || 0) < bp * take) take--;
    if (take <= 0) { toast('은화가 부족합니다 (' + bp + 'G)'); return; }
    for (i = 0; i < take; i++) cost += bp;
    try { RG.addGold(-cost); } catch (e) { s.gold -= cost; }
    tr.cargo[good] = (tr.cargo[good] || 0) + take;
    tr.cost[good] = (tr.cost[good] || 0) + cost;
    tr.bought[good] = (tr.bought[good] || 0) + take;
    tr.bought['#' + t] = (tr.bought['#' + t] || 0) + take;
    sfx('coin');
    toast('🧺 ' + g.n + ' ' + take + '개 매입 · -' + cost + 'G' + (take < want ? ' (한도 ' + room + '개)' : ''));
    try { RG.save && RG.save(); } catch (e) {}
  }
  function tradeSell(good, n) {
    var tr = tradeState(), g = GOODS[good];
    if (!g || !tr.cargo[good]) { toast('팔 물건이 없습니다'); return; }
    var t = townId();
    if (g.town === t) { toast('산지에서는 이 물건을 값을 쳐주지 않습니다. 다른 마을에서 파세요'); return; }
    var q = tr.cargo[good];
    if (!n || n > q) n = q;
    var unit = unitCost(tr, good), gain = 0, i;
    for (i = 0; i < n; i++) { gain += sellPrice2(good); addSold(t, good, 1); }
    var costShare = unit * n, net = gain - costShare;
    tr.cargo[good] = q - n;
    if (!tr.cargo[good]) { delete tr.cargo[good]; delete tr.cost[good]; }
    else tr.cost[good] = Math.max(0, (tr.cost[good] || 0) - costShare);
    tr.profit += net;
    tr.trips += 1;
    try { RG.addGold(gain); } catch (e) { S().gold += gain; }
    sfx(net >= 0 ? 'fanfare' : 'click');
    toast('⚖️ ' + g.n + ' ' + n + '개 판매 · +' + gain + 'G · 순이익 ' + (net >= 0 ? '+' : '') + net + 'G');
    try { RG.save && RG.save(); } catch (e) {}
  }

  /* ================================================================
     4. 확장 액션 (실내 → 시스템)
     ================================================================ */
  window.RG_IN_EXT = {
    trade: openTrade,
    den: function () { try { RG_VILLAGE.openDen(townId()); } catch (e) {} },
    /* 화덕 앞에서 요리 — 지금 들어와 있는 방(내 방·별장)에서 그대로 요리 목록을 연다 */
    cookhearth: function () { try { if (window.RG_LIFE && RG_LIFE.cookSheet) RG_LIFE.cookSheet(); } catch (e) {} },
    'home:edit': openHomeEdit,
    'home:deco': openHomeEdit,
    news: function () { try { RG_NEWS && RG_NEWS.open(); } catch (e) {} },
    butler: openButler,
    'villa:rest': function () {
      var s = S(); if (!s) return;
      var v = curVillage();
      var key = 'villa' + monthKey();
      var done = !!(v && v.actSlot && v.actSlot[key]);
      if (v) { v.actSlot = v.actSlot || {}; v.actSlot[key] = 1; }
      var fxx = done ? { stress: -8, hp: 1 } : { stress: -34, hp: 4 };
      var en = false; try { en = !!(window.RG_I18N && RG_I18N.isEn); } catch (e) { en = false; }
      var msg = en ? (done ? '🏝️ Fell asleep to the waves · Fatigue -8 (already fully rested this month)'
        : '🏝️ Fell asleep to the waves · Fatigue -34 · Stamina +4')
        : (done ? '🏝️ 파도 소리에 잠이 들었다 · 피로 -8 (이번 달 푹 쉬기는 이미 받았습니다)'
          : '🏝️ 파도 소리에 잠이 들었다 · 피로 -34 · 체력 +4');
      /* 침대까지 걸어가 눕는 잠 모션 — 여관·내 방과 같은 연출(Zzz·암전·파도 소리) */
      var ok = false;
      try {
        ok = !!(window.RG_IN && RG_IN.sleepInBed && RG_IN.sleepInBed({
          name: en ? 'Secret Island Villa' : '비밀섬 별장', fx: fxx, wave: true, quiet: true,
          walkToast: en ? '🛏️ Lying down on the canopy bed' : '🛏️ 캐노피 침대에 눕습니다',
          line: en ? (done ? 'I closed my eyes for a moment. The waves sound lovely.' : 'The waves followed me under the blanket. Let me rest here today.')
            : (done ? '잠깐 눈을 붙였다. 파도 소리가 좋다.' : '파도 소리가 이불 속까지 들어왔다. 오늘은 여기서 푹 쉬자.'),
          toast: msg,
          onDone: function () {
            try { RG.ALBUM && RG_ALBUM.add('🛏️', en ? 'A nap at the secret island villa' : '비밀섬 별장의 낮잠', en ? 'I napped with the window open. The waves reached my feet.' : '창문을 열어 둔 채 낮잠을 잤다. 파도가 방 안까지 들어와 발끝을 적셨다.'); } catch (e2) {}
            try { RG.save && RG.save(); } catch (e3) {}
          }
        }));
      } catch (eR) { ok = false; }
      if (!ok) { try { RG.applyFx(fxx); } catch (e) {} toast(msg); }
    },
    'villa:tea': function () {
      var s = S(); if (!s) return;
      var v = curVillage();
      var key = 'villatea' + monthKey();
      if (v && v.actSlot && v.actSlot[key]) { toast('이번 달은 이미 차를 마셨습니다'); return; }
      if (v) { v.actSlot = v.actSlot || {}; v.actSlot[key] = 1; }
      try { RG.applyFx({ stress: -12, sense: 2, moral: 1 }); } catch (e) {}
      toast('🍵 열대 과일차 · 피로 -12 · 감수성 +2');
      try { RG.save && RG.save(); } catch (e3) {}
    },
    'villa:date': function () { openVillaDate(); },
    rest: function () {
      var v = curVillage();
      var key = 'rest' + monthKey() + townId();
      var done = !!(v && v.actSlot && v.actSlot[key]);
      if (v) { v.actSlot = v.actSlot || {}; v.actSlot[key] = 1; }
      var fxx = done ? { stress: -6, hp: 1 } : { stress: -14, hp: 2 };
      var en = false; try { en = !!(window.RG_I18N && RG_I18N.isEn); } catch (e) { en = false; }
      var msg = en ? (done ? '🛏️ Dozed off for a moment · Fatigue -6' : '🛏️ Rested for a while · Fatigue -14 · Stamina +2')
        : (done ? '🛏️ 잠깐 눈을 붙였다 · 피로 -6' : '🛏️ 잠시 쉬었습니다 · 피로 -14 · 체력 +2');
      var ok = false;
      try {
        ok = !!(window.RG_IN && RG_IN.sleepInBed && RG_IN.sleepInBed({
          name: en ? 'My Room' : '내 방', fx: fxx, quiet: true,
          walkToast: en ? '🛏️ Lying down on the bed' : '🛏️ 침대에 눕습니다',
          line: en ? 'I lay down for a moment and fell asleep. The blanket smells familiar.' : '잠깐 누웠는데 그대로 잠들었다. 이불 냄새가 익숙하다.',
          toast: msg
        }));
      } catch (eR) { ok = false; }
      if (!ok) { try { RG.applyFx(fxx); } catch (e) {} toast(msg); }
    },
    fish: function () { try { RG_LIFE.fish(townId() === 'desert' ? 'oasis' : (townId() === 'sky' ? 'sky' : (townId() === 'port' ? 'port' : 'byeolbit'))); } catch (e) {} },
    pantry: function () { try { RG_LIFE.pantry(); } catch (e) {} },
    bath: function () { try { RG_LIFE.bath(); } catch (e) {} },
    garden: function () { try { RG_LIFE.garden('local'); } catch (e) {} },
    travel: function () { try { RG_TOWN.travel(); } catch (e) {} },
    skybless: function () { try { RG_TOWN.action('skybless'); } catch (e) {} },
    starwatch: function () { try { RG_TOWN.action('starwatch'); } catch (e) {} }
  };
  function roomAct(a) {
    if (window.RG_IN_EXT && typeof RG_IN_EXT[a] === 'function') { RG_IN_EXT[a](); return; }
  }

  /* ================================================================
     5. 새 마을 인물 대화
     ================================================================ */
  function registerTalks() {
    if (!window.RG_TALK || !RG_TALK.TOWN) return;
    var TOWN = RG_TALK.TOWN;
    var defs = {
      zahira: { n: '자히라', ico: '🌴', face: 'zahira', rival: 'zahira', lines: [
        { when: function (c) { return c.aff >= 60; }, t: '“너랑 있으면 사막이 좁아. …좋은 뜻이야.”' },
        { when: function (c) { return c.band === 'child'; }, t: '“이 모래밭에서 제일 빠른 건 나야. 낙타보다도?”' },
        { t: '“물을 아껴 쓰는 법은 사막이 가르쳐 줬어. 사람도 그렇더라.”' }],
        choices: [
          { k: 'well', label: '오아시스 이야기를 듣는다', rep: '“이 우물은 우리 할머니의 할머니 때도 있었다고 해. 누가 파서 지금까지 마르지 않는지는 아무도 몰라.”', fx: { sense: 1 }, aff: 2 },
          { k: 'dice', label: '주사위 놀이를 제안한다', rep: '“좋아. 대신 이기면 내 천막에서 대추야자 차를 마셔야 해.”', aff: 3 },
          { k: 'rival', label: '수확제 이야기를 꺼낸다', rep: '“무대는 별로야. 모래 위에서 겨루는 게 진짜지.”', aff: 1 },
          { k: 'story', label: '자히라의 이야기를 더 듣는다', rep: '' }] },
      edel: { n: '에델', ico: '💎', face: 'edel', rival: 'edel', lines: [
        { when: function (c) { return c.aff >= 60; }, t: '“구름 위에선 소리가 없어. 그래서 네 목소리가 더 또렷해.”' },
        { when: function (c) { return c.season === '겨울'; }, t: '“겨울 하늘은 별이 가까워. 손을 뻗으면 닿을 것 같지.”' },
        { t: '“이 마을 사람들은 발밑을 잊고 살아. 그래서 다정해.”' }],
        choices: [
          { k: 'star', label: '별자리를 가르쳐 달라 한다', rep: '“저 별은 ‘돌아오는 길’이라고 불러. 길을 잃은 사람이 이 별을 보면 집으로 간대.”', fx: { int: 1 }, aff: 2 },
          { k: 'harp', label: '하프를 한 곡 청한다', rep: '“한 곡만. …박수는 안 해도 돼. 대신 다음에 또 들으러 와.”', fx: { art: 1 }, aff: 3 },
          { k: 'rival', label: '수확제 이야기를 꺼낸다', rep: '“무대에서 만나면, 그때는 양보하지 않을게.”', aff: 1 },
          { k: 'story', label: '에델의 이야기를 더 듣는다', rep: '' }] },
      gambler_port: { n: '늙은 선원 도일', ico: '⚓', face: 'gambler_port', lines: [
        { t: '“바다는 거짓말을 안 해. 사람만 하지.”' }],
        choices: [
          { k: 'sea', label: '바다 이야기를 듣는다', rep: '“폭풍우 치던 밤, 배가 뒤집히기 직전에 돛을 끊었어. 그 뒤로 난 카드도 끊는 법을 배웠지.”', fx: { sense: 1 }, aff: 2 },
          { k: 'den', label: '선실 승부장에 대해 묻는다', rep: '“선술집 뒷문으로 내려가. 뱃전 소리가 들리면 네가 제대로 온 거야.”', aff: 1 }] },
      gambler_onsen: { n: '다락 노인 무라', ico: '♨️', face: 'gambler_onsen', lines: [
        { t: '“카드는 김처럼 흐른다. 잡으려 하면 사라지지.”' }],
        choices: [
          { k: 'tea', label: '차를 나눈다', rep: '“이 다락은 원래 약초를 말리던 곳이야. 지금은 사람 마음을 말리지.”', fx: { stress: -6 }, aff: 2 },
          { k: 'den', label: '다락 승부방에 대해 묻는다', rep: '“료칸 2층, 왼쪽 계단. 문은 잠겨 있지 않네. 다만 들어가면 말은 아껴야 해.”', aff: 1 }] },
      gambler_desert: { n: '라시드', ico: '🐪', face: 'gambler_desert', lines: [
        { t: '“주사위는 정직해. 굴리는 손이 문제지.”' }],
        choices: [
          { k: 'story', label: '천막 이야기를 듣는다', rep: '“이 천막은 다섯 가문이 같이 세웠어. 그래서 여기선 아무도 혼자 이기지 못하지.”', fx: { sense: 1 }, aff: 2 },
          { k: 'den', label: '벨벳 라운지에 대해 묻는다', rep: '“천막 시장 안쪽, 붉은 커튼. 들어갈 땐 웃고, 나올 땐 조용히.”', aff: 1 }] },
      gambler_sky: { n: '세베르', ico: '💠', face: 'gambler_sky', lines: [
        { t: '“나는 이기는 법보다, 언제 그만둘지를 먼저 배웠습니다.”' }],
        choices: [
          { k: 'star', label: '하늘 이야기를 듣는다', rep: '“이 섬들은 별의 인력으로 떠 있습니다. 카드도 인력이 있어요. 서로 당기니까 판이 되는 거죠.”', fx: { int: 1 }, aff: 2 },
          { k: 'den', label: '수정 살롱에 대해 묻는다', rep: '“에델의 살롱 안쪽, 수정 문. 여기선 칩 대신 이름을 걸기도 합니다.”', aff: 1 }] },
      desert_merchant: { n: '향신료 상인', ico: '🧺', face: 'desert_merchant', lines: [
        { when: function (c) { return c.aff >= 40; }, t: '“향신료는 무게보다 향이 비싸. 사람도 그렇지.”' },
        { t: '“천막 시장엔 안 들어온 물건이 없어. 없는 건 값이 없을 뿐이지.”' }],
        choices: [
          { k: 'trade', label: '교역소 장부를 펼친다', rep: '“산지에서 사서 먼 곳에서 팔아. 이 마을 대추야자면 하늘에서 두 배야.”', fx: { int: 1 }, aff: 2 },
          { k: 'price', label: '값을 깎아 달라 한다', rep: '“하하, 깎는 것보다 사 가는 게 이득일 텐데?”', fx: { charm: 1 }, aff: 1 }] },
      desert_keeper: { n: '유적지기', ico: '🌞', face: 'desert_keeper', lines: [
        { when: function (c) { return c.season === '여름'; }, t: '“여름엔 모래가 신전을 삼켜. 겨울엔 다시 토해 내지.”' },
        { t: '“신전 아래엔 아직 캐지 않은 방이 있어. 호박 원석이 나오는 곳도.”' }],
        choices: [
          { k: 'dig', label: '유물 캐는 법을 배운다', rep: '“모래를 손으로 밀지 마. 발로 훑어. 돌이 먼저 말을 걸어 온다.”', fx: { sense: 1 }, aff: 2 },
          { k: 'sun', label: '태양 신앙을 묻는다', rep: '“해는 매일 같은 자리에서 뜨지 않아. 그래서 우리는 매일 기도하지.”', fx: { faith: 1 }, aff: 1 }] },
      desert_kid: { n: '사막 아이', ico: '💬', img: 'npc_kid', lines: [{ t: '“낙타 타 봤어? 나는 아직 못 타 봤어. 키가 안 커서.”' }],
        choices: [{ k: 'play', label: '같이 놀아 준다', rep: '“네 웃음소리, 우리 마을 사람 같아!”', fx: { stress: -5 }, aff: 2 }] },
      desert_traveler: { n: '카라반 여행자', ico: '💬', img: 'npc_traveler', lines: [{ t: '“사막은 조용해. 그래서 생각이 시끄러워지는 곳이지.”' }],
        choices: [{ k: 'road', label: '길을 묻는다', rep: '“북쪽으로 반나절, 별이 세 개 모인 곳에서 오른쪽. 그게 전부야.”', aff: 1 }] },
      sky_keeper: { n: '정거장지기', ico: '🛩️', face: 'sky_keeper', lines: [
        { when: function (c) { return c.aff >= 40; }, t: '“비행선은 거짓말을 못 해. 바람이 안 좋으면 안 뜨니까.”' },
        { t: '“이 정거장에서 다섯 마을이 다 이어져. 하루 두 번씩.”' }],
        choices: [
          { k: 'travel', label: '다른 마을로 가는 법을 묻는다', rep: '“삯은 하루 한 번. 오늘 이미 냈다면 그냥 타.”', aff: 1 },
          { k: 'sky', label: '구름 위 생활을 묻는다', rep: '“처음엔 다들 발밑을 봐. 일주일이면 하늘을 봐. 그게 이 마을 사람이 되는 거야.”', fx: { sense: 1 }, aff: 2 }] },
      sky_stargazer: { n: '별지기', ico: '🔭', face: 'sky_stargazer', lines: [
        { when: function (c) { return c.season === '겨울'; }, t: '“겨울 별은 차갑고 선명해. 오늘은 특히.”' },
        { t: '“관측 일지가 벌써 열세 권이야. 대부분 같은 하늘인데, 매일 다르게 보여.”' }],
        choices: [
          { k: 'watch', label: '함께 별을 본다', rep: '“저기, 오늘 처음 보이는 별이야. 이름을 붙여 줄래?”', fx: { sense: 2, stress: -6 }, aff: 2 },
          { k: 'chart', label: '별 지도를 본다', rep: '“이 선은 길이 아니라 시간이야. 별이 움직인 자리를 이어 놓은 거지.”', fx: { int: 1 }, aff: 1 }] },
      sky_kid: { n: '구름 아이', ico: '💬', img: 'npc_kid', lines: [{ t: '“구름은 만지면 물이 돼! 진짜야!”' }],
        choices: [{ k: 'play', label: '같이 구름을 쫓는다', rep: '“잡았다! …아, 없어졌다.”', fx: { stress: -5 }, aff: 2 }] }
    };
    for (var k in defs) {
      var d = defs[k];
      if (!TOWN[k]) TOWN[k] = d;
      else { TOWN[k].lines = d.lines; if (d.choices) TOWN[k].choices = d.choices; if (d.face) TOWN[k].face = d.face; if (d.rival) TOWN[k].rival = d.rival; }
    }
    /* 기존 라이벌에게도 이야기 선택지 추가 */
    ['lea', 'kailyn', 'luna', 'marina', 'yuna'].forEach(function (id) {
      var t = TOWN[id];
      if (!t) return;
      if (!t.choices.some(function (c) { return c.k === 'story'; })) {
        t.choices.push({ k: 'story', label: t.n + '의 이야기를 더 듣는다', rep: '' });
      }
    });
    ['zahira', 'edel'].forEach(function (id) {
      var t = TOWN[id];
      if (!t) return;
      if (!t.choices.some(function (c) { return c.k === 'story'; })) t.choices.push({ k: 'story', label: t.n + '의 이야기를 더 듣는다', rep: '' });
    });
  }

  /* ================================================================
     6. 라이벌 연속 스토리
     ================================================================ */
  var STORY = {
    lea: [
      { t: '무대 뒤의 레아', need: { aff: 12 }, text: '무대가 끝난 뒤, 레아가 분장실 문가에 서 있었다. 화장은 지웠지만 눈가가 아직 붉었다. "…오늘 박수, 너도 쳤지?"',
        choices: [
          { t: '솔직히 말한다', line: '“쳤어. 네가 제일 잘했으니까.” 레아가 잠깐 숨을 삼켰다. “…그런 말, 무대 밖에서 하면 반칙이야.”', fx: { grace: 2, charm: 1 }, aff: 4 },
          { t: '농담으로 넘긴다', line: '“손이 아파서 모르겠어.” 레아가 픽 웃었다. “거짓말.”', fx: { charm: 2 }, aff: 2 }] },
      { t: '공작가의 그늘', need: { aff: 30, age: 13 }, text: '레아의 저택 복도는 조용했다. 벽에는 대대로 내려온 초상화가 걸려 있었다. "우리 집은 무대에서 지는 걸 용서하지 않아. …너는 어때?"',
        choices: [
          { t: '“지는 것도 내가 정해”', line: '레아가 오래 나를 보았다. “그 말, 부럽다. 진짜로.”', fx: { grace: 2, moral: 2 }, aff: 5 },
          { t: '“같이 이기면 되잖아”', line: '“같이?” 레아가 웃음을 참았다. “그런 말은 처음 들어.”', fx: { charm: 2, sense: 1 }, aff: 5 }] },
      { t: '두 개의 커튼콜', need: { aff: 55, age: 16 }, text: '수확제 결승 무대. 레아와 나는 마지막 곡을 함께 추기로 했다. 조명이 꺼지기 전, 그녀가 손을 내밀었다. "이번엔 네가 먼저야."',
        choices: [
          { t: '손을 잡는다', line: '관객석이 조용해졌다. 우리는 서로의 박자에 맞춰 걸었다. 그날의 박수는 누구의 것도 아니었다.', fx: { grace: 3, fame: 1, stress: -8 }, aff: 8, album: ['🎭', '두 개의 커튼콜', '레아와 나는 마지막 곡을 함께 불렀다. 무대 위에서, 처음으로 경쟁이 아니었다.'] },
          { t: '무대를 양보한다', line: '“오늘은 네 무대야.” 레아가 고개를 저었다. “…고마워. 근데 다음엔 안 봐줄 거야.”', fx: { moral: 3, grace: 1, fame: 1 }, aff: 6 }] }
    ],
    kailyn: [
      { t: '검을 내려놓는 법', need: { aff: 12 }, text: '훈련장에 카일린 혼자 남아 있었다. 목검이 바닥에 놓여 있었다. "오늘은 안 할 거야. …앉아."',
        choices: [
          { t: '옆에 앉는다', line: '한참 동안 아무 말도 없었다. 카일린이 먼저 입을 열었다. “너는 왜 강해지려고 해?”', fx: { sense: 2, stress: -6 }, aff: 4 },
          { t: '훈련을 권한다', line: '“몸이 먼저 움직이면 마음도 따라와.” 카일린이 웃었다. “그건 내 말이야.”', fx: { str: 2, hp: 1 }, aff: 3 }] },
      { t: '성문 밖의 밤', need: { aff: 30, age: 13 }, text: '성문 경비를 서는 카일린을 만났다. 밤바람이 차가웠다. "이 일, 아무도 안 알아줘. 그래도 누가 해야 하니까."',
        choices: [
          { t: '따뜻한 것을 건넨다', line: '카일린이 두 손으로 감쌌다. “이런 거, 처음이야. …고맙다.”', fx: { moral: 2, sense: 1 }, aff: 5 },
          { t: '같이 경비를 선다', line: '새벽까지 나란히 서 있었다. 카일린이 조용히 말했다. “너, 생각보다 단단하구나.”', fx: { hp: 2, str: 2, stress: 4 }, aff: 6 }] },
      { t: '부러진 목검', need: { aff: 55, age: 16 }, text: '대련 중 카일린의 목검이 부러졌다. 그녀는 웃으려다 실패했다. "이거, 아버지가 깎아 준 거였는데."',
        choices: [
          { t: '내 목검을 건넨다', line: '“이걸 써. 대신 나중에 같이 새로 깎자.” 카일린이 오래 손잡이를 만졌다. “…약속해.”', fx: { moral: 3, fame: 1 }, aff: 8, album: ['⚔️', '부러진 목검', '카일린의 목검이 부러진 날, 나는 내 것을 건넸다. 다음 주에 우리는 같이 나무를 깎았다.'] },
          { t: '같이 고친다', line: '끈과 천으로 감아 이어 붙였다. 못생겼지만 둘 다 웃었다. “이거, 내 최고의 검이야.”', fx: { sense: 2, str: 2 }, aff: 7 }] }
    ],
    luna: [
      { t: '빈 페이지', need: { aff: 12 }, text: '루나의 수첩 마지막 장이 비어 있었다. "여기는 아직 아무것도 안 적었어요. …네 이름을 적어도 될까요."',
        choices: [
          { t: '“적어도 돼”', line: '루나가 아주 작게, 아주 정성스럽게 이름을 적었다. “이제 이 수첩은 두 사람 것이네요.”', fx: { sense: 2, int: 1 }, aff: 4 },
          { t: '“내가 적을게”', line: '내가 그녀의 이름을 적었다. 루나가 잠깐 숨을 멈췄다. “…그건 반칙이에요.”', fx: { charm: 2 }, aff: 3 }] },
      { t: '별이 꺼진 밤', need: { aff: 30, age: 13 }, text: '관측대에 안개가 껴서 별이 하나도 보이지 않았다. 루나가 망원경에서 눈을 뗐다. "이런 날은, 제일 무섭습니다."',
        choices: [
          { t: '손을 잡는다', line: '“별은 안개 위에 있어. 안 보일 뿐이야.” 루나가 손을 꼭 쥐었다. “…그렇게 말해 주는 사람은 처음이에요.”', fx: { sense: 3, stress: -6 }, aff: 6 },
          { t: '이야기를 들려준다', line: '별자리 대신 옛이야기를 했다. 안개가 걷힐 때 루나가 웃고 있었다. “다음에도, 안개 오는 날에 와 주세요.”', fx: { art: 2, int: 2 }, aff: 5 }] },
      { t: '이름 없는 별', need: { aff: 55, age: 16 }, text: '탑의 최종 시험을 앞둔 밤. 루나가 하늘의 한 점을 가리켰다. "저 별, 아직 이름이 없어요. 왕국 별지도에도 없습니다."',
        choices: [
          { t: '둘이서 이름을 붙인다', line: '우리는 한참 고민 끝에 작은 이름을 붙였다. 별지도에 우리 손글씨가 나란히 남았다.', fx: { int: 3, sense: 3, fame: 1 }, aff: 8, album: ['✨', '이름 없는 별', '루나와 나는 하늘에 이름을 하나 붙였다. 아무도 모르는 별이지만, 우리는 안다.'] },
          { t: '루나의 이름을 붙인다', line: '“루나. 저 별은 루나야.” 그녀가 고개를 저었다. “…그럼 저 별은 영원히 혼자잖아요.” 그리고 웃었다.', fx: { charm: 3, sense: 2 }, aff: 7 }] }
    ],
    marina: [
      { t: '닻을 올리는 법', need: { aff: 12 }, text: '마리나가 오두막 앞에서 낡은 닻을 닦고 있었다. "이거, 우리 집 첫 배 거야. 아직 못 띄웠어."',
        choices: [
          { t: '같이 닦는다', line: '손이 까매졌다. 마리나가 웃었다. “너, 생각보다 쓸 만한데?”', fx: { str: 1, sense: 1 }, aff: 4 },
          { t: '배 이름을 물어본다', line: '“아직 없어. …네가 지어 줄래?” 나는 작은 이름을 하나 불렀다. 마리나가 두 번 되뇌었다.', fx: { charm: 2 }, aff: 5 }] },
      { t: '등대가 꺼진 밤', need: { aff: 30, age: 13 }, text: '폭풍이 오던 밤, 등대 불이 꺼졌다. 마리나가 등대지기와 함께 계단을 뛰어 올라갔다. "너는 들어가 있어!"',
        choices: [
          { t: '따라 올라간다', line: '셋이서 렌즈를 닦고 심지를 갈았다. 불이 켜지자 바다가 잠깐 하얘졌다. 마리나가 숨을 몰아쉬며 웃었다.', fx: { moral: 2, hp: 2, stress: 6 }, aff: 6, album: ['🗼', '등대가 꺼진 밤', '폭풍 속에서 우리는 등대를 다시 켰다. 아래에서 배 한 척이 안전하게 돌아왔다.'] },
          { t: '아래에서 불을 든다', line: '내가 들고 있던 등불을 흔들었다. 마리나가 위에서 손을 흔들었다. “봤어! 너였구나!”', fx: { sense: 2, charm: 1 }, aff: 5 }] },
      { t: '첫 항해', need: { aff: 55, age: 16 }, text: '마리나의 배가 마침내 물에 떴다. 그녀가 뱃전에 손을 얹고 말했다. "같이 가 줄래? 첫 항해는 혼자 하면 안 된대."',
        choices: [
          { t: '같이 탄다', line: '항구를 나서자 바람이 돛을 채웠다. 마리나가 웃으며 소리쳤다. “우리, 여기서부터 시작이야!”', fx: { sense: 3, fame: 1, stress: -10 }, aff: 8, album: ['⛵', '첫 항해', '마리나의 낡은 배가 처음으로 항구를 나섰다. 뱃머리에 둘이 서 있었다.'] },
          { t: '항구에서 배웅한다', line: '“첫 항해는 네 거야.” 마리나가 고개를 끄덕였다. “돌아오면 제일 먼저 너한테 보여 줄게.”', fx: { moral: 3, grace: 1 }, aff: 6 }] }
    ],
    yuna: [
      { t: '증기 너머', need: { aff: 12 }, text: '노천탕 너머로 유나가 손을 흔들었다. 수증기 때문에 얼굴이 흐릿했다. "이쪽은 뜨거워. 조심해."',
        choices: [
          { t: '옆자리에 앉는다', line: '물소리만 들었다. 유나가 작게 말했다. “이 시간이 제일 좋아. 아무도 안 물어보니까.”', fx: { stress: -10 }, aff: 4 },
          { t: '온천 달걀을 건넨다', line: '유나가 껍질을 까서 반을 나눴다. “반숙이 진리야. 내가 맞았지?”', fx: { stress: -6 }, aff: 5 }] },
      { t: '겨울의 빈 탕', need: { aff: 30, age: 13 }, text: '눈이 내리는 날, 온천장은 손님이 없었다. 유나가 빈 탕가에 앉아 물을 만지고 있었다. "오늘은 물이 이상하게 조용해."',
        choices: [
          { t: '옆에 앉아 함께 듣는다', line: '눈이 물에 닿는 소리만 들었다. 유나가 기대어 왔다. “…이런 날은 네가 있어서 좋아.”', fx: { sense: 3, stress: -12 }, aff: 6 },
          { t: '찻집에서 차를 가져온다', line: '유나가 찻잔을 감쌌다. “이 집 차는 향이 먼저 와. …너도 그래.”', fx: { charm: 2, stress: -6 }, aff: 5 }] },
      { t: '유나의 족보', need: { aff: 55, age: 16 }, text: '유나가 여관 다락에서 낡은 종이를 꺼냈다. "이거, 우리 집안 족보야. 근데 마지막 장이 비어 있어. …여기, 네 이름을 적으면 안 될까."',
        choices: [
          { t: '“적어”', line: '유나가 아주 천천히 이름을 적었다. 손끝이 떨렸다. “이제 우리 집안이야. …이상하지, 이 말이 이렇게 무겁다니.”', fx: { moral: 3, grace: 2, fame: 1 }, aff: 8, album: ['♨️', '유나의 족보', '유나가 집안 족보 마지막 장에 내 이름을 적었다. 종이는 따뜻했다.'] },
          { t: '“네가 정해”', line: '유나가 종이를 접었다. “나중에, 내가 결정할 수 있을 때.” 그리고 웃었다. “그때까지 옆에 있어 줘.”', fx: { sense: 3, charm: 2 }, aff: 7 }] }
    ],
    zahira: [
      { t: '모래의 아이', need: { aff: 12 }, text: '자히라가 오아시스에 돌을 던지고 있었다. "우리 마을엔 물이 하나뿐이야. 그래서 모두가 이 우물을 지켜."',
        choices: [
          { t: '우물가를 같이 지킨다', line: '해가 질 때까지 앉아 있었다. 자히라가 돌을 하나 건넸다. “던져 봐. 소원은 말하면 안 된대.”', fx: { sense: 2, stress: -5 }, aff: 4 },
          { t: '물동이를 들어 준다', line: '무거운 물동이를 옮겼다. 자히라가 눈을 크게 떴다. “너, 힘이 좋구나?”', fx: { str: 2 }, aff: 4 }] },
      { t: '천막의 밤', need: { aff: 30, age: 13 }, text: '밤에 천막으로 불려 갔다. 융단 위에 대추야자와 차가 놓여 있었다. "우리 가족은 대상이야. 한 달에 한 번은 아무도 없다."',
        choices: [
          { t: '“심심했구나”', line: '자히라가 웃었다. “아니. …그냥, 누가 와 주면 좋겠다고 생각했어.”', fx: { charm: 2, sense: 2 }, aff: 6 },
          { t: '카라반 이야기를 듣는다', line: '자히라는 밤새 별을 가리키며 길을 설명했다. “이 길, 언젠가 같이 걸어 봐.”', fx: { int: 2, sense: 1 }, aff: 5 }] },
      { t: '물의 약속', need: { aff: 55, age: 16 }, text: '마을 축제 날, 자히라가 나를 우물가로 데려갔다. "이 우물, 우리 할머니가 마지막에 이 마을에 남긴 거야. …너도 여기 남을래?"',
        choices: [
          { t: '“남을게”', line: '자히라가 웃다가 울었다. 모래 위에 눈물이 떨어져 작은 점이 되었다. “고마워. 진짜로.”', fx: { moral: 3, fame: 1, stress: -10 }, aff: 8, album: ['🌴', '물의 약속', '사막의 우물가에서 나는 남겠다고 말했다. 자히라가 웃으면서 울었다.'] },
          { t: '“길을 같이 걷자”', line: '“여기 남는 것보다, 네가 원하는 곳에 같이 가는 게 좋아.” 자히라가 고개를 끄덕였다. “그것도 좋네.”', fx: { grace: 2, charm: 2 }, aff: 7 }] }
    ],
    edel: [
      { t: '구름 위의 손님', need: { aff: 12 }, text: '에델이 정거장 난간에 기대어 아래를 내려다보고 있었다. "여기서 보면 다섯 마을이 다 보여. 작지?"',
        choices: [
          { t: '같이 내려다본다', line: '“저기 별빛 왕도, 저기 항구. 우리 집은 저 위야.” 에델이 손끝으로 하나씩 짚었다. “네 집도 보여.”', fx: { sense: 2, int: 1 }, aff: 4 },
          { t: '손을 잡아 준다', line: '에델이 잠깐 놀랐다가 손을 맞잡았다. “난간이 낮아서 그런 거지. …고마워.”', fx: { charm: 2 }, aff: 4 }] },
      { t: '별의 이름', need: { aff: 30, age: 13 }, text: '관측소에서 에델이 망원경을 비켜 줬다. "오늘은 특별한 게 보여. …내일이면 안 보일지도 몰라."',
        choices: [
          { t: '같이 본다', line: '렌즈 안에서 별이 아주 천천히 움직였다. 에델이 작게 말했다. “이런 걸 누구랑 같이 보는 건 처음이야.”', fx: { sense: 3, int: 1 }, aff: 6 },
          { t: '별자리 이야기를 적는다', line: '관측 일지에 둘이 같이 적었다. 에델의 글씨 옆에 내 글씨가 나란히 놓였다.', fx: { int: 2, art: 1 }, aff: 5 }] },
      { t: '구름 아래로', need: { aff: 55, age: 16 }, text: '에델이 비행선 앞에서 망설이고 있었다. "나, 아직 한 번도 구름 아래로 내려가 본 적 없어. …같이 가 줄래?"',
        choices: [
          { t: '손을 내민다', line: '비행선이 구름을 지나자 에델이 창가에 붙어 섰다. “이게 땅이구나.” 그녀가 돌아보며 웃었다. “네가 알려 줬어.”', fx: { sense: 3, fame: 1, stress: -10 }, aff: 8, album: ['☁️', '구름 아래로', '에델과 처음으로 구름 아래 땅을 밟았다. 그녀는 흙냄새를 오래 맡았다.'] },
          { t: '“내가 기다릴게”', line: '에델이 고개를 저었다. “아니, 같이 가야 의미가 있어.” 결국 둘 다 탔다.', fx: { grace: 2, charm: 2 }, aff: 7 }] }
    ]
  };
  function storyState() {
    var v = curVillage();
    if (!v) return {};
    if (!v.story) v.story = {};
    return v.story;
  }
  function openStory(id) {
    try { var dl2 = document.getElementById('denLayer'); if (dl2) dl2.hidden = true; } catch (e) {}
    var list = STORY[id];
    if (!list) { toast('아직 들려줄 이야기가 없습니다'); return; }
    var st = storyState();
    var n = st[id] || 0;
    if (n >= list.length) {
      RG.openSheet('📖 ' + (RG_TALK.TOWN[id] ? RG_TALK.TOWN[id].n : '') + '의 이야기',
        '<p class="sheet-note">이 인물의 이야기는 모두 들었습니다. 함께한 시간이 기록으로 남아 있습니다.</p>' +
        '<div class="sheet-btns"><button class="go alt" id="stClose">닫기</button></div>');
      var c0 = $('stClose'); if (c0) c0.onclick = function () { try { RG.closeSheet(); } catch (e) {} };
      return;
    }
    var ch = list[n];
    var need = ch.need || {};
    var aff = 0;
    try { aff = RG_VILLAGE.npcAff(id); } catch (e) {}
    var age = (S() || {}).age || 10;
    if ((need.aff && aff < need.aff) || (need.age && age < need.age)) {
      RG.openSheet('📖 ' + (RG_TALK.TOWN[id] ? RG_TALK.TOWN[id].n : '') + '의 이야기',
        '<p class="sheet-note">아직 이 이야기를 들을 만큼 가까워지지 않았습니다.<br>필요한 것 · 친밀도 ' + (need.aff || 0) + ' 이상' +
        (need.age ? ' · ' + need.age + '세 이상' : '') + '<br>지금 · 친밀도 ' + aff + ' · ' + age + '세</p>' +
        '<div class="sheet-btns"><button class="go alt" id="stClose">닫기</button></div>');
      var c1 = $('stClose'); if (c1) c1.onclick = function () { try { RG.closeSheet(); } catch (e) {} };
      return;
    }
    var h = '<p class="sheet-note">' + (n + 1) + '장 · ' + esc(ch.t) + '</p>';
    h += '<p class="sheet-note ev-text">' + esc(ch.text) + '</p>';
    h += '<div class="sheet-btns">' + ch.choices.map(function (c, i) {
      return '<button class="go wide" data-story="' + i + '">' + esc(c.t) + '</button>';
    }).join('') + '</div>';
    RG.openSheet('📖 ' + (RG_TALK.TOWN[id] ? RG_TALK.TOWN[id].n : '') + '의 이야기', h);
    var body = $('sheetBody'); if (!body) return;
    body.querySelectorAll('[data-story]').forEach(function (b) {
      b.onclick = function () {
        var c = ch.choices[parseInt(b.getAttribute('data-story'), 10)];
        if (!c) return;
        if (c.fx) { try { RG.applyFx(c.fx); } catch (e) {} }
        if (c.aff) { try { RG_VILLAGE.npcAff(id); var v = curVillage(); if (v && v.npc) v.npc[id] = Math.min(100, (v.npc[id] || 0) + c.aff); } catch (e) {} }
        st[id] = n + 1;
        if (c.album) { try { RG_ALBUM && RG_ALBUM.add(c.album[0], c.album[1], c.album[2]); } catch (e) {} }
        try { RG.save && RG.save(); } catch (e) {}
        sfx('ok');
        var hh = '<p class="sheet-note ev-text">' + esc(c.line) + '</p>' +
          '<p class="sheet-note">📖 ' + esc((RG_TALK.TOWN[id] || {}).n || '') + '의 이야기 ' + (n + 1) + '/' + list.length + '장을 마쳤습니다' +
          (c.fx ? ' · ' + (function () { try { return RG.fxSummary(c.fx); } catch (e) { return ''; } })() : '') + '</p>' +
          '<div class="sheet-btns"><button class="go alt" id="stClose">닫기</button></div>';
        RG.openSheet('📖 이야기', hh);
        var cc = $('stClose'); if (cc) cc.onclick = function () { try { RG.closeSheet(); } catch (e) {} };
      };
    });
  }

  /* ================================================================
     7. 라이벌 연합 도전
     ================================================================ */
  var RIVALS = {
    lea: { n: '레아', field: '무대', tone: '#b0708a' },
    kailyn: { n: '카일린', field: '검', tone: '#6b7a90' },
    luna: { n: '루나', field: '별', tone: '#4a5a9a' },
    marina: { n: '마리나', field: '바다', tone: '#4a8aa8' },
    yuna: { n: '유나', field: '온천', tone: '#b07a5a' },
    zahira: { n: '자히라', field: '사막', tone: '#2f8a86' },
    edel: { n: '에델', field: '하늘', tone: '#6a86c0' }
  };
  function rivalList() { return Object.keys(RIVALS); }
  function rivalUri(id) {
    var u = '';
    try { u = uri('rival.' + id + '.down'); } catch (e) {}
    if (!u) {
      try {
        var rv = window.RG_PIXIMG && RG_PIXIMG.rival && RG_PIXIMG.rival[id];
        if (rv) u = (typeof rv === 'string') ? rv : ((rv.down && (typeof rv.down === 'string' ? rv.down : rv.down.img)) || '');
      } catch (e2) {}
    }
    return u;
  }
  function closeRivals() {
    var out = [];
    rivalList().forEach(function (id) {
      var aff = 0;
      try { aff = RG_VILLAGE.npcAff(id); } catch (e) {}
      if (aff >= 15) out.push(id);
    });
    return out;
  }
  function allianceEvent() {
    var s = S(), v = curVillage();
    if (!s || s.ended) return null;
    if (s.age < 13 || s.age > 17) return null;
    var near = closeRivals();
    if (near.length < 4) return null;
    var key = 'alliance' + s.age;
    if (v && v.flags && v.flags[key]) return null;
    var names = near.slice(0, 5).map(function (id) { return RIVALS[id].n; }).join(' · ');
    return {
      id: 'alliance_' + s.age, ico: '🤝', title: '라이벌 연합의 도전', bg: '',
      text: '광장에 다섯 명이 나란히 서 있었다. ' + names + '. 레아가 부채를 접으며 말했다. “우리끼리 얘기했어요. 한 사람씩은 네게 안 되니까, 오늘은 같이 가겠다고요.”',
      choices: [
        { t: '정면으로 맞선다', sub: '5인 연합 대결 · 이기면 큰 명성', fx: {}, alliance: 1 },
        { t: '이야기로 풀어 본다', sub: '매력·기품 판정 · 사이가 깊어짐', fx: { charm: [2, 4], grace: [2, 3], stress: [2, 4] }, villageFame: 4, aff: 2,
          line: '나는 한 걸음 앞으로 나가 말했다. “같이 겨루자는 거지? 좋아. 대신 끝나면 다 같이 차를 마시자.” 잠깐 정적이 흘렀다. 카일린이 먼저 웃었다. “…그거, 나쁘지 않네.”' },
        { t: '조용히 물러난다', sub: '피로 -4 · 사이 조금 멀어짐', fx: { stress: [-4, -2] }, bond: { lea: -2, kailyn: -2, luna: -2 }, line: '오늘은 싸우지 않기로 했다. 그들은 실망한 얼굴이 아니라, 이상하게 안도한 얼굴이었다.' }
      ]
    };
  }
  function startAlliance() {
    var s = S(), v = curVillage();
    var near = closeRivals().slice(0, 5);
    var void_ = '';
    if (v) { if (!v.flags) v.flags = {}; v.flags['alliance' + s.age] = 1; }
    var avgAff = 0;
    near.forEach(function (id) { try { avgAff += RG_VILLAGE.npcAff(id); } catch (e) {} });
    avgAff = Math.round(avgAff / Math.max(1, near.length));
    var lv = Math.max(1, Math.round((s.age - 10) * 0.7 + avgAff / 40));
    var foe = { n: '라이벌 연합', hp: 70 + lv * 26, atk: 7.5 + lv * 1.2, ico: '🤝', sk: 'double' };
    try {
      RG.openBattle({
        place: '별빛 왕도 광장', area: 'sky', tag: '다섯 라이벌의 연합 도전', foe: foe,
        onEnd: function (info) {
          if (info && (info.result === 'win' || info.result === 'winAll')) {
            try { RG.applyFx({ fame: 1, stress: -6 }); } catch (e) {}
            try { RG_VILLAGE.npcAff; var vv = curVillage(); if (vv && vv.npc) near.forEach(function (id) { vv.npc[id] = Math.min(100, (vv.npc[id] || 0) + 6); }); } catch (e) {}
            if (vv0()) vv0().fame = (vv0().fame || 0) + 10;
            try { RG_ALBUM && RG_ALBUM.add('🤝', '라이벌 연합을 넘어서', '다섯이 함께 덤벼왔고, 나는 혼자 서서 버텼다. 마지막에 그들이 먼저 손을 내밀었다.'); } catch (e) {}
            try { RG_CG && RG_CG.show && RG_CG.show('boss', '다섯 라이벌의 연합'); } catch (e) {}
            toast('🤝 라이벌 연합을 이겼습니다 · 명성 +1 · 마을 명성 +10 · 사이 +6');
          } else {
            try { RG.applyFx({ stress: 8 }); } catch (e) {}
            try { var v2 = curVillage(); if (v2 && v2.npc) near.forEach(function (id) { v2.npc[id] = Math.min(100, (v2.npc[id] || 0) + 3); }); } catch (e) {}
            toast('🤝 연합에 밀렸습니다… 그래도 서로를 알아 간 것 같습니다 · 사이 +3');
          }
          try { RG.save && RG.save(); RG.renderAll(); } catch (e) {}
        }
      });
    } catch (e) { toast('대결을 열지 못했습니다'); }
  }
  function vv0() { try { return RG_VILLAGE.ensureVillage(); } catch (e) { return null; } }

  /* ================================================================
     8. 5대 마을 그랜드 축제
     ================================================================ */
  function grandSeason() {
    var s = S(), v = curVillage();
    if (!s) return null;
    if (s.month !== 9) return null;
    if (v && v.grand && v.grand === s.age) return null;
    return { n: '5대 마을 그랜드 축제', ico: '🎪' };
  }
  function showGrandPhoto() {
    var src = '';
    try { src = uri('bg.grandfest'); } catch (e) {}
    if (!src) { try { if (RG_CG && RG_CG.showFam) RG_CG.showFam('fest', 'harvest', '다섯 마을 그랜드 축제'); } catch (e2) {} return; }
    var el = document.createElement('div');
    el.className = 'cg-layer';
    el.innerHTML = '<div class="cg-card"><div class="cg-art"><img src="' + src + '" alt=""></div>' +
      '<div class="cg-txt"><b>📸 다섯 마을 그랜드 축제</b><p>오색 깃발 아래, 다섯 마을의 얼굴이 한자리에 모였다. 별빛·소금·김이·모래·구름이 한 광장에서 섞였다.</p><span>터치하면 닫힙니다</span></div></div>';
    document.body.appendChild(el);
    if (RG.sfx) { try { RG.sfx.fanfare ? RG.sfx.fanfare() : RG.sfx.ok(); } catch (e3) {} }
    var close = function () { el.classList.add('out'); setTimeout(function () { try { el.remove(); } catch (e4) {} }, 260); };
    el.addEventListener('click', close);
    setTimeout(function () { if (el.parentNode) close(); }, 14000);
  }
  function openGrand() {
    var s = S(), v = curVillage();
    try { var dl = document.getElementById('denLayer'); if (dl) dl.hidden = true; } catch (e) {}
    if (v) v.grand = s.age;
    var h = '<div class="union-hero"><img src="' + (uri('bg.grandfest') || '') + '" alt="그랜드 축제 광장"><span class="uh-k">다섯 마을이 한 광장에 모인 밤</span></div>';
    h += '<p class="sheet-note">별빛·항구·온천·사막·하늘의 인물과 라이벌 딸들이 모두 모였습니다. 다섯 깃발 아래에서 오늘 밤 한 번뿐인 축제가 열립니다.</p>';
    h += '<div class="union-foes">' + rivalList().map(function (id) {
      var ru = rivalUri(id);
      return '<div class="union-foe">' + (ru ? '<img src="' + ru + '" alt="">' : '') + '<small>' + esc(RIVALS[id].n) + '</small></div>';
    }).join('') + '</div>';
    h += '<div class="sheet-row"><div class="sheet-ico">🎏</div><div class="sheet-tx"><b>오색 깃발 퍼레이드</b><i>다섯 마을의 깃발 아래를 함께 걷습니다 · 기품·매력 판정</i></div>' +
      '<button class="go" data-grand="parade">참가</button></div>';
    h += '<div class="sheet-row"><div class="sheet-ico">🏹</div><div class="sheet-tx"><b>마을 대항 릴레이</b><i>라이벌들과 한 팀이 되어 다른 마을과 겨룹니다</i></div>' +
      '<button class="go" data-grand="relay">참가</button></div>';
    h += '<div class="sheet-row"><div class="sheet-ico">📸</div><div class="sheet-tx"><b>다섯 마을 기념 촬영</b><i>모두와 함께 한 장 · 그림일기에 남습니다</i></div>' +
      '<button class="go alt" data-grand="photo">촬영</button></div>';
    h += '<div class="sheet-btns"><button class="go alt" data-grand="close">광장을 떠난다</button></div>';
    RG.openSheet('🎪 5대 마을 그랜드 축제', h);
    var body = $('sheetBody'); if (!body) return;
    body.querySelectorAll('[data-grand]').forEach(function (b) {
      b.onclick = function () {
        var k = b.getAttribute('data-grand');
        if (k === 'close') { try { RG.closeSheet(); } catch (e) {} return; }
        if (k === 'photo') {
          showGrandPhoto();
          try { RG_ALBUM && RG_ALBUM.add('📸', '그랜드 축제의 한 장', '다섯 깃발 아래, 모두가 웃고 있었다. 이 사진은 오래 두고 볼 것 같다.'); } catch (e) {}
          return;
        }
        if (k === 'parade') {
          /* 같은 축제에서 퍼레이드를 반복해 골드를 계속 받지 않도록 1회만 */
          if (v && v.grandParade === s.age) { RG.toast('오늘 퍼레이드는 이미 함께 걸었습니다'); return; }
          if (v) v.grandParade = s.age;
          b.disabled = true; b.textContent = '완주함';
          var g = (RG.statView().grace || 0) * 0.6 + (RG.statView().charm || 0) * 0.5 + Math.random() * 90;
          var gold = Math.round(120 + g * 0.7);
          try { RG.applyFx({ gold: gold, stress: -8 }); } catch (e) {}
          var vv = curVillage(); if (vv) vv.fame = (vv.fame || 0) + (g > 160 ? 10 : 6);
          try { RG_ALBUM && RG_ALBUM.add('🎏', '오색 깃발 퍼레이드', '다섯 마을의 깃발이 한 줄로 늘어섰다. 내 발이 그 줄의 한가운데 있었다.'); } catch (e) {}
          toast('🎏 퍼레이드 완주 · +' + gold + 'G · 마을 명성 상승');
          return;
        }
        if (k === 'relay') {
          try { RG.closeSheet(); } catch (e) {}
          if (RG.fun && RG.fun.openMini) {
            RG.fun.openMini('archery', { context: 'event', onDone: function (score) {
              var gold = Math.round(80 + score * 3);
              try { RG.applyFx({ gold: gold, stress: -6 }); } catch (e) {}
              return '🏹 마을 대항 릴레이 ' + score + '점 · +' + gold + 'G';
            } });
          }
          return;
        }
      };
    });
  }

  /* ================================================================
     9. 월간 사건 훅
     ================================================================ */
  function extraEvents() {
    var out = [];
    var a = allianceEvent();
    if (a) out.push(a);
    var g = grandSeason();
    if (g) {
      out.push({ id: 'grand_' + (S().age), ico: '🎪', title: '5대 마을 그랜드 축제', bg: '',
        text: '다섯 마을이 한 광장에 모였습니다. 별빛·항구·온천·사막·하늘의 깃발이 나란히 걸리고, 라이벌 딸들이 손을 흔듭니다. 일 년에 한 번뿐인 밤입니다.',
        choices: [
          { t: '광장으로 나간다', sub: '퍼레이드 · 릴레이 · 기념 촬영', fx: { stress: -8, charm: [1, 3] }, grand: 1, villageFame: 6,
            line: '광장으로 나서자 다섯 깃발이 바람에 펼쳐졌다. 오늘 밤은 누구의 무대도 아니고, 모두의 무대였다.' },
          { t: '조용히 집에서 지켜본다', sub: '피로 -3', fx: { stress: -3 }, line: '창문 너머로 불빛과 음악이 들려왔다. 오늘은 쉬기로 했다.' }
        ] });
    }
    return out;
  }

  /* ================================================================
     10. 마을 게시판 확장 (내 방 · 라이벌 서사 · 그랜드 축제)
     ================================================================ */
  function boardExtra() {
    var s = S(), v = curVillage() || {}, h = '';
    h += '<div class="row"><div class="ico">🏠</div><div class="txt"><div class="nm">내 방 꾸미기</div>' +
      '<div class="sub">벽지·바닥·조명과 가구·트로피·기념품으로 저택의 방을 꾸밉니다 (배치 ' + (homeState().items || []).length + '/8)</div></div>' +
      '<button class="go" data-act="vboard" data-id="s2home">꾸미기</button></div>';
    var st = v.story || {};
    var done = 0;
    rivalList().forEach(function (id) { done += (st[id] || 0); });
    h += '<div class="row"><div class="ico">📖</div><div class="txt"><div class="nm">라이벌들의 서사</div>' +
      '<div class="sub">레아·카일린·루나·마리나·유나·자히라·에델 — 각 3장 · 지금 ' + done + '/21장 · 가까워지면 새 장이 열립니다</div></div>' +
      '<button class="go" data-act="vboard" data-id="s2story">보기</button></div>';
    if (s.month === 9) {
      h += '<div class="row"><div class="ico">🎪</div><div class="txt"><div class="nm">5대 마을 그랜드 축제</div>' +
        '<div class="sub">별빛·항구·온천·사막·하늘의 인물과 라이벌 딸들이 한 광장에 모입니다' + ((v.grand === s.age) ? ' · 올해 참가 완료' : '') + '</div></div>' +
        (v.grand === s.age ? '<button class="go off" disabled>참가 완료</button>' : '<button class="go" data-act="vboard" data-id="s2grand">가기</button>') + '</div>';
    }
    var dn = v.den || {};
    h += '<div class="row"><div class="ico">🎴</div><div class="txt"><div class="nm">5대 마을 승부장</div>' +
      '<div class="sub">칩 ' + num(dn.chips || 0) + ' · 평판 ' + (dn.rep || 0) + ' · 방문 ' +
      Object.keys(DEN_VISIT()).length + '/5 · 연합 전적 ' + ((dn.union && dn.union.best) || 0) + '/5</div></div>' +
      '<button class="go" data-act="vboard" data-id="s2den">안내</button></div>';
    return h;
  }
  function DEN_VISIT() {
    var v = curVillage() || {};
    var d = v.den || {};
    return d.halls || {};
  }
  function boardAction(id) {
    if (id === 's2home') { try { if (RG_IN.isOpen && RG_IN.isOpen()) { RG_IN.close(); } } catch (e) {} openHomeEdit(); return true; }
    if (id === 's2story') { openStoryList(); return true; }
    if (id === 's2grand') { openGrand(); return true; }
    if (id === 's2den') { openHallGuide(); return true; }
    return false;
  }
  function openStoryList() {
    var st = storyState(), h = '<p class="sheet-note">마을마다 한 사람씩, 일곱 라이벌의 서사입니다. 친밀도와 나이가 오르면 다음 장이 열립니다.</p>';
    rivalList().forEach(function (id) {
      var r = RIVALS[id], list = STORY[id] || [], n = st[id] || 0;
      var need = list[n] ? list[n].need : {};
      var aff = 0;
      try { aff = RG_VILLAGE.npcAff(id); } catch (e) {}
      h += '<div class="sheet-row"><div class="sheet-ico">📖</div><div class="sheet-tx"><b>' + esc(r.n) + ' · ' + esc(r.field) + '</b>' +
        '<i>' + n + '/' + list.length + '장' + (n < list.length ? ' · 다음 장: 친밀도 ' + (need.aff || 0) + (need.age ? ' · ' + need.age + '세' : '') + ' (지금 ' + aff + ')' : ' · 완결') + '</i></div>' +
        (n < list.length ? '<button class="go" data-story-open="' + id + '">이야기</button>' : '<span class="sheet-tag">완결</span>') + '</div>';
    });
    h += '<div class="sheet-btns"><button class="go alt wide" id="stlClose">닫기</button></div>';
    RG.openSheet('📖 라이벌 서사', h);
    var body = $('sheetBody'); if (!body) return;
    body.querySelectorAll('[data-story-open]').forEach(function (b) {
      b.onclick = function () { openStory(b.getAttribute('data-story-open')); };
    });
    var c = $('stlClose'); if (c) c.onclick = function () { try { RG.closeSheet(); } catch (e) {} };
  }
  function openHallGuide() {
    var v = curVillage() || {}, dn = v.den || {}, halls = dn.halls || {};
    var h = '<p class="sheet-note">다섯 마을에 하나씩, 분위기가 전혀 다른 승부장이 있습니다. 모두 게임 재화(G)와 칩으로만 겨루고 현금·환전은 없습니다.</p>';
    [['byeolbit', '뒷골목 지하', '별빛 왕도 · 야간 주점 옆 숨은 문'],
     ['port', '선원 선실', '푸른 항구 · 소금물 선술집 뒷문'],
     ['onsen', '다다미 비밀방', '안개 온천 · 달빛 료칸 2층'],
     ['desert', '벨벳 천막 라운지', '황금 사막 · 천막 시장 안쪽'],
     ['sky', '별빛 수정 살롱', '하늘 마을 · 에델의 저택']].forEach(function (r) {
      var H = RG_VILLAGE.denHalls[r[0]];
      h += '<div class="sheet-row"><div class="sheet-ico">' + (halls[r[0]] ? '✓' : '·') + '</div><div class="sheet-tx"><b>' + esc(H.n) + '</b><i>' + esc(r[2]) + ' · ' + esc(H.gambler.n) + '</i></div>' +
        '<span class="sheet-tag">' + (halls[r[0]] ? '방문' : '미방문') + '</span></div>';
    });
    h += '<p class="sheet-note">평판 50 · 승부장 4곳을 채우면 다섯 꾼이 연합해 도전합니다. 참가비 300칩.</p>';
    h += '<div class="sheet-btns"><button class="go alt wide" id="hgClose">닫기</button></div>';
    RG.openSheet('🎴 승부장 안내', h);
    var c = $('hgClose'); if (c) c.onclick = function () { try { RG.closeSheet(); } catch (e) {} };
  }

  window.RG_STAGE2 = {
    boardExtra: boardExtra, boardAction: boardAction, openStoryList: openStoryList,
    openHallGuide: openHallGuide,
    rooms: registerRooms, trade: openTrade, home: openHomeEdit,
    roomAct: roomAct, homeState: homeState, refreshMyRoom: refreshMyRoom, openButler: openButler,
    jobKey: jobKey, JOB_ROOM: JOB_ROOM,
    GOODS: GOODS, tradeState: tradeState, TOWN_SHORT: TOWN_SHORT,
    cargoMax: cargoMax, cargoCount: cargoCount, buyPrice: buyPrice, sellPrice2: sellPrice2,
    LIMIT: LIMIT, townMood: townMood, marketOf: marketOf, prodOf: prodOf,
    openStory: openStory, startAlliance: startAlliance, extraEvents: extraEvents,
    openGrand: openGrand, STORY: STORY, RIVALS: RIVALS
  };

  function s2css() {
    if (document.getElementById('s2css')) return;
    var st = document.createElement('style');
    st.id = 's2css';
    st.textContent =
      '.go{flex:0 0 auto;border:none;border-radius:9px;padding:8px 12px;font-size:11.5px;font-weight:700;' +
      'background:linear-gradient(180deg,#efd9a4,#c9a253);color:#33220f;cursor:pointer;' +
      'box-shadow:0 3px 8px rgba(140,105,45,.25), inset 0 1px 0 rgba(255,255,255,.6)}' +
      '.go:active{transform:translateY(1px)}' +
      '.go.alt{background:linear-gradient(180deg,#f4efe2,#dcd0b4);color:#463a22}' +
      '.go.off{background:rgba(90,70,40,.12);color:#8b7654;box-shadow:none}' +
      '.go:disabled{opacity:.55;cursor:default}' +
      '.go.wide{width:100%;display:block}' +
      '.sheet-row{display:flex;align-items:center;gap:10px;padding:9px 10px;margin-bottom:8px;background:rgba(255,255,255,.52);' +
      'border:1px solid rgba(120,90,50,.22);border-radius:12px;box-shadow:0 1px 0 rgba(255,255,255,.6) inset;flex-wrap:wrap}' +
      '.sheet-row .sheet-ico{font-size:19px;width:24px;text-align:center;flex:0 0 auto}' +
      '.sheet-row .sheet-tx{flex:1;min-width:0}' +
      '.sheet-row .sheet-tx b{display:block;font-family:var(--font-title,serif);font-size:13px;color:#3d2b18;line-height:1.3}' +
      '.sheet-row .sheet-tx i{font-style:normal;display:block;font-size:10.5px;color:#7f6a4a;margin-top:2px;line-height:1.45}' +
      '.sheet-row .sheet-tag{font-size:10.5px;font-weight:700;color:#6b563a;background:rgba(200,170,110,.25);border-radius:8px;padding:3px 7px;flex:0 0 auto}' +
      '.sheet-row .go{padding:7px 10px;font-size:11px}' +
      '.sheet-btns{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0}' +
      '.sheet-btns .go{flex:1 1 46%;justify-content:center;text-align:center}' +
      '.sheet-btns .go.wide{flex:1 1 100%}' +
      /* 교역 시세판 */
      '.t3-row{align-items:flex-start}' +
      '.t3-row .go{min-width:42px;padding:8px 10px}' +
      '.t3-row .sheet-ico{margin-top:2px;line-height:1.2}' +
      '.t3-n{font-weight:700;color:#3d2b18}' +
      '.t3-chips{display:grid;grid-template-columns:repeat(5,1fr);gap:4px;margin:0 0 10px}' +
      '.t3-chip{display:flex;flex-direction:column;align-items:center;gap:1px;padding:5px 2px;border-radius:10px;background:rgba(255,255,255,.5);border:1px solid rgba(120,90,50,.22);min-width:0}' +
      '.t3-chip.on{background:rgba(232,205,147,.55);border-color:rgba(150,110,50,.5);box-shadow:inset 0 1px 0 rgba(255,255,255,.6)}' +
      '.t3-chip b{font:700 10.5px var(--font-title,serif);color:#4a3320;white-space:nowrap}' +
      '.t3-chip i{font-style:normal;font:700 8.5px var(--font-num,sans-serif);color:#7f6a4a;white-space:nowrap;letter-spacing:-.2px}' +
      '.t3-chip u{text-decoration:none;font:700 9.5px var(--font-num,sans-serif);color:#5c4a30;white-space:nowrap}' +
      '.t3-chip i.up{color:#2f6b45}.t3-chip i.down{color:#a44c3a}.t3-chip i.hot{color:#a8611f}.t3-chip i.flat{color:#6b5a3e}' +
      '.t3-tag{font:600 9px var(--font-num,sans-serif);padding:1px 5px;border-radius:5px;background:rgba(90,60,25,.1);color:#7a5c30}' +
      '.t3-d{font:700 9.5px var(--font-num,sans-serif);padding:1px 5px;border-radius:5px;background:rgba(90,70,40,.08);color:#6b563a;white-space:nowrap}' +
      '.t3-d.up{background:rgba(70,120,80,.14);color:#2f6b45}.t3-d.down{background:rgba(160,70,55,.13);color:#a44c3a}.t3-d.flat{background:rgba(90,70,40,.08);color:#6b563a}' +
      '@media (max-width:420px){.sheet-row .sheet-tx b{font-size:12.5px}.sheet-row .sheet-tx i{font-size:10px}}';
    document.head.appendChild(st);
  }
  /* 교역 시세판이 놓이는 방 — 별빛 왕도의 번화가 상점과 안개 온천의 산약초 공방.
     (푸른 항구 무역 상회·황금 천막 시장·구름 교역소는 위에서 이미 시세 장부를 둔다) */
  function ensureTradeObjs() {
    try {
      if (!window.RG_IN || !RG_IN.rooms) return;
      var plan = [['mart', 6, 2, '특산품 시세판을 연다'], ['herbworkshop', 8, 2, '특산품 시세판을 연다']];
      plan.forEach(function (p) {
        var r = RG_IN.rooms[p[0]]; if (!r || !r.objs) return;
        var has = r.objs.some(function (o) { return o.act === 'trade'; });
        if (has) return;
        r.objs.push({ x: p[1], y: p[2], k: 'desk', label: p[3], act: 'trade' });
      });
    } catch (e) {}
  }
  function init() {
    try { s2css(); } catch (e0) {}
    try { registerRooms(); } catch (e) { if (window.console) console.warn('stage2 rooms', e); }
    try { registerTalks(); } catch (e2) { if (window.console) console.warn('stage2 talks', e2); }
    try { ensureTradeObjs(); } catch (e3) {}
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
