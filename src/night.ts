import { CreateGround } from '@babylonjs/core/Meshes/Builders/groundBuilder'
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial'
import { Texture } from '@babylonjs/core/Materials/Textures/texture'
import { Color3 } from '@babylonjs/core/Maths/math.color'
import type { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import { v, node, ball, drum, tube, box, bake } from './models.ts'
import { boundary, districtSize, layouts, insideZone, zones, type Block, type Point } from './world.ts'
import road from './art/arcade.webp'
import soy from './art/soy.webp'
import noodles from './art/noodles.webp'
import halo from './art/halo.webp'
import wax from './art/wax.webp'
import redCar from './art/berry.webp'
import blueCar from './art/blue.webp'
import leaves from './art/leaves.webp'
import fruit from './art/fruit.webp'
import bazaar from './art/bazaar.webp'
import courtyard from './art/courtyard.webp'
import wharf from './art/wharf.webp'
import skewers from './art/skewers.webp'
import ice from './art/ice.webp'
import sanctuary from './art/sanctuary.webp'
import incense from './art/incense.webp'
import seafood from './art/seafood.webp'
import freight from './art/freight.webp'
import cargo from './art/cargo.webp'
import boats from './art/boats.webp'
import floodlight from './art/floodlight.webp'
import rings from './art/rings.webp'
import burner from './art/burner.webp'
import buoy from './art/buoy.webp'
import water from './art/water.webp'
import parasols from './art/parasols.webp'
import wishes from './art/wishes.webp'

function artwork(parent: TransformNode, url: string, width: number, depth: number, transparent = false) {
  const mesh = CreateGround('street art', { width, height: depth }, parent.getScene())
  mesh.parent = parent
  const material = new StandardMaterial('illustration', parent.getScene())
  material.disableLighting = true
  material.backFaceCulling = false
  material.emissiveColor = Color3.White()
  const texture = new Texture(url, parent.getScene())
  texture.wrapU = texture.wrapV = Texture.CLAMP_ADDRESSMODE
  material.diffuseTexture = texture
  texture.hasAlpha = transparent
  material.useAlphaFromDiffuseTexture = transparent
  mesh.material = material
  return { mesh, material, texture }
}

export function clawMarks() {
  const root = node()
  const { mesh, material } = artwork(root, wax, 3.55, 2.22, true)
  mesh.position.set(0, 1.06, 2.02)
  mesh.rotation.x = -0.26
  mesh.renderingGroupId = 1
  return { root, material }
}

// Park three scooters in the footprint of a parked car.
function scooters(parent: TransformNode, x: number) {
  for (const [z, color] of [[-1.42, '288e90'], [0, 'c45348'], [1.44, 'ead9a2']] as const) {
    const bike = node(parent, x, 0, z)
    bike.rotation.y = -0.24
    for (const x of [-0.78, 0.78])
      ball(bike, x, 0.3, 0, 0.67, 0.65, 0.24, '121727')
    box(bike, 0, 0.36, 0, 1.4, 0.18, 0.54, '283147')
    ball(bike, -0.52, 0.63, 0, 1.28, 0.72, 0.84, color)
    ball(bike, -0.5, 0.94, 0, 1.08, 0.24, 0.65, '22202f')
    ball(bike, 0.74, 0.9, 0, 0.58, 1.13, 0.74, color)
    box(bike, 0.71, 1.36, 0, 0.17, 0.1, 1.08, '182438')
    ball(bike, 0.95, 1.33, 0, 0.24, 0.34, 0.46, 'fbe8af')
    box(bike, -1.05, 0.78, 0, 0.16, 0.14, 0.46, 'ff493e')
    for (const side of [-1, 1]) {
      tube(bike, [v(0.68, 1.36, side * 0.37), v(0.89, 1.72, side * 0.6)], 0.025, '181e2b')
      ball(bike, 0.89, 1.72, side * 0.6, 0.17, 0.22, 0.18, '99b8c7')
    }
    bake(bike)
  }
}

export const shopLamp = { x: 5.48, y: 3.5, z: 5.82 }

function lamp(parent: TransformNode, x: number, z: number) {
  const s = Math.sign(x)
  const pole = node(parent, x + s * 0.74, 0, z)
  drum(pole, 0, 0.22, 0, 0.38, 0.44, '222a37', 0.28)
  drum(pole, 0, 1.77, 0, 0.15, 3.54, '394859', 0.105)
  for (let j = 0; j < 3; j++) drum(pole, 0, 0.65 + j * 0.31, 0, 0.16, 0.14, 'f3af43')
  tube(pole, [v(0, 3.4, 0), v(-s * 0.19, 3.85, 0), v(-s * 0.74, 3.85, 0)], 0.068, '263348')
  drum(pole, -s * 0.74, 3.7, 0, 0.62, 0.35, '584739', 0.24)
  ball(pole, -s * 0.74, 3.5, -0.04, 0.54, 0.43, 0.54, 'ffe295')
  bake(pole)
}

// The angled shop fronts fold down when entering the arcade to keep the interior visible.
export function nightMarket(parent: TransformNode) {
  artwork(parent, road, districtSize, districtSize)
  const stalls = node(parent)
  for (const { kind, x, z, w, d, action } of layouts[0]) {
    if (action >= 0) continue
    if (kind === 'wall' && z !== 8) {
      box(stalls, x, 0.68, z, w, 1.36, d, '193346')
      box(stalls, x, 1.36, z, w, 0.1, d, '48716c')
      box(stalls, x, 1.44, z, w, 0.06, d, '243746')
    } else if (kind === 'bush') {
      box(stalls, x, 0.26, z, w, 0.52, d, '5e4946')
      box(stalls, x, 0.57, z, w, 0.12, d, '233f41')
      const hedge = artwork(parent, leaves, w + 0.32, d + 0.32, true)
      hedge.mesh.position.set(x, 0.89, z)
    } else if (kind === 'shelf') {
      box(stalls, x, 0.51, z, w, 1.02, d, '804433')
      box(stalls, x, 1.06, z, w + 0.08, 0.1, d + 0.08, 'cf9659')
      const stand = artwork(parent, fruit, Math.max(w, d), Math.min(w, d))
      if (d > w) stand.mesh.rotation.y = Math.PI / 2
      stand.mesh.position.set(x, 1.12, z)
    } else if (kind === 'car' && x === -9) {
      scooters(parent, x)
    } else if (kind === 'car') {
      box(stalls, x, 0.48, z, w - 0.36, 0.96, d - 0.28, x === 12 ? '852b3c' : '19394f')
      for (const offset of [-1.5, 1.5])
        ball(stalls, x + offset, 0.4, z - 1, 0.86, 0.8, 0.38, '111326')
      const car = artwork(parent, x === 12 ? redCar : blueCar, w, d + 0.16, true)
      car.mesh.position.set(x, 1.04, z)
    }
  }
  bake(stalls)
  const shops = node(parent, 0, 0, 7.68)
  for (const s of [-1, 1]) {
    const x = 4.5 * s
    const front = artwork(shops, s < 0 ? soy : noodles, 5.04, 5.92)
    front.mesh.rotation.x = -1.47
    front.mesh.position.set(x, 2.97, 0.29)
    box(shops, x, 2.85, 0.68, 5.08, 5.7, 0.12, '182b38')
    box(shops, x, 5.96, 0.68, 5.15, 0.09, 0.15, '233248')
    for (const edge of [-1, 1]) {
      const lx = x + edge * 1.57
      const lantern = node(shops, lx, 2.87, -0.18)
      drum(lantern, 0, 0.61, 0, 0.038, 0.57, '382732')
      ball(lantern, 0, 0, 0, 0.57, 0.94, 0.47, 'ff4226')
      for (let i = -2; i <= 2; i++)
        drum(lantern, 0, i * 0.15, 0, 0.58 - 0.031 * i * i, 0.034, '9e2426')
      for (const y of [-0.47, 0.47]) drum(lantern, 0, y, 0, 0.24, 0.12, 'ffc760')
      drum(lantern, 0, -0.72, 0, 0.1, 0.42, 'ff993f', 0.04)
      bake(lantern)
    }
  }
  const glow = artwork(parent, halo, 3.8, 3.8, true).mesh
  glow.setEnabled(false)
  for (const s of [-1, 1]) {
    for (const [x, z] of [[shopLamp.x, shopLamp.z], [14.9, 13], [14.9, 3], [14.9, -6], [14.9, -14]]) {
      lamp(parent, x * s, z)
      const flare = glow.clone('lamp glow', parent)!
      flare.setEnabled(true)
      flare.position.set(x * s, 4.02, z - 0.29)
      flare.alphaIndex = 1
    }
  }
  glow.dispose()
  return shops
}

const streets = [
  { ground: road, lights: ['ffbe63', 'ffbe63'], booths: [soy, noodles] },
  { ground: bazaar, lights: ['ff944b', 'ff6790'], booths: [skewers, ice, rings, parasols] },
  { ground: courtyard, lights: ['ff7a37', 'ffad50'], booths: [sanctuary, incense, burner, wishes] },
  { ground: wharf, lights: ['73e9ff', '64acff'], booths: [seafood, freight, buoy, cargo] },
]

function streetFor(center: Point) {
  return streets[zones.findIndex(zone => insideZone(center, zone))]
}

export function lampColors(center: Point) {
  return streetFor(center).lights
}

// The original collision footprints also determine the sizes of the stalls and cargo.
function fixture(street: typeof streets[number], block: Block, variation: number) {
  const { w, d, kind, action } = block
  const port = street.ground === wharf
  const shrine = street.ground === courtyard
  const root = node()
  const body = node(root)
  const dark = port ? '11263b' : shrine ? '193934' : '462232'
  const trim = port ? 'ffad34' : shrine ? 'df9239' : 'ffbe79'
  const accent = port ? '246081' : shrine ? 'a02922' : 'c03640'
  box(body, 0, 0.015, 0, w + 0.14, 0.036, d + 0.14, '101323')

  function top(url: string, y: number, transparent = false) {
    const { mesh } = artwork(root, url, Math.max(w, d), Math.min(w, d), transparent)
    if (d > w) mesh.rotation.y = Math.PI / 2
    mesh.position.y = y
  }

  if (action >= 0) {
    const h = action === 0 ? 0.76 : 1.35
    box(body, 0, h / 2, 0, w, h, d, dark)
    box(body, 0, h, 0, w + 0.04, 0.09, d, accent)
    if (kind === 'tunnel') {
      box(body, 0, 0.46, 0, 1.78, 0.92, d + 0.08, '070d19')
      for (const x of [-0.92, 0.92]) box(body, x, h + 0.08, 0, 0.12, 0.1, d, trim)
    }
    if (action === 0) {
      top(port ? cargo : shrine ? wishes : fruit, h + 0.08)
    } else {
      const count = Math.round(w * 3)
      for (let i = 0; i < count; i++) {
        const x = w * ((i + 0.5) / count - 0.5)
        if (port) {
          box(body, x, h + 0.065, 0, 0.25, 0.04, d, i % 2 ? dark : trim).rotation.y = -0.34
        } else if (shrine) {
          box(body, x, h + 0.09, 0, 0.29, 0.12, d, '2d6763')
          ball(body, x, h + 0.11, -d / 2, 0.17, 0.16, 0.16, trim, 3)
        } else {
          box(body, x, h + 0.09, 0, 0.32, 0.12, d, i % 2 ? accent : 'ffddab')
        }
      }
    }
  } else if (kind === 'wall') {
    if (block.z === 8) {
      box(body, 0, 0.14, 0, w, 0.28, d, dark)
      const facade = artwork(root, street.booths[variation], w, 4.95, true).mesh
      facade.position.set(0, 2.78, -0.08)
      facade.rotation.x = -1.46
    } else {
      box(body, 0, 0.67, 0, w, 1.34, d, dark)
      box(body, 0, 1.36, 0, w, 0.13, d, accent)
      box(body, 0, 1.44, 0, w * 0.94, 0.09, d * 0.94, dark)
    }
  } else if (kind === 'shelf') {
    box(body, 0, 0.5, 0, w, 1, d, dark)
    top(port ? cargo : fruit, 1.02)
  } else if (kind === 'bush' && !port && (d > w || block.z === -14)) {
    box(body, 0, 0.34, 0, w, 0.68, d, dark)
    box(body, 0, 0.65, 0, w, 0.09, d, trim)
    top(leaves, 0.92, true)
    if (shrine) {
      for (const side of [-1, 1]) {
        const x = side * (w / 2 - 0.35)
        drum(body, x, 1, 0, 0.46, 1.92, '912f23')
        drum(body, x, 2, 0, 0.57, 0.47, 'ffbd59')
        drum(body, x, 2.36, 0, 0.93, 0.35, '28595a', 0.19)
        ball(body, x, 2.62, 0, 0.22, 0.21, 0.22, trim)
      }
    }
  } else if (block.x === -9 && !port) {
    box(body, 0, 0.045, 0, w, 0.02, d, '304356')
    for (const side of [-1, 1]) {
      box(body, side * 1.16, 0.058, 0, 0.045, 0.01, 4.54, 'a1b0ac')
      for (const z of [0.75, 2.25])
        box(body, 0, 0.058, side * z, 2.36, 0.01, 0.042, 'a1b0ac')
    }
    scooters(root, 0)
  } else if (d > w && !port) {
    box(body, 0, 0.47, 0, w - 0.3, 0.94, d - 0.25, dark)
    top(variation ? blueCar : redCar, 1.02, true)
  } else {
    const container = port && (d > w || variation === 1)
    const h = container ? 1.25 : 1.1
    box(body, 0, h / 2, 0, w, h, d, dark)
    box(body, 0, h - 0.13, 0, w, 0.14, d + 0.05, accent)
    if (container) {
      top(variation === 1 ? freight : cargo, h + 0.03)
    } else {
      top(street.booths[variation], h + 0.03, true)
      for (const side of [-1, 1]) {
        const x = (w / 2 - 0.1) * side
        box(body, x, h / 2, -d / 2, 0.13, h, 0.13, trim)
        if (shrine && variation < 2) {
          tube(body, [v(x, h, 0), v(x, h + 0.1, d / 2), v(x + side * 0.2, h + 0.52, d / 2 + 0.2)], 0.082, trim)
        }
      }
    }
  }
  bake(body)
  return root
}

function streetLamps(street: typeof streets[number]) {
  const group = node()
  const fixtures = node(group)
  const port = street.ground === wharf
  const shrine = street.ground === courtyard
  const flare = artwork(group, port ? floodlight : halo, 3.7, 3.7, true)
  if (shrine) flare.material.emissiveColor.set(1, 0.5, 0.29)
  for (const s of [-1, 1]) {
    for (const [x, z] of [[shopLamp.x, shopLamp.z], [14.9, 13], [14.9, 3], [14.9, -6], [14.9, -14]]) {
      const px = x * s
      if (port) {
        drum(fixtures, px, 0.24, z, 0.44, 0.48, 'd89726')
        drum(fixtures, px, 1.8, z, 0.18, 3.6, '294a63')
        box(fixtures, px, 3.55, z, 1.13, 0.4, 0.48, '19405b')
        for (const offset of [-0.28, 0.28])
          box(fixtures, px + offset, 3.76, z - 0.13, 0.44, 0.12, 0.48, 'c3faff')
      } else if (shrine) {
        drum(fixtures, px, 1.39, z, 0.26, 2.78, '9c2d25')
        ball(fixtures, px, 3.25, z, 0.87, 1.26, 0.86, 'f24324')
        for (const y of [2.63, 3.88]) drum(fixtures, px, y, z, 0.44, 0.11, 'efb74d')
      } else lamp(group, px, z)
      const glow = flare.mesh.clone('street glow', group)!
      glow.position.set(px, 4.1, z - 0.31)
      glow.alphaIndex = 1
    }
    if (street.ground === bazaar) {
      const cord = []
      for (let i = 0; i <= 18; i++) {
        const y = 3.4 - 0.76 * Math.sin(i * Math.PI / 18)
        const p = v(s * 14.9, y, 3 - i * 0.5)
        cord.push(p)
        ball(fixtures, p.x, y - 0.18, p.z, 0.25, 0.36, 0.25, ['ff5343', 'ffcf60', '73ded3'][i % 3], 5)
      }
      tube(fixtures, cord, 0.036, '2f192a')
    }
  }
  bake(fixtures)
  flare.mesh.dispose()
  return group
}

export function harbor(parent: TransformNode) {
  const size = boundary * 2 + 100
  const ocean = artwork(parent, water, size, size)
  ocean.mesh.position.y = -0.05
  const waves = ocean.texture
  waves.wrapU = waves.wrapV = Texture.WRAP_ADDRESSMODE
  waves.uScale = waves.vScale = size / 12
  const pier = node()
  box(pier, 0, 0.33, 0, districtSize, 0.66, 0.5, '142331')
  for (let x = -17; x < 18; x += 2) {
    box(pier, x, 0.69, 0, 1.98, 0.11, 0.51, '506579')
    box(pier, x, 0.76, 0, 1.2, 0.04, 0.18, 'ffbe42')
    if ((x + 17) % 6 === 0) {
      drum(pier, x, 1, 0, 0.3, 0.54, '213748')
      drum(pier, x, 1.3, 0, 0.5, 0.12, 'e78c32')
    }
  }
  bake(pier)
  const sea = artwork(pier, boats, districtSize, 15).mesh
  sea.position.set(0, 0, 7.5)
  for (let edge = 0; edge < 4; edge++) {
    const side = node(parent)
    side.rotation.y = edge * Math.PI / 2
    for (let x = -boundary + districtSize / 2; x < boundary; x += districtSize)
      pier.clone('quay', side)!.position.set(x, 0, boundary)
  }
  pier.dispose()
}

function variationFor(block: Block, layout: number) {
  if (block.kind === 'wall' || block.d > block.w) return Number(block.x < 0)
  if (layout === 2 && block.z === -3) return 3
  if (layout === 0 && block.z === 0) return 3
  if (block.kind === 'bush' || block.z === 8) return 2
  if (block.x === 12) return layout === 0 ? 2 : 0
  return block.z < 0 ? 0 : 1
}

export function buildNeighborhoods(parent: TransformNode) {
  const templates = new Map<string, TransformNode>()
  function place(tile: TransformNode, key: string, create: () => TransformNode) {
    const original = templates.get(key)
    if (original) return original.clone(key, tile)!
    const model = create()
    model.parent = tile
    templates.set(key, model)
    return model
  }
  return (center: Point & { layout: number; mirror: number }) => {
    const street = streetFor(center)
    const tile = node(parent, center.x, 0, center.z)
    const shops = node(tile)
    place(tile, street.ground, () => artwork(tile, street.ground, districtSize, districtSize).mesh)
    place(tile, street.ground + '-lights', () => streetLamps(street))
    for (const block of layouts[center.layout]) {
      const { x, z, kind } = block
      // Mirror coordinates only. Painted lettering must always read left to right.
      const variation = variationFor(block, center.layout)
      const key = [street.ground, kind, x, z, variation].join('|')
      const group = kind === 'wall' && z === 8 ? shops : tile
      const model = place(group, key, () => fixture(street, block, variation))
      model.position.set(x * center.mirror, 0, z)
    }
    return { tile, shops }
  }
}
