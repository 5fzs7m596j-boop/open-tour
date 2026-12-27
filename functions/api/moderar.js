// Revisión. Solo con la clave OT_MODERAR, de 16 caracteres o más.
import {pending,published,decide,allowed,body,json,failed} from '../../packages/agent/aportes.mjs'
export async function onRequest({request,env}){
 if(!env.APORTES)return json({error:'Buzón cerrado'},503)
 if(!await allowed(request,env.OT_MODERAR))return json({error:'Clave no válida'},401)
 try{
   if(request.method==='GET'){const q=new URL(request.url).searchParams;return json(q.get('ciudad')?{publicadas:await published(env.APORTES,q.get('ciudad'))}:{pendientes:await pending(env.APORTES),traducciones:await pending(env.APORTES,'trad:')})}
   if(request.method==='POST')return json(await decide(env.APORTES,await body(request)))
   return json({error:'Método no válido'},405)
 }catch(e){return failed(e)}
}
