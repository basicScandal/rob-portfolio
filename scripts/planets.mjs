// Original First Light sprites. Run with node scripts/planets.mjs.
// Each output pixel samples a sphere and, for two planets, an inclined annulus.
import { mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const out = fileURLToPath(new URL("../public/first-light/", import.meta.url));
await mkdir(out, { recursive: true });

const size = 200;
const radius = 60;
const { abs, cos, floor, hypot, max, min, sin, sqrt, exp, pow } = Math;
const clamp = t => max(0, min(1, t));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = t => t * t * (3 - 2 * t);
const mix = (a, b, t) => a.map((c, i) => lerp(c, b[i], clamp(t)));
const fract = x => x - floor(x);
const ramp = str => str.split(" ").map(h => [0, 2, 4].map(i => Number.parseInt(h.slice(i, i + 2), 16)));
const dither = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

// Fixed lattice and thresholds keep each sprite repeatable across builds.
function hash(x, y, z) {
  let n = Math.imul(x, 131071) ^ Math.imul(y, 5030291) ^ Math.imul(z, 1762289);
  n = Math.imul(n ^ (n >>> 16), 0x7feb352d);
  n = Math.imul(n ^ (n >>> 15), 0x846ca68b);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

function noise(x, y, z) {
  const i = floor(x), j = floor(y), k = floor(z);
  const a = smooth(fract(x)), b = smooth(fract(y));
  const slice = l => lerp(
    lerp(hash(i, j, l), hash(i + 1, j, l), a),
    lerp(hash(i, j + 1, l), hash(i + 1, j + 1, l), a), b
  );
  return lerp(slice(k), slice(k + 1), smooth(fract(z)));
}

function field(x, y, z, f) {
  let t = 0;
  for (let i = 0; i < 4; i++) {
    t += (noise(x * f + 5 * i, y * f + 13 * i, z * f) - .5) / (1 << i);
    f *= 2.13;
  }
  return t;
}

// Distance to the boundary between ice floes or volcanic plates.
function rifts(x, y) {
  const i = floor(x), j = floor(y);
  let first = 10, second = 10;
  for (let u = i - 1; u <= i + 1; u++) {
    for (let v = j - 1; v <= j + 1; v++) {
      const d = hypot(x - u - hash(u, v, 6), y - v - hash(u, v, 9));
      if (d < first) { second = first; first = d; }
      else if (d < second) second = d;
    }
  }
  return second - first;
}

const worlds = {
  home: ["061421 093346 095966 008984 0ead8c 37cf98 7bf5bf c9ffe3", -.21],
  about: ["051628 08314b 0c536f 088398 18b7be 5fe0dc 9dfcf0 ebfff4", -.48, .24],
  projects: ["170d22 32182b 56232c 8e3d2e c16335 e69a45 ffc568 fff6b5", .35],
  hackathons: ["130f30 2a1c53 49317e 7042ad 985ed9 b684fa e2b6ff fff1ff", .36, .27],
  talks: ["091338 0d2465 0b3c97 1761d7 238eee 41c7ff a3eaff f1fdff", -.34],
  writing: ["1b1128 411d35 742d37 ad4736 d7673d eb9359 ffc17a ffe8bb", .68],
  contact: ["170e24 351330 601832 96213d d73549 f05359 ff9093 ffd6bb", -.32],
};

const leaves = ramp("051e29 073636 085440 178445 50b849 9ad956 d6f68b f3ffc5");
const clouds = ramp("0b1c39 174065 2c6e89 5299af 8fcdda bce9ee e8fcff ffffff");
const lava = ramp("871824 e9401d ff7e1b ffc333 fff795 fffff2");
const neon = ramp("7f0629 e11c39 ff3142 ff7565 ffd09d fffff4");

function surface(id, p, u, v, z, light, threshold) {
  const shade = (t, colors = p) => colors[floor(clamp(t) * (colors.length - 1) + threshold)];
  const base = .18 + .68 * light;
  const a = field(u, v, z, 2.8);
  const b = field(u + .22 * a, v, z, 8);
  const grain = field(u, v, z, 28);
  const lat = v + .18 * z;

  if (id === "home" || id === "talks") {
    const island = a + b * .43 + grain * .22;
    const green = id === "home";
    const sea = base * .74 + .19 * island + .12 * b;
    let terrain = shade(sea);
    if (green && island > .025) terrain = shade(sea + .28);
    if (green && island > .075) terrain = shade(base - .16 * island + .34 * grain, leaves);
    if (!green && abs(lat) > .76 + b * .2) terrain = shade(base + grain * .18, clouds);
    // Spiral bands around a clear eye on the ocean world.
    const dx = u + .14, dy = (v + .26) * 1.48;
    const dist = hypot(dx, dy);
    const turn = green ? .4 * a : 6.2 * exp(-dist * 2);
    const wind = field(dx * cos(turn) - dy * sin(turn),
      (dy * cos(turn) + dx * sin(turn)) * 2.8 + a * .34, z, green ? 4 : 3.2);
    const weather = wind + (green ? 0 : .24 * sin(17 * dist - 2 * Math.atan2(dy, dx)) * exp(-dist)) + grain * .2;
    if (weather > (green ? .24 : .14) && (green || dist > .06)) {
      terrain = mix(terrain, shade(base + .16 * light + .14 * weather, clouds), weather > .33 ? .94 : .55);
    }
    return terrain;
  }

  if (id === "about") {
    const edge = rifts(4.1 * (u + .2 * z) + b * .4, 4.7 * lat + a * .38);
    const ice = a + .55 * b + .32 * grain + abs(lat) * .72 - .3;
    const ridge = field(u * 2, v + b * .04, z, 15);
    const glacier = ice > 0 ? .15 + .21 * ridge : -.23 + .16 * a;
    const crack = edge < .055 ? -.2 : edge < .11 ? .18 : 0;
    return shade(base + (.26 + light * .68) * (glacier + crack + .15 * grain) + (edge < .02 ? .12 : 0));
  }

  if (id === "projects") {
    const edge = rifts((u + z * .14) * 3 + a * .5 + grain * .15, lat * 2.9 + .5 * b);
    const vein = max(.13 - edge + .15 * grain, a * .53 + b * .4 - .23);
    const metal = abs(lat + .12);
    if (metal < .08 || abs(lat - .46) < .034) {
      const shaft = fract(Math.atan2(u, z) * 5);
      if (shaft < .48 && metal < .026) return lava[4];
      return shade(base * (metal > .06 ? .87 : .33) + .18 * floor(shaft * 4) / 4);
    }
    if (vein > 0) return shade(.1 + vein * 3.5 + .1 * b, lava);
    return shade(base * .65 + grain * .18 + .24 * exp(vein * 12));
  }

  if (id === "hackathons") {
    const x = u + .22, y = (lat + .12) * 2;
    const d = hypot(x, y);
    const belt = lat + a * .044 + b * .03 + .022 * grain;
    const streak = field(u * .3, belt, z * .24, 16);
    const clouds = .14 * sin(belt * 19) + .09 * sin(belt * 45) + streak * .34;
    let color = shade(base + clouds * (.4 + light));
    if (d < .36 + b * .08) {
      const eye = d * 39 + a * 2 + Math.atan2(y, x);
      color = shade(base + .23 * sin(eye) + grain * .14);
      color = mix(color, [255, 134, 193], (.3 + .26 * cos(eye)) * light);
    }
    return color;
  }

  if (id === "writing") {
    const ridge = field(u * 2, v + a * .2, z, 5);
    const layers = (u + z * .25 + a * .55 + ridge * .18) * 34;
    const dune = .12 * sin(layers) + .075 * sin(2 * layers) + .2 * grain;
    const ravine = abs(v + .16 + a * .48 + .13 * b);
    return shade(base + (light + .3) * (dune - .28 * exp(-ravine * 16) + .09 * b));
  }

  // An artificial shell with glowing seams and illuminated radial docking bays.
  const lon = Math.atan2(u, z);
  const row = Math.asin(v) * 5;
  const col = lon * 3.4 + hash(floor(row), 1, 2);
  const tile = hash(floor(row), floor(col), 99);
  const rail = abs(row + .7);
  const panel = .06 + base * .6 + .3 * (tile - .5);
  if (rail < .18 || abs(row - 2.14) < .07) return shade(.45 + .34 * cos(lon * 11), neon);
  if (rail < .42) return fract(col * 3) > .38 ? shade(panel * .48) : neon[2];
  if (fract(row) < .09 || fract(col) < .07) return p[0];
  if (fract(row) < .18) return shade(panel + .12 * light);
  if (tile > .59 && fract(col) < .25 && fract(row * 3) < .38) return neon[3];
  return shade(panel + .05 * grain);
}

// The sphere and the front and back arcs of the ring share one depth test.
function render(id, [colors, tilt, flatten]) {
  const p = ramp(colors);
  const data = Buffer.alloc(size * size * 4);
  for (let row = 0; row < size; row++) {
    for (let col = 0; col < size; col++) {
      const x = (col + .5 - size / 2) / radius;
      const y = (row + .5 - size / 2) / radius;
      const r = hypot(x, y);
      const u = x * cos(tilt) + y * sin(tilt);
      const v = y * cos(tilt) - x * sin(tilt);
      const threshold = .19 + dither[(row % 4) * 4 + col % 4] * .041;
      const sun = -.69 * x - .63 * y;
      let color, alpha = 1;

      if (r < 1) {
        const z = sqrt(1 - r * r);
        const light = clamp((sun + z * .4 + .12) * .95);
        color = surface(id, p, u, v, z, light, threshold);
        if (flatten && abs(v - z * flatten - .06) < .059) color = mix(p[0], color, .56);
        const rim = pow(1 - z, 3.1);
        color = mix(color, p[5], rim * .78);
        if (r > .955 + threshold * .026) color = p[sun > .12 ? 7 : sun > -.38 ? 5 : 3];
        if (r > .915 && sun > .35) color = mix(color, p[7], rim * .9);
      } else if (r < 1.13) {
        alpha = floor(12 * exp((1 - r) * 23) * (.25 + clamp(sun)) + threshold) / 20;
        color = p[5];
      }

      if (flatten && (v > 0 || r >= 1)) {
        const ring = hypot(u, v / flatten);
        const dust = hash(row, col, 12);
        const band = ring + (dust - .5) * .014;
        if (band > 1.15 && band < 1.72 && !(band > 1.46 && band < 1.52)) {
          const light = u > .4 && v < .12 ? .36 : 1;
          const stripe = band < 1.25 ? .34 : band < 1.32 ? .51 : band < 1.42 ? .93 :
            band < 1.46 ? .59 : band < 1.61 ? .72 : band < 1.67 ? .42 : .82;
          color = p[floor(clamp(light * stripe + .23 * (dust - .5)) * 7 + threshold)];
          alpha = 1;
        }
      }

      if (color && alpha) {
        const i = (row * size + col) * 4;
        data.set(color.map(c => Math.round(c)), i);
        data[i + 3] = Math.round(alpha * 255);
      }
    }
  }
  return sharp(data, { raw: { width: size, height: size, channels: 4 } })
    .png({ compressionLevel: 9 }).toFile(`${out}/${id}.png`);
}

for (const [id, spec] of Object.entries(worlds)) await render(id, spec);
