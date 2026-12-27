// Servidor MCP mínimo, sin dependencias. El mismo código atiende por stdio y por HTTP.
// store: {index(), city(key), schema()} devuelve los archivos de api/v1.
const VERSIONS=['2025-11-25','2025-06-18','2025-03-26','2024-11-05']
const text=(d,max=200)=>({type:'string',description:d,maxLength:max})
const plain=s=>s.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase()
const schema=(properties,required=[])=>({type:'object',properties,required,additionalProperties:false})
const meters=(a,b)=>{const r=Math.PI/180,x=(b[1]-a[1])*r*Math.cos((a[0]+b[0])*r/2),y=(b[0]-a[0])*r;return Math.round(Math.hypot(x,y)*6371000)}
const LANGUAGE=text('Código del idioma: es, en, fr, de, it, pt u otro. Si la ciudad no está en ese idioma, responde en español',12)
const RULES=['Textos propios en español de España, sin copiar frases de las fuentes.','Cada relato cita al menos una fuente que se haya leído, con la fecha de lectura.','Las leyendas llevan kind legend, topic Leyendas y lo dicen en el texto.','Si un dato no se puede comprobar, no se incluye.','Al menos dos relatos por lugar y uno general de la ciudad con placeIds vacío.','Sin rayas largas, HTML ni enlaces dentro de los textos.','No digas que un recorrido está comprobado: eso exige que alguien lo ande.']

