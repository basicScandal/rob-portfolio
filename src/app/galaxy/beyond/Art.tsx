"use client";

import { memo, useEffect, useId, useRef, type ReactNode } from "react";
import { Portrait } from "./Portraits";
import { Vista, skies, type ColonyProps } from "./Horizons";
import { Pixels, accents, deep, mid } from "./Pixels";
import css from "./art.module.css";

// Illustrations accompany text labels and are never interactive themselves.
function Plate({w,h,children}:{w:number;h:number;children:ReactNode}){
  const ref=useRef<SVGSVGElement>(null);
  useEffect(()=>{
    const node=ref.current;
    if(!node || !("IntersectionObserver" in window)) return;
    let visible=false;
    function sync(){
      if(node) node.dataset.active=String(visible && !document.hidden);
    }
    const observer=new IntersectionObserver(([entry])=>{
      visible=entry.isIntersecting;
      sync();
    });
    observer.observe(node);
    document.addEventListener("visibilitychange",sync);
    return ()=>{
      observer.disconnect();
      document.removeEventListener("visibilitychange",sync);
    };
  },[]);
  return <svg ref={ref} aria-hidden="true" viewBox={"0 0 "+w+" "+h} width="100%" style={{aspectRatio:w+"/"+h}} className={css.plate} shapeRendering="crispEdges">
    {children}
  </svg>;
}

function index(id:number,count:number) {
  return Number.isInteger(id) && id>=0 && id<count ? id : 0;
}

export const Ambassador=memo(function Ambassador({civ}:{civ:number}){
  return <Plate w={64} h={64}><Portrait civ={index(civ,4)}/></Plate>;
});

export const Landscape=memo(function Landscape(props:ColonyProps){
  return <Plate w={184} h={80}><Vista {...props} kind={index(props.kind,8)} civ={index(props.civ,4)}/></Plate>;
});

type VesselProps={civ:number; hull:string; paint?:string};
export const Vessel=memo(function Vessel({civ,hull,paint}:VesselProps){
  const id=index(civ,4), armor=deep[id], trim=mid[id], beam=accents[id];
  const coat=paint && /^#([a-f0-9]{3}|[a-f0-9]{6})$/i.test(paint)? paint:beam;
  const gunmetal="#293958", shadow="#0a1127", shine="#f7ffe9", metal="#a4bcd4";
  const craft=new Pixels(60,20);
  const plume=new Pixels(60,20);
  // Paint a dorsal plan view with an independent exhaust layer. Each
  // civilization uses a different spar profile and engine placement.
  const scout=hull==="Scout", cruiser=hull==="Cruiser";
  const bow=scout?51:58, y=scout?9:cruiser?2:5;
  const pod=(x:number,cy:number,length:number)=>{
    craft.rect(shadow,x-2,cy-2,length+2,5);
    craft.rect(armor,x,cy-1,length-1,3);
    craft.rect(coat,x+2,cy-2,length-5,2);
    craft.rect(shine,x+3,cy-2,3);
    craft.rect(beam,x-2,cy-1,1,3);
    plume.poly(beam,x-3,cy-1,x-3,cy+2,x-13,cy+1);
    plume.rect(shine,x-7,cy,4);
  };
  if(hull==="Corsair"){
    // Forked bow, swept wings and three gold launch tubes on each spar.
    craft.poly(shadow,12,3,32,5,40,11,57,10,51,15,31,18,16,8);
    craft.poly(armor,14,4,31,6,41,12,56,11,52,13,36,17,21,12);
    craft.poly(trim,22,7,30,7,44,14,38,15);
    craft.poly(coat,13,3,31,5,38,10,30,7,15,6);
    craft.rect(shine,42,11,13);
    for(let i=0;i<3;i++){
      craft.rect(gunmetal,29+i*4,9+i*2,4,3);
      craft.rect("#ffbf66",30+i*4,9+i*2,3);
      craft.rect(shine,32+i*4,9+i*2);
    }
    pod(14,5,13);
  }else if(id===0){
    craft.poly(shadow,12,y,22,y,44,17,34,20,20,12);
    craft.poly(metal,13,y,21,y,43,17,28,15);
    craft.poly(trim,15,y+1,20,y+1,35,16,28,15);
    craft.poly(coat,19,y+5,32,y+4,48,16,38,18);
    pod(16,y+2,13);
  }else if(id===1){
    craft.poly(armor,13,18,24,y+2,52,y,29,13,26,20);
    craft.poly(trim,16,18,24,y+2,50,y,26,y+6);
    craft.poly(coat,22,y+5,26,y+1,55,y,32,y+3);
    craft.poly(beam,19,18,27,y+9,23,18);
    pod(18,14,9);
  }else if(id===2){
    craft.poly(gunmetal,14,20,16,y+3,40,y+3,52,11,50,16,33,15,33,20);
    craft.rect(armor,21,y,12,15-y);
    craft.rect(trim,24,y+1,7,11-y);
    craft.rect(coat,18,y,7,2);
    craft.rect(metal,37,y+4,17,2);
    craft.rect(shadow,31,10,13,3);
    craft.rect(coat,33,11,5);
    pod(14,y+5,15);
  }else{
    craft.poly(armor,12,17,23,y+4,39,y+1,43,y+7,26,13,28,20);
    craft.oval(armor,34,y+4,11,5);
    craft.oval(trim,34,y+3,10,4);
    craft.oval(coat,35,y+2,7,2);
    craft.oval(shine,37,y+1,2,1);
    for(let i=0;i<3;i++) craft.oval(coat,19+i*4,y+6-i*2,1);
    pod(18,14,10);
  }
  if(cruiser){
    craft.rect(shadow,20,11,27,7);
    craft.rect(armor,22,12,25,6);
    craft.rect(trim,28,11,12,2);
    craft.rect(metal,42,12,13,2);
    craft.rect(shine,43,12,11);
    craft.rect(coat,30,10,12,2);
    craft.rect(gunmetal,37,9,4,3);
    craft.rect(beam,38,10,2);
    pod(13,12,13);
  }
  const nose=id===2?16:19;
  craft.poly(shadow,13,15,26,15,37,11,47,12,bow,nose,bow,20,13,20);
  craft.poly(armor,15,16,25,16,36,12,46,12,bow,nose,bow,20,15,20);
  craft.poly(metal,17,16,35,13,44,13,bow-2,nose,47,18,22,18);
  craft.poly(coat,22,17,35,14,47,14,bow-3,nose,46,17);
  craft.rect(gunmetal,25,18,18,2);
  craft.rect(shadow,39,16,8,4);craft.rect(beam,41,17,6,3);craft.rect(shine,43,17,3);
  if(!scout) craft.rect(coat,50,19,bow-53);
  for(let i=0;i<4;i++) craft.rect(beam,28+i*3,19);
  pod(16,19,11);
  const jets=plume.paths(), body=craft.paths();
  return <Plate w={60} h={40}>
    {[false,true].map(flip=><g key={String(flip)} transform={flip?"translate(0 40) scale(1 -1)":undefined}>
      <g className={css.plume}>{jets}</g>
      {body}
      {flip && <g opacity=".27">{body.map(el=><path key={el.key} d={el.props.d} fill={shadow}/>)}</g>}
    </g>)}
  </Plate>;
});

