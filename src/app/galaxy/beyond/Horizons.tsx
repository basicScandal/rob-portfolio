import { Pixels, accents, deep, mid } from "./Pixels";
import css from "./art.module.css";

// Zenith, sky, sunrise, rim light, distant peaks, basin, foreshore, silhouette.
export const skies = [
  ["#161944","#55519c","#ff916f","#ffe698","#894572","#542d66","#341e4b","#120e28"],
  ["#141843","#125783","#36bfca","#bcffea","#679ed1","#3664a5","#25467f","#151f4d"],
  ["#1a1034","#812443","#ff5424","#ffd878","#bd3541","#721c3e","#391332","#150e21"],
  ["#22174b","#8048b1","#ff9cc5","#fff0b8","#b260bc","#793f96","#402672","#18133e"],
  ["#082041","#156da5","#2acdda","#c4fff4","#458fc0","#235d98","#11346a","#091d3d"],
  ["#401c50","#ad4741","#ff9750","#fff1ba","#dc6347","#ac3d33","#672835","#29142b"],
  ["#280d35","#952856","#ff6574","#fff1ac","#cd405f","#771a4d","#491247","#1b1231"],
  ["#162c4a","#209485","#a4e992","#fff6ae","#398e71","#236577","#143b51","#101934"],
];

function randomSource(seed:number) {
  let n=107+seed;
  return (range:number)=>{
    n = Math.imul(n,1664525)+1013904223|0;
    return Math.floor((n>>>0)/4294967296*range);
  };
}

function horizon(kind:number) {
  const p=new Pixels(184,80);
  const [zenith,sky,dawn,light,peak,basin,shore,dark]=skies[kind];
  const random=randomSource(kind);
  p.rect(zenith,0,0,184,80);
  // Deliberate 16-bit colour bands over the dawn sky.
  for(let i=1;i<=8;i++) {
    const a=i<=4?zenith:sky, b=i<=4?sky:dawn;
    const shade=[1,3,5].map(x=>{
      const start=parseInt(a.slice(x,x+2),16), end=parseInt(b.slice(x,x+2),16);
      return Math.round(start+(end-start)*((i-1)%4+1)/4).toString(16).padStart(2,"0");
    }).join("");
    p.rect("#"+shade,0,4+i*5,184,80);
  }
  for(let i=0;i<64;i++) {
    const x=random(184),y=random(30);
    p.rect(i%4?dawn:light,x,y);
    if(i%20===0){p.rect(light,x-1,y,3);p.rect(light,x,y-1,1,3)}
  }
  if(kind===1){
    for(let x=0;x<122;x++) {
      const y=10+Math.round(7*Math.sin(x/13)+2*Math.sin(x/5));
      p.rect(x%7?"#199ba8":"#48c7bb",x,y,1,4+random(8));
      p.rect("#70f3cf",x,y+10,1,2);
    }
  }
  // Nearby ringed moon. Angle and colour make each skyline recognizable.
  const mx=kind%2?141:41, my=25;
  if(kind!==2 && kind!==5) {
    p.poly(dawn,mx-33,my+11,mx+34,my-14,mx+27,my-9,mx-33,my+13);
    p.oval(light,mx,my,15);
    p.oval(dawn,mx+1,my+2,14);
    p.oval(peak,mx+4,my+4,11);
    p.poly(light,mx-33,my+13,mx+33,my-11,mx+23,my-5,mx-23,my+13);
  } else {
    p.oval(light,mx,my+2,12);
    p.oval(dawn,mx-22,my-12,4);
  }
  for(let i=0;i<21;i++) p.rect(i%2?dawn:peak,random(185),19+random(26),5+random(22),1+random(2));

  if(kind===3){
    for(let i=0;i<28;i++) {
      const x=random(184),y=26+random(22);
      p.oval(light,x,y,14,4);
      p.oval(dawn,x-2,y+1,16,4);
    }
  } else {
    for(let i=0;i<9;i++) {
      const x=i*24+random(12)-14, y=25+random(21);
      p.poly(peak,x-26,53,x,y,x+27,53);
      p.poly(kind===1?light:basin,x-26,53,x,y,x-2,y+8,x+2,y+11,x-8,53);
    }
  }
  if(kind===5) {
    for(let i=0;i<6;i++){
      const x=99+i*9, y=20+random(17);
      p.poly(basin,x,52,x+3,y,x+10,y-1,x+5,52);
      p.rect(dark,x+4,y+4,2,9);
      p.rect(light,x+6,y+4,1,4);
    }
  }
  if(kind===2) {
    p.poly(shore,70,53,110,35,119,22,135,22,143,32,188,53);
    p.poly("#ff6a19",81,48,116,32,119,22,135,22,135,29,149,44,129,31,123,40,124,29);
    p.poly(light,112,36,122,22,129,22,125,26);
    for(let i=0;i<18;i++) p.rect(i%2?dawn:light,114+random(25),6+random(16),1,random(3)+1);
  }
  if(kind===6 || kind===4) {
    const x=130;
    p.poly(shore,x-14,52,x,16,x+6,52);
    p.poly(light,x-5,44,x,11,x-1,44);
    p.rect(dawn,x-1,0,2,16);
    p.rect(light,x-6,13,14);p.oval(light,x,13,2);
  }

  p.rect(basin,0,49,184,31);
  p.rect(peak,0,48,184,2);
  for(let i=0;i<90;i++){
    const x=random(184),y=50+random(22);
    const glow=Math.abs(x-mx)<12;
    p.rect(glow?light:i%4?shore:peak,x,y,1+random(glow?13:7));
  }
  if(kind===2 || kind===5 || kind===7) {
    p.poly(shore,74,50,140,50,184,64,184,80,20,80,67,63);
    p.poly(kind===2?"#ff711a":dawn,97,50,106,50,131,55,119,63,150,74,109,78,98,63,124,55);
  }
  if(kind===3){
    for(let i=0;i<12;i++) {
      const x=random(184), y=53+random(16);
      p.oval(peak,x,y,21,6);
      p.oval(shore,x,y+2,22,5);
    }
  }
  for(let side=0;side<2;side++) {
    for(let i=0;i<58;i++) {
      const x=side?183-i:i;
      const y=Math.round(40+i*.52+Math.sin(i*.25)*3)+random(4);
      p.rect(shore,x,y,1,80-y);
      p.rect(dark,x,y+5+random(6),1,80-y);
      if(kind===7 && i%3===0) {
        p.rect(dark,x,y-6,1,13);
        p.oval(basin,x,y-7,3,4+random(4));
      }
    }
  }
  return p.paths();
}

