import { Engine } from '@babylonjs/core/Engines/engine'
import { Scene } from '@babylonjs/core/scene'
import { FreeCamera } from '@babylonjs/core/Cameras/freeCamera'
import { HemisphericLight } from '@babylonjs/core/Lights/hemisphericLight'
import { DirectionalLight } from '@babylonjs/core/Lights/directionalLight'
import { PointLight } from '@babylonjs/core/Lights/pointLight'
import { Color3, Color4 } from '@babylonjs/core/Maths/math.color'
import { Mesh } from '@babylonjs/core/Meshes/mesh'
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial'
import { CreateTorus } from '@babylonjs/core/Meshes/Builders/torusBuilder'
import { VertexData } from '@babylonjs/core/Meshes/mesh.vertexData'
import { v, node, ball, drum, tube, box, bake, makeCat, makeEnemy } from './models.ts'
import { blocks, exit, halfAngle, ray, clear, point, type Point } from './world.ts'
import type { Game, Outfit, Enemy } from './game.ts'

function street() {
  const land = node()
  box(land, 0, -0.18, 0, 130, 0.3, 130, '1a1b38')
  for (let i = -9; i < 9; i++)
    for (let j = -9; j < 9; j++) {
      const shop = i >= -3 && i < 3 && j >= 4 && j < 8
      const color = shop
        ? (i + j) % 2
          ? '827182'
          : '967e89'
        : ['424965', '414660', '454960'][Math.abs(i * 3 + j * 7 + i * j) % 3]
      box(land, i * 2 + 1, -0.056, j * 2 + 1, 1.98, 0.11, 1.98, color)
    }
  for (let i = -8; i <= 8; i++) {
    box(land, i * 2, 0.008, 3, 0.98, 0.014, 0.086, 'e3b778')
    box(land, -4, 0.008, i * 2, 0.084, 0.014, 0.98, 'cfac7e')
  }
  for (const x of [-2, 0, 2])
    for (let j = 0; j < 5; j++) box(land, x + j * 0.36 - 0.75, 0.013, 5.2, 0.22, 0.01, 2, 'adabb8')
  for (let i = -4; i < 13; i += 4) box(land, 12, 0.01, i, 7, 0.014, 0.09, '949bb2')
  // Rows of tiled roof tops, eaves and warm windows beyond the playable street.
  for (let edge = 0; edge < 4; edge++) {
    const row = node(land)
    row.rotation.y = (edge * Math.PI) / 2
    for (let i = -4; i <= 4; i++) {
      const x = 5.2 * i
      const color = ['373359', '614262', '2e4766'][Math.abs(i + edge) % 3]
      box(row, x, 1, 22, 5.08, 2, 6, color)
      box(row, x, 2, 22, 5.16, 0.2, 6.28, '26264c')
      for (let k = 0; k < 6; k++) {
        box(row, x - 2.1 + k * 0.84, 2.2, 22, 0.805, 0.24, 5.93, color)
        box(row, x - 2.1 + k * 0.84, 1.15, 18.86, 0.56, 1, 0.24, k % 3 ? 'ffbb66' : '794459')
      }
      box(row, x, 1.64, 18.77, 5.04, 0.15, 0.57, 'bd556a')
      box(row, x + 0.8, 2.52, 22, 1.36, 0.56, 1.35, '57516e')
      drum(row, x + 0.8, 2.86, 22, 1, 0.12, '343353')
      for (const dx of [-1.75, 1.75]) {
        drum(row, x + dx, 1.36, 18.37, 0.45, 0.62, 'ff745d')
        drum(row, x + dx, 1.72, 18.37, 0.29, 0.13, 'ffd687')
      }
    }
    bake(row)
  }
  for (const x of [-2.54, 2.54]) {
    drum(land, x, 0.42, 7.34, 0.62, 0.84, 'b55b4e', 0.77)
    for (let i = 0; i < 6; i++)
      ball(
        land,
        x + 0.22 * Math.sin(i),
        1.04,
        7.34 + 0.21 * Math.cos(i),
        0.36,
        0.65,
        0.37,
        i % 2 ? '4fbb81' : '309678',
      ).rotation.z = Math.sin(i) * 0.8
    drum(land, x, 1.6, 8, 0.5, 0.69, 'ff785b')
    drum(land, x, 1.98, 8, 0.35, 0.12, 'ffcf73')
  }
  for (const x of [-15, 6, 15])
    for (const z of [-12, 4, 14]) {
      drum(land, x, 0.004, z, 1.36, 0.022, '2d324c')
      drum(land, x, 0.018, z, 1.18, 0.024, '515370')
      for (let j = -2; j <= 2; j++) box(land, x, 0.035, z + j * 0.17, 0.72, 0.012, 0.065, '2b324d')
    }
  for (let i = 0; i < 160; i++) {
    const x = Math.sin(i * 48.13) * 16.8,
      z = Math.cos(i * 91.03) * 16.7
    box(land, x, 0.017, z, 0.046, 0.01, 0.139, i % 2 ? '91646c' : '938288').rotation.y = i
  }
  for (const b of blocks) {
    const { x, z, w, d, kind } = b
    box(land, x, 0.02, z, w + 0.38, 0.055, d + 0.38, '292b47')
    if (kind === 'car') {
      const car = node(land, x, 0, z)
      car.rotation.y = d > w ? Math.PI / 2 : 0
      const c = x === 12 ? 'dc696e' : x === 0 ? 'e39149' : '5188af'
      box(car, 0, 0.51, 0, 4.8, 0.78, 2.29, c)
      box(car, 0, 1, 0, 2.95, 0.48, 2.13, '223657')
      box(car, 0, 1.29, 0, 2.23, 0.15, 2, c)
      for (const s of [-1, 1]) {
        box(car, 2.4, 0.66, s * 0.76, 0.14, 0.32, 0.47, 'fff4ae')
        box(car, -2.39, 0.65, s * 0.76, 0.15, 0.26, 0.45, 'f94068')
        for (const a of [-1, 1]) ball(car, s * 1.45, 0.4, a * 1.05, 0.8, 0.8, 0.38, '252836')
      }
      continue
    }
    if (kind === 'bush') {
      box(land, x, 0.24, z, w, 0.48, d, '9e7082')
      for (let i = 0; i < 12; i++)
        ball(
          land,
          x + (((i % 4) - 1.5) * w) / 4,
          0.7,
          z + ((Math.floor(i / 4) - 1) * d) / 3,
          w / 3,
          1 + (i % 3) * 0.24,
          d / 2,
          ['347577', '469c8e', '3a8786'][i % 3],
        )
      continue
    }
    const crate = kind === 'crate',
      shelf = kind === 'shelf',
      fence = kind === 'fence'
    const h = crate ? 0.72 : fence ? 0.7 : 1.34
    box(land, x, h / 2, z, w, h, d, crate ? 'b5714e' : '4c456d')
    box(land, x, h, z, w + 0.08, 0.12, d + 0.08, crate ? 'e8ac6c' : fence ? '66628a' : '9587ad')
    if (shelf || crate) {
      for (let i = 0; i < 6; i++) {
        const px = x + w * ((i % 2) - 0.5) * 0.45,
          pz = z + d * (Math.floor(i / 2) - 1) * 0.32
        box(land, px, h + 0.14, pz, w * 0.36, 0.25, d * 0.25, ['ffc168', 'f56c76', '45ab9d'][i % 3])
        box(land, px, h + 0.28, pz, w * 0.06, 0.024, d * 0.24, 'ffe1a4')
      }
    } else if (!fence) {
      const n = Math.ceil(Math.max(w, d))
      for (let i = 0; i < n; i++)
        box(
          land,
          x + (w > d ? i - n / 2 + 0.5 : 0),
          h + 0.1,
          z + (w > d ? 0 : i - n / 2 + 0.5),
          w > d ? 0.95 : w,
          0.15,
          w > d ? d : 0.95,
          i % 2 ? 'fd747a' : 'ffdfac',
        )
    }
    if (kind === 'tunnel') box(land, x, 0.48, z, 1.7, 0.96, d + 0.02, '242138')
  }
  for (let i = 0; i < 12; i++) {
    const x = i % 2 ? 16.5 : -16.5,
      z = Math.floor(i / 2) * 6 - 15
    drum(land, x, 0.17, z, 0.68, 0.34, '282844')
    drum(land, x, 1, z, 0.14, 1.9, '252741')
    drum(land, x, 2, z, 0.59, 0.61, 'ffce73')
    drum(land, x, 2.39, z, 0.8, 0.23, 'da5667', 0.25)
    for (let j = 0; j < 4; j++)
      drum(
        land,
        x,
        0.01 + j * 0.005,
        z,
        3.7 - j * 0.7,
        0.009,
        ['514b63', '655263', '895e63', 'b7755c'][j],
      )
  }
  bake(land)
  const lights = [
    [-3.2, 7.4, 'ff9166'],
    [3.2, 7.4, 'ffc082'],
    [-10, -7, 'ff92c6'],
    [10, -6, '57ccff'],
    [0, -16, '5dffd6'],
  ]
  for (const [x, z, color] of lights as [number, number, string][]) {
    const light = new PointLight('streetlight', v(x, 2.8, z))
    light.diffuse = Color3.FromHexString('#' + color)
    light.intensity = 1.05
    light.range = 7.8
    light.parent = land
  }
  return land
}
function material(color: string, alpha = 1) {
  const m = new StandardMaterial('glow')
  m.disableLighting = true
  m.emissiveColor = Color3.FromHexString('#' + color)
  m.alpha = alpha
  m.backFaceCulling = false
  return m
}
function ring(size: number, color: string, thickness = 0.055) {
  const m = CreateTorus('marker', { diameter: size, thickness, tessellation: 48 })
  m.material = material(color)
  return m
}
function prop(kind: number) {
  const n = node()
  if (kind === -1) {
    drum(n, 0, 0.34, 0, 0.82, 0.55, '28d6a2')
    for (const h of [0.105, 0.62]) drum(n, 0, h, 0, 0.88, 0.09, 'bbffdb')
    box(n, 0, 0.69, 0, 0.49, 0.034, 0.055, '1b655e')
    for (let i = -1; i <= 1; i++)
      box(n, i * 0.086, 0.694, 0, 0.04, 0.04, 0.24, '1b655e').rotation.y = 0.32
    ball(n, -0.2, 0.719, 0, 0.135, 0.06, 0.2, '1b655e')
    for (const s of [-1, 1])
      box(n, 0.22, 0.69, s * 0.055, 0.18, 0.04, 0.05, '1b655e').rotation.y = -s * 0.67
  } else if (kind === 0) {
    tube(n, [v(-0.6, 0.4, -0.42), v(0.18, 0.4, 0.4), v(0.54, 0.4, 0.27)], 0.063, 'fff2b8')
    ball(n, 0.55, 0.4, 0.25, 0.4, 0.39, 0.45, 'ff4388')
  } else if (kind === 1) {
    tube(
      n,
      [
        v(0, 0.4, 0.25),
        v(-0.59, 0.4, -0.28),
        v(0.59, 0.4, -0.28),
        v(0, 0.4, 0.25),
        v(0, 0.4, 0.49),
        v(0.2, 0.4, 0.58),
        v(0.26, 0.4, 0.45),
      ],
      0.055,
      'fff5b6',
    )
  } else box(n, 0, 0.33, 0, 0.74, 0.58, 0.66, 'ff8b24')
  bake(n)
  const mark = ring(1.44, kind === -1 ? '40ffbd' : 'ffba36')
  mark.parent = n
  return n
}
export function renderer(canvas: HTMLCanvasElement) {
  const engine = new Engine(canvas, true, { alpha: true, stencil: true, preserveDrawingBuffer: false })
  const scene = new Scene(engine)
  scene.clearColor = new Color4(0, 0, 0, 0)
  scene.skipPointerMovePicking = true
  const camera = new FreeCamera('street', v(0, 4, -20), scene)
  camera.mode = 1
  const ambient = new HemisphericLight('sky', v(0, 1, -0.3), scene)
  ambient.groundColor = new Color3(0.55, 0.43, 0.54)
  ambient.intensity = 0.88
  const sun = new DirectionalLight('sun', v(0.5, -1, 0.7), scene)
  sun.intensity = 0.53
  const rim = new DirectionalLight('rim', v(-0.5, -0.25, -0.8), scene)
  rim.diffuse = new Color3(0.55, 0.62, 1)
  rim.intensity = 0.43
  const map = street()
  const portal = ring(3.4, '62ffdb', 0.14)
  const marker = ring(1.36, 'ffdc47', 0.072)
  const shadowMat = material('160d27', 0.37)
  const shadows = Array.from({ length: 3 }, () => {
    const m = ball(node(), 0, 0, 0, 1, 0.05, 1, 'ffffff')
    m.material = shadowMat
    m.hasVertexAlpha = false
    return m
  })
  const sector = new Mesh('sight', scene)
  const data = new VertexData()
  const steps = 192
  const positions = new Float32Array((steps + 2) * 3)
  data.positions = positions
  data.indices = Array.from({ length: steps }, (_, i) => [0, i + 1, i + 2]).flat()
  data.applyToMesh(sector, true)
  sector.material = material('fff7b6', 0.25)
  sector.alwaysSelectAsActiveMesh = true
  const slash = ring(2, 'ffe076', 0.12)
  const charge = ring(1.65, 'fffaa1', 0.13)
  const actors = new Map<Enemy, ReturnType<typeof makeEnemy>>()
  const items = new Map<Point, ReturnType<typeof node>>()
  let models: ReturnType<typeof makeCat>[] = []
  let look: Outfit[] = []
  let width = 0,
    height = 0,
    ratio = 1
  function resize() {
    width = canvas.clientWidth
    height = canvas.clientHeight
    ratio = width / height
    engine.setHardwareScalingLevel(1 / Math.min(devicePixelRatio, 1.6, 1600 / Math.max(width, height)))
    engine.resize()
  }
  resize()
  window.addEventListener('resize', resize)
  let span = 0
  let spin = 0
  function project(p: Point, g: Game) {
    return { x: 0.5 + (p.x - g.player.x) / (span * ratio), y: 0.54 - ((p.z - g.player.z) * 0.94) / span }
  }
  function render(id: number, wear: Outfit[], single: boolean, g?: Game) {
    const now = performance.now() / 1000
    const mobile = ratio < 0.88
    if (!single) spin = 0
    ambient.intensity = g ? 0.55 : 0.88
    sun.intensity = g ? 0.42 : 0.53
    if (width !== canvas.clientWidth || height !== canvas.clientHeight) resize()
    span = g
      ? Math.max(20, 13 / ratio)
      : single
        ? mobile
          ? Math.max(9.8, 4.5 / ratio)
          : 6.2
        : Math.max(6.3, 7.2 / ratio)
    camera.orthoTop = span * 0.5
    camera.orthoBottom = -span * 0.5
    camera.orthoLeft = (-span * ratio) / 2
    camera.orthoRight = (span * ratio) / 2
    const center = g
      ? v(g.player.x, 0, g.player.z + (0.04 * span) / 0.94)
      : v(0, single ? (mobile ? 1.43 - 0.29 * span : 1.42) : 1.19 + 0.004 * span, 0)
    if (single && !mobile) center.x = span * ratio * 0.2
    camera.position.copyFrom(center.add(g ? v(0, 28.2, -10.26) : v(0, 4.7, -24)))
    camera.setTarget(center)
    for (const m of [map, sector]) m.setEnabled(!!g)
    for (const m of [marker, portal, slash, charge]) m.setEnabled(false)
    for (let i = 0; i < 3; i++) {
      if (!models[i] || look[i].hat !== wear[i].hat || look[i].suit !== wear[i].suit) {
        models[i]?.root.dispose()
        models[i] = makeCat(i, wear[i])
        look[i] = { ...wear[i] }
      }
      const { root, head, tail, legs, body, eyes } = models[i]
      const active = id === i
      const show = active || (!single && !g)
      root.setEnabled(show)
      shadows[i].setEnabled(show)
      if (!show) continue
      const side = i - id === 1 || i - id === -2 ? 1 : -1
      const size = g ? 0.72 : single ? 1.32 : active ? 1.13 : 0.82
      const x = active ? 0 : side * Math.min(span * ratio * 0.309, 2.79)
      const walk = g && Math.hypot(g.stick.x, g.stick.z) > 0.14
      root.scaling.setAll(size)
      root.rotation.y = g
        ? g.face
        : Math.PI + (single ? spin + 0.43 : active ? Math.sin(now * 0.7) * 0.14 : side * 0.31)
      const cross = g?.cross
      const lift = cross
        ? Math.sin(Math.PI * cross.progress) * (cross.action === 2 ? 0 : cross.action === 1 ? 2 : 1.38)
        : 0
      root.position.set(
        g ? g.player.x : x,
        lift + (walk ? 0.045 * Math.abs(Math.sin(now * 14)) : 0),
        g ? g.player.z : active ? 0 : 1.1,
      )
      shadows[i].position.set(root.position.x, 0.04, root.position.z)
      shadows[i].scaling.set(2 * size, 0.03, 1.67 * size)
      body.rotation.x = g && g.roll ? Math.PI * 2 * (1 - g.roll / 0.36) : 0
      body.position.y = g?.roll ? 1 - Math.cos(body.rotation.x) : 0
      body.scaling.y = cross?.action === 2 ? 0.39 : 1 + Math.sin(now * 3 + i) * 0.014
      head.rotation.z = 0.047 * Math.sin(now * 1.57 + i * 4)
      head.rotation.x = g?.swing ? 0.23 : -0.08
      tail.rotation.z = Math.sin(now * 2.3 + i) * 0.29
      for (const eye of eyes) eye.scaling.y = (now + i * 0.5) % 4 < 0.135 ? 0.09 : 1
      legs.forEach(
        (l, k) =>
          (l.rotation.x =
            g?.swing && k % 2 === 1
              ? -1.6
              : walk
                ? Math.sin(now * 14) * (k === 0 || k === 3 ? 1 : -1) * 0.62
                : 0),
      )
    }
    for (const [e, m] of actors)
      if (!g?.enemies.includes(e)) {
        m.root.dispose()
        actors.delete(e)
      }
    const present = new Set<Point>()
    function show(p: Point, kind: number, level: number, scale = 1) {
      present.add(p)
      if (!items.has(p)) {
        const n = node()
        if (kind < 3) prop(kind).parent = n
        else ball(n, 0, 0, 0, 1, 1, 1, kind === 3 ? 'ceff36' : kind === 4 ? 'ff7d32' : 'd1fff0')
        items.set(p, n)
      }
      const m = items.get(p)!
      m.position.set(p.x, level, p.z)
      m.scaling.setAll(scale)
    }
    if (g) {
      g.onScreen = (p) => {
        const q = project(p, g)
        return q.x > 0.015 && q.x < 0.985 && q.y > 0.06 && q.y < 0.99
      }
      sector.position.set(g.player.x, 0.065, g.player.z)
      for (let i = 0; i <= steps; i++) {
        const a = g.face + halfAngle * ((2 * i) / steps - 1)
        const length = ray(g.player, a)
        positions[3 * i + 3] = Math.sin(a) * length
        positions[3 * i + 5] = Math.cos(a) * length
      }
      sector.updateVerticesData('position', positions)
      for (const e of g.enemies) {
        const visible = g.visible(e)
        if (!actors.has(e) && visible) actors.set(e, makeEnemy(e.kind))
        const enemy = actors.get(e)
        if (!enemy) continue
        enemy.root.setEnabled(visible)
        if (!visible) continue
        enemy.root.position.set(e.x, 0.045 * Math.sin(now * 7 + e.x), e.z)
        enemy.root.rotation.y = e.face
        enemy.root.rotation.z = e.hit ? 0.23 : Math.sin(now * 5 + e.z) * 0.056
        for (const arm of enemy.arms) arm.rotation.x = e.wind ? -1.42 : -0.21
        if (g.lock === e) {
          marker.setEnabled(true)
          marker.position.set(e.x, 0.11, e.z)
        }
      }
      for (const c of g.cans) show(c, -1, 0.12 + 0.065 * Math.sin(now * 4))
      for (const d of g.drops) show(d, d.weapon, 0.13)
      for (const s of g.shots) if (clear(g.player, s)) show(s, s.hostile ? 3 : 4, 0.63, 0.47)
      for (const f of g.effects)
        if (clear(g.player, f)) show(f, f.color === '#ffba58' ? 4 : 5, 1.3 - f.life * 2, f.life * 2)
      if (g.open) {
        portal.setEnabled(true)
        portal.position.set(exit.x, 0.16, exit.z)
      }
      if (g.claw >= 0.55) {
        charge.setEnabled(true)
        charge.position.set(g.player.x, 0.18, g.player.z)
      }
      if (g.swing) {
        slash.setEnabled(true)
        const r = (1 - g.swing / 0.28) * g.arc * 0.5
        slash.position.set(g.player.x + Math.sin(g.face) * r, 0.32, g.player.z + Math.cos(g.face) * r)
        slash.scaling.set(r, 1, r)
      }
    }
    for (const [p, m] of items)
      if (!present.has(p)) {
        m.dispose()
        items.delete(p)
      }
    scene.render()
  }
  return {
    render,
    project,
    engine,
    turn: (delta: number) => {
      spin += delta * 0.014
    },
  }
}
