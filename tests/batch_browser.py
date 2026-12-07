from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
exec((root/'tests/browser.py').read_text().split('with sync_playwright() as p:')[0].replace('root=Path(__file__).resolve().parents[1]',''))
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage'])
 q=browser.new_page(viewport={'width':1366,'height':768});errors=[];q.on('pageerror',lambda e:(errors.append(str(e)),print('PAGE ERROR',str(e),flush=True)))
 inject(q)
 assert q.locator('#trainRounds').input_value()=='100';assert q.locator('#multiRun').inner_text()=='訓練 ×100'
 for invalid in ['0','-1','2.5','10001','']:
  q.locator('#trainRounds').fill(invalid);q.click('#multiRun');assert '整數訓練輪數' in q.locator('#notice').inner_text();assert not q.evaluate('MTDiagnostics.state().running')
 q.locator('#trainRounds').fill('100');q.click('#multiRun');q.wait_for_function('MTDiagnostics.state().i > MTDiagnostics.state().start');q.click('#pause');paused=q.evaluate('MTDiagnostics.state()');assert paused['batchTotal']==100 and paused['batchLeft']>0 and not paused['running'];q.wait_for_timeout(250);assert paused==q.evaluate('MTDiagnostics.state()');assert '開始可續跑' in q.locator('#playStatus').inner_text();q.click('#play');assert q.evaluate('MTDiagnostics.state().batchTotal')==100;q.click('#pause');print('100-round launch, pause, resume + invalid input guards OK',flush=True)
 q.on('dialog',lambda dialog:dialog.accept());q.click('#resetBrain');assert q.evaluate('MTDiagnostics.state().epoch')==0;assert q.evaluate('MTDiagnostics.state().weights')==[0,0,0];q.locator('#trainRounds').fill('2');q.click('#multiRun');q.wait_for_function('!MTDiagnostics.state().running',timeout=30000,polling=100);assert q.evaluate('MTDiagnostics.state().epoch')==2;state=q.evaluate('MTDiagnostics.state()');assert state['batchLeft']==0 and state['done'];assert state['weights']==[17170]*3,state;assert '批次 2/2 輪' in q.locator('#playStatus').inner_text();print('two complete real-history rounds, 17170 updates per brain; exact batch completion',flush=True)
 q.locator('#trainRounds').fill('100');q.locator('.workspace').scroll_into_view_if_needed();q.screenshot(path=str(root/'docs/screenshots/MouseTraderAI-preview.png'),full_page=True);assert q.evaluate('document.documentElement.scrollWidth <= innerWidth+1');
 for sel in ['#trainRounds','#multiRun','#play','#pause','#speed']:
  assert q.locator(sel).bounding_box()['width']>30
 q.set_viewport_size({'width':390,'height':844});q.wait_for_timeout(300);q.screenshot(path=str(root/'docs/screenshots/MouseTraderAI-mobile.png'),full_page=True);assert q.evaluate('document.documentElement.scrollWidth <= innerWidth+1');assert not errors,errors;print('desktop/mobile viewport layout and screenshot OK',flush=True)
 browser.close()
