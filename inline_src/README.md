# inline_src — index.html에 그대로 들어가는 스크립트 원본

`index.html`은 단일 파일로 동작하도록 아래 스크립트를 인라인으로 품고 있습니다.
`inline_src/<name>.js`를 고친 뒤 `python3 build_inline.py`를 실행하면
index.html의 같은 이름 블록만 새 내용으로 바뀝니다(다른 블록은 건드리지 않음).

- game.js     : 인라인 최신본(가문 유산·수확제 훅·모험 장비 보너스 반영)
- village.js  : 인라인 최신본 + 별빛 마을 도트 렌더러/잡화점·학당 문
- explore.js  : 새 도트 무사수행 엔진
- pixel.js    : 공용 도트 그래픽 엔진 (index.html의 explore.js 앞 블록)
- festival.js : 수확제·축전 1:1 대결/경연 연출 (village.js 앞 블록)

주의: 저장소 루트의 game.js / village.js 파일은 인라인본보다 오래된 사본입니다.
      화면에 실제로 쓰이는 것은 index.html 안의 인라인 코드입니다.
