from pathlib import Path
from playwright.sync_api import sync_playwright
from urllib.parse import urlsplit
import os,shutil
root=Path.cwd()
base='https://coletocreeksoftwaresolutions.com/'
def route(r):
 u=r.request.url
 f=(root/urlsplit(u).path.lstrip('/')).resolve()
 if u.startswith(base) and root in f.parents and f.is_file() and r.request.method=='GET':
  return r.fulfill(path=f)
 return r.abort()
def prepare(pw,headless):
 b=pw.chromium.launch(executable_path=shutil.which('google-chrome'),headless=headless,args=['--force-renderer-accessibility=complete','--enable-features=AccessibilityTreeForViews'])
 c=b.new_context(viewport={'width':360,'height':850},service_workers='block')
 c.route('**/*',route)
 c.add_init_script("Object.defineProperty(navigator,'globalPrivacyControl',{value:true})")
 p=c.new_page();p.set_default_timeout(5000)
 return b,p
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=shutil.which('google-chrome'))
 c=b.new_context(viewport={'width':640,'height':400},device_scale_factor=2,service_workers='block')
 c.route('**/*',route)
 c.add_init_script("Object.defineProperty(navigator,'globalPrivacyControl',{value:true})")
 p=c.new_page()
 for path in ['auto-shop-pro.html','debtfree.html','farm-schedule-f.html','auto-shop-pro-demo/index.html','debtfree-demo/index.html']:
  p.goto(base+path)
  assert p.evaluate('document.documentElement.scrollWidth<=innerWidth'),path
  print('PASS 2x reflow',path)
 p.goto(base+'auto-shop-pro-demo/index.html')
 p.focus('#reset');p.keyboard.press('Tab')
 assert p.evaluate("getComputedStyle(document.activeElement).outlineColor")=='rgb(23, 71, 166)'
 p.click('[data-action=customers]')
 row=p.get_by_role('button',name='Select Sample Customer A account SAMPLE-01')
 row.focus();p.keyboard.press('Enter')
 assert row.get_attribute('aria-pressed')=='true'
 assert row.evaluate('e=>document.activeElement===e')
 print('PASS visible account name and focus ring')
 b.close()
