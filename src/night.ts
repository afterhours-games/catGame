import { CreateGround } from '@babylonjs/core/Meshes/Builders/groundBuilder'
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial'
import { Texture } from '@babylonjs/core/Materials/Textures/texture'
import { Color3 } from '@babylonjs/core/Maths/math.color'
import type { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import { v, node, ball, drum, tube, box, bake } from './models.ts'
import { districtSize, layouts } from './world.ts'
import road from './art/arcade.webp'
import soy from './art/soy.webp'
import noodles from './art/noodles.webp'
import halo from './art/halo.webp'
import wax from './art/wax.webp'
import redCar from './art/berry.webp'
import blueCar from './art/blue.webp'
import leaves from './art/leaves.webp'
import fruit from './art/fruit.webp'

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
  return { mesh, material }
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
function scooters(parent: TransformNode) {
  for (const [z, color] of [[-1.42, '288e90'], [0, 'c45348'], [1.44, 'ead9a2']] as const) {
    const bike = node(parent, -9, 0, z)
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
      scooters(parent)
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
