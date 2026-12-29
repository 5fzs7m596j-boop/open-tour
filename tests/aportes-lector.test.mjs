import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import vm from 'node:vm'
import {checkContribution} from '../src/contributions.js'

const source=readFileSync(new URL('../apps/walk/people.mjs',import.meta.url),'utf8').replace(/^import .*$/m,'').replace('/*INBOX*/false','true')
const sample={tipo:'historia',acepta:true,ciudad:'segovia',lugar:'postigo',idioma:'es',titulo:'La escalera',texto:'Detalle aportado en el paseo.'}
test('categoría acotada, versión anterior admitida y fuente sin credenciales',()=>{
 for(const categoria of ['historia','consejo','correccion'])assert.equal(checkContribution({...sample,categoria}).categoria,categoria)
 assert.equal(checkContribution(sample).categoria,'historia')
 assert.throws(()=>checkContribution({...sample,categoria:'publicar'}))
 assert.throws(()=>checkContribution({...sample,fuente:'https://:privado@example.org/'}))
})
function form(lang='es'){
 const fields=Object.fromEntries(['stLang','stTitle','stText','stSource','stName','stTrap','stOk','stStatus','stKind','stTitleLabel','stHint','stForm'].map(id=>[id,{value:'',focus(){},isConnected:true}]))
 const button={isConnected:true},ui=[],payload=[]
 const ctx={LANG:lang,$:id=>fields[id],BASE:'/',navigator:{language:'es'},document:{body:{classList:{contains:()=>false}}},
  w:{stops:{postigo:true}},place:()=>({name:'Postigo del Consuelo'}),data:{meta:{key:'segovia'}},
  Intl,URL,AbortSignal,languageName:x=>x,t:x=>x,btn:()=>'',esc:x=>x,dialog:(title,body)=>ui.push({title,body}),
  dlg:{open:true,querySelector:()=>button},fetch:async(url,opt)=>{payload.push(JSON.parse(opt.body));return {ok:true,status:201,json:async()=>({ok:true,id:'123'})}}}
 vm.runInNewContext(source,ctx)
 ctx.contribute('postigo')
 return {ctx,fields,button,ui,payload}
}
test('en los seis idiomas hay tres opciones y pautas de verificación para cada una',()=>{
 const names=new Set()
 for(const l of ['es','fr','it','pt','de','en']){
  const {ui,fields}=form(l)
  for(const cat of ['historia','correccion','consejo'])assert.match(ui[0].body,new RegExp('value="'+cat+'"'))
  names.add(ui[0].title)
  const hints=new Set()
  for(const cat of ['historia','correccion','consejo']){fields.stKind.value=cat;fields.stKind.onchange();hints.add(fields.stHint.textContent)}
  assert.equal(hints.size,3)
 }
 assert.equal(names.size,6)
})
test('una corrección sin título llega a la parada correcta solo al aceptar',async()=>{
 const {ctx,fields,ui,payload}=form()
 fields.stLang.value='es';fields.stKind.value='correccion';fields.stKind.onchange()
 fields.stText.value='La placa está junto al último peldaño.'
 await ctx.sendStory()
 assert.equal(payload.length,0)
 fields.stOk.checked=true
 await ctx.sendStory()
 assert.equal(ui.length,2)
 const s=checkContribution(payload[0])
 assert.equal(s.categoria,'correccion')
 assert.equal(s.lugar,'postigo')
 assert.equal(s.ciudad,'segovia')
 assert.match(s.titulo,/Postigo/)
})
test('una respuesta tardía no tapa una nueva aportación',async()=>{
 const {ctx,fields,button,ui}=form()
 fields.stLang.value='es';fields.stKind.value='historia';fields.stTitle.value='Prueba'
 fields.stText.value='Información sobre la plaza.';fields.stOk.checked=true
 const pending=ctx.sendStory()
 button.isConnected=false
 await pending
 assert.equal(ui.length,1)
})

test('el filtro invisible no hereda los márgenes interiores ni la altura de los campos táctiles',()=>{
 const css=readFileSync(new URL('../apps/walk/marca.css', import.meta.url),'utf8')
 const rule=css.match(/#stTrap\s*\{([^}]+)\}/)?.[1]||''
 assert.match(rule,/padding:\s*0\b/)
 assert.match(rule,/min-height:\s*0\b/)
 assert.match(rule,/inset-inline-start:\s*0\b/)
 assert.match(source, /id="stTrap" class="sr" tabindex="-1" autocomplete="off" aria-hidden="true"/)
})
