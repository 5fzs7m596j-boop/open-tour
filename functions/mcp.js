// MCP por HTTP. Lee, y recibe aportaciones si hay buzón. Cloudflare Pages lo publica en /mcp al desplegar desde GitHub. Otros alojamientos lo ignoran.
import {server} from '../packages/agent/mcp.mjs'
import {receive} from '../packages/agent/aportes.mjs'
const headers={'Content-Type':'application/json','Access-Control-Allow-Origin':'*','Access-Control-Allow-Methods':'POST, OPTIONS','Access-Control-Allow-Headers':'Content-Type, Accept, MCP-Protocol-Version, Mcp-Session-Id','Cache-Control':'no-store'}
const reply=(body,status=200)=>new Response(body===null?null:JSON.stringify(body),{status,headers})
export async function onRequest({request,env}){
 if(request.method==='OPTIONS')return reply(null,204)
 if(request.method!=='POST')return new Response('Usa POST con JSON-RPC',{status:405,headers:{...headers,Allow:'POST, OPTIONS','Content-Type':'text/plain; charset=utf-8'}})
 const raw=await request.text()
 if(raw.length>20000)return reply({jsonrpc:'2.0',id:null,error:{code:-32600,message:'Petición demasiado larga'}},413)
 let m;try{m=JSON.parse(raw)}catch{return reply({jsonrpc:'2.0',id:null,error:{code:-32700,message:'JSON no válido'}},400)}
 const read=async f=>{const r=await env.ASSETS.fetch(new URL('/api/v1/'+f,request.url));if(!r.ok)throw Error('Datos no disponibles');return r.json()}
 const r=await server({index:()=>read('index.json'),city:(k,l)=>read((/^[A-Za-z-]{2,12}$/.test(l||'')?l+'/':'')+k+'.json'),schema:()=>read('propuesta.schema.json')},{repo:env.OT_REPO||'',send:env.APORTES?d=>receive(env.APORTES,d,{ip:request.headers.get('CF-Connecting-IP')||'',salt:env.OT_MODERAR||''}):null})(m)
 return r?reply(r):reply(null,202)
}
