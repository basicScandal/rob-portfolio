import {Envoy} from "../Envoy";
import {Device} from "./Device";
import {useState} from "react";
import {ArrowRight,Shuffle} from "lucide-react";
import {Ambassador,Landscape,Vessel} from "./Art";
import {cleanSeed,daily,randomSeed,modes,colors,civilizations} from "./records";
import {goals,forecast,effect,week,weeklyGoal} from "./voyage";
import type {Game,Mode,Goal} from "./model";
import s from "./beyond.module.css";

const mission:Record<Goal,string>={
  Classic:"",Explorer:"Chart every system and collect ancient ruins or the Star key.",
  Scientist:"Learn six technologies and spend 10 data to ignite a sun in Signals.",
  Industrialist:"Grow five colonies to population three.",Diplomat:"Ally with all three rivals.",
  Conqueror:"Capture all three rival capitals.",Survivor:"Survive The Silence.",
};
const brief={
  "The Silence":["16 systems · 18 turns","Stars are going dark. Prepare an alliance, build a fleet or chart a wormhole. Act in Signals from turn 12."],
  Weekly:["16 systems · 22 turns","A new objective every Monday."],
  Frontier:["16 systems · 24 turns","Found colonies and make allies. Reach 54 points or ally with all three rivals."],
  Dominion:["24 systems · 42 turns","Control the sector. Build a fleet, defend your colonies and reach 95 points."],
  Daily:["12 systems · 14 turns","One shared galaxy every UTC day. Reach 36 points or ally with all three rivals."],
  Sandbox:["24 systems · Unlimited","Fly without a deadline. Look for fleet signals to meet rivals and watch battles."],
};
export type Launch={civ:number;mode:Mode;seed:string;goal?:Goal;charter?:boolean};
export function Departure({last,initial,launch,resume,ready,orri,veteran}:{
  veteran:boolean;last:Game|null;initial:Launch;launch:(setup:Launch)=>void;resume:()=>void;ready:boolean;orri:boolean;
}) {
  const [civ,setCiv]=useState(initial.civ);
  const [mode,setMode]=useState(initial.mode);
  const [seed,change]=useState(initial.seed);
  const [date,pickDate]=useState(initial.mode==="Daily"||initial.mode==="Weekly"?initial.seed:"");
  const [goal,select]=useState<Goal>(initial.goal??"Classic");
  const [orriFleet,join]=useState(!!initial.charter);
  const shared=mode==="Daily"||mode==="Weekly";
  const code=shared?(date||(mode==="Weekly"?week():daily())):seed;
  const charter=veteran&&orriFleet&&!shared&&(civ===0||civ===2);
  const custom=mode==="Frontier"||mode==="Dominion";
  const path=mode==="Weekly"?weeklyGoal(code):custom?goal:"Classic";
  const [warning,warn]=useState(false);
  const [title,,trait,bonus]=civilizations[civ];
  return <div className={s.lobby}>
    <section>
      <div className={s.kicker}>First Light &nbsp; / &nbsp; Chapter IV</div>
      <h2>Beyond the Beacon</h2>
      <p>{orri?"The Orri unfurl a star chart. Your entire voyage fits in one corner. Three voices break the silence.":mode==="The Silence"?"A rescue ship is calling from the edge of the map. Behind it, the stars are going out.":"Three empires listen on the other side of Beacon. Who speaks for yours?"}</p>
      <div className={s.panorama}>
        <Landscape kind={[0,1,2,3][civ]} civ={civ} population={6} terraformed={false} building={false}/>
        <div><Vessel civ={civ} hull={civ===2?"Frigate":"Scout"} paint={charter?(civ===0?"#e3afff":"#ff674a"):""}/></div>
      </div>
      <fieldset className={s.lineup}>
        <legend>Choose your civilization</legend>
        {civilizations.map((entry,i)=><button key={entry[0]} type="button" aria-pressed={!charter&&i===civ} aria-label={entry[0]}
          style={{borderColor:i===civ?colors[i]:undefined}} onClick={()=>{setCiv(i);join(false);warn(false);}}>
          <Ambassador civ={i}/><span>{entry[1]}</span>
        </button>)}
        {veteran&&!shared&&<>
          <button type="button" aria-pressed={charter&&civ===0} onClick={()=>{join(true);setCiv(0);warn(false);}}><Envoy/><span>Orri</span></button>
          <button type="button" aria-pressed={charter&&civ===2} onClick={()=>{join(true);setCiv(2);warn(false);}}><Vessel civ={2} hull="Corsair" paint="#ff674a"/><span>Ashborn</span></button>
        </>}
      </fieldset>
      <div aria-live="polite" className={s.perk}>
        <h3 style={{color:colors[civ]}}>{charter?(civ===0?"Orri flotilla":"Ashborn League"):title} <small>{trait}</small></h3>
        <p>{charter?(civ===0?"Begin with the Glasswing, +4 data and −3 alloy.":"Begin with a veteran frigate, +2 alloy and −2 data."):bonus}</p>
        {!veteran&&<small>Win a campaign to unlock Orri, Ashborn and the Corsair.</small>}
      </div>
    </section>
    <section className={s.setup}>
      {last && <button type="button" className={s.resume} onClick={resume}>
        <span>{last.ending?"View report":"Resume"} · {last.mode}</span><small>Turn {last.turn} ↗</small>
      </button>}
      <fieldset className={s.programs}><legend>Campaign</legend>
        {modes.map(option=><button key={option} type="button" aria-pressed={option===mode} onClick={()=>{pickDate("");setMode(option);warn(false);}}>
          <span>{option==="Daily"?"Daily Galaxy":option}</span><small>{brief[option][0]}</small>
        </button>)}
      </fieldset>
      {custom&&<label className={s.choose}>Victory <select value={goal} onChange={e=>select(e.target.value as Goal)}>{goals.map(name=><option key={name}>{name}</option>)}</select></label>}
      <p aria-live="polite">{path==="Classic"?brief[mode][1]:path+" · "+mission[path]}</p>
      <div className={s.seed}>
        <label htmlFor="sector-seed">Galaxy seed</label>
        <input id="sector-seed" autoComplete="off" spellCheck={false} maxLength={24} placeholder="Random" readOnly={shared}
          value={code} onChange={e=>{change(cleanSeed(e.target.value));warn(false);}}/>
        {!shared && <button type="button" aria-label="Randomize seed" onClick={()=>{change(randomSeed());warn(false);}}><Shuffle size={17}/></button>}
      </div>
      {code&&<small>{forecast(code)} · {effect(forecast(code))}</small>}
      {warning && <p role="alert">Starting replaces your current {last?.mode} game on this browser. Your rescue and records stay saved.</p>}
      <button type="button" disabled={!ready} className={s.primary} onClick={()=>{
        if (last && !last.ending && !warning) return warn(true);
        launch({civ,mode,seed:code||randomSeed(),goal:path,charter});
      }}>{warning?"Replace game and launch":"Launch expedition"}<ArrowRight size={18}/></button>
      {warning && <button type="button" onClick={()=>warn(false)}>Cancel</button>}
      <Device/>
      <a href="/galaxy">First Light · Play the nine-turn rescue ↗</a>
    </section>
  </div>;
}
