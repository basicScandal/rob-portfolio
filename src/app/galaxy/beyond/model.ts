export type Mode = "Frontier" | "Dominion" | "Daily" | "Sandbox" | "The Silence" | "Weekly";
export type Blueprint = { name:string; hull:string; weapon:string; shield:string; engine:string; special:string; paint:string };
export type Ship = Blueprint & { id:number; power:number; xp?:number;damage?:number;captain?:number;relic?:string };
export type World = { name:string; dark?:boolean; kind:number; x:number; y:number; seen:boolean; owner:number; population:number; alloy:number; data:number; feature:string; terraformed:boolean };
export type Rival = { civ:number; trust:number; power:number; research:number; allied:boolean; memory:string };
export type Tech = { name:string; branch:string; cost:number; detail:string; needs:string };
export type Event = { title:string; body:string; choices:string[]; civ?:number };
export type Duel="Pirates"|"The Silence"|"Guardian"|"Invaders";
export type Goal="Classic"|"Explorer"|"Conqueror"|"Diplomat"|"Scientist"|"Industrialist"|"Survivor";
export type Voyage={
  goal:Goal; charter:boolean; weather:string; secret:string; artifacts:string[]; capitals:number[];
  mined:number[]; incident?:string; duel?:Duel; lost:number[];
  haven:number; rescue:"open"|"saved"|"lost"; pirates:boolean; raided:number; gate:boolean;
  convoy?:{civ:number;from:number;to:number;eta:number;war:boolean}; news:string;
};
export type Game = {
  memorial?:string[]; unlocked?:boolean; voyage?:Voyage;
  recovered?: number[];
  pending?: {turn:number; text:string; alloy:number; data:number}[];
  mode:Mode; seed:string; civ:number; turn:number; limit:number; target:number; score:number;
  worlds:World[]; rivals:Rival[]; techs:string[]; tree:Tech[]; ships:Ship[];
  alloy:number; data:number; position:number; log:string[]; event:Event|null;
  badges:string[]; frames:number[][]; ending:string; won:boolean;
};
export type Move =
 | {type:"crew";id:number;captain:number}
 | {type:"mission";order:string}
 | {type:"recover"; id:number}
 | {type:"scout"|"settle"|"terraform"; at:number}
 | {type:"wait"}
 | {type:"research"; name:string}
 | {type:"trade"|"ally"|"warn"|"challenge"; civ:number}
 | {type:"answer"; choice:number}
 | {type:"build"; ship:Ship; cost:number; replace?:number}
 | {type:"battle"; at:number;wear?:number; result:"win"|"loss"|"retreat"|"surrender"|"peace"};
// Owner -1 means neutral, 0..3 are civilization ids. World indices 0..6 match landmarks.
// Positions x/y are percentages. A zero limit is unlimited. Log entries oldest first.
