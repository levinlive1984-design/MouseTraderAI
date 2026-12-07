from pathlib import Path
import json
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
# Reuse the real HTML/CSS + the mock IndexedDB transport in browser.py.
exec((root/'tests/browser.py').read_text().split('with sync_playwright() as p:')[0].replace('root=Path(__file__).resolve().parents[1]',''))
obj=json.loads((root/'data/BTCUSD_4H.json').read_text()); full=obj['bars']; prior=full[:-2]; missing=full[-2:]
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage']);q=b.new_page(viewport={'width':1366,'height':900});errors=[];q.on('pageerror',lambda e:errors.append(str(e)))
 q.set_content(HTML);q.add_style_tag(path=str(root/'style.css'));q.evaluate(STORAGE)
 for f in ['vendor/monitor-engine.js','js/market.js','js/brain.js','js/chart.js']:q.add_script_tag(path=str(root/f))
 q.evaluate('(d)=>{window.MT_BUNDLED_MARKET=d}',{**obj,'bars':prior})
 q.evaluate('''(m)=>{window.__requests=[];Date.now=()=>m.at(-1).t+14400000+1000;window.fetch=async url=>{window.__requests.push(String(url));return {ok:true,json:async()=>({data:{ohlc:m.map(x=>({timestamp:x.t/1000,open:x.o,high:x.h,low:x.l,close:x.c,volume:x.v}))}})};};}''',missing)
 q.add_script_tag(path=str(root/'js/app.js'));q.wait_for_function('window.MTDiagnostics&&MTDiagnostics.state().i>0&&!document.querySelector("#step").disabled',timeout=120000)
 q.click('#step');before=q.evaluate('MTDiagnostics.state()');model=q.evaluate('JSON.stringify(MTDiagnostics.model())');q.click('#download');q.wait_for_function("document.querySelector('#notice').textContent.includes('已補齊新 K 線')",timeout=120000)
 after=q.evaluate('MTDiagnostics.state()');assert before==after;assert q.evaluate('JSON.stringify(MTDiagnostics.model())')==model;assert '32,719' in q.locator('#dataInfo').inner_text();r=q.evaluate('window.__requests');assert len(r)==1 and 'limit=2' in r[0],r
 q.click('#download');q.wait_for_function("document.querySelector('#notice').textContent.includes('目前歷史行情已是最新')");assert q.evaluate('window.__requests.length')==1;assert not errors,errors
 print('incremental update from actual history prefix: only 2 missing bars fetched (mock API), weights/cursor unchanged; second update made no API request');b.close()
