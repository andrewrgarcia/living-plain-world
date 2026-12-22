#!/usr/bin/env node
// Look at a built thing: a sheet of pictures of it as it stands in the world,
// so whoever built it can see it before it is committed (RULES.md "Look").
//
//   node tools/look.mjs <chunk> <Thing> [--out FILE.png] [--root DIR]
//
// The sheet, left to right, top to bottom (800 × 600 each):
//   1 from its front, near            2 from behind, the opposite corner
//   3 from above, with what is around  4 cut open at 2 m, its doors swung open
//   5 from inside its door, looking in 6 at a visitor's eye height, before it
// 5 and 6 are left out for a thing with no door. The red figure is the
// visitor, 1.85 m tall. The green, white and blue under it are the plain's own
// ground, snow and ice; each thing stands where the viewer sets it.
//
// No browser and no packages: Moxi's glTF export is drawn here, in plain
// Node, with a depth buffer. Colors are the materials' own, lit by one sun;
// no shadows, no glow; the pines are not drawn. Needs MOXI like the gate.

import { execFileSync } from "node:child_process"
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join, resolve } from "node:path"
import { pathToFileURL } from "node:url"
import { deflateSync } from "node:zlib"
import { bounds, readReport, requireMoxi, things } from "./things.mjs"

const args = process.argv.slice(2)
const opt = (n) => { const i = args.indexOf(n); return i >= 0 ? args.splice(i, 2)[1] : null }
const ROOT = resolve(opt("--root") ?? ".")
const OUT = opt("--out")
const [key, target] = args
if (!/^-?\d+_-?\d+$/.test(key ?? "") || !target) { console.error("usage: node tools/look.mjs <chunk> <Thing> [--out FILE.png]"); process.exit(2) }
const MOXI = process.env.MOXI ?? "moxi"
requireMoxi(MOXI)
const T = await import(pathToFileURL(join(ROOT, "lib/terrain.mjs")).href)
const script = join(ROOT, "world/chunks", `${key}.md`)
const [ox, oz] = T.chunkCenter(...key.split("_").map(Number))

// ── where things stand (as the viewer sets them) ───────────────────────

const { things: built } = things(readReport(MOXI, script))
if (!built.has(target)) { console.error(`${key} has no ${target}. It has: ${[...built.keys()].join(", ")}`); process.exit(2) }
const text = readFileSync(script, "utf8")
const hostOf = (n) => text.match(new RegExp(`\\b${n}\\.start\\s+on\\s+(\\w+)\\.adit2?\\b`))?.[1]
const lift = new Map()
for (const [name, parts] of built) {
  const b = bounds(built.get(hostOf(name)) ?? parts)
  lift.set(name, T.footprintRange(b.x0 + ox, b.z0 + oz, b.x1 + ox, b.z1 + oz).hi + 0.05)
}
const B = bounds(built.get(target)), Y = lift.get(target)
const mid = [(B.x0 + B.x1) / 2, (B.z0 + B.z1) / 2]
const wide = Math.max(B.x1 - B.x0, B.z1 - B.z0), tall = Math.max(B.y1, 0.3)
const size = Math.max(wide, tall, 0.8)

// ── Moxi's glTF → triangles, in the chunk's coordinates ────────────────

const mul = (a, b) => { const o = new Array(16).fill(0); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) o[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k]; return o }
const trs = ({ translation: t = [0, 0, 0], rotation: q = [0, 0, 0, 1], scale: s = [1, 1, 1] }) => {
  const [x, y, z, w] = q
  return [
    (1 - 2 * (y * y + z * z)) * s[0], 2 * (x * y + z * w) * s[0], 2 * (x * z - y * w) * s[0], 0,
    2 * (x * y - z * w) * s[1], (1 - 2 * (x * x + z * z)) * s[1], 2 * (y * z + x * w) * s[1], 0,
    2 * (x * z + y * w) * s[2], 2 * (y * z - x * w) * s[2], (1 - 2 * (x * x + y * y)) * s[2], 0,
    t[0], t[1], t[2], 1]
}
/** a turn about the world's upright through a node's own origin (how the viewer swings a door) */
const swing = (m, a) => { const c = Math.cos(a), s = Math.sin(a), [x, , z] = [m[12], m[13], m[14]]; return mul([c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, x - c * x - s * z, 0, z + s * x - c * z, 1], m) }

