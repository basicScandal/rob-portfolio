import type { Game, Move, Tech } from "./model";
import { advance, award, battle, claim, diplomacy, discover, faction, greeting, reply } from "./empires.ts";
import { answer, deliveries, stories, transmission } from "./encounters.ts";
import { buildError } from "./fleet.ts";
import { discoveries, discoveryScore, recover, recoveryError } from "./discoveries.ts";
import { shuffled, snapshot } from "./stellar.ts";

import {crewError,recruit,veterans} from "./crew.ts";
import {advanceVoyage,commerce,finish,metrics,mission,missionError,resolveDuel,broadcast} from "./voyage.ts";
export { create } from "./stellar.ts";

const cost=(g:Game)=>g.techs.includes("Planet Seeding") ? 0 : g.civ===0 ? 4 : 6;
const ready=(g:Game,t:Tech)=>!g.techs.includes(t.name)&&(!t.needs||g.techs.includes(t.needs));

export function objective(g:Game) {
  if(g.voyage&&g.voyage.goal!=="Classic")return metrics(g).progress[1];
  if (!g.limit) return "Explore freely. No turn limit.";
  if (g.mode==="Dominion") return "Reach "+g.target+" points by turn "+g.limit+".";
  return "Reach "+g.target+" points or ally with all three rivals by turn "+g.limit+".";
}

export function income(g:Game) {
  let alloy=1+commerce(g);
  let data=1+g.rivals.filter(r=>r.allied).length;
  if (g.techs.includes("Plasma Beam")) alloy+=3;
  if (g.techs.includes("Mass Driver")) alloy+=4;
  if (g.techs.includes("Spore Network")) data+=4;
  for (const w of g.worlds) {
    if (w.owner!==g.civ) continue;
    alloy+=w.alloy+Number(w.population>=4);
    data+=w.data+Number(w.population>=6);
  }
  return {alloy,data};
}

export function reason(g:Game,m:Move):string {
  if (g.ending) return "Campaign complete.";
  if (!m || typeof m!=="object") return "Unknown order.";
  if(g.voyage?.duel)return m.type==="battle"&&m.at===0&&["win","loss","retreat"].includes(m.result)?"":"Finish the battle first.";
  if (m.type==="answer") return g.event && Number.isInteger(m.choice) && g.event.choices[m.choice] ? "" : "No such reply.";
  if (g.event) return "Answer the transmission first.";
  if (["scout","settle","terraform","battle"].includes(m.type)
    && (!("at" in m)||!Number.isInteger(m.at)||!g.worlds[m.at]||g.worlds[m.at].dark)) return "Unknown system.";
  const metal=(n:number)=>g.alloy<n ? "Need "+(n-g.alloy)+" more alloy." : "";
  const data=(n:number)=>g.data<n ? "Need "+(n-g.data)+" more data." : "";
  switch(m.type) {
    case "crew": return crewError(g,m);
    case "mission": return missionError(g,m.order);
    case "recover": return recoveryError(g,m.id);
    case "wait": return "";
    case "scout": return g.worlds[m.at].seen ? "Already charted." : "";
    case "settle": {
      const w=g.worlds[m.at];
      if (g.voyage?.haven===m.at&&!g.voyage.artifacts.includes("Star key"))return "Defeat Guardian in Signals.";
      if (!w.seen) return "Survey this world first.";
      if (w.owner!==-1) return "Already settled.";
      return metal(cost(g));
    }
    case "terraform": {
      const w=g.worlds[m.at];
      if (w.owner!==g.civ) return "Select one of your colonies.";
      if (w.terraformed) return "Already terraformed.";
      if (!g.techs.includes("Terraforming")) return "Research Terraforming first.";
      return metal(8);
    }
    case "research": {
      const tech=g.tree.find(t=>t.name===m.name);
      if (!tech) return "Unknown technology.";
      if (g.techs.includes(m.name)) return "Already learned.";
      return ready(g,tech) ? data(tech.cost) : "Requires "+tech.needs+".";
    }
    case "trade":
    case "challenge":
    case "ally":
    case "warn": {
      const r=g.rivals.find(r=>r.civ===m.civ);
      const colonies=g.worlds.filter(w=>w.owner===m.civ);
      if (!r||!colonies.length) return "No rival outpost.";
      if (m.type==="challenge") return r.allied ? "Treaty in force." : "";
      if (!colonies.some(w=>w.seen)) return "Find an outpost first.";
      if (m.type==="trade") return data(3);
      if (m.type==="warn") return r.trust>=9 ? "Full trust." : data(5);
      if (r.allied) return "Already allied.";
      return r.trust>=3 ? metal(4) : "Need "+(3-r.trust)+" more trust.";
    }
    case "build": return buildError(g,m);
    case "battle": {
      const w=g.worlds[m.at];
      const r=g.rivals.find(r=>r.civ===w.owner);
      if (!w.seen||!r||r.allied) return "Select a rival colony outside your alliance.";
      if (m.result==="peace"&&r.trust<0) return "Relations too strained.";
      return ["win","loss","retreat","peace","surrender"].includes(m.result) ? "" : "Invalid outcome.";
    }
    default: return "Unknown order.";
  }
}

