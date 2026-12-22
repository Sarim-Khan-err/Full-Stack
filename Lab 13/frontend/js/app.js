// ---------- DATA ----------
const COLORS=['#e9e4da','#e9e4da','#e9e4da','#e9e4da'];
// Local fashion photos; see assets/fitcheck/SOURCES.txt. Styling imagery for a student demo.
const PRODUCT_IMAGES={1:'hoodie',2:'cargo',3:'tee',4:'baby-tee',5:'denim',6:'jacket',7:'vest',8:'cap'};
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
function go(view,anchor){
 document.querySelectorAll('.view').forEach(v=>v.classList.toggle('on',v.id==='v-'+view));
 if(view==='cart')renderCart(); if(view==='checkout')renderCheckout();
 if(anchor)setTimeout(()=>document.getElementById(anchor).scrollIntoView({behavior:'smooth'}),50); else scrollTo(0,0);
 bootstrap.Collapse.getInstance($('#nv'))?.hide();
}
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
   <div class="pimg"><img loading="lazy" alt="${p.n}" src="assets/fitcheck/generated/${PRODUCT_IMAGES[p.id]}.png"
     onerror="this.onerror=null;this.src='data:image/svg+xml,'+encodeURIComponent('<svg xmlns=%22http://www.w3.org/2000/svg%22 width=%22480%22 height=%22600%22><rect width=%22100%%22 height=%22100%%22 fill=%22%23fff%22/></svg>')"></div>
   <div class="card-body d-flex flex-column">
    <span class="tag align-self-start mb-2">${p.cat}</span>
    <h6 class="fw-bold mb-1">${p.n}</h6>
    <div class="fw-bold mb-3">${rs(p.p)}</div>
    <button class="btn btn-ink mt-auto btn-sm" onclick="addToCart(${p.id})">Add to cart +</button>
   </div></div></div>`).join('');
}

// ---------- CART ----------
function saveCart(){
 const items={...cart};
 $('#cartCount').textContent=Object.values(cart).reduce((a,b)=>a+b,0);
 cartQueue=cartQueue.catch(()=>{}).then(()=>api.saveCart(cartId,items));
 cartQueue.catch(error=>toast('Cart could not be saved: '+error.message));
 return cartQueue;
}
function addToCart(id){cart[id]=(cart[id]||0)+1;saveCart();toast('Added to cart ✦')}
function setQty(id,d){cart[id]=(cart[id]||0)+d;if(cart[id]<=0)delete cart[id];saveCart();renderCart()}
function removeItem(id){delete cart[id];saveCart();renderCart()}
function clearCart(){
 cart={};$('#cartCount').textContent=0;renderCart();
 cartQueue=cartQueue.catch(()=>{}).then(()=>api.deleteCart(cartId));
 cartQueue.catch(error=>toast('Cart could not be cleared: '+error.message));
}
function totals(){
 const sub=Object.entries(cart).reduce((a,[id,q])=>a+PRODUCTS.find(p=>p.id==id).p*q,0);
 const ship=sub===0||sub>=8000?0:250;return{sub,ship,total:sub+ship};
}
function renderCart(){
 const rows=Object.entries(cart);
 $('#cartItems').innerHTML=rows.length?rows.map(([id,q])=>{const p=PRODUCTS.find(x=>x.id==id);return `
  <div class="d-flex align-items-center gap-3 py-3 border-bottom">
   <img src="assets/fitcheck/generated/${PRODUCT_IMAGES[p.id]}.png" width="80" height="100" class="rounded-4" style="object-fit:cover" alt="${p.n}">
   <div class="flex-grow-1"><div class="fw-bold">${p.n}</div><div class="small">${rs(p.p)}</div></div>
   <div class="qty"><button onclick="setQty(${p.id},-1)">-</button><b>${q}</b><button onclick="setQty(${p.id},1)">+</button></div>
   <div class="fw-bold d-none d-md-block" style="width:90px;text-align:right">${rs(p.p*q)}</div>
   <button class="btn btn-sm pill" onclick="removeItem(${p.id})" aria-label="Remove">✕</button>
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
  Object.entries(cart).map(([id,q])=>{const p=PRODUCTS.find(x=>x.id==id);return `<div class="d-flex justify-content-between mb-1"><span>${p.n} x ${q}</span><b>${rs(p.p*q)}</b></div>`}).join('')+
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
  PRODUCTS=products;serverReviews=reviews;cart=savedCart.items;
  renderAuth();renderFilters();renderProducts();renderReviews();
  $('#cartCount').textContent=Object.values(cart).reduce((a,b)=>a+b,0);
 }catch(error){
  renderAuth();
  $('#products').innerHTML=`<div class="text-center py-5"><h4 class="fw-bold">The store could not load</h4><p>${esc(error.message)}</p><button class="btn btn-ink" onclick="init()">Try again</button></div>`;
 }
}
init();
