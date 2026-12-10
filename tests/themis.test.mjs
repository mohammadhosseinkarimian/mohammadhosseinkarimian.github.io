import test from 'node:test'
import assert from 'node:assert/strict'
import {newProfile,recordWin,saveProfile,loadProfile} from '../src/components/themis/progress.js'
import {projects} from '../src/data/portfolio.js'
test('Themis is the second featured project with a dedicated route',()=>{assert.equal(projects.filter(p=>p.featured)[1].id,'themis');assert.equal(projects[1].art,'themis')})
test('player identity and queued scores survive a storage reload without name merging',()=>{const storage=new Map(),api={getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)};const p=newProfile('Player');const updated=recordWin(p,{kind:'win',episodeId:'1'.repeat(32),level:1,grim:false,health:100,seconds:30});saveProfile(updated,api);const restored=loadProfile(api);assert.equal(restored.id,p.id);assert.equal(restored.token,p.token);assert.equal(restored.pending.length,1);assert.equal(restored.score,1000);assert.equal(restored.maxLevel,2)})
