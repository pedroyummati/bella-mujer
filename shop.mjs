import {MercadoPagoConfig,Preference,Payment} from 'mercadopago'
import {randomUUID,createHmac,timingSafeEqual} from 'node:crypto'

export function createShop({origin,createPreference,secret,get,save,sessions,attempts,getImage,saveImage,transaction,serve}){
const {MP_SECRET,MP_SANDBOX='true'}=process.env
const MP_ACCESS_TOKEN=process.env.MP_ACCESS_TOKEN
const secure=origin.startsWith('https://')
const sandbox=MP_SANDBOX==='true'
if(!['true','false'].includes(MP_SANDBOX))throw Error('MP_SANDBOX debe ser true o false')
const live=!!(MP_ACCESS_TOKEN&&MP_SECRET&&origin.startsWith('https://')&&new URL(origin).origin===origin)
const client=live?new MercadoPagoConfig({accessToken:MP_ACCESS_TOKEN,options:{timeout:12000}}):null
if(!get('catalog')){
 const products=['Lip Gloss Capibara','Fat Oil Transparente','Lip Gloss con Color y Brillo','Lip Gloss Osito'].map((name,i)=>({
 id:'BM-MAQ-00'+(i+1),name,price:[3000,4500,4000,3000][i],old:[3500,5000,4500,3500][i],stock:null,photo:'/'+i+'.webp',category:'Maquillaje',featured:i===0||i===2,active:true,
 desc:['Un gloss con diseño de capibara para darle un toque divertido a tu rutina.','Aceite labial transparente de TEI Cosmética con acabado brillante.','Gloss Sweet con color y brillo. Consultanos por los tonos disponibles.','Brillo labial con diseño de osito en tonos rosas.'][i]}))
 save('catalog',{products,rates:[],headline:'TU PRÓXIMA',accent:'OBSESIÓN.',sub:'Maquillaje, tendencias y mucho glow.',phone:'5491165825405',revision:1})
 save('orders',[])
}
const check=(ok,msg='Revisá los datos')=>{if(!ok)throw Object.assign(Error(msg),{publicMessage:msg})}
const eq=(a,b)=>Buffer.byteLength(a)===Buffer.byteLength(b)&&timingSafeEqual(Buffer.from(a),Buffer.from(b))
const number=n=>Number.isSafeInteger(n)&&n>=0&&n<=1e8
async function readJson(req,limit){
 let raw=''
 req.setEncoding('utf8')
 for await(const chunk of req){raw+=chunk;check(raw.length<=limit,'Solicitud demasiado grande')}
 return JSON.parse(raw||'{}')
}
function update(){
 const orders=get('orders'),catalog=get('catalog')
 let changed=false
 for(const o of orders)if(o.state==='Pendiente'&&o.until<Date.now()){
  o.state='Vencido'
  if(!o.direct)for(const line of o.lines)catalog.products.find(p=>p.id===line.id).stock+=line.quantity
  changed=true
 }
 if(changed)commit(catalog,orders)
 return {orders,catalog}
}
function commit(c,o){
 transaction(()=>{c.revision++;save('catalog',c);save('orders',o)})
}
return async function handle(req,res){
 res.setHeader('X-Content-Type-Options','nosniff')
 res.setHeader('Cache-Control','no-store')
 res.setHeader('Referrer-Policy','no-referrer')
 res.setHeader('Content-Security-Policy',"default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'")
 const send=(v,status=200,type='application/json')=>{res.writeHead(status,{'Content-Type':type});res.end(type==='application/json'?JSON.stringify(v):v)}
 try{
 const u=new URL(req.url,origin),path=u.pathname
 if(!secure)check(req.headers.host===new URL(origin).host,'Dirección incorrecta')
 const sid=req.headers.cookie?.match(/(?:^|; )bm=([\w-]+)/)?.[1]
 const admin=!!secret&&sessions.get(sid)>Date.now()
 if(req.method==='GET'){
 if(path==='/api/catalog') {const {catalog:c}=update();return send({...c,products:c.products.filter(p=>p.active),live})}
 if(path==='/api/admin')return admin?send({...update(),live}):send(null,401)
 if(path==='/api/order'){const o=update().orders.find(o=>o.id===u.searchParams.get('id'));return send(o?{state:o.state,total:o.total}:null)}
 if(path.startsWith('/img/')){const pic=await getImage(path.slice(5));if(pic)return send(pic.bytes,200,pic.mime)}
 if(serve)return serve(path,send)??(res.writableEnded?undefined:send(null,404))
 return send(null,404)
 }
 check(req.method==='POST')
 if(path==='/api/webhook'){
 const id=u.searchParams.get('data.id'),rid=req.headers['x-request-id']
 const {ts,v1}=Object.fromEntries((req.headers['x-signature']||'').split(',').map(p=>p.trim().split('=')))
 check(live&&rid&&/^\d+$/.test(id)&&ts&&v1&&eq(v1,createHmac('sha256',MP_SECRET).update(`id:${id};request-id:${rid};ts:${ts};`).digest('hex')))
 const event=await readJson(req,65536)
 const type=event.type||u.searchParams.get('type')
 if(type!=='payment')return send({ok:true})
 check(event.data?.id==null||String(event.data.id)===id)
 let pay
 try{pay=await new Payment(client).get({id})}
 catch{return send({error:'No se pudo consultar el pago'},503)}
 check(String(pay.id)===id)
 if(pay.live_mode!==!sandbox)return send({ok:true})
 const {orders,catalog}=update(),o=orders.find(o=>o.id===pay.external_reference)
 if(o&&pay.status==='approved'&&pay.transaction_amount===o.total&&pay.currency_id==='ARS'&&!o.payment){
 if(o.direct){
   o.email=pay.payer?.email||''
   for(const line of o.lines){
     const product=catalog.products.find(p=>p.id===line.id)
     if(product?.stock!=null)product.stock=Math.max(0,product.stock-line.quantity)
   }
 }
 o.payment=id;o.state=o.state==='Pendiente'?'Pagado':'Revisar pago tardío';commit(catalog,orders)
 }else if(o&&o.payment===id&&['refunded','charged_back'].includes(pay.status)){o.state='Revisar devolución';commit(catalog,orders)}
 return send({ok:true})
 }
 check(req.headers.origin===origin&&req.headers['content-type']==='application/json')
 const b=await readJson(req,path==='/api/product'&&admin?4200000:65536)
 if(path==='/api/login'){
 check(secret&&secret.length>=14,'Configurá ADMIN_PASSWORD en el servidor')
 const ip=req.socket.remoteAddress,now=Date.now()
 const a=(attempts.get(ip)||[]).filter(n=>n>now-60000)
 check(a.length<8,'Esperá un minuto');attempts.set(ip,[...a,now])
 check(typeof b.pass==='string'&&eq(b.pass,secret),'Clave incorrecta')
 const token=randomUUID();sessions.set(token,now+28800000)
 res.setHeader('Set-Cookie','bm='+token+'; HttpOnly; SameSite=Strict; Path=/; Max-Age=28800'+(secure?'; Secure':''))
 return send(true)
 }
 if(path==='/api/logout'){sessions.delete(sid);return send(true)}
 const {catalog:c,orders}=update()
 if(path==='/api/create-preference'||path==='/.netlify/functions/create-preference'){
 check(MP_ACCESS_TOKEN&&secure&&new URL(origin).origin===origin,'No se pudo iniciar el pago. Revisá la conexión HTTPS y las credenciales del servidor.')
 const cp=req.headers['x-shipping-postcode']||''
 const rate=/^\d{4}$/.test(cp)?c.rates.find(r=>r.from<=Number(cp)&&r.to>=Number(cp)):null
 const lines=[]
 check(Array.isArray(b)&&b.length>0&&b.length<=100,'Carrito inválido')
 for(const item of b){
 check(typeof item?.id==='string','Producto inválido')
 const {id,quantity}=item
 check(!lines.some(l=>l.id===id),'Producto repetido')
 const p=c.products.find(p=>p.id===id&&p.active)
 check(p&&number(quantity)&&quantity>0,'Producto o cantidad inválidos')
 check(number(p.price)&&p.price>0,'Precio no disponible')
 lines.push({id,quantity,title:p.name,unit_price:p.price,currency_id:'ARS'})
 }
 const total=lines.reduce((s,l)=>s+l.quantity*l.unit_price,rate?.cost??0)
 const id=randomUUID(),until=Date.now()+1800000
 const order={id,until,lines,total,state:'Pendiente',direct:true,name:'Pedido '+id.slice(0,8),cp:rate?cp:'',shipping:rate?.cost??null}
 orders.unshift(order);commit(c,orders)
 const back=origin+'/?pedido='+id
 try{
 const body={
   items:lines,external_reference:id,
   ...(rate?{shipments:{cost:rate.cost,mode:'not_specified'}}:{}),
   expires:true,expiration_date_to:new Date(until).toISOString(),
   notification_url:origin+'/api/webhook',
   back_urls:{success:back+'&resultado=success',pending:back+'&resultado=pending',failure:back+'&resultado=failure'},
   auto_return:'approved'
 }
 const pref=createPreference?await createPreference(body):await new Preference(client).create({body})
 function checkoutURL(value){
   if(!value)return null
   const link=new URL(value)
   check(link.protocol==='https:'&&['www.mercadopago.com.ar','sandbox.mercadopago.com.ar','www.mercadopago.com','sandbox.mercadopago.com'].includes(link.hostname))
   return link.href
 }
 const init_point=checkoutURL(pref.init_point)
 const sandbox_init_point=checkoutURL(pref.sandbox_init_point)
 check(sandbox?sandbox_init_point:init_point)
 return send({init_point,sandbox_init_point,sandbox})
 }catch{
   const current=get('orders')
   current.find(o=>o.id===id).until=0
   save('orders',current);update()
   return send({error:'No pudimos generar el enlace de Mercado Pago. Volvé a intentarlo.'},502)
 }
 }
 check(admin,'Volvé a iniciar sesión')
 check(b.revision===c.revision,'Hubo cambios. Volvé a abrir el panel.')
 if(path==='/api/product'){
 const p=b.product
 check(p.name.trim()&&number(p.price)&&p.price>0&&number(p.old)&&(p.stock===null||number(p.stock)))
 let old=c.products.find(v=>v.id===p.id)
 if(b.image){
 const m=b.image.match(/^data:(image\/(?:jpeg|png|webp));base64,(.+)$/)
 check(m,'Usá JPG, PNG o WEBP')
 const id=randomUUID();await saveImage(id,Buffer.from(m[2],'base64'),m[1]);p.photo='/img/'+id
 }else p.photo=old?.photo
 check(p.photo,'Elegí una foto')
 if(old)Object.assign(old,p);else c.products.unshift({...p,id:randomUUID()})
 }else if(path==='/api/settings'){
 check(/^\d{8,16}$/.test(b.phone)&&b.rates.every(r=>number(r.from)&&number(r.to)&&r.from>=1000&&r.to<=9999&&r.from<=r.to&&number(r.cost)),'Revisá las tarifas y el número')
 for(const k of ['rates','phone','headline','accent','sub'])c[k]=b[k]
 }else if(path==='/api/status'){
 const o=orders.find(o=>o.id===b.id);check(o&&o.payment&&['En preparación','Enviado','Entregado'].includes(b.state));o.state=b.state
 }else return send(null,404)
 commit(c,orders);send(true)
 }catch(e){if(!e.publicMessage&&!(e instanceof SyntaxError))return send({error:'No se pudo procesar la solicitud'},500);send({error:e.publicMessage||'Solicitud inválida'},400)}
}
}
