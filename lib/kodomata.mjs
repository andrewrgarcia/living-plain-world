// The Kodomata world's nature — the alien world the Kodomata's ship flies to
// from the plain (world/kodomata/README.md). Like lib/terrain.mjs for the
// plain, this is the one place that says where its ground is and where its
// mountains and its trees stand; the viewer draws from it, and the gate will
// judge from it once the engine builds there.
//
// FROZEN: the ground, the range and the trees. A change to them is a new
// KODOMATA_VERSION, made by The Architect. The places at the end (the spots
// kept clear, the Monolith) are not its nature: The Architect places them,
// like the plain's lib/places.mjs.
//
// The world's own coordinates: meters, the ship's pad at (0, 0), +x east,
// +z south, y up (as on the plain, but a world of its own: nothing here is
// near anything there).
//
// Its nature, as Moxi scripts in world/kodomata/: the range
// (mountains.md, from the components in lib/rock.md), the grove (canopy.md),
// the lone tree (tree.md), the gas giant's rings (planet.md) and the
// creature (kodomata.md).

export const KODOMATA_VERSION = 1

/** where the ship sets down */
export const PAD = [0, 0]
/** the pad is flat this far out, and the dunes are whole from here (meters from the pad) */
const FLAT = 22, DUNES = 60

/** the ground: a square this wide (meters) around the pad, in cells this big */
export const GROUND = { size: 4800, cell: 12 }
const N = GROUND.size / GROUND.cell

const smooth = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

/** the smooth field the ground is sampled from: low dunes, a flat pad for the ship, hills at the rim */
export function fieldHeight(x, z) {
  const dx = x - PAD[0], dz = z - PAD[1]
  const r = Math.hypot(dx, dz)
  const dunes =
    2.4 * Math.sin(x * 0.021 + 1.3) * Math.sin(z * 0.017 - 0.4) +
    1.2 * Math.sin((x * 0.6 + z) * 0.045) +
    0.35 * Math.sin(x * 0.13) * Math.sin(z * 0.11)
  // far out the dunes swell into low hills, the edge of what is drawn
  const hills = 40 * smooth(1900, 2400, r) * (0.7 + 0.3 * Math.sin(Math.atan2(dz, dx) * 7 + r * 0.01))
  return dunes * smooth(FLAT, DUNES, r) + hills
}

/** the field at the grid's vertices, row by row (x across, z down), filled on first use */
let grid = null
export function groundGrid() {
  if (grid) return grid
  grid = new Float32Array((N + 1) * (N + 1))
  for (let j = 0; j <= N; j++)
    for (let i = 0; i <= N; i++)
      grid[j * (N + 1) + i] = fieldHeight(PAD[0] - GROUND.size / 2 + i * GROUND.cell, PAD[1] - GROUND.size / 2 + j * GROUND.cell)
  return grid
}

/** the ground's height at (x, z): the drawn triangle under that point, not the field (between the
 *  grid's vertices the two differ, and feet would sink or float). Each cell is two triangles split
 *  from its (i+1, j) corner to its (i, j+1) corner. */
export function groundHeight(x, z) {
  const g = groundGrid()
  const u = (x - PAD[0] + GROUND.size / 2) / GROUND.cell, v = (z - PAD[1] + GROUND.size / 2) / GROUND.cell
  const i = Math.min(N - 1, Math.max(0, Math.floor(u))), j = Math.min(N - 1, Math.max(0, Math.floor(v)))
  const fx = Math.min(1, Math.max(0, u - i)), fz = Math.min(1, Math.max(0, v - j))
  const h00 = g[j * (N + 1) + i], h10 = g[j * (N + 1) + i + 1], h01 = g[(j + 1) * (N + 1) + i], h11 = g[(j + 1) * (N + 1) + i + 1]
  return fx + fz <= 1
    ? h00 + fx * (h10 - h00) + fz * (h01 - h00)
    : h11 + (1 - fx) * (h01 - h11) + (1 - fz) * (h10 - h11)
}

// ── the range (world/kodomata/mountains.md) ───────────────────────────

/** which way it lies from the pad (radians: 0 is +z, a quarter turn is +x), how far its main
 *  summit is, and its mountains' footprints in its own frame (x, z, radius) */
export const RANGE = {
  bearing: 2.4 + Math.PI,
  far: 1250,
  feet: [[0, 0, 760], [-720, -80, 560], [720, -40, 640], [-320, 600, 270], [620, 740, 230], [-1000, 380, 300], [400, 670, 170]],
}
/** the range's origin (under the main summit) and its turn: its front, with the arch and the gorges, faces the pad */
export const RANGE_AT = [PAD[0] + Math.sin(RANGE.bearing) * RANGE.far, PAD[1] + Math.cos(RANGE.bearing) * RANGE.far]
export const RANGE_TURN = RANGE.bearing + Math.PI

