"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowLeft, BookOpen, Check, ChevronLeft, ChevronRight, Map as MapIcon, Network, Pause, Play, RotateCcw } from "lucide-react";
import type { Status, Trace, TraceEntry } from "@/lib/pssTraces";
import { sweep } from "./sectionMotion";
import { BoardGraph, CastleMap } from "./TracePlot";
import css from "./TraceExplorer.module.css";

const statusLabel: Record<Status, string> = {
  open: "Open", met: "Goal met", recorded: "Recorded", negative: "Negative",
  reported: "Unverified", verified: "Verified", pending: "Pending", running: "Running",
  held: "Held for approval", done: "Done", dropped: "Dropped", hint: "Operator hint",
};

const number = (value: number) => String(value).padStart(2, "0");

function ViewSwitch({ map, change }: {map: boolean; change: (map: boolean) => void}) {
  const line = useRef<HTMLSpanElement>(null);
  function switchTo(next: boolean) {
    if (map === next) return;
    const bar = line.current;
    if (bar && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const width = bar.parentElement!.clientWidth / 2;
      const origin = bar.getBoundingClientRect().left - bar.parentElement!.getBoundingClientRect().left;
      for (const animation of bar.getAnimations()) animation.cancel();
      sweep(bar, next ? 0 : width, width, origin, width);
    }
    change(next);
  }
  return <fieldset className={css.views} aria-label="Castle view">
    <button type="button" aria-pressed={map} onClick={() => switchTo(true)}><MapIcon size={15}/>Map</button>
    <button type="button" aria-pressed={!map} onClick={() => switchTo(false)}><Network size={15}/>Graph</button>
    <span ref={line} aria-hidden="true" />
  </fieldset>;
}

