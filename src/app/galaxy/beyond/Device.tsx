import {useEffect,useState} from "react";

export function Device(){
  const [vibration,set]=useState<boolean|null>(null);
  const [offline,ready]=useState("");
  useEffect(()=>{
    try{
      if(typeof navigator.vibrate==="function")set(localStorage.getItem("beacon.touch")==="yes");
      if("serviceWorker" in navigator){
        ready("Save for offline play");
        navigator.serviceWorker.getRegistration("/beyond").then(r=>{
          if(r?.active?.scriptURL.endsWith("/beacon-worker.js"))ready("Available offline");
        }).catch(()=>{});
      }
    }catch{}
  },[]);
  async function install(){
    ready("Saving…");
    try{
      const r=await navigator.serviceWorker.register("/beacon-worker.js",{scope:"/beyond"});
      const worker=r.installing;
      if(worker)await new Promise<void>((resolve,reject)=>{
        function check(){
          if(worker?.state==="activated"||worker?.state==="installed")resolve();
          if(worker?.state==="redundant")reject();
        }
        worker.addEventListener("statechange",check);check();
      });
      ready("Available offline");
    }catch{ready("Retry offline download");}
  }
  return <details>
    <summary>Device settings</summary>
    {vibration!==null&&<button type="button" aria-pressed={vibration} onClick={()=>{
      try{localStorage.setItem("beacon.touch",vibration?"no":"yes");set(!vibration);navigator.vibrate(vibration?0:25);}catch{}
    }}>Haptics · {vibration?"On":"Off"}</button>}
    {offline&&<button type="button" onClick={install} disabled={offline==="Saving…"||offline==="Available offline"}>{offline}</button>}
    <p>Add Beyond the Beacon to your home screen from your browser menu. Offline play covers this campaign screen and your local saves. Profile pages need a connection.</p>
  </details>;
}
export function rumble(){
  try{if(localStorage.getItem("beacon.touch")==="yes")navigator.vibrate?.(24);}catch{}
}