/** is (x, z) on the range, or within `margin` meters of it? */
export function onRange(x, z, margin = 0) {
  const dx = x - RANGE_AT[0], dz = z - RANGE_AT[1]
  const c = Math.cos(RANGE_TURN), s = Math.sin(RANGE_TURN)
  const lx = dx * c - dz * s, lz = dx * s + dz * c
  return RANGE.feet.some(([fx, fz, r]) => Math.hypot(lx - fx, lz - fz) < r + margin)
}

// ── the trees (world/kodomata/canopy.md, tree.md) ─────────────────────

/** a fixed sequence of numbers in 0..1, so every visit finds the same world */
function dice(seed) {
  let s = seed
  return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646 }
}

/** the forest: groves east of the pad, each about 180 m across and 90 m tall: [x, z, turn] */
export const GROVES = (() => {
  const rand = dice(7)
  const out = []
  for (let tries = 0; out.length < 12 && tries < 400; tries++) {
    const bearing = 0.85 + rand() * 1.25, far = 130 + rand() * 360
    const x = PAD[0] + Math.sin(bearing) * far, z = PAD[1] + Math.cos(bearing) * far
    if (!onRange(x, z, 100) && out.every(([ox, oz]) => Math.hypot(ox - x, oz - z) > 110)) out.push([x, z, rand() * Math.PI * 2])
  }
  return out
})()

/** lone trees all around, from near the pad out to the rim: thick near, thin far; none on the
 *  range, the pad or a grove, or in the way of the view from the pad to the range: [x, z, turn, size] */
export const TREES = (() => {
  const rand = dice(23)
  const out = []
  for (let tries = 0; out.length < 64 && tries < 4000; tries++) {
    const bearing = rand() * Math.PI * 2
    // a power of a number in 0..1 crowds them toward the pad
    const far = 95 + 1750 * rand() ** 1.7
    const x = PAD[0] + Math.sin(bearing) * far, z = PAD[1] + Math.cos(bearing) * far
    if (onRange(x, z, 30)) continue
    const off = Math.abs(((bearing - RANGE.bearing + Math.PI * 3) % (Math.PI * 2)) - Math.PI)
    if (off < 0.3 && far < 700) continue
    if (GROVES.some(([gx, gz]) => Math.hypot(gx - x, gz - z) < 105)) continue
    if (out.some(([ox, oz]) => Math.hypot(ox - x, oz - z) < 60)) continue
    out.push([x, z, rand() * Math.PI * 2, 0.75 + 0.6 * rand()])
  }
  return out
})()

/** the trunks, for whatever must walk around them: [x, z, radius]. A grove's three trunks stand
 *  where canopy.md puts them ([x, z, radius] in its own frame), turned with the grove; a lone
 *  tree's trunk (tree.md) is at its origin. The radius takes in the flare of the roots. */
const GROVE_TRUNKS = [[-42, 2, 4.3], [0, -9, 5.2], [41, 5, 4.5]]
const LONE_TRUNK = 3.6
export const TRUNKS = [
  ...GROVES.flatMap(([gx, gz, turn]) => GROVE_TRUNKS.map(([x, z, r]) =>
    [gx + x * Math.cos(turn) + z * Math.sin(turn), gz - x * Math.sin(turn) + z * Math.cos(turn), 1.8 * r])),
  ...TREES.map(([x, z, , size]) => [x, z, 1.8 * LONE_TRUNK * size]),
]

// ── places ─────────────────────────────────────────────────────────────

/** the Monolith, the Kodomata world's chronicle stone (a viewer asset): 30 m from the pad, a little
 *  off the line to the range, so it stands against the mountains as one walks out from the ship.
 *  [x, z]; its three horns and their roots are about 5 m across */
export const MONOLITH = (() => {
  const b = RANGE.bearing + 0.45
  return [PAD[0] + Math.sin(b) * 30, PAD[1] + Math.cos(b) * 30]
})()

/** the hub, The Architect's research station (drawn by the viewer in plain three.js, components/Hub.tsx):
 *  three domes grown into one building, about 100 m from the pad on the way to the range's arch, inside
 *  the Kodomata's home but away from the groves where they feed. Its door faces the pad; from beside the
 *  ship the arch stands right behind it and no trunk is in the way. [x, z] of the main dome's middle */
export const HUB = [PAD[0] - 95, PAD[1] + 33]
/** which way its door faces (radians, a turn about y: 0 is +z, a quarter turn is +x): the pad */
export const HUB_FACING = Math.atan2(PAD[0] - HUB[0], PAD[1] - HUB[1])
/** a point in the hub's own frame (+z out of its door) → the world's [x, z], and back */
export function hubToWorld(lx, lz) {
  const c = Math.cos(HUB_FACING), s = Math.sin(HUB_FACING)
  return [HUB[0] + lx * c + lz * s, HUB[1] - lx * s + lz * c]
}
export function hubToLocal(x, z) {
  const c = Math.cos(HUB_FACING), s = Math.sin(HUB_FACING), dx = x - HUB[0], dz = z - HUB[1]
  return [dx * c - dz * s, dx * s + dz * c]
}

