import { Pixels, accents, mid, deep } from "./Pixels";
import css from "./art.module.css";

const ink="#0d1027", bone="#ffefd4", silver="#bde6ea", coal="#1b2442";
function terran(p:Pixels,e:Pixels){
  // Commander with silver curls and a gold ear radio.
  p.oval(ink,32,23,17,21);
  p.rect(ink,19,19,14,18);
  p.poly("#783f40",18,22,23,13,33,17,33,50,26,46,20,38);
  p.poly("#bd684b",20,23,23,15,33,18,33,46,27,45,22,36);
  p.poly("#ee9863",22,21,25,16,33,18,33,23,26,22,22,25);
  p.poly("#ee9863",21,29,31,31,28,36,26,37,22,34);
  p.rect("#ffc180",22,30,4,1);
  p.rect("#ee9863",30,42,3,2);
  p.poly(coal,21,25,23,23,30,25,30,27,25,25);
  p.poly("#71393e",22,27,30,27,30,30,25,30);
  e.rect(bone,23,27,6,2);e.rect(ink,25,27,3,3);e.rect(accents[0],25,27);
  p.poly("#71393e",31,27,32,29,32,36,28,35);
  p.rect("#ffc180",31,31,2,3);
  p.rect("#542e37",27,38,5);p.rect("#f4a371",29,39,3);
  p.oval("#485379",23,15,9,10);p.oval("#485379",30,10,10,8);
  p.oval(silver,22,13,7,7);p.oval(silver,30,9,9,6);
  p.poly("#7898b4",15,16,22,16,32,9,32,16,25,17,21,22,19,28);
  p.poly(bone,15,14,23,5,31,3,26,7,25,10,22,9);
  p.poly(silver,22,15,29,9,32,8,32,11);
  p.rect(ink,15,23,5,12);p.rect("#ffc55e",16,24,3,7);
  p.rect(bone,16,24,2,3);p.rect(accents[0],17,32,2,2);
}

function veyari(p:Pixels,e:Pixels){
  // Translucent fan fins, luminous scales and an elongated chin.
  p.poly(ink,1,6,15,14,16,0,30,8,33,5,33,50,26,48,16,34,7,29);
  p.poly("#4451a6",3,9,17,16,17,2,31,10,32,30,16,33,9,27);
  p.poly("#7798ea",3,9,18,20,17,3,29,12,16,28,8,23);
  p.poly("#81ffff",4,10,17,17,18,21);
  p.poly("#81ffff",17,2,29,10,23,11);
  p.poly("#2a3470",6,15,17,23,12,23);
  p.poly("#2a3470",2,27,20,32,18,38,12,37);
  p.poly("#b69cff",4,29,19,32,13,34);
  p.oval("#272c5a",32,23,17,16);
  p.oval("#5c78be",32,22,16,15);
  p.oval("#a6d6fb",32,21,14,13);
  p.poly("#e1fbfc",20,21,23,12,33,8,28,14,27,18);
  p.poly("#626eba",16,22,32,29,32,50,26,47,22,39,18,35);
  p.poly("#8facf0",25,37,30,31,32,39,32,47,29,46);
  p.poly("#283365",30,32,32,28,32,40,29,38);
  p.poly(ink,17,23,24,24,30,30,28,35,22,33,18,29);
  e.poly(accents[1],19,25,24,26,29,31,27,33,22,31);
  e.rect("#274d94",24,27,2,5);e.rect("white",22,27,2,2);
  p.poly("#45599b",32,7,32,27,28,16);
  p.poly(accents[1],32,9,32,22,30,16);
  p.rect(ink,29,42,3);p.rect(accents[1],30,43,2);
  for(let i=0;i<3;i++) p.rect(accents[1],20+2*i,34+2*i,2);
}

