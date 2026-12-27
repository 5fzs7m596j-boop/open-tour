// Personal plans of a signed-in reader. Every change is written here first and sent afterwards, so a
// lost connection or an expired session loses nothing. A plan is a list of places, whatever the language.
export const plansKey='ot-planes-v1'

function readPlans(storage){
  try{const all=JSON.parse(storage().getItem(plansKey)||'{}');return all&&typeof all==='object'?all:{}}catch{return {}}
}
function writePlans(storage,all){
  try{storage().setItem(plansKey,JSON.stringify(all))}catch{}
}
const planId=p=>[p.user,p.cityId,p.baseTourId,p.locale].join('|')

export function planStops(cityId,state){
  return state.order.map(id=>({poiId:cityId+':'+id,state:state.visited.includes(id)?'visited':state.skipped.includes(id)?'skipped':'pending'}))
}
export function planState(stops){
  const kept=stops.filter(s=>s.state!=='removed').map(s=>({id:s.poiId.slice(s.poiId.indexOf(':')+1),state:s.state}))
  const of=state=>kept.filter(s=>s.state===state).map(s=>s.id)
  return {order:kept.map(s=>s.id),selected:(kept.find(s=>s.state==='pending')||kept[0])?.id,visited:of('visited'),skipped:of('skipped')}
}
export function findPlan(storage,user,cityId,baseTourId){
  return Object.values(readPlans(storage))
    .filter(p=>p.user===user&&p.cityId===cityId&&p.baseTourId===baseTourId)
    .sort((a,b)=>b.editedAt-a.editedAt)[0]||null
}
// preset: the stops of the prepared walk. An untouched walk is not a plan.
export function keepPlanStored(storage,{user,cityId,baseTourId,locale,title,stops},preset,now){
  const old=findPlan(storage,user,cityId,baseTourId)
  const same=list=>JSON.stringify(list)===JSON.stringify(stops)
  if(old?same(old.stops):same(preset))return false
  const all=readPlans(storage),plan={user,cityId,baseTourId,locale:old?.locale||locale,title,stops,version:old?.version||0,editedAt:now,dirty:true}
  all[planId(plan)]=plan
  writePlans(storage,all)
  return true
}
async function pull(storage,user,send){
  const tours=await send.list(),all=readPlans(storage)
  for(const tour of tours){
    const remote={user,cityId:tour.city_id,baseTourId:tour.base_tour_id,locale:tour.locale,title:tour.title,
      stops:tour.stops.map(s=>({poiId:s.poi_id,state:s.state})),version:tour.version,editedAt:Date.parse(tour.updated_at),dirty:false}
    const local=all[planId(remote)]
    // An unsent local change survives unless another device saved something later.
    if(local?.dirty&&(local.version===remote.version||local.editedAt>=remote.editedAt))local.version=remote.version
    else all[planId(remote)]=remote
  }
  writePlans(storage,all)
}
async function push(storage,user,send){
  let stale=false
  for(const [id,plan] of Object.entries(readPlans(storage))){
    if(plan.user!==user||!plan.dirty)continue
    const {status,version}=await send.save({cityId:plan.cityId,baseTourId:plan.baseTourId,locale:plan.locale,title:plan.title,version:plan.version,stops:plan.stops})
    if(status===401)throw Error(status)
    if(status===412){stale=true;continue}
    const all=readPlans(storage),now=all[id]
    if(!now)continue
    if(version)now.version=version
    // A refused plan is kept here but not sent again. A change made during the request is still to be sent.
    if((version||status===400)&&now.editedAt===plan.editedAt)now.dirty=false
    writePlans(storage,all)
  }
  return stale
}
let planQueue=Promise.resolve()
function queued(task){
  const run=planQueue.then(task).then(()=>true,()=>false)
  planQueue=run
  return run
}
export function pushPlans(storage,user,send){
  return queued(async()=>{if(await push(storage,user,send)){await pull(storage,user,send);await push(storage,user,send)}})
}
export function syncPlans(storage,user,send){
  return queued(async()=>{await pull(storage,user,send);await push(storage,user,send)})
}
export function planSender(fetcher){
  return {
    async list(){
      const reply=await fetcher('/api/v1/me/tours',{credentials:'include'})
      if(!reply.ok)throw Error(reply.status)
      return (await reply.json()).tours
    },
    async save(plan){
      const reply=await fetcher('/api/v1/me/tours',{method:'POST',credentials:'include',keepalive:true,headers:{'Content-Type':'application/json'},body:JSON.stringify(plan)})
      return {status:reply.status,version:reply.ok?(await reply.json()).version:undefined}
    }
  }
}
