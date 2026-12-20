// A small software globe. Bake material and light maps once, then spin by
// shifting longitude, preserving foreshortening and the fixed solar terminator.
const tau = Math.PI * 2;
const width = 512;
const height = 256;
const mask = width-1;
const palettes = [
  [0x07295b,0x055694,0x10ade1,0x168153,0x6ac650,0xe0ed7f,0xe3ffff],
  [0x004375,0x017b98,0x16c3ce,0x66dcde,0x94eff9,0xdaffff,0xffffff],
  [0x241838,0x462541,0x753143,0xb33928,0xf76221,0xffad2c,0xfff396],
  [0x312066,0x5339ae,0x8554dd,0xbd80e5,0xe6bcfe,0xcbe5ff,0xfff5ff],
  [0x0c2075,0x1744a2,0x1165cd,0x2588fa,0x5ddafe,0xa6eaff,0xddefff],
  [0x653444,0xa64937,0xc66035,0xf18940,0xf5b974,0xffd7a7,0xffebce],
  [0x210f27,0x581837,0x8f294a,0xcf3652,0xed6065,0xff9286,0xffeeb8],
  [0x103951,0x077473,0x20bd9f,0x3a9239,0x80c640,0xd9f56b,0xeefff7]
];
export const aura = ["#63ffd9","#75ffff","#ff8734","#cf81ff","#4bbaff","#ffaa63","#ff4d65","#a4ff69"];
function clamp(t:number){return Math.max(0,Math.min(t,1))}
function rgb(r:number,g:number,b:number){
  return (255<<24) | (Math.min(255,b)<<16) | (Math.min(255,g)<<8) | Math.min(255,r);
}

function randomField(name:string) {
  let seed=7129;
  for (const c of name) seed=Math.imul(seed ^ c.charCodeAt(0),16777619);
  return ()=>{
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    return seed/4294967296;
  };
}

// Periodic value field, wrapping east/west. The zoom is a power of two.
function terrain(kind:number,random:()=>number,population:number){
  const field=Float32Array.from({length:65536},random);
  function noise(x:number,y:number,zoom:number) {
    const u=x*zoom/width,v=y*zoom/width;
    const i=Math.floor(u), j=Math.floor(v);
    const left=i&(zoom-1),right=(i+1)&(zoom-1);
    const top=(j&255)*256,bot=((j+1)&255)*256;
    const du=u-i,dv=v-j;
    const s=du*du*(3-2*du), t=dv*dv*(3-2*dv);
    return (1-t)*((1-s)*field[left+top]+s*field[right+top])+
      t*((1-s)*field[left+bot]+s*field[right+bot]);
  }
  const rock=new Uint8Array(width*height);
  const clouds=new Uint8Array(width*height);
  const weather=kind===0 || kind===7 || kind===4;
  for(let row=0;row<height;row++) {
    const lat=Math.abs(row-height/2)/(height/2);
    for(let col=0;col<width;col++){
      const i=row*width+col;
      let x=col,y=row;
      // A vortex winding a turbulent cloud belt around a clear central eye.
      if(kind===3 || kind===4){
        const dx=x-224,dy=(y-(kind===3?113:108))*(kind===3?1.8:1.1);
        const spin=Math.max(0,1-Math.sqrt(dx*dx+dy*dy)/70)**2*7;
        x+=dx*(Math.cos(spin)-1)-dy*Math.sin(spin);
        y+=(dx*Math.sin(spin)+dy*(Math.cos(spin)-1))/(kind===3?1.8:1.1);
      }
      const wx=x+22*noise(x,y,8)+7*noise(x,y,32)+2*noise(x,y,128);
      const wy=y+20*noise(x,y+250,8)+6*noise(x,y+270,32)+2*noise(x,y+290,128);
      const fine=noise(wx,wy,128);
      const hills=noise(wx,wy,8)*.41+noise(wx,wy,16)*.28+
        noise(wx,wy,32)*.16+noise(wx,wy,64)*.1+fine*.05;
      let material=0;
      if(kind===2) {
        // Forge's hot fissures emit light even on the night side.
        const crack=Math.abs(hills-.51);
        material=crack<.009?9:crack<.024?8:crack<.044?4:crack<.07?3:
          fine<.3?0:fine<.64?1:2;
        // Forge's armoured orbital elevator and illuminated transit stops.
        if(Math.abs(row-128)<5)material=Math.abs(row-128)===4?4:
          Math.abs(row-128)<2 && col%10<5?9:0;
      } else if(kind===3){
        const wave=Math.sin(.34*wy+3*hills)+.58*Math.sin(.14*wy+fine*.3)+.22*Math.sin(1.6*wy);
        material=Math.floor(clamp(.48+.23*wave+(hills-.5)*.7+fine*.08)*6);
      } else if(kind===6){
        const stripe=Math.floor((row+2)/12);
        const seam=(col+Math.floor(noise(stripe,19,128)*10))%16;
        material=(row+2)%12===0 || seam===0?0:1+Math.floor(noise(col-seam,stripe*8,64)*4);
        if((row+2)%12===1 && seam>0)material++;
        if(Math.abs(row-128)<4)material=col%11<8?8:9;
        else if(seam===2 && row%12===7 && fine>.62)material=9;
      } else if(kind===5){
        const dunes=.05*Math.cos(wy*1.14+hills*13);
        material=Math.floor(clamp(.48+1.7*(hills-.5)+dunes)*6);
      } else if(kind===1){
        material=Math.floor(clamp(.38+.5*lat+1.8*(hills-.5))*6);
        if(Math.abs(hills-.55)<.011)material=1;
      } else if(kind===4) {
        material=Math.floor(clamp(.31+1.2*(hills-.5))*5);
      } else {
        const coast=kind===7?.43:.505;
        material=hills<coast-.07?0:hills<coast-.022?1:hills<coast?2:hills<coast+.056?3:hills<coast+.14?4:5;
        if(lat+hills*.45>.99) material=6;
      }
      if(weather){
        const cloud=noise(wx+130,wy*1.7,8)*.36+noise(wx+130,wy*1.7,16)*.24+
          noise(wx+130,wy*1.7,32)*.18+noise(wx+130,wy*1.7,64)*.14+fine*.08;
        const vapor=cloud+(kind===4?.046:0);
        clouds[i]=vapor>.69?7:vapor>.634?6:vapor>.592?11:0;
      }
      if(population && material>=2 && material<=4 && noise(x,y,32)>.62 &&
         random()<.025*population) material=10;
      rock[i]=material;
    }
  }
  return {rock,clouds};
}

