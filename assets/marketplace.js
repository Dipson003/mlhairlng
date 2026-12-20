'use strict';
/* ML Marketplace Phase 1 — universal multi-vendor layer.
   ML Hairline remains the official store (products with no seller_id).
   Seller features light up fully after ML-MARKETPLACE-COMPLETE.sql is run;
   before that, registration is saved as pending on-device + sent by WhatsApp. */
(function(){
/* Royal Navy + Amber is the site palette; clear any old preview choice. */
try{localStorage.removeItem('ml_palette');document.documentElement.dataset.palette='royal';}catch(e){}
const MCATS=[['Electronics','📺'],['Phones & Tablets','📱'],['Fashion','👗'],['Beauty & Hair','💇🏾‍♀️'],['Home & Kitchen','🏠'],['Appliances','🧊'],['Computing','💻'],['Sports & Fitness','🏋🏾'],['Baby Products','🍼'],['Groceries','🛒'],['Automotive','🚗'],['Other','✨']];
const DEF_RATES={Electronics:5,'Phones & Tablets':5,Computing:5,'Home & Kitchen':8,Appliances:8,Fashion:10,'Beauty & Hair':10,'Sports & Fitness':8,'Baby Products':8,Groceries:5,Automotive:8,Other:8};
let sellers=[],rates={...DEF_RATES},mktReady=false,sellerMe=null;
const mcatOf=p=>p.marketplace_category||(/luxury|braid|affordable|bounce|hair|wig/i.test((p.category||'')+' '+(p.name||''))?'Beauty & Hair':'Other');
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
 try{const s=await SB.select('seller_public','select=*&order=shop_name.asc');if(Array.isArray(s)){sellers=s;mktReady=true}}catch(e){}
 try{const r=await SB.select('commission_rules','select=*');if(Array.isArray(r))r.forEach(x=>{rates[x.category]=+x.rate})}catch(e){}
 const saved=(settings().content||{}).marketplace_commission;if(saved&&typeof saved==='object')rates={...rates,...saved};
 if(SB.user()){try{const me=await SB.rpc('my_seller',{});sellerMe=Array.isArray(me)?me[0]:(me&&me.id?me:null)}catch(e){}}
}
const origLoadData=loadData;
loadData=async function(){await origLoadData();await loadMarketplace()};

/* ---------- Chrome / branding ---------- */
const origChrome=renderChrome;
renderChrome=function(){origChrome();if(document.body.dataset.page==='admin')return;
 document.title=document.title.replace(/ML Hairline/g,'ML Marketplace');
 $$('.ml-word').forEach(el=>{el.innerHTML='ML MARKETPLACE<em>.</em>'});
 const mid=$('.top-mid');if(mid&&/Quality wigs|Affordable luxury/.test(mid.textContent))mid.textContent='Everybody can sell · Verified sellers · Escrow available';
 const left=$('.wm-left');if(left)left.innerHTML='<a href="shop.html">Shop</a><a href="sell.html">Sell on ML</a><a href="seller.html">Seller Centre</a>';
 const mega=$('#browse-menu');if(mega){const col=mega.querySelector('.mega-col');if(col)col.innerHTML='<h4>All categories</h4>'+MCATS.map(c=>`<a href="shop.html?mcat=${encodeURIComponent(c[0])}">${c[1]} ${esc(c[0])}</a>`).join('')}
 const foot=$('#site-foot');if(foot&&!foot.dataset.mkt){foot.dataset.mkt='1';
  foot.querySelectorAll('a').forEach(a=>{if(a.textContent.trim()==='Collections')a.outerHTML='<a href="sell.html">Sell on ML Marketplace</a>'});
  const blurb=foot.querySelector('p');if(blurb&&/wig|hair/i.test(blurb.textContent))blurb.textContent='ML Marketplace — everybody can sell. Verified brands and companies, escrow or direct payment, seller or ML delivery. ML Hairline is our official beauty store.'}
 const nav=$('#mainnav');if(nav&&!nav.dataset.mkt){nav.dataset.mkt='1';nav.insertAdjacentHTML('beforeend','<a href="sell.html">Sell on ML</a><a href="seller.html">Seller Centre</a>')}
 const bottom=$('.bottom-nav, .mobile-nav, nav.bottom');if(bottom&&!bottom.dataset.mkt){bottom.dataset.mkt='1'}
};

/* ---------- Homepage ---------- */
pageHome=function(){
 const prods=approvedProducts();const heroImg=(DB.hero_slides.find(h=>h.image_url)||prods[0]||{}).image_url||'';
 const rec=recommended(4),dl=deals().slice(0,4),recent=recentlyViewed().map(id=>prodById(id)).filter(Boolean).slice(0,4);
 const mlHair=prods.filter(p=>!p.seller_id).slice(0,4);
 app().innerHTML=`
 <section class="mkt-hero"><div class="wrap mkt-hero-in">
  <div class="hero-copy"><div class="eyebrow">ML Marketplace · Everybody can sell</div>
  <h1><span>Shop everything.</span> <span>Sell anything.</span></h1>
  <p class="lede">Electronics, phones, fashion, beauty, home and more — from verified brands and companies under ML, with escrow or direct payment and seller or ML delivery.</p>
  <form class="mkt-search" onsubmit="event.preventDefault();location.href='shop.html?q='+encodeURIComponent(this.q.value)">
   <input name="q" type="search" placeholder="Search products, brands and shops…" aria-label="Search marketplace"><button class="btn" type="submit">Search</button></form>
  <div class="chips mkt-trend"><span class="mut small">Trending:</span>${['Phones','Wigs','Sneakers','TV','Blender'].map(t=>`<a class="chip" href="shop.html?q=${encodeURIComponent(t)}">${t}</a>`).join('')}</div>
  <div class="buy-row"><a class="btn" href="shop.html">Shop now</a><a class="btn ghost" href="sell.html">Open your shop — Sell on ML</a></div></div>
  ${heroImg?`<div class="mkt-hero-img"><img src="${esc(heroImg)}" alt="ML Marketplace featured" fetchpriority="high"><span class="mkt-hero-badge">✓ Strict-KYC verified sellers</span></div>`:''}
 </div></section>
 <div class="ticker" aria-hidden="true"><div class="ticker-track">${Array(2).fill('<span>Everybody Can Sell</span><i>✦</i><span>Verified Sellers</span><i>✦</i><span>Escrow Available</span><i>✦</i><span>Seller or ML Delivery</span><i>✦</i><span>Pay Small Small</span><i>✦</i>').join('')}</div></div>
 <div class="wrap">
  <section class="block"><div class="sec-head"><div><div class="eyebrow">Universal marketplace</div><h2>Shop by category</h2></div><a href="shop.html">All products →</a></div>
  <div class="mkt-cats">${MCATS.map((c,i)=>`<a class="mkt-cat rv-item" style="transition-delay:${(i%6)*60}ms" href="shop.html?mcat=${encodeURIComponent(c[0])}"><span>${c[1]}</span><b>${esc(c[0])}</b><small>${prods.filter(p=>mcatOf(p)===c[0]).length} listings</small></a>`).join('')}</div></section>
  <section class="block"><div class="sec-head"><div><div class="eyebrow">For you</div><h2>Recommended for you</h2></div><a href="shop.html">See more →</a></div>
  <div class="grid c4">${rec.length?rec.map(mCard).join(''):'<div class="empty">New seller listings will appear here as shops are approved.</div>'}</div></section>
  ${dl.length?`<section class="block"><div class="sec-head"><div><div class="eyebrow">Real discounts only</div><h2>Top deals</h2></div><a href="shop.html?sale=1">All deals →</a></div><div class="grid c4">${dl.map(mCard).join('')}</div></section>`:''}
  ${recent.length?`<section class="block"><div class="sec-head"><div><div class="eyebrow">Pick up where you left off</div><h2>Recently viewed</h2></div></div><div class="grid c4">${recent.map(mCard).join('')}</div></section>`:''}
  <section class="block mkt-official"><div class="sec-head"><div><div class="eyebrow">Official store</div><h2>ML Hairline — Quality Wigs</h2></div><a href="shop.html?mcat=${encodeURIComponent('Beauty & Hair')}">Shop hair →</a></div>
  <div class="grid c4">${mlHair.map(mCard).join('')}</div></section>
  <section class="block mkt-sell-cta"><div><div class="eyebrow">Brands & companies</div><h2>Your shop. Your orders. Your dashboard.</h2>
  <p>Register with strict KYC, post your goods, monitor only your own orders from new to delivered, and get paid by escrow release or direct payment. Commission by category from 5%.</p></div>
  <a class="btn" href="sell.html">Start selling</a></section>
  <div class="trust trust-row"><span>✓ Strict-KYC sellers</span><span>✓ Escrow available</span><span>✓ Seller or ML delivery</span><span>✓ Order tracking</span></div>
 </div>`;
 initMotion(document);
};

/* ---------- Shop ---------- */
let mf={q:'',mcat:'All',cat:'All',min:'',max:'',seller:'All',loc:'All',cond:'All',brand:'',sale:false,stock:false,sort:'featured'};
pageShop=function(){
 const params=new URLSearchParams(location.search);
 if(params.get('mcat'))mf.mcat=params.get('mcat');if(params.get('cat'))mf.cat=params.get('cat');
 if(params.get('q'))mf.q=params.get('q');if(params.get('sale'))mf.sale=true;if(params.get('seller'))mf.seller=params.get('seller');
 const locs=[...new Set(approvedProducts().map(p=>p.location_state).filter(Boolean))];
 const brands=[...new Set(approvedProducts().map(p=>p.brand).filter(Boolean))];
 app().innerHTML=`<div class="wrap"><div style="padding-top:34px"><div class="eyebrow">ML Marketplace</div><h1>Shop everything</h1>
 <p class="lede">Verified sellers, honest prices, red discount slash. Filter by category, price, seller, location and more.</p></div>
 <div class="toolbar"><div class="grow"><input type="search" id="mq" placeholder="Search products, brands, shops…" value="${esc(mf.q)}" aria-label="Search products"></div>
 <select id="msort" aria-label="Sort"><option value="featured">Featured</option><option value="low">Price: low to high</option><option value="high">Price: high to low</option><option value="discount">Biggest discount</option><option value="name">Name A–Z</option></select>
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
  $('#mcount').textContent=list.length+' product'+(list.length===1?'':'s');
  $('#mgrid').innerHTML=list.length?list.map(mCard).join(''):'<div class="empty" style="grid-column:1/-1"><h3>No products match those filters</h3><p>Clear a filter, or ask ML Assistant / WhatsApp. New verified sellers are joining.</p><a class="btn" href="sell.html">Sell this on ML</a></div>';
  initMotion(document)};
 const bind=(id,key,ev)=>{const el=$(id);if(el)el.addEventListener(ev||'input',e=>{mf[key]=e.target.type==='checkbox'?e.target.checked:e.target.value;draw()})};
 bind('#mq','q');bind('#msort','sort','change');bind('#f-mcat','mcat','change');bind('#f-cat','cat','change');
 bind('#f-min','min');bind('#f-max','max');bind('#f-seller','seller','change');bind('#f-loc','loc','change');
 bind('#f-cond','cond','change');bind('#f-brand','brand','change');bind('#f-sale','sale','change');bind('#f-stock','stock','change');
 $$('[data-preset]').forEach(b=>b.onclick=()=>{const[a,c]=b.dataset.preset.split('|');mf.min=a;mf.max=c;$('#f-min').value=a;$('#f-max').value=c;draw()});
 $('#f-clear').onclick=()=>{mf={q:'',mcat:'All',cat:'All',min:'',max:'',seller:'All',loc:'All',cond:'All',brand:'',sale:false,stock:false,sort:'featured'};pageShop()};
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
   <p class="mut small">Pay by ML escrow (released after delivery) or direct to seller. Pay Small Small stays available on eligible ML Hairline orders.</p></div></div>`
 :'<div class="empty"><h3>Your cart is empty</h3><a class="btn" href="shop.html">Shop marketplace</a></div>'}</div>`;
};

/* ---------- Sell / Seller Centre ---------- */
function pendingSeller(){try{return JSON.parse(localStorage.getItem('ml_seller_pending')||'null')}catch(e){return null}}
function pageSell(){
 const user=SB.user();const pend=pendingSeller();
 app().innerHTML=`<div class="wrap"><div style="padding-top:34px"><div class="eyebrow">Sell on ML Marketplace</div>
 <h1>Open your shop. Everybody can sell.</h1><p class="lede">Brands and companies register with <b>strict KYC</b>, post goods in any category, and monitor only their own orders in Seller Centre.</p></div>
 <div class="trust trust-row"><span>1 · Register + KYC</span><span>2 · ML approves your shop</span><span>3 · Post products</span><span>4 · Monitor orders & get paid</span></div>
 <div class="two-col"><form id="sell-form" class="panel-card">
  <h3>Seller registration — strict KYC</h3>
  ${user?`<p class="mut small">Signed in as ${esc(user.email||'')}</p>`:`<p class="mkt-note">First <a href="account.html"><b>create an account / sign in</b></a>, then return here to register your shop. Your shop is linked to your account.</p>`}
  ${pend?`<p class="mkt-note">⏳ Registration saved as <b>pending</b> on this device (${esc(pend.shop_name||'')}). ${mktReady?'Submit below to send it for approval.':'Marketplace database activation is pending — send it to ML on WhatsApp below so Customer Success can onboard you.'}</p>`:''}
  <div class="form-grid">
   <div class="field"><label>Shop / brand name *</label><input id="s-shop" required value="${esc((pend||{}).shop_name||'')}"></div>
   <div class="field"><label>Owner full name *</label><input id="s-owner" required></div>
   <div class="field"><label>Phone / WhatsApp *</label><input id="s-phone" type="tel" inputmode="tel" required></div>
   <div class="field"><label>Main category *</label><select id="s-cat">${MCATS.map(c=>`<option>${esc(c[0])}</option>`).join('')}</select></div>
   <div class="field"><label>State *</label><input id="s-state" required placeholder="e.g. Ogun"></div>
   <div class="field"><label>City *</label><input id="s-city" required></div>
  </div>
  <div class="field"><label>Business address *</label><textarea id="s-addr" required></textarea></div>
  <div class="form-grid">
   <div class="field"><label>CAC registration number (companies)</label><input id="s-cac" placeholder="RC number if registered"></div>
   <div class="field"><label>ID type *</label><select id="s-idtype"><option>NIN</option><option>International passport</option><option>Driver licence</option><option>Voter card</option></select></div>
   <div class="field"><label>ID number *</label><input id="s-idnum" required autocomplete="off" placeholder="Stored securely, admin-only"></div>
   <div class="field"><label>Bank name *</label><input id="s-bank" required></div>
   <div class="field"><label>Bank account name *</label><input id="s-acctname" required></div>
   <div class="field"><label>Bank account number *</label><input id="s-acct" inputmode="numeric" required autocomplete="off"></div>
  </div>
  <div class="field"><label>KYC documents (ID + CAC / proof of address)</label><input id="s-docs" type="file" multiple accept="image/*,.pdf"><small class="mut">Uploaded to private storage for ML verification only. Never shown publicly.</small></div>
  <label class="mkt-check"><input type="checkbox" id="s-agree" required> I confirm these details are true and agree to ML Marketplace seller rules, commission by category, and prohibited-goods policy.</label>
  <p class="mut" id="sell-err" role="alert" style="color:var(--danger)"></p>
  <button class="btn" style="width:100%" ${user?'':'disabled'}>Submit for strict-KYC approval</button>
  <a class="btn wa" style="width:100%;margin-top:10px" target="_blank" rel="noopener" id="sell-wa" href="${waLink('Hello ML Marketplace, I want to register my shop to sell.')}">Talk to Customer Success on WhatsApp</a>
 </form>
 <div><div class="panel-card"><h3>Commission by category</h3><div class="totals">
  ${Object.entries(rates).map(([k,v])=>`<div class="row"><span>${esc(k)}</span><b>${v}%</b></div>`).join('')}</div>
  <p class="mut small">Only charged when you sell. ML can set a special rate for a seller.</p></div>
  <div class="panel-card" style="margin-top:16px"><h3>How payment & delivery work</h3>
  <p><b>Escrow:</b> buyer pays ML, money is released to you after delivery is confirmed.</p>
  <p><b>Direct:</b> buyer pays you directly.</p>
  <p><b>Delivery:</b> you deliver, or ML delivers for you — chosen per order.</p></div></div></div></div>`;
 $('#sell-form').addEventListener('submit',async e=>{e.preventDefault();const err=$('#sell-err');err.textContent='';
  const row={shop_name:$('#s-shop').value.trim(),owner_name:$('#s-owner').value.trim(),phone:$('#s-phone').value.trim(),
   category:$('#s-cat').value,state:$('#s-state').value.trim(),city:$('#s-city').value.trim(),address:$('#s-addr').value.trim(),
   cac_number:$('#s-cac').value.trim(),id_type:$('#s-idtype').value,id_number:$('#s-idnum').value.trim(),
   bank_name:$('#s-bank').value.trim(),bank_account_name:$('#s-acctname').value.trim(),bank_account_number:$('#s-acct').value.trim()};
  if(!row.shop_name||!row.owner_name||!row.phone||!row.id_number||!row.bank_account_number){err.textContent='Please complete all required KYC fields.';return}
  try{
   const r=await SB.rpc('register_seller',{p_shop_name:row.shop_name,p_owner_name:row.owner_name,p_phone:row.phone,p_category:row.category,
    p_state:row.state,p_city:row.city,p_address:row.address,p_cac_number:row.cac_number,p_id_type:row.id_type,p_id_number:row.id_number,
    p_bank_name:row.bank_name,p_bank_account_name:row.bank_account_name,p_bank_account_number:row.bank_account_number});
   sellerMe=Array.isArray(r)?r[0]:r;
   const files=[...($('#s-docs').files||[])];
   for(const f of files){try{await SB.req('/storage/v1/object/seller-kyc/'+SB.user().id+'/'+Date.now()+'-'+encodeURIComponent(f.name),
     {method:'POST',headers:{'Content-Type':f.type||'application/octet-stream','x-upsert':'true'},body:f})}catch(x){}}
   localStorage.removeItem('ml_seller_pending');
   app().innerHTML=`<div class="wrap"><div class="empty" style="margin-top:40px"><h2>⏳ Shop submitted for strict-KYC approval</h2>
   <p>Customer Success will verify your ID, business and bank details. You can prepare products in Seller Centre; listings go live after approval.</p>
   <a class="btn" href="seller.html">Go to Seller Centre</a></div></div>`;
  }catch(ex){
   try{localStorage.setItem('ml_seller_pending',JSON.stringify({shop_name:row.shop_name,phone:row.phone,category:row.category,state:row.state,city:row.city,at:Date.now()}))}catch(x){}
   err.style.color='var(--green2)';
   err.textContent='Saved as pending on this device. Marketplace database activation is still pending — tap WhatsApp below so Customer Success can onboard you now. ('+ex.message+')';
   $('#sell-wa').href=waLink(`Hello ML Marketplace, I want to register my shop.\nShop: ${row.shop_name}\nCategory: ${row.category}\nLocation: ${row.city}, ${row.state}\nPhone: ${row.phone}\nI have my KYC documents ready.`);
  }});
}
async function pageSeller(){
 const user=SB.user();const pend=pendingSeller();
 if(!user){app().innerHTML=`<div class="wrap"><div class="empty" style="margin-top:40px"><h2>Seller Centre</h2>
  <p>Sign in with your seller account to monitor your own products and orders.</p><a class="btn" href="account.html">Sign in</a>
  <a class="btn ghost" href="sell.html">Register a shop</a></div></div>`;return}
 app().innerHTML='<div class="wrap"><p class="mut" style="padding:40px 0">Loading Seller Centre…</p></div>';
 await loadMarketplace();
 let myProducts=[],myOrders=[];
 if(sellerMe&&sellerMe.id){
  try{myProducts=await SB.select('products','select=*&seller_id=eq.'+sellerMe.id+'&order=created_at.desc')}catch(e){}
  try{myOrders=await SB.select('orders','select=*&seller_id=eq.'+sellerMe.id+'&order=created_at.desc')}catch(e){}
 }
 const status=sellerMe?(sellerMe.kyc_status||sellerMe.status||'pending'):(pend?'pending (saved on device)':'not registered');
 const earnings=myOrders.filter(o=>o.status!=='cancelled').reduce((a,o)=>a+(+(o.seller_amount??o.total)||0),0);
 const pipeline=['received','confirmed','packed','shipped','delivered'];
 app().innerHTML=`<div class="wrap"><div style="padding-top:34px"><div class="eyebrow">Seller Centre</div>
 <h1>${esc(sellerMe?sellerMe.shop_name:'Your shop')}</h1>
 <p class="lede">KYC status: <b>${esc(status)}</b>${sellerMe&&sellerMe.kyc_status!=='approved'?' — listings go live after ML approves your strict KYC.':''}
 ${!sellerMe?' <a href="sell.html"><b>Register your shop</b></a> to start selling.':''}</p></div>
 ${!mktReady?'<p class="mkt-note">⏳ Marketplace database activation is pending (owner runs one SQL file). Registration and product drafts are saved pending; Customer Success can onboard you on WhatsApp meanwhile.</p>':''}
 <div class="mkt-kpis">
  <div class="panel-card"><span>My products</span><b>${myProducts.length}</b></div>
  <div class="panel-card"><span>My orders</span><b>${myOrders.length}</b></div>
  <div class="panel-card"><span>Earnings (after commission)</span><b>${money(earnings)}</b></div>
  <div class="panel-card"><span>Commission</span><b>${sellerMe&&sellerMe.commission_rate!=null?sellerMe.commission_rate+'%':'By category'}</b></div>
 </div>
 <div class="two-col"><form id="post-form" class="panel-card"><h3>Post a product</h3>
  <div class="field"><label>Product name *</label><input id="p-name" required></div>
  <div class="form-grid"><div class="field"><label>Category *</label><select id="p-cat">${MCATS.map(c=>`<option>${esc(c[0])}</option>`).join('')}</select></div>
  <div class="field"><label>Brand</label><input id="p-brand"></div>
  <div class="field"><label>Price (₦) *</label><input id="p-price" type="number" inputmode="numeric" min="1" required></div>
  <div class="field"><label>Sale price (₦, optional)</label><input id="p-sale" type="number" inputmode="numeric" min="0"></div>
  <div class="field"><label>Condition</label><select id="p-cond"><option>New</option><option>Used</option><option>Refurbished</option></select></div>
  <div class="field"><label>Stock quantity</label><input id="p-stock" type="number" inputmode="numeric" min="0" value="1"></div></div>
  <div class="field"><label>Photo URL</label><input id="p-img" type="url" placeholder="https://…"></div>
  <div class="field"><label>Description</label><textarea id="p-desc"></textarea></div>
  <p class="mut" id="post-err" role="alert"></p>
  <button class="btn" style="width:100%">Submit product for moderation</button></form>
 <div><div class="panel-card"><h3>My products</h3>
  ${myProducts.length?myProducts.map(p=>`<div class="line-item"><img src="${esc(p.image_url||'')}" alt=""><div style="flex:1"><b>${esc(p.name)}</b>
   <div class="mut small">${esc(mcatOf(p))} · ${esc(p.moderation_status||'approved')} · ${p.in_stock===false?'Out of stock':'In stock'}</div>
   <div class="row"><span>${money(eff(p.price,p.sale_price))}</span><span class="mut small">Commission ${rateFor(p)}%</span></div></div></div>`).join('')
   :'<p class="mut">No products yet. Post your first product — it goes to ML moderation before going live.</p>'}</div>
  <div class="panel-card" style="margin-top:16px"><h3>My orders — monitor only yours</h3>
  ${myOrders.length?myOrders.map(o=>`<div class="mkt-order"><div class="row"><b>${esc(o.tracking_code||o.id)}</b><span class="pill">${esc(o.status||'received')}</span></div>
   <div class="mut small">${esc(o.customer_name||'')} · ${esc(o.phone||'')} · ${money(o.total)} · ${esc(o.payment_method||'escrow')} · ${esc(o.delivery_method||'seller')} delivery</div>
   <div class="mkt-pipe">${pipeline.map(s=>`<span class="${pipeline.indexOf(s)<=pipeline.indexOf(o.status||'received')?'on':''}">${s}</span>`).join('')}</div>
   <div class="buy-row">${pipeline.filter(s=>pipeline.indexOf(s)>pipeline.indexOf(o.status||'received')).slice(0,1).map(s=>`<button class="btn sm" onclick="ML.sellerOrderStatus('${esc(o.id)}','${s}')">Mark ${s}</button>`).join('')}</div></div>`).join('')
   :'<p class="mut">No orders yet. New orders for your products will appear here with notifications.</p>'}</div>
 </div></div></div>`;
 $('#post-form').addEventListener('submit',async e=>{e.preventDefault();const err=$('#post-err');
  const row={name:$('#p-name').value.trim(),category:$('#p-cat').value,brand:$('#p-brand').value.trim(),
   price:+$('#p-price').value,sale_price:+$('#p-sale').value||0,condition:$('#p-cond').value,
   stock:+$('#p-stock').value||0,image_url:$('#p-img').value.trim(),description:$('#p-desc').value.trim()};
  try{await SB.rpc('post_seller_product',{p_name:row.name,p_category:row.category,p_brand:row.brand,p_price:row.price,
   p_sale_price:row.sale_price,p_condition:row.condition,p_stock:row.stock,p_image_url:row.image_url,p_description:row.description});
   toast('Product submitted for moderation');pageSeller();
  }catch(ex){try{const d=JSON.parse(localStorage.getItem('ml_seller_drafts')||'[]');d.push({...row,at:Date.now()});
   localStorage.setItem('ml_seller_drafts',JSON.stringify(d))}catch(x){}
   err.textContent='Saved as a pending draft on this device. '+(sellerMe?'':'Register/approve your shop first. ')+'('+ex.message+')'}});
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
  ${hasSeller?'<p class="mut small">Your order will be split by seller so each shop can monitor and fulfil only its own items. Pay Small Small applies to eligible ML Hairline official orders.</p>':''}`;
 const btn=$('#co-btn');if(btn&&btn.parentNode)btn.parentNode.insertBefore(panel,btn);else form.appendChild(panel);
 form.addEventListener('submit',async e=>{
  if(!hasSeller||co.method==='inst')return;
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

/* ---------- Admin marketplace moderation ---------- */
function injectAdmin(){
 const nav=document.querySelector('.admin-side nav');if(!nav||nav.dataset.mkt)return;nav.dataset.mkt='1';
 const g=document.createElement('div');g.className='admin-nav-group';
 g.innerHTML='<span>Marketplace</span><button data-mkt-sec="sellers">Sellers & KYC</button><button data-mkt-sec="moderation">Product moderation</button><button data-mkt-sec="commission">Commission</button>';
 nav.appendChild(g);
 g.querySelectorAll('[data-mkt-sec]').forEach(b=>b.onclick=()=>{nav.querySelectorAll('button').forEach(x=>x.classList.remove('on'));b.classList.add('on');
  const side=$('#admin-side');if(side)side.classList.remove('open');const sc=$('#admin-scrim');if(sc)sc.hidden=true;
  adminMarketplace(b.dataset.mktSec)});
 const logo=document.querySelector('.admin-logo .ml-word');if(logo)logo.innerHTML='ML MARKETPLACE<em>.</em>';
}
async function adminMarketplace(sec){
 const main=$('#admin-main');if(!main)return;main.innerHTML='<p class="mut">Loading marketplace…</p>';
 await loadMarketplace();
 if(sec==='commission'){
  main.innerHTML=`<div class="admin-page-head"><div><div class="eyebrow">ML Marketplace</div><h1>Commission by category</h1>
  <p class="mut">Editable. Charged only when a seller sells.</p></div></div>
  <form id="comm-form" class="panel-card"><div class="form-grid">
  ${MCATS.map(c=>`<div class="field"><label>${esc(c[0])} (%)</label><input type="number" step="0.1" min="0" max="50" data-rate="${esc(c[0])}" value="${rates[c[0]]??8}"></div>`).join('')}
  </div><p class="mut" id="comm-msg"></p><button class="btn">Save commission rates</button></form>`;
  $('#comm-form').addEventListener('submit',async e=>{e.preventDefault();
   $$('#comm-form [data-rate]').forEach(i=>{rates[i.dataset.rate]=+i.value||0});
   try{const s=await SB.select('settings','select=*&id=eq.1');const row=s[0]||{};const content={...(row.content||{}),marketplace_commission:rates};
    await SB.update('settings','id=eq.1',{content});DB.settings={...row,content};
    for(const[k,v]of Object.entries(rates)){try{await SB.rpc('set_commission_rule',{p_category:k,p_rate:v})}catch(x){}}
    $('#comm-msg').textContent='Saved. New rates apply to new seller orders.';
   }catch(ex){$('#comm-msg').textContent=ex.message}});
  return;
 }
 if(sec==='moderation'){
  let list=[];try{list=await SB.select('products','select=*&moderation_status=eq.pending&order=created_at.desc')}catch(e){}
  main.innerHTML=`<div class="admin-page-head"><div><div class="eyebrow">ML Marketplace</div><h1>Product moderation</h1>
  <p class="mut">${mktReady?'Seller listings waiting for approval.':'Run the marketplace SQL file to activate seller listings.'}</p></div></div>
  ${list.length?list.map(p=>`<div class="panel-card mkt-order"><div class="row"><b>${esc(p.name)}</b><span>${money(eff(p.price,p.sale_price))}</span></div>
   <div class="mut small">${esc(sellerName(p))} · ${esc(mcatOf(p))} · ${esc(p.condition||'New')}</div>
   <div class="buy-row"><button class="btn sm" onclick="ML.moderateProduct('${esc(p.id)}','approved')">Approve</button>
   <button class="btn ghost sm" onclick="ML.moderateProduct('${esc(p.id)}','rejected')">Reject</button></div></div>`).join('')
   :'<div class="empty">No products waiting for moderation.</div>'}`;
  return;
 }
 let list=[];try{list=await SB.select('sellers','select=*&order=created_at.desc')}catch(e){}
 main.innerHTML=`<div class="admin-page-head"><div><div class="eyebrow">ML Marketplace</div><h1>Sellers & strict KYC</h1>
 <p class="mut">${mktReady?'Approve only after verifying ID, business and bank details.':'Run the marketplace SQL file to activate seller registration.'}</p></div></div>
 ${list.length?list.map(s=>`<div class="panel-card mkt-order"><div class="row"><b>${esc(s.shop_name)}</b><span class="pill">${esc(s.kyc_status||'pending')}</span></div>
  <div class="mut small">${esc(s.owner_name||'')} · ${esc(s.phone||'')} · ${esc(s.category||'')} · ${esc(s.city||'')}, ${esc(s.state||'')}</div>
  <div class="mut small">CAC: ${esc(s.cac_number||'—')} · ID: ${esc(s.id_type||'')} · Bank: ${esc(s.bank_name||'')} · ${esc(s.bank_account_name||'')}</div>
  <div class="buy-row"><button class="btn sm" onclick="ML.approveSeller('${esc(s.id)}','approved')">Approve KYC</button>
  <button class="btn ghost sm" onclick="ML.approveSeller('${esc(s.id)}','rejected')">Reject</button></div></div>`).join('')
  :'<div class="empty">No seller registrations yet.</div>'}`;
}
ML.approveSeller=async(id,st)=>{try{await SB.rpc('admin_set_seller_kyc',{p_seller:id,p_status:st,p_notes:''});toast('Seller '+st);adminMarketplace('sellers')}catch(e){toast(e.message)}};
ML.moderateProduct=async(id,st)=>{try{await SB.rpc('admin_moderate_product',{p_product:id,p_status:st});toast('Product '+st);adminMarketplace('moderation')}catch(e){toast(e.message)}};

const origAssist=assistAnswer;
assistAnswer=function(qRaw){const q=String(qRaw||'').toLowerCase();
 if(/sell|seller|open.*shop|register.*shop|post.*product|commission/.test(q))
  return {text:'Anybody can sell on ML Marketplace: register your brand/company with strict KYC, ML approves your shop, then post goods and monitor only your own orders in Seller Centre. Commission is by category from 5%.',html:'<a class="btn sm" href="sell.html">Sell on ML</a> <a class="btn ghost sm" href="seller.html">Seller Centre</a>'};
 if(/escrow/.test(q))return {text:'Escrow: you pay ML Marketplace, we hold the money and release it to the seller after delivery is confirmed. You can also choose to pay the seller directly at checkout.'};
 if(/electronic|phone|fashion|appliance|grocer/.test(q))
  return {text:'ML Marketplace is universal — electronics, phones, fashion, home, beauty and more from verified sellers.',html:'<a class="btn sm" href="shop.html">Shop marketplace</a>'};
 return origAssist(qRaw)};
/* ---------- Routing ---------- */
const origRenderPage=renderPage;
renderPage=async function(){
 const page=document.body.dataset.page;
 if(page==='sell'){pageSell();initMotion(document);return}
 if(page==='seller'){await pageSeller();initMotion(document);return}
 await origRenderPage();
 if(page==='checkout'){injectCheckout();let n=0;const t=setInterval(()=>{injectCheckout();if($('#co-form')&&$('#co-form').dataset.mkt||++n>20)clearInterval(t)},300)}
 if(page==='product')injectProduct();
 if(page==='admin')injectAdmin();
};
document.addEventListener('DOMContentLoaded',()=>{
 if(document.body.dataset.page==='admin'){const t=setInterval(()=>{injectAdmin();if(document.querySelector('.admin-side nav'))clearInterval(t)},400);setTimeout(()=>clearInterval(t),8000)}
});
window.MLMkt={loadMarketplace,cartGroups,rates:()=>rates,sellers:()=>sellers,ready:()=>mktReady};
})();
