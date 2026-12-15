import React from 'react'
import '../escape-room-vr/escape-room-vr.css'
export default function FadingEcho(){
 const base=`${import.meta.env.BASE_URL}fading-echo/`
 return <figure className="vr-demo fading-demo"><div className="vr-video"><video controls playsInline preload="metadata" poster={base+'preview.jpg'} aria-label="Fading Echo early gameplay demo"><source src={base+'demo.mp4'} type="video/mp4"/>Your browser cannot play this video. <a href={base+'demo.mp4'}>Open the gameplay recording</a>.</video></div><figcaption><span>EARLY GAMEPLAY / IN DEVELOPMENT</span><p>A look at the game so far. Combat, exploration and a story shaped by your choices.</p></figcaption></figure>
}
