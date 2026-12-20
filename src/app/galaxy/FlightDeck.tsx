"use client";

import {useEffect,useRef,useState,type PointerEvent} from "react";
import localFont from "next/font/local";
import {Maximize,Minimize} from "lucide-react";
import s from "./deck.module.css";

export const display=localFont({
  src:"./Oxanium.ttf",weight:"200 800",display:"optional",variable:"--flight-font",
  fallback:["Arial","sans-serif"],preload:true,
});

export function Fullscreen(){
  const [active,set]=useState(false);
  const [enabled,enable]=useState(true);
  useEffect(()=>{
    enable(!!document.fullscreenEnabled);
    function sync(){set(!!document.fullscreenElement);}
    sync();
    document.addEventListener("fullscreenchange",sync);
    return ()=>document.removeEventListener("fullscreenchange",sync);
  },[]);
  if(!enabled)return null;
  const label=active?"Exit full screen":"Full screen";
  return <button type="button" data-fullscreen="" aria-label={label} title={label} onClick={async()=>{
    try{
      if(document.fullscreenElement)await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    }catch{enable(false);}
  }}>{active?<Minimize size={17}/>:<Maximize size={17}/>}</button>;
}

// Enhance the fleet sprite with direct steering. The same targets accept taps and Enter.
export function Helm(){
  const drag=useRef<{id:number;x:number;y:number;target?:HTMLElement;ship:HTMLElement} | null>(null);
  function start(e:PointerEvent<HTMLSpanElement>){
    const ship=e.currentTarget.parentElement;
    if(!ship||!e.isPrimary||e.button!==0)return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current={id:e.pointerId,x:e.clientX,y:e.clientY,ship};
  }
  function steer(e:PointerEvent<HTMLSpanElement>){
    const d=drag.current;
    if(!d||e.pointerId!==d.id)return;
    const x=e.clientX-d.x,y=e.clientY-d.y;
    const hit=document.elementsFromPoint(e.clientX,e.clientY).find((el):el is HTMLElement=>el instanceof HTMLElement && el.hasAttribute("data-star"));
    d.ship.style.translate=x+"px "+y+"px";
    const target=hit&&d.ship.parentElement?.contains(hit)&&Math.hypot(x,y)>12?hit:undefined;
    if(target===d.target)return;
    if(d.target)delete d.target.dataset.aim;
    d.target=target;
    if(target)target.dataset.aim="";
  }
  function end(e:PointerEvent<HTMLSpanElement>){
    const d=drag.current;
    if(!d||d.id!==e.pointerId)return;
    drag.current=null;
    d.ship.style.translate="";
    if(d.target){
      delete d.target.dataset.aim;
      if(e.type==="pointerup"){
        d.ship.style.transition="none";
        d.target.click();
        requestAnimationFrame(()=>requestAnimationFrame(()=>{d.ship.style.transition="";}));
      }
    }
  }
  return <span className={s.helm} data-helm="" onPointerDown={start} onPointerMove={steer}
    onPointerUp={end} onPointerCancel={end} onLostPointerCapture={end}/>;
}

export function Arrival({text}:{text:string}){
  return <div className={s.landing} aria-hidden="true">
    <div/><b>{text}</b>
  </div>;
}
