"use client";

import { memo, useEffect, useRef } from "react";
import { Vessel } from "./Art";
import { Pixels, accents } from "./Pixels";
import s from "./driftArt.module.css";

export type DriftKind = "salvage" | "ruin" | "rescue" | "wreck" | "gate" | "freighter" | "patrol" | "yard" | "rocks";
const night="#10162c", steel="#4d5b7b", chrome="#a5c1dd", white="#fffce6";
const ochre="#9e502d", amber="#ffad47", gold="#ffea8c", ice="#6df8ff", blue="#458acc";

// All coordinates are on a 48-pixel plate. Lights have a separate exposure.
function salvage(p:Pixels,light:Pixels) {
  p.poly(night,6,15,22,7,40,14,40,32,23,42,6,33);
  p.poly(amber,7,16,22,8,39,15,23,23);
  p.poly(ochre,7,16,23,23,23,40,7,32);
  p.poly("#623042",23,23,39,15,39,31,23,40);
  for(const d of [0,10]){
    p.poly(gold,7+d,16-d/2,11+d,14-d/2,27+d,21-d/2,23+d,23-d/2);
    p.poly(amber,8+d,17+d/2,12+d,19+d/2,12+d,33+d/2,8+d,31+d/2);
    p.poly(ochre,25+d,23-d/2,29+d,21-d/2,29+d,35-d/2,25+d,37-d/2);
  }
  p.poly(white,7,15,23,22,23,24,7,17);
  p.poly(amber,23,22,39,14,39,16,23,24);
  p.rect(night,12,23,7,7);light.rect(gold,13,24,5,3);
  p.rect(gold,4,9,3,3);p.rect(amber,39,35,4,4);
  light.rect(white,37,6,1,7);light.rect(white,34,9,7);
  light.rect(gold,5,36,2,2);
}

function ruin(p:Pixels,light:Pixels) {
  const violet="#5d4cc2",dusk="#2d275b";
  for(let i=0;i<3;i++) {
    const x=5+i*3,y=37-i*4;
    p.rect(dusk,x,y,48-x*2,5);
    p.rect(violet,x,y,48-x*2,2);
    p.rect(ice,x+1,y,6,1);
  }
  for(const x of [8,33]){
    p.poly(violet,x,30,x-2,16,x+6,22,x+6,30);
    p.rect(dusk,x+2,22,4,8);p.rect(ice,x,19,1,8);
  }
  p.poly(blue,14,17,24,2,34,17,30,29,18,29);
  p.poly(ice,14,17,24,2,24,27,18,26);
  p.poly("#ddffff",14,17,24,2,20,16);
  p.poly("#2468b3",24,27,34,17,24,15);
  p.poly(white,18,16,24,9,30,16,24,23);
  light.oval(violet,24,16,3,4);
  light.oval(white,24,16,1,2);
  for(let x=18;x<=30;x+=6)light.rect(ice,x,28,2,8);
  light.rect(ice,34,9,2,2);light.rect(white,8,12,2,2);
}

function rescue(p:Pixels,light:Pixels) {
  const red="#ff5263",blood="#952c4a";
  for(const d of [0,1]){
    const x=10+d*21;
    p.rect(blood,x,28,7,11);p.rect(red,x,28,5,7);p.rect(white,x,29,5,2);
    p.rect(steel,x+1,39,5,2);
  }
  p.oval(steel,24,30,11,13);
  p.oval(chrome,24,28,10,12);
  p.oval(white,23,26,8,10);
  p.rect(night,18,20,12,4);p.rect(ice,19,20,7,2);
  p.rect(red,22,26,4,10);p.rect(red,19,29,10,4);
  p.rect(steel,21,13,6,3);
  p.oval(blood,24,11,3);light.oval(red,24,11,3);light.rect(white,23,9,2,2);
  for(const x of [1,-1])for(const d of [0,6]){
    const a=24+x*(7+d);
    light.poly(red,a,5,a+3*x,4,a+6*x,11,a+3*x,18,a,17,a+3*x,11);
  }
}

function wreck(p:Pixels,light:Pixels) {
  // Two fractured hull sections and a trail of exposed reactor cores.
  p.poly(steel,13,23,16,15,34,8,41,6,38,13,30,22,34,30,29,35,23,24,17,28);
  p.poly(chrome,13,22,18,15,41,6,33,13,23,18,19,22);
  p.poly(white,21,14,41,6,30,12);
  p.poly(blue,25,17,38,10,33,15);
  p.poly(ochre,17,21,26,18,20,26,17,25);
  p.poly(night,18,23,25,21,22,25,16,28);
  p.poly(steel,4,27,8,23,15,27,14,31,18,31,19,36,12,42,5,36,9,31);
  p.poly(chrome,4,27,8,23,15,27,12,29);
  p.rect(blue,9,33,5,3);p.rect(ochre,14,30,3,6);
  for(const [x,y] of [[18,25],[15,30],[21,22],[25,30],[10,17],[24,37],[31,29]]){
    p.rect("#78343a",x-2,y-2,4,4);light.rect(amber,x-1,y-1,3,2);light.rect(white,x,y);
  }
  p.rect(chrome,10,11,3,2);p.rect(steel,30,40,4,2);p.rect(chrome,39,22,2,3);
}