function settlement(kind:number,civ:number,size:number){
  const p=new Pixels(184,80), lights=new Pixels(184,80);
  const [,,,light,,,shade,base]=skies[kind];
  const accent=accents[civ];
  const random=randomSource(752+civ);
  const count=Math.min(size,8)*2+1;
  const span=9+count*3;
  p.poly(base,92-span-4,64,92-span,58,92+span,58,92+span+4,64);
  p.rect(mid[civ],92-span,58,span*2);
  p.rect(accent,92-span,62,span*2);
  for(let i=0;i<count;i++){
    const x=92+Math.ceil(i/2)*(i%2?-6:6), y=57-(i===0?12+size:5+random(8+size));
    p.rect(deep[civ],x-4,y,8,58-y);
    p.rect(base,x,y,4,58-y);
    p.rect(mid[civ],x-4,y,1,58-y);
    if(civ===0){
      p.rect(base,x,y-9,1,10);
      lights.rect(accent,x,y-10,1,2);
      p.oval(mid[civ],x,y,5,4);
      p.rect(light,x-3,y-2,3);
      p.rect(base,x-5,y,11,2);
    }else if(civ===1){
      p.poly(mid[civ],x-5,y+4,x+2,y-10,x+4,y+4);
      p.poly(accent,x-3,y+4,x+2,y-10,x,y+4);
    }else if(civ===2){
      p.rect(base,x-5,y,10,6);
      p.rect(mid[civ],x-4,y-4,2,9);
      p.rect(base,x+2,y-3,2,8);
      lights.rect("#ffaa44",x-4,y-5,2);
    }else{
      p.oval(accent,x,y,6,4);
      p.oval(mid[civ],x,y-1,6,3);
      p.rect(light,x-2,y-3,3);
    }
    for(let row=y+4;row<58;row+=3) {
      p.rect(random(2)?accent:light,x-2,row,2);
      if(random(2)) lights.rect(light,x+1,row,2);
    }
  }
  p.poly(shade,92-span,64,92+span,64,132,70,122,70,117,73,65,73,61,70,48,69);
  p.rect(base,60,67,64,2);
  p.rect(accent,67,67,48);
  if(kind===3) for(let i=0;i<3;i++) lights.rect(accent,80+i*12,73,3,4);
  return <>{p.paths()}<g className={css.lights}>{lights.paths()}</g></>;
}

export type ColonyProps={kind:number; civ:number; population:number; terraformed:boolean; building:boolean};
export function Vista({kind,civ,population,terraformed,building}:ColonyProps){
  const biome=terraformed?7:kind;
  return <>
    {horizon(biome)}
    <g className={css.drift}>
      <path fill={skies[biome][3]} d="M4 24h14v1H4zm13 2h16v1H17zm92-9h12v1h-12zm21-4h6v1h-6z"/>
    </g>
    {population>0 && settlement(biome,civ,Math.min(population,8))}
    {building && <g>
      <path fill="#15253f" d="M65 61V33h2v28zm-4-30h26v2H61zm15 2h1v5h-1z"/>
      <path fill="#ffbe53" d="M61 31h26v1H61zM64 30l2-4 4 4z"/>
      <g className={css.hoist}>
        <path fill="#3a476b" d="M71 36h12v5H71z"/>
        <path fill="#fdd488" d="M72 36h9v1h-9zm-3 5h2v1h-2zm10 3h1v2h-1z"/>
      </g>
    </g>}
  </>;
}