const deg = Math.PI / 180
/** where a dome's neck leaves it: the direction from one dome's middle to another's */
const toward = (a, b) => Math.atan2(b.at[0] - a.at[0], b.at[1] - a.at[1])

/** the hub's plan, in its own frame (meters; the middle of the lab's floor at the origin, +z out of the
 *  door; angles in degrees round a dome's middle, 0 toward +z): what the viewer draws and what the
 *  Kodomata walk on are both read from here.
 *  - domes: where each stands, its drum's radius and wall, and whether its dome is glass
 *  - necks: short vaults joining two domes (VR the half-width inside, VT the skin), a pair of sliding
 *    doors in the middle of each
 *  - the entrance: an airlock out of the lab toward the pad (ZI to ZO), then a ramp down to the sand
 *  - BERM: how far past each drum its berm reaches
 *  - inside: what stands on the floors, for the creatures to walk round (circles, in the hub's frame) */
/** how much bigger than Berry's things The Architect's are: he stands about a third taller than Berry
 *  (about 2.5 m to Berry's 1.85), and the whole hub is built to him (its domes, doors, passages and
 *  furniture). What is for Berry and the creatures is not: the steps up to the platform rise no more than
 *  HUB_STEP_RISE each, and the doors open for anyone as near as before */
export const HUB_SCALE = 1.35
const S = HUB_SCALE
/** the most one step up to the lab's platform rises, and how deep each is (meters) */
export const HUB_STEP_RISE = 0.2
const STEP_RUN = 0.4
const LAB = { name: "lab", at: [0, 0], R: 10 * S, WALL: 0.35 * S, glass: true }
const GAP = 2.5 * S
const place = (a, r, angle) => [a.at[0] + (a.R + GAP + r) * Math.sin(angle * deg), a.at[1] + (a.R + GAP + r) * Math.cos(angle * deg)]
const GREEN = { name: "greenhouse", at: place(LAB, 7 * S, 135), R: 7 * S, WALL: 0.3 * S, glass: true }
const QUARTERS = { name: "quarters", at: place(LAB, 6.5 * S, 225), R: 6.5 * S, WALL: 0.3 * S, glass: false }
/** the lab's platform: its height, and how many steps lead up to it (each rising HUB_STEP_RISE at most) */
const PH = 0.9 * S, STEP_N = Math.ceil(PH / HUB_STEP_RISE) - 1
export const HUB_PLAN = {
  domes: [LAB, GREEN, QUARTERS],
  necks: [{ a: 0, b: 1 }, { a: 0, b: 2 }],
  VR: 1.7 * S, VT: 0.2 * S, ZI: LAB.R - 0.6 * S, ZO: LAB.R + 5.2 * S, RAMP: 3.4 * S, RW: 1.2 * S, DROP: 0.85, BERM: 3 * S,
  /** the lab's furniture: its platform (radius, height) and its steps (how many, how deep each, how far
   *  they reach out of the platform); its benches, tanks (degrees, how far out) */
  PR: 3.2 * S, PH, STEP_N, STEP_RUN, STEPS: 0.15 * S + STEP_N * STEP_RUN,
  BENCHES: { at: [50, 95, 265, 310], far: 9.1 * S, long: 2.5 * S },
  TANKS: { at: [165, 180, 195], far: 7 * S, r: 0.72 * S },
  /** The Architect's spacesuit on its rack, by the airlock's inner door */
  SUIT: { at: 24, far: 9.3 * S, r: 0.65 * S },
}
/** the small domes' furniture (the viewer draws it; the walkers go round it): which dome, where (degrees
 *  round that dome's middle, how far out), how long it is along the wall, how wide a berth it needs */
export const HUB_FURNITURE = [
  { dome: 2, what: "bed", at: 180, far: 5.1, long: 2.2, r: 0.75 },
  { dome: 2, what: "desk", at: 110, far: 5.4, long: 1.8, r: 0.6 },
  { dome: 2, what: "lockers", at: 250, far: 5.6, long: 1.8, r: 0.5 },
  { dome: 2, what: "galley", at: 310, far: 5.5, long: 2.2, r: 0.55 },
  { dome: 2, what: "shelf", at: 140, far: 5.7, long: 1.6, r: 0.45 },
  { dome: 1, what: "planter", at: 90, far: 4.9, long: 3.6, r: 0.7 },
  { dome: 1, what: "planter", at: 135, far: 4.9, long: 3.6, r: 0.7 }, // (not at 180: the back door is there)
  { dome: 1, what: "planter", at: 270, far: 4.9, long: 3.6, r: 0.7 },
  { dome: 1, what: "planter", at: 0, far: 0, long: 1.6, r: 1.4 },
].map((f) => ({ ...f, far: f.far * S, long: f.long * S, r: f.r * S }))

/** what stands outside, on the sand, as circles in the hub's frame [x, z, radius]: two racks of solar
 *  panels beside the quarters */
export const HUB_OUTSIDE = [
  [QUARTERS.at[0] - 12.5 * S, QUARTERS.at[1] + 2.5 * S, 1.7 * S],
  [QUARTERS.at[0] - 12.5 * S, QUARTERS.at[1] - 2.5 * S, 1.7 * S],
]

