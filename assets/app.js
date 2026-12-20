'use strict';
const CFG=window.ML_CONFIG||{};const FB=CFG.fallback||{};
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const logoMark=(cls='')=>`<span class="ml-mark ${cls}" aria-hidden="true"><svg viewBox="0 0 64 64" fill="none"><path d="M8 48V16l14 18 14-18v32M44 48V16M44 32h12M56 48V16" stroke="currentColor" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round"/><circle cx="59" cy="48" r="3" fill="#1e7a4c"/></svg></span>`;
const logoHTML=(cls='')=>`<span class="ml-logo ${cls}">${logoMark()}<span class="ml-word">ML MARKETPLACE<em>.</em></span></span>`;
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
/* 3-currency display (NGN base; USD/GHS converted at live FX rate) */
const CUR={NGN:{sym:'₦',label:'₦ NGN'},USD:{sym:'$',label:'$ USD'},GHS:{sym:'GH₵',label:'GH₵ GHS'}};
let curCode=['NGN','USD','GHS'].includes(localStorage.getItem('ml_currency'))?localStorage.getItem('ml_currency'):'NGN';
let fxRates={NGN:1,USD:0.000719,GHS:0.008676},fxWhen='19 Dec 2026 (fallback rate)';
try{const f=JSON.parse(localStorage.getItem('ml_fx')||'null');if(f&&f.rates&&f.rates.USD&&f.rates.GHS){fxRates=f.rates;fxWhen=new Date(f.ts).toLocaleString('en-NG',{day:'numeric',month:'short',hour:'numeric',minute:'2-digit'})}}catch(e){}
const moneyNGN=n=>'₦'+Math.round(+n||0).toLocaleString('en-NG');
const money=n=>{const v=(+n||0)*(fxRates[curCode]||1);if(curCode==='NGN')return moneyNGN(n);
 return CUR[curCode].sym+v.toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2})};
const priceHTML=(price,was)=>{const sale=was>price&&price>0;return `<span class="price${sale?' sale-price':''}">${money(price)}</span>${sale?`<span class="was">${money(was)}</span>`:''}`};
const saleTag=(price,was)=>was>price&&price>0?`<span class="tag sale-tag">-${Math.round((1-price/was)*100)}%</span>`:'';
const reducedMotion=()=>window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
const currencySelectHTML=cls=>`<label class="cur-wrap ${cls||''}"><span class="sr-only">Currency</span><select class="cur-select" aria-label="Currency" onchange="ML.setCurrency(this.value)">${Object.keys(CUR).map(c=>`<option value="${c}" ${c===curCode?'selected':''}>${CUR[c].label}</option>`).join('')}</select></label>`;
async function fetchFX(){try{const r=await fetchT('https://open.er-api.com/v6/latest/NGN',{},6000);const d=await r.json();
 if(d&&d.rates&&d.rates.USD&&d.rates.GHS){fxRates={NGN:1,USD:d.rates.USD,GHS:d.rates.GHS};
  fxWhen=new Date().toLocaleString('en-NG',{day:'numeric',month:'short',hour:'numeric',minute:'2-digit'});
  try{localStorage.setItem('ml_fx',JSON.stringify({rates:fxRates,ts:Date.now()}))}catch(e){}
  const keep=preserveForm();renderChrome();if(document.body.dataset.page!=='admin')await renderPage();restoreForm(keep)}}catch(e){}}
function preserveForm(){const o={};$$('input[id],select[id],textarea[id]').forEach(el=>{o[el.id]=el.type==='checkbox'||el.type==='radio'?el.checked:el.value});return o}
function restoreForm(o){if(!o)return;Object.entries(o).forEach(([id,v])=>{const el=document.getElementById(id);if(!el)return;
 if(el.type==='checkbox'||el.type==='radio')el.checked=!!v;else if(v!==''&&v!=null)el.value=v})}

const eff=(p,s)=>{p=+p||0;s=+s||0;return s>0&&s<p?s:p};
let DB={products:FB.products||[],categories:FB.categories||[],hero_slides:FB.hero_slides||[],testimonials:FB.testimonials||[],posts:FB.posts||[],pages:FB.pages||[],transformations:FB.transformations||[],settings:FB.settings||{}};
let cart=[];try{cart=JSON.parse(localStorage.getItem('ml_cart')||'[]')}catch(e){}
let wish=[];try{wish=JSON.parse(localStorage.getItem('ml_wish')||'[]')}catch(e){}
const saveCart=()=>localStorage.setItem('ml_cart',JSON.stringify(cart));
const saveWish=()=>localStorage.setItem('ml_wish',JSON.stringify(wish));
const settings=()=>DB.settings||{};
const waNum=()=>String(settings().whatsapp||'2348109426005').replace(/\D/g,'');
const waLink=t=>`https://wa.me/${waNum()}?text=${encodeURIComponent(t)}`;
const content=()=>settings().content||{};
const instCfg=()=>{const i=content().inst||{};return{on:i.on!==false,min:+i.min||10000,dep:+i.dep||30,wk:+i.wk||8,mo:+i.mo||6}};
const deliveryFees=()=>(content().delivery||{}).fees||{Ogun:3000,Lagos:4000,Oyo:4000,Ondo:4700,Osun:4500,Ekiti:4700};
const bank=()=>content().bank||{};
function toast(m){let t=$('#toast');if(!t){t=document.createElement('div');t.id='toast';t.className='toast';t.setAttribute('role','status');document.body.appendChild(t)}t.textContent=m;t.classList.add('show');setTimeout(()=>t.classList.remove('show'),2600)}
/* Supabase REST + Auth (no CDN dependency) */
const fetchT=(url,opts,ms)=>{const c=new AbortController();const t=setTimeout(()=>c.abort(),ms||8000);
 return fetch(url,Object.assign({},opts||{},{signal:c.signal})).finally(()=>clearTimeout(t))
  .catch(e=>{if(e&&e.name==='AbortError')throw new Error('Connection timed out. Check your network and try again.');throw e})};
const SB={
 token(){try{const s=JSON.parse(localStorage.getItem('ml_session')||'null');return s&&s.access_token?s.access_token:null}catch(e){return null}},
 user(){try{const s=JSON.parse(localStorage.getItem('ml_session')||'null');return s?s.user:null}catch(e){return null}},
 headers(extra){return Object.assign({'apikey':CFG.supabaseKey,'Authorization':'Bearer '+(this.token()||CFG.supabaseKey),'Content-Type':'application/json'},extra||{})},
 async req(path,opts){const r=await fetchT(CFG.supabaseUrl+path,Object.assign({headers:this.headers(opts&&opts.headers)},opts||{}));const txt=await r.text();let data=null;try{data=txt?JSON.parse(txt):null}catch(e){data=txt}
  if(!r.ok){const msg=(data&&(data.message||data.msg||data.error_description||data.hint))||('Request failed ('+r.status+')');throw new Error(msg)}return data},
 select(table,q){return this.req('/rest/v1/'+table+'?'+(q||'select=*'))},
 insert(table,row){return this.req('/rest/v1/'+table,{method:'POST',headers:{'Prefer':'return=representation'},body:JSON.stringify(row)})},
 update(table,q,row){return this.req('/rest/v1/'+table+'?'+q,{method:'PATCH',headers:{'Prefer':'return=representation'},body:JSON.stringify(row)})},
 del(table,q){return this.req('/rest/v1/'+table+'?'+q,{method:'DELETE'})},
 rpc(fn,args){return this.req('/rest/v1/rpc/'+fn,{method:'POST',body:JSON.stringify(args||{})})},
 async auth(path,body){const r=await fetchT(CFG.supabaseUrl+'/auth/v1/'+path,{method:'POST',headers:{'apikey':CFG.supabaseKey,'Content-Type':'application/json'},body:JSON.stringify(body)});const d=await r.json().catch(()=>({}));
  if(!r.ok)throw new Error(d.msg||d.error_description||d.message||'Authentication failed');return d},
 async signIn(email,password){const d=await this.auth('token?grant_type=password',{email,password});localStorage.setItem('ml_session',JSON.stringify(d));return d},
 async signUp(email,password,name){const d=await this.auth('signup',{email,password,data:{full_name:name||''}});if(d.access_token)localStorage.setItem('ml_session',JSON.stringify(d));return d},
 async signOut(){try{await this.req('/auth/v1/logout',{method:'POST'})}catch(e){}localStorage.removeItem('ml_session')},
 async uploadProof(file){const u=this.user();const path=(u?u.id:'guest')+'/'+Date.now()+'-'+file.name.replace(/[^\w.\-]+/g,'_');
  const r=await fetchT(CFG.supabaseUrl+'/storage/v1/object/payment-proofs/'+path,{method:'POST',headers:{'apikey':CFG.supabaseKey,'Authorization':'Bearer '+(this.token()||CFG.supabaseKey),'Content-Type':file.type||'application/octet-stream','x-upsert':'true'},body:file},30000);
  if(!r.ok){const d=await r.json().catch(()=>({}));throw new Error(d.message||'Receipt upload failed')}return path}
};
window.ML={SB,esc,logoHTML,logoMark,money,moneyNGN,priceHTML,eff,toast,waLink,waNum,instCfg,deliveryFees,bank,content,settings,fetchT,get DB(){return DB},get currency(){return curCode},get fxRates(){return fxRates}};
ML.setCurrency=async c=>{if(!CUR[c])return;curCode=c;try{localStorage.setItem('ml_currency',c)}catch(e){}const keep=preserveForm();renderChrome();await renderPage();restoreForm(keep);toast('Prices now in '+c)};
async function loadData(){
 const tables=['products','categories','hero_slides','testimonials','posts','pages','transformations'];
 await Promise.all(tables.map(async t=>{try{const d=await SB.select(t,'select=*');if(Array.isArray(d)&&d.length)DB[t]=d}catch(e){}}));
 try{const s=await SB.select('settings','select=*&id=eq.1');if(s&&s[0])DB.settings=s[0]}catch(e){}
}
const prodById=id=>DB.products.find(p=>String(p.id)===String(id));
function variantList(p){const v=p.variants;if(v&&Array.isArray(v.list))return v.list;return[]}
function unitPrice(item){const p=prodById(item.id);if(!p)return 0;
 if(item.variant){const v=variantList(p).find(x=>Object.values(x.o||{}).join(' / ')===item.variant);if(v)return eff(v.price,v.sale)}
 return eff(p.price,p.sale_price)}
const cartCount=()=>cart.reduce((a,c)=>a+c.q,0);
const cartTotal=()=>cart.reduce((a,c)=>a+unitPrice(c)*c.q,0);
function addToCart(id,variant,q){const key=id+'|'+(variant||'');const ex=cart.find(c=>c.key===key);
 if(ex)ex.q+=(q||1);else cart.push({key,id,variant:variant||'',q:q||1});saveCart();renderChrome();toast('Added to cart');openDrawer()}
function toggleWish(id){const i=wish.indexOf(id);if(i>=0){wish.splice(i,1);toast('Removed from wishlist')}else{wish.push(id);toast('Saved to wishlist')}saveWish();renderChrome();if(document.body.dataset.page==='wishlist')renderPage();else if(document.body.dataset.page==='product')renderPage()}
function depositFor(total){const c=instCfg();return Math.ceil(total*c.dep/100/100)*100}
const SWATCH={brown:'#6b4226',chocolate:'#3b2314',paino:'linear-gradient(135deg,#2b1a12 50%,#c89b6d 50%)',piano:'linear-gradient(135deg,#2b1a12 50%,#c89b6d 50%)',black:'#171717',blonde:'#e3c07a',honey:'#c98a3d',burgundy:'#6d1f2c',red:'#a52a2a'};
function swatchHTML(p){const vars=variantList(p);if(vars.length<2)return'';
 return `<div class="swatches" role="group" aria-label="Colour options">${vars.map((v,i)=>{const label=Object.values(v.o||{}).join(' / ');const key=label.toLowerCase();
  return `<button type="button" class="swatch${i===0?' on':''}" title="${esc(label)}" aria-label="Colour ${esc(label)}" style="background:${SWATCH[key]||'#999'}" onclick="ML.swatch(this,${esc(JSON.stringify(String(p.id)))},${esc(JSON.stringify(label))})"></button>`}).join('')}</div>`}
function productCard(p){const vars=variantList(p);const v0=vars[0];
 const price=v0?eff(v0.price,v0.sale):eff(p.price,p.sale_price);
 const was=v0?(+v0.price||0):(+p.price||0);
 const img=(v0&&v0.image)||p.image_url||(Array.isArray(p.images)&&p.images[0])||'';
 const pid=esc(JSON.stringify(String(p.id)));
 return `<article class="card rv-item" data-pid="${esc(p.id)}"><div class="ph"><a href="product.html?id=${encodeURIComponent(p.id)}" aria-label="${esc(p.name)}"><span class="tag-slot">${saleTag(price,was)}</span><img loading="lazy" decoding="async" width="600" height="800" class="card-img" src="${esc(img)}" alt="${esc(p.name)}"></a><button type="button" class="wish-heart" aria-label="Save ${esc(p.name)} to wishlist" onclick="ML.wish(${pid})">${wish.includes(String(p.id))?'♥':'♡'}</button><button type="button" class="quick-view" onclick="ML.quickView(${pid})">Quick view</button></div>
 <div class="bd"><div class="mut small">${esc(p.category||'')}</div><h3><a href="product.html?id=${encodeURIComponent(p.id)}">${esc(p.name)}</a></h3>
 ${swatchHTML(p)}
 <div class="pricebox">${priceHTML(price,was)}</div>
 ${instCfg().on&&price>=instCfg().min?`<div class="inst-line">or pay small small from ${money(depositFor(price))} deposit</div>`:''}
 <div class="buy-row"><button class="btn sm add-btn" data-variant="${esc(v0?Object.values(v0.o||{}).join(' / '):'')}" onclick="ML.addCard(this,${pid})" ${p.in_stock===false?'disabled':''}>${p.in_stock===false?'Out of stock':'Add to cart'}</button></div></div></article>`}
ML.addCard=(btn,id)=>{if(btn.disabled||btn.classList.contains('added'))return;const old=btn.textContent;btn.classList.add('added');btn.textContent='✓ Added';
 setTimeout(()=>{btn.classList.remove('added');btn.textContent=old;addToCart(id,btn.dataset.variant||'',1)},reducedMotion()?0:420)};
