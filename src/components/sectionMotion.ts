// Motion UI's measured underline spring, k=170, damping=24, mass=1.2.
const frequency = Math.sqrt(170 / 1.2 - 100);
const progress = Array.from({ length: 61 }, (_, i) => {
  const t = i / 60;
  return i === 60 ? 1 : 1 - Math.exp(-10 * t) *
    (Math.cos(frequency * t) + 10 / frequency * Math.sin(frequency * t));
});

export function sweep(line: HTMLElement, x: number, width: number, fromX: number, fromWidth: number) {
  return line.animate(progress.map(t => ({
    transform: `translateX(${fromX + (x - fromX) * t}px) scaleX(${fromWidth + (width - fromWidth) * t})`,
  })), { duration: 1000 });
}

function trackTalks(nav: HTMLElement, reduce: MediaQueryList, signal: AbortSignal) {
  const line = nav.querySelector<HTMLElement>(".nav-line");
  if (!line) return;
  const links = Array.from(nav.querySelectorAll("a"));
  const sections = links.map(link => document.getElementById(link.hash.slice(1)));
  let active = -1;
  let frame = 0;
  let animation: Animation | undefined;
  function update(force = false) {
    frame = 0;
    if (!line) return;
    let index = 0;
    for (const [i, section] of sections.entries()) {
      if (section && section.getBoundingClientRect().top <= 145) index = i;
    }
    if (active === index && !force) return;
    links[active]?.removeAttribute("aria-current");
    active = index;
    const link = links[index];
    link.setAttribute("aria-current", "location");
    const old = line.getBoundingClientRect();
    const x = link.offsetLeft;
    const width = link.offsetWidth;
    animation?.cancel();
    line.hidden = false;
    line.style.transform = `translateX(${x}px) scaleX(${width})`;
    if (old.width && !force && !reduce.matches) {
      animation = sweep(line, x, width, old.left - nav.getBoundingClientRect().left, old.width);
    }
  }
  const resize = new ResizeObserver(() => update(true));
  resize.observe(nav);
  for (const link of links) resize.observe(link);
  const reset = () => update(true);
  reduce.addEventListener("change", reset, { signal });
  window.addEventListener("scroll", () => {
    if (!frame) frame = requestAnimationFrame(() => update());
  }, { passive: true, signal });
  update(true);
  signal.addEventListener("abort", () => {
    resize.disconnect();
    animation?.cancel();
    cancelAnimationFrame(frame);
  });
}

// Only the decorative, fixed-width digits change. The project name stays stable.
function decodeIndex(node: HTMLElement) {
  const id = node.textContent ?? "";
  const start = performance.now();
  let frame = 0;
  let tick = -1;
  function draw(now: number) {
    const elapsed = now - start;
    if (elapsed >= 900) { node.textContent = id; return; }
    const next = Math.floor(elapsed / 45);
    if (tick !== next) {
      tick = next;
      node.textContent = Array.from(id, (char, i) =>
        (i + 1) / id.length <= elapsed / 900 ? char : String(Math.floor(Math.random() * 10))
      ).join("");
    }
    frame = requestAnimationFrame(draw);
  }
  frame = requestAnimationFrame(draw);
  return () => { cancelAnimationFrame(frame); node.textContent = id; };
}

export function sectionMotion(root: HTMLElement) {
  const controller = new AbortController();
  const { signal } = controller;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  const nav = root.querySelector<HTMLElement>(".talk-nav");
  if (nav) trackTalks(nav, reduce, signal);

  const animations = new Set<Animation>();
  const stops = new Set<() => void>();
  const stop = () => {
    for (const end of stops) end();
    for (const animation of animations) animation.cancel();
    animations.clear();
  };
  for (const card of root.querySelectorAll<HTMLElement>(".project-card, .writing-list > a")) {
    const number = card.querySelector<HTMLElement>("[data-decode]");
    const underline = card.querySelector<HTMLElement>("[data-sweep]");
    let finish: (() => void) | undefined;
    const leave = () => { finish?.(); finish = undefined; };
    const enter = () => {
      if (reduce.matches || finish) return;
      if (number) finish = decodeIndex(number);
      if (underline) {
        const animation = sweep(underline, 0, 1, 0, 0);
        finish = () => animation.cancel();
      }
    };
    card.addEventListener("pointerenter", e => { if (e.pointerType === "mouse") enter(); }, { signal });
    card.addEventListener("pointerleave", leave, { signal });
    card.addEventListener("focus", enter, { signal });
    card.addEventListener("blur", leave, { signal });
    stops.add(leave);
  }

  // Stratum fadeUp. Run once, with a shared observer and 80 ms between peers.
  const observer = new IntersectionObserver(entries => {
    let step = 0;
    for (const entry of entries) {
      if (entry.intersectionRatio < .2) continue;
      observer.unobserve(entry.target);
      if (reduce.matches || document.hidden) continue;
      const animation = entry.target.animate(
        [{ opacity: 0, transform: "translateY(12px)" }, { opacity: 1, transform: "none" }],
        { duration: 600, easing: "cubic-bezier(.22,1,.36,1)", delay: step++ * 80, fill: "backwards" }
      );
      animations.add(animation);
      animation.onfinish = () => animations.delete(animation);
    }
  }, { threshold: .2 });
  for (const item of root.querySelectorAll("[data-reveal-group] > *")) {
    if (item.getBoundingClientRect().top >= innerHeight) observer.observe(item);
  }
  reduce.addEventListener("change", stop, { signal });
  document.addEventListener("visibilitychange", () => { if (document.hidden) stop(); }, { signal });
  return () => {
    controller.abort();
    observer.disconnect();
    stop();
  };
}