/** each neck as the viewer and the walkers need it: its two domes, its direction, where it starts and
 *  ends (from dome a's middle, along that direction), its middle */
export const HUB_NECKS = HUB_PLAN.necks.map(({ a, b }) => {
  const A = HUB_PLAN.domes[a], B = HUB_PLAN.domes[b], angle = toward(A, B)
  const dist = Math.hypot(B.at[0] - A.at[0], B.at[1] - A.at[1])
  return { a, b, angle, dist, from: A.R - 0.6 * S, to: dist - B.R + 0.6 * S, mid: (A.R + dist - B.R) / 2 }
})
/** the gaps in each dome's drum, as angles (radians, round the dome's own middle) */
/** the hub's airlocks, each a passage straight out of a dome with a door at each end and a ramp down to the
 *  sand: the lab's, toward the pad, and the greenhouse's back door, away from the lab. Each: its dome, the
 *  angle out of that dome's middle, the room it makes (for walkers' routes), where its inner and outer doors
 *  stand and how long its ramp is (meters from the dome's middle). The lab's are HUB_PLAN's ZI, ZO, RAMP */
export const HUB_LOCKS = [
  { dome: 0, angle: 0, room: "lock", ZI: HUB_PLAN.ZI, ZO: HUB_PLAN.ZO, RAMP: HUB_PLAN.RAMP },
  (() => {
    const d = HUB_PLAN.domes[1]
    return { dome: 1, angle: Math.PI, room: "back", ZI: d.R - 0.6 * S, ZO: d.R + 5.2 * S, RAMP: 3.4 * S }
  })(),
]
/** how far an airlock's ramp drops, from the hub's floor to the sand at its foot (the lab's: HUB_PLAN.DROP) */
export function hubLockDrop(L) {
  if (L.dome === 0) return HUB_PLAN.DROP
  if (L.drop === undefined) L.drop = Math.max(0.2, hubFloorY() - groundHeight(...hubToWorld(...lockPoint(L, L.ZO + L.RAMP))))
  return L.drop
}
/** a point on an airlock's middle line, `w` meters out from its dome's middle, `u` across */
function lockPoint(L, w, u = 0) {
  const d = HUB_PLAN.domes[L.dome], s = Math.sin(L.angle), c = Math.cos(L.angle)
  return [d.at[0] + w * s + u * c, d.at[1] + w * c - u * s]
}
/** (lx, lz) seen from an airlock: across it, and out along it from its dome's middle */
function inLock(L, lx, lz) {
  const d = HUB_PLAN.domes[L.dome], dx = lx - d.at[0], dz = lz - d.at[1], c = Math.cos(L.angle), s = Math.sin(L.angle)
  return [dx * c - dz * s, dx * s + dz * c]
}

/** the alien peach tree in the greenhouse's middle planter (one of the forest's kind, grown in a pot): where
 *  its fruit hangs from, the top of the stem at the end of its longest nerve (world meters). One fruit site,
 *  like a nerve's end in the forest: it bears a cluster of five like any other, on the same seasons. In
 *  step with components/Hub.tsx PEACH_OUT and PEACH_TOP */
const PEACH_OUT = 1.04 * S, PEACH_TOP = 2.62 * S
export function hubPeachSite() {
  const d = HUB_PLAN.domes[1], [x, z] = hubToWorld(d.at[0] + PEACH_OUT, d.at[1])
  return { x, y: hubFloorY() + PEACH_TOP, z, peach: true }
}

export function hubGaps(i) {
  const g = []
  for (const L of HUB_LOCKS) if (L.dome === i) g.push(L.angle)
  for (const n of HUB_NECKS) {
    if (n.a === i) g.push(n.angle)
    if (n.b === i) g.push(n.angle + Math.PI)
  }
  return g
}

/** what stands on the floors, as circles in the hub's frame [x, z, radius] (the viewer puts the same
 *  things in the same places): the lab's platform and steps, tanks, benches and suit rack; the quarters' bed, desk,
 *  lockers, galley and shelf; the greenhouse's planters */
export const HUB_INSIDE = (() => {
  const P = HUB_PLAN, out = [[0, 0, P.PR + 0.1], [0, P.PR + P.STEPS / 2, Math.hypot(P.STEPS / 2, 0.9 * S) + 0.05]]
  const row = (cx, cz, a, far, long, r) => {
    // a round thing in a dome's middle (the greenhouse's center planter): one circle, not a row
    if (far === 0) { out.push([cx, cz, r]); return }
    for (const t of [-0.35, 0, 0.35])
      out.push([cx + far * Math.sin(a * deg) + t * long * Math.cos(a * deg), cz + far * Math.cos(a * deg) - t * long * Math.sin(a * deg), r])
  }
  for (const a of P.TANKS.at) out.push([P.TANKS.far * Math.sin(a * deg), P.TANKS.far * Math.cos(a * deg), P.TANKS.r + 0.1])
  for (const a of P.BENCHES.at) row(0, 0, a, P.BENCHES.far, P.BENCHES.long, 0.6)
  out.push([P.SUIT.far * Math.sin(P.SUIT.at * deg), P.SUIT.far * Math.cos(P.SUIT.at * deg), P.SUIT.r])
  for (const f of HUB_FURNITURE) row(HUB_PLAN.domes[f.dome].at[0], HUB_PLAN.domes[f.dome].at[1], f.at, f.far, f.long, f.r)
  return out
})()

