"use client";

import Image from "next/image";
import { useEffect, useRef, useState, type ReactNode, type CSSProperties } from "react";
import { ArrowRight, BookOpen, ChevronRight, Orbit, X, Radio, Factory, FlaskConical } from "lucide-react";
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
  if (g.ending) return g.ending === "lost" ? "The channel closed." : "The Orri reached safety.";
  if (chapter(g) === 1) return `Scout two worlds to trace the pulse.  ${g.surveyed.length} / 2`;
  if (chapter(g) === 2) return "Found a colony on a surveyed world for 6 alloy.";
  return g.decoded ? "Choose how to save the Orri at Beacon." : "Gather 8 data and translate the signal at Beacon.";
}

function Emblem() {
  return <svg aria-hidden="true" width="38" height="30" viewBox="0 0 38 30" fill="currentColor">
    <path d="M0 3h10l9 17 9-17h10L19 30z"/>
    <path d="m19 0 5 6-5 9-5-9zM1 12h4l8 12zM37 12h-4l-8 12z"/>
  </svg>;
}

function Chart({game, selected, choose}: {game: Flight; selected: SystemId; choose: (id: SystemId) => void}) {
  const port = [...game.history].reverse().find(move => move.order === "scout" || move.order === "settle")?.target ?? "home";
  const pos = worlds[port];
  return <nav className={css.chart} aria-label="Sector map">
    <svg aria-hidden="true" className={css.lanes} width="100%" height="100%">
      {lanes.map(([a,b]) => <line key={a+b} x1={worlds[a].x+"%"} y1={worlds[a].y+"%"}
        x2={worlds[b].x+"%"} y2={worlds[b].y+"%"}
        className={game.colonies.includes(a) && game.colonies.includes(b) ? css.claim : undefined} />)}
      {port !== selected && <line className={css.trajectory} x1={pos.x+"%"} y1={pos.y+"%"}
        x2={worlds[selected].x+"%"} y2={worlds[selected].y+"%"} />}
    </svg>
    {systems.map((id,i) => {
      const w = worlds[id];
      const state = status(game,id);
      return <a key={id} href={hrefs[id]} data-world={id}
        className={css.world} aria-label={w.name + ", " + state}
        aria-current={id === selected ? "true" : undefined}
        style={{left:w.x+"%",top:w.y+"%","--tint":w.hue} as CSSProperties}
        onClick={e=>{if (e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return; e.preventDefault(); choose(id);}}
        onKeyDown={e=>{
          const dir = ["ArrowLeft","ArrowUp"].includes(e.key) ? -1 : ["ArrowRight","ArrowDown"].includes(e.key) ? 1 : 0;
          if (!dir && e.key !== " ") return;
          e.preventDefault();
          const next = systems[(i + dir + systems.length) % systems.length];
          choose(next);
          e.currentTarget.parentElement?.querySelector<HTMLElement>(`[data-world="${next}"]`)?.focus({preventScroll:true});
        }}>
        <Image alt="" src={art(id)} width={200} height={200} unoptimized loading="eager" />
        <span className={css.label}>
          {game.colonies.includes(id) ? <b>◆ </b> : game.surveyed.includes(id) ? <b>✓ </b> : null}{w.name}
        </span>
      </a>;
    })}
    <div aria-hidden="true" className={css.ship} style={{transform:`translate(${pos.x}%,${pos.y}%)`}}>
      <svg aria-hidden="true" viewBox="0 0 40 34">
      <path fill="#66fbce" d="M0 23l12-7 2 4zm3 5 9-5 2 2z"/>
      <path fill="#b9cbeb" d="m9 17 10-3 7-7 10-3-8 10-2 9-8 5 2-8-8 3z"/>
      <path fill="#556384" d="m12 21 18-12-9 11-3 7 2-7z"/>
      <path fill="white" d="m9 17 11-5 3 1-11 5z"/>
      </svg>
    </div>
  </nav>;
}

function Intel({game,id,act,choose,restart}: {
  game: Flight; id: SystemId; act:(order:Order,target?:SystemId)=>void; choose:(id:SystemId)=>void; restart:()=>void;
}) {
  const w = worlds[id];
  const options = choices(game,id);
  const beacon = id === "contact";
  const council = beacon && game.decoded;
  const outcome = game.ending && endings[game.ending];
  const detail = outcome ? outcome[1] : council ? "“Our sun has gone dark. Nine ships remain. Can you make room for us?”  — The Orri"
    : beacon && chapter(game)<3 ? "You need a second colony to receive this transmission."
    : game.surveyed.includes(id) ? w.report : w.detail;
  const shortage = options.length > 0 && !options.some(o=>o.enabled);
  const signal = council && game.ending !== "lost";
  return <aside className={css.intel} style={{"--tint":w.hue} as CSSProperties} aria-label="System orders">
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
    </div>
    {!game.ending && !beacon && id !== "home" &&
      <div className={css.yields}><span>{game.colonies.includes(id) ? "Income" : "If settled"}</span>
        <b>+{w.metal} alloy</b><b>+{w.data} data</b></div>}
    <div className={css.orders} onClickCapture={e=>{
      // A keyboard order can replace its own button. Keep Tab at the next decision.
      if (e.detail === 0 && (e.target as Element).closest("button")) {
        e.currentTarget.parentElement?.querySelector("h2")?.focus({preventScroll:true});
      }
    }}>
      {outcome ? <button type="button" className={css.launch} onClick={restart}>Play again <ArrowRight size={18}/></button> : <>
        {!options.length && <button type="button" className={css.launch} onClick={()=>choose(recommend(game))}>
          Select {worlds[recommend(game)].name} <ChevronRight size={18}/></button>}
        {options.map(o=><button type="button" key={o.order} className={css.launch} disabled={!o.enabled}
          onClick={()=>act(o.order)}><span>{o.name}</span><small>{o.cost}</small><ArrowRight size={17}/></button>)}
        {shortage ? <button type="button" className={css.wait} onClick={()=>act("produce","home")}>Run production · 1 turn <ChevronRight size={15}/></button>
          : options.length ? <small>{game.history.length === limit-1 ? "Final turn" : council ? "Choose one reply to finish" : "Each order ends the turn"}</small> : null}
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
  const turn = Math.min(limit,game.history.length+1);
  const part = chapter(game);
  const production = income(game,focus);

  useEffect(()=>{
    try {
      const saved = recover(localStorage.getItem(saveKey));
      setGame(saved);
      setId(saved.ending ? "contact" : recommend(saved));
      setFocus(saved.history.at(-1)?.focus ?? "Industry");
    } catch { setStorage(false); }
    setReady(true);
  },[]);

  function save(next: Flight) {
    setGame(next);
    setId(recommend(next));
    try { localStorage.setItem(saveKey, JSON.stringify(next.history)); } catch { setStorage(false); }
  }
  function restart(){
    log.current?.close();
    setConfirm(false);
    setFocus("Industry");
    save(begin());
  }
  function act(order: Order, target: SystemId = id) {
    const next = resolveTurn(game,{target,focus,order});
    if (next === game) return;
    save(next);
    if (next.ending) setId("contact");
  }
  if (classic) return routes(()=>setClassic(false));
  return <main className={css.game} aria-label="First Light strategy campaign">
    <header className={css.header}>
      <h1><Emblem/>First Light</h1>
      <nav aria-label="Game">
        <button type="button" onClick={()=>{setConfirm(false);log.current?.showModal()}}><BookOpen/>Logbook</button>
        <button type="button" onClick={()=>setClassic(true)}><Orbit/>Site routes</button>
        <a href="/" aria-label="Exit to homepage"><X/></a>
      </nav>
    </header>
    {!ready && <script suppressHydrationWarning>{checkSave}</script>}
    <div className={css.board}>
      <section className={css.mission} aria-label="Current objective">
        <div className={css.chapter}>Chapter {digits(part)} / 03</div>
        <h2>{game.ending ? "Journey’s end" : names[part]}</h2>
        <p>{instruction(game)}</p>
      </section>
      <section className={css.stats} aria-label="Reserves">
        <div><small>Turn</small><b>{digits(turn)}<span> / 09</span></b></div>
        <div><small>Colonies</small><b>{game.colonies.length}</b></div>
        <div><small>Alloy</small><b>{game.metal} <em>+{production.metal}</em></b></div>
        <div><small>Data</small><b>{game.data} <em>+{production.data}</em></b></div>
      </section>
      <div className={css.space}>
        <Chart game={game} selected={id} choose={setId}/>
        <output className={css.feed}><Radio size={18}/><span>{game.log.at(-1)}</span></output>
      </div>
      <div className={css.desk}>
        <Intel game={game} id={id} act={act} choose={setId} restart={restart}/>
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
      <p>Trace the signal and send a reply before turn 9 ends. Select a world, pick Industry or Research, then issue one order. The green numbers show what you earn at the end of the turn.</p>
      <p>Scout two worlds, then spend 6 alloy to settle one. Colonies start producing next turn. Gather 8 data to translate the signal at Beacon. Leave a turn to reply.</p>
      <p>◆ marks your colonies. A check marks a survey. Select a colony to produce without moving, or scout another world for a different mix of resources.</p>
      <ol>{game.log.map((line,i)=><li key={digits(i)}><b>{i ? digits(i) : "—"}</b>{line}</li>)}</ol>
      <p>{storage ? "Progress saves on this device after each turn." : "Storage unavailable. Progress lasts until you leave."}</p>
      {confirm ? <div><p>Erase this campaign and start over?</p>
        <button type="button" onClick={restart}>Erase and restart</button>
        <button type="button" onClick={()=>setConfirm(false)}>Cancel</button></div>
        : <button type="button" onClick={()=>setConfirm(true)}>Restart campaign</button>}
    </dialog>
  </main>;
}
