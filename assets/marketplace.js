'use strict';
/* ML Marketplace Phase 1 — universal multi-vendor layer.
   ML Hairline remains the official store (products with no seller_id).
   Seller features light up fully after ML-MARKETPLACE-COMPLETE.sql is run;
   before that, registration is saved as pending on-device + sent by WhatsApp. */
(function(){
/* Royal Navy + Amber is the site palette; clear any old preview choice. */
try{localStorage.removeItem('ml_palette');document.documentElement.dataset.palette='royal';}catch(e){}
const MCATS=[['Kids & Toys','🧸'],['Bags','👜'],['Clothes','👕'],['Shoes','👟'],['Phones & Electronics','📱'],['Beauty & Hair','💇🏾‍♀️'],['Home','🏠'],['Electronics','📺'],['Phones & Tablets','📱'],['Fashion','👗'],['Home & Kitchen','🍳'],['Appliances','🧊'],['Computing','💻'],['Sports & Fitness','🏋🏾'],['Baby Products','🍼'],['Groceries','🛒'],['Automotive','🚗'],['Other','✨']];
const DEF_RATES={Electronics:5,'Phones & Tablets':5,'Phones & Electronics':5,Computing:5,'Home & Kitchen':8,Home:8,Appliances:8,Fashion:10,Clothes:10,Shoes:10,Bags:10,'Kids & Toys':8,'Beauty & Hair':10,'Sports & Fitness':8,'Baby Products':8,Groceries:5,Automotive:8,Other:8};
let sellers=[],rates={...DEF_RATES},mktReady=false,sellerMe=null,mktError='',sellerError='',brandBeginError='';
const errText=e=>{const m=(e&&e.message)||String(e||'Unknown error');return /jwt|token.*expired|invalid.*token|not authenticated|sign in/i.test(m)?'Your login session expired. Sign in again with the same account, then retry.':m};
const mcatOf=p=>{if(p.marketplace_category)return p.marketplace_category;const t=((p.category||'')+' '+(p.name||'')+' '+(p.description||'')).toLowerCase();
 if(/luxury|braid|affordable|bounce|hair|wig/.test(t))return 'Beauty & Hair';
 if(/kid|toy|baby|children/.test(t))return 'Kids & Toys';
 if(/bag|handbag|backpack|purse/.test(t))return 'Bags';
 if(/shoe|sneaker|sandal|boot/.test(t))return 'Shoes';
 if(/cloth|shirt|dress|trouser|jeans|fashion/.test(t))return 'Clothes';
 if(/phone|tablet|laptop|computer|tv|electronic/.test(t))return 'Phones & Electronics';
 if(/home|kitchen|furniture|blender/.test(t))return 'Home';return 'Other'};
const sellerOf=p=>p.seller_id?sellers.find(s=>String(s.id)===String(p.seller_id)):null;
const sellerName=p=>{const s=sellerOf(p);return s?s.shop_name:'ML Hairline Official Store'};
const rateFor=p=>{const s=sellerOf(p);if(s&&s.commission_rate!=null)return +s.commission_rate;return rates[mcatOf(p)]??8};
const approvedProducts=()=>DB.products.filter(p=>!p.moderation_status||p.moderation_status==='approved');
function recentlyViewed(){try{return JSON.parse(localStorage.getItem('ml_recent')||'[]')}catch(e){return[]}}
function markViewed(id){const r=[String(id),...recentlyViewed().filter(x=>x!==String(id))].slice(0,8);try{localStorage.setItem('ml_recent',JSON.stringify(r))}catch(e){}}
const deals=()=>approvedProducts().filter(p=>eff(p.price,p.sale_price)<(+p.price||0)).sort((a,b)=>(1-eff(b.price,b.sale_price)/b.price)-(1-eff(a.price,a.sale_price)/a.price));
function recommended(n){const rec=recentlyViewed();const cats=new Set(rec.map(id=>{const p=prodById(id);return p?mcatOf(p):null}).filter(Boolean));
 return [...approvedProducts()].sort((a,b)=>((cats.has(mcatOf(b))?1:0)-(cats.has(mcatOf(a))?1:0))||((b.in_stock!==false)-(a.in_stock!==false))).slice(0,n||4)}
function reasonFor(p){const rec=recentlyViewed().map(id=>prodById(id)).filter(Boolean);
 if(rec.some(x=>mcatOf(x)===mcatOf(p)))return 'Because you viewed '+mcatOf(p);
 if(eff(p.price,p.sale_price)<(+p.price||0))return 'Top deal right now';
 return p.seller_id?'From a verified seller':'ML Hairline Official Store'}
function mCard(p){return productCard(p).replace('</article>',`<div class="mkt-reason">${esc(reasonFor(p))} · ${esc(sellerName(p))}</div></article>`)}
async function loadMarketplace(){
 try{const s=await SB.select('seller_public','select=*&order=shop_name.asc');if(Array.isArray(s)){sellers=s;mktReady=true;mktError=''}}catch(e){mktReady=false;mktError=errText(e)}
 try{const r=await SB.select('commission_rules','select=*');if(Array.isArray(r))r.forEach(x=>{rates[x.category]=+x.rate})}catch(e){}
 const saved=(settings().content||{}).marketplace_commission;if(saved&&typeof saved==='object')rates={...rates,...saved};
 if(SB.user()){try{await SB.ensureSession();const me=await SB.rpc('my_seller',{});sellerMe=Array.isArray(me)?me[0]:(me&&me.id?me:null);sellerError=''}catch(e){sellerMe=null;sellerError=errText(e)}}else sellerMe=null;
}
const isBrandAccount=()=>{const u=SB.user();const meta=(u&&u.user_metadata)||{};let saved='';try{saved=localStorage.getItem('ml_account_type')||''}catch(e){}return meta.account_type==='brand'||saved==='brand'||!!sellerMe};
async function ensureBrandPending(){
 const user=SB.user();if(!user||!isBrandAccount())return false;
 if(sellerMe&&sellerMe.id){brandBeginError='';return true}
 try{await SB.ensureSession();const meta=user.user_metadata||{};
  const r=await SB.rpc('begin_brand_owner_registration',{p_shop_name:meta.shop_name||meta.full_name||null,p_owner_name:meta.full_name||null,p_phone:null});
  const row=Array.isArray(r)?r[0]:r;if(row&&row.id)sellerMe={...sellerMe,...row};
  brandBeginError='';try{localStorage.removeItem('ml_brand_begin_pending')}catch(e){}
  await loadMarketplace();return !!(sellerMe&&sellerMe.id);
 }catch(e){brandBeginError=errText(e);try{localStorage.setItem('ml_brand_begin_pending','1')}catch(x){}return false}
}
const origLoadData=loadData;
loadData=async function(){await origLoadData();await loadMarketplace()};

/* ---------- Chrome / branding ---------- */
const origChrome=renderChrome;
renderChrome=function(){origChrome();if(document.body.dataset.page==='admin')return;
 document.title=document.title.replace(/ML Hairline/g,'ML Marketplace');
 $$('.ml-word').forEach(el=>{el.innerHTML='ML MARKETPLACE<em>.</em>'});
 const mid=$('.top-mid');if(mid&&/Quality wigs|Affordable luxury/.test(mid.textContent))mid.textContent='Shop verified brands · Escrow available · Track your order';
 const left=$('.wm-left');if(left)left.innerHTML='<a href="shop.html">Shop</a><a href="collections.html">Collections</a><a href="track-order.html">Track order</a>';
 const mega=$('#browse-menu');if(mega){const col=mega.querySelector('.mega-col');if(col)col.innerHTML='<h4>All categories</h4>'+MCATS.map(c=>`<a href="shop.html?mcat=${encodeURIComponent(c[0])}">${c[1]} ${esc(c[0])}</a>`).join('')}
 const foot=$('#site-foot');if(foot&&!foot.dataset.mkt){foot.dataset.mkt='1';
  
  const blurb=foot.querySelector('p');if(blurb&&/wig|hair/i.test(blurb.textContent))blurb.textContent='ML Marketplace — shop verified brands and companies, with escrow or direct payment and seller or ML delivery. ML Hairline is our official beauty store.'}
 const nav=$('#mainnav');if(nav&&!nav.dataset.mkt){nav.dataset.mkt='1';nav.insertAdjacentHTML('beforeend','<a href="account.html">My account</a>')}
 const bottom=$('.bottom-nav, .mobile-nav, nav.bottom');if(bottom&&!bottom.dataset.mkt){bottom.dataset.mkt='1'}
};

/* ---------- Homepage ---------- */
pageHome=function(){
 const prods=approvedProducts();
 const views=p=>+(p.views??p.view_count??p.views_count??0);
 const sold=p=>+(p.sold??p.sold_count??p.sales_count??p.orders_count??0);
 const byViews=[...prods].sort((a,b)=>views(b)-views(a)||sold(b)-sold(a));
 const byPopular=[...prods].sort((a,b)=>sold(b)-sold(a)||(+b.rating||0)-(+a.rating||0)||views(b)-views(a));
 const inCat=c=>prods.filter(p=>mcatOf(p)===c||(c==='Phones & Electronics'&&['Electronics','Phones & Tablets','Computing'].includes(mcatOf(p)))||(c==='Home'&&['Home & Kitchen','Appliances'].includes(mcatOf(p)))||(c==='Clothes'&&mcatOf(p)==='Fashion'));
 let carSeq=0;
 const section=(title,sub,list,href)=>{const id='car-'+(++carSeq);return `<section class="block mkt-home-sec"><div class="sec-head"><div><div class="eyebrow">${esc(sub)}</div><h2>${esc(title)}</h2></div><a class="btn ghost sm" href="${href}">See More →</a></div>
  ${list.length?`<div class="mkt-carousel" data-carousel id="${id}"><button class="car-btn prev" type="button" aria-label="Previous ${esc(title)} products">‹</button><div class="car-viewport"><div class="car-track">${list.slice(0,16).map(x=>`<div class="car-item">${mCard(x)}</div>`).join('')}</div></div><button class="car-btn next" type="button" aria-label="Next ${esc(title)} products">›</button><div class="car-dots" aria-label="${esc(title)} carousel pages"></div></div>`
  :`<div class="empty mkt-empty-sec"><b>${esc(title)} coming soon</b><span>Verified brands are adding goods here.</span><a class="btn sm" href="shop.html">Shop all</a></div>`}</section>`};
 /* Category tiles: photo alone, label underneath. Real product photo when the
    category has listings; otherwise an EXAMPLE photo (labelled in alt/title,
    never presented as a real listing) until brands post in that category. */
 const CAT_EXAMPLE_IMG={
  'Kids & Toys':'https://images.unsplash.com/photo-1515488042361-ee00e0ddd4e4?auto=format&fit=crop&w=700&q=70',
  'Bags':'https://images.unsplash.com/photo-1584917865442-de89df76afd3?auto=format&fit=crop&w=700&q=70',
  'Clothes':'https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=700&q=70',
  'Shoes':'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=700&q=70',
  'Phones & Electronics':'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?auto=format&fit=crop&w=700&q=70',
  'Home':'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?auto=format&fit=crop&w=700&q=70',
  'Other':'https://images.unsplash.com/photo-1472851294608-062f824d29cc?auto=format&fit=crop&w=700&q=70'};
 const cats=['Kids & Toys','Bags','Clothes','Shoes','Phones & Electronics','Beauty & Hair','Home','Other'];
 const catImg=c=>{const real=inCat(c).find(p=>p.image_url);return real?{src:real.image_url,example:false}:{src:CAT_EXAMPLE_IMG[c]||'',example:true}};
 /* Hero: goods photos alone — real hero slides + real product photos from
    Supabase, auto-sliding, no text/price/buttons/badges/coloured side panel. */
 const heroImgs=[...(DB.hero_slides||[]).filter(h=>h&&h.image_url).map(h=>({src:h.image_url,href:'shop.html',alt:'ML Marketplace featured goods'})),
  ...prods.filter(p=>p.image_url).map(p=>({src:p.image_url,href:'product.html?id='+encodeURIComponent(p.id),alt:p.name}))];
 const heroSlides=[...new Map(heroImgs.map(h=>[h.src,h])).values()].slice(0,8);
 app().innerHTML=`
 <section class="mkt-adv-hero"><div class="wrap">
  <form class="mkt-search mkt-home-search" onsubmit="event.preventDefault();location.href='shop.html?q='+encodeURIComponent(this.q.value)">
   <input name="q" type="search" placeholder="Search products, brands and shops…" aria-label="Search marketplace"><button class="btn" type="submit">Search</button></form>
  <div class="adv-hero adv-hero-imgonly" data-hero aria-label="Featured goods">
   ${heroSlides.map((h,i)=>`<a class="adv-slide ${i===0?'on':''}" href="${esc(h.href)}" aria-hidden="${i===0?'false':'true'}" ${i?'tabindex="-1"':''}><img class="adv-slide-bg" src="${esc(h.src)}" alt="" aria-hidden="true" loading="lazy" decoding="async"><img class="adv-slide-img" src="${esc(h.src)}" alt="${esc(h.alt)}" ${i?'loading="lazy"':'fetchpriority="high"'} decoding="async"></a>`).join('')}
   ${heroSlides.length>1?`<button class="car-btn hero-prev" type="button" aria-label="Previous featured goods">‹</button><button class="car-btn hero-next" type="button" aria-label="Next featured goods">›</button><div class="car-dots hero-dots"></div>`:''}
  </div>
  <nav class="mkt-catgrid mkt-catgrid-photo" aria-label="Marketplace categories">${cats.map(c=>{const im=catImg(c);return `<a class="cat-photo-tile" href="shop.html?mcat=${encodeURIComponent(c)}"><span class="cat-photo"><img loading="lazy" decoding="async" src="${esc(im.src)}" alt="${im.example?'Example photo — ':''}${esc(c)}"${im.example?' title="Example photo"':''}></span><b>${esc(c)}</b></a>`}).join('')}</nav>
 </div></section>
 <div class="wrap">
  ${section('Most Viewed','Trending now',byViews,'shop.html?section=most-viewed')}
  ${section('Most Popular','Best selling',byPopular,'shop.html?section=most-popular')}
  ${section('Kids & Toys','Kids goods',inCat('Kids & Toys'),'shop.html?mcat='+encodeURIComponent('Kids & Toys'))}
  ${section('Bags','Bags & purses',inCat('Bags'),'shop.html?mcat=Bags')}
  ${section('Clothes','Fashion',inCat('Clothes'),'shop.html?mcat=Clothes')}
  ${section('Shoes','Shoes & sneakers',inCat('Shoes'),'shop.html?mcat=Shoes')}
  ${section('Phones & Electronics','Phones, TVs & gadgets',inCat('Phones & Electronics'),'shop.html?mcat='+encodeURIComponent('Phones & Electronics'))}
  ${section('Beauty & Hair','ML Hairline official store',inCat('Beauty & Hair'),'shop.html?mcat='+encodeURIComponent('Beauty & Hair'))}
  ${section('Home','Home & kitchen',inCat('Home'),'shop.html?mcat=Home')}
  <div class="trust trust-row"><span>✓ Strict-KYC sellers</span><span>✓ Escrow available</span><span>✓ Seller or ML delivery</span><span>✓ Track with map</span></div>
 </div>`;
 initHero();initCarousels();initMotion(document);
};
function initHero(){
 const box=document.querySelector('[data-hero]');if(!box)return;
 const slides=[...box.querySelectorAll('.adv-slide')];if(slides.length<2)return;
 const dots=box.querySelector('.hero-dots');let i=0,timer=null,paused=false;
 slides.forEach((_,k)=>{const b=document.createElement('button');b.type='button';b.setAttribute('aria-label','Featured product '+(k+1));b.onclick=()=>go(k);dots.appendChild(b)});
 const go=n=>{i=((n%slides.length)+slides.length)%slides.length;slides.forEach((el,k)=>{el.classList.toggle('on',k===i);el.setAttribute('aria-hidden',k===i?'false':'true')});[...dots.children].forEach((el,k)=>el.classList.toggle('on',k===i))};
 const auto=()=>{clearInterval(timer);if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;timer=setInterval(()=>{if(!paused&&!document.hidden)go(i+1)},5200)};
 box.querySelector('.hero-prev').onclick=()=>{go(i-1);auto()};box.querySelector('.hero-next').onclick=()=>{go(i+1);auto()};
 ['mouseenter','focusin','touchstart'].forEach(ev=>box.addEventListener(ev,()=>paused=true,{passive:true}));
 ['mouseleave','focusout','touchend'].forEach(ev=>box.addEventListener(ev,()=>paused=false,{passive:true}));
 let x0=null;box.addEventListener('touchstart',e=>x0=e.touches[0].clientX,{passive:true});
 box.addEventListener('touchend',e=>{if(x0==null)return;const dx=e.changedTouches[0].clientX-x0;if(Math.abs(dx)>42)go(i+(dx<0?1:-1));x0=null;auto()},{passive:true});
 go(0);auto();
}
function initCarousels(){
 document.querySelectorAll('[data-carousel]').forEach((box,seq)=>{
  const track=box.querySelector('.car-track'),items=[...box.querySelectorAll('.car-item')],dots=box.querySelector('.car-dots');
  let page=0,timer=null,paused=false;
  const visible=()=>innerWidth<=640?2:innerWidth<=900?3:4;
  const pages=()=>Math.max(1,Math.ceil(items.length/visible()));
  const drawDots=()=>{dots.innerHTML='';for(let k=0;k<pages();k++){const b=document.createElement('button');b.type='button';b.setAttribute('aria-label','Page '+(k+1));b.className=k===page?'on':'';b.onclick=()=>go(k);dots.appendChild(b)}};
  const go=n=>{page=((n%pages())+pages())%pages();track.style.transform=`translateX(-${page*100}%)`;drawDots();
   box.querySelector('.prev').disabled=pages()<2;box.querySelector('.next').disabled=pages()<2};
  const auto=()=>{clearInterval(timer);if(pages()<2||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
   timer=setInterval(()=>{if(!paused&&!document.hidden)go(page+1)},4200+seq*350)};
  box.querySelector('.prev').onclick=()=>{go(page-1);auto()};box.querySelector('.next').onclick=()=>{go(page+1);auto()};
  ['mouseenter','focusin','touchstart'].forEach(ev=>box.addEventListener(ev,()=>paused=true,{passive:true}));
  ['mouseleave','focusout','touchend'].forEach(ev=>box.addEventListener(ev,()=>paused=false,{passive:true}));
  let x0=null;box.addEventListener('touchstart',e=>x0=e.touches[0].clientX,{passive:true});
  box.addEventListener('touchend',e=>{if(x0==null)return;const dx=e.changedTouches[0].clientX-x0;if(Math.abs(dx)>42)go(page+(dx<0?1:-1));x0=null;auto()},{passive:true});
  addEventListener('resize',()=>go(Math.min(page,pages()-1)),{passive:true});
  go(0);auto();
 });
}

/* ---------- Shop ---------- */
let mf={q:'',mcat:'All',cat:'All',min:'',max:'',seller:'All',loc:'All',cond:'All',brand:'',sale:false,stock:false,sort:'featured',section:''};
pageShop=function(){
 const params=new URLSearchParams(location.search);
 if(params.get('mcat'))mf.mcat=params.get('mcat');if(params.get('cat'))mf.cat=params.get('cat');
 if(params.get('q'))mf.q=params.get('q');if(params.get('sale'))mf.sale=true;if(params.get('seller'))mf.seller=params.get('seller');mf.section=params.get('section')||'';if(mf.section==='most-viewed')mf.sort='views';if(mf.section==='most-popular')mf.sort='popular';
 const locs=[...new Set(approvedProducts().map(p=>p.location_state).filter(Boolean))];
 const brands=[...new Set(approvedProducts().map(p=>p.brand).filter(Boolean))];
 app().innerHTML=`<div class="wrap"><div style="padding-top:34px"><div class="eyebrow">ML Marketplace</div><h1>Shop everything</h1>
 <p class="lede">Verified sellers, honest prices, red discount slash. Filter by category, price, seller, location and more.</p></div>
 <div class="toolbar"><div class="grow"><input type="search" id="mq" placeholder="Search products, brands, shops…" value="${esc(mf.q)}" aria-label="Search products"></div>
 <select id="msort" aria-label="Sort"><option value="featured">Featured</option><option value="low">Price: low to high</option><option value="high">Price: high to low</option><option value="discount">Biggest discount</option><option value="name">Name A–Z</option><option value="views">Most viewed</option><option value="popular">Most popular</option></select>
 <button class="btn ghost sm mkt-filter-btn" type="button" onclick="document.getElementById('mkt-filters').classList.toggle('open')">Filters</button></div>
 <div class="mkt-shop"><aside id="mkt-filters" class="panel-card mkt-filters" aria-label="Filters">
  <h3>Filters</h3>
  <label>Category<select id="f-mcat"><option>All</option>${MCATS.map(c=>`<option ${mf.mcat===c[0]?'selected':''}>${esc(c[0])}</option>`).join('')}</select></label>
  <label>Hair collection<select id="f-cat"><option>All</option>${DB.categories.map(c=>`<option ${mf.cat===c.name?'selected':''}>${esc(c.name)}</option>`).join('')}</select></label>
  <label>Price (₦)<span class="mkt-price"><input id="f-min" type="number" inputmode="numeric" placeholder="Min" value="${esc(mf.min)}"><input id="f-max" type="number" inputmode="numeric" placeholder="Max" value="${esc(mf.max)}"></span></label>
  <div class="chips">${[['Under ₦50k',0,50000],['₦50k–₦100k',50000,100000],['Above ₦100k',100000,'']].map(x=>`<button type="button" class="chip" data-preset="${x[1]}|${x[2]}">${x[0]}</button>`).join('')}</div>
  <label>Seller<select id="f-seller"><option>All</option><option value="official" ${mf.seller==='official'?'selected':''}>ML Hairline Official Store</option>${sellers.map(s=>`<option value="${esc(s.id)}" ${String(mf.seller)===String(s.id)?'selected':''}>${esc(s.shop_name)}</option>`).join('')}</select></label>
  <label>Location<select id="f-loc"><option>All</option>${locs.map(l=>`<option ${mf.loc===l?'selected':''}>${esc(l)}</option>`).join('')}</select></label>
  <label>Condition<select id="f-cond"><option>All</option>${['New','Used','Refurbished'].map(c=>`<option ${mf.cond===c?'selected':''}>${c}</option>`).join('')}</select></label>
  ${brands.length?`<label>Brand<select id="f-brand"><option value="">All brands</option>${brands.map(b=>`<option ${mf.brand===b?'selected':''}>${esc(b)}</option>`).join('')}</select></label>`:''}
  <label class="mkt-check"><input type="checkbox" id="f-sale" ${mf.sale?'checked':''}> On sale</label>
  <label class="mkt-check"><input type="checkbox" id="f-stock" ${mf.stock?'checked':''}> In stock</label>
  <button class="btn ghost sm" type="button" id="f-clear">Clear all filters</button>
 </aside><div><p class="mut" id="mcount" role="status"></p><div class="grid c3" id="mgrid"></div>
 <section class="block"><div class="sec-head"><div><div class="eyebrow">For you</div><h2>Recommended</h2></div></div><div class="grid c3">${recommended(3).map(mCard).join('')}</div></section>
 </div></div></div>`;
 $('#msort').value=mf.sort;
 const draw=()=>{let list=approvedProducts().filter(p=>{
   const price=eff(p.price,p.sale_price);
   return (mf.mcat==='All'||mcatOf(p)===mf.mcat)&&(mf.cat==='All'||p.category===mf.cat)
   &&(!mf.q||(p.name+' '+(p.description||'')+' '+(p.brand||'')+' '+sellerName(p)).toLowerCase().includes(mf.q.toLowerCase()))
   &&(mf.min===''||price>=+mf.min)&&(mf.max===''||price<=+mf.max)
   &&(mf.seller==='All'||(mf.seller==='official'?!p.seller_id:String(p.seller_id)===String(mf.seller)))
   &&(mf.loc==='All'||p.location_state===mf.loc)&&(mf.cond==='All'||(p.condition||'New')===mf.cond)
   &&(!mf.brand||p.brand===mf.brand)&&(!mf.sale||price<(+p.price||0))&&(!mf.stock||p.in_stock!==false)});
  if(mf.sort==='low')list.sort((a,b)=>eff(a.price,a.sale_price)-eff(b.price,b.sale_price));
  if(mf.sort==='high')list.sort((a,b)=>eff(b.price,b.sale_price)-eff(a.price,a.sale_price));
  if(mf.sort==='discount')list.sort((a,b)=>(1-eff(b.price,b.sale_price)/(b.price||1))-(1-eff(a.price,a.sale_price)/(a.price||1)));
  if(mf.sort==='name')list.sort((a,b)=>a.name.localeCompare(b.name));
  if(mf.sort==='views')list.sort((a,b)=>(+(b.views??b.view_count??0))-(+(a.views??a.view_count??0)));
  if(mf.sort==='popular')list.sort((a,b)=>(+(b.sold??b.sold_count??b.sales_count??0))-(+(a.sold??a.sold_count??a.sales_count??0))||(+b.rating||0)-(+a.rating||0));
  $('#mcount').textContent=list.length+' product'+(list.length===1?'':'s');
  $('#mgrid').innerHTML=list.length?list.map(mCard).join(''):'<div class="empty" style="grid-column:1/-1"><h3>No products match those filters</h3><p>Clear a filter, or ask ML Assistant / WhatsApp. Try another category.</p><a class="btn" href="shop.html">Shop all</a></div>';
  initMotion(document)};
 const bind=(id,key,ev)=>{const el=$(id);if(el)el.addEventListener(ev||'input',e=>{mf[key]=e.target.type==='checkbox'?e.target.checked:e.target.value;draw()})};
 bind('#mq','q');bind('#msort','sort','change');bind('#f-mcat','mcat','change');bind('#f-cat','cat','change');
 bind('#f-min','min');bind('#f-max','max');bind('#f-seller','seller','change');bind('#f-loc','loc','change');
 bind('#f-cond','cond','change');bind('#f-brand','brand','change');bind('#f-sale','sale','change');bind('#f-stock','stock','change');
 $$('[data-preset]').forEach(b=>b.onclick=()=>{const[a,c]=b.dataset.preset.split('|');mf.min=a;mf.max=c;$('#f-min').value=a;$('#f-max').value=c;draw()});
 $('#f-clear').onclick=()=>{mf={q:'',mcat:'All',cat:'All',min:'',max:'',seller:'All',loc:'All',cond:'All',brand:'',sale:false,stock:false,sort:'featured',section:''};pageShop()};
 draw();
};

/* ---------- Cart split by seller ---------- */
function cartGroups(){const g=new Map();cart.forEach((c,i)=>{const p=prodById(c.id);if(!p)return;const key=p.seller_id?String(p.seller_id):'official';
 if(!g.has(key))g.set(key,{key,name:sellerName(p),items:[],subtotal:0});const gr=g.get(key);gr.items.push({c,i,p});gr.subtotal+=unitPrice(c)*c.q});return[...g.values()]}
pageCart=function(){
 const groups=cartGroups();
 app().innerHTML=`<div class="wrap"><div style="padding-top:34px"><div class="eyebrow">ML Marketplace</div><h1>Your cart</h1>
 <p class="lede">Items are grouped by seller. Each seller confirms and delivers their own items, or ML delivers for them.</p></div>
 ${cart.length?`<div class="two-col"><div>${groups.map(g=>`<div class="panel-card mkt-group"><h3>${esc(g.name)}</h3>
   ${g.items.map(({c,i,p})=>`<div class="line-item"><img src="${esc(p.image_url||'')}" alt=""><div style="flex:1"><b>${esc(p.name)}</b>${c.variant?`<div class="mut small">${esc(c.variant)}</div>`:''}
   <div class="row"><span>${money(unitPrice(c))} × ${c.q}</span><b>${money(unitPrice(c)*c.q)}</b></div>
   <div class="qty"><button aria-label="Decrease" onclick="ML.qty(${i},-1)">−</button><span>${c.q}</span><button aria-label="Increase" onclick="ML.qty(${i},1)">+</button></div>
   <button class="btn ghost sm" onclick="ML.remove(${i})">Remove</button></div></div>`).join('')}
   <div class="totals"><div class="row"><span>Seller subtotal</span><b>${money(g.subtotal)}</b></div></div></div>`).join('')}</div>
  <div class="panel-card"><h3>Order summary</h3><div class="totals">
   ${groups.map(g=>`<div class="row"><span>${esc(g.name)}</span><span>${money(g.subtotal)}</span></div>`).join('')}
   <div class="row"><span>Delivery</span><span class="mut">Seller or ML — chosen at checkout</span></div>
   <div class="row grand"><span>Total before delivery</span><span>${money(cartTotal())}</span></div></div>
   <a class="btn" style="width:100%" href="checkout.html">Checkout</a>
   <p class="mut small">Pay by ML escrow (released after delivery) or direct to seller.</p></div></div>`
 :'<div class="empty"><h3>Your cart is empty</h3><a class="btn" href="shop.html">Shop marketplace</a></div>'}</div>`;
};

/* ---------- Sell / Brand Dashboard ---------- */
function pendingSeller(){try{return JSON.parse(localStorage.getItem('ml_seller_pending')||'null')}catch(e){return null}}
async function pageSell(){
 await ensureBrandPending();
 const user=SB.user();const pend=pendingSeller();const approved=sellerMe&&sellerMe.kyc_status==='approved';
 app().innerHTML=`<div class="wrap"><div style="padding-top:34px"><div class="eyebrow">Brand / Business Owner registration</div>
 <h1>Register your brand or business.</h1><p class="lede">Your seller shop is attached to your ML account. Approval activates <b>Brand Dashboard</b> for that same account and unlocks product posting.</p></div>
 <div class="trust trust-row"><span>1 · Create account / sign in</span><span>2 · Individual or company KYC</span><span>3 · ML approves</span><span>4 · Brand Dashboard + post products</span></div>
 ${approved?`<div class="panel-card verify-cta"><div><h3>✓ Seller approved — Brand Dashboard is active</h3><p class="mut">Sign in with this same account (${esc(user?user.email:'')}) to post products and monitor your orders.</p></div><a class="btn" href="seller.html">Open Brand Dashboard</a></div>`:''}
 ${sellerMe&&!approved?`<div class="panel-card"><h3>Application received: ${esc(sellerMe.shop_name||'Your shop')}</h3><p class="mut">Status: <b>${esc(sellerMe.kyc_status||'pending')}</b>. After ML approves it, this same account will open Brand Dashboard and product posting will unlock. You may update and resubmit below.</p><a class="btn ghost sm" href="seller.html">Check Brand Dashboard status</a></div>`:''}
 ${sellerMe&&sellerMe.registration_stage==='account_created'?`<p class="mkt-note" role="status"><b>✓ Pending verification created.</b> ML Super Admin can now see your Brand Owner account in Verify Sellers & Products. Complete the KYC form below — approval unlocks after KYC is complete.</p>`:''}
 ${brandBeginError?`<p class="note" role="alert"><b>Pending verification could not be created yet:</b> ${esc(brandBeginError)}<br>Complete and submit the KYC form below. If this keeps showing, ML needs to run the brand-verification SQL update, then sign in again.</p>`:''}
 ${sellerError?`<p class="note" role="alert">Could not load your seller application: ${esc(sellerError)}</p>`:''}
 <div class="two-col"><form id="sell-form" class="panel-card">
  <h3>Seller registration — strict KYC</h3>
  ${user?`<p class="mkt-note">✓ Signed in as <b>${esc(user.email||'')}</b>. This is the account ML will approve and activate for Brand Dashboard.</p>`:`<div class="mkt-note"><b>Step 1 — account required.</b> Create an account or sign in first, then you will return here automatically.<div class="buy-row" style="margin-top:10px"><a class="btn sm" href="account.html?mode=signup&type=brand&next=sell.html">Create Brand Owner account</a><a class="btn ghost sm" href="account.html?next=sell.html">Sign in</a></div></div>`}
  ${pend&&!sellerMe?`<p class="mkt-note">A previous attempt was saved only on this device (${esc(pend.shop_name||'')}); it was <b>not</b> sent for approval. Complete and submit below while signed in.</p>`:''}
  <div class="field"><label>I am registering as *</label><div class="chips" role="radiogroup" aria-label="Seller type">
   <label class="chip"><input type="radio" name="s-type" value="individual" checked> Individual</label>
   <label class="chip"><input type="radio" name="s-type" value="company"> Company / brand</label></div>
   <small class="mut" id="s-type-note">Individual: CAC is not required. Use your personal ID and bank account.</small></div>
  <div class="form-grid">
   <div class="field"><label id="s-shop-label">Shop / display name *</label><input id="s-shop" required value="${esc((sellerMe&&sellerMe.shop_name)||(pend||{}).shop_name||'')}"></div>
   <div class="field"><label>Your full name *</label><input id="s-owner" required autocomplete="name"></div>
   <div class="field"><label>Phone / WhatsApp *</label><input id="s-phone" type="tel" inputmode="tel" autocomplete="tel" required></div>
   <div class="field"><label>Main category *</label><select id="s-cat">${MCATS.map(c=>`<option>${esc(c[0])}</option>`).join('')}</select></div>
   <div class="field"><label>State *</label><input id="s-state" required placeholder="e.g. Ogun"></div>
   <div class="field"><label>City *</label><input id="s-city" required></div>
  </div>
  <div class="field"><label id="s-addr-label">Home / business address *</label><textarea id="s-addr" required></textarea></div>
  <div class="form-grid">
   <div class="field" id="s-cac-wrap" hidden><label>CAC registration number *</label><input id="s-cac" placeholder="RC number"></div>
   <div class="field"><label>ID type *</label><select id="s-idtype"><option>NIN</option><option>International passport</option><option>Driver licence</option><option>Voter card</option></select></div>
   <div class="field"><label>ID number *</label><input id="s-idnum" required autocomplete="off" placeholder="Stored securely, admin-only"></div>
   <div class="field"><label>Bank name *</label><input id="s-bank" required></div>
   <div class="field"><label>Bank account name *</label><input id="s-acctname" required></div>
   <div class="field"><label>Bank account number *</label><input id="s-acct" inputmode="numeric" required autocomplete="off"></div>
  </div>
  <div class="field"><label>KYC documents (ID; CAC for companies)</label><input id="s-docs" type="file" multiple accept="image/*,.pdf"><small class="mut">Uploaded to private storage for ML verification only. Never shown publicly.</small></div>
  <label class="mkt-check"><input type="checkbox" id="s-agree" required> I confirm these details are true and agree to ML Marketplace seller rules, commission by category, and prohibited-goods policy.</label>
  <p class="mut" id="sell-err" role="alert" style="color:var(--danger)"></p>
  <button class="btn" id="sell-submit" style="width:100%" ${user?'':'disabled'}>${user?'Submit for approval':'Create account / sign in first'}</button>
  <a class="btn wa" style="width:100%;margin-top:10px" target="_blank" rel="noopener" id="sell-wa" href="${waLink('Hello ML Marketplace, I need help registering as a seller.')}">Talk to Customer Success on WhatsApp</a>
 </form>
 <div><div class="panel-card"><h3>Commission by category</h3><div class="totals">
  ${Object.entries(rates).map(([k,v])=>`<div class="row"><span>${esc(k)}</span><b>${v}%</b></div>`).join('')}</div>
  <p class="mut small">Only charged when you sell. ML can set a special rate for a seller.</p></div>
  <div class="panel-card" style="margin-top:16px"><h3>What approval does</h3>
  <p>✓ Marks your shop <b>verified</b></p><p>✓ Activates <b>Brand Dashboard</b> on this same account</p>
  <p>✓ Unlocks <b>Post a product</b> (each product is then moderated)</p>
  <p><b>Escrow:</b> buyer pays ML; released after delivery. <b>Direct:</b> buyer pays you.</p></div></div></div></div>`;
 const typeNote=()=>{const type=document.querySelector('[name=s-type]:checked').value;const company=type==='company';
  $('#s-cac-wrap').hidden=!company;$('#s-cac').required=company;
  $('#s-type-note').textContent=company?'Company: CAC registration number is required, plus owner ID and company bank details.':'Individual: CAC is not required. Use your personal ID and bank account.';
  $('#s-shop-label').textContent=company?'Company / brand name *':'Shop / display name *';
  $('#s-addr-label').textContent=company?'Business address *':'Home / business address *'};
 $$('[name=s-type]').forEach(r=>r.addEventListener('change',typeNote));typeNote();
 $('#sell-form').addEventListener('submit',async e=>{e.preventDefault();const err=$('#sell-err');err.style.color='var(--danger)';err.textContent='';
  const btn=$('#sell-submit');const type=document.querySelector('[name=s-type]:checked').value;
  const row={shop_name:$('#s-shop').value.trim(),owner_name:$('#s-owner').value.trim(),phone:$('#s-phone').value.trim(),
   category:$('#s-cat').value,state:$('#s-state').value.trim(),city:$('#s-city').value.trim(),address:$('#s-addr').value.trim(),
   cac_number:type==='company'?$('#s-cac').value.trim():'',id_type:$('#s-idtype').value,id_number:$('#s-idnum').value.trim(),
   bank_name:$('#s-bank').value.trim(),bank_account_name:$('#s-acctname').value.trim(),bank_account_number:$('#s-acct').value.trim()};
  const missing=[['shop/display name',row.shop_name],['full name',row.owner_name],['phone',row.phone],['state',row.state],['city',row.city],['address',row.address],['ID number',row.id_number],['bank name',row.bank_name],['bank account name',row.bank_account_name],['bank account number',row.bank_account_number],...(type==='company'?[['CAC number',row.cac_number]]:[])].filter(x=>!x[1]).map(x=>x[0]);
  if(missing.length){err.textContent='Please complete: '+missing.join(', ')+'.';return}
  btn.disabled=true;btn.textContent='Submitting application…';
  try{
   const freshUser=await SB.ensureSession();
   if(!freshUser)throw new Error('Please sign in again with the account you want approved for Brand Dashboard.');
   const r=await SB.rpc('register_seller',{p_shop_name:row.shop_name,p_owner_name:row.owner_name,p_phone:row.phone,p_category:row.category,
    p_state:row.state,p_city:row.city,p_address:row.address,p_cac_number:row.cac_number,p_id_type:row.id_type,p_id_number:row.id_number,
    p_bank_name:row.bank_name,p_bank_account_name:row.bank_account_name,p_bank_account_number:row.bank_account_number});
   sellerMe=Array.isArray(r)?r[0]:r;
   if(!sellerMe||!sellerMe.id)throw new Error('ML did not confirm your application. Please retry; do not assume it was submitted.');
   const files=[...($('#s-docs').files||[])];let uploadErrors=[];
   for(const f of files){try{await SB.req('/storage/v1/object/seller-kyc/'+freshUser.id+'/'+Date.now()+'-'+encodeURIComponent(f.name),
     {method:'POST',headers:{'Content-Type':f.type||'application/octet-stream','x-upsert':'true'},body:f})}catch(x){uploadErrors.push(f.name+': '+errText(x))}}
   localStorage.removeItem('ml_seller_pending');
   app().innerHTML=`<div class="wrap"><div class="empty" style="margin-top:40px"><h2>✓ Application submitted for approval</h2>
   <p><b>${esc(sellerMe.shop_name||row.shop_name)}</b> is now in ML's verification queue for account <b>${esc(freshUser.email||'')}</b>.</p>
   <p>When ML approves it, sign in with this same account: Brand Dashboard will show <b>Verified / Approved</b> and <b>Post a product</b> will unlock.</p>
   ${uploadErrors.length?`<p class="note" role="alert">Application submitted, but document upload failed: ${esc(uploadErrors.join('; '))}. Send the documents to Customer Success.</p>`:''}
   <a class="btn" href="seller.html">Check Brand Dashboard status</a></div></div>`;
  }catch(ex){
   try{localStorage.setItem('ml_seller_pending',JSON.stringify({shop_name:row.shop_name,phone:row.phone,category:row.category,state:row.state,city:row.city,at:Date.now()}))}catch(x){}
   err.innerHTML='Application was <b>not submitted</b>: '+esc(errText(ex))+'<br>Your non-sensitive details are saved on this device only. Fix the issue and submit again.';
   $('#sell-wa').href=waLink(`Hello ML Marketplace, brand registration failed.
Type: ${type}
Shop: ${row.shop_name}
Category: ${row.category}
Location: ${row.city}, ${row.state}
Error: ${errText(ex)}`);
   btn.disabled=false;btn.textContent='Retry submission';
  }});
}
async function pageSeller(){
 const user=SB.user();const pend=pendingSeller();
 if(!user){app().innerHTML=`<div class="wrap"><div class="empty" style="margin-top:40px"><h2>Brand Dashboard</h2>
  <p>Sign in with the <b>same account ML approved</b> to monitor your own products and orders.</p><a class="btn" href="account.html?next=seller.html">Sign in to Brand Dashboard</a> <a class="btn ghost" href="account.html?mode=signup&type=brand&next=sell.html">Create Brand Owner account</a>
  <a class="btn ghost" href="sell.html">Register my brand</a></div></div>`;return}
 app().innerHTML='<div class="wrap"><p class="mut" style="padding:40px 0">Loading Brand Dashboard…</p></div>';
 await loadMarketplace();await ensureBrandPending();
 let myProducts=[],myOrders=[];
 if(sellerMe&&sellerMe.id){
  try{myProducts=await SB.select('products','select=*&seller_id=eq.'+sellerMe.id+'&order=created_at.desc')}catch(e){}
  try{myOrders=await SB.select('orders','select=*&seller_id=eq.'+sellerMe.id+'&order=created_at.desc')}catch(e){}
 }
 const status=sellerMe?(sellerMe.kyc_status||sellerMe.status||'pending'):(pend?'not submitted (saved on device only)':'not registered');const isApproved=!!sellerMe&&sellerMe.kyc_status==='approved';
 const earnings=myOrders.filter(o=>o.status!=='cancelled').reduce((a,o)=>a+(+(o.seller_amount??o.total)||0),0);
 const pipeline=['received','confirmed','packed','shipped','delivered'];
 app().innerHTML=`<div class="wrap"><div style="padding-top:34px"><div class="eyebrow">Brand Dashboard</div>
 <h1>${esc(sellerMe?sellerMe.shop_name:'Your shop')}</h1>
 <p class="lede">KYC status: <b>${esc(isApproved?'✓ Verified / Approved':status)}</b>${isApproved?' — Brand Dashboard is active for '+esc(user.email||'this account')+'. Product posting is unlocked.':sellerMe?' — after ML approves this application, this same account activates and product posting unlocks.':''}
 ${!sellerMe||sellerMe.registration_stage==='account_created'?' <a href="sell.html"><b>Complete Brand Owner verification (KYC)</b></a> — your pending account is visible to ML; approval and product upload unlock after KYC + approval.':''}</p></div>
 ${brandBeginError?`<p class="note" role="alert"><b>Pending verification could not be created yet:</b> ${esc(brandBeginError)} Complete KYC on the verification page; if it persists, ML needs to run the brand-verification SQL update.</p>`:''}
 ${sellerError?`<p class="note" role="alert">Could not load your seller status: ${esc(sellerError)} <a href="account.html?next=seller.html"><b>Sign in again</b></a></p>`:''}
 ${!mktReady?`<p class="note" role="alert">Marketplace seller service could not load${mktError?': '+esc(mktError):''}. Retry before assuming an application or product was submitted.</p>`:''}
 <div class="mkt-kpis">
  <div class="panel-card"><span>My products</span><b>${myProducts.length}</b></div>
  <div class="panel-card"><span>My orders</span><b>${myOrders.length}</b></div>
  <div class="panel-card"><span>Earnings (after commission)</span><b>${money(earnings)}</b></div>
  <div class="panel-card"><span>Commission</span><b>${sellerMe&&sellerMe.commission_rate!=null?sellerMe.commission_rate+'%':'By category'}</b></div>
 </div>
 <div class="woo-layout"><form id="post-form" class="panel-card woo-form"><div class="row"><h3>Add product ${isApproved?'✓ unlocked':'🔒 locked until approval'}</h3><span class="pill">${isApproved?'Publish for approval':'Pending verification'}</span></div>
 ${isApproved?'<p class="mkt-note">✓ Verified Brand Owner. Add your goods like WooCommerce; ML approves each product before it goes public.</p>':'<p class="note">Product upload unlocks automatically after ML approves your Brand Owner verification.</p>'}
 <div class="field"><label>Product title *</label><input id="p-name" required placeholder="e.g. Samsung Galaxy A55 256GB"></div>
 <div class="field"><label>Short description</label><textarea id="p-short" rows="2" placeholder="Key selling points shown near the price"></textarea></div>
 <div class="field"><label>Full description</label><textarea id="p-desc" rows="5" placeholder="Features, specifications, what is in the box…"></textarea></div>
 <fieldset class="woo-box"><legend>Product images * (up to 8)</legend>
  <label class="woo-drop">📷 Tap to upload product images<input id="p-files" type="file" accept="image/*" multiple hidden></label>
  <div id="p-gallery" class="woo-gallery"><p class="mut small">First image is the main photo. Use ← → to reorder.</p></div>
  <div class="field"><label>Or add image URL</label><span class="woo-url"><input id="p-img" type="url" placeholder="https://…"><button class="btn ghost sm" type="button" id="p-add-url">Add</button></span></div></fieldset>
 <div class="form-grid">
  <div class="field"><label>Category *</label><select id="p-cat">${MCATS.map(c=>`<option>${esc(c[0])}</option>`).join('')}</select></div>
  <div class="field"><label>Brand</label><input id="p-brand" placeholder="Brand name"></div>
  <div class="field"><label>Tags</label><input id="p-tags" placeholder="phone, 5G, dual SIM"></div>
  <div class="field"><label>SKU</label><input id="p-sku" placeholder="Your stock code"></div>
  <div class="field"><label>Regular price (₦) *</label><input id="p-price" type="number" inputmode="numeric" min="1" required></div>
  <div class="field"><label>Sale price (₦, optional)</label><input id="p-sale" type="number" inputmode="numeric" min="0"></div>
  <div class="field"><label>Stock quantity *</label><input id="p-stock" type="number" inputmode="numeric" min="0" value="1" required></div>
  <div class="field"><label>Condition</label><select id="p-cond"><option>New</option><option>Used</option><option>Refurbished</option></select></div>
  <div class="field"><label>Location (state)</label><input id="p-loc" value="${esc((sellerMe&&sellerMe.state)||'')}" placeholder="e.g. Lagos"></div>
  <div class="field"><label>Variants</label><input id="p-variants" placeholder="Colour: Black, Blue · Size: M, L"></div>
 </div>
 <div class="field"><label>Delivery note</label><textarea id="p-delivery" rows="2" placeholder="Dispatch time, delivery areas, pickup option…"></textarea></div>
 <div class="woo-preview" id="p-preview"><b>Listing preview</b><span class="mut">Add title, price and image to preview.</span></div>
 <p class="mut" id="p-commission"></p><p class="mut" id="post-err" role="alert"></p>
 <div class="buy-row"><button class="btn ghost" type="button" id="p-draft">Save draft</button>
 <button class="btn" id="post-submit" ${isApproved?'':'disabled'}>${isApproved?'Publish for ML approval':'Locked — waiting for verification'}</button></div></form>
 <div><div class="panel-card"><h3>My products</h3>
  ${myProducts.length?myProducts.map(p=>`<div class="line-item"><img src="${esc(p.image_url||'')}" alt=""><div style="flex:1"><b>${esc(p.name)}</b>
   <div class="mut small">${esc(mcatOf(p))} · ${p.moderation_status==='approved'?'✓ Live':esc(p.moderation_status||'pending approval')} · ${p.in_stock===false?'Out of stock':'In stock'}</div>
   <div class="row"><span>${money(eff(p.price,p.sale_price))}</span><span class="mut small">Commission ${rateFor(p)}%</span></div></div></div>`).join('')
   :'<p class="mut">No products yet. Upload your first product — ML approves it before it goes live.</p>'}</div>
  <div class="panel-card" style="margin-top:16px"><h3>My orders — monitor only yours</h3>
  ${myOrders.length?myOrders.map(o=>`<div class="mkt-order"><div class="row"><b>${esc(o.tracking_code||o.id)}</b><span class="pill">${esc(o.status||'received')}</span></div>
   <div class="mut small">${esc(o.customer_name||'')} · ${esc(o.phone||'')} · ${money(o.total)} · ${esc(o.payment_method||'escrow')} · ${esc(o.delivery_method||'seller')} delivery</div>
   <div class="mkt-pipe">${pipeline.map(s=>`<span class="${pipeline.indexOf(s)<=pipeline.indexOf(o.status||'received')?'on':''}">${s}</span>`).join('')}</div>
   <div class="buy-row">${pipeline.filter(s=>pipeline.indexOf(s)>pipeline.indexOf(o.status||'received')).slice(0,1).map(s=>`<button class="btn sm" onclick="ML.sellerOrderStatus('${esc(o.id)}','${s}')">Mark ${s}</button>`).join('')}</div></div>`).join('')
   :'<p class="mut">No orders yet. New orders for your products will appear here.</p>'}</div>
 </div></div></div>`;
 let gallery=[]; // {file,url}
 const drawGallery=()=>{const g=$('#p-gallery');g.innerHTML=gallery.length?gallery.map((x,i)=>`<figure><img src="${esc(x.url)}" alt=""><figcaption>${i===0?'★ Main':'Image '+(i+1)}</figcaption><span><button type="button" data-move="${i}|-1" aria-label="Move left">←</button><button type="button" data-move="${i}|1" aria-label="Move right">→</button><button type="button" data-remove="${i}" aria-label="Remove">✕</button></span></figure>`).join(''):'<p class="mut small">First image is the main photo. Use ← → to reorder.</p>';
  g.querySelectorAll('[data-remove]').forEach(b=>b.onclick=()=>{gallery.splice(+b.dataset.remove,1);drawGallery();preview()});
  g.querySelectorAll('[data-move]').forEach(b=>b.onclick=()=>{const[i,d]=b.dataset.move.split('|').map(Number),j=i+d;if(j<0||j>=gallery.length)return;[gallery[i],gallery[j]]=[gallery[j],gallery[i]];drawGallery();preview()})};
 const preview=()=>{const name=$('#p-name').value.trim(),price=+$('#p-price').value||0,sale=+$('#p-sale').value||0,cat=$('#p-cat').value,rate=rates[cat]??8;
  $('#p-preview').innerHTML=`<b>Listing preview</b>${gallery[0]?`<img src="${esc(gallery[0].url)}" alt="">`:''}<span><strong>${esc(name||'Product title')}</strong><br>${price?money(sale>0&&sale<price?sale:price):'₦ price'} ${sale>0&&sale<price?'<s>'+money(price)+'</s>':''}<br><small class="mut">${esc(cat)} · Pending ML approval</small></span>`;
  $('#p-commission').textContent=price?`Commission ${rate}% = ${money(Math.round((sale>0&&sale<price?sale:price)*rate/100))} · You receive about ${money(Math.round((sale>0&&sale<price?sale:price)*(1-rate/100)))} before delivery.`:'';
 };
 ['p-name','p-price','p-sale','p-cat'].forEach(id=>$('#'+id).addEventListener('input',preview));preview();
 $('#p-files').addEventListener('change',e=>{[...e.target.files].slice(0,8-gallery.length).forEach(f=>gallery.push({file:f,url:URL.createObjectURL(f)}));drawGallery();preview()});
 $('#p-add-url').onclick=()=>{const u=$('#p-img').value.trim();if(u&&gallery.length<8){gallery.push({url:u});$('#p-img').value='';drawGallery();preview()}};
 const collect=()=>({name:$('#p-name').value.trim(),short:$('#p-short').value.trim(),description:$('#p-desc').value.trim(),category:$('#p-cat').value,brand:$('#p-brand').value.trim(),tags:$('#p-tags').value.trim(),sku:$('#p-sku').value.trim(),price:+$('#p-price').value,sale_price:+$('#p-sale').value||0,stock:+$('#p-stock').value||0,condition:$('#p-cond').value,location:$('#p-loc').value.trim(),variants:$('#p-variants').value.trim(),delivery:$('#p-delivery').value.trim()});
 $('#p-draft').onclick=()=>{try{localStorage.setItem('ml_brand_product_draft',JSON.stringify(collect()));toast('Draft saved on this device')}catch(e){toast(e.message)}};
 $('#post-form').addEventListener('submit',async e=>{e.preventDefault();const err=$('#post-err');err.textContent='';const row=collect();const btn=$('#post-submit');
  if(!row.name||!(row.price>0)){err.textContent='Add product title and regular price.';return}
  if(row.sale_price&&row.sale_price>=row.price){err.textContent='Sale price must be lower than regular price.';return}
  if(!gallery.length){err.textContent='Upload at least one product image.';return}
  btn.disabled=true;btn.textContent='Uploading images…';
  try{const fresh=await SB.ensureSession();if(!fresh)throw new Error('Sign in again with your Brand Owner account.');
   const urls=[];
   for(const x of gallery){if(!x.file){urls.push(x.url);continue}
    const safe=x.file.name.replace(/[^\w.\-]+/g,'_');const path='seller-products/'+fresh.id+'/'+Date.now()+'-'+safe;
    await SB.req('/storage/v1/object/product-images/'+path,{method:'POST',headers:{'Content-Type':x.file.type||'image/jpeg','x-upsert':'true'},body:x.file});
    urls.push(ML_CONFIG.supabaseUrl+'/storage/v1/object/public/product-images/'+path)}
   btn.textContent='Publishing for approval…';
   const payload={p_name:row.name,p_category:row.category,p_brand:row.brand,p_price:row.price,p_sale_price:row.sale_price,p_condition:row.condition,p_stock:row.stock,p_image_url:urls[0],p_description:row.short||row.description,p_images:urls,p_long_description:row.description,p_tags:row.tags,p_sku:row.sku,p_variants:row.variants,p_location_state:row.location,p_delivery_note:row.delivery};
   try{await SB.rpc('post_brand_product',payload)}
   catch(rpcErr){if(!/post_brand_product|function|schema cache|404/i.test(rpcErr.message||''))throw rpcErr;
    await SB.rpc('post_seller_product',{p_name:row.name,p_category:row.category,p_brand:row.brand,p_price:row.price,p_sale_price:row.sale_price,p_condition:row.condition,p_stock:row.stock,p_image_url:urls[0],p_description:[row.short,row.description,row.tags?'Tags: '+row.tags:'',row.sku?'SKU: '+row.sku:'',row.variants?'Variants: '+row.variants:'',row.delivery?'Delivery: '+row.delivery:''].filter(Boolean).join('\n\n')})}
   localStorage.removeItem('ml_brand_product_draft');toast('✓ Product submitted for ML approval');pageSeller();
  }catch(ex){err.textContent='Product was NOT submitted: '+errText(ex);btn.disabled=false;btn.textContent='Publish for ML approval'}});
}
ML.sellerOrderStatus=async(id,status)=>{try{await SB.rpc('seller_update_order_status',{p_order:id,p_status:status});toast('Order marked '+status);pageSeller()}catch(e){toast(e.message)}};

/* ---------- Checkout injection + split order ---------- */
function injectCheckout(){
 const form=$('#co-form');if(!form||form.dataset.mkt)return;form.dataset.mkt='1';
 const groups=cartGroups();const hasSeller=groups.some(g=>g.key!=='official');
 const panel=document.createElement('div');panel.className='panel-card co-card';panel.style.marginTop='20px';
 panel.innerHTML=`<h3><span class="co-num">★</span> ML Marketplace delivery & payment</h3>
  <div class="totals">${groups.map(g=>`<div class="row"><span>${esc(g.name)}</span><b>${money(g.subtotal)}</b></div>`).join('')}</div>
  <p><b>Delivery:</b></p>
  <label class="radio-card on"><input type="radio" name="mkt-delivery" value="seller" checked><span><b>Seller delivers</b><br><span class="mut">Each seller delivers their own items.</span></span></label>
  <label class="radio-card"><input type="radio" name="mkt-delivery" value="ml"><span><b>ML delivers</b><br><span class="mut">ML Marketplace handles delivery for the sellers.</span></span></label>
  <p><b>Payment:</b></p>
  <label class="radio-card on"><input type="radio" name="mkt-payment" value="escrow" checked><span><b>ML escrow (recommended)</b><br><span class="mut">Pay ML; money is released to the seller after delivery is confirmed.</span></span></label>
  <label class="radio-card"><input type="radio" name="mkt-payment" value="direct"><span><b>Pay seller directly</b><br><span class="mut">You pay each seller directly. Keep your receipt.</span></span></label>
  ${hasSeller?'<p class="mut small">Your order will be split by seller so each shop can monitor and fulfil only its own items.</p>':''}`;
 const btn=$('#co-btn');if(btn&&btn.parentNode)btn.parentNode.insertBefore(panel,btn);else form.appendChild(panel);
 form.addEventListener('submit',async e=>{
  if(!hasSeller)return;
  e.preventDefault();e.stopImmediatePropagation();
  const err=$('#co-err');const n=$('#cn').value.trim(),ph=$('#cp').value.trim(),ci=$('#cci').value.trim(),a=$('#ca').value.trim();
  if(!n||!ph||!ci||!a){err.textContent='Please fill in your name, phone, city and address.';return}
  const delivery=(form.querySelector('[name=mkt-delivery]:checked')||{}).value||'seller';
  const payment=(form.querySelector('[name=mkt-payment]:checked')||{}).value||'escrow';
  const items=cart.map(c=>{const p=prodById(c.id);return{product_id:p.id,name:p.name,opt:c.variant,qty:c.q,price:unitPrice(c),seller_id:p.seller_id||null}});
  const total=grandTotal();const b=$('#co-btn');b.disabled=true;b.textContent='Placing marketplace order…';
  try{
   const r=await SB.rpc('place_marketplace_order',{p_name:n,p_phone:ph,p_address:`${a}, ${ci}, ${co.state}`,
    p_items:items,p_total:total,p_delivery_method:delivery,p_payment_method:payment});
   const codes=(r&&r.codes)||[];cart=[];saveCart();renderChrome();
   app().innerHTML=`<div class="wrap"><div class="empty" style="margin-top:40px"><h2>✅ Marketplace order placed</h2>
   <p>Split by seller for fulfilment. Tracking: <b>${esc(codes.join(', ')||'sent on WhatsApp')}</b></p>
   <p>${payment==='escrow'?'Escrow: ML holds your payment and releases it to each seller after delivery.':'Direct payment: each seller will confirm payment details with you.'}</p>
   <a class="btn" href="track-order.html">Track order</a> <a class="btn ghost" href="shop.html">Continue shopping</a></div></div>`;
  }catch(ex){
   const msg=`Hello ML Marketplace! I would like to order:\n`+groups.map(g=>`\n${g.name}:\n`+g.items.map(({c,p})=>`- ${p.name} x${c.q} – ${money(unitPrice(c)*c.q)}`).join('\n')).join('\n')
    +`\n\nTotal before delivery: ${money(total)}\nDelivery: ${delivery==='ml'?'ML delivers':'Seller delivers'}\nPayment: ${payment}\nName: ${n}\nPhone: ${ph}\nAddress: ${a}, ${ci}, ${co.state}`;
   b.disabled=false;b.textContent='Place order';
   err.innerHTML='Marketplace order service is activating — <a target="_blank" rel="noopener" href="'+waLink(msg)+'"><b>send this split order on WhatsApp</b></a> and Customer Success will confirm it. ('+esc(ex.message)+')';
  }
 },true);
}
function injectProduct(){
 const id=new URLSearchParams(location.search).get('id');const p=prodById(id);if(!p)return;markViewed(p.id);
 const host=$('.pdp > div:last-child')||$('.pdp');if(!host||host.querySelector('.mkt-seller-card'))return;
 const s=sellerOf(p);const div=document.createElement('div');div.className='panel-card mkt-seller-card';
 div.innerHTML=`<h3>${s?'✓ Verified seller':'✓ Official store'}</h3><p><b>${esc(sellerName(p))}</b>${s?` · ${esc(s.city||'')}, ${esc(s.state||'')}`:' · ML Hairline quality wigs'}</p>
 <p class="mut small">${esc(mcatOf(p))} · ${esc(p.condition||'New')} · Escrow or direct payment · Seller or ML delivery</p>
 <a class="btn ghost sm" href="shop.html?seller=${encodeURIComponent(p.seller_id||'official')}">More from this seller</a>`;
 host.appendChild(div);
}


/* ---------- Track Order with map ---------- */
pageTrack=function(){
 const demo=new URLSearchParams(location.search).get('demo');
 app().innerHTML=`<div class="wrap track-wrap"><div style="padding-top:30px"><div class="eyebrow">ML Marketplace tracking</div><h1>Track my order</h1>
 <p class="lede">Enter your tracking number and phone. See seller → ML hub → you, ETA, timeline and escrow status.</p></div>
 <div class="panel-card track-lookup"><form id="track-form"><div class="form-grid">
 <div class="field"><label for="tc">Tracking number</label><input id="tc" required placeholder="ML-XXXXXX" value="${demo?'ML-DEMO':''}"></div>
 <div class="field"><label for="tp">Phone number</label><input id="tp" type="tel" inputmode="tel" autocomplete="tel" required></div></div>
 <button class="btn">Track order</button> <button class="btn ghost" type="button" id="track-demo">View example map</button>
 <p class="mut" id="track-msg" role="status"></p></form></div><div id="track-res"></div></div>`;
 const stages=['received','confirmed','packed','shipped','out_for_delivery','delivered'];
 const stageIdx=st=>{const x=String(st||'received').toLowerCase().replace(/[\s-]+/g,'_');const i=stages.indexOf(x);return i<0?(x==='processing'?1:0):i};
 const render=(o,example)=>{
  const idx=stageIdx(o.status),pct=Math.round(idx/(stages.length-1)*100);
  const escrow=o.escrow_status||(o.payment_method==='direct'?'direct':o.payment_method==='escrow'?'held':'');
  const eta=o.eta||o.estimated_delivery||(idx>=5?'Delivered':idx>=4?'Arriving today':idx>=3?'Estimated 1–2 days':'ETA confirmed after dispatch');
  $('#track-res').innerHTML=`<section class="track-layout">
   <div class="panel-card track-map-card"><div class="row"><b>${example?'Example route — labelled demo':'Live order route'}</b><span class="pill">${esc(String(o.status||'received').replace(/_/g,' '))}</span></div>
   <div class="track-map" role="img" aria-label="Map route from seller to ML hub to buyer">
    <svg viewBox="0 0 640 360" preserveAspectRatio="none" aria-hidden="true"><path class="track-road" d="M70 285 C180 170 250 300 340 190 S520 90 575 80"/><path class="track-route" d="M70 285 C180 170 250 300 340 190 S520 90 575 80" style="stroke-dashoffset:${100-pct}"/></svg>
    <span class="track-pin seller" style="left:8%;top:72%">🏪<b>Seller</b></span>
    <span class="track-pin hub" style="left:50%;top:45%">ML<b>Hub</b></span>
    <span class="track-pin buyer" style="left:87%;top:16%">📍<b>You</b></span>
    <span class="track-rider" style="left:${8+pct*.79}%;top:${72-pct*.56}%">🛵</span>
   </div><p class="mut small">${example?'Example only — real orders use seller, hub and delivery status from your order. Live rider GPS activates with the rider/logistics connection.':'Route position follows your order status. Live rider GPS activates with the rider/logistics connection.'}</p></div>
   <div class="panel-card"><div class="row"><b>${esc(o.tracking_code||'Order')}</b><b>${o.total!=null?money(o.total):''}</b></div>
   <p class="mut">ETA: <b>${esc(eta)}</b><br>Delivery: <b>${esc(o.delivery_method==='ml'?'ML delivers':o.delivery_method==='seller'?'Seller delivers':'Confirmed at checkout')}</b><br>
   Payment: <b>${esc(o.payment_method||'escrow')}</b>${escrow?' · Escrow: <b>'+esc(escrow)+'</b>':''}</p>
   <ol class="track-timeline">${stages.map((st,i)=>`<li class="${i<=idx?'on':''}"><span>${i<idx?'✓':i+1}</span><div><b>${esc(st.replace(/_/g,' '))}</b><small>${i<idx?'Completed':i===idx?'Current stage':'Pending'}</small></div></li>`).join('')}</ol>
   ${o.items?`<p class="mut small">${(Array.isArray(o.items)?o.items:[]).map(it=>esc(it.name)+' x'+esc(it.qty||1)).join(', ')}</p>`:''}
   ${escrow==='held'?`<button class="btn" id="confirm-delivery" type="button">I received my order — release escrow</button><p class="mut small" id="confirm-msg"></p>`:escrow==='released'?'<p class="note"><b>Escrow released ✓</b> Seller has been paid.</p>':''}
   <p><a class="btn ghost sm" target="_blank" rel="noopener" href="${waLink('Hello ML Marketplace, I need help with order '+(o.tracking_code||''))}">Contact Customer Success</a></p>
   </div></section>`;
  const btn=$('#confirm-delivery');if(btn)btn.onclick=async()=>{btn.disabled=true;const m=$('#confirm-msg');
   if(example){m.textContent='Example: in a real order this confirms delivery and releases escrow to the seller.';return}
   try{await SB.rpc('buyer_confirm_delivery',{p_code:o.tracking_code});m.textContent='Delivery confirmed — escrow released ✓'}
   catch(e){m.innerHTML='Confirm on WhatsApp so Customer Success can release escrow: <a target="_blank" rel="noopener" href="'+waLink('Hello ML Marketplace, I received order '+(o.tracking_code||'')+'. Please release escrow.')+'"><b>Confirm received</b></a>'}};
 };
 $('#track-demo').onclick=()=>render({tracking_code:'ML-DEMO',status:'out_for_delivery',total:85000,delivery_method:'ml',payment_method:'escrow',escrow_status:'held',items:[{name:'Example product',qty:1}]},true);
 if(demo)$('#track-demo').click();
 $('#track-form').addEventListener('submit',async e=>{e.preventDefault();const m=$('#track-msg');m.textContent='Checking…';
  try{const r=await SB.rpc('track_order',{p_code:$('#tc').value.trim(),p_phone:$('#tp').value.trim()});const o=Array.isArray(r)?r[0]:r;
   if(!o){m.textContent='We could not find an order with those details.';return}m.textContent='';render(o,false)}
  catch(ex){m.textContent='Tracking is not available right now. Try the example map or message Customer Success.'}});
};

/* ---------- Super Admin: Verify Sellers & Products ---------- */
let verifyCounts={sellers:0,products:0};
async function refreshVerifyCounts(){
 try{await SB.ensureSession();const a=await SB.select('sellers','select=id&kyc_status=eq.pending');verifyCounts.sellers=Array.isArray(a)?a.length:0}catch(e){}
 try{const a=await SB.select('products','select=id&moderation_status=eq.pending');verifyCounts.products=Array.isArray(a)?a.length:0}catch(e){}
 $$('.verify-badge').forEach(b=>{const n=verifyCounts.sellers+verifyCounts.products;b.textContent=n;b.hidden=!n});
 return verifyCounts;
}
function injectAdmin(){
 const nav=document.querySelector('.admin-side nav');if(!nav||nav.dataset.mkt)return;nav.dataset.mkt='1';
 const g=document.createElement('div');g.className='admin-nav-group verify-nav';
 g.innerHTML='<span>Marketplace</span><button class="verify-btn" data-mkt-sec="verify">✓ Verify Sellers & Products <span class="verify-badge" hidden>0</span></button><button data-mkt-sec="users">Users board</button><button data-mkt-sec="commission">Commission</button>';
 nav.prepend(g);
 g.querySelectorAll('[data-mkt-sec]').forEach(b=>b.onclick=()=>{nav.querySelectorAll('button').forEach(x=>x.classList.remove('on'));b.classList.add('on');
  const side=$('#admin-side');if(side)side.classList.remove('open');const sc=$('#admin-scrim');if(sc)sc.hidden=true;
  adminMarketplace(b.dataset.mktSec)});
 const logo=document.querySelector('.admin-logo .ml-word');if(logo)logo.innerHTML='ML MARKETPLACE<em>.</em>';
 refreshVerifyCounts();
 const dashObs=setInterval(()=>{const main=$('#admin-main');if(main&&main.querySelector('h1')&&/Dashboard/.test(main.querySelector('h1').textContent)&&!main.querySelector('.verify-cta')){
  main.querySelector('.admin-page-head')?.insertAdjacentHTML('afterend',`<div class="panel-card verify-cta"><div><h3>✓ Verify Sellers & Products</h3><p class="mut">Approve strict-KYC sellers and product uploads before they go live. <span class="verify-badge" hidden>0</span> pending.</p></div><button class="btn verify-btn" type="button" onclick="ML.openVerify()">Open verification queue</button></div>`);
  refreshVerifyCounts();clearInterval(dashObs)}},500);setTimeout(()=>clearInterval(dashObs),10000);
}
ML.openVerify=()=>adminMarketplace('verify');
async function adminMarketplace(sec){
 const main=$('#admin-main');if(!main)return;main.innerHTML='<p class="mut">Loading marketplace…</p>';
 await loadMarketplace();
 if(sec==='commission'){
  main.innerHTML=`<div class="admin-page-head"><div><div class="eyebrow">ML Marketplace</div><h1>Commission by category</h1><p class="mut">Editable. Charged only when a seller sells.</p></div></div>
  <form id="comm-form" class="panel-card"><div class="form-grid">${MCATS.map(c=>`<div class="field"><label>${esc(c[0])} (%)</label><input type="number" step="0.1" min="0" max="50" data-rate="${esc(c[0])}" value="${rates[c[0]]??8}"></div>`).join('')}</div>
  <p class="mut" id="comm-msg"></p><button class="btn">Save commission rates</button></form>`;
  $('#comm-form').addEventListener('submit',async e=>{e.preventDefault();$$('#comm-form [data-rate]').forEach(i=>{rates[i.dataset.rate]=+i.value||0});
   try{const s=await SB.select('settings','select=*&id=eq.1');const row=s[0]||{};const content={...(row.content||{}),marketplace_commission:rates};
    await SB.update('settings','id=eq.1',{content});DB.settings={...row,content};
    for(const[k,v]of Object.entries(rates)){try{await SB.rpc('set_commission_rule',{p_category:k,p_rate:v})}catch(x){}}
    $('#comm-msg').textContent='Saved.'}catch(ex){$('#comm-msg').textContent=ex.message}});
  return;
 }
 if(sec==='users'){
  let users=[],sellerRows=[],loadErrors=[];
  try{await SB.ensureSession()}catch(e){loadErrors.push('Login: '+errText(e))}
  try{users=await SB.select('profiles','select=*&order=created_at.desc')}catch(e){loadErrors.push('Customers: '+errText(e))}
  try{sellerRows=await SB.select('sellers','select=*&order=created_at.desc')}catch(e){loadErrors.push('Sellers: '+errText(e))}
  main.innerHTML=`<div class="admin-page-head"><div><div class="eyebrow">Super Admin</div><h1>Users board</h1><p class="mut">Monitor customers and sellers. Suspend a seller shop instantly.</p></div></div>${loadErrors.length?`<p class="note" role="alert">Could not load: ${esc(loadErrors.join(' · '))}</p>`:''}<p class="mut" id="admin-action-msg" role="alert"></p>
  <div class="panel-card table-wrap"><h3>Sellers</h3><table><thead><tr><th>Shop</th><th>Owner</th><th>Status</th><th></th></tr></thead><tbody>
  ${sellerRows.map(x=>`<tr><td><b>${esc(x.shop_name||'')}</b><br><span class="mut small">${esc(x.category||'')} · ${esc(x.city||'')}, ${esc(x.state||'')}</span></td><td>${esc(x.owner_name||'')}<br><span class="mut small">${esc(x.phone||'')}</span></td><td><span class="pill">${esc(x.kyc_status||'pending')}</span>${x.registration_stage?`<br><span class="mut small">${esc(x.registration_stage==='account_created'?'KYC incomplete':'KYC complete')}</span>`:''}</td>
  <td>${x.kyc_status==='suspended'?`<button class="btn sm" onclick="ML.approveSeller('${esc(x.id)}','approved','users')">Reactivate</button>`:`<button class="btn ghost sm" onclick="ML.approveSeller('${esc(x.id)}','suspended','users')">Suspend</button>`}</td></tr>`).join('')||'<tr><td colspan="4" class="mut">No sellers yet — run marketplace SQL and invite sellers to register.</td></tr>'}</tbody></table></div>
  <div class="panel-card table-wrap" style="margin-top:16px"><h3>Customers</h3><table><thead><tr><th>Name</th><th>Contact</th><th>Joined</th></tr></thead><tbody>
  ${users.map(u=>`<tr><td><b>${esc(u.full_name||'Customer')}</b></td><td>${esc(u.email||'')}<br><span class="mut small">${esc(u.phone||'')}</span></td><td>${u.created_at?esc(new Date(u.created_at).toLocaleDateString('en-NG')):''}</td></tr>`).join('')||'<tr><td colspan="3" class="mut">No customer profiles loaded.</td></tr>'}</tbody></table></div>`;
  return;
 }
 /* verify queue: sellers + products together */
 let sellerRows=[],prodRows=[],loadErrors=[];
 try{await SB.ensureSession()}catch(e){loadErrors.push('Login: '+errText(e))}
 try{sellerRows=await SB.select('sellers','select=*&order=created_at.desc')}catch(e){loadErrors.push('Seller queue: '+errText(e))}
 try{prodRows=await SB.select('products','select=*&moderation_status=eq.pending&order=created_at.desc')}catch(e){loadErrors.push('Product queue: '+errText(e))}
 const pendingSellers=sellerRows.filter(x=>(x.kyc_status||'pending')==='pending');
 verifyCounts={sellers:pendingSellers.length,products:prodRows.length};refreshVerifyCounts();
 main.innerHTML=`<div class="admin-page-head"><div><div class="eyebrow">Super Admin · Verification</div><h1>✓ Verify Sellers & Products</h1>
 <p class="mut">Approve the person/company first. Approval marks them verified, activates Brand Dashboard on their account, and unlocks product posting.</p></div>
 <span class="pill warn">${pendingSellers.length+prodRows.length} pending</span></div>${loadErrors.length?`<p class="note" role="alert">Verification queue could not load: ${esc(loadErrors.join(' · '))} <button class="btn ghost sm" type="button" onclick="ML.openVerify()">Retry</button></p>`:''}<p class="mut" id="admin-action-msg" role="alert" style="color:var(--danger)"></p>
 <div class="mkt-kpis"><div class="panel-card"><span>Sellers awaiting KYC</span><b>${pendingSellers.length}</b></div>
 <div class="panel-card"><span>Products awaiting approval</span><b>${prodRows.length}</b></div>
 <div class="panel-card"><span>Approved sellers</span><b>${sellerRows.filter(x=>x.kyc_status==='approved').length}</b></div>
 <div class="panel-card"><span>Suspended</span><b>${sellerRows.filter(x=>x.kyc_status==='suspended').length}</b></div></div>
 <section class="block"><h2>1 · Verify people uploading products (strict KYC)</h2>
 ${pendingSellers.length?pendingSellers.map(x=>`<div class="panel-card mkt-order"><div class="row"><b>${esc(x.shop_name||'Shop')}</b><span class="pill warn">KYC pending</span></div>
  <div class="mut small">${esc(x.owner_name||'')} · ${esc(x.phone||'')} · ${esc(x.email||'')} · ${esc(x.category||'')} · ${esc(x.city||'')}, ${esc(x.state||'')}</div>
  <div class="mut small">Type: <b>${x.cac_number?'Company / brand':'Individual'}</b> · Account: ${esc(x.email||'email not stored')}</div>
  <div class="mut small">Registration: <b>${x.registration_stage==='account_created'?'Account created — KYC incomplete (approve locked)':x.registration_stage==='complete'?'KYC complete — ready to approve':'KYC submitted'}</b></div><div class="mut small">CAC: ${esc(x.cac_number||'not required for individual')} · ID: ${esc(x.id_type||'—')} ${x.id_number?'('+esc(String(x.id_number).slice(0,3))+'•••)':''} · Bank: ${esc(x.bank_name||'—')} · ${esc(x.bank_account_name||'—')}</div>
  <div class="buy-row"><button class="btn sm" ${x.registration_stage==='account_created'?'disabled title="Brand owner must complete KYC first"':''} onclick="ML.approveSeller('${esc(x.id)}','approved')">${x.registration_stage==='account_created'?'🔒 Complete KYC before approval':'✓ Approve & activate Brand Dashboard'}</button>
  <button class="btn ghost sm" onclick="ML.approveSeller('${esc(x.id)}','rejected')">Reject</button>
  <button class="btn ghost sm" onclick="ML.approveSeller('${esc(x.id)}','suspended')">Suspend</button></div></div>`).join('')
  :'<div class="empty">No sellers waiting for KYC verification.</div>'}</section>
 <section class="block"><h2>2 · Approve product uploads</h2>
 ${prodRows.length?prodRows.map(x=>`<div class="panel-card mkt-order"><div class="row"><b>${esc(x.name||'Product')}</b><span>${money(eff(x.price,x.sale_price))}</span></div>
  <div class="mut small">${esc(sellerName(x))} · ${esc(mcatOf(x))} · ${esc(x.condition||'New')} · ${esc(x.location_state||'')}</div>
  ${x.image_url?`<img src="${esc(x.image_url)}" alt="" style="width:120px;height:120px;object-fit:cover;border-radius:14px;margin:10px 0">`:''}
  <p class="mut small">${esc(x.description||'')}</p>
  <div class="buy-row"><button class="btn sm" onclick="ML.moderateProduct('${esc(x.id)}','approved')">✓ Approve product</button>
  <button class="btn ghost sm" onclick="ML.moderateProduct('${esc(x.id)}','rejected')">Reject</button>
  <button class="btn ghost sm" onclick="ML.editPendingProduct('${esc(x.id)}')">Edit</button></div>
  <form class="edit-pending" id="edit-${esc(x.id)}" hidden><div class="form-grid">
   <div class="field"><label>Name</label><input name="name" value="${esc(x.name||'')}"></div>
   <div class="field"><label>Category</label><select name="marketplace_category">${MCATS.map(c=>`<option ${mcatOf(x)===c[0]?'selected':''}>${esc(c[0])}</option>`).join('')}</select></div>
   <div class="field"><label>Price (₦)</label><input name="price" type="number" min="1" value="${esc(x.price||'')}"></div>
   <div class="field"><label>Sale price (₦)</label><input name="sale_price" type="number" min="0" value="${esc(x.sale_price||0)}"></div></div>
   <div class="field"><label>Description</label><textarea name="description">${esc(x.description||'')}</textarea></div>
   <button class="btn sm">Save edit</button> <span class="mut small"></span></form></div>`).join('')
  :'<div class="empty">No product uploads waiting for approval.</div>'}</section>`;
 $$('.edit-pending').forEach(f=>f.addEventListener('submit',async e=>{e.preventDefault();const id=f.id.replace('edit-','');const fd=new FormData(f);
  const row={name:String(fd.get('name')||'').trim(),marketplace_category:String(fd.get('marketplace_category')||''),price:+fd.get('price')||0,sale_price:+fd.get('sale_price')||0,description:String(fd.get('description')||'').trim()};
  try{await SB.update('products','id=eq.'+id,row);toast('Product updated');adminMarketplace('verify')}catch(ex){f.querySelector('span').textContent=ex.message}}));
}
ML.editPendingProduct=id=>{const f=document.getElementById('edit-'+id);if(f){f.hidden=!f.hidden;if(!f.hidden)f.scrollIntoView({behavior:'smooth',block:'center'})}};
ML.approveSeller=async(id,st,back)=>{const msg=$('#admin-action-msg');if(msg){msg.style.color='var(--danger)';msg.textContent=''}
 const btns=$$('button');btns.forEach(b=>b.disabled=true);
 try{await SB.ensureSession();const r=await SB.rpc('admin_set_seller_kyc',{p_seller:id,p_status:st,p_notes:st==='approved'?'Approved: Brand Dashboard activated and product posting unlocked.':''});
  const got=Array.isArray(r)?r[0]:r;if(!got||got.kyc_status!==st)throw new Error('ML did not confirm the seller status change. Refresh the queue and retry.');
  toast(st==='approved'?'✓ Seller verified — Brand Dashboard activated':st==='suspended'?'Seller suspended':'Seller '+st);
  await refreshVerifyCounts();await adminMarketplace(back||'verify');
  const done=$('#admin-action-msg');if(done){done.style.color='var(--green2)';done.textContent=st==='approved'?'✓ Approved. The seller must sign in with the same account; Brand Dashboard is active and Post a product is unlocked.':'Seller status updated to '+st+'.'}
 }catch(e){btns.forEach(b=>b.disabled=false);const text='Approval did NOT work: '+errText(e);if(msg)msg.textContent=text;toast(text)}};
ML.moderateProduct=async(id,st)=>{const msg=$('#admin-action-msg');try{await SB.ensureSession();const r=await SB.rpc('admin_moderate_product',{p_product:id,p_status:st});const got=Array.isArray(r)?r[0]:r;if(!got||got.moderation_status!==st)throw new Error('ML did not confirm the product status change.');toast('Product '+st);await adminMarketplace('verify')}catch(e){const text='Product action did NOT work: '+errText(e);if(msg)msg.textContent=text;toast(text)}};

const origAssist=assistAnswer;
assistAnswer=function(qRaw){
 const raw=String(qRaw||''),q=raw.toLowerCase();
 const jump=(href,label,ghost)=>`<a class="btn ${ghost?'ghost ':''}sm" href="${esc(href)}">${esc(label)}</a>`;
 if(/password|otp|one[- ]time code|\bnin\b|\bbvn\b|card (number|details)|bank (pin|password)|seed phrase|private key/.test(q))
  return {text:'Please never share your password, OTP, NIN, BVN, card details, bank PIN, seed phrase or private key with ML Assistant, any seller, or anyone on WhatsApp. ML will never ask for them here. If someone asked you, stop and contact our team.',handoff:true};
 const custom=(assistantCfg().faqs||[]).find(f=>f&&f.q&&f.a&&q.includes(String(f.q).toLowerCase()));
 if(custom)return {text:custom.a};
 if(/pay small|instal|install|part payment|deposit/.test(q))
  return {text:'Payment is in full on ML Marketplace — ML escrow (released after delivery is confirmed) or direct to the seller. There is no instalment option.',html:jump('shop.html','Shop marketplace')};
 if(/add product|upload|post.*product|product image|gallery|listing photo/.test(q))
  return {text:'Brand Owners: sign in with your approved account, open Brand Dashboard, tap Add product, upload up to 8 images (the first is the main photo), then add title, category, price, stock and description and Publish. ML approves every product before it shows publicly.',html:jump('seller.html','Open Brand Dashboard')+' '+jump('account.html?next=seller.html','Sign in',1)};
 if(/kyc|verif|approval|approve|pending|how long.*(brand|seller)|documents?/.test(q))
  return {text:'Brand verification: create a Brand / Business Owner account, complete the KYC form, and ML Super Admin reviews it. Approval stays locked until KYC is complete; once approved, that same account activates Brand Dashboard and product posting unlocks. Never send identity documents to a seller or on WhatsApp — only through the official verification form.',html:jump('sell.html','Complete verification')+' '+jump('seller.html','Check my status',1)};
 if(/brand orders?|seller orders?|my orders.*(brand|seller)|earnings|sales dashboard/.test(q))
  return {text:'Approved Brand Owners see only their own orders in Brand Dashboard and move each order through confirmed → packed → shipped → delivered. Earnings there show sales less the category commission.',html:jump('seller.html','Open Brand Dashboard')};
 if(/commission|payout|pay ?out|when.*(paid|pay seller)|seller.*paid/.test(q)){
  const list=Object.entries(rates).slice(0,8).map(([k,v])=>k+' '+v+'%').join(' · ');
  return {text:'Commission is charged by category ('+list+'). With escrow, ML releases the seller’s money after the buyer confirms delivery; with direct payment the buyer pays the seller directly. Payout timing and method are confirmed with Customer Success — never pay a fee to “release” a payout.',html:jump('seller.html','Brand Dashboard')+' '+jump('faq.html','Seller FAQ',1)}}
 if(/sell|seller|brand owner|business owner|open.*shop|register.*(shop|brand)|become.*vendor/.test(q))
  return {text:'To sell: create an account and choose Brand / Business Owner (not Customer), complete KYC verification, and wait for ML approval. Your Brand Dashboard then activates on that same account so you can upload products with images and monitor only your own orders.',html:jump('account.html?mode=signup&type=brand&next=sell.html','Create Brand Owner account')+' '+jump('seller.html','Brand Dashboard',1)};
 if(/account|sign in|log ?in|sign up|register|forgot|email confirm/.test(q))
  return {text:'Create an account as Customer to buy, or Brand / Business Owner to sell. If you confirmed your email and landed on an error page, your account may already be verified — just sign in. Never share your password or OTP with anyone.',html:jump('account.html','My account')+' '+jump('account.html?mode=signup','Create account',1)};
 if(/return|refund|exchange|dispute|damaged|wrong item|not received|complaint/.test(q))
  return {text:'For returns, refunds or a dispute, keep the item and packaging, note your tracking number, and contact Customer Success promptly so we can check the order and escrow status. If you paid by escrow, do not confirm delivery until the issue is resolved.',html:jump('policies.html#returns','Returns policy')+' '+jump('track-order.html','Track order',1),handoff:true};
 if(/track|order status|where is my order|eta|rider/.test(q))
  return {text:'Track with your tracking number and phone number to see seller → ML hub → you, the delivery timeline, ETA and escrow status. When your order arrives, confirm receipt there to release escrow.',html:jump('track-order.html','Track my order')};
 if(/escrow|direct payment|pay.*seller|payment method|paystack|card payment|bank transfer/.test(q))
  return {text:'At checkout choose ML escrow (recommended — you pay ML and we release the money to the seller after delivery is confirmed) or pay the seller directly. Payment is in full; card payment is coming soon, so follow the transfer instructions shown at checkout and keep your receipt. Never pay extra fees outside checkout.',html:jump('checkout.html','Go to checkout')+' '+jump('faq.html','Payment FAQ',1)};
 if(/cart|checkout|buy now|place.*order|how.*buy|order now/.test(q))
  return {text:'Add items to cart (split by seller if you buy from more than one shop), then checkout in steps: details, delivery choice, escrow or direct payment, and place order. You will see the full total, including delivery, before you pay.',html:jump('cart.html','View cart')+' '+jump('shop.html','Continue shopping',1)};
 if(/deliver|shipping|lagos|ogun|oyo|ondo|osun|ekiti|worldwide|outside nigeria/.test(q)){
  const fees=deliveryFees();const st=Object.keys(fees).find(x=>q.includes(x.toLowerCase()));
  return {text:(st?`ML Hairline delivery to ${st} is ${money(fees[st])}, shown at checkout before you pay. `:'')+'On ML Marketplace each order can use seller delivery or ML delivery, chosen at checkout with the fee shown before payment. Fees/timing for other states and worldwide are confirmed on WhatsApp before you pay.',html:jump('track-order.html','Track order')+' '+jump('faq.html','Delivery FAQ',1)}}
 if(/currency|usd|dollar|ghs|cedi|exchange rate|naira/.test(q))
  return {text:'Prices are based in Nigerian naira (₦). Use the ₦ / $ / GH₵ switcher to view converted prices at the live rate; checkout settlement is in naira by transfer until USD/GHS receiving is switched on.',html:jump('shop.html','Shop with prices')};
 if(/polic|terms|privacy|faq|contact|about ml|who are you/.test(q))
  return {text:'You can read our policies, terms and FAQs, or contact the team. ML Marketplace connects buyers with verified brands; ML Hairline is our official beauty store inside the marketplace.',html:jump('policies.html','Policies')+' '+jump('faq.html','FAQ',1)+' '+jump('contact.html','Contact',1)};
 const catMap=[[/kid|toy|children/,'Kids & Toys'],[/\bbag|handbag|backpack/,'Bags'],[/cloth|dress|shirt|fashion/,'Clothes'],[/shoe|sneaker|sandal/,'Shoes'],[/phone|tablet|laptop|electronic|tv\b|computing/,'Phones & Electronics'],[/hair|wig|beauty|cosmetic/,'Beauty & Hair'],[/home|kitchen|furniture|appliance/,'Home'],[/grocer|food/,'Groceries'],[/baby/,'Baby Products'],[/sport|fitness|gym/,'Sports & Fitness'],[/car|automotive|auto part/,'Automotive']];
 const catHit=catMap.find(([re])=>re.test(q));
 const budget=q.match(/(\d+(?:\.\d+)?)\s*k\b/)||q.match(/(?:budget|under|below|max|₦|n)\s*([\d,]{4,})/);
 if(budget||/recommend|suggest|which.*buy|choose for me|best.*(deal|price)/.test(q)){
  const max=budget?(budget[0].includes('k')?parseFloat(budget[1])*1000:parseInt(budget[1].replace(/,/g,''))):Infinity;
  let list=approvedProducts().filter(p=>eff(p.price,p.sale_price)<=max);
  if(catHit)list=list.filter(p=>mcatOf(p)===catHit[1]);
  if(/luxury/.test(q))list=list.filter(p=>/luxury/i.test(p.category||''));
  if(/affordable|cheap/.test(q))list=list.filter(p=>/affordable/i.test(p.category||''));
  if(!list.length)list=[...approvedProducts()].sort((a,b)=>eff(a.price,a.sale_price)-eff(b.price,b.sale_price));
  return {text:(max===Infinity?'Here are popular picks. Tell me a category and budget (for example “shoes under 50k”) and I will narrow it down.':'Within '+moneyNGN(max)+(catHit?' in '+catHit[1]:'')+', these are your best options:'),html:assistProducts(list)+(catHit?'<p>'+jump('shop.html?mcat='+encodeURIComponent(catHit[1]),'See more '+catHit[1])+'</p>':'')};
 }
 if(/search|find|looking for|show me|shop|categor/.test(q)||catHit){
  const term=(raw.match(/(?:search(?: for)?|find|looking for|show me)\s+(.+)/i)||[])[1];
  if(term&&term.trim().length>1&&!/categor/.test(q))return {text:'Here is the shop filtered for “'+term.trim()+'”. Use category, price, seller and location filters to narrow it down.',html:jump('shop.html?q='+encodeURIComponent(term.trim()),'See results')};
  if(catHit)return {text:'Shop '+catHit[1]+' from verified sellers, with escrow or direct payment and seller or ML delivery.',html:jump('shop.html?mcat='+encodeURIComponent(catHit[1]),'Shop '+catHit[1])+' '+jump('shop.html','All categories',1)};
  return {text:'ML Marketplace categories include '+MCATS.slice(0,8).map(c=>c[0]).join(', ')+' and more. Tap Shop, then filter by category, price, seller or location — or tell me what you are looking for.',html:jump('shop.html','Shop all categories')};
 }
 if(/price|cost|how much|deal|discount|sale/.test(q))
  return {text:'Current popular products with honest prices and red discount slash where a real sale price exists:',html:assistProducts(recommended(3))+'<p>'+jump('shop.html?sale=1','See deals')+'</p>'};
 if(/hairline|official store|wig|unit|lace|bounce|braid/.test(q))
  return {text:'ML Hairline is the official beauty store inside ML Marketplace — quality units with real photos, escrow or direct payment, and delivery fees shown at checkout.',html:jump('shop.html?mcat='+encodeURIComponent('Beauty & Hair'),'Shop Beauty & Hair')+' '+jump('collections.html','Hair collections',1)};
 if(/human|agent|team|whatsapp|talk|call|help me/.test(q))
  return {text:'Of course — our team can continue on WhatsApp with this conversation.',handoff:true};
 if(/^(hello|hi|hey|good|please)\b/.test(q))
  return {text:'Hello, welcome to ML Marketplace. I can help with shopping, recommendations, cart and checkout, escrow, delivery, tracking, returns, accounts, Brand Owner selling, KYC, product uploads, orders, commission, payout, currency and policies. What do you need?'};
 return {text:'I can help with shopping and categories, recommendations, cart and checkout, escrow or direct payment, delivery, tracking, returns, accounts, selling as a Brand Owner, KYC, adding products, brand orders, commission, payout, currency and policies. Try one of the quick options, or our team on WhatsApp can take it from here.',handoff:true};
};
/* ---------- Routing ---------- */
const origRenderPage=renderPage;
renderPage=async function(){
 const page=document.body.dataset.page;
 if(page==='sell'){await pageSell();initMotion(document);return}
 if(page==='seller'){await pageSeller();initMotion(document);return}
 await origRenderPage();
 if(page==='checkout'){injectCheckout();let n=0;const t=setInterval(()=>{injectCheckout();if($('#co-form')&&$('#co-form').dataset.mkt||++n>20)clearInterval(t)},300)}
 if(page==='product')injectProduct();
 if(page==='admin')injectAdmin();
};
document.addEventListener('DOMContentLoaded',()=>{
 if(document.body.dataset.page==='admin'){setInterval(injectAdmin,700)}
});
window.MLMkt={loadMarketplace,ensureBrandPending,cartGroups,rates:()=>rates,sellers:()=>sellers,sellerMe:()=>sellerMe,ready:()=>mktReady};
})();
