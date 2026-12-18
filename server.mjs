import {createServer} from 'node:http'
import {DatabaseSync} from 'node:sqlite'
import {randomBytes} from 'node:crypto'
import {createShop} from './shop.mjs'
import {readFileSync,existsSync,writeFileSync,mkdirSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
if(existsSync('.env')) process.loadEnvFile('.env')
const {PORT=4173,BASE_URL='',MP_SANDBOX='true',DATA='datos'}=process.env
const origin=BASE_URL||'http://127.0.0.1:'+PORT
mkdirSync(DATA,{recursive:true})
const key=DATA+'/acceso.txt'
if(!existsSync(key)) writeFileSync(key,randomBytes(18).toString('base64url'),{mode:0o600})
const secret=process.env.ADMIN_PASSWORD||readFileSync(key,'utf8').trim()
if(secret.length<14)throw Error('Clave demasiado corta')
const db=new DatabaseSync(DATA+'/tienda.db')
db.exec('CREATE TABLE IF NOT EXISTS store(id TEXT PRIMARY KEY, json TEXT); CREATE TABLE IF NOT EXISTS images(id TEXT PRIMARY KEY, bytes BLOB, mime TEXT)')
const get=id=>JSON.parse(db.prepare('SELECT json FROM store WHERE id=?').get(id)?.json||'null')
const save=(id,obj)=>db.prepare('INSERT OR REPLACE INTO store VALUES(?,?)').run(id,JSON.stringify(obj))

const sessions=new Map(),deliveries=new Map(),attempts=new Map()
setInterval(()=>{
 const now=Date.now()
 for(const [key,d] of deliveries)if(d.expires<=now)deliveries.delete(key)
 for(const [key,t] of sessions)if(t<=now)sessions.delete(key)
},60000).unref()
const shop=createShop({
 origin,secret,get,save,sessions,deliveries,attempts,
 getImage:id=>db.prepare('SELECT * FROM images WHERE id=?').get(id),
 saveImage:(id,bytes,mime)=>db.prepare('INSERT INTO images VALUES(?,?,?)').run(id,bytes,mime),
 transaction(fn){
   db.exec('BEGIN IMMEDIATE')
   try{fn();db.exec('COMMIT')}catch(e){db.exec('ROLLBACK');throw e}
 },
 serve(path,send){
 const file=path==='/'||path==='/admin'?'index.html':path.slice(1)
 if(/^[\w-]+\.(html|css|js|webp|ttf)$/.test(file)&&existsSync('public/'+file)){
 return send(readFileSync('public/'+file),200,({html:'text/html; charset=utf-8',js:'text/javascript; charset=utf-8',css:'text/css',webp:'image/webp',ttf:'font/ttf'})[file.split('.')[1]])}
 }
})
createServer(shop).listen(+PORT,'127.0.0.1',()=>console.log('Bella Mujer · '+origin))
