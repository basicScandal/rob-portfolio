// Static, seeded art. No noise generation, timers or rendering loop on the client.
import sharp from "sharp";
const w = 960, h = 720;
const pixels = Buffer.alloc(w * h * 3);
let seed = 3067;
function random() {
  seed = Math.imul(seed, 1664525) + 1013904223 >>> 0;
  return seed / 4294967296;
}
const table = Array.from({length: 65536}, random);
const at = (x,y) => table[(x & 255) + (y & 255) * 256];
const mix = (a,b,t) => a + (b-a) * t;
function noise(x,y) {
  const i = Math.floor(x), j = Math.floor(y);
  const a = x-i, b = y-j;
  return mix(mix(at(i,j),at(i+1,j),a*a*(3-2*a)),
    mix(at(i,j+1),at(i+1,j+1),a*a*(3-2*a)),b*b*(3-2*b));
}
function cloud(x,y) {
  let value = 0;
  for(let i=0; i<7; i++){
    value += (noise(x,y)-.5) * .54 ** i;
    x = x*2.13+21.3;
    y = y*2.09+9.7;
  }
  return value;
}
function add(x,y,colors,power) {
  if(x<0 || y<0 || x>=w || y>=h) return;
  const i=(y*w+x)*3;
  for(let k=0;k<3;k++) pixels[i+k]=Math.min(255,pixels[i+k]+power*colors[k]);
}
for(let y=0;y<h;y++) for(let x=0;x<w;x++){
  const a=x/w, b=y/h;
  const bend=cloud(a*3,b*2);
  const dist=b-.92+a*.78+bend*.26;
  const mist = Math.exp(-dist*dist*13);
  const depth = cloud(a*6+bend,b*6-bend);
  const light = mist * Math.max(0,.60+depth) ** 2;
  const dark = Math.exp(-dist*dist*1500)*.76;
  const blue = Math.min(1,Math.max(0, a*1.65-.27+depth*.45));
  const dust = light*(1-dark)*(.72+random()*.44);
  add(x,y,[5,10,24],1);
  add(x,y,[8,10,25],Math.max(0,.42+bend/2));
  add(x,y,[mix(64,12,blue),mix(28,62,blue),mix(102,98,blue)],dust);
  if(random()<.006+mist*.016) add(x,y,[160,190,255],random()**4*.60+.045);
}
for(let s=0;s<230;s++) {
  const x=Math.floor(random()*w),y=Math.floor(random()*h);
  const color=[[190,216,255],[255,230,200],[182,236,254]][s%3];
  const k=random();
  for(let i=-6;i<=6;i++) for(let j=-6;j<=6;j++){
    const r=Math.hypot(i,j);
    add(x+i,y+j,color,k*(.16*Math.exp(-r*.65)+(i*j===0 && k>.85?.54/(r+1):0)));
  }
  add(x,y,color,.35+k);
}
await sharp(pixels,{raw:{width:w,height:h,channels:3}}).webp({quality:93}).toFile("public/first-light/veil.webp");
