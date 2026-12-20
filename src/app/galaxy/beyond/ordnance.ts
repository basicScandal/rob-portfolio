import type { Attack } from "./fleet";
type Point={x:number;y:number};
type Brush=CanvasRenderingContext2D;
const clamp=(v:number)=>Math.max(0,Math.min(1,v));

function bloom(ctx:Brush,p:Point,r:number,color:string) {
  const glow=ctx.createRadialGradient(p.x,p.y,0,p.x,p.y,r);
  glow.addColorStop(0,color);
  glow.addColorStop(1,color+"00");
  ctx.fillStyle=glow;
  ctx.fillRect(p.x-r,p.y-r,r*2,r*2);
}

// A carrier launches three pairs from opposite bays. A staggered attack run
// leaves room for the ship silhouettes and banks each wing past the target.
function sortie(ctx:Brush,t:number,d:number,coat:string){
  for(let row=0;row<3;row++)for(const side of [-1,1]){
    const u=(t-row*.058-(side+1)*.015)*1.08;
    if(u<=0 || u>=1.6)continue;
    const path=(v:number)=>({
      x:d*(.025+v*.91),
      y:side*(14+(72+row*26)*Math.sin(Math.PI*Math.min(v,1)*.88)+190*Math.max(0,v-.81)**1.55)
    });
    const p=path(u),f=path(u+.01);
    ctx.save();
    ctx.globalAlpha=clamp((1.6-u)*2);
    ctx.lineWidth=2;
    ctx.strokeStyle=coat+"95";
    ctx.beginPath();
    for(let i=0;i<=8;i++){
      const q=path(Math.max(0,u-i*.017));
      ctx.lineTo(q.x,q.y);
    }
    ctx.stroke();
    if(u>.65 && u<1.03){
      const fire=(u-.65)/.38;
      const a=path(.65);
      const bolt=(k:number)=>ctx.lineTo(a.x+(d-a.x)*k,a.y*(1-k));
      ctx.strokeStyle="#fff9c5";
      ctx.lineWidth=3;
      ctx.beginPath();bolt(Math.max(0,fire-.29));bolt(fire);ctx.stroke();
    }
    ctx.translate(p.x,p.y);ctx.rotate(Math.atan2(f.y-p.y,f.x-p.x));
    bloom(ctx,{x:-9,y:0},11,coat);
    ctx.fillStyle="#283654";ctx.fillRect(-11,-5,20,10);
    ctx.fillStyle=coat;
    for(const wing of [-1,1]){
      ctx.fillRect(-11,wing*6-2,14,4);ctx.fillRect(-14,wing*9-2,6,4);
    }
    ctx.fillStyle="#fffdeb";ctx.fillRect(-6,-3,19,6);ctx.fillRect(-15,-2,6,4);
    ctx.restore();
  }
}

// All trails are sampled from the same trajectory as the live projectile.
export function strike(ctx:Brush,a:Point,b:Point,arm:Attack,t:number,scale:number,tint:string,kill:boolean,screened:boolean) {
  if (t<0 || t>(kill?2.55:1.85)) return;
  const dx=b.x-a.x,dy=b.y-a.y;
  const angle=Math.atan2(dy,dx);
  ctx.save();
  ctx.translate(a.x,a.y);
  ctx.rotate(angle);
  ctx.scale(scale,scale);
  const distance=Math.hypot(dx,dy)/scale;
  const laser=arm==="Laser";
  const speed=laser ? .38 : 1;
  if(arm==="Fighters")sortie(ctx,t,distance,tint);
  else for(const lane of [-1,0,1]){
    const z=(t- (1-speed) * .65 - (lane+1)*.055)/speed;
    if(z<0 || z>1.42)continue;
    const arc=(u:number)=> (screened && !lane ? 51*Math.sin(u*Math.PI) : 0)+lane*(11*(1-u)+(laser ? 0 : 47)*Math.sin(u*Math.PI));
    const sx=(v:number)=>v*distance;
    if(!laser){
      ctx.save();
      ctx.globalCompositeOperation="source-over";
      for(let i=0;i<20;i++){
        const age=i/20, v=z-age*.43;
        if(v<0||v>1)continue;
        ctx.globalAlpha=.37*(1-age);
        ctx.fillStyle=i%2?"#aac5da":"#6b839f";
        const r=4+2*Math.floor(age*7);
        ctx.fillRect(sx(v)-r*.5,arc(v)-r*.5+age*7*Math.sin(i*9),r,r);
      }
      ctx.restore();
    }
    if(z>1)continue;
    ctx.beginPath();
    for(let i=0;i<=16;i++){
      const u=Math.max(0,z-i*(laser ? .56 : .26)/16);
      ctx.lineTo(sx(u),arc(u));
    }
    ctx.lineWidth=laser?5:3;
    ctx.strokeStyle=tint+"66";
    ctx.stroke();
    ctx.lineWidth=1.5;
    ctx.strokeStyle=laser?"#fefff9":tint;
    ctx.stroke();
    const p={x:sx(z),y:arc(z)};
    bloom(ctx,p,laser ? 13:18,tint);
    if(laser){
      ctx.save();ctx.globalAlpha=.45;
      bloom(ctx,{x:50,y:0},114,tint);
      bloom(ctx,p,52,tint);ctx.restore();
    }
    if (!laser) {
      ctx.save();
      ctx.translate(p.x,p.y);
      ctx.rotate(Math.atan2(arc(z+.02)-arc(z),.02*distance));
      ctx.fillStyle="#fffbea";
      ctx.fillRect(-7,-3,17,6);
      ctx.restore();
    }
  }
  const impact=t-.89;
  if(impact>0){
    ctx.translate(distance,0);
    const flash=clamp(1-impact*1.5);
    const hue=kill?"#ff9746":tint;
    const rx=85+impact*16;
    // Bands spread along the shield after the first impact.
    for(let i=0;i<4;i++){
      ctx.globalAlpha=flash*(1-i*.22);
      const angle=.18+Math.min(.91,impact*3);
      ctx.strokeStyle=i?hue:"#fffbe8";
      ctx.lineWidth=i?3:1.5;
      ctx.beginPath();ctx.arc(0,0,rx-i*5,Math.PI-angle,Math.PI+angle);ctx.stroke();
    }
    ctx.globalAlpha=flash;
    bloom(ctx,{x:-rx*.82,y:0},62,hue);
    if(kill) breakup(ctx,impact);
    ctx.globalAlpha=clamp(1-impact);
    for(let i=0;i<31;i++){
      const d=65*(1-Math.pow(1-impact,3))*(.4+(i*.618)%1);
      ctx.fillStyle=i%4 ? hue : "#fffbd2";
      ctx.fillRect(Math.cos(i*2.4)*d-60,Math.sin(i*2.4)*d,6-i%4,6-i%3);
    }
  }
  ctx.restore();
}