const dir = mkdtempSync(join(tmpdir(), "look-"))
let glb
try { execFileSync(MOXI, ["gltf", script, "-o", dir], { stdio: ["ignore", "ignore", "pipe"] }); glb = readFileSync(join(dir, readdirSync(dir).find((f) => f.endsWith(".glb")))) }
finally { rmSync(dir, { recursive: true, force: true }) }
const jl = glb.readUInt32LE(12), G = JSON.parse(glb.toString("utf8", 20, 20 + jl)), bin = 28 + jl
const read = (i) => {
  const a = G.accessors[i], v = G.bufferViews[a.bufferView], n = a.count * (a.type === "VEC3" ? 3 : 1)
  const K = { 5126: Float32Array, 5125: Uint32Array, 5123: Uint16Array }[a.componentType]
  const at = glb.byteOffset + bin + (v.byteOffset ?? 0) + (a.byteOffset ?? 0)
  return new K(glb.buffer.slice(at, at + n * K.BYTES_PER_ELEMENT))
}

const NEAR = size * 2.5 + 14
/** every drawn part: { thing, pos (3 floats a corner), rgb, id }; `open` swings the target's doors */
function gather(open) {
  const out = []
  let id = 1
  const walk = (i, m) => {
    const n = G.nodes[i], part = n.extras?.moxi?.part ?? n.name ?? "", thing = part.split(".")[0]
    let w = mul(m, trs(n))
    const lim = n.extras?.moxi?.joint?.limits?.twist
    if (open && lim && thing === target && /Door$/.test(part)) w = swing(w, ((Math.abs(lim[0]) > Math.abs(lim[1]) ? lim[0] : lim[1]) * 0.75 * Math.PI) / 180)
    const b = built.get(thing) && bounds(built.get(thing))
    const close = b && Math.hypot(Math.max(b.x0 - mid[0], mid[0] - b.x1, 0), Math.max(b.z0 - mid[1], mid[1] - b.z1, 0)) < NEAR
    // what is dug, and a well's deep shaft, only when it is the thing looked at
    const deep = thing !== target && (hostOf(thing) || /Shaft$/.test(part))
    if (n.mesh != null && close && !deep) for (const p of G.meshes[n.mesh].primitives) {
      const mat = G.materials?.[p.material]?.pbrMetallicRoughness?.baseColorFactor ?? [0.5, 0.5, 0.5, 1]
      if (mat[3] < 0.05) continue
      const src = read(p.attributes.POSITION), idx = p.indices != null ? read(p.indices) : null
      const cnt = idx ? idx.length : src.length / 3, pos = new Float32Array(cnt * 3), y = lift.get(thing)
      for (let k = 0; k < cnt; k++) {
        const j = (idx ? idx[k] : k) * 3, a = src[j], c = src[j + 1], d = src[j + 2]
        pos[k * 3] = w[0] * a + w[4] * c + w[8] * d + w[12]
        pos[k * 3 + 1] = w[1] * a + w[5] * c + w[9] * d + w[13] + y
        pos[k * 3 + 2] = w[2] * a + w[6] * c + w[10] * d + w[14]
      }
      out.push({ thing, pos, rgb: mat, id: id++ })
    }
    for (const c of n.children ?? []) walk(c, w)
  }
  for (const r of G.scenes[G.scene ?? 0].nodes) walk(r, [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1])
  return out
}

/** the plain's ground around the thing, half a meter a square */
function ground() {
  const kinds = { grass: [0.13, 0.22, 0.07], snow: [0.75, 0.78, 0.82], ice: [0.35, 0.5, 0.6] }, pos = { grass: [], snow: [], ice: [] }
  const R = Math.ceil(NEAR + 10), s = 0.5, h = (x, z) => T.height(x + ox, z + oz)
  for (let x = mid[0] - R; x < mid[0] + R; x += s) for (let z = mid[1] - R; z < mid[1] + R; z += s) {
    const a = [x, h(x, z), z], b = [x + s, h(x + s, z), z], c = [x + s, h(x + s, z + s), z + s], d = [x, h(x, z + s), z + s]
    const k = T.onIce(x + ox, z + oz) ? "ice" : typeof T.snow === "function" && T.snow(x + ox, z + oz) > 0.5 ? "snow" : "grass"
    pos[k].push(...a, ...d, ...c, ...a, ...c, ...b)
  }
  return Object.entries(pos).map(([k, p]) => ({ thing: "", pos: new Float32Array(p), rgb: kinds[k], id: 0 }))
}

