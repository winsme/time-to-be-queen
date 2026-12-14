"""실내 주방 요리 검수 — 내 방(귀족) · 별장에서 프라이팬/냄비/접시가 화덕·조리대 위에 올라가는지 실측."""
import asyncio, sys, json, time
sys.path.insert(0, '/workspace/build/queen-pages')
from shot import open_page
from playwright.async_api import async_playwright

BASE = "file:///workspace/build/queen-pages/index.html?p" + str(int(time.time()))
OUT = "/workspace/downloads/2026-12-15-실내요리"
import os
os.makedirs(OUT, exist_ok=True)

BOOT = """() => { const S=RG.S; S.age=15; S.month=10; S.gold=4200; S.open=1;
  try{EARLY.state().open=1;}catch(e){}
  try{RG.closeSheet();}catch(e){}
  const w=document.getElementById('sheetWrap'); if(w) w.hidden=true;
  try{RG.village.openTown();}catch(e){}
  const eo=document.getElementById('ehOpen'); if(eo){eo.style.display='none'; eo.hidden=true;}
  ['ehTitle','ehSub','ehSkip','ehCta','ehGuide'].forEach(id=>{const e=document.getElementById(id); if(e){e.hidden=true; e.style.display='none';}});
  const L=RG_LIFE.ensure();
  L.fish={herring:5,tuna:3}; L.produce={'radish#1':6,'starradish#1':4};
}"""

PICK = """([rid, chef]) => {
  RG_LIFE.cookSheet();
  const b=[...document.querySelectorAll('#sheetBody [data-cook]')].find(x=>x.getAttribute('data-cook')===rid);
  if(!b) return {err:'no recipe btn'};
  b.click();
  const c=[...document.querySelectorAll('#lifeChefPick [data-chef]')].find(x=>x.getAttribute('data-chef')===chef);
  if(!c) return {err:'no chef btn'};
  c.click();
  return {ok:1, room: RG_IN.isOpen()? (RG_IN.state()||{}).id : null};
}"""

STATE = """() => {
  const st = RG_IN.isOpen() ? RG_IN.state() : null;
  const L = RG_LIFE.state();
  const hob = st ? st.room.objs.filter(o=>o.hearth)[0] : null;
  const prep = st ? st.room.objs.filter(o=>o.k==='prep')[0] : null;
  const ident = st ? st.room.items : null;
  return { inRoom: !!st, id: st ? st.id : null, cook: L.cook ? {id:L.cook.r.id, chef:L.cook.chef, room:L.cook.room, hx:L.cook.hx, hy:L.cook.hy, mx:L.cook.mx, my:L.cook.my, px2:L.cook.px2, py2:L.cook.py2} : null,
    girl:[st?+st.px.toFixed(2):null, st?+st.py.toFixed(2):null],
    hob: hob?{x:hob.x,y:hob.y,plateY:hob._plateY? +hob._plateY.toFixed(1):null}:null,
    prep: prep?{x:prep.x,y:prep.y,plateY:prep._plateY? +prep._plateY.toFixed(1):null}:null,
    hud: (document.getElementById('inCook')||{}).hidden===false ? document.getElementById('inCook').innerText : null };
}"""


async def main():
    errs = []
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
        await page.wait_for_timeout(1200)
        await page.evaluate(BOOT)
        await page.wait_for_timeout(600)

        # 1) 야외(마을)에서 요리 → 집 주방으로 들어가는가
        r = await page.evaluate(PICK, ['herbgrill', 'alone'])
        print('pick alone:', json.dumps(r, ensure_ascii=False))
        await page.wait_for_timeout(500)
        print('state0:', json.dumps(await page.evaluate(STATE), ensure_ascii=False))
        await page.screenshot(path=OUT + "/01_pan_alone.png")
        await page.wait_for_timeout(1200)
        print('state1:', json.dumps(await page.evaluate(STATE), ensure_ascii=False))
        await page.screenshot(path=OUT + "/02_plate_alone.png")
        await page.wait_for_timeout(1600)
        print('state2:', json.dumps(await page.evaluate(STATE), ensure_ascii=False))
        await page.screenshot(path=OUT + "/03_taste_alone.png")

        # 2) 아빠와 함께 — 같은 방에서 바로
        r = await page.evaluate(PICK, ['seafoodpot', 'dad'])
        print('pick dad:', json.dumps(r, ensure_ascii=False))
        await page.wait_for_timeout(700)
        print('state3:', json.dumps(await page.evaluate(STATE), ensure_ascii=False))
        await page.screenshot(path=OUT + "/04_pot_dad.png")
        await page.wait_for_timeout(1500)
        await page.screenshot(path=OUT + "/05_plate_dad.png")
        await page.wait_for_timeout(1700)

        # 3) 집사 알프레드
        r = await page.evaluate(PICK, ['vegsoup', 'butler'])
        print('pick butler:', json.dumps(r, ensure_ascii=False))
        await page.wait_for_timeout(700)
        print('state4:', json.dumps(await page.evaluate(STATE), ensure_ascii=False))
        await page.screenshot(path=OUT + "/06_pot_butler.png")
        await page.wait_for_timeout(1800)
        print('state5:', json.dumps(await page.evaluate(STATE), ensure_ascii=False))
        await page.screenshot(path=OUT + "/07_plate_butler.png")
        await page.wait_for_timeout(1800)

        # 4) 별장 — 섬으로 가서 야외에서 요리 (안 되면 별장 방 안에서)
        await page.evaluate("""() => { try{ RG_IN.close(); }catch(e){}
          try{ RG_VILLAGE.visitDistrict('island'); }catch(e){}
        }""")
        await page.wait_for_timeout(1000)
        tid = await page.evaluate("() => { try { return RG_TOWN.id(); } catch(e) { return null; } }")
        print('town now:', tid)
        if tid != 'island':
            await page.evaluate("() => { try { RG_IN.open('island_villa'); } catch(e) {} }")
            await page.wait_for_timeout(600)
        r = await page.evaluate(PICK, ['goldplate', 'dad'])
        print('pick villa:', json.dumps(r, ensure_ascii=False))
        await page.wait_for_timeout(700)
        print('state6:', json.dumps(await page.evaluate(STATE), ensure_ascii=False))
        await page.screenshot(path=OUT + "/08_villa_pan_dad.png")
        await page.wait_for_timeout(1500)
        print('state7:', json.dumps(await page.evaluate(STATE), ensure_ascii=False))
        await page.screenshot(path=OUT + "/09_villa_plate_dad.png")
        await page.wait_for_timeout(1500)

        print("errors:", json.dumps(errs[:10], ensure_ascii=False)[:1200])
        await b.close()

asyncio.run(main())
