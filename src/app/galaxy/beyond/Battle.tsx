"use client";

import {useEffect, useEffectEvent, useRef, useState, type CSSProperties} from "react";
import {Vessel} from "./Art";
import {Cinematic} from "./Cinematic";
import {arms,auto,automatic,bearing,cells,distance,doctrines,engage,forces,headings,move,shot,steps,x,y,type Attack,type Combat,type Forces,type Outcome} from "./fleet.ts";
import type {Game,Move} from "./model";
import css from "./fleet.module.css";
import fx from "./cinematic.module.css";

const key="theoradical.beyond.combat.v1";
const cellLabel=(cell:number)=>String.fromCharCode(65+x(cell))+(y(cell)+1);
type Command=number|Attack|"auto"|"round";
type Playback="playing"|"paused"|"manual";
function follow(c:Combat,f:Forces,command:Command) {
  if(c.result) return c;
  if(command==="round") return automatic(c,f).next;
  if(command==="auto") return auto(c,f);
  if(typeof command==="number" && Number.isInteger(command) && command<0 && command>=-4)
    return {...c,shield:-command-1};
  if(typeof command==="number" || arms.includes(command)) return move(c,f,command);
  return c;
}
function restore(scope:string,f:Forces):{rules:1|2;moves:Command[];mode:Playback;beat:number;speed:number} {
  const fresh={rules:2 as const,moves:[],mode:"playing" as const,beat:0,speed:1};
  try {
    const stored=JSON.parse(localStorage.getItem(key) ?? "null");
    if(stored?.scope!==scope || !Array.isArray(stored.moves)) return fresh;
    const rules=stored.rules===2 ? 2 : 1;
    const old:Forces={...f,rules};
    let c=engage(old);
    for(const cmd of stored.moves) {
      const next=follow(c,old,cmd);
      if(next===c) return fresh;
      c=next;
    }
    const mode=stored.mode==="playing" || stored.mode==="paused" ? stored.mode : "manual";
    const beat=mode!=="manual" && !c.result && [1,2,3,4].includes(stored.beat) ? stored.beat : 0;
    const speed=[2,4].includes(stored.speed) ? stored.speed : 1;
    return {rules,moves:stored.moves,mode,beat,speed};
  } catch { return fresh; }
}
const point=(n:number)=>[x(n)*100+50,y(n)*100+50];

function Volley({arm,from,to,enemy=false}:{arm:Attack;from:number;to:number;enemy?:boolean}) {
  const [a,b]=point(from), [u,v]=point(to);
  const angle=Math.atan2(v-b,u-a)*180/Math.PI;
  const path={ "--range":Math.hypot(u-a,v-b)+"px" } as CSSProperties;
  return <svg aria-hidden="true" className={css.trace} data-enemy={enemy} viewBox="0 0 700 500">
    <g transform={`translate(${a},${b}) rotate(${angle})`} style={path}>
      {arm==="Laser" ? <line x1="20" x2={Math.hypot(u-a,v-b)} stroke="currentColor" strokeWidth="5"/> :
        <g className={css.volley}>
          {arm==="Missile" ? <>
            <path fill="currentColor" d="M-60 -4 H-15 V4 H-60 L-30 0 Z"/>
            <path fill="#fffadb" d="M-20 -7 H-8 L3 0 L-8 7 H-20 Z"/>
          </> : <path fill="currentColor" d="M0 0l-27 -14 8 14 -8 14z M-18 -21l-22 -10 7 10 -7 10z M-18 21l-22 -10 7 10 -7 10z"/>}
        </g>}
    </g>
    <circle cx={u} cy={v} r="18" stroke="currentColor" strokeWidth="6" fill="none"/>
  </svg>;
}

