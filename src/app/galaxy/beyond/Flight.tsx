import Image from "next/image";
import {useLayoutEffect,useEffect,useEffectEvent,useMemo,useRef,useState,type CSSProperties,type RefObject} from "react";
import {ChevronLeft,Minus,Plus} from "lucide-react";
import {systems} from "../campaign";
import {Ambassador,Landscape,Vessel} from "./Art";
import {spectrum} from "./Chart";
import {drive,type FlightApi} from "./drive";
import {describe,income,objective,reason} from "./engine";
import {Front,Dispatch} from "./Front";
import {Orbit} from "./Orbit";
import {DriftArt} from "./DriftArt";
import {sector,type Contact} from "./routes";
import {bounds,coordinates,depart,type Course} from "./pilot";
import {civilizations,colors} from "./records";
import type {Game,Move,World} from "./model";
import type {Panel} from "./Orders";
import f from "./flight.module.css";

type Props={
  game:Game; position:RefObject<Course|null>; at:number; choose:(i:number)=>void; act:(move:Move)=>void;
  open:(p:Panel)=>void; chart:()=>void; sound:(key:string)=>void;
  building:boolean; intro:boolean; notice:string;
};
const patrol=(g:Game,w:World)=>w.owner>=0&&w.owner!==g.civ&&(w.seen||g.mode==="Sandbox");
const title=(w:World,i:number)=>w.seen?w.name:"Signal "+String.fromCharCode(65+i);
const color=(w:World)=>w.seen?(colors[w.owner]??"#ffcf86"):spectrum(w)[1];
const letters=["Profile","About","Projects","Hackathons","Talks","Writing","Contact"];
const links=["/","/about","/projects","/hackathons","/talks","/blog","/contact"];
const jet=(a:number,b:number)=>({left:a+"%",top:b+"%"});

function approachLabel(site:Contact|undefined,g:Game,w:World,inRange:boolean){
  switch(site?.kind){
    case "gate":return "Jump";
    case "yard":return "Dock";
    case "patrol":return g.worlds[site.id].seen?"Intercept":"Scout · 1 turn";
    case "rescue":return g.voyage?.rescue==="lost"?"Recover":"Rescue crew";
    case undefined:return !w.seen?"Scout · 1 turn":inRange?"Enter orbit":"Fly to planet";
    default:return "Recover";
  }
}

function Instruments({game:g}:{game:Game}){
  const gain=income(g);
  return <div className={f.status}>
    <div><small>{g.mode} · {g.seed}</small><p>{objective(g)}</p></div>
    <p className={f.goal}>{g.voyage&&g.voyage.goal!=="Classic"?objective(g):!g.limit?"Sandbox · Explore freely":g.mode==="Dominion"?"Reach "+g.target+" points by turn "+g.limit:g.target+" points or 3 alliances · "+g.rivals.filter(r=>r.allied).length+" signed"}</p>
    <dl>
      <div><dt>Turn</dt><dd>{g.turn}{!!g.limit&&<small> / {g.limit}</small>}</dd></div>
      <div><dt>Score</dt><dd>{g.score}{!!g.target&&<small> / {g.target}</small>}</dd></div>
      <div><dt>Alloy</dt><dd key={g.alloy}>{g.alloy} <small>+{gain.alloy}</small></dd></div>
      <div><dt>Data</dt><dd key={g.data}>{g.data} <small>+{gain.data}</small></dd></div>
    </dl>
  </div>;
}

function Transmission({game:g,act}:Pick<Props,"game"|"act">){
  const message=g.event;
  const ref=useRef<HTMLHeadingElement>(null);
  useEffect(()=>{ref.current?.focus({preventScroll:true});},[]);
  if(!message)return null;
  return <section className={f.message} aria-label="Incoming transmission">
    <div className={f.contact}>{message.civ!==undefined?<Ambassador civ={message.civ}/>:<Vessel civ={g.civ} hull="Cruiser"/>}</div>
    <div><small>Incoming transmission · Free reply</small>
      <h2 tabIndex={-1} ref={ref}>{message.title}</h2>
      <p>{message.body}</p>
      {message.choices.map((text,choice)=><button key={text} type="button" onClick={()=>act({type:"answer",choice})}>{text}</button>)}
    </div>
  </section>;
}