function korr(p:Pixels,e:Pixels){
  // Basalt brow, forward ivory tusks, iron flight suit.
  p.poly(ink,9,10,20,13,24,7,32,4,33,49,15,42,10,34,11,24,5,16,4,5);
  p.poly("#934033",10,12,21,14,26,8,33,5,33,48,14,40,12,35,12,23);
  p.poly("#bd5230",13,17,25,10,32,9,32,19,26,23,18,22);
  p.poly("#ef8543",14,17,26,11,32,11,19,19);
  p.poly("#80342c",19,14,24,5,28,12);
  p.poly("#ffc970",21,11,24,5,25,9);
  p.poly("#ffc970",28,11,32,3,32,17);
  p.poly("#bd6943",5,5,11,14,18,17,13,24,8,19);
  p.poly(bone,5,5,13,14,17,16,13,18,8,15);
  p.poly(ink,13,21,23,21,30,25,26,31,18,29);
  e.poly("#ff5c21",15,23,23,23,28,26,26,29,19,28);
  e.poly("#ffe967",18,24,23,24,27,26,23,27);
  e.rect(ink,22,24,2,4);
  p.poly("#ff8a31",12,19,23,18,29,23,22,21,14,21);
  p.poly("#db6133",13,27,21,31,23,36,14,33);
  p.poly("#d67543",22,33,30,25,33,27,33,37,24,37);
  p.poly("#eca354",24,32,31,28,33,28,33,31);
  p.rect(ink,28,32,2,2);
  p.poly("#422035",14,33,25,37,32,38,32,47,25,45,17,41);
  p.poly("#9b4937",20,40,28,39,33,40,33,47,24,44);
  p.poly("#ffd086",16,27,23,37,21,42,18,40);
  p.poly(bone,16,27,23,37,20,39);
  p.rect(bone,25,37,2,2);p.rect(bone,29,38,1,2);
  p.rect("#ffb358",25,42,4);
}

function choir(p:Pixels,e:Pixels){
  // Starry bell cap and four separate bioluminescent eyes.
  p.poly(ink,1,22,20,6,32,4,33,49,22,46,15,32,2,29);
  for(let i=0;i<4;i++) {
    const x=7+i*3;
    p.rect("#5d5699",x,26,1,13+i%3*3);
    p.oval(i%2?"#ffada6":"#a9ffd1",x,39+i%3*3,1,2);
  }
  p.oval("#723c8c",32,25,31,8);
  p.oval("#f0a4e5",32,24,29,7);
  for(let x=6;x<30;x+=4) p.poly("#ac56ac",x,28,x+6,22,x+8,22,x+1,29);
  p.poly("#303559",15,22,32,24,32,47,26,46,18,39);
  p.poly("#527489",17,30,22,32,27,41,32,41,32,50,25,47,21,41);
  p.poly("#a5efc3",18,34,28,44,32,44,32,49,26,46,22,42);
  p.oval(ink,25,34,5,6);p.oval(ink,19,29,3);
  e.oval("#ffcd92",25,34,3,4);e.oval("#ffffbb",19,29,2);
  e.oval("#fffce6",24,33,2);e.rect("#f48f66",25,35,2,2);
  p.rect("#244152",30,44,2);
  p.poly("#69468c",1,25,4,18,18,9,24,4,32,3,32,26,17,24);
  p.poly("#bd5db5",1,24,5,18,17,10,24,5,32,3,32,23,16,22);
  p.poly("#fc94c6",5,19,25,4,32,3,32,8,21,9,13,16);
  p.oval("#f6ffdb",27,12,2);p.oval("#f8c0da",14,18,3,1);
  p.oval("#ffefb9",21,14,2);p.oval("#ffaa92",24,19,3,2);
  p.rect("#fffabc",9,21,2);
}

export function Portrait({civ}:{civ:number}){
  const p=new Pixels(32,64), e=new Pixels(32,64);
  const accent=accents[civ], shell=deep[civ];
  p.poly(ink,0,64,2,54,9,50,18,48,18,38,32,38,32,64);
  p.poly(shell,1,64,4,54,20,48,20,40,32,44,32,64);
  p.poly(mid[civ],4,56,19,49,24,52,12,58,8,64,1,64);
  p.poly(silver,4,56,19,49,15,53);
  p.poly(coal,9,64,14,56,24,53,32,60,32,64);
  p.poly(accent,4,61,15,55,11,59);
  p.poly(mid[civ],18,41,32,53,32,57,18,48);
  p.poly(accent,18,43,32,54,32,56,18,45);
  p.poly(accent,29,59,32,57,32,63);
  [terran,veyari,korr,choir][civ](p,e);
  const face=p.paths(),eyes=e.paths();
  return <>{[false,true].map(flip=><g key={String(flip)} transform={flip?"translate(64 0) scale(-1 1)":undefined}>
    {face}
    {flip && <g opacity=".22">{face.map(el=><path key={el.key} d={el.props.d} fill="#191334"/>)}</g>}
    <g className={css.blink}>{eyes}</g>
  </g>)}</>;
}
