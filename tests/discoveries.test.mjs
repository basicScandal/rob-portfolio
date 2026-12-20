import assert from "node:assert/strict";
import test from "node:test";
import {discoveries,discoveryScore} from "../src/app/galaxy/beyond/discoveries.ts";
import {create,describe,play,reason} from "../src/app/galaxy/beyond/engine.ts";
import {blank,record,restore} from "../src/app/galaxy/beyond/records.ts";

const recover=id=>({type:"recover",id});
const reload=g=>restore(JSON.stringify(record(blank(),g))).game;

test("four distinct discoveries pay once across reloads without spending a turn",()=>{
  const fresh=create("Frontier","BEACON",0);
  let g=reload(fresh);
  assert.deepEqual(g,fresh);
  assert.deepEqual(discoveries(g).map(d=>d.kind),["salvage","ruin","rescue","wreck","gate","gate"]);
  const prizes=discoveries(g);
  for(const id of [3,1,0,2]){
    const before=structuredClone(g);
    const next=play(g,recover(id));
    assert.deepEqual(g,before);
    assert.equal(describe(g,recover(id)),prizes[id].reward);
    assert.ok(next.log.at(-1).endsWith(prizes[id].reward));
    assert.equal(next.score-g.score,id===1?5:1);
    g=reload(next);
    assert.equal(discoveries(g)[id].claimed,true);
    assert.equal(play(g,recover(id)),g);
  }
  assert.equal(discoveryScore(g),4);
  assert.equal(g.score,14);
  assert.equal(g.alloy,fresh.alloy+5);
  assert.equal(g.data,fresh.data+5);
  assert.equal(g.techs.length,1);
  assert.deepEqual(g.ships.map(s=>s.id),[1,2]);
  assert.equal(g.ships.at(-1).hull,"Scout");
  for(const field of ["worlds","turn","position","rivals","frames","event"])assert.deepEqual(g[field],fresh[field]);
  const next=play(g,{type:"wait"});
  assert.equal(next.score,g.score);
  assert.equal(next.turn,2);
  assert.deepEqual(discoveries(next).map(d=>d.claimed),[true,true,true,true,false,false]);
});

test("gates, unknown cargo, pending transmissions and invalid save IDs cannot issue rewards",()=>{
  const g=create("Sandbox","ORRI",3);
  for(const id of [4,5,6,-1,.5,NaN,undefined,null,"1"]){
    assert.ok(reason(g,recover(id)));
    assert.equal(play(g,recover(id)),g);
  }
  const busy={...g,event:{title:"Incoming",body:"",choices:["Reply"]}};
  assert.equal(play(busy,recover(1)),busy);
  for(const recovered of [[1,1],[1.5],[4],[-1],["1"],null,"0"])
    assert.throws(()=>reload({...g,recovered}),/Unreadable galaxy/);
});

test("relics and wrecks preview alternate rewards when science or squadron slots are exhausted",()=>{
  const g=create("Sandbox","DEEP",2);
  g.techs=g.tree.filter(t=>!t.needs).map(t=>t.name);
  g.ships=Array.from({length:5},(_,i)=>({...g.ships[0],id:i+1}));
  g.score+=g.techs.length*4;
  assert.equal(describe(g,recover(1)),"+8 data · +1 point");
  assert.equal(describe(g,recover(3)),"+4 alloy · +1 point");
  const next=play(play(g,recover(1)),recover(3));
  assert.deepEqual(next.techs,g.techs);
  assert.deepEqual(next.ships,g.ships);
  assert.equal(next.score,g.score+2);
  assert.equal(next.data,g.data+8);
  assert.equal(next.alloy,g.alloy+4);
});

test("a recovery may win on the last turn without expiring an unfinished campaign",()=>{
  const g=create("Daily","LAST",1);
  g.turn=g.limit;
  g.target=g.score+6;
  const first=play(g,recover(0));
  assert.equal(first.ending,"");
  assert.equal(play(first,{type:"wait"}).ending,"The council adjourns");
  const won=play(first,recover(1));
  assert.equal(won.won,true);
  assert.equal(won.score,g.target);
  assert.equal(won.turn,g.limit);
  assert.equal(play(won,recover(2)),won);
  const archive=record(record(blank(),first),won);
  assert.equal(archive.archive.reports[0].score,won.score);
  assert.equal(archive.archive.totals[g.civ].wins,1);
});
