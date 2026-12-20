import assert from "node:assert/strict";
import test from "node:test";
import {advance,assist,burn,gameStick,bounds,closest,coordinates,depart,distance,nextSignal,park,resume,waypoint} from "../src/app/galaxy/beyond/pilot.ts";
import {create} from "../src/app/galaxy/beyond/stellar.ts";

const neutral={x:0,y:0};

test("afterburners drain and cool independently of frame rate",()=>{
  for(const fps of [20,60,144]){
    const p=depart(neutral);
    for(let i=0;i<fps*2;i++)burn(p,true,1/fps);
    assert.equal(p.hot,true);
    assert.equal(burn(p,true,1/fps),false);
    for(let i=0;i<fps*4;i++)burn(p,false,1/fps);
    assert.equal(p.fuel,1);
    assert.equal(burn(p,true,1/fps),true);
    assert.equal(park(p).fuel,undefined);
  }
});

test("gravity assists skimming a planet without accelerating a direct approach",()=>{
  const up={x:0,y:1},side={x:130,y:0};
  assert.ok(assist(neutral,up,side)>1.5);
  assert.equal(assist(neutral,{x:1,y:0},side),1);
  assert.equal(assist(neutral,up,{x:0,y:0}),1);
  assert.equal(assist(neutral,up,{x:230,y:0}),1);
  assert.equal(assist(neutral,neutral,side),1);
});

test("analog helm ignores stick drift and caps diagonals",()=>{
  assert.deepEqual(gameStick(.1,-.1),neutral);
  assert.ok(Math.abs(gameStick(.6,0).x-.5)<1e-6);
  const stick=gameStick(-1,1);
  assert.ok(Math.abs(Math.hypot(stick.x,stick.y)-1)<1e-6);
});

test("autopilot arrives exactly once at every system, at high and low frame rates",()=>{
  for(const mode of ["Frontier","Sandbox","Daily","Dominion"]){
    const stars=coordinates(create(mode,"BEACON",2).worlds);
    for(const dt of [.05,1/60,1/144]){
      const p=depart(stars[0]);
      for(const [target,star] of stars.entries()){
        p.target=target;
        let arrival=-1;
        for(let t=0;t<5&&arrival<0;t+=dt)arrival=advance(p,stars,neutral,false,dt);
        assert.equal(arrival,target);
        assert.equal(closest(p,stars),target);
        assert.ok(distance(p,star)<=105);
        assert.equal(advance(p,stars,neutral,false,dt),-1);
        assert.equal(p.target,-1);
      }
    }
  }
});

test("touching the helm cancels a course even inside the arrival radius",()=>{
  const stars=coordinates(create("Daily","FLIGHT",1).worlds);
  const p={...depart(stars[0]),...stars[0],target:0};
  assert.equal(advance(p,stars,{x:1,y:0},false,.05),-1);
  assert.equal(p.target,-1);
  assert.ok(p.vx>0);
  for(let i=0;i<60;i++)assert.equal(advance(p,stars,neutral,false,1/60),-1);
  assert.equal(p.vx,0);
});

test("diagonal thrust stays normalized, long pauses and boosted flight respect bounds",()=>{
  const stars=coordinates(create("Sandbox","FLEET",0).worlds);
  const a=depart(stars[0]),b={...a},c={...a};
  const diagonal={x:1,y:1};
  advance(a,stars,diagonal,false,10);
  advance(b,stars,{x:1,y:0},false,.05);
  advance(c,stars,diagonal,true,.05);
  assert.ok(Math.abs(Math.hypot(a.vx,a.vy)-b.vx)<1e-6);
  assert.ok(c.vx>a.vx);
  const span=bounds(stars.length);
  for(let i=0;i<200;i++)assert.equal(advance(c,stars,diagonal,true,.05),-1);
  assert.equal(c.x,span.x-50);
  assert.equal(c.y,span.y-50);
  assert.equal(c.vx,0);
  assert.equal(c.vy,0);
});

test("a free flight ends at the tapped point without docking, even over a star",()=>{
  const stars=coordinates(create("Frontier","BEACON",0).worlds);
  for(const dt of [.05,1/60,1/144]){
    const p=depart(stars[0]);
    const mark=waypoint(p,{x:77.5,y:-28.5},.5,stars.length);
    assert.deepEqual(mark,stars[0]);
    p.target=stars.length;
    assert.equal(resume(park(p),stars.length).target,-1);
    let id=-1;
    for(let t=0;t<3&&id<0;t+=dt)id=advance(p,stars,neutral,false,dt,stars.length,mark);
    assert.equal(id,stars.length);
    assert.equal(distance(p,mark),0);
    assert.equal(p.target,-1);
    assert.equal(advance(p,stars,neutral,false,dt,stars.length,mark),-1);
    const edge=waypoint(p,{x:-3000,y:3000},.3,stars.length);
    assert.deepEqual(edge,{x:50,y:bounds(stars.length).y-50});
    p.target=stars.length;
    advance(p,stars,{x:1,y:0},false,dt,stars.length,edge);
    assert.equal(p.target,-1);
  }
});

test("next signal previews unseen stars by distance then returns to the helm",()=>{
  const stars=[neutral,{x:4,y:2},{x:2,y:2},{x:1,y:0}];
  const list=[1,2];
  assert.equal(nextSignal(neutral,stars,list,-1),2);
  assert.equal(nextSignal(neutral,stars,list,2),1);
  assert.equal(nextSignal(neutral,stars,list,1),-1);
  assert.equal(nextSignal(neutral,stars,[],-1),-1);
  assert.deepEqual(list,[1,2]);
});