function gate(p:Pixels,light:Pixels) {
  // Bright inward spiral arms taper into a clipped dark core.
  const palette=["","#372362","#573eab","#844ddd","#bc79ff","#f4cfff","#fffcec"];
  for(let y=0;y<48;y++)for(let x=0;x<48;x++){
    const u=x-23.5,v=y-23.5,r=Math.hypot(u,v);
    if(r>23)continue;
    if(r<8){p.rect("#050718",x,y);continue}
    const a=Math.atan2(v,u);
    const wave=Math.cos(4*a+10*Math.log(r));
    const wisps=Math.sin(8*a+3*r);
    const k=Math.floor(5.6-(r-8)*.36+wave*1.7+wisps*.8);
    if(k>0)p.rect(palette[Math.min(6,k)],x,y);
    if(r<9||k>6)light.rect(white,x,y);
  }
}

function freighter(p:Pixels,light:Pixels){
  p.rect(night,8,14,29,20);p.rect(chrome,11,20,31,7);
  p.poly(steel,33,15,39,15,46,21,46,27,39,33,33,33);
  p.poly(white,33,15,39,15,46,21,39,22,33,19);
  p.rect(ice,39,22,6,3);
  p.rect(blue,7,16,6,16);p.rect(chrome,8,15,3,16);
  for(const y of [12,25])for(const x of [13,20,27]){
    p.rect(ochre,x,y,6,11);p.rect(amber,x,y,5,7);
    p.rect(gold,x,y,6,2);p.rect(ochre,x+2,y+2,1,4);
  }
  for(const y of [17,27]){
    p.rect(steel,5,y,6,4);p.rect(ice,4,y,2,4);
    light.rect(ice,0,y+1,4,2);light.rect(white,3,y+1,3,2);
  }
}

function yard(p:Pixels,light:Pixels,civ:number){
  const lamp=accents[civ]??ice;
  // Foreshortened dry dock on either side of the central mast.
  for(const y of [20,26]){
    p.oval(night,24,y,21,10);
    p.oval(steel,24,y-2,21,10);
    p.oval(chrome,24,y-3,20,9);
    p.oval(night,24,y-3,16,6);
    p.oval("",24,y-2,15,5);
    for(const x of [7,16,30,39])light.rect(lamp,x,y+(x===7||x===39?5:8),3,2);
  }
  p.rect(steel,23,2,2,42);p.rect(white,22,6,2,26);
  p.rect(steel,19,12,10,23);p.rect(chrome,20,12,4,20);
  for(const y of [10,18,31]){
    p.rect(night,16,y,16,6);p.rect(chrome,16,y,16,2);
    p.rect(amber,17,y+2,4,4);light.rect(lamp,23,y+3,7);
  }
  light.rect(lamp,22,1,4,3);p.rect(lamp,21,40,6,2);
}

function rocks(p:Pixels) {
  for(const [x,y,r] of [[8,27,4],[27,33,7],[35,14,6],[15,16,10],[9,39,2],[43,26,3],[30,6,2]]){
    p.poly("#40394f",x-r,y-2,x-2,y-r,x+r-1,y-r+2,x+r,y+3,x+2,y+r,x-r+2,y+r-2);
    p.poly("#8e8093",x-r,y-2,x-2,y-r,x+r-1,y-r+2,x+2,y+2,x-r+2,y+r-2);
    p.poly("#d4c5c2",x-r,y-2,x-2,y-r,x+r-1,y-r+2,x-3,y-2);
    if(r>=5){
      p.oval("#564757",x,y-2,2);p.rect("#b8a8aa",x-1,y,3);
      p.rect("#261e3a",x+2,y+2,3,2);
    }
  }
}

const draw={salvage,ruin,rescue,wreck,gate,freighter,yard,rocks};

export const DriftArt=memo(function DriftArt({kind,civ=0}:{kind:DriftKind;civ?:number}){
  const node=useRef<SVGSVGElement>(null);
  useEffect(()=>{
    const art=node.current;
    if(!art || !("IntersectionObserver" in window))return;
    let visible=false;
    const sync=()=>art.toggleAttribute("data-lit",visible&&!document.hidden);
    const observer=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync()});
    observer.observe(art);
    document.addEventListener("visibilitychange",sync);
    return ()=>{observer.disconnect();document.removeEventListener("visibilitychange",sync)};
  },[]);
  const p=new Pixels(48,48),light=new Pixels(48,48);
  if(kind!=="patrol")draw[kind](p,light,civ);
  return <svg ref={node} aria-hidden="true" viewBox="0 0 48 48" className={s.sprite} data-sprite={kind} shapeRendering="crispEdges">
    {kind==="patrol"?<>
      <svg aria-hidden="true" x="0" y="1" width="19" height="13"><Vessel civ={civ} hull="Scout"/></svg>
      <svg aria-hidden="true" x="0" y="34" width="19" height="13"><Vessel civ={civ} hull="Scout"/></svg>
      <svg aria-hidden="true" x="6" y="10" width="42" height="28"><Vessel civ={civ} hull="Frigate"/></svg>
    </>:<g className={kind==="gate"?s.spiral:undefined}>
      {p.paths()}
      <g className={s.light}>{light.paths()}</g>
    </g>}
  </svg>;
});
