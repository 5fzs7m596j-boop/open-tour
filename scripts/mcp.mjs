// MCP por stdio para agentes que trabajan en una copia del proyecto. Consulta, valida e integra propuestas en local.
import {createInterface} from 'node:readline'
import {readFile} from 'node:fs/promises'
import {existsSync} from 'node:fs'
import {spawnSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {server} from '../packages/agent/mcp.mjs'
const root=fileURLToPath(new URL('..',import.meta.url)),api=root+'publico/api/v1/'
const python=(args,input)=>spawnSync(process.env.PYTHON||'python3',['-B',...args],{cwd:root,input,encoding:'utf8',maxBuffer:2e7,timeout:120000})
function build(){const r=python(['scripts/build.py','--public']);if(r.status)throw Error('No compila: '+r.stderr.trim().split('\n').pop())}
const read=async f=>{if(!existsSync(api+'index.json'))build();return JSON.parse(await readFile(api+f,'utf8'))}
const store={index:()=>read('index.json'),city:(k,l)=>read((/^[A-Za-z-]{2,12}$/.test(l||'')?l+'/':'')+k+'.json'),schema:()=>read('propuesta.schema.json')}
function write(order,data){
 const r=order==='exportar'?python(['scripts/ciudad.py','exportar',data]):python(['scripts/ciudad.py',order,'-'],JSON.stringify(data))
 if(order==='exportar'){if(r.status)throw Error('No existe esa ciudad');return JSON.parse(r.stdout)}
 const lines=(r.stdout+r.stderr).trim().split('\n'),pick=w=>lines.filter(l=>l.startsWith(w)).map(l=>l.slice(6).trim())
 if(!r.status&&order==='integrar')build()
 return {ok:!r.status,errors:r.status&&!pick('ERROR').length?[lines.pop()]:pick('ERROR'),warnings:pick('AVISO'),next:r.status?'Corrige los errores y vuelve a validar.':order==='validar'?'integrar_propuesta':'Ejecuta scripts/verify.py y abre un pull request.'}
}
const handle=server(store,{write})
for await(const line of createInterface({input:process.stdin})){
 if(!line.trim())continue
 let m;try{m=JSON.parse(line)}catch{console.log(JSON.stringify({jsonrpc:'2.0',id:null,error:{code:-32700,message:'JSON no válido'}}));continue}
 const r=await handle(m);if(r)console.log(JSON.stringify(r))
}
