export const limit = 9;
export const saveKey = "theoradical.first-light.v1";
export const worlds = {
  home: { name: "Sol Prime", x: 46, y: 47, hue: "#60efab", type: "Homeworld", metal: 0, data: 0,
    detail: "The shipyards stand ready. Each turn you can favor alloy production or research.",
    report: "The colony fleet awaits your orders." },
  about: { name: "Genesis", x: 21, y: 21, hue: "#7ae4ed", type: "Ice giant", metal: 1, data: 1,
    detail: "A pale ring of ice shelters a chain of moons. Something is ticking under the ice.",
    report: "Six moons. The pulse is bouncing off the ice below them." },
  projects: { name: "Forge", x: 63, y: 15, hue: "#ffb467", type: "Volcanic world", metal: 3, data: 0,
    detail: "Rivers of molten iron cross the night side. A strong site for a second shipyard.",
    report: "Iron runs like water here. The pulses make it ripple." },
  hackathons: { name: "Nebula", x: 14, y: 62, hue: "#c3a5ff", type: "Gas giant", metal: 0, data: 3,
    detail: "Floating laboratories could ride these winds and listen beyond the storm.",
    report: "A gap in the storm reveals the pulse in three frequencies." },
  talks: { name: "Broadcast", x: 83, y: 43, hue: "#75baff", type: "Ocean world", metal: 1, data: 2,
    detail: "A sea of liquid glass repeats distant signals. A good site for a listening post.",
    report: "An entire sea is singing the same four notes." },
  writing: { name: "Archive", x: 39, y: 80, hue: "#ffa477", type: "Desert world", metal: 2, data: 1,
    detail: "Ages of dust have buried a field of machines. Their cores are still warm.",
    report: "The buried machines wake together each time the pulse arrives." },
  contact: { name: "Beacon", x: 75, y: 79, hue: "#ff8589", type: "Signal source", metal: 0, data: 0,
    detail: "The red star is a transmitter. A narrow band of light cuts through the static.",
    report: "The carrier wave is fading." },
} as const;
export type SystemId = keyof typeof worlds;
export const systems = Object.keys(worlds) as SystemId[];
export const lanes: [SystemId, SystemId][] = [
  ["about","projects"], ["about","hackathons"], ["about","home"], ["projects","home"],
  ["projects","talks"], ["home","talks"], ["home","hackathons"], ["home","writing"],
  ["hackathons","writing"], ["writing","contact"], ["talks","contact"],
];
export type Focus = "Industry" | "Research";
export type Order = "scout" | "settle" | "produce" | "decode" | "shelter" | "escort" | "guide" | "tune" | "salvage";
export const endings = {
  shelter: ["A sky shared", "Across three worlds, landing lights blink on. The Orri fold their sails into roofs. Tonight, every settlement has two names."],
  escort: ["The long convoy", "Your shipyards launch an escort. Nine silver sails cross the storm in its wake. Years later, a little ship returns carrying a map of the far shore."],
  guide: ["A line of light", "Your researchers send a path through the storm. One by one the sails vanish into the blue. A tenth light stays behind, keeping the channel open."],
  lost: ["After the static", "The ion storm closes over Beacon. Your receivers pick up one last fragment of music, then silence. Next time, leave a turn for your reply."],
};
export type Step = { target: SystemId; order: Order; focus: Focus; tiles?: number[] };
export type Flight = {
  metal: number; data: number; surveyed: SystemId[]; colonies: SystemId[];
  decoded: boolean; tuned: boolean; ending: keyof typeof endings | null;
  history: Step[]; log: string[];
};
export function begin(): Flight {
  return { metal: 3, data: 0, surveyed: [], colonies: ["home"], decoded: false,
    tuned: false, ending: null, history: [], log: ["Pick a planet, then send a scout. The storm hits after turn 9."] };
}

export const turnsUsed = (g: Flight) => g.history.length - Number(g.tuned);
export const canTune = (g: Flight) => !g.ending && !g.tuned && !g.decoded && chapter(g) === 3;

// Each tile has two ports. The low four bits are north, east, south and west.
export const rotate = (tile: number) => ((tile << 1) & 15) | (tile >> 3);
export function relayTiles(g: Flight) {
  const index = systems.indexOf(g.colonies[1]);
  return [
    [12, 3, 6, 3, 3, 9],
    [5, 6, 9, 12, 9, 5],
    [9, 10, 3, 6, 5, 5],
    [5, 5, 3, 6, 10, 6],
    [6, 9, 3, 12, 3, 9],
  ][index - 1] ?? [];
}

// Walk the connected wire from the left inlet. Stop at a break or the outlet.
export function circuit(tiles: number[]) {
  const live = new Set<number>();
  let cell = 0;
  let inlet = 8;
  while (cell >= 0 && cell < 6 && !live.has(cell) && (tiles[cell] & inlet)) {
    live.add(cell);
    const outlet = tiles[cell] ^ inlet;
    if (cell === 5 && outlet === 2) return {live, linked:true};
    if ((outlet === 2 && cell % 3 === 2) || (outlet === 8 && cell % 3 === 0)) break;
    cell += outlet === 1 ? -3 : outlet === 2 ? 1 : outlet === 4 ? 3 : -1;
    inlet = rotate(rotate(outlet));
  }
  return {live, linked:false};
}

