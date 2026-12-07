"""Actual app scripts and CSS in Chromium; only the network/storage transport is fixture-based."""
from playwright.sync_api import sync_playwright
from pathlib import Path
import json,re,sys
root=Path(__file__).resolve().parents[1];out=Path(sys.argv[1]);out.mkdir(parents=True,exist_ok=True)
source=(root/'tests/browser.py').read_text();storage=source.split("STORAGE='''",1)[1].split("'''",1)[0]
html=(root/'index.html').read_text();files=[s.split('?')[0] for s in re.findall(r'<script src="([^"]+)"',html)];html=re.sub(r'<script\b[^>]*></script>','',html);html=re.sub(r'<link rel="stylesheet"[^>]*>','',html)
fixtures={f:json.loads((root/f).read_text()) for f in ['evolution/status.json','evolution/config.json','brains/champion.json','brains/adaptive-confidence.json']};expected=fixtures['brains/champion.json']['evolution']['winner']
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage'])
 for w,h in [(1366,900),(390,844)]:
  pg=browser.new_page(viewport={'width':w,'height':h});errors=[];pg.on('pageerror',lambda e:errors.append(str(e)));pg.set_content(html);pg.add_style_tag(path=str(root/'style.css'));pg.evaluate(storage)
  pg.evaluate('''f=>{window.__fixtures=f;window.fetch=async url=>{const k=String(url).split('?')[0];return {ok:Object.hasOwn(f,k),status:Object.hasOwn(f,k)?200:404,json:async()=>structuredClone(f[k])}}}''',fixtures)
  for f in files:pg.add_script_tag(path=str(root/f))
  pg.wait_for_function("document.querySelector('#aceStatus').textContent.includes('第三輪未驗證')",timeout=60000);assert expected in pg.locator('#aceStatus').inner_text();assert pg.evaluate('document.documentElement.scrollWidth <= innerWidth+1');assert not errors,errors;pg.screenshot(path=str(out/f'owner-{w}x{h}.png'))
  pg.evaluate("window.__fixtures['brains/adaptive-confidence.json'].model.weightKey='stale'");pg.click('#evoRefresh');pg.wait_for_function("document.querySelector('#aceStatus').textContent.includes('不使用舊冠軍分數')",timeout=60000);assert not errors,errors;print(f'{w}x{h}: matching score and stale rejection PASS',flush=True);pg.close()
 browser.close()
