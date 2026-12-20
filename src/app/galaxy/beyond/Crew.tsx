import {useState} from "react";
import {Vessel} from "./Art";
import {Pixels,accents,deep,mid} from "./Pixels";
import {captains,captainName,crewError,rank,relics} from "./crew.ts";
import type {Game,Move,Ship} from "./model";
import css from "./fleet.module.css";

function Officer({i}:{i:number}){
  const p=new Pixels(32,32), ink="#070c1e",lit=accents[i],shade=deep[i],suit=mid[i],glint="#fff4d5";
  p.poly(ink,0,32,3,24,13,20,20,20,29,24,32,32);
  p.poly(shade,1,32,4,25,15,22,29,25,31,32);
  p.rect(suit,5,25,22,3);p.rect(ink,9,21,14,6);
  p.rect(lit,5,25,4);p.rect(lit,23,25,4);
  p.oval(ink,16,14,11,12);
  if(i===0){
    p.oval("#88445c",16,15,8,10);
    p.oval("#dd835a",17,14,7,9);
    p.poly("#ffc68a",11,15,18,9,20,17,19,19,15,20);
    p.oval("#432840",15,8,9,6);p.oval("#a33c47",12,5,6,4);
    p.poly("#f8aa56",6,5,10,1,16,2,13,4);
    p.rect(ink,11,14,13,3);p.rect(lit,13,15,10);
    p.rect(glint,20,15,2);p.rect("#81444a",16,20,4);
    p.rect(suit,6,12,3,7);p.rect(glint,6,13,2,3);
  }else if(i===1){
    p.poly(suit,1,3,10,7,16,3,22,7,31,3,25,16,16,25,7,16);
    p.poly("#82acfa",4,6,16,10,28,6,22,17,16,22,10,17);
    p.poly(lit,16,1,21,7,16,11,11,7);
    p.poly(ink,7,11,16,15,25,11,21,18,16,17,11,18);
    p.rect(lit,10,14,3,2);p.rect(lit,19,14,3,2);
    p.rect(ink,15,19,2);
  }else if(i===2){
    p.poly(suit,4,4,11,10,16,2,21,10,28,4,24,19,16,24,8,19);
    p.poly(lit,8,11,14,11,16,6,18,11,24,11,18,14,13,14);
    p.rect(ink,9,14,14,2);
    p.rect("#ffdd6c",11,14,3);p.rect("#ffdd6c",18,14,3);
    p.poly(glint,7,15,12,20,12,22,9,20);
    p.poly(glint,25,15,20,20,20,22,23,20);
    p.rect(shade,14,18,4,5);
  }else{
    p.oval(suit,16,17,8,7);
    p.oval("#ef80ae",16,10,12,8);
    p.oval(lit,18,7,7,4);
    p.oval(ink,16,14,13,3);p.oval("#70558f",16,13,13,2);
    for(const x of [5,10,15,20,25]){
      p.rect("#ae87cf",x,15,1,4);
      p.rect("#98ffde",x,17,2,2);
    }
  }
  p.rect(lit,14,28,4);p.rect(lit,15,30,2);
  return <svg viewBox="0 0 32 32" shapeRendering="crispEdges" aria-hidden="true">{p.paths()}</svg>;
}

export function Crew({game:g,act,refit}:{game:Game;act:(m:Move)=>void;refit:(s:Ship)=>void}){
  const [index,select]=useState(0);
  const ship=g.ships[index];
  const [pick,choose]=useState(()=>captains.findIndex((_,i)=>!g.ships.some(s=>s.captain===i)));
  const order={type:"crew",captain:pick,id:ship.id} as const;
  const captain=captainName(ship), error=crewError(g,order);
  const artifact=relics.find(r=>r.name===ship.relic);
  const damaged=g.ships.some(s=>s.damage);
  return <div className={css.columns+" "+css.crew}>
    <div>
      <label className={css.row}>Vessel
        <select value={index} onChange={e=>select(Number(e.target.value))}>
          {g.ships.map((s,i)=><option key={s.id} value={i}>{s.name} · {i===0?"Flagship":s.hull}{s.damage?" · −"+s.damage+" hull":""}</option>)}
        </select>
      </label>
      <div className={css.bay}>
        <div><Vessel civ={g.civ} paint={ship.paint} hull={ship.hull}/></div>
        <span>{captain?"Capt. "+captain:"No captain"} · {ship.name}</span>
      </div>
      <div className={css.ribbon}>
        {rank(ship)} · {ship.xp??0} XP
        <div className={css.meter} aria-hidden="true">
          {[1,2,3,4,5].map(level=><i key={level} data-on={level<=(ship.xp??0)}/>)}
        </div>
        <span>{ship.damage?"−"+ship.damage+" hull":"Intact"}</span>
      </div>
      {artifact&&<strong className={css.relic}>{artifact.name} · {artifact.skill}</strong>}
      <p>Earn 2 XP per win or 1 per defeat. Fleet perks at 2 XP (+1 hull) and 5 XP (+1 missile).</p>
      <div className={css.maintenance}>
        <button type="button" onClick={()=>refit(ship)}>Customize {ship.name}</button>
        {damaged&&<button type="button" onClick={()=>act({type:"wait"})}>Repair 2 per ship · Collect income · 1 turn</button>}
      </div>
    </div>
    <div className={css.form}>
      <h3>Recruit a captain</h3>
      <div className={css.roster}>
        {captains.map((officer,i)=>{
          const aboard=g.ships.find(s=>s.captain===i);
          return <button key={officer.name} type="button" disabled={!!aboard} onClick={()=>choose(i)} aria-pressed={pick===i}>
            <Officer i={i}/>
            <span>{officer.name}<small>{officer.skill}</small><small>{officer.risk}</small>
              {aboard&&<b>Aboard {aboard.name}</b>}
            </span>
          </button>;
        })}
      </div>
      {(pick<0||captain)&&<p aria-live="polite">{pick<0?"All captains are serving.":"Relieve "+captain+" and give "+captains[pick].name+" command of "+ship.name+"."}</p>}
      {pick>=0&&<button type="button" className={css.primary} disabled={!!error} onClick={()=>act(order)}>
        {error||"Recruit "+captains[pick].name+" · 3 alloy · 1 turn"}
      </button>}
    </div>
  </div>;
}
