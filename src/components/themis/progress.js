export const PROFILE_KEY='themis.player.v1'
export function scoreWin(health,seconds){return Math.max(0,Math.min(1000,Math.round(1000*(.5*health/100+.5*Math.max(0,Math.min(1,(180-seconds)/120))))))}
export function scoreLoss(progress){return Math.max(1,Math.min(200,Math.round(200*progress)))}
export function newProfile(name,cryptoSource=globalThis.crypto){return {id:cryptoSource.randomUUID(),token:Array.from(cryptoSource.getRandomValues(new Uint8Array(32)),x=>x.toString(16).padStart(2,'0')).join(''),name,registered:false,maxLevel:1,score:0,best:{},grim:false,seen:[],pending:[]}}
export function recordWin(profile,event){
 if(!['win','result'].includes(event.kind)||profile.seen.includes(event.episodeId))return profile
 const victory=event.victory??true,progress=event.progress??(victory?1:0)
 if(!/^[a-f0-9]{32}$/i.test(event.episodeId)||typeof event.grim!=='boolean'||typeof victory!=='boolean'||!Number.isInteger(event.level)||event.level<1||!Number.isFinite(event.health)||event.health<(victory?Number.MIN_VALUE:0)||event.health>100||!Number.isFinite(progress)||progress<0||progress>1||!Number.isFinite(event.seconds)||event.seconds<1||event.seconds>1800)throw new Error('Invalid fight result.')
 const next={...profile,best:{...profile.best},seen:[...profile.seen,event.episodeId].slice(-1000),pending:[...profile.pending,{episodeId:event.episodeId,level:event.level,grim:event.grim,health:event.health,seconds:event.seconds,victory,progress}]}
 if(event.grim){if(victory)next.grim=true;else next.best.grim=Math.max(next.best.grim||0,scoreLoss(progress))}
 else{next.best[event.level]=Math.max(next.best[event.level]||0,victory?scoreWin(event.health,event.seconds):scoreLoss(progress));next.maxLevel=Math.max(profile.maxLevel,event.level+(victory?1:0))}
 next.score=Object.values(next.best).reduce((a,b)=>a+b,0)+(next.grim?1000000:0);return next
}
export function loadProfile(storage=localStorage){const raw=storage.getItem(PROFILE_KEY);if(!raw)return null;const p=JSON.parse(raw);if(!p.id||!p.token||!Array.isArray(p.pending)||!p.best)throw new Error('Your player profile could not be read. Restore browser data rather than creating a second profile.');return p}
export function saveProfile(profile,storage=localStorage){storage.setItem(PROFILE_KEY,JSON.stringify(profile));return profile}
