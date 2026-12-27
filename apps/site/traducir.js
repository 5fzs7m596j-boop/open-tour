'use strict'
const $=id=>document.getElementById(id),C=/*CONF*/{},T=s=>C.words[s]||s,opened=Date.now()
let pack,rows=[]
const code=()=>{const v=$('lang').value.trim();for(const c of C.common)for(const shown of [C.lang,c])try{if(new Intl.DisplayNames([shown],{type:'language'}).of(c).toLowerCase()===v.toLowerCase())return c}catch{}try{return Intl.getCanonicalLocales(v)[0]||''}catch{return ''}}
const slot=()=>'ot-trad:'+$('pack').value+':'+code()
const draft=()=>{try{return JSON.parse(localStorage.getItem(slot()))||{}}catch{return {}}}
function keep(){const d={};for(const a of document.querySelectorAll('textarea[data-key]'))if(a.value.trim())d[a.dataset.key]=a.value.trim();try{localStorage.setItem(slot(),JSON.stringify(d))}catch{};$('count').textContent=Object.keys(d).length+' / '+rows.length;return d}
async function load(){
 const lang=code();$('list').innerHTML='';$('send').hidden=true;if(!lang){$('status').textContent=T('Escribe en qué idioma está.');return}
 $('status').textContent=T('Cargando…')
 try{pack=await (await fetch(C.base+'i18n/'+$('pack').value+'.json')).json()}catch{$('status').textContent=T('Comprueba la conexión y vuelve a intentarlo.');return}
 const have=pack.hechas[lang]||pack.hechas[lang.split('-')[0]]||{},mine=draft(),from=$('from').value
 rows=pack.textos;$('status').textContent=T('Se guarda solo en este navegador mientras escribes. Deja en blanco lo que no sepas.')
 for(const [key,es,en] of rows){
   const box=document.createElement('div'),src=document.createElement('p'),a=document.createElement('textarea')
   src.textContent=from==='en'&&en?en:es;src.lang=from==='en'&&en?'en':'es';a.dataset.key=key;a.dir='auto';a.lang=lang;a.rows=Math.min(8,1+Math.ceil(es.length/45));a.maxLength=2500;a.value=mine[key]||have[key]||'';a.setAttribute('aria-label',src.textContent.slice(0,80));a.oninput=keep;box.append(src,a);$('list').append(box)
 }
 $('send').hidden=false;keep()
}
async function send(){
 const textos=keep(),have=pack.hechas[code()]||{},changed=Object.fromEntries(Object.entries(textos).filter(([k,v])=>have[k]!==v))
 if(!Object.keys(changed).length){$('status2').textContent=T('Todavía no has traducido nada.');return}
 if(!$('ok').checked){$('status2').textContent=T('Falta marcar la casilla.');$('ok').focus();return}
 const d={tipo:'traduccion',ciudad:$('pack').value,idioma:code(),idiomaEscrito:$('lang').value.trim(),firma:$('name').value.trim(),textos:changed,acepta:true,web:'',segundos:Math.round((Date.now()-opened)/1000)}
 $('go').disabled=true;$('status2').textContent=T('Enviando…')
 try{if(!C.inbox)throw 0;const r=await fetch(C.base+'api/aportar',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(d)});if(!r.ok)throw r.status;$('status2').textContent=T('Gracias')+'. '+T('Lo leeremos y, si encaja, aparecerá en la guía. Puede tardar unos días.')}
 catch{const u=URL.createObjectURL(new Blob([JSON.stringify(d,null,1)],{type:'application/json'})),a=document.createElement('a');a.href=u;a.download=`traduccion-${d.ciudad}-${d.idioma}.json`;a.click();setTimeout(()=>URL.revokeObjectURL(u),3000);$('status2').textContent=T('No se puede enviar desde aquí. Hemos descargado tu traducción en un archivo: mándala a quien lleva la guía.')}
 $('go').disabled=false
}
$('start').onclick=load;$('go').onclick=send
