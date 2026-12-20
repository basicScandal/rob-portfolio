import type { Game } from "./model";
import { buildMove, starter } from "./fleet.ts";
import { shuffled } from "./stellar.ts";

export type Discovery = {
  kind:"salvage"|"ruin"|"rescue"|"wreck"|"gate";
  title:string;
  reward:string;
  claimed:boolean;
};

// The first four positions are permanent save IDs. Gates are routes, never prizes.
const prizes=4;
export function validRecoveries(ids:unknown):ids is number[] {
  return Array.isArray(ids) && ids.length<=prizes && new Set(ids).size===ids.length &&
    ids.every(id=>Number.isInteger(id)&&id>=0&&id<prizes);
}
export function discoveryScore(g:Game) {
  return g.recovered?.length ?? 0;
}

type Site = Pick<Discovery,"kind"|"title"> & {
  alloy?:number; data?:number; technology?:string; ship?:string;
};
function sites(g:Game):Site[] {
  // Only base technologies are in the cache. Advanced ones can change territory
  // or reveal worlds, which would otherwise invalidate the flight score preview.
  const cache=shuffled(g.seed+"relic",g.tree.filter(t=>!t.needs));
  const tech=cache.find(t=>!g.techs.includes(t.name));
  return [
    {kind:"salvage",title:"Salvage field",alloy:5},
    {kind:"ruin",title:"Ancient ruins",...(tech?{technology:tech.name}:{data:8})},
    {kind:"rescue",title:g.voyage?.rescue==="lost"?"Abandoned beacon":"Distress call",data:5},
    {kind:"wreck",title:"Derelict scout",...(g.ships.length<5?{ship:"Wayfarer"}:{alloy:4})},
    {kind:"gate",title:"Wormhole A"},
    {kind:"gate",title:"Wormhole B"},
  ];
}
function reward(s:Site) {
  if(s.kind==="gate")return "Free passage";
  if(s.technology)return s.technology+" · +5 points";
  const loot=s.ship?s.ship+" joins":s.alloy?"+"+s.alloy+" alloy":"+"+s.data+" data";
  return loot+" · +1 point";
}
export function discoveries(g:Game):Discovery[] {
  return sites(g).map((s,id)=>{
    const claimed=g.recovered?.includes(id) ?? false;
    return {kind:s.kind,title:s.title,claimed,reward:claimed?"Recovered":reward(s)};
  });
}

export function recoveryError(g:Game,id:number) {
  if(!Number.isInteger(id)||id<0||id>=prizes)return "No cargo here.";
  return g.recovered?.includes(id)?"Already recovered.":"";
}

// The engine checks the order before passing a cloned campaign here.
export function recover(g:Game,id:number) {
  const site=sites(g)[id];
  g.recovered=[...g.recovered??[],id];
  g.alloy+=site.alloy??0;
  g.data+=site.data??0;
  if(site.technology)g.techs.push(site.technology);
  if(site.ship)g.ships.push(buildMove(g,{...starter(0),name:site.ship}).ship);
  const action=site.kind==="rescue"&&g.voyage?.rescue!=="lost"?"Crew rescued":site.title;
  g.log.push(action+" · "+reward(site));
}
