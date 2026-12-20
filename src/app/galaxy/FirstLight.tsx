"use client";

import {Arrival,display,Fullscreen,Helm} from "./FlightDeck";
import Image from "next/image";
import { useEffect, useRef, useState, type ReactNode, type CSSProperties } from "react";
import { ArrowLeft, ArrowRight, BookOpen, ChevronRight, Orbit, X, Radio, Factory, FlaskConical, Undo2, Trophy } from "lucide-react";
import { cache, canTune, circuit, relayTiles, rotate, turnsUsed } from "./campaign";
import { begin, chapter, choices, endings, income, lanes, limit, recommend, recover, resolveTurn, saveKey, systems, worlds, type Flight, type Focus, type Order, type SystemId } from "./campaign";
import { Envoy } from "./Envoy";
import css from "./light.module.css";

// Only returning players need to wait for the saved orders. Keep the static
// map usable if the client bundle fails to load.
const checkSave = `try {
  const marker = document.currentScript;
  if (localStorage.getItem("${saveKey}")?.length > 2) {
    marker.dataset.resume = "";
    setTimeout(() => delete marker.dataset.resume, 2500);
  }
} catch {}`;

const names = ["", "The distant pulse", "A second home", "First contact"];
const pages = {home:"Profile",about:"About",projects:"Projects",hackathons:"Hackathon",talks:"Talks",writing:"Writing",contact:"Contact"};
const routesWon = ["shelter","escort","guide"] as const;
type Records = Partial<Record<typeof routesWon[number],number>>;
const recordsKey = "theoradical.first-light.bests";
const hrefs = {home:"/", about:"/about", projects:"/projects", hackathons:"/hackathons", talks:"/talks", writing:"/blog", contact:"/contact"};
const digits = (n: number) => String(n).padStart(2,"0");
const art = (id: SystemId) => "/first-light/" + id + ".png";
function status(g: Flight, id: SystemId) {
  if (id === "home") return "Capital";
  if (id === "contact") return chapter(g) < 3 ? "Out of range" : g.decoded ? "Connected" : "Incoming signal";
  if (g.colonies.includes(id)) return "Colony";
  return g.surveyed.includes(id) ? "Surveyed" : "Uncharted";
}

function instruction(g: Flight) {
  if (g.ending) return "The planets now link to Rob’s site.";
  if (turnsUsed(g) === limit - 1) return g.decoded ? "Last turn. Send a reply at Beacon or undo." : "Too late to reply. Undo to change course.";
  if (chapter(g) === 1) return `Scout two worlds to trace the pulse.  ${g.surveyed.length} / 2`;
  if (chapter(g) === 2) return g.metal < 6 ? "Produce more alloy to settle a world." : "Pick a surveyed world. Settle it for 6 alloy.";
  return g.decoded ? "Send a rescue plan at Beacon before turn 9 ends." : "Translate the signal at Beacon for 8 data.";
}

function Emblem() {
  return <svg aria-hidden="true" width="38" height="30" viewBox="0 0 38 30" fill="currentColor">
    <path d="M0 3h10l9 17 9-17h10L19 30z"/>
    <path d="m19 0 5 6-5 9-5-9zM1 12h4l8 12zM37 12h-4l-8 12z"/>
  </svg>;
}

