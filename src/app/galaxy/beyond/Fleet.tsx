"use client";

import {useEffect, useRef, useState} from "react";
import {Crew} from "./Crew.tsx";
import {Vessel} from "./Art";
import {buildMove, buildError, designOK, fleetPower, locked, parts, spec, starter, systems} from "./fleet.ts";
import type {Blueprint, Game, Move} from "./model";
import css from "./fleet.module.css";

export {Battle} from "./Battle";

const slot = "theoradical.beyond.designs.v1";
const notes:Record<string,string>={
  Scout:"Light chassis", Frigate:"Reinforced hull", Cruiser:"Heavy chassis", Corsair:"Frigate with +1 missile and −1 hull",
  Laser:"Standard battery", "Plasma Lance":"+2 damage, +1 range",
  "Missile rack":"+2 missiles", "Fighter bay":"+3 fighter damage",
  Arc:"Blocks 1 damage", Phase:"Blocks 3 damage",
  Impulse:"1 square per turn", "Ion Drive":"2 squares per turn",
  None:"Standard hull", Prototype:"+1 power, −3 hull", "Living hull":"Repairs 1 after heavy hits",
};

function pattern(d:Blueprint):Blueprint {
  const {hull,weapon,shield,engine,special,name,paint}=d;
  return {hull,weapon,shield,engine,special,name,paint};
}

export function Shipyard({game,act,paints}:{game:Game;act:(move:Move)=>void;paints:string[]}) {
  const [crew,showCrew]=useState(false);
  const [draft,setDraft]=useState<Blueprint>(()=>({...pattern(starter(0)),name:"Nightfall"}));
  const [replace,setReplace]=useState<number>();
  const [designs,setDesigns]=useState<Blueprint[]>([]);
  const [message,setMessage]=useState("");
  const [overwrite,setOverwrite]=useState(false);
  const guard=useRef<Game|null>(null);
  useEffect(()=>{
    try {
      const all=JSON.parse(localStorage.getItem(slot) ?? "[]");
      if (Array.isArray(all)) setDesigns(all.filter(designOK));
    } catch { setMessage("Saved designs unavailable."); }
  },[]);
  function edit(next:Blueprint) {
    setDraft(next);
    setOverwrite(false);
    setMessage("");
  }
  function save() {
    const existing=designs.some(item=>item.name===draft.name.trim());
    if (existing && !overwrite) { setOverwrite(true); return; }
    const design={...draft,name:draft.name.trim()};
    const next=[design,...designs.filter(item=>item.name!==design.name)];
    setDesigns(next);
    setOverwrite(false);
    try { localStorage.setItem(slot,JSON.stringify(next)); setMessage(design.name+" saved on this device."); }
    catch { setMessage("Storage unavailable. Design only available until you leave this screen."); }
  }
  const order=buildMove(game,draft,replace);
  const error=buildError(game,order);
  const {load,capacity,power}=spec(draft);
  const ship=game.ships.find(s=>s.id===replace);
  const projected=fleetPower(game)+power-(ship?.power ?? 0);
  return <section className={css.yard} aria-label="Shipyard">
    <div className={css.ribbon}>
      <h2>Shipyard</h2>
      <span>{game.ships.length} in service · {game.alloy} alloy</span>
    </div>
    <div className={css.sections}>
      <button type="button" aria-pressed={!crew} onClick={()=>showCrew(false)}>Build &amp; refit</button>
      <button type="button" aria-pressed={crew} onClick={()=>showCrew(true)}>Captains &amp; crew{game.ships.some(v=>v.damage)?" · Repairs":""}</button>
    </div>
    {crew?<Crew game={game} act={act} refit={vessel=>{
      setReplace(vessel.id);
      edit(pattern(vessel));
      showCrew(false);
    }}/>:<div className={css.columns}>
      <div>
        <label className={css.row}>Order
          <select value={replace ?? ""} onChange={e=>{
            const vessel=game.ships.find(s=>String(s.id)===e.target.value);
            setReplace(vessel?.id);
            edit(vessel ? pattern(vessel) : {...draft,name:"Nightfall"});
          }}>
            <option value="">Build new ship</option>
            {game.ships.map(s=><option key={s.id} value={s.id}>Retrofit {s.name} · {s===game.ships[0]?"Flagship":s.hull} · {s.power} power</option>)}
          </select>
        </label>
        <div className={css.bay}>
          <div><Vessel hull={draft.hull} civ={game.civ} paint={draft.paint}/></div>
          <span>{draft.name} · {draft.hull}</span>
        </div>
        <div className={css.ribbon}>
          <span>Reactor · {load} / {capacity}</span>
          <div className={css.meter} data-error={load>capacity}>
            {Array.from({length:capacity},(_,i)=>i+1).map(level=><i key={level} data-on={level<=load}/>)}
          </div>
        </div>
        <div className={css.ribbon}><span>Fleet power</span><b>{fleetPower(game)} → {projected}</b></div>
        <p>{ship?"Refitting repairs this ship and keeps its captain, XP and rare weapon. Half the old hull’s cost goes toward the new one.":"Choose Retrofit to rename and customize your flagship. Each upgrade applies once per fleet."}</p>
        {designs.length>0 && <label className={css.row}>Load design
          <select value="" onChange={e=>{
            const choice=designs.find(d=>d.name===e.target.value);
            if(choice) edit({...choice,paint:paints.includes(choice.paint) ? choice.paint : ""});
          }}>
            <option disabled value="">Choose blueprint</option>
            {designs.map(d=><option key={d.name}>{d.name}</option>)}
          </select>
        </label>}
      </div>
      <div className={css.form}>
        <label className={css.row}>Ship name<input maxLength={24} value={draft.name}
          onChange={e=>edit({...draft,name:e.target.value})} autoComplete="off"/></label>
        {systems.map(k=><label key={k} className={css.row}>{k[0].toUpperCase()+k.slice(1)}
          <select value={draft[k]} onChange={e=>edit({...draft,[k]:e.target.value})}>
            {parts[k].map(value=>{
              const need=locked(value,game.techs,game.unlocked);
              return <option key={value} disabled={!!need} value={value}>{value}{need ? " · Needs "+need : ""}</option>;
            })}
          </select>
          <small>{notes[draft[k]]}</small>
        </label>)}
        {!!paints.length && <fieldset className={css.swatches} aria-label="Hull paint">Paint
          {["",...paints.filter(Boolean)].map((paint,i)=><button type="button" key={paint}
            aria-label={i ? "Livery "+i : "Original paint"} aria-pressed={draft.paint===paint}
            onClick={()=>edit({...draft,paint})}>{i ? <i style={{backgroundColor:paint}}/> : "Base"}</button>)}
        </fieldset>}
        <output>{message}{error && <span>{error}</span>}</output>
        <div className={css.actions}>
          <button type="button" disabled={!designOK(draft)} onClick={save}>{overwrite ? "Replace saved design?" : "Save design"}</button>
          <button type="button" className={css.primary} disabled={!!error} onClick={()=>{
            if (guard.current===game) return;
            guard.current=game;
            act(order);
          }}>{replace ? "Retrofit" : "Build"} · {order.cost} alloy · 1 turn</button>
        </div>
      </div>
    </div>}
  </section>;
}
