"use client";

import { useEffect, useRef, type CSSProperties } from "react";
import { Vessel } from "./Art";
import { aura, makeOrbit } from "./planet";
import type { World, Ship } from "./model";
import css from "./orbit.module.css";

type OrbitProps={world:World;civ:number;ships:Ship[];building:boolean};
const maps=["home","about","projects","hackathons","talks","writing","contact","home"];

export function Orbit({world,civ,ships,building}:OrbitProps){
  const plate=useRef<HTMLCanvasElement>(null);
  const group=useRef<HTMLDivElement>(null);
  const {name,population,feature}=world;
  const biome=world.terraformed ? 7 : world.kind;
  const kind=maps[biome] ? biome : 0;
  const count=Math.min(ships.length,5);
  useEffect(()=>{
    const canvas=plate.current;
    const fleet=group.current;
    const context=canvas?.getContext("2d");
    if(!canvas || !context || !fleet) return;
    const reduced=matchMedia("(prefers-reduced-motion: reduce)");
    let inView=false, tick=0, elapsed=0, last=-1;
    const sprites=fleet.getElementsByClassName(css.craft);
    let paint:((seconds:number)=>void)|undefined;
    function draw(){
      paint?.(elapsed);
      for(let i=0;i<sprites.length;i++){
        const sprite=sprites[i] as HTMLElement;
        const a=elapsed*.30+.38+i*.47;
        const x=1.17*Math.cos(a), y=.65*Math.sin(a);
        const u=x*.91+y*.41, v=y*.91-x*.41;
        const scale=.85+Math.sin(a)*.22;
        const yaw=Math.atan2(.65*Math.cos(a),-1.17*Math.sin(a))-.42;
        sprite.style.transform="translate(-50%, -50%) translate("+u*34+"cqmin, "+v*34+"cqmin) rotate("+yaw+"rad) scale("+scale+")";
        const rear=String(y<0);
        if(sprite.dataset.rear!==rear) sprite.dataset.rear=rear;
      }
    }
    function frame(now:number){
      if(last<0) last=now;
      if(now-last>=1000/30-1){
        elapsed+=Math.min(100,now-last)/1000;
        last=now;
        draw();
      }
      tick=requestAnimationFrame(frame);
    }
    function sync(){
      cancelAnimationFrame(tick);
      last=-1;
      if(document.hidden || !inView || !canvas || !context) return;
      // Cap even a desktop scene at 240 planet pixels across.
      const size=Math.floor(Math.min(400,canvas.clientWidth*Math.min(devicePixelRatio,1.5))/2)*2;
      if(size<2) return;
      if(!paint || canvas.width!==size){
        canvas.width=canvas.height=size;
        paint=makeOrbit(context,size,{name,kind,population,feature});
      }
      draw();
      canvas.dataset.ready="true";
      if(!reduced.matches) tick=requestAnimationFrame(frame);
    }
    const observer=typeof IntersectionObserver==="undefined"?null:new IntersectionObserver(([entry])=>{
      inView=entry.isIntersecting;
      sync();
    });
    if(observer) observer.observe(canvas);
    else {inView=true;sync()}
    document.addEventListener("visibilitychange",sync);
    reduced.addEventListener("change",sync);
    window.addEventListener("resize",sync);
    return ()=>{
      cancelAnimationFrame(tick);
      observer?.disconnect();
      document.removeEventListener("visibilitychange",sync);
      reduced.removeEventListener("change",sync);
      window.removeEventListener("resize",sync);
      canvas.width=canvas.height=0;
      delete canvas.dataset.ready;
    };
  },[kind,name,population,feature]);
  return <div ref={group} className={css.stage} aria-hidden="true"
    style={{"--air":aura[kind]} as CSSProperties}>
    <canvas className={css.planet} ref={plate}/>
    <div className={css.fallback} style={{backgroundImage:"url(/first-light/"+maps[kind]+".png)"}}/>
    {ships.slice(0,count).map(ship=><div key={ship.id} className={css.craft}>
      <Vessel civ={civ} hull={ship.hull} paint={ship.paint}/>
    </div>)}
    {building && <svg viewBox="0 0 40 24" shapeRendering="crispEdges" className={css.dock} aria-hidden="true">
      <path fill="#46799a" d="M0 8h40v8H0z"/>
      <path fill="#182b50" d="M1 9h11v6H1zm27 0h11v6H28zM18 0h4v24h-4z"/>
      <path fill="#b5c5e8" d="M15 3h10v18H15z"/>
      <path fill="#152243" d="M13 8h14v8H13z"/>
      <path fill="#ffc875" d="M11 9h18v2H11zM11 14h18v2H11z"/>
      <path fill="#9cfde7" d="M0 7h10v1H0zm30 0h10v1H30zM19 0h2v2h-2z"/>
    </svg>}
  </div>;
}
