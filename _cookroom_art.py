"""주방 소품 아트(화덕·조리대·식기선반)를 4배로 그려 눈으로 확인."""
import asyncio, sys, time
sys.path.insert(0, '/workspace/build/queen-pages')
from shot import open_page
from playwright.async_api import async_playwright
BASE = "file:///workspace/build/queen-pages/index.html?p" + str(int(time.time()))
OUT = "/workspace/downloads/2026-12-15-실내요리"

DRAW = """() => {
  const kinds = ['hearth','prep','dishshelf','fireplace','counter'];
  const cv = document.createElement('canvas');
  cv.id='artprobe'; cv.width = 260*2; cv.height = 200;
  cv.style.cssText='position:fixed;left:0;top:0;z-index:9999;background:#2a2028;width:520px;height:400px';
  document.body.appendChild(cv);
  const g = cv.getContext('2d'); g.imageSmoothingEnabled=false;
  g.fillStyle='#2a2028'; g.fillRect(0,0,cv.width,cv.height);
  let x = 10;
  kinds.forEach(k=>{
    const im = RG_PIX.prop(k,'temple',0);
    const s = 3;
    g.drawImage(im, x, 180 - im.height*s, im.width*s, im.height*s);
    g.fillStyle='#ffe9bc'; g.font='700 11px sans-serif';
    g.fillText(k+' '+im.width+'x'+im.height, x, 196);
    x += im.width*s + 12;
  });
  return kinds.map(k=>{const i=RG_PIX.prop(k,'temple',0);return k+':'+i.width+'x'+i.height;});
}"""

async def main():
    async with async_playwright() as p:
        b, ctx, page = await open_page(p, BASE, 390, 844, 2)
        page.on("pageerror", lambda e: print('P:'+str(e)))
        await page.goto(BASE, wait_until="load", timeout=180000)
        await page.wait_for_timeout(2600)
        await page.tap("#btnTitleNew"); await page.wait_for_timeout(300)
        await page.tap("#btnStart"); await page.wait_for_timeout(3000)
        try: await page.click("#ehSkip", timeout=2000)
        except Exception: pass
        await page.wait_for_timeout(800)
        print(await page.evaluate(DRAW))
        await page.wait_for_timeout(300)
        await page.screenshot(path=OUT + "/art_probe.png", clip={"x":0,"y":0,"width":520,"height":400})
        await b.close()
asyncio.run(main())