export function TraceExplorer({trace, label}: {trace: Trace; label: string}) {
  const last = trace.steps.length - 1;
  const castle = trace.id === "castle";
  const [map, setMap] = useState(castle);
  const [step, setStep] = useState(last);
  const [playing, setPlaying] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);
  const log = useRef<HTMLDetailsElement>(null);
  const player = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const source = useRef<HTMLElement | null>(null);
  const current = trace.steps[step];
  const states: Record<string, Status> = {};
  const byId = Object.fromEntries(trace.entries.map(e => [e.id,e]));
  const entries = trace.steps.slice(0, step+1).flatMap(s => {
    Object.assign(states, s.set);
    return (s.add ?? []).map(id => byId[id]);
  });
  const entry = selected ? byId[selected] : undefined;
  const related = entry ? entries.filter(e => entry.from.includes(e.id) || e.from.includes(entry.id)) : [];
  const sheets = trace.steps.map(s => {
    const changes = [...new Set([...(s.add ?? []), ...Object.keys(s.set ?? {})])].map(id => byId[id]);
    const facts = changes.filter(e => e.kind === "fact");
    const factsOnly = changes.length > 3 && facts.length > 0;
    return { ...s, changes, factsOnly, updates: factsOnly ? facts : changes };
  });
  useEffect(() => {
    if (!playing || !player.current) return;
    let timer: number | undefined;
    let visible = false;
    function schedule() {
      clearTimeout(timer);
      if (!visible || document.hidden) return;
      timer = window.setTimeout(() => {
        setStep(step + 1);
        if (step + 1 === last) setPlaying(false);
      }, Math.max(4000, current.text.split(/\s+/).length * 245));
    }
    const observer = new IntersectionObserver(([record]) => {
      visible = record.isIntersecting;
      schedule();
    });
    observer.observe(player.current);
    document.addEventListener("visibilitychange", schedule);
    return () => {
      clearTimeout(timer);
      observer.disconnect();
      document.removeEventListener("visibilitychange", schedule);
    };
  }, [playing, step, current, last]);

  function go(next: number) {
    setPlaying(false);
    setSelected(null);
    setStep(Math.min(last, Math.max(0, next)));
  }
  function toggle() {
    if (log.current) log.current.open = false;
    setSelected(null);
    if (step === last) setStep(0);
    setPlaying(!playing);
  }
  function inspect(id: string) {
    setPlaying(false);
    const active = document.activeElement;
    if (active instanceof HTMLElement && !panel.current?.contains(active)) source.current = active;
    setSelected(selected === id ? null : id);
    if (panel.current) panel.current.scrollTop = 0;
    if (active && panel.current?.contains(active)) panel.current.focus({preventScroll:true});
  }
  function close() {
    setSelected(null);
    const target = source.current?.isConnected ? source.current : panel.current;
    target?.focus({preventScroll:true});
  }
  const plot = {entries, states, selected, inspect, changes:sheets[step].changes};
  function note(e: TraceEntry, status: Status, linked = false) {
    const verified = status === "verified" || status === "met";
    return <button type="button" key={e.id} className={css.note} onClick={()=>inspect(e.id)}>
      <span>{linked && entry ? (entry.from.includes(e.id) ? "From" : "To") : e.by}</span>
      <b>{e.short}</b>
      <span data-verified={verified}>{verified && <Check size={13}/>}{statusLabel[status]}</span>
    </button>;
  }
  return <figure aria-label={label} className={css.figure}
    onKeyDown={event => { if (event.key === "Escape" && entry) close(); }}>
    <div className={css.player} ref={player}>
      <div className={css.stage}>
        {castle && <ViewSwitch map={map} change={setMap}/>}
        {map ? <CastleMap {...plot}/> : <BoardGraph id={trace.id} {...plot}/>}
      </div>
      <div className={css.controls}>
        <button type="button" className={css.play} onClick={toggle}>
          {playing ? <Pause size={16}/> : <Play size={16} fill="currentColor"/>}
          {playing ? "Pause" : step === last ? "Replay" : "Play"}
        </button>
        <button type="button" aria-label="Previous step" disabled={step === 0} onClick={()=>go(step-1)}><ChevronLeft/></button>
        <div className={css.line} style={{"--steps":last+1} as React.CSSProperties}>
          <div aria-hidden="true" style={{transform:`scaleX(${step/last})`}}/>
          {trace.steps.map((s,i)=><button key={s.title} type="button"
            title={s.title} aria-label={`Step ${i+1} of ${last+1}. ${s.title}`}
            aria-current={i === step ? "step" : undefined} data-past={i < step}
            onClick={()=>go(i)}
            onKeyDown={event=>{
              const index = {Home:0,End:last,ArrowLeft:i-1,ArrowRight:i+1}[event.key];
              if (index === undefined) return;
              event.preventDefault();
              const next = Math.min(last, Math.max(0,index));
              go(next);
              event.currentTarget.parentElement?.querySelectorAll("button")[next].focus();
            }}><span/></button>)}
        </div>
        <button type="button" aria-label="Next step" disabled={step === last} onClick={()=>go(step+1)}><ChevronRight/></button>
        <button type="button" aria-label="Back to the start" disabled={step === 0 && !playing} onClick={()=>go(0)}><RotateCcw size={17}/></button>
      </div>
      <div className={css.panel} ref={panel} tabIndex={-1}>
        <div className={css.meta}><BookOpen size={16}/>{castle ? "Field notebook" : "Shared board"}<span>Step {number(step+1)} / {number(last+1)}</span></div>
        <span className="sr-only" aria-live="polite" aria-atomic="true">
          Step {step+1} of {last+1}. {entry ? entry.text : current.title + ". " + current.text}
        </span>
        {/* Overlapping pages reserve the tallest story at the actual text size. */}
        <div className={css.pages}>
          {sheets.map((sheet,i) => <div key={sheet.title} className={css.sheet} data-active={!entry && step === i}>
            <div><h3>{sheet.title}</h3><p>{sheet.text}</p></div>
            <div className={css.notes}>
              <span>{sheet.factsOnly ? "Facts updated" : "Board updates"}</span>
              {sheet.updates.map(e=>note(e,sheet.set?.[e.id] ?? states[e.id]))}
            </div>
          </div>)}
          {entry && <div className={css.sheet} data-active="true">
            <div>
              <h3>{entry.short}</h3>
              <p>{entry.text}</p>
              <p className={css.credit}>{entry.by} · {entry.kind} · {statusLabel[states[entry.id]]}</p>
            </div>
            <div className={css.notes}>
              <button className={css.back} type="button" onClick={close}><ArrowLeft size={14}/>Step summary</button>
              {related.length ? related.map(e=>note(e,states[e.id],true)) : <p>No connections yet.</p>}
            </div>
          </div>}
        </div>
      </div>
    </div>
    <details className={css.log} ref={log} onToggle={event=>{if(event.currentTarget.open) setPlaying(false);}}>
      <summary>All board entries <span className="font-mono text-sm text-fg-muted">({number(entries.length)})</span></summary>
      <p>Circles show facts, squares show planned work and diamonds mark operator notes. Arrows connect each entry to the next one that uses it.</p>
      <ol>{entries.map(e => <li key={e.id}>
        <button type="button" aria-pressed={selected===e.id} onClick={() => {
          inspect(e.id);
          panel.current?.focus({preventScroll:true});
          panel.current?.scrollIntoView({block:"nearest",behavior:"instant"});
        }}>
        <span><b>{e.id}</b> {e.kind} · {e.by} · {statusLabel[states[e.id]]}</span>
        <span>{e.text}</span>
        {e.from.some(id => states[id]) && <small>From {e.from.filter(id => states[id]).join(", ")}</small>}
        </button>
      </li>)}</ol>
    </details>
  </figure>;
}
