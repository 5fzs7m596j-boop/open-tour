import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import vm from 'node:vm'

const source = readFileSync(new URL('../apps/tools/moderar/app.js', import.meta.url), 'utf8')
const story = {
  id:'uno', tipo:'historia', categoria:'correccion', idioma:'es', idiomaEscrito:'español',
  fecha:'2026-12-29', donde:'Segovia, junto al Alcázar', titulo:'Acceso al jardín',
  texto:'La entrada al jardín está junto a la verja.', fuente:'https://example.org/entrada', firma:'<b>Viajera</b>'
}
const result = (body, ok=true) => ({ok, json:async()=>body})
const nodes = box => [box, ...box.children.flatMap(nodes)]
const byTag = (box, tag) => nodes(box).filter(node => node.tag===tag)
const button = (box, name) => byTag(box,'button').find(btn => btn.textContent===name)

async function panel(rows, {send, load}={}) {
  class Element {
    constructor(tag){this.tag=tag;this.children=[];this.value='';this.dataset={}}
    get textContent(){return (this.text||'')+this.children.map(n=>n.textContent).join('')}
    set textContent(text){this.text=String(text??'');this.children=[]}
    set innerHTML(_){assert.fail('Las propuestas se pintan como texto')}
    setAttribute(k,v){this[k]=String(v)}
    append(...children){this.children.push(...children)}
    replaceChildren(...nodes){this.children=nodes}
    remove(){this.removed=true}
  }
  const dom={}, posted=[], reads=[]
  const find=id=>dom[id]??=new Element('#'+id)
  const fetch=async(url,opt={})=>{
    if(url==='/api/moderar'){
      if(opt.method!=='POST')return result({pendientes:rows})
      posted.push(JSON.parse(opt.body))
      return send?send(posted.length):result({ok:true})
    }
    reads.push({url,opt})
    if(url==='/api/v1/cities')return result({cities:[{id:'segovia',name:'Segovia'},{id:'madrid',name:'Madrid'}]})
    if(load)return load(url)
    if(url==='/api/v1/cities/segovia')return result({places:[{id:'alcazar',name:'Alcázar de Segovia'}]})
    return result({places:[{id:'sol',name:'Puerta del Sol'}]})
  }
  find('key').value='solo-prueba'
  vm.runInNewContext(source,{
    document:{getElementById:find,createElement:tag=>new Element(tag)},
    fetch,sessionStorage:{getItem:()=>null,setItem(){}}
  })
  await find('open').onclick()
  return {box:find('list').children[0],posted,reads,status:find('status')}
}

test('una propuesta libre muestra fuente y firma sin interpretar texto y exige asignar una parada publicada',async()=>{
  const {box,posted,reads,status}=await panel([story])
  for(const field of ['Corrección',story.donde,story.fuente,story.firma,story.idiomaEscrito])assert.ok(box.textContent.includes(field),field)
  const [city,place]=byTag(box,'select'),yes=button(box,'Publicar')
  assert.ok(yes.disabled)
  assert.equal(city.value,'')
  city.value='segovia';await city.onchange()
  assert.ok(place.textContent.includes('Alcázar de Segovia'))
  assert.ok(yes.disabled)
  place.value='alcazar';place.onchange()
  assert.equal(yes.disabled,false)
  await yes.onclick()
  assert.deepEqual(posted,[{id:'uno',accion:'aceptar',ciudad:'segovia',lugar:'alcazar'}])
  assert.ok(box.removed)
  assert.match(status.textContent,/0 por revisar/)
  assert.ok(reads.every(r=>!r.opt.headers?.Authorization))
})

test('un error al publicar mantiene las correcciones y permite volver a intentarlo',async()=>{
  const {box,posted}=await panel([{...story,categoria:'consejo',ciudad:'segovia',lugar:'alcazar'}],{
    send:n=>n===1?result({error:'No se pudo guardar'},false):result({ok:true})
  })
  assert.match(box.textContent,/Consejo/)
  const field=byTag(box,'textarea').find(n=>n.value===story.texto)
  const yes=button(box,'Publicar')
  field.value='Observación ya comprobada en el acceso.'
  await yes.onclick()
  assert.ok(!box.removed)
  assert.match(box.textContent,/No se pudo guardar/)
  assert.equal(yes.disabled,false)
  assert.equal(posted[0].cambios.texto,field.value)
  await yes.onclick()
  assert.deepEqual(posted[1],posted[0])
  assert.ok(box.removed)
})

test('la carga tardía de Segovia no sustituye las paradas de Madrid',async()=>{
  let release
  const {box}=await panel([story],{load:url=>url.endsWith('segovia')?
    new Promise(resolve=>{release=resolve}):result({places:[{id:'sol',name:'Puerta del Sol'}]})})
  const [city,place]=byTag(box,'select')
  city.value='segovia';const slow=city.onchange()
  city.value='madrid';await city.onchange()
  release(result({places:[{id:'alcazar',name:'Alcázar de Segovia'}]}))
  await slow
  assert.match(place.textContent,/Puerta del Sol/)
  assert.doesNotMatch(place.textContent,/Alcázar/)
  assert.ok(button(box,'Publicar').disabled)
})

test('una traducción muestra las frases y se acepta sin anunciar una publicación',async()=>{
  const {box,posted,reads}=await panel([{tipo:'traduccion',id:'dos',idioma:'en',ciudad:'segovia',textos:{'place.alcazar.name':'<i>Castle</i>'}}])
  assert.match(box.textContent,/<i>Castle<\/i>/)
  assert.equal(button(box,'Publicar'),undefined)
  await button(box,'Aceptar traducción').onclick()
  assert.deepEqual(posted,[{id:'dos',accion:'aceptar'}])
  assert.equal(reads.length,0)
})