// Each light level gets a separate, subtly blue-shifted night palette.
function shades(kind:number){
  const table=new Uint32Array(12*512);
  const air=parseInt(aura[kind].slice(1),16);
  const colors=[...palettes[kind],0xfffeff,kind===2?0xff8521:0xff2636,0xffea9c,0xffd675,kind===4?0x68bbf6:0x79bcd2];
  for(let m=0;m<colors.length;m++)for(let rim=0;rim<8;rim++)for(let l=0;l<64;l++){
    const light=l/63;
    const sun=(m===8 || m===9)?1.1:m===10?1-light*.35:.11+light*1.03;
    const edge=rim/7*(.21+light*.96);
    const channel=(shift:number,ambient:number)=>((colors[m]>>shift)&255)*sun+
      ambient*(1-light)+((air>>shift)&255)*edge;
    table[m*512+rim*64+l]=rgb(channel(16,4),channel(8,8),channel(0,26));
  }
  return table;
}

type Options={name:string;kind:number;population:number;feature:string};
const inclinations=[-.27,-.48,.38,.32,-.29,.2,-.25,-.18];
export function makeOrbit(context:CanvasRenderingContext2D,size:number,{name,kind,population,feature}:Options){
  const random=randomField(name);
  const {rock,clouds}=terrain(kind,random,population);
  const table=shades(kind);
  const frame=context.createImageData(size,size);
  const pixels=new Uint32Array(frame.data.buffer);
  const fixed=new Uint32Array(pixels.length);
  const at=new Uint32Array(pixels.length);
  const uv=new Uint32Array(pixels.length);
  const lightMap=new Uint16Array(pixels.length);
  const center=size/2, radius=size*.30;
  const tilt=inclinations[kind], cos=Math.cos(tilt), sin=Math.sin(tilt);
  const rings=kind===1 || kind===3 || feature==="Dust rings";
  const ring=(r:number)=>r>1.16 && r<1.53 && !(r>1.34 && r<1.374) && !(r>1.45 && r<1.49);
  const pole=Math.sqrt(1-.22**2);
  const sunElevation=(.745*sin-.485*cos)*pole-.22*.458;
  const moonCount=kind===1?3:1;
  let count=0;
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const id=y*size+x;
    const nx=(x+.5-center)/radius,ny=(y+.5-center)/radius;
    const u=nx*cos+ny*sin,v=ny*cos-nx*sin;
    const d=nx*nx+ny*ny;
    const z=Math.sqrt(Math.max(0,1-d));
    // Intersect the view ray with a tilted equatorial ring plane.
    const ringRadius=Math.sqrt(u*u+(v/.22)**2);
    if(rings && ring(ringRadius) && (v>0 || d>1)){
      const alignment=-.745*nx-.485*ny+.458*v*pole/.22;
      const shadow=alignment<0 && ringRadius**2-alignment**2<1;
      const shade=clamp(.74+.17*Math.sin(ringRadius*230)+.12*random()-.25*nx)*(shadow?.19:1);
      fixed[id]=table[(ringRadius<1.28?4:6)*512+Math.round(shade*63)];
    }else if (d<=1) {
      const latitude=(v*pole-z*.22);
      const longitude=Math.atan2(u,z*pole+v*.22);
      const col=Math.floor((.5+longitude/tau)*width)&mask;
      const row=Math.min(height-1,Math.floor((.5+Math.asin(latitude)/Math.PI)*height));
      const l=-.745*nx-.485*ny+.458*z;
      const grain=((x%2)*2+(y%2)-1.5)*.024;
      const distance=-latitude/sunElevation;
      const ringShade=rings && distance>0 && ring(Math.sqrt(1+distance**2+2*distance*l))?.55:1;
      const light=clamp((Math.sqrt(clamp(l+.05))+grain)*ringShade);
      const rim=Math.round(Math.max(0,1-z)**4*7);
      at[count]=id;
      uv[count]=row*width+col;
      lightMap[count]=Math.round(light*18)*3+rim*64;
      count++;
    }else if(d<1.025){
      fixed[id]=table[6*512+Math.round(54*clamp(.36-.6*nx-.4*ny))];
    }
  }
  const belt=feature==="Asteroid belt";
  const flecks=Array.from({length:belt?260:rings?150:35},()=>({
    offset:random()*tau,r:rings?1.14+random()*.43:1.22+random()*.34,
    elevation:(random()-.5)*(rings?.05:.22),brightness:random()
  }));
  function moon(cx:number,cy:number,r:number,behind:boolean) {
    for(let j=-r;j<=r;j++)for(let i=-r;i<=r;i++){
      const d=(i*i+j*j)/(r*r);
      if(d>1)continue;
      if(behind && (cx+i-center)**2+(cy+j-center)**2<=radius**2)continue;
      const grain=(Math.imul(i*173+j*131+i*j*912,15858457)>>>24)/255;
      const crater=((i+.33*r)**2+(j+.14*r)**2)/r**2;
      const l=clamp((-.75*i-.48*j)/r+.45*Math.sqrt(1-d)+(grain-.5)*.2+
        (crater<.042?-.23:crater<.066?.12:0));
      const id=(cy+j)*size+cx+i;
      pixels[id]=rgb(21+187*l,27+186*l,48+184*l);
    }
  }
  return (time:number)=>{
    pixels.set(fixed);
    const drift=Math.floor(time*11), wind=Math.floor(time*14);
    for(let i=0;i<count;i++){
      const pos=uv[i], base=pos&~mask;
      const m=rock[base+((pos-drift)&mask)];
      const haze=clouds[base+((pos-wind)&mask)];
      pixels[at[i]]=table[(haze || m)*512+lightMap[i]];
    }
    for(const fleck of flecks){
      const a=fleck.offset+time*.17/(fleck.r**1.5);
      const u=Math.cos(a)*fleck.r,v=Math.sin(a)*fleck.r*.22+fleck.elevation;
      if(Math.sin(a)<0 && u*u+v*v<1) continue;
      const x=Math.round(center+radius*(u*cos-v*sin)),y=Math.round(center+radius*(u*sin+v*cos));
      const i=y*size+x;
      pixels[i]=table[5*512+Math.floor(60*fleck.brightness)];
      if(belt && fleck.brightness>.75) pixels[i+1]=pixels[i+size]=0xff8a8382;
    }
    for(let k=0;k<moonCount;k++){
      const angle=time*(.14+k*.08)+2.62+k*2.2;
      const u=1.35*Math.cos(angle),v=.64*Math.sin(angle);
      const x=u*cos+v*sin, y=v*cos-u*sin;
      moon(Math.round(center+radius*x),Math.round(center+radius*y),Math.round(radius*(.112-.03*k)),v<0);
    }
    context.putImageData(frame,0,0);
  };
}
