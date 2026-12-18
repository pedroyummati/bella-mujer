import { getDatabase } from '@netlify/database'
import { Readable } from 'node:stream'
import { createShop } from '../../shop.mjs'

export const config = {path: ['/api/*', '/img/*']}
let database
export default async function store(request,context){
  database ??= getDatabase()
  return dispatch(request,context,database.pool)
}

// Adaptador para compartir el catálogo, la validación de precios y los pagos
// con el servidor local. Ninguna sesión depende de que se reutilice la función.
export async function dispatch(request,context,pool){
  const url=new URL(request.url)
  const origin=process.env.BASE_URL || process.env.URL
  if(!origin || new URL(origin).origin!==origin || url.origin!==origin){
    return Response.json({error:'Revisá la URL pública de la tienda'},{status:403})
  }
  const req=Readable.from([Buffer.from(await request.arrayBuffer())])
  Object.assign(req,{
    url:url.pathname+url.search,method:request.method,
    headers:Object.fromEntries(request.headers),socket:{remoteAddress:context.ip}
  })
  const headers=new Headers()
  let response
  const res={
    setHeader:(k,v)=>headers.set(k,v),
    writeHead(status,fields){this.status=status;for(const [k,v] of Object.entries(fields))headers.set(k,v)},
    end(body){response=new Response(body,{status:this.status,headers})}
  }
  const db=await pool.connect()
  try{
    await db.query('BEGIN')
    // Una reserva y la actualización de stock se confirman juntas.
    const readOnly=request.method==='GET' && url.pathname.startsWith('/img/')
    const {rows}=await db.query('SELECT state FROM bella_store WHERE id=1'+(readOnly?'':' FOR UPDATE'))
    const state=rows[0].state
    const before=JSON.stringify(state)
    const sessions=new Map(state.sessions),deliveries=new Map(state.deliveries),attempts=new Map(state.attempts)
    const now=Date.now()
    for(const [k,t] of sessions)if(t<=now)sessions.delete(k)
    for(const [k,d] of deliveries)if(d.expires<=now)deliveries.delete(k)
    for(const [k,a] of attempts)if(!a.some(t=>t>now-60000))attempts.delete(k)
    const handle=createShop({
      origin,secret:process.env.ADMIN_PASSWORD,sessions,deliveries,attempts,
      get:k=>structuredClone(state[k]),save:(k,v)=>{state[k]=structuredClone(v)},
      transaction:fn=>fn(),
      async getImage(id){
        const result=await db.query('SELECT bytes,mime FROM bella_images WHERE id=$1',[id])
        return result.rows[0]
      },
      saveImage:(id,bytes,mime)=>db.query('INSERT INTO bella_images VALUES ($1,$2,$3)',[id,bytes,mime])
    })
    await handle(req,res)
    if(response.status>=500){
      await db.query('ROLLBACK')
      return response
    }
    Object.assign(state,{sessions:[...sessions],deliveries:[...deliveries],attempts:[...attempts]})
    const after=JSON.stringify(state)
    if(!readOnly && after!==before)await db.query('UPDATE bella_store SET state=$1::jsonb WHERE id=1',[after])
    await db.query('COMMIT')
    return response
  }catch{
    await db.query('ROLLBACK')
    return Response.json({error:'No pudimos procesar la solicitud. Intentá nuevamente.'},{status:503})
  }finally{db.release()}
}