function Chart({game, selected, choose, act}: {act:Act; game: Flight; selected: SystemId; choose: (id: SystemId) => void}) {
  const port = [...game.history].reverse().find(move => move.order !== "produce")?.target ?? "home";
  const pos = worlds[port];
  const last=game.history.at(-1);
  return <nav className={css.chart} aria-label="Sector map">
    <svg aria-hidden="true" className={css.lanes} width="100%" height="100%">
      {lanes.map(([a,b]) => <line key={a+b} x1={worlds[a].x+"%"} y1={worlds[a].y+"%"}
        x2={worlds[b].x+"%"} y2={worlds[b].y+"%"}
        className={game.colonies.includes(a) && game.colonies.includes(b) ? css.claim : undefined} />)}
      {!game.ending && port !== selected && <line className={css.trajectory} x1={pos.x+"%"} y1={pos.y+"%"}
        x2={worlds[selected].x+"%"} y2={worlds[selected].y+"%"} />}
    </svg>
    {systems.map((id,i) => {
      const w = worlds[id];
      const state = status(game,id);
      const loot = chapter(game)===3 && state==="Uncharted" && !game.ending;
      const bonus = loot ? cache(id).metal ? "+3 alloy" : "+3 data" : "";
      return <a key={id} href={hrefs[id]} data-star="" data-world={id}
        className={css.world} aria-label={game.ending ? pages[id] : [w.name,state,bonus,state==="Uncharted"?"Scout for one turn":""].filter(Boolean).join(", ")}
        aria-current={!game.ending && id === selected ? "true" : undefined}
        style={{left:w.x+"%",top:w.y+"%","--tint":w.hue} as CSSProperties}
        onClick={e=>{if (game.ending || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return; e.preventDefault(); if(state==="Uncharted") act(loot?"salvage":"scout",id); else choose(id);}}
        onKeyDown={e=>{
          if (game.ending) return;
          const dir = ["ArrowLeft","ArrowUp"].includes(e.key) ? -1 : ["ArrowRight","ArrowDown"].includes(e.key) ? 1 : 0;
          if (!dir && e.key !== " ") return;
          e.preventDefault();
          const next = systems[(i + dir + systems.length) % systems.length];
          choose(next);
          e.currentTarget.parentElement?.querySelector<HTMLElement>(`[data-world="${next}"]`)?.focus({preventScroll:true});
        }}>
        <Image alt="" src={art(id)} width={200} height={200} unoptimized loading="eager" />
        <span className={css.label}>
          {game.ending ? pages[id] + " ↗" : <>{game.colonies.includes(id) ? <b>◆ </b> : game.surveyed.includes(id) ? <b>✓ </b> : null}{w.name}</>}
        </span>
        {!game.ending && last?.target===id && ["scout","salvage","settle"].includes(last.order) &&
          <Arrival key={last.order} text={last.order==="settle"?"Colony":last.order==="salvage"?"Salvaged":"Surveyed"}/>}
        {loot && <small className={css.loot}>{bonus}</small>}
      </a>;
    })}
    {game.ending && game.ending !== "lost" && <div className={css.convoy} aria-hidden="true">
      {Array.from({length:9},(_,i)=><svg aria-hidden="true" key={digits(i)} viewBox="0 0 18 20" style={{animationDelay:i*95+"ms"}}>
        <path d="M2 18 4 4 16 16 8 13Z" fill="#92ffda"/><path d="M4 4 8 13 2 18Z" fill="#638bce"/>
      </svg>)}
    </div>}
    <div aria-hidden="true" className={css.ship} style={{transform:`translate(${pos.x}%,${pos.y}%)`}}>
      {!game.ending && <Helm/>}
      <svg aria-hidden="true" viewBox="0 0 40 34">
      <path fill="#66fbce" d="M0 23l12-7 2 4zm3 5 9-5 2 2z"/>
      <path fill="#b9cbeb" d="m9 17 10-3 7-7 10-3-8 10-2 9-8 5 2-8-8 3z"/>
      <path fill="#556384" d="m12 21 18-12-9 11-3 7 2-7z"/>
      <path fill="white" d="m9 17 11-5 3 1-11 5z"/>
      </svg>
    </div>
  </nav>;
}

type Act = (order:Order,target?:SystemId,tiles?:number[])=>void;
const ports = ["north","east","south","west"];
const wires: Record<number,string> = {
  3:"M25 0 Q25 25 50 25", 6:"M50 25 Q25 25 25 50", 12:"M25 50 Q25 25 0 25",
  9:"M0 25 Q25 25 25 0", 5:"M25 0 V50", 10:"M0 25 H50",
};

function Relay({game,act}: {game:Flight;act:Act}) {
  const [draft,setDraft] = useState(()=>relayTiles(game));
  const tiles = game.history.find(s=>s.order==="tune")?.tiles ?? draft;
  const {live,linked} = circuit(tiles);
  function turnTile(index:number,button:HTMLButtonElement) {
    if (!canTune(game)) return;
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
      button.querySelector("svg")?.animate(
        [{transform:"rotate(-90deg)"},{transform:"rotate(0deg)"}],
        {duration:180,easing:"cubic-bezier(.22,1,.36,1)"}
      );
    }
    const next = tiles.map((tile,i)=>i===index ? rotate(tile) : tile);
    if (circuit(next).linked) act("tune","contact",next);
    else setDraft(next);
  }
  return <div className={css.relay}>
    <h2 tabIndex={-1}>Beacon relay</h2>
    <p>{linked ? "Signal locked. You earned 5 data." : "Turn tiles to link IN to OUT for +5 data."}</p>
    <fieldset aria-label="Rotate each tile clockwise to connect the signal">
      <span>IN →</span>
      {tiles.map((tile,i)=><button key={digits(i)} type="button" onClick={e=>turnTile(i,e.currentTarget)}
        data-live={live.has(i)} aria-disabled={linked} tabIndex={linked ? -1 : 0}
        aria-label={`Tile ${i+1}, ${ports.filter((_,j)=>tile & (1<<j)).join(" to ")}, ${live.has(i)?"powered":"unpowered"}`}>
        <svg viewBox="0 0 50 50" aria-hidden="true">
          <path d={wires[tile]} fill="none" stroke="currentColor" strokeWidth={live.has(i) ? 7 : 4}/>
        </svg>
      </button>)}
      <span data-linked={linked}>→ OUT</span>
    </fieldset>
    <small aria-live="polite">{linked ? "Linked · No turn spent" : `${live.size} tiles powered · Optional · No turn cost`}</small>
  </div>;
}

