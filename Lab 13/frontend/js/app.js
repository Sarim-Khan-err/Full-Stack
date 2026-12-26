// ---------- DATA ----------
const COLORS=['#e9e4da','#e9e4da','#e9e4da','#e9e4da'];
const IMAGES='assets/fitcheck/generated/';
const NO_IMAGE='data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="480" height="600"><rect width="100%" height="100%" fill="#d8ccbb"/></svg>');
let PRODUCTS=[];
let serverReviews=[];

// ---------- HELPERS ----------
const $=s=>document.querySelector(s);
const store={get(k,d){try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch{}}};
const rs=n=>'Rs. '+n.toLocaleString();
const toast=m=>{$('#toastMsg').textContent=m;bootstrap.Toast.getOrCreateInstance($('#toast'),{delay:1800}).show()};
let cart={}, user=store.get('session',null), filter='All';
const cartId=store.get('fitcheckCartId',null)||crypto.randomUUID();
store.set('fitcheckCartId',cartId);
let cartQueue=Promise.resolve();
const modal=id=>bootstrap.Modal.getOrCreateInstance($(id));

// ---------- NAV / VIEWS ----------
// A product page has its own address (#product-3), so Back, refresh and sharing work.
function go(view,anchor){
 if(view!=='product'&&location.hash)history.pushState(null,'',location.pathname);
 document.querySelectorAll('.view').forEach(v=>v.classList.toggle('on',v.id==='v-'+view));
 if(view==='cart')renderCart(); if(view==='checkout')renderCheckout();
 if(anchor)setTimeout(()=>document.getElementById(anchor).scrollIntoView({behavior:'smooth'}),50); else scrollTo({top:0,behavior:'instant'});
 bootstrap.Collapse.getInstance($('#nv'))?.hide();
}
function openProduct(id){history.pushState(null,'','#product-'+id);showAddress()}
function showAddress(){
 const id=location.hash.match(/^#product-(\d+)$/)?.[1], product=PRODUCTS.find(p=>p.id==id);
 if(!product)return go('home');
 pick={id:product.id,color:product.d?.colors[0].n,size:product.d?.sizes.length===1?product.d.sizes[0]:null,qty:1};
 renderProduct();go('product');
}
addEventListener('popstate',()=>{modal('#guideModal').hide();showAddress()});
function renderAuth(){
 $('#authBox').innerHTML=user
  ?`<span class="fw-bold">hey, ${esc(user.name.split(' ')[0])} ✦</span><button class="btn pill btn-sm" onclick="logout()">Log out</button>`
  :`<button class="btn pill btn-sm" onclick="openAuth('login')">Login</button><button class="btn btn-ink btn-sm" onclick="openAuth('signup')">Sign up</button>`;
}
function openAuth(t){bootstrap.Tab.getOrCreateInstance($(t==='login'?'#btnLoginTab':'#btnSignupTab')).show();modal('#authModal').show()}
function logout(){user=null;store.set('session',null);renderAuth();toast('Logged out');go('home')}

// ---------- SIGNUP / LOGIN ----------
// Demo only: users live in this browser's localStorage, no real backend.
$('#tSignup').addEventListener('submit',e=>{
 e.preventDefault();const users=store.get('users',[]);
 const email=$('#suEmail').value.trim().toLowerCase();
 if($('#suPass').value.length<6)return $('#suErr').textContent='Password needs 6+ characters';
 if(users.some(u=>u.email===email))return $('#suErr').textContent='Email already registered';
 const u={name:$('#suName').value.trim(),email,pass:$('#suPass').value};
 users.push(u);store.set('users',users);loginAs(u);
});
$('#tLogin').addEventListener('submit',e=>{
 e.preventDefault();
 const u=store.get('users',[]).find(u=>u.email===$('#lgEmail').value.trim().toLowerCase()&&u.pass===$('#lgPass').value);
 if(!u)return $('#lgErr').textContent='Wrong email or password';
 loginAs(u);
});
function loginAs(u){
 user={name:u.name,email:u.email};store.set('session',user);renderAuth();
 modal('#authModal').hide();toast('Welcome, '+u.name.split(' ')[0]+' ✦');
 if($('#v-checkout').classList.contains('on'))renderCheckout();
}

// ---------- PRODUCTS ----------
function renderFilters(){
 const cats=['All',...new Set(PRODUCTS.map(p=>p.cat))];
 $('#filters').innerHTML=cats.map(c=>`<button class="btn ${c===filter?'btn-ink':'pill'} btn-sm" onclick="filter='${c}';renderFilters();renderProducts()">${c}</button>`).join('');
}
function renderProducts(){
 $('#products').innerHTML=PRODUCTS.filter(p=>filter==='All'||p.cat===filter).map((p,i)=>`
  <div class="col-6 col-lg-3"><div class="card pcard h-100" style="background:${COLORS[i%4]}">
   <div class="pimg"><img loading="lazy" alt="${esc(p.n)}" src="${photo(p)}"></div>
   <div class="card-body d-flex flex-column">
    <span class="tag align-self-start mb-2">${p.cat}</span>
    <h6 class="fw-bold mb-1"><a class="stretched-link plink" href="#product-${p.id}" onclick="openProduct(${p.id});return false">${esc(p.n)}</a></h6>
    <div class="fw-bold mb-2">${rs(p.p)}</div>
    <div class="d-flex gap-1 mt-auto">${(p.d?.colors||[]).map(c=>`<span class="dot-sm" style="background:${esc(c.hex)}" title="${esc(c.n)}"></span>`).join('')}</div>
   </div></div></div>`).join('');
}

// ---------- PRODUCT PAGE ----------
// What the shopper has chosen on the open product page.
let pick={id:null,color:null,size:null,qty:1}, unit='cm';
const photo=(p,color)=>{const c=p.d?.colors.find(c=>c.n===color)||p.d?.colors[0];return c?IMAGES+esc(c.img):NO_IMAGE};

function renderProduct(){
 const p=PRODUCTS.find(p=>p.id===pick.id), d=p.d;
 $('#v-product').innerHTML=`
  <button class="btn btn-link text-dark px-0 mt-2 mb-2" onclick="go('home','shop')">← Back to shop</button>
  <div class="row g-4 g-lg-5">
   <div class="col-lg-6"><img class="pd-photo" id="pdPhoto" alt="${esc(p.n)}${d?' in '+esc(pick.color):''}" src="${photo(p,pick.color)}"></div>
   <div class="col-lg-6">
    <div class="small text-uppercase fw-bold opacity-75">${esc(p.cat)}</div>
    <h1 class="pd-title">${esc(p.n)}</h1>
    <div class="fs-4 fw-bold mb-3">${rs(p.p)}</div>
    ${d?`<p class="pd-desc">${esc(d.desc)}</p>
    <fieldset class="mb-4"><legend class="pd-label">Colour: <span id="pdColor">${esc(pick.color)}</span></legend>
     <div class="d-flex gap-2">${d.colors.map(c=>`<label class="swatch" title="${esc(c.n)}"><input type="radio" name="color" value="${esc(c.n)}" aria-label="${esc(c.n)}" ${c.n===pick.color?'checked':''}><span style="background:${esc(c.hex)}"></span></label>`).join('')}</div></fieldset>
    <fieldset class="mb-2"><legend class="pd-label d-flex justify-content-between"><span>Size</span><button type="button" class="btn btn-link text-dark p-0" onclick="openGuide()">Size guide</button></legend>
     <div class="d-flex flex-wrap gap-2">${d.sizes.map(s=>`<label class="size"><input type="radio" name="size" value="${esc(s)}" ${s===pick.size?'checked':''}><span>${esc(s)}</span></label>`).join('')}</div></fieldset>
    <div class="text-danger small fw-bold" id="pdErr" role="alert"></div>`:''}
    <div class="d-flex gap-2 mt-3">
     <div class="qty pd-qty"><button aria-label="Less" onclick="changeQty(-1)">-</button><b id="pdQty">${pick.qty}</b><button aria-label="More" onclick="changeQty(1)">+</button></div>
     <button class="btn btn-ink btn-lg flex-grow-1" onclick="addPick()">Add to cart</button>
    </div>
    <p class="small mt-2">Delivery is Rs. 250, or free over Rs. 8,000.</p>
    ${d?`<div class="pd-more">
     <details open><summary>Details</summary><ul>${d.points.map(t=>`<li>${esc(t)}</li>`).join('')}</ul></details>
     <details><summary>Fit</summary><p>${esc(d.fit)}</p></details>
     <details><summary>Fabric and care</summary><p>${esc(d.fabric)}</p></details>
    </div>`:''}
   </div>
  </div>`;
}
$('#v-product').addEventListener('change',e=>{
 if(e.target.name==='size'){pick.size=e.target.value;$('#pdErr').textContent=''}
 if(e.target.name==='color'){
  pick.color=e.target.value;$('#pdColor').textContent=pick.color;
  const p=PRODUCTS.find(p=>p.id===pick.id);
  $('#pdPhoto').src=photo(p,pick.color);$('#pdPhoto').alt=p.n+' in '+pick.color;
 }
});
function changeQty(d){pick.qty=Math.min(10,Math.max(1,pick.qty+d));$('#pdQty').textContent=pick.qty}
function addPick(){
 const p=PRODUCTS.find(p=>p.id===pick.id);
 if(p.d&&!pick.size)return $('#pdErr').textContent='Please choose a size first.';
 // One cart line per choice: "1|M|Olive"
 const key=p.d?[p.id,pick.size,pick.color].join('|'):String(p.id);
 cart[key]=(cart[key]||0)+pick.qty;saveCart();
 toast(`Added: ${p.n}${p.d?`, ${pick.size}, ${pick.color}`:''}`);
}
function openGuide(){renderGuide();modal('#guideModal').show()}
function renderGuide(){
 const p=PRODUCTS.find(p=>p.id===pick.id), {cols,rows}=p.d.guide;
 const show=v=>unit==='cm'||(typeof v==='string'&&!/^[\d-]+$/.test(v))?v:String(v).split('-').map(x=>(x/2.54).toFixed(1)).join('-');
 $('#guideBody').innerHTML=`<p class="mb-2">${esc(p.n)}. ${esc(p.d.fit)}</p>
  <div class="btn-group btn-group-sm mb-3" role="group" aria-label="Unit">${['cm','in'].map(u=>`<button type="button" class="btn ${u===unit?'btn-ink':'pill'}" aria-pressed="${u===unit}" onclick="unit='${u}';renderGuide()">${u==='in'?'inches':u}</button>`).join('')}</div>
  <div class="table-responsive"><table class="table guide mb-3"><thead><tr><th scope="col">Size</th>${cols.map(c=>`<th scope="col">${esc(c)}</th>`).join('')}</tr></thead>
  <tbody>${rows.map(([size,...v])=>`<tr class="${size===pick.size?'on':''}"><th scope="row">${esc(size)}</th>${v.map(x=>`<td>${esc(String(show(x)))}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
  <p class="small mb-0"><b>How to measure:</b> ${GUIDE_HELP[cols[0]]}</p>`;
}
const GUIDE_HELP={
 Chest:'these are garment sizes. Lay a top you like flat, measure from armpit to armpit and double it. Then pick the closest number.',
 Waist:'measure around your waist where you wear your trousers, and around the widest part of your hips. Inside leg runs from the crotch to the hem.',
 Head:'wrap a tape around your head, just above your ears.'
};

// ---------- CART ----------
// A cart line is "productId|size|colour". This splits it and finds the product.
function line(key){const [id,size,color]=key.split('|');return{p:PRODUCTS.find(p=>p.id==id),size,color}}
const choice=({size,color})=>size?`${esc(size)} · ${esc(color)}`:'';
function saveCart(){
 const items={...cart};
 $('#cartCount').textContent=Object.values(cart).reduce((a,b)=>a+b,0);
 cartQueue=cartQueue.catch(()=>{}).then(()=>api.saveCart(cartId,items));
 cartQueue.catch(error=>toast('Cart could not be saved: '+error.message));
 return cartQueue;
}
const keyOf=el=>el.closest('[data-key]').dataset.key;
function setQty(id,d){cart[id]=(cart[id]||0)+d;if(cart[id]<=0)delete cart[id];saveCart();renderCart()}
function removeItem(id){delete cart[id];saveCart();renderCart()}
function clearCart(){
 cart={};$('#cartCount').textContent=0;renderCart();
 cartQueue=cartQueue.catch(()=>{}).then(()=>api.deleteCart(cartId));
 cartQueue.catch(error=>toast('Cart could not be cleared: '+error.message));
}
function totals(){
 const sub=Object.entries(cart).reduce((a,[key,q])=>a+line(key).p.p*q,0);
 const ship=sub===0||sub>=8000?0:250;return{sub,ship,total:sub+ship};
}
function renderCart(){
 const rows=Object.entries(cart);
 $('#cartItems').innerHTML=rows.length?rows.map(([key,q])=>{const l=line(key),p=l.p;return `
  <div class="d-flex align-items-center gap-3 py-3 border-bottom" data-key="${esc(key)}">
   <img src="${photo(p,l.color)}" width="80" height="100" class="rounded-4" style="object-fit:cover" alt="">
   <div class="flex-grow-1"><a class="fw-bold plink" href="#product-${p.id}" onclick="openProduct(${p.id});return false">${esc(p.n)}</a><div class="small">${choice(l)}</div><div class="small">${rs(p.p)}</div></div>
   <div class="qty"><button aria-label="Less" onclick="setQty(keyOf(this),-1)">-</button><b>${q}</b><button aria-label="More" onclick="setQty(keyOf(this),1)">+</button></div>
   <div class="fw-bold d-none d-md-block" style="width:90px;text-align:right">${rs(p.p*q)}</div>
   <button class="btn btn-sm pill" onclick="removeItem(keyOf(this))" aria-label="Remove">✕</button>
  </div>`}).join('')
  :`<div class="text-center py-5"><h4 class="fw-bold">Cart is empty</h4><p>Find your next everyday favorite.</p><button class="btn btn-ink" onclick="go('home','shop')">Go shopping</button></div>`;
 const t=totals();
 $('#cartSummary').innerHTML=`<h5 class="fw-bold mb-3">Summary</h5>
  <div class="d-flex justify-content-between"><span>Subtotal</span><b>${rs(t.sub)}</b></div>
  <div class="d-flex justify-content-between"><span>Shipping</span><b>${t.ship?rs(t.ship):'Free'}</b></div><hr>
  <div class="d-flex justify-content-between fs-5"><span>Total</span><b>${rs(t.total)}</b></div>
  <button class="btn btn-ink w-100 mt-3" ${rows.length?'':'disabled'} onclick="toCheckout()">Checkout</button>
  <button class="btn btn-link text-dark w-100 mt-1" onclick="clearCart()" ${rows.length?'':'disabled'}>Clear cart</button>`;
}

// ---------- CHECKOUT ----------
function toCheckout(){
 if(!user){toast('Log in to checkout');return openAuth('login')}
 go('checkout');
}
function renderCheckout(){
 if(user&&!$('#coName').value)$('#coName').value=user.name;
 const t=totals();
 $('#coSummary').innerHTML=`<h5 class="fw-bold mb-3">Order summary</h5>`+
  Object.entries(cart).map(([key,q])=>{const l=line(key),p=l.p;return `<div class="d-flex justify-content-between mb-2"><span>${esc(p.n)} x ${q}<br><small>${choice(l)}</small></span><b>${rs(p.p*q)}</b></div>`}).join('')+
  `<hr><div class="d-flex justify-content-between"><span>Shipping</span><b>${t.ship?rs(t.ship):'Free'}</b></div>
   <div class="d-flex justify-content-between fs-5 mt-1"><span>Total</span><b>${rs(t.total)}</b></div>`;
}
$('#coForm').addEventListener('submit',async e=>{
 e.preventDefault();e.target.classList.add('was-validated');
 if(!e.target.checkValidity())return;
 if(!user)return openAuth('login');
 if(!Object.keys(cart).length){toast('Cart is empty');return go('cart')}
 const button=e.target.querySelector('button');button.disabled=true;
 try{
  await cartQueue;
  const order=await api.placeOrder({email:user.email,items:cart,cartId});
  $('#doneMsg').textContent=`Demo order ${order.id} saved on the server. Total ${rs(order.total)}. No payment, shipment or message has been sent.`;
  cart={};$('#cartCount').textContent=0;e.target.reset();e.target.classList.remove('was-validated');modal('#doneModal').show();
 }catch(error){toast('Order could not be saved: '+error.message)}finally{button.disabled=false}
});

// ---------- REVIEWS ----------
function renderReviews(){
 const all=[...serverReviews].reverse();
 $('#reviewList').innerHTML=all.slice(0,6).map((r,i)=>`
  <div class="col-md-4"><div class="rev" style="background:${COLORS[i%4]}">
   <div class="stars">${'★'.repeat(r.s)}${'☆'.repeat(5-r.s)}</div>
   <p class="my-3">${esc(r.t)}</p><b>${esc(r.n)}</b></div></div>`).join('');
}
const esc=s=>s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
$('#revForm').addEventListener('submit',async e=>{
 e.preventDefault();const button=e.target.querySelector('button');button.disabled=true;
 try{
  await api.addReview({n:$('#rvName').value.trim(),s:+$('#rvStars').value,t:$('#rvText').value.trim()});
  serverReviews=await api.getReviews();e.target.reset();renderReviews();toast('Review posted ✦');
 }catch(error){toast('Review could not be saved: '+error.message)}finally{button.disabled=false}
});

// ---------- INIT ----------
async function init(){
 try{
  const [products,reviews,savedCart]=await Promise.all([api.getProducts(),api.getReviews(),api.getCart(cartId)]);
  PRODUCTS=products;serverReviews=reviews;
  // Keep only lines that can still be bought (a cart saved before sizes existed has none).
  cart=Object.fromEntries(Object.entries(savedCart.items).filter(([key])=>{
   const {p,size,color}=line(key);
   return p&&(p.d?p.d.sizes.includes(size)&&p.d.colors.some(c=>c.n===color):!size);
  }));
  if(Object.keys(cart).length<Object.keys(savedCart.items).length)toast('Some cart items need a size. Please add them again.');
  renderAuth();renderFilters();renderProducts();renderReviews();
  $('#cartCount').textContent=Object.values(cart).reduce((a,b)=>a+b,0);
  if(location.hash)showAddress();
 }catch(error){
  renderAuth();
  $('#products').innerHTML=`<div class="text-center py-5"><h4 class="fw-bold">The store could not load</h4><p>${esc(error.message)}</p><button class="btn btn-ink" onclick="init()">Try again</button></div>`;
 }
}
init();
