import {useState} from "react";
import {Replay} from "./Chart";
import {Ambassador,Landscape,Vessel} from "./Art";
import {awards,civilizations,colors,daily,type File,type Report} from "./records";
import type {Game} from "./model";
import s from "./beyond.module.css";

export const paints=["#ffc075","#acd5ff","#ffa6bc","#be9cff","#ffecb0","#92ff8b"];
export function Share({game}:{game:Report}){
  const [result,set]=useState("");
  return <>
    <button type="button" onClick={async()=>{
      const url=new URL("/beyond",location.origin);
      url.search=new URLSearchParams({mode:game.mode,seed:game.seed,civ:String(game.civ),goal:game.voyage?.goal??"Classic",orri:game.voyage?.charter?"1":"0"}).toString();
      try {await navigator.clipboard.writeText(url.href);set("Copied starting galaxy link");}
      catch {set(url.href);}
    }}>Copy starting galaxy</button>
    <output>{result}</output>
  </>;
}

export function Log({game:g}:{game:Game}){
  return <div className={s.log}>
    <h2>Flight log · {g.seed}</h2>
    <p>Double-tap open space or hold Shift to boost. Scan with Q. Hold or right-click a star to preview it. On a standard controller use the left stick to steer, RT to boost, X to scan, Y for the next star, A to approach and B to cancel.</p>
    <p>In battle press P to pause, V for speed or C for command. Use 1–3 for weapons and arrows to turn shields.</p>
    <p>Drag or use WASD or the arrow keys to fly. Hold B to boost. Pinch or use + and − to zoom. Flying and visiting known planets are free.</p>
    <p>Steer into cargo, ruins, distress signals and wrecks to recover them for free. Each site scores once. Press F to fly to the nearest find. Use a violet gate to jump across the galaxy. Approach a patrol to make contact or fly into the orbital shipyard to refit.</p>
    <p>Tap a signal or press E to approach the nearest target. Scouting costs one turn on arrival. Steer away or press Esc to cancel. In orbit, press E to see the surface or Esc to fly out.</p>
    <p>Choose Chart to plan orders. Each order costs one turn. Answering transmissions is free.</p>
    <p>Each charted system earns 1 point. Add 5 per colony, 4 per technology and 8 per alliance. Sign treaties at 3 trust. {g.voyage?"Watch Signals for incoming fleets and respond before they arrive.":"Hostile rivals can seize undefended colonies every sixth turn."}</p>
    <p>Alloy builds ships and colonies. Data buys research and trust. Each turn pays income from the start of the turn. Population adds alloy at 4 and data at 6.</p>
    <Share game={g}/>
    <h3>Latest signals</h3>
    <ol>{g.log.map((line,i)=><li key={line+String(i)}>{line}</li>).reverse()}</ol>
  </div>;
}
export function ReportView({report:r}:{report:Report}){
  return <section className={s.report}>
    <small>{r.mode} · {r.seed} · {r.won?"Victory":"Time expired"}</small>
    <h2>{r.ending}</h2>
    {r.mode==="The Silence"&&<p>{!r.won?"A final carrier wave reaches the edge of the galaxy. Then even Sol falls silent.":r.ending.includes("gate")?"The last tug slips through as the gate collapses. On the far side, the children name a new sun.":r.ending.includes("relit")?"The fleets broadcast in unison. One by one, the missing stars answer.":"Your fleet breaks the relay at the heart of the shadow. For the first time in years, the night sky over Sol is full."}</p>}
    <p>{r.voyage?.charter?(r.civ===0?"Orri flotilla":"Ashborn League"):civilizations[r.civ][0]} · {r.score} points in {r.turn} turns · {r.worlds.filter(w=>w.owner===r.civ).length} colonies</p>
    {r.voyage&&<p>{r.voyage.goal} · {r.voyage.weather} · {r.voyage.artifacts.length} artifacts{r.voyage.lost.length>0?" · "+r.voyage.lost.length+" stars lost":""}</p>}
    <Replay report={r}/>
    <Share game={r}/>
  </section>;
}
const pages=["History","Atlas","Medals","Museum"];
export function Archive({archive:a}:{archive:File["archive"]}){
  const [tab,set]=useState(0);
  const [index,select]=useState<number|null>(null);
  const best=a.reports.filter(r=>r.mode==="Daily"&&r.seed===daily()).sort((x,y)=>y.score-x.score||x.turn-y.turn)[0];
  return <section className={s.archive}>
    <h2>Captain’s records</h2>
    <p>Saved in this browser · {Math.floor(a.seconds/60)} minutes played</p>
    <div className={s.tabs}>{pages.map((name,i)=><button type="button" key={name} aria-pressed={tab===i} onClick={()=>{set(i);select(null);}}>{name}</button>)}</div>
    {tab===0 && (index!==null ? <>
      <button type="button" onClick={()=>select(null)}>← All campaigns</button><ReportView report={a.reports[index]}/>
    </>:<>
      <h3>Daily Galaxy · {daily()} UTC</h3>
      <p>{best?"Today’s best · "+best.score+" points in "+best.turn+" turns":"Play today’s shared galaxy to set a personal score."}</p>
      <div className={s.codex}>
        {civilizations.map(([name],i)=>{
          const stats=a.totals[i];
          return <div key={name}><Ambassador civ={i}/><b>{name}</b><p>{stats.wins} wins · Best {stats.best}</p></div>;
        })}
      </div>
      <h3>Campaign replays</h3>
      {!a.reports.length && <p>Finish a campaign to replay its changing borders.</p>}
      {a.reports.map((r,i)=><button type="button" key={r.seed+String(i)} className={s.order} onClick={()=>select(i)}>
        {r.mode} · {r.seed}<small>{r.won?"Won":"Lost"} · {r.score} pts · Replay →</small></button>)}
      <p>Replays cover your last 24 campaigns. Civilization records keep all results.</p>
    </>)}
    {tab===1 && <>
      <h3>Known civilizations · {a.species.length} / 4</h3>
      <div className={s.codex}>{a.species.map(i=><div key={i}><Ambassador civ={i}/><b style={{color:colors[i]}}>{civilizations[i][0]}</b><p>{civilizations[i][3]}</p></div>)}</div>
      <h3>Ship classes</h3>
      <div className={s.codex}>{a.designs.map(hull=><div key={hull}><Vessel civ={0} hull={hull}/><b>{hull}</b><p>{hull==="Scout"?"Fast survey vessel":hull==="Cruiser"?"Heavy capital ship":"Armored escort"}</p></div>)}</div>
      <h3>Worlds · Latest survey</h3>
      <div className={s.codex}>{a.worlds.map(w=><div key={w.name}>
        <Landscape kind={w.kind} civ={Math.max(w.owner,0)} population={w.population} terraformed={w.terraformed} building={false}/>
        <b>{w.name}</b><p>{w.feature} · {w.alloy} alloy · {w.data} data</p></div>)}</div>
      {!a.worlds.length && <p>Launch an expedition to start charting.</p>}
    </>}
    {tab===3&&<>
      <h3>Captain’s profile</h3>
      <p>{a.totals.reduce((n,t)=>n+t.wins,0)} victories · {a.worlds.length} worlds · {a.designs.length} hulls</p>
      <p>{a.totals.some(t=>t.wins)?"Unlocked · Corsair, Orri and Ashborn":"Win a campaign to unlock the Corsair, Orri and Ashborn."}</p>
      <h3>Artifacts</h3>
      {a.museum?.length?a.museum.map(item=><p key={item}>◆ {item}</p>):<p>Rescue the Ibis or cross a gate to bring home an artifact.</p>}
      <h3>In memoriam</h3>
      {a.memorial?.length?a.memorial.map(name=><p key={name}>{name}</p>):<p>No ships lost.</p>}
    </>}
    {tab===2 && <>
      <h3>{a.badges.length} / 6 medals</h3><p>Each medal unlocks a new hull color at the shipyard.</p>
      {awards.map(([name,how],i)=><div className={s.award} key={name}>{a.badges.includes(name)?
        <><b style={{color:paints[i]}}>◆ {name}</b><p>{how}</p></>:<p>◇ Hidden medal · {how}</p>}</div>)}
    </>}
  </section>;
}
