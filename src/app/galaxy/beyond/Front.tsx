import {useLayoutEffect,useRef,type CSSProperties} from "react";
import type {Game,Move} from "./model";
import type {Panel} from "./Orders";
import {Vessel} from "./Art";
import {sector} from "./routes";
import {coordinates,type Point} from "./pilot";
import {civilizations} from "./records";
import {fleetPower} from "./fleet.ts";
import {commerce,effect,metrics,missionError} from "./voyage";
import s from "./front.module.css";

type Props={game:Game;act:(m:Move)=>void};
const place=(p:Point)=>({"data-front":"","data-x":p.x,"data-y":p.y});
const mix=(a:Point,b:Point,n:number)=>({x:a.x+(b.x-a.x)*n,y:a.y+(b.y-a.y)*n});

export function Front({game:g,act,open}:Props&{open:(p:Panel)=>void}){
  const ref=useRef<HTMLDivElement>(null);
  const v=g.voyage;
  useLayoutEffect(()=>{
    const node=ref.current;
    if(!node)return;
    const handle=(e:Event)=>act({type:"mission",order:(e as CustomEvent).detail});
    node.addEventListener("flyby",handle);
    return ()=>node.removeEventListener("flyby",handle);
  },[act]);
  if(!v)return null;
  const stars=coordinates(g.worlds),lanes=sector(g,stars),c=v.convoy;
  const rocks=lanes.traffic.filter(t=>t.kind==="rocks");
  const haze=g.turn%stars.length;
  return <div key={g.turn+"-"+v.mined.length+"-"+String(v.pirates)} ref={ref} data-zones="" className={s.zones}>
    {rocks.map((rock,i)=>!v.mined.includes(i)&&<i key={rock.from.x+"-"+rock.from.y} {...place(rock.from)} data-zone={"mine"+i} className={s.ore}>+ Ore</i>)}
    <i {...place(mix(stars[haze],stars[(haze+3)%stars.length],.45))} data-zone="cloud" className={s.cloud}/>
    <i {...place(mix(stars[(haze+2)%stars.length],stars[(haze+6)%stars.length],.4))} data-zone="flare" className={s.flare}/>
    {v.lost.map(i=><i key={i} {...place(stars[i])} className={s.void}/>)}
    {!v.artifacts.includes("Star key")&&<div {...place(stars[v.haven])} data-hostile="" className={s.sentinel}><b/>Guardian</div>}
    {(!v.incident||v.pirates)&&<button type="button" aria-label="Pirate signal" onClick={()=>{if(!v.incident)act({type:"mission",order:"ambush"});open("Signals");}} {...place(mix(stars[0],lanes.slots[3],.58))} data-hostile="" data-zone={v.incident?undefined:"ambush"} className={s.enemy}>
      <Vessel civ={2} hull="Frigate" paint="#ff7164"/><span>Pirates</span></button>}
    {c&&<>
      <i {...place(stars[c.to])} className={s.ring}/>
      {Array.from({length:15},(_,i)=>i/15).map(t=><i key={t} {...place(mix(stars[c.from],stars[c.to],t))} className={s.path}/>)}
      <button type="button" aria-label="Incoming fleet" onClick={()=>open("Signals")} {...place(mix(stars[c.from],stars[c.to],1-(c.eta-g.turn)/4))} className={s.enemy} data-hostile="">
        <Vessel civ={c.civ} hull={c.war?"Cruiser":"Scout"}/><span>{c.war?"Invasion":"Settlers"} · {c.eta-g.turn}T</span></button>
    </>}
    {v.rescue==="open"&&<div {...place(lanes.slots[2])} className={s.sos}>SOS</div>}
    {v.goal==="Survivor"&&v.lost.length>0&&<div className={s.shadow} style={{"--depth":v.lost.length*.11} as CSSProperties}/>}
  </div>;
}
export function Dispatch({game:g,open,rescue}:Props&{open:(p:Panel)=>void;rescue:()=>void}){
  const v=g.voyage;
  if(!v)return null;
  const c=v.convoy;
  const urgent=v.goal==="Survivor"&&g.turn>=12;
  const label=urgent?"The Silence":c?(c.war?"Invasion":"Settlers")+" · "+(c.eta-g.turn)+"T":v.pirates?"Raiders":v.goal==="Survivor"?"Sol · "+(19-g.turn)+"T":"";
  return <div data-hud="" className={s.dispatch}>
    <button type="button" onClick={()=>open("Signals")} aria-label={"Signals "+label} data-alarm={!!label}>Signals{label&&<span> · {label}</span>}</button>
    {v.rescue==="open"&&<button type="button" onClick={rescue} title="Follow the distress signal for free">SOS<span> · Rescue Ibis</span></button>}
  </div>;
}

