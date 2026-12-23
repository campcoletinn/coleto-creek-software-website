from playwright.sync_api import sync_playwright
from pathlib import Path
import shutil
origin='https://coletocreeksoftwaresolutions.com'
qa='https://ccss-demo-counts.coletinn.workers.dev/qa'
root=Path.cwd()
errors=[]
def test(browser,w,probe=False):
 ctx=browser.new_context(is_mobile=True,has_touch=True,viewport={'width':w,'height':820},service_workers='block')
 count=[]
 def route(r):
  q=r.request
  if q.url==qa and probe and not count and q.method=='POST' and q.post_data_buffer is None:
   h=q.all_headers()
   print('origin match',h.get('origin')==origin,'length',h.get('content-length'),'private headers absent',not set(h).intersection(['referer','authorization','cookie']))
   assert not set(h).intersection(['referer','authorization','cookie'])
   count.append(1)
   return r.continue_()
  if q.url==qa:return r.abort()
  if q.url in [origin+'/auto-shop-pro-demo/index.html',origin+'/demo-metrics.js']:
   return r.fulfill(path=root/q.url[len(origin)+1:])
  return r.abort()
 ctx.route('**/*',route)
 p=ctx.new_page();p.set_default_timeout(6000)
 if probe:
  c=ctx.new_cdp_session(p);c.send('Network.enable')
  def status(e):
   h={k.lower():v for k,v in e['headers'].items()}
   print('response',e['statusCode'],'cors',h.get('access-control-allow-origin')==origin,'content type',h.get('content-type'),'challenge',h.get('cf-mitigated')=='challenge')
  c.on('Network.responseReceivedExtraInfo',status)
  c.on('Network.loadingFailed',lambda e:print('failure',e.get('errorText'),e.get('corsErrorStatus',{}).get('corsError')))
 p.goto(origin+'/auto-shop-pro-demo/index.html#ccss-test')
 if probe:
  p.wait_for_function("document.querySelector('#ccss-status').innerText.match(/received|unavailable|HTTP/g)?.length===2")
  print('QA single probe',p.inner_text('#ccss-status'),len(count))
 else:
  def fit(label):
   dims=p.evaluate('[innerWidth,document.documentElement.scrollWidth]')
   if dims!=[w,w]:errors.append((w,label,dims))
   for el in p.locator('.table-wrap').all():
    assert el.evaluate('e=>e.clientWidth>0 && e.getBoundingClientRect().right<=innerWidth && getComputedStyle(e).overflowX==="auto"')
  fit('dashboard')
  p.tap('[data-action=new]');p.tap('[data-action=addLabor]');fit('estimate')
  p.tap('[data-action=convert]');fit('invoice')
  for i in range(1,p.locator('nav button').count()):
   if i==2:continue
   p.tap('nav button[data-page="'+str(i)+'"]');fit('nav'+str(i))
  print('Layout checked',w)
 ctx.close()
with sync_playwright() as driver:
 b=driver.chromium.launch(executable_path=shutil.which('google-chrome'))
 for w in [320,360,390,700,768]:
  try:test(b,w)
  except Exception as e:errors.append((w,str(e)[:150]))
 print('Layout failures',errors)
 test(b,390,True)
 b.close()
 assert not errors
