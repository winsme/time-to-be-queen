import asyncio, sys, json, time
sys.path.insert(0,'/workspace/build/queen-pages')
from shot import open_page
from playwright.async_api import async_playwright
BASE = "file:///workspace/mini-apps/raising/index.html?p" + str(int(time.time()))
OUT = "/workspace/downloads/2026-12-15-실내요리"
async def main():
    errs=[]; bad=[]
    async with async_playwright() as p:
        b,ctx,page = await open_page(p, BASE, 390, 844, 2)
        page.on("pageerror", lambda e: errs.append("P:"+str(e)))
        page.on("console", lambda m: errs.append("C:"+m.text) if m.type=="error" else None)
        page.on("response", lambda r: bad.append((r.status,r.url[-40:])) if r.status>=400 else None)
        await page.goto(BASE, wait_until="load", timeout=240000)
        await page.wait_for_timeout(3500)
        await page.tap("#btnTitleNew"); await page.wait_for_timeout(400)
        await page.tap("#btnStart"); await page.wait_for_timeout(3500)
        try: await page.click("#ehSkip", timeout=2500)
        except Exception: pass
        await page.wait_for_timeout(1500)
        r = await page.evaluate("""() => { RG.S.age=15; RG.S.month=10; RG.S.gold=4200;
          try{RG.village.openTown();}catch(e){}
          const eo=document.getElementById('ehOpen'); if(eo){eo.hidden=true;eo.style.display='none';}
          const L=RG_LIFE.ensure(); L.fish={herring:5,tuna:5}; L.produce={'radish#1':5,'starradish#1':5};
          const ok={};
          oks = ['cook_pan.webp','cook_pot.webp','cook_goldplate.webp','fish_trout.webp','fish_tuna.webp'];
          oks.forEach(k=>{ try{ const s=window.A(k); ok[k]= !!s && String(s).indexOf('data:')===0; }catch(e){ ok[k]='err'; } });
          return ok; }""")
        print('assets', json.dumps(r, ensure_ascii=False))
        await page.evaluate("""() => { RG_LIFE.cookStart('goldplate','butler'); }""")
        await page.wait_for_timeout(800)
        st = await page.evaluate("""() => { const s=RG_IN.isOpen()?RG_IN.state():null; const L=RG_LIFE.state();
          const hob = s? s.room.objs.filter(o=>o.hearth)[0]:null;
          const im = RG_LIFE.cookImg ? RG_LIFE.cookImg('pot') : null;
          return {room:s?s.id:null, cook:L.cook?L.cook.r.id:null, plateY:hob&&hob._plateY?+hob._plateY.toFixed(1):null,
            potImg: im? [im.naturalWidth, im.naturalHeight]:null}; }""")
        print('cook', json.dumps(st, ensure_ascii=False))
        await page.screenshot(path=OUT+"/32_mini_pan.png")
        await page.wait_for_timeout(1800)
        await page.screenshot(path=OUT+"/33_mini_plate.png")
        print('HTTP>=400', bad[:3]); print('errors', json.dumps(errs[:6], ensure_ascii=False)[:500])
        await b.close()
asyncio.run(main())
