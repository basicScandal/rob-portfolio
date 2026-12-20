import assert from "node:assert/strict";
import test from "node:test";
import {captainName,captains,crewError,rank,recruit,relics,veterans} from "../src/app/galaxy/beyond/crew.ts";
import {auto,buildError,buildMove,engage,forces,shot,starter} from "../src/app/galaxy/beyond/fleet.ts";
import {create,play,income} from "../src/app/galaxy/beyond/engine.ts";
import {begin} from "../src/app/galaxy/beyond/voyage.ts";
import {blank,record,restore} from "../src/app/galaxy/beyond/records.ts";
import {battle} from "../src/app/galaxy/beyond/empires.ts";

const start=()=>create("Sandbox","AURORA",0);
const hire={type:"crew",id:1,captain:0};

test("captains take a single berth and trade a formation bonus for a penalty",()=>{
  const baseline=forces(start(),0);
  const stats=captains.map((captain,i)=>{
    const g=start();
    const move={...hire,captain:i};
    const original=g.alloy;
    assert.equal(crewError(g,move),"");
    recruit(g,move);
    assert.equal(g.alloy,original-3);
    assert.equal(captainName(g.ships[0]),captain.name);
    assert.match(crewError(g,move),/Aboard/);
    g.ships.push(buildMove(g,starter(2)).ship);
    assert.match(crewError(g,{...move,id:2}),/Aboard/);
    g.ships.pop();
    const f=forces(g,0);
    assert.ok(auto(engage(f),f).result);
    return f;
  });
  assert.equal(stats[0].wing,baseline.wing+2);
  assert.equal(stats[0].block,baseline.block-1);
  assert.equal(stats[1].hp,baseline.hp+3);
  assert.equal(stats[1].missiles,baseline.missiles-1);
  assert.equal(stats[2].plasma,baseline.plasma+2);
  assert.equal(stats[2].hp,baseline.hp-2);
  assert.equal(stats[3].block,baseline.block+1);
  assert.equal(stats[3].range,baseline.range-1);
  assert.ok(crewError(start(),{...hire,id:12}));
  assert.ok(crewError(start(),{...hire,captain:8}));
  assert.ok(crewError({...start(),alloy:2},hire));
});

test("a real campaign charges the captain, recovers a pirate weapon and repairs the lead",()=>{
  const g=begin(start());
  const recruited=play(g,hire);
  assert.equal(recruited.turn,2);
  assert.equal(recruited.alloy,g.alloy+income(g).alloy-3);
  assert.equal(g.ships[0].captain,undefined);
  assert.equal(recruited.ships[0].captain,0);
  assert.equal(play(recruited,hire),recruited);
  const ambush=play(recruited,{type:"mission",order:"ambush"});
  const fight=play(ambush,{type:"mission",order:"Pirates"});
  const win=play(fight,{type:"battle",at:0,result:"win",wear:2});
  assert.ok(win.voyage.artifacts.includes(win.ships[0].relic));
  assert.equal(win.ships[0].damage,2);
  assert.equal(win.ships[0].xp,2);
  assert.equal(play(win,{type:"wait"}).ships[0].damage,0);
});

test("a hard fight leaves repairable damage, promotes survivors and yields a weapon",()=>{
  const g=start(), at=g.worlds.findIndex(w=>w.owner===2);
  const original=structuredClone(g);
  const before=forces(g,at);
  const order={type:"battle",at,result:"win",wear:3};
  battle(g,order);
  veterans(g,original,order);
  assert.equal(rank(g.ships[0]),"Veteran");
  assert.equal(g.ships[0].damage,3);
  assert.equal(forces(g,at).hp,before.hp+1-3);
  assert.equal(g.ships[0].relic,relics[(at+1)%3].name);
  const f=forces(g,at);
  const arm=["Fighters","Laser","Missile"][(at+1)%3];
  assert.equal(shot(engage(f),f,arm).damage,shot(engage(before),before,arm).damage+2);
  assert.deepEqual(restore(JSON.stringify(record(blank(),g))).game.ships,g.ships);
  veterans(g,structuredClone(g),{type:"wait"});
  assert.equal(g.ships[0].damage,1);
  veterans(g,structuredClone(g),{type:"wait"});
  assert.equal(g.ships[0].damage,0);
  for(const result of ["win","loss"])veterans(g,structuredClone(g),{...order,result,wear:0});
  assert.equal(rank(g.ships[0]),"Ace");
  assert.equal(forces(g,at).missiles,before.missiles+1);
  assert.deepEqual(original,start());
});

test("a lost escort is memorialized under its own captain, never the surviving lead",()=>{
  const g=start(),at=g.worlds.findIndex(w=>w.owner===2);
  g.ships.push({...buildMove(g,{...starter(0),name:"Arrow"}).ship,captain:0,xp:6});
  const original=structuredClone(g);
  const order={type:"battle",at,result:"loss",wear:2};
  battle(g,order);
  veterans(g,original,order);
  assert.equal(g.ships.length,1);
  assert.equal(g.memorial.length,1);
  assert.match(g.memorial[0],/Arrow · Ace · 6 XP · Issa Reed/);
  assert.equal(g.ships[0].xp,1);
  assert.equal(crewError(g,hire),"");
});

test("refits preserve veterans and repair wear without cloning crew into new designs",()=>{
  const g=start();
  g.alloy=30;
  const ship={...g.ships[0],captain:3,damage:2,xp:9,relic:"Sunspike"};
  g.ships=[ship];
  const d={...ship,name:"Crow",hull:"Corsair"};
  const refit=buildMove(g,d,ship.id);
  assert.match(buildError(g,refit),/Win a campaign/);
  g.unlocked=true;
  assert.equal(buildError(g,refit),"");
  assert.equal(refit.ship.xp,9);
  assert.equal(refit.ship.captain,3);
  assert.equal(refit.ship.relic,"Sunspike");
  assert.equal(refit.ship.damage,undefined);
  const fresh=buildMove(g,d);
  assert.equal(buildError(g,fresh),"");
  for(const key of ["xp","captain","damage","relic"]){
    assert.equal(fresh.ship[key],undefined);
    assert.ok(buildError(g,{...fresh,ship:{...fresh.ship,[key]:ship[key]}}));
  }
  const corsair=forces({...g,ships:[fresh.ship]},0);
  const frigate=forces({...g,ships:[{...fresh.ship,hull:"Frigate"}]},0);
  assert.equal(corsair.hp,frigate.hp-1);
  assert.equal(corsair.missiles,frigate.missiles+1);
});
