// Historias ya aprobadas de una ciudad.
import {published,json,failed} from '../../packages/agent/aportes.mjs'
export async function onRequestGet({request,env}){
 try{return json({historias:env.APORTES?await published(env.APORTES,new URL(request.url).searchParams.get('ciudad')||''):[]},200,{'Cache-Control':'public, max-age=300'})}catch(e){return failed(e)}
}
