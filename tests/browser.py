from playwright.sync_api import sync_playwright
from pathlib import Path
import json, re, sys
root=Path(__file__).resolve().parents[1]
# In this restricted runner URL navigation is administratively blocked. Inject the
# actual files into Chromium's blank document; mock storage transport only.
HTML=re.sub(r'<script\b[^>]*></script>','',(root/'index.html').read_text())
HTML=re.sub(r'<link rel="stylesheet"[^>]*>','',HTML)
STORAGE='''(() => { const store=new Map(); const schedule=f=>setTimeout(f,0); Object.defineProperty(window,'indexedDB',{configurable:true,value:{open(){const req={};schedule(()=>{req.result={createObjectStore(){},transaction(){const t={objectStore(){return {put(v,k){store.set(k,structuredClone(v));schedule(()=>t.oncomplete?.());},get(k){const r={};schedule(()=>{r.result=store.has(k)?structuredClone(store.get(k)):undefined;r.onsuccess?.();});return r;}}}};return t;}};req.onupgradeneeded?.();req.onsuccess?.();});return req;}}}); window.__storage=store; const native=URL.createObjectURL.bind(URL); URL.createObjectURL=b=>{window.__exportBlob=b;return native(b);}; })();'''
def inject(page,with_store=True,seed=None):
 page.set_content(HTML);page.add_style_tag(path=str(root/'style.css'))
 if with_store:page.evaluate(STORAGE)
 if seed:page.evaluate('(entries)=>entries.forEach(([k,v])=>window.__storage.set(k,v))',seed)
 for file in ['vendor/monitor-engine.js','js/market.js','js/brain.js','js/chart.js','data/BTCUSD_4H.js','js/learning.js','js/learning-chart.js','js/decoder.js','js/decoder-ui.js','js/app.js']:page.add_script_tag(path=str(root/file))
 page.wait_for_function('window.MTDiagnostics && MTDiagnostics.state().i > 0',timeout=120000)
 page.wait_for_function('!document.querySelector("#step").disabled || MTDiagnostics.state().done',timeout=30000)
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage'])
 ctx=browser.new_context(viewport={'width':1366,'height':900},accept_downloads=True)
 page=ctx.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 inject(page,seed=[['market',{'source':'demo','data':[{'t':0}]}]]);assert 'Bitstamp' in page.locator('#sourceBadge').inner_text();assert page.locator('#demo,#loadEngine').count()==0;assert page.evaluate('MTDiagnostics.state().source')=='bitstamp';assert '32,719' in page.locator('#dataInfo').inner_text(); print('Chromium injection boot OK', page.evaluate('MTDiagnostics.state()'),flush=True)
 page.screenshot(path=str(root/'docs/screenshots/MouseTraderAI-preview.png'),full_page=True)
 assert page.evaluate('document.documentElement.scrollWidth <= innerWidth+1')
 for selector in ['#chart','#mice','#oneRun','#score','#evoRefresh']:
  b=page.locator(selector).bounding_box();assert b and b['width']>10 and b['height']>5,selector
 before=page.evaluate('MTDiagnostics.state()');page.click('#step');after=page.evaluate('MTDiagnostics.state()');assert after['i']==before['i']+1 and after['weights']==[1,1,1]
 page.click('#save');page.wait_for_function("document.querySelector('#notice').textContent.includes('已保存大腦')");saved=page.evaluate('MTDiagnostics.state()');page.click('#restore');page.wait_for_function("document.querySelector('#notice').textContent.includes('已恢復大腦')");assert page.evaluate('MTDiagnostics.state()')['i']==saved['i'];print('save/restore transport mock OK',flush=True)
 page.locator('#dataFile').set_input_files(str(root/'data/BTCUSD_4H.json'));page.wait_for_function("document.querySelector('#notice').textContent.includes('行情相同')");assert page.evaluate('MTDiagnostics.state().weights')==[1,1,1];print('same-data import preserved weights',flush=True)
 page.locator('#dataFile').set_input_files({'name':'demo.json','mimeType':'application/json','buffer':b'{"source":"synthetic-demo","bars":[]}'});page.wait_for_function("document.querySelector('#notice').textContent.includes('不接受合成')");assert page.evaluate('MTDiagnostics.state().weights')==[1,1,1];print('synthetic import rejected',flush=True)
 page.click('#exportBrain');b=page.evaluate('window.__exportBlob.text()');brain=root/'tests'/'round-trip.json';brain.write_text(b);pck=json.loads(b);assert pck['brains'][0]['updates']==1;page.locator('#brainFile').set_input_files(str(brain));page.wait_for_function("document.querySelector('#notice').textContent.includes('大腦匯入成功')");brain.unlink();print('JSON Blob/export and real file input import OK',flush=True)
 page.click('#exportData');b=page.evaluate('window.__exportBlob.text()');assert json.loads(b)['source']=='bitstamp';assert len(json.loads(b)['bars'])==32719;print('real history export OK',flush=True)
 page.click('#save');page.wait_for_function("document.querySelector('#notice').textContent.includes('已保存大腦')");seed=page.evaluate('Array.from(window.__storage.entries())');weights=page.evaluate('JSON.stringify(MTDiagnostics.model())');
 mobile=browser.new_context(viewport={'width':390,'height':844},is_mobile=True,device_scale_factor=1,has_touch=True).new_page();inject(mobile,seed=seed);assert mobile.evaluate('MTDiagnostics.state().weights[0]')==1;assert mobile.evaluate('JSON.stringify(MTDiagnostics.model())')==weights;assert mobile.evaluate('document.documentElement.scrollWidth <= innerWidth+1');mobile.screenshot(path=str(root/'docs/screenshots/MouseTraderAI-mobile.png'),full_page=True);print('matching brain restored at boot; mobile overflow check and screenshot OK',flush=True)
 assert not errors,errors
 browser.close()