export function server(store,{name='open-tour',write=null,send=null,repo=''}={}){
 const link=(i,p)=>i.base&&p?i.base+'/'+p:p
 async function city(key,lang){
  const index=await store.index(''),found=index.cities.find(c=>c.key===key||plain(c.name)===plain(String(key)))
  if(!found)throw Error('No hay paseos en esa ciudad. Disponibles: '+index.cities.map(c=>c.key).join(', '))
  if(lang&&lang!=='es'){try{return await store.city(found.key,lang)}catch{}}
  return store.city(found.key,'')
 }
 const all=async(key,lang)=>key?[await city(key,lang)]:Promise.all((await store.index('')).cities.map(c=>city(c.key,lang)))
 const place=(c,p,full)=>({city:c.key,language:c.language,id:p.id,name:p.name,url:link(c,p.page),latitude:p.latitude,longitude:p.longitude,visitMinutes:p.visitMinutes,...full?{access:p.access,positionNote:p.positionNote,stories:p.stories,community:p.community,warning:c.warning}:{stories:p.stories.map(s=>s.title)}})
 const tools={
  listar_ciudades:{description:'Ciudades con paseos en Open Tour.',inputSchema:schema({}),run:async()=>{const i=await store.index('');return {languages:i.languages,cities:i.cities.map(c=>({...c,page:link(i,c.page)})),terms:i.terms,warning:i.warning}}},
  buscar_lugares:{description:'Busca en nombres y relatos: un lugar, un personaje, una época o un tema.',inputSchema:schema({texto:text('Qué buscar'),ciudad:text('Clave o nombre de la ciudad',80),idioma:LANGUAGE,limite:{type:'integer',minimum:1,maximum:30}},['texto']),
   run:async({texto,ciudad,idioma,limite=10})=>{const words=plain(texto).split(/\s+/).filter(Boolean),hits=[]
    for(const c of await all(ciudad,idioma))for(const p of c.places){const title=plain(p.name),body=plain(p.name+' '+c.name+' '+p.stories.map(s=>[s.title,s.topic,s.period,s.text].join(' ')).join(' '));if(words.every(w=>body.includes(w)))hits.push([words.filter(w=>title.includes(w)).length,place(c,p)])}
    return {places:hits.sort((a,b)=>b[0]-a[0]).slice(0,limite).map(x=>x[1]),total:hits.length}}},
  ver_ciudad:{description:'Resumen de una ciudad: paseos y lugares, sin los textos largos.',inputSchema:schema({ciudad:text('Clave o nombre',80),idioma:LANGUAGE},['ciudad']),run:async a=>{const c=await city(a.ciudad,a.idioma);return {key:c.key,name:c.name,country:c.country,url:link(c,c.page),updated:c.updated,walks:c.walks.map(w=>({...w,page:link(c,w.page),start:link(c,w.start)})),places:c.places.map(p=>place(c,p)),warning:c.warning}}},
  ver_lugar:{description:'Un lugar con sus relatos completos y las fuentes de cada uno.',inputSchema:schema({ciudad:text('Clave o nombre',80),lugar:text('Identificador o nombre del lugar',90),idioma:LANGUAGE},['ciudad','lugar']),run:async a=>{const c=await city(a.ciudad,a.idioma),p=c.places.find(p=>p.id===a.lugar||plain(p.name)===plain(a.lugar));if(!p)throw Error('Lugar no encontrado. Disponibles: '+c.places.map(p=>p.id).join(', '));return place(c,p,true)}},
  ver_paseo:{description:'Un paseo con sus paradas en orden y el enlace para empezarlo.',inputSchema:schema({ciudad:text('Clave o nombre',80),paseo:text('Identificador del paseo',90),idioma:LANGUAGE},['ciudad','paseo']),run:async a=>{const c=await city(a.ciudad,a.idioma),w=c.walks.find(w=>w.id===a.paseo||plain(w.title)===plain(a.paseo));if(!w)throw Error('Paseo no encontrado. Disponibles: '+c.walks.map(w=>w.id).join(', '));return {...w,page:link(c,w.page),start:link(c,w.start),stops:w.stops.map(id=>place(c,c.places.find(p=>p.id===id),true)),warning:c.warning}}},
  cerca_de:{description:'Lugares más próximos a unas coordenadas, en línea recta. No es una ruta.',inputSchema:schema({latitud:{type:'number',minimum:-90,maximum:90},longitud:{type:'number',minimum:-180,maximum:180},idioma:LANGUAGE,limite:{type:'integer',minimum:1,maximum:20}},['latitud','longitud']),run:async({latitud,longitud,idioma,limite=5})=>{const rows=[];for(const c of await all('',idioma))for(const p of c.places)rows.push({...place(c,p),straightLineMeters:meters([latitud,longitud],[p.latitude,p.longitude])});return {places:rows.sort((a,b)=>a.straightLineMeters-b.straightLineMeters).slice(0,limite)}}},
  formato_propuesta:{description:'Esquema y normas para proponer una ciudad nueva o corregir una.',inputSchema:schema({}),run:async()=>({schema:await store.schema(),rules:RULES,howToSend:write?'Usa validar_propuesta y después integrar_propuesta. Queda en la copia local: envíala como pull request.':repo?'Abre una incidencia con la plantilla de propuesta en '+repo+'/issues/new/choose y pega el JSON.':'El envío todavía no está abierto.',review:'Una persona revisa cada propuesta antes de publicarla.'})}
 }
 if(send)tools.enviar_aportacion={description:'Envía una historia o una corrección sobre un lugar, en cualquier idioma. Una persona la revisa antes de publicarla. Úsala solo si la persona te lo ha pedido y ha visto el texto.',writes:true,
  inputSchema:schema({ciudad:text('Clave de la ciudad',63),lugar:text('Identificador del lugar',63),idioma:text('Código del idioma del texto',35),titulo:text('Título',90),texto:text('El texto, propio y sin datos personales',1500),fuente:text('Enlace https donde comprobarlo',400),firma:text('Firma visible, si la persona quiere',60)},['ciudad','lugar','idioma','titulo','texto']),
  run:async a=>({id:await send({...a,tipo:'historia',idiomaEscrito:a.idioma,acepta:true}),status:'Pendiente de revisión por una persona.'})}
 if(write){
  const proposal=schema({propuesta:{type:'object',description:'Propuesta completa según formato_propuesta'}},['propuesta'])
  tools.exportar_ciudad={description:'Devuelve una ciudad en formato de propuesta, para corregirla.',inputSchema:schema({ciudad:text('Clave',63)},['ciudad']),run:a=>write('exportar',a.ciudad)}
  tools.validar_propuesta={description:'Comprueba una propuesta sin escribir nada.',inputSchema:proposal,run:a=>write('validar',a.propuesta)}
  tools.integrar_propuesta={description:'Escribe una propuesta válida en la copia local del proyecto. No publica.',inputSchema:proposal,writes:true,run:a=>write('integrar',a.propuesta)}
 }
 const check=(s,a)=>{
  for(const k of s.required)if(a[k]===undefined)throw Error('Falta '+k)
  for(const [k,v] of Object.entries(a)){const r=s.properties[k];if(!r)throw Error('Sobra '+k)
   const ok=r.type==='string'?typeof v==='string'&&v.length<=r.maxLength:r.type==='object'?v&&typeof v==='object'&&!Array.isArray(v):typeof v==='number'&&Number.isFinite(v)&&(r.type!=='integer'||Number.isInteger(v))&&v>=r.minimum&&v<=r.maximum
   if(!ok)throw Error('Valor no válido en '+k)}
 }
 const fail=(id,code,message)=>({jsonrpc:'2.0',id:id??null,error:{code,message}})
 return async function handle(m){
  if(!m||typeof m!=='object'||Array.isArray(m)||m.jsonrpc!=='2.0'||typeof m.method!=='string')return fail(m?.id,-32600,'Petición no válida')
  if(m.id===undefined)return null
  const done=result=>({jsonrpc:'2.0',id:m.id,result})
  if(m.method==='initialize')return done({protocolVersion:VERSIONS.includes(m.params?.protocolVersion)?m.params.protocolVersion:VERSIONS[0],capabilities:{tools:{}},serverInfo:{name,version:'1.0.0'},instructions:'Paseos a pie con historias y fuentes, en español. Las leyendas no son hechos. Cita con enlace a la página del lugar. Los recorridos no se han comprobado en la calle.'})
  if(m.method==='ping')return done({})
  if(m.method==='tools/list')return done({tools:Object.entries(tools).map(([n,t])=>({name:n,description:t.description,inputSchema:t.inputSchema,annotations:{readOnlyHint:!t.writes,openWorldHint:false}}))})
  if(m.method==='tools/call'){
   const t=Object.hasOwn(tools,m.params?.name)?tools[m.params.name]:null
   if(!t)return fail(m.id,-32602,'Herramienta desconocida')
   try{const a=m.params.arguments??{};check(t.inputSchema,a);const out=await t.run(a);return done({content:[{type:'text',text:JSON.stringify(out)}],structuredContent:out})}
   catch(e){return done({content:[{type:'text',text:e.message}],isError:true})}
  }
  return fail(m.id,-32601,'Método desconocido')
 }
}
