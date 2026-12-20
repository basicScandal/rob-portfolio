import { useEffect, useLayoutEffect, useRef, useState } from "react";

const reduced = "(prefers-reduced-motion: reduce)";

// GoodUI scramble text. Keep the accessible name and the SSR text stable.
export function SystemName({ name }: { name: string }) {
  const display = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const node = display.current;
    const motion = matchMedia(reduced);
    if (!node || motion.matches || !Intl.Segmenter) return;
    const letters = Array.from(new Intl.Segmenter().segment(name), part => part.segment);
    const glyphs = "0123456789ABCDEF/<>{}";
    const started = performance.now();
    let frame = 0;
    let tick = -1;

    const finish = () => {
      cancelAnimationFrame(frame);
      node.textContent = name;
    };
    function update(now: number) {
      if (!node) return;
      const elapsed = now - started;
      if (elapsed >= 900) return finish();
      const next = Math.floor(elapsed / 45);
      if (next !== tick) {
        tick = next;
        node.textContent = letters.map((char, i) =>
          char === " " || i < letters.length * elapsed / 900
            ? char : glyphs[Math.floor(Math.random() * glyphs.length)]
        ).join("");
      }
      frame = requestAnimationFrame(update);
    }

    motion.addEventListener("change", finish);
    document.addEventListener("visibilitychange", finish);
    frame = requestAnimationFrame(update);
    return () => {
      motion.removeEventListener("change", finish);
      document.removeEventListener("visibilitychange", finish);
      finish();
    };
  }, [name]);
  return <>
    <span className="sr-only">{name}</span>
    <span ref={display} aria-hidden="true">{name}</span>
  </>;
}

// Radix-style trigger origin in panel space with Open Design menu timing.
export function useTargetPanel<T extends { x: number; y: number }>(system: T | null) {
  const panel = useRef<HTMLDivElement>(null);
  const [previous, setPrevious] = useState<T | null>(null);
  useLayoutEffect(() => {
    const element = panel.current;
    if (!element) return;
    const motion = matchMedia(reduced);
    if (system) {
      setPrevious(system);
      const rect = element.getBoundingClientRect();
      const x = system.x * window.innerWidth - rect.left;
      const y = system.y * window.innerHeight - rect.top;
      element.style.transformOrigin = `${x}px ${y}px`;
    }
    if (motion.matches || !element.animate) {
      if (!system) setPrevious(null);
      return;
    }
    const animation = element.animate(system ? [
      { opacity: 0, transform: "scale(.96)" },
      { opacity: 1, transform: "scale(1)" },
    ] : [
      { opacity: 1, transform: "scale(1)" },
      { opacity: 0, transform: "scale(.99)" },
    ], {
      duration: system ? 250 : 150,
      easing: "cubic-bezier(.22,1,.36,1)",
      fill: "backwards",
    });
    const finish = () => animation.finish();
    motion.addEventListener("change", finish);
    if (!system) animation.onfinish = () => setPrevious(null);
    return () => {
      motion.removeEventListener("change", finish);
      animation.onfinish = null;
      animation.cancel();
    };
  }, [system]);
  return { panel, displayed: system ?? previous };
}
