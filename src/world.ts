export type Point = { x: number; z: number }
export const point = (x: number, z: number) => ({ x, z })
export const dist = (a: Point, b: Point) => Math.hypot(b.x - a.x, b.z - a.z)
export const angle = (a: Point, b: Point) => Math.atan2(b.x - a.x, b.z - a.z)
export const offset = (p: Point, a: number, len: number) =>
  point(p.x + Math.sin(a) * len, p.z + Math.cos(a) * len)
export const halfAngle = (55 * Math.PI) / 180
export const exit = point(0, -16)
export const districtSize = 36
export const boundary = districtSize * 2.5
// Borders follow the seams between districts, never cutting through a shortcut.
export const zones = [
  { name: '中央街區', x: 18, z: 18 },
  { name: '東西大道', x: 54, z: 18 },
  { name: '南北街區', x: 54, z: 54 },
  { name: '外環街區', x: boundary, z: boundary },
]
export type Zone = Point & { name: string; ruins?: Point }
const wholeMap: Zone = zones[zones.length - 1]
export function insideZone(p: Point, zone: Point & { ruins?: Point }, pad = 0) {
  const closed = zone.ruins
  return Math.abs(p.x) < zone.x - pad && Math.abs(p.z) < zone.z - pad &&
    (!closed || Math.abs(p.x) > closed.x + pad || Math.abs(p.z) > closed.z + pad)
}
const foodSpots = [point(-6, 5), point(12, 12), point(-14, -1), point(12, -9), point(-8, -14)]
export const shortcuts = ['跳躍', '攀爬', '鑽縫']
function block(x: number, z: number, w: number, d: number, kind: string, action = -1) {
  return { x, z, w, d, kind, action }
}
export type Block = ReturnType<typeof block>
const shop = [
  block(0, 16, 14, 0.6, 'wall'),
  block(-7, 12, 0.6, 8.6, 'wall'),
  block(7, 12, 0.6, 8.6, 'wall'),
  block(-4.5, 8, 5, 0.6, 'wall'),
  block(4.5, 8, 5, 0.6, 'wall'),
  block(-4, 12, 1.4, 4, 'shelf'),
  block(3.6, 12, 2.7, 1.6, 'shelf'),
]
const park = [
  block(-5, 13, 4, 5, 'bush'),
  block(5, 13, 4, 5, 'bush'),
  block(0, 9, 6, 1.2, 'crate', 0),
  block(0, 15, 4, 1.4, 'tunnel', 2),
]
const parking = [
  block(-5, 10, 2.4, 5, 'car'),
  block(5, 10, 2.4, 5, 'car'),
  block(0, 14, 8, 1.4, 'wall', 1),
  block(0, 8, 5, 2.4, 'car'),
]
const street = [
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
export const layouts = [shop, park, parking].map((area) => [...area, ...street])
const fences = [-boundary, boundary].flatMap((edge) => [
  block(0, edge, boundary * 2 + 0.5, 0.5, 'fence'),
  block(edge, 0, 0.5, boundary * 2, 'fence'),
])
export const blocks = [...fences]
export const supplies: Point[] = []
export const exits: Point[] = []
export const districts: (Point & { mirror: number; layout: number })[] = []
for (let i = -2; i <= 2; i++) {
  for (let j = -2; j <= 2; j++) {
    const x = i * districtSize, z = j * districtSize
    const mirror = (i + j) % 2 ? -1 : 1
    const layout = (i - j + 6) % 3
    districts.push({ x, z, mirror, layout })
    const place = (p: Point) => point(x + mirror * p.x, z + p.z)
    blocks.push(...layouts[layout].map((b) => ({ ...b, ...place(b) })))
    supplies.push(...foodSpots.map(place))
    exits.push(place(exit))
  }
}
export function nearestExit(p: Point, zone = wholeMap) {
  return exits.filter((e) => insideZone(e, zone)).reduce((a, b) => dist(p, a) < dist(p, b) ? a : b)
}

// Each bucket includes the full sight radius around its edges.
const buckets = new Map<number, Block[]>()
function nearby(p: Point, range = 0) {
  if (range > 10) return blocks
  const x = Math.floor(p.x / 12), z = Math.floor(p.z / 12)
  const key = x * 100 + z
  let list = buckets.get(key)
  if (!list) {
    list = blocks.filter((b) =>
      Math.abs(b.x - (x * 12 + 6)) <= b.w / 2 + 16 &&
      Math.abs(b.z - (z * 12 + 6)) <= b.d / 2 + 16)
    buckets.set(key, list)
  }
  return list
}
export function blocked(p: Point, pad = 0.38) {
  return Math.max(Math.abs(p.x), Math.abs(p.z)) >= boundary ||
    nearby(p, pad).some((b) => Math.abs(b.x - p.x) < b.w / 2 + pad && Math.abs(b.z - p.z) < b.d / 2 + pad)
}
export function move(p: Point, a: number, length: number, zone = wholeMap) {
  const next = offset(p, a, length)
  const horizontal = point(next.x, p.z)
  if (insideZone(horizontal, zone, 0.45) && !blocked(horizontal)) p.x = next.x
  const vertical = point(p.x, next.z)
  if (insideZone(vertical, zone, 0.45) && !blocked(vertical)) p.z = next.z
}
export function ruinsDistance(p: Point, a: number, closed?: Point, pad = 0) {
  if (!closed) return Infinity
  const dx = Math.sin(a) || 1e-10, dz = Math.cos(a) || 1e-10
  const x1 = (-closed.x - pad - p.x) / dx, x2 = (closed.x + pad - p.x) / dx
  const z1 = (-closed.z - pad - p.z) / dz, z2 = (closed.z + pad - p.z) / dz
  const near = Math.max(Math.min(x1, x2), Math.min(z1, z2))
  const far = Math.min(Math.max(x1, x2), Math.max(z1, z2))
  return near >= 0 && far >= near ? near : Infinity
}
// Slab intersection for both ground illumination and line of sight.
export function ray(p: Point, a: number, max = 9, pad = 0) {
  const ix = 1 / (Math.sin(a) || 1e-10),
    iz = 1 / (Math.cos(a) || 1e-10)
  for (const b of nearby(p, max + pad)) {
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
export function clear(a: Point, b: Point, pad = 0, zone = wholeMap) {
  const direction = angle(a, b), length = dist(a, b)
  return ruinsDistance(a, direction, zone.ruins, pad) >= length - 0.001 &&
    ray(a, direction, length, pad) >= length - 0.001
}

// Cache only the walkable cells and edges visited by a search.
const cells = new Map<number, Point | null>()
const edges = new Map<Point, Point[]>()
function cellAt(x: number, z: number) {
  if (Math.abs(x) >= boundary || Math.abs(z) >= boundary) return
  const key = x * boundary * 2 + z
  if (!cells.has(key)) cells.set(key, blocked({ x, z }, 0.4) ? null : point(x, z))
  return cells.get(key)
}
function neighbors(p: Point) {
  const cached = edges.get(p)
  if (cached) return cached
  const list = []
  for (let x = p.x - 1; x <= p.x + 1; x++)
    for (let z = p.z - 1; z <= p.z + 1; z++) {
      const q = cellAt(x, z)
      if (q && q !== p && clear(p, q, 0.38)) list.push(q)
    }
  edges.set(p, list)
  return list
}
function nearestCell(p: Point, zone: Zone) {
  const clamp = (n: number, limit: number) => Math.max(1 - limit, Math.min(limit - 1, Math.round(n)))
  const cx = clamp(p.x, zone.x), cz = clamp(p.z, zone.z)
  let best: Point | undefined
  let d = Infinity
  const inside = blocked(p) || !insideZone(p, zone)
  for (let r = 0; r <= boundary * 2; r++) {
    for (let i = -r; i <= r; i++) {
      for (let j = -r; j <= r; j++) {
        if (Math.max(Math.abs(i), Math.abs(j)) !== r) continue
        const cell = cellAt(cx + i, cz + j)
        if (cell && insideZone(cell, zone) && dist(cell, p) < d && (inside || clear(p, cell, 0.379, zone))) {
          d = dist(cell, p)
          best = cell
        }
      }
    }
    if (best && (inside || d <= r + 0.5)) return best
  }
  throw new Error('No walkable cell')
}
export function waypoint(p: Point, target: Point, zone = wholeMap) {
  if (insideZone(target, zone, 0.45) && clear(p, target, 0.379, zone)) return target
  const start = nearestCell(p, zone),
    end = nearestCell(target, zone)
  const queue = [end],
    next = new Map<Point, Point>([[end, end]])
  for (let i = 0; i < queue.length && !next.has(start); i++) {
    const cell = queue[i]
    for (const n of neighbors(cell))
      if (!next.has(n) && insideZone(n, zone)) {
        next.set(n, cell)
        queue.push(n)
      }
  }
  let q = start
  while (q !== end && next.has(q) && clear(p, next.get(q)!, 0.379, zone)) q = next.get(q)!
  return q
}
export function freeSpot(p: Point, zone = wholeMap) {
  return { ...nearestCell(p, zone) }
}

// Place the evacuation ring within a short, unobstructed walk, even inside a shop.
export function escapeRoute(p: Point, old: Zone, next: Zone) {
  const exits: Point[] = []
  for (const sign of [-1, 1]) {
    if (next.x > old.x) exits.push(point(sign * (old.x + 2), p.z))
    if (next.z > old.z) exits.push(point(p.x, sign * (old.z + 2)))
  }
  const nearest = exits.sort((a, b) => dist(a, p) - dist(b, p))[0]
  const landing = freeSpot(nearest, { ...next, ruins: old })
  const direction = angle(p, landing)
  for (const distance of [4, 3, 2, 1.5]) {
    for (let i = 0; i < 32; i++) {
      const turn = Math.ceil(i / 2) * (i % 2 ? 1 : -1) * Math.PI / 16
      const gate = offset(p, direction + turn, distance)
      if (insideZone(gate, old, 0.5) && !blocked(gate, 0.48) && clear(p, gate, 0.38, old))
        return { gate, landing }
    }
  }
  return { gate: landing, landing }
}
