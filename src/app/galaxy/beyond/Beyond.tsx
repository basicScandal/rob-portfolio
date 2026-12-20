"use client";

import {useCallback,useEffect,useRef,useState} from "react";
import {ArrowLeft,Volume2,VolumeX} from "lucide-react";
import {display,Fullscreen} from "../FlightDeck";
import {Archive,Log,paints,ReportView} from "./Archive";
import {Battle,Shipyard} from "./Fleet.tsx";
import {rumble} from "./Device";
import {Signals} from "./Front";
import {begin,goals,theatre,week} from "./voyage";
import {Departure,type Launch} from "./Departure";
import {Bridge,Embassy,Laboratory,type Panel} from "./Orders";
import {create,play,reason} from "./engine";
import {awards,blank,cleanSeed,daily,key,modes,randomSeed,record,restore,type File} from "./records";
import type {Move} from "./model";
import {useRadio} from "./useRadio";
import {Flight} from "./Flight";
import {park,resume,type Course} from "./pilot";
import f from "./flight.module.css";
import s from "./beyond.module.css";

const navigation=(f:File):Panel=>!f.game?"New game":f.fight!==null?"Battle":f.game.ending?"Report":"Map";
function invitation(q:URLSearchParams):Launch {
  const mode=modes.find(m=>m===q.get("mode"))??(q.has("chart")?"Frontier":"The Silence");
  const seed=cleanSeed(q.get("seed")??"");
  const goal=goals.find(x=>x===q.get("goal"));
  const calendar=mode==="Weekly"?week():daily();
  return {mode,goal,charter:q.get("orri")==="1",seed:mode==="Daily"||mode==="Weekly"?(/^\d{4}-\d{2}-\d{2}$/.test(seed)&&seed<=calendar?seed:calendar):seed||randomSeed(),civ:Number(q.get("civ"))&3};
}
// Reserve the static launch screen for new players, without flashing it on resume.
const resumeCheck = `try {
  const s=document.currentScript;
  if(location.search || localStorage.getItem("${key}")){
    s.dataset.resume="";
    setTimeout(()=>delete s.dataset.resume,2500);
  }
} catch {}`;
const defaultSetup:Launch={mode:"The Silence",seed:"",civ:0};

