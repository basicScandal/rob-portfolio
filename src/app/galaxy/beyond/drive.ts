import {advance,assist,bounds,burn,clamp,gameStick,distance,nextSignal,waypoint,type Course,type Point} from "./pilot";

import {flyby} from "./frontNav";
import {traffic} from "./drift";
import {crossing,type Sector} from "./routes";

export type FlightApi={
  scan:()=>void;
  next:()=>void;
  find:()=>void;
  fly:(id:number)=>void;
  zoom:(factor:number)=>void;
  cancel:()=>void;
};
type Instruments={near:number;target:number;inRange:boolean;preview:number;free:boolean};
type Controls={
  field:HTMLElement; sector:Sector; pilot:Course; stars:Point[]; dock:(id:number)=>void;
  update:(info:Instruments)=>void; sound:(name:string)=>void;
};

// A single frame loop owns input, projection and painting. React only hears about
// changes of destination, arrival and crossings of the docking threshold.
export function drive({field,pilot:p,stars,sector,dock,update,sound}:Controls) {
  const panel=field.parentElement as HTMLElement;
  const get=(name:string)=>panel.querySelector<HTMLElement>("[data-"+name+"]")!;
  const sky=get("sky"),dust=get("dust"),ship=get("vessel"),radar=get("locator"),stick=get("stick"),needle=get("thumb"),speed=get("speed");
  const bearing=get("bearing"),marker=get("waypoint");
  const gauge=get("fuel"),pulse=get("pulse"),readout=get("scan-result");
  const front=Array.from(field.querySelectorAll<HTMLElement>("[data-front]"));
  const controls=Array.from(panel.querySelectorAll<HTMLElement>("[data-hud]"));
  let masks:DOMRect[]=[];
  function shield(el:HTMLElement,x:number,y:number){
    const masked=masks.some(r=>x>=r.left-6&&x<=r.right+6&&y>=r.top-6&&y<=r.bottom+6);
    if(el.inert!==masked)el.inert=masked;
  }
  const nodes=Array.from(field.querySelectorAll<HTMLElement>("[data-system]"));
  const span=bounds(stars.length);
  const drift=traffic(field,sector,stars);
  const {points}=drift;
  const live=nodes.flatMap((node,i)=>node.dataset.dark==="true"?[]:[i]);
  const unseen=live.filter(i=>nodes[i].dataset.seen==="false");
  const closest=()=>live.reduce((best,i)=>distance(p,stars[i])<distance(p,stars[best])?i:best,live[0]??0);
  const nearest=()=>drift.nearest(p,closest());
  const mark={x:0,y:0};
  let preview=-1,holdTimer=0,tapTime=0,burst=0,pingTimer=0;
  let tapPoint:Point|null=null,boostVector:Point|null=null;
  let lastPad=-1,padActive=false;
  let ring:Animation|undefined;
  function scan(){
    sound("scan");
    field.setAttribute("data-pinging","");
    field.parentElement?.setAttribute("data-scan","");
    const fleets=nodes.filter(el=>el.dataset.threat==="true"&&el.dataset.dark!=="true").length;
    const loot=sector.contacts.filter(c=>!["patrol","gate","yard"].includes(c.kind)).length;
    readout.textContent=loot+" caches · "+fleets+" rival systems · Gates on radar";
    readout.hidden=false;
    ring?.cancel();
    if(!reduce.matches)ring=pulse.animate([
      {transform:"scale(.03)",opacity:1},{transform:"scale(1)",opacity:0}
    ],{duration:840,easing:"cubic-bezier(.2,.8,.2,1)"});
    clearTimeout(pingTimer);
    pingTimer=window.setTimeout(endScan,4400);
  }
  function endScan(){
    field.removeAttribute("data-pinging");
    panel.removeAttribute("data-scan");
    readout.hidden=true;
  }
  function controller(){
    let pad:Gamepad|undefined;
    try{pad=Array.from(navigator.getGamepads?.()??[]).find((x):x is Gamepad=>!!x&&x.mapping==="standard"&&x.connected);}
    catch{return;}
    if(!pad||!document.hasFocus()||document.querySelector("dialog[open]")){lastPad=-1;return;}
    const buttons=pad.buttons.reduce((bits,b,i)=>b.pressed?bits|(1<<i):bits,0);
    const down=buttons&~lastPad;
    lastPad=buttons;
    if(down&2)cancel();
    else if(down&8)next();
    else if(down&4)scan();
    else if((down&1)&&p.target<0)fly(preview>=0?preview:nearest());
    return gameStick(pad.axes[0],pad.axes[1]);
  }
  const reduce=matchMedia("(prefers-reduced-motion:reduce)");
  const keys=new Set<string>();
  const inputs=new Map<number,Point>();
  const signal=new AbortController();
  const on={signal:signal.signal};
  let width=0,height=0,scale=1,frame=0,time=0,visible=true,closed=false;
  let start:Point|null=null,vector={x:0,y:0},drag=false,pinch=0,blocked=false;
  // Mobile browsers can retarget a tap to a nearby button. Preserve the
  // original hit so tapping empty space can never spend a scouting turn.
  let emptyTap:Point|null=null;
  let zoom=p.zoom,last="",lastSpeed=-1;
  const pause=()=>{cancelAnimationFrame(frame);time=frame=0;};
  function request(){if(!closed && !frame && visible && !document.hidden)frame=requestAnimationFrame(tick);}
  function stop(){
    clearTimeout(holdTimer);burst=0;boostVector=null;
    keys.clear();inputs.clear();start=null;drag=false;pinch=0;
    vector={x:0,y:0};stick.hidden=true;p.vx=p.vy=0;
  }
  function render(steady=false){
    const small=width<670;
    scale=Math.min(1.35,Math.max(.56,Math.min(width/840,height/630)))*zoom;
    const cx=width*.5,cy=height*.47;
    const near=preview>=0?preview:nearest();
    const free=p.target===points.length;
    const selected=p.target<0?near:p.target;
    const inRange=distance(p,points[near])<=172;
    const next=[near,p.target,inRange,preview].join("/");
    const changed=last!==next;
    if(changed){last=next;update({near,target:p.target,inRange,free,preview});}
    const v=Math.round(Math.hypot(p.vx,p.vy));
    if(v!==lastSpeed){speed.textContent=String(v);lastSpeed=v;}
    const shift=(el:HTMLElement,x:number,y:number)=>{el.style.transform="translate3d("+x+"px,"+y+"px,0)";};
    const depth=reduce.matches?0:1;
    if(!steady)field.style.setProperty("--unit",String(scale));
    if(!steady)for(const el of front){
      const x=cx+(Number(el.dataset.x)-p.x)*scale,y=cy+(Number(el.dataset.y)-p.y)*scale;
      shift(el,x,y);
      if(el.tagName==="BUTTON"){
        if(x<24||x>width-24||y<46||y>height-60)el.inert=true;
        else shield(el,x,y);
      }
    }
    if(!steady){
      shift(sky,(span.x*.5-p.x)*.043*depth,(span.y*.5-p.y)*.043*depth);
      shift(dust,(span.x*.5-p.x)*.157*depth,(span.y*.5-p.y)*.157*depth);
      ship.style.transform="translate(-50%,-50%) rotate("+p.heading+"rad)";
      ship.style.setProperty("--burn",String(clamp(v/380,.14,2.5)));
      ship.style.setProperty("--sweep",String(depth*clamp(v/680,0,1)));
      radar.style.transform="translate("+p.x/span.x*100+"%,"+p.y/span.y*100+"%)";
    }
    drift.paint(p,width,height,scale,steady);
    drift.icons.forEach((el,i)=>{
      if(!el.hidden&&(!steady||sector.contacts[i].kind==="patrol")){
        const spot=points[i+stars.length];
        shield(el,cx+(spot.x-p.x)*scale,cy+(spot.y-p.y)*scale);
      }
    });
    if(steady&&!changed&&selected<stars.length)return;
    drift.icons.forEach((el,i)=>{
      const active=i+stars.length===selected;
      if(el.hasAttribute("data-lock")!==active)el.toggleAttribute("data-lock",active);
    });
    nodes.forEach((el,i)=>{
      if(el.dataset.dark==="true"){el.hidden=true;return;}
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
      shield(el,x,y);
      const tab=x<24||x>width-24||y<85||y>height-123?-1:0;
      if(el.tabIndex!==tab)el.tabIndex=tab;
    });
    const aim=free?mark:points[selected];
    const dx=(aim.x-p.x)*scale,dy=(aim.y-p.y)*scale;
    marker.hidden=!free;
    if(free)shift(marker,dx,dy);
    const edge=height<470?72:small?145:112;
    const ratio=Math.max(1,Math.abs(dx)/Math.max(20,cx-32),Math.abs(dy)/Math.max(25,cy-edge));
    bearing.hidden=ratio<=1;
    if(!bearing.hidden)bearing.style.transform="translate("+dx/ratio+"px,"+dy/ratio+"px) rotate("+Math.atan2(dy,dx)+"rad)";
  }
  function tick(now:number){
    frame=0;
    const pad=padActive?controller():undefined;
    const idle=!keys.size&&!drag&&!burst&&!pad?.x&&!pad?.y&&!p.vx&&!p.vy&&p.target<0&&zoom===p.zoom;
    if(idle&&time&&now-time<41&&!reduce.matches){request();return;}
    const dt=time?Math.min((now-time)/1000,.06):1/60;
    drift.move(dt,reduce.matches);
    time=now;
    const pressed=(a:string,b:string)=>Number(keys.has(a)||keys.has(b));
    const keyboard={x:pressed("d","arrowright")-pressed("a","arrowleft"),y:pressed("s","arrowdown")-pressed("w","arrowup")};
    const input=drag?vector:keyboard.x||keyboard.y?keyboard:pad?.x||pad?.y?pad:burst&&boostVector?boostVector:keyboard;
    if(input.x||input.y)preview=-1;
    const magnitude=Math.hypot(input.x,input.y);
    const thrust=keys.has("b")||keys.has("shift")||(lastPad>0&&!!(lastPad&128))||magnitude>1.6||burst>0;
    const boost=burn(p,thrust&&(magnitude>0||p.target===points.length),dt);
    burst=Math.max(0,burst-dt);
    gauge.style.transform="scaleX("+p.fuel+")";
    if(ship.hasAttribute("data-boost")!==boost)ship.toggleAttribute("data-boost",boost);
    gauge.toggleAttribute("data-hot",!!p.hot);
    const star=closest();
    const lift=magnitude&&nodes[star].dataset.seen==="true"?assist(p,input,stars[star]):1;
    gauge.toggleAttribute("data-assist",lift>1.12);
    const arrived=advance(p,points,input,boost,dt,stars.length,mark,lift);
    zoom+=(p.zoom-zoom)*(reduce.matches?1:1-Math.exp(-dt*14));
    if(Math.abs(p.zoom-zoom)<.001)zoom=p.zoom;
    render(idle);
    if(arrived!==-1&&arrived!==points.length){arrive(arrived);return;}
    flyby(field,p,scale,dt);
    if(p.target<0&&(drag||magnitude||p.vx||p.vy)){
      const hit=sector.contacts.findIndex(site=>site.kind!=="patrol"&&distance(p,site.home)<(site.kind==="gate"?32:48));
      if(hit>=0){arrive(hit+stars.length);return;}
    }
    if(!reduce.matches||keys.size||drag||p.vx||p.vy||p.target>=0||zoom!==p.zoom||padActive||burst||(p.fuel??1)<1)request();
    else time=0;
  }
  function cancel(){preview=-1;p.target=-1;stop();render();request();}
  function next(){
    if(!unseen.length)return;
    stop();p.target=-1;
    preview=nextSignal(p,stars,unseen,preview);
    sound("move");render();request();
  }
  function inspect(target:Element|null){
    const button=target?.closest<HTMLElement>("[data-system],[data-contact]");
    if(!button||button.inert||button.hidden)return;
    const i=button.hasAttribute("data-system")?nodes.indexOf(button):stars.length+drift.icons.indexOf(button);
    if(i<0||!points[i])return;
    blocked=true;emptyTap=null;
    stop();p.target=-1;preview=i;
    sound("scan");render();request();
  }
  function plot(x:number,y:number){
    const box=field.getBoundingClientRect();
    const offset={x:x-box.left-width*.5,y:y-box.top-height*.47};
    cancel();
    if(Math.hypot(offset.x,offset.y)<20)return;
    Object.assign(mark,waypoint(p,offset,scale,stars.length));
    sound("move");
    if(reduce.matches)Object.assign(p,mark);
    else p.target=points.length;
    render();request();
  }
  function arrive(id:number){
    const site=sector.contacts[id-stars.length];
    stop();
    if(site?.kind==="gate"){
      const other=sector.slots[site.id===4?5:4];
      Object.assign(p,crossing(site.home,other,stars.length));
      if(!reduce.matches)field.animate([
        {opacity:.22,transform:"scale(1.65)"},{opacity:1,transform:"scale(1)"}
      ],{duration:800,easing:"cubic-bezier(.2,.8,.2,1)"});
      render();
    }
    dock(id);request();
  }
  function fly(id:number){
    if(!points[id]||nodes[id]?.dataset.dark==="true")return;
    stop();preview=-1;p.target=id;
    sound("move");
    if(reduce.matches){
      p.x=clamp(points[id].x-(id<stars.length?106:36),50,span.x-50);
      p.y=clamp(points[id].y+24,50,span.y-50);p.target=-1;
      render();arrive(id);
    }else request();
  }
  function magnify(factor:number){
    const near=closest();
    if(factor>1&&p.zoom>=1.95&&distance(p,stars[near])<172&&nodes[near].dataset.seen==="true"){
      fly(near);return;
    }
    p.zoom=clamp(p.zoom*factor,.48,2.1);request();
  }
  function resize(){
    width=field.clientWidth;height=field.clientHeight;
    const box=panel.getBoundingClientRect();
    masks=controls.map(el=>el.getBoundingClientRect()).filter(r=>r.width>0)
      .map(r=>new DOMRect(r.x-box.x,r.y-box.y,r.width,r.height));
    drift.move(0,reduce.matches);render();request();
  }
  const observer=new ResizeObserver(resize);
  observer.observe(field);
  for(const el of controls)observer.observe(el);
  const watch=new IntersectionObserver(([entry])=>{
    visible=entry.isIntersecting;
    if(visible)request();else{stop();pause();}
  });
  watch.observe(field);
  document.addEventListener("visibilitychange",()=>{if(document.hidden){stop();pause();}else request();},on);
  window.addEventListener("blur",()=>{stop();request();},on);
  reduce.addEventListener("change",request,on);
  function pads(){
    try{padActive=Array.from(navigator.getGamepads?.()??[]).some(x=>x?.connected&&x.mapping==="standard");}
    catch{padActive=false;}
    lastPad=-1;
    if(padActive)request();
  }
  window.addEventListener("gamepadconnected",pads,on);
  window.addEventListener("gamepaddisconnected",pads,on);
  const directions=["w","s","a","d","arrowup","arrowdown","arrowleft","arrowright","b","shift"];
  window.addEventListener("keydown",e=>{
    if(e.ctrlKey||e.altKey||e.metaKey||e.defaultPrevented||e.target instanceof HTMLInputElement||
      e.target instanceof HTMLSelectElement||e.target instanceof HTMLTextAreaElement||document.querySelector("dialog[open]"))return;
    const k=e.key.toLowerCase();
    if(e.shiftKey&&["r","l"].includes(k))return;
    if(directions.includes(k)){
      e.preventDefault();
      if(!e.repeat&&k!=="shift")sound("move");
      keys.add(k);request();
    }else if(!e.repeat){
      if(k==="escape"||(k===" "&&(e.target===field||e.target===document.body))){e.preventDefault();cancel();}
      if(k==="n"){e.preventDefault();next();}
      if(k==="q"){e.preventDefault();scan();}
      if(k==="+"||k==="=")magnify(1.4);
      if(k==="-")magnify(.72);
      if(k==="e"&&p.target<0){e.preventDefault();fly(preview>=0?preview:nearest());}
      if(k==="f"&&p.target<0){e.preventDefault();fly(drift.find(p));}
    }
  },on);
  window.addEventListener("keyup",e=>{keys.delete(e.key.toLowerCase());request();},on);
  field.addEventListener("wheel",e=>{
    if(e.ctrlKey||!e.deltaY)return;
    e.preventDefault();magnify(Math.exp(-clamp(e.deltaY,-100,100)*.004));
  },{...on,passive:false});
  function separation(){const [a,b]=inputs.values();return distance(a,b);}
  field.addEventListener("contextmenu",e=>{
    e.preventDefault();
    if(!drag&&!pinch&&e.target instanceof Element)inspect(e.target);
  },on);
  field.addEventListener("pointerdown",e=>{
    clearTimeout(holdTimer);
    if(e.button!==0)return;
    const spot={x:e.clientX,y:e.clientY};
    inputs.set(e.pointerId,spot);
    if(inputs.size===2){pinch=separation();start=null;blocked=true;drag=false;stick.hidden=true;return;}
    if(inputs.size===1){
      start=spot;blocked=false;
      const hit=document.elementFromPoint(spot.x,spot.y);
      emptyTap=hit&&field.contains(hit)&&!hit.closest("button")?spot:null;
      if(!emptyTap)holdTimer=window.setTimeout(()=>inspect(hit),480);
      if(e.pointerType==="touch"&&tapPoint&&performance.now()-tapTime<325&&distance(spot,tapPoint)<44){
        const box=field.getBoundingClientRect();
        const dx=spot.x-box.left-width*.5,dy=spot.y-box.top-height*.47;
        const angle=Math.hypot(dx,dy)>16?Math.atan2(dy,dx):p.heading;
        cancel();blocked=true;emptyTap=null;tapPoint=null;
        boostVector={x:Math.cos(angle),y:Math.sin(angle)};burst=.56;
        sound("move");request();
      }
    }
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
      clearTimeout(holdTimer);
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
    clearTimeout(holdTimer);
    if(!inputs.delete(e.pointerId))return;
    if(!blocked&&emptyTap&&e.pointerType==="touch"&&e.type==="pointerup"){
      tapPoint=emptyTap;tapTime=performance.now();
    }else tapPoint=null;
    if(inputs.size<2)pinch=0;
    if(inputs.size===0){drag=false;start=null;stick.hidden=true;request();}
  }
  window.addEventListener("pointerup",release,on);
  window.addEventListener("pointercancel",release,on);
  field.addEventListener("click",e=>{
    if(blocked&&e.detail){e.stopPropagation();e.preventDefault();}
    else if(e.detail&&emptyTap){
      e.stopPropagation();e.preventDefault();plot(emptyTap.x,emptyTap.y);
    }
    emptyTap=null;blocked=false;
  },{...on,capture:true});
  resize();pads();
  return {fly,next,scan,find:()=>fly(drift.find(p)),zoom:magnify,cancel,dispose(){
    clearTimeout(pingTimer);ring?.cancel();endScan();
    closed=true;signal.abort();pause();watch.disconnect();observer.disconnect();stop();p.target=-1;
  }};
}