export const Globe=memo(function Globe({kind}:{kind:number}){
  const id=useId(), biome=index(kind,8);
  const [sky,,,light,land,sea]=skies[biome];
  const texture=new Pixels(80,64);
  for(let y=3;y<62;y++){
    for(let x=0;x<80;x++){
      const a=x*Math.PI/40;
      const n=Math.sin(4*a+y*.12)+Math.cos(2*a-y*.35)+.5*Math.cos(11*a+y*.64+biome)+Math.sin(a+biome);
      if(n>.5)texture.rect(n>1.85?light:land,x,y);
      if(Math.sin(4*a+y*.07)+Math.sin(y*.86+n*.23)>1.8) texture.rect("#aaeaff",x,y);
    }
  }
  const swath=texture.paths();
  return <Plate w={64} h={64}>
    <defs><clipPath id={id}><circle cx={32} cy={32} r={29}/></clipPath></defs>
    <g clipPath={"url(#"+id+")"}>
      <rect width={64} height={64} fill={sea}/>
      <g className={css.spin}>
        {swath}<g transform="translate(80)">{swath}</g>
      </g>
      <g stroke="#adfff1" opacity=".36" strokeWidth=".5" fill="none" shapeRendering="geometricPrecision">
        {[8,16,23,28].map(rx=><ellipse key={rx} cx={32} cy={32} ry={29} rx={rx}/>)}
        {[12,16,21,26,32,38,43,48,52].map(y=><path key={y} d={"M1 "+y+"h62"}/>)}
      </g>
      <path opacity=".64" fill={sky} d="M34 0C57 25 28 60 8 52L5 64H64V0Z"/>
      <g opacity=".36">{Array.from({length:22},(_,i)=><path key={String(3*i)} fill={sky} d={"M0 "+(3*i)+"h64v1H0Z"}/>)}</g>
    </g>
    <circle cx={32} cy={32} r={29} fill="none" stroke="#8bffcd" strokeWidth=".6" shapeRendering="geometricPrecision"/>
  </Plate>;
});
