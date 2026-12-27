import test from 'node:test'
import assert from 'node:assert/strict'
import {metersBetween,sayMeters,sayMinutes,sayStep,readRoute,follow} from '../packages/core/route.mjs'
const step=(type,modifier,name,distance)=>({maneuver:{type,modifier},name,distance})
const line=[[-3.700,40.415],[-3.700,40.416],[-3.702,40.416]],legs=[step('depart','right','Calle Uno',111.3),step('turn','left','Calle Dos',169.5),step('arrive','','',0)]
const reply=(x={})=>({code:'Ok',routes:[{distance:280.8,duration:225,geometry:{coordinates:line},legs:[{steps:legs}],...x}]})
test('N70 distances and wording read like a person',()=>{
 assert(Math.abs(metersBetween([-3.70361,40.41694],[-3.70738,40.41544])-360)<5)
 assert.deepEqual([4,234,996,1240,12400].map(m=>sayMeters(m,'es')),['10 m','230 m','1,0 km','1,2 km','12 km']);assert.equal(sayMinutes(20),'1 min')
 assert.equal(sayStep(step('turn','left','Calle Mayor')),'Gira a la izquierda por Calle Mayor');assert.equal(sayStep(step('new name','right','Arenal')),'Sigue recto por Arenal')
 assert.equal(sayStep(step('roundabout turn','left','')),'Cruza la rotonda');assert.equal(sayStep(step('algo nuevo','raro','')),'Sigue recto');assert.equal(sayStep(step('depart','left','')),'Sal por el camino más cercano')
})
test('N71 progress, next turn and leaving the route',()=>{
 const r=readRoute(reply()),a=follow(r,[-3.700,40.4155]);assert(a.off<1&&Math.abs(a.left-225)<4&&a.next.text.includes('Calle Dos')&&Math.abs(a.ahead-55.6)<3)
 const b=follow(r,[-3.701,40.416]);assert.equal(b.next.text,'Llegas al destino');assert(b.left<a.left&&b.seconds<a.seconds)
 assert(follow(r,[-3.698,40.415]).off>160);assert(follow(r,line[2]).left<1)
})
test('N72 an odd answer never reaches the map',()=>{
 for(const bad of [null,{},{code:'NoRoute'},reply({geometry:{coordinates:[[1,2]]}}),reply({geometry:{coordinates:[[0,0],['x',1]]}}),reply({geometry:{coordinates:[[0,0],[0,99]]}}),reply({legs:[]}),reply({legs:[{steps:[{}]}]}),reply({distance:-1}),reply({duration:NaN})])assert.throws(()=>readRoute(bad))
})
