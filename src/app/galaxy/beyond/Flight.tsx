import Image from "next/image";
import {useLayoutEffect,useEffect,useEffectEvent,useMemo,useRef,useState,type CSSProperties,type RefObject} from "react";
import {ChevronLeft,Minus,Plus} from "lucide-react";
import {systems} from "../campaign";
import {Ambassador,Landscape,Vessel} from "./Art";
import {spectrum} from "./Chart";
import {drive,type FlightApi} from "./drive";
import {describe,income,objective,reason} from "./engine";
import {Orbit} from "./Orbit";
import {coordinates,depart,type Course} from "./pilot";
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

function Instruments({game:g}:{game:Game}){
  const gain=income(g);
  return <div className={f.status}>
    <div><small>{g.mode} · {g.seed}</small><p>{objective(g)}</p></div>
    <dl>
      <div><dt>Turn</dt><dd>{g.turn}{!!g.limit&&<small> / {g.limit}</small>}</dd></div>
      <div><dt>Score</dt><dd>{g.score}{!!g.target&&<small> / {g.target}</small>}</dd></div>
      <div><dt>Alloy</dt><dd>{g.alloy} <small>+{gain.alloy}</small></dd></div>
      <div><dt>Data</dt><dd>{g.data} <small>+{gain.data}</small></dd></div>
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
    window.addEventListener("keydown",key);
    root.addEventListener("wheel",scroll,{passive:false});
    return ()=>{window.removeEventListener("keydown",key);root.removeEventListener("wheel",scroll);};
  },[surface]);
  function execute(){
    if(why)return;
    act(move);change("surface");
  }
  return <div ref={node} tabIndex={-1} className={f.orbit} data-view={surface?"surface":"orbit"}>
    {surface?<div className={f.land}>
      <Landscape kind={w.kind} civ={Math.max(0,w.owner)} population={w.population} terraformed={w.terraformed} building={building}/>
    </div>:<div className={f.globe} data-arriving={view==="arriving"}><Orbit world={w} civ={g.civ} ships={g.ships} building={building}/></div>}
    <button type="button" className={f.back} onClick={leave}><ChevronLeft size={17}/> Fly out</button>
    <button type="button" className={f.descend} aria-label={surface?"Return to orbit":"Descend to surface"}
      onClick={()=>surface?change("orbit"):land()}/>
    <div className={f.location}>
      <small style={{color:color(w)}}>{surface?"Surface":"In orbit"} · {w.owner<0?"Unclaimed":civilizations[w.owner][0]}</small>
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
            {w.owner===-1?"Found colony":"Terraform"} <small>{why||describe(g,move)+" · 1 turn"}</small>
          </button>:<button type="button" onClick={()=>open("Shipyard")}>Shipyard</button>}
      <button type="button" onClick={()=>act({type:"wait"})}>Collect income <small>1 turn</small></button>
      {links[at]&&<a href={links[at]}>{letters[at]} ↗</a>}
    </div>
  </div>;
}

