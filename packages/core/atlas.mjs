export function globalId(meta,kind,id){return ['ot',meta.namespace,kind,id].join(':')}
export function within([west,south,east,north],[lon,lat]){
 return lon>=-180&&lon<=180&&lat>=south&&lat<=north&&(west<=east?lon>=west&&lon<=east:lon>=west||lon<=east)
}
export function resolveLocale(meta,want){
 let wanted
 try{wanted=Intl.getCanonicalLocales(want)[0]}catch{return meta.defaultLocale}
 return meta.locales.find(x=>x===wanted)||meta.locales.find(x=>x.split('-')[0]===wanted?.split('-')[0])||meta.defaultLocale
}
export function destination(atlas,key,want){
 const entry=atlas.find(x=>x.meta.key===key)
 if(!entry)throw Error('Destino desconocido')
 const {meta,translations}=entry, locale=resolveLocale(meta,want)
 const c=translations[locale]
 if(!c||c.locale!==locale||!meta.locales.includes(meta.defaultLocale))throw Error('Idioma no disponible')
 const format=new Intl.DateTimeFormat(locale,{dateStyle:'medium',timeZone:meta.zone})
 if(c.places.some(x=>x.point&&!within(meta.bbox,x.point)))throw Error('Fuera del ámbito del paquete')
 return {...c,meta,format,date:iso=>new Intl.DateTimeFormat(locale,{dateStyle:'medium',timeZone:'UTC'}).format(new Date(iso+'T00:00:00Z'))}
}
