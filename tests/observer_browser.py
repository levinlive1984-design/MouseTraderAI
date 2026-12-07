from playwright.sync_api import sync_playwright
from pathlib import Path
import re,json,sys
root=Path(__file__).resolve().parents[1]
fixture_dir=Path(sys.argv[1]);fixture={f:json.loads((fixture_dir/f).read_text()) for f in ['evolution/status.json','evolution/config.json','brains/champion.json','brains/original-500.json','brains/challenger.json']}
html=re.sub(r'<script\b[^>]*></script>','',(root/'index.html').read_text());html=re.sub(r'<link rel="stylesheet"[^>]*>','',html)
storage=(root/'tests/browser.py').read_text().split("STORAGE='''",1)[1].split("'''",1)[0]
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage'])
 for w,h in ([(390,844)] if "--mobile" in sys.argv else [(1366,900),(390,844)]):
  pg=b.new_page(viewport={'width':w,'height':h},device_scale_factor=1);errors=[];pg.on('pageerror',lambda e:errors.append(str(e)))
  pg.set_content(html);pg.add_style_tag(path=str(root/'style.css'));pg.evaluate(storage);pg.evaluate('''f=>{window.__fixtures=f;window.fetch=async u=>{let k=String(u).split('?')[0];return {ok:Object.hasOwn(f,k),status:Object.hasOwn(f,k)?200:404,json:async()=>structuredClone(f[k])}}}''',fixture)
  for f in ['vendor/monitor-engine.js','js/market.js','js/brain.js','js/chart.js','data/BTCUSD_4H.js','js/learning.js','js/learning-chart.js','js/decoder.js','js/decoder-ui.js','js/champion.js','js/observer.js','js/app.js','js/evolution-ui.js']:pg.add_script_tag(path=str(root/f))
  pg.wait_for_function("MTDiagnostics.state().i>0 && MTEvolutionUI.frameState().frame !== null",timeout=120000)
  pg.wait_for_function("!document.querySelector('#play').disabled",timeout=30000)
  before=pg.evaluate('JSON.stringify(MTDiagnostics.model())');pg.check('#cloudView');pg.wait_for_function("document.querySelector('#epoch').textContent.includes('雲端') && document.querySelector('#play').disabled");first=pg.locator('#marketTime').inner_text();pg.wait_for_function('(first)=>document.querySelector("#marketTime").textContent!==first',arg=first);assert pg.locator('#mice .mouse').count()==3
  assert pg.evaluate('JSON.stringify(MTDiagnostics.model())')==before
  assert pg.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
  pg.locator('#chart').scroll_into_view_if_needed();pg.screenshot(path=str(root/f'docs/screenshots/observer-{w}.png'))
  # Use actual final frame with the phase changed only to exercise the stop UI.
  pg.evaluate("window.__fixtures['evolution/status.json'].phase='graduated';window.__fixtures['evolution/status.json'].updatedAt=new Date().toISOString();")
  pg.click('#evoRefresh');pg.wait_for_function("document.querySelector('#cloudFrameStatus').textContent.includes('已畢業')");idx=pg.evaluate('MTEvolutionUI.frameState().index');pg.wait_for_timeout(400);assert pg.evaluate('MTEvolutionUI.frameState().index')==idx
  pg.uncheck('#cloudView');assert not pg.locator('#play').is_disabled();assert pg.evaluate('JSON.stringify(MTDiagnostics.model())')==before
  assert not errors,errors;print(f'{w}: actual sampled training frames animate; frozen stop; local switch and weights; layout pass',flush=True)
  pg.close()
 b.close()
