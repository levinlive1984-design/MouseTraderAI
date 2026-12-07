from pathlib import Path
from playwright.sync_api import sync_playwright
import json
root=Path(__file__).resolve().parents[1]
exec((root/'tests/browser.py').read_text().split('with sync_playwright() as p:')[0].replace('root=Path(__file__).resolve().parents[1]',''))
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage'])
 q=browser.new_page(viewport={'width':1366,'height':900});errors=[];q.on('pageerror',lambda e:errors.append(str(e)));inject(q)
 assert q.locator('#learningCount').inner_text()=='已完成 0 輪 · 有紀錄 0 輪';q.click('#step');assert q.evaluate('MTDiagnostics.state().learningRounds')==0
 q.locator('#trainRounds').fill('2');q.click('#multiRun');q.wait_for_function('!MTDiagnostics.state().running && MTDiagnostics.state().epoch===2',timeout=120000,polling=200)
 assert q.evaluate('MTDiagnostics.state().learningRounds')==2;assert q.evaluate('MTDiagnostics.state().weights')==[17170]*3
 q.click('#exportBrain');pck=json.loads(q.evaluate('window.__exportBlob.text()'));assert len(pck['learningHistory'])==2;assert pck['learningHistory'][1]['ret']==[s['ret'] for s in pck['history'][-1]['summary']]
 q.click('#exportLearning');csv=q.evaluate('window.__exportBlob.text()');assert len(csv.splitlines())==3;assert csv.splitlines()[-1].startswith('2,');print('2 actual rounds, matched summaries, CSV, no partial-round entry',flush=True)
 q.locator('#learningPanel').scroll_into_view_if_needed();q.locator('#learningPanel').screenshot(path=str(root/'docs/screenshots/learning-desktop.png'));q.screenshot(path=str(root/'docs/screenshots/MouseTraderAI-preview.png'),full_page=True)
 q.locator('#learningWindow').select_option('50');assert '—' in q.locator('#learningStats').inner_text();q.locator('#learningWindow').select_option('1');q.locator('#learningRange').select_option('100');q.locator('#learningMouse2').uncheck();q.locator('#learningMouse2').check();q.locator('#learningCanvas').scroll_into_view_if_needed();b=q.locator('#learningCanvas').bounding_box();q.mouse.move(b['x']+b['width']-20,b['y']+100);assert '第 2 輪' in q.locator('#learningReadout').inner_text();q.mouse.move(2,2)
 legacy=dict(pck);legacy.pop('learningHistory');q.locator('#brainFile').set_input_files({'name':'legacy.json','mimeType':'application/json','buffer':json.dumps(legacy).encode()});q.wait_for_function("document.querySelector('#notice').textContent.includes('大腦匯入成功')");q.click('#exportBrain');new=json.loads(q.evaluate('window.__exportBlob.text()'));assert new['learningHistory']==pck['learningHistory'];assert new['brains']==pck['brains'];print('legacy import, weights and round history preserved',flush=True)
 q.click('#save');q.wait_for_function("document.querySelector('#notice').textContent.includes('已保存大腦')");q.click('#restore');q.wait_for_function("document.querySelector('#notice').textContent.includes('已恢復大腦')");assert q.evaluate('MTDiagnostics.state().learningRounds')==2
 q.set_viewport_size({'width':390,'height':844});q.wait_for_timeout(300);q.locator('#learningPanel').screenshot(path=str(root/'docs/screenshots/learning-mobile.png'));q.screenshot(path=str(root/'docs/screenshots/MouseTraderAI-mobile.png'),full_page=True);assert q.evaluate('document.documentElement.scrollWidth <= innerWidth+1');
 for sel in ['#learningCanvas','#learningWindow','#learningRange','#exportLearning']:
  box=q.locator(sel).bounding_box();assert box['width']>30 and box['height']>20,sel
 q.set_viewport_size({'width':1366,'height':900});q.wait_for_timeout(200);assert q.evaluate('document.documentElement.scrollWidth <= innerWidth+1');q.on('dialog',lambda d:d.accept());q.click('#resetBrain');assert q.evaluate('MTDiagnostics.state().learningRounds')==0;assert q.locator('#exportLearning').is_disabled();assert not errors,errors;print('restore, reset, toggles, hover, 1366/390 layout, zero page errors',flush=True);browser.close()