/** the visitor, 1.85 m: a red pill standing at (x, z), its feet at y */
function visitor(x, z, y) {
  const pos = [], N = 14, r = 0.36, ring = [[0, 0], [0.12, 0.7], [0.36, 1], [1.49, 1], [1.73, 0.7], [1.85, 0]]
  for (let i = 0; i < N; i++) for (let j = 0; j + 1 < ring.length; j++) {
    const p = (n, [h, w]) => { const a = (n / N) * Math.PI * 2; return [x + Math.cos(a) * r * w, y + h, z + Math.sin(a) * r * w] }
    const a = p(i, ring[j]), b = p(i + 1, ring[j]), c = p(i + 1, ring[j + 1]), d = p(i, ring[j + 1])
    pos.push(...a, ...b, ...c, ...a, ...c, ...d)
  }
  return { thing: "visitor", pos: new Float32Array(pos), rgb: [0.6, 0.03, 0.05], id: 99999 }
}

// ── drawing: one sun, a depth buffer, a dark line between parts ────────

const W = 800, H = 600, SS = 2, w = W * SS, h = H * SS
const SUN = [0.45, 0.8, 0.4].map((v) => v / Math.hypot(0.45, 0.8, 0.4))

function draw(parts, eye, at, fov, cut = Infinity) {
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
  const unit = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l) }
  const f = unit(sub(at, eye)), r = unit(cross(f, Math.abs(f[1]) > 0.999 ? [0, 0, -1] : [0, 1, 0])), u = cross(r, f)
  const foc = h / 2 / Math.tan((fov * Math.PI) / 360), near = 0.05
  const col = new Float32Array(w * h * 3), dep = new Float32Array(w * h), ids = new Int32Array(w * h).fill(-1)
  for (let i = 0; i < w * h; i++) { const t = Math.floor(i / w) / h; col[i * 3] = 0.42 + 0.2 * t; col[i * 3 + 1] = 0.55 + 0.15 * t; col[i * 3 + 2] = 0.72 }
  const v = new Float64Array(9), poly = new Float64Array(12)
  for (const p of parts) {
    const P = p.pos, [cr, cg, cb] = p.rgb, clip = p.thing === target ? cut : Infinity
    for (let i = 0; i < P.length; i += 9) {
      // cut open: leave out the target's triangles above the cut
      if (P[i + 1] > clip || P[i + 4] > clip || P[i + 7] > clip) { if ((P[i + 1] + P[i + 4] + P[i + 7]) / 3 > clip) continue }
      let behind = 0
      for (let k = 0; k < 3; k++) {
        const x = P[i + k * 3] - eye[0], y = P[i + k * 3 + 1] - eye[1], z = P[i + k * 3 + 2] - eye[2]
        v[k * 3] = x * r[0] + y * r[1] + z * r[2]; v[k * 3 + 1] = x * u[0] + y * u[1] + z * u[2]
        if ((v[k * 3 + 2] = x * f[0] + y * f[1] + z * f[2]) < near) behind++
      }
      if (behind === 3) continue
      // clip against the near plane (a wall the eye stands beside)
      let n = 0
      for (let k = 0; k < 3; k++) {
        const a = k * 3, b = ((k + 1) % 3) * 3, za = v[a + 2], zb = v[b + 2]
        if (za >= near) { poly[n++] = v[a]; poly[n++] = v[a + 1]; poly[n++] = za }
        if (za >= near !== zb >= near) { const t = (near - za) / (zb - za); poly[n++] = v[a] + t * (v[b] - v[a]); poly[n++] = v[a + 1] + t * (v[b + 1] - v[a + 1]); poly[n++] = near }
      }
      const e1x = P[i + 3] - P[i], e1y = P[i + 4] - P[i + 1], e1z = P[i + 5] - P[i + 2], e2x = P[i + 6] - P[i], e2y = P[i + 7] - P[i + 1], e2z = P[i + 8] - P[i + 2]
      let nx = e1y * e2z - e1z * e2y, ny = e1z * e2x - e1x * e2z, nz = e1x * e2y - e1y * e2x
      const nl = Math.hypot(nx, ny, nz); if (nl < 1e-12) continue
      // light the side that is seen
      const side = nx * (eye[0] - P[i]) + ny * (eye[1] - P[i + 1]) + nz * (eye[2] - P[i + 2]) < 0 ? -1 / nl : 1 / nl
      nx *= side; ny *= side; nz *= side
      const lit = 0.45 + 0.2 * ny + 0.75 * Math.max(0, nx * SUN[0] + ny * SUN[1] + nz * SUN[2])
      for (let k = 6; k < n; k += 3) {
        const za = 1 / poly[2], zb = 1 / poly[k - 1], zc = 1 / poly[k + 2]
        const ax = w / 2 + poly[0] * foc * za, ay = h / 2 - poly[1] * foc * za, bx = w / 2 + poly[k - 3] * foc * zb, by = h / 2 - poly[k - 2] * foc * zb, cx = w / 2 + poly[k] * foc * zc, cy = h / 2 - poly[k + 1] * foc * zc
        const area = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax); if (!area) continue
        const x0 = Math.max(0, Math.ceil(Math.min(ax, bx, cx) - 0.5)), x1 = Math.min(w - 1, Math.floor(Math.max(ax, bx, cx) - 0.5)), y0 = Math.max(0, Math.ceil(Math.min(ay, by, cy) - 0.5)), y1 = Math.min(h - 1, Math.floor(Math.max(ay, by, cy) - 0.5))
        for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
          const px = x + 0.5, py = y + 0.5
          const wb = ((px - ax) * (cy - ay) - (py - ay) * (cx - ax)) / area, wc = ((bx - ax) * (py - ay) - (by - ay) * (px - ax)) / area, wa = 1 - wb - wc
          if (wa < 0 || wb < 0 || wc < 0) continue
          const d = wa * za + wb * zb + wc * zc, o = y * w + x
          if (d <= dep[o]) continue
          dep[o] = d; ids[o] = p.id; col[o * 3] = cr * lit; col[o * 3 + 1] = cg * lit; col[o * 3 + 2] = cb * lit
        }
      }
    }
  }
  const px = Buffer.alloc(W * H * 3)
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let s = [0, 0, 0]
    for (let j = 0; j < SS; j++) for (let i = 0; i < SS; i++) {
      const o = (y * SS + j) * w + x * SS + i, edge = (x < W - 1 && ids[o] !== ids[o + 1]) || (y < H - 1 && ids[o] !== ids[o + w]) ? 0.45 : 1
      for (let c = 0; c < 3; c++) s[c] += col[o * 3 + c] * edge
    }
    for (let c = 0; c < 3; c++) px[(y * W + x) * 3 + c] = Math.min(255, 255 * Math.pow(s[c] / SS / SS, 1 / 2.2))
  }
  return px
}

