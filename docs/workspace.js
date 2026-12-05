'use strict';
const explorerMain=document.querySelector('main');
const ui = id => explorerMain.querySelector('#'+id);
const fa = n => new Intl.NumberFormat('fa-IR').format(n);
const labels = {'HR / Recruiter':'منابع انسانی و جذب','AI / Data':'هوش مصنوعی و داده',Product:'محصول',Developer:'توسعه‌دهنده',Other:'سایر',High:'بالا',Medium:'متوسط',Low:'پایین'};
const advice = {'Prioritize outreach':'بررسی برای تماس در اولویت باشد.','Explore collaboration':'زمینهٔ همکاری را بررسی کنید.','Keep warm':'ارتباط را حفظ کنید.','Review manually':'رکورد را دستی مرور کنید.'};
const bands = ['High','Medium','Low'];
const pageSize = 5;
const demo = [
 ...sample,
 ...Array.from({length:7},(_,i)=>({'First Name':'رکورد نمایشی '+fa(i+1),'Last Name':'شبکه‌نما','Position':['Product Manager','Backend Engineer','Data Analyst','Recruiter','Research Fellow'][i%5],Company:i===0?'مرکز ساختگی پژوهش و توسعهٔ نوآوری‌های زیرساختی و محصولات نرم‌افزاری':'گروه آزمایشی اطلس',URL:i===0?'https://example.invalid/fixture':''}))
];
demo[5].Position='Product Manager for Distributed Research Systems and Community Infrastructure';
let operation=0;
let rows=analyze(demo), mode='sample', name='', page=0, busy=false, visible=[];
const state = (message,error=false) => {ui('status').textContent=message;ui('status').dataset.error=error;};
function el(tag, content, cls) { const n=document.createElement(tag); if(content!==undefined)n.textContent=content; if(cls)n.className=cls; return n; }
function options(id, values, all) {
 ui(id).append(new Option(all,'all'),...values.map(v=>new Option(labels[v],v)));
}
options('category',categories,'همهٔ دسته‌ها');
options('priority',bands,'همهٔ اولویت‌ها');
function textBidi(value, tag='bdi') {const node=el(tag); node.append(el('bdi',value)); return node;}
function identity(row) {
 const name=el('strong'); name.append(el('bdi',[row['First Name'],row['Last Name']].filter(Boolean).join(' ')||'بدون نام'));
 return [name,textBidi(row.Position||'بدون عنوان','small'),textBidi(row.Company||'بدون شرکت','small')];
}
function score(row){return el('bdi',labels[row.priority]+' · '+fa(row.score)+' از ۸','badge');}
function reason(row){
 const details=el('details');
 details.append(el('summary','دلیل و پیشنهاد'),el('p',fa(categoryPoints[row.category])+' وزن دسته + '+fa(row.completeness)+' فیلد تکمیل‌شده'),el('p',advice[row.recommendation]));
 if(row.category!=='Other') details.append(textBidi(row.matched,'p'));
 return details;
}
function cards(records){
 const list=el('div',undefined,'records');
 for(const row of records){
  const card=el('article',undefined,'record'), details=reason(row), summary=details.querySelector('summary');
  const top=el('div',undefined,'record-top');
  top.append(el('span',labels[row.category]),score(row));
  summary.replaceChildren(...identity(row),top,el('small','دلیل و پیشنهاد'));
  card.append(details);list.append(card);
 }
 return list;
}
function table(records){
 const table=el('table',undefined,'data-table');
 table.setAttribute('aria-label','جدول صف مرور');
 const header=table.createTHead().insertRow();
 for(const title of ['نام، عنوان و شرکت','دسته','اولویت مرور و دلیل']){
  const th=el('th',title);th.scope='col';header.append(th);
 }
 const body=table.createTBody();
 for(const row of records){
  const tr=body.insertRow();
  tr.insertCell().append(...identity(row));tr.insertCell().textContent=labels[row.category];
  tr.insertCell().append(score(row),reason(row));
 }
 return table;
}
function chart(id, keys, field){
 ui(id).replaceChildren(...keys.map(k=>{
  const count=visible.filter(row=>row[field]===k).length, percent=visible.length?Math.round(count*100/visible.length):0;
  const item=el('li'), label=el('div',undefined,'headline');
  const track=document.createElementNS('http://www.w3.org/2000/svg','svg');
  const fill=document.createElementNS('http://www.w3.org/2000/svg','rect');
  label.append(el('span',labels[k]),el('strong',fa(count)+' · '+fa(percent)+'٪'));
  track.setAttribute('aria-hidden','true');
  track.setAttribute('class','track');
  track.setAttribute('viewBox','0 0 100 6');
  track.setAttribute('preserveAspectRatio','none');
  fill.setAttribute('height','6');
  fill.setAttribute('width',String(percent));
  track.append(fill);item.append(label,track);return item;
 }));
}
function paint(){
 visible=filterRecords(rows,{query:ui('q').value,category:ui('category').value,priority:ui('priority').value});
 const pages=Math.ceil(visible.length/pageSize);
 page=Math.max(0,Math.min(page,pages-1));
 const records=visible.slice(page*pageSize,(page+1)*pageSize);
 ui('source').dataset.mode=mode;ui('origin').textContent=mode==='sample'?'نمونهٔ ساختگی':mode==='file'?'فایل محلی: '+name:'بدون داده';
 ui('origin').dir='auto';ui('total').textContent=fa(visible.length)+' از '+fa(rows.length)+' رکورد';
 ui('metric').textContent=fa(visible.length)+' رکورد';
 ui('choose').disabled=busy||!ui('consent').checked;ui('consent').disabled=busy;ui('sample').disabled=busy||mode==='sample';
 ui('reset').disabled=busy||(mode==='empty'&&!ui('q').value&&ui('category').value==='all'&&ui('priority').value==='all');
 ui('download').disabled=busy||!records.length;
 ui('pager').hidden=!pages;ui('prev').disabled=page===0;ui('next').disabled=page>=pages-1;
 ui('page').textContent=pages?'صفحهٔ '+fa(page+1)+' از '+fa(pages):'';
 ui('results').replaceChildren(...(records.length?[table(records),cards(records)]:[el('p',mode==='empty'?'فایل CSV را انتخاب کنید یا نمونهٔ ساختگی را برگردانید.':'نتیجه‌ای با این فیلترها پیدا نشد. فیلترها را تغییر دهید یا پاک کنید.','empty')]));
 chart('groups',categories,'category');chart('bands',bands,'priority');
}
function resetFilters(){ui('q').value='';ui('category').value=ui('priority').value='all';page=0;}
ui('consent').onchange=()=>{ui('choose').disabled=!ui('consent').checked;};
ui('choose').onclick=()=>{if(ui('consent').checked&&!busy)ui('file').click();};
ui('file').onchange=async()=>{
 const file=ui('file').files[0]; if(!file||busy||!ui('consent').checked)return;
 const token=++operation;
 busy=true; state('فایل جدید در همین تب خوانده می‌شود. داده و فیلترهای قبلی تا پایان باقی می‌مانند. دانلود موقتاً غیرفعال است.');paint();
 try {
  if(file.size>LIMITS.bytes)throw new Error('size');
  let text;try{text=new TextDecoder('utf-8',{fatal:true}).decode(await file.arrayBuffer());}catch{throw new Error('encoding');}
  if(token!==operation)return;
  const parsed=parseCSV(text);
  rows=analyze(parsed.records); mode='file';name=file.name;resetFilters();
  state('فایل محلی آمادهٔ مرور است. فیلترهای قبلی پاک شدند.');
 }catch(error){
  if(token!==operation)return;
  const messages={size:'فایل بزرگ‌تر از ۲ MiB است.',encoding:'فایل با UTF‑8 معتبر خوانده نشد.'};
  const err=error.message;
  const format=err.includes('2,048')?'طول یکی از فیلدها از ۲٬۰۴۸ واحد رشته بیشتر است.':err.includes('Position')?'ستون Position با همین بزرگی حروف لازم است.':err.includes('2,000')?'فایل بیش از ۲٬۰۰۰ رکورد دارد.':err.includes('32')?'فایل بیش از ۳۲ ستون دارد.':err.includes('unique')?'نام ستون‌ها باید یکتا و غیرخالی باشد.':err.includes('No records')?'فایل ردیف داده ندارد.':'ساختار CSV را بررسی و دوباره تلاش کنید.';
  state((messages[err]||format)+(mode==='empty'?' داده‌ای برای دانلود وجود ندارد.':' داده و فیلترهای قبلی حفظ شدند؛ دانلود برای نتایج موجود دوباره در دسترس است.'),true);
 }finally {if(token===operation){busy=false;ui('file').value='';paint();(ui('choose').disabled?ui('consent'):ui('choose')).focus();}}
};
ui('sample').onclick=()=>{rows=analyze(demo);mode='sample';name='';ui('consent').checked=false;resetFilters();state('نمونهٔ ساختگی باز شد. اگر فایل محلی فعال بود، از فضای مرور کنار گذاشته شد.');paint();(ui('choose').disabled?ui('consent'):ui('choose')).focus();};
ui('reset').onclick=()=>{rows=[];mode='empty';name='';ui('consent').checked=false;resetFilters();state('داده و فیلترهای این تب پاک شدند. فایل منبع و دانلودهای روی دستگاه باقی می‌مانند.');paint();(ui('choose').disabled?ui('consent'):ui('choose')).focus();};
ui('clear').onclick=()=>{resetFilters();paint();ui('q').focus();};
for(const id of ['q','category','priority'])ui(id).addEventListener('input',()=>{page=0;paint();});
for(const [id,delta] of [['prev',-1],['next',1]])ui(id).onclick=()=>{page+=delta;paint();if(ui(id).disabled)ui('queue').focus();};
ui('download').onclick=()=>{
 if(busy||!visible.length)return;
 const url=URL.createObjectURL(new Blob([exportCSV(visible)],{type:'text/csv;charset=utf-8'})), link=el('a');
 link.href=url;link.download=mode==='sample'?'network-atlas-synthetic.csv':'network-atlas-filtered.csv';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
};
state('در حال مشاهدهٔ نمونهٔ ساختگی هستید. برای مرور دادهٔ خود، یک فایل مجاز انتخاب کنید.');
paint();
const explorerTitle=document.title;
let navSequence=0;
async function showSection(path) {
 const seq=++navSequence;
 const workspace=/\/(?:index\.html)?$/.test(path);
 let main=explorerMain,title=explorerTitle;
 if(!workspace){
  const key=path.split('/').pop().replace(/\.html$/,'');
  const template=document.getElementById('view-'+key);
  if(!template)throw Error('Unknown page');
  main=template.content.firstElementChild.cloneNode(true);
  title=main.querySelector('h1').textContent+' | شبکه‌نما';
 }
 if(seq!==navSequence)return;
 const current=document.querySelector('main');
 if(current!==main)current.replaceWith(main);
 document.title=title;
 document.querySelectorAll('nav a').forEach(a=>{
  const active=a.pathname===path||(workspace&&a.pathname.endsWith('/index.html'));
  if(active)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');
 });
 window.scrollTo(0,0);
 main.focus();
}
document.addEventListener('click',event=>{
 const link=event.target.closest('a[href]');
 if(!link||event.defaultPrevented||event.button!==0||event.altKey||event.metaKey||event.ctrlKey||event.shiftKey)return;
 if(link.origin!==location.origin||!/(index|method|cli|about)\.html$/.test(link.pathname)||link.hash||link.pathname.slice(0,link.pathname.lastIndexOf('/')+1)!==location.pathname.slice(0,location.pathname.lastIndexOf('/')+1))return;
 event.preventDefault();
 if(location.pathname!==link.pathname)history.pushState(null,'',link.pathname);
 showSection(link.pathname).catch(()=>location.assign(link.href));
});
window.addEventListener('popstate',()=>showSection(location.pathname).catch(()=>location.reload()));


window.addEventListener('pagehide',()=>{operation++;rows=[];visible=[];name='';mode='empty';resetFilters();ui('file').value='';ui('results').replaceChildren();});
window.addEventListener('pageshow',event=>{if(event.persisted){busy=false;ui('consent').checked=false;state('دادهٔ قبلی از حافظهٔ تب کنار گذاشته شد.');paint();}});
