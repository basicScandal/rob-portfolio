import {Arrival,Helm} from "../FlightDeck";
import Image from "next/image";
import {useEffect,useState,type CSSProperties} from "react";
import {Vessel} from "./Art";
import {colors,civilizations,type Report} from "./records";
import {systems,worlds} from "../campaign";
import type {Game, World} from "./model";
import s from "./beyond.module.css";

type Atlas=Pick<Report,"worlds"|"civ">;
const ownerName=(id:number)=>id<0?"Unclaimed":civilizations[id][0];
const origin=(x:number,y:number)=>({left:x+"%",top:y+"%"});
const mineral=(kind:number)=>"/first-light/"+(systems[kind]??"home")+".png";
const letters="ABCDEFGHIJKLMNOPQRSTUVWXYZ";
export function spectrum(w:World) {
  if (["Ancient ruins","Black hole","Asteroid belt"].includes(w.feature)) return ["Anomalous signal","#cf8aff"];
  if(w.alloy>w.data)return ["Metal-rich signal","#ff9f63"];
  if(w.data>w.alloy)return ["Strong data signal","#66d6ff"];
  return ["Mixed signal","#fff2c0"];
}
function links(chart:Atlas) {
  const pairs=new Set<string>();
  return chart.worlds.flatMap((a,i)=> chart.worlds.map((b,j)=>({a,b,j,d:Math.hypot(a.x-b.x,a.y-b.y)}))
    .sort((x,y)=>x.d-y.d).slice(1,4).flatMap(({a,b,j})=>{
      const id=Math.min(i,j)+"-"+Math.max(i,j);
      if(pairs.has(id)) return [];
      pairs.add(id);
      return [<line key={id} x1={a.x+"%"} y1={a.y+"%"} x2={b.x+"%"} y2={b.y+"%"}/>];
    }));
}

export function Chart({game,at,choose,intro,frame,dispatch,echo}:{
  game:Game|Report;at:number;choose?:(n:number)=>void;intro?:boolean;frame?:number[];dispatch?:(i:number)=>void;echo?:string;
}) {
  const {worlds:stars,civ}=game;
  const home=stars[0],target=stars[at];
  const owners=frame??stars.map(w=>w.seen?w.owner:-2);
  const current="position" in game ? stars[game.position] : null;
  const ships="ships" in game ? game.ships : [];
  return <div className={s.viewport} data-large={stars.length>16}>
    <div className={s.map} data-arrival={intro||undefined} style={{transformOrigin:home.x+"% "+home.y+"%"}}>
      <svg className={s.routes} aria-hidden="true">
        <g stroke="#86b1e4" strokeOpacity=".42" strokeDasharray="2 5">{links(game)}</g>
        {owners.map((owner,i)=>owner<0?null:
          <ellipse key={stars[i].name} cx={stars[i].x+"%"} cy={stars[i].y+"%"} rx="11.5%" ry={stars.length>16?"9%":"12%"}
            fill={colors[owner]} fillOpacity=".095" stroke={colors[owner]} strokeOpacity=".45"/>)}
        {current && choose && <line x1={current.x+"%"} y1={current.y+"%"} x2={target.x+"%"} y2={target.y+"%"}
          stroke="#ffcd83" strokeDasharray="5 6" strokeWidth="1.5"/>}
      </svg>
      {stars.map((w,i)=>{
        const owner=owners[i], hidden=owner===-2;
        const title=hidden?"Signal "+letters[i]:w.name;
        const [signal,glint]=spectrum(w);
        const info=hidden?"Scout for one turn, "+signal:ownerName(owner);
        const style={...origin(w.x,w.y),"--light":glint,"--color":colors[owner]??"#c6e4ff"} as CSSProperties;
        const dot=<>{hidden?<i aria-hidden="true"/>:<Image unoptimized alt="" src={mineral(w.kind)} width="100" height="100"/>}
          <span>{owner>=0 && <b>{owner===civ?"◆":civilizations[owner][1][0]} </b>}{title}</span>
          {echo&&current===w&&<Arrival key={echo} text={echo}/>}</>;
        if(owner===-3)return <div key={w.name} style={style} className={s.star}>×</div>;
        if(w.dark&&!frame)return <button type="button" disabled key={w.name} className={s.star} style={style} aria-label={w.name+" extinguished"}>×</button>;
        return choose?<button type="button" className={s.star} key={w.name} data-star="" style={style} aria-pressed={i===at}
            aria-label={title+", "+info} title={hidden?signal+" · Scout for 1 turn":title+" · "+info}
            onClick={()=>hidden&&dispatch?dispatch(i):choose(i)} onKeyDown={e=>{
              const direction=["ArrowUp","ArrowRight","ArrowDown","ArrowLeft"].indexOf(e.key);
              if(direction<0)return;
              e.preventDefault();
              const dx=[0,1,0,-1][direction],dy=[-1,0,1,0][direction];
              const next=stars.map((p,j)=>({j,x:p.x-w.x,y:p.y-w.y})).filter(p=>p.x*dx+p.y*dy>5)
                .map(p=>({j:p.j,dist:Math.hypot(p.x,p.y)+Math.abs(p.y*dx-p.x*dy)*2})).sort((a,b)=>a.dist-b.dist)[0];
              if(next){choose(next.j);e.currentTarget.parentElement?.querySelectorAll("button")[next.j]?.focus({preventScroll:true});}
            }}>{dot}</button>:
          <div className={s.star} key={w.name} style={style}>{dot}</div>;
      })}
      {current && <div className={s.squad} aria-hidden="true" style={{transform:"translate("+current.x+"%,"+current.y+"%)"}}>
        {choose&&<Helm/>}
        {ships.slice(0,4).map((ship,i)=><div key={ship.id} style={{transform:"translate("+[0,-12,-12,-22][i]+"px,"+[0,-9,9,0][i]+"px)"}}>
          <Vessel hull={ship.hull} civ={civ} paint={ship.paint}/></div>)}
      </div>}
    </div>
    {intro && <div aria-hidden="true" className={s.departure} style={{transformOrigin:home.x+"% "+home.y+"%"}}>
      {systems.map(id=><Image key={id} alt="" unoptimized width="100" height="100" src={"/first-light/"+id+".png"}
        style={origin(worlds[id].x,worlds[id].y)}/>)}
    </div>}
  </div>;
}

export function Replay({report}:{report:Report}) {
  const last=report.frames.length-1;
  const [frame,seek]=useState(last);
  const [playing,setPlaying]=useState(false);
  useEffect(()=>{
    if (matchMedia("(prefers-reduced-motion: reduce)").matches || last<1) return;
    seek(0);setPlaying(true);
  },[last]);
  useEffect(()=>{
    if(!playing)return;
    if(frame>=last){setPlaying(false);return;}
    const timer=setInterval(()=>{if(!document.hidden)seek(n=>Math.min(last,n+1));},Math.max(160,4800/last));
    return ()=>clearInterval(timer);
  },[frame,last,playing]);
  return <>
    <Chart game={report} frame={report.frames[frame]} at={0}/>
    <div className={s.scrub}>
      <button type="button" onClick={()=>{if(frame===last)seek(0);setPlaying(!playing);}}>{playing?"Pause":"Replay"}</button>
      <input aria-label="Territory history" type="range" min={0} max={last} value={frame} onChange={e=>{setPlaying(false);seek(+e.target.value);}}/>
      <span>{frame+1} / {last+1}</span>
    </div>
    <p className={s.legend}>{colors.map((color,id)=><span key={color} style={{color}}>{id===report.civ?"◆":civilizations[id][1][0]} {civilizations[id][1]}</span>)}</p>
  </>;
}