function Medals({records}: {records:Records}) {
  return <div className={css.medals}>
    <p><Trophy size={15}/>Rescues · {Object.keys(records).length} / 3</p>
    {routesWon.map((route,i)=><div key={route}>
      <span>{["Sanctuary","Escort","Star chart"][i]}</span>
      <b>{records[route] ? "Best · "+records[route]+" turns" : "Undiscovered"}</b>
    </div>)}
  </div>;
}

function Intel({game,id,act,choose,restart,focus,records}: {
  game: Flight; id: SystemId; act:Act; choose:(id:SystemId)=>void; restart:()=>void; focus:Focus; records:Records;
}) {
  const w = worlds[id];
  const options = choices(game,id);
  const beacon = id === "contact";
  const council = beacon && game.decoded;
  const outcome = game.ending && endings[game.ending];
  const detail = outcome ? outcome[1] : council ? "“Our sun went dark. Can you save our nine ships?”"
    : beacon && chapter(game)<3 ? "Found your first colony to receive this signal."
    : game.surveyed.includes(id) ? w.report : w.detail;
  const shortage = options.length > 0 && !options.some(o=>o.enabled);
  const signal = council && game.ending !== "lost";
  const production = income(game,focus);
  const next = recommend(game);
  const finalTurn = turnsUsed(game)===limit-1;
  const settlement = game.surveyed.find(s=>!game.colonies.includes(s));
  const relay = beacon && chapter(game)===3 && !game.decoded && !outcome;
  return <aside className={css.intel} style={{"--tint":w.hue} as CSSProperties} aria-label="System orders">
    {relay ? <Relay game={game} act={act}/> :
      <div className={css.detail}>
        <div className={css.portrait}>
          {signal ? <Envoy/> : <Image src={art(id)} alt="" unoptimized loading="eager" width={200} height={200} />}
          <span aria-hidden="true">X {digits(w.x)} · Y {digits(w.y)}</span>
        </div>
        <div className={css.text}>
          <div className={css.type}>{outcome ? "Campaign report" : w.type + " / " + status(game,id)}</div>
          <h2 tabIndex={-1} aria-live="polite">{outcome ? outcome[0] : signal ? "The Orri" : w.name}</h2>
          <p>{detail}</p>
        </div>
      </div>}
    {outcome && <Medals records={records}/>}
    {!game.ending && !beacon && id !== "home" &&
      <div className={css.yields}><span>{game.colonies.includes(id) ? "Income" : "If settled"}</span>
        <b>+{w.metal} alloy</b><b>+{w.data} data</b></div>}
    <div className={css.orders} onClickCapture={e=>{
      if (e.detail === 0 && (e.target as Element).closest("button")) {
        const desk = e.currentTarget.parentElement;
        requestAnimationFrame(()=>desk?.querySelector("h2")?.focus({preventScroll:true}));
      }
    }}>
      {outcome ? <>
        {game.ending!=="lost" && <a href="/beyond?chart=orri" className={css.launch}>Beyond the Beacon <ArrowRight size={18}/></a>}
        <button type="button" className={game.ending==="lost" ? css.launch : css.wait} onClick={restart}>Play again <ArrowRight size={18}/></button>
        <a href="/" className={css.wait}><ArrowLeft size={16}/> Back to Rob’s profile</a>
      </> : <>
        {!options.length && <button type="button" className={css.launch} onClick={()=>choose(next)}>
          Select {worlds[next].name} <ChevronRight size={18}/></button>}
        {options.map(o=>{
          const need = o.order==="shelter" ? "1 more colony" : o.order==="escort" ? (14-game.metal)+" more alloy"
            : o.order==="guide" ? (12-game.data)+" more data" : o.order==="decode" ? (8-game.data)+" more data" : (6-game.metal)+" more alloy";
          const visit = o.order==="shelter" && !o.enabled && game.metal>=6 && settlement;
          if (visit) return <button type="button" key={o.order} className={css.wait} onClick={()=>choose(visit)}>
            Sanctuary · Settle {worlds[visit].name} <ChevronRight size={15}/></button>;
          return <button type="button" key={o.order} className={css.launch} disabled={!o.enabled}
            onClick={()=>act(o.order)}><span>{o.name}</span><small>{o.enabled ? o.cost : need}</small>{o.enabled && <ArrowRight size={17}/>}</button>;
        })}
        {shortage && <button type="button" className={css.wait} onClick={()=>act("produce","home")}>
          Run production · 1 turn <ChevronRight size={15}/></button>}
        {(!shortage || finalTurn) && <small>{finalTurn ? "Last turn · Only a reply saves the fleet" :
          council ? "Send one reply to finish" :
          options.length ? "1 turn · Earn "+production.metal+" alloy and "+production.data+" data" : "Selecting a planet costs no turns"}</small>
        }
      </>}
    </div>
  </aside>;
}
export function FirstLight({routes}: {routes: (back:()=>void)=>ReactNode}) {
  const [game,setGame] = useState(begin);
  const [id,setId] = useState<SystemId>("about");
  const [focus,setFocus] = useState<Focus>("Industry");
  const [classic,setClassic] = useState(false);
  const [confirm,setConfirm] = useState(false);
  const [ready,setReady] = useState(false);
  const [storage,setStorage] = useState(true);
  const log = useRef<HTMLDialogElement>(null);
  const [records,setRecords] = useState<Records>({});
  const turn = turnsUsed(game) + (game.ending ? 0 : 1);
  const free = game.history.findIndex(s=>s.order==="tune");
  const part = chapter(game);
  const production = income(game,focus);

  useEffect(()=>{
    let saved = begin();
    try {
      saved = recover(localStorage.getItem(saveKey));
      setGame(saved);
      setId(recommend(saved));
      setFocus(saved.history.at(-1)?.focus ?? "Industry");
    } catch { setStorage(false); }
    try {
      const past = JSON.parse(localStorage.getItem(recordsKey) ?? "{}");
      const best: Records = {};
      for (const route of routesWon) {
        if (Number.isInteger(past?.[route]) && past[route]>0 && past[route]<=limit) best[route] = past[route];
      }
      if (saved.ending && saved.ending !== "lost" && !best[saved.ending]) {
        best[saved.ending] = turnsUsed(saved);
        localStorage.setItem(recordsKey,JSON.stringify(best));
      }
      setRecords(best);
    } catch { /* Scores can be discarded independently of a campaign. */ }
    setReady(true);
  },[]);

  function save(next: Flight) {
    setGame(next);
    setId(recommend(next));
    if (next.ending && next.ending!=="lost") {
      const updated = {...records,[next.ending]:Math.min(records[next.ending] ?? limit, turnsUsed(next))};
      setRecords(updated);
      try { localStorage.setItem(recordsKey,JSON.stringify(updated)); } catch { setStorage(false); }
    }
    try { localStorage.setItem(saveKey, JSON.stringify(next.history)); } catch { setStorage(false); }
  }
  function restart(){
    log.current?.close();
    setConfirm(false);
    setFocus("Industry");
    save(begin());
  }
  function undo() {
    const previous = game.history.at(-1);
    if (!previous) return;
    save(recover(JSON.stringify(game.history.slice(0,-1))));
    setFocus(previous.focus);
    setId(previous.order==="produce" ? id : previous.target);
  }
  function act(order: Order, target: SystemId = id, tiles?:number[]) {
    const next = resolveTurn(game,{target,focus,order,tiles});
    if (next === game) return;
    save(next);
  }
  if (classic) return routes(()=>setClassic(false));
  return <main className={css.game+" "+display.variable} aria-label="First Light strategy campaign">
    <header className={css.header}>
      <a className={css.profile} href="/"><ArrowLeft size={17}/>Rob’s profile</a>
      <h1><Emblem/>First Light</h1>
      <nav aria-label="Game">
        <Fullscreen/>
        <a className={css.beyond} href="/beyond" aria-label="Beyond the Beacon">Beyond<sup>↗</sup></a>
        <button type="button" aria-label="Logbook" onClick={()=>{setConfirm(false);log.current?.showModal()}}><BookOpen/>Log<span>book</span></button>
        <button type="button" aria-label="Site routes" onClick={()=>setClassic(true)}><Orbit/><span>Site&nbsp;</span>routes</button>
      </nav>
    </header>
    {!ready && <script suppressHydrationWarning>{checkSave}</script>}
    <div className={css.board}>
      <section className={css.mission} aria-label="Current objective">
        <div className={css.chapter}>Chapter {digits(part)} / 03</div>
        <h2>{game.ending ? game.ending==="lost" ? "Storm closed in" : "Fleet rescued" : names[part]}</h2>
        <p>{instruction(game)}</p>
      </section>
      <section className={css.stats} aria-label="Reserves">
        <div><small>Turn</small><b>{digits(turn)}<span> / 09</span></b></div>
        <div><small>Colonies</small><b>{game.colonies.length}</b></div>
        <div><small>Alloy</small><b>{game.metal} <em>+{production.metal}</em></b></div>
        <div><small>Data</small><b>{game.data} <em>+{production.data}</em></b></div>
      </section>
      <div className={css.space}>
        <Chart act={act} game={game} selected={id} choose={setId}/>
        <div className={css.feed}>
          <Radio size={18}/><output>{game.history.length?game.log.at(-1):"Tap an uncharted planet or drag your ship there to scout · 1 turn."}</output>
          <button type="button" disabled={!game.history.length} onClick={undo} aria-label="Undo last move"><Undo2 size={15}/>Undo</button>
        </div>
      </div>
      <div className={css.desk}>
        <Intel focus={focus} records={records} game={game} id={id} act={act} choose={setId} restart={restart}/>
        {!game.ending && <fieldset className={css.production}>
          <legend>Production focus</legend>
          {(["Industry","Research"] as const).map(f=><button key={f} type="button"
            onClick={()=>setFocus(f)} aria-pressed={focus===f}>
            {f==="Industry" ? <Factory/> : <FlaskConical/>}{f}</button>)}
        </fieldset>}
      </div>
    </div>
    <noscript><p>Enable JavaScript to play. Each world links directly to a page on this site.</p></noscript>
    <dialog ref={log} aria-label="Flight log" className={css.log}>
      <button className={css.close} type="button" aria-label="Close log" onClick={()=>log.current?.close()}><X/></button>
      <h2>Flight log</h2>
      <a className={css.profile} href="/"><ArrowLeft size={16}/>Back to Rob’s profile</a>
      <p><a className={css.profile} href="/beyond">Beyond the Beacon →</a><br/>Explore a larger galaxy, build a fleet and meet three rival empires. Your rescue saves separately.</p>
      <p>Trace the signal and send a reply before turn 9 ends. Pick Industry or Research, then tap an uncharted world to scout it. Use arrow keys to preview worlds and Enter to scout. The green numbers show what you earn at the end of the turn.</p>
      <p>Scout two worlds, then spend 6 alloy to settle one. Colonies start producing next turn. Gather 8 data to translate the signal at Beacon. Leave a turn to reply.</p>
      <p>◆ marks your colonies. A check marks a survey. Select a colony to produce without moving, or scout another world for a different mix of resources.</p>
      <p>At Beacon, rotate the relay tiles clockwise to connect the top left inlet to the bottom right outlet for 5 free data. You can skip the puzzle. Scout marked worlds for bonus supplies.</p>
      <Medals records={records}/>
      <ol>{game.log.map((line,i)=><li key={digits(i)}><b>{i===0 ? "—" : free>=0 && i===free+1 ? "★" : digits(free>=0 && i>free+1 ? i-1 : i)}</b>{line}</li>)}</ol>
      <p>{storage ? "Progress saves on this device after each turn." : "Storage unavailable. Progress lasts until you leave."}</p>
      {confirm ? <div><p>Erase this campaign and start over?</p>
        <button type="button" onClick={restart}>Erase and restart</button>
        <button type="button" onClick={()=>setConfirm(false)}>Cancel</button></div>
        : <button type="button" onClick={()=>setConfirm(true)}>Restart campaign</button>}
    </dialog>
  </main>;
}