function png(px, W, H) {
  const crcT = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0 })
  const chunk = (t, d) => { const b = Buffer.concat([Buffer.from(t), d]); let c = ~0; for (const v of b) c = crcT[(c ^ v) & 255] ^ (c >>> 8); const o = Buffer.alloc(b.length + 8); o.writeUInt32BE(d.length); b.copy(o, 4); o.writeUInt32BE(~c >>> 0, b.length + 4); return o }
  const raw = Buffer.alloc((W * 3 + 1) * H)
  for (let y = 0; y < H; y++) px.copy(raw, y * (W * 3 + 1) + 1, y * W * 3, (y + 1) * W * 3)
  const head = Buffer.alloc(13); head.writeUInt32BE(W); head.writeUInt32BE(H, 4); head[8] = 8; head[9] = 2
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", head), chunk("IDAT", deflateSync(raw)), chunk("IEND", Buffer.alloc(0))])
}

// ── the views ──────────────────────────────────────────────────────────

const door = built.get(target).find((p) => /Door$/.test(p.name))
// the front: the side its door is on, else the way its `facing` turns it (south if unsaid)
let front = { north: [0, -1], south: [0, 1], east: [1, 0], west: [-1, 0] }[text.match(new RegExp(`\\b${target}\\.floor\\s+on[^\\n]*facing\\s*=\\s*(\\w+)`))?.[1]] ?? [0, 1]
if (door) {
  const dx = (door.center[0] - mid[0]) / (B.x1 - B.x0), dz = (door.center[2] - mid[1]) / (B.z1 - B.z0)
  front = Math.abs(dx) > Math.abs(dz) ? [Math.sign(dx), 0] : [0, Math.sign(dz)]
}
const right = [-front[1], front[0]]
const from = (f, r, up) => [mid[0] + front[0] * f + right[0] * r, Y + up, mid[1] + front[1] * f + right[1] * r]
// (a tunnel is drawn without the ground it is dug in)
const over = (e) => { if (hostOf(target)) return e; e[1] = Math.max(e[1], T.height(e[0] + ox, e[2] + oz) + 0.6); return e }
const half = Math.abs(front[0]) ? (B.x1 - B.x0) / 2 : (B.z1 - B.z0) / 2

