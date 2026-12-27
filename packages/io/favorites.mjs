// «Quiero ir». The list lives in this browser. With an account the server is the shared copy, and only
// changes travel: replacing the whole list would bring back what another device has removed.
export const wantKey='ot-quiero-ir-v1'
export const wantSyncKey='ot-quiero-ir-sync-v1'

export function readWants(storage){
  try{const ids=JSON.parse(storage().getItem(wantKey)||'[]');return Array.isArray(ids)?ids.filter(x=>typeof x==='string'):[]}catch{return []}
}
function writeWants(storage,ids){
  try{storage().setItem(wantKey,JSON.stringify([...new Set(ids)]))}catch{}
}
// user: the account this list was last synced with. pending: changes the server has not confirmed.
// held: unconfirmed changes of accounts that signed out, waiting for that same account.
function readWantMeta(storage){
  try{const m=JSON.parse(storage().getItem(wantSyncKey)||'{}');return {user:m.user||null,pending:m.pending||{},held:m.held||{}}}catch{return {user:null,pending:{},held:{}}}
}
function writeWantMeta(storage,meta){
  try{storage().setItem(wantSyncKey,JSON.stringify(meta))}catch{}
}
export function toggleWantStored(storage,id){
  const ids=readWants(storage),on=!ids.includes(id),meta=readWantMeta(storage)
  writeWants(storage,on?ids.concat(id):ids.filter(x=>x!==id))
  meta.pending[id]=on?'add':'remove'
  writeWantMeta(storage,meta)
}
async function exchangeWants(storage,user,send){
  const before=readWantMeta(storage),ops=Object.entries(before.pending)
  const changes=new Map(Object.entries(before.held[user]||{}))
  // First account on this browser: everything saved so far joins it. Another account: only what was
  // added after the previous one signed out, never that person's list.
  if(before.user){for(const [id,op] of ops)if(op==='add'||before.user===user)changes.set(id,op)}
  else for(const id of readWants(storage))changes.set(id,'add')
  const pick=wanted=>[...changes].filter(([,op])=>op===wanted).map(([id])=>id)
  const server=await send({add:pick('add'),remove:pick('remove')})
  // Changes made while the request was in flight stay pending.
  const after=readWantMeta(storage)
  for(const [id,op] of ops)if(after.pending[id]===op)delete after.pending[id]
  const ids=new Set(server)
  for(const [id,op] of Object.entries(after.pending))op==='add'?ids.add(id):ids.delete(id)
  writeWants(storage,[...ids])
  delete after.held[user]
  writeWantMeta(storage,{user,pending:after.pending,held:after.held})
}
let wantQueue=Promise.resolve()
export function syncWants(storage,user,send){
  const run=wantQueue.then(()=>exchangeWants(storage,user,send)).then(()=>true,()=>false)
  wantQueue=run
  return run
}
// Signing out: the list stays on this device. Unsent changes are not handed to the next account.
export function releaseWants(storage,user){
  const meta=readWantMeta(storage)
  if(Object.keys(meta.pending).length)meta.held[user]={...meta.held[user],...meta.pending}
  writeWantMeta(storage,{user:meta.user,pending:{},held:meta.held})
}
export function wantSender(fetcher){
  return async({add,remove})=>{
    const change=add.length||remove.length
    const reply=await fetcher('/api/v1/me/favorites',change?{method:'POST',credentials:'include',keepalive:true,headers:{'Content-Type':'application/json'},body:JSON.stringify({add,remove})}:{credentials:'include'})
    if(!reply.ok)throw Error(reply.status)
    return (await reply.json()).favorites
  }
}
