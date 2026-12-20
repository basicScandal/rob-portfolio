import type { World } from "./model";

export type Point = {x:number;y:number};
export type Course = Point & {vx:number;vy:number;heading:number;target:number;zoom:number;fuel?:number;hot?:boolean};
export const bounds=(count:number)=>({x:2048,y:count*96});
export const clamp=(x:number,min:number,max:number)=>Math.max(min,Math.min(max,x));
export const distance=(a:Point,b:Point)=>Math.hypot(a.x-b.x,a.y-b.y);

export function coordinates(stars:World[]) {
  const size=bounds(stars.length);
  return stars.map(w=>({x:w.x*size.x/100,y:w.y*size.y/100}));
}

export function depart(star:Point):Course {
  return {x:star.x-155,y:star.y+57,vx:0,vy:0,heading:-.42,target:-1,zoom:.64};
}

export function closest(p:Point,stars:Point[]) {
  return stars.reduce((a,b,i)=>distance(p,b)<distance(p,stars[a])?i:a,0);
}

// Keep only the view on reload. Even a suspended approach must never issue an order.
export function park(course:Course|null) {
  if(!course)return undefined;
  const {x,y,heading,zoom}=course;
  return {x,y,heading,zoom};
}

export function resume(view:unknown,count:number):Course|null {
  if(!view||typeof view!=="object")return null;
  const {x,y,heading,zoom}=view as Course;
  const span=bounds(count);
  if(![x,y,heading,zoom].every(Number.isFinite)||x<50||y<50||x>span.x-50||y>span.y-50||zoom<.48||zoom>2.1)return null;
  return {x,y,heading,zoom,target:-1,vx:0,vy:0};
}

// A destination in open space is never a star or an encounter.
export function waypoint(p:Point,offset:Point,scale:number,count:number):Point {
  const span=bounds(count);
  return {x:clamp(p.x+offset.x/scale,50,span.x-50),y:clamp(p.y+offset.y/scale,50,span.y-50)};
}

export function nextSignal(p:Point,stars:Point[],unseen:number[],current:number) {
  const order=[...unseen].sort((a,b)=>distance(p,stars[a])-distance(p,stars[b]));
  return order[order.indexOf(current)+1]??-1;
}

// Hold until the capacitor runs dry, then lock until half full. Flight
// equipment never affects a campaign turn or a stored navigation order.
export function burn(p:Course,request:boolean,dt:number) {
  const fuel=p.fuel??1;
  const active=request&&!p.hot&&fuel>0;
  p.fuel=clamp(fuel+clamp(dt,0,.06)*(active?-.56:.31),0,1);
  if(p.fuel===0)p.hot=true;
  if(p.fuel>=.5)p.hot=false;
  return active;
}

// Only tangential manual passes receive a lift. The multiplier falls back
// to 1 outside the well and inside the docking circle.
export function assist(p:Point,input:Point,body:Point){
  const range=distance(p,body);
  if(range<=60||range>=200)return 1;
  const tangent=Math.abs(input.y*(body.x-p.x)-input.x*(body.y-p.y))/(range*(Math.hypot(input.x,input.y)||1));
  return 1+.58*tangent**3*Math.sin((range-60)*Math.PI/140);
}

export function gameStick(x:number,y:number){
  const length=Math.hypot(x,y);
  if(!(length>.2))return {x:0,y:0};
  const factor=clamp((length-.2)/.8,0,1)/length;
  return {x:x*factor,y:y*factor};
}

// Coordinates are sector units, velocities are units per second. A new helm input
// cancels autopilot. Flying past a star never issues a campaign order.
export function advance(p:Course,stars:Point[],stick:Point,boost:boolean,dt:number,worldCount=stars.length,mark?:Point,lift=1) {
  const span=bounds(worldCount);
  const elapsed=clamp(dt,0,.05);
  const magnitude=Math.hypot(stick.x,stick.y);
  if(magnitude>.02)p.target=-1;
  const free=p.target===stars.length&&!!mark;
  const destination=free?mark:stars[p.target];
  let dx=stick.x,dy=stick.y;
  let speed=(boost?680:335)*Math.min(1,magnitude)*lift;
  if(destination){
    dx=destination.x-p.x;
    dy=destination.y-p.y;
    const range=Math.hypot(dx,dy);
    const radius=free?10:p.target<worldCount ? 105 : 45;
    if(range<=radius){
      const id=p.target;
      if(free){p.x=destination.x;p.y=destination.y;}
      p.vx=p.vy=0;p.target=-1;
      return id;
    }
    speed=Math.min(free&&!boost?580:1060,(range-radius+31)*5.5);
  }
  if(speed>0){
    const angle=Math.atan2(dy,dx);
    const diff=angle-p.heading;
    p.heading+=Math.atan2(Math.sin(diff),Math.cos(diff))*(1-Math.exp(-16*elapsed));
  }
  const responsiveness=1-Math.exp(-elapsed*(destination?15:10));
  const length=Math.hypot(dx,dy)||1;
  p.vx+=(dx/length*speed-p.vx)*responsiveness;
  p.vy+=(dy/length*speed-p.vy)*responsiveness;
  if(!speed&&Math.hypot(p.vx,p.vy)<1)p.vx=p.vy=0;
  p.x=clamp(p.x+p.vx*elapsed,50,span.x-50);
  p.y=clamp(p.y+p.vy*elapsed,50,span.y-50);
  if(p.x===50||p.x===span.x-50)p.vx=0;
  if(p.y===50||p.y===span.y-50)p.vy=0;
  return -1;
}
