/* ================= 여왕이 되는 시간 — interior.js =================
   마을 건물 실내 도트 맵 (100% 오리지널)
   - 건물마다 다른 바닥·벽·소품(제단·거울·서가·옥좌 등)과 NPC
   - 딸과 파트너 펫이 직접 걸어 다니고, 다가가면 대화·기능이 열린다
   ================================================================ */
(function () {
  'use strict';
  var P = function () { return window.RG_PIX; };
  function S() { try { return window.RG && RG.S; } catch (e) { return null; } }
  function $id(x) { return document.getElementById(x); }

  var ROOMS = {
    temple: {
      n: '신전', theme: 'temple', floorTiles: ['marble', 'stone'], wallTint: 'rgba(120,110,150,0.30)', w: 15, h: 11,
      rug: true, rugCol: 'rgba(96,42,60,0.72)',
      wallDecor: [{ x: 2, y: 0, k: 'starlamp' }, { x: 5, y: 0, k: 'banner' }, { x: 7, y: 0, k: 'rune' }, { x: 10, y: 0, k: 'banner' }, { x: 13, y: 0, k: 'starlamp' }],
      lights: [{ x: 7, y: 3, r: 3.4 }, { x: 3, y: 3, r: 2.2, c: 'rgba(255,226,160,0.20)' }, { x: 11, y: 3, r: 2.2, c: 'rgba(255,226,160,0.20)' }],
      motes: { n: 7, c: 'rgba(255,244,208,0.55)' },
      objs: [
        { x: 7, y: 2, k: 'altar', label: '제단에서 기도한다', act: 'pray' },
        { x: 4, y: 2, k: 'statue', label: '별빛 석상에게 인사한다', act: 'statue' },
        { x: 10, y: 2, k: 'crystal', label: '별빛 수정을 바라본다', act: 'crystal' },
        { x: 1, y: 2, k: 'lantern', label: '향초를 밝힌다', act: 'look', note: '향초 연기가 제단 쪽으로 천천히 흘러간다.' },
        { x: 13, y: 2, k: 'lantern', label: '촛대를 살핀다', act: 'look', note: '촛농이 오래된 촛대에 겹겹이 굳어 있다.' },
        { x: 2, y: 2, k: 'well', label: '성수 항아리를 본다', act: 'look', note: '물 위에 별빛이 한 점 떠 있다.' },
        { x: 12, y: 2, k: 'flowpot', label: '제단의 꽃을 살핀다', act: 'look', note: '흰 꽃이 제단 그늘에서도 피어 있다.' },
        { x: 5, y: 3, k: 'cushion', label: '기도용 방석에 앉는다', act: 'pray' },
        { x: 9, y: 3, k: 'cushion', label: '기도용 방석에 앉는다', act: 'pray' },
        { x: 1, y: 3, k: 'shelf', label: '성서 서가를 살핀다', act: 'look', note: '두꺼운 기도서가 빛바랜 채로 꽂혀 있다.' },
        { x: 13, y: 3, k: 'shelf', label: '봉헌 서가를 살핀다', act: 'look', note: '누군가 남긴 감사 편지가 책 사이에 끼워져 있다.' }
      ],
      npcs: [{ k: 'priest', x: 5, y: 5, talk: 'priest' }, { k: 'nun', x: 9, y: 5, talk: 'nun' }]
    },
    tailor: {
      n: '의상실 「별실」', theme: 'temple', floorTiles: ['wood', 'marble'], wallTint: 'rgba(200,130,150,0.26)', w: 13, h: 10,
      rug: true, rugCol: 'rgba(126,54,78,0.66)',
      wallDecor: [{ x: 1, y: 0, k: 'banner' }, { x: 3, y: 0, k: 'starlamp' }, { x: 6, y: 0, k: 'mirror' }, { x: 9, y: 0, k: 'banner' }, { x: 11, y: 0, k: 'starlamp' }],
      lights: [{ x: 4, y: 3, r: 2.6, c: 'rgba(255,214,196,0.24)' }, { x: 9, y: 3, r: 2.6, c: 'rgba(255,214,196,0.24)' }],
      objs: [
        { x: 4, y: 2, k: 'mirror', label: '전신 거울 앞에 선다 (의상 변경)', act: 'outfit' },
        { x: 6, y: 2, k: 'wardrobe', label: '옷장을 살펴본다', act: 'outfit' },
        { x: 8, y: 2, k: 'desk', label: '재단대에서 옷을 고른다', act: 'outfit' },
        { x: 2, y: 2, k: 'shelf', label: '천 보관장을 연다', act: 'look', note: '비단 · 모직 · 별자수 천이 색별로 가지런하다.' },
        { x: 10, y: 2, k: 'shelf', label: '장식 리본함을 본다', act: 'look', note: '리본과 단추가 작은 칸마다 나뉘어 있다.' },
        { x: 1, y: 2, k: 'lantern', label: '촛불을 밝힌다', act: 'look', note: '바느질대 옆 촛불이 실을 비춘다.' },
        { x: 11, y: 2, k: 'flowpot', label: '작업대의 꽃을 본다', act: 'look', note: '마담이 손님마다 꽃을 바꿔 꽂아 둔다.' },
        { x: 10, y: 3, k: 'cushion', label: '손님 의자에 앉는다', act: 'look', note: '앉으면 등받이가 반듯하게 허리를 받쳐 준다.' },
        { x: 2, y: 3, k: 'crates', label: '원단 상자를 연다', act: 'look', note: '새로 들어온 겨울 천이 종이에 싸여 있다.' }
      ],
      npcs: [{ k: 'tailor', x: 6, y: 5, talk: 'tailor' }]
    },
    academy: {
      n: '학당 「별의 서원」', theme: 'temple', floorTiles: ['wood', 'stone'], wallTint: 'rgba(110,120,180,0.28)', w: 14, h: 10,
      rug: false,
      wallDecor: [{ x: 1, y: 0, k: 'rune' }, { x: 4, y: 0, k: 'banner' }, { x: 7, y: 0, k: 'starlamp' }, { x: 10, y: 0, k: 'banner' }, { x: 12, y: 0, k: 'rune' }],
      lights: [{ x: 7, y: 3, r: 3.0 }, { x: 3, y: 3, r: 2.2, c: 'rgba(200,220,255,0.20)' }, { x: 11, y: 3, r: 2.2, c: 'rgba(200,220,255,0.20)' }],
      motes: { n: 6, c: 'rgba(210,225,255,0.5)' },
      objs: [
        { x: 3, y: 2, k: 'shelf', label: '서가를 뒤진다', act: 'shelf' },
        { x: 5, y: 2, k: 'shelf', label: '서가를 뒤진다', act: 'shelf' },
        { x: 8, y: 2, k: 'desk', label: '강단에서 수업을 신청한다', act: 'schedule' },
        { x: 11, y: 2, k: 'mirror', label: '지구본을 돌려 본다', act: 'globe' },
        { x: 1, y: 2, k: 'shelf', label: '연습장 더미를 살핀다', act: 'look', note: '이름 없는 연습장이 반듯하게 쌓여 있다.' },
        { x: 12, y: 2, k: 'lantern', label: '교실 등불을 밝힌다', act: 'look', note: '저녁 수업을 위해 등불을 미리 켜 두었다.' },
        { x: 6, y: 3, k: 'cushion', label: '수업 방석에 앉는다', act: 'schedule' },
        { x: 9, y: 3, k: 'cushion', label: '수업 방석에 앉는다', act: 'schedule' },
        { x: 2, y: 3, k: 'desk', label: '필기 도구를 살핀다', act: 'look', note: '잉크병과 깃펜이 가지런히 놓여 있다.' },
        { x: 12, y: 3, k: 'flowpot', label: '창가 화분을 본다', act: 'look', note: '해를 따라 잎이 조금씩 기울어 있다.' }
      ],
      npcs: [{ k: 'librarian', x: 7, y: 5, talk: 'librarian' }, { k: 'mage', x: 10, y: 4, talk: 'mage' }]
    },
    tower: {
      n: '마탑 · 도서관', theme: 'temple', floorTiles: ['wood', 'stone'], wallTint: 'rgba(90,80,150,0.34)', w: 15, h: 11,
      rug: true, rugCol: 'rgba(52,44,96,0.78)',
      wallDecor: [{ x: 1, y: 0, k: 'shelf' }, { x: 3, y: 0, k: 'rune' }, { x: 6, y: 0, k: 'starlamp' }, { x: 9, y: 0, k: 'rune' }, { x: 12, y: 0, k: 'shelf' }, { x: 14, y: 0, k: 'starlamp' }],
      lights: [{ x: 7, y: 3, r: 3.4, c: 'rgba(200,220,255,0.24)' }, { x: 3, y: 4, r: 2.4, c: 'rgba(255,226,160,0.22)' }, { x: 11, y: 4, r: 2.4, c: 'rgba(255,226,160,0.22)' }],
      motes: { n: 10, c: 'rgba(220,232,255,0.5)' },
      objs: [
        { x: 1, y: 2, k: 'shelf', label: '마법서 서가를 살핀다', act: 'shelf' },
        { x: 2, y: 2, k: 'shelf', label: '마법서 서가를 살핀다', act: 'shelf' },
        { x: 3, y: 2, k: 'shelf', label: '별자리 서가를 살핀다', act: 'shelf' },
        { x: 4, y: 2, k: 'shelf', label: '고서 서가를 살핀다', act: 'look', note: '손때 묻은 고서가 사슬로 선반에 묶여 있다.' },
        { x: 7, y: 2, k: 'crystal', label: '마력 수정에 손을 댄다', act: 'magic' },
        { x: 9, y: 2, k: 'desk', label: '마법 수업을 신청한다', act: 'magic' },
        { x: 10, y: 2, k: 'desk', label: '열람 책상을 살핀다', act: 'look', note: '펼쳐 둔 책에 붉은 실이 책갈피로 놓여 있다.' },
        { x: 11, y: 2, k: 'shelf', label: '압수 서가를 살핀다', act: 'look', note: '겉장이 거꾸로 꽂힌 책들이 있다. 읽지 말라는 뜻이다.' },
        { x: 12, y: 2, k: 'shelf', label: '지도 서가를 살핀다', act: 'shelf' },
        { x: 13, y: 2, k: 'lantern', label: '독서등을 밝힌다', act: 'look', note: '등잔 기름이 가득 채워져 있다.' },
        { x: 6, y: 3, k: 'starglobe', label: '별 지구의를 돌린다', act: 'magic' },
        { x: 2, y: 3, k: 'cushion', label: '열람 방석에 앉는다', act: 'look', note: '한참 앉아 있어도 허리가 덜 아픈 방석이다.' },
        { x: 12, y: 3, k: 'cushion', label: '열람 방석에 앉는다', act: 'look', note: '창가 방석은 볕이 잘 든다.' },
        { x: 1, y: 4, k: 'chest', label: '사서의 책 상자를 연다', act: 'look', note: '반납되지 않은 책이 몇 권 들어 있다.' }
      ],
      npcs: [{ k: 'mage', x: 5, y: 5, talk: 'mage' }, { k: 'librarian', x: 9, y: 5, talk: 'librarian' }]
    },
    mart: {
      n: '번화가 · 상점', theme: 'temple', floorTiles: ['wood', 'stone'], wallTint: 'rgba(150,110,70,0.28)', w: 15, h: 10,
      rug: false,
      wallDecor: [{ x: 1, y: 0, k: 'banner' }, { x: 4, y: 0, k: 'lantern' }, { x: 7, y: 0, k: 'banner' }, { x: 10, y: 0, k: 'stall' }, { x: 13, y: 0, k: 'lantern' }],
      lights: [{ x: 4, y: 3, r: 2.8 }, { x: 8, y: 3, r: 2.8 }, { x: 12, y: 3, r: 2.8 }],
      objs: [
        { x: 4, y: 2, k: 'desk', label: '값을 흥정한다 (블랙잭)', act: 'bargain' },
        { x: 7, y: 2, k: 'chest', label: '전리품을 정리한다', act: 'sell' },
        { x: 10, y: 2, k: 'shelf', label: '진열대를 살펴본다', act: 'shop' },
        { x: 1, y: 2, k: 'crates', label: '판매 상자를 연다', act: 'look', note: '값표가 붙은 상자가 층층이 쌓여 있다.' },
        { x: 2, y: 2, k: 'barrel', label: '소금 통을 살핀다', act: 'look', note: '뚜껑을 열자 짠 냄새가 확 올라온다.' },
        { x: 12, y: 2, k: 'pottery', label: '향신료 단지를 본다', act: 'look', note: '단지마다 다른 색 뚜껑이 덮여 있다.' },
        { x: 13, y: 2, k: 'stall', label: '노점 천을 살핀다', act: 'look', note: '줄무늬 천이 바람에 조금씩 흔들린다.' },
        { x: 3, y: 3, k: 'barrel', label: '과일 통을 살핀다', act: 'look', note: '사과가 통 위로 삐죽 나와 있다.' },
        { x: 11, y: 3, k: 'crates', label: '배송 상자를 살핀다', act: 'look', note: '다른 마을로 갈 상자에 이름표가 붙어 있다.' },
        { x: 8, y: 3, k: 'pottery', label: '계산대의 단지를 본다', act: 'look', note: '잔돈이 들어 있는 작은 단지다.' }
      ],
      npcs: [{ k: 'merchant', x: 6, y: 5, talk: 'merchant' }, { k: 'bard', x: 9, y: 4, talk: 'bard' }]
    },
    barracks: {
      n: '기사단 연병장', theme: 'temple', floorTiles: ['stone', 'marble'], wallTint: 'rgba(110,110,140,0.30)', w: 15, h: 10,
      rug: false,
      wallDecor: [{ x: 1, y: 0, k: 'banner' }, { x: 3, y: 0, k: 'banner' }, { x: 6, y: 0, k: 'lantern' }, { x: 9, y: 0, k: 'banner' }, { x: 12, y: 0, k: 'banner' }, { x: 14, y: 0, k: 'lantern' }],
      lights: [{ x: 4, y: 3, r: 2.6 }, { x: 10, y: 3, r: 2.6 }],
      objs: [
        { x: 4, y: 2, k: 'statue', label: '훈련용 목인을 친다 (무술 훈련)', act: 'train' },
        { x: 7, y: 2, k: 'desk', label: '대련을 신청한다', act: 'duel' },
        { x: 10, y: 2, k: 'crystal', label: '무기 거치대를 살핀다', act: 'gear' },
        { x: 2, y: 2, k: 'fence', label: '무기 걸이를 본다', act: 'look', note: '창과 검, 방패가 나란히 걸려 있다.' },
        { x: 1, y: 2, k: 'chest', label: '갑옷 상자를 연다', act: 'gear' },
        { x: 12, y: 2, k: 'crates', label: '훈련용 짚단을 본다', act: 'look', note: '짚단에 화살이 여러 개 꽂혀 있다.' },
        { x: 13, y: 2, k: 'barrel', label: '물통을 살핀다', act: 'heal' },
        { x: 5, y: 3, k: 'bench', label: '벤치에 앉아 쉰다', act: 'heal' },
        { x: 9, y: 3, k: 'bench', label: '벤치에 앉아 쉰다', act: 'heal' },
        { x: 2, y: 3, k: 'statue', label: '기사단 석상을 본다', act: 'look', note: '석상의 손에 닳은 흔적이 오래된 세월을 말한다.' },
        { x: 12, y: 3, k: 'fence', label: '연병장 울타리를 본다', act: 'look', note: '울타리에 훈련 기록이 분필로 적혀 있다.' }
      ],
      npcs: [{ k: 'instructor', x: 6, y: 5, talk: 'instructor' }, { k: 'kailyn', x: 9, y: 5, talk: 'kailyn' }]
    },
    smith: {
      n: '브람의 대장간', theme: 'temple', floorTiles: ['stone', 'marble'], wallTint: 'rgba(170,90,50,0.30)', w: 14, h: 10,
      rug: false,
      wallDecor: [{ x: 1, y: 0, k: 'lantern' }, { x: 4, y: 0, k: 'banner' }, { x: 8, y: 0, k: 'rune' }, { x: 12, y: 0, k: 'lantern' }],
      lights: [{ x: 4, y: 3, r: 3.2, c: 'rgba(255,170,90,0.30)' }, { x: 8, y: 3, r: 2.4, c: 'rgba(255,180,110,0.22)' }],
      motes: { n: 8, c: 'rgba(255,180,110,0.55)' },
      objs: [
        { x: 3, y: 2, k: 'forge', label: '용광로에 불을 지핀다', act: 'forge' },
        { x: 6, y: 2, k: 'anvil', label: '모루에서 장비를 점검받는다', act: 'gear' },
        { x: 9, y: 2, k: 'chest', label: '재료 상자를 연다', act: 'mats' },
        { x: 1, y: 2, k: 'barrel', label: '담금통을 살핀다', act: 'look', note: '물이 미지근하다. 방금 쇠를 담갔나 보다.' },
        { x: 2, y: 2, k: 'crates', label: '석탄 상자를 연다', act: 'look', note: '검은 석탄이 가득하다. 손이 까매진다.' },
        { x: 7, y: 2, k: 'ore', label: '광석 더미를 살핀다', act: 'look', note: '철광석과 구리 조각이 섞여 있다.' },
        { x: 11, y: 3, k: 'toolwall', label: '연장 걸이판을 본다', act: 'look', note: '집게·망치·줄이 손때 묻은 채 걸려 있다.' },
        { x: 10, y: 2, k: 'rack', label: '무기 거치대를 본다', act: 'look', note: '담금질을 기다리는 칼날이 걸려 있다.' },
        { x: 11, y: 2, k: 'shelf', label: '연장 선반을 살핀다', act: 'look', note: '집게·망치·줄이 손때 묻은 채 걸려 있다.' },
        { x: 12, y: 2, k: 'lantern', label: '작업등을 밝힌다', act: 'look', note: '불빛이 모루의 흠집을 하나하나 비춘다.' },
        { x: 1, y: 3, k: 'grind', label: '숫돌을 돌린다', act: 'look', note: '물레가 돌아가며 칼날을 간다.' },
        { x: 12, y: 3, k: 'barrel', label: '완성품 통을 본다', act: 'look', note: '말린 못이 통에 가득하다.' }
      ],
      npcs: [{ k: 'smith', x: 6, y: 5, talk: 'smith' }]
    },
    inn: {
      n: '야간 주점 · 여관', theme: 'temple', floorTiles: ['wood', 'marble'], wallTint: 'rgba(120,80,140,0.32)', w: 15, h: 11,
      rug: true, rugCol: 'rgba(74,38,84,0.78)',
      wallDecor: [{ x: 1, y: 0, k: 'lantern' }, { x: 4, y: 0, k: 'harp' }, { x: 7, y: 0, k: 'starlamp' }, { x: 10, y: 0, k: 'banner' }, { x: 13, y: 0, k: 'lantern' }],
      lights: [{ x: 4, y: 3, r: 2.6, c: 'rgba(255,196,140,0.24)' }, { x: 9, y: 3, r: 2.6, c: 'rgba(255,196,140,0.24)' }],
      objs: [
        { x: 4, y: 2, k: 'desk', label: '바에 앉는다', act: 'barkeep' },
        { x: 12, y: 4, k: 'bed', label: '침대를 살핀다', act: 'rest' },
        { x: 7, y: 2, k: 'lantern', label: '별을 본다', act: 'stargaze' },
        { x: 10, y: 2, k: 'chest', label: '뒷골목 상자', act: 'nightshop' },
        { x: 1, y: 2, k: 'barrel', label: '술통을 살핀다', act: 'look', note: '뚜껑을 열자 독한 향이 코를 찌른다.' },
        { x: 2, y: 2, k: 'barrel', label: '술통을 살핀다', act: 'look', note: '오래된 술통에 이름표가 붙어 있다.' },
        { x: 3, y: 2, k: 'teatable', label: '테이블을 살핀다', act: 'look', note: '잔과 주사위가 아무렇게나 놓여 있다.' },
        { x: 6, y: 2, k: 'harp', label: '하프를 튕겨 본다', act: 'art' },
        { x: 12, y: 2, k: 'barrel', label: '빈 술통을 살핀다', act: 'look', note: '바닥에 굴러다니던 통이 세워져 있다.' },
        { x: 13, y: 2, k: 'lantern', label: '벽 등불을 밝힌다', act: 'look', note: '등불이 벽의 그림자를 흔든다.' },
        { x: 3, y: 3, k: 'teatable', label: '구석 자리에 앉는다', act: 'look', note: '가장 조용한 자리다. 손님들이 일부러 비워 둔다.' },
        { x: 11, y: 3, k: 'teatable', label: '창가 자리에 앉는다', act: 'look', note: '창밖으로 별이 보인다.' },
        { x: 14, y: 2, k: 'cushion', label: '방석을 살핀다', act: 'look', note: '밤이 깊어도 자리를 지키는 방석이다.' }
      ],
      npcs: [{ k: 'barkeep', x: 6, y: 5, talk: 'barkeep' }, { k: 'informant', x: 9, y: 5, talk: 'informant' }]
    },
    castle: {
      n: '왕성 · 알현실', theme: 'temple', floorTiles: ['marble', 'stone'], wallTint: 'rgba(160,140,90,0.30)', w: 16, h: 11,
      rug: true, rugCol: 'rgba(126,26,36,0.82)',
      wallDecor: [{ x: 1, y: 0, k: 'banner' }, { x: 4, y: 0, k: 'banner' }, { x: 7, y: 0, k: 'starlamp' }, { x: 9, y: 0, k: 'banner' }, { x: 12, y: 0, k: 'banner' }, { x: 15, y: 0, k: 'starlamp' }],
      lights: [{ x: 8, y: 3, r: 3.6 }, { x: 3, y: 3, r: 2.4 }, { x: 13, y: 3, r: 2.4 }],
      motes: { n: 6, c: 'rgba(255,240,200,0.5)' },
      objs: [
        { x: 8, y: 2, k: 'throne', label: '알현을 청한다', act: 'court' },
        { x: 5, y: 2, k: 'statue', label: '왕가의 석상을 본다', act: 'statue' },
        { x: 11, y: 2, k: 'statue', label: '역대 왕의 석상을 본다', act: 'look', note: '석상 발치에 헌화가 놓여 있다.' },
        { x: 3, y: 2, k: 'crystal', label: '명성을 확인한다', act: 'fame' },
        { x: 13, y: 2, k: 'crystal', label: '별빛 등잔을 본다', act: 'look', note: '수정 등잔이 홀 전체를 은은히 밝힌다.' },
        { x: 1, y: 2, k: 'door', label: '알현실 문을 본다', act: 'look', note: '문 양옆에 왕가 문장이 새겨져 있다.' },
        { x: 15, y: 2, k: 'door', label: '알현실 문을 본다', act: 'look', note: '문 너머로 서기가 서성이는 소리가 들린다.' },
        { x: 2, y: 2, k: 'lantern', label: '촛대를 밝힌다', act: 'look', note: '긴 촛대가 좌우로 늘어서 있다.' },
        { x: 14, y: 2, k: 'lantern', label: '촛대를 밝힌다', act: 'look', note: '촛불이 황금빛으로 흔들린다.' },
        { x: 4, y: 3, k: 'cushion', label: '하객 방석에 앉는다', act: 'look', note: '알현을 기다리는 자리다. 등받이가 높다.' },
        { x: 12, y: 3, k: 'cushion', label: '하객 방석에 앉는다', act: 'look', note: '옆자리 주인은 아직 오지 않았다.' },
        { x: 1, y: 3, k: 'flowpot', label: '홀의 화분을 본다', act: 'look', note: '겨울에도 피는 온실 꽃이다.' },
        { x: 15, y: 3, k: 'flowpot', label: '홀의 화분을 본다', act: 'look', note: '왕성 정원사가 매일 손본다.' }
      ],
      npcs: [{ k: 'prince', x: 6, y: 5, talk: 'prince' }, { k: 'steward', x: 10, y: 5, talk: 'steward' }]
    },
    lea_house: {
      n: '레아의 저택', theme: 'temple', floorTiles: ['wood', 'marble'], wallTint: 'rgba(200,140,160,0.28)', w: 13, h: 10,
      rug: true, rugCol: 'rgba(120,44,68,0.72)',
      wallDecor: [{ x: 1, y: 0, k: 'banner' }, { x: 4, y: 0, k: 'lamp' }, { x: 7, y: 0, k: 'starlamp' }, { x: 10, y: 0, k: 'banner' }, { x: 12, y: 0, k: 'starlamp' }],
      lights: [{ x: 3, y: 3, r: 2.6 }, { x: 9, y: 3, r: 2.6 }],
      objs: [
        { x: 2, y: 2, k: 'mirror', label: '무대 의상을 살펴본다', act: 'gossip' },
        { x: 3, y: 2, k: 'wardrobe', label: '의상장을 연다', act: 'gossip' },
        { x: 5, y: 2, k: 'desk', label: '악보를 넘겨 본다', act: 'art' },
        { x: 7, y: 2, k: 'harp', label: '하프를 퉁겨 본다', act: 'art' },
        { x: 9, y: 2, k: 'crystal', label: '트로피를 본다', act: 'fame' },
        { x: 10, y: 2, k: 'cushion', label: '응접 의자에 앉는다', act: 'gossip' },
        { x: 11, y: 2, k: 'shelf', label: '악보 서가를 살핀다', act: 'look', note: '레아가 손수 필기한 악보가 꽂혀 있다.' },
        { x: 12, y: 2, k: 'lantern', label: '무대 등불을 밝힌다', act: 'look', note: '연습용 무대등이 벽에 걸려 있다.' },
        { x: 10, y: 4, k: 'flowpot', label: '꽃을 살핀다', act: 'gossip' },
        { x: 1, y: 3, k: 'teatable', label: '응접 탁자를 본다', act: 'look', note: '찻잔 두 개가 마주 놓여 있다.' }
      ],
      npcs: [{ k: 'lea', x: 6, y: 5, talk: 'lea' }]
    },
    kailyn_house: {
      n: '카일린의 숙소', theme: 'temple', floorTiles: ['wood', 'cobble'], wallTint: 'rgba(160,90,80,0.28)', w: 13, h: 10,
      rug: true, rugCol: 'rgba(84,58,44,0.72)',
      wallDecor: [{ x: 1, y: 0, k: 'banner' }, { x: 4, y: 0, k: 'lamp' }, { x: 7, y: 0, k: 'banner' }, { x: 10, y: 0, k: 'lamp' }, { x: 12, y: 0, k: 'banner' }],
      lights: [{ x: 3, y: 3, r: 2.4 }, { x: 9, y: 3, r: 2.4 }],
      objs: [
        { x: 2, y: 2, k: 'crates', label: '훈련용 짐을 정리한다', act: 'gear' },
        { x: 3, y: 2, k: 'barrel', label: '물통을 살핀다', act: 'heal' },
        { x: 5, y: 2, k: 'statue', label: '훈련용 목검을 든다', act: 'train' },
        { x: 7, y: 2, k: 'desk', label: '연습 기록을 본다', act: 'gear' },
        { x: 8, y: 2, k: 'wardrobe', label: '갑옷장을 연다', act: 'gear' },
        { x: 10, y: 2, k: 'bed', label: '침상을 정리해 준다', act: 'heal' },
        { x: 11, y: 2, k: 'chest', label: '붕대 상자를 연다', act: 'heal' },
        { x: 12, y: 2, k: 'fence', label: '무기 걸이를 본다', act: 'look', note: '카일린의 검과 방패가 가지런히 걸려 있다.' },
        { x: 9, y: 4, k: 'crystal', label: '무기 거치대를 살핀다', act: 'train' },
        { x: 1, y: 3, k: 'bench', label: '벤치에 앉는다', act: 'look', note: '앉은 자리마다 손때가 배어 있다.' }
      ],
      npcs: [{ k: 'kailyn', x: 6, y: 5, talk: 'kailyn' }]
    },
    luna_house: {
      n: '루나의 서재', theme: 'temple', floorTiles: ['wood', 'stone'], wallTint: 'rgba(110,100,180,0.30)', w: 13, h: 10,
      rug: true, rugCol: 'rgba(48,44,92,0.78)',
      wallDecor: [{ x: 1, y: 0, k: 'starlamp' }, { x: 4, y: 0, k: 'rune' }, { x: 7, y: 0, k: 'starlamp' }, { x: 10, y: 0, k: 'shelf' }, { x: 12, y: 0, k: 'rune' }],
      lights: [{ x: 3, y: 3, r: 2.6, c: 'rgba(200,220,255,0.24)' }, { x: 9, y: 3, r: 2.6, c: 'rgba(200,220,255,0.24)' }],
      motes: { n: 8, c: 'rgba(200,220,255,0.55)' },
      objs: [
        { x: 2, y: 2, k: 'shelf', label: '별자리 책을 꺼낸다', act: 'shelf' },
        { x: 3, y: 2, k: 'shelf', label: '서가를 살핀다', act: 'shelf' },
        { x: 5, y: 2, k: 'desk', label: '수첩을 살펴본다', act: 'schedule' },
        { x: 7, y: 2, k: 'crystal', label: '별빛 수정을 본다', act: 'magic' },
        { x: 9, y: 2, k: 'starglobe', label: '별 지구의를 돌린다', act: 'magic' },
        { x: 10, y: 2, k: 'bed', label: '침상을 정리한다', act: 'heal' },
        { x: 11, y: 2, k: 'lantern', label: '독서등을 밝힌다', act: 'look', note: '푸른 빛이 서가에 오래 머문다.' },
        { x: 12, y: 2, k: 'shelf', label: '관측 일지 서가를 본다', act: 'look', note: '권마다 같은 별이 그려져 있는데, 위치가 조금씩 다르다.' },
        { x: 10, y: 4, k: 'lantern', label: '촛불을 밝힌다', act: 'shelf' },
        { x: 1, y: 3, k: 'cushion', label: '관측 방석에 앉는다', act: 'look', note: '창가에서 하늘이 정면으로 보이는 자리다.' }
      ],
      npcs: [{ k: 'luna', x: 6, y: 5, talk: 'luna' }]
    }
  };
  /* 건물 id → 실내 id */
  var MAP = {
    temple: 'temple', tailor: 'tailor', academy: 'academy', tower: 'tower', mart: 'mart',
    barracks: 'barracks', smith: 'smith', inn: 'inn', castle: 'castle',
    lea_house: 'lea_house', kailyn_house: 'kailyn_house', luna_house: 'luna_house', night: 'inn', guild: 'barracks'
  };

  var ST = null, cv = null, ctx = null, raf = 0, last = 0;
  var T = 32;

  function css() {
    if ($id('inCss')) return;
    var st = document.createElement('style');
    st.id = 'inCss';
    st.textContent =
      '.in-layer{position:fixed;inset:0;z-index:64;display:flex;flex-direction:column;justify-content:center;background:radial-gradient(120% 80% at 50% 0%,#241a34,#0d0914 70%);padding:8px 8px calc(8px + env(safe-area-inset-bottom));gap:7px}' +
      '.in-head{display:flex;align-items:center;gap:8px;padding:2px 4px}' +
      '.in-head b{font:700 16px/1.2 var(--font-title,serif);color:#ffe9bc;letter-spacing:.01em}' +
      '.in-head .in-sub{font-size:11px;color:#b9aed0;margin-left:2px}' +
      '.in-head button{margin-left:auto;padding:7px 12px;border-radius:11px;border:1px solid rgba(255,220,160,.35);background:rgba(255,214,140,.14);color:#ffe9bc;font:600 12px "Pretendard",system-ui,sans-serif;cursor:pointer}' +
      '.in-chips{display:flex;gap:5px;padding:0 2px}' +
      '.in-chips span{flex:1 1 0;min-width:0;display:flex;align-items:center;justify-content:center;gap:4px;padding:4px 4px 3px;border-radius:9px;font:700 10.5px/1.1 "Pretendard",system-ui,sans-serif;white-space:nowrap;border:1px solid rgba(201,162,83,.3);background:rgba(0,0,0,.28);color:#e9d8b6}' +
      '.in-chips b{font-size:12px}' +
      '.in-chips i{font-style:normal;font-weight:600}' +
      '.in-chips .ic-gold{color:#ffe2a0;border-color:rgba(255,206,110,.45)}' +
      '.in-chips .ic-heart{color:#ffc0ce;border-color:rgba(240,130,160,.45)}' +
      '.in-chips .ic-fame{color:#c9d8ff;border-color:rgba(150,180,250,.42)}' +
      '.in-wrap{position:relative;flex:0 1 auto;height:56vh;max-height:56vh;min-height:220px;border-radius:14px;overflow:hidden;border:1px solid rgba(255,220,160,.22);background:#120c18;box-shadow:inset 0 0 40px rgba(0,0,0,.6)}' +
      '.in-wrap canvas{display:block;width:100%;height:100%}' +
      '.in-tip{position:absolute;left:10px;top:8px;padding:5px 9px;border-radius:9px;background:rgba(12,8,18,.6);color:#e9dcc4;font:600 11px "Pretendard",system-ui,sans-serif}' +
      /* 2026-12-13: 문 앞에서 '마을로 나간다' 버튼이 떠도 캔버스·방향키가 위아래로 튀지 않게
         버튼 한 줄 자리(41px)를 늘 비워 둔다. 비었을 때도 같은 높이를 지킨다. */
      '.in-acts{display:flex;align-items:center;gap:6px;overflow-x:auto;overflow-y:hidden;padding:4px 2px 2px;height:41px;min-height:41px;max-height:41px;flex:0 0 auto}' +
      '.in-acts:empty{display:flex}' +
      '.in-acts button{flex:0 0 auto;padding:9px 12px;border-radius:11px;border:1px solid rgba(255,220,160,.3);background:rgba(255,214,140,.12);color:#ffe9bc;font:600 12px "Pretendard",system-ui,sans-serif;cursor:pointer}' +
      '.in-acts button.main{background:linear-gradient(180deg,#ffe2a8,#e8b45f);color:#3a2410;border-color:#b98a42}' +
      /* 실내 요리 진행 — 화덕 위 조리·완성 접시를 보면서 진행률을 본다 */
      '.in-cook{position:absolute;left:8px;right:8px;bottom:8px;z-index:4;padding:7px 9px 8px;border-radius:11px;background:linear-gradient(180deg,rgba(24,17,32,.95),rgba(11,8,16,.97));border:1px solid rgba(255,220,160,.34);box-shadow:0 4px 14px rgba(0,0,0,.45)}' +
      '.in-cook .ic-top{display:flex;align-items:center;gap:6px;font:700 12.5px "Pretendard",system-ui,sans-serif;color:#ffe9bc}' +
      '.in-cook .ic-top em{font-style:normal;font:600 11px "Pretendard",sans-serif;color:#ffd98a;margin-left:2px}' +
      '.in-cook .ic-top button{margin-left:auto;border:none;border-radius:8px;padding:4px 9px;background:rgba(255,220,160,.14);color:#ffe9bc;font:600 11px "Pretendard",sans-serif}' +
      '.in-cook .ic-note{margin:3px 0 5px;font:500 10.5px/1.4 "Pretendard",system-ui,sans-serif;color:#c9bcd4}' +
      '.in-cook .ic-bar{position:relative;height:8px;border-radius:5px;background:rgba(120,96,60,.42);overflow:hidden;border:1px solid rgba(180,140,80,.42)}' +
      '.in-cook .ic-bar i{display:block;height:100%;width:0;background:linear-gradient(90deg,#ffd98a,#ff9c4a);transition:width .12s linear}' +
      '.in-dpad{display:grid;grid-template-columns:repeat(3,54px);grid-template-rows:repeat(3,44px);gap:5px;justify-content:center;padding-bottom:2px}' +
      '.in-dpad button{border-radius:11px;border:1px solid rgba(255,220,160,.28);background:rgba(60,48,88,.7);color:#ffe9bc;font-size:16px;cursor:pointer}' +
      '.in-dpad .sp{visibility:hidden}';
    document.head.appendChild(st);
  }

  function layer() {
    var el = $id('inLayer');
    if (el) return el;
    el = document.createElement('div');
    el.id = 'inLayer'; el.className = 'in-layer'; el.hidden = true;
    el.innerHTML =
      '<div class="in-head"><b id="inTitle">신전</b><span class="in-sub" id="inSub"></span><button id="inOut">나가기</button></div>' +
      '<div class="in-chips" id="inChips"><span class="ic-gold">🪙 <b id="inGold">0</b> G</span><span class="ic-heart">♥ <b id="inAff">50</b> <i>친밀도</i></span><span class="ic-fame">★ <b id="inFame">0</b> <i>명성</i></span></div>' +
      '<div class="in-wrap" id="inWrap"><canvas id="inCanvas" width="720" height="900"></canvas><div class="in-tip" id="inTip">가까이 가면 이야기할 수 있어요</div><div class="in-cook" id="inCook" hidden></div></div>' +
      '<div class="in-acts" id="inActs"></div>' +
      '<div class="in-dpad" id="inDpad">' +
      '<span class="sp"></span><button data-imv="up">▲</button><span class="sp"></span>' +
      '<button data-imv="left">◀</button><span class="sp"></span><button data-imv="right">▶</button>' +
      '<span class="sp"></span><button data-imv="down">▼</button><span class="sp"></span>' +
      '</div>';
    document.body.appendChild(el);
    $id('inOut').onclick = function () { close(); };
    var dpadEl = $id('inDpad');
    if (dpadEl) dpadEl.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    el.querySelectorAll('[data-imv]').forEach(function (b) {
      var dir = b.getAttribute('data-imv');
      var pressed = false, pressT = 0, sx0 = 0, sy0 = 0;
      var down = function (e) {
        if (e) {
          if (e.cancelable && e.preventDefault) e.preventDefault();
          if (e.stopPropagation) e.stopPropagation();
        }
        if (pressed || !ST) return;
        pressed = true; pressT = Date.now(); sx0 = ST.px; sy0 = ST.py;
        ST.held = dir;
        if (e && e.pointerId != null && b.setPointerCapture) { try { b.setPointerCapture(e.pointerId); } catch (er) {} }
      };
      var up = function (e) {
        if (e && e.stopPropagation) e.stopPropagation();
        if (!pressed) return;
        pressed = false;
        if (ST && ST.held === dir) ST.held = null;
        /* 짧게 눌렀는데 한 칸도 못 움직였으면(터치 이벤트가 끊긴 경우 포함) 한 칸 보정 */
        var moved = ST ? (Math.abs(ST.px - sx0) + Math.abs(ST.py - sy0)) : 0;
        if (ST && moved < 0.6 && Date.now() - pressT < 600) inStep(dir);
      };
      b.addEventListener('touchstart', down, { passive: false });
      b.addEventListener('pointerdown', down);
      b.addEventListener('mousedown', down);
      b.addEventListener('touchend', up, { passive: false });
      b.addEventListener('pointerup', up);
      b.addEventListener('mouseup', up);
      b.addEventListener('touchcancel', up);
      b.addEventListener('pointercancel', up);
      b.addEventListener('mouseleave', up);
      b.addEventListener('lostpointercapture', up);
    });
    ['pointerup', 'touchend', 'touchcancel', 'pointercancel', 'mouseup', 'blur'].forEach(function (ev) {
      window.addEventListener(ev, function () { if (ST) ST.held = null; });
    });
    /* 실내에서도 방향키 — 마을과 같은 규칙 */
    var IMV = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right',
      w: 'up', s: 'down', a: 'left', d: 'right' };
    document.addEventListener('keydown', function (e) {
      var L = $id('inLayer');
      if (!L || L.hidden || !ST || !IMV[e.key]) return;
      ST.held = IMV[e.key]; e.preventDefault();
    });
    document.addEventListener('keyup', function (e) {
      if (ST && IMV[e.key] && ST.held === IMV[e.key]) ST.held = null;
    });
    return el;
  }
  /* 방향 버튼 한 번 = 한 칸 (터치가 끊겨도 확실히 걷는다) */
  function inStep(dir) {
    if (!ST || ST.asleep || (ST.walk && ST.walk.length)) return;
    var d = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[dir];
    if (!d) return;
    var nx = Math.round(ST.px) + d[0], ny = Math.round(ST.py) + d[1];
    if (blocked(nx, ny)) return;
    ST.px = nx; ST.py = ny;
    if (d[0]) { ST.dir = 'side'; ST.face = d[0] > 0 ? 1 : -1; }
    else ST.dir = d[1] < 0 ? 'up' : 'down';
  }

  function blocked(x, y) {
    if (!ST) return true;
    var r = ST.room;
    if (r.rv && window.RG_RV && RG_RV.roomBlocked) return RG_RV.roomBlocked(ST, x, y);
    var wy = r.wallY || 2;
    if (x < 1 || y < wy || x > r.w - 2 || y > r.h - 2) return true;
    for (var i = 0; i < r.objs.length; i++) {
      var o = r.objs[i];
      if (o.x === x && o.y === y) return true;
    }
    for (var j = 0; j < r.npcs.length; j++) {
      if (r.npcs[j].x === x && r.npcs[j].y === y) return true;
    }
    return false;
  }

  /* 방이 휑해 보이지 않게 방 성격에 맞는 소품을 앞쪽 빈 칸에 하나씩 더 둔다
     (이미 같은 소품이 있거나 칸이 막혀 있으면 건너뜀) */
  var FURN = {
    temple: [['lantern', '촛불을 밝힌다', '촛농이 굳은 자리에 불을 새로 붙였다.'], ['prayer', '방석을 살핀다', '앉은 자리마다 자리가 패어 있다.']],
    byeolbit: [['lantern', '촛불을 밝힌다', '작은 불빛이 방을 고르게 밝힌다.'], ['prayer', '방석을 살핀다', '조용히 앉기 좋은 자리다.']],
    port: [['barrel', '통을 살핀다', '뚜껑을 열자 바다 냄새가 난다.'], ['crates', '상자를 살핀다', '항구에서 온 짐이 들어 있다.']],
    onsen: [['lantern', '등불을 밝힌다', '따뜻한 빛이 김이랑 섞인다.'], ['prayer', '방석에 앉는다', '앉으면 온기가 올라온다.']],
    desert: [['pottery', '단지를 살핀다', '뚜껑을 열자 향신료 냄새가 훅 끼친다.'], ['prayer', '쿠션에 앉는다', '앉으면 모래 냄새가 난다.']],
    sky: [['starlamp', '별등을 밝힌다', '푸른 빛이 바닥에 잔잔히 깔린다.'], ['crystal', '수정을 살핀다', '손을 대면 은은하게 울린다.']],
    home: []
  };
  /* 별빛 왕도 건물은 테마가 같아도 성격이 다르므로 방별로 따로 둔다 */
  var FURN_BY_ROOM = {
    smith: [['barrel', '담금통을 살핀다', '물이 미지근하다. 방금 쇠를 담갔나 보다.'], ['ore', '광석 더미를 살핀다', '철광석과 구리 조각이 섞여 있다.']],
    barracks: [['crates', '훈련용 짚단을 본다', '짚단에 화살이 여러 개 꽂혀 있다.'], ['barrel', '물통을 살핀다', '훈련 뒤에 마실 물이 준비되어 있다.']],
    mart: [['crates', '판매 상자를 연다', '값표를 붙인 상자가 층층이 쌓여 있다.'], ['barrel', '과일 통을 살핀다', '과일이 통 위로 소복이 나와 있다.']],
    inn: [['teatable', '구석 자리를 본다', '가장 조용한 자리다. 손님들이 일부러 비워 둔다.'], ['barrel', '술통을 살핀다', '오래된 술통에 이름표가 붙어 있다.']],
    temple: [['lantern', '향초를 밝힌다', '향초 연기가 제단 쪽으로 흐른다.'], ['prayer', '기도 방석을 살핀다', '무릎을 대는 자리가 낡아 있다.']],
    tailor: [['crates', '원단 상자를 연다', '새로 들어온 겨울 천이 종이에 싸여 있다.'], ['prayer', '손님 의자를 본다', '등받이가 반듯하게 허리를 받쳐 준다.']],
    academy: [['prayer', '수업 방석을 본다', '앉은 자리마다 자리가 패어 있다.'], ['desk', '필기 도구를 살핀다', '잉크병과 깃펜이 가지런히 놓여 있다.']],
    tower: [['prayer', '열람 방석을 본다', '한참 앉아 있어도 허리가 덜 아프다.'], ['lantern', '독서등을 살핀다', '등잔 기름이 가득 채워져 있다.']],
    castle: [['prayer', '하객 방석을 본다', '알현을 기다리는 자리다. 등받이가 높다.'], ['lantern', '촛대를 밝힌다', '촛불이 평금빛으로 흔들린다.']],
    lea_house: [['teatable', '응접 탁자를 본다', '찻잔 두 개가 마주 놓여 있다.'], ['prayer', '응접 의자를 본다', '무대를 보는 자리에서 가장 가깝다.']],
    kailyn_house: [['crates', '훈련용 짐을 본다', '목검과 붕대가 함께 묶여 있다.'], ['barrel', '물통을 살핀다', '수건이 통 위에 얹혀 있다.']],
    luna_house: [['prayer', '관측 방석을 본다', '창가에서 하늘이 정면으로 보인다.'], ['lantern', '촛불을 밝힌다', '푸른 빛이 서가에 오래 머문다.']]
  };
  function enrichRoom(r, rid) {
    if (!r || r._furnished) return;
    r._furnished = 1;
    if (r.bgImg) return;      /* 그림 배경 방은 그림 속 가구가 곧 배치도다 */
    var pool = FURN_BY_ROOM[rid || ''] || FURN[r.theme || 'temple'] || [];
    if (!pool.length) return;
    var slots = [[4, r.h - 4], [r.w - 5, r.h - 4]];
    var n = 0;
    for (var i = 0; i < pool.length && n < slots.length; i++) {
      var f = pool[i];
      var s = slots[n];
      if (s[1] < 3) continue;
      var clash = false;
      r.objs.forEach(function (o) { if (o.x === s[0] && o.y === s[1]) clash = true; });
      (r.npcs || []).forEach(function (o) { if (o.x === s[0] && o.y === s[1]) clash = true; });
      if (clash) continue;
      r.objs.push({ x: s[0], y: s[1], k: f[0], label: f[1], act: 'look', note: f[2] });
      n++;
    }
  }

  /* 방에 켜고 끌 수 있는 등불이 하나도 없으면 벽가에 등잔을 하나 둔다 —
     모든 실내(상점·연병장·여관·라이벌 집·별장 등)에서 전등이 실제로 작동하게 */
  function ensureRoomLight(r) {
    if (!r || r._lightDone) return;
    if (r.rv) { r._lightDone = 1; return; }
    r._lightDone = 1;
    if (!r.objs) r.objs = [];
    var has = false;
    r.objs.forEach(function (o) { if (PROP_TOGGLE[o.k]) has = true; });
    if (has) return;
    var wy = r.wallY || 2;
    var cands = [];
    /* 벽 아랫줄 → 그 아래줄 순서로 빈 칸을 찾는다 (가장자리부터) */
    [wy, wy + 1].forEach(function (yy) {
      if (yy < 1 || yy > r.h - 2) return;
      for (var d = 0; d < r.w; d++) {
        var xs = [1 + d, r.w - 2 - d];
        for (var k = 0; k < xs.length; k++) {
          var xx = xs[k];
          if (xx < 1 || xx > r.w - 2) continue;
          if (cands.some(function (c) { return c[0] === xx && c[1] === yy; })) continue;
          cands.push([xx, yy]);
        }
      }
    });
    for (var i = 0; i < cands.length; i++) {
      var c = cands[i];
      var clash = false;
      (r.objs || []).forEach(function (o) { if (o.x === c[0] && o.y === c[1]) clash = true; });
      (r.npcs || []).forEach(function (n) { if (n.x === c[0] && n.y === c[1]) clash = true; });
      if (clash) continue;
      r.objs.push({ x: c[0], y: c[1], k: 'lantern', label: '벽 등잔에 불을 밝힌다', act: 'look', note: '등잔 기름이 반쯤 남아 있다. 심지를 조금 다듬으면 잘 탈 것 같다.' });      break;
    }
  }

  function open(bid) {
    var rid = MAP[bid] || bid;
    var room = ROOMS[rid];
    if (!room) return false;
    /* 내 방은 들어올 때마다 지금 아빠 직업에 맞춰 다시 꾸린다 */
    if (rid === 'home' && window.RG_STAGE2 && RG_STAGE2.refreshMyRoom) { try { RG_STAGE2.refreshMyRoom(); } catch (eR) {} }
    enrichRoom(room, rid);
    ensureRoomLight(room);
    css();
    var tl0 = $id('townLayer'); if (tl0) tl0.hidden = true;
    layer().hidden = false;
    $id('inTitle').textContent = room.n;
    var s = S();
    $id('inSub').textContent = s ? (s.name ? s.name + ' · ' : '') + (s.age + '세 · ' + (s.month) + '월') : '';
    /* 4단계 — 내 방 상단 칩(소지금·친밀도·명성) */
    try {
      if (s) {
        if ($id('inGold')) $id('inGold').textContent = RG.fmt ? RG.fmt(s.gold || 0) : (s.gold || 0);
        if ($id('inAff')) $id('inAff').textContent = (s.aff == null ? 50 : s.aff);
        if ($id('inFame')) $id('inFame').textContent = (s.fame || 0);
      }
    } catch (eCh) {}
    /* 방마다 맞는 안내: 내 방은 꾸미기, 사람이 없는 방은 가구 살펴보기 */
    var tipEl = $id('inTip');
    if (tipEl) {
      if (rid === 'home') tipEl.textContent = '가구·장식에 다가가 살펴보거나 방 꾸미기로 바꿀 수 있어요';
      else if (!room.npcs || !room.npcs.length) tipEl.textContent = '가구에 다가가 살펴볼 수 있어요';
      else tipEl.textContent = '가까이 가면 이야기할 수 있어요';
    }
    var sow = 0;
    try { sow = window.RG_VILLAGE ? 1 : 0; } catch (e) {}
    /* 단골 — 이 방을 몇 번째 들어왔는지 센다 (여관·가게 주인의 반응) */
    try {
      var _s0 = S();
      if (_s0) {
        if (!_s0.visits || typeof _s0.visits !== 'object') _s0.visits = {};
        _s0.visits[rid] = (_s0.visits[rid] || 0) + 1;
        try { RG.save && RG.save(); } catch (e) {}
      }
    } catch (e) {}
    ST = { room: room, id: rid, bid: bid, px: room.w / 2, py: room.h - 2.6, dir: (rid === 'home' ? 'down' : 'up'), face: 1,
      held: null, moving: false, bob: 0, t: 0, pet: { x: room.w / 2 + 1, y: room.h - 3.6 },
      bg: null, ts: T, ox: 0, oy: 0, nearKey: '', cd: performance.now() + 450, lookObj: null,
      walk: null, asleep: null, sleepInfo: null, bubble: null };
    cv = $id('inCanvas');
    var _ab = $id('inActs'); if (_ab) _ab.innerHTML = '';
    paintBg();
    resizeCanvas();
    refreshActs();
    last = performance.now();
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(loop);
    /* 실내 곡도 공용 전환기로 — 예전엔 RG_AUDIO.bgm('mansion') 을 직접 불러
       기본 bgm.mp3 이 꺼지지 않은 채 겹쳐 울렸다 */
    try {
      if (typeof RG !== 'undefined' && RG.bgmScene) RG.bgmScene('mansion');
      else if (window.RG_AUDIO) RG_AUDIO.bgm('mansion');
    } catch (e) {}
    try { if (RG_AUDIO) RG_AUDIO.sfx('ok'); } catch (e) {}
    return true;
  }

  function close() {
    var st0 = ST;
    /* 요리 중에 방을 나가면 조리를 그만 둔다 (재료·보상은 마지막에만) */
    if (st0 && st0.cook && window.RG_LIFE && RG_LIFE.cancelCook) { try { RG_LIFE.cancelCook(); } catch (eCk) {} }
    var el = $id('inLayer');
    if (el) el.hidden = true;
    cancelAnimationFrame(raf); raf = 0;
    ST = null;
    try { if (RG_AUDIO) RG_AUDIO.sfx('click'); } catch (e) {}
    try { RG.closeSheet && RG.closeSheet(); } catch (e) {}
    /* 마을로 복귀 — 문 바로 앞(남쪽) 칸에 서서 아래를 본다.
       문 앞에서 다시 위를 누르고 있어도 곧바로 재입장하지 않도록 잠깐 잠근다(exitLk). */
    try {
      var tl = $id('townLayer'); if (tl) tl.hidden = false;
      var bid = st0 && (st0.bid || st0.id);
      if (window.RG_VILLAGE && RG_VILLAGE.leaveRoom) RG_VILLAGE.leaveRoom(bid || 'home');
      else if (window.RG_VILLAGE && RG_VILLAGE.showTown) RG_VILLAGE.showTown();
      if (window.RG_VILLAGE && RG_VILLAGE.exitGrace) RG_VILLAGE.exitGrace(1400);
      /* 문 밖으로 나온 화면을 바로 한 번 다시 그려 카메라·충돌을 맞춘다 */
      if (window.RG_VILLAGE && RG_VILLAGE.showTown) RG_VILLAGE.showTown();
    } catch (e) {}
    /* 방에서 나오면 마을 곡으로 돌아온다 (예전엔 실내 곡이 그대로 남았다) */
    try {
      var tid = (window.RG_TOWN && RG_TOWN.id && RG_TOWN.id()) || 'byeolbit';
      var sc = (tid === 'night') ? 'night' : 'village';
      if (typeof RG !== 'undefined' && RG.bgmScene) RG.bgmScene(sc);
      else if (window.RG_AUDIO) RG_AUDIO.bgm(sc);
    } catch (e) {}
  }

  function resizeCanvas() {
    if (!cv || !ST) return;
    var wrap = $id('inWrap');
    var w = wrap.clientWidth, h = wrap.clientHeight;
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
    cv.style.width = w + 'px'; cv.style.height = h + 'px';
    ctx = cv.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.imageSmoothingEnabled = false;
    ST.vw = w; ST.vh = h;
  }

  var FLOOR_BY_THEME = {
    temple: ['stone', 'marble'],
    byeolbit: ['stone', 'marble'],
    port: ['wood', 'stone'],
    onsen: ['wood', 'stone'],
    desert: ['sand', 'stone'],
    sky: ['pearl', 'cloud'],
    home: ['wood', 'marble']
  };
  var WALL_BY_THEME = {
    temple: ['rgba(56,42,70,0.50)', 'rgba(150,132,160,0.26)'],
    byeolbit: ['rgba(58,42,74,0.5)', 'rgba(120,100,140,0.26)'],
    port: ['rgba(30,58,80,0.5)', 'rgba(90,150,190,0.26)'],
    onsen: ['rgba(58,44,38,0.5)', 'rgba(190,140,100,0.26)'],
    desert: ['rgba(74,48,28,0.5)', 'rgba(210,160,90,0.28)'],
    sky: ['rgba(40,52,92,0.5)', 'rgba(150,190,240,0.26)'],
    home: ['rgba(46,34,50,0.5)', 'rgba(190,150,110,0.24)']
  };
  /* 내 방 배경 그림(직업별) — 14×11 방 칸에 꽉 차게 잘라 넣는다(cover) */
  var bgImgs = {};
  function roomBgImage(key, cb) {
    if (!key) return null;
    var rec = bgImgs[key];
    if (rec && rec.ok) return rec.img;
    if (rec && rec.loading) { if (cb) rec.cbs.push(cb); return null; }
    rec = bgImgs[key] = { img: new Image(), ok: false, loading: true, cbs: cb ? [cb] : [] };
    rec.img.onload = function () {
      rec.ok = rec.img.naturalWidth > 0; rec.loading = false;
      var list = rec.cbs; rec.cbs = [];
      list.forEach(function (fn) { try { fn(); } catch (e) {} });
    };
    rec.img.onerror = function () { rec.ok = false; rec.loading = false; rec.cbs = []; };
    try { rec.img.src = (typeof window.A === 'function') ? window.A(key) : key; } catch (e) { rec.loading = false; }
    return null;
  }

  function paintBg() {
    var r = ST.room, p = P();
    var c = p.make(r.w * T, r.h * T), g = p.fit(c.getContext('2d'), false);
    var theme = r.theme || 'byeolbit';
    /* 내 방 — 직업별로 그려 둔 방 그림을 깐다 (없으면 예전 방식으로 직접 그린다) */
    if (r.bgImg) {
      var _im = roomBgImage(r.bgImg, function () { if (ST && ST.room === r) paintBg(); });
      if (_im) {
        var iw = _im.naturalWidth, ih = _im.naturalHeight;
        var k2 = Math.max(c.width / iw, c.height / ih);
        g.imageSmoothingEnabled = true;
        g.drawImage(_im, (c.width - iw * k2) / 2, (c.height - ih * k2) / 2, iw * k2, ih * k2);
        g.imageSmoothingEnabled = false;
        /* 방 분위기에 맞는 빛 번짐 한 겹 */
        if (r.bgTint) { g.fillStyle = r.bgTint; g.fillRect(0, 0, c.width, c.height); }
        if (!r.rv) paintOverlay(g, r, theme);
        ST.bg = c;
        return;
      }
    }
    var tiles = FLOOR_BY_THEME[theme] || ['stone'];
    var fl = (r.floorTiles && r.floorTiles.length) ? r.floorTiles
      : (r.floorImg ? [r.floorImg]
      : (r.floor === 'wood' ? ['wood']
      : (r.floor === 'marble' ? [tiles[1] || tiles[0]] : tiles)));
    var pat = r.floorPattern || (fl.length > 1 ? 'checker' : 'plain');
    var wallCols = (r.wallCols && r.wallCols.length === 2) ? r.wallCols : (WALL_BY_THEME[theme] || WALL_BY_THEME.byeolbit);
    var wallTile = r.wallTile || ((theme === 'port' || theme === 'onsen' || theme === 'home') ? 'wood' : 'stone');
    function imgTile(kind, x, y, v) {
      var im = null;
      try { im = window.RG_A2 && RG_A2.get('tile.' + kind); } catch (e) {}
      if (im && im.naturalWidth) g.drawImage(im, x * T, y * T, T, T);
      else p.tile(g, 'temple', kind === 'sand' ? 'path' : (kind === 'wood' ? 'stone' : 'stone'), x, y, v);
    }
    /* 바닥 */
    for (var y = 0; y < r.h; y++) for (var x = 0; x < r.w; x++) {
      if (y < 2) {
        imgTile(wallTile, x, y, (x + y) % 3);
        g.fillStyle = wallCols[0]; g.fillRect(x * T, y * T, T, T);
      } else if (y >= r.h - 1) {
        imgTile('stone', x, y, (x + y) % 3);
        g.fillStyle = 'rgba(16,11,22,0.66)'; g.fillRect(x * T, y * T, T, T);
      } else {
        imgTile(fl[0], x, y, (x * 3 + y) % 4);
        if (pat === 'checker') {
          g.fillStyle = ((x + y) % 2) ? 'rgba(255,242,218,0.055)' : 'rgba(24,14,22,0.05)';
          g.fillRect(x * T, y * T, T, T);
        }
      }
    }
    /* 바닥 전체 색조 — 방마다 다른 온도 (별장: 따뜻한 원목 톤) */
    if (r.floorTint) { g.fillStyle = r.floorTint; g.fillRect(0, T * 2, r.w * T, (r.h - 2) * T); }
    /* 바닥 나뭇결 — 별장은 판자 이음선을 직접 그려 따뜻하게 */
    if (r.planks) {
      for (var py2 = 2; py2 < r.h; py2++) {
        for (var px3 = 0; px3 < r.w; px3++) {
          var yy2 = py2 * T, xx2 = px3 * T;
          g.fillStyle = ((px3 + py2) % 2) ? 'rgba(120,78,42,0.16)' : 'rgba(96,60,30,0.10)';
          g.fillRect(xx2, yy2, T, T);
          g.fillStyle = 'rgba(60,36,16,0.30)'; g.fillRect(xx2, yy2 + T - 1, T, 2);
          g.fillStyle = 'rgba(255,224,180,0.10)'; g.fillRect(xx2, yy2, T, 1);
          if (P().hash(px3, py2) > 0.72) {
            g.fillStyle = 'rgba(72,44,22,0.22)';
            g.fillRect(xx2 + 6 + Math.floor(P().hash(py2, px3) * 16), yy2 + 8, 6, 2);
          }
        }
      }
    }
    /* 벽 마감: 회벽 패널 · 나무 기둥 · 하단 걸레받이 */
    g.fillStyle = wallCols[1];
    g.fillRect(0, 0, r.w * T, T * 2);
    /* 회벽 질감 */
    for (var wy = 0; wy < T * 2; wy += 3) {
      for (var wx2 = 0; wx2 < r.w * T; wx2 += 7) {
        var hv = P().hash(wx2, wy);
        if (hv > 0.72) {
          g.fillStyle = 'rgba(255,246,222,' + (0.03 + hv * 0.04).toFixed(3) + ')';
          g.fillRect(wx2, wy, 5, 2);
        } else if (hv < 0.2) {
          g.fillStyle = 'rgba(20,12,20,0.05)';
          g.fillRect(wx2, wy, 4, 2);
        }
      }
    }
    /* 하단 걸레받이 (나무) */
    var baseH = Math.round(Math.max(8, tsLike()));
    function tsLike() { return T * 0.5; }
    g.fillStyle = theme === 'onsen' || theme === 'port' || theme === 'home' ? '#4a3120' : '#3c2c22';
    g.fillRect(0, T * 2 - baseH, r.w * T, baseH);
    g.fillStyle = 'rgba(255,232,190,0.18)';
    g.fillRect(0, T * 2 - baseH, r.w * T, 2);
    g.fillStyle = 'rgba(0,0,0,0.28)';
    g.fillRect(0, T * 2 - 2, r.w * T, 2);
    /* 나무 기둥 */
    for (var bx = 0; bx <= r.w; bx += 3) {
      g.fillStyle = 'rgba(48,32,24,0.55)';
      g.fillRect(bx * T, 0, 5, T * 2 - baseH);
      g.fillStyle = 'rgba(255,236,200,0.13)';
      g.fillRect(bx * T + 5, 0, 2, T * 2 - baseH);
    }
    /* 창: 테마별 프레임 — 벽 장식이 놓인 칸은 비워 겹치지 않게 한다 */
    for (var wx0 = 1; wx0 < r.w - 2; wx0 += 4) {
      var _taken = false;
      (r.wallDecor || []).forEach(function (d) { if (d.x === wx0) _taken = true; });
      if (_taken) continue;
      var px0 = wx0 * T + 7, py0 = 7, ww = T - 14, wh = T + 4;
      g.fillStyle = 'rgba(40,24,16,0.75)';
      g.fillRect(px0 - 4, py0 - 4, ww + 8, wh + 8);
      var sky = g.createLinearGradient(px0, py0, px0, py0 + wh);
      /* 방마다 창밖 풍경 — r.windowSky(2색)가 있으면 그 색으로 (별장: 노을 바다) */
      if (r.windowSky && r.windowSky.length === 2) { sky.addColorStop(0, r.windowSky[0]); sky.addColorStop(1, r.windowSky[1]); }
      else if (theme === 'sky') { sky.addColorStop(0, '#a8c8f8'); sky.addColorStop(1, '#e6f2ff'); }
      else if (theme === 'desert') { sky.addColorStop(0, '#ffcf7a'); sky.addColorStop(1, '#f6a94e'); }
      else if (theme === 'onsen') { sky.addColorStop(0, '#c4e0da'); sky.addColorStop(1, '#98bcb4'); }
      else { sky.addColorStop(0, '#93bde4'); sky.addColorStop(1, '#d6e9ff'); }
      g.fillStyle = sky; g.fillRect(px0, py0, ww, wh);
      /* 노을 바다 — 해·수평선 (별장 창). r.windowSea 방만 */
      if (r.windowSea) {
        var hz = py0 + wh * 0.58;
        g.fillStyle = 'rgba(186,92,78,0.55)'; g.fillRect(px0, hz, ww, py0 + wh - hz);
        g.fillStyle = 'rgba(255,238,180,0.88)';
        g.beginPath(); g.arc(px0 + ww * 0.5, hz - wh * 0.07, wh * 0.13, 0, 7); g.fill();
        g.fillStyle = 'rgba(255,226,170,0.5)';
        for (var wq = 0; wq < 3; wq++) g.fillRect(px0 + 2 + wq * 6, hz + 3 + wq * 4, ww - 6 - wq * 4, 1);
      }
      g.fillStyle = 'rgba(30,18,12,0.7)';
      g.fillRect(px0 + Math.round(ww / 2) - 1, py0, 2, wh);
      g.fillRect(px0, py0 + Math.round(wh / 2) - 1, ww, 2);
      g.fillStyle = 'rgba(255,246,220,0.45)';
      g.fillRect(px0 - 3, py0 + wh + 1, ww + 6, 2);
      /* 커튼 */
      g.fillStyle = r.curtain || (theme === 'sky' ? 'rgba(180,215,255,0.55)' : 'rgba(196,120,96,0.55)');
      g.fillRect(px0 - 6, py0 - 2, 5, wh + 6);
      g.fillRect(px0 + ww + 1, py0 - 2, 5, wh + 6);
    }
    /* 벽 장식 */
    if (r.wallDecor) {
      r.wallDecor.forEach(function (d) {
        var px = d.x * T, py = d.y * T;
        var im = null;
        var _wallSub = { lantern: 'candle', lamp: 'candle', rune: 'plaque', net: 'plaque', wheel: 'grind', rug: 'plaque', flowpot: 'vase' };
        if (_wallSub[d.k]) { try { im = P().prop(_wallSub[d.k], 'temple', 0); } catch (er) { im = null; } }
        if (!im) { try { im = window.RG_A2 && RG_A2.get('prop.' + d.k); } catch (e) {} }
        if (!im || !im.naturalWidth) { try { im = P().prop(d.k, 'temple', 0); } catch (er) { im = null; } }
        if (im && im.naturalWidth) {
          /* 벽 높이를 넘는 장식은 위가 잘리지 않게 줄여서 한 칸 안에 넣는다 */
          var dsc = Math.min(1, (T * 0.96) / im.height);
          var dw = Math.round(im.width * dsc), dh = Math.round(im.height * dsc);
          g.drawImage(im, Math.round(px + T / 2 - dw / 2), Math.round(py + T - dh), dw, dh);
        }
      });
    }
    /* 마법진 — 방 바닥에 깔리는 룬 원 (마법사 방) */
    if (r.decal === 'rune') drawRuneDecal(g, r);
    /* 바닥 융단 — 실내마다 다른 무늬 (그림자 없는 평면 패턴) */
    if (r.rug === true || (r.rug !== false && (theme === 'desert' || theme === 'home' || theme === 'byeolbit'))) {
      var _rb = r.rugBox || null;
      var rw2 = _rb ? _rb[2] * T : (r.w - 9) * T, rh2 = _rb ? _rb[3] * T : Math.max(T * 2, (r.h - 9) * T);
      var rx2 = _rb ? Math.round(_rb[0] * T) : Math.round((r.w * T - rw2) / 2), ry2 = _rb ? Math.round(_rb[1] * T) : T * 5;
      var rugCol = r.rugCol || (theme === 'desert' ? 'rgba(126,44,40,0.9)' : 'rgba(96,42,60,0.88)');
      g.fillStyle = rugCol;
      g.fillRect(rx2, ry2, rw2, rh2);
      /* 술 장식 */
      g.fillStyle = 'rgba(255,236,200,0.35)';
      for (var fr = 0; fr < rw2; fr += 9) { g.fillRect(rx2 + fr, ry2 - 3, 4, 3); g.fillRect(rx2 + fr, ry2 + rh2, 4, 3); }
      g.strokeStyle = theme === 'desert' ? 'rgba(240,196,120,0.55)' : 'rgba(232,190,130,0.45)';
      g.lineWidth = 3;
      g.strokeRect(rx2 + 5, ry2 + 5, rw2 - 10, rh2 - 10);
      g.strokeRect(rx2 + 12, ry2 + 12, rw2 - 24, rh2 - 24);
      /* 중앙 마름모 */
      var cxr = rx2 + rw2 / 2, cyr = ry2 + rh2 / 2;
      g.beginPath();
      g.moveTo(cxr, cyr - rh2 * 0.22); g.lineTo(cxr + rw2 * 0.16, cyr);
      g.lineTo(cxr, cyr + rh2 * 0.22); g.lineTo(cxr - rw2 * 0.16, cyr); g.closePath();
      g.stroke();
    }
    /* 바닥 가장자리 그림자 */
    paintOverlay(g, r, theme);
    ST.bg = c;
  }

  /* 배경 그림을 깐 뒤에도 필요한 마감 — 조명 웅덩이 · 출구 문 · 바닥 그림자 */
  function paintOverlay(g, r, theme) {
    var T2 = T;
    var wy = r.wallY || 2;
    var eg = g.createLinearGradient(0, T2 * wy, 0, T2 * wy + 18);
    eg.addColorStop(0, 'rgba(0,0,0,0.30)'); eg.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = eg; g.fillRect(0, T2 * wy, r.w * T2, 18);
    /* 조명 웅덩이 */
    (r.lights || []).forEach(function (l) {
      var lx = l.x * T2 + T2 / 2, ly = l.y * T2 + T2 / 2, lr = (l.r || 2.4) * T2;
      var lg = g.createRadialGradient(lx, ly, 4, lx, ly, lr);
      lg.addColorStop(0, l.c || 'rgba(255,226,160,0.24)');
      lg.addColorStop(1, 'rgba(255,220,150,0)');
      g.fillStyle = lg; g.beginPath(); g.arc(lx, ly, lr, 0, 7); g.fill();
    });
    /* 출구 — 아래 가운데 나무 문 */
    var ex = r.exitX || Math.floor(r.w / 2);
    r.exitX = ex;
    var dcm = null;
    try { dcm = window.RG_A2 && RG_A2.get('prop.door'); } catch (e) {}
    var dx0 = ex * T2 - T2 * 0.4, dy0 = (r.h - 1) * T2 - T2 * 0.7;
    if (dcm && dcm.naturalWidth) {
      g.drawImage(dcm, Math.round(dx0), Math.round(dy0), Math.round(dcm.width * 0.9), Math.round(dcm.height * 0.9));
    } else {
      g.fillStyle = '#4a3220'; g.fillRect(dx0, dy0, T2 * 1.8, T2 * 1.5);
      g.fillStyle = 'rgba(255,214,120,0.30)'; g.fillRect(dx0 + 4, dy0 + 4, T2 * 1.8 - 8, 3);
    }
    if (ST) ST.exitX = ex;
  }

  /* 방 바닥 룬 마법진 — 원·눈금·삼각형과 별을 발광으로 그린다 (용량 0) */
  function drawRuneDecal(g, r) {
    var at = r.decalAt || [r.w / 2, r.h * 0.62];
    var cx = at[0] * T, cy = at[1] * T, R = (r.decalR || 2.05) * T;
    g.save();
    g.globalCompositeOperation = 'lighter';
    for (var i = 0; i < 3; i++) {
      g.strokeStyle = 'rgba(150,120,255,' + (0.30 - i * 0.07).toFixed(2) + ')';
      g.lineWidth = 2;
      g.beginPath(); g.arc(cx, cy, R - i * 9, 0, 7); g.stroke();
    }
    for (var a = 0; a < 12; a++) {
      var ang = a * Math.PI / 6;
      var x1 = cx + Math.cos(ang) * (R - 3), y1 = cy + Math.sin(ang) * (R - 3);
      var x2 = cx + Math.cos(ang) * (R - 15), y2 = cy + Math.sin(ang) * (R - 15);
      g.strokeStyle = 'rgba(190,160,255,0.34)'; g.lineWidth = 2;
      g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke();
      if (a % 3 === 0) { g.fillStyle = 'rgba(226,242,255,0.60)'; g.fillRect(Math.round(x1) - 1, Math.round(y1) - 1, 3, 3); }
    }
    g.strokeStyle = 'rgba(150,200,255,0.26)'; g.lineWidth = 2;
    g.beginPath();
    for (var k = 0; k < 3; k++) {
      var a2 = -Math.PI / 2 + k * 2 * Math.PI / 3;
      var px2 = cx + Math.cos(a2) * (R - 18), py2 = cy + Math.sin(a2) * (R - 18);
      if (k === 0) g.moveTo(px2, py2); else g.lineTo(px2, py2);
    }
    g.closePath(); g.stroke();
    /* 가운데 작은 별 */
    g.fillStyle = 'rgba(210,235,255,0.55)';
    g.fillRect(Math.round(cx) - 1, Math.round(cy) - 6, 3, 13);
    g.fillRect(Math.round(cx) - 6, Math.round(cy) - 1, 13, 3);
    g.restore();
  }

  function drawPet(g, x, y, t) {
    if (!window.RG_PET || !RG_PET.hasPet || !RG_PET.hasPet()) return;
    /* 4단계 — 16비트 내 방(rvScale)에서는 고해상도 스탠딩 펫으로 선명하게 */
    if (ST.room && ST.room.rvScale && RG_PET.drawBig) {
      var gb = (window.RG && RG.stageOf) ? RG.stageOf((RG.S && RG.S.age) || 10) : 'child';
      var gf = gb === 'child' ? 1.5 : (gb === 'teen' ? 1.62 : 1.72);
      var hpx = (ST.tsDyn || 32) * gf * (ST.room.rvScale || 1) * 0.40;
      if (RG_PET.drawBig(g, x, y, t, hpx, ST.moving, ST.dir === 'side' && ST.face > 0)) return;
    }
    RG_PET.drawFollow(g, x, y, t, ST.moving, ST.dir === 'side' && ST.face > 0);
  }

  /* 집사 알프레드 — 전용 16비트 스프라이트(1장) */
  var _bt = null;
  function butlerSprite() {
    if (_bt && _bt.ok) return _bt.img;
    if (_bt && _bt.loading) return null;
    _bt = { img: new Image(), ok: false, loading: true };
    _bt.img.onload = function () { _bt.ok = _bt.img.naturalWidth > 0; _bt.loading = false; };
    _bt.img.onerror = function () { _bt.ok = false; _bt.loading = false; };
    try { _bt.img.src = (typeof window.A === 'function') ? window.A('npc_butler.webp') : 'npc_butler.webp'; } catch (e) { _bt.loading = false; }
    return null;
  }

  function frame(ts) {
    if (!ST || !ctx) return;
    var p = P(), t = ts || 0;
    var r = ST.room;
    var W = ST.vw, H = ST.vh;
    /* 화면을 가득 채우는 실내 — 방이 작으면 가운데, 크면 카메라가 따라간다 */
    var _fit = Math.max(W / (r.w + 0.2), H / (r.h + 0.2));
    var ts2 = Math.max(28, Math.min(52, Math.round(_fit)));
    /* 그린 배경(내 방)은 방 전체가 한눈에 들어오도록 조금 덜 당긴다 */
    /* 4단계 — 16비트 내 방(rvFill): 방 배경이 화면을 꽉 채우고 카메라가 가로로 따라간다(목업처럼) */
    if (r.bgImg && r.rvFill) ts2 = Math.max(28, Math.min(52, Math.round(Math.max(W / (r.w + 0.2), H / (r.h + 0.2)))));
    else if (r.bgImg) ts2 = Math.max(24, Math.min(40, Math.round(W / r.w * 1.30)));
    var sc = ts2 / T;
    ST.tsDyn = ts2;
    var ox = W / 2 - (ST.px + 0.5) * ts2;
    var oy = H / 2 - (ST.py + 0.5) * ts2;
    if (r.w * ts2 <= W) ox = (W - r.w * ts2) / 2;
    else ox = Math.min(0, Math.max(W - r.w * ts2, ox));
    if (r.h * ts2 <= H) oy = (H - r.h * ts2) / 2;
    else oy = Math.min(0, Math.max(H - r.h * ts2, oy));
    ST.ox = ox; ST.oy = oy;
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#0b0710'; ctx.fillRect(0, 0, W, H);
    ctx.drawImage(ST.bg, Math.round(ox), Math.round(oy), Math.round(r.w * ts2), Math.round(r.h * ts2));
    /* 떠다니는 먼지·불티 (실내 공기감) */
    if (r.motes && r.motes.n) {
      var mn = r.motes.n, mc = r.motes.c || 'rgba(255,240,200,0.5)';
      for (var mi = 0; mi < mn; mi++) {
        var ph = (t / 2800 + mi / mn) % 1;
        var mx = ox + ((mi * 53) % (r.w * ts2)) + Math.sin(t / 1500 + mi) * ts2 * 0.5;
        var my = oy + T * 2 + (1 - ph) * (r.h - 3) * ts2;
        ctx.fillStyle = mc;
        ctx.globalAlpha = 0.25 + 0.35 * Math.abs(Math.sin(t / 900 + mi));
        ctx.fillRect(Math.round(mx), Math.round(my), 2, 2);
      }
      ctx.globalAlpha = 1;
    }
    /* 소품 — 실내에서는 야외용 그림(가로등·마법진) 대신 실내 절차 스프라이트를 쓴다 */
    var IN_SUB = { lantern: 'candle', lamp: 'candle', rune: 'plaque', wheel: 'grind', rock: 'ore', flowpot: 'vase' };
    var list = [];
    r.objs.forEach(function (o) {
      if (o.ghost) {
        if (r.rv) return;
        /* 배경 그림 속 가구 — 만질 수 있는 자리에 아주 작은 빛 한 점 */
        var gx = ox + (o.x + 0.5) * ts2, gy = oy + (o.y + 0.35) * ts2;
        var ph = (t / 1400 + o.x * 0.7) % 1;
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        var ga = 0.20 + 0.22 * Math.abs(Math.sin(t / 900 + o.x));
        var gg2 = ctx.createRadialGradient(gx, gy, 1, gx, gy, ts2 * 0.34);
        gg2.addColorStop(0, 'rgba(255,232,170,' + ga.toFixed(2) + ')');
        gg2.addColorStop(1, 'rgba(255,220,140,0)');
        ctx.fillStyle = gg2; ctx.beginPath(); ctx.arc(gx, gy, ts2 * 0.34, 0, 7); ctx.fill();
        ctx.restore();
        return;            /* 배경 그림이 이미 보여 주는 가구 — 상호작용만 */
      }
      if (o.hide) return;
      var pr = null;
      var _sub = IN_SUB[o.k];
      var _off = propIsToggle(o) && !litOf(o);
      /* 촛불·등불·램프는 '꺼진 촛대' 그림을 쓰고 불꽃은 매 프레임 따로 그린다 —
         그림에 불꽃이 박혀 있으면 껴도 켜진 것처럼 보이고, 실시간 불꽃과 겹쳤다 */
      var _pv = (_sub === 'candle' && propIsToggle(o)) ? 1 : 0;
      if (_sub) { try { pr = p.prop(_sub, 'temple', _pv); } catch (e0) { pr = null; } }
      if (!pr && o.k === 'throne' && window.RG_A2) {
        var tim = null;
        try { tim = RG_A2.get('prop.throne'); } catch (e) {}
        if (tim && tim.naturalWidth) pr = tim;
      }
      if (!pr && window.RG_A2) {
        try { var _im = RG_A2.get('prop.' + o.k); if (_im && _im.naturalWidth) pr = _im; } catch (e) {}
      }
      if (!pr) pr = p.prop(o.k, 'temple', 0);
      if (!pr) return;
      /* 꺼 둔 소품은 그림 자체를 어둘게 — 벽난로·별등처럼 그림에 빛이 박힌 소품도 꺼진 티가 나게 */
      if (_off && _sub !== 'candle') pr = dimSprite(pr);
      /* 원본 그림이 큰 소품(문·탑 등)은 타일 대비 2.4칸을 넘지 않게 줄여 방을 막지 않게 한다 */
      var _scl = sc;
      var _maxPx = ts2 * 2.4;
      if (pr.width * sc > _maxPx || pr.height * sc > _maxPx) {
        _scl = Math.min(_maxPx / pr.width, _maxPx / pr.height);
      }
      var dx = ox + o.x * ts2 + ts2 / 2 - pr.width * _scl / 2;
      var dy = oy + o.y * ts2 + ts2 - pr.height * _scl + 4;
      ctx.drawImage(pr, Math.round(dx), Math.round(dy), Math.round(pr.width * _scl), Math.round(pr.height * _scl));
      /* 그려진 실제 사각형을 기억해 둔다 — 촛불·등불의 불꽃을 심지 위치에 붙이기 위해 */
      o._dr = { x: dx, y: dy, w: pr.width * _scl, h: pr.height * _scl };
      /* 화덕 상판 높이 — 그림 기준 아래에서 o.plate px (pixel.js hearthProp 의 상판) */
      if (o.hearth || o.k === 'prep') o._plateY = dy + (pr.height - (o.plate || 27)) * _scl;
      if (o.k === 'mirror' || o.k === 'crystal' || o.k === 'altar') {
        ctx.globalCompositeOperation = 'lighter';
        var gl = 0.16 + 0.10 * Math.sin(t / 420 + o.x);
        var gx = ox + o.x * ts2 + ts2 / 2, gy = oy + o.y * ts2 + ts2 * 0.4;
        var gr = ctx.createRadialGradient(gx, gy, 2, gx, gy, ts2 * 0.9);
        gr.addColorStop(0, 'rgba(255,235,180,' + gl.toFixed(2) + ')');
        gr.addColorStop(1, 'rgba(255,220,150,0)');
        ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(gx, gy, ts2 * 0.9, 0, 7); ctx.fill();
        ctx.globalCompositeOperation = 'source-over';
      }
    });
    /* 켜 둔 소품의 불빛·글로우 (세이브에 남는 실제 상태) */
    drawPropFx(ctx, ox, oy, ts2, t);
    /* ---------- 방 전체 밝기 — 켜 둔 등불 수에 따라 실제로 달라진다 ----------
       모두 켜면 따뜻하고 밝게, 모두 끄면 파란 밤빛으로 가라앉는다.
       값은 매 프레임 부드럽게 따라가므로 토글할 때 밝기가 서서히 바뀐다. */
    var litN = 0, togN = 0;
    r.objs.forEach(function (o) {
      if (!PROP_TOGGLE[o.k]) return;
      togN++; if (litOf(o)) litN++;
    });
    var tgtDim = r.noDim ? 0 : (togN ? (0.46 - 0.40 * (litN / togN)) : 0.12);
    if (ST.dim == null) ST.dim = tgtDim;
    ST.dim += (tgtDim - ST.dim) * 0.18;
    if (ST.dim > 0.004) {
      ctx.fillStyle = 'rgba(10,14,38,' + ST.dim.toFixed(3) + ')';
      ctx.fillRect(Math.round(ox), Math.round(oy), Math.round(r.w * ts2), Math.round(r.h * ts2));
    }
    /* 켜진 등불이 바닥에 만드는 빛 웅덩이 — 끄면 같이 사라진다 */
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    r.objs.forEach(function (o) {
      var tg = PROP_TOGGLE[o.k];
      if (!tg || !litOf(o)) return;
      var cxx = ox + (o.x + 0.5) * ts2, cyy = oy + (o.y + 1) * ts2;
      var rr = ts2 * (tg.glow + 0.9);
      var rad = ctx.createRadialGradient(cxx, cyy - ts2 * 0.3, ts2 * 0.2, cxx, cyy - ts2 * 0.3, rr);
      rad.addColorStop(0, 'rgba(' + tg.col + ',' + (0.24 + 0.05 * Math.sin(t / 300 + o.x)).toFixed(3) + ')');
      rad.addColorStop(0.55, 'rgba(' + tg.col + ',0.09)');
      rad.addColorStop(1, 'rgba(' + tg.col + ',0)');
      ctx.fillStyle = rad;
      ctx.beginPath(); ctx.arc(cxx, cyy - ts2 * 0.3, rr, 0, 7); ctx.fill();
    });
    ctx.restore();
    /* ---------- 실내 요리 — 화덕 위 프라이팬·냄비·완성 접시 (그림은 life.js) ---------- */
    paintRoomCook(ts);
    /* NPC — 라이벌은 전용 16비트 스프라이트(rival.*)로, 나머지는 npc_* 이미지로.
       이미지가 없어 절차 생성으로 떨어져도 딸과 키가 어긋나지 않게 높이를 맞춘다. */
    /* 세라의 지금 화면 키 — 서 있는 성인(집사)의 키를 여기에 맞춰 정한다 */
    var gbandNow = (window.RG && RG.stageOf) ? RG.stageOf(RG.S.age) : 'child';
    var girlPxNow = 72 * (p.girlScale ? p.girlScale(gbandNow) * 0.96 : 0.4416) * sc;
    r.npcs.forEach(function (n) {
      if (r.rv && window.RG_RV && RG_RV.drawRoomNpc && RG_RV.drawRoomNpc(ctx, n, ox, oy, ts2, t, sc, W, H)) return;
      var spr = n.k === 'butler' ? butlerSprite() : p.npc(n.k, Math.floor(t / 520) % 2, 'down');
      var x = ox + (n.x + 0.5) * ts2, y = oy + (n.y + 1) * ts2;
      var nsc;
      if (n.k === 'butler') {
        /* 집사 알프레드 — 10세 아가씨(33px) 옆에 선 성인 남성 비율(세라 키의 1.35배).
           168px 스프라이트가 화면에서 차지할 키를 먼저 정하고 배율을 낸다.
           (예전엔 sc*0.5 하한에 걸려 세라의 2.5배 거인으로 그려졌다) */
        nsc = spr ? (girlPxNow * 1.35) / Math.max(1, spr.height) : sc * 0.26;
      } else {
        nsc = spr ? (ts2 * 1.18 / Math.max(1, spr.height)) : sc * 0.78;
        nsc = Math.max(sc * 0.5, Math.min(sc * 1.05, nsc));
      }
      if (n.k === 'butler') {
        /* 집사 — 숨쉬는 듯 아주 느리게 흘러가는 대기 모션과 발밑 그림자 */
        var bob = Math.sin(t / 1400) * ts2 * 0.02;
        if (p.ell) p.ell(ctx, x, y - 2, ts2 * 0.20, ts2 * 0.075, 'rgba(0,0,0,0.34)');
        p.drawSpr(ctx, spr, x, y + bob, nsc, false);
      } else {
        p.drawSpr(ctx, spr, x, y, nsc, false);
      }
      if (ST.cook) return;                 /* 요리 중에는 이름표를 숨겨 화덕·냄비를 가리지 않는다 */
      ctx.font = '700 ' + Math.max(9, Math.round(ts2 * 0.30)) + 'px "Pretendard",system-ui,sans-serif';
      ctx.textAlign = 'center';
      var nm = npcName(n.k);
      var tw = ctx.measureText(nm).width + 10;
      var lbx = Math.max(tw / 2 + 6, Math.min(W - tw / 2 - 6, x));
      ctx.fillStyle = 'rgba(14,8,20,.72)';
      var labTop = y - (spr ? spr.height * nsc : 52 * sc) - ts2 * 0.34;
      ctx.fillRect(lbx - tw / 2, labTop, tw, ts2 * 0.36);
      ctx.fillStyle = '#ffe9bc';
      ctx.fillText(nm, lbx, labTop + ts2 * 0.26);
    });
    /* 펫 · 딸 (y 순서로) */
    var px = ox + (ST.px + 0.5) * ts2, py = oy + (ST.py + 1) * ts2;
    var petX = ox + (ST.pet.x + 0.5) * ts2, petY = oy + (ST.pet.y + 1) * ts2;
    var petFirst = ST.pet.y <= ST.py;
    if (petFirst) drawPet(ctx, petX, petY, t + 200);
    if (ST.asleep) {
      drawSleeper(ctx, ox, oy, ts2);
    } else {
      var gband = RG.stageOf ? RG.stageOf(RG.S.age) : 'child';
      var girl = p.girl(gband, RG.outfitOf ? RG.outfitOf() : 'basic', ST.dir || 'up', ST.moving ? (1 + Math.floor(ST.bob / 1.8) % 3) : 0);
      var gtsc = (p.girlScale ? p.girlScale(gband) * 0.96 : 0.576);
      if (p.footShadow) p.footShadow(ctx, px, py - 1, ts2, 0.34);
      else p.ell(ctx, px, py - 2, ts2 * 0.26, ts2 * 0.10, 'rgba(0,0,0,0.34)');
      if (r.rv && window.RG_RV && RG_RV.drawRoomGirl) { RG_RV.drawRoomGirl(ctx, px, py, ST, ts2, t, sc); }
      else p.drawSpr(ctx, girl, px, py, sc * gtsc, ST.face < 0 && ST.dir === 'side');
    }
    if (!petFirst) drawPet(ctx, petX, petY, t + 200);
    /* 난로 앞에서 따뜻하게 웅크린 펫 */
    drawPetWarm(ctx, ox, oy, ts2, t);
    /* 가까운 대상 표시 */
    var near = ST.cook ? null : nearest();
    var haloOk = near ? !(near.kind === 'obj' && Math.abs(near.x - ST.px) < 0.6 && near.y === Math.round(ST.py) - 1) : false;
    if (near && haloOk && !ST.asleep) {
      var nx = ox + (near.x + 0.5) * ts2, ny = oy + near.y * ts2;
      ctx.strokeStyle = 'rgba(255,220,140,' + (0.55 + 0.35 * Math.sin(t / 300)).toFixed(2) + ')';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(nx, ny + ts2 * 1.0, ts2 * 0.42, ts2 * 0.16, 0, 0, 7); ctx.stroke();
    }
    /* 잠드는 동안의 밤/아침 색조와 기상 말풍선 */
    if (ST.asleep) drawSleepFade(ctx, W, H, ts);
    if (ST.bubble) drawBubble(ctx, W, H, ts);
    /* 소품을 누를 때 터지는 연출 */
    drawBursts(ctx, ox, oy, ts2, ts);
    /* 요리 진행률 바 (DOM) */
    paintCookHud();
  }

  /* 화덕 앞 요리 그림 — life.js 의 drawCookRoom 에 화면 좌표를 넘긴다 */
  function paintRoomCook(ts) {
    if (!ST || !window.RG_LIFE || !RG_LIFE.drawCookRoom) return;
    var L = null;
    try { L = RG_LIFE.state(); } catch (e) { L = null; }
    if (!L || !(L.cook || L.dish)) return;
    var r = ST.room;
    var hob = null, prep = null;
    for (var i = 0; i < r.objs.length; i++) {
      if (!hob && r.objs[i].hearth) hob = r.objs[i];
      if (!prep && r.objs[i].k === 'prep') prep = r.objs[i];
    }
    if (!hob) return;
    var gb = 'child';
    try { gb = (window.RG && RG.stageOf) ? RG.stageOf(RG.S.age) : 'child'; } catch (e1) {}
    var girlSc = (P().girlScale ? P().girlScale(gb) * 0.96 : 0.576);
    try {
      RG_LIFE.drawCookRoom(ctx, {
        room: ST.id, ox: ST.ox, oy: ST.oy, ts: ST.tsDyn, sc: ST.tsDyn / T,
        hx: hob.x, hy: hob.y, plateY: hob._plateY,
        prepX: prep ? prep.x : null, prepPlateY: prep ? prep._plateY : null,
        girlH: 72 * girlSc * (ST.tsDyn / T) * ((ST.room && ST.room.rvScale) || 1)
      }, ts);
    } catch (e2) {}
  }

  /* 실내 요리 진행률 — life.js 의 LIFE.cook 을 읽어 그린다 */
  function paintCookHud() {
    var el = $id('inCook'); if (!el || !ST) return;
    var L = null, ck = null;
    try { L = window.RG_LIFE; ck = L && L.state ? L.state().cook : null; } catch (e) { ck = null; }
    if (!ck || !ck.room || ck.room !== ST.id) {
      if (!el.hidden) { el.hidden = true; el.innerHTML = ''; el.dataset.k = ''; }
      return;
    }
    var q = Math.min(1, (Date.now() - ck.t0) / ck.dur);
    if (q >= 1) { try { if (L && L.finishCook) L.finishCook(); } catch (e1) {} return; }
    /* 접시 단계 — 조리대 앞으로 한 걸음 */
    if (q >= 0.62 && ck.phase !== 'plate') {
      ck.phase = 'plate';
      if (ck.px2 != null && ck.py2 != null && (Math.abs(ST.px - ck.px2) > 0.05 || Math.abs(ST.py - ck.py2) > 0.05)) {
        ST.cookWalk = { x: ck.px2, y: ck.py2, dir: 'up' };
      }
      try { if (RG_AUDIO) RG_AUDIO.sfx('fanfare'); } catch (e9) {}
    }
    var who = ck.chef === 'dad' ? '👨‍👧 아빠와 함께' : (ck.chef === 'butler' ? '🤵 알프레드가' : '👧 혼자');
    var note = ck.r.kind === 'fish' ? '프라이팬이 지글지글… 생선 살이 하얗게 익어 갑니다.' :
      (ck.r.kind === 'deluxe' ? '고급 냄비에 황금빛 기운이 돕니다… 재료가 어우러집니다.' : '냄비가 보글보글… 채소 색이 국물에 번집니다.');
    var key = ck.r.id + '|' + ck.chef;
    if (el.dataset.k !== key) {
      el.hidden = false;
      el.dataset.k = key;
      el.innerHTML = '<div class="ic-top">🍳 ' + ck.r.n + '<em>' + who + '</em>' +
        '<button data-cookstop="1">그만</button></div>' +
        '<p class="ic-note">' + note + '</p><div class="ic-bar"><i id="inCookBar"></i></div>';
      var bx = el.querySelector('[data-cookstop]');
      if (bx) bx.onclick = function () {
        try { if (RG_AUDIO) RG_AUDIO.sfx('click'); } catch (e2) {}
        try { if (L && L.cancelCook) L.cancelCook(); } catch (e3) {}
        el.hidden = true; el.innerHTML = ''; el.dataset.k = '';
      };
    }
    var bar = $id('inCookBar');
    if (bar) bar.style.width = (q * 100).toFixed(1) + '%';
  }

  var NPC_NAMES = {
    priest: '사제', nun: '수녀', mage: '마법사 선생', librarian: '사서', merchant: '수상한 상인', bard: '음유시인',
    instructor: '병영 교관', kailyn: '카일린', smith: '대장장이 브람', barkeep: '야간 바텐더', informant: '정보꾼',
    prince: '왕자', steward: '시종', lea: '레아', luna: '루나', tailor: '재단사 마담',
    captain: '선장', keeper: '등대지기', trader: '무역상', fishmonger: '생선장수', sailor: '항해사',
    marina: '마리나', innkeeper: '여관 주인', bathkeeper: '온천지기', herbalist: '산속 약초상', tealady: '찻집 주인',
    yuna: '유나', zahira: '자히라', edel: '에델', desert_merchant: '향신료 상인', desert_keeper: '유적지기',
    sky_keeper: '정거장지기', sky_stargazer: '별지기', gambler_port: '도박꾼 늙은 선원',
    gambler_onsen: '도박꾼 접객 노인', gambler_desert: '도박꾼 라시드', gambler_sky: '도박꾼 세베르',
    butler: '집사 알프레드'
  };
  function npcName(k) { return NPC_NAMES[k] || '마을 사람'; }

  /* ================= 여관 숙박 — 방을 잡고 침대까지 걸어가 잔다 =================
     · 숙소 주인(여관 주인·바텐더·별지기·향신료 상인)과 이야기하면
       '방을 잡고 잔다' 선택지가 대화창 맨 위에 하나 더 붙는다
     · 방값은 15~20G. 그 마을에 별채가 있으면 내 방에서 자서 무료
     · 고르면 대화창을 닫고, 서 있는 칸에서 침대 옆까지 실제로 걸어간다(펫도 따라온다)
     · 도착하면 이불을 덮고 💤, 화면이 밤처럼 어두웠다가 아침으로 밝아오며 피로가 회복된다
     ================================================================ */
  var LODGE = {
    inn: { host: ['barkeep'], label: '🛏️ 위층 방을 잡고 잔다', price: 15, name: '위층 방' },
    ryokan: { host: ['innkeeper'], label: '🛏️ 객실을 잡고 잔다', price: 20, name: '객실' },
    sky_inn: { host: ['sky_stargazer'], label: '🛏️ 구름방을 잡고 잔다', price: 18, name: '구름방' },
    desert_inn: { host: ['desert_merchant', 'desert_keeper'], label: '🛏️ 천막방을 잡고 잔다', price: 15, name: '천막방' }
  };
  function lodgeOf() { if (!ST) return null; return LODGE[ST.id] || null; }
  function bedObj() {
    if (!ST) return null;
    for (var i = 0; i < ST.room.objs.length; i++) if (ST.room.objs[i].k === 'bed') return ST.room.objs[i];
    return null;
  }
  function ownEstateHere() {
    try {
      var t = (window.RG_TOWN && RG_TOWN.id) ? RG_TOWN.id() : '';
      var hs = (window.RG_TOWN && RG_TOWN.homes) ? RG_TOWN.homes() : null;
      return !!(hs && t && hs[t] && hs[t].estate);
    } catch (e) { return false; }
  }
  /* 방 안 BFS — 소품·사람 칸을 피해 걸어가는 길 */
  function findPath(from, to) {
    if (!ST || !to) return null;
    var r = ST.room;
    var k = function (x, y) { return x + ',' + y; };
    var sx = Math.max(1, Math.min(r.w - 2, Math.round(from.x)));
    var sy = Math.max(2, Math.min(r.h - 2, Math.round(from.y)));
    if (sx === to.x && sy === to.y) return [];
    if (blocked(to.x, to.y)) return null;
    var seen = {}, prev = {}, q = [[sx, sy]], guard = 0;
    seen[k(sx, sy)] = 1;
    var D = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    while (q.length && guard++ < 5000) {
      var cur = q.shift();
      if (cur[0] === to.x && cur[1] === to.y) break;
      for (var i = 0; i < 4; i++) {
        var nx = cur[0] + D[i][0], ny = cur[1] + D[i][1];
        if (nx < 1 || ny < 2 || nx > r.w - 2 || ny > r.h - 2) continue;
        if (seen[k(nx, ny)] || blocked(nx, ny)) continue;
        seen[k(nx, ny)] = 1; prev[k(nx, ny)] = cur; q.push([nx, ny]);
      }
    }
    if (!seen[k(to.x, to.y)]) return null;
    var path = [], node = [to.x, to.y];
    while (!(node[0] === sx && node[1] === sy)) {
      path.unshift({ x: node[0], y: node[1] });
      node = prev[k(node[0], node[1])];
      if (!node) return null;
    }
    return path;
  }
  /* 침대 옆에서 설 수 있는 칸 중 가장 가까운 곳 */
  function bedside(bed) {
    var from = { x: ST.px, y: ST.py };
    var cands = [[bed.x, bed.y + 1], [bed.x + 1, bed.y], [bed.x - 1, bed.y], [bed.x, bed.y - 1]];
    var best = null;
    for (var i = 0; i < cands.length; i++) {
      var c = cands[i];
      if (c[0] < 1 || c[0] > ST.room.w - 2 || c[1] < 2 || c[1] > ST.room.h - 2) continue;
      if (blocked(c[0], c[1])) continue;
      var p = findPath(from, { x: c[0], y: c[1] });
      if (p === null) continue;
      if (!best || p.length < best.len) best = { len: p.length, xy: { x: c[0], y: c[1] } };
    }
    return best ? best.xy : { x: bed.x, y: bed.y + 1 };
  }

  /* ================= 단골 =================
     같은 방에 3번 이상 들르면 주인이 얼굴을 기억한다.
     · 대화창에 단골 한 줄이 붙고
     · 여관은 방값 5G 할인, 찻집은 한 달에 한 번 따뜻한 차(피로 -3)를 준다
     ================================================================ */
  var LOYAL = {
    inn: { at: 3, off: 5, who: '바텐더' }, ryokan: { at: 3, off: 5, who: '여관 주인' },
    sky_inn: { at: 3, off: 5, who: '별지기' }, desert_inn: { at: 3, off: 5, who: '여관 주인' },
    harbortavern: { at: 3, off: 5, who: '선장' }, teahouse: { at: 3, tea: 3, who: '찻집 주인' },
    smith: { at: 3, who: '브람' }, mart: { at: 3, who: '상인' }, bazaar: { at: 3, who: '상인' },
    tradehall: { at: 3, who: '무역상' }, herbworkshop: { at: 3, who: '약초상' }, fishmarket: { at: 3, who: '생선장수' }
  };
  function visitsOf(rid) {
    var s = S();
    if (!s || !s.visits) return 0;
    return s.visits[rid || (ST && ST.id)] || 0;
  }
  function regularLine() {
    if (!ST) return '';
    var L = LOYAL[ST.id];
    if (!L) return '';
    var n = visitsOf(ST.id);
    if (n < L.at) return '';
    var nm = (ST.room && ST.room.n) || '이곳';
    if (L.off) return '🏮 단골 ' + n + '번째 방문 · ' + josa(L.who, '이', '가') + ' 얼굴을 기억합니다 (방값 ' + L.off + 'G 할인)';
    if (L.tea) return '🍵 단골 ' + n + '번째 방문 · ' + josa(L.who, '이', '가') + ' 얼굴을 기억합니다';
    return '✨ 단골 ' + n + '번째 방문 · ' + josa(L.who, '이', '가') + ' 먼저 알아봅니다';
  }
  function teaMonthKey() { var s = S(); return s ? (s.age + '-' + s.month) : '0-0'; }
  /* 받침에 맞춰 조사를 고른다 (이/가, 은/는) */
  function josa(nm, a, b) {
    var t = String(nm || '');
    if (!t) return t;
    var c = t.charCodeAt(t.length - 1);
    if (c < 0xAC00 || c > 0xD7A3) return t + b;
    return t + ((c - 0xAC00) % 28 ? a : b);
  }

  /* 대화창에 숙박·단골 버튼을 끼워 넣는다 (npc_dialog 가 호출) */
  function talkExtra(body, npcId) {
    if (!body || !ST) return false;
    var did = false;
    var L = lodgeOf();
    var box = body.querySelector('.talk-choices');
    if (L && L.host.indexOf(npcId) >= 0) {
      var bed = bedObj();
      if (bed) {
        var s = S();
        var free = ownEstateHere();
        var L2 = LOYAL[ST.id];
        var off = (!free && L2 && L2.off && visitsOf(ST.id) >= L2.at) ? L2.off : 0;
        var price = free ? 0 : Math.max(5, L.price - off);
        var poor = !free && s && (s.gold || 0) < price;
        var btn = document.createElement('button');
        btn.className = 'talk-choice sleep';
        btn.setAttribute('data-in-sleep', '1');
        btn.textContent = free ? '🏠 내 별채 방에서 잔다 · 무료'
          : (poor ? (L.label + ' · 은화 부족 (' + (s.gold || 0) + '/' + price + 'G)')
            : (L.label + ' · ' + price + 'G' + (off ? ' (단골 -' + off + 'G)' : '')));
        if (poor) btn.disabled = true;
        btn.onclick = function () {
          try { if (RG_AUDIO) RG_AUDIO.sfx('click'); } catch (e) {}
          try { RG.closeSheet(); } catch (e) {}
          setTimeout(function () { beginSleep(price, free); }, 90);
        };
        if (box) box.insertBefore(btn, box.firstChild); else body.appendChild(btn);
        did = true;
      }
    }
    /* 찻집 단골 — 한 달에 한 번 따뜻한 차 */
    var LT = LOYAL[ST.id];
    if (LT && LT.tea && visitsOf(ST.id) >= LT.at) {
      var s2 = S();
      if (s2) {
        if (!s2.village) s2.village = {};
        if (!s2.village.teaMonth) s2.village.teaMonth = {};
        var done = s2.village.teaMonth[ST.id] === teaMonthKey();
        var tb = document.createElement('button');
        tb.className = 'talk-choice sleep';
        tb.setAttribute('data-in-tea', '1');
        tb.textContent = done ? '🍵 이번 달 단골 차는 이미 마셨습니다' : '🍵 단골의 따뜻한 차 한 잔 · 피로 -3 (한 달에 한 번)';
        if (done) tb.disabled = true;
        tb.onclick = function () {
          var ss = S(); if (!ss) return;
          if (!ss.village) ss.village = {};
          if (!ss.village.teaMonth) ss.village.teaMonth = {};
          if (ss.village.teaMonth[ST.id] === teaMonthKey()) return;
          ss.village.teaMonth[ST.id] = teaMonthKey();
          try { RG.applyFx({ stress: -3 }); } catch (e) {}
          try { if (RG_AUDIO) RG_AUDIO.sfx('heal'); } catch (e) {}
          try { RG.toast('🍵 ' + josa(LT.who, '이', '가') + ' 차를 따라 줍니다 · 피로 -3'); } catch (e) {}
          try { RG.save && RG.save(); } catch (e) {}
          tb.disabled = true; tb.textContent = '🍵 이번 달 단골 차는 이미 마셨습니다';
        };
        if (box) box.insertBefore(tb, box.children[1] || null); else body.appendChild(tb);
        did = true;
      }
    }
    return did;
  }

  function beginSleep(price, free, opts) {
    if (!ST || ST.asleep) return false;
    var s = S(); if (!s) return false;
    opts = opts || null;
    if (price > 0) {
      if ((s.gold || 0) < price) { try { RG.toast('은화가 부족합니다 (' + price + 'G)'); } catch (e) {} return false; }
      try { RG.addGold(-price); } catch (e) { s.gold -= price; }
    }
    var bed = bedObj(); if (!bed) return false;
    var L = lodgeOf() || {};
    var goal = bedside(bed);
    var path = findPath({ x: ST.px, y: ST.py }, goal);
    ST.held = null;
    ST.walk = (path && path.length) ? path : [{ x: goal.x, y: goal.y }];
    ST.sleepInfo = { price: price, free: free, name: (opts && opts.name) || L.name || '방', bed: bed, goal: goal, opts: opts };
    ST.nearKey = '';
    var acts = $id('inActs'); if (acts) acts.innerHTML = '';
    var line = (opts && opts.walkToast) || (free ? '🛏️ 내 별채 방으로 향합니다' : ('🛏️ ' + (L.name || '방') + '을 잡았습니다 · -' + price + 'G'));
    try { RG.toast(line); } catch (e) {}
    try { if (RG_AUDIO) RG_AUDIO.sfx('ok'); } catch (e) {}
    try { RG.save && RG.save(); } catch (e) {}
    return true;
  }

  /* 내 방·별장 침대 — 여관과 같은 잠 모션을 돈 없이 쓴다.
     opts: { name, fx:{stress,hp}, line(기상 멘트), toast(기상 알림), wave, onDone() } */
  function sleepInBed(opts) {
    if (!ST || ST.asleep) return false;
    if (!bedObj()) {
      try { RG.toast('여기엔 누울 침대가 없습니다'); } catch (e) {}
      return false;
    }
    return beginSleep(0, true, opts || { name: ST.room.n });
  }

  function beginLie() {
    if (!ST || !ST.sleepInfo || ST.asleep) return;
    var si = ST.sleepInfo, bed = si.bed;
    ST.px = si.goal.x; ST.py = si.goal.y;
    if (bed.y > si.goal.y) ST.dir = 'down';
    else if (bed.y < si.goal.y) ST.dir = 'up';
    else { ST.dir = 'side'; ST.face = bed.x > si.goal.x ? 1 : -1; }
    ST.moving = false; ST.held = null; ST.walk = null;
    ST.asleep = { t0: performance.now(), bed: bed, name: si.name, fx: 0, woke: 0, opts: si.opts || null };
    var o = si.opts;
    if (o && o.wave) { try { if (RG_AUDIO) RG_AUDIO.sfx('wave'); } catch (e) {} }
    try { if (RG_AUDIO) RG_AUDIO.sfx('click'); } catch (e) {}
  }

  function sleepTick(ts) {
    if (!ST || !ST.asleep) return;
    var a = ST.asleep, el = ts - a.t0;
    var o = a.opts || {};
    var fx = o.fx || { stress: -26, hp: 3 };
    if (!a.fx && el > 2150) {
      a.fx = 1;
      try { RG.applyFx(fx); } catch (e) {}
    }
    if (!a.woke && el > 3350) {
      a.woke = 1;
      try { if (RG_AUDIO) RG_AUDIO.sfx('heal'); } catch (e) {}
      try { RG.toast(o.toast || ('🌅 아침이 밝았습니다 · 피로 ' + fx.stress + ' · 체력 +' + (fx.hp || 0))); } catch (e) {}
      ST.bubble = { t: performance.now(), text: o.line || '푹 잤다… 오늘은 좀 다를 것 같아.' };
      if (o.onDone) { try { o.onDone(); } catch (eD) {} }
      try { RG.save && RG.save(); } catch (e) {}
      /* 여관 숙박도 그달의 기억으로 남긴다 */
      if (!o.quiet) try {
        if (window.RG_SCENE && RG_SCENE.record) {
          var bd = (RG.S.age <= 12) ? 'child' : (RG.S.age <= 15 ? 'teen' : 'late');
          var nm = (ST.asleep && ST.asleep.name) || '여관';
          var line = bd === 'child' ? (nm + '에서 잤어. 이불에서 난로 냄새가 났어. 아침에 일어나니까 다리가 가벼웠어.')
            : (bd === 'teen' ? (nm + ' 방에서 잤어. 낯선 천장을 보다가 잠들었는데, 꿈에 아빠가 나왔어.')
              : (nm + '에서 하룻밤을 묵었다. 잠들기 전에 그 마을의 소리를 오래 들었다.'));
          RG_SCENE.record('sleep:' + ST.id, '🛏️', nm + '에서의 하룻밤', line,
            '잠들기 전에 내일의 걱정을 하나씩 접어 두었어. 아침에 보니 반은 없어져 있었어.');
        }
      } catch (e) {}
    }
    if (el > 4300 && a.woke) { ST.asleep = null; ST.sleepInfo = null; ST.nearKey = ''; refreshActs(); }
  }

  /* 잠든 딸 — 침대 위에 누워 있고 이불이 덮인다 */
  function drawSleeper(g, ox, oy, ts2) {
    if (!ST || !ST.asleep) return;
    var bed = ST.asleep.bed, p = P();
    var bx = ox + (bed.x + 0.5) * ts2;
    var bb = oy + (bed.y + 1) * ts2;          /* 침대 타일 바닥 */
    var band = RG.stageOf ? RG.stageOf(RG.S.age) : 'child';
    var girl = p.girl(band, RG.outfitOf ? RG.outfitOf() : 'basic', 'down', 0);
    var gtsc = (p.girlScale ? p.girlScale(band) * 0.96 : 0.576);
    var scp = (ts2 / T) * gtsc * 0.8;
    /* 베개 */
    g.fillStyle = 'rgba(248,241,226,.96)';
    g.beginPath(); g.ellipse(bx - ts2 * 0.30, bb - ts2 * 0.62, ts2 * 0.20, ts2 * 0.11, 0, 0, 7); g.fill();
    g.fillStyle = 'rgba(206,190,166,.55)';
    g.beginPath(); g.ellipse(bx - ts2 * 0.30, bb - ts2 * 0.585, ts2 * 0.18, ts2 * 0.07, 0, 0, 7); g.fill();
    /* 누운 몸 — 발을 오른쪽에 두고 침대 안쪽으로 눕힌다 */
    g.save();
    g.translate(bx + ts2 * 0.42, bb - ts2 * 0.50);
    g.rotate(-Math.PI / 2 * 0.92);
    if (p.drawSpr) p.drawSpr(g, girl, 0, ts2 * 0.10, scp, false);
    g.restore();
    /* 이불 — 몸 아래쪽을 덮는다 */
    g.fillStyle = 'rgba(228,212,188,.97)';
    roundRect2(g, bx - ts2 * 0.20, bb - ts2 * 0.56, ts2 * 0.66, ts2 * 0.24, ts2 * 0.09); g.fill();
    g.fillStyle = 'rgba(176,140,116,.45)';
    g.fillRect(bx - ts2 * 0.16, bb - ts2 * 0.44, ts2 * 0.58, 2);
    g.fillStyle = 'rgba(255,255,255,.30)';
    g.fillRect(bx - ts2 * 0.16, bb - ts2 * 0.555, ts2 * 0.58, 2);
    /* 잠결 숨결 */
    var el = performance.now() - ST.asleep.t0;
    for (var i = 0; i < 3; i++) {
      var ph = ((el / 1600) + i / 3) % 1;
      var zx = bx + ts2 * 0.34 + Math.sin(ph * 6) * 4 + ph * ts2 * 0.32;
      var zy = bb - ts2 * 0.68 - ph * ts2 * 0.7;
      g.globalAlpha = 0.8 * (1 - ph);
      g.font = '700 ' + Math.round(Math.max(9, ts2 * (0.24 + ph * 0.14))) + 'px "Pretendard",system-ui,sans-serif';
      g.fillStyle = '#dfe8ff';
      g.fillText(i === 0 ? '💤' : (i === 1 ? 'z' : 'Z'), zx, zy);
    }
    g.globalAlpha = 1;
  }

  /* 밤 → 아침 색조 */
  function drawSleepFade(g, W, H, ts) {
    if (!ST || !ST.asleep) return;
    var a = ST.asleep, el = ts - a.t0;
    var night = 0, warm = 0;
    if (el < 800) night = 0.16 * (el / 800);
    else if (el < 2150) night = 0.16 + 0.6 * Math.min(1, (el - 800) / 1100);
    else if (el < 3500) { night = 0.76 * Math.max(0, 1 - (el - 2150) / 1350); warm = 0.16 * Math.min(1, (el - 2150) / 1350); }
    else night = 0;
    if (night > 0) { g.fillStyle = 'rgba(8,11,34,' + night.toFixed(3) + ')'; g.fillRect(0, 0, W, H); }
    if (warm > 0) { g.fillStyle = 'rgba(255,214,150,' + warm.toFixed(3) + ')'; g.fillRect(0, 0, W, H); }
    if (el > 700 && el < 3300) {
      g.fillStyle = 'rgba(210,226,255,' + (0.45 + 0.25 * Math.sin(el / 420)).toFixed(2) + ')';
      g.font = '700 ' + Math.round(Math.max(16, W * 0.055)) + 'px "Pretendard",system-ui,sans-serif';
      g.textAlign = 'center';
      g.fillText('z Z 💤', W / 2, H * 0.17);
      g.textAlign = 'left';
    }
  }

  /* 기상 말풍선 */
  function drawBubble(g, W, H, ts) {
    if (!ST || !ST.bubble) return;
    var b = ST.bubble, el = ts - b.t;
    if (el > 3000) { ST.bubble = null; return; }
    var al = el < 220 ? el / 220 : (el > 2400 ? Math.max(0, (3000 - el) / 600) : 1);
    g.font = '700 ' + Math.round(Math.max(11, W * 0.032)) + 'px "Pretendard",system-ui,sans-serif';
    var tw = g.measureText(b.text).width + 22, th = Math.max(26, W * 0.075);
    var x = Math.max(8, (W - tw) / 2), y = H * 0.12;
    g.globalAlpha = al;
    g.fillStyle = 'rgba(16,10,24,.82)';
    roundRect2(g, x, y, tw, th, 10); g.fill();
    g.strokeStyle = 'rgba(255,226,170,.45)'; g.lineWidth = 1;
    roundRect2(g, x, y, tw, th, 10); g.stroke();
    g.fillStyle = '#ffe9bc'; g.textAlign = 'center';
    g.fillText(b.text, W / 2, y + th * 0.68);
    g.textAlign = 'left'; g.globalAlpha = 1;
  }
  function roundRect2(g, x, y, w, h, r) {
    g.beginPath();
    g.moveTo(x + r, y);
    g.arcTo(x + w, y, x + w, y + h, r);
    g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r);
    g.arcTo(x, y, x + w, y, r);
    g.closePath();
  }

  /* ================= 실내 소품 켜기·끄기 · 실제 연출 =================
     · 벽난로·촛대·등불·램프·별등·향로·우물·분수는 누르면 켜지고 꺼진다.
       켜진 상태는 세이브에 남아 방을 나갔다 와도 그대로다.
     · 그 밖의 소품(모루·숯돌·찻상·서가·침대·수정·별지구의·하프·제단)은
       기존 동작을 그대로 두고, 누를 때 그 자리에서 불티·김·반짝임이 터진다.
     ================================================================ */
  var PROP_TOGGLE = {
    fireplace: { def: 0, glow: 2.9, name: '벽난로', col: '255,150,60' },
    candle: { def: 1, glow: 1.6, name: '촛불', col: '255,214,150' },
    lantern: { def: 1, glow: 1.7, name: '등불', col: '255,206,140' },
    lamp: { def: 1, glow: 1.5, name: '램프', col: '255,226,160' },
    starlamp: { def: 1, glow: 1.9, name: '별등', col: '170,205,255' },
    censer: { def: 1, glow: 1.1, name: '향로', col: '210,220,255' },
    well: { def: 1, glow: 1.0, name: '우물', col: '150,220,255' },
    fountain: { def: 1, glow: 1.4, name: '분수', col: '150,220,255' },
    torch: { def: 1, glow: 1.8, name: '횟불', col: '255,190,110' }
  };
  var PROP_BURST = {
    forge: 'spark', anvil: 'spark', grind: 'spark', teatable: 'steam', shelf: 'motes',
    bed: 'zzz', crystal: 'pulse', starglobe: 'orbit', mirror: 'motes', harp: 'notes',
    altar: 'holylight', yukata: 'steam', flowpot: 'motes', censer: 'smoke', chest: 'motes',
    /* 집 안 인테리어 소품 — 누를 때 그 자리에서 반짝임·김·빛이 터진다 */
    wardrobe: 'motes', desk: 'motes', counter: 'motes', prayer: 'motes', cushion: 'motes',
    pottery: 'motes', crates: 'motes', barrel: 'steam', rack: 'spark', toolwall: 'spark',
    net: 'motes', stall: 'motes', bench: 'motes', fence: 'motes', pillar: 'motes',
    floatrock: 'orbit', rug: 'motes', boat: 'motes', palm: 'motes', reeds: 'steam',
    door: 'motes', statue: 'holylight', throne: 'holylight', plaque: 'motes', ore: 'spark'
  };
  function litKey(o) { return ST.id + ':' + o.x + ',' + o.y; }
  function litOf(o) {
    var s = S();
    if (!s || !ST) return true;
    var m = s.roomLight || {};
    var v = m[litKey(o)];
    if (v == null) return !!(PROP_TOGGLE[o.k] && PROP_TOGGLE[o.k].def);
    return !!v;
  }
  function setLit(o, v) {
    var s = S(); if (!s) return;
    if (!s.roomLight || typeof s.roomLight !== 'object') s.roomLight = {};
    s.roomLight[litKey(o)] = v ? 1 : 0;
    try { RG.save && RG.save(); } catch (e) {}
  }
  function propLabel(o) {
    var tg = PROP_TOGGLE[o.k];
    if (!tg) return o.label;
    var on = litOf(o);
    var ico = { fireplace: '🔥', candle: '🕯️', lantern: '🪔', lamp: '💡', starlamp: '✨', censer: '🪔', well: '💧', fountain: '⛲', torch: '🔥' }[o.k] || '🔥';
    var en = false;
    try { en = !!(window.RG_I18N && RG_I18N.isEn); } catch (e) { en = false; }
    if (en) {
      var nm = { fireplace: 'Fireplace', candle: 'Candle', lantern: 'Lamp', lamp: 'Lamp', starlamp: 'Starlamp', censer: 'Censer', well: 'Well', fountain: 'Fountain', torch: 'Torch' }[o.k] || 'Light';
      var act = on ? 'put it out' : 'light it';
      if (o.k === 'well') act = on ? 'draw water' : 'lower the bucket';
      else if (o.k === 'fountain') act = on ? 'stop the water' : 'turn on the water';
      else if (o.k === 'censer') act = on ? 'put out the incense' : 'light the incense';
      else if (o.k === 'candle') act = on ? 'blow it out' : 'light it';
      return ico + ' ' + nm + ' — ' + act;
    }
    var act;
    if (o.k === 'well') act = on ? '물을 길어 올린다' : '두레박을 내린다';
    else if (o.k === 'fountain') act = on ? '물줄기를 멈춘다' : '물줄기를 튼다';
    else if (o.k === 'censer') act = on ? '향을 끈다' : '향을 피운다';
    else act = on ? '불을 끈다' : '불을 켠다';
    return ico + ' ' + tg.name + ' ' + act;
  }
  function propIsToggle(o) { return !!PROP_TOGGLE[o.k]; }
  function firstLitFire() {
    if (!ST) return null;
    var out = null;
    ST.room.objs.forEach(function (o) {
      if (out || o.k !== 'fireplace') return;
      if (litOf(o)) out = o;
    });
    return out;
  }
  function warmSpot() {
    var f = firstLitFire();
    if (!f) return null;
    var c = [[f.x, f.y - 1], [f.x + 1, f.y], [f.x - 1, f.y], [f.x, f.y + 1]];
    for (var i = 0; i < c.length; i++) {
      if (c[i][0] < 1 || c[i][0] > ST.room.w - 2 || c[i][1] < 2 || c[i][1] > ST.room.h - 2) continue;
      if (!blocked(c[i][0], c[i][1])) return { x: c[i][0], y: c[i][1] };
    }
    return { x: f.x, y: f.y + 1 };
  }
  function spawnBurst(o, kind) {
    if (!ST || !o) return;
    if (!ST.bursts) ST.bursts = [];
    ST.bursts.push({ x: o.x, y: o.y, k: kind || 'spark', t0: performance.now() });
    if (ST.bursts.length > 6) ST.bursts.shift();
  }

  /* 불길 — 여러 갈래가 서로 다른 위상으로 일렁인다 */
  function drawFlame(g, cx, by, w, h, t, seed) {
    var n = 5;
    for (var i = 0; i < n; i++) {
      var ph = t / 190 + i * 1.7 + seed;
      var fx = cx + (i - (n - 1) / 2) * (w / n * 0.72) + Math.sin(ph) * w * 0.035;
      var fh = h * (0.45 + 0.55 * Math.abs(Math.sin(ph * 1.27))) * (1 - Math.abs(i - (n - 1) / 2) / (n + 1));
      g.beginPath();
      g.moveTo(fx - w / n * 0.55, by);
      g.quadraticCurveTo(fx - w / n * 0.22, by - fh * 0.62, fx, by - fh);
      g.quadraticCurveTo(fx + w / n * 0.22, by - fh * 0.62, fx + w / n * 0.55, by);
      g.closePath();
      g.fillStyle = i % 2 ? 'rgba(255,196,96,.85)' : 'rgba(255,132,46,.8)';
      g.fill();
    }
    /* 심지 쪽 푸른 불씨 */
    g.fillStyle = 'rgba(150,200,255,.35)';
    g.beginPath(); g.ellipse(cx, by - 2, w * 0.16, h * 0.12, 0, 0, 7); g.fill();
  }
  function drawGlow(g, x, y, r, col, a) {
    var rg = g.createRadialGradient(x, y, 1, x, y, r);
    rg.addColorStop(0, 'rgba(' + col + ',' + a.toFixed(3) + ')');
    rg.addColorStop(0.55, 'rgba(' + col + ',' + (a * 0.45).toFixed(3) + ')');
    rg.addColorStop(1, 'rgba(' + col + ',0)');
    g.fillStyle = rg; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
  }

  /* 꺼진 소품용 어두운 사본 — 그림에 박힌 발광을 가라앉힌다 */
  var _dimCache = [];
  function dimSprite(img) {
    for (var i = 0; i < _dimCache.length; i++) if (_dimCache[i].src === img) return _dimCache[i].out;
    try {
      var p = P();
      var c = p.make(img.width, img.height), g = p.fit(c.getContext('2d'), false);
      g.drawImage(img, 0, 0);
      g.globalCompositeOperation = 'source-atop';
      g.fillStyle = 'rgba(16,12,26,0.62)';
      g.fillRect(0, 0, c.width, c.height);
      g.globalCompositeOperation = 'source-over';
      if (_dimCache.length > 120) _dimCache.shift();
      _dimCache.push({ src: img, out: c });
      return c;
    } catch (e) { return img; }
  }

  /* 켜진 소품의 빛·불꽃 — 소품 그리기 직후에 덧그린다 */
  function drawPropFx(g, ox, oy, ts2, ts) {
    if (!ST) return;
    var t = ts || 0;
    ST.room.objs.forEach(function (o) {
      var cx = ox + (o.x + 0.5) * ts2, by = oy + (o.y + 1) * ts2;
      /* 소품 그림의 실제 상단 — 불꽃을 허공이 아니라 심지 위에 놓는다 */
      var sprTop = (o._dr && o._dr.h) ? (o._dr.y + 2) : (by - ts2 * 0.45);
      var sprH = (o._dr && o._dr.h) ? o._dr.h : ts2 * 0.6;
      var tg = PROP_TOGGLE[o.k];
      if (tg) {
        if (!litOf(o)) return;
        g.save(); g.globalCompositeOperation = 'lighter';
        drawGlow(g, cx, sprTop + 4, ts2 * tg.glow, tg.col || '255,214,150', 0.22 + 0.05 * Math.sin(t / 260 + o.x));
        g.restore();
        if (o.k === 'fireplace') {
          g.save();
          drawFlame(g, cx, by - ts2 * 0.12, ts2 * 0.92, ts2 * 1.15, t, o.x);
          g.restore();
          /* 불티 */
          for (var e = 0; e < 7; e++) {
            var ph = ((t / 1500) + e / 7) % 1;
            var ex = cx + Math.sin(t / 260 + e) * ts2 * 0.34;
            var ey = by - ts2 * 0.3 - ph * ts2 * 1.15;
            g.fillStyle = 'rgba(255,196,110,' + (0.75 * (1 - ph)).toFixed(2) + ')';
            g.fillRect(Math.round(ex), Math.round(ey), 2, 2);
          }
        } else if (o.k === 'well' || o.k === 'fountain') {
          for (var w = 0; w < 2; w++) {
            var rp = ((t / 2600) + w / 2) % 1;
            g.strokeStyle = 'rgba(170,230,255,' + (0.35 * (1 - rp)).toFixed(2) + ')';
            g.lineWidth = 1.4;
            g.beginPath(); g.ellipse(cx, by - ts2 * 0.1, ts2 * (0.14 + rp * 0.3), ts2 * (0.05 + rp * 0.1), 0, 0, 7); g.stroke();
          }
        } else if (o.k === 'censer') {
          for (var s = 0; s < 4; s++) {
            var ph2 = ((t / 4200) + s / 4) % 1;
            g.fillStyle = 'rgba(220,230,255,' + (0.10 * (1 - ph2)).toFixed(3) + ')';
            g.beginPath(); g.arc(cx + Math.sin(t / 900 + s) * ts2 * 0.1, sprTop - ph2 * ts2 * 1.1, ts2 * (0.1 + ph2 * 0.16), 0, 7); g.fill();
          }
        } else {
          /* 촛불·등불·램프·별등 — 심지(그림 상단)에서 피어오른다 */
          var fl = 0.8 + 0.2 * Math.sin(t / 130 + o.y);
          var fy = sprTop - ts2 * 0.04;
          if (o.k === 'starlamp') {
            g.save(); g.globalCompositeOperation = 'lighter';
            g.fillStyle = 'rgba(190,220,255,' + (0.75 * fl).toFixed(2) + ')';
            g.beginPath();
            for (var k = 0; k < 8; k++) {
              var ang = k * Math.PI / 4 + t / 2200;
              var rr = ts2 * (k % 2 ? 0.07 : 0.22) * fl;
              var xx = cx + Math.cos(ang) * rr, yy = fy + Math.sin(ang) * rr;
              if (k === 0) g.moveTo(xx, yy); else g.lineTo(xx, yy);
            }
            g.closePath(); g.fill(); g.restore();
          } else {
            g.fillStyle = 'rgba(255,214,150,' + (0.92 * fl).toFixed(2) + ')';
            g.beginPath(); g.ellipse(cx, fy - ts2 * 0.07, ts2 * 0.062, ts2 * 0.16 * fl, 0, 0, 7); g.fill();
            g.fillStyle = 'rgba(255,255,235,.9)';
            g.beginPath(); g.ellipse(cx, fy - ts2 * 0.045, ts2 * 0.028, ts2 * 0.085 * fl, 0, 0, 7); g.fill();
            g.fillStyle = '#5a4630';
            g.fillRect(cx - 1, fy - 1, 2, 3);
          }
        }
        return;
      }
      /* 늘 켜져 있는 은은한 연출 */
      if (o.k === 'crystal' || o.k === 'starglobe') {
        g.save(); g.globalCompositeOperation = 'lighter';
        drawGlow(g, cx, by - ts2 * 0.45, ts2 * 1.1, '180,215,255', 0.10 + 0.05 * Math.sin(t / 700 + o.x));
        g.restore();
      }
    });
  }

  /* 누를 때 한 번 터지는 연출 */
  function drawBursts(g, ox, oy, ts2, ts) {
    if (!ST || !ST.bursts || !ST.bursts.length) return;
    for (var i = ST.bursts.length - 1; i >= 0; i--) {
      var b = ST.bursts[i], el = ts - b.t0;
      if (el > 1700) { ST.bursts.splice(i, 1); continue; }
      var k = Math.min(1, el / 1400);
      var cx = ox + (b.x + 0.5) * ts2, by = oy + (b.y + 1) * ts2;
      g.save();
      if (b.k === 'spark') {
        g.globalCompositeOperation = 'lighter';
        for (var s = 0; s < 14; s++) {
          var a = s * 2.39 + b.t0;
          var dist = ts2 * (0.2 + k * 0.85);
          var x = cx + Math.cos(a) * dist * 0.9;
          var y = by - ts2 * 0.25 + Math.sin(a) * dist * 0.55 - k * ts2 * 0.5;
          g.fillStyle = 'rgba(255,' + (190 + s * 4) + ',120,' + (0.95 * (1 - k)).toFixed(2) + ')';
          g.fillRect(Math.round(x), Math.round(y), 2, 2);
        }
        drawGlow(g, cx, by - ts2 * 0.3, ts2 * 0.9, '255,180,90', 0.3 * (1 - k));
      } else if (b.k === 'steam') {
        for (var p = 0; p < 7; p++) {
          var ph = ((el / 1500) + p / 7) % 1;
          g.fillStyle = 'rgba(235,246,255,' + (0.16 * (1 - ph)).toFixed(3) + ')';
          g.beginPath(); g.arc(cx + Math.sin(p * 2 + el / 400) * ts2 * 0.16, by - ts2 * 0.45 - ph * ts2 * 1.3, ts2 * (0.1 + ph * 0.2), 0, 7); g.fill();
        }
      } else if (b.k === 'motes') {
        g.globalCompositeOperation = 'lighter';
        for (var m = 0; m < 10; m++) {
          var mm = (el / 1300 + m / 10) % 1;
          var mx2 = cx + Math.sin(m * 1.7 + el / 500) * ts2 * 0.5;
          var my2 = by - ts2 * 0.5 - mm * ts2 * 0.9;
          g.fillStyle = 'rgba(255,238,190,' + (0.85 * (1 - mm)).toFixed(2) + ')';
          g.fillRect(Math.round(mx2), Math.round(my2), 2, 2);
        }
      } else if (b.k === 'zzz') {
        g.font = '700 ' + Math.round(ts2 * 0.42) + 'px "Pretendard",system-ui,sans-serif';
        g.fillStyle = 'rgba(220,232,255,' + (0.85 * (1 - k)).toFixed(2) + ')';
        g.fillText('💤', cx + ts2 * 0.3 + k * ts2 * 0.4, by - ts2 * 0.9 - k * ts2 * 0.7);
      } else if (b.k === 'pulse') {
        g.globalCompositeOperation = 'lighter';
        g.strokeStyle = 'rgba(180,220,255,' + (0.6 * (1 - k)).toFixed(2) + ')';
        g.lineWidth = 2;
        g.beginPath(); g.arc(cx, by - ts2 * 0.5, ts2 * (0.2 + k * 0.9), 0, 7); g.stroke();
      } else if (b.k === 'orbit') {
        g.globalCompositeOperation = 'lighter';
        for (var q = 0; q < 6; q++) {
          var ang2 = el / 300 + q * 1.05;
          g.fillStyle = 'rgba(200,225,255,' + (0.8 * (1 - k)).toFixed(2) + ')';
          g.fillRect(Math.round(cx + Math.cos(ang2) * ts2 * 0.45), Math.round(by - ts2 * 0.55 + Math.sin(ang2) * ts2 * 0.25), 2, 2);
        }
      } else if (b.k === 'notes') {
        g.font = '700 ' + Math.round(ts2 * 0.34) + 'px "Pretendard",system-ui,sans-serif';
        g.fillStyle = 'rgba(255,232,190,' + (0.85 * (1 - k)).toFixed(2) + ')';
        g.fillText('♪', cx + Math.sin(el / 300) * ts2 * 0.3, by - ts2 * 0.7 - k * ts2 * 0.8);
      } else if (b.k === 'holylight') {
        g.globalCompositeOperation = 'lighter';
        var lg = g.createLinearGradient(cx, by - ts2 * 2.4, cx, by);
        lg.addColorStop(0, 'rgba(255,236,180,0)');
        lg.addColorStop(0.5, 'rgba(255,236,180,' + (0.30 * (1 - k)).toFixed(3) + ')');
        lg.addColorStop(1, 'rgba(255,236,180,0)');
        g.fillStyle = lg;
        g.fillRect(cx - ts2 * 0.3, by - ts2 * 2.4, ts2 * 0.6, ts2 * 2.4);
        drawGlow(g, cx, by - ts2 * 0.4, ts2 * 1.2, '255,232,170', 0.28 * (1 - k));
      }
      g.restore();
    }
  }

  /* 난로 앞에서 따뜻하게 웅크린 펫 — 하트와 온기 */
  function drawPetWarm(g, ox, oy, ts2, ts) {
    if (!ST || !ST.petWarm || performance.now() > ST.petWarm) return;
    var petX = ox + (ST.pet.x + 0.5) * ts2, petY = oy + (ST.pet.y + 1) * ts2;
    g.save();
    g.globalCompositeOperation = 'lighter';
    drawGlow(g, petX, petY - ts2 * 0.4, ts2 * 1.1, '255,170,110', 0.16);
    g.restore();
    for (var i = 0; i < 3; i++) {
      var ph = ((ts / 2200) + i / 3) % 1;
      g.globalAlpha = 0.9 * (1 - ph);
      g.font = '700 ' + Math.round(ts2 * (0.2 + ph * 0.12)) + 'px "Pretendard",system-ui,sans-serif';
      g.fillStyle = i % 2 ? '#ff9ec0' : '#ffd0a0';
      g.fillText(i % 2 ? '♥' : '♡', petX + Math.sin(ph * 7 + i) * ts2 * 0.28, petY - ts2 * 0.55 - ph * ts2 * 0.9);
    }
    g.globalAlpha = 1;
  }

  function nearest() {
    if (!ST) return null;
    var r = ST.room, px = Math.round(ST.px), py = Math.round(ST.py);
    var best = null, bd = 99;
    r.npcs.forEach(function (n) {
      var d = Math.abs(n.x - px) + Math.abs(n.y - py);
      if (d <= 1 && d < bd) { bd = d; best = { x: n.x, y: n.y, kind: 'npc', n: n }; }
    });
    r.objs.forEach(function (o) {
      var d = Math.abs(o.x - px) + Math.abs(o.y - py);
      if (d <= 1 && d < bd) { bd = d; best = { x: o.x, y: o.y, kind: 'obj', o: o }; }
    });
    if (Math.abs(ST.exitX - px) + Math.abs(r.h - 1 - py) <= 1) {
      best = { x: ST.exitX, y: r.h - 1, kind: 'exit' };
    }
    return best;
  }

  function refreshActs() {
    var box = $id('inActs');
    if (!box || !ST) return;
    if (ST.asleep || (ST.walk && ST.walk.length) || ST.cook) { box.innerHTML = ''; ST.nearKey = ''; return; }
    var near = nearest();
    ST.lookObj = (near && near.kind === 'obj') ? near.o : null;
    var _litTag = (near && near.kind === 'obj' && PROP_TOGGLE[near.o.k]) ? (litOf(near.o) ? ':on' : ':off') : '';
    var key = near ? (near.kind + ':' + (near.o ? (propIsToggle(near.o) ? near.o.k + _litTag : near.o.act) : (near.n ? near.n.talk : 'exit'))) : '';
    if (key === ST.nearKey && key !== '') return;
    ST.nearKey = key;
    var h = '';
    if (near) {
      if (near.kind === 'npc') {
        h += '<button class="main" data-iact="talk:' + near.n.talk + '">💬 ' + npcName(near.n.k) + '와 이야기한다</button>';
      } else if (near.kind === 'obj') {
        if (propIsToggle(near.o)) h += '<button class="main" data-iact="propfx">' + propLabel(near.o) + '</button>';
        else h += '<button class="main" data-iact="' + near.o.act + '">' + near.o.label + '</button>';
      } else if (near.kind === 'exit') {
        h += '<button class="main" data-iact="exit">🚪 마을로 나간다</button>';
      }
    }
    /* 4단계 — 내 방 기본 단축 버튼(요리·휴식·꾸미기·대화): 가까이 간 대상이 없을 때도 바로 쓸 수 있게 */
    if (!near && ST.id === 'home') {
      var enH = (typeof window.LANG === 'string' && window.LANG.indexOf('en') === 0);
      h += '<button class="main" data-iact="cookhearth">🍳 ' + (enH ? 'Cook' : '요리') + '</button>' +
        '<button data-iact="rest">🛏️ ' + (enH ? 'Rest' : '휴식') + '</button>' +
        '<button data-iact="home:edit">🎨 ' + (enH ? 'Decorate' : '꾸미기') + '</button>' +
        '<button data-iact="talk:butler">💬 ' + (enH ? 'Talk' : '대화') + '</button>';
    }
    /* 우측 상단 '나가기' 하나로 통일 — 하단에 같은 버튼을 또 두지 않는다 */
    box.innerHTML = h;
    box.querySelectorAll('[data-iact]').forEach(function (b) {
      b.onclick = function () { act(b.getAttribute('data-iact')); };
    });
  }

  var TALK_OF = { priest: 'priest', nun: 'nun', mage: 'mage', librarian: 'librarian', merchant: 'merchant', bard: 'bard',
    instructor: 'instructor', kailyn: 'kailyn', smith: 'smith', barkeep: 'barkeep', informant: 'informant',
    prince: 'prince', steward: 'steward', lea: 'lea', luna: 'luna', tailor: 'tailor' };

  function act(a) {
    if (!a) return;
    try { if (RG_AUDIO) RG_AUDIO.sfx('click'); } catch (e) {}
    var _o = ST && ST.lookObj;
    /* 소품을 누를 때 그 자리에서 터지는 연출 (기존 동작은 그대로 둔다) */
    if (_o && PROP_BURST[_o.k] && a !== 'propfx' && a.indexOf('talk:') !== 0) spawnBurst(_o, PROP_BURST[_o.k]);
    if (a === 'exit') { close(); return; }
    if (a === 'propfx') {
      var o2 = ST && ST.lookObj;
      if (!o2 || !PROP_TOGGLE[o2.k]) return;
      var on = !litOf(o2);
      setLit(o2, on);
      var nm = PROP_TOGGLE[o2.k].name;
      var en2 = false;
      try { en2 = !!(window.RG_I18N && RG_I18N.isEn); } catch (e) { en2 = false; }
      var nmEn = { fireplace: 'Fireplace', candle: 'Candle', lantern: 'Lamp', lamp: 'Lamp', starlamp: 'Starlamp', censer: 'Censer', well: 'Well', fountain: 'Fountain', torch: 'Torch' }[o2.k] || 'Light';
      if (on) {
        spawnBurst(o2, o2.k === 'fireplace' ? 'spark' : 'motes');
        try { if (RG_AUDIO) RG_AUDIO.sfx(o2.k === 'fireplace' ? 'crit' : 'lampOn'); } catch (e) {}
        try { RG.toast(en2 ? ('🔥 ' + nmEn + ' is lit') : ('🔥 ' + nm + ' 불이 켜졌습니다')); } catch (e) {}
        if (o2.k === 'fireplace') {
          ST.petWarm = performance.now() + 14000;
          try {
            var pn = (window.RG_PET && RG_PET.hasPet && RG_PET.hasPet()) ? RG_PET.name() : '';
            if (pn && !en2) ST.bubble = { t: performance.now(), text: josa(pn, '이', '가') + ' 난로 앞으로 갑니다' };
            RG.toast(en2 ? '🔥 A fire is burning in the fireplace' : '🔥 벽난로에 불이 붙었습니다');
          } catch (e) {}
        }
      } else {
        try { if (RG_AUDIO) RG_AUDIO.sfx('lampOff'); } catch (e) {}
        try { RG.toast(en2 ? ('🫧 ' + nmEn + ' is out') : ('🫧 ' + nm + ' 불을 끕니다')); } catch (e) {}
        if (o2.k === 'fireplace') ST.petWarm = 0;
      }
      ST.nearKey = '';
      refreshActs();
      return;
    }
    if (a === 'look') {
      var o = ST && ST.lookObj;
      try { RG.toast(o && o.note ? o.note : '가만히 살펴보았다.'); } catch (e) {}
      return;
    }
    if (a.indexOf('talk:') === 0) {
      var id = a.slice(5);
      if (id === 'butler' && window.RG_STAGE2 && RG_STAGE2.openButler) { RG_STAGE2.openButler(); return; }
      if (window.RG_TALK) RG_TALK.openTown(id);
      return;
    }
    var V = window.RG_VILLAGE;
    var bid = ST.id;
    if (a === 'pray') { V && V.buildingAction('temple', 'pray'); return; }
    if (a === 'statue') { V && V.buildingAction('temple', 'pray'); return; }
    if (a === 'crystal') { V && V.buildingAction('temple', 'pray'); return; }
    if (a === 'outfit') {
      try { if (window.RG_SHOP && RG_SHOP.tab) RG_SHOP.tab('outfit'); } catch (e) {}
      try { if (RG.cmds && RG.cmds.shop) RG.cmds.shop(); } catch (e) {}
      return;
    }
    if (a === 'schedule') { try { RG.sheetSchedule(); } catch (e) {} return; }
    if (a === 'shelf') { if (window.RG_TALK) RG_TALK.openTown('librarian'); return; }
    if (a === 'globe') { if (window.RG_TALK) RG_TALK.openTown('librarian'); return; }
    if (a === 'magic') { V && V.buildingAction('tower', 'study'); return; }
    if (a === 'train') { V && V.buildingAction('barracks', 'train'); return; }
    if (a === 'duel') { V && V.buildingAction('barracks', 'duel'); return; }
    if (a === 'gear') { V && V.buildingAction('barracks', 'train'); return; }
    if (a === 'forge') { if (window.RG_TALK) RG_TALK.openTown('smith'); return; }
    if (a === 'mats') { if (window.RG_TALK) RG_TALK.openTown('smith'); return; }
    if (a === 'bargain') { V && V.buildingAction('mart', 'bargain'); return; }
    if (a === 'sell') { V && V.buildingAction('mart', 'sell'); return; }
    if (a === 'shop') { try { if (window.RG_SHOP && RG_SHOP.tab) RG_SHOP.tab('outfit'); } catch (e) {} try { if (RG.cmds && RG.cmds.shop) RG.cmds.shop(); } catch (e) {} return; }
    if (a === 'barkeep') { if (window.RG_TALK) RG_TALK.openTown('barkeep'); return; }
    if (a === 'stargaze') { V && V.buildingAction('night', 'stargaze'); return; }
    if (a === 'nightshop') { V && V.buildingAction('night', 'nightshop'); return; }
    if (a === 'court') { try { if (RG.sheetCourt) RG.sheetCourt(); else if (RG.doAudience) RG.doAudience(); } catch (e) {} return; }
    if (a === 'fame') {
      try { RG.toast('마을 명성 ' + Math.round((RG.S.village && RG.S.village.fame) || 0) + ' · 왕국 명성 ' + (RG.S.fame || 0)); } catch (e) {}
      return;
    }
    if (a === 'heal') { try { RG.applyFx({ stress: -8, hp: 2 }); RG.toast('붕대를 감았다 · 피로 -8 · 체력 +2'); } catch (e) {} return; }
    if (a === 'art') { try { RG.applyFx({ art: 1 }); RG.toast('악보를 읽었다 · 예술 +1'); } catch (e) {} return; }
    if (a === 'gossip') { if (window.RG_TALK) RG_TALK.openTown('lea'); return; }
    if (window.RG_IN_EXT && typeof RG_IN_EXT[a] === 'function') { try { RG_IN_EXT[a](ST); } catch (e) {} return; }
    if (window.RG_STAGE2 && RG_STAGE2.roomAct) { try { RG_STAGE2.roomAct(a, ST); } catch (e2) {} return; }
  }

  function loop(ts) {
    if (!ST) return;
    var wr = document.getElementById('inWrap');
    if (wr && (Math.abs((wr.clientWidth || 0) - (ST.vw || 0)) > 2 || Math.abs((wr.clientHeight || 0) - (ST.vh || 0)) > 2)) resizeCanvas();
    var dt = Math.min(0.05, (ts - last) / 1000 || 0.016);
    last = ts;
    var speed = 4.6;
    var dx = 0, dy = 0;
    /* 잠드는 중 — 화면 색조와 회복만 진행하고 조작은 받지 않는다 */
    if (ST.asleep) {
      sleepTick(ts);
      frame(ts);
      refreshActs();
      raf = requestAnimationFrame(loop);
      return;
    }
    /* 요리 중 — 제자리에 서서 조리하고, 접시가 나오면 조리대 앞으로 한 걸음 옮긴다 */
    if (ST.cook) {
      ST.held = null;
      ST.moving = false;
      var cw = ST.cookWalk;
      if (cw) {
        var cvx = cw.x - ST.px, cvy = cw.y - ST.py, cvd = Math.hypot(cvx, cvy);
        var cvm = speed * dt;
        if (cvd <= cvm) { ST.px = cw.x; ST.py = cw.y; ST.cookWalk = null; ST.dir = cw.dir || 'up'; ST.face = 1; }
        else {
          ST.px += cvx / cvd * cvm; ST.py += cvy / cvd * cvm;
          if (Math.abs(cvx) > Math.abs(cvy)) { ST.dir = 'side'; ST.face = cvx > 0 ? 1 : -1; }
          else ST.dir = cvy < 0 ? 'up' : 'down';
          ST.moving = true; ST.bob += dt * 11;
        }
      }
      frame(ts);
      refreshActs();
      raf = requestAnimationFrame(loop);
      return;
    }
    /* 침대로 걸어가는 중 — 지금 서 있는 칸에서 한 칸씩 실제로 걷는다 */
    if (ST.walk && ST.walk.length) {
      ST.held = null;
      var wp = ST.walk[0];
      var wvx = wp.x - ST.px, wvy = wp.y - ST.py;
      var wd = Math.hypot(wvx, wvy);
      var wmv = speed * dt;
      if (wd <= wmv) { ST.px = wp.x; ST.py = wp.y; ST.walk.shift(); }
      else { ST.px += wvx / wd * wmv; ST.py += wvy / wd * wmv; }
      if (Math.abs(wvx) > Math.abs(wvy)) { ST.dir = 'side'; if (Math.abs(wvx) > 0.03) ST.face = wvx > 0 ? 1 : -1; }
      else if (Math.abs(wvy) > 0.03) ST.dir = wvy < 0 ? 'up' : 'down';
      dx = wvx; dy = wvy;
      ST.moving = true;
      ST.bob += dt * 11;
      if (!ST.walk.length) beginLie();
      /* 펫도 같은 자리로 따라온다 */
      if (window.RG_PET && RG_PET.hasPet && RG_PET.hasPet()) {
        var ptx = ST.px - 0.95, pty = ST.py + 0.35;
        var pdx0 = ptx - ST.pet.x, pdy0 = pty - ST.pet.y, pd0 = Math.hypot(pdx0, pdy0);
        if (pd0 > 0.28) { var mv0 = Math.min(pd0, speed * 1.25 * dt); ST.pet.x += pdx0 / pd0 * mv0; ST.pet.y += pdy0 / pd0 * mv0; }
      }
      frame(ts);
      refreshActs();
      raf = requestAnimationFrame(loop);
      return;
    }
    if (ST.held) {
      var d = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[ST.held];
      if (d) {
        var nx = ST.px + d[0] * speed * dt, ny = ST.py + d[1] * speed * dt;
        if (!blocked(Math.round(nx), Math.round(ST.py))) ST.px = nx;
        if (!blocked(Math.round(ST.px), Math.round(ny))) ST.py = ny;
        if (d[0]) { ST.dir = 'side'; ST.face = d[0] > 0 ? 1 : -1; }
        else ST.dir = d[1] < 0 ? 'up' : 'down';
        dx = d[0]; dy = d[1];
      }
    }
    ST.moving = !!(dx || dy);
    if (ST.moving) ST.bob += dt * 11;
    /* 출구 문 바로 위 경계에 닿은 자리에서, 문 중심에서 반 칸 안일 때만 아래로 나간다 */
    if (ST.held === 'down' && !(ST.cd && performance.now() < ST.cd)) {
      var ex0 = (ST.exitX != null ? ST.exitX : Math.floor(ST.room.w / 2));
      /* 세로: 출구 문(r.h-1) 바로 앞까지 붙었을 때만 — 한 칸 떨어지면 나가지 않는다.
         방 안 충돌 경계가 r.h-1 이므로 실제로 설 수 있는 마지막 자리는 r.h-1.5 부근이다. */
      var _ehTol = ST.room.rv ? 0.62 : 0.42;
      if (ST.py >= ST.room.h - 1.55 && Math.abs(ST.px - ex0) <= _ehTol) {
        close();
        return;
      }
    }
    /* 펫이 옆·뒤에서 따라온다. 난로에 불이 켜져 있으면 난로 앞으로 가서 온기를 쬔다 */
    if (window.RG_PET && RG_PET.hasPet && RG_PET.hasPet()) {
      var tx = ST.px - 0.95, ty = ST.py + 0.35;
      var warming = ST.petWarm && performance.now() < ST.petWarm;
      if (!warming && ST.petWarm) ST.petWarm = 0;
      if (warming) {
        var ws = warmSpot();
        if (ws) { tx = ws.x + 0.5; ty = ws.y + 0.28; }
      }
      var pdx = tx - ST.pet.x, pdy = ty - ST.pet.y;
      var pd = Math.hypot(pdx, pdy);
      if (pd > 0.28) {
        var mv = Math.min(pd, speed * 1.25 * dt);
        ST.pet.x += pdx / pd * mv; ST.pet.y += pdy / pd * mv;
      }
    }
    /* 문 앞에 서면 자동으로 나갈 수 있게 안내 */
    frame(ts);
    refreshActs();
    raf = requestAnimationFrame(loop);
  }

  window.RG_IN = {
    open: open, close: close, isOpen: function () { return !!ST; },
    rooms: ROOMS, map: MAP,
    state: function () { return ST; },
    /* 화덕·벽난로에 실제로 불을 붙인다 (요리 시작 시) */
    lightFire: function (o) { if (o && PROP_TOGGLE[o.k]) { setLit(o, true); ST.nearKey = ''; } },
    setLit: function (o, v) { setLit(o, !!v); },
    refresh: function () { if (!ST) return; paintBg(); ST.nearKey = ''; refreshActs(); },
    npcName: npcName,
    /* 여관 숙박 */
    talkExtra: talkExtra, beginSleep: beginSleep, sleepInBed: sleepInBed, lodge: LODGE,
    regularLine: regularLine, visitsOf: visitsOf,
    lodgeHere: function () { return lodgeOf(); },
    sleepState: function () {
      if (!ST) return null;
      var L = LODGE[ST.id] || null;
      return { room: ST.id, lodging: !!L, walk: !!(ST.walk && ST.walk.length), asleep: !!ST.asleep,
        px: +ST.px.toFixed(2), py: +ST.py.toFixed(2),
        bed: (bedObj() ? [bedObj().x, bedObj().y] : null),
        elapsed: ST.asleep ? Math.round(performance.now() - ST.asleep.t0) : 0 };
    }
  };
})();
