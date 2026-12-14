"""실내 주방 요리 전수 검수 — 5직업 내 방 + 비밀섬 별장에서 화덕/조리대 위 조리·시식 확인."""
import asyncio, sys, json, time, os
sys.path.insert(0, '/workspace/build/queen-pages')
from shot import open_page
from playwright.async_api import async_playwright

BASE = "file:///workspace/build/queen-pages/index.html?p" + str(int(time.time()))
OUT = "/workspace/downloads/2026-12-15-실내요리"
os.makedirs(OUT, exist_ok=True)

BOOT = """() => { const S=RG.S; S.age=15; S.month=10; S.gold=4200;
  try{RG.closeSheet();}catch(e){}
  const w=document.getElementById('sheetWrap'); if(w) w.hidden=true;
  try{RG.village.openTown();}catch(e){}
  const eo=document.getElementById('ehOpen'); if(eo){eo.style.display='none'; eo.hidden=true;}
  ['ehTitle','ehSub','ehSkip','ehCta','ehGuide'].forEach(id=>{const e=document.getElementById(id); if(e){e.hidden=true; e.style.display='none';}});
  const L=RG_LIFE.ensure(); L.fish={herring:9,tuna:9}; L.produce={'radish#1':9,'starradish#1':9};
}"""

ROOM = """([room, origin]) => {
  try { RG_IN.close(); } catch(e) {}
  if (origin) { RG.S.origin = origin; try { RG_STAGE2.refreshMyRoom(); } catch(e) {} }
  const ok = RG_IN.open(room);
  const st = RG_IN.state();
  const hob = st ? st.room.objs.filter(o=>o.hearth)[0] : null;
  const prep = st ? st.room.objs.filter(o=>o.k==='prep')[0] : null;
  return {ok:!!ok, id: st?st.id:null, hob: hob?[hob.x,hob.y]:null, prep: prep?[prep.x,prep.y]:null, w: st?st.room.w:0, h: st?st.room.h:0};
}"""

PICK = """([rid, chef]) => {
  RG_LIFE.cookSheet();
  const b=[...document.querySelectorAll('#sheetBody [data-cook]')].find(x=>x.getAttribute('data-cook')===rid);
  if(!b) return {err:'no recipe'};
  b.click();
  const c=[...document.querySelectorAll('#lifeChefPick [data-chef]')].find(x=>x.getAttribute('data-chef')===chef);
  if(!c) return {err:'no chef'};
  c.click(); return {ok:1};
}"""

HEARTH_BTN = """() => {
  const st = RG_IN.state();
  const hob = st.room.objs.filter(o=>o.hearth)[0];
  st.px = hob.x; st.py = hob.y + 1; st.dir='up'; st.nearKey=''; RG_IN.refresh();
  const btns=[...document.querySelectorAll('#inActs button')].map(b=>b.textContent);
  return btns;
}"""

STATE = """() => {
  const st = RG_IN.isOpen()? RG_IN.state():null; const L=RG_LIFE.state();
  const ck=L.cook, dn=L.dish;
  return {id:st?st.id:null, cook: ck?{rid:ck.r.id,chef:ck.chef,hx:ck.hx,hy:ck.hy,mx:ck.mx,my:ck.my,px2:ck.px2,py2:ck.py2}:null,
    dish: dn?{rid:dn.r.id,room:dn.room}:null,
    girl: st?[+st.px.toFixed(1),+st.py.toFixed(1)]:null,
    npcs: st? st.room.npcs.map(n=>[n.k,n.x,n.y]):null,
    hud: (document.getElementById('inCook')||{}).hidden===false? document.getElementById('inCook').innerText.replace(/\\n+/g,' | '):null};
}"""

JOBS = [('noble','01_noble'), ('knight','02_knight'), ('mage','03_mage'), ('merchant','04_merchant'), ('drifter','05_drifter')]

async def main():
    errs=[]
    report={}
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
        await page.wait_for_timeout(400)

        for origin, tag in JOBS:
            r = await page.evaluate(ROOM, ['home', origin])
            print(tag, 'room', json.dumps(r, ensure_ascii=False))
            await page.wait_for_timeout(700)
            btns = await page.evaluate(HEARTH_BTN)
            print(tag, 'hearth buttons', json.dumps(btns, ensure_ascii=False))
            await page.screenshot(path=f"{OUT}/{tag}_kitchen.png")
            got = await page.evaluate(PICK, ['herbgrill' if origin in ('noble','knight') else 'vegsoup', 'dad'])
            print(tag, 'pick', json.dumps(got, ensure_ascii=False))
            await page.wait_for_timeout(600)
            st0 = await page.evaluate(STATE)
            await page.screenshot(path=f"{OUT}/{tag}_pan.png")
            await page.wait_for_timeout(1700)
            st1 = await page.evaluate(STATE)
            await page.screenshot(path=f"{OUT}/{tag}_plate.png")
            report[tag] = {'room': r, 'btns': btns, 'pick': got, 'cook': st0, 'plate': st1}
            await page.wait_for_timeout(1500)

        # 별장
        r = await page.evaluate(ROOM, ['island_villa', None])
        print('villa room', json.dumps(r, ensure_ascii=False))
        await page.wait_for_timeout(700)
        await page.screenshot(path=f"{OUT}/06_villa_kitchen.png")
        got = await page.evaluate(PICK, ['goldplate', 'butler'])
        print('villa pick', json.dumps(got, ensure_ascii=False))
        await page.wait_for_timeout(600)
        st0 = await page.evaluate(STATE)
        await page.screenshot(path=f"{OUT}/06_villa_pan.png")
        await page.wait_for_timeout(1700)
        st1 = await page.evaluate(STATE)
        await page.screenshot(path=f"{OUT}/06_villa_plate.png")
        report['villa'] = {'room': r, 'pick': got, 'cook': st0, 'plate': st1}
        await page.wait_for_timeout(1200)

        # 나가기 도중 취소 · 그만 버튼
        await page.evaluate(ROOM, ['home', 'noble'])
        await page.wait_for_timeout(600)
        await page.evaluate(PICK, ['herbgrill', 'alone'])
        await page.wait_for_timeout(400)
        await page.evaluate("() => { const b=document.querySelector('#inCook [data-cookstop]'); if(b) b.click(); }")
        await page.wait_for_timeout(500)
        st2 = await page.evaluate(STATE)
        print('cancel:', json.dumps(st2, ensure_ascii=False))
        report['cancel'] = st2
        # 조리 중 나가기 → 취소
        await page.evaluate(PICK, ['herbgrill', 'alone'])
        await page.wait_for_timeout(400)
        await page.evaluate("() => { try { RG_IN.close(); } catch(e) {} }")
        await page.wait_for_timeout(600)
        print('exit during cook:', json.dumps(await page.evaluate("() => { const L=RG_LIFE.state(); return {cook: !!L.cook, inRoom: RG_IN.isOpen()}; }"), ensure_ascii=False))

        print('ERRORS', json.dumps(errs[:12], ensure_ascii=False)[:1500])
        open('/tmp/cookroom_report.json','w').write(json.dumps(report, ensure_ascii=False, indent=1))
        await b.close()
asyncio.run(main())