export function Flight(props:Props){
  const {game:g,act,choose,at,open,chart,sound}=props;
  const coords=useMemo(()=>coordinates(g.worlds),[g.worlds]);
  const [origin,setOrigin]=useState<CSSProperties>({});
  const [intro,opening]=useState(props.intro);
  const [close,zoom]=useState(false);
  const [info,set]=useState({near:at,target:-1,inRange:true});
  const field=useRef<HTMLElement>(null);
  const api=useRef<FlightApi|null>(null);
  const {position}=props;
  const selected=info.target<0?info.near:info.target;
  const w=g.worlds[selected];
  const traveling=info.target!==-1;
  const blocked=!!g.event;
  const dock=useEffectEvent((i:number)=>{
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
    opening(false);
    choose(i);
    if(!g.worlds[i].seen)act({type:"scout",at:i});
    else sound("scan");
    zoom(true);
  });
  const effect=useEffectEvent((cue:string)=>sound(cue));
  const orbit=close&&g.worlds[at].seen;
  useLayoutEffect(()=>{
    const root=field.current;
    if(!root||blocked||orbit)return;
    position.current??=depart(coords[at]);
    const pilot=position.current;
    const controller=drive({field:root,pilot,stars:coords,dock:i=>dock(i),sound:cue=>effect(cue),update:set});
    api.current=controller;
    root.focus({preventScroll:true});
    return ()=>{api.current=null;controller.dispose();};
  },[coords,blocked,orbit,at,position]);
  const leave=()=>{
    position.current=depart(coords[at]);
    sound("move");zoom(false);
  };
  return <section className={f.space} style={orbit?origin:undefined} aria-label="Flight deck">
    <Instruments game={g}/>
    {blocked?<Transmission game={g} act={m=>{
      if(g.event?.civ!==undefined && m.type==="answer" && m.choice===0){zoom(false);position.current=depart(coords[0]);}
      act(m);
    }}/>:orbit?<Approach {...props} leave={leave}/>:<>
      <section className={f.field} ref={field} tabIndex={-1} aria-label="Pilot your fleet with arrow keys or WASD" data-intro={intro}>
        <div data-sky="" className={f.sky}/>
        <div data-dust="" className={f.dust}/>
        {g.worlds.map((p,i)=><button type="button" key={p.name} className={f.body}
          aria-label={(p.seen?"Enter orbit around "+p.name:"Scout "+title(p,i)+" · 1 turn · "+spectrum(p)[0])+(patrol(g,p)?" · Fleet detected":"")}
          style={{"--tint":color(p)} as CSSProperties} data-system={i} data-seen={p.seen} onClick={()=>api.current?.fly(i)}>
          {p.seen?<Image src={"/first-light/"+(systems[p.terraformed?0:p.kind]??"home")+".png"} alt="" unoptimized width={200} height={200} draggable={false}/>:<i/>}
          {patrol(g,p)&&<strong className={f.patrol}><Vessel civ={p.owner} hull="Frigate"/></strong>}
          <span>{patrol(g,p)&&!p.seen?"Fleet · ":null}{p.seen&&p.owner>=0?(p.owner===g.civ?"◆ ":civilizations[p.owner][1]+" · "):""}{title(p,i)}</span>
        </button>)}
        <div className={f.ship} aria-hidden="true" data-vessel="">
          {g.ships.slice(0,4).map(v=><div key={v.id}><Vessel civ={g.civ} hull={v.hull} paint={v.paint}/></div>)}
        </div>
        <div data-bearing="" className={f.bearing} aria-hidden="true"/>
        <div data-stick="" className={f.stick} hidden><div data-thumb=""/></div>
      </section>
      <div className={f.radar}>
        <button type="button" onClick={chart} aria-label="Star chart">
          {g.worlds.map(p=><i key={p.name} data-fleet={patrol(g,p)} style={{...jet(p.x,p.y),background:color(p)}}/>)}
          <div data-locator=""><b/></div>
        </button>
        <small>Chart · <span data-speed="">0</span> km/s</small>
      </div>
      <div className={f.scale}>
        <button type="button" aria-label="Zoom in" onClick={()=>api.current?.zoom(1.4)}><Plus size={18}/></button>
        <button type="button" aria-label="Zoom out" onClick={()=>api.current?.zoom(.72)}><Minus size={18}/></button>
      </div>
      <div className={f.target}>
        <small>{traveling?"On course":patrol(g,w)?"Fleet detected":w.seen?w.feature:spectrum(w)[0]}</small>
        <h2>{title(w,selected)}</h2>
        <button type="button" className={f.commit} onClick={()=>traveling?api.current?.cancel():api.current?.fly(selected)}>
          {traveling?"Cancel flight":w.seen?info.inRange?"Enter orbit":"Fly to planet":"Scout · 1 turn"}
        </button>
      </div>
      <div className={f.tips}><b>WASD / arrows</b> steer · <b>B</b> boost<br/>Tap a star to scout · 1 turn<br/><b>E</b> approach · <b>+ / −</b> zoom</div>
    </>}
    <nav className={f.bar} aria-label="Empire">
      <output>{props.notice||(g.turn>1?g.log.at(-1):orbit?"Tap the landscape or planet to switch views.":g.mode==="Sandbox"?"Drag to fly · Scout a fleet to make contact · 1 turn":"Drag to fly · Tap a star to scout for 1 turn")}</output>
      {(["Research","Shipyard","Diplomacy","Log"] as const).map(name=><button type="button" disabled={blocked&&name!=="Log"}
        key={name} onClick={()=>open(name)}>{name}</button>)}
    </nav>
  </section>;
}
