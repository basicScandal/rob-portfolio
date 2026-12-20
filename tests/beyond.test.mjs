import assert from "node:assert/strict";
import test from "node:test";
import {create,describe,income,play,reason} from "../src/app/galaxy/beyond/engine.ts";
import {stories,transmission} from "../src/app/galaxy/beyond/encounters.ts";
import {buildMove,starter} from "../src/app/galaxy/beyond/fleet.ts";
import {blank,record,restore} from "../src/app/galaxy/beyond/records.ts";

const scout=at=>({type:"scout",at});
const settle=at=>({type:"settle",at});
const research=name=>({type:"research",name});
const answer=choice=>({type:"answer",choice});
const wait={type:"wait"};
function step(g,m) {
  assert.equal(reason(g,m),"",JSON.stringify(m));
  assert.ok(describe(g,m));
  const copy=structuredClone(g);
  const next=play(g,m);
  assert.deepEqual(g,copy);
  assert.notEqual(next,g);
  return next;
}
function auto(g,m) {
  const next=step(g,m);
  return next.event ? step(next,answer(0)) : next;
}

test("Seeds fix the hidden galaxy for all civs and retain seven landmark systems",()=>{
  for (const [mode,count] of [["Daily",12],["Frontier",16],["Dominion",24],["Sandbox",24]]) {
    const a=create(mode,"2026-12-19",0);
    const b=create(mode,"2026-12-19",2);
    assert.deepEqual(create(mode,"2026-12-19",0),a);
    assert.notDeepEqual(create(mode,"2026-12-20",0).worlds,a.worlds);
    assert.equal(a.worlds.length,count);
    assert.equal(a.frames[0].filter(id=>id===-2).length,count-1);
    assert.deepEqual(a.worlds.slice(0,7).map(w=>w.name),["Sol Prime","Genesis","Forge","Nebula","Broadcast","Archive","Beacon"]);
    for (const [i,w] of a.worlds.entries()) {
      assert.ok(w.x>=13&&w.x<=87&&w.y>=11&&w.y<=89);
      assert.equal(w.x,b.worlds[i].x);
      assert.equal(w.y,b.worlds[i].y);
      assert.equal(w.feature,b.worlds[i].feature);
    }
    assert.equal(a.worlds[1].owner,-1);
    assert.equal(b.ships[0].hull,"Frigate");
  }
});

test("Invalid orders are inert. Colonies produce only after settlement",()=>{
  const fresh=create("Frontier","HELLO",0);
  for (const m of [null,{type:"scout"},settle(1),scout(0),scout(-1),answer(0),research("Warp Gates"),{type:"warn",civ:1}]) {
    assert.ok(reason(fresh,m));
    assert.equal(play(fresh,m),fresh);
  }
  const surveyed=step(fresh,scout(1));
  const g=step(surveyed,settle(1));
  assert.equal(g.alloy,surveyed.alloy+income(surveyed).alloy-4);
  assert.equal(g.data,surveyed.data+income(surveyed).data);
  assert.equal(g.worlds[1].owner,0);
  assert.ok(g.badges.includes("Shadow IT"));
  const science=step(create("Dominion","BEACON",1),wait);
  assert.equal(step(science,research("Ion Drive")).techs.length,2);
  const trained=auto(g,research("Terraforming"));
  const green=auto(trained,{type:"terraform",at:1});
  assert.equal(green.worlds[1].alloy,trained.worlds[1].alloy+2);
  assert.ok(green.badges.includes("Touch Grass"));
});

test("Each story has two distinct responses, free of turn costs, including delayed cargo",()=>{
  assert.ok(stories.length>=30);
  assert.equal(new Set(stories.map(([title])=>title)).size,stories.length);
  for (const i of stories.keys()) {
    const g={...create("Sandbox","SKY",2),event:transmission(i)};
    assert.equal(play(g,wait),g);
    assert.equal(play(g,answer(-1)),g);
    const a=step(g,answer(0));
    const b=step(g,answer(1));
    assert.equal(a.event,null);
    assert.equal(a.turn,g.turn);
    assert.equal(a.frames.length,g.frames.length);
    assert.notDeepEqual([a.alloy,a.data],[b.alloy,b.data]);
    assert.equal(play(b,answer(0)),b);
  }
  let g=step({...create("Sandbox","SKY",2),event:transmission(0)},answer(0));
  const arrival=g.pending[0];
  while (g.turn<arrival.turn) g=auto(g,wait);
  assert.ok(g.log.some(line=>line.includes(arrival.text)));
  assert.equal(g.pending.some(item=>item.turn===arrival.turn),false);
});

test("Contact, diplomacy, annexation and saved archives follow the same choices after reload",()=>{
  const g=create("Sandbox","REPLY",3);
  const at=g.worlds.findIndex(w=>w.owner===0);
  const contact=step(g,scout(at));
  assert.equal(contact.event.civ,0);
  const saved=restore(JSON.stringify(record(blank(),contact)));
  const accepted=step(saved.game,answer(1));
  assert.deepEqual(accepted,step(contact,answer(1)));
  assert.equal(accepted.rivals[0].trust,1);
  const warned=step(accepted,{type:"warn",civ:0});
  assert.ok(warned.badges.includes("Responsible Disclosure"));
  const treaty=auto(warned,{type:"ally",civ:0});
  assert.equal(treaty.rivals[0].allied,true);
  assert.equal(treaty.worlds.filter(w=>w.owner===3).length,2);
  const battle={type:"battle",at,result:"win"};
  assert.equal(play(treaty,battle),treaty);
  const war=step(contact,answer(2));
  assert.equal(war.rivals[0].trust,-2);
  assert.equal(step(war,battle).worlds[at].owner,3);
});

