import type { Game, Move, Rival, World } from "./model";
import { civilizations } from "./records.ts";
import { shuffled } from "./stellar.ts";

export const faction = (r:Rival)=>civilizations[r.civ][1];

export function award(g:Game,badge:string) {
  if (!g.badges.includes(badge)) g.badges.push(badge);
}
export function claim(world:World, owner:number, population=1) {
  world.owner=owner;
  world.population=population;
  world.seen=true;
}

export function discover(g:Game,i:number) {
  const w=g.worlds[i];
  const rival=g.rivals.find(r=>r.civ===w.owner);
  const first=rival && !g.worlds.some(other=>other.owner===w.owner && other.seen);
  w.seen=true;
  if (first) g.log.push("First contact · "+faction(rival)+". “"+rival.memory+"”");
}

export function greeting(r:Rival) {
  return {
    civ:r.civ,
    title:civilizations[r.civ][4],
    body:[
      "Our settlers followed you here. Will you leave their new home in peace?",
      "Your scouts crossed our oldest survey line. Are you collecting maps or targets?",
      "Three batteries are tracking your ship. Explain yourself, captain.",
      "Your wake shakes the roots beneath our cities. Will you stand down?",
    ][r.civ],
    choices:["Withdraw to Sol Prime · +2 trust","Exchange maps · +3 data, +1 trust","Claim salvage · +8 alloy, −2 trust"],
  };
}

export function reply(g:Game,civ:number,choice:number) {
  const r=g.rivals.find(other=>other.civ===civ);
  if (!r) return;
  if (choice===0) {
    g.position=0;
    r.memory="You withdrew when we asked. You have our respect.";
  } else if (choice===1) {
    g.data+=3;
    r.memory="The stars you showed us will guide our captains.";
  } else {
    g.alloy+=8;
    r.memory="You took what was ours. We will collect the debt.";
  }
  r.trust=Math.min(9,Math.max(-3,r.trust+[2,1,-2][choice]));
  g.log.push(faction(r)+" · "+g.event?.choices[choice]);
}

export function diplomacy(g:Game,m:Extract<Move,{civ:number}>) {
  const r=g.rivals.find(f=>f.civ===m.civ);
  if (!r) return;
  let message="";
  switch(m.type) {
    case "trade":
      g.data-=3;
      g.alloy+=r.civ===1 ? 8 : 6;
      r.trust++;
      r.memory="We still use the charts you sold us.";
      message="Maps sold for "+(r.civ===1 ? 8 : 6)+" alloy. +1 trust.";
      break;
    case "warn":
      g.data-=5;
      r.trust+=2;
      award(g,"Responsible Disclosure");
      r.memory="Your warning saved our outer stations.";
      message="Flare warning received. +2 trust.";
      break;
    case "challenge": {
      const i=g.worlds.findIndex(w=>w.owner===r.civ&&!w.seen);
      if (i>=0) discover(g,i);
      r.trust-=2;
      r.memory="We remember your threats. Our guns are ready.";
      message=(i>=0 ? "Traced their reply to "+g.worlds[i].name : "Challenged their claim")+". −2 trust.";
      break;
    }
    case "ally": {
      g.alloy-=4;
      r.allied=true;
      r.memory="Our children will tell the story of this treaty.";
      message="Treaty signed. +1 data per turn.";
      const theirs=g.worlds.filter(w=>w.owner===r.civ);
      if (g.civ===3) {
        const joint=theirs.length>1 ? theirs[1] : g.worlds.find(w=>w.owner===-1&&!w.dark);
        if (joint) {
          claim(joint,g.civ);
          message+=" A new Choir colony on "+joint.name+".";
        }
      }
      break;
    }
  }
  g.log.push(faction(r)+" · "+message);
}

export function battle(g:Game,m:Extract<Move,{type:"battle"}>) {
  const w=g.worlds[m.at];
  const r=g.rivals.find(f=>f.civ===w.owner);
  if (!r) return;
  let note:string;
  switch(m.result) {
    case "win":
      claim(w,g.civ,Math.max(1,w.population-1));
      g.position=m.at;
      r.trust-=3;
      r.power=Math.max(3,r.power-1);
      r.memory="One day we will return to "+w.name+".";
      note="Our flag flies over the colony. −3 trust.";
      break;
    case "loss": {
      const ship=g.ships.length>1 ? g.ships.pop() : undefined;
      const fee=Math.min(5,g.alloy);
      if(!ship) g.alloy-=fee;
      note=ship ? ship.name+" lost in combat." : "Repairs cost "+fee+" alloy.";
      r.memory="We kept the wreckage of your attack.";
      break;
    }
    case "surrender": {
      const fee=Math.min(4,g.alloy);
      g.alloy-=fee;
      note="You surrender "+fee+" alloy.";
      r.memory="Your surrender spared both our crews.";
      break;
    }
    case "retreat":
      r.trust--;
      r.memory="Why did you send warships to our skies?";
      note="Fleet withdrawn. −1 trust.";
      break;
    case "peace":
      r.trust++;
      r.memory="Our captains remember the day you held fire.";
      note="Ceasefire. +1 trust.";
      break;
  }
  g.log.push(w.name+" · "+note);
}

export function advance(g:Game) {
  for (const r of g.rivals) {
    r.trust=Math.max(-3,Math.min(9,r.trust));
    const owned=g.worlds.filter(w=>w.owner===r.civ);
    if (!owned.length) continue;
    const before=r.research;
    r.research+=owned.length+(r.civ===1 ? 2 : 0);
    const threshold=g.techs.includes("Signal Jammer") ? 20 : 10;
    if (Math.floor(before/threshold)<Math.floor(r.research/threshold)) r.power=Math.min(8,r.power+1);
    if (!g.voyage && r.trust<=-2 && g.turn%6===0 && !r.allied) {
      const target=g.worlds.find((w,i)=>i>0&&i!==g.position&&w.owner===g.civ);
      const strength=g.ships.reduce((n,s)=>n+s.power,0);
      if (target && strength<r.power) {
        claim(target,r.civ);
        g.log.push(faction(r)+" took "+target.name+". Build more ships or restore trust.");
        r.trust=0;
        r.memory="The debt is settled.";
        continue;
      }
    }
    if (g.voyage) continue;
    const interval=[8,12,7,10][r.civ];
    if (owned.length>=4 || (g.turn+r.civ)%interval) continue;
    if (g.turn<=16 && g.worlds.filter(w=>w.owner===-1).length<=2) continue;
    const candidates=shuffled(g.seed+"claim"+g.turn,g.worlds).filter(w=>w.owner===-1&&w!==g.worlds[g.position]);
    const value=(w:World)=>r.civ===1 ? w.data : r.civ===2 ? w.alloy : w.data+w.alloy;
    const next=candidates.sort((a,b)=>value(b)-value(a))[0];
    if (!next) continue;
    next.owner=r.civ;
    next.population=1;
    if (next.seen || r.allied) {
      next.seen=true;
      g.log.push(faction(r)+" founded a colony on "+next.name+".");
    }
  }
}
