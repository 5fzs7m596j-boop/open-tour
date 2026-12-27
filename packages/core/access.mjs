// UX only. No identity claims. Real authorization must be enforced on the server.
const personal=new Set(['plan','toggle','up','down','add','original','save','erase','confirm','resume','download','import','bring','sync'])
export function needsProfile(op){return personal.has(op)}
export function scopeWalk(model,owner){
 if(owner!=='visitor'&&typeof owner!=='string')throw Error('Perfil desconocido')
 return {...model,key:'ot31:'+owner+':'+model.key,owner}
}
export function authorizeChange(owner,profile,op){
 return !needsProfile(op)||Boolean(profile&&owner===profile)
}
