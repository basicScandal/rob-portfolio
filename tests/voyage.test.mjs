import assert from "node:assert/strict";
import test from "node:test";
import {create,play,reason} from "../src/app/galaxy/beyond/engine.ts";
import {begin,commerce,theatre,weeklyGoal} from "../src/app/galaxy/beyond/voyage.ts";
import {blank,record,restore} from "../src/app/galaxy/beyond/records.ts";
import {auto,buildMove,engage,forces,starter} from "../src/app/galaxy/beyond/fleet.ts";

const start=(goal="Classic",civ=0,mode="Frontier",seed="BEACON")=>begin(create(mode,seed,civ),goal);
const crisis=()=>start("Survivor",2,"The Silence");
const order=order=>({type:"mission",order});
const wait={type:"wait"};
function step(g,m,choice=0){
  assert.equal(reason(g,m),"",JSON.stringify([g.turn,m]));
  const copy=structuredClone(g);
  const n=play(g,m);
  assert.deepEqual(copy,g);
  return n.event?play(n,{type:"answer",choice}):n;
}
function pass(g,t){
  while(!g.ending&&g.turn<t)g=step(g,wait);
  return g;
}
function duel(g,type){
  const n=step(g,order(type));
  const file=restore(JSON.stringify({...record(blank(),n),fight:0}));
  assert.equal(file.game.voyage.duel,type);
  const f=forces(theatre(file.game),0);
  const c=auto(engage(f),f);
  return step(file.game,{type:"battle",at:0,result:c.result});
}
test("The Silence advances with orders, stays through reloads and has a lose state",()=>{
  const g=crisis();
  assert.equal(play(g,order("The Silence")),g);
  const n=pass(g,12);
  assert.equal(n.voyage.lost.length,2);
  for(const i of n.voyage.lost){
    assert.equal(n.worlds[i].dark,true);
    assert.equal(play(n,{type:"settle",at:i}),n);
  }
  const end=pass(n,20);
  assert.equal(end.ending,"Sol goes quiet");
  assert.equal(end.won,false);
  assert.equal(end.turn,18);
});
test("Three distinct endings using a real auto battle, a gate and alliances",()=>{
  let g=crisis();
  for(let i=0;i<3;i++)g=step(g,buildMove(g,starter(0)));
  const n=pass(g,12);
  const end=duel(n,"The Silence");
  assert.equal(end.won,true);
  assert.equal(end.worlds[0].owner,n.civ);
  assert.match(end.ending,/Sol/);
  assert.equal(play(n,order("escape")),n);
  const exit=step(step(n,order("transit")),order("escape"));
  assert.match(exit.ending,/gate/);
  g=crisis();
  for(const r of g.rivals.slice(0,2)){
    g=step(g,{type:"scout",at:g.worlds.findIndex(w=>w.owner===r.civ)});
    g=step(g,{type:"trade",civ:r.civ});
    g=step(g,{type:"ally",civ:r.civ});
  }
  assert.match(step(pass(g,12),order("council")).ending,/relit/);
});
test("Explorer wins without a colony or research queue, and every calendar retains its own rules",()=>{
  for(let i=0;i<20;i++){
    let g=start("Explorer",i%4,"Frontier","MAP"+i);
    g=step(g,{type:"recover",id:1});
    while(!g.ending&&g.worlds.some(w=>!w.seen))g=step(g,{type:"scout",at:g.worlds.findIndex(w=>!w.seen)});
    assert.equal(g.won,true);
    assert.equal(g.worlds.filter(w=>w.owner===g.civ).length,1);
  }
  const day=begin(create("Daily","2026-12-19",0),"Conqueror",true,true);
  assert.equal(day.voyage.goal,"Classic");
  assert.equal(day.unlocked,false);
  const week=start("Classic",1,"Weekly");
  assert.equal(week.voyage.goal,weeklyGoal(week.seed));
  assert.notEqual(week.voyage.goal,"Classic");
});
test("Diplomat, Conqueror, Scientist and Industrialist goals each resolve independently",()=>{
  let g=start("Diplomat");
  for(const civ of g.rivals.map(r=>r.civ)){
    const at=g.worlds.findIndex(w=>w.owner===civ&&!w.seen);
    if(at>=0)g=step(g,{type:"scout",at});
    while(g.rivals.find(r=>r.civ===civ).trust<3)g=step(g,{type:"trade",civ});
    g=step(g,{type:"ally",civ});
  }
  assert.ok(g.won);
  g=start("Conqueror",2);
  for(const at of g.voyage.capitals){
    if(!g.worlds[at].seen)g=step(g,{type:"scout",at});
    g=step(g,{type:"battle",at,result:"win"});
  }
  assert.ok(g.won);
  g=start("Scientist",1);
  for(let i=0;i<18&&g.techs.length<6;i++){
    const tech=g.tree.find(t=>!reason(g,{type:"research",name:t.name}));
    g=step(g,tech?{type:"research",name:tech.name}:wait);
  }
  assert.ok(step(pass(g,23),order("sun")).won);
  g=start("Industrialist");
  for(let i=0;i<4;i++){
    const at=g.worlds.findIndex((w,j)=>w.owner<0&&!w.seen&&j!==g.voyage.haven&&j!==g.voyage.convoy?.to);
    g=step(g,{type:"scout",at});
    g=step(g,{type:"settle",at});
  }
  assert.ok(pass(g,23).won);
});
test("Rescue, ore, Guardian, trade raids and ship losses survive saves without duplicate loot",()=>{
  let g=step(crisis(),{type:"recover",id:2});
  assert.equal(g.voyage.rescue,"saved");
  g=step(g,order("mine0"));
  assert.equal(play(g,order("mine0")),g);
  const at=g.voyage.haven;
  g=step(g,{type:"scout",at});
  assert.match(reason(g,{type:"settle",at}),/Guardian/);
  g=step(g,buildMove(g,starter(0)));
  g=duel(g,"Guardian");
  assert.ok(g.voyage.artifacts.includes("Star key"));
  g=step(g,{type:"settle",at});
  assert.ok(commerce(g)>0);
  g=pass(g,6);assert.equal(commerce(g),0);
  g=step(g,order("pay"));
  assert.ok(commerce(g)>0);
  const file=restore(JSON.stringify(record(blank(),g)));
  assert.ok(file.archive.museum.includes("Star key"));
  assert.ok(file.archive.museum.includes("Ibis flight recorder"));
});
test("Colony fleets are forecast three turns ahead and can be recalled",()=>{
  const g=pass(crisis(),3);
  assert.equal(g.voyage.convoy.eta,6);
  const {to,civ}=g.voyage.convoy;
  const n=step(g,order("parley"));
  assert.equal(n.voyage.convoy,undefined);
  assert.equal(pass(n,6).worlds[to].owner,-1);
  assert.equal(pass(g,6).worlds[to].owner,civ);
});
test("Existing saves retain their rules and recorded flight position",()=>{
  const old=create("Frontier","BEACON",0);
  const original={...record(blank(),old),view:{x:120,y:320,zoom:1,heading:0}};
  const resumed=restore(JSON.stringify(original));
  assert.deepEqual(resumed.view,original.view);
  assert.deepEqual(step(resumed.game,wait),step(old,wait));
});