export function describe(g:Game,m:Move):string {
  switch(m.type) {
    case "recover": return recoveryError(g,m.id)||discoveries(g)[m.id].reward;
    case "mission":return m.order;
    case "crew":return "3 alloy · 1 turn";
    case "wait": return "1 turn";
    case "scout": return g.techs.includes("Warp Gates") ? "Chart up to two stars" : "Chart a star";
    case "settle": return cost(g)+" alloy · +5 points";
    case "terraform": return "8 alloy · +2 alloy & data per turn";
    case "research": return (g.tree.find(t=>t.name===m.name)?.cost ?? 0)+" data";
    case "warn": return "5 data · +2 trust";
    case "trade": return "3 data · +"+(m.civ===1 ? 8 : 6)+" alloy · +1 trust";
    case "ally": return "4 alloy · +8 points";
    case "challenge": return "Trace their signal · −2 trust";
    case "build": return m.cost+" alloy";
    case "battle": return "Contest colony";
    case "answer": return "No turn cost";
  }
}

function learn(g:Game,name:string) {
  g.techs.push(name);
  if (name==="Jump Drive") {
    for (let n=0;n<3;n++) {
      const at=g.worlds.findIndex(w=>!w.seen);
      if (at<0) break;
      discover(g,at);
    }
  } else if (name==="Fleet Broadcast") {
    for (const r of g.rivals) r.power=Math.max(1,r.power-2);
  } else if (name==="Dream Exchange") {
    for (const r of g.rivals) r.trust+=2;
  } else if (name==="Warp Foundry") g.alloy+=22;
}

function chart(g:Game,at:number) {
  const w=g.worlds[at];
  discover(g,at);
  const alloy=(g.techs.includes("Solar Sails") ? 5 : 0)+(w.feature==="Asteroid belt" ? 6 : 0);
  const data=(g.techs.includes("Gravity Lens") ? 5 : 0)+(w.feature==="Black hole" ? 7 : 0);
  g.alloy+=alloy;
  g.data+=data;
  const result=[w.name,w.feature];
  if (alloy) result.push("+"+alloy+" alloy");
  if (data) result.push("+"+data+" data");
  const relic=g.tree.find(t=>ready(g,t));
  if (w.feature==="Ancient ruins" && relic) {
    learn(g,relic.name);
    result.push("Recovered "+relic.name);
  }
  const r=g.rivals.find(r=>r.civ===w.owner);
  if (r) result.push(faction(r)+" territory");
  g.log.push(result.join(" · "));
}

