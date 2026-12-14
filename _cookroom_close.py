"""주방 클로즈업 — 큰 뷰포트로 방을 한눈에 담고 주방 구역만 잘라 본다."""
import asyncio, sys, json, time
sys.path.insert(0, '/workspace/build/queen-pages')
from shot import open_page
from playwright.async_api import async_playwright
BASE = "file:///workspace/build/queen-pages/index.html?p" + str(int(time.time()))
OUT = "/workspace/downloads/2026-12-15-실내요리"

BOOT = """() => { const S=RG.S; S.age=15; S.month=10; S.gold=4200;
  try{RG.closeSheet();}catch(e){}
  const w=document.getElementById('sheetWrap'); if(w) w.hidden=true;
  try{RG.village.openTown();}catch(e){}
  const eo=document.getElementById('ehOpen'); if(eo){eo.style.display='none'; eo.hidden=true;}
  ['ehTitle','ehSub','ehSkip','ehCta','ehGuide'].forEach(id=>{const e=document.getElementById(id); if(e){e.hidden=true; e.style.display='none';}});
  const L=RG_LIFE.ensure(); L.fish={herring:9,tuna:9}; L.produce={'radish#1':9,'starradish#1':9};
}"""

def pick(rid, chef):
    return """([rid, chef]) => {
      RG_LIFE.cookSheet();
      const b=[...document.querySelectorAll('#sheetBody [data-cook]')].find(x=>x.getAttribute('data-cook')===rid);
      if(!b) return {err:'no recipe'};
      b.click();
      const c=[...document.querySelectorAll('#lifeChefPick [data-chef]')].find(x=>x.getAttribute('data-chef')===chef);
      if(!c) return {err:'no chef'};
      c.click(); return {ok:1};
    }"""

async def main():
    errs=[]
    async with async_playwright() as p:
        b, ctx, page = await open_page(p, BASE, 460, 980, 2)
        page.on("pageerror", lambda e: errs.append("P:"+str(e)))
        page.on("console", lambda m: errs.append("C:"+m.text) if m.type=="error" else None)
        await page.goto(BASE, wait_until="load", timeout=180000)
        await page.wait_for_timeout(2600)
        await page.tap("#btnTitleNew"); await page.wait_for_timeout(300)
        await page.tap("#btnStart"); await page.wait_for_timeout(3000)
        try: await page.click("#ehSkip", timeout=2000)
        except Exception: pass
        await page.wait_for_timeout(1000)
        await page.evaluate(BOOT)
        await page.wait_for_timeout(500)
        print(await page.evaluate(pick('goldplate','butler'), ['goldplate','butler']))
        await page.wait_for_timeout(500)
        await page.screenshot(path=OUT+"/close_pan.png")
        await page.wait_for_timeout(1500)
        await page.screenshot(path=OUT+"/close_plate.png")
        await page.wait_for_timeout(1200)
        print('errs', errs[:5])
        await b.close()
asyncio.run(main())
