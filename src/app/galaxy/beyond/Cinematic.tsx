"use client";

import {useEffect, useEffectEvent, useRef, useState} from "react";
import {Vessel} from "./Art";
import {strike,belt,exhaust} from "./ordnance";
import {automatic,doctrines,shot,x,y,type Combat,type Forces,type Outcome} from "./fleet.ts";
import type {Game} from "./model";
import {civilizations} from "./records";
import css from "./cinematic.module.css";

type Brush = CanvasRenderingContext2D;
const maps=["home","about","projects","hackathons","talks","writing","contact","home"];
const cyan="#8effec",amber="#ffae72";
const clamp=(v:number)=>Math.max(0, Math.min(1,v));
const smooth=(v:number)=>clamp(v)**2*(3-2*clamp(v));
const stars=Array.from({length:220},(_,i)=>[(i*.61803)%1,(i*.83147)%1,(i*.717)%1]);

const marks=[.15,.415,.55,.817];
type Props={
  initialBeat:number; initialSpeed:number; checkpoint:(phase:number,speed:number)=>void;
  game:Game; at:number; f:Forces; c:Combat; price:string; saved:boolean;
  paused:boolean; sound:(name:string)=>void; play:(choice:"auto"|"round")=>void;
  change:(mode:"playing"|"paused"|"manual")=>void; close:(result:Outcome)=>void;
};
function Gauge({name,hp,max}:{name:string;hp:number;max:number}) {
  return <div className={css.gauge}>
    <div><b>{name}</b><span>Hull {String(hp).padStart(String(max).length,"\u2007")} / {max}</span></div>
    <div className={css.track}><i style={{transform:"scaleX("+hp/max+")"}}/></div>
  </div>;
}

