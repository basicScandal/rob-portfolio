import type {Duel,Game,Goal,Move} from "./model";
import {shuffled} from "./stellar.ts";
import {fleetPower} from "./fleet.ts";

export const goals:Goal[]=["Classic","Explorer","Conqueror","Scientist","Diplomat","Industrialist"];
export const endings:Record<Goal,string>={
  Classic:"A new constellation", Explorer:"The last blank on the chart", Conqueror:"Three capitals under one flag",
  Scientist:"The first artificial sun", Diplomat:"The four flags fly together", Industrialist:"The golden shipping lanes", Survivor:"Daybreak",
};
const conditions=["Meteor rain","Open markets","Pulsar season"];
const secrets=["Mine three belts","Recruit two captains","Chart eight stars"];
export const forecast=(seed:string)=>shuffled(seed+"sky",conditions)[0];
export const effect=(sky:string)=>sky==="Meteor rain"?"Mining yields 6 alloy":sky==="Open markets"?"Double trade income":"Surveys yield 2 extra data";
export const weeklyGoal=(seed:string)=>shuffled(seed+"weekly",goals.slice(1))[0];
export function week(){
  const d=new Date();
  d.setUTCDate(d.getUTCDate()-(d.getUTCDay()+6)%7);
  return d.toISOString().slice(0,10);
}
export function begin(g:Game,goal:Goal="Classic",unlocked=false,charter=false){
  if(g.mode==="The Silence")goal="Survivor";
  else if(g.mode==="Weekly")goal=weeklyGoal(g.seed);
  else if(g.mode==="Sandbox"||g.mode==="Daily"||goal==="Survivor")goal="Classic";
  if(goal!=="Classic")g.target=0;
  const capitals=g.rivals.map(r=>g.worlds.findIndex(w=>w.owner===r.civ));
  const haven=shuffled(g.seed+"sanctum",g.worlds.flatMap((w,i)=>i>6&&w.owner<0?[i]:[]))[0];
  const shared=g.mode==="Daily"||g.mode==="Weekly";
  g.unlocked=unlocked&&!shared;
  const variant=charter&&g.unlocked&&(g.civ===0||g.civ===2);
  const orri=variant&&g.civ===0;
  if(variant&&g.civ===2){
    g.data-=2;g.alloy+=2;
    g.ships[0].name="Caldera";g.ships[0].paint="#ff674a";g.ships[0].xp=2;
  }
  if(orri){
    g.alloy-=3;g.data+=4;
    g.ships[0].name="Glasswing";g.ships[0].paint="#e3afff";
  }
  g.voyage={goal,capitals,haven,lost:[],mined:[],artifacts:[],charter:variant,
    weather:forecast(g.seed),secret:shuffled(g.seed+"secret",secrets)[0],rescue:"open",gate:false,
    pirates:false,raided:0,news:"Mayday from the Ibis. A rival tug will reach them on turn 4."};
  g.log.push(g.voyage.news);
  return g;
}

export function metrics(g:Game){
  const v=g.voyage!;
  const worlds=g.worlds.filter(w=>w.owner===g.civ);
  const colonies=worlds.filter(w=>w.population>=3).length;
  const capitals=v.capitals.filter(i=>g.worlds[i].owner===g.civ).length;
  const allies=g.rivals.filter(r=>r.allied).length,seen=g.worlds.filter(w=>w.seen&&!w.dark).length;
  const project=g.techs.length>=6&&g.data>=10;
  const n=g.worlds.length;
  const signals=v.artifacts.includes("Star key")||g.recovered?.includes(1);
  const progress={
    Explorer:[seen===n&&!!signals,`Chart ${seen}/${n} · ${signals?"Relic found":"Find ruins or defeat Guardian"}`],
    Conqueror:[capitals===3,`Capture capitals · ${capitals}/3 held`],
    Diplomat:[allies===3,`Sign treaties · ${allies}/3 allies`],
    Scientist:[false,`Artificial sun · ${g.techs.length}/6 techs · ${project?"Build in Signals":"Save 10 data"}`],
    Industrialist:[colonies>=5,`Population 3+ · ${colonies}/5 colonies`],
    Survivor:[false,g.turn<9?"The Silence · Prepare by turn 12":`${v.lost.length} dark · ${g.turn>=12?"Act in Signals":"Defend Sol by turn 18"}`],
    Classic:[false,""],
  } as const;
  return {project,allies,seen,progress:progress[v.goal]};
}
const news=(g:Game,line:string)=>{g.voyage!.news=line;g.log.push(line);};
function win(g:Game,ending:string){g.won=true;g.ending=ending;}
function artifact(g:Game,item:string){
  if(!g.voyage!.artifacts.includes(item))g.voyage!.artifacts.push(item);
}
export function finish(g:Game,spent:boolean){
  const v=g.voyage!;
  if(g.ending)return true;
  const {progress,seen}=metrics(g);
  if(!v.artifacts.includes("Cipher medal")&&[
    v.mined.length>=3,g.ships.filter(s=>s.captain!==undefined).length>=2,seen>=8
  ][secrets.indexOf(v.secret)]){
    artifact(g,"Cipher medal");g.data+=6;
    news(g,"Secret order complete · "+v.secret+" · +6 data");
  }
  if(v.goal==="Classic")return false;
  if(progress[0])win(g,endings[v.goal]);
  else if(spent&&g.turn>=g.limit)g.ending=v.goal==="Survivor"?"Sol goes quiet":"The council adjourns";
  return true;
}

