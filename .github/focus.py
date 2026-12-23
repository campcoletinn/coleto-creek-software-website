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
import io,base64
from PIL import Image
problems=[]
with sync_playwright() as pw:
 b,p=prepare(pw,True)
 p.on('pageerror',lambda e:problems.append(str(e)[:100]))
 def scan(label):
  p.add_script_tag(path=Path(os.environ['RUNNER_TEMP'])/'axe/node_modules/axe-core/axe.min.js')
  result=p.evaluate("""async()=>{let a=await axe.run(document,{runOnly:['color-contrast']});return {issues:a.violations.map(v=>v.nodes.map(n=>[n.target,n.failureSummary])),review:a.incomplete.flatMap(v=>v.nodes.map(n=>[n.target,n.failureSummary])).slice(0,10)}}""")
  print('CONTRAST',label,str(result)[:1200])
  if result['issues']:problems.append(label)
  img=Image.open(io.BytesIO(p.screenshot(full_page=True))).convert('RGB')
  img.thumbnail((360,3200));o=io.BytesIO();img.save(o,'JPEG',quality=82)
  s=base64.b64encode(o.getvalue()).decode()
  for i in range(0,len(s),5000):print('SHOT',label,s[i:i+5000])
 def tab(sel):
  for i in range(70):
   p.keyboard.press('Tab')
   if p.evaluate('s=>document.activeElement.matches(s)',sel):
    assert p.evaluate("getComputedStyle(document.activeElement).outlineStyle!='none'"),sel
    return
  raise AssertionError(sel)
 def test(name,fn):
  try:fn();print('PASS',name)
  except Exception as e:print('FAIL',name,str(e)[:160]);problems.append(name)
 def fit(label):
  w=p.evaluate('[innerWidth,document.documentElement.scrollWidth]')
  if w[1]>w[0]+1:problems.append((label,w))
 for path in ['auto-shop-pro.html','debtfree.html','farm-schedule-f.html','farm-demo/index.html','debtfree-demo/index.html','auto-shop-pro-demo/index.html']:
  p.set_viewport_size({'width':320,'height':600});p.goto(base+path)
  fit(path)
  if 'demo/' not in path:
   test(path,lambda:tab('footer a'));continue
  p.set_viewport_size({'width':360,'height':850})
  label=path.split('-')[0]
  scan(label)
  if label=='farm':
   p.click('#openReports');scan('report')
  if label=='debtfree':
   def schedule():
    tab('#schedule summary');p.keyboard.press('Enter');tab('#schedule .scroll')
    p.keyboard.press('ArrowRight');p.wait_for_function('document.querySelector("#schedule .scroll").scrollLeft>0')
   test('schedule-scroll',schedule)
  if label=='auto':
   def invoice():
    tab('tr[data-action=invoice] button')
    p.keyboard.press('Enter')
    assert p.evaluate("document.activeElement.id")=='pageTitle','title focus'
    tab('button[data-action=printDocument]');p.keyboard.press('Enter')
    assert p.get_by_role('dialog',name='Print Estimate').is_visible() or p.get_by_role('dialog',name='Print Invoice').is_visible(),'dialog'
    p.keyboard.press('Escape')
    assert p.evaluate("document.activeElement.dataset.action")=='printDocument','modal return'
    scan('invoice')
   test('invoice-dialog-return',invoice)
   def customers():
    p.focus('nav button[data-page="1"]');p.keyboard.press('Enter')
    tab('tr[data-action=selectCustomer] button');p.keyboard.press('Space')
    assert p.evaluate("document.activeElement.getAttribute('aria-pressed')")=='true','selection'
    assert p.get_by_role('textbox',name='Account',exact=True).count()==1
    scan('customers')
   test('customer-focus-label',customers)
   def inventory():
    p.focus('nav button[data-page="0"]');p.keyboard.press('Enter')
    tab('tr[data-action=inventory] button');p.keyboard.press('Space')
    assert p.inner_text('#pageTitle')=='Inventory'
   test('inventory',inventory)
 print('RESULT',problems);b.close()
 assert not problems
