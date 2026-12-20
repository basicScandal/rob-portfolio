import {useEffect,useRef,useState} from "react";

// The audio device only opens on a deliberate user gesture.
export function useRadio() {
  const device=useRef<AudioContext|null>(null);
  const [enabled,setEnabled]=useState(false);
  const [unavailable,setUnavailable]=useState(false);
  function toggle() {
    if (device.current) {
      void device.current.close();
      device.current=null;
      setEnabled(false);
      return;
    }
    try {
      device.current=new AudioContext();
      void device.current.resume();
      setEnabled(true);
      sound("scan");
    } catch { setUnavailable(true); }
  }
  function sound(key:string) {
    const ctx=device.current;
    if (!ctx || document.hidden) return;
    const voice=(from:number,to:number,seconds:number,delay=0,type:OscillatorType="sine",volume=.055)=>{
      const tone=ctx.createOscillator(), gate=ctx.createGain(), start=ctx.currentTime+delay;
      tone.type=type;
      tone.frequency.setValueAtTime(from,start);
      tone.frequency.exponentialRampToValueAtTime(to,start+seconds);
      gate.gain.setValueAtTime(0,start);
      gate.gain.linearRampToValueAtTime(volume,start+Math.min(.4,seconds*.18));
      gate.gain.exponentialRampToValueAtTime(.0001,start+seconds);
      tone.connect(gate).connect(ctx.destination);
      tone.onended=()=>{tone.disconnect();gate.disconnect();};
      tone.start(start);
      tone.stop(start+seconds);
    };
    if (key==="missile" || key==="loss") voice(126,27,.85,0,"sawtooth",.035);
    else if (key==="laser") voice(1360,105,.24,0,"triangle");
    else if (key==="move") voice(54,310,.48,0,"triangle");
    else if (key==="radio") {
      for(let i=0;i<7;i++) voice(310+(i*171)%430,275+(i*233)%390,.09,.08*i,"square",.012);
    } else if (key==="win") [294,440,587,740,880].forEach((f,i)=>{voice(f,f,1.25,i*.16);});
    else {voice(784,792,.28);voice(1175,1175,.32,.12);}
  }
  useEffect(()=>{
    if (!enabled) return;
    const ctx=device.current;
    if (!ctx) return;
    let beat=0;
    const tick=()=>{
      if (document.hidden) return;
      const root=[73.42,55,65.41,49][Math.floor(beat/8)%4];
      const freq=root*[4,6,8,9,12,8,6,4][beat%8];
      for(const note of beat%4===0?[root,root*1.5,freq]:[freq]){
        const synth=ctx.createOscillator(),gain=ctx.createGain(),now=ctx.currentTime;
        const duration=note<150 ? 5 : 2;
        synth.frequency.value=note;
        gain.gain.setValueAtTime(0,now);
        gain.gain.linearRampToValueAtTime(note<150?.05:.013,now+duration*.23);
        gain.gain.exponentialRampToValueAtTime(.0001,now+duration);
        synth.connect(gain).connect(ctx.destination);
        synth.onended=()=>{synth.disconnect();gain.disconnect();};
        synth.start();synth.stop(now+duration);
      }
      beat++;
    };
    const visibility=()=>{ if (ctx.state!=="closed") void (document.hidden?ctx.suspend():ctx.resume()); };
    document.addEventListener("visibilitychange",visibility);
    tick();
    const timer=setInterval(tick,970);
    return ()=>{clearInterval(timer);document.removeEventListener("visibilitychange",visibility);if(ctx.state!=="closed")void ctx.close();};
  },[enabled]);
  return {toggle,sound,enabled,unavailable};
}