export function missionError(g:Game,order:string){
  const v=g.voyage;
  if(!v||v.duel)return "Unavailable";
  const c=v.convoy;
  if(/^mine[0-4]$/.test(order))return v.mined.includes(Number(order[4]))?"Already mined":"";
  switch(order){
    case "transit":return v.gate?"Already crossed":"";
    case "ambush":return v.pirates||v.incident?"Route clear":"";
    case "Pirates":case "flee":case "pay":
      if(!v.pirates)return "No pirates";
      return order==="pay"&&g.alloy<4?"Need 4 alloy":"";
    case "Guardian":return !g.worlds[v.haven].seen?"Scout "+g.worlds[v.haven].name:v.artifacts.includes("Star key")?"Sanctum open":"";
    case "Invaders":return c?"":"No incoming fleet";
    case "parley":return !c?"No incoming fleet":g.data<5?"Need 5 data":"";
    case "sun":return v.goal==="Scientist"&&metrics(g).project?"":"Need 6 techs and 10 data";
    case "The Silence":case "council":case "escape":
      if(v.goal!=="Survivor"||g.turn<12)return "Opens on turn 12";
      if(order==="council"&&metrics(g).allies<2)return "Sign 2 alliances";
      if(order==="escape"&&(!v.gate||g.data<20))return "Cross a gate and save 20 data";
      return "";
    default:return "Unknown order";
  }
}
export function mission(g:Game,order:string){
  const v=g.voyage!;
  if(order.startsWith("mine")){
    v.mined.push(Number(order[4]));
    const n=v.weather==="Meteor rain"?6:3;
    g.alloy+=n;news(g,"Asteroid ore · +"+n+" alloy");
  }else if(order==="transit"){
    v.gate=true;artifact(g,"Gate compass");news(g,"Exit coordinates recorded.");
  }else if(order==="ambush"){
    v.pirates=true;v.incident="Pirates";news(g,"Pirates have cut the lane. Respond in Signals.");
  }else if(order==="parley"){
    const r=g.rivals.find(r=>r.civ===v.convoy!.civ)!;
    r.trust=Math.min(9,r.trust+2);g.data-=5;delete v.convoy;
    news(g,"A truce recalled the fleet. +2 trust");
  }else if(order==="pay"||order==="flee"){
    if(order==="pay")g.alloy-=4;
    else v.raided=g.turn+3;
    v.pirates=false;news(g,order==="pay"?"Convoy released · −4 alloy":"Fleet escaped. Trade suspended for 3 turns.");
  }else if(order==="sun"){
    g.data-=10;win(g,endings.Scientist);
  }else if(order==="council"){
    win(g,"Together we relit the stars");
  }else if(order==="escape"){
    g.data-=20;win(g,"The last convoy through the gate");
  }else v.duel=order as Duel;
}

// Build a combat-only view. Special battles never overwrite a real colony or treaty.
export function theatre(g:Game):Game{
  const v=g.voyage,d=v?.duel;
  if(!d)return g;
  const r=g.rivals.find(r=>r.civ===(d==="Invaders"?v.convoy?.civ:2))??g.rivals[0];
  const power=d==="The Silence"?12:d==="Guardian"?7:d==="Pirates"?4:r.power;
  return {...g,worlds:[{...g.worlds[0],owner:r.civ,name:d},...g.worlds.slice(1)],
    rivals:[{...r,power,trust:-1,allied:false}]};
}
export function resolveDuel(g:Game,m:Extract<Move,{type:"battle"}>){
  const v=g.voyage!,d=v.duel;
  delete v.duel;
  if(m.result!=="win"){
    if(m.result==="loss"){
      if(g.ships.length>1)g.ships.pop();else g.alloy=Math.max(0,g.alloy-5);
    }
    news(g,"Fleet fell back from "+d+".");return;
  }
  if(d==="Guardian"){
    const w=g.worlds[v.haven];w.feature="Sanctum";w.data+=3;
    artifact(g,"Star key");g.alloy+=10;news(g,"Sanctum unlocked · +10 alloy");
  }else if(d==="Pirates"){
    v.pirates=false;v.raided=0;g.alloy+=7;
    artifact(g,"Black pennant");news(g,"Trade lane secure · +7 alloy");
  }else if(d==="Invaders"){
    delete v.convoy;news(g,"Interception successful. Fleet dispersed.");
  }else if(d==="The Silence")win(g,"The night breaks over Sol");
}

