// Small integer raster for original sprites. Merge horizontal runs into one SVG
// path per ink so a whole city still costs only a handful of DOM nodes.
export class Pixels {
  private cells: string[];
  constructor(public width: number, public height: number) {
    this.cells = Array(width * height).fill("");
  }
  rect(color: string, x: number, y: number, w=1, h=1) {
    for(let j=Math.max(0,y); j<Math.min(this.height,y+h); j++){
      for(let i=Math.max(0,x); i<Math.min(this.width,x+w); i++) this.cells[j*this.width+i]=color;
    }
  }
  oval(color: string, x:number, y:number, rx:number, ry=rx) {
    for(let j=-ry;j<=ry;j++){
      const span = Math.round(rx*Math.sqrt(1-(j/(ry+.35))**2));
      this.rect(color,x-span,y+j,span*2+1);
    }
  }
  // Clockwise or anticlockwise list of x,y pairs.
  poly(color:string,...xy:number[]) {
    const ys=xy.filter((_,i)=>i%2===1);
    for(let y=Math.min(...ys); y<Math.max(...ys); y++) {
      const xs:number[]=[];
      for(let i=0;i<xy.length;i+=2){
        const j=(i+2)%xy.length;
        const a=xy[i+1], b=xy[j+1];
        if((a<=y)!==(b<=y)) xs.push(Math.round(xy[i]+(y+.5-a)*(xy[j]-xy[i])/(b-a)));
      }
      xs.sort((a,b)=>a-b);
      for(let i=1;i<xs.length;i+=2) this.rect(color,xs[i-1],y,xs[i]-xs[i-1]);
    }
  }
  paths(){
    const inks = new Map<string,string>();
    for(let j=0;j<this.height;j++) {
      let i=0;
      while(i<this.width) {
        const start=i;
        const color=this.cells[j*this.width+i++];
        while(i<this.width && color===this.cells[j*this.width+i]) i++;
        if(color) inks.set(color,(inks.get(color)??"")+"M"+start+" "+j+"h"+(i-start)+"v1H"+start+"Z");
      }
    }
    return [...inks].map(([color,d])=><path key={color} fill={color} d={d}/>);
  }
}

export const accents=["#88ffcb","#73f4ff","#ff9756","#f9c2ff"];
export const deep=["#204664","#254284","#922e39","#6b3e95"];
export const mid=["#478bb0","#8177dc","#e26736","#ac5bb8"];
