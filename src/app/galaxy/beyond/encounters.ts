import type { Event, Game } from "./model";

type Arrival = [delay:number, story:string, alloy:number, data:number];
type Option = [label:string, alloy:number, data:number, followUp?:Arrival];
type Encounter = [title:string, message:string, a:Option, b:Option];

// Choices promise only the immediate cargo transfer. Follow-ups arrive on a future turn.
export const stories: Encounter[] = [
  ["Wake cycle", "A generation ship drifts past. Its 211 sleepers voted to wake only at a green star. There are none left.",
    ["Wake the crew",0,2,[4,"The sleepers have opened a shipyard in your name.",12,0]],["Tow the empty boosters",6,0]],
  ["Postmarked tomorrow", "A black hole echoes your own voice. It begs you to destroy the recorder.",
    ["Study the echo",0,6],["Crush the recorder",3,0,[3,"The echo falls silent. An unseen station sends its thanks.",0,10]]],
  ["Free port", "Your smallest orbital station has declared independence. Its entire navy is a tugboat.",
    ["Recognize the port",0,2,[5,"The free port pays its first customs dividend.",12,2]],["Buy their tug",5,0]],
  ["The unlicensed bazaar", "A trader offers a pair of illegal star charts. One charts a star inside the other.",
    ["Copy the charts",0,5,[3,"The trader bills you for the copies.",-3,0]],["Take the display case",5,0]],
  ["Identical hulls", "A ship bearing your serial number requests docking. Your crew is already aboard it.",
    ["Trade logs",0,5],["Trade spare parts",4,0,[5,"The other crew sends blueprints for a ship you have yet to build.",0,8]]],
  ["Seventh day", "An ocean world emerges once every seventh turn. You have six minutes to visit.",
    ["Drop an anchor",1,0,[7,"The ocean world returns. The anchor holds a reef of pure titanium.",16,0]],["Taste the rain",0,6]],
  ["Earth calling Earth", "A distress signal from Earth reaches your antennae. Earth reports no emergency.",
    ["Trace the timestamp",0,6],["Launch a rescue",1,0,[4,"You save a colony ship named Earth. Its crew leaves you a new drive.",10,3]]],
  ["Right of asylum", "An ancient machine asks to live in your navigation computer. It promises to stop guessing passwords.",
    ["Offer a berth",0,2,[3,"Your guest corrects a centuries-old star catalog.",0,9]],["Offer a spare hull",6,0]],
  ["Small claims court", "A moon has filed suit against its planet for wrongful capture. You are the only neutral witness.",
    ["Testify",0,5],["Sell the transcript",5,0]],
  ["Night orchard", "Chrome fruit ripens in a derelict greenhouse. The trees lean toward your reactor.",
    ["Pick the fruit",7,0],["Save the seeds",0,2,[4,"Your first chrome harvest fills the cargo bay.",12,0]]],
  ["A choir of one", "The same exact note is sounding on every frequency except one.",
    ["Sample the silence",0,7],["Recycle the resonator",5,0]],
  ["Orange shift", "A miniature sun is rolling loose in the freight deck. It has melted your best wrench.",
    ["Catch it in glass",0,5],["Lead it to the forge",7,0]],
  ["Plenty of time", "The lighthouse keeper is late for a wedding by 800 years. Her bouquet is fresh.",
    ["Set her clock",0,4],["Carry the flowers",2,0,[4,"A wedding invitation arrives with two rings the size of satellites.",9,0]]],
  ["Shift change", "Your mining robots have formed a brass band. The miners want their drills back.",
    ["Record an album",0,4,[5,"The miners go platinum. Literally.",8,0]],["End rehearsal",7,0]],
  ["The long way home", "A flock of translucent rays is following your engine plume across a dark gap.",
    ["Dim the engines",0,2,[3,"The rays lead your scientists to a stellar nursery.",0,9]],["Follow the ore trail",6,0]],
  ["Dead letter office", "A courier carries a letter addressed to the last person alive. It is still sealed.",
    ["Open the envelope",0,6],["Repair the courier",3,0,[6,"The courier returns with an answer. You are not alone.",5,7]]],
  ["Warranty void", "A factory planet offers a free recall of every chair in your fleet. The replacements have legs. They walk.",
    ["Accept delivery",6,0],["Question a chair",0,6]],
  ["Too quiet", "A probe discovers a library where even photons must move slowly.",
    ["Wait for a page",0,1,[3,"The last photon arrives. You can finally read the diagrams.",0,10]],["Recover the binding",5,0]],
  ["Blue hour", "A blue supergiant is counting down in prime numbers. Your engineer has started packing.",
    ["Record the flashes",0,7],["Evacuate the platform",6,0]],
  ["Lost luggage", "A suitcase left at the gate is heavier than the planet below it.",
    ["Open it remotely",0,6],["Sell the handle",6,0]],
  ["Visitor parking", "A colossal vessel has left its indicator blinking outside your station. No one has moved it in 300 years.",
    ["Start a parking meter",2,0,[4,"The pilot returns and pays every outstanding fine.",11,0]],["Download the flight log",0,7]],
  ["Glass tides", "An ocean has frozen into perfect lenses, each pointed at a different century.",
    ["Watch the past",0,6],["Build a solar furnace",7,0]],
  ["Two captains", "The captain of a drifting skiff is a colony of moss. Its deputy is a very vocal potato.",
    ["Talk to the captain",0,5],["Sign a food treaty",3,0,[3,"The deputy has converted your peelings into fuel.",9,0]]],
  ["A spare dawn", "The vault holds a single sunrise, ready to install on any tidally locked world.",
    ["Share it",0,3,[5,"The children of the night side send you a model star.",5,6]],["Dismantle the vault",8,0]],
  ["The archivist", "Your future obituary is already on file. The archivist asks if you want to read it.",
    ["Read the footnotes",0,6],["Recycle the plaque",5,0]],
  ["Toll bridge", "A bridge across vacuum charges a toll of one childhood memory.",
    ["Remember summer",0,7],["Collect the loose girders",6,0]],
  ["Magnetic north", "Every compass on board points at the cook. The cook refuses to explain.",
    ["Analyze the soup",0,5],["Refine the cutlery",5,0]],
  ["Sleeping giant", "A mountain opens a single eye when your shuttle passes overhead.",
    ["Whisper a greeting",0,3,[3,"The mountain answers with a map of its mineral veins.",8,3]],["Collect a fallen scale",6,0]],
  ["One small step", "A boot print marks the outside of a perfectly sealed asteroid. There is no second print.",
    ["Cast a replica",5,0],["Study the stride",0,6]],
  ["Emergency broadcast", "Someone is broadcasting the end of the universe. There is a commercial break every six minutes.",
    ["Buy an ad",2,0,[3,"Your recruiting ad was the last thing on air. Applications flood in.",8,3]],["Analyze the signal",0,6]],
  ["A perfect vacuum", "Salvagers are auctioning an unopened container of the first space between stars.",
    ["Study the contents",0,7],["Keep the container",7,0]],
  ["Rogue planet", "A wandering world offers to join your fleet. Your navigator says parking will be a problem.",
    ["Accept a moon instead",6,0],["Swap itineraries",0,6,[6,"The wanderer sends a postcard from the galactic rim.",0,6]]],
];

