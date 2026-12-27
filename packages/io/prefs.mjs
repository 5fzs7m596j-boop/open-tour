// Reader choices that outlive the tab. Storage may be missing or blocked: then nothing is remembered.
export const streetsKey='ot-calles-v1'
// '' means no choice yet: the guide asks once before the first walk.
export function readStreets(storage){
  try{const value=storage().getItem(streetsKey);return value==='si'||value==='no'?value:''}catch{return ''}
}
export function writeStreets(storage,value){
  try{
    if(value==='si'||value==='no')storage().setItem(streetsKey,value)
    else storage().removeItem(streetsKey)
  }catch{}
}
