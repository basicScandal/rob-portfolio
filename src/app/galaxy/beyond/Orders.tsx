import {useState} from "react";
import {Ambassador,Globe,Landscape,Vessel} from "./Art";
import {describe,income,objective,reason} from "./engine";
import {fleetPower} from "./fleet.ts";
import {colors,civilizations} from "./records";
import {Chart,spectrum} from "./Chart";
import type {Game,Move} from "./model";
import s from "./beyond.module.css";

export type Panel="Map"|"Research"|"Shipyard"|"Diplomacy"|"Log"|"Battle"|"Records"|"New game"|"Report"|"Signals";
type Cmd={game:Game;act:(m:Move)=>void};
const pages=["/","/about","/projects","/hackathons","/talks","/blog","/contact"];
const destinations=["Profile","About","Projects","Hackathons","Talks","Writing","Contact"];
function Order({game,act,move,title,primary}:Cmd&{move:Move;title:string;primary?:boolean}){
  const locked=reason(game,move);
  return <button type="button" disabled={!!locked} className={primary?s.primary:s.order} onClick={()=>act(move)}>
    {title}<small>{locked||describe(game,move)}</small>
  </button>;
}

export function Bridge({game:g,act,at,choose,open,intro,building,echo}:Cmd&{
  echo:string; at:number; choose:(i:number)=>void;open:(p:Panel)=>void;intro:boolean;building:boolean;
}) {
  const w=g.worlds[at],trading=g.rivals.find(r=>r.civ===w.owner), home=w.owner===g.civ;
  const hostile=trading && !trading.allied;
  const unexplored=g.worlds.findIndex(p=>!p.seen);
  const incomeNext=income(g);
  const e=g.event;
  const owned=g.worlds.filter(p=>p.owner===g.civ).length;
  return <>
    <div className={s.overview}>
      <div><h2>{g.mode==="Daily"?"Daily Galaxy":g.mode} <small>· {g.seed}</small></h2><p>{objective(g)}</p></div>
      <dl>{[
        ["Turn",g.turn,g.limit?"/ "+g.limit:""],["Score",g.score,g.target?"/ "+g.target:""],
        ["Alloy",g.alloy,"+"+incomeNext.alloy],["Data",g.data,"+"+incomeNext.data]
      ].map(([name,n,extra])=><div key={name}><dt>{name}</dt><dd>{n} <small>{extra}</small></dd></div>)}</dl>
    </div>
    <div className={s.bridge}>
      <section className={s.sector} aria-label="Star chart">
        <Chart game={g} at={at} dispatch={i=>act({type:"scout",at:i})} echo={echo} choose={e?undefined:choose} intro={intro}/>
        <div className={s.transmission}><span>COMMS</span><output>{g.turn===1?"Tap a star or drag your ship to scout · 1 turn. Arrows preview, Enter flies.":g.log.at(-1)}</output>{g.voyage&&!e&&<button type="button" onClick={()=>open("Signals")}>Signals</button>}<button type="button" aria-keyshortcuts="Shift+L" title="Shift + L" onClick={()=>open("Log")}>Log</button></div>
      </section>
      <aside className={s.console} aria-label="Orders">
        {e ? <>
          <div className={s.reception}>{e.civ!==undefined?<Ambassador civ={e.civ}/>:<Vessel civ={g.civ} hull="Cruiser"/>}</div>
          <div className={s.intel}>
            <small>Incoming transmission</small><h2>{e.title}</h2><p>{e.body}</p>
          </div>
          <div className={s.actions}>{e.choices.map((text,choice)=>
            <button key={text} type="button" onClick={()=>act({type:"answer",choice})}>{text}</button>)}
            <small>Reply to continue · No turn cost</small></div>
        </> : <>
          {w.seen ? <div className={s.scenery}>
            <Landscape kind={w.kind} civ={Math.max(0,w.owner)} population={w.population} terraformed={w.terraformed} building={home&&building}/>
          </div> : <div className={s.radar}><Vessel hull={g.ships[0].hull} civ={g.civ} paint={g.ships[0].paint}/></div>}
          <div className={s.intel} aria-live="polite">
            <small style={{color:w.seen?colors[w.owner]:undefined}}>{!w.seen?spectrum(w)[0]:w.owner<0?"Open to settlement":civilizations[w.owner][0]}</small>
            <h2>{w.seen?w.name:"Signal "+String.fromCharCode(65+at)}</h2>
            <p>{w.seen?w.feature+(w.population?" · Population "+w.population:""):"Scout to reveal resources, ruins and rival colonies."}</p>
            {w.seen && !trading && <p>{home?"Income":"If settled"} · +{w.alloy+Number(w.population>=4)} alloy · +{w.data+Number(w.population>=6)} data</p>}
            {w.seen && trading && <p>{trading.allied?"Allied":"Rival"} · {trading.power} power · {trading.trust} trust</p>}
          </div>
          <div className={s.actions}>
            {!w.seen?<Order primary game={g} act={act} move={{type:"scout",at}} title="Send scout"/>:
             home?<>
               {unexplored>=0 && <button type="button" className={s.primary} onClick={()=>choose(unexplored)}>Find a signal <small>Free →</small></button>}
               {!w.terraformed && (g.techs.includes("Terraforming")) && <Order game={g} act={act} move={{type:"terraform",at}} title="Terraform"/>}
             </>:trading?<>
               <button type="button" className={s.primary} onClick={()=>open("Diplomacy")}>Open channel <small>{civilizations[w.owner][1]} →</small></button>
               {hostile && <button type="button" className={s.order} onClick={()=>open("Battle")}>Engage fleet <small>1 turn · risk losses</small></button>}
             </>:<Order primary game={g} act={act} move={{type:"settle",at}} title="Found colony"/>}
            <Order game={g} act={act} move={{type:"wait"}} title="Collect income"/>
            {w.seen && at!==0 && pages[at] && <a href={pages[at]}>Visit {destinations[at]} ↗</a>}
          </div>
        </>}
      </aside>
    </div>
    <nav aria-label="Empire" className={s.dock}>
      <span>{owned} {owned===1?"colony":"colonies"} · {g.ships.length} {g.ships.length===1?"ship":"ships"} · {fleetPower(g)} power</span>
      {(["Research","Shipyard","Diplomacy"] as const).map(p=><button type="button" key={p} aria-label={p} aria-keyshortcuts={"Shift+"+p[0]} disabled={!!e} onClick={()=>open(p)}>{p} <kbd>⇧{p[0]}</kbd></button>)}
    </nav>
  </>;
}