function execute(g:Game,m:Exclude<Move,{type:"recover"}>) {
  switch(m.type) {
    case "wait":
      g.log.push("Shipyards ran a full production cycle.");
      break;
    case "scout": {
      g.position=m.at;
      chart(g,m.at);
      if (g.techs.includes("Warp Gates")) {
        const extra=g.worlds.findIndex(w=>!w.seen);
        if (extra>=0) chart(g,extra);
      }
      break;
    }
    case "settle": {
      const w=g.worlds[m.at];
      g.position=m.at;
      g.alloy-=cost(g);
      claim(w,g.civ,g.techs.includes("Planet Seeding") ? 4 : 1);
      if (w.feature==="Hidden lab"||w.kind===3) award(g,"Shadow IT");
      g.log.push(w.name+" settled."+((w.feature==="Hidden lab"||w.kind===3) ? " Covert research station online." : ""));
      break;
    }
    case "terraform": {
      const w=g.worlds[m.at];
      g.position=m.at;
      w.terraformed=true;
      w.alloy+=2;
      w.data+=2;
      g.alloy-=8;
      award(g,"Touch Grass");
      g.log.push("Rain falls on "+w.name+" for the first time in centuries.");
      break;
    }
    case "research": {
      const selected=g.tree.find(t=>t.name===m.name);
      if (!selected) return;
      g.data-=selected.cost;
      learn(g,m.name);
      const next=g.civ===1 && shuffled(g.seed+g.turn,g.tree.filter(t=>ready(g,t)))[0];
      if (next) learn(g,next.name);
      g.log.push("Discovered "+m.name+(next?" and "+next.name:"")+".");
      break;
    }
    case "build":
      g.alloy-=m.cost;
      if (m.replace===undefined) g.ships.push({...m.ship});
      else g.ships=g.ships.map(s=>s.id===m.replace ? {...m.ship} : s);
      g.log.push(m.ship.name+(m.replace===undefined ? " launched." : " refitted."));
      break;
    case "crew":recruit(g,m);break;
    case "mission":break;
    case "battle": if(g.voyage?.duel)resolveDuel(g,m);else battle(g,m);break;
    case "answer": break;
    default: diplomacy(g,m);
  }
}

function conclude(g:Game,spentTurn:boolean) {
  const allies=g.rivals.filter(r=>r.allied).length;
  const colonies=g.worlds.filter(w=>w.owner===g.civ).length;
  g.score=g.worlds.filter(w=>w.seen).length+colonies*5+g.techs.length*4+allies*8+discoveryScore(g);
  if(g.voyage&&finish(g,spentTurn))return;
  if (!g.limit) return;
  const union=g.mode!=="Dominion"&&allies===3;
  g.won=union||g.score>=g.target;
  if (g.won) {
    g.ending=union ? "The four flags fly together" : "A new constellation";
    if (!allies) award(g,"Zero Trust");
  } else if (spentTurn&&g.turn===g.limit) g.ending="The council adjourns";
}

// Charge before production. Only colonies and technologies held at the start pay out.
export function play(original:Game,m:Move):Game {
  if (reason(original,m)) return original;
  const g=structuredClone(original);
  if(m.type==="mission"){
    mission(g,m.order);
    if(!g.voyage?.duel)conclude(g,false);
  }else if (m.type==="recover") {
    recover(g,m.id);
    if(g.voyage){
      const v=g.voyage;
      if(m.id===2&&v.rescue==="open"){
        v.rescue="saved";g.data+=3;v.artifacts.push("Ibis flight recorder");
        g.log.push("Ibis safe · +3 bonus data. The pilot heard the stars fall silent.");
      }
      if(m.id===1)v.artifacts.push("Glass astrolabe");
    }
    conclude(g,false);
  } else if (m.type==="answer") {
    if (g.event?.civ!==undefined) reply(g,g.event.civ,m.choice);
    else if(g.event?.choices[0]?.startsWith("Decode the transmission")){
      if(m.choice===0)g.data+=5;else g.alloy+=6;
      g.log.push(g.event.choices[m.choice]);
    }else answer(g,m.choice);
    g.event=null;
  } else {
    const earnings=income(g);
    execute(g,m);
    veterans(g,original,m);
    g.alloy+=earnings.alloy;
    g.data+=earnings.data;
    advance(g);
    for (const world of g.worlds) {
      if (world.owner<0) continue;
      const rapid=world.owner===g.civ&&g.techs.includes("Pollen Cloud");
      if (rapid||g.turn%3===0) world.population=Math.min(8,world.population+1);
    }
    if(g.voyage)advanceVoyage(g,m);
    g.frames.push(snapshot(g));
    g.frames=g.frames.slice(-64);
    conclude(g,true);
    if (!g.ending) {
      const first=m.type==="scout" && g.rivals.find(r=>r.civ===g.worlds[m.at].owner &&
        !original.worlds.some(w=>w.owner===r.civ && w.seen));
      const alert=broadcast(g);
      if(alert)g.event=alert;
      else if (first) g.event=greeting(first);
      else if (g.turn%4===3) {
        const deck=shuffled(g.seed+"stories",stories.map((_,i)=>i));
        g.event=transmission(deck[Math.floor(g.turn/4)%deck.length]);
      }
      g.turn++;
      deliveries(g);
    }
  }
  g.log=g.log.slice(-64);
  return g;
}
