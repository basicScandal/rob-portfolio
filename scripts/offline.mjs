import {readFileSync,writeFileSync,readdirSync} from "node:fs";
import {createHash} from "node:crypto";
import {deflateSync} from "node:zlib";

// Render a pixel ship icon at install sizes using only Node's standard library.
const word=n=>{const buf=Buffer.alloc(4);buf.writeUInt32BE(n>>>0);return buf;};
function chunk(type,data){
  const body=Buffer.concat([Buffer.from(type),data]);
  let crc=-1;
  for(const byte of body){
    crc^=byte;
    for(let j=0;j<8;j++)crc=crc&1?0xedb88320^(crc>>>1):crc>>>1;
  }
  return Buffer.concat([word(data.length),body,word(~crc)]);
}
for(const size of [192,512]){
  const data=Buffer.alloc((size*3+1)*size);
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const u=Math.floor(32*x/size)-16,v=Math.floor(32*y/size)-16;
    const r=Math.hypot(u,v);
    const color=v>=-10&&v<8&&Math.abs(u)<=(v+10)/2?
      (v>4&&Math.abs(u)<3?0xffb771:Math.abs(u)<2&&v>-4?0x286b88:u<0?0xcaffea:0x68e8bf):
      r<14&&r>12?0x456582:0x051124;
    data.writeUIntBE(color,y*(size*3+1)+1+x*3,3);
  }
  writeFileSync("out/beacon-"+size+".png",Buffer.concat([Buffer.from("89504e470d0a1a0a","hex"),
    chunk("IHDR",Buffer.concat([word(size),word(size),Buffer.from([8,2,0,0,0])])),
    chunk("IDAT",deflateSync(data)),chunk("IEND",Buffer.alloc(0))]));
}
const html=readFileSync("out/beyond.html","utf8");
const assets=[...new Set([...Array.from(html.matchAll(/(?:href|src)="(\/_next\/static\/[^"]+)"/g),m=>m[1]),
  ...readdirSync("out/first-light").map(x=>"/first-light/"+x),"/beacon.webmanifest","/beacon-192.png","/beacon-512.png"])];
const worker=readFileSync("scripts/worker.js","utf8");
const hash=createHash("sha256").update(html).update(worker);
for(const path of assets)hash.update(readFileSync("out"+path));
writeFileSync("out/beacon-worker.js","const version='beacon-"+hash.digest("hex").slice(0,16)+"', assets="+JSON.stringify(assets)+";\n"+worker);