ML.swatch=(btn,id,label)=>{const p=prodById(id);if(!p)return;const v=variantList(p).find(x=>Object.values(x.o||{}).join(' / ')===label);if(!v)return;
 const card=btn.closest('.card');card.querySelectorAll('.swatch').forEach(s=>s.classList.toggle('on',s===btn));
 const price=eff(v.price,v.sale),was=+v.price||0;
 card.querySelector('.pricebox').innerHTML=priceHTML(price,was);const ts=card.querySelector('.tag-slot');if(ts)ts.innerHTML=saleTag(price,was);
 if(v.image)card.querySelector('.card-img').src=v.image;
 const add=card.querySelector('.add-btn');if(add)add.dataset.variant=label;
 const inst=card.querySelector('.inst-line');if(inst)inst.textContent='or pay small small from '+money(depositFor(price))+' deposit'};
/* Quick view modal / mobile bottom sheet */
let qv={id:'',variant:'',qty:1};
ML.quickView=id=>{const p=prodById(id);if(!p)return;const vars=variantList(p);
 qv={id:String(id),variant:vars.length?Object.values(vars[0].o||{}).join(' / '):'',qty:1};
 let box=$('#qv-box');if(!box){box=document.createElement('div');box.id='qv-box';document.body.appendChild(box)}
 qvRender(p);box.classList.add('open');document.body.style.overflow='hidden';
 const c=box.querySelector('.qv-close');if(c)c.focus()};
function qvRender(p){const box=$('#qv-box');if(!box)return;const vars=variantList(p);
 const v=vars.find(x=>Object.values(x.o||{}).join(' / ')===qv.variant);
 const price=v?eff(v.price,v.sale):eff(p.price,p.sale_price),was=v?(+v.price||0):(+p.price||0);
 const img=(v&&v.image)||p.image_url||'';
 box.innerHTML=`<div class="scrim" onclick="ML.qvClose()"></div><div class="qv-sheet" role="dialog" aria-modal="true" aria-label="Quick view ${esc(p.name)}">
 <button class="icon-btn qv-close" aria-label="Close quick view" onclick="ML.qvClose()">✕</button>
 <div class="qv-grid"><div class="qv-img"><img decoding="async" width="800" height="1000" src="${esc(img)}" alt="${esc(p.name)}">${saleTag(price,was)}''}</div>
 <div class="qv-info"><div class="mut small">${esc(p.category||'')}</div><h2>${esc(p.name)}</h2>
 <div class="pricebox big">${priceHTML(price,was)}</div>
 ${instCfg().on&&price>=instCfg().min?`<div class="inst-line">or pay small small from ${money(depositFor(price))} deposit</div>`:''}
 ${vars.length?`<div class="swatches qv-sw">${vars.map(x=>{const label=Object.values(x.o||{}).join(' / ');
   return `<button type="button" class="swatch${label===qv.variant?' on':''}" title="${esc(label)}" aria-label="Colour ${esc(label)}" style="background:${SWATCH[label.toLowerCase()]||'#999'}" onclick="ML.qvVar(${esc(JSON.stringify(label))})"></button>`}).join('')}<span class="mut small">${esc(qv.variant)}</span></div>`:''}
 <div class="row" style="justify-content:flex-start;gap:14px;margin:14px 0"><b>Quantity</b>
 <span class="qty"><button aria-label="Decrease" onclick="ML.qvQty(-1)">−</button><span>${qv.qty}</span><button aria-label="Increase" onclick="ML.qvQty(1)">+</button></span></div>
 <div class="buy-row"><button class="btn" ${p.in_stock===false?'disabled':''} onclick="ML.qvAdd()">${p.in_stock===false?'Out of stock':'Add to cart'}</button>
 <button class="icon-btn" aria-label="Save to wishlist" onclick="ML.wish(${esc(JSON.stringify(String(p.id)))})">${wish.includes(String(p.id))?'♥':'♡'}</button></div>
 <p><a href="product.html?id=${encodeURIComponent(p.id)}" style="text-decoration:underline;font-weight:650">View full details →</a></p>
 </div></div></div>`}
ML.qvVar=label=>{qv.variant=label;qvRender(prodById(qv.id))};
ML.qvQty=d=>{qv.qty=Math.max(1,qv.qty+d);qvRender(prodById(qv.id))};
ML.qvAdd=()=>{ML.qvClose();addToCart(qv.id,qv.variant,qv.qty)};
ML.qvClose=()=>{const b=$('#qv-box');if(b){b.classList.remove('open');b.innerHTML=''}document.body.style.overflow=''};
document.addEventListener('keydown',e=>{if(e.key==='Escape'){ML.qvClose();ML.searchClose&&ML.searchClose()}});
ML.add=id=>addToCart(id,'',1);ML.wish=id=>toggleWish(String(id));

