export const KODOMATA_VERSION: number
export const PAD: [number, number]
export const GROUND: { size: number; cell: number }
export function fieldHeight(x: number, z: number): number
export function groundGrid(): Float32Array
export function groundHeight(x: number, z: number): number
export const RANGE: { bearing: number; far: number; feet: [number, number, number][] }
export const RANGE_AT: [number, number]
export const RANGE_TURN: number
export function onRange(x: number, z: number, margin?: number): boolean
export const GROVES: [number, number, number][]
export const TREES: [number, number, number, number][]
export const TRUNKS: [number, number, number][]
export const MONOLITH: [number, number]
export const RESERVED: { name: string; x0: number; z0: number; x1: number; z1: number }[]
export const HUB: [number, number]
export const HUB_FACING: number
export function hubToWorld(lx: number, lz: number): [number, number]
export function hubToLocal(x: number, z: number): [number, number]
export type HubDome = { name: string; at: [number, number]; R: number; WALL: number; glass: boolean }
/** how much bigger than Berry's things The Architect's are (the whole hub is built to him) */
export const HUB_SCALE: number
/** the most one step up to the lab's platform rises (meters) */
export const HUB_STEP_RISE: number
export const HUB_PLAN: {
  domes: HubDome[]
  necks: { a: number; b: number }[]
  VR: number; VT: number; ZI: number; ZO: number; RAMP: number; RW: number; DROP: number; BERM: number
  PR: number; PH: number; STEP_N: number; STEP_RUN: number; STEPS: number
  SUIT: { at: number; far: number; r: number }
  BENCHES: { at: number[]; far: number; long: number }
  TANKS: { at: number[]; far: number; r: number }
}
export const HUB_FURNITURE: { dome: number; what: string; at: number; far: number; long: number; r: number }[]
export const HUB_OUTSIDE: [number, number, number][]
export const HUB_NECKS: { a: number; b: number; angle: number; dist: number; from: number; to: number; mid: number }[]
/** the hub's airlocks: the lab's toward the pad, the greenhouse's back door */
export const HUB_LOCKS: { dome: number; angle: number; room: string; ZI: number; ZO: number; RAMP: number }[]
/** how far an airlock's ramp drops to the sand at its foot */
export function hubLockDrop(L: { dome: number; angle: number; ZO: number; RAMP: number }): number
/** where the greenhouse's peach tree hangs its fruit from (world meters) */
export function hubPeachSite(): { x: number; y: number; z: number; peach: true }
export function hubGaps(i: number): number[]
export function hubFloorY(): number
export const HUB_INSIDE: [number, number, number][]
export function hubFloor(x: number, z: number): number | null
export function hubWalk(x: number, z: number, margin?: number): boolean
export function hubEscape(x: number, z: number, margin?: number): [number, number]
export function hubRoom(x: number, z: number): string
export function hubVia(x: number, z: number, gx: number, gz: number): [number, number]
