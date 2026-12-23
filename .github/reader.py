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
 b,p=prepare(pw,False)
 def speak(sel):
  p.focus(sel);p.wait_for_timeout(1400)
 p.goto(base+'auto-shop-pro-demo/index.html');p.bring_to_front();p.wait_for_timeout(2000)
 speak('tr[data-action=invoice] button')
 p.keyboard.press('Enter');speak('[data-action=printDocument]')
 p.click('nav button[data-page="1"]');speak('tr[data-action=selectCustomer] button')
 p.goto(base+'debtfree-demo/index.html');p.click('#schedule summary');speak('#schedule .scroll')
 b.close()
