import type {Course} from "./pilot";
const index=new WeakMap<HTMLElement,{root:Element;zones:HTMLElement[]}>();
export function flyby(field:HTMLElement,p:Course,_scale:number,dt:number){
  const root=field.querySelector("[data-zones]");
  if(!root)return;
  let cache=index.get(field);
  if(!cache||cache.root!==root){
    cache={root,zones:Array.from(root.querySelectorAll<HTMLElement>("[data-zone]"))};
    index.set(field,cache);
  }
  if(p.target!==-1||(!p.vx&&!p.vy))return;
  for(const node of cache.zones){
    const kind=node.dataset.zone;
    const range=Math.hypot(p.x-Number(node.dataset.x),p.y-Number(node.dataset.y));
    if(kind==="flare"||kind==="cloud"){
      if(range<95){
        const drag=Math.exp(-dt*(kind==="flare"?6:3));
        p.vx*=drag;p.vy*=drag;
      }
    }else if(range<70&&!node.dataset.hit){
      node.dataset.hit="true";
      node.dispatchEvent(new CustomEvent("flyby",{detail:kind,bubbles:true}));
      break;
    }
  }
}
