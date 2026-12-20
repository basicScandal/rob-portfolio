"use client";

import { useEffect, useRef, useState } from "react";
import { SystemName, useTargetPanel } from "./instruments";
import { useRouter } from "next/navigation";
import { FirstLight } from "./FirstLight";
import { WarpDrive } from "@/components/WarpDrive";

interface StarSystem {
  id: string;
  name: string;
  x: number;
  y: number;
  size: number;
  color: string;
  glowColor: string;
  href: string;
  description: string;
  type: string;
}

const SYSTEMS: StarSystem[] = [
  {
    id: "home",
    name: "SOL PRIME",
    x: 0.5,
    y: 0.45,
    size: 18,
    color: "#39d353",
    glowColor: "#39d35380",
    href: "/",
    description: "Home System // theoradical.ai",
    type: "Class M - Homeworld",
  },
  {
    id: "about",
    name: "GENESIS",
    x: 0.25,
    y: 0.25,
    size: 14,
    color: "#4ade80",
    glowColor: "#4ade8060",
    href: "/about",
    description: "Origin Story // Career Timeline",
    type: "Class K - Desert World",
  },
  {
    id: "projects",
    name: "FORGE",
    x: 0.75,
    y: 0.2,
    size: 16,
    color: "#f0c040",
    glowColor: "#f0c04060",
    href: "/projects",
    description: "Tools & Open Source // Arbiter, SmogCloud, Starlog",
    type: "Class H - Industrial",
  },
  {
    id: "hackathons",
    name: "NEBULA",
    x: 0.15,
    y: 0.6,
    size: 15,
    color: "#a78bfa",
    glowColor: "#a78bfa60",
    href: "/hackathons",
    description: "NEBULA:FOG // AI x Security Hackathon",
    type: "Class N - Nebula Station",
  },
  {
    id: "talks",
    name: "BROADCAST",
    x: 0.8,
    y: 0.55,
    size: 14,
    color: "#38bdf8",
    glowColor: "#38bdf860",
    href: "/talks",
    description: "Black Hat, DEF CON, RSA // 18+ Talks",
    type: "Class T - Comm Relay",
  },
  {
    id: "writing",
    name: "ARCHIVE",
    x: 0.35,
    y: 0.75,
    size: 12,
    color: "#fb923c",
    glowColor: "#fb923c60",
    href: "/blog",
    description: "Dark Reading, Bishop Fox // Published Work",
    type: "Class D - Data Vault",
  },
  {
    id: "contact",
    name: "BEACON",
    x: 0.7,
    y: 0.8,
    size: 12,
    color: "#f87171",
    glowColor: "#f8717160",
    href: "/contact",
    description: "Comms Channel // Get In Touch",
    type: "Class S - Signal Post",
  },
];

const scanColumns = Array.from({ length: 40 }, (_, column) => column);
const powerLevels = [6, 8, 10, 12, 14, 16, 18, 20];

const STAR_LANES: [string, string][] = [
  ["home", "about"],
  ["home", "projects"],
  ["home", "hackathons"],
  ["home", "talks"],
  ["about", "hackathons"],
  ["projects", "talks"],
  ["hackathons", "writing"],
  ["talks", "contact"],
  ["writing", "contact"],
];

export default function GalaxyPage() {
  return <FirstLight routes={back => <SiteRoutes back={back} />} />;
}

