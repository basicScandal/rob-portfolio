import type { Blueprint, Game, Move, Ship } from "./model";

import { crewStats } from "./crew.ts";

export const parts = {
  hull: ["Scout", "Frigate", "Cruiser", "Corsair"],
  weapon: ["Laser", "Plasma Lance", "Missile rack", "Fighter bay"],
  shield: ["Arc", "Phase"],
  engine: ["Impulse", "Ion Drive"],
  special: ["None", "Prototype", "Living hull"],
};
const gates: Record<string,string> = {
  Cruiser: "Star Lance", "Plasma Lance": "Pulse Laser", "Ion Drive": "Ion Drive", "Living hull": "Living Ships",
};
export const locked = (part:string, techs:string[], unlocked=false) =>
  part==="Corsair"&&!unlocked ? "a campaign victory" :
  gates[part] && !techs.includes(gates[part]) ? gates[part] : "";

export const systems = Object.keys(parts) as (keyof typeof parts)[];
export function spec(d:Blueprint) {
  const tier = d.hull==="Corsair" ? 1 : parts.hull.indexOf(d.hull);
  const load = (d.weapon==="Laser" ? 1 : 3) + (d.shield==="Arc" ? 1 : 3) +
    (d.engine==="Impulse" ? 1 : 2) + (d.special==="Living hull" ? 2 : 0);
  const capacity = 5 + tier*2;
  const prototype = d.special==="Prototype";
  const cost = 4 + tier*3 + load-3 + Number(prototype);
  const power = 2 + tier*2 + Math.ceil((load-3)/2) + Number(prototype);
  return {cost,power,load,capacity};
}
export function starter(civ:number):Ship {
  const d = { name:civ===2 ? "Anvil" : "Dawn", hull:civ===2 ? "Frigate" : "Scout",
    weapon:"Laser", shield:civ===2 ? "Phase" : "Arc", engine:"Impulse", special:"None", paint:"" };
  return {...d, id:1, power:spec(d).power};
}
export const fleetPower = (g:Game) => g.ships.reduce((n,s)=>n+s.power,0);
export function buildMove(g:Game,d:Blueprint,replace?:number):Extract<Move,{type:"build"}> {
  const old = g.ships.find(s=>s.id===replace);
  const {power,cost} = spec(d);
  const {hull,weapon,shield,engine,special,paint}=d;
  const service=old?{captain:old.captain,xp:old.xp,relic:old.relic}:{};
  return {type:"build", replace, cost:old ? Math.max(1,cost-Math.floor(spec(old).cost/2)) : cost,
    ship:{hull,weapon,shield,engine,special,paint,...service,name:d.name.trim(), power, id: replace ?? 1+Math.max(0,...g.ships.map(s=>s.id))}};
}
export function designOK(d:Blueprint) {
  return !!d && systems.every(k=>parts[k].includes(d[k])) && typeof d.name==="string" &&
    d.name.trim().length>0 && d.name.length<=24 && typeof d.paint==="string" && d.paint.length<=64;
}
export function buildError(g:Game,m:Extract<Move,{type:"build"}>) {
  if (!designOK(m.ship)) return "Choose valid parts and a ship name.";
  if (m.replace!==undefined && !g.ships.some(s=>s.id===m.replace)) return "Ship no longer in service.";
  for (const k of systems) {
    const need = locked(m.ship[k],g.techs,g.unlocked);
    if (need&&m.ship[k]==="Corsair") return "Win a campaign to unlock the Corsair.";
    if (need) return "Research "+need+" first.";
  }
  const {load,capacity} = spec(m.ship);
  if (load>capacity) return "Reactor overloaded. Change hull or remove modules.";
  const expected = buildMove(g,m.ship,m.replace);
  if (m.ship.damage!==undefined || m.ship.captain!==expected.ship.captain ||
      m.ship.xp!==expected.ship.xp || m.ship.relic!==expected.ship.relic) return "Invalid service history.";
  if (m.cost!==expected.cost || m.ship.power!==expected.ship.power || m.ship.id!==expected.ship.id) return "Invalid ship specifications.";
  return g.alloy<m.cost ? "Need "+(m.cost-g.alloy)+" more alloy." : "";
}

