"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { Header } from "./Header";
import { Footer } from "./Footer";

export function LayoutShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const main = useRef<HTMLElement>(null);

  useEffect(() => {
    const root = main.current;
    if (!root || pathname !== "/") return;
    const fine = matchMedia("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)");
    const cleanups = Array.from(root.querySelectorAll<HTMLElement>(".grid"), grid => {
      const cards = Array.from(grid.querySelectorAll<HTMLElement>(":scope > a.card-editorial"));
      if (!cards.length) return null;
      let frame = 0;
      let x = 0;
      let y = 0;
      function paint() {
        frame = 0;
        const boxes = cards.map(card => card.getBoundingClientRect());
        cards.forEach((card, index) => {
          card.style.setProperty("--mx", `${x - boxes[index].left}px`);
          card.style.setProperty("--my", `${y - boxes[index].top}px`);
        });
        grid.classList.add("lit");
      }
      function move(event: PointerEvent) {
        if (!fine.matches || event.pointerType === "touch") return;
        x = event.clientX;
        y = event.clientY;
        if (!frame) frame = requestAnimationFrame(paint);
      }
      function clear() {
        cancelAnimationFrame(frame);
        frame = 0;
        grid.classList.remove("lit");
      }
      grid.addEventListener("pointermove", move);
      grid.addEventListener("pointerleave", clear);
      fine.addEventListener("change", clear);
      return () => {
        clear();
        grid.removeEventListener("pointermove", move);
        grid.removeEventListener("pointerleave", clear);
        fine.removeEventListener("change", clear);
      };
    });
    return () => { for (const cleanup of cleanups) cleanup?.(); };
  }, [pathname]);

  if (pathname === "/galaxy") return <>{children}</>;
  return (
    <>
      <a href="#main-content" className="skip-link">Skip to content</a>
      <Header />
      <main id="main-content" tabIndex={-1} ref={main} className={pathname === "/" ? "portfolio" : undefined}>{children}</main>
      <Footer />
    </>
  );
}