/* ---------- WoodMart entry: animated ML logo preloader (once per session, never admin) ---------- */
function mlPreloader(){
 try{
  if(document.body.dataset.page==='admin')return;
  if(sessionStorage.getItem('ml_preloaded'))return;
  sessionStorage.setItem('ml_preloaded','1');
  const reduced=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
  const d=document.createElement('div');d.id='ml-preloader';d.setAttribute('aria-hidden','true');
  d.innerHTML=`<div class="pre-logo"><svg viewBox="0 0 120 64" fill="none" aria-hidden="true"><path class="pre-stroke" d="M8 54 V12 L34 44 L60 12 V54" stroke="currentColor" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><path class="pre-stroke pre-stroke2" d="M74 54 V12 M74 33 H104 M104 54 V12" stroke="currentColor" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><circle class="pre-dot" cx="112" cy="54" r="4"/></svg><div class="pre-word">ML HAIRLINE<span>.</span></div><div class="pre-sub">Quality wigs · Affordable luxury</div></div>`;
  document.body.appendChild(d);
  const done=()=>{d.classList.add('done');setTimeout(()=>d.remove(),450)};
  setTimeout(done,reduced?250:1450);
  setTimeout(()=>{if(d.isConnected)d.remove()},1900); /* hard timeout: never blocks */
 }catch(e){}
}
/* ---------- WoodMart hero slider ---------- */
let heroTimer=null,heroIdx=0;
function heroGo(i){
 const slides=$$('.hero-slide'),bars=$$('.hero-bar');
 if(!slides.length)return;
 heroIdx=((i%slides.length)+slides.length)%slides.length;
 slides.forEach((el,k)=>{el.classList.toggle('on',k===heroIdx);el.setAttribute('aria-hidden',k===heroIdx?'false':'true')});
 bars.forEach((el,k)=>{el.classList.toggle('on',k===heroIdx);el.setAttribute('aria-current',k===heroIdx?'true':'false')});
 const prog=$('#hero-progress i');if(prog){prog.classList.remove('run');void prog.offsetWidth;if(!reducedMotion())prog.classList.add('run')}
}
ML.hero=(d)=>{heroGo(heroIdx+d);heroAuto()};
ML.heroTo=(i)=>{heroGo(i);heroAuto()};
function heroAuto(){
 clearInterval(heroTimer);
 const box=$('#hero-slider');if(!box||$$('.hero-slide').length<2)return;
 if(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 heroTimer=setInterval(()=>{if(!document.hidden)heroGo(heroIdx+1)},5200);
}
function initHero(){
 const box=$('#hero-slider');if(!box)return;
 heroIdx=0;heroGo(0);heroAuto();
 ['mouseenter','focusin','touchstart'].forEach(ev=>box.addEventListener(ev,()=>clearInterval(heroTimer),{passive:true}));
 ['mouseleave','focusout'].forEach(ev=>box.addEventListener(ev,heroAuto));
 let x0=null;
 box.addEventListener('touchstart',e=>{x0=e.touches[0].clientX},{passive:true});
 box.addEventListener('touchend',e=>{if(x0===null)return;const dx=e.changedTouches[0].clientX-x0;if(Math.abs(dx)>42)heroGo(heroIdx+(dx<0?1:-1));x0=null;heroAuto()},{passive:true});
}
ML.browse=()=>{const m=$('#browse-menu');if(m){const open=m.classList.toggle('open');const b=$('#browse-btn');if(b)b.setAttribute('aria-expanded',open?'true':'false')}};


/* ---------- ML Status (status/story circles, admin-updated) ----------
   Stored in settings.content.ml_statuses (existing settings JSON, no new
   table/SQL). Defaults seed from live categories/products/hero photos. */
function safeLink(u){u=String(u||'').trim();if(/^https:\/\//i.test(u))return u;if(/^[a-z0-9._\-]+\.html(\?[^#]*)?(#.*)?$/i.test(u))return u;return 'shop.html'}
function defaultStatuses(){
 const cats=DB.categories||[],prods=DB.products||[],hero=(DB.hero_slides||[]).find(h=>h&&h.image_url);
 const firstImg=(prods[0]||{}).image_url||(hero||{}).image_url||'';
 const list=[{id:'new-in',label:'New In',caption:'Fresh units just landed at ML Hairline. Tap to shop the latest hair.',image_url:firstImg,link:'shop.html',active:true,sort:1}];
 cats.slice(0,4).forEach((c,i)=>list.push({id:'cat-'+String(c.name||i).toLowerCase().replace(/[^a-z0-9]+/g,'-'),label:c.name,caption:'Shop the '+c.name+' collection — real photos, honest prices.',image_url:c.image_url||firstImg,link:'shop.html?cat='+encodeURIComponent(c.name),active:true,sort:i+2}));
 list.push({id:'pay-small-small',label:'Pay Small Small',caption:'Start with a deposit and finish at your pace. Approved customers, no interest added by ML Hairline.',image_url:(prods[1]||prods[0]||{}).image_url||firstImg,link:'pay-small-small.html',active:true,sort:99});
 return list;
}
function mlStatuses(){
 const raw=content().ml_statuses;
 const list=(Array.isArray(raw)&&raw.length?raw:defaultStatuses())
  .filter(x=>x&&x.active!==false&&x.label&&x.image_url)
  .map((x,i)=>({id:String(x.id||('status-'+i)),label:String(x.label),caption:String(x.caption||''),image_url:String(x.image_url),link:safeLink(x.link),sort:+x.sort||i+1}))
  .sort((a,b)=>a.sort-b.sort);
 return list;
}
function viewedStatuses(){try{return JSON.parse(localStorage.getItem('ml_status_viewed')||'[]')}catch(e){return[]}}
function statusRowHTML(){
 const list=mlStatuses();if(!list.length)return'';
 const viewed=viewedStatuses();
 return `<section class="ml-status" aria-label="ML Status updates"><div class="wrap"><div class="ml-status-row" role="list">
 ${list.map((x,i)=>`<button type="button" role="listitem" class="status-ring${viewed.includes(x.id)?' viewed':''}" data-status-id="${esc(x.id)}" onclick="ML.statusOpen(${i})" aria-label="View ML Status: ${esc(x.label)}"><span class="ring"><img loading="lazy" src="${esc(x.image_url)}" alt=""></span><span class="lbl">${esc(x.label)}</span></button>`).join('')}
 </div></div></section>`;
}
let statusState={list:[],idx:0,timer:null,started:0,elapsed:0,paused:false,lastFocus:null};
const STATUS_MS=5000;
function statusReduced(){return window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches}
function statusMarkViewed(id){
 const v=viewedStatuses();if(!v.includes(id)){v.push(id);try{localStorage.setItem('ml_status_viewed',JSON.stringify(v.slice(-60)))}catch(e){}}
 $$('.status-ring').forEach(el=>{if(el.dataset.statusId===id)el.classList.add('viewed')});
}
function statusRender(){
 const box=$('#ml-status-viewer');if(!box)return;
 const x=statusState.list[statusState.idx];if(!x)return statusClose();
 statusMarkViewed(x.id);
 box.innerHTML=`<div class="status-card" role="dialog" aria-modal="true" aria-label="ML Status: ${esc(x.label)}">
  <img src="${esc(x.image_url)}" alt="${esc(x.label)}">
  <div class="status-shade"></div>
  <div class="status-bars">${statusState.list.map((y,i)=>`<span class="status-bar"><i style="width:${i<statusState.idx?100:0}%" ${i===statusState.idx?'id="status-progress"':''}></i></span>`).join('')}</div>
  <div class="status-head"><img src="${esc(x.image_url)}" alt=""><div><b>ML HAIRLINE</b><small>${esc(x.label)}</small></div>
  <button type="button" class="status-close" aria-label="Close status" onclick="ML.statusClose()">✕</button></div>
  <button type="button" class="status-tap prev" aria-label="Previous status" onclick="ML.statusNav(-1)"></button>
  <button type="button" class="status-tap next" aria-label="Next status" onclick="ML.statusNav(1)"></button>
  <div class="status-cap"><h3>${esc(x.label)}</h3>${x.caption?`<p>${esc(x.caption)}</p>`:''}</div>
  <div class="status-cta"><a class="btn" href="${esc(x.link)}">Shop ${esc(x.label)}</a></div>
 </div>`;
 const close=box.querySelector('.status-close');if(close)close.focus();
 statusStartTimer();
}
function statusStartTimer(){
 clearInterval(statusState.timer);statusState.elapsed=0;statusState.paused=false;
 if(statusReduced()){const bar=$('#status-progress');if(bar)bar.style.width='100%';return}
 let last=Date.now();
 statusState.timer=setInterval(()=>{
  const now=Date.now();
  if(!statusState.paused&&!document.hidden)statusState.elapsed+=now-last;
  last=now;
  const bar=$('#status-progress');if(bar)bar.style.width=Math.min(100,statusState.elapsed/STATUS_MS*100)+'%';
  if(statusState.elapsed>=STATUS_MS)ML.statusNav(1);
 },50);
}
function statusClose(){
 clearInterval(statusState.timer);
 const box=$('#ml-status-viewer');if(box)box.remove();
 document.removeEventListener('keydown',statusKeys);
 document.body.style.overflow='';
 if(statusState.lastFocus&&statusState.lastFocus.focus)statusState.lastFocus.focus();
}
function statusKeys(e){
 if(e.key==='Escape')statusClose();
 else if(e.key==='ArrowRight')ML.statusNav(1);
 else if(e.key==='ArrowLeft')ML.statusNav(-1);
}
ML.statusOpen=i=>{
 statusState.list=mlStatuses();if(!statusState.list.length)return;
 statusState.idx=Math.max(0,Math.min(i,statusState.list.length-1));
 statusState.lastFocus=document.activeElement;
 let box=$('#ml-status-viewer');
 if(!box){box=document.createElement('div');box.id='ml-status-viewer';box.className='status-viewer';document.body.appendChild(box)}
 document.body.style.overflow='hidden';
 document.addEventListener('keydown',statusKeys);
 box.onpointerdown=e=>{if(!e.target.closest('a,button'))statusState.paused=true};
 box.onpointerup=box.onpointercancel=box.onpointerleave=()=>{statusState.paused=false};
 statusRender();
};
ML.statusNav=d=>{
 const n=statusState.idx+d;
 if(n<0){statusState.idx=0;statusRender();return}
 if(n>=statusState.list.length){statusClose();return}
 statusState.idx=n;statusRender();
};
ML.statusClose=statusClose;
window.ML.mlStatuses=mlStatuses;window.ML.defaultStatuses=defaultStatuses;

/* Header live search (desktop dropdown panel / mobile full-screen) */
ML.searchOpen=()=>{let box=$('#search-box');if(!box){box=document.createElement('div');box.id='search-box';document.body.appendChild(box)}
 box.innerHTML=`<div class="scrim" onclick="ML.searchClose()"></div><div class="search-sheet" role="dialog" aria-modal="true" aria-label="Search hair">
 <div class="search-head"><input id="ls-q" type="search" placeholder="Search hair, collections…" aria-label="Search products" autocomplete="off" enterkeyhint="search">
 <button class="icon-btn" aria-label="Close search" onclick="ML.searchClose()">✕</button></div>
 <div class="search-pop"><span class="mut small">Popular:</span>${['Bounce','Luxury','Braid','Affordable'].map(t=>`<button class="chip" onclick="ML.searchSet('${t}')">${t}</button>`).join('')}</div>
 <div id="ls-results" class="search-results"></div></div>`;
 box.classList.add('open');document.body.style.overflow='hidden';
 const inp=$('#ls-q');inp.addEventListener('input',()=>ML.searchDraw(inp.value));ML.searchDraw('');inp.focus()};
ML.searchSet=t=>{const i=$('#ls-q');if(i){i.value=t;ML.searchDraw(t);i.focus()}};
ML.searchDraw=q=>{const box=$('#ls-results');if(!box)return;q=String(q||'').trim().toLowerCase();
 const list=DB.products.filter(p=>!q||(p.name+' '+(p.category||'')+' '+(p.description||'')).toLowerCase().includes(q)).slice(0,8);
 box.innerHTML=list.length?list.map(p=>{const price=eff(p.price,p.sale_price),was=+p.price||0;
  return `<a class="search-item" href="product.html?id=${encodeURIComponent(p.id)}"><img loading="lazy" decoding="async" width="116" height="136" src="${esc(p.image_url||'')}" alt="">
  <span style="flex:1"><b>${esc(p.name)}</b><small class="mut">${esc(p.category||'')}</small></span>
  <span class="pricebox">${priceHTML(price,was)}</span></a>`}).join('')
  +`<p style="text-align:center"><a class="btn ghost sm" href="shop.html">View all hair</a></p>`
 :'<div class="empty"><p>No hair matches that search.</p></div>'};
ML.searchClose=()=>{const b=$('#search-box');if(b){b.classList.remove('open');b.innerHTML=''}document.body.style.overflow=''};
function renderChrome(){
 const page=document.body.dataset.page;if(page==='admin')return;
 const banner=settings().banner;
 const head=$('#site-head');if(head)head.innerHTML=`
 <div class="topbar"><div class="wrap topbar-in"><span class="top-left"><a href="${waLink('Hello ML Hairline, I need help choosing hair.')}" target="_blank" rel="noopener">WhatsApp 0810 942 6005</a></span><span class="top-mid">${esc(banner||'Quality wigs · Affordable luxury')}</span><span class="top-right">${currencySelectHTML()}<a href="track-order.html">Track order</a><a href="account.html">My account</a></span></div></div>
 <div class="wrap wm-head">
  <button class="icon-btn burger" aria-label="Open menu" onclick="document.getElementById('mainnav').classList.toggle('open')">☰</button>
  <nav class="wm-left" aria-label="Quick"><a href="shop.html">Shop</a><a href="collections.html">Collections</a><a href="pay-small-small.html">Pay Small Small</a></nav>
  <a class="logo wm-logo" href="index.html" aria-label="ML Hairline home">${logoHTML()}</a>
  <div class="nav-actions">
   <button class="icon-btn" aria-label="Search hair" onclick="ML.searchOpen()">⌕</button>
   <button class="icon-btn" aria-label="Toggle dark mode" onclick="ML.theme()">${document.documentElement.dataset.theme==='dark'?'☀':'☾'}</button>
   <a class="icon-btn" href="account.html" aria-label="My account">👤</a>
   <a class="icon-btn" href="wishlist.html" aria-label="Wishlist">♡${wish.length?`<span class="badge">${wish.length}</span>`:''}</a>
   <button class="icon-btn" aria-label="Open cart" onclick="ML.drawer()">🛍${cartCount()?`<span class="badge">${cartCount()}</span>`:''}</button>
  </div>
 </div>
 <div class="wm-navrow"><div class="wrap wm-nav-in">
  <div class="browse-wrap"><button id="browse-btn" class="browse-btn" aria-haspopup="true" aria-expanded="false" onclick="ML.browse()">☰ Browse Categories <span aria-hidden="true">▾</span></button>
  <div id="browse-menu" class="browse-menu mega" role="menu">
  <div class="mega-col"><h4>Collections</h4>${DB.categories.map(c=>`<a href="shop.html?cat=${encodeURIComponent(c.name)}">${esc(c.name)}</a>`).join('')}<a href="collections.html">All collections</a></div>
  <div class="mega-col"><h4>Shop</h4><a href="shop.html">All hair</a><a href="shop.html?sale=1">On sale</a><a href="pay-small-small.html">Pay Small Small</a><a href="wishlist.html">Wishlist</a><a href="track-order.html">Track order</a></div>
  <div class="mega-col"><h4>Help</h4><a href="faq.html">FAQ</a><a href="contact.html">Contact us</a><a href="journal.html">Hair Journal</a><a href="about.html">About ML Hairline</a></div>
  ${DB.products[0]?`<a class="mega-feat" href="product.html?id=${encodeURIComponent(DB.products[0].id)}"><img src="${esc(DB.products[0].image_url||'')}" alt="${esc(DB.products[0].name)}"><span><small>Featured</small><b>${esc(DB.products[0].name)}</b><span class="pricebox">${priceHTML(eff(DB.products[0].price,DB.products[0].sale_price),+DB.products[0].price||0)}</span></span></a>`:''}
  </div></div>
  <nav id="mainnav" aria-label="Main">
  <a href="index.html">Home</a><a href="shop.html">Shop</a><a href="collections.html">Collections</a>
  <span class="drawer-cats">${DB.categories.map(c=>`<a href="shop.html?cat=${encodeURIComponent(c.name)}">— ${esc(c.name)}</a>`).join('')}</span>
  <a href="pay-small-small.html">Pay Small Small</a><a href="journal.html">Hair Journal</a><a href="about.html">About</a><a href="contact.html">Contact</a>
  <span class="drawer-cur">Currency ${currencySelectHTML()}</span></nav>
  <span class="wm-nav-note">Pay small small available</span>
 </div></div>`;
 const foot=$('#site-foot');if(foot)foot.innerHTML=`<div class="wrap foot">
 <div class="foot-brand"><a class="logo" href="index.html">${logoHTML()}</a>
 <p class="mut">Quality wigs, affordable luxury. Order online or chat with us on WhatsApp — delivery across Nigeria and worldwide on request.</p>
 <p class="foot-contact"><a href="${waLink('Hello ML Hairline, I need help choosing hair.')}" target="_blank" rel="noopener">WhatsApp: 0810 942 6005</a><br>
 <a href="https://www.tiktok.com/@ml_hairline_" target="_blank" rel="noopener">TikTok: @ml_hairline_</a></p>
 <div class="foot-cur">${currencySelectHTML()}<small class="mut">Rate updated ${esc(fxWhen)}</small></div></div>
 <details class="foot-col" open><summary>Shop</summary><a href="shop.html">All hair</a><a href="collections.html">Collections</a>${DB.categories.map(c=>`<a href="shop.html?cat=${encodeURIComponent(c.name)}">${esc(c.name)}</a>`).join('')}<a href="pay-small-small.html">Pay Small Small</a><a href="wishlist.html">Wishlist</a></details>
 <details class="foot-col" open><summary>Help</summary><a href="track-order.html">Track my order</a><a href="faq.html">FAQ</a><a href="contact.html">Contact us</a><a href="account.html">My account</a><a href="journal.html">Hair Journal</a></details>
 <details class="foot-col" open><summary>Policies</summary><a href="policies.html#delivery">Delivery</a><a href="policies.html#returns">Returns</a><a href="policies.html#terms">Terms</a><a href="policies.html#privacy">Privacy</a></details>
 <div class="foot-news"><h3>Join the list</h3><p class="mut">New arrivals and offers, first.</p>
 <form id="nl-form"><input id="nl-email" type="email" inputmode="email" autocomplete="email" placeholder="Your email" aria-label="Email for newsletter"><button class="btn sm">Subscribe</button></form>
 <p class="mut small" id="nl-msg" role="status"></p>
 <p class="mut small">Bank transfer confirmed on WhatsApp. Card payment coming soon.</p></div></div>
 <div class="wrap foot-bar"><span>© ${new Date().getFullYear()} ML Hairline. Quality wigs · Affordable luxury.</span>
 <span class="mut">Prices shown in ${curCode}${curCode!=='NGN'?' · settled in NGN at checkout':''} · Rate updated ${esc(fxWhen)}</span></div>`;
 $$('.foot-col').forEach(d=>{if(window.innerWidth<=760)d.removeAttribute('open')});
 const nlf=$('#nl-form');if(nlf)nlf.addEventListener('submit',async e=>{e.preventDefault();const em=$('#nl-email').value.trim();const m=$('#nl-msg');
  if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em)){m.textContent='Please enter a valid email address.';return}
  try{await SB.insert('subscribers',{email:em});m.textContent='Subscribed — welcome to ML Hairline.';$('#nl-email').value=''}
  catch(ex){m.textContent=/duplicate|unique/i.test(ex.message)?'You are already subscribed.':'Sorry, we could not subscribe you right now.'}});
 let bn=$('#bottom-nav');if(!bn){bn=document.createElement('nav');bn.id='bottom-nav';bn.className='bottom-nav';bn.setAttribute('aria-label','Quick navigation');document.body.appendChild(bn)}
 bn.innerHTML=[['index.html','⌂','Home'],['shop.html','🛍','Shop'],['pay-small-small.html','◐','Pay Small'],['wishlist.html','♡','Wishlist'],['account.html','👤','Account']].map(x=>`<a class="${location.pathname.endsWith(x[0])||(x[0]==='index.html'&&/\/$/.test(location.pathname))?'on':''}" href="${x[0]}"><span>${x[1]}</span>${x[2]}</a>`).join('');
 let dr=$('#cart-drawer');if(!dr){dr=document.createElement('div');dr.id='cart-drawer';dr.className='drawer';document.body.appendChild(dr)}
 dr.innerHTML=`<div class="scrim" onclick="ML.drawer(false)"></div><aside class="panel" aria-label="Cart">
 <div class="row"><h2 style="margin:0">Your cart</h2><button class="icon-btn" aria-label="Close cart" onclick="ML.drawer(false)">✕</button></div>
 ${cart.length?cart.map((c,i)=>{const p=prodById(c.id);if(!p)return'';return `<div class="line-item"><img src="${esc(p.image_url||'')}" alt="">
 <div style="flex:1"><b>${esc(p.name)}</b>${c.variant?`<div class="mut small">${esc(c.variant)}</div>`:''}
 <div class="row"><span>${money(unitPrice(c))} × ${c.q}</span><b>${money(unitPrice(c)*c.q)}</b></div>
 <div class="qty"><button aria-label="Decrease quantity" onclick="ML.qty(${i},-1)">−</button><span>${c.q}</span><button aria-label="Increase quantity" onclick="ML.qty(${i},1)">+</button></div>
 <button class="btn ghost sm" onclick="ML.remove(${i})">Remove</button></div></div>`}).join('')
 +`<div class="totals"><div class="row grand"><span>Subtotal</span><span>${money(cartTotal())}</span></div><p class="mut small">Delivery is calculated at checkout by state. No hidden charges.</p></div>
 <a class="btn" style="width:100%" href="checkout.html">Checkout</a><p style="text-align:center"><a href="cart.html">View full cart</a></p>`
 :'<div class="empty"><p>Your cart is empty.</p><a class="btn" href="shop.html">Shop hair</a></div>'}</aside>`;
 if(!$('#wa-float')){const a=document.createElement('a');a.id='wa-float';a.className='wa-float';a.target='_blank';a.rel='noopener';a.setAttribute('aria-label','Chat on WhatsApp');a.title='Chat on WhatsApp';a.innerHTML='<svg viewBox="0 0 32 32" width="27" height="27" fill="currentColor" aria-hidden="true"><path d="M16 3C9.4 3 4 8.3 4 14.9c0 2.6.8 5 2.4 7L5 29l7.3-1.9c1.2.6 2.4.9 3.7.9 6.6 0 12-5.3 12-11.9S22.6 3 16 3zm5.9 16.9c-.2.6-1.2 1.2-1.7 1.2-.4.1-1 .1-1.6-.1-.4-.1-.8-.3-1.4-.5-2.5-1-4.1-3.6-4.2-3.8-.1-.2-1-1.4-1-2.6s.6-1.8.9-2.1c.2-.2.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.9 2.1c.1.2.1.4 0 .6l-.4.6-.4.5c-.1.1-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.2 1 2.1 1.4 2.4 1.5.3.1.5.1.6-.1l1-1.2c.2-.3.4-.2.7-.1l2.1 1c.3.2.5.3.6.4 0 .1 0 .7-.3 1.3z"/></svg>';document.body.appendChild(a)}
 $('#wa-float').href=waLink('Hello ML Hairline, I need help choosing hair.');
 if(assistantCfg().on!==false&&!$('#ml-assist-btn')){const b=document.createElement('button');b.id='ml-assist-btn';b.className='ml-assist-btn';b.type='button';b.setAttribute('aria-label','Open ML Assistant customer centre');b.title='ML Assistant';b.innerHTML=logoMark();b.onclick=()=>ML.assistantOpen();document.body.appendChild(b)}
 const ab=$('#ml-assist-btn');if(ab)ab.style.display=assistantCfg().on===false?'none':'flex';
 const pop=settings().popup||{};
 if(pop.on&&!sessionStorage.getItem('ml_popup')&&!$('#ml-popup')){
  const d=document.createElement('div');d.id='ml-popup';d.className='drawer open';
  d.innerHTML=`<div class="scrim"></div><div class="panel" style="right:auto;left:50%;top:50%;transform:translate(-50%,-50%);height:auto;border-radius:22px;width:min(420px,92vw)" role="dialog" aria-label="Announcement">
  <button class="icon-btn" style="float:right" aria-label="Close" onclick="sessionStorage.setItem('ml_popup','1');document.getElementById('ml-popup').remove()">✕</button>
  <h2>${esc(pop.title||'ML Hairline')}</h2><p class="mut">${esc(pop.text||'')}</p>
  ${pop.code?`<p>Use code <b>${esc(pop.code)}</b> at checkout.</p>`:''}
  <a class="btn" href="shop.html">Shop now</a></div>`;
  setTimeout(()=>document.body.appendChild(d),(+pop.delay||4)*1000);
 }
}
ML.theme=()=>{const d=document.documentElement.dataset.theme==='dark'?'light':'dark';document.documentElement.dataset.theme=d;localStorage.setItem('ml_theme',d);renderChrome()};
ML.drawer=(open=true)=>{const d=$('#cart-drawer');if(d)d.classList.toggle('open',open)};
function openDrawer(){renderChrome();ML.drawer(true)}
ML.qty=(i,d)=>{cart[i].q+=d;if(cart[i].q<1)cart.splice(i,1);saveCart();renderChrome();ML.drawer(true);if(['cart','checkout'].includes(document.body.dataset.page))renderPage()};
ML.remove=i=>{cart.splice(i,1);saveCart();renderChrome();ML.drawer(true);if(['cart','checkout'].includes(document.body.dataset.page))renderPage()};

/* ---------- ML Assistant customer centre (Phase 1 smart FAQ/recommendations) ---------- */
function assistantCfg(){return content().ml_assistant||{on:true,greeting:'Hello, welcome to ML Hairline. I can recommend a unit, explain Pay Small Small, delivery and prices — or connect you to our team on WhatsApp.',faqs:[]}}
let assistLog=[];
function assistProducts(list){return list.slice(0,3).map(p=>{const v=variantList(p)[0];const price=v?eff(v.price,v.sale):eff(p.price,p.sale_price),was=v?(+v.price||0):(+p.price||0);
 return `<div class="assist-prod"><img src="${esc((v&&v.image)||p.image_url||'')}" alt=""><span><b>${esc(p.name)}</b><small>${esc(p.category||'')}</small><span class="pricebox">${priceHTML(price,was)}</span></span><span class="assist-prod-actions"><a class="btn ghost sm" href="product.html?id=${encodeURIComponent(p.id)}">View</a><button class="btn sm" onclick="ML.add(${esc(JSON.stringify(String(p.id)))})">Add</button></span></div>`}).join('')}
function assistAnswer(qRaw){
 const q=String(qRaw||'').toLowerCase();const cfg=instCfg();const fees=deliveryFees();
 const custom=(assistantCfg().faqs||[]).find(f=>f&&f.q&&f.a&&q.includes(String(f.q).toLowerCase()));
 if(custom)return {text:custom.a};
 const budget=q.match(/(\d+(?:\.\d+)?)\s*k\b/)||q.match(/(?:budget|under|below|max|₦|n)\s*([\d,]{4,})/);
 if(budget||/recommend|suggest|which|choose|occasion|wedding|party|office|birthday/.test(q)){
  let max=budget?(budget[0].includes('k')?parseFloat(budget[1])*1000:parseInt(budget[1].replace(/,/g,''))):Infinity;
  let list=DB.products.filter(p=>eff(p.price,p.sale_price)<=max);
  if(/luxury/.test(q))list=list.filter(p=>/luxury/i.test(p.category||''));
  if(/affordable|cheap/.test(q))list=list.filter(p=>/affordable/i.test(p.category||''));
  if(/bounce/.test(q))list=list.filter(p=>/bounce/i.test((p.category||'')+' '+(p.description||'')));
  if(!list.length)list=[...DB.products].sort((a,b)=>eff(a.price,a.sale_price)-eff(b.price,b.sale_price));
  return {text:(max===Infinity?'Here are units customers love. Tell me your budget (for example “45k”) and I will narrow it down.':'Within '+moneyNGN(max)+', these are your best options:'),html:assistProducts(list)};
 }
 if(/pay small|instal|install|deposit|part payment/.test(q))return {text:`Pay Small Small: approved customers start from ${cfg.dep}% deposit on orders from ${money(cfg.min)}, then weekly up to ${cfg.wk} or monthly up to ${cfg.mo} payments. No interest added by ML Hairline. Your order is released after final verified payment.`,html:'<a class="btn sm" href="pay-small-small.html">See Pay Small Small</a> <a class="btn ghost sm" href="account.html">Request approval</a>'};
 if(/deliver|shipping|lagos|ogun|oyo|ondo|osun|ekiti|worldwide|outside/.test(q)){
  const st=Object.keys(fees).find(x=>q.includes(x.toLowerCase()));
  return {text:st?`Delivery to ${st} is ${money(fees[st])}, shown at checkout before you pay. Timing is confirmed on WhatsApp.`:`Delivery fees: ${Object.entries(fees).map(([k,v])=>k+' '+money(v)).join(' · ')}. Other states and worldwide are confirmed on WhatsApp before you pay.`};
 }
 if(/track|order status|where is my order/.test(q))return {text:'You can track with your tracking number and phone number.',html:'<a class="btn sm" href="track-order.html">Track my order</a>'};
 if(/price|cost|how much/.test(q))return {text:'Current units:',html:assistProducts(DB.products)};
 if(/human|agent|team|whatsapp|talk|call/.test(q))return {text:'Of course — our team can continue on WhatsApp with this conversation.',handoff:true};
 if(/care|wash|maintain|store/.test(q))return {text:'Keep your unit on a stand, detangle gently from ends to roots, wash with sulphate-free products, air-dry, and avoid heavy oils. Our Hair Journal has full guides.',html:'<a class="btn sm" href="journal.html">Hair care guides</a>'};
 if(/return|exchange|refund/.test(q))return {text:'Please read the returns policy, then message our team so we can help with your exact order.',html:'<a class="btn sm" href="policies.html#returns">Returns policy</a>',handoff:true};
 if(/hello|hi|hey|good/.test(q))return {text:assistantCfg().greeting||'Hello, welcome to ML Hairline. How can I help?'};
 return {text:'I can help with recommendations, prices, delivery, Pay Small Small and tracking. For anything else, our team on WhatsApp will take it from here.',handoff:true};
}
ML.assistantOpen=()=>{
 let box=$('#ml-assistant');if(!box){box=document.createElement('div');box.id='ml-assistant';document.body.appendChild(box)}
 const c=assistantCfg();
 box.innerHTML=`<div class="assist-scrim" onclick="ML.assistantClose()"></div><section class="assist-panel" role="dialog" aria-modal="true" aria-label="ML Assistant customer centre">
 <header class="assist-head">${logoMark()}<span><b>ML Assistant</b><small>Customer centre · replies instantly</small></span><button class="icon-btn" aria-label="Close assistant" onclick="ML.assistantClose()">✕</button></header>
 <div class="assist-body" id="assist-body"><div class="assist-msg bot">${esc(c.greeting||'Hello, welcome to ML Hairline. How can I help?')}</div></div>
 <div class="assist-chips">${['Recommend a wig','Prices','Pay Small Small','Delivery','Track order','Talk to human'].map(x=>`<button type="button" onclick="ML.assistantAsk(${esc(JSON.stringify(x))})">${x}</button>`).join('')}</div>
 <form class="assist-form" id="assist-form"><input id="assist-q" placeholder="Ask about hair, budget, delivery…" aria-label="Ask ML Assistant" autocomplete="off" enterkeyhint="send"><button class="btn sm">Send</button></form></section>`;
 box.classList.add('open');document.body.style.overflow='hidden';
 $('#assist-form').addEventListener('submit',e=>{e.preventDefault();const v=$('#assist-q').value.trim();if(v){$('#assist-q').value='';ML.assistantAsk(v)}});
 setTimeout(()=>{const i=$('#assist-q');if(i)i.focus()},60);
};
ML.assistantClose=()=>{const b=$('#ml-assistant');if(b){b.classList.remove('open');b.innerHTML=''}document.body.style.overflow=''};
ML.assistantAsk=q=>{
 const body=$('#assist-body');if(!body)return;
 assistLog.push('Customer: '+q);
 body.insertAdjacentHTML('beforeend',`<div class="assist-msg me">${esc(q)}</div><div class="assist-msg bot typing" id="assist-typing">ML Assistant is typing…</div>`);
 body.scrollTop=body.scrollHeight;
 setTimeout(()=>{const t=$('#assist-typing');if(t)t.remove();const a=assistAnswer(q);assistLog.push('ML Assistant: '+a.text);
  const wa=a.handoff?`<p><a class="btn wa sm" target="_blank" rel="noopener" href="${waLink('Hello ML Hairline team, I was chatting with ML Assistant.\n\n'+assistLog.slice(-6).join('\n'))}">Continue on WhatsApp</a></p>`:'';
  body.insertAdjacentHTML('beforeend',`<div class="assist-msg bot">${esc(a.text)}${a.html?'<div class="assist-extra">'+a.html+'</div>':''}${wa}</div>`);
  body.scrollTop=body.scrollHeight},reducedMotion()?30:550);
};
window.ML.assistantCfg=assistantCfg;window.ML.assistAnswer=assistAnswer;

/* ---------- Pages ---------- */
const app=()=>$('#app');
function stars(n){n=Math.round(+n||0);return '★★★★★'.slice(0,n)+'☆☆☆☆☆'.slice(0,5-n)}
function pageHome(){
 const slides=(DB.hero_slides||[]).filter(h=>h&&h.image_url);
 const featured=DB.products.slice(0,4);
 const heroSlides=slides.length?slides:[{kicker:'Quality wigs · Affordable luxury',title:'Styled to turn heads.',subtitle:'Real ML Hairline units, real photos, honest prices.',button_text:'Shop now',image_url:(featured[0]||{}).image_url||''}];
 app().innerHTML=`${statusRowHTML()}
 <section id="hero-slider" class="hero-slider" aria-roledescription="carousel" aria-label="ML Hairline highlights">
  ${heroSlides.map((h,i)=>`<div class="hero-slide${i===0?' on':''}" aria-hidden="${i===0?'false':'true'}">
   ${h.image_url?`<img decoding="async" width="1600" height="1000" src="${esc(h.image_url)}" alt="ML Hairline wig" ${i===0?'fetchpriority="high"':'loading="lazy"'}>`:''}
   <div class="wrap hero-content"><div class="hero-copy">
    <div class="eyebrow">${esc((h.kicker||'Quality wigs · Affordable luxury').trim())}</div>
    <h1>${esc((h.title||'Styled to turn heads.').trim())}</h1>
    ${h.subtitle?`<p class="lede">${esc(h.subtitle.replace(/pay small small[^.]*\.?/gi,'').trim())}</p>`:''}
    <div class="buy-row"><a class="btn" href="shop.html">${esc(h.button_text||'Shop now')}</a><a class="btn ghost" href="collections.html">Collections</a></div>
   </div></div></div>`).join('')}
  ${heroSlides.length>1?`<button class="hero-arrow prev" aria-label="Previous slide" onclick="ML.hero(-1)">‹</button>
  <button class="hero-arrow next" aria-label="Next slide" onclick="ML.hero(1)">›</button>
  <div class="hero-progress" id="hero-progress" aria-hidden="true"><i></i></div>
  <div class="hero-bars">${heroSlides.map((h,i)=>`<button class="hero-bar${i===0?' on':''}" aria-label="Go to slide ${i+1}" aria-current="${i===0?'true':'false'}" onclick="ML.heroTo(${i})"></button>`).join('')}</div>`:''}
 </section>
 <div class="ticker" aria-hidden="true"><div class="ticker-track">${Array(2).fill('<span>Quality Wigs</span><i>✦</i><span>Affordable Luxury</span><i>✦</i><span>Real Product Photos</span><i>✦</i><span>Nationwide Delivery</span><i>✦</i><span>Pay Small Small</span><i>✦</i>').join('')}</div></div>
 <div class="wrap">
 <div class="trust trust-row"><span>✓ Real product photos</span><span>✓ WhatsApp support</span><span>✓ Delivery by state, shown upfront</span><span>✓ Order tracking</span></div>
 <section class="block"><div class="sec-head"><div><div class="eyebrow">Collections</div><h2>Shop by collection</h2></div><a href="collections.html">View all →</a></div>
 <div class="grid c4 cat-panels">${DB.categories.slice(0,4).map(c=>`<a class="cat-tile" href="shop.html?cat=${encodeURIComponent(c.name)}"><span class="cat-img"><img loading="lazy" decoding="async" width="600" height="800" src="${esc(c.image_url||'')}" alt="${esc(c.name)} collection"></span><span class="cat-cap"><b>${esc(c.name)}</b><small>Shop now →</small></span></a>`).join('')}</div></section>
 <section class="block"><div class="sec-head"><div><div class="eyebrow">Best sellers</div><h2>Most loved units</h2></div><a href="shop.html">Shop all →</a></div>
 <div class="bs-tabs" role="tablist" aria-label="Best sellers by collection"><button type="button" class="bs-tab on" onclick="ML.bsTab('All',this)">All</button>${DB.categories.map(c=>`<button type="button" class="bs-tab" onclick="ML.bsTab(${esc(JSON.stringify(c.name))},this)">${esc(c.name)}</button>`).join('')}</div>
 <div class="grid c4" id="bs-grid">${featured.map(productCard).join('')}</div></section>
 <section class="block"><div class="strip"><div><div class="eyebrow">Pay Small Small</div><h2>Start with a deposit, finish at your pace</h2>
 <p class="mut">Approved customers can start from ${instCfg().dep}% deposit on orders from ${money(instCfg().min)}, then pay weekly (up to ${instCfg().wk}) or monthly (up to ${instCfg().mo}). Your order is released after your final payment is verified — no interest added by ML Hairline.</p>
 <a class="btn" href="pay-small-small.html">See how it works</a></div>
 <div class="panel-card"><h3>Example</h3>${(()=>{const p=featured[0];if(!p)return'';const t=eff(p.price,p.sale_price),d=depositFor(t);return `<p>${esc(p.name)} — <b>${money(t)}</b></p><div class="row"><span>Deposit today</span><b>${money(d)}</b></div><div class="row"><span>Then 4 weekly payments</span><b>${money(Math.ceil((t-d)/4))}</b></div><p class="mut small">Exact schedule with dates is shown at checkout before you agree.</p>`})()}</div></div></section>
 ${DB.testimonials.length?`<section class="block"><div class="sec-head"><div><div class="eyebrow">Customer reviews</div><h2>What our customers say</h2></div></div>
 <div class="testi-row" id="testi-row">${DB.testimonials.map(t=>`<div class="review"><div class="stars" aria-label="${esc(t.rating)} out of 5 stars">${stars(t.rating)}</div><p>“${esc(t.text)}”</p><b>${esc(t.name)}</b> <span class="mut">· ${esc(t.location||'')}</span></div>`).join('')}</div></section>`:''}
 ${DB.posts.length?`<section class="block"><div class="sec-head"><div><div class="eyebrow">Hair Journal</div><h2>Guides &amp; care tips</h2></div><a href="journal.html">Read all →</a></div>
 <div class="grid c3">${DB.posts.slice(0,3).map(postCard).join('')}</div></section>`:''}
 </div>`;
 initHero();
}
ML.bsTab=(cat,btn)=>{$$('.bs-tab').forEach(b=>b.classList.toggle('on',b===btn));
 const list=(cat==='All'?DB.products:DB.products.filter(p=>p.category===cat)).slice(0,4);
 const g=$('#bs-grid');if(!g)return;
 const draw=()=>{g.innerHTML=list.length?list.map(productCard).join(''):'<div class="empty" style="grid-column:1/-1"><p>No units in this collection yet.</p><a class="btn" href="shop.html">Shop all hair</a></div>';initMotion(g)};
 if(reducedMotion())draw();else{g.innerHTML='<div class="skel" aria-hidden="true"></div>'.repeat(4);setTimeout(draw,260)}};
function postCard(p){return `<article class="card journal-card rv-item"><a class="ph" href="journal.html#post-${esc(p.id)}"><img loading="lazy" decoding="async" width="600" height="750" src="${esc(p.image_url||'')}" alt=""></a><div class="bd"><h3><a href="journal.html#post-${esc(p.id)}">${esc(p.title)}</a></h3><a href="journal.html#post-${esc(p.id)}">Read guide →</a></div></article>`}
let shopState={q:'',cat:'All',sort:'featured',sale:false,stock:false};
function pageShop(){
 const params=new URLSearchParams(location.search);if(params.get('cat'))shopState.cat=params.get('cat');if(params.get('sale'))shopState.sale=true;
 app().innerHTML=`<div class="wrap"><div style="padding-top:34px"><div class="eyebrow">Shop</div><h1>Shop ML Hairline</h1>
 <p class="lede">Honest prices, every photo a real unit. Filter by collection or search by name.</p></div>
 <div class="toolbar"><div class="grow"><input type="search" id="sq" placeholder="Search hair…" aria-label="Search products" value="${esc(shopState.q)}"></div>
 <select id="ssort" aria-label="Sort products"><option value="featured">Featured</option><option value="low">Price: low to high</option><option value="high">Price: high to low</option><option value="name">Name A–Z</option></select>
 <label class="chip" style="display:inline-flex;align-items:center;gap:8px"><input type="checkbox" id="ssale" ${shopState.sale?'checked':''}> On sale</label>
 <label class="chip" style="display:inline-flex;align-items:center;gap:8px"><input type="checkbox" id="sstock" ${shopState.stock?'checked':''}> In stock</label></div>
 <div class="chips" role="group" aria-label="Collections">${['All',...DB.categories.map(c=>c.name)].map(c=>`<button class="chip ${shopState.cat===c?'on':''}" data-cat="${esc(c)}">${esc(c)}</button>`).join('')}</div>
 <p class="mut" id="scount" role="status"></p><div class="grid c4" id="sgrid"></div></div>`;
 $('#ssort').value=shopState.sort;
 const draw=()=>{let list=DB.products.filter(p=>(shopState.cat==='All'||p.category===shopState.cat)
   &&(!shopState.q||(p.name+' '+(p.description||'')+' '+(p.category||'')).toLowerCase().includes(shopState.q.toLowerCase()))
   &&(!shopState.sale||eff(p.price,p.sale_price)<(+p.price||0))
   &&(!shopState.stock||p.in_stock!==false));
  if(shopState.sort==='low')list.sort((a,b)=>eff(a.price,a.sale_price)-eff(b.price,b.sale_price));
  if(shopState.sort==='high')list.sort((a,b)=>eff(b.price,b.sale_price)-eff(a.price,a.sale_price));
  if(shopState.sort==='name')list.sort((a,b)=>a.name.localeCompare(b.name));
  $('#scount').textContent=list.length+' product'+(list.length===1?'':'s');
  $('#sgrid').innerHTML=list.length?list.map(productCard).join(''):`<div class="empty" style="grid-column:1/-1"><h3>No hair matches that search</h3><p>Try another name or collection, or ask us on WhatsApp — new stock arrives often.</p><a class="btn wa" target="_blank" rel="noopener" href="${waLink('Hello ML Hairline, I am looking for a specific wig.')}">Ask on WhatsApp</a></div>`};
 draw();initMotion($('#sgrid'));
 $('#sq').addEventListener('input',e=>{shopState.q=e.target.value;draw()});
 $('#ssort').addEventListener('change',e=>{shopState.sort=e.target.value;draw()});
 $('#ssale').addEventListener('change',e=>{shopState.sale=e.target.checked;draw()});
 $('#sstock').addEventListener('change',e=>{shopState.stock=e.target.checked;draw()});
 $$('[data-cat]').forEach(b=>b.addEventListener('click',()=>{shopState.cat=b.dataset.cat;$$('[data-cat]').forEach(x=>x.classList.toggle('on',x===b));draw()}));
}
function pageCollections(){
 app().innerHTML=`<div class="wrap"><div style="padding-top:34px"><div class="eyebrow">Collections</div><h1>Collections</h1></div>
 <div class="grid c4" style="padding:24px 0 10px">${DB.categories.map(c=>{const n=DB.products.filter(p=>p.category===c.name).length;
 return `<a class="cat-tile" href="shop.html?cat=${encodeURIComponent(c.name)}"><span class="cat-img"><img loading="lazy" decoding="async" width="600" height="800" src="${esc(c.image_url||'')}" alt="${esc(c.name)}"></span><span class="cat-cap"><b>${esc(c.name)}</b><small>${n?n+' unit'+(n===1?'':'s')+' · ':''}Shop now →</small></span></a>`}).join('')}</div>
 ${DB.categories.map(c=>{const list=DB.products.filter(p=>p.category===c.name);if(!list.length)return'';
 return `<section class="block"><div class="sec-head"><h2>${esc(c.name)}</h2><a href="shop.html?cat=${encodeURIComponent(c.name)}">View collection →</a></div><div class="grid c4">${list.map(productCard).join('')}</div></section>`}).join('')}</div>`;
}
let pdp={variant:'',qty:1,img:0};
function pageProduct(){
 const id=new URLSearchParams(location.search).get('id');const p=prodById(id)||DB.products[0];
 if(!p){app().innerHTML='<div class="wrap"><div class="empty">Product not found. <a href="shop.html">Back to shop</a></div></div>';return}
 const vars=variantList(p);const attrs=(p.variants&&p.variants.attrs)||[];
 if(vars.length&&!pdp.variant)pdp.variant=Object.values(vars[0].o||{}).join(' / ');
 const v=vars.find(x=>Object.values(x.o||{}).join(' / ')===pdp.variant);
 const price=v?eff(v.price,v.sale):eff(p.price,p.sale_price);
 const was=v?(+v.price||0):(+p.price||0);
 const imgs=[...new Set([v&&v.image,p.image_url,...(Array.isArray(p.images)?p.images:[])].filter(Boolean))];
 const main=imgs[Math.min(pdp.img,imgs.length-1)]||'';
 const related=DB.products.filter(x=>x.id!==p.id).slice(0,4);
 app().innerHTML=`<div class="wrap"><p class="mut small" style="padding-top:20px"><a href="index.html">Home</a> / <a href="shop.html">Shop</a> / ${esc(p.category||'')} / <b>${esc(p.name)}</b></p>
 <div class="pdp"><div class="gallery"><div class="main">${saleTag(price,was)}<img decoding="async" width="900" height="1200" src="${esc(main)}" alt="${esc(p.name)}"></div>
 <div class="thumbs">${imgs.map((im,i)=>`<button class="${i===pdp.img?'on':''}" aria-label="View photo ${i+1}" onclick="ML.pdpImg(${i})"><img src="${esc(im)}" alt=""></button>`).join('')}</div></div>
 <div><div class="mut">${esc(p.category||'')}</div><h1 style="font-size:clamp(2rem,4vw,3rem)">${esc(p.name)}</h1>
 <div class="pricebox big">${priceHTML(price,was)}
 <span class="pill" style="margin-left:10px">${p.in_stock===false?'Out of stock':'In stock'}</span></div>
 ${p.description?`<p class="lede">${esc(p.description)}</p>`:''}
 ${attrs.map(a=>`<div><b>${esc(a.name)}</b>${/colou?r/i.test(a.name)?`<div class="swatches pdp-sw">${(a.values||[]).map(val=>`<button type="button" class="swatch lg ${pdp.variant.includes(val)?'on':''}" title="${esc(val)}" aria-label="Colour ${esc(val)}" style="background:${SWATCH[String(val).toLowerCase()]||'#999'}" onclick="ML.pdpVar(${esc(JSON.stringify(val))})"></button>`).join('')}<span class="mut small">${esc(pdp.variant)}</span></div>`:`<div class="opt-row">${(a.values||[]).map(val=>`<button class="chip ${pdp.variant.includes(val)?'on':''}" onclick="ML.pdpVar(${esc(JSON.stringify(val))})">${esc(val)}</button>`).join('')}</div>`}</div>`).join('')}
 <div class="row" style="justify-content:flex-start;gap:16px"><b>Quantity</b>
 <span class="qty"><button aria-label="Decrease" onclick="ML.pdpQty(-1)">−</button><span>${pdp.qty}</span><button aria-label="Increase" onclick="ML.pdpQty(1)">+</button></span></div>
 <div class="buy-row"><button class="btn" ${p.in_stock===false?'disabled':''} onclick="ML.pdpAdd(false)">Add to cart</button>
 <button class="btn ghost" ${p.in_stock===false?'disabled':''} onclick="ML.pdpAdd(true)">Buy now</button>
 <button class="icon-btn" aria-label="Save to wishlist" onclick="ML.wish(${esc(JSON.stringify(String(p.id)))})">${wish.includes(String(p.id))?'♥':'♡'}</button></div>
 ${instCfg().on&&price>=instCfg().min?`<div class="note"><b>Pay Small Small:</b> start from <b>${money(depositFor(price))}</b> deposit today, then weekly or monthly. <a href="pay-small-small.html" style="text-decoration:underline">How it works</a> · <a href="account.html" style="text-decoration:underline">Request approval</a></div>`:''}
 <p><a class="btn wa" target="_blank" rel="noopener" href="${waLink('Hello ML Hairline, I have a question about '+p.name+' ('+money(price)+').')}">Ask about this unit on WhatsApp</a></p>
 <details open><summary>Delivery &amp; returns</summary><p class="mut">Delivery fees by state are shown at checkout before you pay (e.g. Ogun ${money(deliveryFees().Ogun||3000)}, Lagos ${money(deliveryFees().Lagos||4000)}). Other states and worldwide delivery are confirmed on WhatsApp. See our <a href="policies.html#returns" style="text-decoration:underline">returns policy</a>.</p></details>
 ${p.long_description?`<details><summary>Details</summary><p class="mut">${esc(p.long_description)}</p></details>`:''}
 <details><summary>Care tips</summary><p class="mut">Detangle gently from ends to roots, wash with sulphate-free shampoo, air-dry on a stand, and store away from direct sunlight. See the <a href="journal.html" style="text-decoration:underline">Hair Journal</a> for full guides.</p></details>
 </div></div>
 <div class="sticky-atc"><div class="sticky-atc-in"><div><b>${esc(p.name)}</b><div class="pricebox">${priceHTML(price,was)}</div></div><button class="btn" ${p.in_stock===false?'disabled':''} onclick="ML.pdpAdd(false)">${p.in_stock===false?'Out of stock':'Add to cart'}</button></div></div>
 <section class="block"><h2>You may also like</h2><div class="grid c4">${related.map(productCard).join('')}</div></section></div>`;
 ML._pdp=p;
}
ML.pdpImg=i=>{pdp.img=i;pageProduct()};
ML.pdpVar=val=>{const p=ML._pdp;const v=variantList(p).find(x=>Object.values(x.o||{}).includes(val));if(v){pdp.variant=Object.values(v.o||{}).join(' / ');pdp.img=0}pageProduct()};
ML.pdpQty=d=>{pdp.qty=Math.max(1,pdp.qty+d);pageProduct()};
ML.pdpAdd=now=>{addToCart(String(ML._pdp.id),pdp.variant,pdp.qty);if(now)location.href='checkout.html'};
function cartRows(editable){return cart.map((c,i)=>{const p=prodById(c.id);if(!p)return'';
 return `<div class="line-item"><img src="${esc(p.image_url||'')}" alt=""><div style="flex:1"><b>${esc(p.name)}</b>${c.variant?`<div class="mut small">${esc(c.variant)}</div>`:''}
 <div class="row"><span>${money(unitPrice(c))} × ${c.q}</span><b>${money(unitPrice(c)*c.q)}</b></div>
 ${editable?`<div class="qty"><button aria-label="Decrease" onclick="ML.qty(${i},-1)">−</button><span>${c.q}</span><button aria-label="Increase" onclick="ML.qty(${i},1)">+</button></div> <button class="btn ghost sm" onclick="ML.remove(${i})">Remove</button>`:''}
 </div></div>`}).join('')}
function pageCart(){
 app().innerHTML=`<div class="wrap"><div style="padding-top:34px"><h1>Your cart</h1></div>
 ${cart.length?`<div class="two-col"><div class="panel-card">${cartRows(true)}</div>
 <div class="panel-card"><h3>Order summary</h3><div class="totals"><div class="row"><span>Subtotal</span><b>${money(cartTotal())}</b></div>
 <div class="row"><span>Delivery</span><span class="mut">Calculated at checkout</span></div>
 <div class="row grand"><span>Total before delivery</span><span>${money(cartTotal())}</span></div></div>
 <a class="btn" style="width:100%" href="checkout.html">Checkout</a>
 <p class="mut small">Or pay small small at checkout if your account is approved.</p></div></div>`
 :'<div class="empty"><h3>Your cart is empty</h3><a class="btn" href="shop.html">Shop hair</a></div>'}</div>`;
}
function pageWishlist(){
 const list=DB.products.filter(p=>wish.includes(String(p.id)));
 app().innerHTML=`<div class="wrap"><div style="padding-top:34px"><h1>Wishlist</h1></div>
 ${list.length?`<div class="grid c4" style="padding:20px 0">${list.map(productCard).join('')}</div>`
 :'<div class="empty"><h3>Nothing saved yet</h3><p>Tap the heart on any unit to save it here.</p><a class="btn" href="shop.html">Shop hair</a></div>'}</div>`;
}
/* ---------- Checkout & installments ---------- */
function schedule(total,deposit,freq,count){
 const rem=total-deposit,base=Math.floor(rem/count),rows=[{seq:0,due:new Date(),amount:deposit}];
 for(let i=1;i<=count;i++){const d=new Date();if(freq==='weekly')d.setDate(d.getDate()+7*i);else d.setMonth(d.getMonth()+i);
  rows.push({seq:i,due:d,amount:i===count?rem-base*(count-1):base})}
 return rows;
}
ML.schedule=schedule;
const fmtDate=d=>new Date(d).toLocaleDateString('en-NG',{day:'numeric',month:'short',year:'numeric'});
let co={state:'Ogun',method:'full',freq:'weekly',count:4,deposit:0,promo:null,profile:null,checked:false};
async function loadProfile(){const u=SB.user();if(!u){co.profile=null;return null}
 try{const r=await SB.select('profiles','select=*&id=eq.'+u.id);co.profile=(r&&r[0])||null}catch(e){co.profile=null}return co.profile}
function deliveryFee(){const f=deliveryFees();return Object.prototype.hasOwnProperty.call(f,co.state)?+f[co.state]:null}
function grandTotal(){const d=deliveryFee();return cartTotal()+(d||0)-(co.promo?promoDiscount():0)}
function promoDiscount(){if(!co.promo)return 0;const t=cartTotal();
 return co.promo.type==='percent'?Math.round(t*(+co.promo.value||0)/100):Math.min(t,+co.promo.value||0)}
async function pageCheckout(){
 if(!cart.length){app().innerHTML='<div class="wrap"><div class="empty" style="margin-top:40px"><h3>Your cart is empty</h3><a class="btn" href="shop.html">Shop hair</a></div></div>';return}
 if(!co.checked){co.checked=true;await loadProfile()}
 const fees=deliveryFees();const states=[...Object.keys(fees),'Other state in Nigeria','Outside Nigeria'];
 const total=grandTotal();const cfg=instCfg();
 if(!co.deposit||co.deposit<depositFor(total)||co.deposit>=total)co.deposit=depositFor(total);
 const user=SB.user();const approved=!!(co.profile&&co.profile.instalment_ok);
 const eligible=cfg.on&&user&&approved&&deliveryFee()!==null&&total>=cfg.min;
 if(co.method==='inst'&&!eligible)co.method='full';
 const rows=schedule(total,co.deposit,co.freq,co.count);
 app().innerHTML=`<div class="wrap checkout-wrap"><div class="co-head"><div><div class="eyebrow">Secure checkout</div><h1>Checkout</h1><p class="lede">Guest checkout — no account needed to pay in full. ${user?'You are signed in.':'<a href="account.html" style="text-decoration:underline;font-weight:650">Sign in</a> for faster checkout and Pay Small Small.'}</p></div><span class="co-secure">🔒 Totals shown before you confirm</span></div>
 <ol class="co-steps" aria-label="Checkout steps"><li class="done"><span>✓</span>Cart</li><li class="on"><span>2</span>Details</li><li><span>3</span>Payment</li><li><span>4</span>Done</li></ol>
 <details class="co-summary-mobile"><summary>Order summary <b>${money(total)}</b></summary>${cartRows(false)}<div class="totals"><div class="row"><span>Subtotal</span><b>${money(cartTotal())}</b></div><div class="row"><span>Delivery</span><b>${deliveryFee()===null?'Confirmed on WhatsApp':money(deliveryFee())}</b></div><div class="row grand"><span>Total</span><span>${money(total)}</span></div></div></details>
 <div class="two-col co-grid"><form id="co-form" novalidate>
 <div class="panel-card co-card"><h3><span class="co-num">1</span> Contact & delivery details</h3>
 <div class="field"><label for="cn">Full name</label><input id="cn" autocomplete="name" required value="${esc((co.profile&&co.profile.full_name)||'')}"></div>
 <div class="field"><label for="cp">Phone / WhatsApp number</label><input id="cp" type="tel" inputmode="tel" autocomplete="tel" required value="${esc((co.profile&&co.profile.phone)||'')}"></div>
 <div class="form-grid"><div class="field"><label for="cs">State</label><select id="cs">${states.map(s=>`<option ${s===co.state?'selected':''}>${esc(s)}</option>`).join('')}</select></div>
 <div class="field"><label for="cci">City / town</label><input id="cci" autocomplete="address-level2" required></div></div>
 <div class="field"><label for="ca">Delivery address</label><textarea id="ca" autocomplete="street-address" required></textarea></div>
 <div class="field"><label for="cno">Note (optional)</label><input id="cno" placeholder="Anything we should know?"></div></div>
 <div class="panel-card co-card" style="margin-top:20px"><h3><span class="co-num">2</span> Delivery method</h3>
 <label class="radio-card on"><input type="radio" name="dm" checked><span><b>Standard delivery to ${esc(co.state)}</b><br><span class="mut">${deliveryFee()===null?'Fee and timing confirmed on WhatsApp before you pay.':'Delivery fee '+money(deliveryFee())+' — shown in your total. Timing confirmed on WhatsApp.'}</span></span><b style="margin-left:auto">${deliveryFee()===null?'TBC':money(deliveryFee())}</b></label>
 <p class="mut small">Worldwide delivery available on request — confirmed on WhatsApp.</p></div>
 <div class="panel-card co-card" style="margin-top:20px"><h3><span class="co-num">3</span> Payment method</h3>
 <label class="radio-card ${co.method==='full'?'on':''}"><input type="radio" name="pm" value="full" ${co.method==='full'?'checked':''}>
 <span><b>Pay in full</b><br><span class="mut">Confirm on WhatsApp, then pay by bank transfer. Card payment (Paystack) is coming soon — we will never ask for card details on WhatsApp.</span></span></label>
 <label class="radio-card ${co.method==='inst'?'on':''}"><input type="radio" name="pm" value="inst" ${co.method==='inst'?'checked':''} ${eligible?'':'disabled'}>
 <span><b>Pay Small Small (instalments)</b><br><span class="mut">${eligible?`Deposit from ${money(depositFor(total))} today. Order released after final verified payment.`
 :!user?'Sign in and get approved first — <a href="account.html" style="text-decoration:underline">create an account</a>.'
 :!approved?'Available to approved customers. <a href="account.html" style="text-decoration:underline">Request approval in your account</a>.'
 :deliveryFee()===null?'Available for states with a listed delivery fee; other locations are confirmed on WhatsApp first.'
 :'Available on orders from '+money(cfg.min)+'.'}</span></span></label>
 <label class="radio-card disabled"><input type="radio" name="pm" value="card" disabled><span><b>Card payment</b> <span class="pill warn">Coming soon</span><br><span class="mut">Paystack card checkout is being set up. We will never ask for card details on WhatsApp.</span></span></label>
 <div id="inst-box">${co.method==='inst'?`
  <div class="form-grid"><div class="field"><label for="ifreq">Pay</label><select id="ifreq"><option value="weekly" ${co.freq==='weekly'?'selected':''}>Weekly</option><option value="monthly" ${co.freq==='monthly'?'selected':''}>Monthly</option></select></div>
  <div class="field"><label for="icount">Payments after deposit</label><select id="icount">${Array.from({length:co.freq==='weekly'?cfg.wk:cfg.mo},(_,i)=>`<option value="${i+1}" ${i+1===co.count?'selected':''}>${i+1}</option>`).join('')}</select></div></div>
  <div class="field"><label for="idep">Deposit today: <b id="idep-label">${money(co.deposit)}</b> <span class="mut">(minimum ${money(depositFor(total))})</span></label>
  <input type="range" id="idep" min="${depositFor(total)}" max="${Math.max(depositFor(total),total-1000)}" step="100" value="${co.deposit}"></div>
  <div class="table-wrap"><table aria-label="Payment schedule"><thead><tr><th>Payment</th><th>Due date</th><th style="text-align:right">Amount</th></tr></thead>
  <tbody>${rows.map(r=>`<tr><td>${r.seq===0?'Deposit (today)':'Payment '+r.seq}</td><td>${fmtDate(r.due)}</td><td style="text-align:right"><b>${money(r.amount)}</b></td></tr>`).join('')}
  <tr><td colspan="2"><b>Total</b></td><td style="text-align:right"><b>${money(rows.reduce((a,r)=>a+r.amount,0))}</b></td></tr></tbody></table></div>
  <label class="radio-card" style="margin-top:14px"><input type="checkbox" id="iagree"><span>I agree: my order is released after my final payment is verified. If I miss payments, ML Hairline may cancel the plan under the terms in <a href="policies.html#terms" style="text-decoration:underline">Terms</a>.</span></label>`
 :''}</div>
 <p class="mut" id="co-err" role="alert" style="color:var(--danger)"></p>
 <button class="btn wa" style="width:100%" type="submit" id="co-btn">${co.method==='inst'?'Start my plan':'Place order on WhatsApp'}</button>
 </div></form>
 <aside class="panel-card co-summary"><h3>Order summary</h3>${curCode!=='NGN'?`<p class="note">Prices shown in ${curCode} at today's rate. Payment is settled in NGN (${moneyNGN(grandTotal())}) by bank transfer — USD/GHS payment coming soon.</p>`:''}${cartRows(false)}
 <div class="field" style="margin-top:16px"><label for="promo">Promo code</label><div style="display:flex;gap:8px"><input id="promo" placeholder="Code" autocomplete="off" autocapitalize="characters"><button type="button" class="btn ghost sm" id="promo-btn">Apply</button></div>
 ${co.promo?`<p class="inst-line">Promo ${esc(co.promo.code)} applied: −${money(promoDiscount())}</p>`:''}</div>
 <div class="totals"><div class="row"><span>Subtotal</span><b>${money(cartTotal())}</b></div>
 ${co.promo?`<div class="row"><span>Promo</span><b>−${money(promoDiscount())}</b></div>`:''}
 <div class="row"><span>Delivery (${esc(co.state)})</span><b>${deliveryFee()===null?'Confirmed on WhatsApp':deliveryFee()===0?'Free':money(deliveryFee())}</b></div>
 <div class="row grand"><span>Total${deliveryFee()===null?' + delivery':''}</span><span>${money(total)}</span></div></div>
 ${bank().bank?`<div class="note"><b>Bank transfer</b><br>${esc(bank().bank)} · ${esc(bank().holder||'')}${bank().number?'<br><b style="font-size:1.1rem;letter-spacing:.04em">'+esc(bank().number)+'</b>':'<br><span class="mut">Account number confirmed on WhatsApp.</span>'}</div>`:''}
 <p class="mut small co-trust">✓ Real product photos · ✓ WhatsApp support · ✓ Track your order</p></aside></div>
 <div class="co-sticky"><span><small>Total${deliveryFee()===null?' + delivery':''}</small><b>${money(total)}</b></span><button class="btn" type="submit" form="co-form">${co.method==='inst'?'Start my plan':'Place order'}</button></div></div>`;
 $('#cs').addEventListener('change',e=>{co.state=e.target.value;pageCheckout()});
 $$('input[name=pm]').forEach(r=>r.addEventListener('change',()=>{co.method=r.value;pageCheckout()}));
 const f=$('#ifreq');if(f)f.addEventListener('change',()=>{co.freq=f.value;co.count=Math.min(co.count,co.freq==='weekly'?cfg.wk:cfg.mo);pageCheckout()});
 const c=$('#icount');if(c)c.addEventListener('change',()=>{co.count=+c.value;pageCheckout()});
 const dep=$('#idep');if(dep)dep.addEventListener('input',()=>{co.deposit=+dep.value;$('#idep-label').textContent=money(co.deposit)});
 if(dep)dep.addEventListener('change',()=>pageCheckout());
 $('#promo-btn').addEventListener('click',async()=>{const code=$('#promo').value.trim().toUpperCase();if(!code)return;
  try{const r=await SB.rpc('check_promo',{p_code:code});if(r&&r.length){co.promo={code,type:r[0].type,value:r[0].value};toast('Promo applied')}else{co.promo=null;toast('Invalid or expired promo code')}}catch(e){toast('Promo check unavailable right now')}pageCheckout()});
 $('#co-form').addEventListener('submit',submitOrder);
}
async function submitOrder(e){
 e.preventDefault();const err=$('#co-err');err.textContent='';
 const n=$('#cn').value.trim(),ph=$('#cp').value.trim(),ci=$('#cci').value.trim(),a=$('#ca').value.trim(),no=$('#cno').value.trim();
 if(!n||!ph||!ci||!a){err.textContent='Please fill in your name, phone, city and address.';const bad=[['cn',n],['cp',ph],['cci',ci],['ca',a]].find(x=>!x[1]);if(bad){const el=document.getElementById(bad[0]);el.setAttribute('aria-invalid','true');el.focus();el.scrollIntoView({block:'center',behavior:'smooth'})}return}
 if(ph.replace(/\D/g,'').length<10){err.textContent='Please enter a valid phone / WhatsApp number.';return}
 const total=grandTotal(),d=deliveryFee(),inst=co.method==='inst';
 if(inst&&!$('#iagree').checked){err.textContent='Please tick the agreement box to start your plan.';return}
 const btn=$('#co-btn');btn.disabled=true;btn.textContent='Placing order…';
 const items=cart.map(c=>{const p=prodById(c.id);return{name:p.name,opt:c.variant,qty:c.q,price:unitPrice(c)}});
 let msg=`Hello ML Hairline! I would like to place an order:\n\n`+items.map((it,i)=>`${i+1}. ${it.name}${it.opt?' ('+it.opt+')':''} x${it.qty} – ${money(it.price*it.qty)}`).join('\n')
  +`\n\nSubtotal: ${money(cartTotal())}`+(co.promo?`\nPromo ${co.promo.code}: −${money(promoDiscount())}`:'')
  +`\nDelivery: ${d===null?'To be confirmed on WhatsApp':money(d)}\nTotal: ${money(total)}${curCode!=='NGN'?' ('+curCode+' · NGN equivalent '+moneyNGN(total)+', settled in NGN)':''}${d===null?' (plus delivery)':''}`
  +`\n\nName: ${n}\nPhone: ${ph}\nState: ${co.state}\nCity: ${ci}\nAddress: ${a}`+(no?`\nNote: ${no}`:'');
 if(inst){const rows=schedule(total,co.deposit,co.freq,co.count);
  msg+=`\n\nPAY SMALL SMALL PLAN (${co.freq})\nDeposit today: ${money(co.deposit)}\n`+rows.slice(1).map(r=>`${fmtDate(r.due)}: ${money(r.amount)}`).join('\n')+`\nOrder released after full payment.`}
 const addr=`${a}, ${ci}, ${co.state}`;
 let code='',oid='';
 try{
  if(inst){const r=await SB.rpc('place_instalment_order',{p_name:n,p_phone:ph,p_address:addr,p_items:items,p_total:total,p_message:msg+'\n\nTracking number: {code}',p_freq:co.freq,p_count:co.count,p_deposit:co.deposit});
   code=String((r&&r.code)||'');oid=(r&&r.order_id)||'';if(!code)throw new Error('We could not start your plan. Please try again or message us on WhatsApp.')}
  else{try{const r=await SB.rpc('place_order',{p_name:n,p_phone:ph,p_address:addr,p_items:items,p_total:total,p_message:msg+'\n\nTracking number: {code}'});
    code=typeof r==='string'?r:String((r&&r.code)||'')}catch(e2){}
   if(!code){try{await SB.insert('orders',{customer_name:n,phone:ph,address:addr,items,total,message:msg})}catch(e3){}}}
 }catch(ex){err.textContent=ex.message;btn.disabled=false;btn.textContent=inst?'Start my plan':'Place order on WhatsApp';return}
 const full=code?msg+'\n\nTracking number: '+code:msg;
 cart=[];saveCart();renderChrome();
 app().innerHTML=`<div class="wrap"><div class="empty" style="margin:50px auto;max-width:640px;color:var(--text)">
 <h2>${inst?'Your plan is ready 🎉':'Order received 🎉'}</h2>
 ${code?`<p>Your tracking number is</p><p style="font-size:1.7rem;font-weight:800;letter-spacing:.05em">${esc(code)}</p><p class="mut">Save it — you can follow your order any time.</p>`:''}
 ${inst?`<p>Pay your deposit of <b>${money(co.deposit)}</b> by bank transfer, then upload your receipt in your account so we can verify it.</p>
 ${bank().bank?`<div class="note" style="text-align:left"><b>${esc(bank().bank)}</b> · ${esc(bank().holder||'')}${bank().number?'<br><b style="font-size:1.15rem">'+esc(bank().number)+'</b>':''}</div>`:''}
 <p><a class="btn" href="account.html">Go to my account</a></p>`
 :`<p>Tap below to confirm your order on WhatsApp. We confirm availability and delivery before you pay.</p>`}
 <p><a class="btn wa" target="_blank" rel="noopener" href="${waLink(full)}">Open WhatsApp</a></p>
 <p><a href="shop.html">Continue shopping</a>${code?' · <a href="track-order.html">Track my order</a>':''}</p></div></div>`;
 window.scrollTo(0,0);
}
/* ---------- Pay Small Small, account, misc pages ---------- */
let calc={price:65000,freq:'weekly',count:4};
function pagePaySmall(){
 const cfg=instCfg();const dep=depositFor(calc.price);const rows=schedule(calc.price,dep,calc.freq,calc.count);
 app().innerHTML=`<div class="wrap"><div style="padding-top:34px"><div class="eyebrow">Instalments</div><h1>Pay Small Small</h1>
 <p class="lede">Spread the cost of your unit with no interest added by ML Hairline. Your order is released after your final payment is verified.</p></div>
 <div class="steps" style="margin:26px 0">
 <div class="step"><b class="num">1</b><h3>Create account &amp; get approved</h3><p class="mut">Plans are for approved customers so we can reserve your unit with confidence.</p><a class="btn sm" href="account.html">Create account</a></div>
 <div class="step"><b class="num">2</b><h3>Choose your plan at checkout</h3><p class="mut">Deposit from ${cfg.dep}% on orders from ${money(cfg.min)}. Weekly up to ${cfg.wk} payments or monthly up to ${cfg.mo}, with exact dates shown before you agree.</p></div>
 <div class="step"><b class="num">3</b><h3>Pay, upload receipt, receive</h3><p class="mut">Pay by bank transfer, upload each receipt in your account, and track your balance. We release your order after the final verified payment.</p></div></div>
 <div class="two-col"><div class="panel-card"><h2>Plan calculator</h2>
 <div class="field"><label for="calc-price">Unit price (₦)</label><input id="calc-price" type="number" inputmode="numeric" min="${cfg.min}" step="500" value="${calc.price}"></div>
 <div class="form-grid"><div class="field"><label for="calc-freq">Pay</label><select id="calc-freq"><option value="weekly" ${calc.freq==='weekly'?'selected':''}>Weekly</option><option value="monthly" ${calc.freq==='monthly'?'selected':''}>Monthly</option></select></div>
 <div class="field"><label for="calc-count">Payments after deposit</label><select id="calc-count">${Array.from({length:calc.freq==='weekly'?cfg.wk:cfg.mo},(_,i)=>`<option ${i+1===calc.count?'selected':''}>${i+1}</option>`).join('')}</select></div></div>
 <p class="mut small">Calculator uses the minimum ${cfg.dep}% deposit. At checkout you can pay a bigger deposit to reduce later payments.</p>
 <a class="btn" href="shop.html">Shop and start a plan</a></div>
 <div class="panel-card"><h3>Your schedule</h3><div class="table-wrap"><table><thead><tr><th>Payment</th><th>Due</th><th style="text-align:right">Amount</th></tr></thead>
 <tbody>${rows.map(r=>`<tr><td>${r.seq===0?'Deposit (today)':'Payment '+r.seq}</td><td>${fmtDate(r.due)}</td><td style="text-align:right"><b>${money(r.amount)}</b></td></tr>`).join('')}
 <tr><td colspan="2"><b>Total</b></td><td style="text-align:right"><b>${money(calc.price)}</b></td></tr></tbody></table></div></div>
 <section class="block"><h2>Questions</h2>
 <details><summary>Is there interest or a plan fee?</summary><p class="mut">No interest is added by ML Hairline — you pay the unit price plus delivery, split over your schedule.</p></details>
 <details><summary>When do I receive my hair?</summary><p class="mut">After your final payment is verified, we process and deliver your order and update your tracking.</p></details>
 <details><summary>What if I miss a payment?</summary><p class="mut">Message us on WhatsApp early — we will remind you before due dates. Repeated missed payments may cancel the plan under our <a href="policies.html#terms" style="text-decoration:underline">terms</a>.</p></details>
 <details><summary>Can I pay early or pay more?</summary><p class="mut">Yes. Upload your receipt in your account and we will apply it to your balance.</p></details></section></div>`;
 $('#calc-price').addEventListener('change',e=>{calc.price=Math.max(cfg.min,+e.target.value||cfg.min);pagePaySmall()});
 $('#calc-freq').addEventListener('change',e=>{calc.freq=e.target.value;calc.count=Math.min(calc.count,calc.freq==='weekly'?cfg.wk:cfg.mo);pagePaySmall()});
 $('#calc-count').addEventListener('change',e=>{calc.count=+e.target.value;pagePaySmall()});
}
async function pageAccount(){
 const user=SB.user();
 if(!user){
  app().innerHTML=`<div class="wrap"><div class="two-col">
  <div><div class="eyebrow">My account</div><h1>Your ML Hairline account</h1>
  <p class="lede">Track orders, follow your Pay Small Small balance, upload payment receipts and request instalment approval.</p></div>
  <div class="panel-card"><div class="chips"><button class="chip on" id="tab-login">Sign in</button><button class="chip" id="tab-signup">Create account</button></div>
  <form id="auth-form"><div class="field" id="name-field" style="display:none"><label for="an">Full name</label><input id="an" autocomplete="name"></div>
  <div class="field"><label for="ae">Email</label><input id="ae" type="email" inputmode="email" autocomplete="email" required></div>
  <div class="field"><label for="ap">Password</label><input id="ap" type="password" autocomplete="current-password" required minlength="6"></div>
  <p class="mut" id="auth-err" role="alert" style="color:var(--danger)"></p>
  <button class="btn" style="width:100%" id="auth-btn">Sign in</button></form></div></div></div>`;
  let mode='login';
  const setMode=m=>{mode=m;$('#tab-login').classList.toggle('on',m==='login');$('#tab-signup').classList.toggle('on',m==='signup');
   $('#name-field').style.display=m==='signup'?'block':'none';$('#auth-btn').textContent=m==='signup'?'Create account':'Sign in'};
  $('#tab-login').onclick=()=>setMode('login');$('#tab-signup').onclick=()=>setMode('signup');
  $('#auth-form').addEventListener('submit',async e=>{e.preventDefault();const err=$('#auth-err');err.textContent='';
   try{if(mode==='login')await SB.signIn($('#ae').value.trim(),$('#ap').value);
    else{const d=await SB.signUp($('#ae').value.trim(),$('#ap').value,$('#an').value.trim());
     if(!d.access_token){err.style.color='var(--green2)';err.textContent='Account created — check your email to confirm, then sign in.';return}}
    co.checked=false;renderChrome();pageAccount();
   }catch(ex){err.textContent=ex.message}});
  return;
 }
 app().innerHTML='<div class="wrap"><p class="mut" style="padding:40px 0">Loading your account…</p></div>';
 const profile=await loadProfile();
 let orders=[],pays=[],insts=[];
 try{[orders,pays,insts]=await Promise.all([
  SB.select('orders','select=*&user_id=eq.'+user.id+'&order=created_at.desc'),
  SB.select('payments','select=*&user_id=eq.'+user.id+'&order=created_at.desc'),
  SB.select('installments','select=*&order=due_date.asc')])}catch(e){}
 const myInst=insts.filter(x=>orders.some(o=>o.id===x.order_id));
 const openOrders=orders.filter(o=>o.status!=='delivered'&&o.status!=='cancelled');
 const balance=openOrders.reduce((a,o)=>a+Math.max(0,(+o.total||0)-(+o.paid||0)),0);
 const next=myInst.filter(x=>x.status!=='paid').sort((a,b)=>a.due_date<b.due_date?-1:1)[0];
 const approved=!!(profile&&profile.instalment_ok);
 app().innerHTML=`<div class="wrap"><div style="padding-top:34px" class="row"><div><div class="eyebrow">My account</div><h1>Hello, ${esc((profile&&profile.full_name)||user.email)}</h1></div>
 <button class="btn ghost sm" id="signout">Sign out</button></div>
 <div class="stat-grid"><div class="stat"><span class="mut">Orders</span><b>${orders.length}</b></div>
 <div class="stat"><span class="mut">Balance remaining</span><b>${money(balance)}</b></div>
 <div class="stat"><span class="mut">Next payment</span><b style="font-size:1.15rem">${next?money((+next.amount)-(+next.paid||0))+' · '+fmtDate(next.due_date):'None due'}</b></div>
 <div class="stat"><span class="mut">Pay Small Small</span><b style="font-size:1.15rem">${approved?'Approved ✓':'Not approved yet'}</b></div></div>
 ${approved?'':`<div class="note"><b>Want to pay small small?</b> Request approval and we will review your account.
 <p><a class="btn wa sm" target="_blank" rel="noopener" href="${waLink('Hello ML Hairline, please approve my account for instalment payments.\nName: '+((profile&&profile.full_name)||'')+'\nEmail: '+(user.email||''))}">Request approval on WhatsApp</a></p></div>`}
 <section class="block"><h2>My orders</h2>${orders.length?orders.map(o=>{
  const rows=myInst.filter(x=>x.order_id===o.id).sort((a,b)=>a.seq-b.seq);
  const pct=o.total?Math.min(100,Math.round((+o.paid||0)/o.total*100)):0;
  return `<div class="panel-card" style="margin-bottom:16px"><div class="row"><b>${esc(o.tracking_code||'Order')}</b><span class="pill">${esc(o.status||'received')}</span></div>
  <p class="mut small">${fmtDate(o.created_at)} · ${(Array.isArray(o.items)?o.items:[]).map(it=>esc(it.name)+' x'+esc(it.qty||it.qt||1)).join(', ')}</p>
  <div class="row"><span>Total</span><b>${money(o.total)}</b></div><div class="row"><span>Paid so far</span><b>${money(o.paid||0)}</b></div>
  <div class="row"><span>Remaining</span><b>${money(Math.max(0,(+o.total)-(+o.paid||0)))}</b></div>
  ${rows.length&&(+o.total)>0&&(+o.paid||0)>=(+o.total)&&!['shipped','delivered','cancelled'].includes(o.status)?'<p class="note"><b>Fully paid ✓</b> Your order is ready to release — we will dispatch and update you.</p>':''}
  ${rows.length?(()=>{const nx=rows.filter(x=>x.status!=='paid').sort((a,b)=>a.due_date<b.due_date?-1:1)[0];return nx?`<p class="mut small">Next due: <b>${money(Math.max(0,(+nx.amount)-(+nx.paid||0)))}</b> on ${fmtDate(nx.due_date)}</p>`:''})():''}
  ${rows.length?`<div class="progress" aria-label="${pct}% paid"><i style="width:${pct}%"></i></div><p class="mut small">${pct}% paid</p>
  <div class="table-wrap"><table><thead><tr><th>Payment</th><th>Due</th><th>Amount</th><th>Paid</th><th>Left</th><th>Status</th></tr></thead><tbody>
  ${rows.map(x=>{const st=x.status==='paid'?'Paid':x.due_date<new Date().toISOString().slice(0,10)?'Overdue':(+x.paid>0?'Part-paid':'Due');
   return `<tr><td>${x.seq===0?'Deposit':'Payment '+x.seq}</td><td>${fmtDate(x.due_date)}</td><td>${money(x.amount)}</td><td>${money(x.paid||0)}</td><td>${money(Math.max(0,(+x.amount)-(+x.paid||0)))}</td><td><span class="pill ${st==='Overdue'?'bad':st==='Paid'?'':'warn'}">${st==='Paid'?'Paid ✓':st}</span></td></tr>`}).join('')}
  </tbody></table></div>
  <form class="receipt-form" data-order="${esc(o.id)}" style="margin-top:14px"><div class="form-grid">
  <div class="field"><label>Amount paid (₦)</label><input type="number" inputmode="numeric" min="1" required class="r-amt"></div>
  <div class="field"><label>Transfer reference</label><input class="r-ref" placeholder="Reference / sender name"></div></div>
  <div class="field"><label>Receipt photo</label><input type="file" accept="image/*,.pdf" class="r-file" required></div>
  <button class="btn sm">Upload receipt for verification</button> <span class="mut small r-msg" role="status"></span></form>`:''}
  </div>`}).join(''):'<div class="empty">No orders yet. <a href="shop.html">Shop hair</a></div>'}</section>
 <section class="block"><h2>My payments</h2>${pays.length?`<div class="panel-card table-wrap"><table><thead><tr><th>Date</th><th>Amount</th><th>Method</th><th>Status</th></tr></thead><tbody>
 ${pays.map(p=>`<tr><td>${fmtDate(p.created_at)}</td><td>${money(p.amount)}</td><td>${esc(p.method||'transfer')}${p.reference?'<br><span class="mut small">'+esc(p.reference)+'</span>':''}</td><td><span class="pill ${p.status==='verified'?'':p.status==='rejected'||p.status==='reversed'?'bad':'warn'}">${esc(p.status||'pending')}</span>${p.status==='reversed'&&p.reversal_reason?'<br><span class="mut small">'+esc(p.reversal_reason)+'</span>':''}</td></tr>`).join('')}
 </tbody></table></div>`:'<p class="mut">No payments recorded yet.</p>'}</section>
 <section class="block"><div class="panel-card"><h3>Your details</h3>
 <div class="form-grid"><div class="field"><label for="pf-n">Full name</label><input id="pf-n" value="${esc((profile&&profile.full_name)||'')}"></div>
 <div class="field"><label for="pf-p">Phone</label><input id="pf-p" type="tel" inputmode="tel" autocomplete="tel" value="${esc((profile&&profile.phone)||'')}"></div></div>
 <button class="btn sm" id="pf-save">Save details</button></div></section></div>`;
 $('#signout').onclick=async()=>{await SB.signOut();co.checked=false;renderChrome();pageAccount()};
 $('#pf-save').onclick=async()=>{try{await SB.update('profiles','id=eq.'+user.id,{full_name:$('#pf-n').value.trim(),phone:$('#pf-p').value.trim()});toast('Details saved')}catch(e){toast(e.message)}};
 $$('.receipt-form').forEach(f=>f.addEventListener('submit',async e=>{e.preventDefault();
  const msg=f.querySelector('.r-msg');const file=f.querySelector('.r-file').files[0];
  const amt=+f.querySelector('.r-amt').value;if(!file||!(amt>0)){msg.textContent='Add amount and receipt.';return}
  msg.textContent='Uploading…';
  try{const path=await SB.uploadProof(file);
   await SB.insert('payments',{order_id:f.dataset.order,user_id:user.id,amount:amt,method:'transfer',reference:f.querySelector('.r-ref').value.trim(),proof_path:path,status:'pending'});
   msg.textContent='Sent to admin for verification ✓';toast('Receipt sent');
  }catch(ex){msg.textContent=ex.message}}));
}
function pageTrack(){
 app().innerHTML=`<div class="wrap"><div class="two-col"><div><div class="eyebrow">Order tracking</div><h1>Track my order</h1>
 <p class="lede">Enter your tracking number and the phone number used at checkout.</p></div>
 <div class="panel-card"><form id="track-form"><div class="field"><label for="tc">Tracking number</label><input id="tc" required placeholder="ML-XXXXXX"></div>
 <div class="field"><label for="tp">Phone number</label><input id="tp" type="tel" inputmode="tel" autocomplete="tel" required></div>
 <button class="btn" style="width:100%">Track order</button><p class="mut" id="track-msg" role="status"></p></form><div id="track-res"></div></div></div></div>`;
 $('#track-form').addEventListener('submit',async e=>{e.preventDefault();const m=$('#track-msg');m.textContent='Checking…';
  try{const r=await SB.rpc('track_order',{p_code:$('#tc').value.trim(),p_phone:$('#tp').value.trim()});
   const o=Array.isArray(r)?r[0]:r;
   if(!o){m.textContent='We could not find an order with those details. Check the tracking number and phone, or message us on WhatsApp.';return}
   m.textContent='';
   $('#track-res').innerHTML=`<div class="note"><div class="row"><b>${esc(o.tracking_code||$('#tc').value)}</b><span class="pill">${esc(o.status||'received')}</span></div>
   ${o.total!=null?`<div class="row"><span>Total</span><b>${money(o.total)}</b></div>`:''}
   ${o.paid!=null?`<div class="row"><span>Paid so far</span><b>${money(o.paid)}</b></div><div class="row"><span>Remaining</span><b>${money(Math.max(0,o.total-o.paid))}</b></div>
   ${o.total?`<div class="progress" aria-label="${Math.min(100,Math.round(o.paid/o.total*100))}% paid"><i style="width:${Math.min(100,Math.round(o.paid/o.total*100))}%"></i></div><p class="mut small">${Math.min(100,Math.round(o.paid/o.total*100))}% paid${o.paid>=o.total&&!['shipped','delivered','cancelled'].includes(o.status)?' · Fully paid ✓ Ready to release':''}</p>`:''}`:''}
   ${o.created_at?`<p class="mut small">Placed ${fmtDate(o.created_at)}</p>`:''}</div>`;
  }catch(ex){m.textContent='Tracking is not available right now. Please try again shortly or message us on WhatsApp.'}});
}
function pageJournal(){
 const hash=location.hash.replace('#post-','');
 const open=DB.posts.find(p=>String(p.id)===hash);
 app().innerHTML=`<div class="wrap"><div style="padding-top:34px"><div class="eyebrow">Hair Journal</div><h1>Guides &amp; care tips</h1></div>
 ${open?`<article class="prose" style="padding:20px 0"><p><a href="journal.html">← All guides</a></p><h2>${esc(open.title)}</h2>
 ${open.image_url?`<img src="${esc(open.image_url)}" alt="" style="border-radius:20px;margin:18px 0">`:''}
 ${String(open.body||'').split(/\n+/).filter(Boolean).map(p=>`<p>${esc(p)}</p>`).join('')||'<p class="mut">Full guide coming soon — ask us on WhatsApp for personal advice.</p>'}</article>`
 :`<div class="grid c3" style="padding:24px 0">${DB.posts.map(postCard).join('')||'<div class="empty">Guides coming soon.</div>'}</div>`}</div>`;
}
function pagePolicies(){
 const order=['delivery','returns','terms','privacy'];
 const pages=order.map(s=>DB.pages.find(p=>p.slug===s)).filter(Boolean);
 app().innerHTML=`<div class="wrap"><div style="padding-top:34px"><h1>Policies</h1></div>
 <div class="chips">${pages.map(p=>`<a class="chip" href="#${esc(p.slug)}">${esc(p.title)}</a>`).join('')}</div>
 ${pages.map(p=>`<section class="block prose" id="${esc(p.slug)}"><h2>${esc(p.title)}</h2>
 ${String(p.body||'').split(/\n+/).filter(Boolean).map(x=>`<p>${esc(x)}</p>`).join('')}</section>`).join('')||'<p class="mut">Policies are being updated — message us on WhatsApp for details.</p>'}
 <section class="block prose"><h2>Pay Small Small terms</h2>
 <p>Instalment plans are available to approved customers on orders from ${money(instCfg().min)}, with a minimum ${instCfg().dep}% deposit and up to ${instCfg().wk} weekly or ${instCfg().mo} monthly payments after deposit. No interest is added by ML Hairline. Your order is released after your final payment is verified. Please message us early if a payment will be late.</p></section></div>`;
}
function pageSimple(page){
 const c={
 about:{t:'About ML Hairline',b:`<p>ML Hairline sells quality wigs with affordable luxury in mind — real units, honest naira pricing, and personal help on WhatsApp before you buy.</p><p>We deliver across Nigeria with fees shown upfront by state, and worldwide delivery on request. Approved customers can also pay small small in weekly or monthly instalments.</p>`},
 contact:{t:'Contact us',b:`<p>The fastest way to reach us is WhatsApp: <a href="${waLink('Hello ML Hairline!')}" target="_blank" rel="noopener" style="text-decoration:underline"><b>0810 942 6005</b></a>.</p><p>Ask about a unit, delivery to your state, or Pay Small Small approval. You can also track an order online any time.</p><p><a class="btn wa" target="_blank" rel="noopener" href="${waLink('Hello ML Hairline!')}">Chat on WhatsApp</a> <a class="btn ghost" href="track-order.html">Track my order</a></p>`},
 faq:{t:'Frequently asked questions',b:`
 <details open><summary>How do I order?</summary><p>Add your unit to cart and checkout. Pay in full by confirming on WhatsApp and transferring, or pay small small if your account is approved.</p></details>
 <details><summary>How much is delivery?</summary><p>Delivery fees are shown at checkout by state — for example Ogun ${money(deliveryFees().Ogun||3000)} and Lagos ${money(deliveryFees().Lagos||4000)}. Other states and worldwide delivery are confirmed on WhatsApp before you pay.</p></details>
 <details><summary>How does Pay Small Small work?</summary><p>Approved customers pay a deposit from ${instCfg().dep}% and the rest weekly or monthly. The order is released after the final verified payment. <a href="pay-small-small.html" style="text-decoration:underline">Full details</a>.</p></details>
 <details><summary>Can I pay by card?</summary><p>Card payment via Paystack is coming soon. For now we accept bank transfer confirmed on WhatsApp — never share card details in chat.</p></details>
 <details><summary>How do I track my order?</summary><p>Use your tracking number and phone number on the <a href="track-order.html" style="text-decoration:underline">tracking page</a>.</p></details>`},
 '404':{t:'Page not found',b:`<p>That page does not exist or has moved.</p><p><a class="btn" href="index.html">Back home</a> <a class="btn ghost" href="shop.html">Shop hair</a></p>`}
 }[page]||{t:'ML Hairline',b:''};
 app().innerHTML=`<div class="wrap"><div class="prose" style="padding:40px 0"><h1>${c.t}</h1>${c.b}
 ${page==='about'&&DB.testimonials.length?`<h2>Customer reviews</h2>${DB.testimonials.map(t=>`<div class="review" style="margin-bottom:14px"><div class="stars">${stars(t.rating)}</div><p>“${esc(t.text)}”</p><b>${esc(t.name)}</b> <span class="mut">· ${esc(t.location||'')}</span></div>`).join('')}`:''}
 </div></div>`;
}
/* ---------- Premium motion system (transform/opacity only) ---------- */
let motionIO=null,chromeScrollInit=false,testiTimer=null;
function initMotion(scope){
 const root=scope||document;
 if(!chromeScrollInit){chromeScrollInit=true;let tick=false;
  window.addEventListener('scroll',()=>{if(tick)return;tick=true;requestAnimationFrame(()=>{tick=false;
   const h=$('#site-head');if(h)h.classList.toggle('shrunk',window.scrollY>70);
   const w=$('#wa-float');if(w)w.classList.toggle('show',window.scrollY>240)})},{passive:true})}
 const row=$('#testi-row');
 if(row&&!row.dataset.init){row.dataset.init='1';clearInterval(testiTimer);
  if(!reducedMotion())testiTimer=setInterval(()=>{if(document.hidden||!row.isConnected)return;
   const card=row.querySelector('.review');if(!card)return;const step=card.offsetWidth+18;
   if(row.scrollLeft+row.clientWidth>=row.scrollWidth-10)row.scrollTo({left:0,behavior:'smooth'});
   else row.scrollBy({left:step,behavior:'smooth'})},4600);
  ['touchstart','mouseenter','focusin'].forEach(ev=>row.addEventListener(ev,()=>clearInterval(testiTimer),{passive:true}))}
 if(reducedMotion()||!('IntersectionObserver' in window))return;
 if(!motionIO)motionIO=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');motionIO.unobserve(e.target)}}),{threshold:.08,rootMargin:'0px 0px -4% 0px'});
 const els=root.querySelectorAll?root.querySelectorAll('.card,.cat-tile,.review,.sec-head,.strip,.step,.panel-card,.hero-copy,.ml-status'):[]; 
 [...els].forEach((el,i)=>{if(el.classList.contains('rv')||el.classList.contains('in'))return;
  el.classList.add('rv');el.style.transitionDelay=((i%4)*70)+'ms';motionIO.observe(el);
  setTimeout(()=>{if(el.isConnected)el.classList.add('in')},2600)});
}
async function renderPage(){
 const page=document.body.dataset.page;
 ({home:pageHome,shop:pageShop,collections:pageCollections,product:pageProduct,cart:pageCart,checkout:pageCheckout,wishlist:pageWishlist,
 'pay-small-small':pagePaySmall,account:pageAccount,'track-order':pageTrack,journal:pageJournal,policies:pagePolicies}[page]||(()=>pageSimple(page)))();
 initMotion(document);
}
document.addEventListener('DOMContentLoaded',async()=>{
 if(localStorage.getItem('ml_theme')==='dark')document.documentElement.dataset.theme='dark';
 if(document.body.dataset.page==='admin')return;
 mlPreloader();
 renderChrome();renderPage();fetchFX();
 await loadData();renderChrome();
 if(document.body.dataset.page!=='checkout')renderPage();
});
