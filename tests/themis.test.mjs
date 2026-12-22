import test from 'node:test'
import assert from 'node:assert/strict'
import {newProfile,recordWin,saveProfile,loadProfile,scoreLoss} from '../src/components/themis/progress.js'
import {renderRatio} from '../src/components/themis/viewport.js'
import {projects} from '../src/data/portfolio.js'
test('Themis retains its dedicated route in the requested order',()=>{assert.equal(projects.filter(p=>p.featured)[6].id,'themis');assert.equal(projects[6].art,'themis')})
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
test('phone rendering retains native pixel density within the render budget',()=>{assert.equal(renderRatio(844,390,3),3);assert.equal(renderRatio(390,844,3),3);assert.equal(renderRatio(1920,1080,1),1);assert.ok(renderRatio(3840,2160,3)**2*3840*2160<=8294400.01)})
test('Featured projects follow the requested sequence and retain the archive',()=>{assert.equal(projects[3].id,'escape-room-vr');assert.equal(projects[3].featured,true);assert.equal(projects[7].id,'3d-bouquet');assert.equal(projects[8].id,'sustainability');assert.equal(projects.length,15);assert.equal(projects.some(p=>p.id==='fading-echo'),false)})
test('player identity and queued scores survive a storage reload without name merging',()=>{const storage=new Map(),api={getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)};const p=newProfile('Player');const updated=recordWin(p,{kind:'win',episodeId:'1'.repeat(32),level:1,grim:false,health:100,seconds:30});saveProfile(updated,api);const restored=loadProfile(api);assert.equal(restored.id,p.id);assert.equal(restored.token,p.token);assert.equal(restored.pending.length,1);assert.equal(restored.score,1000);assert.equal(restored.maxLevel,2)})
