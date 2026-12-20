const debts=[['Blue',120000,12,5000],['Green',280000,24,9000],['Gold',500000,18,16000]]
const methods=['Snowball','Avalanche'],extras=[0,25,50,100]
const sum=a=>a.reduce((x,y)=>x+y,0)
const cash=n=>'$'+(n/100).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2})
function month(n){return new Date(Date.UTC(2027,n-1,1)).toLocaleDateString('en-US',{month:'short',year:'numeric',timeZone:'UTC'})}
function calculate(method,extra){
 const budget=sum(debts.map(c=>c[3]))+extra*100
 let bal=debts.map(c=>c[1]),history=[sum(bal)],cost=0,rows=[]
 while(sum(bal)>0){
  if(rows.length>240)throw Error('Outside demo range')
  const order=[0,1,2].sort((a,b)=>method?debts[b][2]-debts[a][2]:bal[a]-bal[b])
  const fees=bal.map((v,i)=>Math.floor((v*debts[i][2]+600)/1200))
  cost+=sum(fees)
  const due=bal.map((v,i)=>v+fees[i]),paid=due.map((v,i)=>Math.min(v,debts[i][3]))
  let rest=budget-sum(paid)
  for(const i of order){const pay=Math.min(rest,due[i]-paid[i]);paid[i]+=pay;rest-=pay}
  bal=due.map((v,i)=>v-paid[i])
  history.push(sum(bal))
  rows.push([month(rows.length+1),...[...paid,sum(paid),sum(fees),sum(bal)].map(cash)])
 }
 return {budget,history,cost,rows,n:rows.length}
}
const $=id=>document.getElementById(id)
const set=(id,text)=>$(id).textContent=text
let method=1,extra=25,report
const headers=['Month','Blue','Green','Gold','Payment','Interest','Balance']
const note='Fictional mock-up. Windows layout will differ. Estimates only. Fixed APR divided by 12, fixed minimums, no fees or purchases. Interest is included in payments.'
const tr=(cells,cl='')=>'<tr class="'+cl+'">'+cells.map(c=>'<td>'+c+'</td>').join('')+'</tr>'
function chart(a,b){
 const w=$('graph').clientWidth||520,h=198,left=47,right=w-15
 const x=i=>left+(right-left)*i/b.n,y=v=>160-144*v/900000
 const line=p=>p.history.map((v,i)=>(i?'L':'M')+x(i)+' '+y(v)).join(' ')
 let s='<svg role="img" aria-label="Remaining balance falls from $9,000 to zero in '+a.n+' months" viewBox="0 0 '+w+' '+h+'"><defs><linearGradient id="fade" x2="0" y2="1"><stop stop-color="#95dfcc" stop-opacity=".56"/><stop offset="1" stop-color="#95dfcc" stop-opacity=".08"/></linearGradient></defs><g font-size="12" fill="#4b6275">'
 for(let k=0;k<=9;k+=3)s+='<path stroke="#dce6eb" d="M47 '+y(k*100000)+'H'+right+'"/><text x="2" y="'+(y(k*100000)+4)+'">$'+k+(k?'k':'')+'</text>'
 for(const i of [0,12,24,36].filter(i=>i<=b.n))s+='<text text-anchor="middle" x="'+x(i)+'" y="184">'+(i?i+' mo':'Start')+'</text>'
 $('graph').innerHTML=s+'</g><path fill="url(#fade)" d="'+line(a)+'H47Z"/>'+(extra?'<path fill="none" stroke="#8293aa" stroke-width="2.5" stroke-dasharray="6 5" d="'+line(b)+'"/>':'')+'<path fill="none" stroke="#008575" stroke-width="3" d="'+line(a)+'"/><circle cx="'+x(a.n)+'" cy="160" r="5" fill="#008575"/></svg>'
}
function show(){
 const pair=[0,1].map(m=>calculate(m,extra)),a=pair[method],b=calculate(method,0),name=methods[method]
 for(const [id,arr,chosen] of [['methods',[0,1],method],['extra',extras,extra]])Array.from($(id).children).forEach((el,i)=>{el.setAttribute('aria-pressed',arr[i]===chosen);el.onclick=()=>{if(id==='methods')method=i;else extra=arr[i];show();if(chosen!==arr[i])window.countDemoAction?.(id==="methods"?"strategy":"extra")}})
 set('payment','$'+a.budget/100);set('breakdown','$300 in minimums + $'+extra+' extra')
 set('priority',extra?'The first extra $'+extra+' goes to the '+(method?'Green card at 24% APR.':'Blue card with a $1,200 balance.'):'As each card is paid off, its payment rolls over to the next card.')
 set('finish',month(a.n));set('interest',cash(a.cost));set('savings',cash(b.cost-a.cost))
 set('result',extra?(b.n-a.n)+' months sooner than paying $300 a month with '+name+'.':'At $300 a month, payoff takes '+a.n+' months. Try adding $25.')
 set('selected',name+' · $'+a.budget/100+'/mo');$('baseline').hidden=!extra;set('baseline','No extra · $300/mo')
 chart(a,b)
 set('compareText','Both plans use $'+a.budget/100+' a month until the final payment.')
 $('compare').innerHTML=pair.map((p,i)=>tr([methods[i],p.n,month(p.n),cash(p.cost)],i===method?'picked':'')).join('')
 const summary=name+' | $'+a.budget/100+'/month | '+a.n+' months | '+cash(a.cost)+' interest'
 set('summaryText',summary);set('note',note)
 $('columns').innerHTML='<tr>'+headers.map(s=>'<th>'+s+'</th>').join('')+'</tr>'
 $('payments').innerHTML=a.rows.map(r=>tr(r)).join('')
 report={name:'Fictional payoff schedule',period:summary,headers,lines:a.rows.map(cells=>({cells})),count:a.n,note}
}
$('cards').innerHTML=debts.map(([name,bal,rate,min])=>tr(['<span class=dot></span>'+name,cash(bal),rate+'%',cash(min)])).join('')
$('reset').onclick=()=>{method=1;extra=25;$('schedule').open=false;show()}
$('print').onclick=()=>window.print()
$('save').onclick=()=>{
 const link=document.createElement('a'),url=URL.createObjectURL(new Blob([makePDF(report)],{type:'application/pdf'}))
 link.href=url;link.download='DebtFree-demo-'+methods[method]+'-'+extra+'-extra.pdf';document.body.append(link);link.click();window.countDemoAction?.("pdf");link.remove();setTimeout(()=>URL.revokeObjectURL(url),60000)
}
show()
window.addEventListener('resize',()=>chart(calculate(method,extra),calculate(method,0)))
function makePDF(r){
 const objects=['<< /Type /Catalog /Pages 2 0 R >>','','<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>','<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>']
 const pages=[]
 const cols=[44,121,191,261,334,411,487]
 const count=Math.ceil(r.lines.length/23)
 for(let page=0;page<count;page++){
  let stream='0.1 0.25 0.18 rg\n'
  function put(x,y,str,size=10,bold=false){
   const escaped=str.replaceAll('\\','\\\\').replaceAll('(','\\(').replaceAll(')','\\)')
   stream+='BT /'+(bold?'B':'R')+' '+size+' Tf '+x+' '+y+' Td ('+escaped+') Tj ET\n'
  }
  put(44,746,'DEBTFREE   /   FICTIONAL DATA ONLY',10,true)
  put(44,710,r.name,23,true)
  put(44,688,r.period,12)
  put(44,669,r.count?r.count+' monthly payments':'No transactions in this date range.')
  const draw=(cells,y,bold)=>cells.forEach((cell,i)=>put(cols[i],y,cell,10,bold))
  draw(r.headers,640,true)
  r.lines.slice(page*23,page*23+23).forEach(({cells,total},i)=>{
   const y=615-22*i
   if(total)stream+='q 0.91 0.95 0.91 rg 38 '+(y-6)+' 536 21 re f Q\n'
   draw(cells,y,total)
  })
  let line='',y=85
  for(const word of r.note.split(' ')){
   if(line.length+word.length>85){put(44,y,line);line='';y-=14}
   line+=word+' '
  }
  put(44,y,line)
  put(44,39,'DebtFree  /  Demo',9,true)
  put(488,39,'Page '+(page+1)+' of '+count,9)
  const content=objects.push('<< /Length '+stream.length+' >>\nstream\n'+stream+'endstream')
  pages.push(objects.push('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /R 3 0 R /B 4 0 R >> >> /Contents '+content+' 0 R >>')+' 0 R')
 }
 objects[1]='<< /Type /Pages /Count '+count+' /Kids ['+pages.join(' ')+'] >>'
 let pdf='%PDF-1.4\n',xref='xref\n0 '+(objects.length+1)+'\n0000000000 65535 f \n'
 objects.forEach((obj,i)=>{
  xref+=String(pdf.length).padStart(10,'0')+' 00000 n \n'
  pdf+=(i+1)+' 0 obj\n'+obj+'\nendobj\n'
 })
 return pdf+xref+'trailer\n<< /Size '+(objects.length+1)+' /Root 1 0 R >>\nstartxref\n'+pdf.length+'\n%%EOF\n'
}
