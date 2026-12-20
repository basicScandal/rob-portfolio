import type { Game, Mode, Tech, World } from "./model";
import { starter } from "./fleet.ts";

function random(seed:string) {
  let h=2166136261;
  for (const ch of seed) h=Math.imul(h ^ ch.charCodeAt(0),16777619);
  return () => {
    h=(Math.imul(1664525,h)+1013904223)>>>0;
    return h/4294967296;
  };
}

export function shuffled<T>(seed:string,items:T[]) {
  const result=[...items];
  const next=random(seed);
  for (let i=result.length-1;i>0;i--) {
    const j=Math.floor(next()*(i+1));
    [result[j],result[i]]=[result[i],result[j]];
  }
  return result;
}

const names = ["Sol Prime","Genesis","Forge","Nebula","Broadcast","Archive","Beacon","Serein",
  "Kestrel","Ember","Rook","Lyric","Nacre","Telos","Cinder","Mica","Fathom","Vale","Aster",
  "Kite","Eider","Morrow","Umbra","Quartz"];
const phenomena = ["Asteroid belt","Black hole","Ancient ruins","Ionic nebula","Cryo vault","Crystal tides",
  "Hidden lab","Solar forge","Spore forest","Trade winds","Dust rings","Deep ice"];

function galaxies(seed:string,count:number):World[] {
  const next=random(seed);
  const indices=names.slice(0,count).map((_,i)=>i);
  const cells=shuffled(seed+"positions",indices);
  const features=shuffled(seed+"features",phenomena);
  return indices.map(i=>{
    const row=Math.floor(cells[i]/4);
    const col=cells[i]%4;
    const x=Math.min(87,Math.max(13,15+col*23+(row%2?3:-3)+(next()-.5)*3));
    const y=11+row*73/(count/4-1)+(col%2?4:0)+next();
    const feature=i ? features[(i-1)%features.length] : "Home shipyard";
    const kind=i<7 ? i : Math.floor(next()*8);
    const alloy= i===0 ? 1 : Math.floor(next()*2)+Number(kind===2||feature==="Asteroid belt"||feature==="Solar forge");
    const data= i===0 ? 1 : Math.max(1-alloy, Math.floor(next()*2)+Number(kind===3||feature==="Ionic nebula"||feature==="Hidden lab"));
    return {name:names[i],kind,x:Math.round(x),y:Math.round(y),feature,alloy,data,
      seen:i===0,owner:-1,population:0,terraformed:false};
  });
}

type Discovery = [string,string];
const branches: [string,Discovery[],Discovery[]][] = [
  ["Propulsion",[
    ["Ion Drive","Fit an ion drive for two-space maneuvers."],
    ["Warp Gates","Each survey charts a second system."],
    ["Jump Drive","Immediately reveal up to three more stars."],
  ],[
    ["Solar Sails","Every scout brings back 5 extra alloy."],
    ["Gravity Lens","Every scout brings back 5 extra data."],
    ["Warp Foundry","Recover 22 alloy immediately."],
  ]],
  ["Weapons",[
    ["Pulse Laser","Fit a plasma lance for greater range and damage."],
    ["Plasma Beam","Solar mining adds 3 alloy per turn."],
    ["Star Lance","Unlock cruiser hulls at the shipyard."],
  ],[
    ["Fleet Broadcast","Intimidate all rivals. Reduce their power by 2."],
    ["Mass Driver","Earn 4 extra alloy per turn."],
    ["Signal Jammer","Rival military growth slows by half."],
  ]],
  ["Bioscience",[
    ["Terraforming","Transform a colony for +2 alloy and +2 data per turn."],
    ["Living Ships","Fit a living hull to repair damage in combat."],
    ["Planet Seeding","New colonies cost no alloy and start at population 4."],
  ],[
    ["Dream Exchange","Gain 2 trust with every rival."],
    ["Spore Network","Earn 4 extra data per turn."],
    ["Pollen Cloud","Colonies grow by one every turn."],
  ]],
];

function treeFor(seed:string):Tech[] {
  return branches.flatMap(([branch,fixed,rare]) => {
    const bonus = shuffled(seed+branch,rare)[0];
    return [...fixed,bonus].map(([name,detail],i)=>({
      branch,name,detail,cost:[5,14,26,32][i],needs: i ? fixed[i-1][0] : "",
    }));
  });
}

export function snapshot(g:Game) {
  return g.worlds.map(w=>w.dark?-3:w.seen ? w.owner : -2);
}

export function create(mode:Mode,seed:string,civ:number):Game {
  const [count,limit,target] = {
    "The Silence":[16,18,0], Weekly:[16,22,54], Daily:[12,14,36], Frontier:[16,24,54], Dominion:[24,42,95], Sandbox:[24,0,0],
  }[mode];
  const worlds=galaxies(seed,count);
  worlds[0].owner=civ;
  worlds[0].population=2;
  const capitals=shuffled(seed+"territories",worlds.slice(2)).slice(0,3);
  const rivals=[0,1,2,3].filter(i=>i!==civ).map((id,i)=>{
    capitals[i].owner=id;
    capitals[i].population=2;
    return {civ:id,trust:0,power:id===2 ? 5 : 3,research:0,allied:false,
      memory:["We seek a new home. Give our people room.","We will trade for maps, not metal.",
        "Keep your fleet outside our borders.","We heard your engines in the roots."][id]};
  });
  const g:Game = {
    mode,seed,civ,turn:1,limit,target,worlds,rivals,score:6,techs:[],tree:treeFor(seed),
    ships:[starter(civ)],alloy:8,data:3,position:0,frames:[],badges:[],event:null,ending:"",won:false,
    log:["Scout a star to find a new home. Every order earns alloy and data."],
  };
  g.frames.push(snapshot(g));
  return g;
}
