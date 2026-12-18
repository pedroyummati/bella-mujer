import {randomUUID,createHmac} from 'node:crypto'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import assert from 'node:assert/strict'
const production=process.argv.includes('--produccion-simulada')
const origin='https://prueba.invalid',pass=randomUUID()
Object.assign(process.env,{DATA:join(tmpdir(),randomUUID()),ADMIN_PASSWORD:pass,MP_SECRET:'test',MP_ACCESS_TOKEN:'test',MP_SANDBOX:String(!production),BASE_URL:origin,PORT:'4397'})
const request=global.fetch
let ref,preference,cookie='',fail=false,amount=1,status='pending'
global.fetch=async(url,opt)=>{
 assert(String(url).startsWith('https://api.mercadopago.com/'))
 assert.equal(opt.headers.Authorization,'Bearer test')
 if(fail)return Response.json({message:'test error'},{status:400})
 if(opt.body){assert.equal(String(url),'https://api.mercadopago.com/checkout/preferences');assert.equal(opt.method,'POST');preference=JSON.parse(opt.body);ref=preference.external_reference;return Response.json({sandbox_init_point:'https://sandbox.mercadopago.com.ar/pago',init_point:'https://www.mercadopago.com.ar/pago'})}
 return Response.json({id:321,live_mode:production,external_reference:ref,status,transaction_amount:amount,currency_id:'ARS'})
}
async function call(path,body,code=200,headers={}){
 const r=await request('http://127.0.0.1:4397/'+(path==='create-preference'?'.netlify/functions/create-preference':'api/'+path),{method:body?'POST':'GET',body:body?JSON.stringify(body):undefined,headers:{origin,cookie,'content-type':'application/json',...headers}})
 if(r.headers.has('set-cookie'))cookie=r.headers.get('set-cookie').split(';')[0]
 const result=await r.json()
 assert.equal(r.status,code,JSON.stringify(result))
 return result
}
try{
 await import('./server.mjs')
 await call('admin',null,401)
 await call('login',{pass})
 const {catalog}=await call('admin')
 const product=catalog.products[0]
 product.stock=3
 await call('product',{product,revision:1})
 await call('settings',{...catalog,revision:2,rates:[{from:1000,to:1499,cost:1000}]})
 const c=await call('catalog')
 assert.equal(c.products[0].stock,3)
 assert.equal(c.rates[0].cost,1000)
 const headers={'x-shipping-postcode':'1425'}
 const item={id:product.id,quantity:2}
 for(const invalid of [[],[null],[item,item],[{...item,id:'no-existe'}],...[0,-1,1.5,'2'].map(quantity=>[{...item,quantity}])]){
   await call('create-preference',invalid,400,headers)
 }
 const result=await call('create-preference',[{...item,unit_price:1,price:0,title:'Falso',currency_id:'USD',total:1}],200,headers)
 assert.deepEqual(result,{init_point:'https://www.mercadopago.com.ar/pago',sandbox_init_point:'https://sandbox.mercadopago.com.ar/pago',sandbox:!production})
 assert.deepEqual(preference.items,[{...item,title:product.name,unit_price:3000,currency_id:'ARS'}])
 assert.equal(preference.shipments.cost,1000)
 assert.equal(preference.auto_return,'approved')
 assert.equal(preference.notification_url,origin+'/api/webhook')
 for(const key of ['success','failure','pending'])assert.equal(preference.back_urls[key],origin+'/?pedido='+ref+'&resultado='+key)
 assert.equal((await call('catalog')).products[0].stock,3)
 const hook='webhook?type=payment&data.id=321'
 await call(hook,{},400)
 const sig=createHmac('sha256','test').update('id:321;request-id:abc;ts:123;').digest('hex')
 const signed={'x-request-id':'abc','x-signature':'ts=123,v1='+sig}
 await call(hook,{type:'payment',data:{id:321}},200,signed)
 assert.equal((await call('admin')).orders[0].state,'Pendiente')
 status='approved'
 await call(hook,{type:'payment'},200,signed)
 assert.equal((await call('admin')).orders[0].state,'Pendiente')
 amount=7000
 await call(hook,{type:'other'},200,signed)
 assert.equal((await call('admin')).orders[0].state,'Pendiente')
 for(let i=0;i<2;i++)await call(hook,{},200,{'x-request-id':'abc','x-signature':'ts=123,v1='+sig})
 const a=await call('admin')
 assert.equal(a.orders.length,1);assert.equal(a.orders[0].state,'Pagado')
 assert.equal(a.catalog.products[0].stock,1)
 const direct=await call('create-preference',[{id:c.products[1].id,quantity:1}])
 assert(direct.init_point)
 assert(!preference.shipments)
 assert.equal((await call('admin')).orders[0].total,4500)
 product.stock=0
 await call('product',{product,revision:(await call('catalog')).revision})
 await call('create-preference',[item],200,{'x-shipping-postcode':'9999'})
 assert.equal((await call('admin')).orders[0].total,6000)
 assert(!preference.shipments)
 fail=true
 const failed=await call('create-preference',[{...item,quantity:1}],502)
 assert(!failed.error.includes('test error'))
 assert.equal((await call('catalog')).products[0].stock,0)
 await call('logout',{});await call('admin',null,401)
 console.log('OK · precios del catálogo, cantidades, entrega, panel, tarifas, stock, total, pago simulado, firma y notificación duplicada')
 process.exit(0)
}catch(e){console.error(e);process.exit(1)}

