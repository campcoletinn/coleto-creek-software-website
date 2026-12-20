const paths={report:'M4 3H20V21H4ZM8 16V12M12 16V7M16 16V10',printer:'M6 8V3H18V8M6 17H3V8H21V17H18M6 13H18V21H6Z',download:'M12 3V15M7 10L12 15L17 10M4 16V21H20V16',leaf:'M12 22V12Q12 3 22 3Q22 13 12 13M12 17Q2 17 2 8Q12 8 12 17M5 22H19',calendar:'M3 6Q3 4 5 4H19Q21 4 21 6V19Q21 21 19 21H5Q3 21 3 19ZM3 9H21M8 2V6M16 2V6',help:'M22 12A10 10 0 1 1 2 12A10 10 0 1 1 22 12M9 9C9 5 16 5 15 10L12 13V14M12 17v.1',reset:'M3 4V10H9M3 10A9 9 0 1 1 4 17',up:'M5 19L19 5M6 5H19V18',down:'M5 5L19 19M6 19H19V6',wallet:'M20 8H5A2 2 0 0 1 5 4H18V8M3 6V18Q3 20 5 20H21V8M21 12H16V16H21',plus:'M12 4V20M4 12H20',close:'M5 5L19 19M5 19L19 5'}
document.querySelectorAll('[data-i]').forEach(e=>e.insertAdjacentHTML('afterbegin','<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" stroke-linecap="round"><path d="'+paths[e.dataset.i]+'"/></svg>'))
const base=[[618,'Hay bale sale','Crop sales',185000],[615,'Tractor diesel','Fuel and oil',-32650],[612,'Cattle feed','Feed',-78000],[609,'Calf sale','Livestock sales',420000],[605,'Fence repair','Repairs',-21575],[528,'Corn seed','Seeds',-94000],[520,'Corn sale','Crop sales',365000],[412,'Barn electricity','Utilities',-15225],[303,'Calf sale','Livestock sales',280000],[202,'Hay for cattle','Feed',-86000],[115,'Tractor service','Repairs',-46050]]
const samples=[[620,'Hay sale','Crop sales',50000],[620,'Steer sale','Livestock sales',140000],[620,'Egg sale','Farm products',7500],[620,'Feed purchase','Feed',-12500],[620,'Diesel purchase','Fuel and oil',-8625],[620,'Gate repair','Repairs',-20000]]
const money=n=>(n/100).toLocaleString('en-US',{style:'currency',currency:'USD'})
const months='Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ')
const date=d=>months[Math.floor(d/100)-1]+' '+d%100
let ledger=[...base],filter=0,timer
function render(){
const inc=ledger.reduce((a,r)=>a+Math.max(0,r[3]),0),exp=ledger.reduce((a,r)=>a-Math.min(0,r[3]),0)
document.querySelectorAll('strong').forEach((el,i)=>el.textContent=money([inc,exp,inc-exp][i]))
Array.from(tabs.children).forEach((b,i)=>b.setAttribute('aria-pressed',i===filter))
rows.innerHTML=ledger.filter(([d,,,a])=>(!month.value||Math.floor(d/100)==month.value)&&(!filter||filter===(a>0?1:2))).map(([d,name,cat,a])=>{
const t=a>0?'Income':'Expense'
return '<tr><td>'+date(d)+'<span class=wide style="display:inline"></span></td><td>'+name+'<span class=mobile>'+cat+' · '+t+'</span></td><td>'+cat+'</td><td><span class="pill '+t+'">'+t+'</span></td><td class="'+t+'">'+(a>0?'+':'−')+money(Math.abs(a))+'</td></tr>'
}).join('')||'<tr><td colspan="5" style="text-align:center">No matching transactions. Try another filter.</td></tr>'
}
months.slice(0,6).forEach((m,i)=>month.add(new Option(m,i+1)))
month.onchange=render
Array.from(tabs.children).forEach((b,i)=>b.onclick=()=>{filter=i;render()})
function message(s){clearTimeout(timer);notice.textContent=s;timer=setTimeout(()=>notice.textContent='',3500)}
function show(mode){
const add=mode==='add',help=mode==='help'
document.getElementById('title').textContent=add?'Add transaction':help?'How to use the demo':'Reset demo?'
cancel.hidden=help
cancel.style.display=help?'none':''
confirmBtn.textContent=add?'Add transaction':help?'Got it':'Reset demo'
content.innerHTML=add?'<p>Choose a fictional transaction for June 20, 2026.</p><label>Type<select id="kind"><option>Income</option><option>Expense</option></select></label><label>Sample transaction<select id="sample"></select></label><p id="detail"></p>':help?'<p>Choose <b>Add transaction</b>, pick Income or Expense, then select a sample. Watch the annual totals change.</p><p>Use the filters to narrow the list. Net income is total income minus expenses for all entries in the demo.</p><p>Open Reports for a preview. Select a report and dates, then choose Run report. Reports include both income and expenses, regardless of ledger filters.</p><p>Only fictional examples are available. Reset or reload to start over. This demo does not prepare a tax return.</p>':'<p>This will remove your practice entries and restore the original fictional transactions.</p>'
if(add){
sample.onchange=()=>{const r=samples[sample.value];detail.textContent='Category · '+r[2]}
kind.onchange=()=>{sample.replaceChildren();samples.forEach((r,i)=>{if((r[3]>0)===(kind.value==='Income'))sample.add(new Option(r[1]+' · '+money(Math.abs(r[3])),i))});sample.onchange()}
kind.onchange()
}
confirmBtn.onclick=()=>{
if(!help){
if(add){let r=samples[sample.value];ledger.unshift(r);window.countDemoAction?.("add");message(r[1]+' added · '+money(Math.abs(r[3])))}
else{ledger=[...base];message('Original records restored')}
filter=0;month.value='';render();if(!reports.hidden)runReport()
}
modal.close()
}
modal.showModal()
}
render()
