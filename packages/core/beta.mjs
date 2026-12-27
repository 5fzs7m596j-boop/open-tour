// Deterministic synthetic scenarios. No real tokens, addresses or analytics.
export function betaSession(now){
  const codes=new Map([
    ['OT-ALBA',{expires:now+3600000}],
    ['OT-FIN',{expires:now+3600000,used:true}],
    ['OT-AYER',{expires:now-1}],
    ['OT-BAJA',{expires:now+3600000,revoked:true}]
  ])
  const members=new Set(['demo-a','demo-b'])
  let queued=false
  return {
    canEnter:profile=>members.has(profile),
    redeem(code,when){
      const entry=codes.get(code)
      if(!entry)return 'invalid'
      if(entry.revoked)return 'revoked'
      if(entry.used)return 'used'
      if(when>=entry.expires)return 'expired'
      entry.used=true
      members.add('demo-c')
      queued=false
      return 'accepted'
    },
    wait(consent){queued=consent===true;return queued},
    waiting:()=>queued
  }
}
// A proposed rule tested only against synthetic counters, never wired to telemetry.
export function inviteAllowance(usage,policy){
  const {activated,edits,visits,issued,blocked}=usage
  const {maxInvites,minEdits,minVisits,enabled}=policy
  if(!enabled||!activated||blocked||![edits,visits,issued,maxInvites,minEdits,minVisits].every(x=>Number.isSafeInteger(x)&&x>=0))return 0
  if(edits<minEdits||visits<minVisits||edits+visits===0)return 0
  return Math.max(0,maxInvites-issued)
}
