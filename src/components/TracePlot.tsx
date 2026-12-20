import Image from "next/image";
import { BookOpen, CookingPot, KeyRound, LockKeyhole, DoorOpen, Gem, Footprints, Castle } from "lucide-react";
import type { CSSProperties } from "react";
import type { Status, TraceEntry } from "@/lib/pssTraces";
import css from "./TraceExplorer.module.css";

type PlotProps = {
  entries: TraceEntry[];
  changes: TraceEntry[];
  states: Record<string, Status>;
  selected: string | null;
  inspect: (id: string) => void;
};

const rooms = [
  { task: "i1", note: "f1", x: 21, y: 72, name: "Kitchen", icon: CookingPot, finding: CookingPot },
  { task: "i2", note: "f2", x: 31, y: 28, name: "Library", icon: BookOpen, finding: KeyRound },
  { task: "i3", note: "f3", x: 76, y: 29, name: "Tower", icon: Castle, finding: LockKeyhole },
  { task: "i4", note: "i4", x: 53, y: 54, name: "Try key", icon: DoorOpen, finding: DoorOpen },
  { task: "f4", note: "f4", x: 81, y: 75, name: "Treasure", icon: Gem, finding: Gem },
];

export function CastleMap({ entries, states, selected, inspect }: PlotProps) {
  const known = new Map(entries.map(e => [e.id,e]));
  const points = known.has("i1") ? rooms : [
    { task: "G", note: "G", x: 50, y: 81, name: "Start", icon: Footprints, finding: Footprints },
  ];
  const active = points.find(room => room.task === selected || room.note === selected);
  return <fieldset className={css.scene} aria-label="Castle map">
    <Image src="/pss-castle.webp" width={1536} height={1024} alt="A cutaway castle with a kitchen, library and tower around a courtyard." priority unoptimized />
    <div className={css.shade} data-found={known.has("f4")} />
    {active && <div className={css.spot} style={{background:
      `radial-gradient(ellipse 29% 38% at ${active.x}% ${active.y}%, transparent 24%, #030a17a6)`}}/>}
    <svg viewBox="0 0 900 600" aria-hidden="true">
      {known.has("i1") && <path d="M450 570L450 474Q450 421 380 416L189 432 M450 474L477 324Q457 289 382 254L279 168 M477 324L659 267L684 174" />}
      {known.has("i4") && <path className={css.join} d="M279 168L382 254Q457 289 477 324L659 267L684 174"/>}
      {known.has("f4") && <path className={css.join} d="M477 324Q538 340 584 405L729 450"/>}
      {states.i1 === "running" && [css.kitchen, css.library, css.tower].map(route =>
        <circle key={route} className={route} r="8"/>)}
    </svg>
    <div className={css.pins}>
      {points.map(room => {
        const found = known.has(room.note);
        const entry = known.get(found ? room.note : room.task);
        if (!entry) return null;
        const Icon = found ? room.finding : room.icon;
        return <button key={room.task} type="button"
          aria-label={room.name + " • " + entry.short}
          aria-pressed={selected === room.task || selected === room.note}
          data-state={states[entry.id]} onClick={() => inspect(entry.id)}
          style={{left:room.x + "%",top:room.y + "%"}}>
          <span><Icon size={16}/>{room.name}</span>
        </button>;
      })}
    </div>
  </fieldset>;
}

// Each column is a layer in the source diagram. On phones the same lanes
// run down the page, keeping text upright and every entry reachable.
type Layout = Record<string, [number,number]>;
const layouts: Record<string, Layout> = {
  castle: { i1:[0,0], i2:[0,1], i3:[0,2], f1:[1,0], f2:[1,1], f3:[1,2], i4:[2,1.5], f4:[3,1.5], G:[4,1.5] },
  defense: { i1:[0,0], i2:[0,1], i3:[0,2], f1:[1,0], f2:[1,1], f3:[1,2], i4:[2,0], i5:[2,1], h1:[3,1], f4:[3,0], G:[4,1] },
  offense: { i1:[0,0], i2:[0,1.27], i3:[0,2.1], f1:[1,1.27], f2:[1,0], f3:[1,2.1], i4:[2,0], i5:[2,2.1], f4:[3,0.72], f5:[3,-0.11], i6:[4,1.27], h1:[3,2.1], f6:[5,1.27], G:[6,1.27] },
};

function position([column,lane]: [number,number], count: number) {
  return [(column + .5) * 100 / count, (lane + .5) * 100 / 3];
}

export function BoardGraph({ id, entries, states, selected, inspect, changes }: PlotProps & {id: string}) {
  const layout = layouts[id];
  const count = Math.max(...Object.values(layout).map(([i]) => i)) + 1;
  const visible = new Set(entries.map(e => e.id));
  const connections = new Set(entries.find(e => e.id === selected)?.from);
  const edges = entries.flatMap(e => e.from.filter(f => visible.has(f)).map(f => {
    const hot = selected === e.id || selected === f;
    if (selected === f) connections.add(e.id);
    const [x,y] = position(layout[f],count);
    const [u,v] = position(layout[e.id],count);
    const middle = id === "defense" && f === "f3" ? u - 10 : (x + u) / 2;
    const bend = (y + v) / 2;
    const path = `M${x} ${y} C${middle} ${y} ${middle} ${y} ${middle} ${bend} S${middle} ${v} ${u} ${v}`;
    return <g key={f+e.id} data-hot={hot} data-dropped={states[e.id] === "dropped"}>
      <path d={path} vectorEffect="non-scaling-stroke" />
      <path d="M-0.45 -0.8 L0.4 0 L-0.45 0.8" transform={`translate(${middle} ${bend}) rotate(${y===v ? (u>x ? 0 : 180) : v>y ? 90 : -90})`} vectorEffect="non-scaling-stroke"/>
    </g>;
  }));
  return <fieldset className={css.graph} aria-label="Board connections" style={{"--layers":count} as CSSProperties}>
    <div className={css.plot}>
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">{edges}</svg>
      {entries.map(entry => {
        const [x,y] = position(layout[entry.id],count);
        const state = states[entry.id];
        return <button type="button" key={entry.id} data-kind={entry.kind} data-state={state}
          data-neighbor={selected ? connections.has(entry.id) : changes.includes(entry)} aria-pressed={selected === entry.id}
          aria-label={[entry.kind === "goal" ? "Goal" : entry.id, entry.short, entry.kind, state].join(", ")}
          style={{"--x": x+"%", "--y": y+"%"} as CSSProperties}
          onClick={()=>inspect(entry.id)}>
          <b><span>{entry.kind === "goal" ? "Goal" : entry.id}</span></b>
          <span>{entry.short}</span>
        </button>;
      })}
    </div>
    <div className={css.key}><span>Fact</span><span>Intent</span><span>Hint</span><span>Verified</span></div>
  </fieldset>;
}
