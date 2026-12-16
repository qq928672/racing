import {Race,select} from '../race.ts'
import {initPhysics} from '../src/game/physics/index.ts'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const path='public/assets/tracks/garage/'
select(JSON.parse(fs.readFileSync(path+'route.json')))
await initPhysics(fs.readFileSync(path+'collision.glb').buffer)
const contact=[0,1,2,3,4,5].map(i=>{
 const r=new Race(0,i,2,[i,1])
 let [a,b]=r.cars
 a.s=5;a.x=-.22;a.v=20;b.s=7.6;b.x=.12;b.v=6
 for(let n=0;n<35&&!a.bump;n++)r.tick({gas:true})
 let data={type:i,v:a.v,shove:Math.abs(a.shove),shock:a.shock}
 console.log(data);assert.ok(a.shock&&a.v<20)
 r.physics.dispose();return data
})
assert.ok(contact[5].shove<contact[4].shove)
let runs=[]
for(let difficulty=0;difficulty<3;difficulty++){
 const r=new Race(0,5,6,[5,0,1,2,3,4],difficulty)
 for(let i=0;i<42000&&!r.cars.every(c=>c.finish);i++)r.tick({},true)
 let times=r.cars.map(c=>+c.finish.toFixed(3))
 assert.ok(times.every(x=>x>0))
 let mean=times.reduce((a,b)=>a+b,0)/6;console.log(difficulty,times,mean)
 runs.push({difficulty,times,mean})
 r.physics.dispose()
}
assert.ok(runs[0].mean>runs[1].mean&&runs[1].mean>runs[2].mean)
fs.writeFileSync('docs/contact.json',JSON.stringify({contact,runs},null,2))