export function Cinematic({game,at,f,c,price,paused,saved,sound,play,change,close,initialBeat,initialSpeed,checkpoint}:Props) {
  const [speed,setSpeed]=useState(initialSpeed);
  const [beat,setBeat]=useState(initialBeat);
  const time=useRef(marks[initialBeat-1] ?? 0);
  function speedUp(){
    const value=speed===4 ? 1 : speed*2;
    setSpeed(value);
    checkpoint(beat,value);
  }
  const scene=useRef<HTMLDivElement>(null);
  const canvas=useRef<HTMLCanvasElement>(null);
  const ally=useRef<HTMLDivElement>(null);
  const foe=useRef<HTMLDivElement>(null);
  const report=useRef<HTMLHeadingElement>(null);
  const {command,next}=automatic(c,f);
  const world=game.worlds[at], enemy=world.owner;
  const screened=shot(c,f,"Laser").reason==="Blocked";
  const movedBehindCover=shot(next,f,"Laser").reason==="Blocked";
  const doctrine=f.rules===2?enemy:-1;
  const counter=c.round%3===0?"Missile":"Laser";
  const result=c.result;
  const advance=useEffectEvent(()=>{
    time.current=0;
    setBeat(0);
    play("round");
  });
  const cue=useEffectEvent((stage:number)=>{
    setBeat(stage);
    checkpoint(stage,speed);
    if(stage===1) sound(command==="Fighters" ? "move" : command==="Laser" ? "laser" : "missile");
    if((stage===2 && !next.enemy)||(stage===4 && !next.hp)) sound("loss");
    if(stage===3 && next.hp<c.hp) sound(counter==="Laser" ? "laser" : "missile");
  });
  const draw=useEffectEvent((t:number,reduced:boolean,w:number,h:number,ctx:Brush|null)=>{
    if(!ally.current || !foe.current)return;
    const scale=Math.min(w/860,h/520,1.7);
    const mobile=w<h*.92;
    const compact=h<445;
    const phase=reduced ? 0 : c.round-1+t;
    const entry=!reduced && c.round===1 ? 1-smooth(t/.24) : 0;
    const drift=Math.sin(phase*2.2);
    function position(rival:boolean) {
      const origin=rival ? c.foe : c.pilot, target=rival?next.foe:next.pilot;
      const maneuverAt = rival ? (doctrine===2 ? .40 : .56) : .16;
      const k=reduced ? 0 : smooth((t-maneuverAt)/.35);
      const breadth=rival&&doctrine===1 ? 1.7 : 1;
      const bank=clamp((t-(rival ? .22 : .62))/.31);
      const evade=reduced||result ? 0 : Math.sin(Math.PI*bank)*breadth;
      const offsetX=(x(origin)-3+(x(target)-x(origin))*k)*.022;
      const offsetY=(y(origin)-2+(y(target)-y(origin))*k)*.04;
      const sign=rival ? 1 : -1;
      const lane=(mobile ? .107 : compact ? .026 : .075)+(compact ? .038 : .072)*Math.sin(phase*1.61);
      const shift=sign*(lane+evade*(compact ? .025 : .046));
      return {x:w*(.5+sign*(.204+entry*.15+.044*drift)+offsetX),
        y:h*((compact ? .42 : .46)-shift+offsetY*(compact ? .55 : 1)),roll:evade*.21*sign};
    }
    const a=position(false),b=position(true);
    const angle=Math.atan2(b.y-a.y,b.x-a.x);
    for(const rival of [false,true]){
      const node=rival ? foe.current : ally.current;
      const p=rival ? b : a;
      const dead=rival ? !c.enemy : !c.hp;
      const hit=t-(rival ? .415 : .817);
      const hurt=rival ? next.enemy<c.enemy : next.hp<c.hp;
      const kick=!hurt || reduced || hit<0 || hit>.13 ? 0 : Math.sin(hit*45)*(rival?1:-1)*8*scale;
      node.style.transform=`translate3d(${p.x+kick}px,${p.y}px,0) translate(-50%,-50%) rotate(${angle+p.roll}rad) scaleX(${rival?-1:1})`;
      node.style.opacity=dead?"0":String((rival?!next.enemy:!next.hp) && !reduced ? 1-smooth(hit/.17) : 1);
    }
    if(!ctx) return;
    ctx.clearRect(0,0,w,h);
    ctx.globalCompositeOperation="lighter";
    ctx.fillStyle="#ddedff";
    for(const [u,v,z] of stars) {
      ctx.globalAlpha=.26+.62*z;
      const size=z>.9?2:1;
      ctx.fillRect((u*w+phase*24*z)%w,v*h,size,size);
    }
    ctx.globalAlpha=1;
    const cover=t<.55 ? screened : movedBehindCover;
    if(cover && !result)belt(ctx,a,b,scale,phase);
    if(reduced || result) return;
    exhaust(ctx,a,angle+a.roll,phase,scale,(t<.817?c.hp:next.hp)/f.hp);
    exhaust(ctx,b,angle+b.roll+Math.PI,phase,scale,(t<.415?c.enemy:next.enemy)/f.enemy);
    if(typeof command==="string") strike(ctx,a,b,command,(t-.15)/.29,scale,cyan,!next.enemy,screened);
    if(next.hp<c.hp)strike(ctx,b,a,counter,(t-.55)/.29,scale,amber,!next.hp,movedBehindCover);
  });

  // Drive the scene directly. React only receives the four volley cues and
  // the completed tactical command. Pause retains the in-flight playhead.
  useEffect(()=>{
    const stage=scene.current, layer=canvas.current;
    if(!stage||!layer)return;
    const context=layer.getContext("2d");
    const motion=matchMedia("(prefers-reduced-motion: reduce)");
    let visible=false, frame=0, timer=0, last=0, w=1, h=1;
    const drawNow=()=>draw(time.current,motion.matches,w,h,context);
    const resize=()=>{
      w=stage.clientWidth;h=stage.clientHeight;
      const dpr=Math.min(window.devicePixelRatio||1,1.5);
      layer.width=Math.round(w*dpr);layer.height=Math.round(h*dpr);
      context?.setTransform(dpr,0,0,dpr,0,0);
      drawNow();
    };
    function tick(now:number){
      const before=time.current;
      time.current+=Math.min(now-last,240)*speed/(c.round===1?5100:4200);
      last=now;
      for(const [i,mark] of marks.entries()) if(before<mark && time.current>=mark)cue(i+1);
      if(time.current>=1){advance();return;}
      drawNow();
      if(motion.matches)timer=window.setTimeout(()=>tick(performance.now()),120);
      else frame=requestAnimationFrame(tick);
    }
    function stop(){
      cancelAnimationFrame(frame);window.clearTimeout(timer);
    }
    function sync(){
      stop();
      drawNow();
      if(!visible || paused || document.hidden || result)return;
      last=performance.now();
      frame=requestAnimationFrame(tick);
    }
    const view=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync();});
    const observer=new ResizeObserver(resize);
    view.observe(stage);observer.observe(stage);
    motion.addEventListener("change",sync);
    document.addEventListener("visibilitychange",sync);
    return ()=>{
      stop();view.disconnect();observer.disconnect();
      document.removeEventListener("visibilitychange",sync);
      motion.removeEventListener("change",sync);
    };
  },[paused,result,speed,c.round]);
  useEffect(()=>{
    const layer=canvas.current;
    return ()=>{if(layer) layer.width=layer.height=0;};
  },[]);
  useEffect(()=>{if(result) report.current?.focus({preventScroll:true});},[result]);

  const disabled=result || paused;
  const message=result ? c.log : paused ? "Battle paused" :
    beat===0 ? (c.round===1?(screened?"Asteroid cover · Lasers blocked":"Fleets approaching"):c.log) :
    beat<2 ? (typeof command==="number"?"Taking cover":command+" away") :
    beat<3 ? (next.enemy<c.enemy?"Direct hit · −"+(c.enemy-next.enemy)+" rival hull":"Formation shifted") :
    beat<4 && next.enemy ? (next.hp<c.hp?"Incoming "+counter.toLowerCase():["Advancing","Wing flanking","Closing fast","Screen repairing hull"][doctrine]??"Rival maneuver") : next.log;
  return <section className={css.watch} aria-label="Fleet battle" data-still={!!disabled}>
    <div className={css.scene} aria-hidden="true" ref={scene}>
      <div className={css.planet} style={{backgroundImage:"url(/first-light/"+maps[world.kind]+".png)"}}/>
      <div ref={ally} className={css.formation}>
        <Vessel civ={game.civ} hull={f.lead.hull} paint={f.lead.paint}/>
        {game.ships.filter(s=>s.id!==f.lead.id).slice(0,4).map(ship=><div key={ship.id}>
          <Vessel civ={game.civ} hull={ship.hull} paint={ship.paint}/>
        </div>)}
      </div>
      <div ref={foe} className={css.formation} data-doctrine={doctrine}>
        <Vessel civ={enemy} hull={f.power>=6?"Cruiser":"Frigate"}/>
        <div><Vessel civ={enemy} hull="Scout"/></div>
        <div><Vessel civ={enemy} hull="Scout"/></div>
      </div>
      <canvas ref={canvas}/>
    </div>
    <div className={css.heading}>
      <Gauge name={f.lead.name} hp={beat>=4?next.hp:c.hp} max={f.hp}/>
      <div className={css.location}><h2>{world.name} orbit</h2><span>Round {c.round-Number(!!result)}{doctrine>=0&&" · "+doctrines[doctrine]}</span></div>
      <Gauge name={civilizations[enemy][1]} hp={beat>=2?next.enemy:c.enemy} max={f.enemy}/>
    </div>
    {result ? <div key="result" className={css.end}>
      <h2 ref={report} tabIndex={-1}>{result==="win"?"Orbit secured":"Formation broken"}</h2>
      <p>{result==="win"?"Claim "+world.name+" for your empire. −3 trust.":"Your crew must fall back. You "+price+"."}</p>
      <button className={css.take} type="button" onClick={()=>close(result)}>Return to map · 1 turn</button>
    </div> : <div key="orders" className={css.deck}>
      <output>{message}</output>
      <div className={css.buttons}>
        <button type="button" onClick={()=>change(paused?"playing":"paused")}>{paused?"Resume":"Pause"}</button>
        <button type="button" title="Playback speed" onClick={speedUp}>{speed}×</button>
        <button className={css.take} type="button" onClick={()=>change("manual")}>Take command</button>
        <button type="button" onClick={()=>play("auto")}>Skip</button>
      </div>
      <small>1 turn · Win at −3 trust · On defeat, {price}.</small>
    </div>}
    {!saved && <p role="alert">Storage unavailable. Leaving resets the battle.</p>}
  </section>;
}
