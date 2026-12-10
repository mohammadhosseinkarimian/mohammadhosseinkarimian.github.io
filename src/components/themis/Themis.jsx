import React,{useEffect,useRef,useState} from 'react'
import {createPortal} from 'react-dom'
import {renderRatio} from './viewport'
import {loadProfile,newProfile,recordWin,saveProfile} from './progress'
import {register,rankings,submitWin} from './api'
import './themis.css'

const base=`${import.meta.env.BASE_URL}themis/`
const controls=[['left','←','Move left'],['right','→','Move right'],['jump','Jump','Jump'],['dodge','Dodge','Dodge'],['light','Strike','Light attack'],['heavy','Heavy','Heavy attack'],['block','Block','Block or parry'],['magic','Magic','Cast magic'],['heal','Heal','Use healing charge']]
function Modal({title,onClose,children}){
 const ref=useRef(null)
 useEffect(()=>{ref.current?.focus()},[])
 return <div className="tm-modal-backdrop" onKeyDown={e=>{
  if(e.key==='Escape'){e.stopPropagation();onClose()}
  if(e.key==='Tab'){const a=[...ref.current.querySelectorAll('button,input,a[href]')].filter(x=>!x.disabled);if(e.shiftKey&&document.activeElement===a[0]){e.preventDefault();a.at(-1)?.focus()}else if(!e.shiftKey&&document.activeElement===a.at(-1)){e.preventDefault();a[0]?.focus()}}
 }}><section className="tm-modal" role="dialog" aria-modal="true" aria-label={title} tabIndex={-1} ref={ref}><header><h3>{title}</h3><button className="tm-close" type="button" aria-label="Close dialog" onClick={onClose}>×</button></header>{children}</section></div>
}
export default function Themis(){
 const stage=useRef(null),canvas=useRef(null),game=useRef(null),profileRef=useRef(null),launch=useRef(null),syncing=useRef(false),destroyed=useRef(false),script=useRef(null),ready=useRef(false),syncTimer=useRef(null),fullRef=useRef(false),nativeFull=useRef(false),historyKey=useRef(crypto.randomUUID())
 const [phase,setPhase]=useState('idle'),[progress,setProgress]=useState(0),[error,setError]=useState(''),[notice,setNotice]=useState(''),[dialog,setDialog]=useState(null),[name,setName]=useState(''),[board,setBoard]=useState(null),[boardError,setBoardError]=useState(''),[full,setFull]=useState(false),[mode,setMode]=useState('Menu'),[touch,setTouch]=useState(false)
 const send=(method,value='')=>game.current?.SendMessage('Themis services',method,value)
 const clear=()=>send('ClearTouch')
 const commit=p=>{saveProfile(p);profileRef.current=p}
 const viewport=()=>{
  if(!stage.current)return
  stage.current.style.setProperty('--tm-height',(window.visualViewport?.height||innerHeight)+'px')
  const box=canvas.current.getBoundingClientRect(),mobile=matchMedia('(pointer:coarse)').matches||innerWidth<=1024
  setTouch(mobile);send('BrowserViewport',JSON.stringify({width:box.width,height:box.height,touch:mobile}))
  if(game.current?.Module)game.current.Module.devicePixelRatio=renderRatio(box.width,box.height,window.devicePixelRatio||1)
 }
 const exitPlayer=(changeHistory=true)=>{
  fullRef.current=false;setFull(false);setDialog(null);clear();send('PauseBrowser')
  if(document.fullscreenElement)void document.exitFullscreen().catch(()=>{});else if(document.webkitFullscreenElement)document.webkitExitFullscreen?.()
  if(changeHistory&&history.state?.themisPlay===historyKey.current)history.back()
  requestAnimationFrame(()=>launch.current?.focus())
 }
 const enterPlayer=()=>{
  if(!fullRef.current){history.pushState({...history.state,themisPlay:historyKey.current},'');fullRef.current=true;setFull(true)}
  const request=stage.current.requestFullscreen||stage.current.webkitRequestFullscreen
  if(request&&!document.fullscreenElement&&!document.webkitFullscreenElement)try{Promise.resolve(request.call(stage.current)).then(()=>{nativeFull.current=true;return screen.orientation?.lock?.('landscape')}).catch(()=>{})}catch{}
  requestAnimationFrame(viewport)
 }
 const sync=async()=>{
  if(syncing.current||!profileRef.current?.registered)return
  clearTimeout(syncTimer.current);syncing.current=true
  try{while(profileRef.current.pending.length){const event=profileRef.current.pending[0];await submitWin(profileRef.current,event);commit({...profileRef.current,pending:profileRef.current.pending.filter(x=>x.episodeId!==event.episodeId)})}setNotice('Leaderboard is up to date.')}
  catch{setNotice('Your result is saved locally. Ranking updates will retry when connected.');syncTimer.current=setTimeout(()=>{if(!destroyed.current)void sync()},60000)}finally{syncing.current=false}
 }
 const openBoard=async()=>{clear();send('PauseBrowser');setDialog('leaderboard');setBoard(null);setBoardError('');try{await sync();setBoard((await rankings()).players)}catch(e){setBoardError(e.message)}}
 const close=()=>{if(dialog==='name'){exitPlayer();return}setDialog(null);if(fullRef.current){send('BrowserAction','{"kind":"resume"}');canvas.current?.focus()}}
 useEffect(()=>{
  const bodyOverflow=document.body.style.overflow,rootOverflow=document.documentElement.style.overflow,root=document.getElementById('root')
  root?.toggleAttribute('inert',full);if(full){document.body.style.overflow='hidden';document.documentElement.style.overflow='hidden'}
  return()=>{document.body.style.overflow=bodyOverflow;document.documentElement.style.overflow=rootOverflow;root?.removeAttribute('inert')}
 },[full])
 useEffect(()=>{
  const observer=new ResizeObserver(viewport);observer.observe(canvas.current);window.visualViewport?.addEventListener('resize',viewport);window.addEventListener('resize',viewport);viewport()
  return()=>{observer.disconnect();window.visualViewport?.removeEventListener('resize',viewport);window.removeEventListener('resize',viewport)}
 },[])
 useEffect(()=>{if(full&&!dialog&&phase==='running')canvas.current?.focus()},[full,dialog,phase])
 useEffect(()=>{
  destroyed.current=false;try{profileRef.current=loadProfile()}catch(e){setError(e.message)}
  window.themisHost=event=>{
   if(event.kind==='exit'){exitPlayer();return}
   if(event.kind==='combat'){setMode(event.mode);return}
   if(event.kind==='ready'){ready.current=true;setMode('Menu');if(game.current){setPhase('running');viewport();if(!fullRef.current)send('PauseBrowser')}return}
   if(event.kind==='leaderboard'){void openBoard();return}
   if(['win','result'].includes(event.kind))try{commit(recordWin(profileRef.current,event));void sync()}catch(e){setNotice('Could not store your ranking: '+e.message)}
  }
  const blur=()=>{clear();send('PauseBrowser')},visibility=()=>{if(document.hidden)blur()},fullscreen=()=>{const active=document.fullscreenElement||document.webkitFullscreenElement;if(active===stage.current)nativeFull.current=true;else if(nativeFull.current){nativeFull.current=false;if(fullRef.current)exitPlayer()}viewport()},back=()=>{if(fullRef.current&&history.state?.themisPlay!==historyKey.current)exitPlayer(false)},escape=e=>{if(e.key==='Escape'&&fullRef.current&&!document.fullscreenElement&&!document.webkitFullscreenElement)exitPlayer()}
  window.addEventListener('blur',blur);document.addEventListener('visibilitychange',visibility);document.addEventListener('fullscreenchange',fullscreen);document.addEventListener('webkitfullscreenchange',fullscreen);window.addEventListener('online',sync);window.addEventListener('popstate',back);window.addEventListener('keydown',escape)
  return()=>{destroyed.current=true;clearTimeout(syncTimer.current);window.removeEventListener('blur',blur);document.removeEventListener('visibilitychange',visibility);document.removeEventListener('fullscreenchange',fullscreen);document.removeEventListener('webkitfullscreenchange',fullscreen);window.removeEventListener('online',sync);window.removeEventListener('popstate',back);window.removeEventListener('keydown',escape);delete window.themisHost;delete window.themisPlayerId;clear();if(game.current)void game.current.Quit();script.current?.remove()}
 },[])
 const start=async()=>{
  setError('');if(!profileRef.current?.registered){setDialog('name');return}setPhase('loading')
  try{
   window.themisPlayerId=profileRef.current.id
   const response=await fetch(base+'game/manifest.json',{cache:'no-store'});if(!response.ok)throw new Error('The game files could not be loaded. Please try again.');const manifest=await response.json();if(destroyed.current)return
   const loader=document.createElement('script');script.current=loader;loader.src=base+'game/'+manifest.loader
   await new Promise((resolve,reject)=>{loader.onload=resolve;loader.onerror=()=>reject(new Error('The game loader could not be downloaded.'));document.body.appendChild(loader)})
   const box=canvas.current.getBoundingClientRect()
   const instance=await window.createUnityInstance(canvas.current,{dataUrl:base+'game/'+manifest.data,frameworkUrl:base+'game/'+manifest.framework,codeUrl:base+'game/'+manifest.wasm,streamingAssetsUrl:base+'game/StreamingAssets',companyName:'Themis Studio',productName:'Themis Web',productVersion:'1.0',devicePixelRatio:renderRatio(box.width,box.height,window.devicePixelRatio||1),showBanner:(message,type)=>{if(type==='error')setError(String(message))}},setProgress)
   if(destroyed.current){await instance.Quit();return}game.current=instance;viewport();if(ready.current)setPhase('running');if(!fullRef.current)send('PauseBrowser');void sync()
  }catch(e){setError(String(e.message||e));setPhase('error')}
 }
 const identify=async e=>{
  e.preventDefault();setError('');setPhase('registering')
  try{let p=profileRef.current&&!profileRef.current.registered?{...profileRef.current,name:name.trim()}:newProfile(name.trim());commit(p);const registered=await register(p);commit({...p,registered:true,name:registered.name});setDialog(null);await start()}catch(e){setError(e.message);setPhase('idle')}
 }
 const play=()=>{enterPlayer();if(game.current){send('BrowserAction','{"kind":"resume"}');canvas.current?.focus()}else if(!['loading','registering'].includes(phase))void start()}
 const player=<div ref={stage} className={'tm-player '+(full?'':'tm-closed')} inert={!full} aria-label="Themis fullscreen player">
  <canvas id="themis-canvas" ref={canvas} className={phase==='running'?'':'tm-hidden'} tabIndex={0} aria-label="Themis game" onPointerDown={()=>canvas.current?.focus()} onContextMenu={e=>e.preventDefault()}/>
  {phase!=='running'&&<div className="tm-poster"><div className="tm-poster-title"><h2>Themis</h2>{phase==='loading'?<><progress value={progress} max="1" aria-label="Loading Themis"/><p role="status">Loading game · {Math.round(progress*100)}%</p></>:!dialog&&<button className="tm-primary" onClick={start}>{phase==='error'?'Retry loading':'Play in browser'}</button>}{error&&<p className="tm-error" role="alert">{error}</p>}</div></div>}
  {touch&&phase==='running'&&mode==='Combat'&&!dialog&&<div className="tm-touch" aria-label="Touch game controls">{controls.map(([key,label,aria])=><button type="button" key={key} className={'tm-control tm-touch-'+key} aria-label={aria} onPointerDown={e=>{e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);send('SetTouch',key+':1')}} onPointerUp={e=>{e.preventDefault();send('SetTouch',key+':0')}} onPointerCancel={()=>send('SetTouch',key+':0')} onLostPointerCapture={()=>send('SetTouch',key+':0')}>{key==='left'||key==='right'?<svg className={'tm-arrow tm-arrow-'+key} viewBox="0 0 32 32" aria-hidden="true"><path d="M5 16h22M18 7l9 9-9 9"/></svg>:label}</button>)}</div>}
  {dialog&&<Modal title={dialog==='name'?'Choose your player name':'Leaderboard'} onClose={close}>
   {dialog==='name'?<form className="tm-name-form" onSubmit={identify}><p>Your nickname appears on the leaderboard. Your saves stay in this browser.</p><label htmlFor="tm-name">Player name<input id="tm-name" value={name} onChange={e=>setName(e.target.value)} minLength={2} maxLength={20} pattern="[-a-zA-Z0-9_ ]{2,20}" placeholder="Your nickname" autoComplete="off" required/></label><p className="tm-fine">Use 2–20 letters, numbers, spaces, underscores or hyphens. Your name stays fixed.</p><button className="tm-primary" disabled={phase==='registering'}>{phase==='registering'?'Creating profile…':'Save name & play'}</button></form>:<>
    <p>Ranked by highest normal level reached, then score. Wins earn up to 1,000 points; defeats earn 1–200. Only the best result per level and best Grim attempt count. Defeating Grim Reaper adds 1,000,000 once.</p>
    {boardError?<><p role="alert">{boardError}</p><button onClick={openBoard}>Retry</button></>:board===null?<p role="status">Loading rankings…</p>:!board.length?<p>No results yet.</p>:<div className="tm-table"><table><thead><tr><th>Rank</th><th>Player</th><th>Level</th><th>Score</th></tr></thead><tbody>{board.map(p=><tr key={p.name} className={p.name===profileRef.current?.name?'tm-you':''}><td>{p.rank}</td><td>{p.name}{p.grim===1&&<span title="Defeated Grim Reaper"> · Grim Reaper ✓</span>}</td><td>{p.maxLevel}</td><td>{p.score.toLocaleString()}</td></tr>)}</tbody></table></div>}
    {notice&&<p className="tm-fine" role="status">{notice}</p>}<button onClick={close}>Back</button>
   </>}{error&&dialog==='name'&&<p className="tm-error" role="alert">{error}</p>}
  </Modal>}
 </div>
 return <section className="tm-project" aria-label="Themis playable minigame"><div className="tm-cover"><div className="tm-poster"><div className="tm-poster-title"><p>REINFORCEMENT LEARNING / COMBAT</p><h2>Themis</h2><p>A boss that learns how you fight.</p><button className="tm-primary" ref={launch} onClick={play}>{game.current?'Return to game':phase==='loading'?'View loading progress':'Play in browser'}</button></div></div></div>{createPortal(player,document.body)}</section>
}