// the other things as boxes, for what stands in the way
const others = [...built].filter(([n]) => n !== target && !hostOf(n)).map(([name, p]) => { const b = bounds(p), y = lift.get(name); return { name, lo: [b.x0, y, b.z0], hi: [b.x1, y + b.y1, b.z1] } })
/** the things between an eye and the target (or around the eye) */
function between(eye, at) {
  const w = size * 0.35, ends = [at, [at[0] + right[0] * w, at[1], at[2] + right[1] * w], [at[0] - right[0] * w, at[1], at[2] - right[1] * w]]
  return others.filter(({ lo, hi }) => ends.some((at) => {
    let t0 = 0, t1 = 0.95
    for (let k = 0; k < 3; k++) {
      const d = at[k] - eye[k], a = (lo[k] - 0.3 - eye[k]) / (d || 1e-9), b = (hi[k] + 0.3 - eye[k]) / (d || 1e-9)
      t0 = Math.max(t0, Math.min(a, b)); t1 = Math.min(t1, Math.max(a, b))
    }
    return t0 < t1
  })).map((o) => o.name)
}
/** the first of these eyes nothing stands before; else the one least blocked */
const clearest = (eyes, at) => eyes.map((e) => [between(e, at).length, e]).sort((a, b) => a[0] - b[0])[0][1]
const free = (p) => !others.some(({ lo, hi }) => p[0] > lo[0] - 0.4 && p[0] < hi[0] + 0.4 && p[2] > lo[2] - 0.4 && p[2] < hi[2] + 0.4)
const stand = [1, -1].flatMap((k) => [from(half + 0.9, k * (size * 0.35 + 0.4), 0), from(-half - 0.9, k * (size * 0.35 + 0.4), 0)])
const st = stand.find(free) ?? stand[0], who = visitor(st[0], st[2], T.height(st[0] + ox, st[2] + oz))
const land = hostOf(target) ? [] : ground(), shut = [...land, ...gather(false), who], open = [...land, ...gather(true), who]
const c = [mid[0], Y + Math.min(tall, 40) * 0.42, mid[1]], far = size * 1.25 + 1.6

const views = [
  ["its front", shut, clearest([0.6, -0.6, 0.15].map((k) => over(from(far, far * k, tall * 0.55 + 0.9))), c), c, 45],
  ["behind", shut, clearest([-0.6, 0.6, 0.15].map((k) => over(from(-far, far * k, tall * 0.55 + 0.9))), c), c, 45],
  ["from above, with what is around", shut, from(size + 9, 0.01, size + 13), [mid[0], Y, mid[1]], 55],
  ["cut open at 2 m, doors open", open, from(size * 0.45, 0.01, size * 1.15 + 2.6), [mid[0], Y + 0.3, mid[1]], 48, Y + 2],
]
if (door) {
  // just inside the doorway, at the visitor's eyes
  const k = 0.45, e = [door.center[0] - front[0] * k, Y + 1.65, door.center[2] - front[1] * k]
  views.push(["inside, from the door", shut, e, [mid[0] - front[0] * half * 0.6, Y + 0.9, mid[1] - front[1] * half * 0.6], 85])
  views.push(["a visitor's eyes, before it", shut, over(from(half + size * 0.9 + 2, -size * 0.2, 1.65)), [mid[0], Y + 1.5, mid[1]], 60])
}
const cols = 2, rows = Math.ceil(views.length / cols), sheet = Buffer.alloc(W * cols * H * rows * 3)
views.forEach(([, parts, eye, at, fov, cut], i) => {
  // a thing that still stands in the way is left out of that picture
  const hide = i < 2 || i === 5 ? between(eye, at) : []
  const px = draw(hide.length ? parts.filter((p) => !hide.includes(p.thing)) : parts, eye, at, fov, cut), X = (i % cols) * W, y0 = Math.floor(i / cols) * H
  for (let y = 0; y < H; y++) px.copy(sheet, ((y0 + y) * W * cols + X) * 3, y * W * 3, (y + 1) * W * 3)
})
const file = resolve(OUT ?? join(tmpdir(), `look-${key}-${target}.png`))
writeFileSync(file, png(sheet, W * cols, H * rows))
console.log(`${file}\n${views.map(([n], i) => `${i + 1} ${n}`).join(" · ")}`)
