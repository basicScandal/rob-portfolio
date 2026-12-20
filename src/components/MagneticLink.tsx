"use client";

import { type ReactNode, useEffect, useRef } from "react";

export function MagneticLink({ href, className, children, inline = false }: {
  href: string;
  className: string;
  children: ReactNode;
  inline?: boolean;
}) {
  const root = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const anchor = root.current;
    const link = anchor?.querySelector("a");
    const label = link?.querySelector("span");
    if (!anchor || !link || !label) return;

    const enabled = matchMedia("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)");
    const radius = inline ? 42 : 90;
    let frame = 0, last = 0;
    let tx = 0, ty = 0, x = 0, y = 0;
    let visible = false;
    // parallax-fx uses frame-independent damping on two layers.
    const update = (now: number) => {
      const dt = last ? (now - last) * .06 : 1;
      const factor = 1 - .85 ** dt;
      x += (tx - x) * factor;
      y += (ty - y) * factor;
      const settled = Math.max(Math.abs(tx - x), Math.abs(ty - y)) < .05;
      if (settled) { x = tx; y = ty; }
      link.style.transform = `translate3d(${x * .35}px,${y * .35}px,0)`;
      label.style.transform = `translate3d(${x * .15}px,${y * .15}px,0)`;
      last = settled ? 0 : now;
      frame = settled ? 0 : requestAnimationFrame(update);
    };
    const target = (a: number, b: number) => {
      if (tx === a && ty === b) return;
      tx = a;
      ty = b;
      if (!frame) frame = requestAnimationFrame(update);
    };
    const release = () => target(0, 0);
    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return release();
      const r = anchor.getBoundingClientRect();
      const dx = e.clientX - r.left - r.width / 2;
      const dy = e.clientY - r.top - r.height / 2;
      const pull = Math.max(0, 1 - Math.hypot(dx, dy) / radius);
      target(dx * pull, dy * pull);
    };
    const reset = () => {
      document.removeEventListener("pointermove", move);
      cancelAnimationFrame(frame);
      x = y = tx = ty = frame = last = 0;
      link.style.transform = label.style.transform = "";
    };
    const sync = () => {
      reset();
      if (visible && enabled.matches && !document.hidden) {
        document.addEventListener("pointermove", move, { passive: true });
      }
    };
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    });
    observer.observe(anchor);
    document.documentElement.addEventListener("pointerleave", release);
    document.addEventListener("visibilitychange", sync);
    window.addEventListener("blur", release);
    window.addEventListener("scroll", release, { passive: true });
    enabled.addEventListener("change", sync);
    return () => {
      reset();
      observer.disconnect();
      document.documentElement.removeEventListener("pointerleave", release);
      document.removeEventListener("visibilitychange", sync);
      window.removeEventListener("blur", release);
      window.removeEventListener("scroll", release);
      enabled.removeEventListener("change", sync);
    };
  }, [inline]);

  return (
    <span ref={root} className="inline-block">
      <a href={href} target="_blank" rel="noopener noreferrer" className={`inline-flex items-center ${className}`}>
        <span className="inline-flex gap-2 items-center">{children}</span>
      </a>
    </span>
  );
}