export function Laboratory({game:g,act}:Cmd){
  return <>
    <h2>Research · {g.data} data</h2>
    <p>Research in order down each branch. Each discovery takes one turn.{g.civ===1?" The Veyari discover a second technology for free.":""}</p>
    <div className={s.tree}>{[...new Set(g.tree.map(t=>t.branch))].map(branch=>
      <section key={branch}><h3>{branch}</h3>{g.tree.filter(t=>t.branch===branch).map(t=>{
        const learned=g.techs.includes(t.name);
        const move={type:"research" as const,name:t.name};
        const lock=reason(g,move);
        return <button key={t.name} type="button" data-known={learned} disabled={learned||!!lock} onClick={()=>act(move)}>
          <strong>{t.name}</strong><span>{t.detail}</span><small>{learned?"✓ Discovered":lock||"Research · "+t.cost+" data"}</small>
        </button>;
      })}</section>
    )}</div>
  </>;
}

export function Embassy({game:g,act,at}:Cmd&{at:number}){
  const [civ,select]=useState(g.rivals.find(r=>g.worlds[at].seen&&r.civ===g.worlds[at].owner)?.civ??g.rivals[0].civ);
  const rival=g.rivals.find(r=>r.civ===civ)??g.rivals[0];
  const met=g.worlds.some(w=>w.seen&&w.owner===civ);
  return <><h2>Diplomacy</h2>
    <div className={s.tabs}>{g.rivals.map(r=><button key={r.civ} type="button" aria-pressed={civ===r.civ} onClick={()=>select(r.civ)}>{civilizations[r.civ][1]}</button>)}</div>
    <section className={s.audience}>
      <div className={s.portrait}><Globe kind={civ}/><Ambassador civ={civ}/></div>
      <div>
        <small style={{color:colors[civ]}}>{civilizations[civ][0]}{rival.allied?" · Allied":""}</small>
        <h2>{civilizations[civ][4]}</h2>
        <p>{met?"“"+rival.memory+"”":"Signal intercepted. Find a colony to start talks or provoke a reply to trace their location."}</p>
        {met && <p>{rival.trust} trust · {rival.power} power · {rival.research} research</p>}
        <p>Reserves · {g.alloy} alloy · {g.data} data</p>
        <div className={s.actions}>
          {met && <>
            <Order game={g} act={act} move={{type:"trade",civ}} title="Sell maps"/>
            <Order game={g} act={act} move={{type:"warn",civ}} title="Warn of solar flare"/>
            {!rival.allied && <Order game={g} act={act} move={{type:"ally",civ}} title="Sign alliance"/>}
          </>}
          {!rival.allied && <Order game={g} act={act} move={{type:"challenge",civ}} title="Challenge claim"/>}
          <small>One turn per order</small>
        </div>
      </div>
    </section>
  </>;
}
