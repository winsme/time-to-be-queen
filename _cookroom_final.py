"""최종 배포용 스샷 — 혼자/아빠/집사 3종 + 별장 + 야외에서 주방으로 들어가기."""
import asyncio, sys, json, time, os
sys.path.insert(0, '/workspace/build/queen-pages')
from shot import open_page
from playwright.async_api import async_playwright

BASE = "file:///workspace/build/queen-pages/index.html?p" + str(int(time.time()))
OUT = "/workspace/downloads/2026-12-15-실내요리"
os.makedirs(OUT, exist_ok=True)

BOOT = """() => { const S=RG.S; S.age=15; S.month=10; S.gold=4200; S.open=1;
  try{RG.closeSheet();}catch(e){}
  const w=document.getElementById('sheetWrap'); if(w) w.hidden=true;
  try{RG.village.openTown();}catch(e){}
  const eo=document.getElementById('ehOpen'); if(eo){eo.style.display='none'; eo.hidden=true;}
  ['ehTitle','ehSub','ehSkip','ehCta','ehGuide'].forEach(id=>{const e=document.getElementById(id); if(e){e.hidden=true; e.style.display='none';}});
  const L=RG_LIFE.ensure(); L.fish={herring:9,tuna:9}; L.produce={'radish#1':9,'starradish#1':9};
}"""

PICK = """([rid, chef]) => { RG_LIFE.cookSheet();
  const b=[...document.querySelectorAll('#sheetBody [data-cook]')].find(x=>x.getAttribute('data-cook')===rid);
  if(!b) return {err:'no recipe'}; b.click();
  const c=[...document.querySelectorAll('#lifeChefPick [data-chef]')].find(x=>x.getAttribute('data-chef')===chef);
  if(!c) return {err:'no chef'}; c.click(); return {ok:1}; }"""

STATE = """() => { const st=RG_IN.isOpen()?RG_IN.state():null; const L=RG_LIFE.state();
  return {id: st?st.id:null, cook: L.cook?{rid:L.cook.r.id,chef:L.cook.chef}:null,
    girl: st?[+st.px.toFixed(1),+st.py.toFixed(1)]:null, npcs: st? st.room.npcs.map(n=>[n.k,n.x,n.y]):null}; }"""

async def main():
    errs=[]
    async with async_playwright() as p:
        b, ctx, page = await open_page(p, BASE, 390, 844, 2)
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

        # 0) 야외(마을)에서 요리를 눌렀을 때 — 주방으로 들어가는 장면
        await page.evaluate(PICK, ['herbgrill','alone'])
        await page.wait_for_timeout(600)
        await page.screenshot(path=OUT + "/10_enter_kitchen.png")
        print('enter', json.dumps(await page.evaluate(STATE), ensure_ascii=False))
        await page.wait_for_timeout(2600)
        # 1) 혼자 — 프라이팬
        await page.evaluate(PICK, ['herbgrill','alone'])
        await page.wait_for_timeout(700)
        await page.screenshot(path=OUT + "/11_alone_pan.png")
        print('alone', json.dumps(await page.evaluate(STATE), ensure_ascii=False))
        await page.wait_for_timeout(1500)
        await page.screenshot(path=OUT + "/12_alone_plate.png")
        await page.wait_for_timeout(2200)
        # 2) 아빠와 함께 — 냄비
        await page.evaluate(PICK, ['seafoodpot','dad'])
        await page.wait_for_timeout(700)
        await page.screenshot(path=OUT + "/13_dad_pot.png")
        print('dad', json.dumps(await page.evaluate(STATE), ensure_ascii=False))
        await page.wait_for_timeout(1500)
        await page.screenshot(path=OUT + "/14_dad_plate.png")
        await page.wait_for_timeout(2200)
        # 3) 집사와 함께 — 황금 정식
        await page.evaluate(PICK, ['goldplate','butler'])
        await page.wait_for_timeout(700)
        await page.screenshot(path=OUT + "/15_butler_pot.png")
        print('butler', json.dumps(await page.evaluate(STATE), ensure_ascii=False))
        await page.wait_for_timeout(1500)
        await page.screenshot(path=OUT + "/16_butler_plate.png")
        await page.wait_for_timeout(2200)
        # 4) 별장 주방
        await page.evaluate("() => { try{RG_IN.close();}catch(e){} RG_IN.open('island_villa'); }")
        await page.wait_for_timeout(700)
        await page.screenshot(path=OUT + "/17_villa_kitchen.png")
        await page.evaluate(PICK, ['vegsoup','dad'])
        await page.wait_for_timeout(700)
        await page.screenshot(path=OUT + "/18_villa_pot.png")
        print('villa', json.dumps(await page.evaluate(STATE), ensure_ascii=False))
        await page.wait_for_timeout(1500)
        await page.screenshot(path=OUT + "/19_villa_plate.png")
        await page.wait_for_timeout(2000)
        print('ERRORS', json.dumps(errs[:10], ensure_ascii=False)[:900])
        await b.close()
asyncio.run(main())
