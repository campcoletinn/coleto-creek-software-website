"""Mobile checks against pinned static files. Only the excluded QA route may leave Chrome."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import shutil
from urllib.parse import urlsplit
root=Path.cwd()
origin='https://coletocreeksoftwaresolutions.com'
counter='https://ccss-demo-counts.coletinn.workers.dev/'
cases=[('auto-shop-pro','auto-shop-pro'),('debtfree','debtfree'),('farm-schedule-f','farm')]
failures=[]
def run(browser,width,live=False):
 ctx=browser.new_context(viewport=dict(width=width,height=844),has_touch=True,is_mobile=True,service_workers='block')
 events=[];errors=[];receipts=[]
 def route(r):
  req=r.request
  if req.url.startswith(counter):
   headers=req.all_headers()
   if (req.url!=counter+'qa' or req.method!='POST' or req.post_data_buffer is not None
       or any(k in headers for k in ['cookie','referer','authorization'])):
    errors.append('unsafe counter request');return r.abort()
   events.append('qa')
   if live and len(events)<=3:return r.continue_()
   return r.fulfill(status=204,headers={'Access-Control-Allow-Origin':origin})
  path=urlsplit(req.url).path.lstrip('/') or 'index.html'
  f=(root/path).resolve()
  if req.url.startswith(origin+'/') and root in f.parents and f.is_file() and req.method=='GET':return r.fulfill(path=f)
  r.abort()
 ctx.route('**/*',route)
 p=ctx.new_page();p.set_default_timeout(4000)
 p.on('pageerror',lambda e:errors.append(type(e).__name__))
 p.on('response',lambda r:receipts.append(r.status) if r.url==counter+'qa' else None)
 p.on('requestfailed',lambda r:errors.append(r.failure) if r.url==counter+'qa' else None)
 def fit(label):
  w=p.evaluate('[innerWidth,document.documentElement.scrollWidth]')
  if w[0]!=width or w[1]>width+1:
   print('OVERFLOW',label,width,w,p.evaluate("""Array.from(document.querySelectorAll('body *')).filter(x=>x.getBoundingClientRect().right>innerWidth+1 && x.clientWidth).slice(0,6).map(x=>[x.tagName,x.id,x.className,x.clientWidth])"""))
   failures.append(label)
 def visit(path):
  p.goto(origin+'/'+path+'#ccss-test')
  if not live:fit(path)
 def visible(sel):
  el=p.locator(sel).first
  assert el.is_visible() and el.evaluate('a=>a.getBoundingClientRect().right<=innerWidth+1 && a.getBoundingClientRect().left>=-1'),sel
 if live:
  visit('auto-shop-pro-demo/index.html')
  p.tap('[data-action=new]')
  try:p.wait_for_function("document.querySelector('#ccss-status')?.innerText.match(/received|unavailable|HTTP/g)?.length===3",timeout=12000)
  except Exception:errors.append('receipt timeout')
  status=p.locator('#ccss-status').inner_text()
  print('DELIVERY',receipts,errors,status)
  if errors or receipts!=[204]*3 or not all(k+' received.' in status for k in ['entry','asp_open','asp_try']):failures.append('delivery')
  ctx.close();return
 for page in ['index.html','support.html']:
  visit(page)
  for prod,_ in cases:visible('main a[href="'+prod+'.html"]')
 for prod,d in cases:
  try:
   visit(prod+'.html')
   visible('a[href="support.html#feedback"]')
   visible(f'a[href="{d}-demo/index.html"]')
   visit(d+'-demo/index.html')
   visible('a[href="../support.html#feedback"]')
   visible(f'a[href="../{prod}.html"]')
   if d=='auto-shop-pro':
    p.tap('[data-action=new]');p.tap('[data-action=addLabor]');fit('estimate')
    p.tap('[data-action=convert]');p.tap('[data-action=printDocument]')
    assert 'disabled' in p.inner_text('#modal')
    p.tap('#modalClose')
   elif d=='debtfree':
    p.tap('#extra button:nth-child(3)');p.tap('#schedule summary')
    assert p.locator('#schedule').evaluate('s=>s.open')
    visible('#print');fit('schedule')
   else:
    p.tap('#openReports');p.get_by_text('Run report',exact=True).tap()
    visible('#reportName');fit('report')
   print('TOUCH OK',width,d)
  except Exception as exc:
   print('TOUCH FAILED',width,d,str(exc)[:220]);failures.append(d)
 if errors:failures.extend(errors)
 ctx.close()
with sync_playwright() as driver:
 b=driver.chromium.launch(executable_path=shutil.which('google-chrome'))
 for width,live in [(390,True),(390,False),(360,False),(320,False)]:
  try:run(b,width,live)
  except Exception as e:print('ERROR',width,str(e)[:220]);failures.append(width)
 b.close()
print('UNRESOLVED',failures)
if failures:raise SystemExit(1)