function Approach({game:g,at,act,open,building,sound,leave}:Props&{leave:()=>void}){
  const w=g.worlds[at];
  const [view,change]=useState<"arriving"|"surface"|"orbit">("arriving");
  const surface=view==="surface";
  const [diving,reveal]=useState(true);
  useEffect(()=>{
    if(!surface){reveal(true);return;}
    const timer=setTimeout(()=>reveal(false),matchMedia("(prefers-reduced-motion: reduce)").matches?0:760);
    return ()=>clearTimeout(timer);
  },[surface]);
  const node=useRef<HTMLDivElement>(null);
  const rival=g.rivals.find(r=>r.civ===w.owner);
  const move:Move=w.owner===-1?{type:"settle",at}:{type:"terraform",at};
  const why=reason(g,move);
  const exit=useEffectEvent(leave);
  const land=()=>{sound("move");change("surface");};
  useEffect(()=>{
    const root=node.current;
    if(!root)return;
    root.focus({preventScroll:true});
    const back=()=>surface?change("orbit"):exit();
    function key(e:KeyboardEvent){
      if(e.ctrlKey||e.metaKey||e.altKey||e.repeat)return;
      if(e.key==="Escape"||e.key==="-"||e.key==="Backspace"){e.preventDefault();back();}
      if(e.key==="+"||e.key==="="||e.key.toLowerCase()==="e"){e.preventDefault();change(surface?"orbit":"surface");}
    }
    let wheel=0;
    const start=performance.now();
    function scroll(e:WheelEvent){
      if(e.ctrlKey||root?.scrollHeight!==root?.clientHeight)return;
      e.preventDefault();
      if(performance.now()-start<650)return;
      wheel+=e.deltaY;
      if(wheel>70)back();
      if(wheel< -70)change("surface");
    }
    let spread=0;
    const pinch=(e:TouchEvent)=>{
      if(e.touches.length!==2){spread=0;return;}
      const [a,b]=Array.from(e.touches);
      const width=Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY);
      if(!spread)spread=width;
      if(spread>0&&Math.abs(width-spread)>42){
        if(width<spread)back();else change("surface");
        spread=-1;
      }
    };
    root.addEventListener("touchstart",pinch,{passive:true});
    root.addEventListener("touchmove",pinch,{passive:true});
    window.addEventListener("keydown",key);
    root.addEventListener("wheel",scroll,{passive:false});
    return ()=>{window.removeEventListener("keydown",key);root.removeEventListener("wheel",scroll);root.removeEventListener("touchstart",pinch);root.removeEventListener("touchmove",pinch);};
  },[surface]);
  function execute(){
    if(why)return;
    act(move);change("surface");
  }
  return <div ref={node} tabIndex={-1} className={f.orbit} data-view={surface?"surface":"orbit"}>
    {(!surface||diving)&&<div className={f.globe} data-arriving={view==="arriving"}><Orbit world={w} civ={g.civ} ships={g.ships} building={building}/></div>}
    {surface&&<div className={f.land}>
      <Landscape kind={w.kind} civ={Math.max(0,w.owner)} population={w.population} terraformed={w.terraformed} building={building}/>
    </div>}
    <button type="button" className={f.back} onClick={leave}><ChevronLeft size={17}/> Fly out</button>
    <button type="button" className={f.descend} aria-label={surface?"Return to orbit":"Descend to surface"}
      onClick={()=>surface?change("orbit"):land()}/>
    <div className={f.location}>
      <small style={{color:color(w)}}>{surface?"Surface":"In orbit"} · {w.owner<0?"Unclaimed":w.owner===g.civ&&g.voyage?.charter?(g.civ===0?"Orri":"Ashborn"):civilizations[w.owner][0]}</small>
      <h2>{w.name}</h2>
      <p>{w.terraformed?"Terraformed":w.feature} · {w.population?"Population "+w.population:"Uninhabited"} · +{w.alloy+Number(w.population>=4)} alloy · +{w.data+Number(w.population>=6)} data</p>
      {rival&&<p>{rival.allied?"Ally":"Rival"} · {rival.power} power · {rival.trust} trust</p>}
    </div>
    <div className={f.commands}>
      <button type="button" onClick={()=>surface?change("orbit"):land()}>{surface?"Orbit":"View surface"}</button>
      {rival?<><button type="button" onClick={()=>open("Diplomacy")}>Open channel</button>
        {!rival.allied&&<button type="button" className={f.attack} onClick={()=>open("Battle")}>Engage fleet <small>1 turn · Risk {g.ships.length>1?g.ships.at(-1)?.name:Math.min(5,g.alloy)+" alloy"}</small></button>}</>:
        w.owner===-1 || (!w.terraformed&&g.techs.includes("Terraforming"))?
          <button type="button" disabled={!!why} className={f.commit} onClick={execute}>
            {w.owner===-1?"Found colony":"Terraform"} <small>{why||describe(g,move)+(w.owner===-1?" → "+(g.score+5):"")+" · 1 turn"}</small>
          </button>:<button type="button" onClick={()=>open("Shipyard")}>Shipyard</button>}
      <button type="button" onClick={()=>act({type:"wait"})}>Collect income <small>1 turn</small></button>
      {links[at]&&<a href={links[at]}>{letters[at]} ↗</a>}
    </div>
  </div>;
}

