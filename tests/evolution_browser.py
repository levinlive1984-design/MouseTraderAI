"""Chromium actual app HTML/CSS/JS; restricted URL environment, fixture transport only."""
from playwright.sync_api import sync_playwright
from pathlib import Path
import re,json,sys
root=Path(__file__).resolve().parents[1]
source=(root/'tests/browser.py').read_text();storage=source.split("STORAGE='''",1)[1].split("'''",1)[0]
html=re.sub(r'<script\b[^>]*></script>','',(root/'index.html').read_text());html=re.sub(r'<link rel="stylesheet"[^>]*>','',html)
files=['vendor/monitor-engine.js','js/market.js','js/brain.js','js/chart.js','data/BTCUSD_4H.js','js/learning.js','js/learning-chart.js','js/decoder.js','js/decoder-ui.js','js/champion.js','js/observer.js','js/app.js','js/evolution-ui.js']
fixture_dir=Path(sys.argv[1]) if len(sys.argv)>1 else root
fixture={f:json.loads((fixture_dir/f).read_text()) for f in ['evolution/status.json','evolution/config.json','brains/champion.json','brains/original-500.json','brains/challenger.json'] if (fixture_dir/f).exists()}
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage'])
 def openpage(w,h):
  pg=browser.new_page(viewport={'width':w,'height':h},device_scale_factor=1);errors=[];pg.on('pageerror',lambda e:errors.append(str(e)))
  pg.set_content(html);pg.add_style_tag(path=str(root/'style.css'));pg.evaluate(storage)
  pg.evaluate('''(fixtures)=>{window.__fixtures=fixtures;window.fetch=async url=>{const k=String(url).split('?')[0];return {ok:Object.hasOwn(fixtures,k),status:Object.hasOwn(fixtures,k)?200:404,json:async()=>structuredClone(fixtures[k])}}}''',fixture)
  for f in files:pg.add_script_tag(path=str(root/f))
  pg.wait_for_function("window.MTDiagnostics && MTDiagnostics.state().i>0 && document.querySelector('#evoWinner').textContent==='G000-B'",timeout=120000)
  assert pg.evaluate('document.documentElement.scrollWidth <= innerWidth+1')
  for selector in ['#evolutionPanel','#evoGates','#evoCanvas','#evoHistory','#learningCanvas','#decoderPanel','#chart']:
   box=pg.locator(selector).bounding_box();assert box and box['width']>10 and box['height']>5,selector
  assert pg.locator('#evoGateCount').inner_text()=='2 / 7'
  assert pg.locator('#evoReturn').inner_text()=='+1.41%'
  assert pg.locator('#evoHistory tr').count()==3
  return pg,errors
 pg,errors=openpage(1366,900);pg.locator('#evolutionPanel').screenshot(path=str(root/'docs/screenshots/evolution-desktop.png'));print('desktop dashboard, dimensions, original real verification and 7 gates OK',flush=True)
 before=pg.evaluate('JSON.stringify(MTDiagnostics.model())');pg.select_option('#evoCurveSource','original');pg.wait_for_function("document.querySelector('#learningCount').textContent.includes('500')");assert pg.locator('#learningCount').inner_text().endswith('500 輪');pg.select_option('#learningWindow','100');pg.locator('#learningPanel').screenshot(path=str(root/'docs/screenshots/evolution-learning.png'))
 if 'brains/challenger.json' in fixture:
  pg.select_option('#evoCurveSource','challenger');pg.wait_for_function("document.querySelector('#learningCount').textContent.includes('50')");assert '50 輪' in pg.locator('#learningCount').inner_text();print('challenger curve loaded',flush=True)
 pg.select_option('#evoCurveSource','local');assert '0 輪' in pg.locator('#learningCount').inner_text()
 pg.select_option('#evoDecodeSource','champion');pg.wait_for_function("!document.querySelector('#decodeRun').disabled");assert pg.locator('#decodeMouse').input_value()=='1';pg.select_option('#decodeStage','validation');pg.click('#decodeRun');pg.wait_for_function("!document.querySelector('#decodeResult').hidden",timeout=120000);assert 'G000-B' in pg.locator('#decodeMeta').inner_text();assert '+1.41%' in pg.locator('#decodeSummary').inner_text();pg.locator('#decoderPanel').screenshot(path=str(root/'docs/screenshots/evolution-decoder.png'));assert pg.evaluate('JSON.stringify(MTDiagnostics.model())')==before;print('champion frozen validation decode, local weights unchanged OK',flush=True)
 pg.click('#evoBrainLink');pg.wait_for_function('window.__exportBlob instanceof Blob');saved=json.loads(pg.evaluate('window.__exportBlob.text()'));assert saved['evolution']['winner']=='G000-B';assert saved['epoch']==500;print('champion JSON download verified',flush=True)
 mobile,me=openpage(390,844);mobile.locator('#evolutionPanel').screenshot(path=str(root/'docs/screenshots/evolution-mobile.png'));assert not errors,errors;assert not me,me;print('mobile screenshot and overflow, no JS errors OK',flush=True)
 browser.close()
