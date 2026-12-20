import type { Game, Mode, World } from "./model";
import { validRecoveries } from "./discoveries.ts";

export const modes:Mode[] = ["The Silence","Frontier","Dominion","Daily","Weekly","Sandbox"];
export const civilizations = [
  ["Terran Accord","Terran","Settlers","Colony ships cost less.","Commander Imani"],
  ["Veyari Collective","Veyari","Scientists","Learn two technologies at once.","Ambassador Vael"],
  ["Korr Dominion","Korr","Vanguard","Start with an armed frigate.","Marshal Tark"],
  ["Mycelian Choir","Mycelian","Envoys","Settle worlds through alliances.","Many Voices"],
];
export const colors = ["#89ffd0","#8ed8ff","#ffab75","#edb1ff"];
export const awards = [
  ["Responsible Disclosure","Warn another empire of danger."],
  ["It Works on My Machine","Launch a ship with a prototype."],
  ["Shadow IT","Start a secret research colony."],
  ["Zero Trust","Win without a treaty."],
  ["This Was Supposed to Be a Portfolio","Play for thirty minutes."],
  ["Touch Grass","Terraform a planet."],
];
export type Report = Pick<Game,"seed"|"mode"|"score"|"turn"|"ending"|"voyage"|"frames"|"worlds"|"civ"|"won">;
type Archive = { museum?:string[]; memorial?:string[]; totals:{wins:number;best:number}[]; reports:Report[]; badges:string[]; species:number[]; worlds:World[]; designs:string[]; seconds:number; };
export type File = { game:Game|null; fight:number|null; archive:Archive };
export function blank():File {
  return {game:null,fight:null,archive:{totals:civilizations.map(()=>({wins:0,best:0})),reports:[],badges:[],species:[],worlds:[],designs:[],seconds:0}};
}
export const key = "theoradical.beyond.v1";
export function cleanSeed(input:string) {
  return input.toUpperCase().replace(/[^A-Z0-9-]/g,"").slice(0,24);
}
export function daily() { return new Date().toISOString().slice(0,10); }
export function randomSeed() { return Math.random().toString(36).slice(2,9).toUpperCase(); }

function valid(w:World) {
  return !!w && typeof w.name==="string" && typeof w.feature==="string" && Number.isFinite(w.x) && Number.isFinite(w.y)
    && w.kind>=0 && w.kind<=7 && Number.isInteger(w.owner) && w.owner>=-1 && w.owner<=3;
}
function playable(g:Report) {
  return !!g && modes.includes(g.mode) && civilizations[g.civ] && g.seed && cleanSeed(g.seed)===g.seed
    && Array.isArray(g.worlds) && g.worlds.length>=12 && g.worlds.length<=24 && g.worlds.every(valid)
    && Array.isArray(g.frames) && g.frames.every(f=>Array.isArray(f)&&f.length===g.worlds.length);
}
export function restore(raw:string|null):File {
  if (!raw) return blank();
  const file:File=JSON.parse(raw);
  const {game:g,archive:a,fight}=file;
  if (g?.voyage){
    const v=g.voyage;
    if(!Array.isArray(v.artifacts)||!Array.isArray(v.mined)||!Array.isArray(v.lost)||!Array.isArray(v.capitals)||
      !g.worlds?.[v.haven]||!["Classic","Explorer","Conqueror","Diplomat","Scientist","Industrialist","Survivor"].includes(v.goal)||
      (v.convoy&&(!g.worlds[v.convoy.from]||!g.worlds[v.convoy.to]))||(v.duel&&fight!==0))throw Error("Unreadable voyage");
  }
  if (!a || a.totals.length!==4 || !a.totals.every(t=>Number.isInteger(t.wins)&&Number.isInteger(t.best)) || !a.reports.every(playable) || !a.worlds.every(valid) || !a.species.every(i=>Boolean(civilizations[i]))
    || !a.badges.every(s=>typeof s==="string") || !a.designs.every(s=>typeof s==="string") || !Number.isFinite(a.seconds)
    || (g && (!playable(g) || !g.worlds[g.position] || ![g.techs,g.tree,g.log,g.badges,g.rivals,g.ships].every(Array.isArray)
      || (g.recovered!==undefined&&!validRecoveries(g.recovered))
      || !g.ships.length || (g.pending!==undefined&&!Array.isArray(g.pending)) || !g.rivals.every(r=>civilizations[r.civ]) || g.rivals.length!==3 || (g.event && !Array.isArray(g.event.choices))))
    || (fight!==null && !g?.worlds[fight])) throw Error("Unreadable galaxy");
  return file;
}
export function record(file:File, game:Game|null, elapsed=0):File {
  const a=file.archive;
  const seconds = a.seconds + elapsed;
  const badges=new Set(a.badges);
  if (seconds>=1800) badges.add(awards[4][0]);
  if (!game) return {...file,archive:{...a,seconds,badges:[...badges]}};
  const {seed,mode,civ,turn,score,ending,frames,worlds,won}=game;
  const species = new Set([...a.species,civ]);
  const discovered=new Map(a.worlds.map(w=>[w.name,w]));
  for (const w of worlds) {
    if (!w.seen) continue;
    if (w.owner>=0) species.add(w.owner);
    discovered.set(w.name,w);
  }
  const designs=new Set(a.designs);
  for (const ship of game.ships) {
    designs.add(ship.hull);
    if (ship.special==="Prototype") badges.add(awards[1][0]);
  }
  for (const badge of game.badges) badges.add(badge);
  const finished=ending && !file.game?.ending;
  const totals=a.totals.map((t,i)=>finished && i===civ?{wins:t.wins+Number(won),best:Math.max(t.best,score)}:t);
  const reports=finished ? [{seed,mode,civ,turn,score,ending,frames,worlds,won,voyage:game.voyage},...a.reports].slice(0,24) : a.reports;
  const museum=[...new Set([...(a.museum??[]),...(game.voyage?.artifacts??[])])];
  const memorial=[...new Set([...(game.memorial??[]),...(a.memorial??[])])].slice(0,48);
  return {game,fight:null,archive:{totals,seconds,museum,memorial,badges:[...badges],reports,species:[...species],worlds:[...discovered.values()],designs:[...designs]}};
}
