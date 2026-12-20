import {distance,type Point} from "./pilot";
import {patrolPoint,type Sector} from "./routes";

// One clock for civilian traffic, real patrol targets and the navigation layer.
// Hidden objects keep their trajectory without compositing invisible sprites.
export function traffic(field:HTMLElement,sector:Sector,stars:Point[]){
  const icons=Array.from(field.querySelectorAll<HTMLElement>("[data-contact]"));
  const scenery=Array.from(field.querySelectorAll<HTMLElement>("[data-traffic]"));
  const points=stars.concat(sector.contacts.map(item=>item.home));
  let elapsed=0;

  function move(dt:number,still:boolean){
    if(!still)elapsed+=dt;
    for(const [i,item] of sector.contacts.entries()){
      if(item.kind!=="patrol")continue;
      const angle=elapsed*.29+item.civ*1.65;
      points[i+stars.length]=patrolPoint(item.home,angle);
      const art=icons[i].firstElementChild as HTMLElement;
      art.style.transform="rotate("+(angle+Math.PI/2)+"rad)";
    }
  }
  function paint(p:Point,width:number,height:number,scale:number,steady:boolean){
    const draw=(node:HTMLElement,spot:Point,turn=0)=>{
      const x=width*.5+(spot.x-p.x)*scale;
      const y=height*.47+(spot.y-p.y)*scale;
      const off=x< -45||x>width+45||y<0||y>height-45;
      if(node.hidden!==off)node.hidden=off;
      if(off)return;
      node.style.transform="translate3d("+x+"px,"+y+"px,0) rotate("+turn+"rad)";
      if(node.tagName==="BUTTON"){
        const tab=x<23||x>width-23||y<76||y>height-100?-1:0;
        if(node.tabIndex!==tab)node.tabIndex=tab;
      }
    };
    icons.forEach((el,i)=>{
      const site=sector.contacts[i];
      if(site.kind==="gate"&&distance(p,site.home)>510){el.hidden=true;return;}
      if(!steady||site.kind==="patrol")draw(el,points[i+stars.length]);
    });
    sector.traffic.forEach(({kind,from,to},i)=>{
      if(kind==="rocks"){if(!steady)draw(scenery[i],from,i*1.9);return;}
      const phase=elapsed*.34+i;
      const t=(1-Math.cos(phase))*.5;
      const dx=to.x-from.x,dy=to.y-from.y;
      draw(scenery[i],{x:from.x+dx*t,y:from.y+dy*t},Math.atan2(dy,dx)+(Math.sin(phase)<0?Math.PI:0));
    });
  }
  // Keep distant contacts out of the helm until the player enters their range.
  function nearest(p:Point,star:number){
    let id=star,d=Math.min(143,distance(p,stars[star]));
    for(let i=stars.length;i<points.length;i++){
      const r=distance(p,points[i]);
      if(r<d){id=i;d=r;}
    }
    return id;
  }
  function find(p:Point){
    let id=-1,d=Infinity;
    sector.contacts.forEach((item,i)=>{
      if(item.kind==="gate"||item.kind==="patrol"||item.kind==="yard")return;
      const r=distance(p,item.home);
      if(r<d){id=i+stars.length;d=r;}
    });
    return id;
  }
  return {points,move,paint,nearest,find,icons};
}