export function Battle({game,at,act,sound}:{game:Game;at:number;act:(move:Move)=>void;sound:(key:string,pan?:number,endPan?:number)=>void}) {
  const duel=game.voyage?.duel;
  const scope=JSON.stringify([game.mode,game.seed,game.civ,game.turn,at,...(duel?[duel]:[])]);
  const [initial]=useState(()=>restore(scope,forces(game,at)));
  const f=forces(game,at,initial.rules);
  const [mode,setMode]=useState(initial.mode);
  const [moves,setMoves]=useState(initial.moves);
  const [storage,setStorage]=useState(true);
  const report=useRef<HTMLHeadingElement>(null);
  const controls=useRef<HTMLDivElement>(null);
  const guard=useRef(false);
  const [restored]=useState(moves.length);
  const previous=moves.slice(0,-1).reduce<Combat>((state,cmd)=>follow(state,f,cmd),engage(f));
  const last=moves.at(-1);
  const c=last===undefined ? previous : follow(previous,f,last);
  const near=steps(c,f);
  const wear=Math.min(3,Math.max(0,Math.ceil((f.hp-c.hp)/3)));
  const [jump,setJump]=useState(false);
  const animate=moves.length>restored;
  const ready=f.rival && f.rival.trust>=0;
  const price=game.ships.length>1 ? "lose "+game.ships.at(-1)?.name : "pay "+Math.min(5,game.alloy)+" alloy";
  const playbackSpeed=useRef(initial.speed);
  const beat=useRef(initial.beat);
  function persist(next:Command[],playback:Playback) {
    try { localStorage.setItem(key,JSON.stringify({scope,rules:f.rules,moves:next,mode:playback,beat:beat.current,speed:playbackSpeed.current})); }
    catch { setStorage(false); }
  }
  function switchTo(next:Playback) {
    // Once a hit has landed, a takeover starts on the following round.
    const finishRound=next==="manual" && beat.current>=2;
    if(next==="manual") beat.current=0;
    const updated:Command[]=finishRound ? [...moves,"round"] : moves;
    setMoves(updated);
    persist(updated,next);
    setMode(next);
    if(next==="manual") requestAnimationFrame(()=>controls.current?.querySelector<HTMLButtonElement>("button:enabled")?.focus());
  }
  function execute(cmd:Command) {
    const next=follow(c,f,cmd);
    if(next===c) return;
    const updated=[...moves,cmd];
    setMoves(updated);
    if (typeof cmd==="number" && cmd>=0 && !next.result) {
      requestAnimationFrame(()=>controls.current?.querySelector<HTMLButtonElement>("button:enabled")?.focus({preventScroll:true}));
    }
    beat.current=0;
    persist(updated,mode);
    if(next.result)sound(next.result);
    else if(cmd!=="round")sound(typeof cmd==="string"?cmd.toLowerCase():"move",x(c.pilot)/3-1,x(c.foe)/3-1);
  }
  function close(result:Outcome) {
    if(guard.current) return;
    guard.current=true;
    act({type:"battle",at,result,wear});
    try { localStorage.removeItem(key); } catch { /* No local save */ }
  }
  function withdraw(){
    sound("jump",-.2,-.92);
    if(matchMedia("(prefers-reduced-motion: reduce)").matches)close("retreat");
    else setJump(true);
  }
  const depart=useEffectEvent(()=>close("retreat"));
  const keys=useEffectEvent((e:KeyboardEvent)=>{
    if(e.altKey||e.metaKey||e.ctrlKey||e.shiftKey||e.repeat||e.defaultPrevented)return;
    const heading=["ArrowUp","ArrowRight","ArrowDown","ArrowLeft"].indexOf(e.key);
    if(heading>=0){e.preventDefault();execute(-heading-1);}
    else if(["1","2","3"].includes(e.key))execute(arms[Number(e.key)-1]);
  });
  useEffect(()=>{
    if(!jump)return;
    const id=window.setTimeout(()=>depart(),610);
    return ()=>clearTimeout(id);
  },[jump]);
  useEffect(()=>{
    if(jump||c.result||mode!=="manual")return;
    const keyDown=(e:KeyboardEvent)=>keys(e);
    window.addEventListener("keydown",keyDown);
    return ()=>window.removeEventListener("keydown",keyDown);
  },[jump,c.result,mode]);
  useEffect(()=>{if(c.result) report.current?.focus()},[c.result]);
  if(jump)return <section className={fx.jump}>
    <div><Vessel civ={game.civ} hull={f.lead.hull} paint={f.lead.paint}/></div>
    <output>Jumping out of orbit</output>
  </section>;
  if(mode!=="manual") return <Cinematic game={game} wear={wear} at={at} c={c} f={f} price={price} saved={storage}
    initialBeat={beat.current} initialSpeed={playbackSpeed.current}
    checkpoint={(phase,speed)=>{beat.current=phase;playbackSpeed.current=speed;persist(moves,mode);}}
    sound={sound} paused={mode==="paused"} change={switchTo} play={execute} close={close}/>;
  return <section className={css.battle} aria-label="Tactical battle">
    <div className={css.ribbon}><h2>{game.worlds[at].name} orbit</h2><span>Round {c.round-Number(!!c.result)}</span>
      {!c.result && <div className={css.mode}>
        <button type="button" onClick={()=>switchTo("playing")}>Watch battle</button>
        <button type="button" onClick={withdraw}>Retreat · {duel?"1 turn":"−1 trust"}</button>
      </div>}
    </div>
    <div className={css.theatre}>
      <div>
        <div className={css.ribbon}>
          <strong>{f.lead.name} · {c.hp}/{f.hp}</strong><span>{duel??"Rival hull"} · {c.enemy}/{f.enemy}</span>
        </div>
        <fieldset className={css.sector} aria-label="Fleet positions">
          {cells.map(i=>{
            const hero=i===c.pilot, foe=i===c.foe;
            const movable=near.includes(i) && !c.result;
            const label=hero ? "Your fleet" : foe ? "Rival" : f.rocks.includes(i) ? "Asteroid" : "";
            const contents=hero || foe ? <div key={i} className={css.unit} data-foe={foe}>
              <div style={{transform:"rotate("+((hero ? c.shield : c.guard)*90)+"deg)"}}/>
              <div><Vessel civ={hero ? game.civ : game.worlds[at].owner}
                hull={hero ? f.lead.hull : f.power>=6 ? "Cruiser" : "Frigate"} paint={hero ? f.lead.paint : ""}/></div>
            </div> : label ? <svg key={i} viewBox="0 0 40 40" aria-hidden="true">
              <path fill="#536383" d="M4 14L18 5L31 10L35 25L23 36L7 29Z"/>
              <path fill="#b7b4bd" d="M4 14L18 5L31 10L21 12L14 21L7 29Z"/>
              <path fill="#283858" d="M21 14L31 15L27 22L19 24Z M18 28L27 26L22 33Z"/>
            </svg> : null;
            return movable ? <button type="button" key={i+1} onClick={()=>execute(i)}
              aria-label={"Move to "+cellLabel(i)}>{cellLabel(i)}</button> :
              label ? <div key={i+1} role="img" aria-label={label+" "+cellLabel(i)}>{contents}</div> : <div key={i+1}/>;
          })}
          {animate && typeof last==="string" && last!=="auto" && last!=="round" &&
            <Volley key={"shot"+moves.length} from={previous.pilot} to={previous.foe} arm={last}/>}
          {animate && last!=="auto" && last!=="round" && c.hp<previous.hp &&
            <Volley key={"return"+moves.length} enemy from={previous.foe} to={c.pilot} arm={previous.round%3===0?"Missile":"Laser"}/>}
        </fieldset>
        <output className={css.log}>{c.log}</output>
        {!storage && <p>Battle unavailable after reload. Storage is full or blocked.</p>}
      </div>
      {c.result ? <div className={css.report}>
        <h2 tabIndex={-1} ref={report}>{c.result==="win" ? "Orbit secured" : "Formation broken"}</h2>
        <p>{c.result==="win" ? (duel?duel+" repelled.":"The rival fleet has withdrawn. Claim this colony.") : "Your surviving crews fall back. You "+price+"."}
          {!!wear&&" Hull wear "+wear+" · Collect income to repair."}</p>
        <button type="button" className={css.primary} onClick={()=>close(c.result ?? "loss")}>Return to map · 1 turn</button>
      </div> : <div className={css.controls}>
        <p>{f.rules===2 ? doctrines[game.worlds[at].owner]+" · " : ""}Range {distance(c.pilot,c.foe)} · Guard {headings[c.guard]}</p>
        <div className={css.salvo} ref={controls}>
          {arms.map((arm,i)=>{
            const {damage,reason}=shot(c,f,arm);
            return <button type="button" key={arm} aria-keyshortcuts={String(i+1)} disabled={!!reason} onClick={()=>execute(arm)}>
              <b>{arm}{arm==="Missile" && " ×"+c.missiles}</b><span>{reason || damage+" damage"}</span>
            </button>;
          })}
        </div>
        <fieldset>
          <legend>Shield · Threat from {headings[bearing(c.pilot,c.foe)]}</legend>
          <div className={css.compass}>
            {headings.map((dir,i)=><button type="button" key={dir} aria-pressed={c.shield===i} onClick={()=>execute(-i-1)}>{dir}</button>)}
          </div>
        </fieldset>
        <div className={css.options} style={duel?{gridTemplateColumns:"1fr"}:undefined}>
          <button type="button" onClick={()=>execute("auto")}>Auto-resolve</button>
          {!duel&&<button type="button" disabled={!ready} onClick={()=>close("peace")}>Negotiate<br/>{ready ? "+1 trust" : "Need 0 trust"}</button>}
          {!duel&&<button type="button" onClick={()=>close("surrender")}>Surrender<br/>−{Math.min(4,game.alloy)} alloy</button>}
        </div>
        <p>1 turn · {duel?"Repel the threat":"Win at −3 trust"} · On defeat, {price}.</p>
        <details className={css.help}>
          <summary>Battle tactics</summary>
          <p>Use 1, 2 or 3 to fire. Arrow keys rotate shields.</p>
          <p>Turn shields for free. Lasers reach {f.range} squares, missiles reach 6. Fighters bypass shields and cover at any range. Enemy missiles fire every third round.</p>
          {f.rules===2 && <p>{[
            "Defenders hold position and fire along clear lanes. Use cover to draw them out.",
            "Flanking wings circle around your shields. Face the new threat before their missile salvo.",
            "Interceptors charge before firing. Retreat behind rocks or turn your shields toward them.",
            "Shield formations repair one hull behind cover. Move for a clear shot to break their screen."
          ][game.worlds[at].owner]}</p>}
        </details>
      </div>}
    </div>
  </section>;
}
