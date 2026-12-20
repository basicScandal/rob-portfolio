import type { Game, Move, Ship } from "./model";

export const captains=[
  {name:"Issa Reed",skill:"+2 fighter damage",risk:"−1 shield block"},
  {name:"Orun Vale",skill:"+3 hull",risk:"−1 missile"},
  {name:"Red Cinder",skill:"+2 laser damage",risk:"−2 hull"},
  {name:"Soft Rain",skill:"+1 shield block",risk:"−1 laser range"},
];
export const relics=[
  {name:"Vesper drones",skill:"+2 fighter damage"},
  {name:"Sunspike",skill:"+2 laser damage"},
  {name:"Echo warhead",skill:"+2 missile damage"},
];
type CrewOrder=Extract<Move,{type:"crew"}>;
export const captainName=(s:Ship)=>captains[s.captain??-1]?.name??"";
export const rank=(s:Ship)=>(s.xp??0)>=5?"Ace":(s.xp??0)>=2?"Veteran":"Rookie";

export function crewError(g:Game,m:CrewOrder) {
  if(!Number.isInteger(m.captain)||!captains[m.captain])return "Unknown captain.";
  if(!g.ships.some(s=>s.id===m.id))return "Ship no longer in service.";
  const busy=g.ships.find(s=>s.captain===m.captain);
  if(busy)return "Aboard "+busy.name;
  if(g.alloy<3)return "Need "+(3-g.alloy)+" more alloy.";
  return "";
}
export function recruit(g:Game,m:CrewOrder) {
  const ship=g.ships.find(s=>s.id===m.id);
  if(!ship||crewError(g,m))return;
  g.alloy-=3;
  ship.captain=m.captain;
  g.log.push(captainName(ship)+" took command of "+ship.name+". "+captains[m.captain].skill+" · "+captains[m.captain].risk+".");
}

export function crewStats(ships:Ship[]) {
  const active=(n:number)=>Number(ships.some(s=>s.captain===n));
  const armed=(n:number)=>Number(ships.some(s=>s.relic===relics[n].name));
  const veteran=Number(ships.some(s=>(s.xp??0)>=2));
  const ace=Number(ships.some(s=>(s.xp??0)>=5));
  const corsair=Number(ships.some(s=>s.hull==="Corsair"));
  const damage=ships.reduce((n,s)=>n+(s.damage??0),0);
  return {
    hp:veteran+3*active(1)-2*active(2)-corsair-damage,
    missiles:ace-active(1)+corsair,
    block:active(3)-active(0),range:-active(3),
    wing:2*(active(0)+armed(0)),plasma:2*(active(2)+armed(1)),salvo:2*armed(2),
  };
}

// Only survivors receive experience. Keep the roster separate from blueprints:
// loading a saved design cannot copy another vessel's service history.
export function veterans(g:Game,original:Game,m:Move) {
  if(m.type==="wait"){
    let repaired=0;
    for(const ship of g.ships){
      const n=Math.min(ship.damage??0,2);
      if(n){ship.damage=(ship.damage??0)-n;repaired+=n;}
    }
    if(repaired)g.log.push("Shipyard crews restored "+repaired+" hull.");
    return;
  }
  if(m.type!=="battle")return;
  const lost=original.ships.find(ship=>!g.ships.some(s=>s.id===ship.id));
  if(lost){
    const epitaph=[lost.name,rank(lost)+" · "+(lost.xp??0)+" XP",captainName(lost),original.voyage?.duel??original.worlds[m.at]?.name,"Turn "+original.turn].filter(Boolean).join(" · ");
    g.memorial=[epitaph,...g.memorial??[]].slice(0,24);
  }
  const lead=g.ships.reduce((a,b)=>a.power>=b.power?a:b);
  const wear=Number.isFinite(m.wear)?Math.min(3,Math.max(0,Math.ceil(m.wear??0))):Number(m.result==="loss")*3;
  if(wear){
    lead.damage=(lead.damage??0)+wear;
    g.log.push(lead.name+" · −"+wear+" hull. Collect income to repair.");
  }
  const xp=m.result==="win"?2:m.result==="loss"?1:0;
  if(!xp)return;
  for(const ship of g.ships){
    const before=rank(ship);
    ship.xp=(ship.xp??0)+xp;
    if(rank(ship)!==before)g.log.push(ship.name+" promoted to "+rank(ship)+" · "+ship.xp+" XP.");
  }
  // Powerful fleets always carry an artifact. Weaker fleets carry one on
  // certain routes. The same battle always yields the same salvage.
  const rival=original.rivals.find(r=>r.civ===original.worlds[m.at]?.owner);
  if(m.result!=="win"||((rival?.power??0)<5&&m.at%3!==0))return;
  const ship=g.ships.find(s=>!s.relic);
  const available=relics.filter(r=>!g.ships.some(s=>s.relic===r.name));
  if(!ship||!available.length)return;
  const prize=available[(m.at+original.turn)%available.length];
  ship.relic=prize.name;
  if(g.voyage&&!g.voyage.artifacts.includes(prize.name))g.voyage.artifacts.push(prize.name);
  g.log.push(ship.name+" recovered "+prize.name+" · "+prize.skill+".");
}
