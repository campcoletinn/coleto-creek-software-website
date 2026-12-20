const taxLines={'Crop sales':2,'Farm products':2,'Livestock sales':2,Feed:16,'Fuel and oil':19,Repairs:25,Seeds:26,Utilities:30}
const taxLabels={2:'Farm-raised products and livestock',16:'Feed',19:'Fuel and oil',25:'Repairs and maintenance',26:'Seeds and plants',30:'Utilities'}
const dayKey=s=>Number(s.slice(5).replace('-',''))
const sum=items=>items.reduce((a,r)=>a+r[3],0)
function totals(items){
 const income=sum(items.filter(r=>r[3]>0)),net=sum(items)
 return [income,income-net,net].map(money)
}
function buildReport(kind,start,end,records){
 const data=records.filter(([d])=>d>=start&&d<=end).sort((a,b)=>a[0]-b[0])
 const [income,expense,net]=totals(data)
 let headers=['Category','Amount'],note='Practice only. This report does not prepare a tax return.'
 const lines=[]
 function row(cells,total=false){lines.push({cells,total})}
 if(kind===0){
  for(const positive of [true,false]){
   const group=data.filter(r=>(r[3]>0)===positive)
   for(const category of [...new Set(group.map(r=>r[2]))].sort()){
    row([category,money(Math.abs(sum(group.filter(r=>r[2]===category))))])
   }
   row(positive?['Total income',income]:['Total expenses',expense],true)
  }
  row(['Net income',net],true)
 }else if(kind===1){
  headers=['Schedule F category','Amount']
  note='2026 cash method. This fictional farm raises everything it sells. Only sample categories are shown. This is not a tax return.'
  const line=n=>row([n+' - '+taxLabels[n],money(Math.abs(sum(data.filter(r=>taxLines[r[2]]===n))))])
  line(2)
  row(['9 - Gross income',income],true)
  for(const n of [16,19,25,26,30])line(n)
  row(['33 - Total expenses',expense],true)
  row(['34 - Net farm profit or loss',net],true)
 }else if(kind===2){
  headers=['Date','Description','Category','Amount']
  for(const [d,name,cat,value] of data)row([date(d),name,cat,money(value)])
  row(['Total income','','',income],true)
  row(['Total expenses','','',expense],true)
  row(['Net income','','',net],true)
  note='Expenses appear as negative entries. The expense total shows the amount spent.'
 }else{
  headers=['Month','Income','Expenses','Net']
  for(let m=Math.floor(start/100);m<=Math.floor(end/100);m++)
   row([months[m-1],...totals(data.filter(r=>Math.floor(r[0]/100)===m))])
  row(['Total',income,expense,net],true)
  note='Each month includes only the days within the selected range.'
 }
 return {headers,lines,note,count:data.length}
}
let currentReport
function runReport(){
 const start=dayKey(fromDate.value),end=dayKey(toDate.value)
 if(!controls.checkValidity()||start>end){
  rangeError.textContent='Choose valid dates in 2026. The end date must be on or after the start date.'
  paper.hidden=true
  return
 }
 rangeError.textContent=''
 const r=buildReport(reportKind.selectedIndex,start,end,ledger)
 r.name=reportKind.value
 r.period=date(start)+', 2026 - '+date(end)+', 2026'
 currentReport=r
 reportName.textContent=r.name
 period.textContent=r.period
 reportNote.textContent=r.note
 sheet.innerHTML=(r.count?'':'<p class="empty">No transactions in this date range.</p>')+
 '<table><thead><tr>'+r.headers.map(h=>'<th>'+h+'</th>').join('')+'</tr></thead><tbody>'+
 r.lines.map(l=>'<tr class="'+(l.total?'total':'')+'">'+l.cells.map(c=>'<td class="'+(c.startsWith('-$')?'loss':'')+'">'+c+'</td>').join('')+'</tr>').join('')+'</tbody></table>'
 paper.hidden=false
 window.countDemoAction?.("report")
}
openReports.onclick=()=>{
 dashboard.hidden=true;reports.hidden=false
 runReport();window.scrollTo(0,0);reportKind.focus({preventScroll:true})
}
backLedger.onclick=()=>{
 reports.hidden=true;dashboard.hidden=false;openReports.focus()
}
controls.oninput=()=>{paper.hidden=true;rangeError.textContent=''}
controls.onchange=runReport
controls.onsubmit=e=>{e.preventDefault();runReport();if(!paper.hidden)paper.scrollIntoView({block:'nearest'})}
printReport.onclick=()=>window.print()
pdfReport.onclick=()=>{
 const url=URL.createObjectURL(new Blob([makePDF(currentReport)],{type:'application/pdf'}))
 const link=document.createElement('a')
 link.download='Cedar-Ridge-Demo-'+currentReport.name.replaceAll(' ','-')+'-'+fromDate.value+'-to-'+toDate.value+'.pdf'
 link.href=url;document.body.append(link);link.click();window.countDemoAction?.("pdf");link.remove()
 setTimeout(()=>URL.revokeObjectURL(url),60000)
}
// Fixed English demo strings use ASCII, so offsets equal byte lengths.
function makePDF(r){
 const objects=['<< /Type /Catalog /Pages 2 0 R >>','','<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>','<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>']
 const pages=[]
 const cols=r.headers.length===2?[44,441]:[44,162,325,461]
 const count=Math.ceil(r.lines.length/23)
 for(let page=0;page<count;page++){
  let stream='0.1 0.25 0.18 rg\n'
  function put(x,y,str,size=10,bold=false){
   const escaped=str.replaceAll('\\','\\\\').replaceAll('(','\\(').replaceAll(')','\\)')
   stream+='BT /'+(bold?'B':'R')+' '+size+' Tf '+x+' '+y+' Td ('+escaped+') Tj ET\n'
  }
  put(44,746,'CEDAR RIDGE FARM   /   FICTIONAL DATA ONLY',10,true)
  put(44,710,r.name,23,true)
  put(44,688,r.period,12)
  put(44,669,r.count?r.count+' transactions':'No transactions in this date range.')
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
  put(44,39,'Farm Schedule F Tracker  /  Interactive mock-up  /  Windows layout will differ',9,true)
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
