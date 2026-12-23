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
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=shutil.which('google-chrome'))
 c=b.new_context(is_mobile=True,has_touch=True,viewport={'width':360,'height':800},service_workers='block')
 c.route('**/*',route)
 c.add_init_script("Object.defineProperty(navigator,'globalPrivacyControl',{value:true})")
 p=c.new_page()
 p.set_default_timeout(4500)
 def scan(label):
  result=p.evaluate("""async()=>{let a=await axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']}});return {issues:a.violations.map(v=>[v.id,v.nodes.length,v.nodes.slice(0,3).map(n=>n.target.join(' '))]),review:a.incomplete.map(v=>v.id)}}""")
  print('SCAN',label,result)
 for path in ['index.html','support.html','auto-shop-pro.html','debtfree.html','farm-schedule-f.html','debtfree-demo/index.html','farm-demo/index.html','auto-shop-pro-demo/index.html']:
  p.goto(base+path)
  p.add_script_tag(path=Path(os.environ['RUNNER_TEMP'])/'a11y/node_modules/axe-core/axe.min.js')
  scan(path)
  if path.startswith('auto-shop-pro-demo'):
   p.click('[data-action=customers]');scan('customer')
   p.click('[data-action=invoice]');scan('invoice')
  if path.startswith('farm-demo'):
   p.click('#openReports');scan('reports')
  if path.startswith('debtfree-demo'):
   p.click('#schedule summary');scan('schedule')
 b.close()
