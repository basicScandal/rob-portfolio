import assert from "node:assert/strict";
import test from "node:test";
import {auto,automatic,buildError,buildMove,engage,fleetPower,forces,move,shot,starter,steps} from "../src/app/galaxy/beyond/fleet.ts";

function game(civ=0,power=5){
  return {civ,alloy:20,ships:[starter(civ)],techs:[],rivals:[{civ:1,power}],worlds:[{owner:1},{owner:1}]};
}

test("construction and retrofit validate power, cost, reactor, tech gates and identity",()=>{
  const g=game();
  const d={...starter(0),hull:"Frigate",name:"Smoke",engine:"Ion Drive"};
  const order=buildMove(g,d);
  assert.equal(order.ship.id,2);
  assert.match(buildError(g,order),/Research Ion Drive/);
  g.techs=["Ion Drive"];
  assert.equal(buildError(g,order),"");
  assert.match(buildError({...g,alloy:1},order),/alloy/);
  const retrofit=buildMove(g,d,1);
  assert.equal(retrofit.ship.id,1);
  assert.equal(retrofit.cost,order.cost-2);
  assert.equal(buildError(g,retrofit),"");
  assert.ok(buildError(g,{...retrofit,cost:0}));
  assert.ok(buildError(g,{...retrofit,ship:{...retrofit.ship,power:100}}));
  assert.ok(buildError(g,buildMove(g,d,88)));
  assert.match(buildError(g,buildMove(g,{...d,hull:"Scout",shield:"Phase"})),/overloaded/);
  assert.equal(fleetPower(game(2)),5);
  assert.equal(fleetPower(g),2);
});

test("asteroids stop movement and lasers but leave missiles and fighters available",()=>{
  const f=forces(game(),0), c=engage(f);
  assert.equal(shot(c,f,"Laser").reason,"Blocked");
  assert.equal(move(c,f,"Laser"),c);
  assert.equal(move(c,f,16),c);
  assert.equal(move(c,f,0),c);
  assert.ok(steps(c,f).includes(8));
  const n=move(c,f,"Missile");
  assert.equal(n.missiles,1);
  assert.ok(n.enemy<c.enemy);
  const wing=move(n,f,"Fighters");
  assert.equal(wing.cooldown,2);
  assert.equal(move(wing,f,"Fighters"),wing);
  assert.equal(shot({...c,pilot:0,foe:34},f,"Laser").reason,"Out of range");
  assert.equal(shot({...c,pilot:0,foe:34},f,"Missile").reason,"Out of range");
  assert.equal(shot({...c,pilot:0,foe:34},f,"Fighters").reason,"");
});

test("shield direction, drive upgrade and flanking affect tactical choices",()=>{
  const f=forces(game(),1), c=engage(f);
  assert.ok(move(c,f,"Missile").hp>move({...c,shield:0},f,"Missile").hp);
  assert.ok(shot({...c,guard:0},f,"Laser").damage>shot(c,f,"Laser").damage);
  assert.ok(!steps(c,f).includes(17));
  assert.ok(steps(c,{...f,speed:2}).includes(17));
  assert.ok(!steps({...c,pilot:7},f).includes(6));
});

test("auto resolves using the current board, with both victories and defeats possible",()=>{
  const endings=new Set();
  for (const at of [0,1]) for(const civ of [0,2]) for(let power=3;power<=8;power++){
    const f=forces(game(civ,power),at), c=engage(f);
    const n=auto(c,f);
    assert.ok(n.result);
    assert.equal(move(n,f,"Laser"),n);
    assert.equal(auto(n,f),n);
    assert.deepEqual(n,auto(c,f));
    let watched=c;
    while (!watched.result) {
      assert.ok(watched.round<=60);
      const {command,next}=automatic(watched,f);
      assert.equal(next.round,watched.round+1);
      if(typeof command==="number") assert.ok(steps(watched,f).includes(command));
      else assert.equal(shot(watched,f,command).reason,"");
      assert.deepEqual(auto(watched,f),n);
      watched=next;
    }
    assert.deepEqual(watched,n);
    assert.equal(automatic(watched,f).next,watched);
    endings.add(n.result);
  }
  assert.deepEqual(endings,new Set(["loss","win"]));
});

test("fresh captains send fighters around rocks, old saves retain their missile opener",()=>{
  const g=game();
  const covered=forces(g,0), clear=forces(g,1), legacy=forces(g,0,1);
  assert.equal(automatic(engage(covered),covered).command,"Fighters");
  assert.equal(automatic(engage(clear),clear).command,"Missile");
  assert.equal(automatic(engage(legacy),legacy).command,"Missile");
  assert.equal(automatic(engage(legacy),legacy).next.foe,18);
  const cooling={...engage(covered),cooldown:2};
  assert.equal(automatic(cooling,covered).command,"Missile");
});

test("rivals in cover choose line advance, flank, intercept or shield repair",()=>{
  const react=civ=>{
    const f=forces({...game(),worlds:[{owner:civ}],rivals:[{civ,power:5}]},0);
    const c=move(engage(f),f,"Missile");
    assert.ok(!f.rocks.includes(c.foe));
    assert.notEqual(c.pilot,c.foe);
    return [c.foe,c.enemy];
  };
  assert.deepEqual(react(0),[18,9]);
  assert.deepEqual(react(1),[12,9]);
  assert.deepEqual(react(2),[17,9]);
  assert.deepEqual(react(3),[19,10]);
});

test("all tactical doctrines resolve deterministically with upgraded and starter ships",()=>{
  for(const civ of [0,1,2,3])for(const at of [0,1])for(const power of [3,5,8]){
    for(const ship of [starter(0),starter(2),{...starter(0),engine:"Ion Drive",weapon:"Fighter bay",power:4}]){
      const f=forces({...game(),ships:[ship],worlds:[{owner:civ},{owner:civ}],rivals:[{civ,power}]},at);
      let c=engage(f);
      const outcome=auto(c,f);
      assert.ok(outcome.result);
      while(!c.result&&c.round<=60){
        const {next}=automatic(c,f);
        assert.ok(!f.rocks.includes(next.foe));
        assert.notEqual(next.foe,next.pilot);
        assert.ok(next.enemy<=f.enemy&&next.hp<=f.hp);
        c=next;
      }
      assert.deepEqual(c,outcome);
    }
  }
});