/** the floor: level with the highest ground under the domes and their necks, so no part of it sinks */
let hubY = null
export function hubFloorY() {
  if (hubY !== null) return hubY
  let hi = -Infinity
  for (const d of HUB_PLAN.domes)
    for (let x = -d.R; x <= d.R; x += 1)
      for (let z = -d.R; z <= d.R; z += 1) {
        if (x * x + z * z > d.R * d.R) continue
        hi = Math.max(hi, groundHeight(...hubToWorld(d.at[0] + x, d.at[1] + z)))
      }
  return (hubY = hi)
}

/** (lx, lz) seen from a neck: across it, and along it from dome a's middle */
function inNeck(n, lx, lz) {
  const A = HUB_PLAN.domes[n.a], dx = lx - A.at[0], dz = lz - A.at[1]
  const c = Math.cos(n.angle), s = Math.sin(n.angle)
  return [dx * c - dz * s, dx * s + dz * c]
}

/** the hub's floor height at (x, z): inside a drum, along a neck or the airlock, and down the ramp
 *  (which runs into the sand); null anywhere else */
export function hubFloor(x, z) {
  const P = HUB_PLAN, [lx, lz] = hubToLocal(x, z), y = hubFloorY()
  for (const d of P.domes) if ((lx - d.at[0]) ** 2 + (lz - d.at[1]) ** 2 < d.R * d.R) return y
  for (const n of HUB_NECKS) {
    const [u, v] = inNeck(n, lx, lz)
    if (Math.abs(u) < P.VR && v >= n.from && v <= n.to) return y
  }
  for (const L of HUB_LOCKS) {
    const [u, w] = inLock(L, lx, lz)
    if (Math.abs(u) < P.VR && w >= 0 && w <= L.ZO) return y
    if (Math.abs(u) < P.RW && w > L.ZO && w <= L.ZO + L.RAMP) return Math.max(y - (hubLockDrop(L) * (w - L.ZO)) / L.RAMP, groundHeight(x, z))
  }
  return null
}

/** may a body `margin` meters round stand at (x, z), as far as the hub is concerned? Anywhere clear of it;
 *  inside, on the open floors, through the necks and the airlock and down the ramp; never in a wall, a
 *  berm, or on what stands on a floor */
export function hubWalk(x, z, margin = 0.35) {
  const P = HUB_PLAN, [lx, lz] = hubToLocal(x, z)
  if (Math.hypot(lx, lz) > 60) return true
  // through a neck, through the airlock, down the ramp
  for (const n of HUB_NECKS) {
    const [u, v] = inNeck(n, lx, lz)
    if (Math.abs(u) <= P.VR - margin && v >= n.from - 0.6 && v <= n.to + 0.6) return true
  }
  for (const L of HUB_LOCKS) {
    const [u, w] = inLock(L, lx, lz)
    if (Math.abs(u) <= P.VR - margin && w >= L.ZI - 0.6 && w <= L.ZO) return true
    if (Math.abs(u) <= P.RW - margin && w > L.ZO && w <= L.ZO + L.RAMP) return true
  }
  // on a dome's open floor
  for (const d of P.domes)
    if (Math.hypot(lx - d.at[0], lz - d.at[1]) < d.R - d.WALL - margin)
      return HUB_INSIDE.every(([cx, cz, cr]) => (lx - cx) ** 2 + (lz - cz) ** 2 > (cr + margin) ** 2)
  // the necks' and the airlock's walls; the drums and their berms
  for (const n of HUB_NECKS) {
    const [u, v] = inNeck(n, lx, lz)
    if (Math.abs(u) < P.VR + P.VT + margin && v > n.from - 1 && v < n.to + 1) return false
  }
  for (const L of HUB_LOCKS) {
    const [u, w] = inLock(L, lx, lz)
    if (Math.abs(u) < P.VR + P.VT + margin && w > HUB_PLAN.domes[L.dome].R - 1 && w <= L.ZO + margin) return false
  }
  return P.domes.every((d) => Math.hypot(lx - d.at[0], lz - d.at[1]) > d.R + P.BERM + margin) &&
    HUB_OUTSIDE.every(([cx, cz, cr]) => (lx - cx) ** 2 + (lz - cz) ** 2 > (cr + margin) ** 2)
}

/** the nearest place to (x, z) where hubWalk says yes: off what stands inside, back inside the wall of
 *  the dome it is in, into a passage or out past its walls, out past the berms */
