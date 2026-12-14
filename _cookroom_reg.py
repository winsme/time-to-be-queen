"""회귀 스모크 — 낚시·별장 잠·여관 잠·장바구니/요리 시트·EN 모드·섬 주방 경로."""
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


async def main():
    errs = []
    out = {}
    async with async_playwright() as p:
        b, ctx, page = await open_page(p, BASE, 390, 844, 2)
        page.on("pageerror", lambda e: errs.append("P:" + str(e)))
        page.on("console", lambda m: errs.append("C:" + m.text) if m.type == "error" else None)
        await page.goto(BASE, wait_until="load", timeout=180000)
        await page.wait_for_timeout(2600)
        await page.tap("#btnTitleNew"); await page.wait_for_timeout(300)
        await page.tap("#btnStart"); await page.wait_for_timeout(3000)
        try: await page.click("#ehSkip", timeout=2000)
        except Exception: pass
        await page.wait_for_timeout(1000)
        await page.evaluate(BOOT)
        await page.wait_for_timeout(400)

        # 1) 낚시 (야외 생활)
        r = await page.evaluate("() => { RG_LIFE.fish('port'); const L=RG_LIFE.state(); return {mode:L.mode, phase:L.phase}; }")
        out['fish'] = r
        await page.wait_for_timeout(1200)
        await page.screenshot(path=OUT + "/reg_fish.png")
        print('fish', json.dumps(r, ensure_ascii=False))
        await page.evaluate("() => { try{RG_LIFE.close();}catch(e){} }")
        await page.wait_for_timeout(400)

        # 2) 별장 잠 (실내 수면 연출)
        r = await page.evaluate("""() => { RG_IN.open('island_villa');
          const st=RG_IN.state(); return {room: st.id}; }""")
        await page.wait_for_timeout(500)
        r2 = await page.evaluate("""() => { const ok = RG_IN_EXT['villa:rest']();
          return {called:true}; }""")
        await page.wait_for_timeout(2500)
        out['villa_rest'] = await page.evaluate("() => { const s=RG_IN.sleepState?RG_IN.sleepState():null; return s; }")
        await page.screenshot(path=OUT + "/reg_villa_sleep.png")
        print('villa sleep', json.dumps(out['villa_rest'], ensure_ascii=False))
        await page.wait_for_timeout(5200)

        # 3) 여관 잠 (마을 건물)
        r = await page.evaluate("""() => { try{ RG_IN.close(); }catch(e){}
          const ok = RG_IN.open('inn'); const st=RG_IN.state();
          return {ok:!!ok, npcs: st? st.room.npcs.map(n=>n.k):null}; }""")
        out['inn'] = r
        print('inn', json.dumps(r, ensure_ascii=False))
        await page.wait_for_timeout(600)
        await page.evaluate("() => { try{ RG_IN.close(); }catch(e){} }")
        await page.wait_for_timeout(500)

        # 4) 수확물 시트 → 요리하기
        r = await page.evaluate("() => { RG_LIFE.pantry(); const b=[...document.querySelectorAll('#sheetBody [data-l2p]')].map(x=>x.getAttribute('data-l2p')); RG.closeSheet(); return b; }")
        out['pantry'] = r
        print('pantry', json.dumps(r, ensure_ascii=False))

        # 5) 섬(별장)에서 요리 시작 → 별장 주방
        r = await page.evaluate("""() => {
          const orig = RG_TOWN.id; RG_TOWN.id = function(){ return 'island'; };
          try { RG_LIFE.cookStart('herbgrill','alone'); } catch(e) {}
          RG_TOWN.id = orig;
          const st = RG_IN.isOpen()? RG_IN.state():null; const L=RG_LIFE.state();
          return {room: st?st.id:null, cook: L.cook? L.cook.room : null};
        }""")
        out['island_venue'] = r
        print('island venue', json.dumps(r, ensure_ascii=False))
        await page.wait_for_timeout(600)
        await page.screenshot(path=OUT + "/reg_island_kitchen.png")
        await page.wait_for_timeout(2600)

        # 6) EN 모드 — 요리 HUD 문구
        await page.evaluate("() => { try{ RG_I18N.setLang('en'); }catch(e){} }")
        await page.wait_for_timeout(700)
        r = await page.evaluate("""() => { try{ RG_IN.close(); }catch(e){}
          RG_IN.open('home'); return 1; }""")
        await page.wait_for_timeout(600)
        await page.evaluate("""() => { RG_LIFE.cookSheet();
          const b=document.querySelector('#sheetBody [data-cook]'); if(b) b.click();
          const c=document.querySelector('#lifeChefPick [data-chef]'); if(c) c.click(); }""")
        await page.wait_for_timeout(700)
        out['en_hud'] = await page.evaluate("() => { const e=document.getElementById('inCook'); return e && !e.hidden ? e.innerText.replace(/\\n+/g,' | ') : null; }")
        await page.screenshot(path=OUT + "/reg_en_cook.png")
        print('EN HUD', json.dumps(out['en_hud'], ensure_ascii=False))
        await page.wait_for_timeout(2600)
        await page.evaluate("() => { try{ RG_I18N.setLang('ko'); }catch(e){} }")

        # 7) 방 닫기 → 마을 복귀
        await page.evaluate("() => { try{ RG_IN.close(); }catch(e){} }")
        await page.wait_for_timeout(800)
        out['after_close'] = await page.evaluate("() => ({inRoom: RG_IN.isOpen(), town: RG_TOWN.id(), cook: !!RG_LIFE.state().cook})")
        print('after close', json.dumps(out['after_close'], ensure_ascii=False))
        await page.screenshot(path=OUT + "/reg_town_after.png")

        print('ERRORS', json.dumps(errs[:10], ensure_ascii=False)[:1200])
        await b.close()

asyncio.run(main())