export function broadcast(g:Game){
  if(g.voyage?.goal!=="Survivor")return;
  const record=[
    ["The last broadcast",g.voyage.news+" The static repeats the distress call from the Ibis."],
    ["A voice in the dark","The dead stars are transmitters. Their signal is converging on Sol. Open Signals to rally two allies, attack the source or evacuate through the gate."],
    ["One last sunrise","The shadow is crossing our orbit. Act in Signals before you spend turn 18."],
  ][[8,11,16].indexOf(g.turn)];
  if(record)return {title:record[0],body:record[1],choices:["Decode the transmission · +5 data","Salvage the relay · +6 alloy"]};
}

export function commerce(g:Game){
  const v=g.voyage;
  if(!v||v.pirates||g.turn<v.raided)return 0;
  return (v.weather==="Open markets"?2:1)*g.worlds.filter((w,i)=>i>0&&w.owner===g.civ).length;
}

export function advanceVoyage(g:Game,m:Move){
  const v=g.voyage!;
  if(g.ending)return;
  const t=g.turn+1;
  if(m.type==="scout"&&v.weather==="Pulsar season")g.data+=2;
  if(v.rescue==="open"&&t===4){
    v.rescue="lost";news(g,"A rival tug rescued the Ibis. Its crew left their beacon behind.");
  }
  const c=v.convoy;
  if(c){
    const r=g.rivals.find(r=>r.civ===c.civ)!;
    const w=g.worlds[c.to];
    if(r.allied||g.worlds[c.from].owner!==c.civ||w.dark||(c.war&&r.trust>=0)){
      delete v.convoy;news(g,"The fleet turned back.");
    }else if(t>=c.eta){
      if((c.war&&w.owner===g.civ&&fleetPower(g)<r.power)||(!c.war&&w.owner===-1)){
        w.owner=r.civ;w.population=1;w.seen=true;
        news(g,w.name+" fell under rival control.");
      }else news(g,"The fleet withdrew from "+w.name+".");
      delete v.convoy;
    }
  }
  if(!v.convoy&&t%5===3){
    const origins=g.rivals.filter(r=>g.worlds.some(w=>w.owner===r.civ)&&!r.allied);
    const r=origins.find(r=>r.trust<0)??shuffled(g.seed+t,origins)[0];
    const from=r&&g.worlds.findIndex(w=>w.owner===r.civ);
    const colony=g.worlds.findIndex((w,i)=>i>0&&w.owner===g.civ);
    const war=!!r&&r.trust<0&&colony>0;
    const to=war?colony:shuffled(g.seed+t,g.worlds.flatMap((w,i)=>!w.dark&&w.owner<0&&i!==v.haven&&i!==g.position?[i]:[]))[0];
    if(r&&to!==undefined){
      v.convoy={civ:r.civ,from,to,eta:t+3,war};
      news(g,(war?"Invasion":"Colony ship")+" approaching "+g.worlds[to].name+" in 3 turns.");
    }
  }
  if(t===6&&!v.incident){
    v.pirates=true;v.incident="Pirates";news(g,"Raiders demand a toll. Trade paused until you respond.");
  }
  if(v.goal==="Survivor"&&t>=9&&t<=18&&t%2===1){
    const home=g.worlds[0];
    const far=(i:number)=>Math.hypot(g.worlds[i].x-home.x,g.worlds[i].y-home.y);
    const i=g.worlds.flatMap((w,j)=>j&&!w.dark&&j!==v.haven&&j!==g.position?[j]:[]).sort((a,b)=>far(b)-far(a))[0];
    if(i!==undefined){
      const w=g.worlds[i];
      w.dark=true;w.owner=-1;w.population=0;w.seen=true;w.feature="Extinguished";
      if(v.convoy&&(v.convoy.to===i||v.convoy.from===i))delete v.convoy;
      v.lost.push(i);
      news(g,"The Silence · "+w.name+" has gone dark. No response on any band.");
    }
  }
}
