import React from 'react'
import './escape-room-vr.css'
export default function EscapeRoomVR(){
 const base=`${import.meta.env.BASE_URL}escape-room-vr/`
 return <figure className="vr-demo" aria-label="EscapeRoomVR gameplay recording"><div className="vr-video"><video controls playsInline preload="metadata" poster={base+'preview.jpg'} aria-label="EscapeRoomVR gameplay demo"><source src={base+'demo.mp4'} type="video/mp4"/>Your browser cannot play this video. <a href={base+'demo.mp4'}>Open the gameplay recording</a>.</video></div><figcaption><span>GAMEPLAY RECORDING</span><p>A walkthrough of the rooms, object interactions and puzzles. Recorded in 2024 · 3 min 08 sec.</p></figcaption></figure>
}
