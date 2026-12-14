"""내 방 주방 소품의 실제 그려진 사각형·상판 좌표 실측."""
import asyncio, sys, json, time
sys.path.insert(0, '/workspace/build/queen-pages')
from shot import open_page
from playwright.async_api import async_playwright
BASE = "file:///workspace/build/queen-pages/index.html?p" + str(int(time.time()))

BOOT = """() => { const S=RG.S; S.age=15; S.month=10;
  try{RG.closeSheet();}catch(e){}
  const w=document.getElementById('sheetWrap'); if(w) w.hidden=true;
  try{RG.village.openTown();}catch(e){}
  const L=RG_LIFE.ensure(); L.fish={herring:5}; L.produce={'radish#1':6};
}"""

DUMP = """() => {
  RG_IN.open('home');
  const st = RG_IN.state();
  return new Promise(res => setTimeout(() => {
    const out = st.room.objs.map(o => ({k:o.k,x:o.x,y:o.y,dr:o._dr?{x:+o._dr.x.toFixed(1),y:+o._dr.y.toFixed(1),w:+o._dr.w.toFixed(1),h:+o._dr.h.toFixed(1)}:null, plateY:o._plateY?+o._plateY.toFixed(1):null}));
    res({ts:st.tsDyn, ox:+st.ox.toFixed(1), oy:+st.oy.toFixed(1), objs:out,
      prop: (()=>{ const im = RG_PIX.prop('prep','temple',0); const hb = RG_PIX.prop('hearth','temple',0);
        return {prep:[im.width,im.height], hearth:[hb.width,hb.height]}; })()});
  }, 900));
}"""

async def main():
    errs=[]
    async with async_playwright() as p:
        b, ctx, page = await open_page(p, BASE, 390, 844, 2)
        page.on("pageerror", lambda e: errs.append("P:"+str(e)))
        await page.goto(BASE, wait_until="load", timeout=180000)
        await page.wait_for_timeout(2600)
        await page.tap("#btnTitleNew"); await page.wait_for_timeout(300)
        await page.tap("#btnStart"); await page.wait_for_timeout(3000)
        try: await page.click("#ehSkip", timeout=2000)
        except Exception: pass
        await page.wait_for_timeout(1000)
        await page.evaluate(BOOT)
        d = await page.evaluate(DUMP)
        print(json.dumps(d, ensure_ascii=False, indent=1))
        print('errs', errs[:5])
        await b.close()
asyncio.run(main())
