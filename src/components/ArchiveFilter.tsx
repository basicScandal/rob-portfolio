"use client";

import { type ReactNode, useId, useLayoutEffect, useRef, useState } from "react";
import styles from "./ArchiveFilter.module.css";

type Props = { label: string; options: string[]; children: ReactNode };

// Viberdy's unit-mass FLIP spring, integrated at 240 Hz and sampled at 60 Hz.
function spring(stiffness: number, damping: number) {
  const frames = [0];
  let x = 0, velocity = 0, settled = 0;
  for (let tick = 1; tick <= 384 && settled < 12; tick++) {
    velocity += (stiffness * (1 - x) - damping * velocity) / 240;
    x += velocity / 240;
    if (tick % 4) continue;
    frames.push(x);
    settled = Math.abs(1 - x) < 0.0015 && Math.abs(velocity) < 0.02 ? settled + 1 : 0;
  }
  frames.push(1);
  return frames;
}

const travel = spring(320, 30);
// Relic UI stretch-tabs, subtle preset. Each edge runs on its own clock.
const lead = spring(500, 40);
const trail = spring(380, 36);

function glide(pill: HTMLElement, button: HTMLElement, animate: boolean) {
  const from = pill.getBoundingClientRect();
  for (const motion of pill.getAnimations()) motion.cancel();
  const to = button.getBoundingClientRect();
  // Set final geometry once. Only the inverse transform animates.
  pill.style.width = `${to.width}px`;
  pill.style.transform = `translate(${button.offsetLeft}px,${button.offsetTop}px)`;
  if (!animate || !from.width || !to.width) return;
  const [left, right] = from.left < to.left ? [trail, lead] : [lead, trail];
  const last = pill.getBoundingClientRect();
  const frames = Array.from({ length: Math.max(left.length, right.length) }, (_, i) => {
    const dx = (from.left - last.left) * (1 - (left[i] ?? 1));
    const dr = (from.right - last.right) * (1 - (right[i] ?? 1));
    const dy = (from.top - last.top) * (1 - (lead[i] ?? 1));
    return { transform: `translate(${button.offsetLeft + dx}px,${button.offsetTop + dy}px) scaleX(${1 + (dr - dx) / to.width})` };
  });
  pill.animate(frames, { duration: (frames.length - 2) * 1000 / 60 });
}

// Capture the visible year labels, cards and content below the archive.
// Moving downstream siblings avoids tweening a long list's height.
function subjects(root: HTMLElement) {
  const nodes = Array.from(root.querySelectorAll<HTMLElement>(
    "[data-filter-item], [data-filter-empty] > :not([data-filter-grid])"
  ));
  for (let el: HTMLElement | null = root; el; el = el.parentElement) {
    for (let next = el.nextElementSibling; next; next = next.nextElementSibling) {
      if (next instanceof HTMLElement) nodes.push(next);
    }
    if (el.tagName === "MAIN") break;
  }
  return nodes;
}

function snapshot(nodes: HTMLElement[]) {
  return new Map(nodes.map(el => [el, el.getBoundingClientRect()]));
}

function filterItems(root: HTMLElement, selected: string) {
  let count = 0;
  for (const item of root.querySelectorAll<HTMLElement>("[data-filter-item]")) {
    item.hidden = selected !== "All" && !item.dataset.filterItem?.split("|").includes(selected);
    if (!item.hidden) count++;
  }
  for (const group of root.querySelectorAll<HTMLElement>("[data-filter-grid], [data-filter-empty]")) {
    group.hidden = !group.querySelector("[data-filter-item]:not([hidden])");
  }
  return count;
}

export function ArchiveFilter({ label, options, children }: Props) {
  const id = useId();
  const tray = useRef<HTMLFieldSetElement>(null);
  const marker = useRef<HTMLSpanElement>(null);
  const results = useRef<HTMLDivElement>(null);
  const animations = useRef(new Set<Animation>());
  const [selected, select] = useState("All");
  const [count, setCount] = useState<number | null>(null);

  useLayoutEffect(() => {
    const list = tray.current;
    const pill = marker.current;
    if (!list || !pill) return;
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const active = animations.current;
    function reset() {
      const button = list?.querySelector<HTMLButtonElement>('[aria-pressed="true"]');
      if (pill && button) glide(pill, button, false);
      for (const animation of active) animation.cancel();
      active.clear();
    }
    const resize = new ResizeObserver(reset);
    resize.observe(list);
    for (const button of list.querySelectorAll("button")) resize.observe(button);
    motion.addEventListener("change", reset);
    reset();
    list.dataset.ready = "";
    return () => {
      resize.disconnect();
      motion.removeEventListener("change", reset);
      for (const animation of active) animation.cancel();
      active.clear();
      for (const animation of pill.getAnimations()) animation.cancel();
    };
  }, []);

  function change(button: HTMLButtonElement, value: string) {
    if (value === selected) return;
    const root = results.current;
    const pill = marker.current;
    if (!root || !pill) return;
    select(value);
    const animate = !matchMedia("(prefers-reduced-motion: reduce)").matches;
    const nodes = animate ? subjects(root) : [];
    const before = snapshot(nodes);
    const active = animations.current;
    for (const animation of active) animation.cancel();
    active.clear();
    setCount(filterItems(root, value));
    glide(pill, button, animate);
    const after = snapshot(nodes);
    let entering = 0;
    for (const [el, box] of after) {
      const first = before.get(el);
      if (!first || !box.width) continue;
      let animation: Animation;
      if (!first.width) {
        animation = el.animate([
          { opacity: 0, transform: "scale(.82)" }, { opacity: 1, transform: "scale(1)" }
        ], { duration: 300, delay: 60 + entering++ * 28, fill: "backwards", easing: "cubic-bezier(.2,.9,.25,1)" });
      } else {
        const dx = first.left - box.left, dy = first.top - box.top;
        if (Math.abs(dx) + Math.abs(dy) < .5) continue;
        animation = el.animate(travel.map(t => ({
          transform: `translate(${dx * (1 - t)}px,${dy * (1 - t)}px)`
        })), { duration: (travel.length - 2) * 1000 / 60 });
      }
      active.add(animation);
      animation.onfinish = () => active.delete(animation);
    }
  }

  const choices = ["All", ...options];
  return (
    <div className={styles.archive}>
      <fieldset ref={tray} aria-label={label} className={styles.tray}>
        <span ref={marker} aria-hidden="true" className={styles.pill} />
        {choices.map((value, i) => (
          <button key={value} type="button" aria-pressed={selected === value}
            tabIndex={selected === value ? 0 : -1} aria-controls={id}
            onClick={event => change(event.currentTarget, value)}
            onKeyDown={event => {
              const n = choices.length;
              const next = { Home: 0, End: n - 1, ArrowRight: (i + 1) % n, ArrowLeft: (i + n - 1) % n }[event.key];
              if (next === undefined) return;
              event.preventDefault();
              const button = tray.current?.querySelectorAll("button")[next];
              if (!button) return;
              change(button, choices[next]);
              button.focus();
            }}>
            {value}
          </button>
        ))}
      </fieldset>
      <div id={id} ref={results} className={styles.results}>{children}</div>
      <p aria-live="polite" className={count === 0 ? styles.empty : "sr-only"}>
        {count !== null && (count === 0 ? "No matches. Select All to see everything." :
          `${selected}, ${count} ${count === 1 ? "result" : "results"}`)}
      </p>
    </div>
  );
}
