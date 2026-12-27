// The Spanish text is the key. A missing translation shows Spanish, never a blank or a code.
let words={}
export let LANG=typeof document!=='undefined'?(document.documentElement?.lang||'es'):'es'
export let BASE='/'
export let languages=[]
let numbers=new Intl.NumberFormat(LANG,{maximumFractionDigits:1})
export function setI18n({dict, lang, base, langs}={}){
  if(dict) words=dict
  if(lang){ LANG=lang; numbers=new Intl.NumberFormat(LANG,{maximumFractionDigits:1}) }
  if(base!=null) BASE=base
  if(langs) languages=langs
}
export function t(s,...values){
 const text=Object.hasOwn(words,s)?words[s]:s
 return values.length?text.replace(/\{(\d)\}/g,(_,i)=>typeof values[i]==='number'?numbers.format(values[i]):values[i]??''):text
}
export const tn=(n,one,many)=>t(new Intl.PluralRules(LANG).select(n)==='one'?one:many,n)
