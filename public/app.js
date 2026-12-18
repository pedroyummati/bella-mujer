const $=s=>document.querySelector(s),main=$('main'),modal=$('dialog')
const cats=['Maquillaje','Pestañas','Uñas','Skincare','Perfumes','Accesorios','Ropa']
const paths={bag:'M5 7h14l2 14H3L5 7z M8 9V6a4 4 0 0 1 8 0v3',heart:'M12 21 3 12C-3 4 7-1 12 6c5-7 15-2 9 6Z',search:'M16 16l5 5 M18 10a8 8 0 1 1-16 0 8 8 0 1 1 16 0',arrow:'M3 12h18m-7-7 7 7-7 7',x:'M5 5l14 14M5 19 19 5',home:'M2 11 12 2l10 9M5 9v12h5v-7h4v7h5V9',grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',wa:'M3 21l1.3-4.6a9.4 9.4 0 1 1 3.3 3.3Z M8 7Q6 9 10 14T17 16l-3-2-1 1Q10 13 9 11l1-1Z',filter:'M3 7h5m4 0h9M3 17h10m4 0h4M8 5h4v4H8zm5 10h4v4h-4z'}
const icon=k=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${paths[k]}"/></svg>`
const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const money=n=>'$'+n.toLocaleString('es-AR')
const read=(k,d)=>JSON.parse(localStorage.getItem(k)||'null')??d
let cart=read('cart',{}),fav=read('fav',[]),cp=read('cp',''),C,A,filter='',query='',sort='',timer
const find=id=>C.products.find(p=>p.id===id)
const wa=msg=>`https://wa.me/${C.phone}?text=${encodeURIComponent(msg)}`
const contact=(msg,label='Consultar por WhatsApp')=>`<a class="btn alt" target="_blank" rel="noopener" href="${wa(msg)}">${icon('wa')}${label}</a>`
function toast(s){if(modal.open&&$('dialog .err')){$('dialog .err').textContent=s;return}$('#toast').textContent=s;clearTimeout(timer);timer=setTimeout(()=>$('#toast').textContent='',3300)}
async function api(route,data,headers={}){
 const r=await fetch('/api/'+route,data?{method:'POST',headers:{'Content-Type':'application/json',...headers},body:JSON.stringify(data)}:{})
 const j=await r.json();if(j?.error)throw Error(j.error);return j
}
function popup(body){modal.innerHTML=`<button class="close" data-act="close" aria-label="Cerrar">${icon('x')}</button>`+body+'<p class="err" role="alert"></p>';modal.showModal();modal.scrollTop=0}
const btn=(act,label,cls='btn')=>`<button class="${cls}" data-act="${act}">${label}</button>`
function header(){
 const count=Object.values(cart).reduce((a,b)=>a+b,0)
 $('header').innerHTML=`<div class="wrap bar"><a href="/" class="logo" aria-label="Bella Mujer"><img src="/firma.webp" width="804" height="268" alt="Bella Mujer"></a><nav>${['Inicio','Tienda','Ofertas','Nosotras'].map((n,i)=>btn(['home','all','sale','about'][i],n,(filter===''&&i===0||filter==='Ofertas'&&i===2||filter&&filter!=='Ofertas'&&i===1)?'on':'')).join('')}</nav>
 <form id="search">${icon('search')}<input aria-label="Buscar productos" value="${esc(query)}" type="search" placeholder="¿Qué estás buscando?"></form>
 <button data-act="fav" aria-label="Favoritos">${icon('heart')}${fav.length?'<b>'+fav.length+'</b>':''}</button>
 <button data-act="bag" aria-label="Carrito">${icon('bag')}<b>${count}</b></button></div>`
 $('footer').innerHTML=`<div class="wrap foot"><img src="/glamour.webp" loading="lazy" alt="Bella Mujer"><div><h2>Somos Bella Mujer</h2><p>Creemos que la belleza es una forma de expresar quién sos. Reunimos maquillaje, cuidado personal, accesorios y moda para acompañarte en cada momento.</p>${contact('¡Hola, Bella Mujer! Tengo una consulta.')} <a href="/admin">Administración</a></div></div><aside>${['Inicio','Tienda','Favoritos','Carrito'].map((n,i)=>btn(['home','all','fav','bag'][i],icon(['home','grid','heart','bag'][i])+n+(i===3&&count?' ('+count+')':''),'')).join('')}</aside><a class="float" aria-label="WhatsApp" target="_blank" rel="noopener" href="${wa('¡Hola, Bella Mujer!')}">${icon('wa')}</a>`
}
function save(){for(let [k,v] of Object.entries({cart,fav,cp}))localStorage.setItem(k,JSON.stringify(v));header()}
const categories=()=>`<div id="categories">${cats.map((n,i)=>btn('cat:'+i,`<i style="background-position:${i%4*100/3}% ${i<4?0:100}%"></i>${n}`,filter===n?'selected':'')).join('')}</div>`
const price=p=>`<strong>${money(p.price)}</strong> ${p.old>p.price?'<del>'+money(p.old)+'</del>':''}`
const available=p=>p.stock===null?'Stock a confirmar':p.stock?'Disponible':'Agotado'
const addBtn=p=>btn('add:'+p.id,icon('bag')+' Agregar'+(p.stock===0?'':' al carrito'),'btn add')
function cards(arr){
 return arr.length?`<div class="cards">${arr.map(p=>`<article><button class="photo" data-act="detail:${p.id}"><img loading="lazy" src="${esc(p.photo)}" alt="${esc(p.name)}">${p.old>p.price?'<em>−'+Math.round(100-100*p.price/p.old)+'%</em>':''}</button><button aria-label="Guardar ${esc(p.name)}" data-act="like:${p.id}" class="like ${fav.includes(p.id)?'liked':''}">${icon('heart')}</button><section>${btn('detail:'+p.id,esc(p.name),'name')}<div>${price(p)}</div><small>${available(p)}</small>${p.stock===0?'':addBtn(p)}</section></article>`).join('')}</div>`:`<div class="empty"><h3>${filter==='Favoritos'?'Todavía no guardaste favoritos':query?'No encontramos productos':'Próximamente en Bella Mujer'}</h3>${btn('all','Ver toda la tienda')} ${contact('¡Hola! Quisiera consultar por '+(query||filter))}</div>`
}

const reduceMotion=matchMedia('(prefers-reduced-motion: reduce)')
let paused=read('pausaBanner',reduceMotion.matches)
function motionControl(){
 const label=paused?'Reproducir animación':'Pausar animación'
 return '<button class="motion" data-act="motion" aria-label="'+label+'" title="'+label+'"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+(paused?'M6 3 21 12 6 21Z':'M5 4h5v16H5z M14 4h5v16h-5z')+'"/></svg></button>'
}
function setMotion(value){
 paused=value
 const hero=$('.hero')
 if(!hero)return
 hero.classList.toggle('paused',paused)
 const button=hero.querySelector('.motion')
 const focused=button===document.activeElement
 button.outerHTML=motionControl()
 if(focused)hero.querySelector('.motion').focus({preventScroll:true})
}
reduceMotion.addEventListener('change',()=>{localStorage.removeItem('pausaBanner');setMotion(reduceMotion.matches)})
function neon(){
 return '<svg class="waves" viewBox="0 0 1440 550" preserveAspectRatio="none" aria-hidden="true">'+
   [0,1,2,3,4,5,6].map(i=>{
     const curve='M-40 '+(350+i*24)+' C430 '+(685-i*39)+' 620 '+(390+i*38)+' 900 275 S1260 '+(310-i*31)+' 1480 '+(18+i*41)
     const beam='<path class="beam" pathLength="100" d="'+curve+'"/>'
     return '<path class="strand" d="'+curve+'"/>'+(i===2||i===4?beam:'')
   }).join('')+'</svg>'
}
function glamour(){
 // Las coordenadas corresponden a las joyas y destellos del arte original.
 const gems=[[12,10,0],[80,7,1.5],[75,21,3],[86,35,4.1],[5.6,51,2.6],[89,88,2],[50,98,3.5],[16,69,1],[67.5,57,0.5]]
 return '<div class="glamour"><img src="/glamour.webp" width="1254" height="1254" alt="Bella Mujer · Lineht Mishelle" fetchpriority="high">'+
   gems.map(([x,y,t])=>'<i aria-hidden="true" style="left:'+x+'%;top:'+y+'%;animation-delay:-'+t+'s"></i>').join('')+'</div>'
}

function render(){
 header()
 if(!filter){
 main.innerHTML=`<div class="hero ${paused?"paused":""}">${neon()}<div class="wrap"><div class="copy"><h1>${esc(C.headline)}<br><span>${esc(C.accent)}<svg viewBox="0 0 400 20"><path d="M2 18 Q160 -9 398 11 Q155 6 2 18Z"/></svg></span></h1><p>${esc(C.sub)}</p>${btn('all','QUIERO VER TODO '+icon('arrow'))}</div>${glamour()}</div>${motionControl()}</div>
 <div class="ribbon" aria-hidden="true">${('<span>GLOW UP</span>✦<span>MAKEUP</span>✦<span>BEAUTY</span>✦<span>TRENDS</span>✦').repeat(5)}</div>
 <div class="wrap">${categories()}<div class="row"><h2>Recién llegados <u>✦</u></h2>${btn('all','Ver todo '+icon('arrow'),'link')}</div>${cards(C.products.slice(0,4))}
 <div class="promo"><h2>MORE GLOSS.<br>MORE ATTITUDE.</h2>${btn('sale','Ver ofertas '+icon('arrow'))}</div>
 ${C.products.some(p=>p.featured)?'<h2>Los favoritos de Bella Mujer</h2>'+cards(C.products.filter(p=>p.featured)):''}</div>`
 }else{
 let arr=C.products.filter(p=>filter==='Favoritos'?fav.includes(p.id):filter==='Ofertas'?p.old>p.price:cats.includes(filter)?p.category===filter:true)
 const norm=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
 arr=arr.filter(p=>norm([p.name,p.category,p.desc,p.id].join(' ')).includes(norm(query)))
 if(sort)arr.sort((a,b)=>(a.price-b.price)*Number(sort))
 main.innerHTML=`<div class="wrap results">${categories()}<div class="row"><h2>${esc(query?'“'+query+'”':filter)} <u>${arr.length}</u></h2><select id="sort" aria-label="Ordenar"><option value="">Más recientes</option><option value="1">Menor precio</option><option value="-1">Mayor precio</option></select></div>${cards(arr)}</div>`
 $('#sort').value=sort
 }
}
function go(f='',q=''){modal.close();filter=f;query=q;render();window.scrollTo(0,0)}
function detail(p){popup(`<img class="large" src="${esc(p.photo)}" alt="${esc(p.name)}"><small>${esc(p.category)} · ${available(p)}</small><h2>${esc(p.name)}</h2>${price(p)}<p>${esc(p.desc)}</p>${p.stock===0?'':addBtn(p)}${contact('Hola, me interesa '+p.name)}`)}
const items=()=>Object.entries(cart).map(([id,q])=>({...find(id),q}))
const subtotal=()=>items().reduce((a,p)=>a+p.q*p.price,0)
const rate=()=>C.rates.find(r=>r.from<=Number(cp)&&r.to>=Number(cp))
const total=()=>subtotal()+(rate()?.cost||0)
function bag(){
 const ready=items().every(p=>p.stock>=p.q)
 popup(`<h2>Tu carrito</h2>`+(!items().length?'<p>Tu carrito está vacío.</p>'+btn('all','Explorar la tienda'):`${items().map(p=>`<div class="line"><img src="${esc(p.photo)}" alt=""><div>${esc(p.name)}<br><small>${available(p)}</small><div class="qty">${btn('minus:'+p.id,'−','')} ${p.q} ${btn('add:'+p.id,'+','')}</div></div><div>${money(p.q*p.price)}<br>${btn('remove:'+p.id,'Quitar','link')}</div></div>`).join('')}
 <div class="row">Subtotal <strong>${money(subtotal())}</strong></div>
 <form id="shipping"><input aria-label="Código postal" name="cp" inputmode="numeric" required pattern="[0-9]{4}" maxlength="4" placeholder="Código postal" value="${esc(cp)}"><button class="btn alt">Calcular envío</button></form>${cp?btn("resetcp","Borrar código postal","link"):""}
 <p>${rate()?'Envío a CP '+esc(cp)+' · '+money(rate().cost):cp?'Sin tarifa para este código postal. Consultá el envío por WhatsApp.':'Ingresá tu código postal para calcular el envío.'}</p>
 ${rate()?'<div class="row">Total <strong>'+money(total())+'</strong></div>':''}
 ${ready&&rate()&&C.live?btn('checkout','Continuar con Mercado Pago'):'<p>'+(!ready?'Confirmá disponibilidad por WhatsApp antes de pagar.':!C.live?'Coordiná el pago por WhatsApp.':'Para pagar online necesitás una tarifa de envío.')+'</p>'}
 ${contact('¡Hola, Bella Mujer! Quisiera confirmar este pedido:\n'+items().map(p=>p.q+' × '+p.name+' · '+money(p.price*p.q)).join('\n')+'\nSubtotal '+money(subtotal())+(cp?'\nCP '+cp:'')+(rate()?'\nTotal con envío '+money(total()):''),'Consultar pedido por WhatsApp')}${btn('close','Seguir comprando','link')}`))
}
function field(label,name,v='',type='text',attr='required'){return `<label>${label}<input name="${name}" type="${type}" value="${esc(v)}" ${attr}></label>`}
function checkout(){popup(`<h2>Datos de entrega</h2><form id="pay">${field('Nombre completo','name')}${field('Correo electrónico','email','','email')}${field('Teléfono','phone','','tel')}${field('Calle, número, localidad y provincia','address')}<p>CP ${esc(cp)} · Total con envío ${money(total())}</p><button class="btn">Pagar con Mercado Pago</button></form>`)}


async function admin(){
 modal.close();A=await api('admin')
 main.innerHTML=`<div class="wrap panel"><a href="/">← Volver a la tienda</a><h2>Administración</h2>${A?`<div class="tools">${btn('edit','Nuevo producto')}${btn('settings','Portada y envíos','btn alt')}${btn('logout','Cerrar sesión','link')}</div>
 <p>Mercado Pago · ${A.live?'Configurado':'Faltan credenciales o dominio HTTPS'}</p>
 <h3>Productos</h3>${A.catalog.products.map(p=>`<div class="line"><img src="${esc(p.photo)}" alt=""><div>${esc(p.name)} · ${money(p.price)}<br><small>${p.active?'Publicado':'Archivado'} · Stock ${p.stock??'a confirmar'}</small></div>${btn('edit:'+p.id,'Editar','btn alt')}</div>`).join('')}
 <h3>Pedidos</h3>${A.orders.map(o=>`<details><summary>${esc(o.name)} · ${money(o.total)} · ${esc(o.state)}</summary><p>${esc([o.email,o.phone,o.address,o.cp].join(' · '))}</p>${o.lines.map(l=>l.quantity+' × '+esc(l.title)).join('<br>')}<p>Envío ${money(o.shipping)} · Pago ${esc(o.payment||'sin acreditar')}</p>${o.payment?['En preparación','Enviado','Entregado'].map((v,i)=>btn('stage:'+o.id+':'+i,v,'btn alt')).join(''):''}</details>`).join('')||'Todavía no hay pedidos.'}`:`<form id="login">${field('Clave de administración','pass','','password')}<button class="btn">Ingresar</button><p class="err"></p></form>`}</div>`
}
function edit(id){
 const p=A.catalog.products.find(p=>p.id===id)||{active:true}
 popup(`<h2>${id?'Editar':'Nuevo producto'}</h2><form id="product" data-id="${id||''}">${field('Nombre','name',p.name)}<label>Categoría<select name="category">${cats.map(n=>`<option ${p.category===n?'selected':''}>${n}</option>`).join('')}</select></label>${field('Precio en pesos','price',p.price,'number','required min="1"')}${field('Precio anterior','old',p.old,'number','min="0"')}${field('Stock disponible · vacío si está por confirmar','stock',p.stock,'number','min="0"')}<label>Descripción<textarea name="desc">${esc(p.desc)}</textarea></label><label>Foto JPG, PNG o WEBP<input type="file" accept="image/jpeg,image/webp,image/png" name="photo"></label><label><input type="checkbox" name="featured" ${p.featured?'checked':''}> Destacado</label><label><input type="checkbox" name="active" ${p.active?'checked':''}> Publicado</label><button class="btn">Guardar producto</button></form>`)
}
function settings(){
 const c=A.catalog
 popup(`<h2>Portada y envíos</h2><form id="settings">${field('Título','headline',c.headline)}${field('Texto destacado','accent',c.accent)}${field('Subtítulo','sub',c.sub)}${field('WhatsApp con código de país','phone',c.phone)}<label>Tarifas por código postal<textarea name="rates" placeholder="1000-1499=2500">${c.rates.map(r=>r.from+'-'+r.to+'='+r.cost).join('\n')}</textarea></label><small>Una línea por zona. Ejemplo para cobrar $2.500 entre los códigos 1000 y 1499 inclusive → 1000-1499=2500. Se aplica la primera coincidencia.</small><button class="btn">Guardar cambios</button></form>`)
}
document.addEventListener('click',async e=>{
 const el=e.target.closest('[data-act]');if(!el)return
 const [act,id,n]=el.dataset.act.split(':')
 try{
 switch(act){
 case 'motion':setMotion(!paused);localStorage.setItem('pausaBanner',JSON.stringify(paused));return
 case 'home':return go()
 case 'about':return $('footer').scrollIntoView({behavior:'smooth'})
 case 'all':return go('Tienda')
 case 'sale':return go('Ofertas')
 case 'cat':return go(cats[id])
 case 'fav':return go('Favoritos')
 case 'like':fav=fav.includes(id)?fav.filter(k=>k!==id):[...fav,id];save();return render()
 case 'detail':return detail(find(id))
 case 'add':if((cart[id]||0)>=(find(id).stock??99))return toast('No hay más unidades disponibles')
 cart[id]=(cart[id]||0)+1;save();return bag()
 case 'minus':if(--cart[id]===0)delete cart[id];save();return bag()
 case 'remove':delete cart[id];save();return bag()
 case 'bag':return bag()
 case 'close':return modal.close()
 case 'checkout':return checkout()
 case 'edit':return edit(id)
 case 'settings':return settings()
 case 'logout':await api('logout',{});return admin()
 case 'stage':await api('status',{revision:A.catalog.revision,id,state:['En preparación','Enviado','Entregado'][n]});return admin()
 }
 }catch(err){toast(err.message)}
})
document.addEventListener('change',e=>{if(e.target.id==='sort'){sort=e.target.value;render()}})
document.addEventListener('submit',async e=>{
 e.preventDefault()
 const f=e.target,b=Object.fromEntries(new FormData(f)),submit=f.querySelector('button')
 if(submit?.disabled)return
 if(submit)submit.disabled=true
 try{
 switch(f.id){
 case 'search':return go('Tienda',f.querySelector('input').value.trim())
 case 'resetcp':cp='';save();return bag()
 case 'shipping':cp=b.cp;save();return bag()
 case 'pay':{
   const lines=items().map(p=>({id:p.id,quantity:p.q}))
   submit.textContent='Redirigiendo a Mercado Pago...'
   submit.setAttribute('aria-busy','true')
   $('dialog .err').textContent=''
   let payment
   try{
     const {token}=await api('delivery',{...b,cp})
     if(!modal.open||!f.isConnected)return
     payment=await api('create-preference',lines,{'X-Delivery-Token':token})
   }catch(err){
     if(err instanceof TypeError||err instanceof SyntaxError)throw Error('No pudimos conectar con la tienda. Revisá tu conexión e intentá nuevamente.')
     throw err
   }
   const link=payment.init_point
   if(!link)throw Error('Mercado Pago no devolvió un enlace de pago.')
   if(modal.open&&f.isConnected)location.assign(link)
   return
 }
 case 'login':await api('login',b);return admin()
 case 'settings':b.rates=b.rates.split('\n').filter(v=>v.trim()).map(v=>{const m=v.trim().match(/^(\d{4})-(\d{4})=(\d+)$/);if(!m)throw Error('Usá el formato 1000-1499=2500');return {from:+m[1],to:+m[2],cost:+m[3]}})
 await api('settings',{...b,revision:A.catalog.revision});break
 case 'product':{
 let image
 if(b.photo.size){
 const pic=await createImageBitmap(b.photo),canvas=document.createElement('canvas'),scale=Math.min(1,1400/Math.max(pic.width,pic.height))
 canvas.width=pic.width*scale;canvas.height=pic.height*scale;canvas.getContext('2d').drawImage(pic,0,0,canvas.width,canvas.height);image=canvas.toDataURL('image/webp',.89)
 }
 delete b.photo
 await api('product',{revision:A.catalog.revision,image,product:{...b,id:f.dataset.id,stock:b.stock===''?null:+b.stock,price:+b.price,old:+b.old,active:!!b.active,featured:!!b.featured}});break}
 }
 await admin();toast('Cambios guardados')
 }catch(err){const box=modal.open?$('dialog .err'):$('.err');if(box)box.textContent=err.message;else toast(err.message)}finally{
   if(submit)submit.disabled=false
   if(f.id==='pay'){submit.textContent='Pagar con Mercado Pago';submit.removeAttribute('aria-busy')}
 }
})
async function init(){
 if(location.pathname==='/admin')return admin()
 C=await api('catalog')
 for(const id in cart)if(!find(id))delete cart[id]
 fav=fav.filter(find);save();render()
 const id=new URLSearchParams(location.search).get('pedido')
 if(id){
 const o=await api('order?id='+encodeURIComponent(id))
 if(!o){popup('<h2>Pedido no encontrado</h2><p>Revisá el enlace o consultanos por WhatsApp.</p>'+contact('Hola, necesito ayuda con mi pedido.'));return}
 const result=new URLSearchParams(location.search).get('resultado')
 const paid=['Pagado','En preparación','Enviado','Entregado'].includes(o.state)
 let title='Pago pendiente',message='Mercado Pago está procesando la operación. No vuelvas a pagar mientras esperás la confirmación.'
 if(paid){
   title='¡Pago aprobado!'
   message='Confirmamos tu pago. Gracias por elegir Bella Mujer.'
   cart={};save()
 }else if(o.state!=='Pendiente'){
   title=o.state==='Vencido'?'Reserva vencida':'Pedido en revisión'
   message='Consultanos antes de intentar un nuevo pago.'
 }else if(result==='failure'){
   title='No se completó el pago'
   message='Tu carrito sigue guardado. Si ves un cargo, consultanos antes de volver a pagar.'
 }else if(result==='success'){
   title='Estamos verificando tu pago'
   message='Todavía no recibimos la confirmación. Actualizá el estado en unos instantes.'
 }
 popup('<h2>'+title+'</h2><p>'+message+'</p><strong>'+money(o.total)+'</strong>'+
   (!paid?'<a class="btn" href="/?pedido='+encodeURIComponent(id)+'">Actualizar estado</a>':'')+
   (result==='failure'&&!paid?btn('bag','Ver carrito'):'')+contact('Hola, consulto por mi pedido '+id))
 }
}
init().catch(()=>main.innerHTML='<p>No pudimos cargar la tienda. <a href="/">Reintentar</a></p>')



