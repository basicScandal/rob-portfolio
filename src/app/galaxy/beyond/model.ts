export type Mode = "Frontier" | "Dominion" | "Daily" | "Sandbox";
export type Blueprint = { name:string; hull:string; weapon:string; shield:string; engine:string; special:string; paint:string };
export type Ship = Blueprint & { id:number; power:number };
export type World = { name:string; kind:number; x:number; y:number; seen:boolean; owner:number; population:number; alloy:number; data:number; feature:string; terraformed:boolean };
export type Rival = { civ:number; trust:number; power:number; research:number; allied:boolean; memory:string };
export type Tech = { name:string; branch:string; cost:number; detail:string; needs:string };
export type Event = { title:string; body:string; choices:string[]; civ?:number };
export type Game = {
  recovered?: number[];
  pending?: {turn:number; text:string; alloy:number; data:number}[];
  mode:Mode; seed:string; civ:number; turn:number; limit:number; target:number; score:number;
  worlds:World[]; rivals:Rival[]; techs:string[]; tree:Tech[]; ships:Ship[];
  alloy:number; data:number; position:number; log:string[]; event:Event|null;
  badges:string[]; frames:number[][]; ending:string; won:boolean;
};
export type Move =
 | {type:"recover"; id:number}
 | {type:"scout"|"settle"|"terraform"; at:number}
 | {type:"wait"}
 | {type:"research"; name:string}
 | {type:"trade"|"ally"|"warn"|"challenge"; civ:number}
 | {type:"answer"; choice:number}
 | {type:"build"; ship:Ship; cost:number; replace?:number}
 | {type:"battle"; at:number; result:"win"|"loss"|"retreat"|"surrender"|"peace"};
// Owner -1 means neutral, 0..3 are civilization ids. World indices 0..6 match landmarks.
// Positions x/y are percentages. A zero limit is unlimited. Log entries oldest first.
