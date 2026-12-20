'use strict';
(()=>{
const {SB,esc,money,toast,waLink,logoHTML,logoMark}=window.ML;const fmtDate=window.ML.fmtDate||(d=>new Date(d).toLocaleDateString('en-NG',{day:'numeric',month:'short',year:'numeric'}));
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
let section='dashboard',cache={};
const SECTIONS=[['dashboard','Dashboard'],['products','Products'],['categories','Categories'],['orders','Orders'],['installments','Instalments'],['payments','Payments'],['customers','Customers'],['promos','Promos'],['testimonials','Reviews'],['posts','Hair Journal'],['hero_slides','Hero slides'],['ml_status','ML Status'],['assistant','ML Assistant'],['transformations','Transformations'],['brands','Brands'],['subscribers','Subscribers'],['pages','Policies / Pages'],['settings','Settings']];
const FIELDS={
 products:[['name','Name','text'],['category','Category','text'],['price','Price (₦)','number'],['sale_price','Sale price (₦, 0 = none)','number'],['description','Short description','textarea'],['long_description','Long description','textarea'],['image_url','Main image URL','image'],['tag','Tag','text'],['brand','Brand','text'],['sections','Sections (trending,new,best,featured)','text'],['in_stock','In stock','checkbox']],
 categories:[['name','Name','text'],['description','Description','textarea'],['image_url','Image URL','image']],
 promos:[['code','Code','text'],['type','Type (percent or fixed)','text'],['value','Value','number'],['active','Active','checkbox']],
 testimonials:[['name','Customer name','text'],['location','Location','text'],['text','Review','textarea'],['rating','Rating 1–5','number'],['product','Product','text'],['photo_url','Photo URL','image']],
 posts:[['title','Title','text'],['body','Body','textarea'],['image_url','Image URL','image']],
 hero_slides:[['kicker','Kicker','text'],['title','Title','text'],['subtitle','Subtitle','text'],['button_text','Button text','text'],['image_url','Image URL','image']],
 transformations:[['customer','Customer','text'],['caption','Caption','textarea'],['image_url','Image URL','image'],['video_url','Video URL','text']],
 brands:[['name','Name','text'],['image_url','Logo/image URL','image']],
 pages:[['slug','Slug','text'],['title','Title','text'],['body','Body','textarea']]
};
async function boot(){
 try{
 if(localStorage.getItem('ml_theme')==='dark')document.documentElement.dataset.theme='dark';
 const user=SB.user();
 if(!user)return loginView();
 let admin=false;
 try{admin=await SB.rpc('is_admin')}catch(e){
  $('#admin-app').innerHTML=`<div class="wrap" style="padding:60px 20px;max-width:560px"><h1>Admin</h1>
  <p class="mut">We could not verify your admin access: ${esc(e.message||'connection problem')}. You have not been signed in as admin.</p>
  <button class="btn" id="retry">Try again</button> <button class="btn ghost" id="out">Sign out</button></div>`;
  $('#retry').onclick=boot;$('#out').onclick=async()=>{await SB.signOut();boot()};return;
 }
 if(admin!==true){
  $('#admin-app').innerHTML=`<div class="wrap" style="padding:60px 20px;max-width:560px"><h1>Owner only</h1>
  <p class="mut">You are signed in as ${esc(user.email)}, but this account is not an ML Hairline admin. Sign in with the owner account.</p>
  <button class="btn" id="out">Sign out</button></div>`;
  $('#out').onclick=async()=>{await SB.signOut();boot()};return;
 }
 shell();render();
 }catch(e){loginView();const er=$('#err');if(er)er.textContent='Something went wrong loading admin. Please try logging in again.'}
}
function loginView(){
 $('#admin-app').innerHTML=`<div class="wrap" style="padding:60px 20px;max-width:480px">
 <div class="admin-login-logo">${logoHTML()}</div><div class="eyebrow">Owner only</div><h1>Admin login</h1><p class="mut">Owner only. This page is not linked from the customer store.</p>
 <form id="login" class="panel-card"><div class="field"><label for="e">Email</label><input id="e" type="email" autocomplete="email" required></div>
 <div class="field"><label for="p">Password</label><input id="p" type="password" autocomplete="current-password" required></div>
 <p id="err" role="alert" style="color:var(--danger)"></p><button class="btn" style="width:100%">Log in to admin</button></form></div>`;
 $('#login').addEventListener('submit',async e=>{e.preventDefault();
  const btn=e.target.querySelector('button');btn.disabled=true;btn.textContent='Logging in…';$('#err').textContent='';
  try{await SB.signIn($('#e').value.trim(),$('#p').value);await boot()}catch(ex){$('#err').textContent=ex.message;btn.disabled=false;btn.textContent='Log in to admin'}});
}
function shell(){
 const groups=[['Overview',['dashboard']],['Sell',['products','categories','orders','installments','payments','customers','promos']],['Content',['ml_status','assistant','testimonials','posts','hero_slides','transformations','brands','pages']],['Store',['subscribers','settings']]];
 const label=id=>(SECTIONS.find(x=>x[0]===id)||[])[1]||id;
 const user=SB.user()||{};
 $('#admin-app').innerHTML=`<div class="admin-shell"><div class="admin-scrim" id="admin-scrim" hidden></div><aside class="admin-side" id="admin-side">
 <a class="logo admin-logo" href="#" onclick="return false">${logoHTML()}</a><p class="mut small">Admin · owner only</p>
 <nav>${groups.map(g=>`<div class="admin-nav-group"><span>${g[0]}</span>${g[1].map(id=>`<button data-sec="${id}" class="${section===id?'on':''}">${label(id)}</button>`).join('')}</div>`).join('')}</nav>
 <hr style="border-color:var(--line)"><button id="theme">☾ Dark / light</button><button id="out">Sign out</button></aside>
 <div class="admin-content"><header class="admin-topbar"><button class="icon-btn admin-burger" aria-label="Open admin menu" id="admin-burger">☰</button>
 <label class="admin-search"><span aria-hidden="true">⌕</span><input id="admin-search" placeholder="Search admin sections…" aria-label="Search admin sections"></label>
 <button class="icon-btn" id="admin-bell" aria-label="Notifications">🔔<span class="badge" id="admin-bell-badge" hidden></span></button>
 <span class="admin-profile">${logoMark()}<span><b>Owner</b><small>${esc(user.email||'ML Hairline')}</small></span></span></header>
 <main class="admin-main" id="admin-main"><p class="mut">Loading…</p></main></div></div>`;
 const closeDrawer=()=>{const side=$('#admin-side'),sc=$('#admin-scrim');if(side)side.classList.remove('open');if(sc)sc.hidden=true;document.body.classList.remove('admin-drawer-open')};
 const burger=$('#admin-burger');if(burger)burger.onclick=()=>{const side=$('#admin-side'),sc=$('#admin-scrim');const open=!side.classList.contains('open');side.classList.toggle('open',open);if(sc)sc.hidden=!open;document.body.classList.toggle('admin-drawer-open',open)};
 const scrim=$('#admin-scrim');if(scrim)scrim.onclick=closeDrawer;
 $$('[data-sec]').forEach(b=>b.onclick=()=>{section=b.dataset.sec;closeDrawer();shell();render()});
 $('#out').onclick=async()=>{await SB.signOut();boot()};
 $('#theme').onclick=()=>{const d=document.documentElement.dataset.theme==='dark'?'light':'dark';document.documentElement.dataset.theme=d;localStorage.setItem('ml_theme',d)};
 $('#admin-bell').onclick=()=>{section='payments';shell();render()};
 const inp=$('#admin-search');inp.addEventListener('input',()=>{const q=inp.value.toLowerCase();
  $$('[data-sec]').forEach(b=>{b.style.display=b.textContent.toLowerCase().includes(q)?'':'none'});
  $$('.admin-nav-group').forEach(g=>{g.style.display=[...g.querySelectorAll('[data-sec]')].some(b=>b.style.display!=='none')?'':'none'})});
 inp.addEventListener('keydown',e=>{if(e.key==='Enter'){const first=$$('[data-sec]').find(b=>b.style.display!=='none');if(first)first.click()}});
}
const main=()=>$('#admin-main');
async function rows(table,q){try{const d=await SB.select(table,q||'select=*&order=created_at.desc');cache[table]=d||[];return cache[table]}catch(e){main().innerHTML=`<div class="note">Could not load ${esc(table)}: ${esc(e.message)}</div>`;return[]}}
async function render(){
 ({dashboard:viewDashboard,orders:viewOrders,installments:viewInstallments,payments:viewPayments,customers:viewCustomers,subscribers:viewSubscribers,settings:viewSettings,ml_status:viewStatuses,assistant:viewAssistant}[section]||(()=>viewCrud(section)))();
}
async function viewDashboard(){
 let stats={};try{stats=await SB.rpc('admin_stats')||{}}catch(e){}
 const [orders,pays,insts,products]=await Promise.all([rows('orders'),rows('payments','select=*&status=eq.pending&order=created_at.desc'),rows('installments','select=*&status=neq.paid&order=due_date.asc'),rows('products')]);
 let statuses=[];try{const r=await SB.select('settings','select=*&id=eq.1');statuses=((r[0]||{}).content||{}).ml_statuses||[]}catch(e){}
 const today=new Date();const todayStr=today.toISOString().slice(0,10);
 const overdue=insts.filter(x=>x.due_date<todayStr);
 const dueSoon=insts.filter(x=>x.due_date>=todayStr);
 const revenue=orders.filter(o=>o.status!=='cancelled').reduce((a,o)=>a+(+o.paid||0),0);
 const outstanding=orders.filter(o=>o.status!=='cancelled').reduce((a,o)=>a+Math.max(0,(+o.total||0)-(+o.paid||0)),0);
 const lowStock=products.filter(p=>p.in_stock===false);
 const days=Array.from({length:7},(_,i)=>{const d=new Date(today);d.setDate(d.getDate()-(6-i));const key=d.toISOString().slice(0,10);
  const dayOrders=orders.filter(o=>String(o.created_at||'').slice(0,10)===key);
  return {label:d.toLocaleDateString('en-NG',{weekday:'short'}),orders:dayOrders.length,value:dayOrders.reduce((a,o)=>a+(+o.paid||0),0)}});
 const maxV=Math.max(1,...days.map(d=>d.value));
 const bell=$('#admin-bell-badge');if(bell){const n=pays.length+overdue.length;bell.hidden=!n;bell.textContent=n}
 main().innerHTML=`<div class="admin-page-head"><div><div class="eyebrow">ML Hairline admin</div><h1>Dashboard</h1><p class="mut">Real store numbers from Supabase — what needs your attention today.</p></div>
 <span class="admin-date">${today.toLocaleDateString('en-NG',{weekday:'long',day:'numeric',month:'long',year:'numeric'})}</span></div>
 <div class="stat-grid admin-kpis">
 <div class="stat"><span class="mut">Orders</span><b>${stats.orders??orders.length}</b><small>${orders.filter(o=>String(o.created_at||'').slice(0,10)===todayStr).length} today</small></div>
 <div class="stat"><span class="mut">Collected (paid)</span><b>${money(revenue)}</b><small>${money(outstanding)} outstanding</small></div>
 <div class="stat"><span class="mut">Payments to verify</span><b>${stats.to_verify??pays.length}</b><small>Receipts waiting</small></div>
 <div class="stat"><span class="mut">Overdue instalments</span><b>${stats.overdue??overdue.length}</b><small>${dueSoon.length} upcoming</small></div></div>
 <div class="admin-dash-grid">
 <div class="panel-card admin-chart-card"><div class="row"><h3>Collected — last 7 days</h3><span class="pill">${money(days.reduce((a,d)=>a+d.value,0))}</span></div>
 ${days.some(d=>d.value>0)?`<div class="admin-chart" role="img" aria-label="Bar chart of collected payments for the last seven days">${days.map(d=>`<div class="admin-bar-wrap"><span class="admin-bar-val">${d.value?money(d.value):''}</span><i class="admin-bar" style="height:${Math.max(4,d.value/maxV*100)}%"></i><small>${d.label}</small><small class="mut">${d.orders} order${d.orders===1?'':'s'}</small></div>`).join('')}</div>`:'<p class="mut">No collected payments recorded in the last 7 days yet. The chart will fill from real orders.</p>'}</div>
 <div class="panel-card"><h3>Needs action</h3>
 <div class="row"><span>Receipts waiting</span><b>${pays.length}</b></div>
 <div class="row"><span>Overdue instalments</span><b>${overdue.length}</b></div>
 <div class="row"><span>Out of stock products</span><b>${lowStock.length}</b></div>
 <div class="row"><span>ML Status updates</span><b>${Array.isArray(statuses)?statuses.filter(x=>x.active!==false).length:0} active</b></div>
 <p><button class="btn sm" onclick="MLAdmin.go('payments')">Verify payments</button> <button class="btn ghost sm" onclick="MLAdmin.go('installments')">Instalments</button></p>
 <p><button class="btn ghost sm" onclick="MLAdmin.go('ml_status')">Update ML Status</button> <button class="btn ghost sm" onclick="MLAdmin.go('assistant')">ML Assistant</button></p></div></div>
 <div class="panel-card table-wrap" style="margin-top:20px"><div class="row"><h3>Recent orders</h3><button class="btn ghost sm" onclick="MLAdmin.go('orders')">Open orders</button></div>
 <table><thead><tr><th>Order</th><th>Customer</th><th>Date</th><th>Total / paid</th><th>Status</th></tr></thead><tbody>
 ${orders.slice(0,8).map(o=>`<tr><td><b>${esc(o.tracking_code||'—')}</b></td><td>${esc(o.customer_name||'')}</td><td>${o.created_at?fmtDate(o.created_at):''}</td><td>${money(o.total)}<br><span class="mut small">paid ${money(o.paid||0)}</span></td><td><span class="pill">${esc(o.status||'received')}</span></td></tr>`).join('')||'<tr><td colspan="5" class="mut">No orders yet.</td></tr>'}
 </tbody></table></div>`;
}
window.MLAdmin={go:s=>{section=s;shell();render()}};
async function viewCrud(table){
 const fields=FIELDS[table]||[];const list=await rows(table);
 const title=(SECTIONS.find(s=>s[0]===table)||[])[1]||table;
 main().innerHTML=`<div class="row"><h1>${esc(title)}</h1><button class="btn sm" id="new">+ Add new</button></div>
 <div id="editor"></div>
 <div class="panel-card table-wrap" style="margin-top:18px"><table><thead><tr><th>${esc(fields[0]?fields[0][1]:'Item')}</th><th>Details</th><th></th></tr></thead><tbody>
 ${list.map(r=>`<tr><td><b>${esc(r[fields[0]?fields[0][0]:'id']||'')}</b>${r.image_url||r.photo_url?`<br><img src="${esc(r.image_url||r.photo_url)}" alt="" style="width:64px;height:64px;object-fit:cover;border-radius:10px;margin-top:6px">`:''}</td>
 <td class="mut">${table==='products'?esc(r.category||'')+' · '+money(r.price)+(r.sale_price?' · sale '+money(r.sale_price):'')+' · '+(r.in_stock===false?'Out of stock':'In stock'):esc(String(r.description||r.text||r.subtitle||r.slug||'').slice(0,120))}</td>
 <td style="white-space:nowrap"><button class="btn ghost sm" data-edit="${esc(r.id)}">Edit</button> <button class="btn ghost sm" data-del="${esc(r.id)}">Delete</button></td></tr>`).join('')||'<tr><td colspan="3" class="mut">Nothing here yet.</td></tr>'}
 </tbody></table></div>`;
 const editor=row=>{
  $('#editor').innerHTML=`<form class="panel-card" id="crud-form" style="margin-top:18px"><h3>${row?'Edit':'Add'} ${esc(title.replace(/s$/,''))}</h3>
  <div class="form-grid">${fields.map(f=>`<div class="field"><label>${esc(f[1])}</label>
   ${f[2]==='textarea'?`<textarea name="${f[0]}">${esc(row?row[f[0]]||'':'')}</textarea>`
   :f[2]==='checkbox'?`<input type="checkbox" name="${f[0]}" ${row&&row[f[0]]?'checked':''} style="width:22px;height:22px">`
   :`<input name="${f[0]}" type="${f[2]==='number'?'number':'text'}" value="${esc(row?row[f[0]]??'':'')}">`}
   ${f[2]==='image'?`<input type="file" accept="image/*" data-upload="${f[0]}" style="margin-top:8px"><span class="mut small">Upload replaces the URL above.</span>`:''}
  </div>`).join('')}</div>
  <p id="crud-err" style="color:var(--danger)"></p>
  <button class="btn sm">Save</button> <button type="button" class="btn ghost sm" id="cancel">Cancel</button></form>`;
  $('#cancel').onclick=()=>{$('#editor').innerHTML=''};
  $$('[data-upload]').forEach(inp=>inp.addEventListener('change',async()=>{
   const file=inp.files[0];if(!file)return;toast('Uploading image…');
   try{const path=table+'/'+Date.now()+'-'+file.name.replace(/[^\w.\-]+/g,'_');
    const r=await window.ML.fetchT(CFG_URL()+'/storage/v1/object/product-images/'+path,{method:'POST',headers:{'apikey':CFG_KEY(),'Authorization':'Bearer '+SB.token(),'Content-Type':file.type,'x-upsert':'true'},body:file},30000);
    if(!r.ok)throw new Error('Upload failed');
    document.querySelector(`[name="${inp.dataset.upload}"]`).value=CFG_URL()+'/storage/v1/object/public/product-images/'+path;toast('Image uploaded');
   }catch(e){toast(e.message)}}));
  $('#crud-form').addEventListener('submit',async e=>{e.preventDefault();
   const data={};fields.forEach(f=>{const el=document.querySelector(`[name="${f[0]}"]`);
    data[f[0]]=f[2]==='checkbox'?el.checked:f[2]==='number'?(el.value===''?null:+el.value):el.value.trim()});
   try{if(row)await SB.update(table,'id=eq.'+row.id,data);else await SB.insert(table,data);
    toast('Saved');render()}catch(ex){$('#crud-err').textContent=ex.message}});
 };
 $('#new').onclick=()=>editor(null);
 $$('[data-edit]').forEach(b=>b.onclick=()=>editor(list.find(r=>String(r.id)===b.dataset.edit)));
 $$('[data-del]').forEach(b=>b.onclick=async()=>{if(!confirm('Delete this item permanently?'))return;
  try{await SB.del(table,'id=eq.'+b.dataset.del);toast('Deleted');render()}catch(e){toast(e.message)}});
}
const CFG_URL=()=>window.ML_CONFIG.supabaseUrl;const CFG_KEY=()=>window.ML_CONFIG.supabaseKey;
async function viewOrders(){
 const list=await rows('orders');
 main().innerHTML=`<h1>Orders</h1><div class="panel-card table-wrap"><table><thead><tr><th>Order</th><th>Customer</th><th>Total / paid</th><th>Status</th><th></th></tr></thead><tbody>
 ${list.map(o=>`<tr><td><b>${esc(o.tracking_code||'')}</b><br><span class="mut small">${fmtDate(o.created_at)}</span></td>
 <td>${esc(o.customer_name||'')}<br><span class="mut small">${esc(o.phone||'')}</span></td>
 <td>${money(o.total)}<br><span class="mut small">paid ${money(o.paid||0)}</span></td>
 <td><span class="pill">${esc(o.status||'received')}</span></td>
 <td><button class="btn ghost sm" data-order="${esc(o.id)}">Open</button></td></tr>`).join('')||'<tr><td colspan="5" class="mut">No orders yet.</td></tr>'}
 </tbody></table></div><div id="order-detail"></div>`;
 $$('[data-order]').forEach(b=>b.onclick=()=>orderDetail(list.find(o=>String(o.id)===b.dataset.order)));
}
async function orderDetail(o){
 if(!o)return;let insts=[],pays=[],events=[];
 try{[insts,pays,events]=await Promise.all([
  SB.select('installments','select=*&order_id=eq.'+o.id+'&order=seq.asc'),
  SB.select('payments','select=*&order_id=eq.'+o.id+'&order=created_at.desc'),
  SB.select('order_events','select=*&order_id=eq.'+o.id+'&order=created_at.desc')])}catch(e){}
 const phone=String(o.phone||'').replace(/\D/g,'').replace(/^0/,'234');
 $('#order-detail').innerHTML=`<div class="panel-card" style="margin-top:20px"><div class="row"><h2>${esc(o.tracking_code||'Order')}</h2><span class="pill">${esc(o.status||'')}</span></div>
 <p><b>${esc(o.customer_name||'')}</b> · ${esc(o.phone||'')}<br><span class="mut">${esc(o.address||'')}</span></p>
 <p>${(Array.isArray(o.items)?o.items:[]).map(it=>esc(it.name)+(it.opt?' ('+esc(it.opt)+')':'')+' x'+esc(it.qty||it.qt||1)).join('<br>')}</p>
 <div class="row"><span>Total</span><b>${money(o.total)}</b></div><div class="row"><span>Paid</span><b>${money(o.paid||0)}</b></div>
 <div class="row"><span>Balance</span><b>${money(Math.max(0,(+o.total)-(+o.paid||0)))}</b></div>
 ${insts.length?`<h3>Instalment schedule</h3><div class="table-wrap"><table><thead><tr><th>Payment</th><th>Due</th><th>Amount</th><th>Paid</th><th>Status</th></tr></thead><tbody>
 ${insts.map(x=>`<tr><td>${x.seq===0?'Deposit':'Payment '+x.seq}</td><td>${fmtDate(x.due_date)}</td><td>${money(x.amount)}</td><td>${money(x.paid||0)}</td><td>${esc(x.status)}</td></tr>`).join('')}</tbody></table></div>`:''}
 ${pays.length?`<h3>Payments</h3>${pays.map(p=>`<div class="row"><span>${fmtDate(p.created_at)} · ${esc(p.method||'')} ${esc(p.reference||'')}</span><span><b>${money(p.amount)}</b> <span class="pill">${esc(p.status||'')}</span></span></div>`).join('')}`:''}
 <div class="form-grid" style="margin-top:16px"><div class="field"><label>Update status</label><select id="ostatus">
 ${['received','processing','shipped','delivered','cancelled'].map(s=>`<option ${s===o.status?'selected':''}>${s}</option>`).join('')}</select></div>
 <div class="field"><label>Note for customer / record</label><input id="onote" placeholder="e.g. Dispatched today"></div></div>
 <button class="btn sm" id="osave">Save status</button>
 <a class="btn wa sm" target="_blank" rel="noopener" href="https://wa.me/${phone}?text=${encodeURIComponent('Hello '+(o.customer_name||'')+', this is ML Hairline about your order '+(o.tracking_code||'')+'.')}">WhatsApp customer</a>
 <h3 style="margin-top:22px">Record a payment manually</h3>
 <div class="form-grid"><div class="field"><label>Amount (₦)</label><input id="rp-a" type="number" min="1"></div>
 <div class="field"><label>Method</label><select id="rp-m"><option value="transfer">Bank transfer</option><option value="cash">Cash</option><option value="pos">POS</option></select></div>
 <div class="field"><label>Reference</label><input id="rp-r"></div></div>
 <button class="btn sm" id="rp-btn">Record payment</button>
 ${events.length?`<h3 style="margin-top:22px">History</h3>${events.map(ev=>`<div class="row"><span>${esc(ev.note||ev.status||'')}</span><span class="mut small">${fmtDate(ev.created_at)}</span></div>`).join('')}`:''}
 </div>`;
 $('#order-detail').scrollIntoView({behavior:'smooth'});
 $('#osave').onclick=async()=>{const st=$('#ostatus').value;
  try{await SB.update('orders','id=eq.'+o.id,{status:st,updated_at:new Date().toISOString()});
   await SB.insert('order_events',{order_id:o.id,status:st,note:$('#onote').value.trim()||('Status updated to '+st)});
   toast('Order updated');render()}catch(e){toast(e.message)}};
 $('#rp-btn').onclick=async()=>{const a=+$('#rp-a').value;if(!(a>0)){toast('Enter the amount');return}
  try{await SB.rpc('record_payment',{p_order:o.id,p_amount:a,p_method:$('#rp-m').value,p_reference:$('#rp-r').value.trim(),p_note:''});
   toast('Payment recorded');render()}catch(e){toast(e.message)}};
}
function closeSheet(){const el=$('#admin-sheet');if(el)el.remove();document.body.classList.remove('admin-drawer-open')}
function openSheet(html){
 closeSheet();document.body.classList.add('admin-drawer-open');
 const wrap=document.createElement('div');wrap.id='admin-sheet';wrap.className='admin-sheet-wrap';
 wrap.innerHTML=`<div class="admin-sheet-scrim" data-close-sheet></div><section class="admin-sheet" role="dialog" aria-modal="true">${html}</section>`;
 document.body.appendChild(wrap);
 wrap.querySelector('[data-close-sheet]').onclick=closeSheet;
 const first=wrap.querySelector('input,select,textarea,button');if(first)first.focus();
 return wrap;
}
async function undoPayment(pay){
 if(!pay)return;
 const o=pay.orders||{};
 const wrap=openSheet(`<div class="row"><h2 style="margin:0">Undo payment</h2><button class="btn ghost sm" type="button" data-x>✕</button></div>
 <p class="mut">This reverses <b>${money(pay.amount)}</b>${o.tracking_code?' on order <b>'+esc(o.tracking_code)+'</b>':''}. The payment stays in the Payments ledger marked <b>reversed</b>, and the buyer paid/remaining balance goes back.</p>
 <form id="undo-form"><div class="field"><label for="undo-reason">Reason (required)</label>
 <textarea id="undo-reason" required placeholder="e.g. Confirmed by mistake"></textarea></div>
 <p class="mut small" id="undo-err" role="alert" style="color:var(--danger)"></p>
 <button class="btn" style="width:100%">Undo this payment</button></form>`);
 wrap.querySelector('[data-x]').onclick=closeSheet;
 wrap.querySelector('#undo-form').addEventListener('submit',async e=>{e.preventDefault();
  const reason=$('#undo-reason').value.trim();if(!reason){$('#undo-err').textContent='Enter a reason.';return}
  const btn=e.target.querySelector('button');btn.disabled=true;btn.textContent='Undoing…';
  try{await SB.rpc('reverse_payment',{p_payment:pay.id,p_reason:reason});closeSheet();toast('Payment reversed — balances updated');render()}
  catch(ex){$('#undo-err').textContent=ex.message||'Could not undo payment';btn.disabled=false;btn.textContent='Undo this payment'}});
}
async function confirmSheet(row,pending){
 const o=row.orders||{};const due=Math.max(0,(+row.amount)-(+row.paid||0));
 const remaining=Math.max(0,(+o.total||0)-(+o.paid||0));
 const today=new Date().toISOString().slice(0,10);
 const wrap=openSheet(`<div class="row"><h2 style="margin:0">Confirm payment</h2><button class="btn ghost sm" type="button" data-x>✕</button></div>
 <p><b>${esc(o.customer_name||'Customer')}</b> <span class="mut">${esc(o.tracking_code||'')}</span><br>
 <span class="mut small">${row.seq===0?'Deposit':'Payment '+row.seq} · due ${fmtDate(row.due_date)} · ${money(due)} left on this instalment</span></p>
 <div class="admin-plan-totals"><span>Total<b>${money(o.total||0)}</b></span><span>Paid so far<b>${money(o.paid||0)}</b></span><span>Remaining<b>${money(remaining)}</b></span></div>
 ${pending?`<div class="note"><b>Receipt uploaded:</b> ${money(pending.amount)}${pending.reference?' · '+esc(pending.reference):''}
 ${pending.proof_path?' <button class="btn ghost sm" type="button" id="cf-proof">View receipt</button>':''}<br><span class="mut small">Confirming will verify this uploaded receipt.</span></div>`:''}
 <form id="confirm-form">
 <div class="form-grid">
 <div class="field"><label for="cf-amt">Actual amount paid (₦)</label><input id="cf-amt" type="number" inputmode="numeric" min="1" max="${remaining||due}" step="any" required value="${pending?esc(pending.amount):due}"></div>
 <div class="field"><label for="cf-date">Date paid</label><input id="cf-date" type="date" required value="${today}"></div>
 <div class="field"><label for="cf-method">Method</label><select id="cf-method">
 ${['transfer','cash','pos'].map(m=>`<option value="${m}" ${pending&&pending.method===m?'selected':''}>${m==='transfer'?'Bank transfer':m.toUpperCase()}</option>`).join('')}</select></div>
 <div class="field"><label for="cf-ref">Reference</label><input id="cf-ref" value="${esc(pending?pending.reference||'':'')}" placeholder="Transfer reference / sender name"></div>
 </div>
 <div class="field"><label for="cf-note">Note</label><textarea id="cf-note" placeholder="Optional note for the ledger"></textarea></div>
 <p class="mut small">Part-payment is fine — enter what the buyer actually paid. The buyer will see the new paid so far and remaining balance.</p>
 <p class="mut small" id="cf-err" role="alert" style="color:var(--danger)"></p>
 <button class="btn" style="width:100%">Confirm payment</button></form>`);
 wrap.querySelector('[data-x]').onclick=closeSheet;
 const proofBtn=wrap.querySelector('#cf-proof');
 if(proofBtn)proofBtn.onclick=async()=>{const u=await proofLink(pending.proof_path);if(u)window.open(u,'_blank');else toast('Could not open receipt')};
 wrap.querySelector('#confirm-form').addEventListener('submit',async e=>{e.preventDefault();
  const amt=+$('#cf-amt').value;
  if(!(amt>0)){$('#cf-err').textContent='Enter the amount paid.';return}
  if(remaining>0&&amt>remaining){$('#cf-err').textContent='Amount is more than the remaining balance ('+money(remaining)+').';return}
  const btn=e.target.querySelector('button.btn');btn.disabled=true;btn.textContent='Confirming…';
  try{
   if(pending){await SB.rpc('confirm_payment',{p_payment:pending.id,p_amount:amt})}
   else{const note=[$('#cf-note').value.trim(),'Paid date: '+$('#cf-date').value].filter(Boolean).join(' · ');
    await SB.rpc('record_payment',{p_order:row.order_id,p_amount:amt,p_method:$('#cf-method').value,p_reference:$('#cf-ref').value.trim(),p_note:note})}
   closeSheet();toast('Payment confirmed — buyer balance updated');render();
  }catch(ex){$('#cf-err').textContent=ex.message||'Could not confirm payment';btn.disabled=false;btn.textContent='Confirm payment'}});
}
async function viewInstallments(){
 let list=[],pays=[];
 try{[list,pays]=await Promise.all([
  SB.select('installments','select=*,orders(tracking_code,customer_name,phone,status,total,paid)&order=due_date.asc&limit=500'),
  SB.select('payments','select=*,orders(tracking_code,customer_name)&order=created_at.desc&limit=200')])}catch(e){toast(e.message)}
 const today=new Date().toISOString().slice(0,10);
 const unpaid=list.filter(x=>x.status!=='paid');
 const groups=[['Overdue',unpaid.filter(x=>x.due_date<today)],['Due today',unpaid.filter(x=>x.due_date===today)],['Coming up',unpaid.filter(x=>x.due_date>today)]];
 const plans={};list.forEach(x=>{if(!plans[x.order_id])plans[x.order_id]={order:x.orders||{},rows:[]};plans[x.order_id].rows.push(x)});
 const latestVerified={};pays.filter(p=>p.status==='verified').forEach(p=>{if(!latestVerified[p.order_id])latestVerified[p.order_id]=p});
 const pendingByOrder={};pays.filter(p=>p.status==='pending').forEach(p=>{if(!pendingByOrder[p.order_id])pendingByOrder[p.order_id]=p});
 const planCards=Object.entries(plans).map(([oid,plan])=>{
  const o=plan.order,total=+o.total||0,paid=+o.paid||0,remaining=Math.max(0,total-paid);
  const pct=total?Math.min(100,Math.round(paid/total*100)):0;
  const next=plan.rows.filter(x=>x.status!=='paid').sort((a,b)=>a.due_date<b.due_date?-1:1)[0];
  const ready=total>0&&remaining===0&&!['shipped','delivered','cancelled'].includes(o.status);
  const last=latestVerified[oid];
  return `<div class="panel-card admin-plan-card"><div class="row"><span><b>${esc(o.customer_name||'Customer')}</b> <span class="mut">${esc(o.tracking_code||'')}</span></span>
  <span class="pill ${ready?'':'warn'}">${ready?'Ready to release':esc(o.status||'in progress')}</span></div>
  <div class="admin-plan-totals"><span>Total<b>${money(total)}</b></span><span>Paid so far<b>${money(paid)}</b></span><span>Remaining<b>${money(remaining)}</b></span></div>
  <div class="progress" aria-label="${pct}% paid"><i style="width:${pct}%"></i></div>
  <p class="mut small" style="margin:6px 0">${pct}% paid · ${next?'Next due: '+money(Math.max(0,(+next.amount)-(+next.paid||0)))+' on '+fmtDate(next.due_date):'No payment due'}</p>
  ${last?`<button class="btn ghost sm" data-undo="${esc(last.id)}">Undo last payment (${money(last.amount)})</button>`:''}</div>`}).join('');
 main().innerHTML=`<h1>Instalments</h1><p class="mut">Confirm what a buyer has paid — part-payments included — and their paid so far / remaining balance updates immediately. Remind on WhatsApp with one tap.</p>
 ${planCards?`<section class="block" style="padding:10px 0"><h2>Plans (${Object.keys(plans).length})</h2><div class="admin-plan-grid">${planCards}</div></section>`:''}
 ${groups.map(g=>`<section class="block" style="padding:18px 0"><h2>${g[0]} (${g[1].length})</h2>
 <div class="panel-card">${g[1].map(x=>{const o=x.orders||{};const phone=String(o.phone||'').replace(/\D/g,'').replace(/^0/,'234');
  const bal=Math.max(0,(+x.amount)-(+x.paid||0));
  const text=`Hello ${o.customer_name||''}, a friendly reminder from ML Hairline: your ${x.seq===0?'deposit':'payment '+x.seq} of ${money(bal)} for order ${o.tracking_code||''} is due on ${fmtDate(x.due_date)}. Please pay and upload your receipt in your account. Thank you!`;
  return `<div class="admin-inst-row"><span><b>${esc(o.customer_name||'')}</b> <span class="mut">${esc(o.tracking_code||'')}</span><br>
  <span class="mut small">${x.seq===0?'Deposit':'Payment '+x.seq} · due ${fmtDate(x.due_date)}${+x.paid>0?' · part-paid '+money(x.paid)+' of '+money(x.amount):''}</span></span>
  <span class="admin-inst-actions"><b>${money(bal)}</b>
  <button class="btn sm" data-confirm-inst="${esc(x.id)}">Confirm payment</button>
  <a class="btn wa sm" target="_blank" rel="noopener" href="https://wa.me/${phone}?text=${encodeURIComponent(text)}">Remind</a></span></div>`}).join('')||'<p class="mut">None.</p>'}</div></section>`).join('')}`;
 $$('[data-confirm-inst]').forEach(b=>b.onclick=()=>{const row=list.find(x=>String(x.id)===b.dataset.confirmInst);if(row)confirmSheet(row,pendingByOrder[row.order_id])});
 $$('[data-undo]').forEach(b=>b.onclick=()=>undoPayment(pays.find(p=>String(p.id)===b.dataset.undo)));
}
async function proofLink(path){
 try{const r=await SB.req('/storage/v1/object/sign/payment-proofs/'+path,{method:'POST',body:JSON.stringify({expiresIn:3600})});
  return CFG_URL()+'/storage/v1'+(r.signedURL||r.signedUrl||'')}catch(e){return null}
}
async function viewPayments(){
 const list=await rows('payments','select=*,orders(tracking_code,customer_name,phone,total,paid)&order=created_at.desc&limit=200');
 main().innerHTML=`<h1>Payments</h1><p class="mut">Payments ledger. Verify receipts here — confirming applies the money to the customer's plan and updates their paid / remaining balance. Reversed payments stay visible with their reason.</p>
 <div class="panel-card table-wrap"><table><thead><tr><th>Date</th><th>Customer / order</th><th>Amount</th><th>Status</th><th></th></tr></thead><tbody>
 ${list.map(p=>`<tr><td>${fmtDate(p.created_at)}</td><td><b>${esc((p.orders||{}).customer_name||'')}</b><br><span class="mut small">${esc((p.orders||{}).tracking_code||'')} · ${esc(p.method||'')} ${esc(p.reference||'')}</span>
 ${p.note?`<br><span class="mut small">${esc(p.note)}</span>`:''}
 ${p.status==='reversed'&&p.reversal_reason?`<br><span class="mut small">Reversed: ${esc(p.reversal_reason)}</span>`:''}</td>
 <td><b>${money(p.amount)}</b></td><td><span class="pill ${p.status==='verified'?'':p.status==='rejected'||p.status==='reversed'?'bad':'warn'}">${esc(p.status||'pending')}</span></td>
 <td style="white-space:nowrap">${p.proof_path?`<button class="btn ghost sm" data-proof="${esc(p.proof_path)}">Receipt</button>`:''}
 ${p.status==='pending'?`<button class="btn sm" data-confirm="${esc(p.id)}" data-amt="${esc(p.amount)}">Confirm</button> <button class="btn ghost sm" data-reject="${esc(p.id)}">Reject</button>`:''}
 ${p.status==='verified'?`<button class="btn ghost sm" data-undo-pay="${esc(p.id)}">Undo</button>`:''}</td></tr>`).join('')||'<tr><td colspan="5" class="mut">No payments yet.</td></tr>'}
 </tbody></table></div>`;
 $$('[data-proof]').forEach(b=>b.onclick=async()=>{const u=await proofLink(b.dataset.proof);if(u)window.open(u,'_blank');else toast('Could not open receipt')});
 $$('[data-confirm]').forEach(b=>b.onclick=async()=>{const a=prompt('Amount received (₦)',b.dataset.amt);if(a===null)return;
  try{await SB.rpc('confirm_payment',{p_payment:b.dataset.confirm,p_amount:+a});toast('Payment confirmed');render()}catch(e){toast(e.message)}});
 $$('[data-reject]').forEach(b=>b.onclick=async()=>{const n=prompt('Reason (customer will see this)','');if(n===null)return;
  try{await SB.rpc('reject_payment',{p_payment:b.dataset.reject,p_note:n});toast('Payment rejected');render()}catch(e){toast(e.message)}});
 $$('[data-undo-pay]').forEach(b=>b.onclick=()=>undoPayment(list.find(p=>String(p.id)===b.dataset.undoPay)));
}
async function viewCustomers(){
 const list=await rows('profiles','select=*&order=created_at.desc&limit=200');
 main().innerHTML=`<h1>Customers</h1><p class="mut">Approve trusted customers for Pay Small Small here.</p>
 <div class="panel-card table-wrap"><table><thead><tr><th>Customer</th><th>Contact</th><th>Instalments</th><th></th></tr></thead><tbody>
 ${list.map(c=>`<tr><td><b>${esc(c.full_name||'Customer')}</b></td><td>${esc(c.email||'')}<br><span class="mut small">${esc(c.phone||'')}</span></td>
 <td>${c.instalment_ok?'<span class="pill">Approved</span>':'<span class="pill warn">Not approved</span>'}</td>
 <td><button class="btn ${c.instalment_ok?'ghost':''} sm" data-inst="${esc(c.id)}" data-ok="${c.instalment_ok?'0':'1'}">${c.instalment_ok?'Revoke':'Approve instalments'}</button></td></tr>`).join('')||'<tr><td colspan="4" class="mut">No customers yet.</td></tr>'}
 </tbody></table></div>`;
 $$('[data-inst]').forEach(b=>b.onclick=async()=>{
  try{await SB.rpc('set_instalment_ok',{p_user:b.dataset.inst,p_ok:b.dataset.ok==='1'});toast('Customer updated');render()}catch(e){toast(e.message)}});
}
async function viewSubscribers(){
 const list=await rows('subscribers');
 main().innerHTML=`<h1>Subscribers</h1><div class="panel-card table-wrap"><table><tbody>
 ${list.map(s=>`<tr><td>${esc(s.email||s.phone||JSON.stringify(s))}</td><td class="mut">${s.created_at?fmtDate(s.created_at):''}</td>
 <td><button class="btn ghost sm" data-del="${esc(s.id)}">Remove</button></td></tr>`).join('')||'<tr><td class="mut">No subscribers yet.</td></tr>'}
 </tbody></table></div>`;
 $$('[data-del]').forEach(b=>b.onclick=async()=>{if(!confirm('Remove subscriber?'))return;
  try{await SB.del('subscribers','id=eq.'+b.dataset.del);render()}catch(e){toast(e.message)}});
}

/* ---------- ML Status editor (settings.content.ml_statuses, no new table) ---------- */
async function viewStatuses(){
 main().innerHTML='<h1>ML Status</h1><p class="mut">Loading statuses…</p>';
 let settingsRow={},cats=[],prods=[],hero=[];
 try{const r=await SB.select('settings','select=*&id=eq.1');settingsRow=r[0]||{}}catch(e){main().innerHTML=`<div class="note">Could not load settings: ${esc(e.message)}</div>`;return}
 try{cats=await SB.select('categories','select=*')}catch(e){}
 try{prods=await SB.select('products','select=*')}catch(e){}
 try{hero=await SB.select('hero_slides','select=*')}catch(e){}
 const content=settingsRow.content||{};
 const seeded=!(Array.isArray(content.ml_statuses)&&content.ml_statuses.length);
 let list;
 if(seeded){
  const firstImg=(prods[0]||{}).image_url||((hero||[]).find(h=>h&&h.image_url)||{}).image_url||'';
  list=[{id:'new-in',label:'New In',caption:'Fresh units just landed at ML Hairline. Tap to shop the latest hair.',image_url:firstImg,link:'shop.html',active:true,sort:1}];
  (cats||[]).slice(0,4).forEach((c,i)=>list.push({id:'cat-'+String(c.name||i).toLowerCase().replace(/[^a-z0-9]+/g,'-'),label:c.name,caption:'Shop the '+c.name+' collection — real photos, honest naira prices.',image_url:c.image_url||firstImg,link:'shop.html?cat='+encodeURIComponent(c.name),active:true,sort:i+2}));
  list.push({id:'pay-small-small',label:'Pay Small Small',caption:'Start with a deposit and finish at your pace. Approved customers, no interest added by ML Hairline.',image_url:(prods[1]||prods[0]||{}).image_url||firstImg,link:'pay-small-small.html',active:true,sort:99});
 }else{
  list=content.ml_statuses.map((x,i)=>({id:String(x.id||('status-'+Date.now()+'-'+i)),label:x.label||'',caption:x.caption||'',image_url:x.image_url||'',link:x.link||'shop.html',active:x.active!==false,sort:+x.sort||i+1})).sort((a,b)=>a.sort-b.sort);
 }
 const linkOptions=['shop.html','collections.html','pay-small-small.html','journal.html','account.html',...(cats||[]).map(c=>'shop.html?cat='+encodeURIComponent(c.name))];
 const draw=()=>{
  main().innerHTML=`<div class="row"><h1>ML Status</h1><button class="btn sm" id="st-add">+ Add status</button></div>
  <p class="mut" style="max-width:760px">These are the status circles customers tap on the homepage (like WhatsApp status). Edit label, caption, photo and shop link, switch a status off to hide it, then <b>Save statuses</b>. ${seeded?'Showing starter statuses from your collections — save once to make them yours.':''}</p>
  <div id="st-list">${list.map((x,i)=>`
   <form class="panel-card" data-st="${i}" style="margin:16px 0">
    <div class="row"><h3 style="margin:0">${esc(x.label||'New status')}</h3>
    <span>${x.image_url?`<img src="${esc(x.image_url)}" alt="" style="width:52px;height:52px;object-fit:cover;border-radius:999px;border:3px solid var(--green2)">`:''}</span></div>
    <div class="form-grid">
     <div class="field"><label>Label (shown under circle)</label><input name="label" value="${esc(x.label)}" required></div>
     <div class="field"><label>Sort order (1 = first)</label><input name="sort" type="number" value="${esc(x.sort)}"></div>
     <div class="field" style="grid-column:1/-1"><label>Caption (shown in status viewer)</label><textarea name="caption">${esc(x.caption)}</textarea></div>
     <div class="field"><label>Image URL</label><input name="image_url" value="${esc(x.image_url)}">
      <input type="file" accept="image/*" data-st-upload="${i}" style="margin-top:8px"><span class="mut small">Upload a photo — it replaces the URL above.</span></div>
     <div class="field"><label>Shop link (button opens this page)</label><input name="link" value="${esc(x.link)}" list="st-links">
      <datalist id="st-links">${linkOptions.map(l=>`<option value="${esc(l)}">`).join('')}</datalist>
      <span class="mut small">Examples: shop.html · pay-small-small.html · shop.html?cat=Luxury</span></div>
     <div class="field"><label>Active (visible on homepage)</label><input name="active" type="checkbox" ${x.active?'checked':''} style="width:22px;height:22px"></div>
    </div>
    <button type="button" class="btn ghost sm" data-st-up="${i}" ${i===0?'disabled':''}>↑ Move up</button>
    <button type="button" class="btn ghost sm" data-st-down="${i}" ${i===list.length-1?'disabled':''}>↓ Move down</button>
    <button type="button" class="btn ghost sm" data-st-del="${i}">Delete status</button>
   </form>`).join('')||'<div class="empty">No statuses yet. Tap “+ Add status”.</div>'}</div>
  <p id="st-msg" role="status"></p>
  <button class="btn" id="st-save">Save statuses</button>`;
  const collect=()=>{$$('#st-list form[data-st]').forEach((f,i)=>{
    const g=n=>f.querySelector(`[name="${n}"]`);
    list[i]={id:list[i].id||('status-'+Date.now()+'-'+i),label:g('label').value.trim(),caption:g('caption').value.trim(),image_url:g('image_url').value.trim(),link:g('link').value.trim()||'shop.html',active:g('active').checked,sort:+g('sort').value||i+1};
  });};
  $('#st-add').onclick=()=>{collect();list.push({id:'status-'+Date.now(),label:'New status',caption:'',image_url:'',link:'shop.html',active:true,sort:list.length+1});draw();window.scrollTo(0,document.body.scrollHeight)};
  $$('[data-st-del]').forEach(b=>b.onclick=()=>{collect();if(!confirm('Delete this status?'))return;list.splice(+b.dataset.stDel,1);draw()});
  $$('[data-st-up]').forEach(b=>b.onclick=()=>{collect();const i=+b.dataset.stUp;[list[i-1],list[i]]=[list[i],list[i-1]];list.forEach((x,k)=>x.sort=k+1);draw()});
  $$('[data-st-down]').forEach(b=>b.onclick=()=>{collect();const i=+b.dataset.stDown;[list[i+1],list[i]]=[list[i],list[i+1]];list.forEach((x,k)=>x.sort=k+1);draw()});
  $$('[data-st-upload]').forEach(inp=>inp.addEventListener('change',async()=>{
   const file=inp.files[0];if(!file)return;toast('Uploading status photo…');
   try{const path='status/'+Date.now()+'-'+file.name.replace(/[^\w.\-]+/g,'_');
    const r=await window.ML.fetchT(CFG_URL()+'/storage/v1/object/product-images/'+path,{method:'POST',headers:{'apikey':CFG_KEY(),'Authorization':'Bearer '+SB.token(),'Content-Type':file.type,'x-upsert':'true'},body:file},30000);
    if(!r.ok)throw new Error('Upload failed — check the photo and try again.');
    collect();list[+inp.dataset.stUpload].image_url=CFG_URL()+'/storage/v1/object/public/product-images/'+path;draw();toast('Status photo uploaded — now Save statuses');
   }catch(e){toast(e.message)}}));
  $('#st-save').onclick=async()=>{
   collect();
   const bad=list.find(x=>!x.label||!x.image_url);
   const msg=$('#st-msg');
   if(bad){msg.style.color='var(--danger)';msg.textContent='Every status needs a label and a photo (upload one or paste an image URL) before saving.';return}
   const btn=$('#st-save');btn.disabled=true;btn.textContent='Saving…';
   try{
    const fresh=await SB.select('settings','select=*&id=eq.1');
    const freshContent=(fresh[0]||{}).content||{};
    const clean=list.map((x,i)=>({id:x.id,label:x.label,caption:x.caption,image_url:x.image_url,link:x.link,active:!!x.active,sort:+x.sort||i+1})).sort((a,b)=>a.sort-b.sort);
    await SB.update('settings','id=eq.1',{content:Object.assign({},freshContent,{ml_statuses:clean})});
    list=clean;draw();
    const m2=$('#st-msg');m2.style.color='var(--green2)';m2.textContent='Statuses saved — they are now live on the homepage.';
    toast('ML Status saved');
   }catch(ex){btn.disabled=false;btn.textContent='Save statuses';msg.style.color='var(--danger)';msg.textContent='Could not save: '+ex.message}
  };
 };
 draw();
}

/* ---------- ML Assistant settings (settings.content.ml_assistant, no SQL) ---------- */
async function viewAssistant(){
 main().innerHTML='<h1>ML Assistant</h1><p class="mut">Loading assistant settings…</p>';
 let row={};try{const r=await SB.select('settings','select=*&id=eq.1');row=r[0]||{}}catch(e){main().innerHTML=`<div class="note">Could not load settings: ${esc(e.message)}</div>`;return}
 const a=((row.content||{}).ml_assistant)||{};
 const faqs=Array.isArray(a.faqs)?a.faqs:[];
 main().innerHTML=`<h1>ML Assistant</h1><p class="mut" style="max-width:780px">Customer centre on the store: answers prices, delivery, Pay Small Small and tracking from real store data, recommends units by budget, and hands over to WhatsApp. Add your own FAQ answers below — if a customer question contains your keyword, the assistant uses your answer.</p>
 <form id="assist-settings" class="panel-card" style="max-width:860px">
 <div class="field"><label>Assistant on</label><input id="a-on" type="checkbox" ${a.on!==false?'checked':''} style="width:22px;height:22px"></div>
 <div class="field"><label>Greeting</label><textarea id="a-greeting">${esc(a.greeting||'Hello, welcome to ML Hairline. I can recommend a unit, explain Pay Small Small, delivery and prices — or connect you to our team on WhatsApp.')}</textarea></div>
 <h3>Your FAQ answers</h3><p class="mut small">One per line: keyword = answer. Example: <b>glueless = Yes, our HD lace units can be worn glueless.</b></p>
 <div class="field"><textarea id="a-faqs" style="min-height:160px" placeholder="keyword = answer">${esc(faqs.map(f=>f.q+' = '+f.a).join('\n'))}</textarea></div>
 <div class="note"><b>Phase 2 (later):</b> a true AI model through a secure backend (Supabase Edge Function + AI API key kept server-side), trained only on ML Hairline knowledge, with WhatsApp handoff. Never put an AI key in the website code.</div>
 <p id="a-msg" role="status"></p><button class="btn">Save assistant settings</button></form>`;
 $('#assist-settings').addEventListener('submit',async e=>{e.preventDefault();
  const list=$('#a-faqs').value.split('\n').map(x=>x.trim()).filter(Boolean).map(x=>{const i=x.indexOf('=');return i>0?{q:x.slice(0,i).trim().toLowerCase(),a:x.slice(i+1).trim()}:null}).filter(x=>x&&x.q&&x.a);
  const btn=e.target.querySelector('button');btn.disabled=true;
  try{const fresh=await SB.select('settings','select=*&id=eq.1');const fc=(fresh[0]||{}).content||{};
   await SB.update('settings','id=eq.1',{content:Object.assign({},fc,{ml_assistant:{on:$('#a-on').checked,greeting:$('#a-greeting').value.trim(),faqs:list}})});
   $('#a-msg').style.color='var(--green2)';$('#a-msg').textContent='Assistant settings saved — live on the store.';toast('ML Assistant saved');
  }catch(ex){$('#a-msg').style.color='var(--danger)';$('#a-msg').textContent='Could not save: '+ex.message}
  btn.disabled=false});
}

async function viewSettings(){
 let s={};try{const r=await SB.select('settings','select=*&id=eq.1');s=r[0]||{}}catch(e){toast(e.message)}
 const c=s.content||{},bank=c.bank||{},inst=c.inst||{},fees=(c.delivery||{}).fees||{},popup=s.popup||{};
 main().innerHTML=`<h1>Settings</h1><form id="settings-form" class="panel-card" style="max-width:860px">
 <h3>Store</h3><div class="form-grid">
 <div class="field"><label>WhatsApp number (234…)</label><input id="s-wa" value="${esc(s.whatsapp||'')}"></div>
 <div class="field"><label>Currency symbol</label><input id="s-cur" value="${esc(s.currency||'₦')}"></div></div>
 <div class="field"><label>Announcement banner (blank = hidden)</label><input id="s-banner" value="${esc(s.banner||'')}"></div>
 <h3>Bank transfer</h3><div class="form-grid">
 <div class="field"><label>Bank</label><input id="s-bank" value="${esc(bank.bank||'')}"></div>
 <div class="field"><label>Account name</label><input id="s-holder" value="${esc(bank.holder||'')}"></div>
 <div class="field"><label>Account number</label><input id="s-number" value="${esc(bank.number||'')}"></div></div>
 <h3>Pay Small Small</h3><div class="form-grid">
 <div class="field"><label>Instalments on</label><input id="s-inst-on" type="checkbox" ${inst.on?'checked':''} style="width:22px;height:22px"></div>
 <div class="field"><label>Minimum order (₦)</label><input id="s-inst-min" type="number" value="${esc(inst.min??10000)}"></div>
 <div class="field"><label>Minimum deposit (%)</label><input id="s-inst-dep" type="number" value="${esc(inst.dep??30)}"></div>
 <div class="field"><label>Max weekly payments</label><input id="s-inst-wk" type="number" value="${esc(inst.wk??8)}"></div>
 <div class="field"><label>Max monthly payments</label><input id="s-inst-mo" type="number" value="${esc(inst.mo??6)}"></div></div>
 <h3>Delivery fees (₦ by state)</h3><div class="form-grid">
 ${['Ogun','Lagos','Oyo','Ondo','Osun','Ekiti'].map(st=>`<div class="field"><label>${st}</label><input type="number" data-fee="${st}" value="${esc(fees[st]??'')}"></div>`).join('')}</div>
 <h3>Popup</h3><div class="form-grid">
 <div class="field"><label>Popup on</label><input id="s-pop-on" type="checkbox" ${popup.on?'checked':''} style="width:22px;height:22px"></div>
 <div class="field"><label>Popup title</label><input id="s-pop-title" value="${esc(popup.title||'')}"></div>
 <div class="field"><label>Popup text</label><input id="s-pop-text" value="${esc(popup.text||'')}"></div>
 <div class="field"><label>Promo code shown</label><input id="s-pop-code" value="${esc(popup.code||'')}"></div></div>
 <p id="s-err" style="color:var(--danger)"></p><button class="btn">Save settings</button></form>`;
 $('#settings-form').addEventListener('submit',async e=>{e.preventDefault();
  const newFees={};$$('[data-fee]').forEach(i=>{if(i.value!=='')newFees[i.dataset.fee]=+i.value});
  const content=Object.assign({},c,{bank:{bank:$('#s-bank').value.trim(),holder:$('#s-holder').value.trim(),number:$('#s-number').value.trim()},
   inst:{on:$('#s-inst-on').checked,min:+$('#s-inst-min').value||10000,dep:+$('#s-inst-dep').value||30,wk:+$('#s-inst-wk').value||8,mo:+$('#s-inst-mo').value||6},
   delivery:{fees:newFees}});
  try{await SB.update('settings','id=eq.1',{whatsapp:$('#s-wa').value.trim(),currency:$('#s-cur').value.trim()||'₦',banner:$('#s-banner').value.trim(),
   popup:{on:$('#s-pop-on').checked,title:$('#s-pop-title').value.trim(),text:$('#s-pop-text').value.trim(),code:$('#s-pop-code').value.trim(),delay:popup.delay||4},content});
   toast('Settings saved')}catch(ex){$('#s-err').textContent=ex.message}});
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot);else boot();
})();