export function hubEscape(x, z, margin = 0.35) {
  if (hubWalk(x, z, margin)) return [x, z]
  const P = HUB_PLAN
  let [lx, lz] = hubToLocal(x, z)
  const inside = P.domes.find((d) => Math.hypot(lx - d.at[0], lz - d.at[1]) < d.R - d.WALL)
  if (inside) {
    for (let k = 0; k < 4; k++)
      for (const [cx, cz, cr] of HUB_INSIDE) {
        const d = Math.hypot(lx - cx, lz - cz), need = cr + margin + 0.05
        if (d < need) { const f = d > 1e-6 ? need / d : 1; lx = d > 1e-6 ? cx + (lx - cx) * f : cx + need; lz = d > 1e-6 ? cz + (lz - cz) * f : cz }
      }
    const dx = lx - inside.at[0], dz = lz - inside.at[1], rr = Math.hypot(dx, dz), most = inside.R - inside.WALL - margin - 0.05
    if (rr > most) { lx = inside.at[0] + (dx * most) / rr; lz = inside.at[1] + (dz * most) / rr }
    return hubToWorld(lx, lz)
  }
  // in a passage's wall: into the passage if nearer, else out past the wall
  const passages = [...HUB_NECKS.map((n) => ({ ...n })), ...HUB_LOCKS.map((L) => ({ a: L.dome, angle: L.angle, from: P.domes[L.dome].R - 1, to: L.ZO }))]
  for (const n of passages) {
    const [u, v] = inNeck(n, lx, lz)
    if (Math.abs(u) < P.VR + P.VT + margin && v > n.from - 1 && v < n.to + 1) {
      const nu = Math.abs(u) < P.VR ? Math.sign(u || 1) * (P.VR - margin - 0.05) : Math.sign(u) * (P.VR + P.VT + margin + 0.1)
      const A = P.domes[n.a], c = Math.cos(n.angle), s = Math.sin(n.angle)
      // back from the neck's frame: u across, v along
      return hubToWorld(A.at[0] + nu * c + v * s, A.at[1] - nu * s + v * c)
    }
  }
  // by a solar rack: out past it
  for (const [cx, cz, cr] of HUB_OUTSIDE) {
    const d = Math.hypot(lx - cx, lz - cz), need = cr + margin + 0.05
    if (d < need) { const f = d > 1e-6 ? need / d : 1; lx = cx + (lx - cx) * f; lz = cz + (lz - cz) * f }
  }
  // on a berm: out past it, away from that dome's middle (twice, in case that lands on a neighbor's)
  for (let k = 0; k < 2; k++) {
    const d = P.domes.find((d) => Math.hypot(lx - d.at[0], lz - d.at[1]) <= d.R + P.BERM + margin)
    if (!d) break
    const dx = lx - d.at[0], dz = lz - d.at[1], rr = Math.hypot(dx, dz) || 1, need = d.R + P.BERM + margin + 0.1
    lx = d.at[0] + (dx * need) / rr; lz = d.at[1] + (dz * need) / rr
  }
  return hubToWorld(lx, lz)
}

/** which room of the hub (x, z) is in: "out" (not in the hub), "lock" or "back" (an airlock or its ramp: the
 *  lab's, the greenhouse's back door; HUB_LOCKS), "neck0",
 *  "neck1"…, or a dome's name ("lab", "greenhouse", "quarters") */
export function hubRoom(x, z) {
  const P = HUB_PLAN, [lx, lz] = hubToLocal(x, z)
  for (const d of P.domes) if ((lx - d.at[0]) ** 2 + (lz - d.at[1]) ** 2 < d.R * d.R) return d.name
  for (let k = 0; k < HUB_NECKS.length; k++) {
    const n = HUB_NECKS[k], [u, v] = inNeck(n, lx, lz)
    if (Math.abs(u) < P.VR + P.VT && v >= n.from && v <= n.to) return `neck${k}`
  }
  for (const L of HUB_LOCKS) {
    const [u, w] = inLock(L, lx, lz)
    if ((Math.abs(u) < P.VR && w > 0 && w <= L.ZO) || (Math.abs(u) < P.RW && w > L.ZO && w <= L.ZO + L.RAMP)) return L.room
  }
  return "out"
}

/** the hub's doorways, each between two rooms, with a point on each side of it (in the hub's frame): one
 *  in front of the doorway to line up on, and one just through it */
const HUB_DOORS = (() => {
  const P = HUB_PLAN, lab = P.domes[0].name
  const doors = HUB_LOCKS.flatMap((L) => [
    { a: "out", b: L.room, pa: lockPoint(L, L.ZO + L.RAMP + 1.2 * S), pb: lockPoint(L, L.ZO + L.RAMP - 1.0 * S) },
    { a: L.room, b: P.domes[L.dome].name, pa: lockPoint(L, L.ZI + 1.0 * S), pb: lockPoint(L, L.ZI - 1.6 * S) },
  ])
  HUB_NECKS.forEach((n, k) => {
    const A = P.domes[n.a], B = P.domes[n.b], s = Math.sin(n.angle), c = Math.cos(n.angle)
    const along = (v) => [A.at[0] + v * s, A.at[1] + v * c]
    doors.push({ a: A.name, b: `neck${k}`, pa: along(A.R - 2.2 * S), pb: along(n.mid) })
    doors.push({ a: `neck${k}`, b: B.name, pa: along(n.mid), pb: along(n.to + 1.4 * S) })
  })
  return doors
})()
/** what a walker goes round, as circles in the hub's frame [x, z, radius]: outside, each dome with its
 *  berm, the airlock's body, the mast, the solar racks; inside a dome, what stands on its floor */