export function cache(id: SystemId) {
  const w = worlds[id];
  return w.metal > w.data ? {metal:3,data:0} : {metal:0,data:3};
}

export function chapter(g: Flight) {
  if (g.surveyed.length < 2) return 1;
  return g.colonies.length < 2 ? 2 : 3;
}
export function income(g: Flight, focus: Focus) {
  let metal = focus === "Industry" ? 2 : 1;
  let data = focus === "Research" ? 2 : 1;
  for (const id of g.colonies) {
    metal += worlds[id].metal;
    data += worlds[id].data;
  }
  return {metal, data};
}

export function choices(g: Flight, id: SystemId) {
  const options: {order: Order; name: string; cost: string; enabled: boolean}[] = [];
  if (g.ending) return options;
  if (id === "contact") {
    if (chapter(g) < 3) return options;
    if (!g.decoded) {
      options.push({order: "decode", name: "Translate signal", cost: "8 data", enabled: g.data >= 8});
    } else {
      options.push(
        {order: "shelter", name: "Offer sanctuary", cost: "3 colonies", enabled: g.colonies.length >= 3},
        {order: "escort", name: "Build an escort", cost: "14 alloy", enabled: g.metal >= 14},
        {order: "guide", name: "Chart a route", cost: "12 data", enabled: g.data >= 12}
      );
    }
  } else if (g.colonies.includes(id)) {
    options.push({order: "produce", name: "Run production", cost: "1 turn", enabled: true});
  } else if (!g.surveyed.includes(id)) {
    if (chapter(g) === 3) {
      options.push({order:"salvage", name:"Scout & salvage", cost:cache(id).metal ? "+3 alloy" : "+3 data", enabled:true});
    } else options.push({order: "scout", name: "Send scout", cost: "1 turn", enabled: true});
  } else if (chapter(g) > 1) {
    options.push({order: "settle", name: "Found colony", cost: "6 alloy", enabled: g.metal >= 6});
  }
  return options;
}

// Orders are paid for first. A new colony contributes from the following turn.
export function resolveTurn(g: Flight, step: Step): Flight {
  const {target, order, focus} = step;
  if (!systems.includes(target) || (focus !== "Industry" && focus !== "Research")) return g;
  if (order === "tune") {
    const tiles = step.tiles;
    if (target !== "contact" || !canTune(g) || !Array.isArray(tiles) || tiles.length !== 6) return g;
    const valid = relayTiles(g).every((tile,i) =>
      [tile,rotate(tile),rotate(rotate(tile)),rotate(rotate(rotate(tile)))].includes(tiles[i]));
    if (!valid || !circuit(tiles).linked) return g;
    return {...g, tuned:true, data:g.data+5, history:[...g.history,step],
      log:[...g.log,"Relay linked. +5 data recovered without spending a turn."]};
  }
  // A saved legacy scout keeps its original payout even after settlement.
  const allowed = choices(g,target);
  if (!allowed.some(c => c.enabled && (c.order === order || (order === "scout" && c.order === "salvage")))) return g;
  const produced = income(g, focus);
  const next = { ...g, history: [...g.history, step], metal: g.metal + produced.metal, data: g.data + produced.data };
  let line = "";
  const world = worlds[target];
  switch (order) {
    case "salvage": {
      const bonus = cache(target);
      next.surveyed = [...g.surveyed, target];
      next.metal += bonus.metal;
      next.data += bonus.data;
      line = world.name + " · Salvaged " + (bonus.metal ? "3 alloy" : "3 data") + " on top of production.";
      break;
    }
    case "scout":
      next.surveyed = [...g.surveyed, target];
      line = world.name + " · " + world.report;
      break;
    case "settle":
      next.colonies = [...g.colonies, target];
      next.metal -= 6;
      line = world.name + " settled. Its first transmission carries a second voice.";
      break;
    case "produce":
      line = world.name + " · Production complete. +" + produced.metal + " alloy, +" + produced.data + " data.";
      break;
    case "decode":
      next.data -= 8;
      next.decoded = true;
      line = "The Orri are asking for safe passage. Choose a response at Beacon.";
      break;
    default:
      next.ending = order;
      if (order === "escort") next.metal -= 14;
      if (order === "guide") next.data -= 12;
      line = endings[order][0] + ". The Orri are safe.";
  }
  if (!next.ending && turnsUsed(next) >= limit) next.ending = "lost";
  next.log = [...g.log, line];
  return next;
}

// Rebuild from validated moves instead of trusting saved resource counts.
export function recover(raw: string | null) {
  const state = begin();
  if (!raw) return state;
  try {
    const moves = JSON.parse(raw);
    if (!Array.isArray(moves) || moves.length > limit + 1) return state;
    let result = state;
    for (const step of moves) {
      const next = resolveTurn(result, step);
      if (next === result) return state;
      result = next;
    }
    return result;
  } catch { return state; }
}

export function recommend(g: Flight): SystemId {
  if (g.ending) return "contact";
  if (chapter(g) === 1) return systems.find(id => id !== "home" && !g.surveyed.includes(id)) ?? "home";
  if (chapter(g) === 2) return g.surveyed[0];
  return "contact";
}
