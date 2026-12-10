import React,{useEffect,useRef,useState} from 'react'
import {createPortal} from 'react-dom'
import {fitArena} from './viewport'
import {loadProfile,newProfile,recordWin,saveProfile} from './progress'
import {register,rankings,submitWin} from './api'
import './themis.css'

const base=`${import.meta.env.BASE_URL}themis/`
const controls=[['left','←','Move left'],['right','→','Move right'],['jump','Jump','Jump'],['dodge','Dodge','Dodge'],['light','Strike','Light attack'],['heavy','Heavy','Heavy attack'],['block','Block','Block or parry'],['magic','Magic','Cast magic'],['heal','Heal','Use healing charge']]
const defaults={learningRate:.12,earlyFights:10,exploration:.08,replayPasses:4}
function Modal({title,onClose,children}){
 const ref=useRef(null)
 useEffect(()=>{const previous=document.activeElement;ref.current?.focus();return()=>previous?.focus?.()},[])
 return <div className="tm-modal-backdrop" onKeyDown={e=>{if(e.key==='Escape'){e.stopPropagation();onClose()}if(e.key==='Tab'){const els=[...ref.current.querySelectorAll('button,input,a[href]')].filter(x=>!x.disabled);if(e.shiftKey&&document.activeElement===els[0]){e.preventDefault();els.at(-1)?.focus()}else if(!e.shiftKey&&document.activeElement===els.at(-1)){e.preventDefault();els[0]?.focus()}}}}><section className="tm-modal" role="dialog" aria-modal="true" aria-label={title} tabIndex={-1} ref={ref}><header><h3>{title}</h3><button type="button" className="tm-close" aria-label="Close dialog" onClick={onClose}>×</button></header>{children}</section></div>
}
export default function Themis(){
 const stage=useRef(null),wrap=useRef(null),canvas=useRef(null),game=useRef(null),profileRef=useRef(null),syncing=useRef(false),destroyed=useRef(false),script=useRef(null),ready=useRef(false),syncTimer=useRef(null),fullRef=useRef(false),nativeFull=useRef(false),historyKey=useRef(crypto.randomUUID()),launch=useRef(null),wasPaused=useRef(false)
 const [profile,setProfile]=useState(null),[phase,setPhase]=useState('idle'),[progress,setProgress]=useState(0),[error,setError]=useState(''),[notice,setNotice]=useState(''),[dialog,setDialog]=useState(null),[name,setName]=useState(''),[board,setBoard]=useState(null),[boardError,setBoardError]=useState(''),[saves,setSaves]=useState([]),[params,setParams]=useState(defaults),[newSlot,setNewSlot]=useState(null),[full,setFull]=useState(false),[inFight,setInFight]=useState(false),[size,setSize]=useState({width:960,height:540}),[combat,setCombat]=useState(null)
 const commit=p=>{saveProfile(p);profileRef.current=p;setProfile(p)}
 const send=(method,value='')=>game.current?.SendMessage('Themis services',method,value)
 const action=(kind,extra={})=>{send('BrowserAction',JSON.stringify({kind,...extra}));if(['new','load','grim','retry'].includes(kind))setInFight(true);if(['new','load','grim','retry','resume'].includes(kind))requestAnimationFrame(()=>canvas.current?.focus())}
 const clear=()=>send('ClearTouch')
 useEffect(()=>{if(full&&dialog===null&&phase==='running')canvas.current?.focus()},[dialog,phase,full])
 const exitPlayer=(changeHistory=true)=>{
  fullRef.current=false;setFull(false);setDialog(null);clear();send('PauseBrowser')
  if(game.current)setNotice('Game paused. Return to game to continue.')
  if(document.fullscreenElement)void document.exitFullscreen().catch(()=>{});else if(document.webkitFullscreenElement)document.webkitExitFullscreen?.()
  if(changeHistory&&history.state?.themisPlay===historyKey.current)history.back()
  requestAnimationFrame(()=>launch.current?.focus())
 }
 const enterPlayer=()=>{
  if(!fullRef.current){history.pushState({...history.state,themisPlay:historyKey.current},'');fullRef.current=true;setFull(true)}
  const request=stage.current.requestFullscreen||stage.current.webkitRequestFullscreen
  if(request&&!document.fullscreenElement&&!document.webkitFullscreenElement){try{Promise.resolve(request.call(stage.current)).then(()=>{nativeFull.current=true;return screen.orientation?.lock?.('landscape')}).catch(()=>{})}catch{}}
 }
 useEffect(()=>{
  const bodyOverflow=document.body.style.overflow,rootOverflow=document.documentElement.style.overflow,root=document.getElementById('root')
  root?.toggleAttribute('inert',full)
  if(full){document.body.style.overflow='hidden';document.documentElement.style.overflow='hidden'}
  return()=>{document.body.style.overflow=bodyOverflow;document.documentElement.style.overflow=rootOverflow;root?.removeAttribute('inert')}
 },[full])
 useEffect(()=>{
  const resize=()=>{if(!wrap.current)return;const box=wrap.current.getBoundingClientRect();setSize(fitArena(box.width,box.height));stage.current?.style.setProperty('--tm-height',`${window.visualViewport?.height||window.innerHeight}px`)}
  const observer=new ResizeObserver(resize);observer.observe(wrap.current);window.visualViewport?.addEventListener('resize',resize);window.addEventListener('resize',resize);resize()
  return()=>{observer.disconnect();window.visualViewport?.removeEventListener('resize',resize);window.removeEventListener('resize',resize)}
 },[])
 const sync=async()=>{
  if(syncing.current||!profileRef.current?.registered)return
  clearTimeout(syncTimer.current)
  syncing.current=true
  try{
   while(profileRef.current.pending.length){const event=profileRef.current.pending[0];await submitWin(profileRef.current,event);commit({...profileRef.current,pending:profileRef.current.pending.filter(x=>x.episodeId!==event.episodeId)})}
   setNotice('Leaderboard is up to date.')
  }catch{setNotice('Your result is saved locally. Leaderboard updates will retry when connected.');syncTimer.current=setTimeout(()=>{if(!destroyed.current)void sync()},60000)}
  finally{syncing.current=false}
 }
 const openBoard=async()=>{enterPlayer();clear();send('PauseBrowser');setDialog('leaderboard');setBoardError('');setBoard(null);try{await sync();setBoard((await rankings()).players)}catch(e){setBoardError(e.message)}}
 useEffect(()=>{
  destroyed.current=false
  try{const p=loadProfile();profileRef.current=p;setProfile(p)}catch(e){setError(e.message)}
  window.themisHost=event=>{
   if(event.kind==='combat'){setCombat(event);if(event.paused&&!wasPaused.current&&fullRef.current){setDialog(d=>d||'menu');requestAnimationFrame(()=>action('slots'))}wasPaused.current=event.paused;return}
   if(event.kind==='ready'){ready.current=true;setInFight(false);setCombat(null);if(game.current){setPhase('running');setDialog('menu');requestAnimationFrame(()=>action('slots'))}return}
   if(event.kind==='leaderboard'){void openBoard();return}
   if(event.kind==='slots'){setSaves(event.saves);return}
   if(['win','result'].includes(event.kind))try{commit(recordWin(profileRef.current,event));void sync()}catch(e){setNotice('Could not store your ranking: '+e.message)}
  }
  const blur=()=>{clear();send('PauseBrowser')},visibility=()=>{if(document.hidden)blur()},fullscreen=()=>{const active=document.fullscreenElement||document.webkitFullscreenElement;if(active===stage.current)nativeFull.current=true;else if(nativeFull.current){nativeFull.current=false;if(fullRef.current)exitPlayer()}},back=()=>{if(fullRef.current&&history.state?.themisPlay!==historyKey.current)exitPlayer(false)},escape=e=>{if(e.key==='Escape'&&fullRef.current&&!document.fullscreenElement&&!document.webkitFullscreenElement)exitPlayer()}
  window.addEventListener('blur',blur);document.addEventListener('visibilitychange',visibility);document.addEventListener('fullscreenchange',fullscreen);document.addEventListener('webkitfullscreenchange',fullscreen);window.addEventListener('online',sync);window.addEventListener('popstate',back);window.addEventListener('keydown',escape)
  return()=>{destroyed.current=true;clearTimeout(syncTimer.current);window.removeEventListener('blur',blur);document.removeEventListener('visibilitychange',visibility);document.removeEventListener('fullscreenchange',fullscreen);document.removeEventListener('webkitfullscreenchange',fullscreen);window.removeEventListener('online',sync);window.removeEventListener('popstate',back);window.removeEventListener('keydown',escape);delete window.themisHost;delete window.themisPlayerId;clear();if(game.current)void game.current.Quit();script.current?.remove()}
 },[])
 const start=async()=>{
  setError('');setPhase('loading')
  try{
   if(!profileRef.current?.registered){setPhase('idle');setDialog('name');return}
   window.themisPlayerId=profileRef.current.id
   const r=await fetch(base+'game/manifest.json',{cache:'no-store'});if(!r.ok)throw new Error('The game files could not be loaded. Please try again.');const manifest=await r.json()
   if(destroyed.current)return
   const loader=document.createElement('script');script.current=loader;loader.src=base+'game/'+manifest.loader
   await new Promise((resolve,reject)=>{loader.onload=resolve;loader.onerror=()=>reject(new Error('The game loader could not be downloaded.'));document.body.appendChild(loader)})
   const instance=await window.createUnityInstance(canvas.current,{dataUrl:base+'game/'+manifest.data,frameworkUrl:base+'game/'+manifest.framework,codeUrl:base+'game/'+manifest.wasm,streamingAssetsUrl:base+'game/StreamingAssets',companyName:'Themis Studio',productName:'Themis Web',productVersion:'1.0',devicePixelRatio:Math.min(window.devicePixelRatio||1,1.5),showBanner:(message,type)=>{if(type==='error')setError(String(message))}},setProgress)
   if(destroyed.current){await instance.Quit();return}
   game.current=instance;if(ready.current){setPhase('running');setDialog('menu');requestAnimationFrame(()=>action('slots'))}if(!fullRef.current)send('PauseBrowser');void sync()
  }catch(e){setError(String(e.message||e));setPhase('error')}
 }
 const identify=async e=>{
  e.preventDefault();setError('');setPhase('registering')
  try{let p=profileRef.current&&!profileRef.current.registered?{...profileRef.current,name:name.trim()}:newProfile(name.trim());commit(p);const registered=await register(p);p={...p,registered:true,name:registered.name};commit(p);setDialog(null);await start()}catch(e){setError(e.message);setPhase('idle')}
 }
 const play=()=>{enterPlayer();if(phase==='running'){openMenu()}else if(phase!=='loading'&&phase!=='registering')void start()}
 const openMenu=()=>{clear();send('PauseBrowser');setNewSlot(null);setDialog('menu');action('slots')}
 const close=()=>{if(dialog==='menu'&&!inFight){exitPlayer();return}setDialog(null);if(fullRef.current&&phase==='running'){action('resume');canvas.current?.focus()}}
 const playNew=()=>{if(saves.find(x=>x.slot===newSlot)?.exists&&!window.confirm('Replace this save slot? Its current run will be removed.'))return;action('new',{slot:newSlot,parameters:params});setDialog(null)}
 const player=<div className={`tm-player tm-expanded ${full?'':'tm-closed'}`} ref={stage} inert={!full} aria-label="Themis fullscreen player">
   <div className="tm-game-bar"><span>{profile?.registered?profile.name:'Themis'}{profile?.registered&&<small>Level {profile.maxLevel} · {profile.score.toLocaleString()} pts</small>}</span><div>{phase==='running'&&<button type="button" onClick={openMenu}>Menu</button>}<button type="button" onClick={()=>exitPlayer()}>Back to page</button></div></div>
   <p className="tm-rotate-hint">Rotate your phone for a larger view.</p>
   {combat&&inFight&&<div className="tm-mobile-hud" aria-label="Combat status"><label>Health <span>{Math.ceil(combat.health)}</span><progress max="100" value={combat.health}/></label><label>Stamina <span>{Math.ceil(combat.stamina)}</span><progress max="100" value={combat.stamina}/></label><label className="tm-boss-health">{combat.grim?'Grim Reaper':`Death · Level ${combat.level}`} <span>Phase {combat.phase} · {Math.ceil(combat.bossHealth)} HP</span><progress max={combat.bossMaximum} value={combat.bossHealth}/></label></div>}
   <div className="tm-canvas-wrap" ref={wrap}><div className="tm-render-surface" style={size}><canvas id="themis-canvas" ref={canvas} className={phase==='running'?'':'tm-hidden'} tabIndex={0} aria-label="Themis game. Keyboard controls are described below." onContextMenu={e=>e.preventDefault()}/></div>
    {phase!=='running'&&<div className="tm-poster"><div className="tm-poster-title"><p>REINFORCEMENT LEARNING / COMBAT</p><h2>Themis</h2><p>A boss that learns how you fight.</p>{phase==='loading'?<><progress value={progress} max="1" aria-label="Loading Themis"/><p role="status">Loading game · {Math.round(progress*100)}%</p></>:<button type="button" className="tm-primary" disabled={phase==='registering'||Boolean(error&&profile?.registered&&phase==='idle')} onClick={start}>{phase==='error'?'Retry loading':'Play in browser'}</button>}</div></div>}
   </div>
   {phase==='running'&&<div className="tm-touch" aria-label="Touch game controls">{controls.map(([key,label,aria])=><button type="button" key={key} className={`tm-touch-${key}`} aria-label={aria} disabled={Boolean(dialog)} onPointerDown={e=>{e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);send('SetTouch',key+':1')}} onPointerUp={e=>{e.preventDefault();send('SetTouch',key+':0')}} onPointerCancel={()=>send('SetTouch',key+':0')} onLostPointerCapture={()=>send('SetTouch',key+':0')}>{label}</button>)}</div>}
   {dialog&&<Modal title={dialog==='name'?'Choose your player name':dialog==='leaderboard'?'Leaderboard':dialog==='menu'?'Game menu':'Controls & saves'} onClose={close}>
    {dialog==='name'&&<form onSubmit={identify}><p>Your name is public and stays fixed. Progress stays on this browser. Use a nickname, not personal information.</p><label htmlFor="tm-name">Player name</label><input id="tm-name" value={name} onChange={e=>setName(e.target.value)} minLength={2} maxLength={20} pattern="[-a-zA-Z0-9_ ]{2,20}" placeholder="Your nickname" autoComplete="off" required/><p className="tm-fine">2–20 letters, numbers, spaces, underscores or hyphens.</p><button className="tm-primary" disabled={phase==='registering'}>{phase==='registering'?'Creating profile…':'Save name & play'}</button></form>}
    {dialog==='leaderboard'&&<><p>Ranked by highest normal level reached, then score. Wins earn up to 1,000 points; a defeat earns 1–200 for damage dealt. Only your best result per normal level and best Grim attempt count. Defeating Grim Reaper adds 1,000,000 once.</p>{boardError?<><p role="alert">{boardError}</p><button onClick={openBoard}>Retry</button></>:board===null?<p role="status">Loading rankings…</p>:!board.length?<p>No results yet. Finish a fight to join the board.</p>:<div className="tm-table"><table><thead><tr><th>Rank</th><th>Player</th><th>Level</th><th>Score</th></tr></thead><tbody>{board.map(p=><tr key={p.name} className={p.name===profile?.name?'tm-you':''}><td>{p.rank}</td><td>{p.name}{p.grim===1&&<span title="Defeated Grim Reaper"> · Grim Reaper ✓</span>}</td><td>{p.maxLevel}</td><td>{p.score.toLocaleString()}</td></tr>)}</tbody></table></div>}<p className="tm-fine">Only names and ranking totals are public. Your saves and learning state are not uploaded.</p></>}
    {dialog==='menu'&&<>{newSlot===null?<><div className="tm-menu-actions">{inFight&&<button className="tm-primary" onClick={close}>Continue fight</button>}<button onClick={()=>exitPlayer()}>Back to page</button><button onClick={()=>{action('grim');setDialog(null)}}>Grim Reaper</button><button onClick={openBoard}>Leaderboard</button></div><h4>Your saves</h4>{saves.map(s=><div className="tm-slot" key={s.slot}><span>Save {s.slot+1}<small>{s.exists?`Level ${s.level}`:'Empty slot'}</small></span>{s.exists&&<button onClick={()=>{action('load',{slot:s.slot});setDialog(null)}}>Continue</button>}<button onClick={()=>{setParams(defaults);setNewSlot(s.slot)}}>New game</button></div>)}<label className="tm-volume">Sound<input type="range" min="0" max="1" step=".05" defaultValue=".7" onChange={e=>action('volume',{volume:Number(e.target.value)})}/></label><a href={base+'credits.txt'} target="_blank" rel="noreferrer">Game credits</a></>:<><p>Save {newSlot+1} · Learning settings stay with this run.</p>{[['learningRate','Learning rate','Update strength',.05,.6,.01],['earlyFights','Early fights','Fast learning duration',3,30,1],['exploration','Exploration','Try new tactics',.02,.35,.01],['replayPasses','Replay passes','Experience reuse',2,12,1]].map(([key,label,detail,min,max,step])=><label className="tm-slider" key={key}><span>{label}<small>{detail}</small></span><output>{params[key]}</output><input type="range" min={min} max={max} step={step} value={params[key]} onChange={e=>setParams({...params,[key]:Number(e.target.value)})}/></label>)}<div className="tm-menu-actions"><button className="tm-primary" onClick={playNew}>Start game</button><button onClick={()=>setNewSlot(null)}>Back</button></div></>}</>}
    {dialog==='help'&&<><dl className="tm-controls-list">{[['Move','A / D or arrows'],['Jump','Space'],['Dodge','Shift'],['Light / heavy attack','J / K or mouse'],['Block / parry','L'],['Magic / heal','Q / E'],['Pause','Escape']].map(([a,b])=><div key={a}><dt>{a}</dt><dd>{b}</dd></div>)}</dl><p>On phones, use the touch buttons. Fullscreen landscape gives the most room. Menu also provides large buttons for saves and learning settings.</p><p>Saves belong to this browser profile. Clearing site data removes local progress and the identity used to update your ranking. They do not transfer to another device automatically.</p></>}
    {error&&<p className="tm-error" role="alert">{error}</p>}
   </Modal>}
  </div>
 return <section className="tm-project" aria-label="Themis playable minigame">
  <div className="tm-toolbar"><div><span className="tm-kicker">PLAYABLE MINIGAME</span><strong>Themis <span>/ Adaptive boss fight</span></strong></div><div className="tm-tools"><button type="button" onClick={openBoard}>Leaderboard</button><button type="button" onClick={()=>{enterPlayer();clear();send('PauseBrowser');setDialog('help')}}>Controls</button></div></div>
  <div className="tm-cover"><div className="tm-poster"><div className="tm-poster-title"><p>REINFORCEMENT LEARNING / COMBAT</p><h2>Themis</h2><p>A boss that learns how you fight.</p><button type="button" className="tm-primary" ref={launch} onClick={play}>{phase==='running'?'Return to game':phase==='loading'?'View loading progress':'Play in browser'}</button></div></div></div>
  {createPortal(player,document.body)}
  {error&&!dialog&&<p className="tm-error" role="alert">{error}</p>}
  <div className="tm-footer"><p>Keyboard, controller or touch. No installation required.</p><span role="status">{notice||'Progress is saved in this browser.'}</span></div>
  <div className="tm-explainer"><article><h3>Two ways to fight</h3><p>Normal runs start untrained and learn during and between encounters. The first six levels gradually shorten attack tells; tactical choices improve through reinforcement learning. Learning settings stay with your save. Grim Reaper uses the separately trained DQN and responds to your current actions and recent playstyle.</p></article><article><h3>What the score measures</h3><p>A normal win earns up to 1,000 points, split between health remaining and time. A defeat earns 1–200 points for damage dealt, including phase progress. Only your best result on each normal level and your best Grim Reaper attempt count, so retries cannot farm points. Grim Reaper awards a one-time million-point bonus.</p></article></div>
 </section>
}
