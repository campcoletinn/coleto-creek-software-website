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
 b=pw.chromium.launch(executable_path=shutil.which('google-chrome'),headless=headless,args=['--force-renderer-accessibility','--ozone-platform=x11'])
 c=b.new_context(viewport={'width':920,'height':630},service_workers='block')
 c.route('**/*',route)
 c.add_init_script("Object.defineProperty(navigator,'globalPrivacyControl',{value:true})")
 p=c.new_page();p.set_default_timeout(5000)
 return b,p
import subprocess,time
with sync_playwright() as pw:
 b,p=prepare(pw,False)
 def activate():
  p.bring_to_front()
  subprocess.run(['xdotool','search','--onlyvisible','--class','google-chrome','windowactivate','--sync'],timeout=6)
  p.wait_for_timeout(1000)
  print('READER active document',p.evaluate('document.hasFocus()'))
 def speak(sel):
  p.focus(sel);p.wait_for_timeout(1700)
  subprocess.run(['xdotool','key','Tab']);p.wait_for_timeout(600)
  subprocess.run(['xdotool','key','shift+Tab']);p.wait_for_timeout(1000)
 p.goto(base+'auto-shop-pro-demo/index.html');activate()
 subprocess.run(['/usr/bin/python3','-c','import pyatspi;print("READER apps", [a.name for a in pyatspi.Registry.getDesktop(0)])'],timeout=8)
 speak('tr[data-action=invoice] button')
 p.focus('tr[data-action=invoice] button');p.keyboard.press('Enter');speak('[data-action=printDocument]')
 p.click('nav button[data-page="1"]');speak('tr[data-action=selectCustomer] button')
 p.goto(base+'debtfree-demo/index.html');p.click('#schedule summary');speak('#schedule .scroll')
 b.close()
