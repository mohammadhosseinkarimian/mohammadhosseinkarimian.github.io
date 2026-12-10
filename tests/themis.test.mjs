import test from 'node:test'
import assert from 'node:assert/strict'
import {newProfile,recordWin,saveProfile,loadProfile,scoreLoss} from '../src/components/themis/progress.js'
import {fitArena} from '../src/components/themis/viewport.js'
import {projects} from '../src/data/portfolio.js'
test('Themis is the second featured project with a dedicated route',()=>{assert.equal(projects.filter(p=>p.featured)[1].id,'themis');assert.equal(projects[1].art,'themis')})
test('project numbers follow their displayed order',()=>{assert.deepEqual(projects.map(p=>p.number),projects.map((_,i)=>String(i+1).padStart(2,'0')))})
test('a first-level loss earns points without unlocking level two or farming retries',()=>{
 const p=newProfile('Player'),event={kind:'result',victory:false,episodeId:'2'.repeat(32),level:1,grim:false,health:0,seconds:30,progress:.4}
 const a=recordWin(p,event);assert.equal(a.score,80);assert.equal(a.maxLevel,1)
 assert.equal(recordWin(a,event),a)
 const b=recordWin(a,{...event,episodeId:'3'.repeat(32),progress:.2});assert.equal(b.score,80)
 const c=recordWin(b,{...event,episodeId:'4'.repeat(32),victory:true,health:100,progress:1});assert.equal(c.score,1000);assert.equal(c.maxLevel,2)
 assert.equal(scoreLoss(0),1);assert.equal(scoreLoss(1),200)
})
test('a lost Grim encounter never grants the victory bonus',()=>{
 const a=recordWin(newProfile('Player'),{kind:'result',victory:false,episodeId:'5'.repeat(32),level:1,grim:true,health:0,seconds:30,progress:.9});assert.equal(a.grim,false);assert.equal(a.score,180);assert.equal(a.maxLevel,1)
})
test('the complete arena fits portrait, landscape and ultrawide viewports',()=>{
 for(const [width,height] of [[320,330],[360,550],[390,650],[430,710],[568,210],[667,230],[844,280],[1024,620],[1280,650],[1920,1000],[2560,1330],[3440,1360]]){
  const size=fitArena(width,height);assert.ok(size.width<=width+.001);assert.ok(size.height<=height+.001);assert.ok(Math.abs(size.width/size.height-16/9)<1e-10)
 }
})
test('player identity and queued scores survive a storage reload without name merging',()=>{const storage=new Map(),api={getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)};const p=newProfile('Player');const updated=recordWin(p,{kind:'win',episodeId:'1'.repeat(32),level:1,grim:false,health:100,seconds:30});saveProfile(updated,api);const restored=loadProfile(api);assert.equal(restored.id,p.id);assert.equal(restored.token,p.token);assert.equal(restored.pending.length,1);assert.equal(restored.score,1000);assert.equal(restored.maxLevel,2)})
