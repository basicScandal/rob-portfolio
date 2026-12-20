import {advance,bounds,clamp,closest,distance,type Course,type Point} from "./pilot";

export type FlightApi={
  fly:(id:number)=>void;
  zoom:(factor:number)=>void;
  cancel:()=>void;
};
type Instruments={near:number;target:number;inRange:boolean};
type Controls={
  field:HTMLElement; pilot:Course; stars:Point[]; dock:(id:number)=>void;
  update:(info:Instruments)=>void; sound:(name:string)=>void;
};

// A single frame loop owns input, projection and painting. React only hears about
// changes of destination, arrival and crossings of the docking threshold.
export function drive({field,pilot:p,stars,dock,update,sound}:Controls) {
  const panel=field.parentElement as HTMLElement;
  const get=(name:string)=>panel.querySelector<HTMLElement>("[data-"+name+"]")!;
  const sky=get("sky"),dust=get("dust"),ship=get("vessel"),radar=get("locator"),stick=get("stick"),needle=get("thumb"),speed=get("speed");
  const bearing=get("bearing");
  const nodes=Array.from(field.querySelectorAll<HTMLElement>("[data-system]"));
  const span=bounds(stars.length);
  const reduce=matchMedia("(prefers-reduced-motion:reduce)");
  const keys=new Set<string>();
  const inputs=new Map<number,Point>();
  const signal=new AbortController();
  const on={signal:signal.signal};
  let width=0,height=0,scale=1,frame=0,time=0,visible=true,closed=false;
  let start:Point|null=null,vector={x:0,y:0},drag=false,pinch=0,blocked=false;
  let zoom=p.zoom,last="",lastSpeed=-1;
  const pause=()=>{cancelAnimationFrame(frame);time=frame=0;};
  function request(){if(!closed && !frame && visible && !document.hidden)frame=requestAnimationFrame(tick);}
  function stop(){
    keys.clear();inputs.clear();start=null;drag=false;pinch=0;
    vector={x:0,y:0};stick.hidden=true;p.vx=p.vy=0;
  }
  function render(){
    const small=width<670;
    scale=Math.min(1.35,Math.max(.56,Math.min(width/840,height/630)))*zoom;
    const cx=width*.5,cy=height*.47;
    const near=closest(p,stars);
    const selected=p.target<0?near:p.target;
    const inRange=distance(p,stars[near])<=172;
    const next=[near,p.target,inRange].join("/");
    if(last!==next){last=next;update({near,target:p.target,inRange});}
    const v=Math.round(Math.hypot(p.vx,p.vy));
    if(v!==lastSpeed){speed.textContent=String(v);lastSpeed=v;}
    const shift=(el:HTMLElement,x:number,y:number)=>{el.style.transform="translate3d("+x+"px,"+y+"px,0)";};
    const depth=reduce.matches?0:1;
    shift(sky,(span.x*.5-p.x)*.043*depth,(span.y*.5-p.y)*.043*depth);
    shift(dust,(span.x*.5-p.x)*.157*depth,(span.y*.5-p.y)*.157*depth);
    ship.style.transform="translate(-50%,-50%) rotate("+p.heading+"rad)";
    ship.style.setProperty("--burn",String(clamp(v/380,.14,1.8)));
    radar.style.transform="translate("+p.x/span.x*100+"%,"+p.y/span.y*100+"%)";
    nodes.forEach((el,i)=>{
      const dx=(stars[i].x-p.x)*scale,dy=(stars[i].y-p.y)*scale;
      const x=cx+dx,y=cy+dy;
      const big=el.dataset.seen==="true";
      const radius=big?clamp(scale*84,small?37:46,105):clamp(scale*39,24,54);
      const off=x < -radius||x > width+radius||y < -radius||y > height+radius;
      if(el.hidden!==off)el.hidden=off;
      if(off)return;
      const factor=radius/(big?75:30);
      el.style.transform="translate3d("+x+"px,"+y+"px,0) scale("+factor+")";
      const inverse=String(1/factor);
      if(el.style.getPropertyValue("--inv")!==inverse)el.style.setProperty("--inv",inverse);
      const active=selected===i;
      if(el.hasAttribute("data-lock")!==active)el.toggleAttribute("data-lock",active);
      const tab=x<24||x>width-24||y<85||y>height-123?-1:0;
      if(el.tabIndex!==tab)el.tabIndex=tab;
    });
    const dx=(stars[selected].x-p.x)*scale,dy=(stars[selected].y-p.y)*scale;
    const ratio=Math.max(1,Math.abs(dx)/Math.max(20,cx-32),Math.abs(dy)/Math.max(25,cy-(small?145:112)));
    bearing.hidden=ratio<=1;
    if(!bearing.hidden)bearing.style.transform="translate("+dx/ratio+"px,"+dy/ratio+"px) rotate("+Math.atan2(dy,dx)+"rad)";
  }
  function tick(now:number){
    frame=0;
    const dt=time?Math.min((now-time)/1000,.05):1/60;
    time=now;
    const pressed=(a:string,b:string)=>Number(keys.has(a)||keys.has(b));
    const input=drag?vector:{x:pressed("d","arrowright")-pressed("a","arrowleft"),y:pressed("s","arrowdown")-pressed("w","arrowup")};
    const arrived=advance(p,stars,input,keys.has("b")||Math.hypot(input.x,input.y)>1.6,dt);
    zoom+=(p.zoom-zoom)*(reduce.matches?1:1-Math.exp(-dt*14));
    if(Math.abs(p.zoom-zoom)<.001)zoom=p.zoom;
    render();
    if(arrived!==-1){dock(arrived);return;}
    if(keys.size||drag||p.vx||p.vy||p.target>=0||zoom!==p.zoom)request();
    else time=0;
  }
  function cancel(){p.target=-1;stop();request();}
  function fly(id:number){
    if(!stars[id])return;
    stop();p.target=id;
    sound("move");
    if(reduce.matches){
      p.x=stars[id].x-106;p.y=stars[id].y+42;p.target=-1;
      render();dock(id);
    }else request();
  }
  function magnify(factor:number){
    const near=closest(p,stars);
    if(factor>1&&p.zoom>=1.95&&distance(p,stars[near])<172&&nodes[near].dataset.seen==="true"){
      fly(near);return;
    }
    p.zoom=clamp(p.zoom*factor,.48,2.1);request();
  }
  function resize(){width=field.clientWidth;height=field.clientHeight;render();request();}
  const observer=new ResizeObserver(resize);
  observer.observe(field);
  const watch=new IntersectionObserver(([entry])=>{
    visible=entry.isIntersecting;
    if(visible)request();else{stop();pause();}
  });
  watch.observe(field);
  document.addEventListener("visibilitychange",()=>{if(document.hidden){stop();pause();}else request();},on);
  window.addEventListener("blur",()=>{stop();request();},on);
  const directions=["w","s","a","d","arrowup","arrowdown","arrowleft","arrowright","b"];
  window.addEventListener("keydown",e=>{
    if(e.ctrlKey||e.altKey||e.metaKey||e.defaultPrevented||e.target instanceof HTMLInputElement)return;
    const k=e.key.toLowerCase();
    if(e.shiftKey&&["r","s","l","d"].includes(k))return;
    if(directions.includes(k)){
      e.preventDefault();
      if(!keys.size&&!e.repeat)sound("move");
      keys.add(k);request();
    }else if(!e.repeat){
      if(k==="escape")cancel();
      if(k==="+"||k==="=")magnify(1.4);
      if(k==="-")magnify(.72);
      if(k==="e"&&p.target<0){e.preventDefault();fly(closest(p,stars));}
    }
  },on);
  window.addEventListener("keyup",e=>{keys.delete(e.key.toLowerCase());request();},on);
  field.addEventListener("wheel",e=>{
    if(e.ctrlKey||!e.deltaY)return;
    e.preventDefault();magnify(Math.exp(-clamp(e.deltaY,-100,100)*.004));
  },{...on,passive:false});
  function separation(){const [a,b]=inputs.values();return distance(a,b);}
  field.addEventListener("pointerdown",e=>{
    if(e.button!==0)return;
    const spot={x:e.clientX,y:e.clientY};
    inputs.set(e.pointerId,spot);
    if(inputs.size===2){pinch=separation();start=null;blocked=true;drag=false;stick.hidden=true;return;}
    if(inputs.size===1){start=spot;blocked=false;}
  },on);
  field.addEventListener("pointermove",e=>{
    if(!inputs.has(e.pointerId))return;
    const spot={x:e.clientX,y:e.clientY};
    inputs.set(e.pointerId,spot);
    if(inputs.size===2){
      const next=separation();
      if(pinch>10&&next>10)magnify(next/pinch);
      pinch=next;return;
    }
    if(!start)return;
    const radius=distance(start,spot);
    if(radius<7&&!drag)return;
    if(!drag){
      field.setPointerCapture(e.pointerId);
      drag=blocked=true;
      const box=field.getBoundingClientRect();
      shiftStick(start.x-box.left,start.y-box.top);
      sound("move");
    }
    vector={x:(spot.x-start.x)/52,y:(spot.y-start.y)/52};
    const len=Math.min(36,36*radius/52)/Math.max(radius,1);
    needle.style.transform="translate("+(spot.x-start.x)*len+"px,"+(spot.y-start.y)*len+"px)";
    request();
  },on);
  function shiftStick(x:number,y:number){stick.hidden=false;stick.style.transform="translate("+x+"px,"+y+"px)";}
  function release(e:PointerEvent){
    if(!inputs.delete(e.pointerId))return;
    if(inputs.size<2)pinch=0;
    if(inputs.size===0){drag=false;start=null;stick.hidden=true;request();}
  }
  window.addEventListener("pointerup",release,on);
  window.addEventListener("pointercancel",release,on);
  field.addEventListener("click",e=>{
    if(blocked&&e.detail){e.stopPropagation();e.preventDefault();}
    blocked=false;
  },{...on,capture:true});
  resize();
  return {fly,zoom:magnify,cancel,dispose(){
    closed=true;signal.abort();pause();watch.disconnect();observer.disconnect();stop();p.target=-1;
  }};
}
