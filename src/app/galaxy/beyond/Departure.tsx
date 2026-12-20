import {useState} from "react";
import {ArrowRight,Shuffle} from "lucide-react";
import {Ambassador,Landscape,Vessel} from "./Art";
import {cleanSeed,daily,randomSeed,modes,colors,civilizations} from "./records";
import type {Game,Mode} from "./model";
import s from "./beyond.module.css";

const brief={
  Frontier:["16 systems · 24 turns","Found colonies and make allies. Reach 54 points or ally with all three rivals."],
  Dominion:["24 systems · 42 turns","Control the sector. Build a fleet, defend your colonies and reach 95 points."],
  Daily:["12 systems · 14 turns","One shared galaxy every UTC day. Reach 36 points or ally with all three rivals."],
  Sandbox:["24 systems · Unlimited","Fly without a deadline. Look for fleet signals to meet rivals and watch battles."],
};
export type Launch={civ:number;mode:Mode;seed:string};
export function Departure({last,initial,launch,resume,ready,orri}:{
  last:Game|null;initial:Launch;launch:(setup:Launch)=>void;resume:()=>void;ready:boolean;orri:boolean;
}) {
  const [civ,setCiv]=useState(initial.civ);
  const [mode,setMode]=useState(initial.mode);
  const [seed,change]=useState(initial.seed);
  const [date,pickDate]=useState(initial.mode==="Daily"?initial.seed:"");
  const [warning,warn]=useState(false);
  const [title,,trait,bonus]=civilizations[civ];
  return <div className={s.lobby}>
    <section>
      <div className={s.kicker}>First Light &nbsp; / &nbsp; Chapter IV</div>
      <h2>Beyond the Beacon</h2>
      <p>{orri?"The Orri unfurl a star chart. Your entire voyage fits in one corner. Three voices break the silence.":"Three empires listen on the other side of Beacon. Who speaks for yours?"}</p>
      <div className={s.panorama}>
        <Landscape kind={[0,1,2,3][civ]} civ={civ} population={6} terraformed={false} building={false}/>
        <div><Vessel civ={civ} hull={civ===2?"Frigate":"Scout"} paint=""/></div>
      </div>
      <fieldset className={s.lineup}>
        <legend>Choose your civilization</legend>
        {civilizations.map((entry,i)=><button key={entry[0]} type="button" aria-pressed={i===civ} aria-label={entry[0]}
          style={{borderColor:i===civ?colors[i]:undefined}} onClick={()=>{setCiv(i);warn(false);}}>
          <Ambassador civ={i}/><span>{entry[1]}</span>
        </button>)}
      </fieldset>
      <div aria-live="polite" className={s.perk}>
        <h3 style={{color:colors[civ]}}>{title} <small>{trait}</small></h3>
        <p>{bonus}</p>
      </div>
    </section>
    <section className={s.setup}>
      {last && <button type="button" className={s.resume} onClick={resume}>
        <span>{last.ending?"View report":"Resume"} · {last.mode}</span><small>Turn {last.turn} ↗</small>
      </button>}
      <fieldset><legend>Campaign</legend>
        {modes.map(option=><button key={option} type="button" aria-pressed={option===mode} onClick={()=>{pickDate("");setMode(option);warn(false);}}>
          <span>{option==="Daily"?"Daily Galaxy":option}</span><small>{brief[option][0]}</small>
        </button>)}
      </fieldset>
      <p aria-live="polite">{brief[mode][1]}</p>
      <div className={s.seed}>
        <label htmlFor="sector-seed">Galaxy seed</label>
        <input id="sector-seed" autoComplete="off" spellCheck={false} maxLength={24} placeholder="Random" readOnly={mode==="Daily"}
          value={mode==="Daily"?(date||daily()):seed} onChange={e=>{change(cleanSeed(e.target.value));warn(false);}}/>
        {mode!=="Daily" && <button type="button" aria-label="Randomize seed" onClick={()=>{change(randomSeed());warn(false);}}><Shuffle size={17}/></button>}
      </div>
      {warning && <p role="alert">Starting replaces your current {last?.mode} game on this browser. Your rescue and records stay saved.</p>}
      <button type="button" disabled={!ready} className={s.primary} onClick={()=>{
        if (last && !last.ending && !warning) return warn(true);
        launch({civ,mode,seed:mode==="Daily"?(date||daily()):seed||randomSeed()});
      }}>{warning?"Replace game and launch":"Launch expedition"}<ArrowRight size={18}/></button>
      {warning && <button type="button" onClick={()=>warn(false)}>Cancel</button>}
      <a href="/galaxy">First Light · Play the nine-turn rescue ↗</a>
    </section>
  </div>;
}
