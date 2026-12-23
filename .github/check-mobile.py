from playwright.sync_api import sync_playwright
import shutil
from pathlib import Path
origin='https://coletocreeksoftwaresolutions.com'
demo=origin+'/auto-shop-pro-demo/index.html'
metrics=origin+'/demo-metrics.js'
qa='https://ccss-demo-counts.coletinn.workers.dev/qa'
calls=[];acks=[];blocked=[]
def route(r):
 q=r.request
 if q.method=='GET' and q.url.split('#')[0] in (demo,metrics):return r.continue_()
 if q.url==qa and q.method=='POST' and q.post_data_buffer is None and len(calls)<3:
  calls.append(1)
  assert not set(q.all_headers()).intersection(['cookie','referer','authorization'])
  return r.continue_()
 if q.method!='GET':blocked.append(q.method)
 return r.abort()
with sync_playwright() as d:
 b=d.chromium.launch(executable_path=shutil.which('google-chrome'))
 ctx=b.new_context(has_touch=True,is_mobile=True,viewport={'width':390,'height':844},service_workers='block')
 ctx.route('**/*',route)
 p=ctx.new_page();p.set_default_timeout(10000)
 p.on('response',lambda r:acks.append(r.status) if r.url==qa else None)
 c=ctx.new_cdp_session(p);c.send('Network.enable')
 c.on('Network.responseReceivedExtraInfo',lambda e:print('response',e['statusCode']))
 with p.expect_response(metrics) as m:
  result=p.goto(demo+'#ccss-test')
 print('Exact HTML',result.body()==Path('auto-shop-pro-demo/index.html').read_bytes(),'exact script',m.value.body()==Path('demo-metrics.js').read_bytes())
 p.tap('[data-action=new]')
 p.wait_for_function("document.querySelector('#ccss-status').innerText.match(/received|unavailable|HTTP/g)?.length===3")
 status=p.inner_text('#ccss-status')
 print('DELIVERY',len(calls),acks,blocked,status)
 assert len(calls)==3 and acks==[204]*3 and not blocked and all(k+' received.' in status for k in ['entry','asp_open','asp_try'])
 b.close()