function breakup(ctx:Brush,t:number){
  const age=clamp(t/1.63);
  const radius=180*(1-(1-age)**3);
  ctx.globalAlpha=(1-age)**2;
  ctx.strokeStyle="#ffe98b";ctx.lineWidth=3;
  ctx.beginPath();ctx.ellipse(0,0,radius*1.8,radius*.64,-.32,0,Math.PI*2);ctx.stroke();
  bloom(ctx,{x:0,y:0},130+radius*.6,"#ff5928");
  for(let i=0;i<12;i++){
    const phase=clamp((t-i*.049)*1.6);
    if(!phase || phase===1)continue;
    ctx.globalAlpha=1-phase;
    const r=i*5, x=r*Math.sin(i*2.4), y=.68*r*Math.cos(i*2.4);
    bloom(ctx,{x,y},30+phase*38,"#ffab43");
    const size=Math.ceil(7*(1-phase))*4;
    ctx.fillStyle="#fff6ba";ctx.fillRect(x-size/2,y-size/2,size,size);
  }
  for(let i=0;i<62;i++){
    const d=radius*(.25+(i*.618)%1),a=i*2.4;
    ctx.globalAlpha=1-age;
    ctx.fillStyle=["#ff7840","#fbdda6","#96b6cc","#ffbb5a"][i%4];
    ctx.fillRect(Math.round(Math.cos(a)*d),Math.round(Math.sin(a)*d),3+i%10,3+i%5);
  }
}

// Debris is deterministic at a given playhead, even after pause or resize.
export function exhaust(ctx:Brush,p:Point,angle:number,phase:number,scale:number,life:number){
  if(life<=0 || life>.72)return;
  ctx.save();ctx.translate(p.x,p.y);ctx.rotate(angle);ctx.scale(scale,scale);
  for(let i=0;i<24;i++){
    const age=(i/24+phase*2)%1;
    const x=-47-age*140, y=17+Math.sin(i*9+phase*7)*(5+age*21);
    const size=2*Math.ceil(2+age*7);
    ctx.globalCompositeOperation="source-over";
    ctx.globalAlpha=(1-age)*.62;
    ctx.fillStyle=i%2?"#685767":"#383548";
    ctx.fillRect(x,y,size,size);
    ctx.globalCompositeOperation="lighter";
    ctx.globalAlpha=1-age;
    ctx.fillStyle=age>.27?"#ff7640":"#ffdc85";
    ctx.fillRect(x,y,4,4);
  }
  ctx.globalAlpha=.82; bloom(ctx,{x:-49,y:18},26,"#ff520b");
  ctx.restore();
}

const rock=[
  "   aaa   ",
  "  abbba  ",
  " abaaabb ",
  "abaacccbb",
  "aaacccbbc",
  " acccbbcc",
  "  bbbccc ",
  "   cccc  "
];
export function belt(ctx:Brush,a:Point,b:Point,scale:number,phase:number){
  ctx.save();ctx.translate((a.x+b.x)*.5,(a.y+b.y)*.5);ctx.scale(scale,scale);
  ctx.globalCompositeOperation="source-over";
  for(let i=0;i<9;i++){
    const size=i===0?6:i%3+1;
    const x=i?Math.cos(i*7)*38:0,y=i?(i-4.5)*23:0;
    ctx.save();ctx.translate(x,y);ctx.rotate(i+phase*.16);
    for(const [row,line] of rock.entries())for(let j=0;j<line.length;j++){
      if(line[j]===" ")continue;
      ctx.fillStyle=line[j]==="a"?"#919bbe":line[j]==="b"?"#54597c":"#2e344e";
      ctx.fillRect((j-4)*size,(row-4)*size,size+.5,size+.5);
    }
    ctx.restore();
  }
  ctx.restore();
}
