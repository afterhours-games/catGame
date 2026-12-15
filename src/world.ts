export type Point = { x: number; z: number }
export const point = (x: number, z: number) => ({ x, z })
export const dist = (a: Point, b: Point) => Math.hypot(b.x - a.x, b.z - a.z)
export const angle = (a: Point, b: Point) => Math.atan2(b.x - a.x, b.z - a.z)
export const offset = (p: Point, a: number, len: number) =>
  point(p.x + Math.sin(a) * len, p.z + Math.cos(a) * len)
export const halfAngle = (55 * Math.PI) / 180
export const exit = point(0, -16)
export const supplies = [point(-6, 5), point(12, 12), point(-14, -1), point(12, -9), point(-8, -14)]
export const shortcuts = ['跳躍', '攀爬', '鑽縫']
function block(x: number, z: number, w: number, d: number, kind: string, action = -1) {
  return { x, z, w, d, kind, action }
}
export const blocks = [
  block(0, 18, 36.5, 0.5, 'fence'),
  block(0, -18, 36.5, 0.5, 'fence'),
  block(18, 0, 0.5, 36, 'fence'),
  block(-18, 0, 0.5, 36, 'fence'),
  block(0, 16, 14, 0.6, 'wall'),
  block(-7, 12, 0.6, 8.6, 'wall'),
  block(7, 12, 0.6, 8.6, 'wall'),
  block(-4.5, 8, 5, 0.6, 'wall'),
  block(4.5, 8, 5, 0.6, 'wall'),
  block(-4, 12, 1.4, 4, 'shelf'),
  block(3.6, 12, 2.7, 1.6, 'shelf'),
  block(-12, 9, 3, 5, 'bush'),
  block(12, 6, 5, 2.4, 'car'),
  block(-9, 0, 2.4, 5, 'car'),
  block(10, 0, 5, 2.4, 'car'),
  block(2, -3, 4, 2, 'bush'),
  block(-4, -6, 6, 1.2, 'crate', 0),
  block(10, -6, 7, 1.4, 'wall', 1),
  block(-12, -9, 6, 1.4, 'tunnel', 2),
  block(0, -11, 5, 2.4, 'car'),
  block(10, -14, 4, 2, 'bush'),
]
export type Block = (typeof blocks)[number]
export function blocked(p: Point, pad = 0.38) {
  return blocks.some((b) => Math.abs(b.x - p.x) < b.w / 2 + pad && Math.abs(b.z - p.z) < b.d / 2 + pad)
}
export function move(p: Point, a: number, length: number) {
  const next = offset(p, a, length)
  if (!blocked(point(next.x, p.z))) p.x = next.x
  if (!blocked(point(p.x, next.z))) p.z = next.z
}
// Slab intersection for both ground illumination and line of sight.
export function ray(p: Point, a: number, max = 9, pad = 0) {
  const ix = 1 / (Math.sin(a) || 1e-10),
    iz = 1 / (Math.cos(a) || 1e-10)
  for (const b of blocks) {
    const dx = b.x - p.x,
      dz = b.z - p.z
    const x1 = (dx - b.w / 2 - pad) * ix,
      x2 = (dx + b.w / 2 + pad) * ix
    const z1 = (dz - b.d / 2 - pad) * iz,
      z2 = (dz + b.d / 2 + pad) * iz
    const near = Math.max(Math.min(x1, x2), Math.min(z1, z2))
    const far = Math.min(Math.max(x1, x2), Math.max(z1, z2))
    if (near >= 0 && far >= near && near < max) max = near
  }
  return max
}
export const clear = (a: Point, b: Point, pad = 0) =>
  ray(a, angle(a, b), dist(a, b), pad) >= dist(a, b) - 0.001

// Build the walkable grid once. A blocked straight path only needs a short breadth-first search.
const cells: Point[] = []
for (let x = -17; x <= 17; x++)
  for (let z = -17; z <= 17; z++) {
    if (!blocked(point(x, z), 0.4)) cells.push(point(x, z))
  }
const edges = cells.map((p) => cells.filter((q) => q !== p && dist(p, q) < 1.5 && clear(p, q, 0.38)))
const neighbors = new Map(cells.map((p, i) => [p, edges[i]]))
function nearestCell(p: Point) {
  let best = cells[0],
    d = Infinity
  for (const cell of cells) {
    const length = dist(cell, p)
    if (length < d && clear(p, cell, 0.379)) {
      d = length
      best = cell
    }
  }
  return best
}
export function waypoint(p: Point, target: Point) {
  if (clear(p, target, 0.379)) return target
  const start = nearestCell(p),
    end = nearestCell(target)
  const queue = [end],
    next = new Map<Point, Point>([[end, end]])
  for (let i = 0; i < queue.length && !next.has(start); i++) {
    const cell = queue[i]
    for (const n of neighbors.get(cell)!)
      if (!next.has(n)) {
        next.set(n, cell)
        queue.push(n)
      }
  }
  let q = start
  while (q !== end && next.has(q) && clear(p, next.get(q)!, 0.379)) q = next.get(q)!
  return q
}
export function freeSpot(p: Point) {
  return { ...nearestCell(p) }
}
