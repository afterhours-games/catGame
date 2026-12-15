import { Mesh } from '@babylonjs/core/Meshes/mesh'
import { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import { CreateSphere } from '@babylonjs/core/Meshes/Builders/sphereBuilder'
import { CreateBox } from '@babylonjs/core/Meshes/Builders/boxBuilder'
import { CreateCylinder } from '@babylonjs/core/Meshes/Builders/cylinderBuilder'
import { CreateTube } from '@babylonjs/core/Meshes/Builders/tubeBuilder'
import { Color3 } from '@babylonjs/core/Maths/math.color'
import { Vector3 } from '@babylonjs/core/Maths/math.vector'
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial'
import type { Outfit } from './game.ts'
export const v = (x: number, y: number, z: number) => new Vector3(x, y, z)
export function node(parent?: TransformNode, x = 0, y = 0, z = 0) {
  const n = new TransformNode('group', parent?.getScene())
  n.parent = parent ?? null
  n.position.set(x, y, z)
  return n
}
let paint: StandardMaterial
type Color = string | ((x: number, y: number, z: number) => string)
const colors = new Map<string, number[]>()
function colorize(m: Mesh, parent: TransformNode, x: number, y: number, z: number, color: Color) {
  m.parent = parent
  m.position.set(x, y, z)
  if (!paint) {
    paint = new StandardMaterial('matte', m.getScene())
    paint.maxSimultaneousLights = 8
    paint.specularColor = new Color3(0.055, 0.05, 0.06)
  }
  m.material = paint
  const data = m.getVerticesData('position')!
  const rgb = []
  for (let i = 0; i < data.length; i += 3) {
    const hex = typeof color === 'string' ? color : color(data[i], data[i + 1], data[i + 2])
    if (!colors.has(hex)) colors.set(hex, Color3.FromHexString('#' + hex).asArray())
    rgb.push(...colors.get(hex)!, 1)
  }
  m.setVerticesData('color', rgb)
  return m
}
export function ball(
  p: TransformNode,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  color: Color,
  segments = 10,
) {
  const m = CreateSphere('oval', { segments }, p.getScene())
  m.scaling.set(w, h, d)
  return colorize(m, p, x, y, z, color)
}
export function box(
  p: TransformNode,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  color: string,
) {
  return colorize(CreateBox('box', { width: w, height: h, depth: d }, p.getScene()), p, x, y, z, color)
}
export function drum(
  p: TransformNode,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  color: string,
  top = w,
) {
  return colorize(
    CreateCylinder(
      'round',
      { diameterBottom: w, diameterTop: top, height: h, tessellation: 24 },
      p.getScene(),
    ),
    p,
    x,
    y,
    z,
    color,
  )
}
export function tube(p: TransformNode, path: Vector3[], r: number, c: string) {
  return colorize(
    CreateTube('line', { path, radius: r, tessellation: 8, cap: 3 }, p.getScene()),
    p,
    0,
    0,
    0,
    c,
  )
}
// Bake rigid parts in local space, retaining the moving joints.
export function bake(p: TransformNode) {
  const parts = p.getChildMeshes(true) as Mesh[]
  if (parts.length < 2) return
  const parent = p.parent
  const position = p.position.clone()
  const rotation = p.rotation.clone()
  p.parent = null
  p.position.setAll(0)
  p.rotation.setAll(0)
  p.computeWorldMatrix(true)
  const merged = Mesh.MergeMeshes(parts, true, true)!
  merged.parent = p
  p.parent = parent
  p.position.copyFrom(position)
  p.rotation.copyFrom(rotation)
}
const ink = '271c30',
  cream = 'fff5df'

// Origin is the grip, so a carried item can follow the jaw or paw joint.
export function makeWeapon(kind: number) {
  const model = node()
  if (kind === 0) {
    tube(model, [v(-0.58, 0, 0), v(0.86, 0, 0), v(1.42, 0.09, 0.18)], 0.061, 'ffe696')
    tube(model, [v(-0.58, 0, 0), v(-0.19, 0, 0)], 0.088, 'ef568e')
    tube(model, [v(1.42, 0.09, 0.18), v(1.66, 0, 0.31), v(1.7, -0.15, 0.62)], 0.035, cream)
    ball(model, 1.7, -0.15, 0.62, 0.44, 0.44, 0.44, 'ff418e')
    for (const s of [-1, 1])
      ball(model, 1.7 + s * 0.13, -0.14, 0.89, 0.17, 0.13, 0.45, s > 0 ? 'fff7c8' : 'ff8aca').rotation.y = s * 0.5
  } else if (kind === 1) {
    tube(model, [
      v(0, 0, 0.79), v(-0.99, 0, 0.16), v(-1, 0, 0.05), v(-0.9, 0, 0),
      v(0.9, 0, 0), v(1, 0, 0.05), v(0.99, 0, 0.16), v(0, 0, 0.79),
      v(0, 0, 1.02), v(0.19, 0, 1.14), v(0.3, 0, 1.03), v(0.28, 0, 0.9),
    ], 0.068, '92efff')
    tube(model, [v(-0.26, 0, 0), v(0.26, 0, 0)], 0.085, 'fff5bc')
  } else {
    drum(model, 0, 0, 0, 0.69, 0.62, 'ff8329')
    for (const h of [-0.31, 0.31]) drum(model, 0, h, 0, 0.73, 0.08, 'ffeeab')
    drum(model, 0, 0.359, 0, 0.55, 0.024, 'bc6041')
    box(model, 0, 0.39, 0.04, 0.14, 0.045, 0.31, 'fff3bb')
    drum(model, 0, 0, 0, 0.7, 0.16, 'fff3bb')
  }
  bake(model)
  return model
}
export function makeCat(id: number, wear: Outfit) {
  const root = node(),
    body = node(root),
    head = node(body, 0, 1.29, 0.43),
    tail = node(body, 0, 0.5, -0.5)
  const fur = ['9d795e', 'ffac5b', '80634e'][id],
    stripe = ['4d3741', 'd87037', '392e37'][id]
  const white = id === 2 ? 'e5be92' : cream
  const legs: TransformNode[] = [],
    eyes: Mesh[] = []
  ball(
    body,
    0,
    0.72,
    -0.13,
    1.12,
    1.16,
    1.6,
    (_, y, z) => (y < -0.18 && id !== 2 ? cream : Math.abs(Math.sin(14 * z)) < 0.36 ? stripe : fur),
    30,
  )
  ball(body, 0, 0.71, 0.37, 0.94, 0.93, 0.69, white)
  ball(
    head,
    0,
    0,
    0,
    1.76,
    1.43,
    1.39,
    (x, y, z) => {
      const ax = Math.abs(x)
      if (id !== 2 && (y < -0.21 || (z > 0 && ax < 0.105 - y * 0.23))) return cream
      if (y > 0.16 && (ax < 0.04 || Math.abs(ax - 0.16) < 0.037)) return stripe
      if (ax > 0.36 && y < 0.12 && y > -0.15 && Math.cos(41 * y - ax * 4) > 0.25) return stripe
      return fur
    },
    52,
  )
  for (const s of [-1, 1]) {
    const ear = drum(head, 0.53 * s, 0.54, -0.04, 0.71, 0.87, fur, 0.08)
    ear.scaling.z = 0.68
    ear.rotation.z = -s * 0.32
    const inner = drum(head, 0.55 * s, 0.61, 0.09, 0.45, 0.57, 'f69893', 0.04)
    inner.scaling.z = 0.61
    inner.rotation.z = -s * 0.32
    if (id === 0 && s === -1) ball(head, -0.63, 0.87, 0.04, 0.095, 0.06, 0.085, stripe)
    ball(head, s * 0.32, -0.176, 0.572, 0.25, 0.084, 0.061, 'ee9a83')
    ball(head, s * 0.106, -0.164, 0.65, 0.325, 0.244, 0.15, white)
    for (const k of [-1, 1]) {
      const leg = node(body, s * 0.34, 0.62, k * 0.46)
      ball(
        leg,
        0,
        -0.15,
        0,
        0.38,
        0.65,
        0.42,
        (_, y) => (id === 2 && Math.abs(y) < 0.34 && Math.cos(22 * y) > 0.2 ? stripe : fur),
        17,
      )
      ball(leg, 0, -0.424, 0.055, 0.415, 0.35, 0.49, id === 2 ? fur : cream)
      for (const t of [-1, 1]) ball(leg, t * 0.073, -0.55, 0.138, 0.1, 0.06, 0.1, 'fbacaa')
      legs.push(leg)
    }
    for (let k = 0; k < 2; k++)
      tube(
        head,
        [v(s * 0.43, -0.135 - k * 0.067, 0.5), v(s * 0.94, -0.08 - k * 0.15, 0.49)],
        0.011,
        white,
      )
    tube(
      head,
      [
        v(0, -0.17, 0.742),
        v(0.038 * s, -0.209, 0.738),
        v(0.087 * s, -0.216, 0.735),
        v(0.137 * s, -0.19, 0.725),
      ],
      0.013,
      ink,
    )
  }
  if (id === 1) ball(head, -0.166, -0.142, 0.72, 0.122, 0.076, 0.028, 'db8245')
  ball(head, 0, -0.118, 0.737, 0.145, 0.091, 0.078, 'a94c55')
  ball(head, 0, -0.102, 0.758, 0.109, 0.058, 0.039, 'ff9e97')
  const path = []
  for (let i = 0; i <= 18; i++) {
    const t = i / 18
    path.push(v(0.96 * Math.sin(t * 2), 0.25 * t + 1.1 * t * t, -0.54 * t))
  }
  for (let i = 0; i < 18; i += 3) tube(tail, path.slice(i, i + 4), 0.146, i % 2 ? stripe : fur)
  ball(tail, 0.87, 1.35, -0.54, 0.3, 0.31, 0.31, stripe)
  if (wear.suit === 1) {
    box(body, 0, 0.74, -0.2, 1.38, 0.91, 1.56, 'd28c53')
    box(body, 0, 1.205, -0.2, 0.29, 0.025, 1.57, 'ffe5a6')
    for (const s of [-1, 1]) box(body, 0.696 * s, 0.74, -0.2, 0.012, 0.27, 0.37, 'fff1cb')
  }
  if (wear.suit === 3) {
    ball(body, 0, 0.73, -0.22, 1.28, 1.35, 1.74, '4896d3')
    ball(body, 0, 0.64, 0.37, 1.09, 0.85, 0.84, '589fe0')
    ball(body, 0, 0.59, 0.55, 0.72, 0.72, 0.53, 'dcf8ff')
    drum(body, 0, 1.56, -0.38, 0.62, 0.64, '367fc0', 0.02).scaling.x = 0.32
    for (const s of [-1, 1]) ball(body, s * 0.65, 0.76, -0.23, 0.55, 0.15, 0.45, '4391cc')
  }
  if (wear.hat === 0) {
    ball(head, 0, 0.674, 0, 1.14, 0.64, 0.86, 'f5a43d')
    for (const s of [-1, 1])
      ball(head, s * 0.56, 0.79, 0, 0.4, 0.22, 0.43, 'e88029').rotation.z = s * 0.6
    ball(head, -0.27, 0.76, 0.376, 0.089, 0.09, 0.069, ink)
    for (let i = 0; i < 3; i++) ball(head, i * 0.122, 0.69, 0.422, 0.053, 0.156, 0.036, 'cc672b')
  }
  if (wear.hat === 2) {
    ball(head, 0, 0.84, 0, 1, 0.92, 0.95, 'ff618a')
    for (let i = 0; i < 8; i++)
      ball(
        head,
        0.47 * Math.cos(i * 0.785),
        0.59,
        0.47 * Math.sin(i * 0.785),
        0.39,
        0.36,
        0.34,
        'ff7496',
      )
    for (const s of [-1, 1]) ball(head, s * 0.184, 0.89, 0.443, 0.093, 0.126, 0.07, ink)
    ball(head, 0, 0.818, 0.48, 0.17, 0.134, 0.119, 'af3659')
  }
  bake(head)
  for (const s of [-1, 1]) {
    const eye = node(head, s * 0.307, 0.027, 0.638)
    eye.rotation.y = s * 0.28
    ball(eye, 0, 0, 0, 0.335, 0.39, 0.12, ink)
    ball(eye, 0, -0.006, 0.022, 0.297, 0.345, 0.122, ['aace75', 'f1b84a', 'c5a466'][id])
    ball(eye, 0, 0.024, 0.054, 0.24, 0.298, 0.103, '221a29')
    ball(eye, 0.044, 0.092, 0.105, 0.095, 0.093, 0.034, 'ffffff')
    ball(eye, -0.058, -0.044, 0.104, 0.034, 0.034, 0.014, 'fffde8')
    bake(eye)
    eyes.push(eye.getChildMeshes()[0] as Mesh)
  }
  for (const part of [body, tail, ...legs]) bake(part)
  return { root, body, head, tail, legs, eyes }
}
export function makeEnemy(kind: number) {
  const root = node(),
    arms: TransformNode[] = []
  const skin = ['84c991', 'b9d970', '70bfc7', 'c294ea', 'ff8f71', '96a4cb', 'c0ed6e'][kind]
  const cloth = ['765898', 'eb6554', '375693', 'ac3382', 'ae2746', '38405b', '296d66'][kind]
  ball(root, 0, 0.65, 0, 0.82, 0.95, 0.67, cloth)
  ball(root, 0, 1.25, 0, 1.08, 1, 0.95, skin)
  for (const s of [-1, 1]) {
    ball(root, s * 0.21, 0.21, 0, 0.32, 0.4, 0.48, '40314f')
    ball(root, s * 0.21, 1.28, 0.415, 0.29, 0.3, 0.137, ink)
    ball(root, s * 0.21, 1.28, 0.474, 0.15, 0.16, 0.063, 'ffdf85')
    box(root, s * 0.2, 1.45, 0.435, 0.34, 0.076, 0.075, ink).rotation.z = 0.32 * s
    const arm = node(root, s * 0.39, 0.89, 0)
    ball(arm, 0, -0.14, 0.245, 0.276, 0.34, 0.59, skin)
    arms.push(arm)
  }
  box(root, 0, 1.055, 0.436, 0.29, 0.083, 0.072, ink)
  box(root, 0.059, 1.04, 0.483, 0.08, 0.117, 0.04, cream)
  if (kind === 3) {
    for (let i = -1; i <= 1; i++) drum(root, i * 0.25, 1.83, 0, 0.28, 0.48, 'ffbd4b', 0.07)
  } else if (kind === 4) {
    for (let i = -2; i <= 2; i++)
      drum(root, 0, 1.78, i * 0.16, 0.25, 0.48 - Math.abs(i) * 0.08, 'ff3b4a', 0.04).rotation.x = -0.64
    for (const s of [-1, 1]) box(root, s * 0.45, 1.4, 0, 0.19, 0.17, 0.73, 'ffce59')
  } else if (kind === 5) {
    box(root, 0, 1.64, -0.04, 1.15, 0.44, 1.04, '434b6a')
    box(root, 0, 1.88, -0.04, 0.22, 0.08, 1.04, 'ff973b')
    for (const s of [-1, 1]) {
      box(root, s * 0.58, 1.01, 0, 0.4, 0.38, 0.73, '7983a0')
      drum(root, s * 0.64, 1.22, 0, 0.18, 0.19, 'ffc06b', 0.02)
    }
  } else if (kind === 6) {
    for (let i = -2; i <= 2; i++) {
      const a = i * 0.82
      drum(root, Math.sin(a) * 0.52, 1.61, -Math.cos(a) * 0.52, 0.29, 0.72, 'ccff43', 0.025)
        .rotation.z = -Math.sin(a) * 0.95
    }
    ball(root, 0, 1.69, 0, 0.58, 0.37, 0.64, '74348d')
  } else box(root, 0, 1.702, 0, 0.66, 0.127, 0.47, cloth).rotation.z = 0.14
  bake(root)
  drum(root, 0, 0.038, 0, 1.21, 0.026, '222138')
  root.scaling.setAll([0.82, 0.74, 1.1, 1.34, 0.94, 1.42, 1.14][kind])
  return { root, arms }
}
