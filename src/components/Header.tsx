"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { Menu, X, Sun, Moon } from "lucide-react";
import { useTheme } from "./ThemeProvider";
import clsx from "clsx";

const navItems = [
  { href: "/", label: "Home", num: "00" },
  { href: "/about", label: "About", num: "01" },
  { href: "/projects", label: "Projects", num: "02" },
  { href: "/hackathons", label: "Hackathon", num: "03" },
  { href: "/talks", label: "Talks", num: "04" },
  { href: "/blog", label: "Writing", num: "05" },
  { href: "/contact", label: "Contact", num: "06" },
];

export function Header() {
  const pathname = usePathname();
  const section = navItems.find(({ href }) =>
    pathname === href || pathname.startsWith(`${href}/`)
  )?.href;
  const current = (href: string) =>
    pathname === href ? "page" : section === href ? "location" : undefined;
  const { theme, toggle } = useTheme();
  const menu = useRef<HTMLDetailsElement>(null);
  const nav = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = nav.current;
    const line = el?.querySelector<HTMLElement>(".nav-line");
    if (!el || !line) return;

    // Measured underline on real links. Motion UI uses k=170, c=24, m=1.2.
    let animation: Animation | undefined;
    function show(target: Element | null, animate = true) {
      if (!line || !el) return;
      const link = target?.closest("a") ?? el.querySelector("a[aria-current]");
      if (!link) { line.hidden = true; return; }
      const old = line.getBoundingClientRect();
      const rect = link.getBoundingClientRect();
      const base = el.getBoundingClientRect().left;
      const x = rect.left - base + 12;
      const length = Math.max(1, rect.width - 24);
      animation?.cancel();
      line.hidden = false;
      line.style.transform = `translateX(${x}px) scaleX(${length})`;
      if (!animate || !old.width || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      const frequency = Math.sqrt(170 / 1.2 - 100);
      const frames = Array.from({ length: 61 }, (_, i) => {
        const t = i / 60;
        const rest = i === 60 ? 0 : Math.exp(-10*t) *
          (Math.cos(frequency*t) + 10/frequency * Math.sin(frequency*t));
        const left = x + (old.left - base - x) * rest;
        const width = length + (old.width - length) * rest;
        return { transform: `translateX(${left}px) scaleX(${width})` };
      });
      animation = line.animate(frames, { duration: 1000 });
    }
    const reset = () => show(el.querySelector(`a[data-route="${section}"]`), false);
    const follow = (e: Event) => show(e.target instanceof Element ? e.target : null);
    const home = () => show(null);
    const observer = new ResizeObserver(reset);
    observer.observe(el);
    reset();
    el.addEventListener("pointerover", follow);
    el.addEventListener("focusin", follow);
    el.addEventListener("pointerleave", home);
    el.addEventListener("focusout", home);
    return () => {
      animation?.cancel();
      observer.disconnect();
      el.removeEventListener("pointerover", follow);
      el.removeEventListener("focusin", follow);
      el.removeEventListener("pointerleave", home);
      el.removeEventListener("focusout", home);
    };
  }, [section]);

  return (
    <header className="sticky top-0 z-50 border-b border-border bg-bg/95 backdrop-blur-sm">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="flex h-14 items-center justify-between">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-2 group">
            <span className="font-mono text-xs tracking-widest text-accent uppercase">
              R.Ragan
            </span>
            <span className="hidden sm:inline text-fg-muted font-mono text-[10px] tracking-wider">
              {"// theoradical.ai"}
            </span>
          </Link>

          {/* Desktop Nav */}
          <nav ref={nav} aria-label="Main" className="desktop-nav relative hidden lg:flex items-center gap-1">
            <span hidden className="nav-line" aria-hidden="true" />
            {navItems.map((item) => {
              const active = current(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  data-route={item.href}
                  aria-current={active}
                  className={clsx(
                    "px-3 py-1.5 rounded text-sm transition-colors",
                    active
                      ? "text-accent font-medium"
                      : "text-fg-muted hover:text-fg"
                  )}
                >
                  <span className="font-mono text-[10px] mr-1 text-fg-faint">
                    {item.num}
                  </span>
                  {item.label}
                </Link>
              );
            })}

            <button type="button"
              onClick={event => toggle(event.currentTarget)}
              className="ml-2 p-2 rounded-lg text-fg-muted hover:text-fg transition-colors"
              role="switch" aria-checked={theme === "dark"} aria-label="Dark mode"
            >
              {theme === "dark" ? <Sun size={16} /> : <Moon size={16} />}
            </button>
          </nav>

          {/* Mobile */}
          <div className="flex lg:hidden items-center gap-2">
            <button type="button"
              onClick={event => toggle(event.currentTarget)}
              className="p-2 text-fg-muted"
              role="switch" aria-checked={theme === "dark"} aria-label="Dark mode"
            >
              {theme === "dark" ? <Sun size={16} /> : <Moon size={16} />}
            </button>
            <details ref={menu}
              onBlur={event => {
                if (!event.currentTarget.contains(event.relatedTarget)) event.currentTarget.open = false;
              }}
              onKeyDown={event => {
                if (event.key !== "Escape") return;
                event.currentTarget.open = false;
                event.currentTarget.querySelector("summary")?.focus();
              }}>
              <summary aria-label="Navigation"><Menu size={20} /><X size={20} /></summary>
              <nav aria-label="Main" className="mobile-nav">
                {navItems.map(item => (
                  <Link key={item.href} href={item.href}
                    aria-current={current(item.href)}
                    onClick={() => { if (menu.current) menu.current.open = false; }}>
                    <span className="font-mono text-xs mr-3 text-fg-faint">{item.num}</span>
                    {item.label}
                  </Link>
                ))}
              </nav>
            </details>
          </div>
        </div>
      </div>
    </header>
  );
}
