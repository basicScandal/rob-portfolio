import type {Game} from "./model";
import {bounds,clamp,depart,distance,type Point} from "./pilot.ts";
import {shuffled} from "./stellar.ts";
import {discoveries} from "./discoveries.ts";

export type Contact={
  kind:"salvage"|"ruin"|"rescue"|"wreck"|"gate"|"patrol"|"yard";
  title:string; reward:string; id:number; home:Point; civ:number;
};
export type Route={from:Point;to:Point;civ:number;kind:"freighter"|"rocks"};
export function sector(g:Game,stars:Point[]){
  const span=bounds(stars.length),start=depart(stars[0]);
  // Reserve gaps in the original star field, independent of ownership or collection.
  const gaps:Point[]=[];
  for(let x=105;x<span.x-80;x+=72)
    for(let y=100;y<span.y-80;y+=72){
      const p={x,y};
      if(stars.every(s=>distance(p,s)>187)&&distance(start,p)>205)gaps.push(p);
    }
  let pool=shuffled(g.seed+"/lanes",gaps);
  const take=(origin?:Point,far=false)=>{
    const chosen=origin?pool.reduce((a,b)=>(distance(a,origin)-distance(b,origin))*(far?-1:1)>0?b:a):pool[0];
    pool=pool.filter(p=>distance(p,chosen)>224);
    return chosen;
  };
  const yard=take(stars[0]),salvage=take(start);
  const gate=take(start),exit=take(gate,true);
  const slots=[salvage,take(),take(),take(),gate,exit];
  // A shifting far gate changes return routes without moving any loot.
  if(g.voyage&&Math.floor((g.turn-1)/4)%2&&pool.length){
    const alternate=pool.filter(p=>distance(p,gate)>780&&pool.slice(0,5).every(rock=>distance(rock,p)>224));
    if(alternate.length)slots[5]=alternate[0];
  }
  const contacts:Contact[]=discoveries(g).flatMap((site,id)=>site.claimed?[]:[
    {...site,home:slots[id],id,civ:g.civ}
  ]);
  contacts.push({home:yard,id:0,kind:"yard",title:"Orbital yard",reward:"Dock for free",civ:g.civ});
  const traffic:Route[]=[];
  for(let n=0;n<5;n++){
    const from=take();
    traffic.push({from,to:from,civ:0,kind:"rocks"});
  }
  for(const r of g.rivals){
    const id=g.worlds.findIndex(w=>w.owner===r.civ&&(w.seen||g.mode==="Sandbox"));
    if(id===-1||r.allied)continue;
    contacts.push({kind:"patrol",id,title:"Rival patrol",reward:g.worlds[id].seen?"Intercept for free":"Uncharted · Scout for 1 turn",civ:r.civ,home:stars[id]});
  }
  const colonies=stars.filter((_,i)=>g.worlds[i].owner===g.civ);
  traffic.push({from:yard,to:stars[0],kind:"freighter",civ:g.civ});
  for(const to of colonies.slice(1,5))traffic.push({from:stars[0],to,civ:g.civ,kind:"freighter"});
  return {contacts,traffic,slots};
}

export type Sector=ReturnType<typeof sector>;
export function crossing(from:Point,to:Point,worlds:number){
  const span=bounds(worlds);
  const heading=Math.atan2(from.y-to.y,from.x-to.x);
  return {x:clamp(to.x+110*Math.cos(heading),50,span.x-50),
    y:clamp(to.y+110*Math.sin(heading),50,span.y-50),heading};
}

export function patrolPoint(anchor:Point,angle:number):Point{
  return {x:anchor.x+Math.cos(angle)*145,y:anchor.y+Math.sin(angle)*108};
}