export function Signals({game:g,act}:Props){
  const v=g.voyage;
  if(!v)return null;
  const c=v.convoy,haven=g.worlds[v.haven];
  const order=(id:string,label:string,price:string)=>{
    const reason=missionError(g,id);
    return <button type="button" disabled={!!reason} onClick={()=>act({type:"mission",order:id})}>{label}<small>{reason||price}</small></button>;
  };
  const fight="1 turn · Risk "+(g.ships.length>1?g.ships.at(-1)?.name:Math.min(5,g.alloy)+" alloy");
  return <section className={s.signals}>
    <small>Turn {g.turn} · Fleet power {fleetPower(g)} · {g.alloy} alloy · {g.data} data</small>
    <h2>Signals</h2><output>{v.news}</output>
    {v.goal==="Survivor"&&<section className={s.crisis}>
      <h3>The Silence</h3>
      <p>{v.lost.length?v.lost.map(i=>g.worlds[i].name).join(" · ")+" went dark.":"Our listening posts hear engines beyond the last star."} Choose a response from turn 12. Sol falls at the end of turn 18.</p>
      <div className={s.clock}>{Array.from({length:18},(_,i)=><i key={"turn"+(i+1)} data-past={i<g.turn}/>)}</div>
      {order("council","Rally the council · "+metrics(g).allies+"/2 allies","Relight the stars")}
      {order("The Silence","Strike the source · Power 12",fight)}
      {order("escape","Evacuate · "+(v.gate?"Gate mapped":"Gate unknown"),"20 data")}
    </section>}
    {v.goal==="Scientist"&&order("sun","Ignite an artificial sun","10 data · Victory")}
    {v.goal==="Conqueror"&&<p>Capitals · {v.capitals.map(i=>g.worlds[i].name+" ("+String.fromCharCode(65+i)+")").join(", ")}</p>}
    {c&&<><h3>{civilizations[c.civ][1]} {c.war?"invasion":"colony ship"} · {c.eta-g.turn} turns</h3>
      <p>Bound for {g.worlds[c.to].name} (signal {String.fromCharCode(65+c.to)}). {c.war?"Match their power or restore trust to save the colony.":"Settle first to beat them to it."}</p>
      {order("Invaders","Intercept fleet",fight)}{order("parley","Negotiate withdrawal","5 data · +2 trust")}</>}
    {v.pirates&&<><h3>Pirates on the trade lanes</h3>
      {order("Pirates","Fight · Recover 7 alloy",fight)}{order("pay","Pay the toll","4 alloy")}{order("flee","Flee","Trade suspended for 3 turns")}</>}
    <h3>Guardian of {haven.name}</h3>
    <p>Signal {String.fromCharCode(65+v.haven)} hides an ancient shipyard. Defeat its sentry to open the planet and recover the Star key.</p>
    {order("Guardian","Engage Guardian · Power 7",fight)}
    <h3>{v.weather}</h3>
    <p>{effect(v.weather)}. Trade brings in {commerce(g)} alloy per turn. Steer through rocks to mine them. Clouds and flares slow manual flight. Wormhole B shifts every four turns. Scan for the violet markers.</p>
    <p>Secret order · {v.secret} · {v.artifacts.includes("Cipher medal")?"Complete":"+6 data"}</p>
    <button type="button" onClick={()=>act({type:"wait"})}>Collect income & repair<small>1 turn</small></button>
  </section>;
}
