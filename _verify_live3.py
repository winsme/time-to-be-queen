import asyncio, sys, json, time
sys.path.insert(0,'/workspace/build/queen-pages')
from shot import open_page
from playwright.async_api import async_playwright
URL = "https://winsme.github.io/time-to-be-queen/?v=" + str(int(time.time()))
OUT = "/workspace/downloads/2026-12-15-실내요리"
async def main():
    errs=[]; bad=[]
    async with async_playwright() as p:
        b,ctx,page = await open_page(p, URL, 390, 844, 2)
        page.on("pageerror", lambda e: errs.append("P:"+str(e)))
        page.on("console", lambda m: errs.append("C:"+m.text) if m.type=="error" else None)
        page.on("response", lambda r: bad.append((r.status, r.url[:60])) if r.status>=400 else None)
        await page.goto(URL, wait_until="load", timeout=240000)
        await page.wait_for_timeout(3500)
        await page.tap("#btnTitleNew"); await page.wait_for_timeout(400)
        await page.tap("#btnStart"); await page.wait_for_timeout(3500)
        try: await page.click("#ehSkip", timeout=2500)
        except Exception: pass
        await page.wait_for_timeout(1500)
        r = await page.evaluate("""() => { RG.S.age=15; RG.S.month=10; RG.S.gold=4200;
          try{RG.village.openTown();}catch(e){}
          const eo=document.getElementById('ehOpen'); if(eo){eo.hidden=true;eo.style.display='none';}
          const L=RG_LIFE.ensure(); L.fish={herring:5}; L.produce={'radish#1':5};
          const out={};
          ['noble','knight','mage','merchant','drifter'].forEach(j=>{ RG.S.origin=j; RG_STAGE2.refreshMyRoom();
            RG_IN.open('home'); const st=RG_IN.state();
            out[j]=[st.room.objs.filter(o=>o.hearth).length, st.room.objs.filter(o=>o.k==='prep').length];
            RG_IN.close(); });
          RG.S.origin='noble'; RG_IN.open('island_villa'); const v=RG_IN.state();
          out.villa=[v.room.objs.filter(o=>o.hearth).length, v.room.objs.filter(o=>o.k==='prep').length];
          RG_IN.close();
          return out; }""")
        print('live kitchens', json.dumps(r, ensure_ascii=False))
        await page.wait_for_timeout(600)
        await page.evaluate("""() => { RG.village.openTown(); RG_LIFE.cookStart('herbgrill','dad'); }""")
        await page.wait_for_timeout(700)
        st = await page.evaluate("""() => { const s=RG_IN.isOpen()?RG_IN.state():null; const L=RG_LIFE.state();
          const hob = s? s.room.objs.filter(o=>o.hearth)[0]:null;
          return {room:s?s.id:null, cook:L.cook?{hx:L.cook.hx,hy:L.cook.hy}:null, girl:s?[s.px,s.py]:null,
            plateY: hob&&hob._plateY? +hob._plateY.toFixed(1):null,
            hud:(document.getElementById('inCook')||{}).hidden===false?document.getElementById('inCook').innerText.replace(/\\n+/g,' | '):null}; }""")
        print('live cook', json.dumps(st, ensure_ascii=False))
        await page.screenshot(path=OUT+"/30_live_pan.png")
        await page.wait_for_timeout(1800)
        await page.screenshot(path=OUT+"/31_live_plate.png")
        print('HTTP>=400', bad[:3])
        print('errors', json.dumps(errs[:6], ensure_ascii=False)[:600])
        await b.close()
asyncio.run(main())