function SiteRoutes({ back }: { back: () => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [hoveredSystem, setHoveredSystem] = useState<StarSystem | null>(null);
  const [selectedSystem, setSelectedSystem] = useState<StarSystem | null>(null);
  const [warpTarget, setWarpTarget] = useState<StarSystem | null>(null);
  const engage = useRef<HTMLButtonElement>(null);
  const trigger = useRef<HTMLAnchorElement | null>(null);
  const nav = useRef<HTMLElement>(null);
  const repaint = useRef<(() => void) | null>(null);
  const active = selectedSystem ?? hoveredSystem;
  const { panel, displayed } = useTargetPanel(active);
  const router = useRouter();
  const frameRef = useRef<number>(0);
  const mouseRef = useRef({ x: 0.5, y: 0.5 });
  // Refs for render loop - avoids tearing down animation on state changes
  const hoveredRef = useRef<StarSystem | null>(null);
  const selectedRef = useRef<StarSystem | null>(null);
  const warpTargetRef = useRef<StarSystem | null>(null);
  const starsRef = useRef<{ x: number; y: number; s: number; phase: number; color: string; layer: number }[]>([]);
  const dustRef = useRef<{ x: number; y: number; vx: number; vy: number; s: number; alpha: number }[]>([]);
  const laneParticlesRef = useRef<{ laneIdx: number; t: number; speed: number; size: number }[]>([]);
  // Ship state: position (0-1 normalized), target, travel progress
  const shipRef = useRef({ x: 0.5, y: 0.45, targetX: 0.5, targetY: 0.45, traveling: false, progress: 0, fromX: 0.5, fromY: 0.45, angle: 0 });

  // Generate background stars + dust + lane particles
  useEffect(() => {
    // 3 layers of stars
    const allStars: typeof starsRef.current = [];
    // Layer 0: distant tiny (800)
    for (let i = 0; i < 800; i++) {
      const r = Math.random();
      allStars.push({
        x: Math.random(), y: Math.random(),
        s: Math.random() * 0.8 + 0.3,
        phase: Math.random() * Math.PI * 2,
        color: r < 0.7 ? `rgba(255,255,255,${Math.random() * 0.3 + 0.3})`
             : r < 0.9 ? `rgba(180,200,255,${Math.random() * 0.3 + 0.2})`
             : `rgba(255,200,150,${Math.random() * 0.2 + 0.2})`,
        layer: 0,
      });
    }
    // Layer 1: medium (150)
    for (let i = 0; i < 150; i++) {
      const r = Math.random();
      allStars.push({
        x: Math.random(), y: Math.random(),
        s: Math.random() * 1.2 + 0.8,
        phase: Math.random() * Math.PI * 2,
        color: r < 0.6 ? `rgba(220,230,255,${Math.random() * 0.3 + 0.5})`
             : r < 0.85 ? `rgba(180,200,255,${Math.random() * 0.3 + 0.4})`
             : `rgba(255,210,160,${Math.random() * 0.3 + 0.3})`,
        layer: 1,
      });
    }
    // Layer 2: bright foreground (40) with diffraction spikes
    for (let i = 0; i < 40; i++) {
      allStars.push({
        x: Math.random(), y: Math.random(),
        s: Math.random() * 1.5 + 1.5,
        phase: Math.random() * Math.PI * 2,
        color: `rgba(240,245,255,${Math.random() * 0.3 + 0.6})`,
        layer: 2,
      });
    }
    starsRef.current = allStars;

    // Ambient dust particles
    const dust: typeof dustRef.current = [];
    for (let i = 0; i < 120; i++) {
      dust.push({
        x: Math.random(), y: Math.random(),
        vx: (Math.random() - 0.5) * 0.00005,
        vy: (Math.random() - 0.5) * 0.00005,
        s: Math.random() * 1.5 + 0.5,
        alpha: Math.random() * 0.12 + 0.03,
      });
    }
    dustRef.current = dust;

    // Lane particles
    const lp: typeof laneParticlesRef.current = [];
    STAR_LANES.forEach((_, idx) => {
      const count = 3 + Math.floor(Math.random() * 3);
      for (let i = 0; i < count; i++) {
        lp.push({ laneIdx: idx, t: Math.random(), speed: Math.random() * 0.003 + 0.001, size: Math.random() + 0.5 });
      }
    });
    laneParticlesRef.current = lp;
  }, []);

  // Canvas rendering - runs once, reads state from refs
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const syncSize = () => {
      const vw = document.documentElement.clientWidth || window.innerWidth;
      const vh = document.documentElement.clientHeight || window.innerHeight;
      if (canvas.width !== vw || canvas.height !== vh) {
        canvas.width = vw;
        canvas.height = vh;
      }
    };
    syncSize();
    const motion = matchMedia("(prefers-reduced-motion: reduce)");

    // Pre-compute nebula positions (stable across frames)
    const nebulae = [
      { cx: 0.2, cy: 0.3, r: 0.45, color: "rgba(45,27,105," },   // deep purple
      { cx: 0.75, cy: 0.65, r: 0.35, color: "rgba(60,160,130," }, // teal
      { cx: 0.5, cy: 0.15, r: 0.3, color: "rgba(50,80,200," },   // blue
      { cx: 0.85, cy: 0.25, r: 0.25, color: "rgba(180,100,30," }, // amber
      { cx: 0.1, cy: 0.75, r: 0.3, color: "rgba(80,40,120," },   // violet
      { cx: 0.55, cy: 0.8, r: 0.35, color: "rgba(30,60,100," },  // deep blue
    ];

    const startTime = performance.now();
    const animate = () => {
      const time = motion.matches ? 0 : (performance.now() - startTime) / 1000;
      const w = canvas.width;
      const h = canvas.height;
      const mx = motion.matches ? 0.5 : mouseRef.current.x;
      const my = motion.matches ? 0.5 : mouseRef.current.y;

      // Read current state from refs (no dependency needed)
      const hoveredSystem = hoveredRef.current;
      const selectedSystem = selectedRef.current;

      // === 1. Background fill ===
      ctx.fillStyle = "#050810";
      ctx.fillRect(0, 0, w, h);

      // === 2. Nebula clouds with parallax ===
      nebulae.forEach((n) => {
        const parallax = 0.15;
        const nx = (n.cx + (mx - 0.5) * parallax) * w;
        const ny = (n.cy + (my - 0.5) * parallax) * h;
        const nr = n.r * Math.max(w, h);
        const grd = ctx.createRadialGradient(nx, ny, 0, nx, ny, nr);
        grd.addColorStop(0, n.color + "0.10)");
        grd.addColorStop(0.4, n.color + "0.06)");
        grd.addColorStop(1, "transparent");
        ctx.fillStyle = grd;
        ctx.fillRect(0, 0, w, h);
      });

      // Dust lanes (subtle bezier streaks)
      ctx.strokeStyle = "rgba(200,220,255,0.015)";
      ctx.lineWidth = 60;
      ctx.beginPath();
      ctx.moveTo(w * 0.0, h * 0.3);
      ctx.quadraticCurveTo(w * 0.4, h * 0.35, w * 1.0, h * 0.25);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(w * 0.1, h * 0.7);
      ctx.quadraticCurveTo(w * 0.6, h * 0.65, w * 0.9, h * 0.8);
      ctx.stroke();

      // === 3. Background star field with parallax ===
      const stars = starsRef.current;
      stars.forEach((star) => {
        const parallaxMul = star.layer === 0 ? 0.15 : star.layer === 1 ? 0.25 : 0.35;
        const sx = (star.x + (mx - 0.5) * parallaxMul) * w;
        const sy = (star.y + (my - 0.5) * parallaxMul) * h;

        // Twinkle
        const twinkle = star.layer === 0
          ? 1 // distant stars don't twinkle
          : star.layer === 1
            ? Math.sin(time * 1.5 + star.phase) * 0.15 + 0.85
            : Math.sin(time * 2.5 + star.phase) * 0.25 + 0.75;

        ctx.globalAlpha = twinkle;
        ctx.fillStyle = star.color;
        ctx.beginPath();
        ctx.arc(sx, sy, star.s, 0, Math.PI * 2);
        ctx.fill();

        // Diffraction spikes on bright foreground stars
        if (star.layer === 2 && star.s > 2) {
          const spikeLen = star.s * 4;
          ctx.strokeStyle = `rgba(240,245,255,${0.15 * twinkle})`;
          ctx.lineWidth = 0.5;
          ctx.beginPath();
          ctx.moveTo(sx - spikeLen, sy);
          ctx.lineTo(sx + spikeLen, sy);
          ctx.moveTo(sx, sy - spikeLen);
          ctx.lineTo(sx, sy + spikeLen);
          ctx.stroke();
        }

        ctx.globalAlpha = 1;
      });

      // === 4. Star lanes (curved, with glow + particle flow) ===
      STAR_LANES.forEach(([fromId, toId]) => {
        const from = SYSTEMS.find((s) => s.id === fromId);
        const to = SYSTEMS.find((s) => s.id === toId);
        if (!from || !to) return;
        const x1 = from.x * w, y1 = from.y * h;
        const x2 = to.x * w, y2 = to.y * h;
        // Bezier control point - offset perpendicular to midpoint
        const midX = (x1 + x2) / 2;
        const midY = (y1 + y2) / 2;
        const dx = x2 - x1, dy = y2 - y1;
        const dist = Math.sqrt(dx * dx + dy * dy);
        const perpX = -dy / dist * dist * 0.08;
        const perpY = dx / dist * dist * 0.08;
        const cpx = midX + perpX;
        const cpy = midY + perpY;

        // Lane glow (wider, softer)
        ctx.strokeStyle = "rgba(120,170,210,0.06)";
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.quadraticCurveTo(cpx, cpy, x2, y2);
        ctx.stroke();

        // Lane line
        ctx.strokeStyle = "rgba(120,170,210,0.2)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.quadraticCurveTo(cpx, cpy, x2, y2);
        ctx.stroke();
      });

      // Lane particle flow
      laneParticlesRef.current.forEach((lp) => {
        if (!motion.matches) lp.t = (lp.t + lp.speed) % 1;
        const lane = STAR_LANES[lp.laneIdx];
        if (!lane) return;
        const from = SYSTEMS.find((s) => s.id === lane[0]);
        const to = SYSTEMS.find((s) => s.id === lane[1]);
        if (!from || !to) return;
        const x1 = from.x * w, y1 = from.y * h;
        const x2 = to.x * w, y2 = to.y * h;
        const dx = x2 - x1, dy = y2 - y1;
        const dist = Math.sqrt(dx * dx + dy * dy);
        const perpX = -dy / dist * dist * 0.08;
        const perpY = dx / dist * dist * 0.08;
        const cpx = (x1 + x2) / 2 + perpX;
        const cpy = (y1 + y2) / 2 + perpY;
        // Quadratic bezier point at t
        const t = lp.t;
        const px = (1 - t) * (1 - t) * x1 + 2 * (1 - t) * t * cpx + t * t * x2;
        const py = (1 - t) * (1 - t) * y1 + 2 * (1 - t) * t * cpy + t * t * y2;
        ctx.fillStyle = `rgba(160,210,255,${0.5 - Math.abs(t - 0.5) * 0.8})`;
        ctx.beginPath();
        ctx.arc(px, py, lp.size, 0, Math.PI * 2);
        ctx.fill();
      });

      // === 5. Star systems (layered glow with additive blending) ===
      ctx.save();
      ctx.globalCompositeOperation = "lighter";

      SYSTEMS.forEach((sys) => {
        const sx = sys.x * w;
        const sy = sys.y * h;
        const isHovered = hoveredSystem?.id === sys.id;
        const isSelected = selectedSystem?.id === sys.id;
        const sz = sys.size;
        const brightMul = (isHovered ? 1.3 : 1) * (isSelected ? 1.4 : 1);

        // Parse hex color to RGB
        const r = parseInt(sys.color.slice(1, 3), 16);
        const g = parseInt(sys.color.slice(3, 5), 16);
        const b = parseInt(sys.color.slice(5, 7), 16);

        // Outer corona
        const corona = ctx.createRadialGradient(sx, sy, 0, sx, sy, sz * 3 * brightMul);
        corona.addColorStop(0, `rgba(${r},${g},${b},${0.15 * brightMul})`);
        corona.addColorStop(0.5, `rgba(${r},${g},${b},${0.05 * brightMul})`);
        corona.addColorStop(1, "transparent");
        ctx.fillStyle = corona;
        ctx.beginPath();
        ctx.arc(sx, sy, sz * 3 * brightMul, 0, Math.PI * 2);
        ctx.fill();

        // Mid glow
        const mid = ctx.createRadialGradient(sx, sy, 0, sx, sy, sz * 1.5 * brightMul);
        mid.addColorStop(0, `rgba(${r},${g},${b},${0.5 * brightMul})`);
        mid.addColorStop(0.6, `rgba(${r},${g},${b},${0.15 * brightMul})`);
        mid.addColorStop(1, "transparent");
        ctx.fillStyle = mid;
        ctx.beginPath();
        ctx.arc(sx, sy, sz * 1.5 * brightMul, 0, Math.PI * 2);
        ctx.fill();

        // Inner white-hot core
        const core = ctx.createRadialGradient(sx, sy, 0, sx, sy, sz * 0.5);
        core.addColorStop(0, `rgba(255,255,255,${0.9 * brightMul})`);
        core.addColorStop(0.4, `rgba(${Math.min(255, r + 80)},${Math.min(255, g + 80)},${Math.min(255, b + 80)},${0.6 * brightMul})`);
        core.addColorStop(1, "transparent");
        ctx.fillStyle = core;
        ctx.beginPath();
        ctx.arc(sx, sy, sz * 0.5, 0, Math.PI * 2);
        ctx.fill();
      });

      ctx.restore(); // back to normal composite

      // === Orbital rings + moons (on top, normal blending) ===
      SYSTEMS.forEach((sys, sysIdx) => {
        const sx = sys.x * w;
        const sy = sys.y * h;
        const isHovered = hoveredSystem?.id === sys.id;
        const isSelected = selectedSystem?.id === sys.id;
        const sz = sys.size;

        // Orbital ring for larger systems
        if (sz >= 14) {
          const ringR = sz * 2.2;
          ctx.strokeStyle = `${sys.color}18`;
          ctx.lineWidth = 0.5;
          ctx.beginPath();
          ctx.ellipse(sx, sy, ringR, ringR * 0.35, 0.3 + sysIdx * 0.5, 0, Math.PI * 2);
          ctx.stroke();

          // Tiny orbiting moon
          const moonAngle = time * 0.5 + sysIdx * 2;
          const moonX = sx + Math.cos(moonAngle) * ringR;
          const moonY = sy + Math.sin(moonAngle) * ringR * 0.35;
          ctx.fillStyle = `${sys.color}60`;
          ctx.beginPath();
          ctx.arc(moonX, moonY, 1.5, 0, Math.PI * 2);
          ctx.fill();
        }

        // Lens flare dots (subtle, along a diagonal)
        if (sz >= 12) {
          const flareAngle = 0.7;
          for (let f = 1; f <= 3; f++) {
            const fd = sz * f * 1.2;
            const fx = sx + Math.cos(flareAngle) * fd;
            const fy = sy + Math.sin(flareAngle) * fd;
            ctx.fillStyle = `${sys.color}${f === 1 ? "20" : "10"}`;
            ctx.beginPath();
            ctx.arc(fx, fy, 2 - f * 0.4, 0, Math.PI * 2);
            ctx.fill();
          }
        }

        // Hover: bright reticle ring
        if (isHovered && !isSelected) {
          ctx.strokeStyle = `rgba(160,220,255,0.4)`;
          ctx.lineWidth = 1;
          ctx.setLineDash([3, 5]);
          ctx.beginPath();
          ctx.arc(sx, sy, sz * 1.8, time * 2, time * 2 + Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);
        }

        // Selected: pulsing ring + targeting brackets
        if (isSelected) {
          // Pulsing expanding ring
          const pulseT = (time * 0.8) % 2;
          const pulseR = sz * 1.5 + pulseT * sz;
          const pulseAlpha = Math.max(0, 0.6 - pulseT * 0.3);
          ctx.strokeStyle = `${sys.color}${Math.floor(pulseAlpha * 255).toString(16).padStart(2, "0")}`;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(sx, sy, pulseR, 0, Math.PI * 2);
          ctx.stroke();

          // Rotating selection arc
          ctx.strokeStyle = `${sys.color}90`;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(sx, sy, sz * 2, time * 1.5, time * 1.5 + Math.PI * 0.8);
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(sx, sy, sz * 2, time * 1.5 + Math.PI, time * 1.5 + Math.PI * 1.8);
          ctx.stroke();

          // Targeting brackets at corners
          const bSz = sz * 2.5;
          const bLen = 6;
          ctx.strokeStyle = `${sys.color}70`;
          ctx.lineWidth = 1;
          [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([dx, dy]) => {
            ctx.beginPath();
            ctx.moveTo(sx + dx * bSz, sy + dy * bSz + dy * -bLen);
            ctx.lineTo(sx + dx * bSz, sy + dy * bSz);
            ctx.lineTo(sx + dx * bSz + dx * -bLen, sy + dy * bSz);
            ctx.stroke();
          });
        }

        // Small screens use the native link labels.
        if (w < 768) return;
        ctx.fillStyle = isHovered || isSelected ? sys.color : "rgba(200,220,255,0.85)";
        ctx.font = `${isHovered || isSelected ? "bold " : ""}10px "JetBrains Mono", monospace`;
        ctx.textAlign = "center";
        ctx.fillText(sys.name, sx, sy + sz * 2.5 + 10);
      });

      // === 6. Ambient dust ===
      dustRef.current.forEach((d) => {
        if (!motion.matches) {
          d.x = (d.x + d.vx + 1) % 1;
          d.y = (d.y + d.vy + 1) % 1;
        }
        const dx = d.x * w;
        const dy = d.y * h;
        ctx.fillStyle = `rgba(140,170,220,${d.alpha})`;
        ctx.beginPath();
        ctx.arc(dx, dy, d.s, 0, Math.PI * 2);
        ctx.fill();
      });

      // === 7. Ship ===
      const ship = shipRef.current;
      if (ship.traveling) {
        ship.progress = motion.matches ? 1 : Math.min(1, ship.progress + 0.008);
        // Ease in-out
        const t = ship.progress < 0.5
          ? 2 * ship.progress * ship.progress
          : 1 - Math.pow(-2 * ship.progress + 2, 2) / 2;
        ship.x = ship.fromX + (ship.targetX - ship.fromX) * t;
        ship.y = ship.fromY + (ship.targetY - ship.fromY) * t;
        // Update angle toward target
        ship.angle = Math.atan2(ship.targetY - ship.fromY, ship.targetX - ship.fromX);
        if (ship.progress >= 1) {
          ship.traveling = false;
          ship.x = ship.targetX;
          ship.y = ship.targetY;
        }
      }

      // Draw ship (small triangular craft)
      const shipX = ship.x * w;
      const shipY = ship.y * h;
      const shipAngle = ship.angle;
      const shipSize = 14;

      ctx.save();
      ctx.translate(shipX, shipY);
      ctx.rotate(shipAngle);

      // Engine glow trail (when traveling)
      if (ship.traveling) {
        const trailGrad = ctx.createLinearGradient(-shipSize * 4, 0, -shipSize, 0);
        trailGrad.addColorStop(0, "transparent");
        trailGrad.addColorStop(1, "rgba(80,200,255,0.4)");
        ctx.strokeStyle = trailGrad;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(-shipSize * 4, 0);
        ctx.lineTo(-shipSize, 0);
        ctx.stroke();

        // Engine flicker
        const flicker = Math.sin(time * 30) * 0.3 + 0.7;
        ctx.fillStyle = `rgba(80,200,255,${0.6 * flicker})`;
        ctx.beginPath();
        ctx.arc(-shipSize * 0.8, 0, 2.5 * flicker, 0, Math.PI * 2);
        ctx.fill();
      }

      // Ship body - sleek triangle
      ctx.fillStyle = "rgba(200,220,255,0.9)";
      ctx.beginPath();
      ctx.moveTo(shipSize, 0);                    // nose
      ctx.lineTo(-shipSize * 0.7, -shipSize * 0.5); // top wing
      ctx.lineTo(-shipSize * 0.4, 0);              // body notch
      ctx.lineTo(-shipSize * 0.7, shipSize * 0.5);  // bottom wing
      ctx.closePath();
      ctx.fill();

      // Cockpit highlight
      ctx.fillStyle = "rgba(80,200,255,0.6)";
      ctx.beginPath();
      ctx.arc(shipSize * 0.2, 0, 1.5, 0, Math.PI * 2);
      ctx.fill();

      // Ship outline glow
      ctx.strokeStyle = "rgba(80,200,255,0.3)";
      ctx.lineWidth = 0.5;
      ctx.beginPath();
      ctx.moveTo(shipSize, 0);
      ctx.lineTo(-shipSize * 0.7, -shipSize * 0.5);
      ctx.lineTo(-shipSize * 0.4, 0);
      ctx.lineTo(-shipSize * 0.7, shipSize * 0.5);
      ctx.closePath();
      ctx.stroke();

      ctx.restore();

      // === 8. Vignette (draw last!) ===
      const diag = Math.sqrt(w * w + h * h) / 2;
      const vig = ctx.createRadialGradient(w / 2, h / 2, diag * 0.3, w / 2, h / 2, diag);
      vig.addColorStop(0, "transparent");
      vig.addColorStop(0.6, "transparent");
      vig.addColorStop(0.85, "rgba(0,0,0,0.35)");
      vig.addColorStop(1, "rgba(0,0,0,0.7)");
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, w, h);

      if (!motion.matches) frameRef.current = requestAnimationFrame(animate);
    };

    let visible = false;
    const sync = () => {
      cancelAnimationFrame(frameRef.current);
      if (visible && !document.hidden && !warpTargetRef.current) {
        syncSize();
        frameRef.current = requestAnimationFrame(animate);
      }
    };
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    });
    observer.observe(canvas);
    repaint.current = sync;
    window.addEventListener("resize", sync);
    document.addEventListener("visibilitychange", sync);
    motion.addEventListener("change", sync);
    return () => {
      repaint.current = null;
      cancelAnimationFrame(frameRef.current);
      observer.disconnect();
      window.removeEventListener("resize", sync);
      document.removeEventListener("visibilitychange", sync);
      motion.removeEventListener("change", sync);
    };
  }, []);

  useEffect(() => {
    hoveredRef.current = hoveredSystem;
    selectedRef.current = selectedSystem;
    warpTargetRef.current = warpTarget;
    repaint.current?.();
    if (!warpTarget) return;
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const skip = () => { if (motion.matches) router.push(warpTarget.href); };
    motion.addEventListener("change", skip);
    return () => motion.removeEventListener("change", skip);
  }, [hoveredSystem, selectedSystem, warpTarget, router]);

  useEffect(() => {
    if (selectedSystem && !warpTarget) engage.current?.focus({ preventScroll: true });
  }, [selectedSystem, warpTarget]);

  useEffect(() => {
    function navigate(e: KeyboardEvent) {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      if (e.key === "Escape") {
        if (warpTarget) { setWarpTarget(null); return; }
        if (selectedSystem) trigger.current?.focus({ preventScroll: true });
        setSelectedSystem(null);
        setHoveredSystem(null);
        return;
      }
      if (warpTarget) return;
      const step = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 :
        e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
      if (!step) return;
      e.preventDefault();
      const links = nav.current?.querySelectorAll("a");
      if (!links) return;
      const index = active ? SYSTEMS.indexOf(active) : Array.from(links).indexOf(document.activeElement as HTMLAnchorElement);
      links[index < 0 ? 0 : (index + step + links.length) % links.length].focus({ preventScroll: true });
    }
    window.addEventListener("keydown", navigate);
    return () => window.removeEventListener("keydown", navigate);
  }, [active, selectedSystem, warpTarget]);

  function select(system: StarSystem | null) {
    if (warpTarget) return;
    setSelectedSystem(system);
    if (!system) return;
    const ship = shipRef.current;
    ship.fromX = ship.x;
    ship.fromY = ship.y;
    ship.targetX = system.x;
    ship.targetY = system.y;
    ship.progress = 0;
    ship.traveling = true;
    ship.angle = Math.atan2(system.y - ship.y, system.x - ship.x);
  }

  function hit(event: React.MouseEvent<HTMLCanvasElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    mouseRef.current = { x: x / rect.width, y: y / rect.height };
    return SYSTEMS.find(sys => Math.hypot(sys.x * rect.width - x, sys.y * rect.height - y) < 35) ?? null;
  }

  const handleWarp = () => {
    if (!selectedSystem || warpTarget) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches || !canvasRef.current?.getContext("2d")) {
      router.push(selectedSystem.href);
    } else {
      setWarpTarget(selectedSystem);
    }
  };

  return (
    <main className="fixed inset-0 bg-[#050510] overflow-hidden select-none" style={{ cursor: hoveredSystem ? "pointer" : "crosshair" }}>
      <canvas
        ref={canvasRef}
        aria-label="Star map. Choose a destination in Systems."
        className="absolute inset-0"
        style={{ width: "100%", height: "100%" }}
        onMouseMove={event => {
          const system = hit(event);
          if (system !== hoveredRef.current) setHoveredSystem(system);
        }}
        onMouseLeave={() => setHoveredSystem(null)}
        onClick={event => {
          trigger.current = null;
          select(hit(event));
        }}
      />

      {/* Top HUD */}
      <div
        className="absolute top-0 left-0 right-0 p-4 pointer-events-none"
      >
        <div className="flex items-start justify-between max-w-6xl mx-auto gap-4">
          <div className="min-w-0">
            <p className="font-mono text-[9px] sm:text-[10px] tracking-[0.2em] text-green-300 uppercase">
              Galactic Navigation
            </p>
            <h1 className="font-mono text-sm sm:text-lg text-green-400 mt-1">
              RAGAN SYSTEMS
            </h1>
          </div>
          <div className="flex gap-3 items-center shrink-0">
            <button type="button" onClick={back}
              className="pointer-events-auto min-h-11 font-mono text-xs text-green-300 hover:underline focus-visible:outline-white">
              [GAME]
            </button>
            <a href="/" className="pointer-events-auto inline-flex focus-visible:outline-white min-h-11 items-center font-mono text-xs text-green-300 hover:underline">
              ← Rob’s profile
            </a>
          </div>
        </div>
      </div>

      <nav ref={nav} aria-label="Systems"
        className="absolute inset-0 pointer-events-none md:inset-auto md:top-20 md:right-4 md:border md:border-green-400/20 md:rounded md:bg-[#050510]/95 md:p-3">
        <p className="hidden md:block font-mono text-[10px] uppercase tracking-widest text-green-300 mb-2">Systems</p>
        {SYSTEMS.map(sys => (
          <a key={sys.id} href={sys.href}
            aria-label={`${sys.name}, ${sys.id}`}
            aria-expanded={selectedSystem === sys}
            className="pointer-events-auto max-md:min-w-11 max-md:justify-center max-md:absolute max-md:-translate-x-1/2 max-md:-translate-y-1/2 flex items-center gap-2 min-h-11 md:min-h-7 font-mono text-[10px] md:text-[11px] text-green-200 hover:underline focus-visible:outline-white"
            style={{ left: `${sys.x * 100}%`, top: `${sys.y * 100}%` }}
            onFocus={() => {
              setSelectedSystem(null);
              setHoveredSystem(sys);
            }}
            onBlur={() => setHoveredSystem(null)}
            onMouseEnter={() => setHoveredSystem(sys)}
            onMouseLeave={() => setHoveredSystem(null)}
            onClick={event => {
              if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
              event.preventDefault();
              trigger.current = event.currentTarget;
              select(sys);
            }}
          >
            <span className="hidden md:block w-2 h-2 rounded-full" style={{ backgroundColor: sys.color }} />
            <span className="max-md:translate-y-9 max-md:bg-[#050510]/85" style={{ color: active === sys ? sys.color : undefined }}>
              {sys.name}
            </span>
          </a>
        ))}
      </nav>

      {/* System Info Panel — HUD */}
      {displayed && (
        <div aria-hidden={!active} className={`absolute left-0 right-0 pointer-events-none ${displayed.y > .65 ? "top-14 md:top-auto md:bottom-0" : "bottom-0"}`}>
          <div ref={panel} className="max-w-3xl mx-auto p-3">
            <div
              className="relative bg-[#050510]/95 backdrop-blur-md overflow-hidden"
              style={{
                border: `1px solid ${displayed.color}30`,
                boxShadow: `0 0 30px ${displayed.color}15, inset 0 0 30px ${displayed.color}08`,
              }}
            >
              {/* Corner accents */}
              {[
                "top-0 left-0 border-t border-l",
                "top-0 right-0 border-t border-r",
                "bottom-0 left-0 border-b border-l",
                "bottom-0 right-0 border-b border-r",
              ].map((pos) => (
                <div
                  key={pos}
                  className={`absolute w-4 h-4 ${pos}`}
                  style={{ borderColor: displayed.color }}
                />
              ))}

              {/* Top scanline bar */}
              <div className="h-[1px] w-full flex">
                {scanColumns.map(i => (
                  <div
                    key={i}
                    className="flex-1 h-full"
                    style={{
                      backgroundColor: displayed.color,
                      opacity: Math.sin(i * 0.4) * 0.3 + 0.2,
                    }}
                  />
                ))}
              </div>

              <div className="p-4 sm:p-5">
                {/* Header row: classification + coordinates */}
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-3">
                    {/* Status indicator */}
                    <div
                      className="w-2 h-2 rounded-full motion-safe:animate-pulse"
                      style={{
                        backgroundColor: displayed.color,
                        boxShadow: `0 0 8px ${displayed.color}`,
                      }}
                    />
                    <p className="font-mono text-[9px] tracking-[0.2em] uppercase"
                      style={{ color: displayed.color }}
                    >
                      {displayed.type}
                    </p>
                  </div>
                  <div className="hidden sm:flex gap-4">
                    <span className="font-mono text-[9px] text-green-300">
                      X:{(displayed.x * 1000).toFixed(0)}
                    </span>
                    <span className="font-mono text-[9px] text-green-300">
                      Y:{(displayed.y * 1000).toFixed(0)}
                    </span>
                    <span className="font-mono text-[9px] text-green-300">
                      R:{(displayed.size * 12.4).toFixed(0)}ly
                    </span>
                  </div>
                </div>

                {/* Main content */}
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 sm:gap-6">
                  <div className="min-w-0">
                    <h2
                      className="font-mono text-2xl sm:text-3xl font-bold tracking-wide"
                      style={{
                        color: displayed.color,
                        textShadow: `0 0 20px ${displayed.color}40`,
                      }}
                    >
                      <SystemName name={displayed.name} />
                    </h2>
                    <p className="font-mono text-xs text-green-300 mt-1.5 tracking-wide">
                      {displayed.description}
                    </p>

                    {/* Route info when selected */}
                    {selectedSystem && (
                      <div className="hidden sm:flex items-center gap-4 mt-3">
                        <div className="flex items-center gap-2">
                          <div className="w-1.5 h-1.5 rounded-full bg-green-400" />
                          <span className="font-mono text-[9px] text-green-300">SOL PRIME</span>
                        </div>
                        <div className="flex-1 max-w-[80px] h-[1px] relative overflow-hidden">
                          <div
                            className="absolute inset-0 motion-safe:animate-[warpRoutePulse_1s_ease-in-out_infinite]"
                            style={{
                              background: `linear-gradient(90deg, #39d353, ${selectedSystem.color})`,
                            }}
                          />
                        </div>
                        <div className="flex items-center gap-2">
                          <div
                            className="w-1.5 h-1.5 rounded-full"
                            style={{ backgroundColor: selectedSystem.color }}
                          />
                          <span className="font-mono text-[9px]"
                            style={{ color: selectedSystem.color }}
                          >
                            {selectedSystem.name}
                          </span>
                        </div>
                        <span className="font-mono text-[9px] text-green-300 ml-2">
                          {(Math.sqrt(
                            (selectedSystem.x - 0.5) ** 2 +
                            (selectedSystem.y - 0.45) ** 2
                          ) * 1000).toFixed(0)}ly
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Engage button */}
                  {selectedSystem && (
                    <div className="shrink-0">
                      <button
                        ref={engage}
                        type="button"
                        onClick={handleWarp}
                        aria-label={`Engage warp to ${selectedSystem.name}, ${selectedSystem.id}`}
                        className="relative group pointer-events-auto cursor-pointer focus-visible:outline-white"
                      >
                        {/* Glow ring behind button */}
                        <div
                          className="absolute -inset-1 rounded-lg opacity-0 group-hover:opacity-100 motion-safe:transition-opacity motion-safe:duration-300 blur-sm"
                          style={{ backgroundColor: `${selectedSystem.color}30` }}
                        />
                        <div
                          className={`relative font-mono text-xs tracking-[0.15em] px-6 py-3 rounded-lg border motion-safe:transition-opacity motion-safe:duration-300 ${
                            warpTarget
                              ? "text-black font-bold"
                              : "hover:bg-opacity-20"
                          }`}
                          style={{
                            borderColor: warpTarget ? selectedSystem.color : `${selectedSystem.color}50`,
                            backgroundColor: warpTarget ? selectedSystem.color : `${selectedSystem.color}10`,
                            color: warpTarget ? "#050510" : selectedSystem.color,
                            boxShadow: warpTarget
                              ? `0 0 30px ${selectedSystem.color}60, 0 0 60px ${selectedSystem.color}30`
                              : `0 0 10px ${selectedSystem.color}10`,
                          }}
                        >
                          {warpTarget ? (
                            <span className="flex items-center gap-2">
                              <span className="inline-block w-1.5 h-1.5 rounded-full bg-[#050510] motion-safe:animate-pulse" />
                              WARPING
                            </span>
                          ) : (
                            "ENGAGE \u00BB"
                          )}
                        </div>
                      </button>
                    </div>
                  )}
                </div>

                {/* Bottom telemetry bar */}
                <div className="mt-4 pt-3 border-t hidden sm:flex items-center justify-between"
                  style={{ borderColor: `${displayed.color}15` }}
                >
                  <div className="flex gap-6">
                    {[
                      { label: "WARP", value: selectedSystem ? "READY" : "IDLE" },
                      { label: "SHIELDS", value: "100%" },
                      { label: "NAV", value: selectedSystem ? "LOCKED" : "SCAN" },
                    ].map((stat) => (
                      <div key={stat.label} className="flex items-center gap-2">
                        <span className="font-mono text-[8px] text-green-300 tracking-wider">
                          {stat.label}
                        </span>
                        <span className="font-mono text-[9px]"
                          style={{
                            color: stat.value === "READY" || stat.value === "LOCKED"
                              ? displayed.color
                              : "rgba(160,240,200,0.85)",
                          }}
                        >
                          {stat.value}
                        </span>
                      </div>
                    ))}
                  </div>
                  {/* Power level bars */}
                  <div className="flex items-center gap-1">
                    {powerLevels.map((height, i) => (
                      <div
                        key={height}
                        className="w-1 rounded-sm motion-safe:transition-opacity motion-safe:duration-300"
                        style={{
                          height,
                          backgroundColor: selectedSystem
                            ? i < 6
                              ? displayed.color
                              : `${displayed.color}30`
                            : i < 3
                              ? "rgba(160,240,200,0.85)"
                              : "rgba(57,211,83,0.1)",
                        }}
                      />
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Warp Drive Animation */}
      {warpTarget && (
        <WarpDrive active color={warpTarget.color} onComplete={() => router.push(warpTarget.href)} />
      )}
    </main>
  );
}
