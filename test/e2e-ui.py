# Verificare manuală cap-coadă în Chrome (nu rulează în CI): server Node + ajutor Rust + QEMU real, catalog cu Tiny Core.
# Pornește: CATALOG=... ISO_DIR=... PORT=8097 node server/server.mjs și hublou-helper --allow-origin http://127.0.0.1:8097, apoi python3 test/e2e-ui.py
import asyncio, sys
from playwright.async_api import async_playwright
async def run(pg, engine, shot):
    await pg.goto('http://127.0.0.1:8097/#/d/tinycore-x86', wait_until='networkidle')
    await pg.select_option('.p-engine', engine)
    await pg.click('.p-start')
    await pg.wait_for_selector('.p-stop:not([hidden])', timeout=10000)
    for _ in range(40):
        st = await pg.inner_text('.p-stext')
        if 'Rulează' in st: break
        await asyncio.sleep(1)
    await asyncio.sleep(6)
    info = await pg.evaluate("""()=>{const c=document.querySelector('.vnc-screen canvas');if(!c)return null;const x=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let n=0;for(let i=0;i<x.length;i+=4)if(x[i]|x[i+1]|x[i+2])n++;return {w:c.width,h:c.height,nonblack:n}}""")
    btns = await pg.evaluate("[...document.querySelectorAll('.p-bar button:not([hidden])')].map(b=>b.textContent)")
    print(engine, '| stare:', await pg.inner_text('.p-stext'), '| canvas:', info, '| butoane:', btns)
    await pg.click('.p-cad')
    await pg.screenshot(path=shot)
    await pg.click('.p-stop'); await asyncio.sleep(1)
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox','--disable-features=LocalNetworkAccessChecks,PrivateNetworkAccessSendPreflights,BlockInsecurePrivateNetworkRequests'])
        pg = await b.new_page(viewport={'width':1280,'height':900}); errs=[]
        pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.on('console', lambda m: errs.append(m.text) if m.type=='error' and 'favicon' not in m.text else None)
        for eng,shot in (('server','/tmp/hublou-check/ui-server.png'),('helper','/tmp/hublou-check/ui-helper.png')):
            try: await run(pg, eng, shot)
            except Exception as e: print(eng,'EȘEC:',str(e)[:200])
        print('erori consolă:', errs[:5])
        await b.close()
asyncio.run(main())
