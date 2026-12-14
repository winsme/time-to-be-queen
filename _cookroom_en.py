import asyncio, sys, json, time
sys.path.insert(0,'/workspace/build/queen-pages')
from shot import open_page
from playwright.async_api import async_playwright
BASE = "file:///workspace/build/queen-pages/index.html?p" + str(int(time.time()))
OUT = "/workspace/downloads/2026-12-15-실내요리"
async def main():
    errs=[]
    async with async_playwright() as p:
        b,ctx,page = await open_page(p, BASE, 390, 844, 2)
        page.on("pageerror", lambda e: errs.append("P:"+str(e)))
        page.on("console", lambda m: errs.append("C:"+m.text) if m.type=="error" else None)
        await page.goto(BASE, wait_until="load", timeout=180000)
        await page.wait_for_timeout(2600)
        await page.evaluate("() => { try{ localStorage.setItem('lang_v1','en'); }catch(e){} }")
        await page.reload(wait_until="load")
        await page.wait_for_timeout(2600)
        await page.tap("#btnTitleNew"); await page.wait_for_timeout(400)
        await page.tap("#btnStart"); await page.wait_for_timeout(3200)
        try: await page.click("#ehSkip", timeout=2500)
        except Exception: pass
        await page.wait_for_timeout(1200)
        await page.evaluate("""() => { const S=RG.S; S.age=15; S.month=10; S.gold=4200;
          const w=document.getElementById('sheetWrap'); if(w) w.hidden=true;
          try{RG.village.openTown();}catch(e){}
          const eo=document.getElementById('ehOpen'); if(eo){eo.hidden=true;eo.style.display='none';}
          const L=RG_LIFE.ensure(); L.fish={herring:9}; L.produce={'radish#1':9};
        }""")
        await page.wait_for_timeout(600)
        await page.evaluate("""() => { RG_LIFE.cookSheet(); return 1; }""")
        await page.wait_for_timeout(400)
        sheets = await page.evaluate("() => (document.getElementById('sheetBody')||{}).innerText ? document.getElementById('sheetBody').innerText.slice(0,160) : null")
        print('SHEET:', json.dumps(sheets, ensure_ascii=False))
        await page.evaluate("""() => { const b=document.querySelector('#sheetBody [data-cook]'); if(b) b.click();
          const c=document.querySelector('#lifeChefPick [data-chef="dad"]'); if(c) c.click(); }""")
        await page.wait_for_timeout(600)
        hud = await page.evaluate("() => { const e=document.getElementById('inCook'); return e && !e.hidden ? e.innerText.replace(/\\n+/g,' | '):null; }")
        print('HUD(dad):', json.dumps(hud, ensure_ascii=False))
        await page.screenshot(path=OUT+"/20_en_dad.png")
        await page.wait_for_timeout(2600)
        await page.evaluate("""() => { RG_LIFE.cookSheet(); const b=document.querySelector('#sheetBody [data-cook]'); if(b) b.click();
          const c=document.querySelector('#lifeChefPick [data-chef="butler"]'); if(c) c.click(); }""")
        await page.wait_for_timeout(600)
        hud2 = await page.evaluate("() => { const e=document.getElementById('inCook'); return e && !e.hidden ? e.innerText.replace(/\\n+/g,' | '):null; }")
        print('HUD(butler):', json.dumps(hud2, ensure_ascii=False))
        acts = await page.evaluate("() => [...document.querySelectorAll('#inActs button')].map(b=>b.textContent)")
        print('acts:', json.dumps(acts, ensure_ascii=False))
        await page.screenshot(path=OUT+"/21_en_butler.png")
        await page.wait_for_timeout(2800)
        await page.evaluate("() => { try{ localStorage.setItem('lang_v1','ko'); }catch(e){} }")
        print('ERR', json.dumps(errs[:6], ensure_ascii=False)[:600])
        await b.close()
asyncio.run(main())
