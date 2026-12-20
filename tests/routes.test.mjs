import test from "node:test";
import assert from "node:assert/strict";
import {create,play} from "../src/app/galaxy/beyond/engine.ts";
import {advance,bounds,coordinates,depart,distance,park,resume} from "../src/app/galaxy/beyond/pilot.ts";
import {crossing,patrolPoint,sector} from "../src/app/galaxy/beyond/routes.ts";

test("resources, gates and traffic stay reachable and fixed as discoveries are collected",()=>{
  for(const mode of ["Daily","Frontier","Sandbox","Dominion"])for(let i=0;i<40;i++){
    const g=create(mode,"ORBIT"+i,i%4);
    const stars=coordinates(g.worlds),first=sector(g,stars);
    assert.equal(first.slots.length,6);
    const occupied=first.contacts.filter(site=>site.kind!=="patrol");
    for(const a of occupied){
      assert.ok(distance(a.home,depart(stars[0]))>205);
      assert.ok(stars.every(star=>distance(star,a.home)>187));
      assert.ok(occupied.every(b=>b===a||distance(a.home,b.home)>224));
    }
    const next=sector(play(g,{type:"recover",id:2}),stars);
    assert.deepEqual(first.slots,next.slots);
    assert.equal(next.contacts.length,first.contacts.length-1);
    assert.equal(next.contacts.some(c=>c.kind==="rescue"),false);
    const [a,b]=first.slots.slice(-2);
    assert.ok(distance(a,b)>900);
    const jump=crossing(a,b,stars.length);
    assert.ok(distance(jump,b)>48);
    assert.ok(distance(jump,b)<112);
    assert.ok(jump.x>=50&&jump.x<=bounds(stars.length).x-50);
    assert.ok(jump.y>=50&&jump.y<=bounds(stars.length).y-50);
  }
});

test("a flight checkpoint keeps position and zoom but drops velocity and pending orders",()=>{
  const moving={...depart({x:600,y:550}),target:4,vx:200,vy:120,zoom:1.75};
  const safe=resume(park(moving),12);
  assert.deepEqual(safe,{...moving,vx:0,vy:0,target:-1});
  assert.equal(park(null),undefined);
  for(const bad of [null,{},undefined,{...moving,x:0},{...moving,y:5000},{...moving,heading:NaN},{...moving,zoom:5}])assert.equal(resume(bad,12),null);
});

test("pilots can intercept a moving formation without moving the sector boundary",()=>{
  const g=create("Sandbox","BEACON",2);
  const stars=coordinates(g.worlds),routes=sector(g,stars);
  for(const {home} of routes.contacts.filter(c=>c.kind==="patrol")){
    const p=depart(stars[0]),dt=1/30;
    p.target=stars.length;
    for(let i=0;i<240&&p.target>=0;i++){
      const aim=patrolPoint(home,i*dt*.29);
      const arrived=advance(p,[...stars,aim],{x:0,y:0},false,dt,stars.length);
      if(arrived>=0)assert.ok(distance(p,aim)<=45);
    }
    assert.equal(p.target,-1);
  }
});