const HUB_ROUND_OUT = (() => {
  const P = HUB_PLAN
  return [
    ...P.domes.map((d) => [d.at[0], d.at[1], d.R + P.BERM + 0.6]),
    ...HUB_LOCKS.flatMap((L) => [[...lockPoint(L, P.domes[L.dome].R + 2.2 * S), P.VR + P.VT + 0.6], [...lockPoint(L, L.ZO - 1.2 * S), P.VR + P.VT + 0.6]]),
    [-(P.VR + P.VT + 1.6 * S), P.domes[0].R + 1.4 * S, 1.0 * S],
    ...HUB_OUTSIDE.map(([x, z, r]) => [x, z, r + 0.6]),
  ]
})()
const HUB_ROUND_IN = (() => {
  // the platform and its steps gone round as one (a walker caught in the notch between two touching
  // circles would not get out): a circle just holding both
  const P = HUB_PLAN, c = (P.PR + P.STEPS - P.PR) / 2, platform = [0, c, P.PR + P.STEPS - c]
  const merged = (x, z, r) => Math.hypot(x - platform[0], z - platform[1]) + r <= platform[2] + 1.1
  return [platform, ...HUB_INSIDE.filter(([x, z, r]) => !merged(x, z, r))].map(([x, z, r]) => [x, z, r + 0.5])
})()
/** the whole building's outline, for going round it outside: one circle that holds every part of it */
const HUB_OUTLINE = (() => {
  const P = HUB_PLAN, pts = P.domes.map((d) => d.at)
  const cx = pts.reduce((a, p) => a + p[0], 0) / pts.length, cz = pts.reduce((a, p) => a + p[1], 0) / pts.length
  const r = Math.max(...HUB_ROUND_OUT.map(([x, z, cr]) => Math.hypot(x - cx, z - cz) + cr)) + 0.5
  return { cx, cz, r }
})()

/** the way from (x, z) toward a goal at (gx, gz), for a walker that knows no paths: the goal itself when
 *  nothing of the hub is between them; otherwise the next point to make for, through the hub's doorways
 *  (round the building outside, up the ramp, through the airlock, through a neck) */
export function hubVia(x, z, gx, gz) {
  const from = hubRoom(x, z), to = hubRoom(gx, gz)
  const [lx, lz] = hubToLocal(x, z)
  // just off the foot of the ramp with somewhere outside to go: a few meters straight out first, so that going
  // round the building does not turn it back onto the ramp
  const P = HUB_PLAN
  if (from === "out" && to === "out")
    for (const L of HUB_LOCKS) {
      const [u, w] = inLock(L, lx, lz)
      if (Math.abs(u) < P.RW + 1 && w > L.ZO + L.RAMP - 0.2 && w < L.ZO + L.RAMP + 2.6) return hubToWorld(...lockPoint(L, L.ZO + L.RAMP + 3.4, u))
    }
  if (from === to) {
    // in the same room, or both outside: straight, round anything in the way
    const [tx, tz] = hubToLocal(gx, gz)
    return (from === "out" ? roundBuilding(lx, lz, tx, tz) : roundAbout(HUB_ROUND_IN, lx, lz, tx, tz)) ?? [gx, gz]
  }
  // the rooms between, by the fewest doorways
  const prev = new Map([[from, null]]), queue = [from]
  while (queue.length) {
    const r = queue.shift()
    if (r === to) break
    for (const d of HUB_DOORS) {
      const next = d.a === r ? d.b : d.b === r ? d.a : null
      if (next && !prev.has(next)) { prev.set(next, { r, d }); queue.push(next) }
    }
  }
  if (!prev.has(to)) return [gx, gz]
  let step = prev.get(to), room = to
  while (step && step.r !== from) { room = step.r; step = prev.get(room) }
  if (!step) return [gx, gz]
  const d = step.d, near = d.a === from ? d.pa : d.pb, through = d.a === from ? d.pb : d.pa
  // lined up in front of the doorway: through it; else, to the front of it (going round the building first
  // when outside)
  // lined up in front of the doorway, or already past that point: through it
  const toThrough = Math.hypot(lx - through[0], lz - through[1]), nearThrough = Math.hypot(near[0] - through[0], near[1] - through[1])
  const ux = (through[0] - near[0]) / nearThrough, uz = (through[1] - near[1]) / nearThrough
  const offLine = Math.abs((lx - near[0]) * uz - (lz - near[1]) * ux)
  if (Math.hypot(lx - near[0], lz - near[1]) < 1.3 || (toThrough < nearThrough && offLine < 0.6)) return hubToWorld(through[0], through[1])
  if (from === "out") return roundBuilding(lx, lz, near[0], near[1]) ?? hubToWorld(near[0], near[1])
  const inRoom = from.startsWith("neck") || HUB_LOCKS.some((L) => L.room === from) ? [] : HUB_ROUND_IN
  return roundAbout(inRoom, lx, lz, near[0], near[1]) ?? hubToWorld(near[0], near[1])
}

