export const PROFILE_KEY='themis.player.v1'
export function scoreWin(health,seconds){return Math.max(0,Math.min(1000,Math.round(1000*(.5*health/100+.5*Math.max(0,Math.min(1,(180-seconds)/120))))))}
export function newProfile(name,cryptoSource=globalThis.crypto){return {id:cryptoSource.randomUUID(),token:Array.from(cryptoSource.getRandomValues(new Uint8Array(32)),x=>x.toString(16).padStart(2,'0')).join(''),name,registered:false,maxLevel:1,score:0,best:{},grim:false,seen:[],pending:[]}}
export function recordWin(profile,event){
 if(event.kind!=='win'||profile.seen.includes(event.episodeId))return profile
 if(!/^[a-f0-9]{32}$/i.test(event.episodeId)||typeof event.grim!=='boolean'||!Number.isInteger(event.level)||event.level<1||!Number.isFinite(event.health)||event.health<=0||event.health>100||!Number.isFinite(event.seconds)||event.seconds<1||event.seconds>1800)throw new Error('Invalid fight result.')
 const next={...profile,best:{...profile.best},seen:[...profile.seen,event.episodeId].slice(-1000),pending:[...profile.pending,{episodeId:event.episodeId,level:event.level,grim:event.grim,health:event.health,seconds:event.seconds}]}
 if(event.grim)next.grim=true
 else{next.best[event.level]=Math.max(next.best[event.level]||0,scoreWin(event.health,event.seconds));next.maxLevel=Math.max(profile.maxLevel,event.level+1)}
 next.score=Object.values(next.best).reduce((a,b)=>a+b,0)+(next.grim?1000000:0);return next
}
export function loadProfile(storage=localStorage){const raw=storage.getItem(PROFILE_KEY);if(!raw)return null;const p=JSON.parse(raw);if(!p.id||!p.token||!Array.isArray(p.pending)||!p.best)throw new Error('Your player profile could not be read. Restore browser data rather than creating a second profile.');return p}
export function saveProfile(profile,storage=localStorage){storage.setItem(PROFILE_KEY,JSON.stringify(profile));return profile}