test("Ships can be commissioned and upgraded. Failed battles risk the newest ship",()=>{
  const g=create("Sandbox","SQUAD",0);
  const order=buildMove(g,starter(0));
  const launched=step(g,order);
  assert.equal(launched.ships.length,2);
  const upgraded=step(launched,buildMove(launched,{...order.ship,name:"Pearl"},order.ship.id));
  assert.equal(upgraded.ships.length,2);
  assert.equal(upgraded.ships[1].name,"Pearl");
  const at=g.worlds.findIndex(w=>w.owner===1);
  const contact=auto(upgraded,scout(at));
  assert.equal(auto(contact,{type:"battle",at,result:"loss"}).ships.length,1);
  assert.equal(play(g,{...order,cost:0}),g);
});

test("Rivals expand and research independently while leaving room for late exploration",()=>{
  for (let civ=0;civ<4;civ++) {
    let g=create("Frontier","SOLO",civ);
    for (let i=0;i<16;i++) g=auto(g,wait);
    assert.ok(g.rivals.every(r=>r.research>0));
    assert.ok(g.worlds.filter(w=>w.owner>=0).length>4);
    assert.ok(g.worlds.filter(w=>w.owner<0).length>=2);
    while (!g.ending) g=auto(g,wait);
    assert.equal(g.won,false);
    assert.equal(g.turn,24);
    assert.equal(play(g,wait),g);
  }
});

test("Treaties with all three rivals can win Frontier below the score target",()=>{
  for (let civ=0;civ<4;civ++) {
    let g=create("Frontier","TREATIES",civ);
    for (const r of g.rivals) {
      const at=g.worlds.findIndex(w=>w.owner===r.civ&&!w.seen);
      g=auto(g,scout(at));
      g=auto(g,{type:"trade",civ:r.civ});
      g=auto(g,{type:"ally",civ:r.civ});
    }
    assert.ok(g.won && g.score<g.target);
    assert.equal(g.rivals.filter(r=>r.allied).length,3);
    assert.ok(!g.badges.includes("Zero Trust"));
  }
});

test("Hostile rivals seize undefended colonies on turn six unless diplomacy intervenes",()=>{
  let g=create("Sandbox","HELLO",0);
  g=auto(g,scout(1));
  g=auto(g,settle(1));
  g=auto(g,{type:"challenge",civ:2});
  const at=g.worlds.findIndex(w=>w.owner===2&&w.seen);
  assert.ok(at>1);
  assert.equal(g.rivals.find(r=>r.civ===2).trust,-2);
  g=auto(g,scout(g.worlds.findIndex(w=>!w.seen&&w.owner===-1)));
  assert.equal(g.turn,5);
  const exposed=auto(auto(g,wait),wait);
  const warned=auto(auto(g,{type:"warn",civ:2}),wait);
  assert.equal(exposed.worlds[1].owner,2);
  assert.equal(warned.worlds[1].owner,0);
});

test("Sandbox outlives the full encounter deck and keeps a bounded replay",()=>{
  let g=create("Sandbox","LOOP",0);
  for (let i=0;i<150;i++) g=auto(g,wait);
  assert.equal(g.turn,151);
  assert.equal(g.ending,"");
  assert.equal(g.frames.length,64);
  assert.equal(g.log.length,64);
});

function campaign(mode, seed, civ) {
  let g=create(mode,seed,civ);
  const steps=[];
  while (!g.ending && steps.length<60) {
    const next = g.event ? {type:"answer",choice:0} : [
      ...g.worlds.map((_,at)=>({type:"settle",at})),
      ...g.tree.map(({name})=>({type:"research",name})),
      ...g.worlds.map((_,at)=>({type:"scout",at})),
      ...g.rivals.map(({civ})=>({type:"ally",civ})),
      ...g.rivals.filter(r=>!r.allied).map(({civ})=>({type:"warn",civ})),
      {type:"wait"},
    ].find(move=>!reason(g,move));
    steps.push(next);
    g=play(g,next);
  }
  return {g,steps};
}

test("The 24-replay limit retains career wins and paint unlocks across reloads",()=>{
  const fresh=create("Daily","VEGA",0);
  const {g}=campaign("Daily","VEGA",0);
  let file=blank();
  for(let i=0;i<26;i++) {
    file=record(record(file,fresh),g);
    file=record(file,g);
  }
  file=restore(JSON.stringify(record(file,null,1800)));
  assert.equal(file.archive.reports.length,24);
  assert.deepEqual(file.archive.totals[0],{wins:26,best:g.score});
  assert.ok(file.archive.badges.includes("This Was Supposed to Be a Portfolio"));
  const invalid={...file,game:{...fresh,ships:[]}};
  assert.throws(()=>restore(JSON.stringify(invalid)));
});

test("A legal exploration and research path can win every timed campaign with each civilization",()=>{
  for (const mode of ["Daily","Frontier","Dominion"]) {
    for (let civ=0;civ<4;civ++) {
      for (const seed of ["VEGA","BEACON","2026-12-19"]) {
        const {g,steps}=campaign(mode,seed,civ);
        assert.equal(g.won,true,[mode,seed,civ].join(" "));
        assert.ok(g.turn<=g.limit);
        assert.equal(g.frames.length,g.turn+1);
        assert.deepEqual(steps.reduce(play,create(mode,seed,civ)),g);
        if (g.rivals.every(r=>!r.allied)) assert.ok(g.badges.includes("Zero Trust"));
      }
    }
  }
});