/** outside, with any part of the building across the way from (lx, lz) to (tx, tz): out from it to its
 *  outline first, then round the outline the shorter way; null when the way is clear */
function roundBuilding(lx, lz, tx, tz) {
  if (!roundAbout(HUB_ROUND_OUT, lx, lz, tx, tz)) return null
  const { cx, cz, r } = HUB_OUTLINE
  const dp = Math.hypot(lx - cx, lz - cz)
  if (dp < r - 0.5) {
    // tucked in by the building (between its domes): straight out from its middle first
    const f = (r + 1.5) / (dp || 1)
    return hubToWorld(cx + (lx - cx) * f, cz + (lz - cz) * f)
  }
  const ap = Math.atan2(lx - cx, lz - cz), at = Math.atan2(tx - cx, tz - cz)
  const diff = Math.atan2(Math.sin(at - ap), Math.cos(at - ap))
  const a = ap + Math.sign(diff || 1) * Math.min(Math.abs(diff), 0.5)
  // far enough out that the chord to it stays clear of the outline
  return hubToWorld(cx + (r + 2.5) * Math.sin(a), cz + (r + 2.5) * Math.cos(a))
}

/** the first of `circles` across the way from (lx, lz) to (tx, tz): a point round its side, the shorter
 *  way, no nearer its middle than the walker already is; null when the way is clear. The circles are padded
 *  past what they stand for; the way counts as blocked where it crosses what a body cannot pass, and a
 *  goal inside that does not block it */
function roundAbout(circles, lx, lz, tx, tz) {
  const dx = tx - lx, dz = tz - lz, len = Math.hypot(dx, dz)
  if (len < 1e-6) return null
  let best = null, bestT = Infinity
  for (const c of circles) {
    const [cx, cz, r] = c, hard = r - 0.1
    // a goal tucked inside the circle (beside the platform's steps, say): go round only until level with it
    if (Math.hypot(tx - cx, tz - cz) < hard) {
      const off = Math.atan2(Math.sin(Math.atan2(tx - cx, tz - cz) - Math.atan2(lx - cx, lz - cz)), Math.cos(Math.atan2(tx - cx, tz - cz) - Math.atan2(lx - cx, lz - cz)))
      if (Math.abs(off) < 0.5) continue
    }
    const t = Math.max(0, Math.min(1, ((cx - lx) * dx + (cz - lz) * dz) / (len * len)))
    if (Math.hypot(lx + dx * t - cx, lz + dz * t - cz) < hard && t < bestT) { best = c; bestT = t }
  }
  if (!best) return null
  const [cx, cz, r] = best
  const d = Math.hypot(lx - cx, lz - cz), ring = Math.max(d, r + 0.3)
  const ap = Math.atan2(lx - cx, lz - cz), at = Math.atan2(tx - cx, tz - cz)
  const diff = Math.atan2(Math.sin(at - ap), Math.cos(at - ap))
  const a = ap + Math.sign(diff || 1) * Math.min(Math.abs(diff), 0.7)
  return hubToWorld(cx + ring * Math.sin(a), cz + ring * Math.cos(a))
}

/** spots kept clear in the Kodomata world: the pad, where the ship sets down (its arms reach about
 *  6 m out), the Monolith with room to walk around it, and the hub */
export const RESERVED = [
  { name: "the Kodomata ship's pad", x0: PAD[0] - 12, z0: PAD[1] - 12, x1: PAD[0] + 12, z1: PAD[1] + 12 },
  { name: "the Monolith", x0: MONOLITH[0] - 4, z0: MONOLITH[1] - 4, x1: MONOLITH[0] + 4, z1: MONOLITH[1] + 4 },
  (() => {
    // every dome with its berm, and the airlocks and their ramps
    const pts = HUB_PLAN.domes.flatMap((d) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => hubToWorld(d.at[0] + u * (d.R + HUB_PLAN.BERM + 1), d.at[1] + v * (d.R + HUB_PLAN.BERM + 1))))
    for (const L of HUB_LOCKS) for (const u of [-2.5 * S, 2.5 * S]) pts.push(hubToWorld(...lockPoint(L, L.ZO + L.RAMP + 1, u)))
    const xs = pts.map((p) => p[0]), zs = pts.map((p) => p[1])
    return { name: "the hub", x0: Math.min(...xs), z0: Math.min(...zs), x1: Math.max(...xs), z1: Math.max(...zs) }
  })(),
]
