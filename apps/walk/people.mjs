import {t,LANG,BASE} from '../../packages/core/i18n.mjs'
// What visitors add. Anyone can write, in any language and without an account. A person reviews it before it shows.
const inbox=/*INBOX*/false,issues=/*ISSUES*/''
const people=new Map()
let storyAt='',opened0=0
async function fetchPeople(key){
 if(!inbox||people.has(key))return
 people.set(key,[])
 try{
   const r=await fetch(BASE+'api/aportes?ciudad='+encodeURIComponent(key),{signal:AbortSignal.timeout?.(8000)})
   if(r.ok){const rows=(await r.json()).historias;if(Array.isArray(rows))people.set(key,rows.slice(0,500))}
 }catch{}
}
const told=id=>[...(data.people||[]),...(people.get(data.meta.key)||[])].filter((x,i,all)=>x.lugar===id&&all.findIndex(y=>y.id===x.id)===i)
function peopleBox(id){
 if(!pub)return ''
 const safe=u=>storySource(u)?`<a href="${esc(u)}" target="_blank" rel="ugc nofollow noreferrer noopener">${t('Fuente')} ↗</a>`:''
 return `<section class="people"><h2>${t('Lo que cuenta la gente')}</h2>${told(id).map(x=>`<article><h3 dir="auto" lang="${esc(x.idioma)}">${esc(x.titulo)}</h3><p dir="auto" lang="${esc(x.idioma)}">${esc(x.texto)}</p><small>${esc([x.firma,languageName(x.idioma)].filter(Boolean).join(', '))} ${safe(x.fuente)}</small></article>`).join('')||`<p>${t('Todavía nadie ha añadido nada aquí.')}</p>`}${btn('contribute',contributionWords()[0],id)}</section>`
}
const COMMON='es en fr de it pt ca eu gl nl pl cs sk sl hr sr ro hu bg el uk ru tr ar he fa hi bn ur zh ja ko th vi id ms sv da nb fi et lv lt is ga cy sq mk ka hy az kk sw am'.split(' ')
// Shipped with the reader so the form also works with a cached dictionary.
const contributionCopy={
 es:['Añadir o corregir información','¿Qué quieres aportar?','Historia','Corrección','Consejo práctico',
  '¿Qué detalle merece una segunda mirada? Indica dónde lo viste o cómo lo sabes.',
  '¿Qué dato cambiarías? Escribe la versión correcta y cómo comprobarla.',
  '¿Qué te habría ayudado al llegar? Indica el lugar y la fecha si puede cambiar.',
  'Título opcional','No se ha podido confirmar el envío. El texto sigue aquí.','Enviar para revisión'],
 en:['Add or correct information','What would you like to share?','Story','Correction','Practical tip',
  'What deserves a closer look? Tell us where you saw it or how you know.',
  'Which detail needs correcting? Give the correct information and a way to check it.',
  'What would have helped you on arrival? Include the place and date if things may change.',
  'Optional title','Submission could not be confirmed. Your text is still here.','Submit for review'],
 fr:['Ajouter ou corriger une information','Que souhaitez-vous partager ?','Histoire','Correction','Conseil pratique',
  'Quel détail mérite un second regard ? Où l’avez-vous vu ou comment le savez-vous ?',
  'Quel point faut-il corriger ? Indiquez la bonne information et comment la vérifier.',
  'Qu’auriez-vous aimé savoir en arrivant ? Précisez le lieu et la date si cela peut changer.',
  'Titre facultatif','Envoi non confirmé. Votre texte est toujours ici.','Envoyer pour relecture'],
 de:['Informationen ergänzen oder korrigieren','Was möchtest du beitragen?','Geschichte','Korrektur','Praktischer Tipp',
  'Welches Detail lohnt einen zweiten Blick? Wo hast du es gesehen oder woher weißt du das?',
  'Welche Angabe stimmt nicht? Nenne die richtige Information und wie man sie prüfen kann.',
  'Was hättest du bei der Ankunft gern gewusst? Nenne Ort und Datum, falls sich etwas ändern kann.',
  'Titel (optional)','Der Eingang konnte nicht bestätigt werden. Dein Text ist noch da.','Zur Prüfung senden'],
 it:['Aggiungi o correggi informazioni','Che cosa vuoi condividere?','Storia','Correzione','Consiglio pratico',
  'Quale dettaglio merita un secondo sguardo? Dove lo hai visto o come lo sai?',
  'Quale dato va corretto? Indica la versione corretta e come verificarla.',
  'Cosa ti sarebbe stato utile sapere prima di arrivare? Indica luogo e data se può cambiare.',
  'Titolo facoltativo','Invio non confermato. Il testo è ancora qui.','Invia per la revisione'],
 pt:['Adicionar ou corrigir informações','O que queres partilhar?','História','Correção','Conselho prático',
  'Que detalhe merece um segundo olhar? Onde o viste ou como sabes disso?',
  'Que dado está errado? Indica a informação correta e como a verificar.',
  'O que te teria ajudado à chegada? Indica o local e a data se a situação puder mudar.',
  'Título opcional','Não foi possível confirmar o envio. O texto continua aqui.','Enviar para revisão']
}
const contributionWords=()=>contributionCopy[LANG]||contributionCopy.es
const contributionKinds=['historia','correccion','consejo']
function storySource(url){
 if(!/^https:\/\/[^\s"<>]+$/i.test(url||''))return false
 try{const u=new URL(url);return !!u.hostname&&!u.username&&!u.password&&u.href.length<=400}catch{return false}
}
function contribute(id=''){
 storyAt=id||'';opened0=Date.now()
 const here=storyAt&&w?.stops[storyAt]?place(storyAt).name:document.body.classList.contains('landing')?'':city||''
 const copy=contributionWords()
 dialog(copy[0],`<div id="stForm" data-clarity-mask="true"><p>${here?`<strong>${esc(here)}.</strong> `:''}${t('Cuéntanos algo que sepas de este sitio, o corrige lo que esté mal. En tu idioma y sin cuenta. Una persona lo revisa antes de publicarlo.')}</p>
 ${here?'':`<label for="stWhere">${t('¿De qué ciudad y lugar?')}</label><input id="stWhere" class="full" maxlength="120">`}
 <label for="stKind">${copy[1]}</label>
 <select id="stKind" class="full">${contributionKinds.map((k,i)=>`<option value="${k}">${copy[2+i]}</option>`).join('')}</select>
 <label for="stLang">${t('Idioma en el que escribes')}</label><input id="stLang" class="full" list="stLangs" autocomplete="off" value="${esc(languageName(new Intl.Locale(navigator.language||LANG).language))}"><datalist id="stLangs">${COMMON.map(c=>`<option value="${esc(languageName(c))}">`).join('')}</datalist>
 <label id="stTitleLabel" for="stTitle">${t('Título')}</label><input id="stTitle" class="full" maxlength="90" dir="auto">
 <label for="stText" id="stHint"></label><textarea id="stText" rows="6" maxlength="1500" dir="auto"></textarea>
 <label for="stSource">${t('¿Dónde se puede comprobar? Enlace, si lo hay')}</label><input id="stSource" class="full" type="url" maxlength="400" placeholder="https://">
 <label for="stName">${t('Firma, si quieres que se vea')}</label><input id="stName" class="full" maxlength="60" autocomplete="off">
 <input id="stTrap" class="sr" tabindex="-1" autocomplete="off" aria-hidden="true">
 <label class="consent"><input type="checkbox" id="stOk"><span>${t('El texto es mío y no lleva datos personales de nadie. Permito que se publique, se corrija y se traduzca aquí.')}</span></label>
 ${btn('sendstory',copy[10],'','primary full')}<p id="stStatus" role="status"></p></div>`)
 const kind=$('stKind')
 kind.onchange=()=>{
   const index=Math.max(0,contributionKinds.indexOf(kind.value))
   $('stHint').textContent=copy[5+index]
   $('stTitleLabel').textContent=index===0?t('Título'):copy[8]
 }
 kind.onchange()
}
// A typed name ("polski", "Polish") or a code ("pl") both work. Anything else travels as written, for the reviewer.
function languageCode(text){
 const v=text.trim();if(!v)return ''
 for(const c of [...COMMON,LANG,navigator.language])for(const shown of [LANG,c])try{if(new Intl.DisplayNames([shown],{type:'language'}).of(c).toLowerCase()===v.toLowerCase())return c}catch{}
 try{return Intl.getCanonicalLocales(v)[0]}catch{return ''}
}
function readStory(){
 const v=id=>$(id)?.value.trim()||'',out=$('stStatus'),typed=v('stLang'),lang=languageCode(typed)
 const categoria=v('stKind')||'historia'
 const story={tipo:'historia',categoria,ciudad:storyAt||!document.body.classList.contains('landing')?data?.meta.key||'':'',lugar:storyAt,donde:v('stWhere'),idioma:lang||'und',idiomaEscrito:typed,titulo:v('stTitle'),texto:v('stText'),fuente:v('stSource'),firma:v('stName'),acepta:$('stOk').checked,web:$('stTrap').value,segundos:Math.round((Date.now()-opened0)/1000)}
 const fail=(id,s)=>{out.textContent=t(s);$(id).focus();return null}
 if(!story.idiomaEscrito)return fail('stLang','Escribe en qué idioma está.')
 if($('stWhere')&&!story.donde)return fail('stWhere','Dinos de qué lugar hablas.')
 if(!story.titulo&&categoria!=='historia'){
   const label=contributionWords()[2+contributionKinds.indexOf(categoria)]
   const at=storyAt&&w?.stops[storyAt]?place(storyAt).name:story.donde
   story.titulo=Array.from([label,at].filter(Boolean).join(' · ')).slice(0,80).join('')
   if(story.titulo.length>90)story.titulo=label
 }
 if(!story.titulo)return fail('stTitle','Ponle un título.')
 if(story.texto.length<10)return fail('stText','Cuéntanos un poco más.')
 if(story.fuente&&!storySource(story.fuente))return fail('stSource','El enlace tiene que empezar por https://')
 if(!story.acepta)return fail('stOk','Falta marcar la casilla.')
 return story
}
async function sendStory(){
 const story=readStory();if(!story)return
 const out=$('stStatus'),b=dlg.querySelector('[data-op=sendstory]')
 if(!b||b.disabled)return
 if(!inbox)return offerStory()
 b.disabled=true;out.textContent=t('Enviando…')
 try{
   const r=await fetch(BASE+'api/aportar',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(story),signal:AbortSignal.timeout?.(15000)})
   if(!b.isConnected||!dlg.open)return
   if(r.status===429){out.textContent=t('Hoy ya has enviado muchas. Vuelve mañana.');b.disabled=false;return}
   if(!r.ok||!(await r.json()).ok)throw Error(r.status)
   if(!b.isConnected||!dlg.open)return
   dialog(t('Gracias'),`<p>${t('Lo leeremos y, si encaja, aparecerá en la guía. Puede tardar unos días.')}</p>${btn('cancel',t('Volver al paseo'),'','primary full')}`)
 }catch{if(b.isConnected&&dlg.open){b.disabled=false;out.textContent=contributionWords()[9]}}
}
// Without a mailbox, or without network, nothing written is lost.
function offerStory(){
 $('stStatus').innerHTML=`${t('Ahora no se puede enviar desde aquí. Tu texto sigue en el formulario. Mándalo de otra forma:')}<br>${contact.mail?btn('storymail',t('Enviar por correo')):''}${btn('storyshare',navigator.share?t('Compartir'):t('Copiar'))}${issues?`<a class="way" target="_blank" rel="noreferrer noopener" href="${esc(issues)}">GitHub ↗</a>`:''}`
}
async function shareStory(op){
 const s=readStory();if(!s)return
 const text=[s.titulo,s.texto,s.fuente,s.firma,[s.ciudad,s.lugar,s.donde,s.idiomaEscrito].filter(Boolean).join(' / ')].filter(Boolean).join('\n\n')
 if(op==='storymail'){location.href='mailto:'+contact.mail+'?subject='+encodeURIComponent(brandName()+': '+s.titulo)+'&body='+encodeURIComponent(text);return}
 try{if(navigator.share)await navigator.share({title:brandName(),text});else{await navigator.clipboard.writeText(text);$('stStatus').textContent=t('Copiado.')}}catch(e){if(e.name!=='AbortError')$('stStatus').textContent=t('No se pudo. Selecciona el texto y cópialo a mano.')}
}