const cargo = (alloy:number, data:number) => [
  alloy && (alloy>0?"+":"")+alloy+" alloy", data && (data>0?"+":"")+data+" data"
].filter(Boolean).join(", ");

export function transmission(index:number):Event {
  const [title,body,a,b] = stories[index];
  return { title, body, choices:[a,b].map(([label,alloy,data])=>label+" · "+cargo(alloy,data)) };
}

export function answer(g:Game, choice:number) {
  const story = stories.find(([title])=>title===g.event?.title);
  if (!story) return;
  const [label,alloy,data,future] = choice ? story[3] : story[2];
  g.alloy += alloy;
  g.data += data;
  if (future) {
    const [delay,text,metal,science] = future;
    g.pending ??= [];
    g.pending.push({turn:g.turn+delay,text,alloy:metal,data:science});
  }
  g.log.push(story[0]+" · "+label+". "+cargo(alloy,data));
}

export function deliveries(g:Game) {
  for (const d of g.pending ?? []) {
    if (d.turn > g.turn) continue;
    const metal = Math.max(-g.alloy,d.alloy);
    g.alloy += metal;
    g.data += d.data;
    g.log.push(d.text+" "+cargo(metal,d.data));
  }
  if (g.pending) g.pending = g.pending.filter(d=>d.turn>g.turn);
}
