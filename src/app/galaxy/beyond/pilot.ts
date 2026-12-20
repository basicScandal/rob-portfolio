import type { World } from "./model";

export type Point = {x:number;y:number};
export type Course = Point & {vx:number;vy:number;heading:number;target:number;zoom:number};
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

// Coordinates are sector units, velocities are units per second. A new helm input
// cancels autopilot. Flying past a star never issues a campaign order.
export function advance(p:Course,stars:Point[],stick:Point,boost:boolean,dt:number) {
  const span=bounds(stars.length);
  const elapsed=clamp(dt,0,.05);
  const magnitude=Math.hypot(stick.x,stick.y);
  if(magnitude>.02)p.target=-1;
  const destination=stars[p.target];
  let dx=stick.x,dy=stick.y;
  let speed=(boost?680:335)*Math.min(1,magnitude);
  if(destination){
    dx=destination.x-p.x;
    dy=destination.y-p.y;
    const range=Math.hypot(dx,dy);
    if(range<=105){
      const id=p.target;
      p.vx=p.vy=0;p.target=-1;
      return id;
    }
    speed=Math.min(1060,(range-74)*5.5);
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