// A squadron maneuvers as one formation. Its ships contribute armor and
// weapon upgrades even when they aren't the lead vessel.
export const headings = ["North","East","South","West"];
export const arms = ["Laser","Missile","Fighters"] as const;
export type Attack = typeof arms[number];
export type Outcome = Extract<Move,{type:"battle"}>["result"];
export type Combat = {
  round:number; pilot:number; foe:number; hp:number; enemy:number; missiles:number;
  shield:number; guard:number; cooldown:number; log:string; result?:Outcome;
};
export const doctrines = ["Line defense","Flanking wing","Interceptor rush","Shield formation"];
// Only battles already in flight at upgrade use the original turn rules.
export function forces(g:Game,at:number,rules:1|2=2) {
  const rival = g.rivals.find(r=>r.civ===g.worlds[at].owner);
  const power = rival?.power ?? 4;
  const has = (name:string) => g.ships.some(s=>[s.weapon,s.engine,s.special,s.shield].includes(name));
  const lead = g.ships.reduce((a,b)=>a.power>=b.power ? a : b, g.ships[0] ?? starter(g.civ));
  const fleet = fleetPower(g);
  const crew=crewStats(g.ships);
  const rocks = at%2 ? [3,9,25,22,26] : [2,11,16,24,29];
  return {
    rules, lead, rival, rocks, power, hp: Math.max(1, 7+fleet+crew.hp+g.ships.length-3*Number(has("Prototype"))),
    enemy:7+power, strength:2+Math.floor(fleet/3),
    block:(has("Phase") ? 3 : 1)+crew.block, regen:Number(has("Living hull")), speed:has("Ion Drive") ? 2 : 1,
    range:(has("Plasma Lance") ? 5 : 4)+crew.range, plasma:(has("Plasma Lance") ? 2 : 0)+crew.plasma,
    missiles:(has("Missile rack") ? 4 : 2)+crew.missiles, wing:(has("Fighter bay") ? 3 : 0)+crew.wing,
    salvo:crew.salvo,
  };
}
export type Forces = ReturnType<typeof forces>;
export function engage(f:Forces):Combat {
  return {round:1,pilot:15,foe:19,hp:f.hp,enemy:f.enemy,missiles:f.missiles,shield:1,guard:3,cooldown:0,
    log:"Move to a marked square or fire. Asteroids block lasers on both sides."};
}
export const x = (cell:number)=>cell%7;
export const y = (cell:number)=>Math.floor(cell/7);
export const distance = (a:number,b:number)=>Math.abs(x(a)-x(b))+Math.abs(y(a)-y(b));
export function bearing(a:number,b:number) {
  const dx=x(b)-x(a), dy=y(b)-y(a);
  return Math.abs(dx)>=Math.abs(dy) ? (dx>0 ? 1 : 3) : (dy>0 ? 2 : 0);
}
function blocked(c:Combat,f:Forces) {
  const dx=x(c.foe)-x(c.pilot), dy=y(c.foe)-y(c.pilot);
  const span = Math.max(Math.abs(dx),Math.abs(dy));
  for (let i=1; i<span; i++) {
    if (f.rocks.includes(c.pilot+Math.round(dx*i/span)+7*Math.round(dy*i/span))) return true;
  }
  return false;
}
export const cells = Array.from({length:35},(_,i)=>i);
export function steps(c:Combat,f:Forces,enemy=false) {
  const from=enemy ? c.foe : c.pilot;
  const free = cells.filter(i=>i!==c.foe && i!==c.pilot && !f.rocks.includes(i));
  const near = free.filter(i=>distance(i,from)===1);
  return enemy || f.speed===1 ? near : free.filter(i=>near.includes(i) || near.some(j=>distance(i,j)===1));
}
export function shot(c:Combat,f:Forces,arm:Attack) {
  const flank = bearing(c.foe,c.pilot)!==c.guard;
  const bonus = flank || arm==="Fighters" ? 0 : -2;
  const d = distance(c.pilot,c.foe);
  if (arm==="Laser") return {damage:f.strength+1+bonus+f.plasma, reason:d>f.range ? "Out of range" : blocked(c,f) ? "Blocked" : ""};
  if (arm==="Missile") return {damage:f.strength+3+bonus+f.salvo, reason:!c.missiles ? "Empty" : d>6 ? "Out of range" : ""};
  return {damage:f.strength+f.wing+1, reason:c.cooldown ? "Ready in "+c.cooldown : ""};
}
// Pilot and rival occupy the same tactical cells in both live and manual play.
// A dash uses legal adjacent steps, so interceptors cannot jump through cover.
function approach(n:Combat,f:Forces) {
  return steps(n,f,true).sort((a,b)=>distance(a,n.pilot)-distance(b,n.pilot))[0] ?? n.foe;
}
export function move(c:Combat,f:Forces,command:number|Attack):Combat {
  if (c.result) return c;
  const n = {...c,round:c.round+1,cooldown:Math.max(0,c.cooldown-1)};
  if (typeof command==="number") {
    if (!steps(c,f).includes(command)) return c;
    n.pilot=command;
    n.log="Fleet moved.";
  } else {
    const {damage,reason}=shot(c,f,command);
    if (reason) return c;
    if (command==="Missile") n.missiles--;
    if (command==="Fighters") n.cooldown=2;
    n.enemy=Math.max(0,c.enemy-damage);
    n.log=command+" hit for "+damage+".";
    if (!n.enemy) return {...n,result:"win"};
  }
  // Missile fire every third exchange prevents indefinite stalemates behind cover.
  const salvo = c.round%3===0;
  const tactic=f.rules===2 ? f.rival?.civ : undefined;
  if(tactic===2 && !salvo && distance(n.foe,n.pilot)>1){
    n.foe=approach(n,f);
    n.log+=" Closing fast.";
  }
  const covered=blocked(n,f);
  if(!salvo && tactic===1 && (covered || c.round%3===2)){
    // Cross the pilot's shield axis, preferring the uncovered side.
    const rank=(i:number)=>Number(bearing(n.pilot,i)!==n.shield)*12+
      Math.abs(y(i)-y(n.pilot))*2-distance(i,n.pilot);
    n.foe=steps(n,f,true).sort((a,b)=>rank(b)-rank(a))[0] ?? n.foe;
    n.log+=" Wing flanking.";
  } else if(!salvo && tactic===3 && covered){
    n.enemy=Math.min(f.enemy,n.enemy+1);
    n.log+=" Screen repairs 1.";
  } else if (!salvo && (distance(n.foe,n.pilot)>4 || covered)) {
    n.foe=approach(n,f);
    n.log+=" Advancing.";
  } else {
    const braced = bearing(n.pilot,n.foe)===n.shield;
    const damage=Math.max(1,2+Math.floor(f.power/3)+Number(salvo)-(braced ? f.block : 0));
    n.hp=Math.max(0,n.hp-damage);
    n.log+=" Enemy "+(salvo ? "missile" : "laser")+" hit for "+damage+".";
    if (!n.hp) return {...n,result:"loss"};
    if (f.regen && n.hp>1 && damage>1) { n.hp++; n.log+=" Hull +1."; }
  }
  // Rivals anticipate the last known position, so a flank can beat their shield.
  n.guard=bearing(n.foe,c.pilot);
  return n;
}
// Spectator mode and Skip both use this same deterministic decision.
export function automatic(c:Combat,f:Forces) {
  const order:Attack[]=f.rules===2 && c.round===1 && blocked(c,f) ? ["Fighters","Missile","Laser"] : [...arms];
  const [best]=order.filter(arm=>!shot(c,f,arm).reason).sort((a,b)=>shot(c,f,b).damage-shot(c,f,a).damage);
  const command=best ?? steps(c,f).sort((a,b)=>distance(a,c.foe)-distance(b,c.foe))[0];
  const next=c.result ? c : move({...c,shield:bearing(c.pilot,c.foe)},f,command);
  return {command,next};
}
export function auto(c:Combat,f:Forces) {
  let n=c;
  for (let i=0;i<60 && !n.result;i++) n=automatic(n,f).next;
  return n;
}
