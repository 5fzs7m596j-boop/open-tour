import test from 'node:test'
import assert from 'node:assert/strict'
import {betaSession,inviteAllowance} from '../packages/core/beta.mjs'
test('N21 synthetic invitation state, expiry and replay',()=>{
 const x=betaSession(0)
 assert.ok(!x.canEnter('demo-c'))
 for(const [code,status] of [['OT-X','invalid'],['OT-AYER','expired'],['OT-BAJA','revoked'],['OT-FIN','used']]){
   assert.equal(x.redeem(code,1),status)
   assert.ok(!x.canEnter('demo-c'))
 }
 assert.equal(x.redeem('OT-ALBA',5),'accepted')
 assert.equal(x.redeem('OT-ALBA',5),'used')
 assert.ok(x.canEnter('demo-c'))
 assert.equal(betaSession(0).redeem('OT-ALBA',3600000),'expired')
})
test('N22 explicit opt-in, withdrawal, successful redemption closes wait',()=>{
 const x=betaSession(0)
 assert.ok(!x.wait('true'));assert.ok(x.wait(true));assert.ok(!x.wait(false))
 x.wait(true);x.redeem('OT-ALBA',1);assert.ok(!x.waiting())
})
test('N23 hypothetical allocation requires real use, configured cap and safety checks',()=>{
 const policy={enabled:true,minEdits:1,minVisits:1,maxInvites:2}
 const usage={activated:true,visits:1,edits:1,blocked:false,issued:1}
 assert.equal(inviteAllowance(usage,policy),1)
 for(const patch of [{activated:false},{visits:0},{edits:0},{blocked:true},{issued:2},{issued:-1}]){
   assert.equal(inviteAllowance({...usage,...patch},policy),0)
 }
 assert.equal(inviteAllowance(usage,{...policy,enabled:false}),0)
 assert.equal(inviteAllowance(usage,{...policy,maxInvites:4}),3)
})
