"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { WarpDrive } from "./WarpDrive";
import robPhoto from "../../public/rob-ragan-2024.jpg";
import porsche from "../../public/rob-porsche.png";

const statusText = "[ target acquired ]";
const caption = "Plate I · San Francisco, CA";
const glyphs = "0123456789ABCDEF/<>{}";

// The animated label is decorative. The link's accessible name stays stable.
function decode(node: HTMLElement) {
  const chars = Array.from(new Intl.Segmenter().segment(statusText), s => s.segment);
  const start = performance.now();
  let last = -1;
  let id = 0;
  function update(now: number) {
    const elapsed = now - start;
    if (elapsed >= 900) { node.textContent = statusText; return; }
    const tick = Math.floor(elapsed / 45);
    if (tick !== last) {
      last = tick;
      node.textContent = chars.map((char, i) =>
        char === " " || i < chars.length * elapsed / 900
          ? char : glyphs[Math.floor(Math.random() * glyphs.length)]
      ).join("");
    }
    id = requestAnimationFrame(update);
  }
  id = requestAnimationFrame(update);
  return () => cancelAnimationFrame(id);
}

function usePortraitLens() {
  const link = useRef<HTMLAnchorElement>(null);
  const label = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const box = link.current;
    const text = label.current;
    if (!box || !text) return;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)");
    const ac = new AbortController();
    const options = { signal: ac.signal };
    const radius = 72;
    let x = box.clientWidth * .387, y = box.clientHeight / 2, r = 0;
    let tx = x, ty = y, target = 0;
    let frame = 0, last = 0, visible = false, pressed = false;
    let cancelText: (() => void) | undefined;

    // Cursor Mask Reveal uses independent time constants for position and aperture.
    const draw = (now: number) => {
      frame = 0;
      const dt = last ? Math.min((now - last) / 1000, .05) : 1 / 60;
      const follow = reduce.matches ? 1 : 1 - Math.exp(-dt / .1);
      const grow = reduce.matches ? 1 : 1 - Math.exp(-dt / .085);
      x += (tx - x) * follow;
      y += (ty - y) * follow;
      r += (target - r) * grow;
      const done = Math.max(Math.abs(tx-x), Math.abs(ty-y), Math.abs(target-r)) < .1;
      if (done) { x = tx; y = ty; r = target; }
      box.style.setProperty("--lens-x", `${x.toFixed(1)}px`);
      box.style.setProperty("--lens-y", `${y.toFixed(1)}px`);
      box.style.setProperty("--lens-r", `${r.toFixed(1)}px`);
      last = done ? 0 : now;
      if (!done) frame = requestAnimationFrame(draw);
    };
    const wake = () => {
      if (!frame && visible && !document.hidden) frame = requestAnimationFrame(draw);
    };
    const acquire = () => {
      if (!target) {
        if (reduce.matches || !Intl.Segmenter) text.textContent = statusText;
        else cancelText = decode(text);
      }
      target = radius * (pressed ? 1.15 : 1);
      wake();
    };
    const clear = () => {
      cancelText?.();
      text.textContent = caption;
      pressed = false;
      target = 0;
      wake();
    };
    const point = (e: PointerEvent) => {
      const touch = e.pointerType === "touch";
      if (touch && !pressed) return;
      const rect = box.getBoundingClientRect();
      tx = e.clientX - rect.left;
      ty = e.clientY - rect.top - (touch ? .55 * radius : 0);
      acquire();
    };
    box.addEventListener("pointerenter", point, options);
    box.addEventListener("pointermove", point, options);
    box.addEventListener("pointerdown", e => { pressed = true; point(e); }, options);
    box.addEventListener("pointerup", e => {
      pressed = false;
      if (e.pointerType === "touch") clear(); else point(e);
    }, options);
    box.addEventListener("pointerleave", clear, options);
    box.addEventListener("pointercancel", clear, options);
    box.addEventListener("blur", clear, options);
    box.addEventListener("focus", () => {
      if (!box.matches(":focus-visible")) return;
      tx = box.clientWidth / 2;
      ty = box.clientHeight * .44;
      acquire();
    }, options);
    box.addEventListener("keydown", e => {
      if (e.key === "Escape") { clear(); return; }
      const step = e.shiftKey ? 96 : 32;
      if (e.key === "ArrowUp") ty -= step;
      else if (e.key === "ArrowDown") ty += step;
      else if (e.key === "ArrowLeft") tx -= step;
      else if (e.key === "ArrowRight") tx += step;
      else return;
      e.preventDefault();
      tx = Math.max(0, Math.min(tx, box.clientWidth));
      ty = Math.max(0, Math.min(ty, box.clientHeight));
      acquire();
    }, options);
    const sync = () => {
      if (visible && !document.hidden) { wake(); return; }
      clear();
      cancelAnimationFrame(frame);
      frame = last = 0;
    };
    const io = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; sync(); });
    const ro = new ResizeObserver(() => {
      tx = Math.min(tx, box.clientWidth);
      ty = Math.min(ty, box.clientHeight);
      wake();
    });
    io.observe(box);
    ro.observe(box);
    document.addEventListener("visibilitychange", sync, options);
    reduce.addEventListener("change", clear, options);
    return () => {
      ac.abort();
      io.disconnect();
      ro.disconnect();
      cancelAnimationFrame(frame);
      cancelText?.();
    };
  }, []);
  return { link, label };
}

export function PortraitEasterEgg() {
  const { link, label } = usePortraitLens();
  const router = useRouter();
  const [phase, setPhase] = useState<"idle" | "photo" | "warp">("idle");
  useEffect(() => {
    if (phase === "idle") return;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)");
    const skip = () => { if (reduce.matches) router.push("/galaxy"); };
    const cancelWarp = (e: KeyboardEvent) => { if (e.key === "Escape") setPhase("idle"); };
    const timer = phase === "photo" ? setTimeout(() => setPhase("warp"), 800) : undefined;
    reduce.addEventListener("change", skip);
    document.addEventListener("keydown", cancelWarp);
    return () => {
      clearTimeout(timer);
      reduce.removeEventListener("change", skip);
      document.removeEventListener("keydown", cancelWarp);
    };
  }, [phase, router]);

  return (
    <div className="plate" data-phase={phase}>
      <Link className="portrait-duotone" href="/galaxy" ref={link} prefetch={false}
        aria-label="Rob Ragan. Use arrow keys to reveal the alternate portrait or Enter to explore the galaxy."
        onClick={event => {
          if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey ||
              matchMedia("(prefers-reduced-motion: reduce)").matches) return;
          if (!document.createElement("canvas").getContext("2d")) return;
          event.preventDefault();
          if (phase === "idle") setPhase("photo");
        }}>
        <Image src={robPhoto} alt="Rob Ragan" className="primary-photo" priority />
        <Image src={porsche} alt="" className="alternate-photo" />
        <span className="finder" aria-hidden="true" />
      </Link>
      <div className="plate-label" aria-hidden="true">
        <span ref={label} hidden={phase !== "idle"}>{caption}</span>
        {phase !== "idle" && <span>{"// entering hyperspace"}</span>}
      </div>
      {phase === "warp" && createPortal(
        <WarpDrive active color="#39d353" onComplete={() => router.push("/galaxy")} />,
        document.body
      )}
    </div>
  );
}