export function Beyond(){
  const [file,show]=useState(blank);
  const [panel,view]=useState<Panel>("New game");
  const [initial,setup]=useState(defaultSetup);
  const course=useRef<Course|null>(null);
  const [chart,setChart]=useState(false);
  const [at,choose]=useState(0);
  const [orri,fromRescue]=useState(false);
  const [intro,pullBack]=useState(false);
  const [echo,ping]=useState("");
  const [building,build]=useState(false);
  const [ready,start]=useState(false);
  const [note,notify]=useState("");
  const [warning,alert]=useState("");
  const [conflict,block]=useState(false);
  const current=useRef(file);
  const focus=useRef<HTMLDivElement>(null);
  const radio=useRadio();
  const game=file.game;
  const returning=navigation(file);

  const veteran=file.archive.totals.some(t=>t.wins>0);
  const active=!!game&&!game.ending&&!conflict&&panel!=="New game"&&panel!=="Records";
  const save=useCallback((f:File)=>{
    current.current=f;
    show(f);
    try{localStorage.setItem(key,JSON.stringify({...f,view:f.game&&f.fight===null&&!f.game.ending?park(course.current):undefined}));}
    catch{alert("Storage unavailable. Progress lasts until you leave.");}
  },[]);
  useEffect(()=>{
    const params=new URLSearchParams(location.search);
    fromRescue(params.get("chart")==="orri");
    setup(invitation(params));
    try{
      const f:File&{view?:unknown}=restore(localStorage.getItem(key));
      if(f.game&&f.fight===null)course.current=resume(f.view,f.game.worlds.length);
      current.current=f;show(f);
      choose(f.fight??f.game?.position??0);
      if(!params.has("seed")&&!params.has("mode")&&!params.has("chart"))view(navigation(f));
    }catch{alert("Could not read the saved galaxy. Launching a new expedition replaces that save.");}
    start(true);
    const changed=(event:StorageEvent)=>{if(event.key===key)block(true);};
    window.addEventListener("storage",changed);
    return ()=>window.removeEventListener("storage",changed);
  },[]);
  useEffect(()=>{
    if(!active)return;
    let last=document.hidden?0:Date.now();
    function flush(){
      const now=Date.now();
      const elapsed=last?Math.floor((now-last)/1000):0;
      last=document.hidden?0:now;
      if(elapsed<=0&&!course.current)return;
      const f=current.current;
      const next=record(f,null,elapsed);
      if(next.archive.badges.length>f.archive.badges.length)notify(awards[4][0]+" · Hull paint unlocked");
      save(next);
    }
    const clock=setInterval(flush,15000);
    window.addEventListener("pagehide",flush);
    document.addEventListener("visibilitychange",flush);
    return ()=>{clearInterval(clock);window.removeEventListener("pagehide",flush);document.removeEventListener("visibilitychange",flush);};
  },[active,save]);
  useEffect(()=>{
    if(!ready)return;
    const back=(e:KeyboardEvent)=>{
      if(e.key==="Escape"&&panel!=="Battle"&&panel!==returning){view(returning);pullBack(false);}
    };
    document.addEventListener("keydown",back);
    return ()=>document.removeEventListener("keydown",back);
  },[panel,ready,returning]);

  function open(next:Panel){
    if(next==="Battle" && game){
      if(reason(game,{type:"battle",at,result:"retreat"}))return;
      save({...file,fight:at});
    }
    if(next==="New game"){
      if(course.current&&active)save(current.current);
      setup({...defaultSetup,seed:randomSeed()});
    }
    if(next!==panel)ping("");
    pullBack(false);view(next);notify("");
    if(next!==panel){
      window.scrollTo({top:0,behavior:"instant"});
      focus.current?.focus({preventScroll:true});
    }
  }
  function launch({mode,seed,civ,goal,charter}:Launch){
    const fresh=begin(create(mode,seed,civ),goal,veteran,charter);
    course.current=null;
    try{localStorage.removeItem("theoradical.beyond.combat.v1");}catch{}
    window.history.replaceState(null,"",location.pathname);
    save(record(file,fresh));choose(0);setChart(false);open("Map");pullBack(true);build(false);
    radio.sound("move");
  }
  function act(move:Move){
    if(!game || current.current.game!==game)return;
    const next=play(game,move);
    if(next===game)return;
    if(["recover","battle","scout","mission"].includes(move.type))rumble();
    if(chart||move.type==="challenge"||move.type==="battle"||move.type==="build")course.current=null;
    const f=record(file,next);
    if(next.voyage?.duel){
      try{localStorage.removeItem("theoradical.beyond.combat.v1");}catch{}
      save({...f,fight:0});view("Battle");choose(0);notify("");setChart(false);
      window.scrollTo({top:0,behavior:"instant"});focus.current?.focus({preventScroll:true});
      return;
    }
    let target=next.position;
    if(move.type==="challenge"){
      const revealed=next.worlds.findIndex((w,i)=>w.seen&&w.owner===move.civ&&!game.worlds[i].seen);
      if(revealed>=0)target=revealed;
    } else if("civ" in move || move.type==="answer" || move.type==="wait"||move.type==="recover"||move.type==="mission"||move.type==="crew")target=at;
    else if(move.type==="build")target=0;
    if(move.type==="battle")target=move.at;
    if(next.worlds[target].dark)target=0;
    choose(target);
    ping(move.type==="scout"?next.worlds[target].name:move.type==="settle"?"Colony":move.type==="terraform"?"Rainfall":move.type==="build"?"Launched":"");
    build(move.type==="build");
    save(f);
    open(next.ending?"Report":"Map");
    const medal=f.archive.badges.find(b=>!file.archive.badges.includes(b));
    if(medal)notify(medal+" · New hull paint unlocked");
    else if(move.type==="recover"||move.type==="mission")notify(next.log.at(-1)??"");
    else if(move.type==="answer"&&game.event)notify(game.event.title+" · "+next.log.at(-1));
    radio.sound(next.won?"win":next.event?"radio":move.type==="scout"?"move":"scan");
    if(panel==="Map") requestAnimationFrame(()=>{
      if(document.activeElement===document.body)focus.current?.querySelector<HTMLElement>("aside button:enabled")?.focus({preventScroll:true});
    });
  }
  function toggleChart(){
    pullBack(false);setChart(!chart);
    window.scrollTo({top:0,behavior:"instant"});
    focus.current?.focus({preventScroll:true});
  }
  const flying=panel==="Map"&&!chart;
  const args=game&&{game,act};
  return <main className={s.game+" "+display.variable} onKeyDown={e=>{
    if(panel!=="Map"||!e.shiftKey||e.altKey||e.ctrlKey||e.metaKey||e.repeat||conflict)return;
    const commands:Record<string,Panel>={R:"Research",S:"Shipyard",D:"Diplomacy",L:"Log"};
    if(flying&&!game?.event&&["S","D"].includes(e.key.toUpperCase()))return;
    const dest=commands[e.key.toUpperCase()];
    if(dest&&(!game?.event||dest==="Log")){e.preventDefault();open(dest);}
  }}>
    {!ready && <script suppressHydrationWarning>{resumeCheck}</script>}
    <header className={s.header}>
      <a href="/"><ArrowLeft size={17}/> Rob’s profile</a>
      <h1>First Light <span>/ Beyond the Beacon</span></h1>
      <nav aria-label="Campaign">
        {panel!==returning && <button type="button" onClick={()=>open(returning)}>← {returning==="New game"?"Start":returning}</button>}
        {panel==="New game" && <button type="button" onClick={()=>open("Records")}>Records</button>}
        {panel==="Map" && <button type="button" onClick={toggleChart}>{chart?"Fly":"Chart"}</button>}
        {panel==="Map" && <button type="button" onClick={()=>open("New game")}>Menu</button>}
        <Fullscreen/>
        <button type="button" title="Music and effects" aria-label={radio.unavailable?"Sound unavailable":"Music and effects"} disabled={radio.unavailable}
          aria-pressed={radio.enabled} onClick={radio.toggle}>{radio.enabled?<Volume2 size={18}/>:<VolumeX size={18}/>}</button>
      </nav>
    </header>
    {!flying && warning && <p role="alert" className={s.notice}>{warning}</p>}
    {!flying && note && <output className={s.notice}>{note}</output>}
    <noscript>Enable JavaScript to play, or <a href="/">return to Rob’s profile</a>.</noscript>
    <div ref={focus} tabIndex={-1} className={flying||panel==="Battle"?f.screen:panel==="Map"?s.board:panel==="New game"?s.entry:s.page}>
      {conflict?<p>This campaign changed in another tab. <a href="/beyond">Reload the saved galaxy</a></p>:<>
        {panel==="New game" && <Departure key={ready?"active":"boot"} initial={initial} veteran={veteran} last={game} ready={ready} launch={launch} orri={orri} resume={()=>open(returning)}/>}
        {panel==="Records" && <Archive archive={file.archive}/>}
        {game && args && <>
          {flying && <Flight {...args} position={course} open={open} at={at} choose={choose} intro={intro} building={building}
            notice={warning||note} chart={toggleChart} sound={radio.sound}/>}
          {panel==="Map" && chart && <Bridge {...args} echo={echo} open={open} at={at} choose={i=>{course.current=null;choose(i);}} intro={intro} building={building}/>}
          {panel==="Signals"&&<Signals {...args}/>}
          {panel==="Log" && <Log game={game}/>}
          {panel==="Diplomacy" && <Embassy {...args} at={at}/>}
          {panel==="Research" && <Laboratory {...args}/>}
          {panel==="Shipyard" && <Shipyard {...args} paints={paints.filter((_,i)=>file.archive.badges.includes(awards[i][0]))}/>}
          {panel==="Battle" && <Battle game={theatre(game)} act={act} at={file.fight??at} sound={radio.sound}/>}
          {panel==="Report" && <>
            <ReportView report={game}/>
            <div className={s.tabs+" "+s.again}><button type="button" className={s.primary} onClick={()=>launch({mode:game.mode==="Daily"||game.mode==="Weekly"?"Frontier":game.mode,seed:randomSeed(),civ:game.civ,goal:game.voyage?.goal,charter:game.voyage?.charter})}>Play again · New galaxy</button>
              <button type="button" onClick={()=>open("New game")}>New game</button>
              <button type="button" onClick={()=>open("Records")}>Records</button><a href="/">Rob’s profile</a></div>
          </>}
        </>}
      </>}
    </div>
  </main>;
}
