// Recibe una aportación de cualquiera. Necesita un espacio KV enlazado como APORTES.
import {receive,body,json,failed} from '../../packages/agent/aportes.mjs'
export async function onRequestPost({request,env}){
 if(!env.APORTES)return json({error:'Buzón cerrado'},503)
 const origin=request.headers.get('Origin');if(origin&&new URL(origin).host!==new URL(request.url).host)return json({error:'Origen no válido'},403)
 try{return json({ok:true,id:await receive(env.APORTES,await body(request),{ip:request.headers.get('CF-Connecting-IP')||'',salt:env.OT_MODERAR||''})},201)}catch(e){return failed(e)}
}