export function Flight(props:Props){
  const {game:g,act,choose,at,open,chart,sound}=props;
  const coords=useMemo(()=>coordinates(g.worlds),[g.worlds]);
  const lanes=useMemo(()=>sector(g,coords),[g,coords]);
  const span=bounds(g.worlds.length);
  const [passage,report]=useState("");
  const [prize,collect]=useState("");
  useEffect(()=>{
    if(!prize)return;
    const timer=setTimeout(()=>collect(""),1800);
    return ()=>clearTimeout(timer);
  },[prize]);
  const [origin,setOrigin]=useState<CSSProperties>({});
  const [intro,opening]=useState(props.intro);
  const [close,zoom]=useState(false);
  const [info,set]=useState({near:at,target:-1,inRange:true,preview:-1,free:false});
  const field=useRef<HTMLElement>(null);
  const api=useRef<FlightApi|null>(null);
  const {position}=props;
  const selected=info.target<0?info.near:info.target;
  const site=lanes.contacts[selected-coords.length];
  const w=g.worlds[selected]??g.worlds[at];
  const traveling=info.target!==-1;
  const action=traveling?"Cancel flight":approachLabel(site,g,w,info.inRange);
  const detail=info.free?"Free flight":site?site.reward:traveling?"On course":patrol(g,w)?"Fleet detected":w.seen?w.feature:spectrum(w)[0];
  const blocked=!!g.event;
  const dock=useEffectEvent((target:number)=>{
    opening(false);
    const contact=lanes.contacts[target-coords.length];
    report("");
    collect("");
    if(contact){
      if(contact.kind==="gate"){
        sound("move");
        if(g.voyage&&!g.voyage.gate)act({type:"mission",order:"transit"});
        report(contact.title+" → Wormhole "+(contact.id===4?"B":"A")+" · Transit complete");
        return;
      }
      if(contact.kind==="yard"){
        const off=depart(contact.home);
        off.x=Math.max(55,off.x);
        off.y=Math.min(span.y-55,off.y);
        if(Math.abs(off.x-contact.home.x)<65)off.x=contact.home.x+110;
        position.current=off;
        sound("scan");open("Shipyard");return;
      }
      if(contact.kind!=="patrol"){
        collect(contact.reward);
        act({type:"recover",id:contact.id});return;
      }
    }
    const i=contact?.id??target;
    const root=field.current;
    const body=root?.querySelector<HTMLElement>('[data-system="'+i+'"]');
    if(root&&body){
      const box=body.getBoundingClientRect(),frame=root.getBoundingClientRect();
      const size=Math.min(frame.width,frame.height);
      setOrigin({
        "--dx":box.left+box.width*.5-frame.left-frame.width*.5+"px",
        "--dy":box.top+box.height*.5-frame.top-frame.height*.45+"px",
        "--size":box.width/size
      } as CSSProperties);
    }
    choose(i);
    if(!g.worlds[i].seen)act({type:"scout",at:i});
    else sound("scan");
    zoom(true);
  });
  const effect=useEffectEvent((cue:string)=>sound(cue));
  const orbit=close&&g.worlds[at].seen&&!g.worlds[at].dark;
  useLayoutEffect(()=>{
    const root=field.current;
    if(!root||blocked||orbit)return;
    position.current??=depart(coords[at]);
    const pilot=position.current;
    const controller=drive({field:root,pilot,stars:coords,sector:lanes,dock:i=>dock(i),sound:cue=>effect(cue),update:set});
    api.current=controller;
    root.focus({preventScroll:true});
    return ()=>{api.current=null;controller.dispose();};
  },[coords,lanes,blocked,orbit,at,position]);
  const leave=()=>{
    position.current=depart(coords[at]);
    sound("move");zoom(false);
  };
  const prompt=orbit?"Tap the landscape or planet to switch views.":"Drag to steer · Double-tap space to boost · Hold stars to preview";
  const guidance=info.free?"Tap a new point to redirect · Steer to take control":info.preview>=0?"Preview · "+(action==="Scout · 1 turn"?"Scout costs 1 turn":"Approach for free")+" · Steer to clear":"";
  const bulletin=g.voyage&&(g.turn===1||g.log.slice(-2).includes(g.voyage.news))?g.voyage.news:"";
  const update=(!orbit&&!blocked&&guidance)||passage||props.notice||(!orbit&&bulletin)||(g.turn>1?g.log.at(-1):prompt);
  return <section className={f.space} style={orbit?origin:undefined} aria-label="Flight deck">
    <Instruments game={g}/>
    {blocked?<Transmission game={g} act={m=>{
      if(g.event?.civ!==undefined && m.type==="answer" && m.choice===0){zoom(false);position.current=depart(coords[0]);}
      act(m);
    }}/>:orbit?<Approach {...props} leave={leave}/>:<>
      <section className={f.field} ref={field} tabIndex={-1} aria-label="Fly with arrows or WASD. N previews a star, E approaches, Escape stops." data-intro={intro}>
        <div data-sky="" className={f.sky}/>
        <div data-dust="" className={f.dust}/>
        <Front game={g} act={act} open={open}/>
        <div data-pulse="" className={f.pulse} aria-hidden="true"/>
        {lanes.traffic.map(t=><div aria-hidden="true" data-traffic={t.kind} key={t.kind+t.to.x+"-"+t.to.y} className={f.ambient}>
          <DriftArt kind={t.kind} civ={t.civ}/>
        </div>)}
        {lanes.contacts.map((c,i)=><button type="button" data-contact={c.kind} className={f.object}
          key={c.kind+c.id} aria-label={c.title+" · "+c.reward} onClick={()=>api.current?.fly(i+coords.length)}>
          <div><DriftArt kind={c.kind} civ={c.civ}/></div>
          <span>{c.kind==="patrol"&&!g.worlds[c.id].seen?"Patrol":c.title}</span>
        </button>)}
        {g.worlds.map((p,i)=><button type="button" key={p.name} className={f.body}
          aria-label={(p.seen?"Enter orbit around "+p.name:"Scout "+title(p,i)+" · 1 turn · "+spectrum(p)[0])+(patrol(g,p)?" · Fleet detected":"")}
          data-dark={!!p.dark} data-threat={p.owner>=0&&p.owner!==g.civ} data-colony={p.seen&&p.owner>=0} style={{"--tint":color(p)} as CSSProperties} data-system={i} data-seen={p.seen} onClick={()=>api.current?.fly(i)}>
          {p.seen?<Image src={"/first-light/"+(systems[p.terraformed?0:p.kind]??"home")+".png"} alt="" unoptimized width={200} height={200} draggable={false}/>:<i/>}
          <span>{patrol(g,p)&&!p.seen?"Fleet · ":null}{p.seen&&p.owner>=0?(p.owner===g.civ?"◆ ":civilizations[p.owner][1]+" · "):""}{title(p,i)}</span>
        </button>)}
        <div className={f.ship} aria-hidden="true" data-vessel="" style={{"--trail":g.ships[0].paint||colors[g.civ]} as CSSProperties}>
          {g.ships.slice(0,5).map(v=><div key={v.id}><Vessel civ={g.civ} hull={v.hull} paint={v.paint}/></div>)}
        </div>
        {prize&&<div key={prize} className={f.prize} aria-hidden="true">{prize}</div>}
        <div data-waypoint="" className={f.waypoint} hidden aria-hidden="true"/>
        <div data-bearing="" className={f.bearing} aria-hidden="true"/>
        <div data-stick="" className={f.stick} hidden><div data-thumb=""/></div>
      </section>
      <div data-hud="" className={f.radar}>
        <button type="button" onClick={chart} aria-label="Star chart">
          {g.worlds.map((p,i)=>!p.dark&&<i data-threat={p.owner>=0&&p.owner!==g.civ} data-preview={info.preview===i} key={p.name} data-fleet={patrol(g,p)} style={{...jet(p.x,p.y),background:color(p)}}/>)}
          {lanes.contacts.filter(c=>c.kind!=="patrol").map(c=><i key={c.kind+c.id} data-pip={c.kind}
            style={jet(c.home.x/span.x*100,c.home.y/span.y*100)}/>)}
          <div data-locator=""><b/></div>
        </button>
        <small>Chart · <span data-speed="">0</span> km/s</small>
        <div className={f.engine} aria-hidden="true"><b>Boost</b><span><i data-fuel=""/></span></div>
      </div>
      <div data-hud="" className={f.scale}>
        <button type="button" className={f.scan} aria-keyshortcuts="Q" title="Pulse scanner · Q" onClick={()=>api.current?.scan()}>Scan</button>
        {lanes.contacts.some(c=>!["patrol","gate","yard"].includes(c.kind))&&<button type="button" className={f.find} aria-label="Find loot" aria-keyshortcuts="F" onClick={()=>api.current?.find()}><span>Find </span>loot</button>}
        <button type="button" aria-label="Zoom in" onClick={()=>api.current?.zoom(1.4)}><Plus size={18}/></button>
        <button type="button" aria-label="Zoom out" onClick={()=>api.current?.zoom(.72)}><Minus size={18}/></button>
      </div>
      <div data-hud="" className={f.target}>
        <small key={detail}>{detail}</small>
        <h2 aria-live="polite">{info.free?"Waypoint":site?.title??title(w,selected)}</h2>
        <div className={f.helm}>
          <button type="button" className={f.commit} aria-keyshortcuts={traveling?"Escape":"E"}
            onClick={()=>traveling?api.current?.cancel():api.current?.fly(selected)}>
            <span key={action}>{action}</span>
          </button>
          {g.worlds.some(p=>!p.seen&&!p.dark)&&<button type="button" aria-keyshortcuts="N"
            title="Preview unexplored stars, nearest first" onClick={()=>api.current?.next()}>Next star</button>}
        </div>
      </div>
      <div data-hud="" className={f.tips}><b>WASD</b> steer · <b>Shift</b> boost<br/><b>N</b> next star · <b>E</b> approach<br/><b>Q</b> scan · <b>F</b> loot · <b>Esc</b> stop</div>
    </>}
    <nav className={f.bar} aria-label="Empire">
      {!blocked&&!orbit&&<output data-scan-result="" hidden/>}
      <output><span key={update}>{update===prompt&&!orbit?<><span className={f.touch}>{prompt}</span><span className={f.mouse}>Click space to fly · Right-click to preview · Scout for 1 turn</span></>:update}</span></output>
      {(["Research","Shipyard","Diplomacy","Log"] as const).map(name=><button type="button" disabled={blocked&&name!=="Log"}
        key={name} onClick={()=>open(name)}>{name}</button>)}
    </nav>
    {!blocked&&!orbit&&<Dispatch game={g} act={act} open={open} rescue={()=>{
      const i=lanes.contacts.findIndex(c=>c.kind==="rescue");
      if(i>=0)api.current?.fly(i+coords.length);
    }}/>}
  </section>;
}
