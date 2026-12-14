import asyncio, sys, json, time
sys.path.insert(0,'/workspace/build/queen-pages')
from shot import open_page
from playwright.async_api import async_playwright
BASE = "file:///workspace/build/queen-pages/index.html?p" + str(int(time.time()))
async def main():
    errs=[]
    async with async_playwright() as p:
        b,ctx,page = await open_page(p, BASE, 390, 844, 2)
        page.on("pageerror", lambda e: errs.append("P:"+str(e)))
        page.on("console", lambda m: errs.append("C:"+m.text) if m.type=="error" else None)
        await page.goto(BASE, wait_until="load", timeout=240000)
        await page.wait_for_timeout(2600)
        await page.tap("#btnTitleNew"); await page.wait_for_timeout(300)
        await page.tap("#btnStart"); await page.wait_for_timeout(3200)
        try: await page.click("#ehSkip", timeout=2500)
        except Exception: pass
        await page.wait_for_timeout(1200)
        r = await page.evaluate("""() => { RG.S.age=15; RG.S.month=10; RG.S.gold=4200;
          try{RG.village.openTown();}catch(e){}
          const eo=document.getElementById('ehOpen'); if(eo){eo.hidden=true;eo.style.display='none';}
          const L=RG_LIFE.ensure(); L.fish={herring:5,tuna:5}; L.produce={'radish#1':5,'starradish#1':5};
          const out={dishes:{}, fish:{}};
          ['pan','pot','herbgrill','vegsoup','seafoodpot','goldplate','salad'].forEach(k=>{
            const im=RG_LIFE.cookImg(k); out.dishes[k]= im? [im.naturalWidth,im.naturalHeight]:null; });
          ['trout','tuna','octopus','seahorse'].forEach(k=>{ const im=RG_LIFE.fishImg(k); out.fish[k]= im?[im.naturalWidth,im.naturalHeight]:null; });
          out.before = (function(){ try{ return RG_AUDIO.state? RG_AUDIO.state():null; }catch(e){ return null; } })();
          return out; }""")
        print('assets', json.dumps(r, ensure_ascii=False))
        await page.evaluate("() => { RG_LIFE.cookStart('herbgrill','alone'); }")
        await page.wait_for_timeout(700)
        mid = await page.evaluate("() => { try{ return {st: RG_AUDIO.state? RG_AUDIO.state():null, scene: RG_AUDIO.scene? RG_AUDIO.scene():null}; }catch(e){ return null; } }")
        print('cook bgm', json.dumps(mid, ensure_ascii=False))
        await page.wait_for_timeout(2600)
        await page.evaluate("() => { try{ RG_IN.close(); }catch(e){} }")
        await page.wait_for_timeout(1200)
        after = await page.evaluate("() => { try{ return {st: RG_AUDIO.state? RG_AUDIO.state():null, scene: RG_AUDIO.scene? RG_AUDIO.scene():null}; }catch(e){ return null; } }")
        print('after bgm', json.dumps(after, ensure_ascii=False))
        print('errors', json.dumps(errs[:6], ensure_ascii=False)[:400])
        await b.close()
asyncio.run(main())
